import json
from decimal import Decimal

import yfinance as yf

from django.http import JsonResponse
from django.contrib.auth.models import User
from django.views.decorators.csrf import csrf_exempt

from .models import Stock, Transaction
from portfolio.models import Portfolio, Holding


# ============================================================
# STOCK UNIVERSE
# ============================================================

STOCKS = [
    {
        "symbol": "RELIANCE",
        "ticker": "RELIANCE.NS",
        "company": "Reliance Industries",
        "sector": "Energy",
    },
    {
        "symbol": "HDFCBANK",
        "ticker": "HDFCBANK.NS",
        "company": "HDFC Bank",
        "sector": "Finance",
    },
    {
        "symbol": "INFY",
        "ticker": "INFY.NS",
        "company": "Infosys",
        "sector": "IT",
    },
    {
        "symbol": "TCS",
        "ticker": "TCS.NS",
        "company": "Tata Consultancy Services",
        "sector": "IT",
    },
    {
        "symbol": "ICICIBANK",
        "ticker": "ICICIBANK.NS",
        "company": "ICICI Bank",
        "sector": "Finance",
    },
    {
        "symbol": "SBIN",
        "ticker": "SBIN.NS",
        "company": "State Bank of India",
        "sector": "Finance",
    },
    {
        "symbol": "ITC",
        "ticker": "ITC.NS",
        "company": "ITC Limited",
        "sector": "FMCG",
    },
    {
        "symbol": "HINDUNILVR",
        "ticker": "HINDUNILVR.NS",
        "company": "Hindustan Unilever",
        "sector": "FMCG",
    },
    {
        "symbol": "MARUTI",
        "ticker": "MARUTI.NS",
        "company": "Maruti Suzuki",
        "sector": "Auto",
    },
    {
        "symbol": "TATAMOTORS",
        "ticker": "TATAMOTORS.NS",
        "company": "Tata Motors",
        "sector": "Auto",
    },
    {
        "symbol": "SUNPHARMA",
        "ticker": "SUNPHARMA.NS",
        "company": "Sun Pharmaceutical",
        "sector": "Pharma",
    },
    {
        "symbol": "LT",
        "ticker": "LT.NS",
        "company": "Larsen & Toubro",
        "sector": "Infra",
    },
]


# ============================================================
# HELPERS
# ============================================================

def get_current_user():
    """
    Demo project currently uses the first Django user.
    """

    return User.objects.first()


def safe_decimal(value):
    """
    Convert a value safely into Decimal.
    """

    try:
        return Decimal(str(value))
    except Exception:
        return Decimal("0")


def get_stock_config(symbol):
    """
    Find stock configuration by symbol.
    """

    symbol = str(symbol).upper().strip()

    for stock in STOCKS:
        if stock["symbol"] == symbol:
            return stock

    return None

def get_dynamic_stock_config(symbol):
    """
    Find an Indian NSE/BSE stock dynamically using Yahoo Finance.
    """

    symbol = str(symbol).upper().strip()

    # First check our existing predefined stocks
    existing = get_stock_config(symbol)

    if existing:
        return existing

    # Remove exchange suffix if user sends one
    base_symbol = symbol

    if base_symbol.endswith(".NS"):
        base_symbol = base_symbol[:-3]

    elif base_symbol.endswith(".BO"):
        base_symbol = base_symbol[:-3]

    # Try NSE first
    ticker_symbol = f"{base_symbol}.NS"

    try:
        ticker = yf.Ticker(ticker_symbol)

        history = ticker.history(
            period="5d",
            interval="1d",
            auto_adjust=False
        )

        if not history.empty:
            info = {}

            try:
                info = ticker.info
            except Exception:
                info = {}

            company = (
                info.get("longName")
                or info.get("shortName")
                or base_symbol
            )

            sector = info.get("sector") or "NSE"

            return {
                "symbol": base_symbol,
                "ticker": ticker_symbol,
                "company": company,
                "sector": sector,
            }

    except Exception as error:
        print(
            f"Dynamic NSE search error for "
            f"{base_symbol}: {error}"
        )

    # If NSE doesn't work, try BSE
    ticker_symbol = f"{base_symbol}.BO"

    try:
        ticker = yf.Ticker(ticker_symbol)

        history = ticker.history(
            period="5d",
            interval="1d",
            auto_adjust=False
        )

        if not history.empty:
            info = {}

            try:
                info = ticker.info
            except Exception:
                info = {}

            company = (
                info.get("longName")
                or info.get("shortName")
                or base_symbol
            )

            sector = info.get("sector") or "BSE"

            return {
                "symbol": base_symbol,
                "ticker": ticker_symbol,
                "company": company,
                "sector": sector,
            }

    except Exception as error:
        print(
            f"Dynamic BSE search error for "
            f"{base_symbol}: {error}"
        )

    return None


