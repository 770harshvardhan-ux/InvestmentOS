import { useState, useEffect } from "react";

import {
  TrendingUp,
  BarChart3,
  Brain,
  BookOpen,
  FileText,
  Shield,
  ArrowRight,
  ChevronRight,
  CheckCircle,
  Activity,
  Lock,
} from "lucide-react";

interface Props {
  onGetStarted: () => void;
}

const features = [
  {
    icon: Activity,
    title: "Real-Time Market Data",
    description:
      "Live NSE/BSE stock prices, indices and sector movements powered by market feeds.",
    color: "#2563EB",
    bg: "#EFF6FF",
  },

  {
    icon: BarChart3,
    title: "Portfolio Intelligence",
    description:
      "Track holdings, P&L, allocation and performance with backend-driven precision.",
    color: "#16A34A",
    bg: "#F0FDF4",
  },

  {
    icon: Brain,
    title: "AI Investment Insights",
    description:
      "Receive personalized recommendations, risk assessments and behavioral observations.",
    color: "#7C3AED",
    bg: "#F5F3FF",
  },

  {
    icon: Shield,
    title: "Risk Analysis",
    description:
      "Understand your portfolio risk score, volatility, sector concentration and beta.",
    color: "#DC2626",
    bg: "#FEF2F2",
  },

  {
    icon: BookOpen,
    title: "Investment Journal",
    description:
      "Document your investment thesis, track outcomes and build disciplined habits.",
    color: "#D97706",
    bg: "#FFFBEB",
  },

  {
    icon: FileText,
    title: "Smart Reports",
    description:
      "Generate weekly, monthly and annual reports with PDF/CSV export.",
    color: "#0891B2",
    bg: "#ECFEFF",
  },
];

const stats = [
  {
    value: "10+",
    label: "Platform Modules",
  },
  {
    value: "Live",
    label: "Market Data",
  },
  {
    value: "AI",
    label: "Powered Insights",
  },
  {
    value: "₹0",
    label: "Setup Cost",
  },
];

const sparkPoints = [
  40,
  55,
  48,
  62,
  58,
  75,
  70,
  85,
  80,
  95,
  88,
  100,
];

function MiniSparkline() {

  const w = 200;
  const h = 60;

  const min = Math.min(...sparkPoints);
  const max = Math.max(...sparkPoints);

  const pts = sparkPoints.map(
    (v, i) => {

      const x =
        (i /
          (sparkPoints.length - 1)) *
        w;

      const y =
        h -
        ((v - min) /
          (max - min)) *
          h;

      return `${x},${y}`;

    }
  );

  const path =
    `M ${pts.join(" L ")}`;

  const fill =
    `M ${pts[0]} L ${pts.join(
      " L "
    )} L ${w},${h} L 0,${h} Z`;

  return (

    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-full"
      preserveAspectRatio="none"
    >

      <defs>

        <linearGradient
          id="heroSparkGrad"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >

          <stop
            offset="0%"
            stopColor="#2563EB"
            stopOpacity={0.18}
          />

          <stop
            offset="100%"
            stopColor="#2563EB"
            stopOpacity={0}
          />

        </linearGradient>

      </defs>

      <path
        d={fill}
        fill="url(#heroSparkGrad)"
      />

      <path
        d={path}
        fill="none"
        stroke="#2563EB"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

    </svg>

  );
}

