import os

import openai
from django.conf import settings

openai.api_key = os.getenv("OPENAI_API_KEY")

def get_ai_response(bot_prompt, chat_history, user_message):
    messages = [{"role": "system", "content": bot_prompt or "You are a helpful assistant."}]
    messages += chat_history
    messages.append({"role": "user", "content": user_message})

    response = openai.ChatCompletion.create(
        model="gpt-4",
        messages=messages,
        max_tokens=500
    )

    reply = response.choices[0].message.content
    usage = response.usage
    total_tokens = usage.prompt_tokens + usage.completion_tokens

    return reply, total_tokens
