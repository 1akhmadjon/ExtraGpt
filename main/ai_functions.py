import os

import openai
from openai.error import OpenAIError, RateLimitError, Timeout, APIError, AuthenticationError
from dotenv import load_dotenv
from django.conf import settings
import google.generativeai as genai

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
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



def chat_with_gpt(prompt: str, messages: list) -> str:
    full_messages = [{"role": "system", "content": prompt}] + messages[1:]

    try:
        response = openai.ChatCompletion.create(
            model="gpt-4",
            messages=full_messages,
            temperature=0.7,
            max_tokens=1024,
            top_p=1.0,
            frequency_penalty=0.0,
            presence_penalty=0.0
        )
        return response.choices[0].message.content.strip()

    except RateLimitError:
        return "⚠️ Hozircha juda ko'p so‘rov yuborildi. Iltimos, biroz kutib qayta urinib ko‘ring."
    except AuthenticationError:
        return "❌ API kalitida muammo bor. Administratorga murojaat qiling."
    except Timeout:
        return "⌛ So‘rov vaqti tugadi. Qayta urinib ko‘ring."
    except APIError as api_err:
        return f"❗ GPT xizmatida xatolik: {str(api_err)}"
    except OpenAIError as e:
        return f"⚠️ AI bilan bog‘liq noaniq xatolik: {str(e)}"
    except Exception as general_err:
        return f"❌ Kutilmagan xatolik yuz berdi: {str(general_err)}"



def chat_with_gemini(prompt: str, messages: list) -> str:
    try:
        model = genai.GenerativeModel("models/gemini-1.5-pro-latest")

        history = f"System: {prompt}\n" + "\n".join(
            [f"{m['role'].capitalize()}: {m['content']}" for m in messages if m['role'] != 'system']
        )

        response = model.generate_content(history)
        return response.text.strip()

    except Exception as e:
        return f"Xatolik yuz berdi: {str(e)}"




def chat_with_deepseek(prompt: str, messages: list) -> str:
    openai.api_key = os.getenv("DEEPSEEK_API_KEY")
    openai.api_base = "https://api.deepseek.com/v1"

    full_messages = [{"role": "system", "content": prompt}] + messages[1:]

    response = openai.ChatCompletion.create(
        model="deepseek-chat",
        messages=full_messages
    )
    return response.choices[0].message["content"].strip()

