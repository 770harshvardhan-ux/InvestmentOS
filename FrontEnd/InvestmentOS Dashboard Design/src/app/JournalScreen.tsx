import { useEffect, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle,
} from "lucide-react";

interface Entry {
  id: number;
  company: string;
  symbol: string;
  sector: string;
  date: string;
  buyReason: string;
  thesis: string;
  target: string;
  stopLoss: string;
  holdingPeriod: string;
  riskLevel: string;
  tags: string;
  notes: string;
  status: "Holding" | "Sold" | "Watching";
  outcome: "Profit" | "Loss" | "Pending";
  pnl: number;
}

const API_BASE = "http://127.0.0.1:8000/api/journal";

const emptyForm: Omit<Entry, "id"> = {
  company: "",
  symbol: "",
  sector: "IT",
  date: "",
  buyReason: "",
  thesis: "",
  target: "",
  stopLoss: "",
  holdingPeriod: "",
  riskLevel: "Low",
  tags: "",
  notes: "",
  status: "Holding",
  outcome: "Pending",
  pnl: 0,
};

const sectors = [
  "IT",
  "Finance",
  "Energy",
  "FMCG",
  "Auto",
  "Pharma",
  "Infra",
  "Other",
];

const riskLevels = ["Low", "Medium", "High"];

const holdingPeriods = [
  "Less than 1 month",
  "1–3 months",
  "3–6 months",
  "6–12 months",
  "12–18 months",
  "18–24 months",
  "24+ months",
];

// Convert Django response into frontend Entry format
function convertEntry(entry: any): Entry {
  return {
    id: Number(entry.id),
    company: entry.company || "",
    symbol: entry.symbol || "",
    sector: entry.sector || "",
    date: entry.date || "",
    buyReason: entry.buy_reason || "",
    thesis: entry.thesis || "",
    target:
      entry.target !== null &&
      entry.target !== undefined &&
      entry.target !== 0
        ? String(entry.target)
        : "",
    stopLoss:
      entry.stop_loss !== null &&
      entry.stop_loss !== undefined &&
      entry.stop_loss !== 0
        ? String(entry.stop_loss)
        : "",
    holdingPeriod: entry.holding_period || "",
    riskLevel: entry.risk_level || "Low",
    tags: entry.tags || "",
    notes: entry.notes || "",
    status: entry.status || "Holding",
    outcome: entry.outcome || "Pending",
    pnl: Number(entry.pnl) || 0,
  };
}

// ── Empty State ──────────────────────────────────────────────────────────────

function EmptyJournal({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#2563EB"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      </div>

      <h3 className="text-base font-bold text-gray-900 mb-1">
        No Journal Entries Yet
      </h3>

      <p className="text-sm text-gray-500 mb-5 max-w-xs">
        Start tracking your investment decisions and learn from your trades.
      </p>

      <button
        onClick={onAdd}
        className="flex items-center gap-1.5 px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
      >
        <Plus size={14} />
        Add First Entry
      </button>
    </div>
  );
}

// ── Journal Modal ────────────────────────────────────────────────────────────

