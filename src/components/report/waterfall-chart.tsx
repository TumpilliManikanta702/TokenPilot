"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WaterfallStep } from "@/lib/cost-engine/types";
import { formatCurrency } from "@/lib/utils";

interface WaterfallChartProps {
  steps: WaterfallStep[];
}

interface ChartDatum {
  axisLabel: string;
  fullName: string;
  base: number;
  barValue: number;
  displayAmount: number;
  deltaUsd: number;
  description: string;
  color: string;
}

const emptySubscribe = () => () => {};

const SHORT_AXIS_LABELS: Record<WaterfallStep["key"], string> = {
  baseline: "Base",
  downgrade: "Model",
  caching: "Cache",
  batch: "Batch",
  routing: "Route",
  committed_capacity: "Cap",
  optimized: "Final",
};

function buildWaterfallSeries(steps: WaterfallStep[]): ChartDatum[] {
  let running = 0;
  return steps.map((step) => {
    const axisLabel = SHORT_AXIS_LABELS[step.key];
    if (step.key === "baseline") {
      running = step.amountUsd;
      return {
        axisLabel,
        fullName: step.label,
        base: 0,
        barValue: step.amountUsd,
        displayAmount: step.amountUsd,
        deltaUsd: 0,
        description: step.description,
        color: "#64748b",
      };
    }

    if (step.key === "optimized") {
      return {
        axisLabel,
        fullName: step.label,
        base: 0,
        barValue: step.amountUsd,
        displayAmount: step.amountUsd,
        deltaUsd: 0,
        description: step.description,
        color: "#22d3ee",
      };
    }

    const saving = Math.max(0, Math.abs(step.deltaUsd));
    const nextRunning = Math.max(0, running - saving);
    const datum: ChartDatum = {
      axisLabel,
      fullName: step.label,
      base: nextRunning,
      barValue: saving,
      displayAmount: saving,
      deltaUsd: step.deltaUsd,
      description: step.description,
      color: step.key === "committed_capacity" ? "#10b981" : "#14b8a6",
    };
    running = nextRunning;
    return datum;
  });
}

export function WaterfallChart({ steps }: WaterfallChartProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const data = buildWaterfallSeries(steps);

  if (!mounted) {
    return (
      <div className="h-80 w-full rounded-xl border border-slate-800/80 bg-[#060913] animate-pulse" />
    );
  }

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 12, right: 12, left: 0, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(148, 163, 184, 0.12)"
            vertical={false}
          />
          <XAxis
            dataKey="axisLabel"
            interval={0}
            tick={{ fill: "#94a3b8", fontSize: 10 }}
            axisLine={{ stroke: "rgba(148, 163, 184, 0.2)" }}
            tickLine={false}
          />
          <YAxis
            width={48}
            tick={{ fill: "#94a3b8", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(val: number) =>
              val >= 1000 ? `$${(val / 1000).toFixed(1)}k` : `$${val}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.06)" }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const entry = payload.find((p) => p.dataKey === "barValue")
                ?.payload as ChartDatum | undefined;
              if (!entry) return null;
              return (
                <div className="max-w-xs rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-xs shadow-xl">
                  <p className="font-semibold text-slate-100">{entry.fullName}</p>
                  <p className="mt-1 font-mono text-cyan-300 tabular-nums">
                    {entry.deltaUsd < 0
                      ? `Saves ${formatCurrency(entry.displayAmount)}/mo`
                      : `Total ${formatCurrency(entry.displayAmount)}/mo`}
                  </p>
                  <p className="mt-1 text-slate-400 leading-relaxed">
                    {entry.description}
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="base"
            stackId="waterfall"
            fill="transparent"
            isAnimationActive={false}
          />
          <Bar dataKey="barValue" stackId="waterfall" radius={[4, 4, 0, 0]}>
            {data.map((entry) => (
              <Cell key={entry.fullName} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
