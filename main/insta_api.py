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
from main.models import InstaAccess, TelegramConversation, InstagramConversation
from main.utils import send_instagram_message, build_chat_history, build_instagram_chat_history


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
        print("📩 Instagram webhook received")
        try:
            data = json.loads(request.body)

            for entry in data.get("entry", []):
                for messaging in entry.get("messaging", []):
                    sender_id = messaging["sender"]["id"]
                    receiver_id = messaging["recipient"]["id"]
                    message = messaging.get("message", {})

                    insta_access = InstaAccess.objects.filter(insta_id=receiver_id).first()
                    if not insta_access:
                        print(f"❌ Bot not found for page_id: {receiver_id}")
                        continue

                    bot = insta_access.bot
                    access_token = insta_access.token

                    if not bot:
                        print(f"❌ No linked Bot found for Instagram account {receiver_id}")
                        continue

                    print(f"👤 Sender ID: {sender_id}")
                    print(f"🤖 Bot: {bot.bot_name}")

                    if "text" in message:
                        message_text = message["text"].strip()
                        print(f"👤 User message: {message_text}")

                        chat_history = build_instagram_chat_history(bot, sender_id)

                        # 🗃️ Save user message
                        InstagramConversation.objects.create(
                            chat_id=sender_id,
                            user=bot.user,
                            bot=bot,
                            is_user=True,
                            message_text=message_text
                        )

                        ai_message, _ = get_ai_response(bot.bot_prompt, chat_history, message_text)

                        delay_seconds = bot.response_delay_seconds or 0
                        sleep(delay_seconds)

                        send_instagram_message(sender_id, ai_message, access_token)

                        # 🗃️ Save bot message
                        InstagramConversation.objects.create(
                            chat_id=sender_id,
                            user=bot.user,
                            bot=bot,
                            is_user=False,
                            message_text=ai_message
                        )

                        if hasattr(bot, "telegram"):
                            bot.telegram.token_usage += 1
                            bot.telegram.save()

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
    """
    Instagram callback view (code -> token -> user info -> redirect /addbot/)
    """
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        if not code:
            return redirect(f"/addbot/?error=CodeNotProvided")

        try:
            # 🔹 Step 1: Access token olish (short-lived token)
            token_url = "https://api.instagram.com/oauth/access_token"
            data = {
                "client_id": settings.INSTAGRAM_APP_ID,
                "client_secret": settings.INSTAGRAM_APP_SECRET,
                "grant_type": "authorization_code",
                "redirect_uri": settings.INSTAGRAM_REDIRECT_URL,
                "code": code,
            }
            token_response = requests.post(token_url, data=data, timeout=10)
            token_json = token_response.json()
            print(">>>>>>>>", token_json)
            if "access_token" not in token_json:
                # Xatolik bo‘lsa /addbot/ ga error bilan redirect qilamiz
                return redirect(f"/addbot/?error=TokenFetchFailed")

            access_token = token_json["access_token"]
            user_id = token_json.get("user_id")

            # 🔹 Step 2: User ma’lumotlarini olish
            user_info_url = f"https://graph.instagram.com/{user_id}"
            params = {
                "fields": "id,username,account_type",
                "access_token": access_token
            }
            user_info = requests.get(user_info_url, params=params, timeout=10).json()
            username = user_info.get("username") or ""
            account_type = user_info.get("account_type", "basic")

            # 🔹 Step 3: Long-lived token olish (optional)
            exchange_url = "https://graph.instagram.com/access_token"
            exchange_params = {
                "grant_type": "ig_exchange_token",
                "client_secret": settings.INSTAGRAM_APP_SECRET,
                "access_token": access_token,
            }
            exchange_response = requests.get(exchange_url, params=exchange_params, timeout=10)
            exchange_json = exchange_response.json()
            if "access_token" in exchange_json:
                access_token = exchange_json["access_token"]
            print(access_token)
            # 🔹 Step 4: /addbot/ ga redirect + query params
            redirect_url = (
                f"/addbot/?insta_access_token={access_token}"
                f"&insta_id={user_id}"
                f"&username={username or ''}"
                f"&account_type={account_type}"
            )
            return redirect(redirect_url)


        except requests.RequestException as e:
            # Agar Instagram API chaqiruvi xatolik beradigan bo‘lsa
            return redirect(f"/addbot/?error=InstagramAPIError")



