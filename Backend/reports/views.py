from decimal import Decimal
import json

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User

from portfolio.models import Portfolio, Holding
from .models import Report


def get_current_user():
    return User.objects.first()


def calculate_portfolio_data(user):
    portfolio_obj, _ = Portfolio.objects.get_or_create(
        user=user
    )

    holdings = Holding.objects.filter(
        portfolio=portfolio_obj
    ).select_related("stock")

    total_investment = Decimal("0")
    current_value = Decimal("0")

    stocks = []

    sector_values = {}

    for holding in holdings:

        invested = (
            holding.buy_price *
            holding.quantity
        )

        current = (
            holding.stock.current_price *
            holding.quantity
        )

        profit_loss = current - invested

        total_investment += invested
        current_value += current

        sector = (
            holding.stock.sector
            or "Other"
        )

        sector_values[sector] = (
            sector_values.get(
                sector,
                Decimal("0")
            ) + current
        )

        stocks.append({
            "symbol": holding.stock.symbol,
            "company": holding.stock.company,
            "sector": sector,
            "quantity": holding.quantity,
            "buy_price": holding.buy_price,
            "current_price": holding.stock.current_price,
            "invested": invested,
            "current_value": current,
            "profit_loss": profit_loss,
        })

    profit_loss = (
        current_value -
        total_investment
    )

    if total_investment > 0:
        return_percentage = (
            profit_loss /
            total_investment
        ) * Decimal("100")
    else:
        return_percentage = Decimal("0")

    return {
        "total_investment": total_investment,
        "current_value": current_value,
        "profit_loss": profit_loss,
        "return_percentage": return_percentage,
        "stocks": stocks,
        "sector_values": sector_values,
    }


def serialize_report(report):
    return {
        "id": report.id,
        "report_type": report.report_type,
        "total_investment": float(
            report.total_investment
        ),
        "current_value": float(
            report.current_value
        ),
        "profit_loss": float(
            report.profit_loss
        ),
        "return_percentage": float(
            report.return_percentage
        ),
        "created_at": (
            report.created_at.strftime(
                "%d %b %Y %H:%M"
            )
        ),
    }


def build_report_analytics(
    portfolio_data
):

    current_value = (
        portfolio_data["current_value"]
    )

    stocks = portfolio_data["stocks"]

    sector_values = (
        portfolio_data["sector_values"]
    )

    # -----------------------------
    # SECTOR ALLOCATION
    # -----------------------------

    sector_allocation = []

    for sector, value in sorted(
        sector_values.items(),
        key=lambda item: item[1],
        reverse=True
    ):

        if current_value > 0:
            percentage = (
                value /
                current_value
            ) * Decimal("100")
        else:
            percentage = Decimal("0")

        sector_allocation.append({
            "name": sector,
            "value": float(
                percentage
            ),
            "amount": float(value),
        })

    # -----------------------------
    # TOP PERFORMERS
    # -----------------------------

    sorted_stocks = sorted(
        stocks,
        key=lambda x: x["profit_loss"],
        reverse=True
    )

    top_performers = []

    for stock in sorted_stocks[:5]:

        invested = stock["invested"]

        if invested > 0:
            percentage = (
                stock["profit_loss"] /
                invested
            ) * Decimal("100")
        else:
            percentage = Decimal("0")

        top_performers.append({
            "symbol": stock["symbol"],
            "company": stock["company"],
            "sector": stock["sector"],
            "profit_loss": float(
                stock["profit_loss"]
            ),
            "percentage": float(
                percentage
            ),
        })

    # -----------------------------
    # RISK ASSESSMENT
    # -----------------------------

    if current_value > 0:

        largest_holding = max(
            stocks,
            key=lambda x: x["current_value"],
            default=None
        )

        if largest_holding:
            concentration_percentage = (
                largest_holding[
                    "current_value"
                ] /
                current_value
            ) * Decimal("100")
        else:
            concentration_percentage = Decimal("0")

    else:
        concentration_percentage = Decimal("0")

    if concentration_percentage >= 50:
        concentration_risk = "High"

    elif concentration_percentage >= 30:
        concentration_risk = "Medium"

    else:
        concentration_risk = "Low"

    number_of_holdings = len(stocks)

    if number_of_holdings <= 2:
        diversification_risk = "High"

    elif number_of_holdings <= 5:
        diversification_risk = "Medium"

    else:
        diversification_risk = "Low"

    number_of_sectors = len(
        sector_values
    )

    if number_of_sectors <= 1:
        sector_risk = "High"

    elif number_of_sectors <= 2:
        sector_risk = "Medium"

    else:
        sector_risk = "Low"

    risk_assessment = {
        "concentration_risk":
            concentration_risk,

        "sector_risk":
            sector_risk,

        "diversification_risk":
            diversification_risk,

        "market_risk":
            "Medium",

        "liquidity_risk":
            "Low",
    }

    return {
        "sector_allocation":
            sector_allocation,

        "top_performers":
            top_performers,

        "risk_assessment":
            risk_assessment,

        "holdings_count":
            number_of_holdings,

        "sector_count":
            number_of_sectors,
    }


