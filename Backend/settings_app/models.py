from django.db import models
from django.contrib.auth.models import User


class UserSettings(models.Model):
    THEME_CHOICES = [
        ("LIGHT", "Light"),
        ("DARK", "Dark"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="settings"
    )

    theme = models.CharField(
        max_length=10,
        choices=THEME_CHOICES,
        default="LIGHT"
    )

    notifications = models.BooleanField(
        default=True
    )

    email_alerts = models.BooleanField(
        default=True
    )

    currency = models.CharField(
        max_length=10,
        default="INR"
    )

    language = models.CharField(
        max_length=30,
        default="English"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return self.user.username