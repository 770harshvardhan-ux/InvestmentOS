import { useEffect, useState } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const API = "http://127.0.0.1:8000/api";

const COLORS = [
  "#2563EB",
  "#16A34A",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#EF4444",
];

interface AnalyticsData {
  total_invested?: number;
  current_value?: number;
  total_profit?: number;
  total_return?: number;
  portfolio_health?: number;
  diversification_score?: number;
  risk_score?: number;

  stocks?: any[];
  allocation?: any[];
  performance?: any[];
  monthly_transactions?: any[];

  best_stock?: any;
  worst_stock?: any;

  transaction_summary?: {
    total_buys?: number;
    total_sells?: number;
    buy_value?: number;
    sell_value?: number;
  };

  metrics?: any[];
}

function money(value: number) {
  const amount = Number(value || 0);

  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)}Cr`;
  }

  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }

  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function fullMoney(value: number) {
  return `₹${Number(value || 0).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  )}`;
}

function clampScore(value: number) {
  return Math.min(
    100,
    Math.max(0, Number(value || 0))
  );
}

export default function AnalyticsScreen() {
  const [data, setData] =
    useState<AnalyticsData | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  // ==========================================================
  // LOAD ANALYTICS
  // ==========================================================

  async function loadAnalytics(
    manualRefresh = false
  ) {
    try {
      if (manualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(
        `${API}/analytics/`,
        {
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Analytics HTTP ${response.status}`
        );
      }

      const json =
        await response.json();

      setData(json);
    } catch (err) {
      console.error(
        "Analytics load error:",
        err
      );

      setError(
        "Unable to load analytics from Django."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // ==========================================================
  // INITIAL LOAD + PORTFOLIO UPDATE
  // ==========================================================

  useEffect(() => {
    loadAnalytics();

    const refresh = () => {
      loadAnalytics();
    };

    window.addEventListener(
      "portfolioUpdated",
      refresh
    );

    return () => {
      window.removeEventListener(
        "portfolioUpdated",
        refresh
      );
    };
  }, []);

  // ==========================================================
  // LOADING
  // ==========================================================

  if (loading && !data) {
    return (
      <div className="p-6">

        <div className="flex items-center justify-between mb-6">

          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Analytics
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Portfolio risk, returns and performance analysis
            </p>
          </div>

        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-12 text-center">

          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />

          <p className="text-sm text-gray-500">
            Loading analytics...
          </p>

        </div>

      </div>
    );
  }

  // ==========================================================
  // ERROR
  // ==========================================================

  if (error && !data) {
    return (
      <div className="p-6">

        <div className="bg-red-50 border border-red-200 rounded-lg p-6">

          <h2 className="font-semibold text-red-700">
            Analytics unavailable
          </h2>

          <p className="text-sm text-red-600 mt-1">
            {error}
          </p>

          <button
            onClick={() =>
              loadAnalytics(true)
            }
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md text-sm hover:bg-red-700"
          >
            Retry
          </button>

        </div>

      </div>
    );
  }

  // ==========================================================
  // DATA
  // ==========================================================

  const totalInvested =
    Number(
      data?.total_invested || 0
    );

  const currentValue =
    Number(
      data?.current_value || 0
    );

  const totalProfit =
    Number(
      data?.total_profit || 0
    );

  const totalReturn =
    Number(
      data?.total_return || 0
    );

  const health =
    clampScore(
      Number(
        data?.portfolio_health || 0
      )
    );

  const diversification =
    clampScore(
      Number(
        data?.diversification_score ||
          0
      )
    );

  const risk =
    clampScore(
      Number(
        data?.risk_score || 0
      )
    );

  const stocks =
    Array.isArray(data?.stocks)
      ? data.stocks
      : [];

  const allocation =
    Array.isArray(data?.allocation)
      ? data.allocation
      : [];

  const performance =
    Array.isArray(data?.performance)
      ? data.performance
      : [];

  const monthlyTransactions =
    Array.isArray(
      data?.monthly_transactions
    )
      ? data.monthly_transactions
      : [];

  const bestStock =
    data?.best_stock;

  const worstStock =
    data?.worst_stock;

  const transactionSummary =
    data?.transaction_summary || {};

  const metrics =
    Array.isArray(data?.metrics)
      ? data.metrics
      : [];

  // ==========================================================
  // SCORE LABELS
  // ==========================================================

  function healthLabel(score: number) {
    if (score >= 80) return "Healthy";
    if (score >= 60) return "Moderate";
    return "Needs Review";
  }

  function diversificationLabel(
    score: number
  ) {
    if (score >= 80) return "Well Diversified";
    if (score >= 60) return "Moderately Diversified";
    return "Low Diversification";
  }

  function riskLabel(score: number) {
    if (score >= 75) return "High Risk";
    if (score >= 50) return "Moderate Risk";
    return "Lower Risk";
  }

  // ==========================================================
  // MAIN UI
  // ==========================================================

  return (
    <div className="p-6">

      {/* ======================================================
          HEADER
      ======================================================= */}

      <div className="flex items-center justify-between mb-6">

        <div>

          <h1 className="text-xl font-bold text-gray-900">
            Analytics
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Real-time portfolio risk, returns and performance analysis
          </p>

        </div>

        <button
          onClick={() =>
            loadAnalytics(true)
          }
          disabled={refreshing}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 disabled:opacity-60 flex items-center gap-2"
        >

          {refreshing && (
            <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          )}

          {refreshing
            ? "Refreshing..."
            : "Refresh"}

        </button>

      </div>

      {/* ======================================================
          REFRESH ERROR
      ======================================================= */}

      {error && data && (
        <div className="mb-5 bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3">

          <p className="text-xs text-yellow-700">
            Latest analytics could not be refreshed. Showing the last available data.
          </p>

        </div>
      )}

      {/* ======================================================
          SCORE CARDS
      ======================================================= */}

      <div className="grid grid-cols-3 gap-4 mb-5">

        {/* PORTFOLIO HEALTH */}

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <div className="flex items-center justify-between mb-3">

            <h3 className="text-sm font-semibold text-gray-800">
              Portfolio Health
            </h3>

            <span className="text-2xl font-bold text-green-600">
              {health}
            </span>

          </div>

          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">

            <div
              className="h-2 rounded-full bg-green-600 transition-all"
              style={{
                width: `${health}%`,
              }}
            />

          </div>

          <div className="flex items-center justify-between">

            <p className="text-xs text-gray-500">
              Based on portfolio structure
            </p>

            <span className="text-xs font-semibold text-green-600">
              {healthLabel(health)}
            </span>

          </div>

        </div>

        {/* DIVERSIFICATION */}

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <div className="flex items-center justify-between mb-3">

            <h3 className="text-sm font-semibold text-gray-800">
              Diversification
            </h3>

            <span className="text-2xl font-bold text-blue-600">
              {diversification}
            </span>

          </div>

          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">

            <div
              className="h-2 rounded-full bg-blue-600 transition-all"
              style={{
                width: `${diversification}%`,
              }}
            />

          </div>

          <div className="flex items-center justify-between">

            <p className="text-xs text-gray-500">
              Based on active holdings
            </p>

            <span className="text-xs font-semibold text-blue-600">
              {diversificationLabel(
                diversification
              )}
            </span>

          </div>

        </div>

        {/* RISK */}

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <div className="flex items-center justify-between mb-3">

            <h3 className="text-sm font-semibold text-gray-800">
              Risk Score
            </h3>

            <span className="text-2xl font-bold text-orange-500">
              {risk}
            </span>

          </div>

          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">

            <div
              className="h-2 rounded-full bg-orange-500 transition-all"
              style={{
                width: `${risk}%`,
              }}
            />

          </div>

          <div className="flex items-center justify-between">

            <p className="text-xs text-gray-500">
              Higher score = higher risk
            </p>

            <span className="text-xs font-semibold text-orange-500">
              {riskLabel(risk)}
            </span>

          </div>

        </div>

      </div>

      {/* ======================================================
          KEY METRICS
      ======================================================= */}

      <div className="grid grid-cols-4 gap-3 mb-5">

        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">

          <p className="text-xs text-gray-500">
            Total Invested
          </p>

          <p className="text-lg font-bold text-blue-600 mt-1">
            {money(totalInvested)}
          </p>

        </div>

        <div className="bg-green-50 border border-green-100 rounded-lg p-4">

          <p className="text-xs text-gray-500">
            Current Value
          </p>

          <p className="text-lg font-bold text-green-600 mt-1">
            {money(currentValue)}
          </p>

        </div>

        <div
          className={`border rounded-lg p-4 ${
            totalProfit >= 0
              ? "bg-green-50 border-green-100"
              : "bg-red-50 border-red-100"
          }`}
        >

          <p className="text-xs text-gray-500">
            Total P&L
          </p>

          <p
            className={`text-lg font-bold mt-1 ${
              totalProfit >= 0
                ? "text-green-600"
                : "text-red-600"
            }`}
          >

            {totalProfit >= 0
              ? "+"
              : "-"}

            {money(
              Math.abs(totalProfit)
            )}

          </p>

        </div>

        <div className="bg-purple-50 border border-purple-100 rounded-lg p-4">

          <p className="text-xs text-gray-500">
            Total Return
          </p>

          <p
            className={`text-lg font-bold mt-1 ${
              totalReturn >= 0
                ? "text-green-600"
                : "text-red-600"
            }`}
          >

            {totalReturn >= 0
              ? "+"
              : ""}

            {totalReturn.toFixed(2)}%

          </p>

        </div>

      </div>

      {/* ======================================================
          ADDITIONAL METRICS
      ======================================================= */}

      {metrics.length > 0 && (

        <div className="grid grid-cols-4 gap-3 mb-5">

          {metrics
            .slice(0, 8)
            .map(
              (
                metric: any,
                index: number
              ) => (

                <div
                  key={
                    metric.label ||
                    index
                  }
                  className="bg-white border border-gray-200 rounded-lg p-3 text-center"
                >

                  <p className="text-[10px] text-gray-500 font-medium">
                    {metric.label}
                  </p>

                  <p className="text-base font-bold text-gray-800 mt-1">

                    {metric.type ===
                    "money"
                      ? money(
                          Number(
                            metric.value ||
                              0
                          )
                        )
                      : metric.value ??
                        "-"}

                  </p>

                </div>

              )
            )}

        </div>

      )}

      {/* ======================================================
          HOLDING PERFORMANCE + ALLOCATION
      ======================================================= */}

      <div className="grid grid-cols-2 gap-4 mb-5">

        {/* HOLDING PERFORMANCE */}

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">

          <h2 className="text-sm font-semibold text-gray-800 mb-4">
            Holding Performance
          </h2>

          <div className="h-56">

            {performance.length ===
            0 ? (

              <div className="h-full flex items-center justify-center text-sm text-gray-400">
                No holdings available.
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={performance}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F3F4F6"
                  />

                  <XAxis
                    dataKey="symbol"
                    tick={{
                      fontSize: 10,
                      fill: "#6B7280",
                    }}
                  />

                  <YAxis
                    tick={{
                      fontSize: 10,
                      fill: "#6B7280",
                    }}
                  />

                  <Tooltip
                    formatter={(
                      value: any
                    ) => [
                      fullMoney(
                        Number(value)
                      ),
                      "P&L",
                    ]}
                  />

                  <Bar
                    dataKey="profit"
                    fill="#2563EB"
                    radius={[
                      4,
                      4,
                      0,
                      0,
                    ]}
                  />

                </BarChart>

              </ResponsiveContainer>

            )}

          </div>

        </div>

        {/* ALLOCATION */}

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">

          <h2 className="text-sm font-semibold text-gray-800 mb-4">
            Portfolio Allocation
          </h2>

          {allocation.length ===
          0 ? (

            <div className="h-56 flex items-center justify-center text-sm text-gray-400">
              No holdings available.
            </div>

          ) : (

            <div className="h-56">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <PieChart>

                  <Pie
                    data={allocation}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >

                    {allocation.map(
                      (
                        _: any,
                        index: number
                      ) => (

                        <Cell
                          key={index}
                          fill={
                            COLORS[
                              index %
                                COLORS.length
                            ]
                          }
                        />

                      )
                    )}

                  </Pie>

                  <Tooltip
                    formatter={(
                      value: any
                    ) => [
                      `${Number(
                        value
                      ).toFixed(2)}%`,
                      "Allocation",
                    ]}
                  />

                  <Legend
                    wrapperStyle={{
                      fontSize: 11,
                    }}
                  />

                </PieChart>

              </ResponsiveContainer>

            </div>

          )}

        </div>

      </div>

      {/* ======================================================
          TRANSACTION ACTIVITY
      ======================================================= */}

      <div className="grid grid-cols-2 gap-4 mb-5">

        {/* CHART */}

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">

          <h2 className="text-sm font-semibold text-gray-800 mb-4">
            Transaction Activity
          </h2>

          <div className="h-52">

            {monthlyTransactions.length ===
            0 ? (

              <div className="h-full flex items-center justify-center text-sm text-gray-400">
                No transactions yet.
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={
                    monthlyTransactions
                  }
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F3F4F6"
                  />

                  <XAxis
                    dataKey="month"
                    tick={{
                      fontSize: 10,
                      fill: "#6B7280",
                    }}
                  />

                  <YAxis
                    tick={{
                      fontSize: 10,
                      fill: "#6B7280",
                    }}
                    tickFormatter={(
                      value
                    ) =>
                      `${(
                        Number(
                          value
                        ) / 1000
                      ).toFixed(
                        0
                      )}K`
                    }
                  />

                  <Tooltip
                    formatter={(
                      value: any
                    ) =>
                      fullMoney(
                        Number(value)
                      )
                    }
                  />

                  <Legend
                    wrapperStyle={{
                      fontSize: 11,
                    }}
                  />

                  <Bar
                    dataKey="buy"
                    name="Buy"
                    fill="#16A34A"
                    radius={[
                      3,
                      3,
                      0,
                      0,
                    ]}
                  />

                  <Bar
                    dataKey="sell"
                    name="Sell"
                    fill="#EF4444"
                    radius={[
                      3,
                      3,
                      0,
                      0,
                    ]}
                  />

                </BarChart>

              </ResponsiveContainer>

            )}

          </div>

        </div>

        {/* TRADING SUMMARY */}

        <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">

          <h2 className="text-sm font-semibold text-gray-800 mb-4">
            Trading Summary
          </h2>

          <div className="space-y-4">

            <div className="flex justify-between">

              <span className="text-sm text-gray-500">
                Total Buy Orders
              </span>

              <span className="font-semibold text-green-600">
                {transactionSummary.total_buys ||
                  0}
              </span>

            </div>

            <div className="flex justify-between">

              <span className="text-sm text-gray-500">
                Total Sell Orders
              </span>

              <span className="font-semibold text-red-600">
                {transactionSummary.total_sells ||
                  0}
              </span>

            </div>

            <div className="flex justify-between border-t pt-4">

              <span className="text-sm text-gray-500">
                Total Buy Value
              </span>

              <span className="font-semibold">
                {money(
                  Number(
                    transactionSummary.buy_value ||
                      0
                  )
                )}
              </span>

            </div>

            <div className="flex justify-between">

              <span className="text-sm text-gray-500">
                Total Sell Value
              </span>

              <span className="font-semibold">
                {money(
                  Number(
                    transactionSummary.sell_value ||
                      0
                  )
                )}
              </span>

            </div>

            <div className="border-t pt-4">

              <p className="text-xs text-gray-500">
                Net Trading Value
              </p>

              <p className="text-lg font-bold text-gray-800 mt-1">

                {money(
                  Number(
                    transactionSummary.buy_value ||
                      0
                  ) -
                    Number(
                      transactionSummary.sell_value ||
                        0
                    )
                )}

              </p>

            </div>

          </div>

        </div>

      </div>

      {/* ======================================================
          BEST / WORST STOCK
      ======================================================= */}

      <div className="grid grid-cols-2 gap-4 mb-5">

        {/* BEST */}

        <div className="bg-green-50 border border-green-200 rounded-lg p-4">

          <h2 className="text-sm font-semibold text-green-800 mb-3">
            Best Performing Stock
          </h2>

          {bestStock ? (

            <div className="flex items-center justify-between">

              <div>

                <p className="font-bold text-gray-900">
                  {bestStock.name}
                </p>

                <p className="text-xs text-gray-500">
                  {bestStock.symbol} ·{" "}
                  {bestStock.qty} shares
                </p>

              </div>

              <div className="text-right">

                <p className="font-bold text-green-600">

                  {Number(
                    bestStock.profit
                  ) >= 0
                    ? "+"
                    : "-"}

                  {fullMoney(
                    Math.abs(
                      Number(
                        bestStock.profit ||
                          0
                      )
                    )
                  )}

                </p>

                <p className="text-xs text-green-600">

                  {Number(
                    bestStock.return ||
                      0
                  ) >= 0
                    ? "+"
                    : ""}

                  {Number(
                    bestStock.return ||
                      0
                  ).toFixed(2)}
                  %

                </p>

              </div>

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No holdings available.
            </p>

          )}

        </div>

        {/* WORST */}

        <div className="bg-red-50 border border-red-200 rounded-lg p-4">

          <h2 className="text-sm font-semibold text-red-800 mb-3">
            Lowest Performing Stock
          </h2>

          {worstStock ? (

            <div className="flex items-center justify-between">

              <div>

                <p className="font-bold text-gray-900">
                  {worstStock.name}
                </p>

                <p className="text-xs text-gray-500">
                  {worstStock.symbol} ·{" "}
                  {worstStock.qty} shares
                </p>

              </div>

              <div className="text-right">

                <p
                  className={`font-bold ${
                    Number(
                      worstStock.profit ||
                        0
                    ) >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >

                  {Number(
                    worstStock.profit ||
                      0
                  ) >= 0
                    ? "+"
                    : "-"}

                  {fullMoney(
                    Math.abs(
                      Number(
                        worstStock.profit ||
                          0
                      )
                    )
                  )}

                </p>

                <p
                  className={`text-xs ${
                    Number(
                      worstStock.return ||
                        0
                    ) >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >

                  {Number(
                    worstStock.return ||
                      0
                  ) >= 0
                    ? "+"
                    : ""}

                  {Number(
                    worstStock.return ||
                      0
                  ).toFixed(2)}
                  %

                </p>

              </div>

            </div>

          ) : (

            <p className="text-sm text-gray-400">
              No holdings available.
            </p>

          )}

        </div>

      </div>

      {/* ======================================================
          DETAILED HOLDINGS
      ======================================================= */}

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">

        <div className="px-4 py-3 border-b border-gray-100">

          <h2 className="text-sm font-semibold text-gray-800">
            Detailed Holding Analysis
          </h2>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-sm">

            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">

              <tr>

                <th className="text-left px-4 py-3">
                  Company
                </th>

                <th className="text-left px-4 py-3">
                  Symbol
                </th>

                <th className="text-left px-4 py-3">
                  Qty
                </th>

                <th className="text-left px-4 py-3">
                  Avg Buy
                </th>

                <th className="text-left px-4 py-3">
                  LTP
                </th>

                <th className="text-left px-4 py-3">
                  Invested
                </th>

                <th className="text-left px-4 py-3">
                  Current
                </th>

                <th className="text-left px-4 py-3">
                  P&L
                </th>

                <th className="text-left px-4 py-3">
                  Return
                </th>

              </tr>

            </thead>

            <tbody>

              {stocks.map(
                (
                  stock: any
                ) => {

                  const profit =
                    Number(
                      stock.profit ||
                        0
                    );

                  const stockReturn =
                    Number(
                      stock.return ||
                        0
                    );

                  return (
                    <tr
                      key={
                        stock.symbol
                      }
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >

                      <td className="px-4 py-3 font-medium">
                        {stock.name}
                      </td>

                      <td className="px-4 py-3 font-mono text-xs">
                        {stock.symbol}
                      </td>

                      <td className="px-4 py-3">
                        {stock.qty}
                      </td>

                      <td className="px-4 py-3">
                        {fullMoney(
                          Number(
                            stock.buy ||
                              0
                          )
                        )}
                      </td>

                      <td className="px-4 py-3 font-semibold">
                        {fullMoney(
                          Number(
                            stock.ltp ||
                              0
                          )
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {fullMoney(
                          Number(
                            stock.invested ||
                              0
                          )
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {fullMoney(
                          Number(
                            stock.current ||
                              0
                          )
                        )}
                      </td>

                      <td
                        className={`px-4 py-3 font-semibold ${
                          profit >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >

                        {profit >= 0
                          ? "+"
                          : "-"}

                        {fullMoney(
                          Math.abs(
                            profit
                          )
                        )}

                      </td>

                      <td
                        className={`px-4 py-3 font-semibold ${
                          stockReturn >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >

                        {stockReturn >=
                        0
                          ? "+"
                          : ""}

                        {stockReturn.toFixed(
                          2
                        )}
                        %

                      </td>

                    </tr>
                  );
                }
              )}

              {stocks.length ===
                0 && (

                <tr>

                  <td
                    colSpan={9}
                    className="text-center py-10 text-sm text-gray-400"
                  >
                    No holdings yet. Buy a stock to see analytics.
                  </td>

                </tr>

              )}

            </tbody>

          </table>

        </div>

      </div>

      {/* ======================================================
          FOOTER
      ======================================================= */}

      <div className="mt-4 flex items-center justify-between">

        <p className="text-xs text-gray-400">
          Analytics are calculated from your InvestmentOS demo portfolio.
        </p>

        <p className="text-xs text-gray-400">
          Data supplied by Django backend
        </p>

      </div>

    </div>
  );
}