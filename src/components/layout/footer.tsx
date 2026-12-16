import Link from "next/link";
import { PRICING_LAST_VERIFIED_DATE } from "@/lib/models/registry";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#060913]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-cyan-400/35 bg-cyan-500/10 text-cyan-300 font-mono text-xs font-bold"
              >
                TP
              </span>
              <span className="text-sm font-semibold text-slate-100">
                TokenPilot
              </span>
            </div>
            <p className="max-w-md text-sm text-slate-400 leading-relaxed">
              Deterministic LLM cost intelligence for engineering teams. Built to model
              real token pricing, prompt caching rules, batch windows, and model routing
              without invented savings.
            </p>
            <p className="text-xs text-slate-500">
              Pricing snapshot verified {PRICING_LAST_VERIFIED_DATE}. Financial estimates
              are deterministic calculations based on published provider rate cards, not
              a billing guarantee.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Product
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/analyzer" className="hover:text-slate-100 transition-colors">
                  Workload Analyzer
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-slate-100 transition-colors">
                  Verified Model Rates
                </Link>
              </li>
              <li>
                <Link href="/docs" className="hover:text-slate-100 transition-colors">
                  Cost Engine Methodology
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-slate-100 transition-colors">
                  FAQ &amp; Privacy
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Standards
            </h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Zero login required</li>
              <li>Results before lead capture</li>
              <li>Public reports omit PII</li>
              <li>No double-counted levers</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            TokenPilot — Independent engineering project created for the Meterline Round 1
            LLM Cost Optimizer assignment (Meterline is a fictional reference company).
          </p>
          <p className="font-mono">Snapshot {PRICING_LAST_VERIFIED_DATE}</p>
        </div>
      </div>
    </footer>
  );
}
