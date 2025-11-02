from django.contrib.auth.models import AbstractBaseUser, BaseUserManager
from django.db import models

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, name=None):
        if not email:
            raise ValueError("Email is required")
        user = self.model(email=self.normalize_email(email), name=name)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, name=None):
        user = self.create_user(email=email, password=password, name=name)
        user.is_staff = True
        user.is_superuser = True
        user.save(using=self._db)
        return user

class User(AbstractBaseUser):
    name = models.CharField(max_length=150)
    email = models.EmailField(unique=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_admin = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['name']

    def __str__(self):
        return self.email

class Bot(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    bot_name = models.CharField(max_length=100)
    bot_prompt = models.TextField(blank=True)
    response_delay_seconds = models.PositiveIntegerField(default=0)
    is_paused = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.bot_name



class TelegramBot(models.Model):
    bot = models.OneToOneField(Bot, on_delete=models.CASCADE, related_name='telegram')
    bot_token = models.CharField(max_length=100, blank=True, null=True)
    token_usage = models.IntegerField(default=0)

    def __str__(self):
        return f"TG: {self.bot.bot_name}"



class TelegramConversation(models.Model):
    chat_id = models.CharField(max_length=100)  # Typically a string for safety
    username = models.CharField(max_length=150, null=True, blank=True)  # Telegram @username
    first_name = models.CharField(max_length=150, null=True, blank=True)
    user = models.ForeignKey('User', on_delete=models.CASCADE)
    bot = models.ForeignKey('TelegramBot', on_delete=models.CASCADE, blank=True, null=True)
    is_user = models.BooleanField()  # True for user, False for bot/AI
    message_text = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        who = "User" if self.is_user else "Bot"
        return f"{who} [{self.chat_id}]: {self.message_text[:40]}"


class Job(models.Model):
    title = models.CharField(max_length=100, unique=True)
    instruction = models.TextField()

    def __str__(self):
        return self.title



class InstaAccess(models.Model):
    bot = models.OneToOneField(Bot, on_delete=models.CASCADE, related_name='instagram', null=True, blank=True)
    insta_id = models.CharField(max_length=100)
    username = models.CharField(max_length=150, blank=True, null=True)
    account_type = models.CharField(max_length=50, blank=True, null=True)
    token = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"IG: {self.username or self.insta_id}"



class InstagramConversation(models.Model):
    chat_id = models.CharField(max_length=100)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    bot = models.ForeignKey(Bot, on_delete=models.CASCADE, blank=True, null=True)
    is_user = models.BooleanField()  # True = user xabari, False = bot javobi
    message_text = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        who = "User" if self.is_user else "Bot"
        return f"IG {who} [{self.chat_id}]: {self.message_text[:40]}"
