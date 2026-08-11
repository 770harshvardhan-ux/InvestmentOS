from decimal import Decimal
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.db import transaction as db_transaction
import json
from django.contrib.auth.models import User
from .models import Portfolio, Holding
from market.models import Stock, Transaction
from portfolio.models import Portfolio, Holding


def get_current_user():
    return User.objects.first()


# ============================================================
# PORTFOLIO
# ============================================================

def portfolio(request):

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {"error": "No user exists."},
            status=400
        )

    portfolio_obj, _ = Portfolio.objects.get_or_create(
        user=user
    )

    holdings = Holding.objects.filter(
        portfolio=portfolio_obj
    ).select_related("stock").order_by("stock__symbol")

    stocks = []

    total_invested = Decimal("0")
    total_current = Decimal("0")
    today_profit = Decimal("0")

    for holding in holdings:

        invested = (
            holding.buy_price *
            holding.quantity
        )

        current = (
            holding.stock.current_price *
            holding.quantity
        )

        profit = current - invested

        day_profit = (
            holding.stock.current_price -
            holding.stock.previous_close
        ) * holding.quantity

        total_invested += invested
        total_current += current
        today_profit += day_profit

        stocks.append({
            "name": holding.stock.company,
            "symbol": holding.stock.symbol,
            "sector": holding.stock.sector,
            "qty": holding.quantity,
            "buy_price": float(holding.buy_price),
            "ltp": float(holding.stock.current_price),
            "profit": float(profit),
            "day_profit": float(day_profit),
        })

    total_profit = (
        total_current -
        total_invested
    )

    if total_invested > 0:

        total_return = (
            total_profit /
            total_invested
        ) * Decimal("100")

    else:

        total_return = Decimal("0")

    portfolio_obj.total_value = total_current

    portfolio_obj.save(
        update_fields=["total_value"]
    )

    return JsonResponse({

        "total_value": float(total_current),

        "invested": float(total_invested),

        "profit": float(total_profit),

        "today_profit": float(today_profit),

        "total_return": float(total_return),

        "available_cash": float(
            portfolio_obj.available_cash
        ),

        "stocks": stocks,

    })


# ============================================================
# PORTFOLIO TRANSACTIONS
# ============================================================

def portfolio_transactions(request):

    user = get_current_user()

    if user is None:

        return JsonResponse({
            "transactions": []
        })

    transactions = Transaction.objects.filter(
        user=user
    ).select_related(
        "stock"
    ).order_by(
        "-created_at"
    )

    data = []

    for txn in transactions:

        data.append({

            "date": txn.created_at.strftime(
                "%d %b %Y"
            ),

            "type": txn.order_type,

            "symbol": txn.stock.symbol,

            "qty": txn.quantity,

            "price": float(txn.price),

            "amount": float(txn.total),

        })

    return JsonResponse({
        "transactions": data
    })


# ============================================================
# BUY / SELL
# ============================================================

