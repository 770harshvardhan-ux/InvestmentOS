from django.db import models
from django.contrib.auth.models import User


class JournalEntry(models.Model):

    STATUS_CHOICES = [
        ("Holding", "Holding"),
        ("Sold", "Sold"),
        ("Watching", "Watching"),
    ]

    OUTCOME_CHOICES = [
        ("Profit", "Profit"),
        ("Loss", "Loss"),
        ("Pending", "Pending"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="journal_entries"
    )

    company = models.CharField(
        max_length=200,
        default=""
    )

    symbol = models.CharField(
        max_length=50,
        default=""
    )

    sector = models.CharField(
        max_length=50,
        default="IT"
    )
    date = models.DateField(null=True, blank=True)

    buy_reason = models.TextField(blank=True)
    thesis = models.TextField(blank=True)

    target = models.CharField(max_length=50, blank=True)
    stop_loss = models.CharField(max_length=50, blank=True)
    holding_period = models.CharField(max_length=50, blank=True)

    risk_level = models.CharField(
        max_length=20,
        default="Low"
    )

    tags = models.CharField(
        max_length=500,
        blank=True
    )

    notes = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Holding"
    )

    outcome = models.CharField(
        max_length=20,
        choices=OUTCOME_CHOICES,
        default="Pending"
    )

    pnl = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.user.username} - {self.company}"