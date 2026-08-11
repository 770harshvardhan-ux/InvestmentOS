import React, {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ArrowLeft,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Star,
  BarChart3,
  Building2,
  DollarSign,
  Activity,
  Shield,
  Landmark,
  Newspaper,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface Stock {
  symbol: string;
  ticker?: string;

  company?: string;
  name?: string;

  sector?: string;
  industry?: string;
  exchange?: string;
  currency?: string;
  country?: string;
  website?: string;
  employees?: number;
  description?: string;

  current_price: number;
  previous_close: number;
  change: number;
  change_percent: number;

  open?: number;
  day_high?: number;
  day_low?: number;
  volume?: number;
  average_volume?: number;

  "52_week_high"?: number;
  "52_week_low"?: number;
  "52_week_change"?: number;

  market_cap?: number;
  enterprise_value?: number;

  pe_ratio?: number;
  forward_pe?: number;
  peg_ratio?: number;
  price_to_book?: number;
  enterprise_to_revenue?: number;
  enterprise_to_ebitda?: number;

  eps?: number;
  forward_eps?: number;
  book_value?: number;

  profit_margin?: number;
  operating_margin?: number;
  gross_margin?: number;
  return_on_equity?: number;
  return_on_assets?: number;

  revenue_growth?: number;
  earnings_growth?: number;
  earnings_quarterly_growth?: number;

  total_cash?: number;
  total_debt?: number;
  debt_to_equity?: number;
  current_ratio?: number;
  quick_ratio?: number;

  dividend_rate?: number;
  dividend_yield?: number;
  payout_ratio?: number;
  ex_dividend_date?: string;

  beta?: number;
  "52_week_beta"?: number;

  price_history?: {
    date: string;
    open?: number;
    high?: number;
    low?: number;
    close?: number;
    volume?: number;
  }[];

  dividends?: {
    date: string;
    amount?: number;
  }[];

  news?: {
    title?: string;
    publisher?: string;
    link?: string;
  }[];

  income_statement?: any[];
  balance_sheet?: any[];
  cash_flow?: any[];
}

interface Props {
  symbol?: string;
  onBack?: () => void;
}

const API =
  "http://127.0.0.1:8000/api";

export default function StockDetailsScreen({
  symbol = "RELIANCE",
  onBack,
}: Props) {
  const [stock, setStock] =
    useState<Stock | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [watching, setWatching] =
    useState(false);

  const [period, setPeriod] =
    useState("1Y");

  // ==========================================================
  // LOAD COMPLETE STOCK
  // ==========================================================

  async function loadStock() {
    try {
      setLoading(true);
      setError("");

      /*
       * IMPORTANT:
       * Do NOT call /api/market/
       *
       * That endpoint only contains the
       * default market stocks.
       *
       * Call the dynamic stock endpoint.
       */

      const response = await fetch(
        `${API}/market/${encodeURIComponent(
          symbol
        )}/`,
        {
          cache: "no-store",
          headers: {
            Accept:
              "application/json",
          },
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Unable to load stock."
        );
      }

      if (!data?.stock) {
        throw new Error(
          "Stock information was not returned."
        );
      }

      setStock(data.stock);

    } catch (err: any) {
      console.error(
        "Stock details error:",
        err
      );

      setError(
        err?.message ||
          "Unable to connect to the Django server."
      );

    } finally {
      setLoading(false);
    }
  }

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadStock();

    const interval =
      setInterval(() => {
        loadStock();
      }, 60000);

    return () =>
      clearInterval(interval);
  }, [symbol]);

  // ==========================================================
  // BUY
  // ==========================================================

  function handleBuy() {
    if (!stock) return;

    window.dispatchEvent(
      new CustomEvent(
        "openBuySell",
        {
          detail: {
            symbol:
              stock.symbol,
            side: "BUY",
          },
        }
      )
    );
  }

  // ==========================================================
  // SELL
  // ==========================================================

  function handleSell() {
    if (!stock) return;

    window.dispatchEvent(
      new CustomEvent(
        "openBuySell",
        {
          detail: {
            symbol:
              stock.symbol,
            side: "SELL",
          },
        }
      )
    );
  }

  // ==========================================================
  // FORMAT MONEY
  // ==========================================================

  function formatMoney(
    value?: number
  ) {
    if (
      value === undefined ||
      value === null ||
      Number.isNaN(Number(value))
    ) {
      return "—";
    }

    return `₹${Number(
      value
    ).toLocaleString(
      "en-IN",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    )}`;
  }

  // ==========================================================
  // FORMAT LARGE MONEY
  // ==========================================================

  function formatLargeMoney(
    value?: number
  ) {
    if (
      value === undefined ||
      value === null
    ) {
      return "—";
    }

    const number =
      Number(value);

    if (
      number >= 10000000
    ) {
      return `₹${(
        number / 10000000
      ).toFixed(2)} Cr`;
    }

    if (
      number >= 100000
    ) {
      return `₹${(
        number / 100000
      ).toFixed(2)} L`;
    }

    return formatMoney(
      number
    );
  }

  // ==========================================================
  // FORMAT PERCENTAGE
  // ==========================================================

  function formatPercent(
    value?: number
  ) {
    if (
      value === undefined ||
      value === null
    ) {
      return "—";
    }

    return `${(
      Number(value) * 100
    ).toFixed(2)}%`;
  }

  // ==========================================================
  // FORMAT NUMBER
  // ==========================================================

  function formatNumber(
    value?: number
  ) {
    if (
      value === undefined ||
      value === null
    ) {
      return "—";
    }

    return Number(
      value
    ).toLocaleString(
      "en-IN"
    );
  }

  // ==========================================================
  // PRICE CHART
  // ==========================================================

  const chartData =
    useMemo(() => {
      if (
        !stock?.price_history
      ) {
        return [];
      }

      const history =
        stock.price_history;

      let days = 365;

      if (period === "1M") {
        days = 30;
      }

      if (period === "3M") {
        days = 90;
      }

      if (period === "6M") {
        days = 180;
      }

      if (period === "1Y") {
        days = 365;
      }

      if (period === "5Y") {
        /*
         * Current backend supplies 1 year.
         * Keep this fallback until a 5Y
         * endpoint is added.
         */
        days = 365;
      }

      return history.slice(
        -days
      );
    }, [
      stock,
      period,
    ]);

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading) {
    return (
      <div className="min-h-full bg-gray-50 p-6">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft
            size={16}
          />
          Back
        </button>

        <div className="bg-white border border-gray-200 rounded-xl p-16 text-center">

          <RefreshCw
            size={32}
            className="mx-auto mb-4 text-blue-600 animate-spin"
          />

          <p className="text-sm text-gray-500">
            Loading complete stock
            information...
          </p>

          <p className="text-xs text-gray-400 mt-2">
            Fetching market data,
            fundamentals and history
          </p>

        </div>
      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (
    error ||
    !stock
  ) {
    return (
      <div className="min-h-full bg-gray-50 p-6">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 mb-6"
        >
          <ArrowLeft
            size={16}
          />
          Back
        </button>

        <div className="bg-white border border-red-200 rounded-xl p-12 text-center">

          <div className="text-red-500 font-semibold mb-2">
            Unable to load stock
          </div>

          <p className="text-sm text-gray-500">
            {error ||
              "Stock information is unavailable."}
          </p>

          <button
            onClick={loadStock}
            className="mt-5 px-4 py-2 bg-blue-600 text-white rounded-md text-sm font-semibold hover:bg-blue-700"
          >
            Try Again
          </button>

        </div>
      </div>
    );
  }

  const positive =
    stock.change >= 0;

  // ==========================================================
  // MAIN
  // ==========================================================

  return (
    <div className="min-h-full bg-gray-50 p-6">

      {/* ======================================================
          TOP BAR
      ======================================================= */}

      <div className="flex items-center justify-between mb-6">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
        >
          <ArrowLeft
            size={16}
          />
          Back
        </button>

        <button
          onClick={loadStock}
          className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-md text-sm hover:bg-gray-50"
        >
          <RefreshCw
            size={15}
          />
          Refresh
        </button>

      </div>

      {/* ======================================================
          STOCK HEADER
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">

          <div className="flex items-center gap-4">

            <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center">

              <span className="text-xl font-bold text-blue-600">
                {stock.symbol.slice(
                  0,
                  2
                )}
              </span>

            </div>

            <div>

              <div className="flex items-center gap-3">

                <h1 className="text-2xl font-bold text-gray-900">
                  {stock.symbol}
                </h1>

                <button
                  onClick={() =>
                    setWatching(
                      !watching
                    )
                  }
                  className={`p-1.5 rounded-md ${
                    watching
                      ? "text-yellow-500 bg-yellow-50"
                      : "text-gray-400 hover:text-yellow-500"
                  }`}
                >
                  <Star
                    size={18}
                    fill={
                      watching
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>

              </div>

              <p className="text-sm text-gray-500 mt-1">
                {stock.company ||
                  stock.name ||
                  stock.symbol}
              </p>

              <div className="flex flex-wrap gap-2 mt-3">

                <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                  {stock.exchange ||
                    "NSE/BSE"}
                </span>

                <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                  {stock.sector ||
                    "Equity"}
                </span>

                {stock.industry && (
                  <span className="text-xs px-2 py-1 bg-gray-100 rounded">
                    {stock.industry}
                  </span>
                )}

              </div>

            </div>

          </div>

          <div className="text-left md:text-right">

            <div className="text-3xl font-bold text-gray-900">
              {formatMoney(
                stock.current_price
              )}
            </div>

            <div
              className={`flex items-center gap-2 justify-start md:justify-end mt-2 text-sm font-semibold ${
                positive
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >

              {positive ? (
                <TrendingUp
                  size={16}
                />
              ) : (
                <TrendingDown
                  size={16}
                />
              )}

              {positive
                ? "+"
                : ""}
              {formatMoney(
                stock.change
              )}

              (
              {positive
                ? "+"
                : ""}
              {stock.change_percent.toFixed(
                2
              )}
              %)

            </div>

          </div>

        </div>

      </div>

      {/* ======================================================
          ACTIONS
      ======================================================= */}

      <div className="grid grid-cols-2 gap-4 mb-5">

        <button
          onClick={handleBuy}
          className="flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
        >
          <ShoppingCart
            size={17}
          />
          Buy {stock.symbol}
        </button>

        <button
          onClick={handleSell}
          className="flex items-center justify-center gap-2 py-3 bg-white border border-red-300 text-red-600 hover:bg-red-50 rounded-lg font-semibold"
        >
          <TrendingDown
            size={17}
          />
          Sell {stock.symbol}
        </button>

      </div>

      {/* ======================================================
          MARKET OVERVIEW
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

        <div className="flex items-center gap-2 mb-5">

          <BarChart3
            size={19}
            className="text-blue-600"
          />

          <h2 className="font-semibold text-gray-900">
            Market Overview
          </h2>

        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">

          <InfoBox
            label="Current Price"
            value={formatMoney(
              stock.current_price
            )}
          />

          <InfoBox
            label="Previous Close"
            value={formatMoney(
              stock.previous_close
            )}
          />

          <InfoBox
            label="Open"
            value={formatMoney(
              stock.open
            )}
          />

          <InfoBox
            label="Day High"
            value={formatMoney(
              stock.day_high
            )}
          />

          <InfoBox
            label="Day Low"
            value={formatMoney(
              stock.day_low
            )}
          />

          <InfoBox
            label="Volume"
            value={formatNumber(
              stock.volume
            )}
          />

          <InfoBox
            label="Average Volume"
            value={formatNumber(
              stock.average_volume
            )}
          />

          <InfoBox
            label="Market Cap"
            value={formatLargeMoney(
              stock.market_cap
            )}
          />

          <InfoBox
            label="52 Week High"
            value={formatMoney(
              stock["52_week_high"]
            )}
          />

          <InfoBox
            label="52 Week Low"
            value={formatMoney(
              stock["52_week_low"]
            )}
          />

          <InfoBox
            label="Beta"
            value={
              stock.beta !==
              undefined
                ? stock.beta.toFixed(
                    2
                  )
                : "—"
            }
          />

          <InfoBox
            label="Enterprise Value"
            value={formatLargeMoney(
              stock.enterprise_value
            )}
          />

        </div>

      </div>

      {/* ======================================================
          PRICE CHART
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">

          <div>

            <h2 className="font-semibold text-gray-900">
              Price History
            </h2>

            <p className="text-xs text-gray-500 mt-1">
              Historical market prices from
              Yahoo Finance
            </p>

          </div>

          <div className="flex gap-1">

            {[
              "1M",
              "3M",
              "6M",
              "1Y",
            ].map(
              (item) => (
                <button
                  key={item}
                  onClick={() =>
                    setPeriod(
                      item
                    )
                  }
                  className={`px-3 py-1.5 text-xs rounded-md border ${
                    period === item
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-600 border-gray-200"
                  }`}
                >
                  {item}
                </button>
              )
            )}

          </div>

        </div>

        <div className="h-80">

          {chartData.length >
          0 ? (
            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <AreaChart
                data={
                  chartData
                }
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="date"
                  tick={{
                    fontSize: 11,
                  }}
                />

                <YAxis
                  domain={[
                    "auto",
                    "auto",
                  ]}
                  tick={{
                    fontSize: 11,
                  }}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="close"
                  strokeWidth={
                    2
                  }
                  fillOpacity={
                    0.15
                  }
                />

              </AreaChart>

            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-gray-400">
              Historical data unavailable.
            </div>
          )}

        </div>

      </div>

      {/* ======================================================
          VALUATION
      ======================================================= */}

      <Section
        title="Valuation"
        icon={
          <DollarSign
            size={19}
            className="text-blue-600"
          />
        }
      >

        <InfoBox
          label="P/E Ratio"
          value={
            stock.pe_ratio?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="Forward P/E"
          value={
            stock.forward_pe?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="PEG Ratio"
          value={
            stock.peg_ratio?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="Price / Book"
          value={
            stock.price_to_book?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="EPS"
          value={formatMoney(
            stock.eps
          )}
        />

        <InfoBox
          label="Forward EPS"
          value={formatMoney(
            stock.forward_eps
          )}
        />

        <InfoBox
          label="Book Value"
          value={formatMoney(
            stock.book_value
          )}
        />

      </Section>

      {/* ======================================================
          PROFITABILITY
      ======================================================= */}

      <Section
        title="Profitability & Growth"
        icon={
          <Activity
            size={19}
            className="text-blue-600"
          />
        }
      >

        <InfoBox
          label="Profit Margin"
          value={formatPercent(
            stock.profit_margin
          )}
        />

        <InfoBox
          label="Operating Margin"
          value={formatPercent(
            stock.operating_margin
          )}
        />

        <InfoBox
          label="Gross Margin"
          value={formatPercent(
            stock.gross_margin
          )}
        />

        <InfoBox
          label="ROE"
          value={formatPercent(
            stock.return_on_equity
          )}
        />

        <InfoBox
          label="ROA"
          value={formatPercent(
            stock.return_on_assets
          )}
        />

        <InfoBox
          label="Revenue Growth"
          value={formatPercent(
            stock.revenue_growth
          )}
        />

        <InfoBox
          label="Earnings Growth"
          value={formatPercent(
            stock.earnings_growth
          )}
        />

      </Section>

      {/* ======================================================
          FINANCIAL STRENGTH
      ======================================================= */}

      <Section
        title="Financial Strength"
        icon={
          <Shield
            size={19}
            className="text-blue-600"
          />
        }
      >

        <InfoBox
          label="Total Cash"
          value={formatLargeMoney(
            stock.total_cash
          )}
        />

        <InfoBox
          label="Total Debt"
          value={formatLargeMoney(
            stock.total_debt
          )}
        />

        <InfoBox
          label="Debt / Equity"
          value={
            stock.debt_to_equity?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="Current Ratio"
          value={
            stock.current_ratio?.toFixed(
              2
            ) || "—"
          }
        />

        <InfoBox
          label="Quick Ratio"
          value={
            stock.quick_ratio?.toFixed(
              2
            ) || "—"
          }
        />

      </Section>

      {/* ======================================================
          DIVIDENDS
      ======================================================= */}

      <Section
        title="Dividends"
        icon={
          <DollarSign
            size={19}
            className="text-blue-600"
          />
        }
      >

        <InfoBox
          label="Dividend Rate"
          value={formatMoney(
            stock.dividend_rate
          )}
        />

        <InfoBox
          label="Dividend Yield"
          value={formatPercent(
            stock.dividend_yield
          )}
        />

        <InfoBox
          label="Payout Ratio"
          value={formatPercent(
            stock.payout_ratio
          )}
        />

        <InfoBox
          label="Ex-Dividend Date"
          value={
            stock.ex_dividend_date ||
            "—"
          }
        />

      </Section>

      {/* ======================================================
          COMPANY INFORMATION
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

        <div className="flex items-center gap-2 mb-5">

          <Building2
            size={19}
            className="text-blue-600"
          />

          <h2 className="font-semibold text-gray-900">
            Company Information
          </h2>

        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-6">

          <InfoBox
            label="Company"
            value={
              stock.company ||
              "—"
            }
          />

          <InfoBox
            label="Sector"
            value={
              stock.sector ||
              "—"
            }
          />

          <InfoBox
            label="Industry"
            value={
              stock.industry ||
              "—"
            }
          />

          <InfoBox
            label="Exchange"
            value={
              stock.exchange ||
              "—"
            }
          />

          <InfoBox
            label="Country"
            value={
              stock.country ||
              "—"
            }
          />

          <InfoBox
            label="Employees"
            value={formatNumber(
              stock.employees
            )}
          />

        </div>

        {stock.description && (
          <div>

            <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
              Business Description
            </p>

            <p className="text-sm text-gray-600 leading-6">
              {stock.description}
            </p>

          </div>
        )}

      </div>

      {/* ======================================================
          FINANCIAL STATEMENTS
      ======================================================= */}

      <FinancialTable
        title="Income Statement"
        rows={
          stock.income_statement
        }
      />

      <FinancialTable
        title="Balance Sheet"
        rows={
          stock.balance_sheet
        }
      />

      <FinancialTable
        title="Cash Flow Statement"
        rows={
          stock.cash_flow
        }
      />

      {/* ======================================================
          NEWS
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

        <div className="flex items-center gap-2 mb-5">

          <Newspaper
            size={19}
            className="text-blue-600"
          />

          <h2 className="font-semibold text-gray-900">
            Recent News
          </h2>

        </div>

        {!stock.news ||
        stock.news.length ===
          0 ? (
          <p className="text-sm text-gray-400">
            No recent news available.
          </p>
        ) : (
          <div className="space-y-3">

            {stock.news.map(
              (item, index) => (
                <a
                  key={index}
                  href={
                    item.link ||
                    "#"
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="block border border-gray-100 rounded-lg p-4 hover:bg-gray-50"
                >

                  <p className="text-sm font-semibold text-gray-900">
                    {item.title ||
                      "News"}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {item.publisher ||
                      "Yahoo Finance"}
                  </p>

                </a>
              )
            )}

          </div>
        )}

      </div>

      {/* ======================================================
          DATA SOURCE
      ======================================================= */}

      <div className="text-xs text-gray-400 flex items-center gap-2 pb-6">

        <span className="w-2 h-2 rounded-full bg-green-500" />

        Market and company data is
        fetched through Django using
        Yahoo Finance / yfinance.

      </div>

    </div>
  );
}


// ============================================================
// INFO BOX
// ============================================================

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>

      <p className="text-xs text-gray-500 mb-1">
        {label}
      </p>

      <p className="font-semibold text-gray-900 break-words">
        {value}
      </p>

    </div>
  );
}


// ============================================================
// SECTION
// ============================================================

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5">

      <div className="flex items-center gap-2 mb-5">

        {icon}

        <h2 className="font-semibold text-gray-900">
          {title}
        </h2>

      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
        {children}
      </div>

    </div>
  );
}


// ============================================================
// FINANCIAL TABLE
// ============================================================

function FinancialTable({
  title,
  rows,
}: {
  title: string;
  rows?: any[];
}) {
  if (
    !rows ||
    rows.length === 0
  ) {
    return null;
  }

  const columns =
    Object.keys(
      rows[0]?.values || {}
    );

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 mb-5 overflow-x-auto">

      <h2 className="font-semibold text-gray-900 mb-5">
        {title}
      </h2>

      <table className="w-full text-sm">

        <thead>

          <tr className="border-b border-gray-200">

            <th className="text-left py-3 pr-5 text-xs font-semibold text-gray-500">
              Metric
            </th>

            {columns.map(
              (column) => (
                <th
                  key={column}
                  className="text-right py-3 px-3 text-xs font-semibold text-gray-500"
                >
                  {column}
                </th>
              )
            )}

          </tr>

        </thead>

        <tbody>

          {rows.map(
            (row, index) => (
              <tr
                key={index}
                className="border-b border-gray-100"
              >

                <td className="py-3 pr-5 font-medium text-gray-700">
                  {row.metric}
                </td>

                {columns.map(
                  (column) => (
                    <td
                      key={column}
                      className="text-right py-3 px-3 text-gray-600"
                    >
                      {formatFinancialValue(
                        row.values?.[
                          column
                        ]
                      )}
                    </td>
                  )
                )}

              </tr>
            )
          )}

        </tbody>

      </table>

    </div>
  );
}


function formatFinancialValue(
  value: any
) {
  if (
    value === undefined ||
    value === null
  ) {
    return "—";
  }

  const number =
    Number(value);

  if (
    Number.isNaN(number)
  ) {
    return String(
      value
    );
  }

  return number.toLocaleString(
    "en-IN",
    {
      maximumFractionDigits: 2,
    }
  );
}