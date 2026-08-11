import { useState } from "react";
import { RefreshCw, Database, ArrowRight, AlertTriangle } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface Props { onSwitch: () => void; }

const demoHoldings = [
  { company: "Reliance Industries", symbol: "RELIANCE", qty: 10, buy: 2450.0, ltp: 2891.3, sector: "Energy" },
  { company: "HDFC Bank", symbol: "HDFCBANK", qty: 25, buy: 1600.0, ltp: 1723.45, sector: "Finance" },
  { company: "Infosys", symbol: "INFY", qty: 20, buy: 1500.0, ltp: 1612.2, sector: "IT" },
  { company: "TCS", symbol: "TCS", qty: 5, buy: 3600.0, ltp: 3942.1, sector: "IT" },
  { company: "Asian Paints", symbol: "ASIANPAINT", qty: 8, buy: 3200.0, ltp: 2987.5, sector: "FMCG" },
];

const demoChartData = [
  { month: "Jan", value: 480000 }, { month: "Feb", value: 512000 },
  { month: "Mar", value: 498000 }, { month: "Apr", value: 534000 },
  { month: "May", value: 558000 }, { month: "Jun", value: 582000 }, { month: "Jul", value: 604000 },
];

const demoTransactions = [
  { date: "15 Jul 2026", type: "BUY", symbol: "HDFCBANK", qty: 10, price: 1710.0 },
  { date: "10 Jul 2026", type: "BUY", symbol: "TCS", qty: 5, price: 3890.0 },
  { date: "5 Jul 2026", type: "SELL", symbol: "INFY", qty: 5, price: 1595.0 },
  { date: "1 Jul 2026", type: "BUY", symbol: "RELIANCE", qty: 10, price: 2450.0 },
];

const demoAllocData = [
  { name: "IT", value: 40, color: "#2563EB" },
  { name: "Finance", value: 30, color: "#16A34A" },
  { name: "Energy", value: 18, color: "#F59E0B" },
  { name: "FMCG", value: 12, color: "#8B5CF6" },
];

const sampleData = [
  { name: "Tech Portfolio", desc: "INFY, TCS, WIPRO, HCLTECH, TECHM" },
  { name: "Banking Portfolio", desc: "HDFCBANK, ICICIBANK, AXISBANK, SBILIFE" },
  { name: "Balanced Portfolio", desc: "Mix of IT, Finance, FMCG, Auto, Pharma" },
  { name: "Dividend Portfolio", desc: "ITC, COALIND, HCLTECH, NESTLEIND" },
];

