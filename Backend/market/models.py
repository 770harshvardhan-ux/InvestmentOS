from django.db import models
from django.contrib.auth.models import User


class Stock(models.Model):
    symbol = models.CharField(max_length=20, unique=True)
    company = models.CharField(max_length=100)
    sector = models.CharField(max_length=50)

    current_price = models.DecimalField(max_digits=12, decimal_places=2)
    previous_close = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.symbol} - {self.company}"


class Transaction(models.Model):
    ORDER_TYPES = (
        ("BUY", "BUY"),
        ("SELL", "SELL"),
    )

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="transactions"
    )

    stock = models.ForeignKey(
        Stock,
        on_delete=models.CASCADE
    )

    order_type = models.CharField(
        max_length=10,
        choices=ORDER_TYPES
    )

    quantity = models.PositiveIntegerField()

    price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    brokerage = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    stt = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    total = models.DecimalField(
        max_digits=14,
        decimal_places=2
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.user.username} - {self.order_type} {self.stock.symbol}"