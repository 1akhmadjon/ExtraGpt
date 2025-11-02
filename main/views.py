from time import sleep

from django.db.models.aggregates import Sum
from django.shortcuts import render, redirect
import requests
import os
import openai
from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.views.decorators.csrf import csrf_exempt
from django.utils.timezone import now
from django.utils.decorators import method_decorator
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model, authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from .ai_functions import (
    get_ai_response,
    chat_with_gpt,
    chat_with_deepseek,
    chat_with_gemini,
)
from .models import User, TelegramConversation, TelegramBot, Job, InstaAccess, Bot, InstagramConversation
from rest_framework import status
from dotenv import load_dotenv

from .utils import build_chat_history, set_telegram_webhook, validate_telegram_bot_token

load_dotenv()
openai.api_key = os.getenv("OPENAI_API_KEY")

CHAT_DIR = "user_chats"
os.makedirs(CHAT_DIR, exist_ok=True)

MAX_REQUESTS_PER_SESSION = 1000


load_dotenv()


def home_view(request):
    session_key = request.session.session_key
    if not session_key:
        request.session.save()
        session_key = request.session.session_key
    print(session_key)
    return render(request, "base.html")


def playground_view(request):
    return render(request, "playground.html")


def register_view(request):
    return render(request, "register.html")


def mybots_view(request):
    return render(request, "my_bots.html")


def conversations_view(request):
    return render(request, "conversations.html")


def dashboard_view(request):
    return render(request, "dashboard.html")


def tables_view(request):
    return render(request, "components/newbotComponents/tables.html")


def integrations_view(request):
    return render(request, "components/newbotComponents/integrations.html")


def main_view(request):
    return render(request, "components/newbotComponents/main.html")


def login_view(request):
    return render(request, "login.html")


def addbot_view(request):
    return render(request, "addbot.html")


def editbot_view(request, bot_id):
    return render(request, "editbot.html", {"bot_id": bot_id})


def admin_view(request):
    return render(request, "admin-panel/dashboard/dashboard.html")


class GoogleLoginURLView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        url = (
            "https://accounts.google.com/o/oauth2/auth?"
            f"response_type=code&client_id={settings.GOOGLE_CLIENT_ID}"
            f"&redirect_uri={settings.GOOGLE_REDIRECT_URL}"
            "&scope=openid%20profile%20email&access_type=offline"
        )
        return redirect(url)


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        code = request.GET.get("code")
        if not code:
            return Response({"error": "Code not provided"}, status=400)

        token_url = "https://accounts.google.com/o/oauth2/token"
        data = {
            "code": code,
            "client_id": settings.GOOGLE_CLIENT_ID,
            "client_secret": settings.GOOGLE_CLIENT_SECRET_KEY,
            "redirect_uri": settings.GOOGLE_REDIRECT_URL,
            "grant_type": "authorization_code",
        }

        token_response = requests.post(token_url, data=data)
        if token_response.status_code != 200:
            return Response({"error": "Failed to fetch access token"}, status=400)

        access_token = token_response.json().get("access_token")

        user_info = requests.get(
            "https://www.googleapis.com/oauth2/v1/userinfo",
            headers={"Authorization": f"Bearer {access_token}"},
        )

        if user_info.status_code != 200:
            return Response({"error": "Failed to fetch user info"}, status=400)

        user_json = user_info.json()
        email = user_json.get("email")
        name = user_json.get("given_name")

        if not email:
            return Response({"error": "Email not found in user info"}, status=400)

        user, created = get_user_model().objects.get_or_create(
            email=email,
            defaults={
                "name": name or "No Name",
                "password": make_password(email),
            },
        )

        # JWT token yaratish
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            }
        )


class RegisterAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get("username")
        email = request.data.get("email")
        password = request.data.get("password")
        confirm_password = request.data.get("confirm_password")

        if not username or not email or not password or not confirm_password:
            return Response(
                {"error": "Barcha maydonlar to‘ldirilishi shart"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if password != confirm_password:
            return Response(
                {"error": "Parollar mos emas"}, status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(email=email).exists():
            return Response(
                {"error": "Bu email bilan foydalanuvchi allaqachon mavjud"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        is_first_user = User.objects.count() == 0

        user = User.objects.create(
            name=username,
            email=email,
            password=make_password(password),
            is_admin=is_first_user,
        )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "message": "Ro‘yxatdan muvaffaqiyatli o‘tdingiz",
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        password = request.data.get("password")
        if not email or not password:
            return Response(
                {"error": "Email va parol kiritilishi kerak"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, email=email, password=password)

        if user is None:
            return Response(
                {"error": "Email yoki parol noto‘g‘ri"},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        # ⬇️ Custom claim qo‘shamiz
        refresh["is_admin"] = user.is_admin

        return Response(
            {
                "message": "Tizimga muvaffaqiyatli kirildi",
                "refresh": str(refresh),
                "access": str(refresh.access_token),
                "is_admin": user.is_admin,  # ⬅️ Frontend uchun qulaylik
            }
        )


class AITestAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        session_key = request.session.session_key
        if not session_key:
            request.session.create()
            session_key = request.session.session_key

        bot_prompt = request.data.get("prompt")
        user_message = request.data.get("message")

        if not bot_prompt:
            return Response(
                {"error": "bot_prompt is required."}, status=status.HTTP_400_BAD_REQUEST
            )
        if not user_message:
            return Response(
                {"error": "user_message is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        os.makedirs(CHAT_DIR, exist_ok=True)
        file_path = os.path.join(CHAT_DIR, f"{session_key}.txt")

        chat_history = []
        if os.path.exists(file_path):
            with open(file_path, "r", encoding="utf-8") as f:
                for line in f:
                    if "USER:" in line:
                        content = line.split("USER:", 1)[1].strip()
                        chat_history.append({"role": "user", "content": content})
                    elif "AI" in line:
                        parts = line.split("):", 1)
                        if len(parts) > 1:
                            content = parts[1].strip()
                            chat_history.append(
                                {"role": "assistant", "content": content}
                            )

        try:
            ai_reply, _ = get_ai_response(bot_prompt, chat_history, user_message)

            with open(file_path, "a", encoding="utf-8") as f:
                f.write(f"[{now()}] USER: {user_message}\n")
                f.write(f"[{now()}] AI (gpt-4): {ai_reply}\n")

            return Response({"reply": ai_reply})

        except Exception as e:
            return Response(
                {"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AIChatAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        session_key = request.session.session_key
        if not session_key:
            request.session.create()
            session_key = request.session.session_key

        # ✅ Limit nazorati
        request_count = request.session.get("request_count", 0)
        if request_count >= MAX_REQUESTS_PER_SESSION:
            return Response(
                {"error": "Request limit reached (30)"},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        request.session["request_count"] = request_count + 1

        # ✅ So‘rovdan kerakli ma'lumotlar
        job_title = request.data.get("job_title")  # Kasb nomi
        user_instruction = request.data.get(
            "instruction"
        )  # Foydalanuvchi yozgan instruction
        user_input = request.data.get("message")

        if not job_title or not user_instruction:
            return Response(
                {"error": "Job title and instruction are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user_input:
            return Response(
                {"error": "Message is required."}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            job = Job.objects.get(title=job_title)
        except Job.DoesNotExist:
            return Response(
                {"error": "Job not found."}, status=status.HTTP_404_NOT_FOUND
            )

        # 🔧 Final prompt yasash
        combined_prompt = f"{job.instruction.strip()}\n{user_instruction.strip()}"

        # 💾 Faylga yozish uchun
        os.makedirs(CHAT_DIR, exist_ok=True)
        file_path = os.path.join(CHAT_DIR, f"{session_key}.txt")

        # 🧠 Oldingi kontekstni olish
        messages = [{"role": "system", "content": combined_prompt}]
        if os.path.exists(file_path):
            with open(file_path, "r", encoding="utf-8") as f:
                for line in f:
                    if "USER:" in line:
                        content = line.split("USER:", 1)[1].strip()
                        messages.append({"role": "user", "content": content})
                    elif "AI" in line:
                        parts = line.split("):", 1)
                        if len(parts) > 1:
                            content = parts[1].strip()
                            messages.append({"role": "assistant", "content": content})

        # ➕ Yangi user message
        messages.append({"role": "user", "content": user_input})

        try:
            ai_reply = chat_with_gpt(combined_prompt, messages)

            # ✅ Javobni yozish
            with open(file_path, "a", encoding="utf-8") as f:
                f.write(f"[{now()}] USER: {user_input}\n")
                f.write(f"[{now()}] AI (gpt): {ai_reply}\n")

            return Response({"reply": ai_reply})

        except Exception as e:
            return Response(
                {"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

@method_decorator(csrf_exempt, name="dispatch")
class TelegramWebhookAPIView(APIView):
    def post(self, request, token):
        chat_id = None  # ⚠️ oldindan e’lon qilamiz, exceptda ishlashi uchun
        try:
            telegram_bot = TelegramBot.objects.filter(bot_token=token).first()
            if not telegram_bot:
                return Response({"error": "Bot not found"}, status=404)

            bot = telegram_bot.bot  # asosiy Bot modeli

            # ✅ Bot pauzada bo‘lsa, javob qaytarmaymiz
            if bot.is_paused:
                return Response(
                    {"status": "bot is paused, no response sent"}, status=200
                )

            data = request.data
            message = data.get("message")
            if not message:
                return Response({"error": "No message found"}, status=400)

            chat_id = str(message["chat"]["id"])
            user_text = message.get("text", "")

            # ✅ Foydalanuvchi ma'lumotlari
            username = message["chat"].get("username") or None
            first_name = message["chat"].get("first_name") or None

            # 🧠 Tarixni olish
            chat_history = build_chat_history(telegram_bot, chat_id)

            # 📥 Foydalanuvchi xabarini saqlash
            TelegramConversation.objects.create(
                chat_id=chat_id,
                user=bot.user,
                bot=telegram_bot,
                is_user=True,
                message_text=user_text,
                username=username,
                first_name=first_name,
            )

            # 🤖 AI javobi
            ai_message, _ = get_ai_response(bot.bot_prompt, chat_history, user_text)

            delay_seconds = bot.response_delay_seconds or 0
            sleep(delay_seconds)

            # 🔢 Token usage ni TelegramBot modelida +1 qilamiz
            telegram_bot.token_usage += 1
            telegram_bot.save()

            # 📤 AI javobini bazaga saqlash
            TelegramConversation.objects.create(
                chat_id=chat_id,
                user=bot.user,
                bot=telegram_bot,
                is_user=False,
                message_text=ai_message,
                username=username,
                first_name=first_name,
            )

            # ✉️ Telegramga javob yuborish
            requests.post(
                f"https://api.telegram.org/bot{token}/sendMessage",
                json={"chat_id": chat_id, "text": ai_message},
            )

        except Exception as e:
            # ⚠️ chat_id mavjud bo‘lmasa ham xatolik yuborish uchun himoya
            if chat_id:
                try:
                    requests.post(
                        f"https://api.telegram.org/bot{token}/sendMessage",
                        json={"chat_id": chat_id, "text": f"❌ Xatolik: {str(e)}"},
                    )
                except:
                    pass
            print("❌ Telegram Webhook Error:", e)

        return Response({"status": "ok"})

class AddBotAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        bot_name = request.data.get("bot_name", "").strip()
        instructions = request.data.get("instructions", "").strip()
        delay = request.data.get("response_delay_seconds", 0)

        telegram_token = request.data.get("bot_token", "").strip()
        insta_token = request.data.get("insta_token", "").strip()

        # ✅ yangi maydonlar
        insta_username = request.data.get("insta_username", "").strip()
        insta_account_type = request.data.get("insta_account_type", "").strip()
        insta_id = request.data.get("insta_id", "").strip()

        # ❗ majburiy maydonlar
        if not bot_name or not instructions:
            return Response(
                {"detail": "Fields bot_name and instructions are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not telegram_token and not insta_token:
            return Response(
                {
                    "detail": "You must provide at least one integration: Telegram or Instagram."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # === 1. Asosiy Bot yaratish ===
        bot = Bot.objects.create(
            user_id=request.user.id,
            bot_name=bot_name,
            bot_prompt=instructions,
            response_delay_seconds=int(delay),
        )

        # === 2. Agar Telegram token berilgan bo‘lsa ===
        if telegram_token:
            if TelegramBot.objects.filter(bot_token=telegram_token).exists():
                return Response(
                    {"detail": "Bot with this Telegram token already exists."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            bot_username = validate_telegram_bot_token(telegram_token)
            if not bot_username:
                return Response(
                    {"detail": "Invalid Telegram bot token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            tg_bot = TelegramBot.objects.create(
                bot=bot,
                bot_token=telegram_token,
            )

            webhook_url = f"https://www.extra-gpt.com//api/telegram/webhook/{telegram_token}/"
            webhook_response = set_telegram_webhook(telegram_token, webhook_url)

            if not webhook_response.ok:
                return Response(
                    {
                        "detail": "Bot saved, but Telegram webhook set failed.",
                        "hook_error": webhook_response.text,
                    },
                    status=status.HTTP_206_PARTIAL_CONTENT,
                )

        # === 3. Agar Instagram token berilgan bo‘lsa ===
        if insta_token:
            InstaAccess.objects.create(
                bot=bot,
                token=insta_token,
                username=insta_username or None,
                account_type=insta_account_type or None,
                insta_id=insta_id or None,
            )

        return Response(
            {
                "detail": f"Bot '{bot_name}' added successfully!",
                "has_telegram": bool(telegram_token),
                "has_instagram": bool(insta_token),
            },
            status=status.HTTP_201_CREATED,
        )


# ===================== BOT API’LAR YANGILANGAN ======================


class ListMyBotsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        bots = Bot.objects.filter(user_id=request.user)
        result = []

        for bot in bots:
            telegram_bot = TelegramBot.objects.filter(bot=bot).first()
            insta_acc = InstaAccess.objects.filter(bot=bot).first()

            result.append(
                {
                    "bot_id": bot.id,
                    "bot_name": bot.bot_name,
                    "bot_prompt": bot.bot_prompt,
                    "response_delay_seconds": bot.response_delay_seconds,
                    "has_telegram": bool(telegram_bot),
                    "has_instagram": bool(insta_acc),
                    "instagram_id": getattr(insta_acc, "insta_id", None),
                    "telegram_username": getattr(telegram_bot, "bot_token", None),
                    "is_paused": getattr(telegram_bot, "is_paused", False),
                }
            )
        return Response(result)


class UpdateBotAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, bot_id):
        try:
            bot = Bot.objects.get(id=bot_id, user_id=request.user)
        except Bot.DoesNotExist:
            return Response(
                {"error": "Bot topilmadi"}, status=status.HTTP_404_NOT_FOUND
            )

        updated = False

        # === Bot asosiy maydonlari ===
        if "bot_name" in request.data:
            bot.bot_name = request.data["bot_name"]
            updated = True

        if "bot_prompt" in request.data:
            bot.bot_prompt = request.data["bot_prompt"]
            updated = True

        if "response_delay_seconds" in request.data:
            try:
                bot.response_delay_seconds = int(request.data["response_delay_seconds"])
                updated = True
            except (ValueError, TypeError):
                return Response(
                    {"error": "response_delay_seconds butun son bo‘lishi kerak"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # === Telegram bog‘langan bo‘lsa ===
        telegram_bot = TelegramBot.objects.filter(bot=bot).first()

        # pause status
        if "is_paused" in request.data:
            val = request.data["is_paused"]
            if isinstance(val, bool):
                bot.is_paused = val
            elif isinstance(val, str):
                bot.is_paused = val.lower() in ["true", "1"]
            updated = True

        # === Telegram token yangilansa (yoki bor bo‘lsa, webhook check) ===
        if "bot_token" in request.data:
            new_token = request.data["bot_token"].strip()
            if not new_token:
                return Response(
                    {"error": "Telegram bot token bo‘sh bo‘lmasligi kerak"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Token o‘zgargan bo‘lsa — yangilaymiz yoki yaratamiz
            if not telegram_bot:
                telegram_bot = TelegramBot.objects.create(bot=bot, bot_token=new_token)
            else:
                telegram_bot.bot_token = new_token
                telegram_bot.save()

            # 1️⃣ Bot tokenni tekshiramiz
            bot_username = validate_telegram_bot_token(new_token)
            if not bot_username:
                return Response(
                    {"error": "Yaroqsiz Telegram bot token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # 2️⃣ Webhook holatini tekshiramiz
            get_webhook_url = f"https://api.telegram.org/bot{new_token}/getWebhookInfo"
            webhook_info = requests.get(get_webhook_url).json()

            is_connected = webhook_info.get("ok") and webhook_info["result"].get("url")

            if not is_connected:
                # 3️⃣ Agar webhook ulanmagan bo‘lsa, qayta ulaymiz
                webhook_url = f"https://www.extra-gpt.com//api/telegram/webhook/{new_token}/"
                response = set_telegram_webhook(new_token, webhook_url)
                if not response.ok:
                    return Response(
                        {
                            "error": "Webhook ulanmagan, va qayta ulashda xatolik bo‘ldi.",
                            "telegram_error": response.text,
                        },
                        status=status.HTTP_206_PARTIAL_CONTENT,
                    )

            updated = True

        # === Instagram ma'lumotlarini yangilash ===
        if "insta_id" in request.data or "insta_token" in request.data:
            insta_id = request.data.get("insta_id")
            insta_token = request.data.get("insta_token")
            insta_username = request.data.get("insta_username")
            insta_account_type = request.data.get("insta_account_type")

            if insta_id or insta_token:
                insta_access, _ = InstaAccess.objects.get_or_create(bot=bot)
                if insta_id:
                    insta_access.insta_id = insta_id
                if insta_token:
                    insta_access.token = insta_token
                if insta_username:
                    insta_access.username = insta_username
                if insta_account_type:
                    insta_access.account_type = insta_account_type
                insta_access.save()
            else:
                InstaAccess.objects.filter(bot=bot).delete()
            updated = True

        if not updated:
            return Response(
                {"error": "Yangilash uchun hech narsa yuborilmadi"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        bot.save()
        return Response({"message": "Bot ma'lumotlari yangilandi"})




class DeleteBotAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, bot_id):
        try:
            bot = Bot.objects.get(id=bot_id, user_id=request.user)
        except Bot.DoesNotExist:
            return Response({"error": "Bot topilmadi"}, status=404)

        # Bilan bog‘langan child’larni ham o‘chirib tashlaymiz
        TelegramBot.objects.filter(bot=bot).delete()
        InstaAccess.objects.filter(bot=bot).delete()
        bot.delete()

        return Response(
            {"message": "Bot va unga bog‘langan barcha integratsiyalar o‘chirildi"}
        )


class ConversationsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        bots = Bot.objects.filter(user_id=user)
        result = []

        for bot in bots:
            telegram_bot = TelegramBot.objects.filter(bot=bot).first()
            instagram_bot = InstaAccess.objects.filter(bot=bot).first()  # ✅ InstaAccess o‘rniga

            if not telegram_bot and not instagram_bot:
                continue

            bot_data = {
                "bot_name": bot.bot_name,
                "bot_prompt": bot.bot_prompt,
                "chats": [],
            }

            # ======= TELEGRAM CHATLAR =======
            if telegram_bot:
                chat_ids = (
                    TelegramConversation.objects.filter(bot=telegram_bot)
                    .values_list("chat_id", flat=True)
                    .distinct()
                )

                for chat_id in chat_ids:
                    conversations = TelegramConversation.objects.filter(
                        bot=telegram_bot, chat_id=chat_id
                    ).order_by("timestamp")

                    messages = []
                    for conv in conversations:
                        messages.append(
                            {
                                "sender": "user" if conv.is_user else "ai",
                                "message_text": conv.message_text,
                                "timestamp": conv.timestamp.isoformat(),
                            }
                        )

                    last_user_msg = (
                        conversations.filter(is_user=True).order_by("-timestamp").first()
                    )
                    bot_data["chats"].append(
                        {
                            "chat_id": chat_id,
                            "username": last_user_msg.username if last_user_msg else None,
                            "first_name": last_user_msg.first_name
                            if last_user_msg
                            else None,
                            "messages": messages,
                        }
                    )

            # ======= INSTAGRAM CHATLAR =======
            if instagram_bot:
                ig_chat_ids = (
                    InstagramConversation.objects.filter(bot=bot)
                    .values_list("chat_id", flat=True)
                    .distinct()
                )

                for chat_id in ig_chat_ids:
                    ig_conversations = InstagramConversation.objects.filter(
                        bot=bot, chat_id=chat_id
                    ).order_by("timestamp")
                    ig_messages = []
                    for conv in ig_conversations:
                        ig_messages.append(
                            {
                                "sender": "user" if conv.is_user else "ai",
                                "message_text": conv.message_text,
                                "timestamp": conv.timestamp.isoformat(),
                            }
                        )

                    last_ig_user_msg = (
                        ig_conversations.filter(is_user=True)
                        .order_by("-timestamp")
                        .first()
                    )

                    bot_data["chats"].append(
                        {
                            "chat_id": chat_id,
                            "username": chat_id,  # ✅ InstaAccess dan username
                            "first_name": None,
                            "messages": ig_messages,
                        }
                    )

            result.append(bot_data)

        return Response(result)


class DashboardAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        bots = Bot.objects.filter(user_id=user)

        # Faqat TelegramBot'lar orqali usage ni hisoblaymiz
        telegram_bots = TelegramBot.objects.filter(bot__in=bots)
        total_token_usage = (
            telegram_bots.aggregate(Sum("token_usage"))["token_usage__sum"] or 0
        )

        unique_conversations = (
            TelegramConversation.objects.filter(user=user)
            .values("chat_id")
            .distinct()
            .count()
        )

        return Response(
            {
                "your_bots": bots.count(),
                "conversations": unique_conversations,
                "total_spending": round(total_token_usage * 0.02, 2),
                "api_usage": total_token_usage,
            }
        )


class JobListAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        jobs = Job.objects.all().order_by("id")
        job_data = [
            {"id": job.id, "title": job.title, "instruction": job.instruction}
            for job in jobs
        ]
        return Response(job_data)
