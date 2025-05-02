from django.urls import path, include
from main.views import home_view, register_view, login_view, GoogleLoginURLView, GoogleAuthView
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
]