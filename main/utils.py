import requests

from .models import TelegramConversation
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


def send_instagram_message(user_id, text, access_token):
    url = f"https://graph.facebook.com/v19.0/me/messages?access_token={access_token}"
    payload = {
        "recipient": {"id": user_id},
        "message": {"text": text}
    }
    response = requests.post(url, json=payload)
    if not response.ok:
        print(f"❌ Instagram message send failed: {response.text}")
    return response
