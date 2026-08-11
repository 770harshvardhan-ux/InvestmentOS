import { useState, useRef } from "react";
import axios from "axios";
import { TrendingUp, Eye, EyeOff, AlertCircle, CheckCircle } from "lucide-react";

type Mode = "login" | "register" | "forgot";
type ForgotStep = "email" | "otp" | "reset";

export default function AuthScreen({
    onLogin,
}: {
    onLogin: (mode: "demo" | "live") => void;
}) {
  const [mode, setMode] = useState<Mode>("login");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Login fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Register fields
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regDob, setRegDob] = useState("");
  const [regPan, setRegPan] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [regRisk, setRegRisk] = useState("Moderate");
  const [regTerms, setRegTerms] = useState(false);

  // Forgot Password multi-step
  const [forgotStep, setForgotStep] = useState<ForgotStep>("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpResent, setOtpResent] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  function switchMode(m: Mode) {
    setMode(m);
    setError("");
    setForgotStep("email");
    setOtpValues(["", "", "", "", "", ""]);
    setResetDone(false);
    setOtpResent(false);
  }

  // ── LOGIN ──────────────────────────────────────────────────────────────────
async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email) {
        setError("Email is required.");
        return;
    }
    if (!password) {
        setError("Password is required.");
        return;
    }
    setLoading(true);

    try {

        const response = await axios.post(
            "http://127.0.0.1:8000/api/login/",
            {
                email: email,
                password: password,
            }
        );
        console.log(response.data);
        setLoading(false);
        onLogin("live");
    } catch (error) {
        setLoading(false);
        setError("Invalid Email or Password");
    }
}

  // ── REGISTER ──────────────────────────────────────────────────────────────

  function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!regName.trim()) { setError("Full name is required."); return; }
    if (!regEmail.trim()) { setError("Email address is required."); return; }
    if (!/^\+?\d{10,13}$/.test(regPhone.replace(/\s/g, ""))) { setError("Enter a valid phone number."); return; }
    if (!regDob) { setError("Date of birth is required."); return; }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(regPan.toUpperCase())) { setError("Enter a valid PAN (e.g. ABCDE1234F)."); return; }
    if (regPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (regPassword !== regConfirm) { setError("Passwords do not match."); return; }
    if (!regTerms) { setError("You must agree to the Terms & Conditions."); return; }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onLogin("live");
    }, 1400);
  }

  // ── FORGOT ────────────────────────────────────────────────────────────────

  function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!forgotEmail.trim()) { setError("Please enter your email address."); return; }
    setLoading(true);
    setTimeout(() => { setLoading(false); setForgotStep("otp"); }, 1000);
  }

  function handleOtpChange(idx: number, val: string) {
    if (!/^\d?$/.test(val)) return;
    const next = [...otpValues];
    next[idx] = val;
    setOtpValues(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otpValues[idx] && idx > 0) otpRefs.current[idx - 1]?.focus();
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const otp = otpValues.join("");
    if (otp.length < 6) { setError("Please enter all 6 OTP digits."); return; }
    setLoading(true);
    setTimeout(() => { setLoading(false); setForgotStep("reset"); }, 1000);
  }

  function handleResendOtp() {
    setOtpValues(["", "", "", "", "", ""]);
    setOtpResent(true);
    setTimeout(() => setOtpResent(false), 3000);
    otpRefs.current[0]?.focus();
  }

  function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    setLoading(true);
    setTimeout(() => { setLoading(false); setResetDone(true); }, 1000);
  }

  // ── Shared Input class ─────────────────────────────────────────────────────

  const inputCls = "w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-8" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="w-full max-w-md">

        {/* Logo */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-600 mb-3">
            <TrendingUp size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">InvestmentOS</h1>
          <p className="text-sm text-gray-500 mt-1">AI-Powered Investment Intelligence Platform</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-6">

          {/* ── LOGIN / REGISTER TABS ── */}
          {mode !== "forgot" && (
            <div className="flex border border-gray-200 rounded-md p-0.5 mb-5 bg-gray-50">
              {(["login", "register"] as Mode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={`flex-1 py-2 text-sm font-medium rounded transition-colors ${
                    mode === m ? "bg-white text-blue-600 shadow-sm border border-gray-200" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {m === "login" ? "Login" : "Register"}
                </button>
              ))}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-600">
              <AlertCircle size={14} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {/* ════ LOGIN ════ */}
          {mode === "login" && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className={`${inputCls} pr-10`} />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                  <input type="checkbox" className="rounded border-gray-300" /> Remember me
                </label>
                <button type="button" onClick={() => switchMode("forgot")} className="text-sm text-blue-600 hover:underline">Forgot Password?</button>
              </div>
              <button type="submit" disabled={loading} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors">
                {loading ? "Logging in..." : "Login"}
              </button>
              <div className="relative flex items-center gap-3">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400">or</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>
              <button
                type="button"
                onClick={() =>
                  setTimeout(() => onLogin("demo"), 400)
                }
                className="w-full py-2.5 bg-gray-50 text-gray-700 text-sm font-medium rounded-md border border-gray-200 hover:bg-gray-100 transition-colors"
              >
    Continue with Demo Account
</button>
            </form>
          )}

          {/* ════ REGISTER ════ */}
          {mode === "register" && (
            <form onSubmit={handleRegister} className="space-y-3">
              {/* Row 1: Name + Email */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Full Name *</label>
                  <input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Aryan Rao" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Email Address *</label>
                  <input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
                </div>
              </div>

              {/* Row 2: Phone + DOB */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Phone Number *</label>
                  <input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="+91 98765 43210" className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Date of Birth *</label>
                  <input type="date" value={regDob} onChange={(e) => setRegDob(e.target.value)} className={inputCls} />
                </div>
              </div>

              {/* PAN + Risk Profile */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">PAN Number *</label>
                  <input
                    value={regPan}
                    onChange={(e) => setRegPan(e.target.value.toUpperCase())}
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    className={`${inputCls} font-mono tracking-widest`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Risk Profile *</label>
                  <select value={regRisk} onChange={(e) => setRegRisk(e.target.value)} className={inputCls}>
                    <option>Conservative</option>
                    <option>Moderate</option>
                    <option>Aggressive</option>
                  </select>
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Password *</label>
                <div className="relative">
                  <input type={showPw ? "text" : "password"} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Min. 8 characters" className={`${inputCls} pr-10`} />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Confirm Password *</label>
                <div className="relative">
                  <input type={showConfirmPw ? "text" : "password"} value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} placeholder="Re-enter password" className={`${inputCls} pr-10`} />
                  <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                    {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Terms */}
              <label className="flex items-start gap-2 text-sm text-gray-600 cursor-pointer">
                <input type="checkbox" checked={regTerms} onChange={(e) => setRegTerms(e.target.checked)} className="rounded border-gray-300 mt-0.5" />
                <span>
                  I agree to the <span className="text-blue-600 hover:underline cursor-pointer">Terms & Conditions</span> and <span className="text-blue-600 hover:underline cursor-pointer">Privacy Policy</span>
                </span>
              </label>

              <button type="submit" disabled={loading} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors">
                {loading ? "Creating Account..." : "Create Account"}
              </button>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 border-t border-gray-200" />
                <span className="text-xs text-gray-400">or</span>
                <div className="flex-1 border-t border-gray-200" />
              </div>

              <button type="button" onClick={() => setTimeout(onLogin, 400)} className="w-full py-2 bg-gray-50 text-gray-700 text-sm font-medium rounded-md border border-gray-200 hover:bg-gray-100 transition-colors">
                Continue with Demo Account
              </button>

              <p className="text-center text-sm text-gray-500">
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("login")} className="text-blue-600 font-semibold hover:underline">Login</button>
              </p>
            </form>
          )}

          {/* ════ FORGOT PASSWORD ════ */}
          {mode === "forgot" && (
            <div>
              {/* Back */}
              <button onClick={() => switchMode("login")} className="text-sm text-blue-600 hover:underline mb-4 inline-flex items-center gap-1">
                ← Back to Login
              </button>

              {/* ── STEP 1: Email ── */}
              {forgotStep === "email" && (
                <>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">Forgot Password</h2>
                  <p className="text-sm text-gray-500 mb-5">Enter your registered email address. We will send a 6-digit OTP.</p>
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                      <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="you@example.com" className={inputCls} />
                    </div>
                    <button type="submit" disabled={loading} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors">
                      {loading ? "Sending OTP..." : "Send OTP"}
                    </button>
                  </form>
                </>
              )}

              {/* ── STEP 2: OTP Verification ── */}
              {forgotStep === "otp" && (
                <>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">OTP Verification</h2>
                  <p className="text-sm text-gray-500 mb-1">We sent a 6-digit OTP to</p>
                  <p className="text-sm font-semibold text-blue-600 mb-5">{forgotEmail}</p>

                  {otpResent && (
                    <div className="flex items-center gap-2 p-2.5 bg-green-50 border border-green-200 rounded-md mb-3 text-xs text-green-700">
                      <CheckCircle size={13} /> OTP resent to {forgotEmail}
                    </div>
                  )}

                  <form onSubmit={handleVerifyOtp} className="space-y-5">
                    {/* 6-digit OTP boxes */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">Enter 6-Digit OTP</label>
                      <div className="flex gap-2 justify-center">
                        {otpValues.map((v, i) => (
                          <input
                            key={i}
                            ref={(el) => { otpRefs.current[i] = el; }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={v}
                            onChange={(e) => handleOtpChange(i, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(i, e)}
                            className="w-11 h-12 border-2 border-gray-300 rounded-md text-center text-lg font-bold text-gray-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                          />
                        ))}
                      </div>
                    </div>

                    <button type="submit" disabled={loading} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors">
                      {loading ? "Verifying..." : "Verify OTP"}
                    </button>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500">Did not receive OTP?</span>
                      <button type="button" onClick={handleResendOtp} className="text-blue-600 font-semibold hover:underline">Resend OTP</button>
                    </div>
                  </form>
                </>
              )}

              {/* ── STEP 3: Reset Password ── */}
              {forgotStep === "reset" && (
                <>
                  <h2 className="text-lg font-bold text-gray-900 mb-1">Reset Password</h2>
                  <p className="text-sm text-gray-500 mb-5">OTP verified successfully. Set your new password below.</p>

                  {resetDone ? (
                    <div className="text-center py-4">
                      <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                        <CheckCircle size={22} className="text-green-600" />
                      </div>
                      <p className="text-sm font-bold text-gray-900 mb-1">Password Updated!</p>
                      <p className="text-sm text-gray-500 mb-4">Your password has been changed successfully.</p>
                      <button onClick={() => switchMode("login")} className="px-6 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700">Back to Login</button>
                    </div>
                  ) : (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                        <div className="relative">
                          <input type={showPw ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min. 8 characters" className={`${inputCls} pr-10`} />
                          <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                            {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                        <div className="relative">
                          <input type={showConfirmPw ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" className={`${inputCls} pr-10`} />
                          <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">
                            {showConfirmPw ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                      </div>
                      <button type="submit" disabled={loading} className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700 disabled:opacity-60 transition-colors">
                        {loading ? "Updating..." : "Update Password"}
                      </button>
                      <button type="button" onClick={() => switchMode("login")} className="w-full py-2 text-sm text-gray-600 hover:underline">Back to Login</button>
                    </form>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          InvestmentOS · Third Year Diploma Computer Engineering · 2026
        </p>
      </div>
    </div>
  );
}
