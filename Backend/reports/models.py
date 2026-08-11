from django.db import models
from django.contrib.auth.models import User


class Report(models.Model):
    REPORT_TYPES = (
        ("DAILY", "Daily"),
        ("WEEKLY", "Weekly"),
        ("MONTHLY", "Monthly"),
        ("YEARLY", "Yearly"),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="reports"
    )

    report_type = models.CharField(
        max_length=20,
        choices=REPORT_TYPES,
        default="MONTHLY"
    )

    total_investment = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0
    )

    current_value = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0
    )

    profit_loss = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0
    )

    return_percentage = models.DecimalField(
        max_digits=8,
        decimal_places=2,
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.user.username} - {self.report_type}"