def fetch_yfinance_price(stock_config):
    """
    Fetch the latest available price from Yahoo Finance
    using yfinance.
    """

    ticker = yf.Ticker(stock_config["ticker"])

    history = ticker.history(
        period="5d",
        interval="1d",
        auto_adjust=False
    )

    if history.empty:
        raise ValueError(
            f"No market data available for {stock_config['symbol']}"
        )

    closes = history["Close"].dropna().tolist()

    if not closes:
        raise ValueError(
            f"No closing price available for {stock_config['symbol']}"
        )

    current_price = safe_decimal(closes[-1])

    if len(closes) >= 2:
        previous_close = safe_decimal(closes[-2])
    else:
        previous_close = current_price

    return current_price, previous_close


def get_or_create_stock(stock_config, current_price, previous_close):
    """
    Create or update the local Stock record.
    """

    stock, created = Stock.objects.get_or_create(
        symbol=stock_config["symbol"],
        defaults={
            "company": stock_config["company"],
            "sector": stock_config["sector"],
            "current_price": current_price,
            "previous_close": previous_close,
        }
    )

    if not created:
        stock.company = stock_config["company"]
        stock.sector = stock_config["sector"]
        stock.current_price = current_price
        stock.previous_close = previous_close
        stock.save(
            update_fields=[
                "company",
                "sector",
                "current_price",
                "previous_close",
            ]
        )

    return stock


def serialize_stock(stock, current_price=None, previous_close=None):
    """
    Convert Stock into frontend JSON.
    """

    if current_price is None:
        current_price = safe_decimal(stock.current_price)

    if previous_close is None:
        previous_close = safe_decimal(stock.previous_close)

    change = current_price - previous_close

    if previous_close > 0:
        change_percent = (
            change / previous_close
        ) * Decimal("100")
    else:
        change_percent = Decimal("0")

    return {
        "symbol": stock.symbol,
        "name": stock.company,
        "company": stock.company,
        "sector": stock.sector,
        "current_price": round(float(current_price), 2),
        "previous_close": round(float(previous_close), 2),
        "change": round(float(change), 2),
        "change_percent": round(
            float(change_percent),
            2
        ),
    }


# ============================================================
# MARKET DATA
# ============================================================

def market_data(request):
    """
    GET /api/market/

    Fetch market prices through yfinance.
    """

    if request.method != "GET":
        return JsonResponse(
            {
                "error": "GET request required"
            },
            status=405
        )

    stocks = []

    for config in STOCKS:

        try:

            current_price, previous_close = (
                fetch_yfinance_price(config)
            )

            stock = get_or_create_stock(
                config,
                current_price,
                previous_close
            )

            stocks.append(
                serialize_stock(
                    stock,
                    current_price,
                    previous_close
                )
            )

        except Exception as error:

            print(
                f"Market data error "
                f"{config['symbol']}: {error}"
            )

    return JsonResponse(
        {
            "success": True,
            "source": "Yahoo Finance / yfinance",
            "stocks": stocks,
            "count": len(stocks),
        }
    )


# ============================================================
# SINGLE STOCK
# ============================================================

# ============================================================
# STOCK DETAIL
# ============================================================

