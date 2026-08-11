import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Download,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  X,
  RefreshCw,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API = "http://127.0.0.1:8000/api";

interface Holding {
  name?: string;
  company?: string;
  symbol: string;
  sector?: string;
  qty: number;
  buy_price: number;
  ltp: number;
  profit: number;
  dayChange?: number;
  dayChangePct?: number;
}

interface Transaction {
  date: string;
  type: "BUY" | "SELL" | string;
  symbol: string;
  qty: number;
  price: number;
  amount: number;
}

interface PortfolioResponse {
  stocks?: Holding[];
  [key: string]: any;
}

interface AllocationItem {
  name: string;
  value: number;
}

const COLORS = [
  "#2563EB",
  "#16A34A",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];

export default function PortfolioScreen() {
  const [portfolio, setPortfolio] =
    useState<PortfolioResponse | null>(null);

  const [transactions, setTransactions] =
    useState<Transaction[]>([]);

  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("All");
  const [plFilter, setPlFilter] = useState("All");

  const [tab, setTab] = useState<
    "holdings" | "transactions"
  >("holdings");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // =========================================================
  // FORMAT CURRENCY
  // =========================================================

  function fmt(value: number) {
    const n = Number(value || 0);

    if (n >= 10000000) {
      return `₹${(n / 10000000).toFixed(2)}Cr`;
    }

    if (n >= 100000) {
      return `₹${(n / 100000).toFixed(2)}L`;
    }

    return `₹${n.toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;
  }

  // =========================================================
  // LOAD PORTFOLIO
  // =========================================================

  async function loadPortfolio(showRefresh = false) {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [portfolioResponse, transactionsResponse] =
        await Promise.all([
          fetch(`${API}/portfolio/`, {
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          }),

          fetch(`${API}/portfolio/transactions/`, {
            cache: "no-store",
            headers: {
              Accept: "application/json",
            },
          }),
        ]);

      if (!portfolioResponse.ok) {
        throw new Error(
          `Portfolio HTTP ${portfolioResponse.status}`
        );
      }

      const portfolioData =
        await portfolioResponse.json();

      setPortfolio(portfolioData);

      if (transactionsResponse.ok) {
        const transactionData =
          await transactionsResponse.json();

        setTransactions(
          Array.isArray(transactionData)
            ? transactionData
            : transactionData?.transactions || []
        );
      } else {
        setTransactions([]);
      }
    } catch (err) {
      console.error("Portfolio loading error:", err);

      setError(
        "Unable to load portfolio data. Make sure the Django backend is running."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  // =========================================================
  // INITIAL LOAD + PORTFOLIO UPDATE EVENT
  // =========================================================

  useEffect(() => {
    loadPortfolio();

    const refreshPortfolio = () => {
      loadPortfolio(true);
    };

    window.addEventListener(
      "portfolioUpdated",
      refreshPortfolio
    );

    return () => {
      window.removeEventListener(
        "portfolioUpdated",
        refreshPortfolio
      );
    };
  }, []);

  // =========================================================
  // RAW HOLDINGS
  // =========================================================

  const stocks: Holding[] = Array.isArray(
    portfolio?.stocks
  )
    ? portfolio!.stocks!
    : [];

  // =========================================================
  // SECTORS
  // =========================================================

  const sectors = useMemo(() => {
    const available = stocks
      .map((stock) => stock.sector)
      .filter(
        (sector): sector is string =>
          Boolean(sector)
      );

    return [
      "All",
      ...Array.from(new Set(available)).sort(),
    ];
  }, [stocks]);

  // =========================================================
  // FILTERED HOLDINGS
  // =========================================================

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();

    return stocks.filter((stock) => {
      const name =
        stock.name ||
        stock.company ||
        "";

      const symbol = stock.symbol || "";

      const matchSearch =
        !query ||
        name.toLowerCase().includes(query) ||
        symbol.toLowerCase().includes(query);

      const matchSector =
        sectorFilter === "All" ||
        stock.sector === sectorFilter;

      const pnl = Number(stock.profit || 0);

      const matchPL =
        plFilter === "All" ||
        (plFilter === "Profit" && pnl > 0) ||
        (plFilter === "Loss" && pnl < 0);

      return (
        matchSearch &&
        matchSector &&
        matchPL
      );
    });
  }, [
    stocks,
    search,
    sectorFilter,
    plFilter,
  ]);

  // =========================================================
  // PORTFOLIO CALCULATIONS
  // =========================================================

  const totalInvested = stocks.reduce(
    (sum, stock) =>
      sum +
      Number(stock.buy_price || 0) *
        Number(stock.qty || 0),
    0
  );

  const currentValue = stocks.reduce(
    (sum, stock) =>
      sum +
      Number(stock.ltp || 0) *
        Number(stock.qty || 0),
    0
  );

  const totalPnL =
    currentValue - totalInvested;

  const pnlPct =
    totalInvested > 0
      ? (totalPnL / totalInvested) * 100
      : 0;

  /*
   * Today's P&L:
   * Prefer backend value if available.
   * Otherwise calculate from day-change information.
   */
  const backendDayPnL = Number(
    portfolio?.today_profit ??
      portfolio?.today_pnl ??
      portfolio?.day_profit ??
      NaN
  );

  const calculatedDayPnL = stocks.reduce(
    (sum, stock) => {
      if (
        typeof stock.dayChange === "number"
      ) {
        return (
          sum +
          stock.dayChange *
            Number(stock.qty || 0)
        );
      }

      return sum;
    },
    0
  );

  const dayPnL = Number.isFinite(
    backendDayPnL
  )
    ? backendDayPnL
    : calculatedDayPnL;

  // =========================================================
  // SECTOR ALLOCATION
  // =========================================================

  const allocation: AllocationItem[] =
    useMemo(() => {
      const sectorValues: Record<
        string,
        number
      > = {};

      stocks.forEach((stock) => {
        const sector =
          stock.sector || "Other";

        const value =
          Number(stock.ltp || 0) *
          Number(stock.qty || 0);

        sectorValues[sector] =
          (sectorValues[sector] || 0) +
          value;
      });

      const total = Object.values(
        sectorValues
      ).reduce(
        (sum, value) => sum + value,
        0
      );

      if (total <= 0) {
        return [];
      }

      return Object.entries(sectorValues)
        .map(([name, value]) => ({
          name,
          value: Number(
            ((value / total) * 100).toFixed(2)
          ),
        }))
        .sort((a, b) => b.value - a.value);
    }, [stocks]);

  // =========================================================
  // PORTFOLIO STATISTICS
  // =========================================================

  const profitableCount =
    stocks.filter(
      (stock) =>
        Number(stock.profit || 0) > 0
    ).length;

  const lossCount =
    stocks.filter(
      (stock) =>
        Number(stock.profit || 0) < 0
    ).length;

  const bestPerformer =
    stocks.length > 0
      ? stocks.reduce((best, current) =>
          Number(current.profit || 0) >
          Number(best.profit || 0)
            ? current
            : best
        )
      : null;

  const worstPerformer =
    stocks.length > 0
      ? stocks.reduce((worst, current) =>
          Number(current.profit || 0) <
          Number(worst.profit || 0)
            ? current
            : worst
        )
      : null;

  // =========================================================
  // BUY / SELL NAVIGATION
  // =========================================================

  function openBuySell(
    symbol: string,
    side: "BUY" | "SELL"
  ) {
    window.dispatchEvent(
      new CustomEvent("openBuySell", {
        detail: {
          symbol,
          side,
        },
      })
    );
  }

  // =========================================================
  // EXPORT CSV
  // =========================================================

  function exportCSV() {
    if (stocks.length === 0) {
      return;
    }

    const headers = [
      "Company",
      "Symbol",
      "Sector",
      "Quantity",
      "Average Buy Price",
      "LTP",
      "P&L",
      "Return %",
    ];

    const rows = stocks.map((stock) => {
      const buyPrice = Number(
        stock.buy_price || 0
      );

      const ltp = Number(
        stock.ltp || 0
      );

      const pnl = Number(
        stock.profit || 0
      );

      const returnPct =
        buyPrice > 0
          ? ((ltp - buyPrice) /
              buyPrice) *
            100
          : 0;

      return [
        stock.name ||
          stock.company ||
          "",
        stock.symbol,
        stock.sector || "",
        stock.qty,
        buyPrice,
        ltp,
        pnl,
        returnPct.toFixed(2),
      ];
    });

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => {
            const text = String(value);

            if (
              text.includes(",") ||
              text.includes('"')
            ) {
              return `"${text.replace(
                /"/g,
                '""'
              )}"`;
            }

            return text;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      [csv],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    link.download =
      `InvestmentOS_Portfolio_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // =========================================================
  // LOADING
  // =========================================================

  if (loading && !portfolio) {
    return (
      <div className="p-6">
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <RefreshCw
            size={22}
            className="animate-spin text-blue-600 mx-auto mb-3"
          />

          <p className="text-sm font-medium text-gray-700">
            Loading portfolio...
          </p>

          <p className="text-xs text-gray-400 mt-1">
            Fetching your holdings and
            transaction history.
          </p>
        </div>
      </div>
    );
  }

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="p-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex items-center justify-between mb-6">

        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Portfolio
          </h1>

          <p className="text-sm text-gray-500 mt-0.5">
            {filtered.length} holdings ·
            Live portfolio data
          </p>
        </div>

        <div className="flex gap-2">

          <button
            onClick={() =>
              loadPortfolio(true)
            }
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            Refresh
          </button>

          <button
            onClick={exportCSV}
            disabled={stocks.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50 disabled:opacity-50"
          >
            <Download size={14} />

            Export CSV
          </button>

          <button
            onClick={() =>
              openBuySell(
                stocks[0]?.symbol ||
                  "RELIANCE",
                "BUY"
              )
            }
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
          >
            <Plus size={14} />

            Buy Stock
          </button>

        </div>
      </div>

      {/* =====================================================
          ERROR
      ===================================================== */}

      {error && (
        <div className="flex items-center justify-between mb-5 p-3 bg-red-50 border border-red-200 rounded-md">

          <p className="text-sm text-red-700">
            {error}
          </p>

          <button
            onClick={() =>
              loadPortfolio(true)
            }
            className="text-xs font-semibold text-red-700 hover:underline"
          >
            Retry
          </button>

        </div>
      )}

      {/* =====================================================
          STATS
      ===================================================== */}

      <div className="grid grid-cols-4 gap-4 mb-6">

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <p className="text-xs text-gray-500 font-medium mb-1">
            Portfolio Value
          </p>

          <p className="text-lg font-bold text-gray-900">
            {fmt(currentValue)}
          </p>

          <div className="flex items-center gap-1 mt-1">

            {pnlPct >= 0 ? (
              <ArrowUpRight
                size={13}
                className="text-green-600"
              />
            ) : (
              <ArrowDownRight
                size={13}
                className="text-red-600"
              />
            )}

            <span
              className={`text-xs ${
                pnlPct >= 0
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {pnlPct >= 0 ? "+" : ""}
              {pnlPct.toFixed(2)}% all time
            </span>

          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <p className="text-xs text-gray-500 font-medium mb-1">
            Total Invested
          </p>

          <p className="text-lg font-bold text-gray-900">
            {fmt(totalInvested)}
          </p>

          <p className="text-xs text-gray-400 mt-1">
            Across {stocks.length} holdings
          </p>

        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <p className="text-xs text-gray-500 font-medium mb-1">
            Total P&L
          </p>

          <p
            className={`text-lg font-bold ${
              totalPnL >= 0
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {totalPnL >= 0 ? "+" : "-"}
            {fmt(Math.abs(totalPnL))}
          </p>

          <p
            className={`text-xs mt-1 ${
              totalPnL >= 0
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {totalPnL >= 0 ? "+" : ""}
            {pnlPct.toFixed(2)}%
          </p>

        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <p className="text-xs text-gray-500 font-medium mb-1">
            Today's P&L
          </p>

          <p
            className={`text-lg font-bold ${
              dayPnL >= 0
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {dayPnL >= 0 ? "+" : "-"}
            {fmt(Math.abs(dayPnL))}
          </p>

          <p className="text-xs text-gray-400 mt-1">
            Based on available market data
          </p>

        </div>

      </div>

      {/* =====================================================
          MAIN GRID
      ===================================================== */}

      <div className="grid grid-cols-4 gap-4">

        {/* ===================================================
            TABLE AREA
        =================================================== */}

        <div className="col-span-3">

          {/* TABS */}

          <div className="flex items-center gap-1 mb-3">

            <button
              onClick={() =>
                setTab("holdings")
              }
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                tab === "holdings"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Holdings
            </button>

            <button
              onClick={() =>
                setTab("transactions")
              }
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                tab === "transactions"
                  ? "bg-blue-600 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              Transaction History
            </button>

          </div>

          {/* =================================================
              HOLDINGS
          ================================================= */}

          {tab === "holdings" && (
            <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">

              {/* FILTER BAR */}

              <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-gray-50">

                <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-md px-3 py-1.5 flex-1 max-w-xs">

                  <Search
                    size={13}
                    className="text-gray-400"
                  />

                  <input
                    value={search}
                    onChange={(e) =>
                      setSearch(
                        e.target.value
                      )
                    }
                    placeholder="Search company or symbol..."
                    className="text-sm text-gray-700 placeholder-gray-400 outline-none bg-transparent flex-1"
                  />

                  {search && (
                    <button
                      onClick={() =>
                        setSearch("")
                      }
                    >
                      <X
                        size={12}
                        className="text-gray-400"
                      />
                    </button>
                  )}

                </div>

                <div className="flex items-center gap-2">

                  <Filter
                    size={13}
                    className="text-gray-500"
                  />

                  <select
                    value={sectorFilter}
                    onChange={(e) =>
                      setSectorFilter(
                        e.target.value
                      )
                    }
                    className="border border-gray-200 rounded-md px-2 py-1.5 text-sm text-gray-700 outline-none bg-white"
                  >
                    {sectors.map(
                      (sector) => (
                        <option
                          key={sector}
                          value={sector}
                        >
                          {sector}
                        </option>
                      )
                    )}
                  </select>

                  <select
                    value={plFilter}
                    onChange={(e) =>
                      setPlFilter(
                        e.target.value
                      )
                    }
                    className="border border-gray-200 rounded-md px-2 py-1.5 text-sm text-gray-700 outline-none bg-white"
                  >
                    <option value="All">
                      All P&L
                    </option>

                    <option value="Profit">
                      Profit
                    </option>

                    <option value="Loss">
                      Loss
                    </option>
                  </select>

                </div>

                <span className="text-xs text-gray-400 ml-auto">
                  {filtered.length} results
                </span>

              </div>

              {/* TABLE */}

              <div className="overflow-x-auto">

                <table className="w-full text-sm">

                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">

                    <tr>
                      {[
                        "Company",
                        "Symbol",
                        "Qty",
                        "Avg Buy",
                        "LTP",
                        "P&L",
                        "Return",
                        "Actions",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="text-left px-4 py-3 font-medium whitespace-nowrap"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>

                  </thead>

                  <tbody>

                    {filtered.map(
                      (stock) => {
                        const buyPrice =
                          Number(
                            stock.buy_price ||
                              0
                          );

                        const ltp =
                          Number(
                            stock.ltp || 0
                          );

                        const pnl =
                          Number(
                            stock.profit ||
                              0
                          );

                        const returnPct =
                          buyPrice > 0
                            ? ((ltp -
                                buyPrice) /
                                buyPrice) *
                              100
                            : 0;

                        const up = pnl >= 0;

                        return (
                          <tr
                            key={
                              stock.symbol
                            }
                            className="border-t border-gray-100 hover:bg-blue-50/30 transition-colors"
                          >

                            {/* COMPANY */}

                            <td className="px-4 py-3">

                              <div className="flex items-center gap-2">

                                <div className="w-7 h-7 rounded-md bg-blue-50 flex items-center justify-center flex-shrink-0">
                                  <span className="text-[9px] font-bold text-blue-600">
                                    {stock.symbol.slice(
                                      0,
                                      2
                                    )}
                                  </span>
                                </div>

                                <div>
                                  <span className="font-medium text-gray-800 text-xs whitespace-nowrap">
                                    {stock.name ||
                                      stock.company ||
                                      stock.symbol}
                                  </span>

                                  {stock.sector && (
                                    <p className="text-[10px] text-gray-400">
                                      {stock.sector}
                                    </p>
                                  )}
                                </div>

                              </div>

                            </td>

                            {/* SYMBOL */}

                            <td className="px-4 py-3">

                              <span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                {stock.symbol}
                              </span>

                            </td>

                            {/* QTY */}

                            <td className="px-4 py-3 text-xs font-mono text-gray-700">
                              {stock.qty}
                            </td>

                            {/* BUY */}

                            <td className="px-4 py-3 text-xs font-mono text-gray-600">
                              ₹
                              {buyPrice.toLocaleString(
                                "en-IN",
                                {
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </td>

                            {/* LTP */}

                            <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">
                              ₹
                              {ltp.toLocaleString(
                                "en-IN",
                                {
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </td>

                            {/* P&L */}

                            <td className="px-4 py-3">

                              <span
                                className={`text-xs font-mono font-semibold ${
                                  up
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {up
                                  ? "+"
                                  : "-"}
                                ₹
                                {Math.abs(
                                  pnl
                                ).toLocaleString(
                                  "en-IN",
                                  {
                                    maximumFractionDigits: 0,
                                  }
                                )}
                              </span>

                            </td>

                            {/* RETURN */}

                            <td className="px-4 py-3">

                              <span
                                className={`text-xs font-semibold ${
                                  up
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {up
                                  ? "+"
                                  : ""}
                                {returnPct.toFixed(
                                  2
                                )}
                                %
                              </span>

                            </td>

                            {/* ACTIONS */}

                            <td className="px-4 py-3">

                              <div className="flex gap-1">

                                <button
                                  onClick={() =>
                                    openBuySell(
                                      stock.symbol,
                                      "BUY"
                                    )
                                  }
                                  className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                                >
                                  Buy
                                </button>

                                <button
                                  onClick={() =>
                                    openBuySell(
                                      stock.symbol,
                                      "SELL"
                                    )
                                  }
                                  className="px-2 py-1 text-xs bg-red-50 text-red-600 border border-red-200 rounded hover:bg-red-100"
                                >
                                  Sell
                                </button>

                              </div>

                            </td>

                          </tr>
                        );
                      }
                    )}

                    {filtered.length === 0 && (
                      <tr>

                        <td
                          colSpan={8}
                          className="text-center text-sm text-gray-400 py-10"
                        >
                          {stocks.length === 0
                            ? "No holdings yet. Buy a stock to see it here."
                            : "No holdings match your filters."}
                        </td>

                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </div>
          )}

          {/* =================================================
              TRANSACTIONS
          ================================================= */}

          {tab === "transactions" && (
            <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">

              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50">

                <h2 className="text-sm font-semibold text-gray-700">
                  Transaction History
                </h2>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-sm">

                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200">

                    <tr>

                      {[
                        "Date",
                        "Type",
                        "Symbol",
                        "Qty",
                        "Price",
                        "Amount",
                      ].map((heading) => (
                        <th
                          key={heading}
                          className="text-left px-4 py-3 font-medium whitespace-nowrap"
                        >
                          {heading}
                        </th>
                      ))}

                    </tr>

                  </thead>

                  <tbody>

                    {transactions.map(
                      (transaction, index) => {

                        const price =
                          Number(
                            transaction.price ||
                              0
                          );

                        const amount =
                          Number(
                            transaction.amount ||
                              price *
                                Number(
                                  transaction.qty ||
                                    0
                                )
                          );

                        const isBuy =
                          transaction.type ===
                          "BUY";

                        return (
                          <tr
                            key={`${transaction.symbol}-${index}`}
                            className="border-t border-gray-100 hover:bg-gray-50"
                          >

                            <td className="px-4 py-3 text-xs text-gray-600">
                              {transaction.date}
                            </td>

                            <td className="px-4 py-3">

                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded ${
                                  isBuy
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-600"
                                }`}
                              >
                                {transaction.type}
                              </span>

                            </td>

                            <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">
                              {transaction.symbol}
                            </td>

                            <td className="px-4 py-3 text-xs font-mono text-gray-700">
                              {transaction.qty}
                            </td>

                            <td className="px-4 py-3 text-xs font-mono text-gray-700">
                              ₹
                              {price.toLocaleString(
                                "en-IN",
                                {
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </td>

                            <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">
                              ₹
                              {amount.toLocaleString(
                                "en-IN",
                                {
                                  maximumFractionDigits: 2,
                                }
                              )}
                            </td>

                          </tr>
                        );
                      }
                    )}

                    {transactions.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-center text-sm text-gray-400 py-10"
                        >
                          No transactions found.
                        </td>
                      </tr>
                    )}

                  </tbody>

                </table>

              </div>

            </div>
          )}

        </div>

        {/* ===================================================
            RIGHT SIDEBAR
        =================================================== */}

        <div className="space-y-4">

          {/* SECTOR ALLOCATION */}

          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

            <h2 className="text-sm font-semibold text-gray-800 mb-3">
              Sector Allocation
            </h2>

            {allocation.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-10">
                No sector data available.
              </p>
            ) : (
              <>
                <div className="w-40 h-40 mx-auto">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <PieChart>

                      <Pie
                        data={allocation}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="value"
                        nameKey="name"
                        strokeWidth={0}
                      >

                        {allocation.map(
                          (item, index) => (
                            <Cell
                              key={item.name}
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
                          `${value}%`,
                          "Allocation",
                        ]}
                      />

                    </PieChart>
                  </ResponsiveContainer>

                </div>

                <div className="space-y-2 mt-2">

                  {allocation.map(
                    (item, index) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between"
                      >

                        <div className="flex items-center gap-2">

                          <span
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{
                              backgroundColor:
                                COLORS[
                                  index %
                                    COLORS.length
                                ],
                            }}
                          />

                          <span className="text-xs text-gray-600">
                            {item.name}
                          </span>

                        </div>

                        <span className="text-xs font-semibold text-gray-800">
                          {item.value}%
                        </span>

                      </div>
                    )
                  )}

                </div>
              </>
            )}

          </div>

          {/* PORTFOLIO STATISTICS */}

          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

            <h2 className="text-sm font-semibold text-gray-800 mb-3">
              Portfolio Statistics
            </h2>

            <div className="space-y-2.5">

              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-xs text-gray-500">
                  Total Holdings
                </span>

                <span className="text-xs font-semibold text-gray-800">
                  {stocks.length}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-xs text-gray-500">
                  Profitable
                </span>

                <span className="text-xs font-semibold text-green-600">
                  {profitableCount}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-xs text-gray-500">
                  At Loss
                </span>

                <span className="text-xs font-semibold text-red-600">
                  {lossCount}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5 border-b border-gray-100">
                <span className="text-xs text-gray-500">
                  Best Performer
                </span>

                <span className="text-xs font-semibold text-green-600">
                  {bestPerformer?.symbol ||
                    "-"}
                </span>
              </div>

              <div className="flex justify-between items-center py-1.5">
                <span className="text-xs text-gray-500">
                  Worst Performer
                </span>

                <span className="text-xs font-semibold text-red-600">
                  {worstPerformer?.symbol ||
                    "-"}
                </span>
              </div>

            </div>

          </div>

          {/* QUICK ACTION */}

          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

            <h2 className="text-sm font-semibold text-gray-800 mb-3">
              Quick Action
            </h2>

            <button
              onClick={() =>
                openBuySell(
                  stocks[0]?.symbol ||
                    "RELIANCE",
                  "BUY"
                )
              }
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
            >
              <Plus size={15} />
              Buy Stock
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}