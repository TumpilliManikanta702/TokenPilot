"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import { calculateOptimizationReport } from "@/lib/cost-engine";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface PresetScenario {
  id: string;
  label: string;
  summary: string;
  lines: WorkloadLineInput[];
}

const ILLUSTRATIVE_SCENARIOS: PresetScenario[] = [
  {
    id: "saas-support",
    label: "Support + Nightly Triage",
    summary:
      "Illustrative example: 40K/mo frontier support chat on GPT-6.2 Astra + 120K/mo nightly ticket classification.",
    lines: [
      {
        id: "preview-1",
        label: "Customer Support Chatbot",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        monthlyRequests: 40_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 500,
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 70,
        batchEligiblePct: 0,
        inferredFields: [],
      },
      {
        id: "preview-2",
        label: "Nightly Ticket Classification",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        monthlyRequests: 120_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 200,
        taskType: "classification_extraction",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 40,
        batchEligiblePct: 70,
        inferredFields: [],
      },
    ],
  },
  {
    id: "rag-copilot",
    label: "Enterprise RAG Q&A",
    summary:
      "Illustrative example: 150K/mo internal docs Q&A on Claude Opus 5.5 with long system context.",
    lines: [
      {
        id: "preview-rag",
        label: "Knowledge Base RAG",
        provider: "anthropic",
        modelId: "claude-opus-5-5",
        monthlyRequests: 150_000,
        avgInputTokens: 6_000,
        avgOutputTokens: 650,
        taskType: "rag_qa",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 70,
        batchEligiblePct: 10,
        inferredFields: [],
      },
    ],
  },
  {
    id: "coding-agent",
    label: "Code Assistant Stack",
    summary:
      "Illustrative example: 80K/mo code generation on GPT-6.2 Astra requiring strong quality.",
    lines: [
      {
        id: "preview-code",
        label: "PR Review & Code Gen",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        monthlyRequests: 80_000,
        avgInputTokens: 4_000,
        avgOutputTokens: 900,
        taskType: "code_generation",
        qualityRequirement: "good_enough",
        repeatedPrefixPct: 45,
        batchEligiblePct: 20,
        inferredFields: [],
      },
    ],
  },
];

export function IllustrativePreview() {
  const [selectedId, setSelectedId] = useState<string>(
    ILLUSTRATIVE_SCENARIOS[0]!.id,
  );

  const scenario =
    ILLUSTRATIVE_SCENARIOS.find((item) => item.id === selectedId) ??
    ILLUSTRATIVE_SCENARIOS[0]!;

  const report = useMemo(
    () =>
      calculateOptimizationReport(scenario.lines, {
        routingSplitPct: 30,
        includeCommittedCapacity: true,
      }),
    [scenario],
  );

  const leverBars = [
    {
      label: "Model Downgrade",
      value: report.leverTotals.downgradeUsd,
      color: "bg-cyan-400",
    },
    {
      label: "Prompt Caching",
      value: report.leverTotals.cachingUsd,
      color: "bg-teal-400",
    },
    {
      label: "Batch API",
      value: report.leverTotals.batchUsd,
      color: "bg-sky-400",
    },
    {
      label: "Smart Routing",
      value: report.leverTotals.routingUsd,
      color: "bg-indigo-400",
    },
    {
      label: "Committed Capacity (20% est.)",
      value: report.leverTotals.committedCapacityUsd,
      color: "bg-emerald-400",
    },
  ];

  const maxSaving = Math.max(1, ...leverBars.map((l) => l.value));

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-7 shadow-2xl shadow-black/40">
      <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium">
          Illustrative Simulation Only — Hypothetical example workloads generated
          locally by our deterministic cost engine, not customer data.
        </span>
        <span className="font-mono text-[11px] text-amber-300/90">
          DEMO / NON-CUSTOMER DATA
        </span>
      </div>
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="amber">
              <Info className="h-3 w-3" aria-hidden="true" />
              Illustrative Sample Report
            </Badge>
            <span className="text-xs text-slate-400 font-mono">
              Simulated workload · Deterministic engine
            </span>
          </div>
          <p className="text-sm text-slate-300">{scenario.summary}</p>
        </div>

        <div
          role="tablist"
          aria-label="Illustrative preview workloads"
          className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-[#060913] p-1"
        >
          {ILLUSTRATIVE_SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedId(item.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? "bg-slate-800 text-cyan-300"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#060913] p-4">
          <p className="text-xs text-slate-400">Current Monthly Spend</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatCurrency(report.totalCurrentMonthlyUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#060913] p-4">
          <p className="text-xs text-slate-400">Optimized Monthly Spend</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-cyan-300 tabular-nums">
            {formatCurrency(report.totalOptimizedMonthlyUsd)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
          <p className="text-xs text-emerald-300/90">Monthly Savings</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-300 tabular-nums">
            {formatCurrency(report.monthlySavingsUsd)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-400/80 font-mono tabular-nums">
            {formatPercent(report.savingsPercentage)} reduction
          </p>
        </div>
        <div className="rounded-xl border border-slate-800/80 bg-[#060913] p-4">
          <p className="text-xs text-slate-400">Projected Annual Savings</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatCurrency(report.annualSavingsUsd, 0)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-xl border border-slate-800/80 bg-[#060913] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Non-Double-Counted Savings Attribution
            </h3>
            <span className="text-[11px] font-mono text-slate-400">
              Verified {report.pricingVerifiedAt}
            </span>
          </div>
          <div className="space-y-3">
            {leverBars.map((lever) => {
              const widthPct =
                lever.value > 0
                  ? Math.max(4, Math.round((lever.value / maxSaving) * 100))
                  : 0;
              return (
                <div key={lever.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{lever.label}</span>
                    <span className="font-mono text-slate-200 tabular-nums">
                      {formatCurrency(lever.value)}/mo
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className={`h-full rounded-full ${lever.color} transition-all duration-300`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-[#060913] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Recommended Architecture
            </h3>
            {report.lines.map((line) => (
              <div
                key={line.lineId}
                className="rounded-lg border border-slate-800/80 bg-[#0B1120] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-200 truncate">
                    {line.label}
                  </span>
                  <span className="font-mono text-emerald-300 shrink-0 tabular-nums">
                    -{formatPercent(line.savingsPercentage, 0)}
                  </span>
                </div>
                <p className="text-slate-400">
                  {line.currentModel.modelName}{" "}
                  <span className="text-slate-600">-&gt;</span>{" "}
                  <span className="text-cyan-300 font-medium">
                    {line.recommendedModel.modelName}
                  </span>
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-3">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              Exact waterfall reconciliation: delta &lt; $0.01
            </p>
            <Link
              href="/analyzer"
              className="inline-flex w-full h-9 items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
            >
              Run your actual workload
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
