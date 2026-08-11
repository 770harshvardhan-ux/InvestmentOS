import { useState } from "react";
import {
  TrendingUp, ArrowLeft, Wifi, Shield, CheckCircle,
  Eye, EyeOff, Loader, AlertTriangle, Lock
} from "lucide-react";

interface Props {
  onConnected: () => void;
  onBack: () => void;
}

type FlowStep = "form" | "connecting" | "done";

interface StepState {
  label: string;
  status: "pending" | "running" | "done";
}

const INIT_STEPS: StepState[] = [
  { label: "Connecting to Zerodha", status: "pending" },
  { label: "Authenticating credentials", status: "pending" },
  { label: "Synchronizing portfolio", status: "pending" },
  { label: "Synchronizing holdings", status: "pending" },
  { label: "Synchronizing transactions", status: "pending" },
  { label: "Connection flow complete", status: "pending" },
];

const inputCls = "w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 placeholder-gray-400 transition-colors";

export default function ZerodhaConnectScreen({ onConnected, onBack }: Props) {
  const [flowStep, setFlowStep] = useState<FlowStep>("form");
  const [steps, setSteps] = useState<StepState[]>(INIT_STEPS);
  const [showSecret, setShowSecret] = useState(false);
  const [form, setForm] = useState({ clientId: "", apiKey: "", apiSecret: "", redirectUrl: "http://localhost:5173/kite/callback" });

  function handleInput(field: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function startConnectionFlow() {
    setFlowStep("connecting");
    setSteps(INIT_STEPS.map((s) => ({ ...s, status: "pending" })));

    for (let i = 0; i < INIT_STEPS.length; i++) {
      // Mark current step as running
      setSteps((prev) => prev.map((s, idx) => idx === i ? { ...s, status: "running" } : s));
      await new Promise((r) => setTimeout(r, 900 + Math.random() * 500));
      // Mark current step as done
      setSteps((prev) => prev.map((s, idx) => idx === i ? { ...s, status: "done" } : s));
      await new Promise((r) => setTimeout(r, 150));
    }

    await new Promise((r) => setTimeout(r, 600));
    setFlowStep("done");
  }

  // ── Form ──────────────────────────────────────────────────────────
  if (flowStep === "form") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col" style={{ fontFamily: "Inter, sans-serif" }}>
        {/* Top bar */}
        <div className="h-14 bg-white border-b border-gray-200 flex items-center px-6 gap-3">
          <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors">
            <ArrowLeft size={13} /> Back
          </button>
          <div className="w-px h-4 bg-gray-200" />
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
              <TrendingUp size={12} className="text-white" />
            </div>
            <span className="text-sm font-bold text-gray-800">Investment<span className="text-blue-600">OS</span></span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-orange-100 flex items-center justify-center">
              <Wifi size={12} className="text-orange-600" />
            </div>
            <span className="text-xs font-semibold text-orange-600">Live Account Setup</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-2xl">
            <div className="grid grid-cols-5 gap-8">
              {/* Form panel */}
              <div className="col-span-3 bg-white border border-gray-200 rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                    <Wifi size={20} className="text-orange-500" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-gray-900">Connect Zerodha</h2>
                    <p className="text-xs text-gray-400">Kite Connect broker integration</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Client ID / User ID</label>
                    <input
                      type="text"
                      placeholder="e.g. AB1234"
                      value={form.clientId}
                      onChange={(e) => handleInput("clientId", e.target.value.toUpperCase())}
                      className={inputCls}
                    />
                    <p className="text-[11px] text-gray-400 mt-1">Your Zerodha client ID (found in your Kite profile)</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">API Key</label>
                    <input
                      type="text"
                      placeholder="Kite Connect API Key"
                      value={form.apiKey}
                      onChange={(e) => handleInput("apiKey", e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">API Secret</label>
                    <div className="relative">
                      <input
                        type={showSecret ? "text" : "password"}
                        placeholder="Kite Connect API Secret"
                        value={form.apiSecret}
                        onChange={(e) => handleInput("apiSecret", e.target.value)}
                        className={`${inputCls} pr-9 font-mono`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret(!showSecret)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showSecret ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Redirect URL</label>
                    <input
                      type="text"
                      value={form.redirectUrl}
                      onChange={(e) => handleInput("redirectUrl", e.target.value)}
                      className={`${inputCls} font-mono`}
                    />
                    <p className="text-[11px] text-gray-400 mt-1">Must match the redirect URL in your Kite Connect app settings</p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100">
                  <button
                    onClick={startConnectionFlow}
                    className="w-full py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-md hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <Wifi size={15} />
                    Connect Zerodha Account
                  </button>
                </div>
              </div>

              {/* Info panel */}
              <div className="col-span-2 space-y-4">
                {/* Security note */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield size={14} className="text-blue-600" />
                    <span className="text-xs font-semibold text-blue-700">Security</span>
                  </div>
                  <p className="text-[11px] text-blue-600 leading-relaxed">
                    Broker authentication and sensitive credentials are intended to be handled securely by the InvestmentOS backend. Credentials are never stored in the browser.
                  </p>
                </div>

                {/* College disclaimer */}
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle size={14} className="text-amber-600" />
                    <span className="text-xs font-semibold text-amber-700">College Version</span>
                  </div>
                  <p className="text-[11px] text-amber-700 leading-relaxed">
                    This interface is prepared for future Zerodha Kite Connect integration. Actual real-money trading is NOT enabled in this college project version.
                  </p>
                </div>

                {/* Steps preview */}
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-gray-700 mb-3">Connection Process</h3>
                  <ol className="space-y-2">
                    {INIT_STEPS.map((s, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-gray-100 text-gray-500 text-[9px] font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                        <span className="text-[11px] text-gray-500">{s.label}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Connection flow animation ─────────────────────────────────────
  if (flowStep === "connecting") {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center" style={{ fontFamily: "Inter, sans-serif" }}>
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-10 w-full max-w-md text-center">
          <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-5">
            <Loader size={24} className="text-orange-500 animate-spin" />
          </div>
          <h2 className="text-base font-bold text-gray-900 mb-1">Connecting to Zerodha</h2>
          <p className="text-xs text-gray-400 mb-8">Please wait while we set up your connection...</p>
          <div className="space-y-3 text-left">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="flex-shrink-0">
                  {s.status === "done" && <CheckCircle size={16} className="text-green-500" />}
                  {s.status === "running" && <Loader size={16} className="text-orange-500 animate-spin" />}
                  {s.status === "pending" && <div className="w-4 h-4 rounded-full border-2 border-gray-200" />}
                </div>
                <span className={`text-sm transition-colors ${s.status === "done" ? "text-gray-800 font-medium" : s.status === "running" ? "text-orange-600 font-medium" : "text-gray-400"}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Done ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-10 w-full max-w-md text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-5">
          <CheckCircle size={28} className="text-green-500" />
        </div>
        <h2 className="text-lg font-bold text-gray-900 mb-1">Connection Flow Complete</h2>
        <p className="text-sm text-gray-500 mb-2">
          The Zerodha connection interface is prepared.
        </p>
        <div className="my-5 p-3 bg-amber-50 border border-amber-200 rounded-lg text-left">
          <div className="flex items-start gap-2">
            <AlertTriangle size={13} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-700 leading-relaxed">
              This is a demonstration of the Zerodha connection flow. No real Zerodha account has been connected. Real broker integration will be implemented in a future version.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 justify-center mb-6 text-xs text-gray-400">
          <Lock size={11} />
          <span>No real credentials were stored or transmitted</span>
        </div>
        <button
          onClick={onConnected}
          className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 transition-colors"
        >
          Continue to InvestmentOS
        </button>
      </div>
    </div>
  );
}