def report_list(request):

    user = get_current_user()

    if user is None:
        return JsonResponse({
            "reports": [],
            "count": 0,
        })

    reports = Report.objects.filter(
        user=user
    ).order_by("-created_at")

    data = [
        serialize_report(report)
        for report in reports
    ]

    return JsonResponse({
        "reports": data,
        "count": len(data),
    })


def portfolio_analytics(request):

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {
                "error":
                    "No user exists."
            },
            status=400
        )

    portfolio_data = (
        calculate_portfolio_data(
            user
        )
    )

    analytics = (
        build_report_analytics(
            portfolio_data
        )
    )

    return JsonResponse({
        "total_investment": float(
            portfolio_data[
                "total_investment"
            ]
        ),

        "current_value": float(
            portfolio_data[
                "current_value"
            ]
        ),

        "profit_loss": float(
            portfolio_data[
                "profit_loss"
            ]
        ),

        "return_percentage": float(
            portfolio_data[
                "return_percentage"
            ]
        ),

        **analytics,
    })


@csrf_exempt
def report_create(request):

    if request.method != "POST":
        return JsonResponse(
            {
                "error":
                    "POST request required"
            },
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {
                "error":
                    "No user exists."
            },
            status=400
        )

    try:
        body = json.loads(
            request.body or "{}"
        )

    except json.JSONDecodeError:
        body = {}

    report_type = str(
        body.get(
            "report_type",
            "MONTHLY"
        )
    ).upper().strip()

    valid_types = [
        "DAILY",
        "WEEKLY",
        "MONTHLY",
        "YEARLY",
    ]

    if report_type not in valid_types:
        return JsonResponse(
            {
                "error":
                    "Invalid report type"
            },
            status=400
        )

    portfolio_data = (
        calculate_portfolio_data(
            user
        )
    )

    report = Report.objects.create(

        user=user,

        report_type=report_type,

        total_investment=
            portfolio_data[
                "total_investment"
            ],

        current_value=
            portfolio_data[
                "current_value"
            ],

        profit_loss=
            portfolio_data[
                "profit_loss"
            ],

        return_percentage=
            portfolio_data[
                "return_percentage"
            ],
    )

    analytics = (
        build_report_analytics(
            portfolio_data
        )
    )

    return JsonResponse(
        {
            "message":
                "Report created successfully",

            "report":
                serialize_report(
                    report
                ),

            "analytics":
                analytics,
        },
        status=201
    )


@csrf_exempt
def report_delete(
    request,
    report_id
):

    if request.method != "DELETE":
        return JsonResponse(
            {
                "error":
                    "DELETE request required"
            },
            status=400
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {
                "error":
                    "No user exists."
            },
            status=400
        )

    try:

        report = Report.objects.get(
            id=report_id,
            user=user
        )

    except Report.DoesNotExist:

        return JsonResponse(
            {
                "error":
                    "Report not found"
            },
            status=404
        )

    report.delete()

    return JsonResponse({
        "message":
            "Report deleted successfully"
    })