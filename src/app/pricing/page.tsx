import Link from "next/link";
import { ArrowRight, Check, ExternalLink, Minus } from "lucide-react";
import {
  MODEL_REGISTRY,
  PRICING_LAST_VERIFIED_DATE,
  PROVIDER_META,
  getAllProviders,
} from "@/lib/models/registry";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "Verified Model Pricing",
  description:
    "Official LLM pricing rate card, prompt caching rules, and batch discounts across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.",
};

export default function PricingPage() {
  const providers = getAllProviders();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-8 md:flex-row md:items-end md:justify-between">
        <div className="space-y-3 max-w-2xl">
          <Badge variant="cyan">
            Verified Rate Card · Snapshot {PRICING_LAST_VERIFIED_DATE}
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Verified Model Pricing &amp; Capability Registry
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Every calculation in TokenPilot reads directly from this central registry.
            Capabilities not published on a vendor&apos;s official pricing page are marked
            unavailable instead of guessed.
          </p>
        </div>
        <Link
          href="/analyzer"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
        >
          Analyze my workload
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="space-y-10">
        {providers.map((providerId) => {
          const meta = PROVIDER_META[providerId];
          const models = MODEL_REGISTRY.filter((m) => m.provider === providerId);
          return (
            <section key={providerId} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-semibold text-slate-100">
                  {meta.name}
                </h2>
                <a
                  href={meta.officialPricingUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1 text-xs font-mono text-cyan-300 hover:text-cyan-200"
                >
                  Official pricing source
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-[#0B1120]">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-slate-800/90 bg-[#060913]/60 text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Model</th>
                      <th className="px-4 py-3 font-medium">Tier</th>
                      <th className="px-4 py-3 font-medium">Input / 1M</th>
                      <th className="px-4 py-3 font-medium">Output / 1M</th>
                      <th className="px-4 py-3 font-medium">Prompt Caching</th>
                      <th className="px-4 py-3 font-medium">Batch API</th>
                      <th className="px-4 py-3 font-medium">Context</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {models.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-800/20 align-top">
                        <td className="px-4 py-3.5">
                          <div className="font-medium text-slate-100">
                            {m.modelName}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {m.apiModelId}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge
                            variant={
                              m.providerTier === "flagship"
                                ? "cyan"
                                : m.providerTier === "mid"
                                  ? "slate"
                                  : "emerald"
                            }
                          >
                            {m.providerTier}
                          </Badge>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-200 tabular-nums">
                          ${m.inputPerMillionUsd.toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-200 tabular-nums">
                          ${m.outputPerMillionUsd.toFixed(2)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-300 max-w-xs">
                          {m.caching.supported && m.caching.readPerMillionUsd !== null ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-mono">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                ${m.caching.readPerMillionUsd}/M read (min{" "}
                                {m.caching.minTokens?.toLocaleString("en-US") ?? "N/A"})
                              </span>
                              <p className="text-slate-400 leading-relaxed">
                                {m.caching.notes}
                              </p>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              Unavailable
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-300 max-w-xs">
                          {m.batch.supported &&
                          m.batch.inputPerMillionUsd !== null &&
                          m.batch.outputPerMillionUsd !== null ? (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-cyan-300 font-mono">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />$
                                {m.batch.inputPerMillionUsd} / $
                                {m.batch.outputPerMillionUsd}
                              </span>
                              <p className="text-slate-400 leading-relaxed">
                                {m.batch.notes}
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                Unavailable
                              </span>
                              <p className="text-slate-500 leading-relaxed">
                                {m.batch.notes}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs text-slate-300 tabular-nums">
                          {m.contextWindow.toLocaleString("en-US")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
