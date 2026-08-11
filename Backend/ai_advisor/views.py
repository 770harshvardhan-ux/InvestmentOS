import json
from decimal import Decimal

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User

from portfolio.models import Portfolio, Holding
from market.models import Stock, Transaction

from .models import AIConversation


def get_current_user():
    return User.objects.first()


def get_portfolio_data(user):
    try:
        portfolio = Portfolio.objects.get(user=user)
    except Portfolio.DoesNotExist:
        return {
            "holdings": [],
            "invested": Decimal("0"),
            "current": Decimal("0"),
            "profit": Decimal("0"),
            "profit_percent": Decimal("0"),
        }

    holdings = Holding.objects.filter(
        portfolio=portfolio
    ).select_related("stock")

    invested = Decimal("0")
    current = Decimal("0")

    holding_data = []

    for holding in holdings:

        invested_value = (
            holding.buy_price *
            holding.quantity
        )

        current_value = (
            holding.stock.current_price *
            holding.quantity
        )

        profit = current_value - invested_value

        invested += invested_value
        current += current_value

        holding_data.append({
            "symbol": holding.stock.symbol,
            "company": holding.stock.company,
            "sector": holding.stock.sector,
            "quantity": holding.quantity,
            "buy_price": holding.buy_price,
            "current_price": holding.stock.current_price,
            "invested": invested_value,
            "current": current_value,
            "profit": profit,
        })

    total_profit = current - invested

    if invested > 0:
        profit_percent = (
            total_profit / invested
        ) * Decimal("100")
    else:
        profit_percent = Decimal("0")

    return {
        "holdings": holding_data,
        "invested": invested,
        "current": current,
        "profit": total_profit,
        "profit_percent": profit_percent,
    }


def calculate_risk(data):

    holdings = data["holdings"]

    if not holdings:
        return 0

    risk = 20

    number_of_holdings = len(holdings)

    if number_of_holdings <= 2:
        risk += 35
    elif number_of_holdings <= 4:
        risk += 25
    elif number_of_holdings <= 6:
        risk += 15
    else:
        risk += 5

    sectors = set(
        h["sector"]
        for h in holdings
    )

    if len(sectors) <= 1:
        risk += 25
    elif len(sectors) == 2:
        risk += 15
    elif len(sectors) == 3:
        risk += 8

    if risk > 100:
        risk = 100

    return risk


def risk_label(score):

    if score < 30:
        return "Low"

    if score < 60:
        return "Moderate"

    if score < 80:
        return "Moderate-High"

    return "High"


def portfolio_summary(data):

    profit = data["profit"]
    profit_percent = data["profit_percent"]

    if profit > 0:
        result = "Your portfolio is currently in profit."
    elif profit < 0:
        result = "Your portfolio is currently in a loss."
    else:
        result = "Your portfolio is currently around breakeven."

    return (
        f"{result}\n\n"
        f"Current portfolio value: ₹{data['current']:.2f}\n"
        f"Total invested: ₹{data['invested']:.2f}\n"
        f"Total P&L: ₹{profit:.2f}\n"
        f"Return: {profit_percent:.2f}%\n"
        f"Number of holdings: {len(data['holdings'])}"
    )


def analyze_risk(data):

    score = calculate_risk(data)

    label = risk_label(score)

    holdings = data["holdings"]

    sectors = {}

    for h in holdings:
        sectors[h["sector"]] = (
            sectors.get(h["sector"], 0)
            + h["current"]
        )

    total = data["current"]

    concentration_text = ""

    if total > 0:

        largest_sector = None
        largest_value = Decimal("0")

        for sector, value in sectors.items():

            if value > largest_value:
                largest_value = value
                largest_sector = sector

        if largest_sector:

            percentage = (
                largest_value / total
            ) * Decimal("100")

            concentration_text = (
                f"\nLargest sector: {largest_sector} "
                f"({percentage:.2f}% of portfolio)"
            )

    return (
        f"Your portfolio risk score is {score}/100 "
        f"({label}).\n\n"
        f"Number of holdings: {len(holdings)}\n"
        f"Number of sectors: {len(sectors)}"
        f"{concentration_text}\n\n"
        f"Risk is estimated using diversification, "
        f"number of holdings and sector concentration."
    )


def buy_sell_analysis(data):

    holdings = data["holdings"]

    if not holdings:

        return (
            "You currently have no holdings. "
            "Consider building a diversified portfolio "
            "rather than concentrating your investment "
            "in a single stock."
        )

    best = max(
        holdings,
        key=lambda x: x["profit"]
    )

    worst = min(
        holdings,
        key=lambda x: x["profit"]
    )

    return (
        f"Based on your current portfolio:\n\n"
        f"Best performing holding: "
        f"{best['symbol']} "
        f"(P&L ₹{best['profit']:.2f})\n\n"
        f"Weakest holding: "
        f"{worst['symbol']} "
        f"(P&L ₹{worst['profit']:.2f})\n\n"
        f"I would avoid making a buy/sell decision "
        f"based only on short-term price movement. "
        f"Review valuation, fundamentals, sector exposure "
        f"and your investment horizon before trading."
    )