@db_transaction.atomic
def trade(request):

    if request.method != "POST":

        return JsonResponse({
            "error": "POST request required"
        }, status=405)

    user = get_current_user()

    if user is None:

        return JsonResponse({
            "error": "No user exists."
        }, status=400)

    try:

        import json

        body = json.loads(
            request.body.decode("utf-8")
        )

        symbol = str(
            body.get("symbol", "")
        ).strip().upper()

        order_type = str(
            body.get("order_type", "")
        ).strip().upper()

        quantity = int(
            body.get("quantity", 0)
        )

    except Exception:

        return JsonResponse({
            "error": "Invalid request data."
        }, status=400)

    # --------------------------------------------------------
    # VALIDATION
    # --------------------------------------------------------

    if not symbol:

        return JsonResponse({
            "error": "Stock symbol is required."
        }, status=400)

    if order_type not in ["BUY", "SELL"]:

        return JsonResponse({
            "error": "Order type must be BUY or SELL."
        }, status=400)

    if quantity <= 0:

        return JsonResponse({
            "error": "Quantity must be greater than zero."
        }, status=400)

    # --------------------------------------------------------
    # FIND STOCK
    # --------------------------------------------------------

    try:

        stock = Stock.objects.get(
            symbol__iexact=symbol
        )

    except Stock.DoesNotExist:

        return JsonResponse({
            "error": f"Stock '{symbol}' not found."
        }, status=404)

    # --------------------------------------------------------
    # CURRENT PRICE
    # --------------------------------------------------------

    price = Decimal(
        str(stock.current_price)
    )

    total = (
        price *
        Decimal(quantity)
    )

    # --------------------------------------------------------
    # GET PORTFOLIO
    # --------------------------------------------------------

    portfolio_obj, _ = Portfolio.objects.select_for_update().get_or_create(
        user=user
    )

    # ========================================================
    # BUY
    # ========================================================

    if order_type == "BUY":

        if portfolio_obj.available_cash < total:

            return JsonResponse({

                "error": "Insufficient available cash.",

                "available_cash": float(
                    portfolio_obj.available_cash
                ),

                "required": float(total)

            }, status=400)

        portfolio_obj.available_cash -= total

        # ----------------------------------------------------
        # HOLDING
        # ----------------------------------------------------

        holding, created = Holding.objects.select_for_update().get_or_create(

            portfolio=portfolio_obj,

            stock=stock,

            defaults={
                "quantity": quantity,
                "buy_price": price
            }
        )

        if not created:

            old_quantity = holding.quantity

            old_investment = (
                holding.buy_price *
                old_quantity
            )

            new_investment = (
                price *
                quantity
            )

            new_quantity = (
                old_quantity +
                quantity
            )

            average_price = (
                old_investment +
                new_investment
            ) / Decimal(new_quantity)

            holding.quantity = new_quantity

            holding.buy_price = average_price

            holding.save(
                update_fields=[
                    "quantity",
                    "buy_price"
                ]
            )

        # ----------------------------------------------------
        # TRANSACTION
        # ----------------------------------------------------

        Transaction.objects.create(

            user=user,

            stock=stock,

            order_type="BUY",

            quantity=quantity,

            price=price,

            total=total
        )

    # ========================================================
    # SELL
    # ========================================================

    else:

        try:

            holding = Holding.objects.select_for_update().get(

                portfolio=portfolio_obj,

                stock=stock
            )

        except Holding.DoesNotExist:

            return JsonResponse({

                "error": "You do not own this stock."

            }, status=400)

        if holding.quantity < quantity:

            return JsonResponse({

                "error": "Not enough shares to sell.",

                "available_quantity":
                    holding.quantity,

                "requested_quantity":
                    quantity

            }, status=400)

        # ----------------------------------------------------
        # ADD CASH
        # ----------------------------------------------------

        portfolio_obj.available_cash += total

        # ----------------------------------------------------
        # REDUCE HOLDING
        # ----------------------------------------------------

        holding.quantity -= quantity

        if holding.quantity == 0:

            holding.delete()

        else:

            holding.save(
                update_fields=["quantity"]
            )

        # ----------------------------------------------------
        # TRANSACTION
        # ----------------------------------------------------

        Transaction.objects.create(

            user=user,

            stock=stock,

            order_type="SELL",

            quantity=quantity,

            price=price,

            total=total
        )

    # --------------------------------------------------------
    # SAVE PORTFOLIO
    # --------------------------------------------------------

    holdings_after = Holding.objects.filter(
        portfolio=portfolio_obj
    ).select_related("stock")

    total_current = Decimal("0")

    for holding in holdings_after:

        total_current += (
            holding.stock.current_price *
            holding.quantity
        )

    portfolio_obj.total_value = total_current

    portfolio_obj.save(
        update_fields=[
            "available_cash",
            "total_value"
        ]
    )

    # --------------------------------------------------------
    # RESPONSE
    # --------------------------------------------------------

    return JsonResponse({

        "success": True,

        "message": (
            f"{order_type} order completed successfully."
        ),

        "order_type": order_type,

        "symbol": stock.symbol,

        "quantity": quantity,

        "price": float(price),

        "total": float(total),

        "available_cash": float(
            portfolio_obj.available_cash
        ),

        "portfolio_value": float(
            total_current
        )

    }, status=201)

