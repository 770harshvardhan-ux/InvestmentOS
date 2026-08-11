import { TrendingUp, PlayCircle, Wifi, ArrowLeft, CheckCircle } from "lucide-react";

interface Props {
  onDemo: () => void;
  onLive: () => void;
  onBack: () => void;
}

const demoFeatures = [
  "Simulated portfolio with real market prices",
  "Full Buy / Sell functionality via backend",
  "AI Advisor, Analytics and Journal",
  "Reports with PDF/CSV export",
  "Live NSE/BSE market data",
];

const liveFeatures = [
  "Connect your Zerodha Kite account",
  "Import real holdings and transactions",
  "Live portfolio value from your broker",
  "Prepared for future real-money trading",
  "Zerodha Kite Connect integration",
];

export default function ModeSelectScreen({ onDemo, onLive, onBack }: Props) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" style={{ fontFamily: "Inter, sans-serif" }}>
      {/* Top bar */}
      <div className="h-14 bg-white border-b border-gray-200 flex items-center px-6 gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft size={13} /> Back
        </button>
        <div className="w-px h-4 bg-gray-200" />
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
            <TrendingUp size={12} className="text-white" />
          </div>
          <span className="text-sm font-bold text-gray-800">Investment<span className="text-blue-600">OS</span></span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-3xl">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">How would you like to use InvestmentOS?</h1>
            <p className="text-sm text-gray-500">Choose an account mode to continue. You can switch modes from Settings later.</p>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-2 gap-6">
            {/* Demo Account */}
            <div className="bg-white border-2 border-blue-200 rounded-xl p-6 shadow-sm hover:border-blue-400 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                  <PlayCircle size={24} className="text-blue-600" />
                </div>
                <span className="text-xs font-bold px-2.5 py-1 bg-blue-600 text-white rounded-full">Recommended</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">Demo Account</h2>
              <p className="text-sm text-gray-500 mb-5 leading-relaxed">
                Explore InvestmentOS using a simulated investment portfolio with real market data and complete portfolio management.
              </p>
              <ul className="space-y-2 mb-6">
                {demoFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-600">{f}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={onDemo}
                className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <PlayCircle size={15} />
                Enter Demo Account
              </button>
            </div>

            {/* Live Account */}
            <div className="bg-white border-2 border-gray-200 rounded-xl p-6 shadow-sm hover:border-orange-300 hover:shadow-md transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center">
                  <Wifi size={24} className="text-orange-500" />
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full border border-orange-200">Zerodha</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900 mb-1">Live Account</h2>
              <p className="text-sm text-gray-500 mb-5 leading-relaxed">
                Connect your Zerodha account to access your investment information, holdings and trading data.
              </p>
              <ul className="space-y-2 mb-6">
                {liveFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle size={13} className="text-orange-400 flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-gray-600">{f}</span>
                  </li>
                ))}
              </ul>
              <button
                onClick={onLive}
                className="w-full py-2.5 bg-orange-500 text-white text-sm font-semibold rounded-md hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
              >
                <Wifi size={15} />
                Connect Zerodha
              </button>
            </div>
          </div>

          {/* Bottom note */}
          <p className="text-center text-xs text-gray-400 mt-6">
            Demo Account uses the InvestmentOS backend with simulated data · Live Account requires Zerodha Kite Connect credentials
          </p>
        </div>
      </div>
    </div>
  );
}
