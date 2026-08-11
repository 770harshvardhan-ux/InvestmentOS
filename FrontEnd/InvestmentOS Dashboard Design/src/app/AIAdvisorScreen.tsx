import { useState, useRef, useEffect } from "react";
import {
  Send,
  Brain,
  RefreshCw,
  Shield,
  TrendingUp,
  AlertTriangle,
} from "lucide-react";

interface Message {
  id: number;
  role: "ai" | "user";
  text: string;
  time: string;
}

interface AIContext {
  portfolio_value: number;
  invested: number;
  profit: number;
  profit_percent: number;
  risk_score: number;
  risk_label: string;
  holdings: number;
  stocks: {
    symbol: string;
    company: string;
    sector: string;
    quantity: number;
    buy_price: number;
    current_price: number;
    profit: number;
  }[];
}

const API = "http://127.0.0.1:8000";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getTime() {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatText(text: string) {
  return text.split("\n").map((line, i) => (
    <p key={i} className={i > 0 ? "mt-1.5" : ""}>
      {line.split(/(\*\*.*?\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={j}>
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={j}>{part}</span>
        )
      )}
    </p>
  ));
}

export default function AIAdvisorScreen() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: "ai",
      text:
        "Hello! I am your InvestmentOS AI Advisor. I am connected to your portfolio database. Ask me about your risk, P&L, holdings, market or rebalancing.",
      time: getTime(),
    },
  ]);

  const [input, setInput] = useState("");

  const [typing, setTyping] = useState(false);

  const [context, setContext] =
    useState<AIContext | null>(null);

  const bottomRef =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadContext();

    const refreshContext = () => {
      loadContext();
    };

    window.addEventListener(
      "portfolioUpdated",
      refreshContext
    );

    return () => {
      window.removeEventListener(
        "portfolioUpdated",
        refreshContext
      );
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, typing]);

  async function loadContext() {
    try {
      const response = await fetch(
        `${API}/api/ai-advisor/context/?t=${Date.now()}`
      );

      if (!response.ok) {
        throw new Error("Failed to load context");
      }

      const data = await response.json();

      setContext(data);
    } catch (error) {
      console.error(
        "AI context error:",
        error
      );
    }
  }

  async function sendMessage(
    providedText?: string
  ) {
    const question =
      providedText || input.trim();

    if (!question || typing) {
      return;
    }

    setInput("");

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      text: question,
      time: getTime(),
    };

    setMessages((prev) => [
      ...prev,
      userMessage,
    ]);

    setTyping(true);

    try {
      const response = await fetch(
        `${API}/api/ai-advisor/`,
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            question,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "AI Advisor request failed"
        );
      }

      const aiMessage: Message = {
        id: Date.now() + 1,
        role: "ai",
        text: data.answer,
        time: getTime(),
      };

      setMessages((prev) => [
        ...prev,
        aiMessage,
      ]);

      await loadContext();
    } catch (error) {
      console.error(
        "AI Advisor error:",
        error
      );

      const errorMessage: Message = {
        id: Date.now() + 1,
        role: "ai",
        text:
          "I could not connect to the Django AI Advisor. Please make sure the Django server is running on port 8000.",
        time: getTime(),
      };

      setMessages((prev) => [
        ...prev,
        errorMessage,
      ]);
    } finally {
      setTyping(false);
    }
  }

  function handleKey(
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();

      sendMessage();
    }
  }

  function newChat() {
    setMessages([
      {
        id: Date.now(),
        role: "ai",
        text:
          "New chat started. Your current portfolio data is available. What would you like me to analyze?",
        time: getTime(),
      },
    ]);
  }

  const quickQuestions = [
    "Analyze my portfolio risk",
    "Explain my P&L",
    "Should I buy or sell?",
    "Which stocks should I watch?",
    "Give me rebalancing suggestions",
    "Give me a portfolio summary",
  ];

  const riskColor =
    context?.risk_score !== undefined
      ? context.risk_score >= 70
        ? "text-red-600"
        : context.risk_score >= 50
        ? "text-yellow-600"
        : "text-green-600"
      : "text-gray-700";

  return (
    <div
      className="flex h-full"
      style={{
        height: "calc(100vh - 56px)",
      }}
    >
      {/* LEFT PANEL */}

      <div className="w-60 flex-shrink-0 border-r border-gray-200 bg-white flex flex-col overflow-y-auto">
        <div className="p-4 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Portfolio Context
          </h3>

          {context ? (
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  Portfolio Value
                </span>

                <span className="text-xs font-semibold">
                  {formatMoney(
                    context.portfolio_value
                  )}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  Invested
                </span>

                <span className="text-xs font-semibold">
                  {formatMoney(
                    context.invested
                  )}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  P&L
                </span>

                <span
                  className={`text-xs font-semibold ${
                    context.profit >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatMoney(
                    context.profit
                  )}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  Return
                </span>

                <span
                  className={`text-xs font-semibold ${
                    context.profit_percent >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {context.profit_percent.toFixed(
                    2
                  )}
                  %
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  Holdings
                </span>

                <span className="text-xs font-semibold">
                  {context.holdings}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-xs text-gray-500">
                  Risk
                </span>

                <span
                  className={`text-xs font-semibold ${riskColor}`}
                >
                  {context.risk_score}/100
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400">
              Loading portfolio...
            </p>
          )}
        </div>

        {/* QUICK QUESTIONS */}

        <div className="p-4 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Quick Questions
          </h3>

          <div className="space-y-1.5">
            {quickQuestions.map((question) => (
              <button
                key={question}
                onClick={() =>
                  sendMessage(question)
                }
                className="w-full text-left text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors"
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        {/* RISK CARD */}

        {context && (
          <div className="p-4">
            <div className="border border-gray-200 rounded-lg p-3 bg-gray-50">
              <div className="flex items-center gap-2 mb-2">
                <Shield
                  size={15}
                  className={riskColor}
                />

                <span className="text-xs font-semibold">
                  Portfolio Risk
                </span>
              </div>

              <div className="text-xl font-bold">
                {context.risk_score}/100
              </div>

              <p
                className={`text-xs font-medium mt-1 ${riskColor}`}
              >
                {context.risk_label}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* CHAT */}

      <div className="flex-1 flex flex-col">
        {/* HEADER */}

        <div className="flex items-center gap-3 px-5 py-3 bg-white border-b border-gray-200 flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
            <Brain
              size={15}
              className="text-white"
            />
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-800">
              InvestmentOS AI Advisor
            </p>

            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />

              <p className="text-xs text-gray-500">
                Online · Connected to portfolio
              </p>
            </div>
          </div>

          <button
            onClick={newChat}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-md text-xs text-gray-600 hover:bg-gray-50"
          >
            <RefreshCw size={12} />
            New Chat
          </button>
        </div>

        {/* MESSAGES */}

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`flex gap-2.5 max-w-[75%] ${
                  message.role === "user"
                    ? "flex-row-reverse"
                    : ""
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === "ai"
                      ? "bg-blue-600"
                      : "bg-gray-200"
                  }`}
                >
                  {message.role === "ai" ? (
                    <Brain
                      size={13}
                      className="text-white"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-gray-600">
                      AR
                    </span>
                  )}
                </div>

                <div>
                  <div
                    className={`px-4 py-3 rounded-lg text-sm leading-relaxed ${
                      message.role === "ai"
                        ? "bg-white border border-gray-200 text-gray-800 shadow-sm"
                        : "bg-blue-600 text-white"
                    }`}
                  >
                    {formatText(
                      message.text
                    )}
                  </div>

                  <p
                    className={`text-[10px] text-gray-400 mt-1 ${
                      message.role === "user"
                        ? "text-right"
                        : ""
                    }`}
                  >
                    {message.time}
                  </p>
                </div>
              </div>
            </div>
          ))}

          {/* TYPING */}

          {typing && (
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center">
                <Brain
                  size={13}
                  className="text-white"
                />
              </div>

              <div className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center gap-1.5 shadow-sm">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{
                    animationDelay: "0.15s",
                  }}
                />
                <div
                  className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                  style={{
                    animationDelay: "0.3s",
                  }}
                />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* INPUT */}

        <div className="p-4 border-t border-gray-200 bg-white flex-shrink-0">
          <div className="flex gap-2 mb-3 flex-wrap">
            {[
              "What should I buy?",
              "Analyze risk",
              "Today's summary",
              "Rebalance my portfolio",
            ].map((question) => (
              <button
                key={question}
                onClick={() =>
                  sendMessage(question)
                }
                className="text-xs px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-colors"
              >
                {question}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <textarea
              value={input}
              onChange={(e) =>
                setInput(e.target.value)
              }
              onKeyDown={handleKey}
              placeholder="Ask anything about your portfolio, market, or investments..."
              rows={2}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />

            <button
              onClick={() =>
                sendMessage()
              }
              disabled={
                !input.trim() || typing
              }
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-end"
            >
              <Send size={16} />
            </button>
          </div>

          <p className="text-[10px] text-gray-400 mt-2">
            AI responses are for educational
            purposes only. Not financial advice.
          </p>
        </div>
      </div>

      {/* RIGHT PANEL */}

      <div className="w-56 flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto p-4">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Current Holdings
        </h3>

        {context?.stocks &&
        context.stocks.length > 0 ? (
          <div className="space-y-2">
            {context.stocks.map((stock) => (
              <div
                key={stock.symbol}
                className="p-3 rounded-md border border-gray-200 bg-gray-50"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold font-mono">
                    {stock.symbol}
                  </span>

                  {stock.profit >= 0 ? (
                    <TrendingUp
                      size={13}
                      className="text-green-600"
                    />
                  ) : (
                    <AlertTriangle
                      size={13}
                      className="text-red-600"
                    />
                  )}
                </div>

                <p className="text-[10px] text-gray-500 mt-1">
                  {stock.company}
                </p>

                <div className="flex justify-between mt-2">
                  <span className="text-[10px] text-gray-500">
                    Qty
                  </span>

                  <span className="text-[10px] font-semibold">
                    {stock.quantity}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[10px] text-gray-500">
                    LTP
                  </span>

                  <span className="text-[10px] font-semibold">
                    {formatMoney(
                      stock.current_price
                    )}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-[10px] text-gray-500">
                    P&L
                  </span>

                  <span
                    className={`text-[10px] font-semibold ${
                      stock.profit >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {formatMoney(
                      stock.profit
                    )}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-gray-400">
            No holdings available.
          </p>
        )}

        <div className="mt-5">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
            AI Disclaimer
          </h3>

          <div className="p-3 rounded-md bg-blue-50 border border-blue-100">
            <p className="text-[10px] text-blue-700 leading-relaxed">
              InvestmentOS AI Advisor analyzes
              your database portfolio data and
              provides educational insights.
              Always perform your own research
              before making investment decisions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}