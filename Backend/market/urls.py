from django.urls import path

from .views import (
    market_data,
    stock_detail,
    search_stocks,
    buy_stock,
    sell_stock,
)

urlpatterns = [

    path(
        "",
        market_data,
        name="market-data"
    ),

    path(
        "search/",
        search_stocks,
        name="search-stocks"
    ),

    path(
        "buy/",
        buy_stock,
        name="buy-stock"
    ),

    path(
        "sell/",
        sell_stock,
        name="sell-stock"
    ),

    path(
        "<str:symbol>/",
        stock_detail,
        name="stock-detail"
    ),
]