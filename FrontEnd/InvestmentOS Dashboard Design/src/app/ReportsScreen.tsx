import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

import {
  Download,
  FileText,
  Printer,
  RefreshCw,
  TrendingUp,
  BarChart3,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

/* =========================================================
   API
========================================================= */

const REPORTS_API = "http://127.0.0.1:8000/api/reports/";

/* =========================================================
   TYPES
========================================================= */

type ReportType = "WEEKLY" | "MONTHLY" | "YEARLY";

interface Report {
  id: number;
  report_type: ReportType | string;
  total_investment: number;
  current_value: number;
  profit_loss: number;
  return_percentage: number;
  created_at: string;
}

interface ReportsResponse {
  reports: Report[];
  count: number;
}

interface SectorAllocation {
  name: string;
  value: number;
  amount: number;
}

interface TopPerformer {
  symbol: string;
  company: string;
  sector: string;
  profit_loss: number;
  percentage: number;
}

interface RiskAssessment {
  concentration_risk: string;
  sector_risk: string;
  diversification_risk: string;
  market_risk: string;
  liquidity_risk: string;
}

interface Analytics {
  total_investment: number;
  current_value: number;
  profit_loss: number;
  return_percentage: number;
  sector_allocation: SectorAllocation[];
  top_performers: TopPerformer[];
  risk_assessment: RiskAssessment;
  holdings_count: number;
  sector_count: number;
}

/* =========================================================
   HELPERS
========================================================= */

const formatCurrency = (value: number) => {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

const formatPercentage = (value: number) => {
  return `${Number(value || 0).toFixed(2)}%`;
};

const getReportLabel = (type: string) => {
  switch (type) {
    case "WEEKLY":
      return "Weekly Report";
    case "MONTHLY":
      return "Monthly Report";
    case "YEARLY":
      return "Annual Report";
    default:
      return type;
  }
};

const getReportShortLabel = (type: string) => {
  switch (type) {
    case "WEEKLY":
      return "Weekly";
    case "MONTHLY":
      return "Monthly";
    case "YEARLY":
      return "Annual";
    default:
      return type;
  }
};

const getRiskClass = (level: string) => {
  switch (level) {
    case "High":
      return "bg-red-100 text-red-700";
    case "Medium":
      return "bg-yellow-100 text-yellow-700";
    case "Low":
      return "bg-green-100 text-green-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
};

/* =========================================================
   COMPONENT
========================================================= */

export default function ReportsScreen() {
  const [reports, setReports] = useState<Report[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  const [selectedType, setSelectedType] =
    useState<ReportType>("MONTHLY");

  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  /* =======================================================
     LOAD REPORTS
  ======================================================= */

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(REPORTS_API);
      const data: ReportsResponse = await response.json();

      if (!response.ok) {
        throw new Error(
          (data as any)?.error || "Unable to load reports"
        );
      }

      setReports(
        Array.isArray(data.reports) ? data.reports : []
      );
    } catch (err: any) {
      console.error("Reports loading error:", err);

      setError(
        err?.message ||
          "Unable to connect to the Reports API."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     LOAD ANALYTICS
  ======================================================= */

  const loadAnalytics = async () => {
    try {
      const response = await fetch(
        `${REPORTS_API}analytics/`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Unable to load portfolio analytics"
        );
      }

      setAnalytics(data);
    } catch (err: any) {
      console.error("Analytics loading error:", err);

      setError(
        err?.message ||
          "Unable to load portfolio analytics."
      );
    }
  };

  /* =======================================================
     LOAD EVERYTHING
  ======================================================= */

  const loadEverything = async () => {
    setError("");

    await Promise.all([
      loadReports(),
      loadAnalytics(),
    ]);
  };

  /* =======================================================
     CREATE REPORT
  ======================================================= */

  const generateReport = async (
    reportType: ReportType
  ) => {
    try {
      setCreating(true);
      setError("");
      setSuccessMessage("");

      setSelectedType(reportType);

      const response = await fetch(
        `${REPORTS_API}create/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            report_type: reportType,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
            data?.details ||
            "Failed to create report"
        );
      }

      setSuccessMessage(
        `${getReportLabel(
          reportType
        )} generated successfully.`
      );

      await loadEverything();
    } catch (err: any) {
      console.error(
        "Report generation error:",
        err
      );

      setError(
        err?.message ||
          "Unable to generate report."
      );
    } finally {
      setCreating(false);
    }
  };

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    loadEverything();
  }, []);

  /* =======================================================
     SELECTED REPORT
  ======================================================= */

  const selectedReport = useMemo(() => {
    const matching = reports.filter(
      (report) =>
        report.report_type === selectedType
    );

    if (matching.length > 0) {
      return matching[0];
    }

    return null;
  }, [reports, selectedType]);

  /* =======================================================
     DISPLAY VALUES
  ======================================================= */

  const totalInvestment =
    analytics?.total_investment ??
    selectedReport?.total_investment ??
    0;

  const currentValue =
    analytics?.current_value ??
    selectedReport?.current_value ??
    0;

  const profitLoss =
    analytics?.profit_loss ??
    selectedReport?.profit_loss ??
    0;

  const returnPercentage =
    analytics?.return_percentage ??
    selectedReport?.return_percentage ??
    0;

  const isProfit = profitLoss >= 0;

  /* =======================================================
     CSV EXPORT
  ======================================================= */

  const exportCSV = () => {
    if (reports.length === 0) {
      alert("No reports available to export.");
      return;
    }

    const headers = [
      "ID",
      "Report Type",
      "Total Investment",
      "Current Value",
      "Profit/Loss",
      "Return Percentage",
      "Created At",
    ];

    const rows = reports.map((report) => [
      report.id,
      getReportLabel(report.report_type),
      report.total_investment,
      report.current_value,
      report.profit_loss,
      report.return_percentage,
      report.created_at,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(
                /"/g,
                '""'
              )}"`
          )
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "InvestmentOS_Reports.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  /* =======================================================
     PRINT
  ======================================================= */

  const printReport = () => {
    window.print();
  };

  /* =======================================================
     PDF DOWNLOAD
  ======================================================= */

  const downloadPDF = () => {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();

    let y = 20;

    // =====================================================
    // TITLE
    // =====================================================

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(22);

    pdf.text(
      "InvestmentOS",
      20,
      y
    );

    y += 10;

    pdf.setFontSize(18);

    pdf.text(
      `${getReportLabel(selectedType)}`,
      20,
      y
    );

    y += 8;

    // =====================================================
    // DATE
    // =====================================================

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    pdf.text(
      `Generated on: ${new Date().toLocaleString("en-IN")}`,
      20,
      y
    );

    y += 15;

    // =====================================================
    // SUMMARY
    // =====================================================

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);

    pdf.text(
      "Portfolio Summary",
      20,
      y
    );

    y += 10;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    pdf.text(
      `Total Investment: ${formatCurrency(totalInvestment)}`,
      20,
      y
    );

    y += 7;

    pdf.text(
      `Current Portfolio Value: ${formatCurrency(currentValue)}`,
      20,
      y
    );

    y += 7;

    pdf.text(
      `Profit / Loss: ${formatCurrency(profitLoss)}`,
      20,
      y
    );

    y += 7;

    pdf.text(
      `Overall Return: ${formatPercentage(returnPercentage)}`,
      20,
      y
    );

    y += 15;

    // =====================================================
    // PORTFOLIO INFORMATION
    // =====================================================

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);

    pdf.text(
      "Portfolio Information",
      20,
      y
    );

    y += 10;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);

    pdf.text(
      `Number of Holdings: ${analytics?.holdings_count ?? 0}`,
      20,
      y
    );

    y += 7;

    pdf.text(
      `Number of Sectors: ${analytics?.sector_count ?? 0}`,
      20,
      y
    );

    y += 15;

    // =====================================================
    // SECTOR ALLOCATION
    // =====================================================

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);

    pdf.text(
      "Sector Allocation",
      20,
      y
    );

    y += 10;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    if (
      analytics?.sector_allocation &&
      analytics.sector_allocation.length > 0
    ) {
      analytics.sector_allocation.forEach(
        (sector) => {

          if (y > 275) {
            pdf.addPage();
            y = 20;
          }

          pdf.text(
            `${sector.name}: ${sector.value.toFixed(2)}%`,
            20,
            y
          );

          y += 7;
        }
      );
    } else {

      pdf.text(
        "No sector allocation data available.",
        20,
        y
      );

      y += 7;
    }

    y += 10;

    // =====================================================
    // TOP PERFORMERS
    // =====================================================

    if (y > 250) {
      pdf.addPage();
      y = 20;
    }

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);

    pdf.text(
      "Top Performers",
      20,
      y
    );

    y += 10;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    if (
      analytics?.top_performers &&
      analytics.top_performers.length > 0
    ) {

      analytics.top_performers
        .slice(0, 10)
        .forEach((stock) => {

          if (y > 275) {
            pdf.addPage();
            y = 20;
          }

          pdf.text(
            `${stock.symbol} - ${stock.company}`,
            20,
            y
          );

          y += 6;

          pdf.text(
            `P/L: ${formatCurrency(stock.profit_loss)} | Return: ${formatPercentage(stock.percentage)}`,
            25,
            y
          );

          y += 8;
        });

    } else {

      pdf.text(
        "No performer data available.",
        20,
        y
      );

      y += 7;
    }

    y += 10;

    // =====================================================
    // RISK ASSESSMENT
    // =====================================================

    if (y > 245) {
      pdf.addPage();
      y = 20;
    }

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(14);

    pdf.text(
      "Risk Assessment",
      20,
      y
    );

    y += 10;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10);

    const risk = analytics?.risk_assessment;

    if (risk) {

      const risks = [
        [
          "Concentration Risk",
          risk.concentration_risk,
        ],
        [
          "Sector Risk",
          risk.sector_risk,
        ],
        [
          "Diversification Risk",
          risk.diversification_risk,
        ],
        [
          "Market Risk",
          risk.market_risk,
        ],
        [
          "Liquidity Risk",
          risk.liquidity_risk,
        ],
      ];

      risks.forEach(([label, value]) => {

        if (y > 275) {
          pdf.addPage();
          y = 20;
        }

        pdf.setFont("helvetica", "bold");

        pdf.text(
          `${label}:`,
          20,
          y
        );

        pdf.setFont("helvetica", "normal");

        const wrappedText =
          pdf.splitTextToSize(
            String(value),
            pageWidth - 50
          );

        pdf.text(
          wrappedText,
          65,
          y
        );

        y +=
          Math.max(
            7,
            wrappedText.length * 5
          );
      });

    } else {

      pdf.text(
        "No risk assessment available.",
        20,
        y
      );
    }

    // =====================================================
    // FOOTER
    // =====================================================

    const pageCount =
      pdf.getNumberOfPages();

    for (
      let page = 1;
      page <= pageCount;
      page++
    ) {

      pdf.setPage(page);

      pdf.setFont(
        "helvetica",
        "normal"
      );

      pdf.setFontSize(8);

      pdf.text(
        `InvestmentOS | ${getReportLabel(selectedType)}`,
        20,
        287
      );

      pdf.text(
        `Page ${page} of ${pageCount}`,
        pageWidth - 45,
        287
      );
    }

    // =====================================================
    // SAVE
    // =====================================================

    pdf.save(
      `InvestmentOS_${selectedType}_Report.pdf`
    );

  } catch (error) {

    console.error(
      "PDF generation error:",
      error
    );

    alert(
      "Unable to generate PDF. Check the browser console for details."
    );
  }
};

  /* =======================================================
     RETURN
  ======================================================= */

  return (
    <div className="min-h-full bg-white">

      {/* ===================================================
          HEADER
      =================================================== */}

      <div className="flex items-center justify-between px-8 pt-7 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Reports
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Generate and download portfolio
            performance reports
          </p>
        </div>

        <div className="flex items-center gap-3">

          {/* DOWNLOAD PDF */}

          <button
            onClick={downloadPDF}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <Download size={17} />
            Download PDF
          </button>

          {/* CSV */}

          <button
            onClick={exportCSV}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <FileText size={17} />
            Export CSV
          </button>

          {/* PRINT */}

          <button
            onClick={printReport}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Printer size={17} />
            Print
          </button>

          {/* REFRESH */}

          <button
            onClick={loadEverything}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            title="Refresh reports"
          >
            <RefreshCw
              size={17}
              className={
                loading
                  ? "animate-spin"
                  : ""
              }
            />
          </button>

        </div>
      </div>

      {/* ===================================================
          SUCCESS
      =================================================== */}

      {successMessage && (
        <div className="mx-8 mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <div className="flex items-center gap-2">
            <ShieldCheck size={17} />
            {successMessage}
          </div>
        </div>
      )}

      {/* ===================================================
          ERROR
      =================================================== */}

      {error && (
        <div className="mx-8 mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertTriangle size={17} />
            {error}
          </div>
        </div>
      )}

      {/* ===================================================
          REPORT TYPE TABS
      =================================================== */}

      <div className="px-8 pb-5">
        <div className="flex gap-2">

          {(
            [
              ["WEEKLY", "Weekly Report"],
              ["MONTHLY", "Monthly Report"],
              ["YEARLY", "Annual Report"],
            ] as [ReportType, string][]
          ).map(([type, label]) => (
            <button
              key={type}
              onClick={() =>
                setSelectedType(type)
              }
              className={`rounded-lg border px-5 py-2.5 text-sm font-medium transition ${
                selectedType === type
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {label}
            </button>
          ))}

        </div>
      </div>

      {/* ===================================================
          REPORT CONTENT
      =================================================== */}

      <div
        id="report-print-area"
        className="grid grid-cols-1 gap-5 px-8 pb-8 xl:grid-cols-[minmax(0,1fr)_380px]"
      >

        {/* =================================================
            LEFT COLUMN
        ================================================= */}

        <div>

          {/* REPORT CARD */}

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

            {/* HEADER */}

            <div className="bg-blue-600 px-6 py-6 text-white">

              <div className="flex items-start justify-between">

                <div>
                  <p className="text-sm font-medium opacity-80">
                    InvestmentOS
                  </p>

                  <h2 className="mt-1 text-2xl font-semibold">
                    {getReportLabel(
                      selectedType
                    )}
                  </h2>

                  <p className="mt-1 text-sm opacity-80">
                    Current{" "}
                    {selectedType ===
                    "WEEKLY"
                      ? "Week"
                      : selectedType ===
                        "YEARLY"
                      ? "Year"
                      : "Month"}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs opacity-70">
                    Generated on
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    {selectedReport?.created_at ||
                      "Not generated yet"}
                  </p>
                </div>

              </div>

              {/* METRICS */}

              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">

                <div className="rounded-lg bg-blue-700/60 p-4">
                  <p className="text-xs opacity-75">
                    Returns
                  </p>

                  <p
                    className={`mt-1 text-lg font-semibold ${
                      returnPercentage >= 0
                        ? "text-white"
                        : "text-red-200"
                    }`}
                  >
                    {returnPercentage >= 0
                      ? "+"
                      : ""}
                    {formatPercentage(
                      returnPercentage
                    )}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-700/60 p-4">
                  <p className="text-xs opacity-75">
                    Investment
                  </p>

                  <p className="mt-1 text-lg font-semibold">
                    {formatCurrency(
                      totalInvestment
                    )}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-700/60 p-4">
                  <p className="text-xs opacity-75">
                    Current Value
                  </p>

                  <p className="mt-1 text-lg font-semibold">
                    {formatCurrency(
                      currentValue
                    )}
                  </p>
                </div>

                <div className="rounded-lg bg-blue-700/60 p-4">
                  <p className="text-xs opacity-75">
                    Profit / Loss
                  </p>

                  <p
                    className={`mt-1 text-lg font-semibold ${
                      isProfit
                        ? "text-green-200"
                        : "text-red-200"
                    }`}
                  >
                    {isProfit ? "+" : ""}
                    {formatCurrency(
                      profitLoss
                    )}
                  </p>
                </div>

              </div>
            </div>

            {/* PORTFOLIO VALUE */}

            <div className="p-6">

              <div className="flex items-center gap-2">
                <TrendingUp
                  size={18}
                  className="text-blue-600"
                />

                <h3 className="font-semibold text-slate-900">
                  Portfolio Value
                </h3>
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-6">

                <div className="flex items-end justify-between">

                  <div>
                    <p className="text-xs text-slate-400">
                      Current Portfolio Value
                    </p>

                    <p className="mt-1 text-2xl font-semibold text-slate-900">
                      {formatCurrency(
                        currentValue
                      )}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-400">
                      Overall Return
                    </p>

                    <p
                      className={`mt-1 text-lg font-semibold ${
                        isProfit
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {returnPercentage >= 0
                        ? "+"
                        : ""}
                      {formatPercentage(
                        returnPercentage
                      )}
                    </p>
                  </div>

                </div>

                {/* VISUAL */}

                <div className="mt-6">

                  <div className="relative h-24 overflow-hidden rounded-md bg-white">

                    <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-slate-200" />
                    <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200" />
                    <div className="absolute inset-x-0 top-3/4 border-t border-dashed border-slate-200" />

                    <div
                      className="absolute bottom-5 left-5 h-1 rounded-full bg-blue-600 transition-all"
                      style={{
                        width:
                          currentValue > 0
                            ? "88%"
                            : "0%",
                      }}
                    />

                    {currentValue > 0 && (
                      <div
                        className="absolute bottom-[14px] h-3 w-3 rounded-full border-2 border-white bg-blue-600 shadow"
                        style={{
                          left:
                            "calc(88% - 6px)",
                        }}
                      />
                    )}

                  </div>

                  <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                    <span>Investment</span>
                    <span>Current Value</span>
                  </div>

                </div>

              </div>
            </div>

            {/* SECTOR ALLOCATION */}

            <div className="border-t border-slate-100 p-6">

              <div className="flex items-center gap-2">
                <BarChart3
                  size={18}
                  className="text-blue-600"
                />

                <h3 className="font-semibold text-slate-900">
                  Sector Allocation
                </h3>
              </div>

              <div className="mt-5">

                {analytics?.sector_allocation &&
                analytics.sector_allocation
                  .length > 0 ? (

                  <div className="space-y-4">

                    {analytics.sector_allocation.map(
                      (sector) => (
                        <div
                          key={sector.name}
                        >

                          <div className="mb-1.5 flex items-center justify-between">

                            <span className="text-sm font-medium text-slate-700">
                              {sector.name}
                            </span>

                            <span className="text-sm font-semibold text-slate-800">
                              {Number(
                                sector.value || 0
                              ).toFixed(1)}
                              %
                            </span>

                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">

                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{
                                width: `${Math.min(
                                  Math.max(
                                    Number(
                                      sector.value ||
                                        0
                                    ),
                                    0
                                  ),
                                  100
                                )}%`,
                              }}
                            />

                          </div>

                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatCurrency(
                              sector.amount
                            )}
                          </p>

                        </div>
                      )
                    )}

                  </div>

                ) : (

                  <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center">
                    <p className="text-sm text-slate-400">
                      No sector data available.
                    </p>
                  </div>

                )}

              </div>
            </div>

          </div>

          {/* GENERATE */}

          <div className="mt-5 flex justify-end">

            <button
              onClick={() =>
                generateReport(
                  selectedType
                )
              }
              disabled={creating}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileText size={17} />

              {creating
                ? "Generating..."
                : `Generate ${getReportShortLabel(
                    selectedType
                  )} Report`}
            </button>

          </div>

          {/* TOP PERFORMERS */}

          <div className="mt-5 rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-4">

              <h3 className="font-semibold text-slate-900">
                Top Performers
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Based on current portfolio holdings
              </p>

            </div>

            <div className="p-5">

              {analytics?.top_performers &&
              analytics.top_performers
                .length > 0 ? (

                <div className="space-y-1">

                  {analytics.top_performers.map(
                    (stock) => (
                      <div
                        key={stock.symbol}
                        className="flex items-center justify-between border-b border-slate-100 py-4 last:border-0"
                      >

                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {stock.symbol}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-400">
                            {stock.company}
                          </p>

                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {stock.sector}
                          </p>
                        </div>

                        <div className="text-right">

                          <p
                            className={`text-sm font-semibold ${
                              stock.profit_loss >=
                              0
                                ? "text-green-600"
                                : "text-red-600"
                            }`}
                          >
                            {stock.profit_loss >=
                            0
                              ? "+"
                              : ""}
                            {formatCurrency(
                              stock.profit_loss
                            )}
                          </p>

                          <p
                            className={`mt-1 text-xs ${
                              stock.percentage >=
                              0
                                ? "text-green-500"
                                : "text-red-500"
                            }`}
                          >
                            {stock.percentage >=
                            0
                              ? "+"
                              : ""}
                            {Number(
                              stock.percentage || 0
                            ).toFixed(2)}
                            %
                          </p>

                        </div>

                      </div>
                    )
                  )}

                </div>

              ) : (

                <div className="py-8 text-center">
                  <p className="text-sm text-slate-400">
                    No holdings available.
                  </p>
                </div>

              )}

            </div>
          </div>

        </div>

        {/* =================================================
            RIGHT COLUMN
        ================================================= */}

        <div className="space-y-5">

          {/* REPORT HISTORY */}

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">

              <div>
                <h3 className="font-semibold text-slate-900">
                  Report History
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {reports.length} report
                  {reports.length === 1
                    ? ""
                    : "s"} generated
                </p>
              </div>

              <button
                onClick={loadEverything}
                className="text-slate-400 transition hover:text-blue-600"
                title="Refresh"
              >
                <RefreshCw size={16} />
              </button>

            </div>

            <div className="p-5">

              {loading ? (

                <div className="py-8 text-center">

                  <RefreshCw
                    size={22}
                    className="mx-auto animate-spin text-blue-600"
                  />

                  <p className="mt-3 text-sm text-slate-400">
                    Loading reports...
                  </p>

                </div>

              ) : reports.length === 0 ? (

                <div className="py-8 text-center">

                  <FileText
                    size={30}
                    className="mx-auto text-slate-300"
                  />

                  <p className="mt-3 text-sm text-slate-500">
                    No reports available.
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Generate your first report.
                  </p>

                </div>

              ) : (

                <div className="space-y-3">

                  {reports.map((report) => (
                    <button
                      key={report.id}
                      onClick={() =>
                        setSelectedType(
                          report.report_type as ReportType
                        )
                      }
                      className={`w-full rounded-lg border p-4 text-left transition ${
                        report.report_type ===
                        selectedType
                          ? "border-blue-300 bg-blue-50/40"
                          : "border-slate-200 hover:border-blue-200 hover:bg-slate-50"
                      }`}
                    >

                      <div className="flex items-center justify-between">

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            report.report_type ===
                            "WEEKLY"
                              ? "bg-blue-50 text-blue-600"
                              : report.report_type ===
                                "MONTHLY"
                              ? "bg-purple-50 text-purple-600"
                              : "bg-green-50 text-green-600"
                          }`}
                        >
                          {getReportLabel(
                            report.report_type
                          )}
                        </span>

                        <span className="text-[11px] text-slate-400">
                          {report.created_at}
                        </span>

                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3">

                        <div>
                          <p className="text-[11px] text-slate-400">
                            Investment
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatCurrency(
                              report.total_investment
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] text-slate-400">
                            Current Value
                          </p>

                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatCurrency(
                              report.current_value
                            )}
                          </p>
                        </div>

                      </div>

                      <div className="mt-3 flex items-center justify-between">

                        <span className="text-xs text-slate-400">
                          Profit / Loss
                        </span>

                        <span
                          className={`text-sm font-semibold ${
                            report.profit_loss >=
                            0
                              ? "text-green-600"
                              : "text-red-600"
                          }`}
                        >
                          {report.profit_loss >=
                          0
                            ? "+"
                            : ""}
                          {formatCurrency(
                            report.profit_loss
                          )}
                        </span>

                      </div>

                    </button>
                  ))}

                </div>

              )}

            </div>
          </div>

          {/* PORTFOLIO SUMMARY */}

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="font-semibold text-slate-900">
                Portfolio Summary
              </h3>
            </div>

            <div className="p-5">

              <div className="flex items-center justify-between border-b border-slate-100 py-3">
                <span className="text-sm text-slate-500">
                  Holdings
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {analytics?.holdings_count ??
                    0}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 py-3">
                <span className="text-sm text-slate-500">
                  Sectors
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {analytics?.sector_count ??
                    0}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 py-3">
                <span className="text-sm text-slate-500">
                  Investment
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {formatCurrency(
                    totalInvestment
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 py-3">
                <span className="text-sm text-slate-500">
                  Current Value
                </span>

                <span className="text-sm font-semibold text-slate-800">
                  {formatCurrency(
                    currentValue
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between py-3">

                <span className="text-sm text-slate-500">
                  Return
                </span>

                <span
                  className={`text-sm font-semibold ${
                    returnPercentage >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {returnPercentage >= 0
                    ? "+"
                    : ""}
                  {formatPercentage(
                    returnPercentage
                  )}
                </span>

              </div>

            </div>
          </div>

          {/* RISK ASSESSMENT */}

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="border-b border-slate-100 px-5 py-4">

              <h3 className="font-semibold text-slate-900">
                Risk Assessment
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Calculated from current holdings
              </p>

            </div>

            <div className="p-5">

              {[
                [
                  "Concentration Risk",
                  analytics?.risk_assessment
                    ?.concentration_risk,
                ],
                [
                  "Sector Risk",
                  analytics?.risk_assessment
                    ?.sector_risk,
                ],
                [
                  "Diversification Risk",
                  analytics?.risk_assessment
                    ?.diversification_risk,
                ],
                [
                  "Market Risk",
                  analytics?.risk_assessment
                    ?.market_risk,
                ],
                [
                  "Liquidity Risk",
                  analytics?.risk_assessment
                    ?.liquidity_risk,
                ],
              ].map(([label, value], index) => (
                <div
                  key={String(label)}
                  className={`flex items-center justify-between py-3 ${
                    index < 4
                      ? "border-b border-slate-100"
                      : ""
                  }`}
                >

                  <span className="text-sm text-slate-600">
                    {label}
                  </span>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${getRiskClass(
                      String(value || "")
                    )}`}
                  >
                    {String(value || "—")}
                  </span>

                </div>
              ))}

            </div>
          </div>

          {/* DOWNLOAD OPTIONS */}

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">

            <div className="px-5 pt-5">
              <h3 className="font-semibold text-slate-900">
                Download Options
              </h3>
            </div>

            <div className="space-y-3 p-5">

              {/* PDF */}

              <button
                onClick={downloadPDF}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50"
              >

                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Download size={17} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-800">
                    PDF Report
                  </p>

                  <p className="text-xs text-slate-400">
                    Download the current report as PDF
                  </p>
                </div>

              </button>

              {/* CSV */}

              <button
                onClick={exportCSV}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-green-200 hover:bg-green-50"
              >

                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-50 text-green-600">
                  <Download size={17} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-800">
                    CSV Data
                  </p>

                  <p className="text-xs text-slate-400">
                    Raw report data for Excel
                  </p>
                </div>

              </button>

              {/* PRINT */}

              <button
                onClick={printReport}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-4 text-left transition hover:border-purple-200 hover:bg-purple-50"
              >

                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                  <Printer size={17} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Print View
                  </p>

                  <p className="text-xs text-slate-400">
                    Print the current report
                  </p>
                </div>

              </button>

            </div>
          </div>

          {/* STATUS */}

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">

            <div className="flex gap-3">

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                <ShieldCheck size={18} />
              </div>

              <div>

                <p className="text-sm font-semibold text-slate-800">
                  Report Status
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Reports are calculated using
                  your current InvestmentOS
                  portfolio holdings and market
                  prices.
                </p>

              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}