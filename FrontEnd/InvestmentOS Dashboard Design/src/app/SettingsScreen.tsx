import { useState } from "react";
import {
  User,
  Lock,
  Bell,
  Palette,
  Link2,
  Key,
  Shield,
  Info,
  LogOut,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  ExternalLink,
  Monitor,
  Moon,
  Sun,
} from "lucide-react";

type Section =
  | "profile"
  | "password"
  | "notifications"
  | "appearance"
  | "broker"
  | "api"
  | "privacy"
  | "help"
  | "about";

interface Props {
  onLogout: () => void;
  accountMode?: "demo" | "live";
  onSwitchMode?: () => void;
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex w-10 h-5 rounded-full transition-colors ${
        checked ? "bg-blue-600" : "bg-gray-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

const inputCls =
  "w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function SettingsScreen({
  onLogout,
  accountMode = "demo",
  onSwitchMode,
}: Props) {
  const [section, setSection] = useState<Section>("profile");
  const [saved, setSaved] = useState(false);

  // Profile
  const [name, setName] = useState("InvestmentOS User");
  const [email, setEmail] = useState("user@example.com");
  const [phone, setPhone] = useState("");

  // Notifications
  const [notifs, setNotifs] = useState({
    priceAlerts: true,
    orders: true,
    news: true,
    dividends: true,
    reports: true,
  });

  // Appearance
  const [theme, setTheme] = useState("light");
  const [currency, setCurrency] = useState("INR");

  // API
  const [showKey, setShowKey] = useState(false);
  const apiKey = "inv_demo_sk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";

  // Zerodha credentials
  const [zerodhaApiKey, setZerodhaApiKey] = useState("");
  const [zerodhaApiSecret, setZerodhaApiSecret] = useState("");

  const [zerodhaConnected, setZerodhaConnected] = useState(
    accountMode === "live"
  );

  const [syncing, setSyncing] = useState(false);

  // Privacy
  const [securitySettings, setSecuritySettings] = useState({
    twoFactor: false,
    loginNotifications: true,
    sessionTimeout: true,
    anonymousAnalytics: false,
  });

  // Help
  const [feedbackMsg, setFeedbackMsg] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);

  function save() {
    setSaved(true);

    setTimeout(() => {
      setSaved(false);
    }, 2000);
  }

  function connectZerodha() {
    if (!zerodhaApiKey.trim() || !zerodhaApiSecret.trim()) {
      alert("Please enter both Zerodha API Key and API Secret.");
      return;
    }

    setZerodhaConnected(true);
    save();
  }

  function disconnectZerodha() {
    setZerodhaConnected(false);
    setZerodhaApiKey("");
    setZerodhaApiSecret("");
    save();
  }

  function syncPortfolio() {
    if (!zerodhaConnected) {
      alert("Please connect your Zerodha account first.");
      return;
    }

    setSyncing(true);

    setTimeout(() => {
      setSyncing(false);
      save();
    }, 1500);
  }

  const navItems: {
    key: Section;
    label: string;
    icon: any;
  }[] = [
    { key: "profile", label: "Profile", icon: User },
    { key: "password", label: "Password", icon: Lock },
    { key: "notifications", label: "Notifications", icon: Bell },
    { key: "appearance", label: "Appearance", icon: Palette },
    { key: "broker", label: "Broker Connection", icon: Link2 },
    { key: "api", label: "API Keys", icon: Key },
    { key: "privacy", label: "Privacy & Security", icon: Shield },
    { key: "help", label: "Help & Support", icon: HelpCircle },
    { key: "about", label: "About", icon: Info },
  ];

  const faqs = [
    {
      q: "How do I connect my Zerodha account?",
      a: "Go to Settings → Broker Connection. Enter the Zerodha API Key and API Secret required for the Kite Connect integration, then connect the account.",
    },
    {
      q: "What is Demo Account?",
      a: "Demo Account uses the predefined InvestmentOS portfolio and simulated transaction data while market prices are obtained through yFinance.",
    },
    {
      q: "What is Live Account?",
      a: "Live Account is designed to use Zerodha Kite Connect for portfolio synchronization, including holdings, positions and transaction information.",
    },
    {
      q: "How does the AI Advisor work?",
      a: "The AI Advisor analyzes portfolio information, investment behaviour, journal information and available market data to provide investment insights and recommendations.",
    },
    {
      q: "Can I export my portfolio data?",
      a: "Yes. InvestmentOS provides CSV and PDF report functionality through the Reports module.",
    },
  ];

  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="p-6 min-h-full">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>

        <p className="text-sm text-gray-500 mt-0.5">
          Manage your account, preferences and connections
        </p>
      </div>

      {/* SAVE MESSAGE */}
      {saved && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md mb-4 text-sm text-green-700">
          <CheckCircle size={14} />
          Settings saved successfully.
        </div>
      )}

      <div className="grid grid-cols-4 gap-5">
        {/* ============================================================
            LEFT NAVIGATION
        ============================================================ */}

        <div className="col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
            {/* USER CARD */}
            <div className="p-4 bg-blue-50 border-b border-gray-200 text-center">
              <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center mx-auto mb-2">
                <span className="text-xl font-bold text-white">
                  {initials || "U"}
                </span>
              </div>

              <p className="text-sm font-bold text-gray-800">
                {name}
              </p>

              <p className="text-xs text-gray-500 truncate">
                {email}
              </p>

              {/* ACCOUNT MODE */}
              <div className="mt-3">
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    accountMode === "live"
                      ? "bg-green-100 text-green-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {accountMode === "live"
                    ? "LIVE ACCOUNT"
                    : "DEMO ACCOUNT"}
                </span>
              </div>
            </div>

            {/* NAVIGATION */}
            <nav className="p-2">
              {navItems.map(({ key, label, icon: Icon }) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSection(key)}
                  className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-md text-left transition-colors ${
                    section === key
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <Icon size={14} />

                  <span className="font-medium text-xs">
                    {label}
                  </span>
                </button>
              ))}

              {/* LOGOUT */}
              <div className="border-t border-gray-200 mt-2 pt-2">
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-md text-left text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={14} />

                  <span className="font-medium text-xs">
                    Logout
                  </span>
                </button>
              </div>
            </nav>
          </div>
        </div>

        {/* ============================================================
            MAIN CONTENT
        ============================================================ */}

        <div className="col-span-3">
          <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-5">

            {/* ========================================================
                PROFILE
            ======================================================== */}

            {section === "profile" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Edit Profile
                </h2>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name
                    </label>

                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email Address
                    </label>

                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>

                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Date of Birth
                    </label>

                    <input
                      type="date"
                      className={inputCls}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      PAN Number
                    </label>

                    <input
                      placeholder="Enter PAN number"
                      className={`${inputCls} font-mono`}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Risk Profile
                    </label>

                    <select className={inputCls} defaultValue="Moderate">
                      <option>Conservative</option>
                      <option>Moderate</option>
                      <option>Aggressive</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={save}
                  className="mt-5 px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
                >
                  Save Changes
                </button>
              </div>
            )}

            {/* ========================================================
                PASSWORD
            ======================================================== */}

            {section === "password" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Change Password
                </h2>

                <div className="max-w-sm space-y-4">
                  {[
                    {
                      label: "Current Password",
                      ph: "Enter current password",
                    },
                    {
                      label: "New Password",
                      ph: "Min. 8 characters",
                    },
                    {
                      label: "Confirm New Password",
                      ph: "Re-enter new password",
                    },
                  ].map((field) => (
                    <div key={field.label}>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {field.label}
                      </label>

                      <input
                        type="password"
                        placeholder={field.ph}
                        className={inputCls}
                      />
                    </div>
                  ))}

                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
                    <p className="text-xs text-blue-700 font-medium mb-1">
                      Requirements:
                    </p>

                    <ul className="text-xs text-blue-600 space-y-0.5">
                      <li>• Minimum 8 characters</li>
                      <li>• At least one uppercase letter</li>
                      <li>• At least one number</li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={save}
                    className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
                  >
                    Update Password
                  </button>
                </div>
              </div>
            )}

            {/* ========================================================
                NOTIFICATIONS
            ======================================================== */}

            {section === "notifications" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Notification Preferences
                </h2>

                <div className="space-y-4">
                  {[
                    {
                      key: "priceAlerts" as const,
                      label: "Price Alerts",
                      desc: "Get notified when a stock reaches your target price",
                    },
                    {
                      key: "orders" as const,
                      label: "Order Updates",
                      desc: "Notifications when orders are executed or rejected",
                    },
                    {
                      key: "news" as const,
                      label: "Market News",
                      desc: "Latest news related to your holdings",
                    },
                    {
                      key: "dividends" as const,
                      label: "Dividends",
                      desc: "Dividend announcements for your holdings",
                    },
                    {
                      key: "reports" as const,
                      label: "Portfolio Reports",
                      desc: "Receive portfolio performance reports",
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {item.label}
                        </p>

                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.desc}
                        </p>
                      </div>

                      <Toggle
                        checked={notifs[item.key]}
                        onChange={() =>
                          setNotifs((prev) => ({
                            ...prev,
                            [item.key]: !prev[item.key],
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={save}
                  className="mt-5 px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
                >
                  Save Preferences
                </button>
              </div>
            )}

            {/* ========================================================
                APPEARANCE
            ======================================================== */}

            {section === "appearance" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Appearance
                </h2>

                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Theme
                    </label>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={`flex items-center justify-center gap-2 w-32 py-3 border-2 rounded-lg text-sm font-medium transition-colors ${
                          theme === "light"
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        <Sun size={15} />
                        Light
                      </button>

                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={`flex items-center justify-center gap-2 w-32 py-3 border-2 rounded-lg text-sm font-medium transition-colors ${
                          theme === "dark"
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        <Moon size={15} />
                        Dark
                      </button>

                      <button
                        type="button"
                        onClick={() => setTheme("system")}
                        className={`flex items-center justify-center gap-2 w-32 py-3 border-2 rounded-lg text-sm font-medium transition-colors ${
                          theme === "system"
                            ? "border-blue-600 bg-blue-50 text-blue-700"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        <Monitor size={15} />
                        System
                      </button>
                    </div>
                  </div>

                  <div className="max-w-xs">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency
                    </label>

                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className={inputCls}
                    >
                      <option>INR</option>
                      <option>USD</option>
                      <option>EUR</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={save}
                  className="mt-5 px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
                >
                  Apply
                </button>
              </div>
            )}

            {/* ========================================================
                BROKER CONNECTION
            ======================================================== */}

            {section === "broker" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-1">
                  Broker Connection
                </h2>

                <p className="text-sm text-gray-500 mb-5">
                  Connect your Zerodha account to synchronize holdings,
                  positions and transaction information.
                </p>

                {/* ZERODHA */}
                <div
                  className={`border rounded-lg overflow-hidden ${
                    zerodhaConnected
                      ? "border-green-200 bg-green-50/30"
                      : "border-gray-200"
                  }`}
                >
                  {/* HEADER */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-md bg-gray-100 border border-gray-200 flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-600">
                          ZE
                        </span>
                      </div>

                      <div>
                        <p className="text-sm font-bold text-gray-800">
                          Zerodha
                        </p>

                        <p className="text-xs text-gray-500">
                          Kite Connect API
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          zerodhaConnected
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {zerodhaConnected
                          ? "● Connected"
                          : "○ Not Connected"}
                      </span>

                      {zerodhaConnected ? (
                        <button
                          type="button"
                          onClick={disconnectZerodha}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          Disconnect
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={connectZerodha}
                          className="px-3 py-1.5 text-xs font-medium rounded-md border border-blue-600 text-blue-600 hover:bg-blue-50"
                        >
                          Connect
                        </button>
                      )}
                    </div>
                  </div>

                  {/* CREDENTIALS */}
                  <div className="px-4 py-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Zerodha API Key
                        </label>

                        <input
                          type="text"
                          value={zerodhaApiKey}
                          onChange={(e) =>
                            setZerodhaApiKey(e.target.value)
                          }
                          placeholder="Enter Zerodha API Key"
                          className={`${inputCls} text-xs font-mono`}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          Zerodha API Secret
                        </label>

                        <input
                          type="password"
                          value={zerodhaApiSecret}
                          onChange={(e) =>
                            setZerodhaApiSecret(e.target.value)
                          }
                          placeholder="Enter Zerodha API Secret"
                          className={`${inputCls} text-xs font-mono`}
                        />
                      </div>
                    </div>

                    <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-md">
                      <p className="text-xs font-semibold text-blue-800">
                        Zerodha Connection
                      </p>

                      <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                        Enter the credentials required for the Kite Connect
                        integration. For the college demonstration, the
                        connection can be demonstrated using the prepared
                        project flow without performing real-money trading.
                      </p>
                    </div>
                  </div>

                  {/* FOOTER */}
                  <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-t border-gray-100">
                    <p className="text-xs text-gray-500">
                      Data source:{" "}
                      <span className="font-semibold text-gray-700">
                        Zerodha Kite Connect
                      </span>
                    </p>

                    <button
                      type="button"
                      onClick={syncPortfolio}
                      disabled={!zerodhaConnected || syncing}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-gray-300 text-gray-600 rounded-md hover:bg-gray-100 disabled:opacity-40"
                    >
                      <RefreshCw
                        size={11}
                        className={syncing ? "animate-spin" : ""}
                      />

                      {syncing
                        ? "Syncing..."
                        : "Sync Portfolio"}
                    </button>
                  </div>
                </div>

                {/* DEMO ACCOUNT */}
                <div className="mt-4 border border-blue-200 bg-blue-50/40 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-gray-800">
                        Demo Account
                      </p>

                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                        Demo mode uses the predefined InvestmentOS portfolio
                        with market prices obtained through yFinance.
                      </p>
                    </div>

                    <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                      {accountMode === "demo"
                        ? "Active"
                        : "Available"}
                    </span>
                  </div>

                  {onSwitchMode && (
                    <button
                      type="button"
                      onClick={onSwitchMode}
                      className="mt-3 px-4 py-2 border border-blue-300 text-blue-700 text-xs font-semibold rounded-md hover:bg-blue-100"
                    >
                      Switch Account Mode
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* ========================================================
                API KEYS
            ======================================================== */}

            {section === "api" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  API Keys
                </h2>

                <div className="space-y-5 max-w-lg">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      InvestmentOS API Key
                    </label>

                    <div className="flex gap-2">
                      <input
                        type={showKey ? "text" : "password"}
                        value={apiKey}
                        readOnly
                        className={`flex-1 ${inputCls} font-mono bg-gray-50`}
                      />

                      <button
                        type="button"
                        onClick={() => setShowKey(!showKey)}
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-600 hover:bg-gray-50"
                      >
                        {showKey ? "Hide" : "Show"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          navigator.clipboard?.writeText(apiKey)
                        }
                        className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-600 hover:bg-gray-50"
                      >
                        Copy
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 mt-1.5">
                      Keep API credentials private and never commit them to
                      public repositories.
                    </p>
                  </div>

                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
                    <p className="text-sm font-semibold text-yellow-800 mb-1">
                      ⚠️ Security Warning
                    </p>

                    <p className="text-xs text-yellow-700">
                      Never share API credentials publicly. In a production
                      system, secrets should be stored securely on the backend
                      rather than inside frontend source code.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={save}
                    className="px-5 py-2 border border-red-200 text-red-600 text-sm font-medium rounded-md hover:bg-red-50"
                  >
                    Regenerate API Key
                  </button>
                </div>
              </div>
            )}

            {/* ========================================================
                PRIVACY & SECURITY
            ======================================================== */}

            {section === "privacy" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Privacy & Security
                </h2>

                <div className="space-y-4">
                  {[
                    {
                      key: "twoFactor" as const,
                      label: "Two-Factor Authentication",
                      desc: "Add extra security using OTP during login",
                    },
                    {
                      key: "loginNotifications" as const,
                      label: "Login Notifications",
                      desc: "Get notified when a new device logs in",
                    },
                    {
                      key: "sessionTimeout" as const,
                      label: "Session Timeout",
                      desc: "Automatically end inactive sessions",
                    },
                    {
                      key: "anonymousAnalytics" as const,
                      label: "Anonymous Usage Analytics",
                      desc: "Share anonymous usage data to improve the application",
                    },
                  ].map((setting) => (
                    <div
                      key={setting.key}
                      className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                    >
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          {setting.label}
                        </p>

                        <p className="text-xs text-gray-500 mt-0.5">
                          {setting.desc}
                        </p>
                      </div>

                      <Toggle
                        checked={securitySettings[setting.key]}
                        onChange={() =>
                          setSecuritySettings((prev) => ({
                            ...prev,
                            [setting.key]: !prev[setting.key],
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() =>
                      alert(
                        "Account deletion is disabled in the college demonstration build."
                      )
                    }
                    className="px-4 py-2 border border-red-200 text-red-600 text-sm font-medium rounded-md hover:bg-red-50"
                  >
                    Delete Account
                  </button>
                </div>
              </div>
            )}

            {/* ========================================================
                HELP & SUPPORT
            ======================================================== */}

            {section === "help" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  Help & Support
                </h2>

                <div className="grid grid-cols-2 gap-5">
                  {/* FAQ */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">
                      Frequently Asked Questions
                    </h3>

                    <div className="space-y-2">
                      {faqs.map((faq, index) => (
                        <div
                          key={index}
                          className="border border-gray-200 rounded-lg overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setFaqOpen(
                                faqOpen === index ? null : index
                              )
                            }
                            className="flex items-center justify-between w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                          >
                            <span className="text-sm font-medium text-gray-800">
                              {faq.q}
                            </span>

                            <span className="text-gray-400 ml-2 flex-shrink-0">
                              {faqOpen === index ? "−" : "+"}
                            </span>
                          </button>

                          {faqOpen === index && (
                            <div className="px-4 pb-3 text-xs text-gray-600 leading-relaxed border-t border-gray-100 pt-2.5">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <h3 className="text-sm font-semibold text-gray-700 mt-5 mb-3">
                      Resources
                    </h3>

                    <div className="space-y-2">
                      {[
                        "Project Documentation",
                        "User Guide",
                        "Report a Bug",
                        "Request a Feature",
                      ].map((label) => (
                        <button
                          type="button"
                          key={label}
                          onClick={() =>
                            alert(
                              `${label} is available as part of the project documentation/demo.`
                            )
                          }
                          className="flex items-center justify-between w-full px-3 py-2.5 border border-gray-200 rounded-md hover:bg-blue-50 hover:border-blue-200 text-sm text-gray-700 transition-colors"
                        >
                          {label}

                          <ExternalLink
                            size={13}
                            className="text-gray-400"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* CONTACT + FEEDBACK */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">
                      Contact Support
                    </h3>

                    <div className="space-y-3 mb-5">
                      <div className="flex justify-between py-2.5 border-b border-gray-100 text-sm">
                        <span className="text-gray-500">
                          Support
                        </span>

                        <span className="font-medium text-gray-800">
                          InvestmentOS Project Team
                        </span>
                      </div>

                      <div className="flex justify-between py-2.5 border-b border-gray-100 text-sm">
                        <span className="text-gray-500">
                          Platform
                        </span>

                        <span className="font-medium text-gray-800">
                          InvestmentOS
                        </span>
                      </div>

                      <div className="flex justify-between py-2.5 border-b border-gray-100 text-sm">
                        <span className="text-gray-500">
                          Purpose
                        </span>

                        <span className="font-medium text-gray-800">
                          Academic Project
                        </span>
                      </div>
                    </div>

                    <h3 className="text-sm font-semibold text-gray-700 mb-3">
                      Send Feedback
                    </h3>

                    {feedbackSent ? (
                      <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700">
                        <CheckCircle size={14} />
                        Feedback submitted. Thank you!
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Type
                          </label>

                          <select className={inputCls}>
                            <option>General Feedback</option>
                            <option>Bug Report</option>
                            <option>Feature Request</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Message
                          </label>

                          <textarea
                            value={feedbackMsg}
                            onChange={(e) =>
                              setFeedbackMsg(e.target.value)
                            }
                            rows={4}
                            placeholder="Describe your feedback..."
                            className={`${inputCls} resize-none`}
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (feedbackMsg.trim()) {
                              setFeedbackSent(true);
                            }
                          }}
                          className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
                        >
                          Submit
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================
                ABOUT
            ======================================================== */}

            {section === "about" && (
              <div>
                <h2 className="text-base font-bold text-gray-900 mb-5">
                  About InvestmentOS
                </h2>

                <div className="grid grid-cols-2 gap-5">
                  {/* PROJECT INFO */}
                  <div>
                    <div className="flex items-center gap-3 mb-5 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                      <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0">
                        <svg
                          width="18"
                          height="18"
                          fill="none"
                          stroke="white"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                          <polyline points="16 7 22 7 22 13" />
                        </svg>
                      </div>

                      <div>
                        <p className="text-base font-bold text-blue-900">
                          InvestmentOS
                        </p>

                        <p className="text-xs text-blue-600">
                          AI-Powered Investment Intelligence Platform
                        </p>
                      </div>
                    </div>

                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Project Details
                    </h3>

                    <div className="space-y-2">
                      {[
                        {
                          label: "Version",
                          value: "1.0.0",
                        },
                        {
                          label: "Project Type",
                          value: "Academic Computer Engineering Project",
                        },
                        {
                          label: "Platform",
                          value: "Web Application",
                        },
                        {
                          label: "Market Data",
                          value: "yFinance",
                        },
                        {
                          label: "Backend",
                          value: "Django",
                        },
                        {
                          label: "Database",
                          value: "MySQL",
                        },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="flex justify-between gap-4 py-2 border-b border-gray-100 last:border-0"
                        >
                          <span className="text-sm text-gray-500">
                            {row.label}
                          </span>

                          <span className="text-sm font-semibold text-gray-800 text-right">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TECHNOLOGY */}
                  <div>
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Technology Stack
                    </h3>

                    <div className="grid grid-cols-2 gap-2 mb-5">
                      {[
                        {
                          name: "Python",
                          color:
                            "bg-yellow-50 border-yellow-200 text-yellow-800",
                        },
                        {
                          name: "Django",
                          color:
                            "bg-green-50 border-green-200 text-green-800",
                        },
                        {
                          name: "MySQL",
                          color:
                            "bg-blue-50 border-blue-200 text-blue-800",
                        },
                        {
                          name: "yFinance",
                          color:
                            "bg-purple-50 border-purple-200 text-purple-800",
                        },
                        {
                          name: "Pandas",
                          color:
                            "bg-orange-50 border-orange-200 text-orange-800",
                        },
                        {
                          name: "OpenAI API",
                          color:
                            "bg-gray-50 border-gray-200 text-gray-800",
                        },
                        {
                          name: "React",
                          color:
                            "bg-cyan-50 border-cyan-200 text-cyan-800",
                        },
                        {
                          name: "Tailwind CSS",
                          color:
                            "bg-teal-50 border-teal-200 text-teal-800",
                        },
                      ].map((tech) => (
                        <div
                          key={tech.name}
                          className={`px-3 py-2 border rounded-md text-xs font-semibold text-center ${tech.color}`}
                        >
                          {tech.name}
                        </div>
                      ))}
                    </div>

                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Description
                    </h3>

                    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700 leading-relaxed">
                      InvestmentOS is an AI-powered investment intelligence
                      platform designed to help users monitor portfolios,
                      analyze investment performance, access market
                      information, maintain an investment journal and receive
                      intelligent investment insights.
                    </div>

                    <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-md">
                      <p className="text-xs font-semibold text-amber-800">
                        📋 Academic Project Disclaimer
                      </p>

                      <p className="text-xs text-amber-700 mt-1">
                        InvestmentOS is developed for academic demonstration
                        and educational purposes. It should not be treated as
                        financial advice or relied upon for investment
                        decisions.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}