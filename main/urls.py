from django.urls import path
from main.views import (
    # HTML sahifalar (template views)
    home_view, register_view, login_view,
    playground_view, dashboard_view, addbot_view,
    mybots_view, tables_view, integrations_view, main_view,
    conversations_view,

    # Auth va Google OAuth
    GoogleLoginURLView, GoogleAuthView,
    RegisterAPIView, LoginAPIView,

    # Botlar va Chat API
    AIChatAPIView, AddBotAPIView, ListMyBotsAPIView, TelegramWebhookAPIView, ConversationsAPIView, UpdateBotAPIView,
    DeleteBotAPIView
)
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    # 🏠 Bosh sahifa
    path('', home_view, name='home'),

    # 👤 Foydalanuvchi ro'yxatdan o'tish / login
    path('register/', register_view, name='register'),
    path('login/', login_view, name='login'),

    # 🔐 Google OAuth
    path('login/google/', GoogleLoginURLView.as_view(), name='google-login-url'),
    path('auth/google', GoogleAuthView.as_view(), name='google-auth'),

    # 🔑 JWT token olish va yangilash
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # 🎮 Playground sahifalari (frontend HTML sahifalar)
    path('playground/', playground_view, name='playground'),
    path('playground/dashboard/', dashboard_view, name='dashboard'),
    path('playground/mybots/', mybots_view, name='my_bots'),
    path('playground/addbot/', addbot_view, name='addbot'),
    path('playground/conversations/', conversations_view, name='conversations'),
    path('playground/addbot/tables/', tables_view, name='tables'),
    path('playground/addbot/main/', main_view, name='main'),
    path('playground/addbot/integrations/', integrations_view, name='integrations'),

    # 📲 API endpoints

    # Auth APIs
    path('api/register/', RegisterAPIView.as_view(), name='api-register'),
    path('api/login/', LoginAPIView.as_view(), name='api-login'),

    # Chat API
    path("api/ai-chat/", AIChatAPIView.as_view(), name="ai_chat"),

    # Telegram Bot APIs
    path('api/add-bot/', AddBotAPIView.as_view(), name='add-bot'),
    path('api/my-bots/', ListMyBotsAPIView.as_view(), name='my-bots'),
    path('api/telegram/webhook/<str:token>/', TelegramWebhookAPIView.as_view(), name='telegram_webhook_api'),
    path('api/user/bots/chats/', ConversationsAPIView.as_view(), name='user_bots_chats_api'),
    path('api/user/bots/update/<int:bot_id>/', UpdateBotAPIView.as_view(), name='update-bot'),
    path('api/user/bots/delete/<int:bot_id>/', DeleteBotAPIView.as_view(), name='delete-bot'),
]
