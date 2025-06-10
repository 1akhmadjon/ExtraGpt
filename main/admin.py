from django.db.models import Sum
from django.shortcuts import render, redirect
import requests
import os
import openai
from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.views.decorators.csrf import csrf_exempt
from django.utils.timezone import now
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model, authenticate
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from main.models import User, TelegramBot, Job, TelegramConversation
from main.utils import IsAdminPermission


class UpdateUserByAdminAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, user_id):
        try:
            user = User.objects.get(id=user_id, is_admin=False)
        except User.DoesNotExist:
            return Response({"error": "Foydalanuvchi topilmadi"}, status=404)

        updated = False

        name = request.data.get("name")
        email = request.data.get("email")

        if name and name != user.name:
            user.name = name
            updated = True

        if email and email != user.email:
            # Email uniqueness check
            if User.objects.filter(email=email).exclude(id=user_id).exists():
                return Response({"error": "Bu email boshqa foydalanuvchi tomonidan foydalanilmoqda"}, status=400)
            user.email = email
            updated = True

        if not updated:
            return Response({"message": "Hech qanday o‘zgarish topilmadi"}, status=400)

        user.save()
        return Response({"message": "Foydalanuvchi muvaffaqiyatli yangilandi"}, status=200)



class DashboardAdminAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def get(self, request):
        total_users = User.objects.filter(is_admin=False).count()
        total_bots = TelegramBot.objects.count()

        # Har bir chat_id unikal bo‘lishi uchun
        total_conversations = TelegramConversation.objects.values('chat_id').distinct().count()

        total_token_usage = TelegramBot.objects.aggregate(
            total=Sum('token_usage')
        )['total'] or 0

        total_spending = round(total_token_usage * 0.02, 2)

        return Response({
            "total_users": total_users,
            "total_bots": total_bots,
            "total_conversations": total_conversations,
            "total_token_usage": total_token_usage,
            "total_spending": total_spending
        })



class DeleteUserByAdminAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def delete(self, request, user_id):
        try:
            user = User.objects.get(id=user_id, is_admin=False)
        except User.DoesNotExist:
            return Response({"error": "Foydalanuvchi topilmadi"}, status=404)

        user.delete()
        return Response({"message": "Foydalanuvchi muvaffaqiyatli o‘chirildi"}, status=200)



class UserListForAdminAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def get(self, request):
        users = User.objects.filter(is_admin=False).values('id', 'name', 'email')

        if not users:
            return Response({"error": "Hech qanday foydalanuvchi topilmadi"}, status=404)

        return Response(list(users), status=200)



class UserBotsAPIView(APIView):
    permission_classes = [IsAuthenticated, IsAdminPermission]

    def get(self, request, user_id):
        # Avval user mavjudligini tekshiramiz
        if not User.objects.filter(id=user_id, is_admin=False).exists():
            return Response({"error": "Foydalanuvchi topilmadi"}, status=404)

        bots = TelegramBot.objects.filter(user_id=user_id).values(
            "id",
            "bot_name",
            "bot_token",
            "bot_prompt",
            "response_delay_seconds",
            "is_paused"
        )

        if not bots:
            return Response({"error": "Ushbu foydalanuvchiga biriktirilgan botlar yo'q"}, status=404)

        return Response(list(bots), status=200)



class UpdateBotByAdminAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def patch(self, request, bot_id):
        try:
            bot = TelegramBot.objects.get(id=bot_id)
        except TelegramBot.DoesNotExist:
            return Response({"error": "Bot topilmadi"}, status=status.HTTP_404_NOT_FOUND)

        updated = False

        if 'bot_name' in request.data:
            bot.bot_name = request.data['bot_name']
            updated = True

        if 'bot_prompt' in request.data:
            bot.bot_prompt = request.data['bot_prompt']
            updated = True

        if 'bot_token' in request.data:
            new_token = request.data['bot_token']
            if TelegramBot.objects.filter(bot_token=new_token).exclude(id=bot.id).exists():
                return Response({"error": "Bu token boshqa botga allaqachon biriktirilgan"},
                                status=status.HTTP_400_BAD_REQUEST)
            bot.bot_token = new_token
            updated = True

        if 'response_delay_seconds' in request.data:
            try:
                bot.response_delay_seconds = int(request.data['response_delay_seconds'])
                updated = True
            except (ValueError, TypeError):
                return Response({"error": "response_delay_seconds butun son bo'lishi kerak"},
                                status=status.HTTP_400_BAD_REQUEST)

        if 'is_paused' in request.data:
            bot.is_paused = bool(request.data['is_paused'])
            updated = True

        if not updated:
            return Response({"error": "Yangilash uchun hech qanday maydon berilmadi"},
                            status=status.HTTP_400_BAD_REQUEST)

        bot.save()
        return Response({"message": "Bot ma'lumotlari yangilandi"}, status=200)



class JobCreateAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def post(self, request):
        title = request.data.get("title")
        instruction = request.data.get("instruction")

        if not title or not instruction:
            return Response({"error": "Title and instruction are required."}, status=status.HTTP_400_BAD_REQUEST)

        title = title.strip()
        instruction = instruction.strip()

        if len(title) == 0 or len(instruction) == 0:
            return Response({"error": "Title and instruction cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)

        job = Job.objects.create(title=title, instruction=instruction)
        return Response({
            "id": job.id,
            "title": job.title,
            "instruction": job.instruction
        }, status=status.HTTP_201_CREATED)



class JobManageAPIView(APIView):
    permission_classes = [IsAdminPermission]

    def get(self, request):
        jobs = Job.objects.all()
        job_list = [{"id": job.id, "title": job.title, "instruction": job.instruction} for job in jobs]
        return Response(job_list)

    def patch(self, request):
        job_id = request.data.get("id")
        if not job_id:
            return Response({"error": "Job id is required for update."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            job = Job.objects.get(id=job_id)
        except Job.DoesNotExist:
            return Response({"error": "Job not found."}, status=status.HTTP_404_NOT_FOUND)

        title = request.data.get('title')
        instruction = request.data.get('instruction')
        updated = False

        if title is not None:
            title = title.strip()
            if len(title) == 0:
                return Response({"error": "Title cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)
            job.title = title
            updated = True

        if instruction is not None:
            instruction = instruction.strip()
            if len(instruction) == 0:
                return Response({"error": "Instruction cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)
            job.instruction = instruction
            updated = True

        if not updated:
            return Response({"error": "No valid fields provided to update."}, status=status.HTTP_400_BAD_REQUEST)

        job.save()
        return Response({
            "id": job.id,
            "title": job.title,
            "instruction": job.instruction
        })

    def delete(self, request):
        job_id = request.data.get("id")
        if not job_id:
            return Response({"error": "Job id is required for delete."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            job = Job.objects.get(id=job_id)
        except Job.DoesNotExist:
            return Response({"error": "Job not found."}, status=status.HTTP_404_NOT_FOUND)

        job.delete()
        return Response({"message": "Job successfully deleted."}, status=status.HTTP_204_NO_CONTENT)