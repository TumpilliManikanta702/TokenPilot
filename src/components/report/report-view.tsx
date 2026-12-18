"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  ShieldCheck,
} from "lucide-react";
import type { OptimizationReportResult } from "@/lib/cost-engine/types";
import {
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/registry";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WaterfallChart } from "./waterfall-chart";
import { LeadCaptureCard } from "./lead-capture-card";

interface ReportViewProps {
  publicId?: string;
  createdAt?: string;
  report: OptimizationReportResult;
  ephemeralWarning?: string;
}

export function ReportView({
  publicId,
  createdAt,
  report,
  ephemeralWarning,
}: ReportViewProps) {
  const [copied, setCopied] = useState(false);
  const [manualCopyUrl, setManualCopyUrl] = useState<string | null>(null);

  function copyViaTextarea(text: string): boolean {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.focus();
    helper.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(helper);
    return ok;
  }

  async function handleCopyShareUrl() {
    if (!publicId || typeof window === "undefined") return;
    const url = window.location.href;
    let success = false;

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(url);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success) {
      try {
        success = copyViaTextarea(url);
      } catch {
        success = false;
      }
    }

    if (success) {
      setManualCopyUrl(null);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
      setManualCopyUrl(url);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">LLM Cost Optimization Report</Badge>
            <span className="font-mono text-xs text-slate-400">
              Pricing verified {report.pricingVerifiedAt}
            </span>
            {createdAt && (
              <span className="font-mono text-xs text-slate-400">
                · Generated {createdAt.slice(0, 10)}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Financial Intelligence &amp; Savings Waterfall
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/analyzer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700/80 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800/70"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit workloads
          </Link>

          {publicId && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyShareUrl}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Link copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy share link
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {manualCopyUrl && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0B1120] px-4 py-3 text-xs text-slate-300"
        >
          <span className="shrink-0 font-medium text-cyan-300">Share URL:</span>
          <input
            type="text"
            readOnly
            aria-label="Shareable report URL"
            value={manualCopyUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-md border border-slate-700 bg-[#060913] px-2.5 py-1.5 font-mono text-xs text-slate-100"
          />
        </div>
      )}

      {ephemeralWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">Ephemeral Preview Mode</p>
            <p className="text-xs text-amber-200/85 mt-0.5">{ephemeralWarning}</p>
          </div>
        </div>
      )}

      {/* Headline Metrics */}
      <section
        aria-label="Headline financial metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5">
          <p className="text-xs text-slate-400">Current Monthly Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatCurrency(report.totalCurrentMonthlyUsd)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5">
          <p className="text-xs text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
            {formatCurrency(report.totalOptimizedMonthlyUsd)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5">
          <p className="text-xs text-emerald-300">Monthly Savings</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
            {formatCurrency(report.monthlySavingsUsd)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5">
          <p className="text-xs text-slate-400">Annual Savings</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatCurrency(report.annualSavingsUsd, 0)}
          </p>
        </div>

        <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.04] p-5">
          <p className="text-xs text-cyan-200">Savings Percentage</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
            {formatPercent(report.savingsPercentage)}
          </p>
        </div>
      </section>

      {/* Waterfall Visualization + Lever Summary */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Optimization Waterfall
              </h2>
              <p className="text-xs text-slate-400">
                Sequential non-double-counted savings from baseline to optimized spend.
              </p>
            </div>
            <span className="font-mono text-xs text-emerald-300">
              Reconciliation diff: ${report.reconciliationDiffUsd.toFixed(4)}
            </span>
          </div>

          <WaterfallChart steps={report.waterfall} />
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-100">
              Lever Contributions
            </h2>
            <dl className="space-y-2.5 text-sm">
              {[
                { label: "Baseline Spend", value: report.totalCurrentMonthlyUsd, muted: true },
                { label: "Model Downgrade", value: -report.leverTotals.downgradeUsd },
                { label: "Prompt Caching", value: -report.leverTotals.cachingUsd },
                { label: "Batch Processing", value: -report.leverTotals.batchUsd },
                { label: "Intelligent Routing", value: -report.leverTotals.routingUsd },
                {
                  label: "Committed Capacity (20% est.)",
                  value: -report.leverTotals.committedCapacityUsd,
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between border-b border-slate-800/70 pb-2"
                >
                  <dt className="text-slate-400 text-xs">{row.label}</dt>
                  <dd
                    className={`font-mono text-xs tabular-nums ${
                      row.muted
                        ? "text-slate-200"
                        : row.value < -0.001
                          ? "text-emerald-300"
                          : "text-slate-400"
                    }`}
                  >
                    {row.value < -0.001
                      ? `-${formatCurrency(Math.abs(row.value))}`
                      : formatCurrency(Math.abs(row.value))}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-4 py-3">
            <span className="text-xs font-semibold text-cyan-200">
              Final Optimized Monthly
            </span>
            <span className="font-mono text-base font-semibold text-cyan-300 tabular-nums">
              {formatCurrency(report.totalOptimizedMonthlyUsd)}
            </span>
          </div>
        </div>
      </section>

      {/* Per-Workload Breakdown */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold text-slate-100">
          Per-Workload Analysis &amp; Top-Three Comparisons
        </h2>

        {report.lines.map((line, index) => (
          <div
            key={line.lineId}
            className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-6 space-y-6"
          >
            {/* Workload Header */}
            <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-cyan-300">
                    LINE #{index + 1}
                  </span>
                  <h3 className="text-lg font-semibold text-slate-100">
                    {line.label}
                  </h3>
                  <Badge variant="slate">
                    {TASK_TYPE_LABELS[line.input.taskType]}
                  </Badge>
                  <Badge variant="slate">
                    {QUALITY_REQUIREMENT_LABELS[line.input.qualityRequirement]}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 font-mono">
                  {line.input.monthlyRequests.toLocaleString("en-US")} req/mo ·{" "}
                  {line.input.avgInputTokens.toLocaleString("en-US")} in /{" "}
                  {line.input.avgOutputTokens.toLocaleString("en-US")} out tokens ·{" "}
                  {line.input.repeatedPrefixPct}% prefix ·{" "}
                  {line.input.batchEligiblePct}% batch
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 rounded-xl border border-slate-800/80 bg-[#060913] px-4 py-3 text-left sm:text-right">
                <div>
                  <p className="text-[11px] text-slate-400">Current</p>
                  <p className="font-mono text-sm font-semibold text-slate-200 tabular-nums">
                    {formatCurrency(line.currentMonthlyCostUsd)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Optimized</p>
                  <p className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                    {formatCurrency(line.finalOptimizedCostUsd)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-emerald-300">Savings</p>
                  <p className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                    {formatCurrency(line.totalMonthlySavingsUsd)} (
                    {formatPercent(line.savingsPercentage, 0)})
                  </p>
                </div>
              </div>
            </div>

            {/* Recommendation & Trade-off */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800/80 bg-[#060913] p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Recommendation: {line.currentModel.modelName} ({line.currentModel.apiModelId}) -&gt;{" "}
                  {line.recommendedModel.modelName} ({line.recommendedModel.apiModelId})
                </p>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {line.downgradeReason}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  <strong className="text-slate-300">Quality trade-off:</strong>{" "}
                  {line.qualityTradeOff}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-[#060913] p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                <p className="font-semibold uppercase tracking-wider text-slate-300">
                  Optimization Explanations
                </p>
                <p>
                  <strong className="text-slate-200">Caching:</strong>{" "}
                  {line.caching.explanation}
                </p>
                <p>
                  <strong className="text-slate-200">Batch:</strong>{" "}
                  {line.batch.explanation}
                </p>
                <p>
                  <strong className="text-slate-200">Routing:</strong>{" "}
                  {line.routing.explanation}
                </p>
              </div>
            </div>

            {/* Top-Three Eligible Alternatives */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Top {line.topAlternatives.length} Quality-Eligible Models for{" "}
                {TASK_TYPE_LABELS[line.input.taskType]}
              </h4>
              <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#060913]">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-slate-800/80 text-slate-400 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Model</th>
                      <th className="px-4 py-2.5 font-medium">Task Tier</th>
                      <th className="px-4 py-2.5 font-medium">In / Out ($/1M)</th>
                      <th className="px-4 py-2.5 font-medium">Est. Monthly</th>
                      <th className="px-4 py-2.5 font-medium">Why It Qualifies &amp; Trade-off</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {line.topAlternatives.map((alt) => (
                      <tr key={alt.modelId} className="align-top">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-slate-100">
                              {alt.modelName}
                            </span>
                            {alt.isRecommended && (
                              <Badge variant="cyan" className="text-[10px]">
                                Recommended
                              </Badge>
                            )}
                            {alt.isCurrent && (
                              <Badge variant="slate" className="text-[10px]">
                                Current
                              </Badge>
                            )}
                          </div>
                          <div className="text-slate-400 font-mono text-[11px]">
                            {alt.providerName} · {alt.modelId}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300">
                          {alt.capabilityTier.replace("_", " ")}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                          ${alt.inputPerMillionUsd.toFixed(2)} / $
                          {alt.outputPerMillionUsd.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-100 tabular-nums">
                          {formatCurrency(alt.estimatedMonthlyCostUsd)}
                        </td>
                        <td className="px-4 py-3 text-slate-400 space-y-1 max-w-md">
                          <p className="text-slate-300">{alt.qualificationReason}</p>
                          <p>{alt.tradeOff}</p>
                          <a
                            href={alt.officialPricingUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                          >
                            Pricing source
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Post-Report Conditional Lead Capture / Alert CTA */}
      <LeadCaptureCard
        publicReportId={publicId}
        monthlySavingsUsd={report.monthlySavingsUsd}
        totalCurrentMonthlyUsd={report.totalCurrentMonthlyUsd}
      />

      {/* Trust, Assumptions & Limitations */}
      <section className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            Assumptions, Evidence &amp; Limitations
          </div>
          <span className="flex items-center gap-1.5 text-xs text-slate-400">
            <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            Public report excludes email &amp; company PII
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2 text-xs text-slate-400 leading-relaxed">
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-200 uppercase tracking-wider">
              Modeling Assumptions
            </h3>
            <ul className="space-y-1.5">
              {report.assumptions.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-200 uppercase tracking-wider">
              Limitations &amp; Methodology Notice
            </h3>
            <ul className="list-disc pl-4 space-y-1.5">
              {report.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-800/80 pt-4">
          <p className="text-xs text-slate-400">
            Pricing sources referenced (verified {report.pricingVerifiedAt}):{" "}
            {report.pricingReferences.map((ref, i) => (
              <span key={`${ref.providerName}-${ref.modelName}`}>
                {i > 0 && " · "}
                <a
                  href={ref.officialPricingUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-cyan-300/90 hover:underline"
                >
                  {ref.modelName}
                </a>
              </span>
            ))}
          </p>
        </div>
      </section>
    </div>
  );
}
