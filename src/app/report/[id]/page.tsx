import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicReportById } from "@/lib/db/reports";
import { isDatabaseConfigured } from "@/lib/env";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { ReportView } from "@/components/report/report-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicReportById(id);

  if (!record) {
    return {
      title: "Optimization Report Not Found",
      description: "The requested TokenPilot cost optimization report could not be found.",
    };
  }

  const savings = formatCurrency(record.result.monthlySavingsUsd);
  const pct = formatPercent(record.result.savingsPercentage);
  const modelsUsed = Array.from(
    new Set(record.result.lines.map((l) => l.currentModel.modelName)),
  ).join(", ");

  const title = `${savings}/mo LLM Savings (${pct} Reduction)`;
  const description = `Deterministic TokenPilot analysis for ${modelsUsed}: cut spend from ${formatCurrency(record.result.totalCurrentMonthlyUsd)}/mo to ${formatCurrency(record.result.totalOptimizedMonthlyUsd)}/mo.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/report/${id}`,
    },
    openGraph: {
      type: "article",
      url: `/report/${id}`,
      title: `${title} | TokenPilot`,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | TokenPilot`,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-slate-100">
          PostgreSQL Database Not Configured
        </h1>
        <p className="text-sm text-slate-400">
          Shareable report URLs (<code className="font-mono">/report/{id}</code>)
          require <code className="font-mono">DATABASE_URL</code> to be configured
          with Neon PostgreSQL. You can still run live calculations in the analyzer.
        </p>
        <Link
          href="/analyzer"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-cyan-400 px-5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Open Workload Analyzer
        </Link>
      </div>
    );
  }

  const record = await getPublicReportById(id);
  if (!record) {
    notFound();
  }

  return (
    <ReportView
      publicId={record.publicId}
      createdAt={record.createdAt}
      report={record.result}
    />
  );
}
