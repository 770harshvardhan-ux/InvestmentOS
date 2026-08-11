from django.http import JsonResponse
from django.contrib.auth.models import User
from decimal import Decimal
from collections import defaultdict

from portfolio.models import Holding
from market.models import Transaction


def analytics(request):

    # Get current user
    user = User.objects.first()

    if not user:
        return JsonResponse({
            "error": "No user found"
        }, status=404)

    # Get user's portfolio
    try:
        portfolio = user.portfolio
    except Exception:
        return JsonResponse({
            "error": "Portfolio not found"
        }, status=404)

    # Get current holdings
    holdings = Holding.objects.filter(
        portfolio=portfolio
    ).select_related("stock")

    # -----------------------------
    # BASIC PORTFOLIO CALCULATIONS
    # -----------------------------

    total_invested = Decimal("0")
    total_current = Decimal("0")

    stocks = []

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

        return_pct = (
            (profit / invested) * Decimal("100")
            if invested > 0
            else Decimal("0")
        )

        total_invested += invested
        total_current += current

        stocks.append({
            "name": holding.stock.company,
            "symbol": holding.stock.symbol,
            "qty": holding.quantity,
            "buy": float(holding.buy_price),
            "ltp": float(holding.stock.current_price),
            "invested": float(invested),
            "current": float(current),
            "profit": float(profit),
            "return": float(return_pct),
        })

    total_profit = total_current - total_invested

    total_return_pct = (
        (total_profit / total_invested) * Decimal("100")
        if total_invested > 0
        else Decimal("0")
    )

    # -----------------------------
    # BEST / WORST STOCK
    # -----------------------------

    best_stock = None
    worst_stock = None

    if stocks:
        best_stock = max(
            stocks,
            key=lambda x: x["profit"]
        )

        worst_stock = min(
            stocks,
            key=lambda x: x["profit"]
        )

    # -----------------------------
    # HOLDING ALLOCATION
    # -----------------------------

    allocation = []

    if total_current > 0:

        for stock in stocks:

            percentage = (
                Decimal(str(stock["current"])) /
                total_current
            ) * Decimal("100")

            allocation.append({
                "name": stock["symbol"],
                "value": round(float(percentage), 2),
            })

    # -----------------------------
    # TRANSACTIONS
    # -----------------------------

    transactions = Transaction.objects.filter(
        user=user
    ).order_by("created_at")

    total_buys = 0
    total_sells = 0

    buy_value = Decimal("0")
    sell_value = Decimal("0")

    monthly_activity = defaultdict(
        lambda: {
            "buy": Decimal("0"),
            "sell": Decimal("0"),
        }
    )

    for transaction in transactions:

        amount = Decimal(str(transaction.total))

        month = transaction.created_at.strftime(
            "%b %Y"
        )

        if transaction.order_type == "BUY":

            total_buys += 1
            buy_value += amount

            monthly_activity[month]["buy"] += amount

        elif transaction.order_type == "SELL":

            total_sells += 1
            sell_value += amount

            monthly_activity[month]["sell"] += amount

    # -----------------------------
    # MONTHLY TRANSACTION DATA
    # -----------------------------

    monthly_transactions = []

    for month, values in monthly_activity.items():

        monthly_transactions.append({
            "month": month,
            "buy": float(values["buy"]),
            "sell": float(values["sell"]),
        })

    # -----------------------------
    # PORTFOLIO PROFILE
    # -----------------------------

    # These are calculated from the current
    # portfolio structure, not hard-coded market data.

    number_of_holdings = len(stocks)

    diversification_score = min(
        100,
        number_of_holdings * 15
    )

    if total_invested > 0 and stocks:

        largest_holding = max(
            stocks,
            key=lambda x: x["current"]
        )

        largest_percentage = (
            Decimal(str(largest_holding["current"])) /
            total_current
        ) * Decimal("100")

        concentration_score = max(
            0,
            100 - float(largest_percentage)
        )

    else:
        concentration_score = 0

    # Portfolio health
    portfolio_health = round(
        (
            diversification_score +
            concentration_score
        ) / 2
    )

    # Risk score
    risk_score = round(
        max(
            0,
            min(
                100,
                100 - portfolio_health
            )
        )
    )

    # -----------------------------
    # METRICS
    # -----------------------------

    metrics = [
        {
            "label": "Total Return",
            "value": f"{float(total_return_pct):.2f}%",
            "type": "return"
        },
        {
            "label": "Total Invested",
            "value": float(total_invested),
            "type": "money"
        },
        {
            "label": "Current Value",
            "value": float(total_current),
            "type": "money"
        },
        {
            "label": "Total P&L",
            "value": float(total_profit),
            "type": "money"
        },
        {
            "label": "Holdings",
            "value": number_of_holdings,
            "type": "number"
        },
        {
            "label": "Buy Orders",
            "value": total_buys,
            "type": "number"
        },
        {
            "label": "Sell Orders",
            "value": total_sells,
            "type": "number"
        },
        {
            "label": "Buy Value",
            "value": float(buy_value),
            "type": "money"
        },
    ]

    # -----------------------------
    # PERFORMANCE DATA
    # -----------------------------

    performance = []

    for stock in stocks:

        performance.append({
            "symbol": stock["symbol"],
            "profit": stock["profit"],
            "return": stock["return"],
        })

    # -----------------------------
    # RESPONSE
    # -----------------------------

    return JsonResponse({

        "total_invested": float(total_invested),

        "current_value": float(total_current),

        "total_profit": float(total_profit),

        "total_return": float(total_return_pct),

        "holdings_count": number_of_holdings,

        "portfolio_health": portfolio_health,

        "diversification_score": round(
            diversification_score
        ),

        "risk_score": risk_score,

        "stocks": stocks,

        "allocation": allocation,

        "performance": performance,

        "monthly_transactions": monthly_transactions,

        "metrics": metrics,

        "best_stock": best_stock,

        "worst_stock": worst_stock,

        "transaction_summary": {
            "total_buys": total_buys,
            "total_sells": total_sells,
            "buy_value": float(buy_value),
            "sell_value": float(sell_value),
        },
    })