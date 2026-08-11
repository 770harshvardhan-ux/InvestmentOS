import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Briefcase,
  TrendingUp,
  BarChart3,
  Brain,
  BookOpen,
  FileText,
  Settings,
  LogOut,
  Bell,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Minus,
  AlertCircle,
  Info,
  Zap,
  X,
  Activity,
  Shield,
  Menu,
  Star,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import LandingScreen from "./LandingScreen";
import ModeSelectScreen from "./ModeSelectScreen";
import ZerodhaConnectScreen from "./ZerodhaConnectScreen";
import PortfolioScreen from "./PortfolioScreen";
import BuySellScreen from "./BuySellScreen";
import MarketScreen from "./MarketScreen";
import StockDetailScreen from "./StockDetailScreen";
import AnalyticsScreen from "./AnalyticsScreen";
import AIAdvisorScreen from "./AIAdvisorScreen";
import JournalScreen from "./JournalScreen";
import ReportsScreen from "./ReportsScreen";
import SettingsScreen from "./SettingsScreen";
import WatchlistScreen from "./WatchlistScreen";

const API = "http://127.0.0.1:8000/api";

const notifications = [
  {
    type: "alert",
    title: "Portfolio data is live",
    time: "Now",
    tag: "PORTFOLIO",
    color: "#16A34A",
    category: "System",
    read: false,
  },
  {
    type: "news",
    title: "Market prices loaded from Django",
    time: "Now",
    tag: "MARKET",
    color: "#2563EB",
    category: "Market",
    read: false,
  },
];

const sidebarLinks = [
  { icon: LayoutDashboard, label: "Dashboard" },
  { icon: Briefcase, label: "Portfolio" },
  { icon: TrendingUp, label: "Buy / Sell" },
  { icon: BarChart3, label: "Market" },
  { icon: Star, label: "Watchlist" },
  { icon: Activity, label: "Analytics" },
  { icon: Brain, label: "AI Advisor" },
  { icon: BookOpen, label: "Journal" },
  { icon: FileText, label: "Reports" },
  { icon: Settings, label: "Settings" },
];

