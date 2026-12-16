import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ReportNotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
      <p className="font-mono text-xs uppercase tracking-wider text-cyan-300">
        404 · Report Not Found
      </p>
      <h1 className="text-2xl sm:text-3xl font-semibold text-slate-100">
        This optimization report does not exist
      </h1>
      <p className="text-sm text-slate-400">
        Double-check the report URL or run a fresh workload analysis in under two
        minutes.
      </p>
      <div className="pt-2">
        <Link
          href="/analyzer"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-5 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Workload Analyzer
        </Link>
      </div>
    </div>
  );
}
