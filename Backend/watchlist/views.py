from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User

from market.models import Stock
from .models import WatchlistItem

import json


def get_current_user():
    return User.objects.first()


def serialize_stock(stock, item_id=None):
    current_price = float(stock.current_price)
    previous_close = float(stock.previous_close)

    change = current_price - previous_close

    if previous_close != 0:
        change_pct = (change / previous_close) * 100
    else:
        change_pct = 0

    return {
        "id": item_id if item_id is not None else stock.id,
        "symbol": stock.symbol,
        "company": stock.company,
        "sector": stock.sector,
        "ltp": current_price,
        "change": round(change, 2),
        "changePct": round(change_pct, 2),

        # These values are not currently stored in your Stock model.
        "high52": None,
        "low52": None,
        "volume": None,
        "marketCap": None,
        "pe": None,
        "dividend": None,

        "starred": True,

        "sparkline": [
            previous_close,
            previous_close,
            current_price
        ],

        "aiRec": {
            "action": "WATCH",
            "reason": "Watchlist stock. Review the latest market data before investing.",
            "conf": 50
        }
    }


def watchlist(request):
    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists. Please create/login a user first."},
            status=400
        )

    items = WatchlistItem.objects.filter(
        user=user
    ).select_related("stock")

    data = [
        serialize_stock(item.stock, item.id)
        for item in items
    ]

    return JsonResponse({
        "watchlist": data
    })


@csrf_exempt
def add_to_watchlist(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "POST request required"},
            status=400
        )

    try:
        data = json.loads(request.body or "{}")
        symbol = str(
            data.get("symbol", "")
        ).upper().strip()

    except json.JSONDecodeError:
        return JsonResponse(
            {"error": "Invalid JSON"},
            status=400
        )

    if not symbol:
        return JsonResponse(
            {"error": "Stock symbol is required"},
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists"},
            status=400
        )

    try:
        stock = Stock.objects.get(symbol=symbol)
    except Stock.DoesNotExist:
        return JsonResponse(
            {"error": f"Stock {symbol} not found"},
            status=404
        )

    item, created = WatchlistItem.objects.get_or_create(
        user=user,
        stock=stock
    )

    if not created:
        return JsonResponse({
            "message": "Stock is already in watchlist",
            "symbol": symbol
        })

    return JsonResponse({
        "message": "Stock added to watchlist",
        "symbol": symbol,
        "id": item.id
    })


@csrf_exempt
def remove_from_watchlist(request, item_id):

    if request.method != "DELETE" and request.method != "POST":
        return JsonResponse(
            {"error": "DELETE or POST request required"},
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists"},
            status=400
        )

    try:
        item = WatchlistItem.objects.get(
            id=item_id,
            user=user
        )
    except WatchlistItem.DoesNotExist:
        return JsonResponse(
            {"error": "Watchlist item not found"},
            status=404
        )

    symbol = item.stock.symbol

    item.delete()

    return JsonResponse({
        "message": "Stock removed from watchlist",
        "symbol": symbol
    })