import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PRICING_LAST_VERIFIED_DATE } from "@/lib/models/registry";

export const metadata = {
  title: "Documentation & Cost Engine Methodology",
  description:
    "Technical documentation covering TokenPilot's non-double-counted waterfall, AI intake validation, security limits, and data privacy.",
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 border-b border-slate-800/80 pb-8">
        <Badge variant="cyan">Methodology &amp; Security Docs</Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          How TokenPilot Calculates Optimization Savings
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          TokenPilot enforces strict separation between LLM-assisted field extraction
          and deterministic financial engineering.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-100">
          1. Six-Stage Optimization Waterfall (Zero Double-Counting)
        </h2>
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-4 text-sm text-slate-300 leading-relaxed">
          <ol className="list-decimal pl-5 space-y-3">
            <li>
              <strong className="text-slate-100">Original Baseline:</strong> Computes{" "}
              <code className="font-mono text-xs text-cyan-300">
                (requests * inputTokens * inputPrice + requests * outputTokens * outputPrice) / 1,000,000
              </code>{" "}
              in integer micro-dollars, respecting vendor long-context rate thresholds
              (e.g., OpenAI &gt;272K tokens, Claude Haiku 5.5 &gt;100K tokens).
            </li>
            <li>
              <strong className="text-slate-100">Quality-Eligible Downgrade:</strong>{" "}
              Filters the model registry by task type, prompt context size, and your
              quality gate. Under <em>Must stay frontier</em>, only frontier-verified
              models are considered.
            </li>
            <li>
              <strong className="text-slate-100">Prompt Caching (Sync Slice):</strong>{" "}
              Splits traffic into synchronous (<code className="font-mono text-xs">1 - batchShare</code>)
              and asynchronous batch (<code className="font-mono text-xs">batchShare</code>)
              partitions. Caching only runs when the selected model supports caching,
              repeated prefix tokens meet the vendor&apos;s minimum token requirement (512 to
              4,096 tokens), and read savings exceed write + storage fees.
            </li>
            <li>
              <strong className="text-slate-100">Async Batch Pricing (Batch Slice):</strong>{" "}
              Applies verified 50% batch discounts strictly to the batch-eligible request
              share on providers that publish Batch APIs. Batch requests are excluded from
              caching and routing to eliminate incompatible stacking.
            </li>
            <li>
              <strong className="text-slate-100">Intelligent Routing:</strong>{" "}
              Routes the configured share (default 30%) of remaining synchronous requests
              to a verified economical alternative when task type and quality requirements
              allow. Net savings are measured against post-caching synchronous spend.
            </li>
            <li>
              <strong className="text-slate-100">Illustrative Committed Capacity:</strong>{" "}
              Applies the assignment&apos;s flat 20% Meterline committed-capacity
              assumption to remaining list spend and labels it explicitly as illustrative.
            </li>
          </ol>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-100">
          2. AI Intake Guardrails &amp; Daily $5 Budget Cap
        </h2>
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>
            The <code className="font-mono text-xs text-cyan-300">POST /api/intake</code>{" "}
            endpoint invokes Groq purely to parse natural language descriptions into a
            strictly typed JSON schema validated by Zod. It never calculates prices or
            recommends models.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-400">
            <li>Server-side IP rate limiting via hashed client IP buckets.</li>
            <li>Maximum input length cap (4,000 characters) and 12s API timeout.</li>
            <li>
              Atomic database-backed daily expenditure ledger capped at{" "}
              <strong className="text-slate-200">$5.00/day</strong> across all users.
            </li>
            <li>
              Every AI-inferred field is marked in amber and requires explicit user
              review before any cost report is generated.
            </li>
            <li>
              Automatic graceful fallback to the structured manual form on timeouts,
              malformed JSON, schema rejections, or exhausted daily budget.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-100">
          3. Privacy &amp; Public Report Guarantees
        </h2>
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-6 space-y-3 text-sm text-slate-300 leading-relaxed">
          <p className="flex items-center gap-2 text-emerald-300 font-medium">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Snapshot verified {PRICING_LAST_VERIFIED_DATE}
          </p>
          <p className="text-slate-400">
            Public report pages (<code className="font-mono text-xs">/report/[id]</code>)
            and Open Graph metadata expose only workload configurations, model names, and
            calculated savings. Lead records (email, company, role) are stored in a
            separate PostgreSQL table and are never returned by public report queries.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href="/analyzer"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Open Workload Analyzer
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/pricing"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700/80 px-4 text-sm font-medium text-slate-200 hover:bg-slate-800/70"
        >
          Inspect Model Rate Card
        </Link>
      </div>
    </div>
  );
}
