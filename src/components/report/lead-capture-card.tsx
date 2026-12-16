"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Loader2,
  Mail,
  Sparkles,
} from "lucide-react";
import type { LeadIntent } from "@/lib/validation/lead";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

interface LeadCaptureCardProps {
  publicReportId?: string;
  monthlySavingsUsd: number;
  totalCurrentMonthlyUsd: number;
}

const SPEND_BANDS = [
  "Under $500 / mo",
  "$500 – $2,500 / mo",
  "$2,500 – $10,000 / mo",
  "$10,000 – $50,000 / mo",
  "$50,000+ / mo",
];

export function LeadCaptureCard({
  publicReportId,
  monthlySavingsUsd,
}: LeadCaptureCardProps) {
  const tier: "high" | "low" | "medium" =
    monthlySavingsUsd > 1000
      ? "high"
      : monthlySavingsUsd < 50
        ? "low"
        : "medium";

  const intent: LeadIntent =
    tier === "high"
      ? "meterline_intro"
      : tier === "low"
        ? "price_alert"
        : "full_report";

  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [status, setStatus] = useState<
    | { kind: "idle" }
    | { kind: "submitting" }
    | { kind: "done"; saved: boolean; emailSent: boolean; detail: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "submitting" });

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          companyName,
          role,
          monthlySpendBand,
          publicReportId: publicReportId ?? "",
          intent,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        saved?: boolean;
        emailSent?: boolean;
        emailError?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setStatus({
          kind: "error",
          message:
            payload.error ?? "Unable to save your request. Please verify email.",
        });
        return;
      }

      if (payload.emailSent) {
        setStatus({
          kind: "done",
          saved: true,
          emailSent: true,
          detail:
            "Saved your request and sent the optimization report email via Resend.",
        });
      } else {
        setStatus({
          kind: "done",
          saved: true,
          emailSent: false,
          detail: `Saved to PostgreSQL, but email delivery did not complete: ${
            payload.emailError ?? "Resend email provider unavailable."
          }`,
        });
      }
    } catch {
      setStatus({
        kind: "error",
        message: "Network error while submitting form.",
      });
    }
  }

  return (
    <section
      aria-label="Report follow-up and price alerts"
      className={`rounded-2xl border p-6 sm:p-7 space-y-5 ${
        tier === "high"
          ? "border-cyan-500/40 bg-gradient-to-br from-[#0B1528] to-[#0B1120]"
          : "border-slate-800/90 bg-[#0B1120]"
      }`}
    >
      <div className="space-y-2 max-w-2xl">
        {tier === "high" && (
          <>
            <Badge variant="cyan">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              High Savings Opportunity (&gt; $1,000/mo)
            </Badge>
            <h2 className="text-xl font-semibold text-slate-50">
              Capture {formatCurrency(monthlySavingsUsd)}/mo with Meterline
              committed capacity &amp; routing
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              At your token volume, an automated routing gateway paired with committed
              API capacity (illustrated at 20% discount) materially lowers monthly
              spend. Request a technical walkthrough and a copy of this report.
            </p>
          </>
        )}

        {tier === "low" && (
          <>
            <Badge variant="emerald">
              <Bell className="h-3 w-3" aria-hidden="true" />
              Already Lean Stack (&lt; $50/mo potential savings)
            </Badge>
            <h2 className="text-xl font-semibold text-slate-50">
              Your current configuration appears relatively efficient
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              We don&apos;t see major immediate savings without relaxing your quality
              constraints. Get notified when prices change for your stack or when
              cheaper models enter your quality tier.
            </p>
          </>
        )}

        {tier === "medium" && (
          <>
            <Badge variant="slate">
              <Mail className="h-3 w-3" aria-hidden="true" />
              Save or Track Your Report
            </Badge>
            <h2 className="text-xl font-semibold text-slate-50">
              Email this {formatCurrency(monthlySavingsUsd)}/mo optimization plan
              to your team
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Receive a formatted summary and direct share link, plus optional alerts
              when model pricing updates affect your workload.
            </p>
          </>
        )}
      </div>

      {status.kind === "done" ? (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm ${
            status.emailSent
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : "border-amber-500/35 bg-amber-500/10 text-amber-200"
          }`}
        >
          {status.emailSent ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="space-y-1">
            <p className="font-medium">
              {status.emailSent
                ? "Report delivered"
                : "Request saved (email not sent)"}
            </p>
            <p className="text-xs opacity-90">{status.detail}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="lead-email"
                className="text-xs font-medium text-slate-300"
              >
                Work or personal email <span className="text-rose-400">*</span>
              </label>
              <Input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lead-company"
                className="text-xs font-medium text-slate-300"
              >
                Company name (optional)
              </label>
              <Input
                id="lead-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme AI"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lead-role"
                className="text-xs font-medium text-slate-300"
              >
                Role (optional)
              </label>
              <Input
                id="lead-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="CTO / Staff Engineer"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="lead-spend-band"
                className="text-xs font-medium text-slate-300"
              >
                Monthly LLM spend (optional)
              </label>
              <Select
                id="lead-spend-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value)}
              >
                <option value="">Select range</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {status.kind === "error" && (
            <p role="alert" className="text-xs text-rose-300">
              {status.message}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">
              Private details are stored securely and never displayed on public
              report URLs.
            </p>
            <Button
              type="submit"
              disabled={status.kind === "submitting"}
              variant={tier === "high" ? "primary" : "secondary"}
            >
              {status.kind === "submitting" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Submitting...
                </>
              ) : tier === "low" ? (
                "Get notified when prices change for your stack"
              ) : tier === "high" ? (
                "Send report & explore Meterline capacity"
              ) : (
                "Email my optimization report"
              )}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
