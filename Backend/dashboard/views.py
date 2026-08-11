from decimal import Decimal

from django.http import JsonResponse
from django.contrib.auth.models import User

from portfolio.models import Portfolio, Holding
from market.models import Transaction


def dashboard(request):

    # ---------------------------------
    # GET CURRENT USER
    # ---------------------------------

    user = User.objects.first()

    if user is None:
        return JsonResponse(
            {
                "error": "No user found"
            },
            status=400
        )

    # ---------------------------------
    # GET OR CREATE PORTFOLIO
    # ---------------------------------

    portfolio, _ = Portfolio.objects.get_or_create(
        user=user
    )

    # ---------------------------------
    # GET CURRENT HOLDINGS
    # ---------------------------------

    holdings = Holding.objects.filter(
        portfolio=portfolio
    ).select_related("stock")

    # ---------------------------------
    # INITIAL VALUES
    # ---------------------------------

    total_invested = Decimal("0")
    portfolio_value = Decimal("0")
    today_profit = Decimal("0")

    stocks = []

    # ---------------------------------
    # CALCULATE HOLDINGS
    # ---------------------------------

    for holding in holdings:

        quantity = holding.quantity

        buy_value = (
            holding.buy_price * quantity
        )

        current_value = (
            holding.stock.current_price * quantity
        )

        profit = (
            current_value - buy_value
        )

        today_change = (
            holding.stock.current_price
            - holding.stock.previous_close
        ) * quantity

        total_invested += buy_value
        portfolio_value += current_value
        today_profit += today_change

        stocks.append({
            "name": holding.stock.company,
            "symbol": holding.stock.symbol,
            "sector": holding.stock.sector or "Other",
            "qty": quantity,
            "buy_price": float(
                holding.buy_price
            ),
            "ltp": float(
                holding.stock.current_price
            ),
            "profit": float(
                profit
            ),
            "day_profit": float(
                today_change
            ),
        })

    # ---------------------------------
    # TOTAL PROFIT
    # ---------------------------------

    total_profit = (
        portfolio_value - total_invested
    )

    # ---------------------------------
    # TOTAL RETURN %
    # ---------------------------------

    if total_invested > 0:

        total_return = (
            total_profit
            / total_invested
        ) * Decimal("100")

    else:

        total_return = Decimal("0")

    # ---------------------------------
    # PORTFOLIO HEALTH
    # ---------------------------------

    holding_count = holdings.count()

    if holding_count == 0:

        portfolio_health = 0

    elif holding_count >= 5:

        portfolio_health = 90

    elif holding_count >= 3:

        portfolio_health = 80

    else:

        portfolio_health = 65

    # ---------------------------------
    # PORTFOLIO RECOMMENDATION
    # ---------------------------------

    if holding_count == 0:

        recommendation = "Add investments"

    elif portfolio_health >= 80:

        recommendation = "Healthy"

    else:

        recommendation = "Review Portfolio"

    # ---------------------------------
    # SECTOR ALLOCATION
    # ---------------------------------

    sector_values = {}

    for holding in holdings:

        sector = (
            holding.stock.sector
            or "Other"
        )

        value = (
            holding.stock.current_price
            * holding.quantity
        )

        sector_values[sector] = (
            sector_values.get(
                sector,
                Decimal("0")
            )
            + value
        )

    allocation = []

    for sector, value in sector_values.items():

        if portfolio_value > 0:

            percentage = (
                value / portfolio_value
            ) * Decimal("100")

        else:

            percentage = Decimal("0")

        allocation.append({
            "name": sector,
            "value": round(
                float(percentage),
                2
            )
        })

    # ---------------------------------
    # TRANSACTION STATISTICS
    # ---------------------------------

    transactions = Transaction.objects.filter(
        user=user
    )

    buy_orders = transactions.filter(
        order_type="BUY"
    ).count()

    sell_orders = transactions.filter(
        order_type="SELL"
    ).count()

    buy_value = Decimal("0")

    for transaction in transactions.filter(
        order_type="BUY"
    ):

        buy_value += transaction.total

    # ---------------------------------
    # MARKET STATUS
    # ---------------------------------

    market_status = "Open"

    # ---------------------------------
    # PORTFOLIO CHART
    # ---------------------------------

    if portfolio_value > 0:

        chart_value = (
            portfolio_value
            / Decimal("100000")
        )

        chart = [
            {
                "month": "Current",
                "value": round(
                    float(chart_value),
                    2
                )
            }
        ]

    else:

        chart = []

    # ---------------------------------
    # UPDATE PORTFOLIO VALUE
    # ---------------------------------

    portfolio.total_value = portfolio_value

    portfolio.save(
        update_fields=[
            "total_value"
        ]
    )

    # ---------------------------------
    # FINAL RESPONSE
    # ---------------------------------

    return JsonResponse({

        "portfolio_value": round(
            float(portfolio_value),
            2
        ),

        "invested": round(
            float(total_invested),
            2
        ),

        "profit": round(
            float(total_profit),
            2
        ),

        "today_profit": round(
            float(today_profit),
            2
        ),

        "total_return": round(
            float(total_return),
            2
        ),

        "available_cash": round(
            float(portfolio.available_cash),
            2
        ),

        "portfolio_health": portfolio_health,

        "recommendation": recommendation,

        "market_status": market_status,

        "holdings": holding_count,

        "buy_orders": buy_orders,

        "sell_orders": sell_orders,

        "buy_value": round(
            float(buy_value),
            2
        ),

        "stocks": stocks,

        "chart": chart,

        "allocation": allocation,
    })