export default function LandingScreen({
  onGetStarted,
}: Props) {

  const [scrolled, setScrolled] =
    useState(false);

  useEffect(() => {

    const handler = () =>
      setScrolled(
        window.scrollY > 20
      );

    window.addEventListener(
      "scroll",
      handler
    );

    return () =>
      window.removeEventListener(
        "scroll",
        handler
      );

  }, []);

  return (

    <div
      className="min-h-screen bg-white"
      style={{
        fontFamily:
          "Inter, sans-serif",
      }}
    >

      {/* NAVBAR */}

      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-200 ${
          scrolled
            ? "bg-white border-b border-gray-200 shadow-sm"
            : "bg-white/90 backdrop-blur-sm"
        }`}
      >

        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">

          {/* LOGO */}

          <div className="flex items-center gap-2.5">

            <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center">

              <TrendingUp
                size={14}
                className="text-white"
              />

            </div>

            <span className="text-sm font-bold text-gray-900">

              Investment

              <span className="text-blue-600">
                OS
              </span>

            </span>

          </div>

          {/* ONLY GET STARTED */}

          <button
            onClick={onGetStarted}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors flex items-center gap-1.5"
          >

            Get Started

            <ChevronRight
              size={14}
            />

          </button>

        </div>

      </nav>

      {/* HERO */}

      <section className="pt-28 pb-20 px-6 bg-gradient-to-b from-blue-50/60 to-white">

        <div className="max-w-6xl mx-auto">

          <div className="grid grid-cols-2 gap-12 items-center">

            {/* LEFT */}

            <div>

              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 rounded-full mb-5">

                <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />

                <span className="text-xs font-semibold text-blue-700">
                  AI-Powered Investment Intelligence
                </span>

              </div>

              <h1 className="text-4xl font-bold text-gray-900 leading-tight mb-4">

                Your Investments.

                <br />

                <span className="text-blue-600">
                  One Intelligent
                </span>{" "}
                Platform.

              </h1>

              <p className="text-base text-gray-500 leading-relaxed mb-8">

                Track, analyze and understand your investments through one intelligent investment platform.

              </p>

              {/* ONLY ONE PRIMARY HERO BUTTON */}

              <div>

                <button
                  onClick={onGetStarted}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 transition-colors shadow-sm"
                >

                  Get Started

                  <ArrowRight
                    size={15}
                  />

                </button>

              </div>

              {/* HIGHLIGHTS */}

              <div className="flex items-center gap-5 mt-8">

                {[
                  "Backend-connected portfolio",
                  "Real market data",
                  "AI recommendations",
                ].map((item) => (

                  <div
                    key={item}
                    className="flex items-center gap-1.5"
                  >

                    <CheckCircle
                      size={13}
                      className="text-green-600 flex-shrink-0"
                    />

                    <span className="text-xs text-gray-500">
                      {item}
                    </span>

                  </div>

                ))}

              </div>

            </div>

            {/* RIGHT — DASHBOARD PREVIEW */}

            <div className="relative">

              <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-4 relative z-10">

                {/* MINI HEADER */}

                <div className="flex items-center justify-between mb-3">

                  <div>

                    <p className="text-xs text-gray-400">
                      Portfolio Value
                    </p>

                    <p className="text-xl font-bold text-gray-900">
                      ₹12,47,832
                    </p>

                  </div>

                  <span className="text-xs font-semibold px-2 py-1 bg-green-100 text-green-700 rounded-md">
                    +18.3% YTD
                  </span>

                </div>

                {/* CHART */}

                <div className="h-20 mb-3">

                  <MiniSparkline />

                </div>

                {/* MINI HOLDINGS */}

                <div className="space-y-2">

                  {[
                    {
                      sym: "RELIANCE",
                      change: "+2.3%",
                      up: true,
                    },

                    {
                      sym: "HDFCBANK",
                      change: "+1.8%",
                      up: true,
                    },

                    {
                      sym: "INFY",
                      change: "-0.4%",
                      up: false,
                    },

                  ].map((s) => (

                    <div
                      key={s.sym}
                      className="flex items-center justify-between py-1.5 border-b border-gray-100 last:border-0"
                    >

                      <div className="flex items-center gap-2">

                        <span className="w-6 h-6 rounded bg-blue-50 flex items-center justify-center text-[9px] font-bold text-blue-600">
                          {s.sym.slice(0, 2)}
                        </span>

                        <span className="text-xs font-medium text-gray-700">
                          {s.sym}
                        </span>

                      </div>

                      <span
                        className={`text-xs font-semibold ${
                          s.up
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {s.change}
                      </span>

                    </div>

                  ))}

                </div>

              </div>

              {/* AI CARD */}

              <div className="absolute -bottom-4 -right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-0 w-44">

                <div className="flex items-center gap-2 mb-1.5">

                  <Brain
                    size={13}
                    className="text-purple-600"
                  />

                  <span className="text-xs font-semibold text-gray-700">
                    AI Insight
                  </span>

                </div>

                <p className="text-[11px] text-gray-500 leading-snug">
                  Rebalance recommended — high IT concentration
                </p>

                <div className="mt-1.5 flex items-center gap-1">

                  <div className="flex-1 h-1 rounded-full bg-gray-100">

                    <div
                      className="h-1 rounded-full bg-purple-500"
                      style={{
                        width: "84%",
                      }}
                    />

                  </div>

                  <span className="text-[10px] text-gray-400">
                    84%
                  </span>

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* STATS */}

      <section className="py-8 border-y border-gray-100 bg-gray-50">

        <div className="max-w-6xl mx-auto px-6">

          <div className="grid grid-cols-4 gap-6 text-center">

            {stats.map((s) => (

              <div key={s.label}>

                <p className="text-2xl font-bold text-blue-600">
                  {s.value}
                </p>

                <p className="text-xs text-gray-500 mt-1">
                  {s.label}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* FEATURES */}

      <section className="py-20 px-6">

        <div className="max-w-6xl mx-auto">

          <div className="text-center mb-12">

            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Everything in One Platform
            </h2>

            <p className="text-sm text-gray-500">
              Six powerful modules to manage your investment journey end-to-end.
            </p>

          </div>

          <div className="grid grid-cols-3 gap-5">

            {features.map((f) => (

              <div
                key={f.title}
                className="bg-white border border-gray-200 rounded-lg p-5 hover:shadow-md transition-shadow group"
              >

                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                  style={{
                    background: f.bg,
                  }}
                >

                  <f.icon
                    size={18}
                    style={{
                      color: f.color,
                    }}
                  />

                </div>

                <h3 className="text-sm font-semibold text-gray-900 mb-1.5">
                  {f.title}
                </h3>

                <p className="text-xs text-gray-500 leading-relaxed">
                  {f.description}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      {/* ARCHITECTURE */}

      <section className="py-14 px-6 bg-gray-50 border-t border-gray-100">

        <div className="max-w-4xl mx-auto text-center">

          <h2 className="text-lg font-bold text-gray-900 mb-2">
            Built on a Solid Architecture
          </h2>

          <p className="text-sm text-gray-500 mb-8">
            Django backend · yFinance market data · React frontend · AI analytics engine
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">

            {[
              {
                label: "Django REST",
                color: "#16A34A",
              },

              {
                label: "React 18",
                color: "#2563EB",
              },

              {
                label: "yFinance",
                color: "#D97706",
              },

              {
                label: "MySQL",
                color: "#0891B2",
              },

              {
                label: "Tailwind CSS",
                color: "#7C3AED",
              },

              {
                label: "OpenAI API",
                color: "#111827",
              },

            ].map((t) => (

              <span
                key={t.label}
                className="px-3 py-1.5 rounded-full text-xs font-semibold border"
                style={{
                  color: t.color,
                  borderColor:
                    t.color + "44",
                  background:
                    t.color + "0D",
                }}
              >
                {t.label}
              </span>

            ))}

          </div>

        </div>

      </section>

      {/* FINAL CTA */}

      <section className="py-20 px-6">

        <div className="max-w-2xl mx-auto text-center">

          <div className="bg-blue-600 rounded-xl p-10 shadow-lg">

            <h2 className="text-2xl font-bold text-white mb-3">
              Ready to get started?
            </h2>

            <p className="text-sm text-blue-200 mb-8 leading-relaxed">
              Choose Demo Account to explore InvestmentOS or connect your Live Account.
            </p>

            {/* ONE BUTTON */}

            <button
              onClick={onGetStarted}
              className="px-6 py-2.5 bg-white text-blue-600 text-sm font-semibold rounded-md hover:bg-blue-50 transition-colors flex items-center gap-2 mx-auto"
            >

              Get Started

              <ArrowRight
                size={15}
              />

            </button>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-gray-200 py-8 px-6">

        <div className="max-w-6xl mx-auto flex items-center justify-between">

          <div className="flex items-center gap-2">

            <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">

              <TrendingUp
                size={11}
                className="text-white"
              />

            </div>

            <span className="text-xs font-bold text-gray-700">

              Investment

              <span className="text-blue-600">
                OS
              </span>

            </span>

          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-400">

            <Lock size={11} />

            <span>
              College Project · For Educational Purposes Only · Not Financial Advice
            </span>

          </div>

          <div />

        </div>

      </footer>

    </div>

  );
}