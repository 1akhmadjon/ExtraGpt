from django.urls import path

from main.admin import UserListForAdminAPIView, UpdateUserByAdminAPIView, UserBotsAPIView, UpdateBotByAdminAPIView, \
    JobCreateAPIView, JobManageAPIView, DeleteUserByAdminAPIView, DashboardAdminAPIView
from main.insta_api import  InstagramLoginURLView, InstagramAuthView, InstagramWebhookAPIView
from main.views import (
    # HTML sahifalar (template views)
    home_view, register_view, login_view,
    playground_view, dashboard_view, addbot_view,
    mybots_view, tables_view, integrations_view, main_view,
    conversations_view, editbot_view,
    admin_view,

    # Auth va Google OAuth
    GoogleLoginURLView, GoogleAuthView,
    RegisterAPIView, LoginAPIView,

    # Botlar va Chat API
    AIChatAPIView, AddBotAPIView, ListMyBotsAPIView, TelegramWebhookAPIView, ConversationsAPIView, UpdateBotAPIView,
    DeleteBotAPIView, DashboardAPIView, AITestAPIView, JobListAPIView
)
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    # 🏠 Bosh sahifa
    path('', home_view, name='home'),
    path('api/dashboard/', DashboardAPIView.as_view(), name='dashboard'),

    # ADMIN Apilari
    path("admin/dashboard/", DashboardAdminAPIView.as_view(), name="admin-dashboard"),
    path('admin/users/', UserListForAdminAPIView.as_view()),
    path('admin/users/<int:user_id>/update/', UpdateUserByAdminAPIView.as_view()),
    path("admin/users/<int:user_id>/delete/", DeleteUserByAdminAPIView.as_view(), name="delete-user"),
    path('admin/users/<int:user_id>/bots/', UserBotsAPIView.as_view()),
    path('admin/bots/<int:bot_id>/update/', UpdateBotByAdminAPIView.as_view()),
    path('admin/jobs/create/', JobCreateAPIView.as_view()),   # POST - yangi job yaratish
    path('admin/jobs/', JobManageAPIView.as_view()),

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
    path('admin/', admin_view, name='admin'),
    # 🎮 Simpler URLs for dashboard and other pages
    path('dashboard/', dashboard_view, name='dashboard'),
    path('mybots/', mybots_view, name='my_bots'),
    path('addbot/', addbot_view, name='addbot'),
    path('conversations/', conversations_view, name='conversations'),
    path('addbot/tables/', tables_view, name='tables'),
    path('addbot/main/', main_view, name='main'),
    path('addbot/integrations/', integrations_view, name='integrations'),
    path('editbot/<int:bot_id>/', editbot_view, name='editbot'),

    # 📲 API endpoints

    # Auth APIs
    path('api/register/', RegisterAPIView.as_view(), name='api-register'),
    path('api/login/', LoginAPIView.as_view(), name='api-login'),

    # Chat API
    path("api/ai-chat/", AIChatAPIView.as_view(), name="ai_chat"),
    path("api/ai-test/", AITestAPIView.as_view(), name="ai_chat"),

    # Telegram Bot APIs
    path('api/add-bot/', AddBotAPIView.as_view(), name='add-bot'),
    path('api/my-bots/', ListMyBotsAPIView.as_view(), name='my-bots'),
    path('api/telegram/webhook/<str:token>/', TelegramWebhookAPIView.as_view(), name='telegram_webhook_api'),
    path('api/user/bots/chats/', ConversationsAPIView.as_view(), name='user_bots_chats_api'),
    path('api/user/bots/update/<int:bot_id>/', UpdateBotAPIView.as_view(), name='update-bot'),
    path('api/user/bots/delete/<int:bot_id>/', DeleteBotAPIView.as_view(), name='delete-bot'),

    path('api/jobs/', JobListAPIView.as_view(), name='job-list'),

    #Instagram Login APIs
    path('webhook/', InstagramWebhookAPIView.as_view(), name='instagram_webhook'),
    path('login/instagram', InstagramLoginURLView.as_view(), name='instagram_login'),
    path('auth/instagram', InstagramAuthView.as_view(), name='instagram_auth'),

]