@csrf_exempt
def trade(request):

    if request.method != "POST":
        return JsonResponse(
            {"error": "POST request required"},
            status=405
        )

    try:
        body = json.loads(request.body)

        symbol = body.get("symbol")
        order_type = body.get("order_type")
        quantity = body.get("quantity")

        if not symbol:
            return JsonResponse(
                {"error": "Stock symbol is required"},
                status=400
            )

        if order_type not in ["BUY", "SELL"]:
            return JsonResponse(
                {"error": "Order type must be BUY or SELL"},
                status=400
            )

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return JsonResponse(
                {"error": "Quantity must be a valid number"},
                status=400
            )

        if quantity <= 0:
            return JsonResponse(
                {"error": "Quantity must be greater than zero"},
                status=400
            )

        user = User.objects.first()

        if user is None:
            return JsonResponse(
                {"error": "No user found"},
                status=400
            )

        stock = Stock.objects.filter(
            symbol__iexact=symbol
        ).first()

        if stock is None:
            return JsonResponse(
                {
                    "error": f"Stock {symbol} not found"
                },
                status=404
            )

        price = Decimal(str(stock.current_price))

        if price <= 0:
            return JsonResponse(
                {"error": "Stock price is unavailable"},
                status=400
            )

        total = price * quantity

        with db_transaction.atomic():

            portfolio, _ = Portfolio.objects.get_or_create(
                user=user
            )

            # ==========================================
            # BUY
            # ==========================================

            if order_type == "BUY":

                if portfolio.available_cash < total:
                    return JsonResponse(
                        {
                            "error": (
                                "Insufficient cash. "
                                f"Available cash: "
                                f"₹{portfolio.available_cash}"
                            )
                        },
                        status=400
                    )

                holding, created = Holding.objects.get_or_create(
                    portfolio=portfolio,
                    stock=stock,
                    defaults={
                        "quantity": quantity,
                        "buy_price": price,
                    }
                )

                if not created:

                    old_quantity = holding.quantity

                    old_value = (
                        holding.buy_price
                        * old_quantity
                    )

                    new_value = (
                        price
                        * quantity
                    )

                    new_quantity = (
                        old_quantity
                        + quantity
                    )

                    holding.buy_price = (
                        old_value + new_value
                    ) / new_quantity

                    holding.quantity = new_quantity

                    holding.save(
                        update_fields=[
                            "quantity",
                            "buy_price"
                        ]
                    )

                portfolio.available_cash -= total

                Transaction.objects.create(
                    user=user,
                    stock=stock,
                    order_type="BUY",
                    quantity=quantity,
                    price=price,
                    total=total
                )

            # ==========================================
            # SELL
            # ==========================================

            else:

                holding = Holding.objects.filter(
                    portfolio=portfolio,
                    stock=stock
                ).first()

                if holding is None:
                    return JsonResponse(
                        {
                            "error": (
                                f"You do not own "
                                f"{stock.symbol}"
                            )
                        },
                        status=400
                    )

                if holding.quantity < quantity:
                    return JsonResponse(
                        {
                            "error": (
                                f"Insufficient quantity. "
                                f"You own "
                                f"{holding.quantity} "
                                f"shares."
                            )
                        },
                        status=400
                    )

                holding.quantity -= quantity

                if holding.quantity == 0:
                    holding.delete()
                else:
                    holding.save(
                        update_fields=[
                            "quantity"
                        ]
                    )

                portfolio.available_cash += total

                Transaction.objects.create(
                    user=user,
                    stock=stock,
                    order_type="SELL",
                    quantity=quantity,
                    price=price,
                    total=total
                )

            # ==========================================
            # RECALCULATE PORTFOLIO VALUE
            # ==========================================

            holdings = Holding.objects.filter(
                portfolio=portfolio
            ).select_related("stock")

            total_value = Decimal("0")

            for holding in holdings:

                total_value += (
                    holding.stock.current_price
                    * holding.quantity
                )

            portfolio.total_value = total_value

            portfolio.save(
                update_fields=[
                    "available_cash",
                    "total_value"
                ]
            )

        return JsonResponse(
            {
                "success": True,
                "message": (
                    f"{order_type} order completed successfully"
                ),
                "order": {
                    "type": order_type,
                    "symbol": stock.symbol,
                    "quantity": quantity,
                    "price": float(price),
                    "total": float(total),
                },
                "portfolio": {
                    "available_cash": float(
                        portfolio.available_cash
                    ),
                    "total_value": float(
                        portfolio.total_value
                    ),
                }
            },
            status=201
        )

    except json.JSONDecodeError:

        return JsonResponse(
            {"error": "Invalid JSON request"},
            status=400
        )

    except Exception as e:

        return JsonResponse(
            {
                "error": str(e)
            },
            status=500
        )