function fmt(n: number) {
  const value = Number(n || 0);

  if (value >= 10000000) {
    return `₹${(value / 10000000).toFixed(2)}Cr`;
  }

  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(2)}L`;
  }

  return `₹${value.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

interface DashboardScreenProps {
  onNavigate: (screen: string) => void;
}

function DashboardScreen({ onNavigate }: DashboardScreenProps) {
  const [period, setPeriod] = useState("1Y");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    try {
      const response = await fetch(`${API}/dashboard/`, {
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Dashboard HTTP ${response.status}`);
      }

      const json = await response.json();

      setData(json);
    } catch (error) {
      console.error("Dashboard load error:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();

    const refresh = () => {
      loadDashboard();
    };

    window.addEventListener("portfolioUpdated", refresh);

    return () => {
      window.removeEventListener("portfolioUpdated", refresh);
    };
  }, []);

  const portfolioValue = Number(data?.portfolio_value || 0);
  const invested = Number(data?.invested || 0);
  const profit = Number(data?.profit || 0);
  const todayProfit = Number(data?.today_profit || 0);

  const pnlPct = invested
    ? (profit / invested) * 100
    : 0;

  const stocks = data?.stocks || [];
  const allocation = data?.allocation || [];

  const chart = (data?.chart || []).map((item: any) => ({
    ...item,
    value:
      Number(item.value) < 1000
        ? Number(item.value) * 100000
        : Number(item.value),
  }));

  const colors = [
    "#2563EB",
    "#16A34A",
    "#F59E0B",
    "#8B5CF6",
    "#EC4899",
    "#14B8A6",
  ];

  if (loading && !data) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="p-6">

      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Dashboard
          </h1>

          <p className="text-sm text-gray-500 mt-0.5">
            InvestmentOS · NSE/BSE ·{" "}
            {data?.market_status || "Open"}
          </p>
        </div>

        <div className="flex gap-2">

          <button
            onClick={() => onNavigate("Buy / Sell")}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
          >
            <Plus size={14} />
            Buy Stock
          </button>

          <button
            onClick={() => onNavigate("Buy / Sell")}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-md border border-red-200 hover:bg-red-100"
          >
            <Minus size={14} />
            Sell Stock
          </button>

        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-4 gap-4 mb-6">

        {[
          {
            label: "Portfolio Value",
            value: fmt(portfolioValue),
            sub: `${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}% all time`,
            up: pnlPct >= 0,
            icon: Briefcase,
            bg: "#EFF6FF",
            color: "#2563EB",
          },

          {
            label: "Today's P&L",
            value: `${todayProfit >= 0 ? "+" : "-"}${fmt(
              Math.abs(todayProfit)
            )}`,
            sub: "Based on previous close",
            up: todayProfit >= 0,
            icon: TrendingUp,
            bg: "#F0FDF4",
            color: "#16A34A",
          },

          {
            label: "Portfolio Health",
            value: `${data?.portfolio_health ?? 0} / 100`,
            sub:
              data?.recommendation ||
              "No recommendation",
            up: null,
            icon: Shield,
            bg: "#FEF3C7",
            color: "#D97706",
          },

          {
            label: "Available Cash",
            value: fmt(
              Number(data?.available_cash || 0)
            ),
            sub: "After completed orders",
            up: null,
            icon: Briefcase,
            bg: "#F5F3FF",
            color: "#7C3AED",
          },

        ].map((s) => (

          <div
            key={s.label}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
          >

            <div className="flex items-center justify-between mb-3">

              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {s.label}
              </p>

              <div
                className="w-8 h-8 rounded-md flex items-center justify-center"
                style={{ background: s.bg }}
              >
                <s.icon
                  size={15}
                  style={{ color: s.color }}
                />
              </div>

            </div>

            <p className="text-2xl font-bold text-gray-900">
              {s.value}
            </p>

            <div className="flex items-center gap-1 mt-1">

              {s.up === true && (
                <ArrowUpRight
                  size={13}
                  className="text-green-600"
                />
              )}

              {s.up === false && (
                <ArrowDownRight
                  size={13}
                  className="text-red-600"
                />
              )}

              <span
                className={`text-xs ${
                  s.up === true
                    ? "text-green-600"
                    : s.up === false
                    ? "text-red-600"
                    : "text-gray-500"
                }`}
              >
                {s.sub}
              </span>

            </div>

          </div>

        ))}

      </div>

      {/* CHART + ALLOCATION */}
      <div className="grid grid-cols-3 gap-4 mb-6">

        {/* PORTFOLIO GROWTH */}
        <div className="col-span-2 bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <div className="flex items-center justify-between mb-4">

            <h2 className="text-sm font-semibold text-gray-800">
              Portfolio Growth
            </h2>

            <div className="flex gap-1">

              {["1M", "3M", "6M", "1Y"].map(
                (p) => (

                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-2.5 py-1 text-xs rounded font-medium ${
                      period === p
                        ? "bg-blue-600 text-white"
                        : "text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {p}
                  </button>

                )
              )}

            </div>

          </div>

          <div className="h-52">

            {chart.length === 0 ? (

              <div className="h-full flex items-center justify-center text-sm text-gray-400">
                No portfolio history available.
              </div>

            ) : (

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <AreaChart data={chart}>

                  <defs>

                    <linearGradient
                      id="dashGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >

                      <stop
                        offset="5%"
                        stopColor="#2563EB"
                        stopOpacity={0.12}
                      />

                      <stop
                        offset="95%"
                        stopColor="#2563EB"
                        stopOpacity={0}
                      />

                    </linearGradient>

                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#F3F4F6"
                  />

                  <XAxis
                    dataKey="month"
                    tick={{
                      fontSize: 11,
                      fill: "#9CA3AF",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fontSize: 10,
                      fill: "#9CA3AF",
                    }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      `${(Number(v) / 100000).toFixed(0)}L`
                    }
                  />

                  <Tooltip
                    formatter={(v: any) => [
                      fmt(Number(v)),
                      "Portfolio Value",
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#dashGrad)"
                    dot={true}
                  />

                </AreaChart>

              </ResponsiveContainer>

            )}

          </div>

          <p className="text-[11px] text-gray-400 mt-2">
            Historical chart data will populate as
            historical portfolio records are added.
          </p>

        </div>

        {/* SECTOR ALLOCATION */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

          <h2 className="text-sm font-semibold text-gray-800 mb-4">
            Sector Allocation
          </h2>

          {allocation.length === 0 ? (

            <p className="text-sm text-gray-400 text-center py-10">
              No holdings yet.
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
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={3}
                      dataKey="value"
                      nameKey="name"
                      strokeWidth={0}
                    >

                      {allocation.map(
                        (_: any, i: number) => (

                          <Cell
                            key={i}
                            fill={
                              colors[
                                i % colors.length
                              ]
                            }
                          />

                        )
                      )}

                    </Pie>

                    <Tooltip
                      formatter={(v: any) => [
                        `${v}%`,
                        "",
                      ]}
                    />

                  </PieChart>

                </ResponsiveContainer>

              </div>

              <div className="space-y-1.5 mt-2">

                {allocation.map(
                  (d: any, i: number) => (

                    <div
                      key={d.name}
                      className="flex items-center justify-between"
                    >

                      <div className="flex items-center gap-2">

                        <span
                          className="w-2.5 h-2.5 rounded-sm"
                          style={{
                            background:
                              colors[
                                i %
                                  colors.length
                              ],
                          }}
                        />

                        <span className="text-xs text-gray-600">
                          {d.name}
                        </span>

                      </div>

                      <span className="text-xs font-semibold text-gray-800">
                        {d.value}%
                      </span>

                    </div>

                  )
                )}

              </div>

            </>

          )}

        </div>

      </div>

      {/* HOLDINGS + SUMMARY */}
      <div className="grid grid-cols-3 gap-4">

        {/* CURRENT HOLDINGS */}
        <div className="col-span-2 bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">

          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">

            <h2 className="text-sm font-semibold text-gray-800">
              Current Holdings
            </h2>

            <span className="text-xs text-gray-400">
              {stocks.length} holdings
            </span>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-sm">

              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">

                <tr>

                  {[
                    "Company",
                    "Symbol",
                    "Qty",
                    "Buy Price",
                    "LTP",
                    "P&L",
                    "%",
                  ].map((h) => (

                    <th
                      key={h}
                      className="text-left px-4 py-2.5 font-medium"
                    >
                      {h}
                    </th>

                  ))}

                </tr>

              </thead>

              <tbody>

                {stocks.map((h: any) => {

                  const gain = Number(
                    h.profit || 0
                  );

                  const buyPrice = Number(
                    h.buy_price || 0
                  );

                  const ltp = Number(
                    h.ltp || 0
                  );

                  const pct =
                    buyPrice > 0
                      ? ((ltp - buyPrice) /
                          buyPrice) *
                        100
                      : 0;

                  return (

                    <tr
                      key={h.symbol}
                      className="border-t border-gray-100 hover:bg-gray-50"
                    >

                      <td className="px-4 py-3 font-medium text-gray-800 text-xs">
                        {h.name}
                      </td>

                      <td className="px-4 py-3 text-xs font-mono">
                        {h.symbol}
                      </td>

                      <td className="px-4 py-3 text-xs font-mono">
                        {h.qty}
                      </td>

                      <td className="px-4 py-3 text-xs font-mono">
                        ₹
                        {buyPrice.toLocaleString(
                          "en-IN"
                        )}
                      </td>

                      <td className="px-4 py-3 text-xs font-mono font-semibold">
                        ₹
                        {ltp.toLocaleString(
                          "en-IN"
                        )}
                      </td>

                      <td
                        className={`px-4 py-3 text-xs font-mono font-semibold ${
                          gain >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {gain >= 0 ? "+" : "-"}₹
                        {Math.abs(
                          gain
                        ).toLocaleString(
                          "en-IN",
                          {
                            maximumFractionDigits: 0,
                          }
                        )}
                      </td>

                      <td
                        className={`px-4 py-3 text-xs font-semibold ${
                          pct >= 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {pct >= 0 ? "+" : ""}
                        {pct.toFixed(2)}%
                      </td>

                    </tr>

                  );

                })}

                {stocks.length === 0 && (

                  <tr>

                    <td
                      colSpan={7}
                      className="text-center py-8 text-sm text-gray-400"
                    >
                      No holdings yet. Buy a stock
                      to see it here.
                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        </div>

        {/* PORTFOLIO SUMMARY */}
        <div className="space-y-4">

          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">

            <h2 className="text-sm font-semibold text-gray-800 mb-3">
              Portfolio Summary
            </h2>

            <div className="space-y-2">

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Invested
                </span>

                <b>{fmt(invested)}</b>

              </div>

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Current Value
                </span>

                <b>{fmt(portfolioValue)}</b>

              </div>

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Total P&L
                </span>

                <b
                  className={
                    profit >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  {profit >= 0 ? "+" : "-"}
                  {fmt(Math.abs(profit))}
                </b>

              </div>

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Today's P&L
                </span>

                <b
                  className={
                    todayProfit >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  {todayProfit >= 0 ? "+" : "-"}
                  {fmt(Math.abs(todayProfit))}
                </b>

              </div>

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Buy Orders
                </span>

                <b>
                  {data?.buy_orders || 0}
                </b>

              </div>

              <div className="flex justify-between text-xs">

                <span className="text-gray-500">
                  Sell Orders
                </span>

                <b>
                  {data?.sell_orders || 0}
                </b>

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default function App() {

  /*
   * FINAL PUBLIC FLOW
   *
   * Landing
   *    ↓
   * Account Mode Selection
   *    ↓
   * Demo → Dashboard
   * Live → Zerodha Connection → Dashboard
   *
   * There is NO login / registration / email-password screen.
   */

  const [screen, setScreen] = useState<
    "landing" | "modeSelect" | "zerodha" | "dashboard"
  >("landing");

  const [loginType, setLoginType] = useState<
    "demo" | "live"
  >("demo");

  const [active, setActive] =
    useState("Dashboard");

  const [notifOpen, setNotifOpen] =
    useState(false);

  const [collapsed, setCollapsed] =
    useState(false);

  const [notifList, setNotifList] =
    useState(notifications);

  function markAllRead() {

    setNotifList((prev) =>
      prev.map((n) => ({
        ...n,
        read: true,
      }))
    );

  }

  function clearAll() {

    setNotifList([]);

    setNotifOpen(false);

  }

  function renderContent() {

    switch (active) {

      case "Portfolio":
        return <PortfolioScreen />;

      case "Buy / Sell":
        return <BuySellScreen />;

      case "Market":
        return <MarketScreen />;

      case "Watchlist":
        return <WatchlistScreen />;

      case "Analytics":
        return <AnalyticsScreen />;

      case "AI Advisor":
        return <AIAdvisorScreen />;

      case "Journal":
        return <JournalScreen />;

      case "Reports":
        return <ReportsScreen />;

      case "Settings":

        return (
          <SettingsScreen
            onLogout={() => {
              setActive("Dashboard");
              setScreen("modeSelect");
            }}
          />
        );

      case "Stock Details":
        return <StockDetailScreen />;

      default:

        return (
          <DashboardScreen
            onNavigate={setActive}
          />
        );

    }

  }

  /*
   * LANDING PAGE
   *
   * Get Started now goes directly
   * to Demo / Live account selection.
   */

  if (screen === "landing") {

    return (
      <LandingScreen
        onGetStarted={() =>
          setScreen("modeSelect")
        }
      />
    );

  }

  /*
   * ACCOUNT MODE SELECTION
   */

  if (screen === "modeSelect") {

    return (
      <ModeSelectScreen

        onDemo={() => {

          setLoginType("demo");

          setScreen("dashboard");

          setActive("Dashboard");

        }}

        onLive={() => {

          setLoginType("live");

          setScreen("zerodha");

        }}

        onBack={() =>
          setScreen("landing")
        }

      />
    );

  }

  /*
   * LIVE ACCOUNT / ZERODHA CONNECTION
   */

  if (screen === "zerodha") {

    return (
      <ZerodhaConnectScreen

        onConnected={() => {

          setLoginType("live");

          setScreen("dashboard");

          setActive("Dashboard");

        }}

        onBack={() =>
          setScreen("modeSelect")
        }

      />
    );

  }

  const unreadCount =
    notifList.filter(
      (n) => !n.read
    ).length;

  /*
   * MAIN APPLICATION
   */

  return (

    <div
      className="flex h-screen bg-gray-50 overflow-hidden"
      style={{
        fontFamily:
          "Inter, sans-serif",
      }}
    >

      {/* SIDEBAR */}

      <aside
        className={`flex-shrink-0 bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ${
          collapsed
            ? "w-14"
            : "w-52"
        }`}
      >

        {/* LOGO */}

        <div className="h-14 flex items-center px-3 border-b border-gray-200 gap-2.5 flex-shrink-0">

          <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center flex-shrink-0">

            <TrendingUp
              size={14}
              className="text-white"
            />

          </div>

          {!collapsed && (

            <span className="text-sm font-bold text-gray-800">

              Investment

              <span className="text-blue-600">
                OS
              </span>

            </span>

          )}

          <button
            className="ml-auto text-gray-400 hover:text-gray-600"
            onClick={() =>
              setCollapsed(!collapsed)
            }
          >

            <Menu size={14} />

          </button>

        </div>

        {/* ACCOUNT MODE */}

        {!collapsed && (

          <div className="px-2 pt-2">

            <div
              className={`w-full px-2.5 py-1.5 rounded-md border text-center text-[10px] font-bold tracking-wide ${
                loginType === "demo"
                  ? "bg-blue-50 border-blue-200 text-blue-700"
                  : "bg-orange-50 border-orange-200 text-orange-700"
              }`}
            >

              {loginType === "demo"
                ? "• DEMO ACCOUNT"
                : "• LIVE ACCOUNT"}

            </div>

          </div>

        )}

        {/* NAVIGATION */}

        <nav className="flex-1 py-3 px-2 flex flex-col gap-0.5 overflow-y-auto">

          {sidebarLinks.map(
            ({
              icon: Icon,
              label,
            }) => {

              const isActive =
                active === label;

              return (

                <button
                  key={label}
                  onClick={() =>
                    setActive(label)
                  }
                  className={`flex items-center gap-3 px-2.5 py-2 rounded-md text-left text-sm transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-800"
                  }`}
                >

                  <Icon
                    size={15}
                    className="flex-shrink-0"
                  />

                  {!collapsed && (

                    <span className="text-xs font-medium">
                      {label}
                    </span>

                  )}

                </button>

              );

            }
          )}

        </nav>

        {/* SWITCH ACCOUNT */}

        <div className="p-2 border-t border-gray-200">

          <button
            onClick={() => {
              setActive("Dashboard");
              setScreen("modeSelect");
            }}
            className="flex items-center gap-3 px-2.5 py-2 rounded-md text-left text-gray-500 hover:bg-blue-50 hover:text-blue-600 w-full transition-colors"
          >

            <LogOut
              size={15}
              className="flex-shrink-0"
            />

            {!collapsed && (

              <span className="text-xs font-medium">
                Switch Account
              </span>

            )}

          </button>

        </div>

      </aside>

      {/* MAIN AREA */}

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* HEADER */}

        <header className="h-14 bg-white border-b border-gray-200 flex items-center px-5 gap-4 flex-shrink-0 z-10">

          <div className="flex items-center gap-1.5">

            <span className="text-xs text-gray-400">
              InvestmentOS
            </span>

            <span className="text-xs text-gray-300">
              /
            </span>

            <span className="text-xs font-semibold text-gray-700">
              {active}
            </span>

          </div>

          <div className="flex-1" />

          {/* SEARCH */}

          <div className="flex items-center gap-1.5 bg-gray-100 rounded-md px-3 py-1.5 w-48">

            <Search
              size={13}
              className="text-gray-400 flex-shrink-0"
            />

            <input
              type="text"
              placeholder="Search stocks..."
              className="bg-transparent text-xs text-gray-700 placeholder-gray-400 outline-none w-full"
            />

          </div>

          {/* MARKET STATUS */}

          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 rounded-md border border-green-200">

            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />

            <span className="text-xs font-medium text-green-700">
              Market Open
            </span>

          </div>

          {/* NOTIFICATIONS */}

          <div className="relative">

            <button
              onClick={() =>
                setNotifOpen(!notifOpen)
              }
              className="w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center hover:bg-gray-200 relative"
            >

              <Bell
                size={14}
                className="text-gray-500"
              />

              {unreadCount > 0 && (

                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>

              )}

            </button>

            {notifOpen && (

              <div className="absolute right-0 top-10 w-80 bg-white border border-gray-200 rounded-lg shadow-xl z-50">

                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">

                  <span className="text-sm font-bold text-gray-800">
                    Notifications
                  </span>

                  <div className="flex items-center gap-2">

                    {unreadCount > 0 && (

                      <button
                        onClick={
                          markAllRead
                        }
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Mark all read
                      </button>

                    )}

                    <button
                      onClick={() =>
                        setNotifOpen(false)
                      }
                    >

                      <X
                        size={13}
                        className="text-gray-400"
                      />

                    </button>

                  </div>

                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">

                  {notifList.map(
                    (a, i) => (

                      <div
                        key={i}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer ${
                          a.read
                            ? "opacity-60"
                            : ""
                        }`}
                        onClick={() =>
                          setNotifList(
                            (prev) =>
                              prev.map(
                                (
                                  n,
                                  ni
                                ) =>
                                  ni === i
                                    ? {
                                        ...n,
                                        read: true,
                                      }
                                    : n
                              )
                          )
                        }
                      >

                        <div className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0">

                          {a.type ===
                            "alert" && (

                            <AlertCircle
                              size={13}
                              style={{
                                color:
                                  a.color,
                              }}
                            />

                          )}

                          {a.type ===
                            "news" && (

                            <Info
                              size={13}
                              style={{
                                color:
                                  a.color,
                              }}
                            />

                          )}

                          {a.type ===
                            "dividend" && (

                            <Zap
                              size={13}
                              style={{
                                color:
                                  a.color,
                              }}
                            />

                          )}

                        </div>

                        <div className="flex-1">

                          <p className="text-xs font-medium text-gray-800">
                            {a.title}
                          </p>

                          <p className="text-[10px] text-gray-400">
                            {a.category} ·{" "}
                            {a.time}
                          </p>

                        </div>

                      </div>

                    )
                  )}

                </div>

                {notifList.length > 0 && (

                  <div className="px-4 py-2.5 border-t border-gray-100">

                    <button
                      onClick={
                        clearAll
                      }
                      className="text-xs text-red-500 hover:underline"
                    >
                      Clear All
                    </button>

                  </div>

                )}

              </div>

            )}

          </div>

        </header>

        {/* CONTENT */}

        <main className="flex-1 overflow-y-auto">

          {renderContent()}

        </main>

      </div>

    </div>

  );
}