export default function DemoPortfolioScreen({ onSwitch }: Props) {
  const [resetConfirm, setResetConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [loadedSample, setLoadedSample] = useState<string | null>(null);

  const totalInvested = demoHoldings.reduce((s, h) => s + h.buy * h.qty, 0);
  const currentValue = demoHoldings.reduce((s, h) => s + h.ltp * h.qty, 0);
  const pnl = currentValue - totalInvested;
  const pct = (pnl / totalInvested) * 100;

  function doReset() {
    setResetConfirm(false);
    setResetting(true);
    setTimeout(() => { setResetting(false); setResetDone(true); setTimeout(() => setResetDone(false), 2000); }, 1500);
  }

  function fmt(n: number) {
    if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
    return `₹${n.toLocaleString("en-IN")}`;
  }

  return (
    <div className="p-6">
      {/* Demo Banner */}
      <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-300 rounded-lg mb-6">
        <AlertTriangle size={18} className="text-amber-600 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-bold text-amber-800">You are viewing the Demo Portfolio</p>
          <p className="text-xs text-amber-700 mt-0.5">All data is simulated. No real money is involved. Switch to Live Portfolio to track real investments.</p>
        </div>
        <button onClick={onSwitch} className="flex items-center gap-1.5 px-4 py-2 bg-amber-600 text-white text-sm font-semibold rounded-md hover:bg-amber-700 flex-shrink-0">
          Switch to Live <ArrowRight size={14} />
        </button>
      </div>

      {resetDone && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-md mb-4 text-sm text-green-700">
          Demo portfolio has been reset to default state.
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Demo Portfolio</h1>
          <p className="text-sm text-gray-500 mt-0.5">Practice investing without real money</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setResetConfirm(true)} className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50">
            <RefreshCw size={14} className={resetting ? "animate-spin" : ""} />
            {resetting ? "Resetting..." : "Reset Demo"}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          { label: "Demo Portfolio Value", value: fmt(currentValue), color: "text-gray-900" },
          { label: "Total Invested", value: fmt(totalInvested), color: "text-gray-900" },
          { label: "Unrealised P&L", value: `+₹${pnl.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`, color: "text-green-600" },
          { label: "Overall Return", value: `+${pct.toFixed(2)}%`, color: "text-green-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-amber-200 rounded-lg p-4 shadow-sm bg-amber-50/30">
            <p className="text-xs text-gray-500 font-medium mb-1">{s.label}</p>
            <p className={`text-lg font-bold ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Left: Holdings + Transactions */}
        <div className="col-span-2 space-y-4">
          {/* Holdings */}
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-800">Demo Holdings</h2>
              <span className="text-xs text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">Demo Mode</span>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <tr>
                  {["Company", "Symbol", "Qty", "Buy Price", "LTP", "P&L", "Return"].map((h) => (
                    <th key={h} className="text-left px-4 py-2.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {demoHoldings.map((h) => {
                  const gain = (h.ltp - h.buy) * h.qty;
                  const ret = ((h.ltp - h.buy) / h.buy) * 100;
                  const up = gain >= 0;
                  return (
                    <tr key={h.symbol} className="border-t border-gray-100 hover:bg-amber-50/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded bg-amber-100 flex items-center justify-center">
                            <span className="text-[9px] font-bold text-amber-600">{h.symbol.slice(0, 2)}</span>
                          </div>
                          <span className="text-xs font-medium text-gray-800">{h.company}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="text-xs font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{h.symbol}</span></td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-700">{h.qty}</td>
                      <td className="px-4 py-3 text-xs font-mono text-gray-600">₹{h.buy.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">₹{h.ltp.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-mono font-semibold ${up ? "text-green-600" : "text-red-600"}`}>
                          {up ? "+" : "-"}₹{Math.abs(gain).toLocaleString("en-IN", { maximumFractionDigits: 0 })}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold ${up ? "text-green-600" : "text-red-600"}`}>{up ? "+" : ""}{ret.toFixed(2)}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Demo Transactions */}
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-800">Demo Transactions</h2>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                <tr>
                  {["Date", "Type", "Symbol", "Qty", "Price", "Amount"].map((h) => (
                    <th key={h} className="text-left px-4 py-2.5 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {demoTransactions.map((t, i) => (
                  <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                    <td className="px-4 py-3 text-xs text-gray-600">{t.date}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${t.type === "BUY" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>{t.type}</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">{t.symbol}</td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-700">{t.qty}</td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-700">₹{t.price.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3 text-xs font-mono font-semibold text-gray-800">₹{(t.qty * t.price).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Demo Chart */}
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
            <h2 className="text-sm font-semibold text-gray-800 mb-3">Demo Portfolio Growth</h2>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={demoChartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="demoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 100000).toFixed(0)}L`} />
                  <Tooltip formatter={(v: any) => [`₹${Number(v).toLocaleString("en-IN")}`, "Demo Value"]} contentStyle={{ fontSize: 11, borderRadius: 6 }} />
                  <Area type="monotone" dataKey="value" name="demoPortfolio" stroke="#F59E0B" strokeWidth={2} fill="url(#demoGrad)" dot={false} activeDot={{ r: 4, fill: "#F59E0B", stroke: "#fff", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right: Allocation + Load Sample + Switch CTA */}
        <div className="space-y-4">
          {/* Allocation */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-800 mb-3">Sector Allocation</h2>
            <div className="flex justify-center">
              <div className="w-36 h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={demoAllocData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} paddingAngle={3} dataKey="value" strokeWidth={0}>
                      {demoAllocData.map((e, i) => <Cell key={`demo-cell-${i}`} fill={e.color} />)}
                    </Pie>
                    <Tooltip formatter={(v: any) => [`${v}%`, ""]} contentStyle={{ fontSize: 11, borderRadius: 6 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="space-y-2 mt-2">
              {demoAllocData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ background: d.color }} />
                    <span className="text-xs text-gray-600">{d.name}</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-800">{d.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Load Sample Data */}
          <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Database size={14} className="text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-800">Load Sample Portfolio</h2>
            </div>
            <div className="space-y-2">
              {sampleData.map((s) => (
                <button
                  key={s.name}
                  onClick={() => setLoadedSample(s.name)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors ${loadedSample === s.name ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:bg-gray-50"}`}
                >
                  <p className="text-xs font-semibold text-gray-800">{s.name}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
            {loadedSample && (
              <p className="text-xs text-blue-600 mt-2 text-center font-medium">"{loadedSample}" loaded!</p>
            )}
          </div>

          {/* Switch CTA */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 shadow-sm text-center">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3">
              <ArrowRight size={18} className="text-amber-600" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 mb-1">Ready to invest for real?</h3>
            <p className="text-xs text-gray-500 mb-3">Switch to your Live Portfolio to track actual investments.</p>
            <button onClick={onSwitch} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 transition-colors">
              Switch to Live Portfolio
            </button>
          </div>
        </div>
      </div>

      {/* Reset Confirm */}
      {resetConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-5 w-80">
            <h3 className="text-base font-bold text-gray-900 mb-2">Reset Demo Portfolio?</h3>
            <p className="text-sm text-gray-600 mb-4">This will clear all demo transactions and restore default holdings.</p>
            <div className="flex gap-3">
              <button onClick={() => setResetConfirm(false)} className="flex-1 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50">Cancel</button>
              <button onClick={doReset} className="flex-1 py-2 bg-amber-600 text-white text-sm font-semibold rounded-md hover:bg-amber-700">Reset</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