def safe_info_value(value):
    """
    Convert Yahoo Finance values into JSON-safe values.
    """

    if value is None:
        return None

    try:
        if hasattr(value, "item"):
            value = value.item()
    except Exception:
        pass

    try:
        if hasattr(value, "isoformat"):
            return value.isoformat()
    except Exception:
        pass

    try:
        if isinstance(value, float):
            if value != value:
                return None
    except Exception:
        pass

    try:
        return float(value)
    except Exception:
        pass

    try:
        return str(value)
    except Exception:
        return None


def dataframe_to_records(df, max_rows=15):
    """
    Convert a pandas DataFrame from yfinance
    into JSON-safe records.
    """

    if df is None or df.empty:
        return []

    records = []

    try:
        columns = list(df.columns)

        for index, row in df.head(max_rows).iterrows():

            values = {}

            for column in columns:
                values[str(column)] = safe_info_value(
                    row[column]
                )

            records.append(
                {
                    "metric": str(index),
                    "values": values,
                }
            )

    except Exception as error:
        print(
            f"DataFrame conversion error: {error}"
        )

    return records


def stock_detail(request, symbol):
    """
    GET /api/market/<symbol>/

    Returns comprehensive stock information
    using Yahoo Finance / yfinance.
    """

    if request.method != "GET":
        return JsonResponse(
            {
                "error": "GET request required"
            },
            status=405
        )

    # --------------------------------------------------------
    # DYNAMIC STOCK LOOKUP
    # --------------------------------------------------------

    config = get_dynamic_stock_config(symbol)

    if config is None:
        return JsonResponse(
            {
                "error": f"Stock {symbol} was not found."
            },
            status=404
        )

    try:

        ticker_symbol = config["ticker"]

        ticker = yf.Ticker(
            ticker_symbol
        )

        # ----------------------------------------------------
        # BASIC INFORMATION
        # ----------------------------------------------------

        try:
            info = ticker.info or {}
        except Exception as error:
            print(
                f"Info error for {ticker_symbol}: {error}"
            )
            info = {}

        # ----------------------------------------------------
        # HISTORICAL DATA
        # ----------------------------------------------------

        try:
            history = ticker.history(
                period="1y",
                interval="1d",
                auto_adjust=False
            )
        except Exception as error:
            print(
                f"History error for {ticker_symbol}: {error}"
            )
            history = None

        # ----------------------------------------------------
        # CURRENT PRICE
        # ----------------------------------------------------

        current_price = safe_info_value(
            info.get("currentPrice")
        )

        if current_price is None and history is not None:
            try:
                if not history.empty:
                    current_price = safe_info_value(
                        history["Close"].dropna().iloc[-1]
                    )
            except Exception:
                pass

        # ----------------------------------------------------
        # PREVIOUS CLOSE
        # ----------------------------------------------------

        previous_close = safe_info_value(
            info.get("previousClose")
        )

        if previous_close is None and history is not None:
            try:
                closes = (
                    history["Close"]
                    .dropna()
                    .tolist()
                )

                if len(closes) >= 2:
                    previous_close = safe_info_value(
                        closes[-2]
                    )

            except Exception:
                pass

        current_price = (
            current_price or 0
        )

        previous_close = (
            previous_close or 0
        )

        change = (
            current_price -
            previous_close
        )

        change_percent = (
            (change / previous_close) * 100
            if previous_close
            else 0
        )

        # ----------------------------------------------------
        # PRICE HISTORY
        # ----------------------------------------------------

        price_history = []

        if history is not None:

            try:

                for date, row in history.iterrows():

                    close = safe_info_value(
                        row.get("Close")
                    )

                    open_price = safe_info_value(
                        row.get("Open")
                    )

                    high = safe_info_value(
                        row.get("High")
                    )

                    low = safe_info_value(
                        row.get("Low")
                    )

                    volume = safe_info_value(
                        row.get("Volume")
                    )

                    if close is not None:

                        price_history.append(
                            {
                                "date": str(date.date()),
                                "open": open_price,
                                "high": high,
                                "low": low,
                                "close": close,
                                "volume": volume,
                            }
                        )

            except Exception as error:

                print(
                    f"Price history error: {error}"
                )

        # ----------------------------------------------------
        # FINANCIAL STATEMENTS
        # ----------------------------------------------------

        try:
            income_statement = (
                ticker.income_stmt
            )
        except Exception:
            income_statement = None

        try:
            balance_sheet = (
                ticker.balance_sheet
            )
        except Exception:
            balance_sheet = None

        try:
            cash_flow = (
                ticker.cashflow
            )
        except Exception:
            cash_flow = None

        # ----------------------------------------------------
        # DIVIDENDS
        # ----------------------------------------------------

        dividends = []

        try:

            dividend_series = ticker.dividends

            if dividend_series is not None:

                for date, value in (
                    dividend_series
                    .tail(20)
                    .items()
                ):

                    dividends.append(
                        {
                            "date": str(
                                date.date()
                            ),
                            "amount": safe_info_value(
                                value
                            ),
                        }
                    )

        except Exception as error:

            print(
                f"Dividend error: {error}"
            )

        # ----------------------------------------------------
        # NEWS
        # ----------------------------------------------------

        news = []

        try:

            ticker_news = (
                ticker.news or []
            )

            for item in ticker_news[:10]:

                content = item.get(
                    "content",
                    item
                )

                news.append(
                    {
                        "title":
                            content.get(
                                "title"
                            )
                            if isinstance(
                                content,
                                dict
                            )
                            else item.get(
                                "title",
                                ""
                            ),

                        "publisher":
                            content.get(
                                "provider",
                                {}
                            ).get(
                                "displayName",
                                ""
                            )
                            if isinstance(
                                content,
                                dict
                            )
                            else item.get(
                                "publisher",
                                ""
                            ),

                        "link":
                            content.get(
                                "canonicalUrl",
                                {}
                            ).get(
                                "url",
                                ""
                            )
                            if isinstance(
                                content,
                                dict
                            )
                            else item.get(
                                "link",
                                ""
                            ),
                    }
                )

        except Exception as error:

            print(
                f"News error: {error}"
            )

        # ----------------------------------------------------
        # COMPREHENSIVE RESPONSE
        # ----------------------------------------------------

        return JsonResponse(
            {
                "success": True,

                "source":
                    "Yahoo Finance / yfinance",

                "stock": {

                    # ==============================
                    # IDENTITY
                    # ==============================

                    "symbol":
                        config["symbol"],

                    "ticker":
                        ticker_symbol,

                    "company":
                        info.get(
                            "longName"
                        )
                        or info.get(
                            "shortName"
                        )
                        or config.get(
                            "company",
                            config["symbol"]
                        ),

                    "sector":
                        info.get(
                            "sector"
                        )
                        or config.get(
                            "sector",
                            "N/A"
                        ),

                    "industry":
                        info.get(
                            "industry"
                        ),

                    "exchange":
                        info.get(
                            "exchange"
                        ),

                    "currency":
                        info.get(
                            "currency",
                            "INR"
                        ),

                    "country":
                        info.get(
                            "country"
                        ),

                    "website":
                        info.get(
                            "website"
                        ),

                    "employees":
                        safe_info_value(
                            info.get(
                                "fullTimeEmployees"
                            )
                        ),

                    "description":
                        info.get(
                            "longBusinessSummary"
                        ),

                    # ==============================
                    # PRICE
                    # ==============================

                    "current_price":
                        current_price,

                    "previous_close":
                        previous_close,

                    "change":
                        round(
                            change,
                            2
                        ),

                    "change_percent":
                        round(
                            change_percent,
                            2
                        ),

                    "open":
                        safe_info_value(
                            info.get(
                                "open"
                            )
                        ),

                    "day_high":
                        safe_info_value(
                            info.get(
                                "dayHigh"
                            )
                        ),

                    "day_low":
                        safe_info_value(
                            info.get(
                                "dayLow"
                            )
                        ),

                    "volume":
                        safe_info_value(
                            info.get(
                                "volume"
                            )
                        ),

                    "average_volume":
                        safe_info_value(
                            info.get(
                                "averageVolume"
                            )
                        ),

                    # ==============================
                    # 52 WEEK
                    # ==============================

                    "52_week_high":
                        safe_info_value(
                            info.get(
                                "fiftyTwoWeekHigh"
                            )
                        ),

                    "52_week_low":
                        safe_info_value(
                            info.get(
                                "fiftyTwoWeekLow"
                            )
                        ),

                    "52_week_change":
                        safe_info_value(
                            info.get(
                                "52WeekChange"
                            )
                        ),

                    # ==============================
                    # MARKET VALUE
                    # ==============================

                    "market_cap":
                        safe_info_value(
                            info.get(
                                "marketCap"
                            )
                        ),

                    "enterprise_value":
                        safe_info_value(
                            info.get(
                                "enterpriseValue"
                            )
                        ),

                    # ==============================
                    # VALUATION
                    # ==============================

                    "pe_ratio":
                        safe_info_value(
                            info.get(
                                "trailingPE"
                            )
                        ),

                    "forward_pe":
                        safe_info_value(
                            info.get(
                                "forwardPE"
                            )
                        ),

                    "peg_ratio":
                        safe_info_value(
                            info.get(
                                "pegRatio"
                            )
                        ),

                    "price_to_book":
                        safe_info_value(
                            info.get(
                                "priceToBook"
                            )
                        ),

                    "enterprise_to_revenue":
                        safe_info_value(
                            info.get(
                                "enterpriseToRevenue"
                            )
                        ),

                    "enterprise_to_ebitda":
                        safe_info_value(
                            info.get(
                                "enterpriseToEbitda"
                            )
                        ),

                    # ==============================
                    # EPS / PROFITABILITY
                    # ==============================

                    "eps":
                        safe_info_value(
                            info.get(
                                "trailingEps"
                            )
                        ),

                    "forward_eps":
                        safe_info_value(
                            info.get(
                                "forwardEps"
                            )
                        ),

                    "book_value":
                        safe_info_value(
                            info.get(
                                "bookValue"
                            )
                        ),

                    "profit_margin":
                        safe_info_value(
                            info.get(
                                "profitMargins"
                            )
                        ),

                    "operating_margin":
                        safe_info_value(
                            info.get(
                                "operatingMargins"
                            )
                        ),

                    "gross_margin":
                        safe_info_value(
                            info.get(
                                "grossMargins"
                            )
                        ),

                    "return_on_equity":
                        safe_info_value(
                            info.get(
                                "returnOnEquity"
                            )
                        ),

                    "return_on_assets":
                        safe_info_value(
                            info.get(
                                "returnOnAssets"
                            )
                        ),

                    # ==============================
                    # GROWTH
                    # ==============================

                    "revenue_growth":
                        safe_info_value(
                            info.get(
                                "revenueGrowth"
                            )
                        ),

                    "earnings_growth":
                        safe_info_value(
                            info.get(
                                "earningsGrowth"
                            )
                        ),

                    "earnings_quarterly_growth":
                        safe_info_value(
                            info.get(
                                "earningsQuarterlyGrowth"
                            )
                        ),

                    # ==============================
                    # DEBT
                    # ==============================

                    "total_cash":
                        safe_info_value(
                            info.get(
                                "totalCash"
                            )
                        ),

                    "total_debt":
                        safe_info_value(
                            info.get(
                                "totalDebt"
                            )
                        ),

                    "debt_to_equity":
                        safe_info_value(
                            info.get(
                                "debtToEquity"
                            )
                        ),

                    "current_ratio":
                        safe_info_value(
                            info.get(
                                "currentRatio"
                            )
                        ),

                    "quick_ratio":
                        safe_info_value(
                            info.get(
                                "quickRatio"
                            )
                        ),

                    # ==============================
                    # DIVIDENDS
                    # ==============================

                    "dividend_rate":
                        safe_info_value(
                            info.get(
                                "dividendRate"
                            )
                        ),

                    "dividend_yield":
                        safe_info_value(
                            info.get(
                                "dividendYield"
                            )
                        ),

                    "payout_ratio":
                        safe_info_value(
                            info.get(
                                "payoutRatio"
                            )
                        ),

                    "ex_dividend_date":
                        safe_info_value(
                            info.get(
                                "exDividendDate"
                            )
                        ),

                    # ==============================
                    # RISK
                    # ==============================

                    "beta":
                        safe_info_value(
                            info.get(
                                "beta"
                            )
                        ),

                    "52_week_beta":
                        safe_info_value(
                            info.get(
                                "beta3Year"
                            )
                        ),

                    # ==============================
                    # FINANCIAL STATEMENTS
                    # ==============================

                    "income_statement":
                        dataframe_to_records(
                            income_statement
                        ),

                    "balance_sheet":
                        dataframe_to_records(
                            balance_sheet
                        ),

                    "cash_flow":
                        dataframe_to_records(
                            cash_flow
                        ),

                    # ==============================
                    # PRICE HISTORY
                    # ==============================

                    "price_history":
                        price_history,

                    # ==============================
                    # DIVIDENDS HISTORY
                    # ==============================

                    "dividends":
                        dividends,

                    # ==============================
                    # NEWS
                    # ==============================

                    "news":
                        news,
                }
            }
        )

    except Exception as error:

        print(
            f"Stock detail error for {symbol}: "
            f"{error}"
        )

        return JsonResponse(
            {
                "error":
                    str(error)
            },
            status=400
        )

