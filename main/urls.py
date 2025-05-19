from django.urls import path, include
from main.views import home_view, register_view, login_view, playground_view, dashboard_view, addbot_view, mybots_view, tables_view, integrations_view, main_view, GoogleLoginURLView, GoogleAuthView
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

urlpatterns = [
    path('',home_view, name='home'),
    path('register/',register_view, name='register'),
    path('login/',login_view,name='login'),
    path('auth/google/', GoogleLoginURLView.as_view(), name='google-login-url'),
    path('auth/google', GoogleAuthView.as_view(), name='google-auth'),
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('playground/', playground_view, name='playground'),
    path('playground/dashboard/', dashboard_view, name='dashboard'),
    path('playground/mybots/', mybots_view, name='my_bots'),
    path('playground/addbot/', addbot_view, name='addbot'),
    path('playground/addbot/tables/', tables_view, name='tables'),
    path('playground/addbot/main/', main_view, name='main'),
    path('playground/addbot/integrations/', integrations_view, name='integrations')
]
