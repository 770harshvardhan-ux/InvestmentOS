from django.urls import path

from .views import (
    portfolio,
    portfolio_transactions,
    trade,
)

urlpatterns = [

    path(
        "",
        portfolio,
        name="portfolio"
    ),

    path(
        "transactions/",
        portfolio_transactions,
        name="portfolio_transactions"
    ),

    path(
        "trade/",
        trade,
        name="trade"
    ),
]