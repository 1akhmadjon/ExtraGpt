import json
from time import sleep

import requests
from django.http import JsonResponse, HttpResponse
from django.conf import settings
from django.shortcuts import redirect
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from main.ai_functions import get_ai_response
from main.models import InstaAccess, TelegramConversation
from main.utils import send_instagram_message, build_chat_history


@method_decorator(csrf_exempt, name='dispatch')
class InstagramWebhookAPIView(APIView):
    permission_classes = []

    def get(self, request):
        """Instagram Webhook verify"""
        try:
            if (
                request.GET.get('hub.mode') == 'subscribe'
                and request.GET.get('hub.verify_token') == "killer"
            ):
                return HttpResponse(request.GET.get('hub.challenge'), content_type='text/plain')
            return JsonResponse({"error": "Invalid token"}, status=403)
        except Exception as e:
            return JsonResponse({"error": str(e)}, status=500)


    def post(self, request):
        try:
            data = json.loads(request.body)
            # print("📥 Instagram Webhook Data:", json.dumps(data, indent=2))

            for entry in data.get("entry", []):
                for messaging in entry.get("messaging", []):
                    sender_id = messaging["sender"]["id"]  # foydalanuvchi ID
                    receiver_id = messaging["recipient"]["id"]  # sahifa (bizning bot) ID
                    message = messaging.get("message", {})
                    print(receiver_id)
                    # ❗ access_token topamiz
                    insta_access = InstaAccess.objects.filter(insta_id=receiver_id).first()
                    if not insta_access:
                        print(f"❌ Bot not found for page_id: {receiver_id}")
                        continue

                    bot = insta_access.bot  # Bot obyektini olish
                    access_token = insta_access.token

                    # ✅ Foydalanuvchidan text keldi
                    if "text" in message:
                        message_text = message["text"].strip()
                        print(f"👤 User ({sender_id}): {message_text}")

                        # 🧠 Tarixni olish (har bir user uchun)
                        chat_history = build_chat_history(bot, sender_id)

                        # 📥 Foydalanuvchi xabarini DB ga saqlaymiz
                        TelegramConversation.objects.create(
                            chat_id=sender_id,
                            user=bot.user_id,
                            bot=None,  # Instagramda TelegramBot emas
                            is_user=True,
                            message_text=message_text,
                            username=None,
                            first_name=None
                        )

                        # 🤖 AI javobi
                        ai_message, _ = get_ai_response(bot.bot_prompt, chat_history, message_text)

                        delay_seconds = bot.response_delay_seconds or 0
                        sleep(delay_seconds)

                        # 📤 AI javobini Instagramga yuboramiz
                        send_instagram_message(sender_id, ai_message, access_token)

                        # 📦 Javobni bazaga yozamiz
                        TelegramConversation.objects.create(
                            chat_id=sender_id,
                            user=bot.user_id,
                            bot=None,
                            is_user=False,
                            message_text=ai_message
                        )

                        # 🔢 Token usage ni oshiramiz
                        bot.token_usage += 1
                        bot.save()

            return Response({"status": "ok"}, status=200)

        except Exception as e:
            print("❌ InstagramWebhookAPIView error:", e)
            return Response({"error": str(e)}, status=500)




class InstagramLoginURLView(APIView):
    """Instagram login URL generatsiya qiluvchi view"""
    permission_classes = [AllowAny]

    def get(self, request):
        auth_url = (
            "https://www.instagram.com/oauth/authorize"
            "?force_reauth=true"
            "&client_id={app_id}"
            "&redirect_uri={redirect_uri}"
            "&response_type=code"
            "&scope=instagram_business_basic,instagram_business_manage_messages,"
            "instagram_business_manage_comments,instagram_business_content_publish,"
            "instagram_business_manage_insights"
        ).format(
            app_id=settings.INSTAGRAM_APP_ID,
            redirect_uri=settings.INSTAGRAM_REDIRECT_URL,
        )
        return redirect(auth_url)


class InstagramAuthView(APIView):
    """Instagram callback view (code -> token -> user info)"""
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        if not code:
            return Response({"error": "Code not provided"}, status=400)

        # 🔹 Step 1: Access token olish
        token_url = "https://api.instagram.com/oauth/access_token"
        data = {
            "client_id": settings.INSTAGRAM_APP_ID,
            "client_secret": settings.INSTAGRAM_APP_SECRET,
            "grant_type": "authorization_code",
            "redirect_uri": settings.INSTAGRAM_REDIRECT_URL,
            "code": code,
        }

        token_response = requests.post(token_url, data=data)
        token_json = token_response.json()

        if "access_token" not in token_json:
            return Response({
                "error": "Failed to fetch access token",
                "details": token_json
            }, status=400)

        access_token = token_json["access_token"]
        user_id = token_json.get("user_id")

        # 🔹 Step 2: User ma’lumotlarini olish
        user_info_url = f"https://graph.instagram.com/{user_id}"
        params = {
            "fields": "id,username,account_type",
            "access_token": access_token
        }
        user_info = requests.get(user_info_url, params=params).json()

        # ⚠️ username bo‘lmasa ham frontga jo‘natamiz (id + token bilan)
        username = user_info.get("username")
        account_type = user_info.get("account_type", "basic")

        # 🔹 Step 3: Bazaga hozircha saqlamaymiz (faqat frontga qaytaramiz)
        # Frontend orqali AddBotAPIView da keyinchalik saqlanadi

        # 🔹 Step 4: Long-lived token olish (agar kerak bo‘lsa)
        exchange_url = "https://graph.instagram.com/access_token"
        params = {
            "grant_type": "ig_exchange_token",
            "client_secret": settings.INSTAGRAM_APP_SECRET,
            "access_token": access_token,
        }
        exchange_response = requests.get(exchange_url, params=params)
        exchange_json = exchange_response.json()

        if "access_token" in exchange_json:
            access_token = exchange_json["access_token"]

        # ✅ Natijani frontga qaytaramiz
        return Response({
            "message": "Success!",
            "access_token": access_token,
            "insta_id": user_id,          # 👈 kelgan id
            "username": username,         # bo‘lishi shart emas
            "account_type": account_type, # agar bo‘lsa
        })



