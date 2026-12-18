import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Clock,
  Cpu,
  DatabaseZap,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  MODEL_REGISTRY,
  PRICING_LAST_VERIFIED_DATE,
  PROVIDER_META,
  getAllProviders,
} from "@/lib/models/registry";
import { IllustrativePreview } from "@/components/landing/illustrative-preview";
import { FaqSection } from "@/components/landing/faq-section";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  const providers = getAllProviders();

  return (
    <div className="relative overflow-hidden">
      {/* Subtle hero radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.11),_transparent_65%)]"
      />

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-4 pt-16 pb-14 sm:px-6 lg:px-8 lg:pt-24 lg:pb-20">
        <div className="mx-auto max-w-3xl text-center space-y-6">
          <div className="flex justify-center">
            <Badge variant="cyan">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Pricing Snapshot · {PRICING_LAST_VERIFIED_DATE} · Zero Login
            </Badge>
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-slate-50 sm:text-5xl lg:text-6xl leading-[1.08]">
            Your AI bill is probably higher than it should be.
          </h1>

          <p className="mx-auto max-w-2xl text-base sm:text-lg text-slate-300 leading-relaxed">
            Analyze your LLM workload, discover smarter model choices, and uncover
            defensible opportunities to reduce inference costs without sacrificing
            quality.
          </p>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link
              href="/analyzer"
              className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060913]"
            >
              Analyze my LLM costs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B1120] px-5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Inspect verified model rates
            </Link>
          </div>

          <p className="text-xs text-slate-400">
            Free engineering tool · See your full financial report before entering any
            email address
          </p>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section
        id="product"
        className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              Interactive Optimization Preview
            </h2>
            <p className="text-sm text-slate-400">
              Switch between simulated production workloads computed live by our
              deterministic waterfall engine.
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300/90">
            Illustrative sample workloads (not customer claims)
          </span>
        </div>

        <IllustrativePreview />
      </section>

      {/* Problem Section */}
      <section className="border-t border-slate-800/80 bg-[#070B17]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <Badge variant="slate">The Inference Waste Problem</Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
              Why production AI bills silently drift 3x–10x above baseline
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              Most teams launch on a frontier flagship model and leave every endpoint
              on standard synchronous list pricing long after traffic patterns settle.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Cpu,
                title: "Model Overprovisioning",
                desc: "Sending routine JSON extraction or support triage to $4–$8/M flagship models when mid-tier or economical models meet quality thresholds.",
              },
              {
                icon: DatabaseZap,
                title: "Uncached System Prompts",
                desc: "Paying full input rates on 2,000+ repeated system/tool tokens on every request instead of leveraging 90%–98% cache read discounts.",
              },
              {
                icon: Clock,
                title: "Real-Time Tax on Batch Jobs",
                desc: "Running overnight evaluations, ticket tagging, and document digestion on synchronous endpoints instead of 50%-off async Batch APIs.",
              },
              {
                icon: GitBranch,
                title: "All-or-Nothing Routing",
                desc: "Treating every query identically instead of routing simple requests to fast economical models while keeping hard cases on primary models.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-3"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                  <item.icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-slate-100">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl space-y-3">
          <Badge variant="cyan">Workflow</Badge>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            From raw architecture notes to an auditable cost plan
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Describe or structure workloads",
              desc: "Paste plain-English notes for AI extraction or enter multiple lines manually with exact token, prefix, and batch splits.",
            },
            {
              step: "02",
              title: "Review inferred values",
              desc: "Any field inferred by the LLM is clearly flagged in amber. Nothing runs until you confirm or adjust every assumption.",
            },
            {
              step: "03",
              title: "Run deterministic waterfall",
              desc: "Our TypeScript cost engine applies quality-safe downgrades, caching, batching, routing, and capacity sequentially without double-counting.",
            },
            {
              step: "04",
              title: "Share or act on evidence",
              desc: "Inspect top-three eligible alternatives, benchmark references, and shareable URLs that exclude all private lead fields.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-3"
            >
              <span className="font-mono text-xs font-semibold text-cyan-300">
                STEP {item.step}
              </span>
              <h3 className="text-sm font-semibold text-slate-100">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Optimization Opportunities */}
      <section className="border-t border-slate-800/80 bg-[#070B17]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <Badge variant="emerald">5-Lever Non-Double-Counted Waterfall</Badge>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
                Every dollar reconciled to the penny
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Many calculators multiply headline discounts together and exaggerate
                savings past 90%. TokenPilot enforces provider compatibility rules and
                disjoint traffic partitions across all five optimization levers.
              </p>
              <Link
                href="/docs"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200"
              >
                Read the waterfall specification
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Layers,
                  title: "1. Quality-Safe Downgrade",
                  body: "Filters candidates strictly by your task type and quality gate ('Must stay frontier', 'Good enough', or 'Cheapest that works').",
                },
                {
                  icon: DatabaseZap,
                  title: "2. Prompt Caching",
                  body: "Checks actual provider minimum cache thresholds (512–4,096 tokens), write multipliers, and storage fees on synchronous prefixes.",
                },
                {
                  icon: Clock,
                  title: "3. Async Batch Pricing",
                  body: "Applies verified 50% batch discounts only to delay-tolerant requests on providers that publish Batch APIs (e.g., excluding DeepSeek's Off-Peak model).",
                },
                {
                  icon: Calculator,
                  title: "4. Routing & 5. Committed Capacity",
                  body: "Models a visible 30% routing split on remaining simple sync queries plus an explicitly labelled 20% illustrative Meterline committed-capacity tier.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-2.5"
                >
                  <card.icon
                    className="h-4 w-4 text-cyan-300"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-slate-100">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Supported Providers */}
      <section
        id="providers"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <Badge variant="slate">Central Verified Model Catalog</Badge>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
              Six providers across flagship, mid-tier, and economical tiers
            </h2>
          </div>
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200"
          >
            View full rate card
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((providerId) => {
            const meta = PROVIDER_META[providerId];
            const models = MODEL_REGISTRY.filter((m) => m.provider === providerId);
            return (
              <div
                key={providerId}
                className="rounded-xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-100">
                    {meta.name}
                  </h3>
                  <span className="font-mono text-xs text-slate-400">
                    {models.length} models
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {models.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between border-b border-slate-800/60 pb-1 last:border-b-0 last:pb-0"
                    >
                      <span>{m.modelName}</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        ${m.inputPerMillionUsd} / ${m.outputPerMillionUsd}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Trust */}
      <section className="border-t border-slate-800/80 bg-[#070B17]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-6 sm:p-8 grid gap-8 lg:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-cyan-300 text-sm font-semibold">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Privacy by default
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                Public report URLs expose model selections and cost math only—never
                emails, company names, or IP addresses.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Zero AI financial hallucinations
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                LLMs are used strictly to parse natural language into editable fields,
                protected by Zod schemas, IP limits, and a hard $5/day spend ceiling.
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-slate-200 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                Honest trade-offs
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">
                If your stack is already lean (&lt;$50/mo savings), TokenPilot tells you
                honestly instead of pushing an aggressive upsell.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-8 text-center space-y-2">
          <Badge variant="slate">Frequently Asked Questions</Badge>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Methodology, accuracy, and privacy
          </h2>
        </div>
        <FaqSection />
      </section>

      {/* Final CTA */}
      <section className="border-t border-slate-800/80 bg-[#070B17]">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            See what your LLM stack actually costs after optimization
          </h2>
          <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
            Paste your workload in plain English or fill out structured rows in under
            two minutes.
          </p>
          <div>
            <Link
              href="/analyzer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              Analyze my LLM costs
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
