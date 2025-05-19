from django.shortcuts import render
import requests
from django.conf import settings
from django.contrib.auth.hashers import make_password
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User
from rest_framework import status


def home_view(request):

    return render(request,"base.html")

def playground_view(request):
    return render(request, "playground.html")

def register_view(request):
    return render(request,"register.html")
def mybots_view(request):
    return render(request, "my_bots.html")
def dashboard_view(request):
    return render(request, "dashboard.html")
def tables_view(request):
    return render(request, "components/newbotComponents/tables.html")
def integrations_view(request):
    return render(request, "components/newbotComponents/integrations.html")
def main_view(request):
    return render(request, "components/newbotComponents/main.html")
def login_view(request):
    return render(request,"login.html")
def addbot_view(request):
    return render(request, "addbot.html")

class GoogleLoginURLView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        url = (
            "https://accounts.google.com/o/oauth2/auth?"
            f"response_type=code&client_id={settings.GOOGLE_CLIENT_ID}"
            f"&redirect_uri={settings.GOOGLE_REDIRECT_URL}"
            "&scope=openid%20profile%20email&access_type=offline"
        )
        return Response({"url": url})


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
            headers={"Authorization": f"Bearer {access_token}"}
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
            }
        )

        # JWT token yaratish
        refresh = RefreshToken.for_user(user)

        return Response({
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        })
