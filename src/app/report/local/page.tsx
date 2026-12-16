"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import type { OptimizationReportResult } from "@/lib/cost-engine/types";
import { ReportView } from "@/components/report/report-view";

const EPHEMERAL_REPORT_KEY = "tokenpilot:ephemeral-report";

interface StoredEphemeralReport {
  warning: string;
  result: OptimizationReportResult;
  createdAt: string;
}

const emptySubscribe = () => () => {};

function readEphemeralSnapshot(): string | null {
  try {
    return window.sessionStorage.getItem(EPHEMERAL_REPORT_KEY);
  } catch {
    return null;
  }
}

export default function LocalPreviewReportPage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const rawStored = useSyncExternalStore(
    emptySubscribe,
    readEphemeralSnapshot,
    () => null,
  );

  if (!isClient) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-48 rounded-2xl border border-slate-800 bg-[#0B1120] animate-pulse" />
      </div>
    );
  }

  let data: StoredEphemeralReport | null = null;
  if (rawStored) {
    try {
      data = JSON.parse(rawStored) as StoredEphemeralReport;
    } catch {
      data = null;
    }
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-slate-100">
          No active local report found
        </h1>
        <p className="text-sm text-slate-400">
          Run your workload through the analyzer to generate an optimization report.
        </p>
        <Link
          href="/analyzer"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-cyan-400 px-5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Go to Workload Analyzer
        </Link>
      </div>
    );
  }

  return (
    <ReportView
      createdAt={data.createdAt}
      report={data.result}
      ephemeralWarning={data.warning}
    />
  );
}
