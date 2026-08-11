from django.db import models
from django.contrib.auth.models import User
from market.models import Stock


class Portfolio(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="portfolio"
    )

    available_cash = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=1000000
    )

    total_value = models.DecimalField(
        max_digits=15,
        decimal_places=2,
        default=0
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return self.user.username


class Holding(models.Model):
    portfolio = models.ForeignKey(
        Portfolio,
        on_delete=models.CASCADE,
        related_name="holdings"
    )

    stock = models.ForeignKey(
        Stock,
        on_delete=models.CASCADE
    )

    quantity = models.PositiveIntegerField()

    buy_price = models.DecimalField(
        max_digits=12,
        decimal_places=2
    )

    class Meta:
        unique_together = ("portfolio", "stock")

    def __str__(self):
        return f"{self.portfolio.user.username} - {self.stock.symbol}"