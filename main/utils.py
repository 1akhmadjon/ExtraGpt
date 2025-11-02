import logging

import requests

from .models import TelegramConversation, InstagramConversation
from rest_framework.permissions import BasePermission




class IsAdminPermission(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_admin)




def build_chat_history(bot, chat_id):
    history = TelegramConversation.objects.filter(
        bot=bot, chat_id=chat_id
    ).order_by('-timestamp')[:10]

    messages = []
    for msg in reversed(history):
        role = 'user' if msg.is_user else 'assistant'
        messages.append({"role": role, "content": msg.message_text})
    return messages


def build_instagram_chat_history(bot, chat_id):
    history = InstagramConversation.objects.filter(
        bot=bot, chat_id=chat_id
    ).order_by('-timestamp')[:10]

    messages = []
    for msg in reversed(history):
        role = 'user' if msg.is_user else 'assistant'
        messages.append({"role": role, "content": msg.message_text})
    return messages



def validate_telegram_bot_token(bot_token):
    response = requests.get(f"https://api.telegram.org/bot{bot_token}/getMe")
    if not response.ok or not response.json().get("ok"):
        return None
    return response.json()["result"]["username"]

def set_telegram_webhook(bot_token, webhook_url):
    response = requests.post(
        f"https://api.telegram.org/bot{bot_token}/setWebhook",
        data={'url': webhook_url}
    )
    return response

def send_instagram_message(recipient_id, message_text, access_token):
    url = "https://graph.instagram.com/v17.0/me/messages"
    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }
    data = {
        "messaging_product": "instagram",
        "recipient": {"id": recipient_id},
        "message": {"text": message_text},
        "metadata": "by_bot"
    }

    try:
        response = requests.post(url, headers=headers, json=data)
        # print(f"📤 Sent message to IG user {recipient_id}, status: {response.status_code}")
        if response.status_code != 200:
            print("📛 ERROR Response:", response.text)
    except Exception as e:
        logging.exception("Instagram Send Error")