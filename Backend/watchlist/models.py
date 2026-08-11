from django.db import models
from django.contrib.auth.models import User
from market.models import Stock


class WatchlistItem(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="watchlist_items"
    )

    stock = models.ForeignKey(
        Stock,
        on_delete=models.CASCADE,
        related_name="watchlist_items"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "stock")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username} - {self.stock.symbol}"