def watch_stocks():

    stocks = Stock.objects.all().order_by("symbol")[:10]

    if not stocks:

        return "There are currently no stocks available in the market database."

    lines = []

    for stock in stocks:

        change = (
            stock.current_price -
            stock.previous_close
        )

        if stock.previous_close != 0:

            change_percent = (
                change /
                stock.previous_close
            ) * Decimal("100")

        else:
            change_percent = Decimal("0")

        lines.append(
            f"{stock.symbol}: "
            f"₹{stock.current_price:.2f} "
            f"({change_percent:+.2f}%)"
        )

    return (
        "Stocks currently available to watch:\n\n"
        + "\n".join(lines)
    )


def recommendations(data):

    holdings = data["holdings"]

    if not holdings:

        return (
            "No holdings are currently available for analysis.\n\n"
            "Start by creating a diversified portfolio "
            "across multiple companies and sectors."
        )

    recommendations_list = []

    best = max(
        holdings,
        key=lambda x: x["profit"]
    )

    worst = min(
        holdings,
        key=lambda x: x["profit"]
    )

    recommendations_list.append(
        f"HOLD/REVIEW {best['symbol']}: "
        f"currently your strongest performer with "
        f"P&L of ₹{best['profit']:.2f}."
    )

    if worst["profit"] < 0:

        recommendations_list.append(
            f"REVIEW {worst['symbol']}: "
            f"currently showing a loss of "
            f"₹{abs(worst['profit']):.2f}. "
            f"Check its fundamentals before deciding whether "
            f"to continue holding."
        )

    sectors = set(
        h["sector"]
        for h in holdings
    )

    if len(sectors) < 3:

        recommendations_list.append(
            "DIVERSIFY: your portfolio is exposed to "
            "fewer than three sectors. Consider increasing "
            "sector diversification."
        )

    return "\n\n".join(
        recommendations_list
    )


def generate_ai_response(question, data):

    q = question.lower()

    if (
        "risk" in q
        or "risky" in q
    ):
        return analyze_risk(data)

    if (
        "p&l" in q
        or "profit" in q
        or "loss" in q
        or "return" in q
    ):
        return portfolio_summary(data)

    if (
        "buy" in q
        or "sell" in q
        or "trade" in q
    ):
        return buy_sell_analysis(data)

    if (
        "watch" in q
        or "stocks" in q
        or "market" in q
    ):
        return watch_stocks()

    if (
        "rebalance" in q
        or "recommend" in q
        or "suggest" in q
    ):
        return recommendations(data)

    if (
        "summary" in q
        or "portfolio" in q
        or "analyze" in q
    ):
        return portfolio_summary(data)

    return (
        "I analyzed your current InvestmentOS portfolio.\n\n"
        + portfolio_summary(data)
        + "\n\n"
        "You can ask me questions such as:\n"
        "• Analyze my portfolio risk\n"
        "• Explain my P&L\n"
        "• Should I buy or sell?\n"
        "• Which stocks should I watch?\n"
        "• Give me rebalancing suggestions"
    )


@csrf_exempt
def ai_advisor(request):

    if request.method != "POST":

        return JsonResponse(
            {
                "error": "POST request required"
            },
            status=400
        )

    try:

        body = json.loads(
            request.body or "{}"
        )

        question = str(
            body.get("question", "")
        ).strip()

    except json.JSONDecodeError:

        return JsonResponse(
            {
                "error": "Invalid JSON"
            },
            status=400
        )

    if not question:

        return JsonResponse(
            {
                "error": "Question is required"
            },
            status=400
        )

    user = get_current_user()

    if user is None:

        return JsonResponse(
            {
                "error": "No user exists."
            },
            status=400
        )

    data = get_portfolio_data(user)

    answer = generate_ai_response(
        question,
        data
    )

    AIConversation.objects.create(
        user=user,
        question=question,
        answer=answer
    )

    return JsonResponse(
        {
            "question": question,
            "answer": answer,
            "portfolio_value": float(data["current"]),
            "invested": float(data["invested"]),
            "profit": float(data["profit"]),
            "profit_percent": float(
                data["profit_percent"]
            ),
            "risk_score": calculate_risk(data),
            "holdings": len(data["holdings"]),
        }
    )


def ai_context(request):

    user = get_current_user()

    if user is None:

        return JsonResponse(
            {
                "error": "No user exists."
            },
            status=400
        )

    data = get_portfolio_data(user)

    risk = calculate_risk(data)

    return JsonResponse(
        {
            "portfolio_value": float(data["current"]),
            "invested": float(data["invested"]),
            "profit": float(data["profit"]),
            "profit_percent": float(
                data["profit_percent"]
            ),
            "risk_score": risk,
            "risk_label": risk_label(risk),
            "holdings": len(data["holdings"]),
            "stocks": [
                {
                    "symbol": h["symbol"],
                    "company": h["company"],
                    "sector": h["sector"],
                    "quantity": h["quantity"],
                    "buy_price": float(h["buy_price"]),
                    "current_price": float(
                        h["current_price"]
                    ),
                    "profit": float(h["profit"]),
                }
                for h in data["holdings"]
            ],
        }
    )