# ============================================================
# SEARCH
# ============================================================

def search_stocks(request):
    """
    GET /api/market/search/?q=dixon

    Searches Indian stocks dynamically through Yahoo Finance.
    """

    if request.method != "GET":
        return JsonResponse(
            {
                "error": "GET request required"
            },
            status=405
        )

    query = request.GET.get(
        "q",
        ""
    ).strip()

    if not query:
        return JsonResponse(
            {
                "success": True,
                "stocks": [],
                "count": 0,
            }
        )

    results = []

    try:
        # Yahoo Finance search
        search = yf.Search(
            query,
            max_results=10
        )

        quotes = getattr(
            search,
            "quotes",
            []
        )

        for quote in quotes:

            quote_type = quote.get(
                "quoteType",
                ""
            )

            # We only want equities
            if quote_type and quote_type not in [
                "EQUITY"
            ]:
                continue

            yahoo_symbol = quote.get(
                "symbol",
                ""
            )

            if not yahoo_symbol:
                continue

            # Only Indian NSE/BSE stocks
            if not (
                yahoo_symbol.endswith(".NS")
                or yahoo_symbol.endswith(".BO")
            ):
                continue

            if yahoo_symbol.endswith(".NS"):
                symbol = yahoo_symbol[:-3]
            else:
                symbol = yahoo_symbol[:-3]

            company = (
                quote.get("longname")
                or quote.get("shortname")
                or symbol
            )

            results.append(
                {
                    "symbol": symbol,
                    "ticker": yahoo_symbol,
                    "name": company,
                    "company": company,
                    "sector": quote.get(
                        "sector",
                        "NSE/BSE"
                    ),
                }
            )

    except Exception as error:

        print(
            f"Yahoo search error: {error}"
        )

    return JsonResponse(
        {
            "success": True,
            "stocks": results,
            "count": len(results),
        }
    )

