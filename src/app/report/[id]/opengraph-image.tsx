import { ImageResponse } from "next/og";
import { getPublicReportById } from "@/lib/db/reports";
import { formatCurrency, formatPercent } from "@/lib/utils";

export const runtime = "nodejs";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getPublicReportById(id);

  const currentSpend = record
    ? formatCurrency(record.result.totalCurrentMonthlyUsd)
    : "$0.00";
  const optimizedSpend = record
    ? formatCurrency(record.result.totalOptimizedMonthlyUsd)
    : "$0.00";
  const monthlySavings = record
    ? formatCurrency(record.result.monthlySavingsUsd)
    : "LLM Cost Report";
  const annualSavings = record
    ? formatCurrency(record.result.annualSavingsUsd, 0)
    : "$0";
  const savingsPct = record
    ? formatPercent(record.result.savingsPercentage)
    : "0%";
  const lineCount = record ? record.result.lines.length : 0;
  const modelSummary = record
    ? Array.from(
        new Set(record.result.lines.map((l) => l.recommendedModel.modelName)),
      )
        .slice(0, 3)
        .join(" / ")
    : "Deterministic Multi-Provider Optimization";

  const badgeText = `${lineCount} Workload${lineCount === 1 ? "" : "s"} - Deterministic Audit`;
  const headlineSavings = record ? `${monthlySavings}/mo` : "TokenPilot Audit";
  const pctBadge = `(${savingsPct} reduction)`;
  const stackLine = `Recommended stack: ${modelSummary}`;
  const annualText = `${annualSavings}/yr`;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#060913",
          color: "#f1f5f9",
          padding: "56px 64px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "rgba(34, 211, 238, 0.14)",
                borderWidth: "1px",
                borderStyle: "solid",
                borderColor: "rgba(34, 211, 238, 0.45)",
                color: "#22d3ee",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "18px",
              }}
            >
              TP
            </div>
            <div style={{ display: "flex", fontSize: "26px", fontWeight: 700 }}>
              TokenPilot
            </div>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "18px",
              color: "#22d3ee",
              backgroundColor: "rgba(34, 211, 238, 0.1)",
              borderWidth: "1px",
              borderStyle: "solid",
              borderColor: "rgba(34, 211, 238, 0.3)",
              padding: "8px 18px",
              borderRadius: "999px",
            }}
          >
            {badgeText}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "flex", fontSize: "22px", color: "#94a3b8" }}>
            Projected Monthly LLM Savings
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: "24px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "76px",
                fontWeight: 800,
                color: "#10b981",
              }}
            >
              {headlineSavings}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "34px",
                fontWeight: 600,
                color: "#22d3ee",
              }}
            >
              {pctBadge}
            </div>
          </div>
          <div style={{ display: "flex", fontSize: "22px", color: "#cbd5e1" }}>
            {stackLine}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTopWidth: "1px",
            borderTopStyle: "solid",
            borderTopColor: "rgba(148, 163, 184, 0.2)",
            paddingTop: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#0b1120",
              padding: "18px 22px",
              borderRadius: "12px",
            }}
          >
            <div style={{ display: "flex", fontSize: "16px", color: "#94a3b8" }}>
              Current Monthly
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 700,
                marginTop: "4px",
              }}
            >
              {currentSpend}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#0b1120",
              padding: "18px 22px",
              borderRadius: "12px",
            }}
          >
            <div style={{ display: "flex", fontSize: "16px", color: "#94a3b8" }}>
              Optimized Monthly
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 700,
                color: "#22d3ee",
                marginTop: "4px",
              }}
            >
              {optimizedSpend}
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              backgroundColor: "#0b1120",
              padding: "18px 22px",
              borderRadius: "12px",
            }}
          >
            <div style={{ display: "flex", fontSize: "16px", color: "#94a3b8" }}>
              Annual Impact
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "30px",
                fontWeight: 700,
                color: "#10b981",
                marginTop: "4px",
              }}
            >
              {annualText}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