function JournalModal({
  title,
  form,
  onChange,
  onSave,
  onCancel,
  onDelete,
  saveLabel,
}: {
  title: string;
  form: Omit<Entry, "id">;
  onChange: (f: Omit<Entry, "id">) => void;
  onSave: () => void;
  onCancel: () => void;
  onDelete?: () => void;
  saveLabel: string;
}) {
  const inputCls =
    "w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500";

  const set =
    (key: keyof Omit<Entry, "id">) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      onChange({
        ...form,
        [key]:
          key === "pnl"
            ? parseInt(e.target.value) || 0
            : e.target.value,
      });
    };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4 py-6 overflow-y-auto">
      <div className="bg-white rounded-lg border border-gray-200 shadow-xl w-full max-w-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-bold text-gray-900">
            {title}
          </h2>

          <button
            onClick={onCancel}
            className="w-8 h-8 rounded-md flex items-center justify-center hover:bg-gray-100"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Company + Symbol */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Company Name *
              </label>

              <input
                value={form.company}
                onChange={set("company")}
                placeholder="Reliance Industries"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Symbol *
              </label>

              <input
                value={form.symbol}
                onChange={(e) =>
                  onChange({
                    ...form,
                    symbol: e.target.value.toUpperCase(),
                  })
                }
                placeholder="RELIANCE"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          {/* Sector + Date + Risk */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Sector
              </label>

              <select
                value={form.sector}
                onChange={set("sector")}
                className={inputCls}
              >
                {sectors.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Investment Date
              </label>

              <input
                type="date"
                value={form.date}
                onChange={set("date")}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Risk Level
              </label>

              <select
                value={form.riskLevel}
                onChange={set("riskLevel")}
                className={inputCls}
              >
                {riskLevels.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Target + Stop Loss + Holding */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Expected Target
              </label>

              <input
                value={form.target}
                onChange={set("target")}
                placeholder="3200"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Stop Loss
              </label>

              <input
                value={form.stopLoss}
                onChange={set("stopLoss")}
                placeholder="2600"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Holding Period
              </label>

              <select
                value={form.holdingPeriod}
                onChange={set("holdingPeriod")}
                className={inputCls}
              >
                <option value="">Select...</option>

                {holdingPeriods.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Buy Reason */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Reason for Buying
            </label>

            <input
              value={form.buyReason}
              onChange={set("buyReason")}
              placeholder="Why did you buy this stock?"
              className={inputCls}
            />
          </div>

          {/* Thesis */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Investment Thesis
            </label>

            <textarea
              value={form.thesis}
              onChange={set("thesis")}
              rows={2}
              placeholder="Describe your long-term investment thesis..."
              className={`${inputCls} resize-none`}
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tags
            </label>

            <input
              value={form.tags}
              onChange={set("tags")}
              placeholder="e.g. Blue-chip, Dividend, Growth"
              className={inputCls}
            />
          </div>

          {/* Status + Outcome + P&L */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Status
              </label>

              <select
                value={form.status}
                onChange={set("status")}
                className={inputCls}
              >
                {["Holding", "Sold", "Watching"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Outcome
              </label>

              <select
                value={form.outcome}
                onChange={set("outcome")}
                className={inputCls}
              >
                {["Profit", "Loss", "Pending"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                P&L (₹)
              </label>

              <input
                type="number"
                value={form.pnl}
                onChange={set("pnl")}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Notes
            </label>

            <textarea
              value={form.notes}
              onChange={set("notes")}
              rows={2}
              placeholder="Any additional observations or follow-up notes..."
              className={`${inputCls} resize-none`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-gray-200 bg-gray-50">
          <div>
            {onDelete && (
              <button
                onClick={onDelete}
                className="flex items-center gap-1.5 px-4 py-2 border border-red-200 text-red-600 text-sm rounded-md hover:bg-red-50 font-medium"
              >
                <Trash2 size={13} />
                Delete Entry
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              onClick={onCancel}
              className="px-4 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              onClick={onSave}
              className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-md hover:bg-blue-700"
            >
              {saveLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Screen ──────────────────────────────────────────────────────────────

export default function JournalScreen() {
  const [entries, setEntries] = useState<Entry[]>([]);

  const [filter, setFilter] =
    useState<"All" | Entry["status"]>("All");

  const [selected, setSelected] =
    useState<Entry | null>(null);

  const [showAddModal, setShowAddModal] =
    useState(false);

  const [showEditModal, setShowEditModal] =
    useState(false);

  const [addForm, setAddForm] =
    useState<Omit<Entry, "id">>(emptyForm);

  const [editForm, setEditForm] =
    useState<Omit<Entry, "id">>(emptyForm);

  const [deleteId, setDeleteId] =
    useState<number | null>(null);

  const [saved, setSaved] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  // ─────────────────────────────────────────────────────────────────────────
  // LOAD JOURNAL ENTRIES
  // ─────────────────────────────────────────────────────────────────────────

  async function loadEntries() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE}/`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to load journal entries"
        );
      }

      const loadedEntries: Entry[] = Array.isArray(data.entries)
        ? data.entries.map(convertEntry)
        : [];

      setEntries(loadedEntries);

      if (loadedEntries.length > 0) {
        setSelected(loadedEntries[0]);
      } else {
        setSelected(null);
      }
    } catch (err) {
      console.error("Journal loading error:", err);

      setError(
        "Unable to connect to the Journal server."
      );
    } finally {
      setLoading(false);
    }
  }

  // Load database data when screen opens
  // and refresh if another module updates the portfolio.
  useEffect(() => {
    loadEntries();

    const refreshJournal = () => {
      loadEntries();
    };

    window.addEventListener(
      "portfolioUpdated",
      refreshJournal
    );

    return () => {
      window.removeEventListener(
        "portfolioUpdated",
        refreshJournal
      );
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // FILTER + STATISTICS
  // ─────────────────────────────────────────────────────────────────────────

  const filtered = entries.filter(
    (e) => filter === "All" || e.status === filter
  );

  const totalPnL = entries.reduce(
    (sum, e) => sum + e.pnl,
    0
  );

  const winCount = entries.filter(
    (e) => e.pnl > 0
  ).length;

  const winRate = entries.length
    ? Math.round((winCount / entries.length) * 100)
    : 0;

  // ─────────────────────────────────────────────────────────────────────────
  // ADD ENTRY
  // ─────────────────────────────────────────────────────────────────────────

  function openAdd() {
    setAddForm({ ...emptyForm });
    setShowAddModal(true);
  }

  async function saveAdd() {
    if (!addForm.company.trim() || !addForm.symbol.trim()) {
      alert("Company name and symbol are required.");
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_BASE}/create/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            date: addForm.date || null,
            symbol: addForm.symbol.trim().toUpperCase(),
            company: addForm.company.trim(),
            sector: addForm.sector.trim(),
            status: addForm.status,
            holding_period: addForm.holdingPeriod,
            buy_reason: addForm.buyReason,
            thesis: addForm.thesis,
            notes: addForm.notes,
            outcome: addForm.outcome,
            pnl: addForm.pnl,
            risk_level: addForm.riskLevel,
            stop_loss:
              addForm.stopLoss.trim() || 0,
            target:
              addForm.target.trim() || 0,
            tags: addForm.tags,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            data.details ||
            "Failed to create journal entry"
        );
      }

      const newEntry = convertEntry(data.entry);

      setEntries((prev) => [
        newEntry,
        ...prev,
      ]);

      setSelected(newEntry);
      setShowAddModal(false);
      setAddForm({ ...emptyForm });

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 2000);
    } catch (err) {
      console.error("Create journal error:", err);

      alert(
        err instanceof Error
          ? err.message
          : "Unable to create journal entry."
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // EDIT ENTRY
  // ─────────────────────────────────────────────────────────────────────────

  function openEdit(entry: Entry) {
    setEditForm({
      company: entry.company,
      symbol: entry.symbol,
      sector: entry.sector,
      date: entry.date,
      buyReason: entry.buyReason,
      thesis: entry.thesis,
      target: entry.target,
      stopLoss: entry.stopLoss,
      holdingPeriod: entry.holdingPeriod,
      riskLevel: entry.riskLevel,
      tags: entry.tags,
      notes: entry.notes,
      status: entry.status,
      outcome: entry.outcome,
      pnl: entry.pnl,
    });

    setShowEditModal(true);
  }

  async function saveEdit() {
    if (!selected) return;

    if (
      !editForm.company.trim() ||
      !editForm.symbol.trim()
    ) {
      alert("Company name and symbol are required.");
      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_BASE}/update/${selected.id}/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            date: editForm.date || null,
            symbol: editForm.symbol.trim().toUpperCase(),
            company: editForm.company.trim(),
            sector: editForm.sector.trim(),
            status: editForm.status,
            holding_period: editForm.holdingPeriod,
            buy_reason: editForm.buyReason,
            thesis: editForm.thesis,
            notes: editForm.notes,
            outcome: editForm.outcome,
            pnl: editForm.pnl,
            risk_level: editForm.riskLevel,
            stop_loss:
              editForm.stopLoss.trim() || 0,
            target:
              editForm.target.trim() || 0,
            tags: editForm.tags,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            data.details ||
            "Failed to update journal entry"
        );
      }

      const updatedEntry =
        convertEntry(data.entry);

      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === updatedEntry.id
            ? updatedEntry
            : entry
        )
      );

      setSelected(updatedEntry);
      setShowEditModal(false);

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 2000);
    } catch (err) {
      console.error("Update journal error:", err);

      alert(
        err instanceof Error
          ? err.message
          : "Unable to update journal entry."
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE ENTRY
  // ─────────────────────────────────────────────────────────────────────────

  async function deleteEntry(id: number) {
    try {
      setError("");

      const response = await fetch(
        `${API_BASE}/delete/${id}/`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to delete journal entry"
        );
      }

      const remaining =
        entries.filter((entry) => entry.id !== id);

      setEntries(remaining);

      if (selected?.id === id) {
        setSelected(remaining[0] || null);
      }

      setDeleteId(null);
      setShowEditModal(false);

      setSaved(true);

      setTimeout(() => {
        setSaved(false);
      }, 2000);
    } catch (err) {
      console.error("Delete journal error:", err);

      alert(
        err instanceof Error
          ? err.message
          : "Unable to delete journal entry."
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LOADING SCREEN
  // ─────────────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />

            <p className="text-sm text-gray-500">
              Loading journal entries...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MAIN UI
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            Investment Journal
          </h1>

          <p className="text-sm text-gray-500 mt-0.5">
            Track your investment reasoning and outcomes
          </p>
        </div>

        <button
          onClick={openAdd}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
        >
          <Plus size={14} />
          Add Entry
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between gap-2 p-3 bg-red-50 border border-red-200 rounded-md mb-4 text-sm text-red-700">
          <span>{error}</span>

          <button
            onClick={loadEntries}
            className="text-red-700 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Saved Message */}
      {saved && (
        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md mb-4 text-sm text-green-700">
          <CheckCircle size={14} />
          Journal entry saved successfully.
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {[
          {
            label: "Total Entries",
            value: entries.length.toString(),
            color: "text-gray-900",
          },
          {
            label: "Total P&L",
            value: `${
              totalPnL >= 0 ? "+" : "-"
            }₹${Math.abs(totalPnL).toLocaleString(
              "en-IN"
            )}`,
            color:
              totalPnL >= 0
                ? "text-green-600"
                : "text-red-600",
          },
          {
            label: "Win Rate",
            value: `${winRate}%`,
            color: "text-blue-600",
          },
          {
            label: "Active Holdings",
            value: entries
              .filter(
                (e) => e.status === "Holding"
              )
              .length.toString(),
            color: "text-gray-900",
          },
        ].map((s) => (
          <div
            key={s.label}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
          >
            <p className="text-xs text-gray-500 font-medium mb-1">
              {s.label}
            </p>

            <p
              className={`text-xl font-bold ${s.color}`}
            >
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Empty Database */}
      {entries.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
          <EmptyJournal onAdd={openAdd} />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {/* Left: List */}
          <div className="col-span-1">
            {/* Filters */}
            <div className="flex gap-1 mb-3 flex-wrap">
              {(
                [
                  "All",
                  "Holding",
                  "Sold",
                  "Watching",
                ] as const
              ).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 text-xs font-medium rounded ${
                    filter === f
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 bg-white border border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Entry List */}
            <div className="space-y-2">
              {filtered.map((e) => (
                <div
                  key={e.id}
                  onClick={() => setSelected(e)}
                  className={`bg-white border rounded-lg p-3 cursor-pointer transition-colors ${
                    selected?.id === e.id
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {e.company}
                      </p>

                      <p className="text-xs font-mono text-gray-500">
                        {e.symbol} · {e.sector}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                        e.outcome === "Profit"
                          ? "bg-green-100 text-green-700"
                          : e.outcome === "Loss"
                          ? "bg-red-100 text-red-600"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {e.outcome}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                        e.status === "Holding"
                          ? "bg-blue-50 text-blue-600"
                          : e.status === "Sold"
                          ? "bg-gray-100 text-gray-600"
                          : "bg-yellow-50 text-yellow-600"
                      }`}
                    >
                      {e.status}
                    </span>

                    <span
                      className={`text-xs font-mono font-semibold ${
                        e.pnl >= 0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {e.pnl >= 0 ? "+" : "-"}₹
                      {Math.abs(e.pnl).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 mt-1.5">
                    {e.date}
                  </p>
                </div>
              ))}

              {filtered.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-8">
                  No entries for this filter.
                </p>
              )}
            </div>
          </div>

          {/* Right: Details */}
          <div className="col-span-2">
            {selected ? (
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
                {/* Detail Header */}
                <div className="flex items-start justify-between p-5 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                      <span className="text-xs font-bold text-blue-600">
                        {selected.symbol.slice(0, 3)}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold text-gray-900">
                        {selected.company}
                      </h2>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-mono text-gray-500">
                          {selected.symbol}
                        </span>

                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {selected.sector}
                        </span>

                        <span
                          className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                            selected.status ===
                            "Holding"
                              ? "bg-blue-50 text-blue-600"
                              : selected.status ===
                                "Watching"
                              ? "bg-yellow-50 text-yellow-600"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {selected.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      openEdit(selected)
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50"
                  >
                    <Edit2 size={13} />
                    Edit
                  </button>
                </div>

                {/* Detail Body */}
                <div className="p-5 space-y-4">
                  {/* Key Metrics */}
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      {
                        label: "Entry Date",
                        value: selected.date || "—",
                      },
                      {
                        label: "Target",
                        value:
                          selected.target || "—",
                      },
                      {
                        label: "Stop Loss",
                        value:
                          selected.stopLoss || "—",
                      },
                      {
                        label: "P&L",
                        value: `${
                          selected.pnl >= 0
                            ? "+"
                            : "-"
                        }₹${Math.abs(
                          selected.pnl
                        ).toLocaleString(
                          "en-IN"
                        )}`,
                        color:
                          selected.pnl >= 0
                            ? "text-green-600"
                            : "text-red-600",
                      },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="p-3 bg-gray-50 rounded-lg"
                      >
                        <p className="text-xs text-gray-500 mb-0.5">
                          {m.label}
                        </p>

                        <p
                          className={`text-sm font-bold ${
                            m.color ||
                            "text-gray-800"
                          }`}
                        >
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Metadata */}
                  <div className="flex items-center gap-3 flex-wrap">
                    {[
                      {
                        label: "Risk",
                        value:
                          selected.riskLevel ||
                          "—",
                      },
                      {
                        label: "Period",
                        value:
                          selected.holdingPeriod ||
                          "—",
                      },
                      {
                        label: "Outcome",
                        value:
                          selected.outcome ||
                          "Pending",
                      },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="flex items-center gap-1.5 text-xs"
                      >
                        <span className="text-gray-400">
                          {m.label}:
                        </span>

                        <span className="font-semibold text-gray-700">
                          {m.value}
                        </span>
                      </div>
                    ))}

                    {selected.tags && (
                      <div className="flex gap-1.5 flex-wrap">
                        {selected.tags
                          .split(",")
                          .map((t, index) => (
                            <span
                              key={`${t}-${index}`}
                              className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100"
                            >
                              {t.trim()}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>

                  {/* Reason */}
                  {selected.buyReason && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Reason for Buying
                      </h3>

                      <p className="text-sm text-gray-700 bg-blue-50 border border-blue-100 rounded-md p-3">
                        {selected.buyReason}
                      </p>
                    </div>
                  )}

                  {/* Thesis */}
                  {selected.thesis && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Investment Thesis
                      </h3>

                      <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 border border-gray-200 rounded-md p-3">
                        {selected.thesis}
                      </p>
                    </div>
                  )}

                  {/* Notes */}
                  {selected.notes && (
                    <div>
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Notes
                      </h3>

                      <p className="text-sm text-gray-600 italic">
                        {selected.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm flex items-center justify-center h-64">
                <p className="text-gray-400 text-sm">
                  Select an entry to view details
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Add Modal ── */}
      {showAddModal && (
        <JournalModal
          title="New Investment Journal Entry"
          form={addForm}
          onChange={setAddForm}
          onSave={saveAdd}
          onCancel={() =>
            setShowAddModal(false)
          }
          saveLabel="Save Entry"
        />
      )}

      {/* ── Edit Modal ── */}
      {showEditModal && selected && (
        <JournalModal
          title="Edit Journal Entry"
          form={editForm}
          onChange={setEditForm}
          onSave={saveEdit}
          onCancel={() =>
            setShowEditModal(false)
          }
          onDelete={() =>
            setDeleteId(selected.id)
          }
          saveLabel="Update Entry"
        />
      )}

      {/* ── Delete Confirmation ── */}
      {deleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-5 w-80">
            <h3 className="text-base font-bold text-gray-900 mb-2">
              Delete Entry?
            </h3>

            <p className="text-sm text-gray-600 mb-4">
              This action cannot be undone.
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2 border border-gray-300 text-gray-600 text-sm rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>

              <button
                onClick={() =>
                  deleteEntry(deleteId)
                }
                className="flex-1 py-2 bg-red-600 text-white text-sm font-semibold rounded-md hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}