# ============================================================
# BUY STOCK
# ============================================================

@csrf_exempt
def buy_stock(request):
    """
    POST /api/market/buy/

    Body:
    {
        "symbol": "TCS",
        "qty": 10
    }
    """

    if request.method != "POST":
        return JsonResponse(
            {
                "error": "POST request required"
            },
            status=405
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {
                "error": "No user exists. Please create a user first."
            },
            status=400
        )

    # --------------------------------------------------------
    # Read JSON
    # --------------------------------------------------------

    try:

        data = json.loads(
            request.body or "{}"
        )

    except json.JSONDecodeError:

        return JsonResponse(
            {
                "error": "Invalid JSON data"
            },
            status=400
        )

    symbol = str(
        data.get("symbol", "")
    ).upper().strip()

    try:
        quantity = int(
            data.get("qty", 0)
        )
    except (TypeError, ValueError):
        quantity = 0

    if not symbol:

        return JsonResponse(
            {
                "error": "Stock symbol is required."
            },
            status=400
        )

    if quantity <= 0:

        return JsonResponse(
            {
                "error": "Quantity must be greater than zero."
            },
            status=400
        )

    # --------------------------------------------------------
    # Find stock
    # --------------------------------------------------------

    config = get_dynamic_stock_config(symbol)

    if config is None:

        return JsonResponse(
            {
                "error": "Stock not found."
            },
            status=404
        )

    # --------------------------------------------------------
    # Fetch live price
    # --------------------------------------------------------

    try:

        current_price, previous_close = (
            fetch_yfinance_price(config)
        )

    except Exception as error:

        return JsonResponse(
            {
                "error": (
                    "Unable to fetch live market price."
                ),
                "details": str(error),
            },
            status=400
        )

    # --------------------------------------------------------
    # Get/create Stock
    # --------------------------------------------------------

    stock = get_or_create_stock(
        config,
        current_price,
        previous_close
    )

    # --------------------------------------------------------
    # Portfolio
    # --------------------------------------------------------

    portfolio, _ = Portfolio.objects.get_or_create(
        user=user
    )

    quantity_decimal = Decimal(
        str(quantity)
    )

    order_value = (
        current_price
        * quantity_decimal
    )

    # --------------------------------------------------------
    # Simple demo charges
    # --------------------------------------------------------

    brokerage = max(
        Decimal("20"),
        order_value * Decimal("0.0003")
    )

    stt = (
        order_value
        * Decimal("0.001")
    )

    total_cost = (
        order_value
        + brokerage
        + stt
    )

    # --------------------------------------------------------
    # Check cash
    # --------------------------------------------------------

    if portfolio.available_cash < total_cost:

        return JsonResponse(
            {
                "error": "Insufficient available cash.",
                "available_cash": float(
                    portfolio.available_cash
                ),
                "required": float(
                    total_cost
                ),
            },
            status=400
        )

    # --------------------------------------------------------
    # Existing holding?
    # --------------------------------------------------------

    holding = Holding.objects.filter(
        portfolio=portfolio,
        stock=stock
    ).first()

    # --------------------------------------------------------
    # Calculate average buy price
    # --------------------------------------------------------

    if holding:

        old_quantity = Decimal(
            str(holding.quantity)
        )

        old_value = (
            holding.buy_price
            * old_quantity
        )

        new_value = (
            current_price
            * quantity_decimal
        )

        new_quantity = (
            old_quantity
            + quantity_decimal
        )

        average_price = (
            old_value
            + new_value
        ) / new_quantity

        holding.quantity = int(
            new_quantity
        )

        holding.buy_price = (
            average_price
        )

        holding.save(
            update_fields=[
                "quantity",
                "buy_price",
            ]
        )

    else:

        Holding.objects.create(
            portfolio=portfolio,
            stock=stock,
            quantity=quantity,
            buy_price=current_price,
        )

    # --------------------------------------------------------
    # Deduct cash
    # --------------------------------------------------------

    portfolio.available_cash -= total_cost

    portfolio.save(
        update_fields=[
            "available_cash"
        ]
    )

    # --------------------------------------------------------
    # Create transaction
    # --------------------------------------------------------

    Transaction.objects.create(
        user=user,
        stock=stock,
        order_type="BUY",
        quantity=quantity,
        price=current_price,
        total=total_cost,
    )

    return JsonResponse(
        {
            "success": True,
            "message": (
                f"BUY order completed successfully "
                f"for {quantity} shares of {symbol}."
            ),
            "order": {
                "type": "BUY",
                "symbol": symbol,
                "quantity": quantity,
                "price": float(
                    current_price
                ),
                "total": float(
                    total_cost
                ),
            },
            "available_cash": float(
                portfolio.available_cash
            ),
        },
        status=201
    )


# ============================================================
# SELL STOCK
# ============================================================

@csrf_exempt
def sell_stock(request):
    """
    POST /api/market/sell/

    Body:
    {
        "symbol": "TCS",
        "qty": 10
    }
    """

    if request.method != "POST":
        return JsonResponse(
            {
                "error": "POST request required"
            },
            status=405
        )

    user = get_current_user()

    if user is None:
        return JsonResponse(
            {
                "error": "No user exists."
            },
            status=400
        )

    # --------------------------------------------------------
    # Read JSON
    # --------------------------------------------------------

    try:

        data = json.loads(
            request.body or "{}"
        )

    except json.JSONDecodeError:

        return JsonResponse(
            {
                "error": "Invalid JSON data"
            },
            status=400
        )

    symbol = str(
        data.get("symbol", "")
    ).upper().strip()

    try:
        quantity = int(
            data.get("qty", 0)
        )
    except (TypeError, ValueError):
        quantity = 0

    if not symbol:

        return JsonResponse(
            {
                "error": "Stock symbol is required."
            },
            status=400
        )

    if quantity <= 0:

        return JsonResponse(
            {
                "error": "Quantity must be greater than zero."
            },
            status=400
        )

    # --------------------------------------------------------
    # Stock
    # --------------------------------------------------------

    config = get_dynamic_stock_config(symbol)

    if config is None:

        return JsonResponse(
            {
                "error": "Stock not found."
            },
            status=404
        )

    # --------------------------------------------------------
    # Current price
    # --------------------------------------------------------

    try:

        current_price, previous_close = (
            fetch_yfinance_price(config)
        )

    except Exception as error:

        return JsonResponse(
            {
                "error": (
                    "Unable to fetch live market price."
                ),
                "details": str(error),
            },
            status=400
        )

    stock = get_or_create_stock(
        config,
        current_price,
        previous_close
    )

    # --------------------------------------------------------
    # Portfolio
    # --------------------------------------------------------

    portfolio = Portfolio.objects.filter(
        user=user
    ).first()

    if portfolio is None:

        return JsonResponse(
            {
                "error": "Portfolio not found."
            },
            status=400
        )

    # --------------------------------------------------------
    # Holding
    # --------------------------------------------------------

    holding = Holding.objects.filter(
        portfolio=portfolio,
        stock=stock
    ).first()

    if holding is None:

        return JsonResponse(
            {
                "error": (
                    f"You do not own any shares of "
                    f"{symbol}."
                )
            },
            status=400
        )

    if holding.quantity < quantity:

        return JsonResponse(
            {
                "error": (
                    f"Insufficient quantity of "
                    f"{symbol}."
                ),
                "available_quantity": holding.quantity,
                "requested_quantity": quantity,
            },
            status=400
        )

    # --------------------------------------------------------
    # Calculate sale value
    # --------------------------------------------------------

    quantity_decimal = Decimal(
        str(quantity)
    )

    sale_value = (
        current_price
        * quantity_decimal
    )

    brokerage = max(
        Decimal("20"),
        sale_value * Decimal("0.0003")
    )

    stt = (
        sale_value
        * Decimal("0.001")
    )

    total_receivable = (
        sale_value
        - brokerage
        - stt
    )

    # --------------------------------------------------------
    # Reduce holding
    # --------------------------------------------------------

    holding.quantity -= quantity

    if holding.quantity == 0:

        holding.delete()

    else:

        holding.save(
            update_fields=[
                "quantity"
            ]
        )

    # --------------------------------------------------------
    # Add cash
    # --------------------------------------------------------

    portfolio.available_cash += (
        total_receivable
    )

    portfolio.save(
        update_fields=[
            "available_cash"
        ]
    )

    # --------------------------------------------------------
    # Create transaction
    # --------------------------------------------------------

    Transaction.objects.create(
        user=user,
        stock=stock,
        order_type="SELL",
        quantity=quantity,
        price=current_price,
        total=total_receivable,
    )

    return JsonResponse(
        {
            "success": True,
            "message": (
                f"SELL order completed successfully "
                f"for {quantity} shares of {symbol}."
            ),
            "order": {
                "type": "SELL",
                "symbol": symbol,
                "quantity": quantity,
                "price": float(
                    current_price
                ),
                "total": float(
                    total_receivable
                ),
            },
            "available_cash": float(
                portfolio.available_cash
            ),
        },
        status=201
    )