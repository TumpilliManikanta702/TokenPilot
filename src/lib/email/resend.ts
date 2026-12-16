import { Resend } from "resend";
import { getServerEnv } from "@/lib/env";
import type { LeadIntent } from "@/lib/validation/lead";
import { formatCurrency, formatPercent } from "@/lib/utils";

export interface SendReportEmailParams {
  toEmail: string;
  companyName?: string;
  intent: LeadIntent;
  reportUrl: string | null;
  monthlyCurrentUsd?: number;
  monthlyOptimizedUsd?: number;
  monthlySavingsUsd?: number;
  savingsPct?: number;
}

export interface SendReportEmailResult {
  status: "sent" | "failed" | "skipped_unconfigured";
  messageId: string | null;
  error: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function sanitizeResendError(message: string | undefined): string {
  if (!message) return "Email provider rejected delivery.";
  const lower = message.toLowerCase();
  if (
    lower.includes("only send testing emails to your own email") ||
    lower.includes("please use our testing email")
  ) {
    return "Email provider is in sandbox mode (sender domain not verified); external recipient delivery is restricted until a custom domain is configured in Resend.";
  }
  return message;
}

export async function sendReportEmail(
  params: SendReportEmailParams,
): Promise<SendReportEmailResult> {
  const { RESEND_API_KEY, RESEND_FROM_EMAIL } = getServerEnv();
  if (!RESEND_API_KEY) {
    return {
      status: "skipped_unconfigured",
      messageId: null,
      error:
        "Email delivery is currently disabled (RESEND_API_KEY is not configured).",
    };
  }

  const resend = new Resend(RESEND_API_KEY);

  const isAlert = params.intent === "price_alert";
  const subject = isAlert
    ? "TokenPilot: You're subscribed to LLM price-change alerts"
    : params.monthlySavingsUsd !== undefined
      ? `Your TokenPilot LLM Cost Report — ${formatCurrency(params.monthlySavingsUsd)}/mo projected savings`
      : "Your TokenPilot LLM Cost Optimization Report";

  const greeting = params.companyName
    ? `Hi ${escapeHtml(params.companyName)} team,`
    : "Hi there,";

  const summaryBlock =
    params.monthlyCurrentUsd !== undefined &&
    params.monthlyOptimizedUsd !== undefined &&
    params.monthlySavingsUsd !== undefined
      ? `
        <div style="margin:20px 0;padding:16px;border-radius:8px;background:#0b1120;border:1px solid #1e293b;color:#f1f5f9;">
          <p style="margin:0 0 8px 0;font-size:13px;color:#94a3b8;">Optimization Summary</p>
          <p style="margin:4px 0;font-size:15px;">Current baseline: <strong>${formatCurrency(params.monthlyCurrentUsd)}/mo</strong></p>
          <p style="margin:4px 0;font-size:15px;">Optimized projection: <strong>${formatCurrency(params.monthlyOptimizedUsd)}/mo</strong></p>
          <p style="margin:4px 0;font-size:16px;color:#10b981;">Estimated monthly savings: <strong>${formatCurrency(params.monthlySavingsUsd)} (${formatPercent(params.savingsPct ?? 0)})</strong></p>
        </div>
      `
      : "";

  const reportLinkBlock = params.reportUrl
    ? `<p style="margin:18px 0;"><a href="${escapeHtml(params.reportUrl)}" style="display:inline-block;padding:10px 18px;border-radius:6px;background:#22d3ee;color:#020617;font-weight:600;text-decoration:none;">View your shareable report</a></p>`
    : "";

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#060913;color:#e2e8f0;">
      <h2 style="margin:0 0 12px 0;color:#f8fafc;">TokenPilot LLM Cost Intelligence</h2>
      <p style="line-height:1.6;">${greeting}</p>
      <p style="line-height:1.6;">${
        isAlert
          ? "We recorded your request for LLM price-change notifications matching your current stack."
          : "Thanks for running your workload through TokenPilot. Below is your deterministic cost optimization summary."
      }</p>
      ${summaryBlock}
      ${reportLinkBlock}
      <p style="margin-top:24px;font-size:12px;color:#64748b;line-height:1.5;">
        Privacy notice: Public report URLs exclude your email address and company details. Calculations reflect published list rates and stated traffic assumptions, not a billing guarantee.
      </p>
    </div>
  `;

  const textGreeting = params.companyName
    ? `Hi ${params.companyName} team,`
    : "Hi there,";

  const textSummary =
    params.monthlyCurrentUsd !== undefined &&
    params.monthlyOptimizedUsd !== undefined &&
    params.monthlySavingsUsd !== undefined
      ? `\nOptimization Summary:\n- Current baseline: ${formatCurrency(params.monthlyCurrentUsd)}/mo\n- Optimized projection: ${formatCurrency(params.monthlyOptimizedUsd)}/mo\n- Estimated monthly savings: ${formatCurrency(params.monthlySavingsUsd)} (${formatPercent(params.savingsPct ?? 0)})\n`
      : "";

  const text = `${textGreeting}\n\n${
    isAlert
      ? "We recorded your request for LLM price-change notifications matching your current stack."
      : "Thanks for running your workload through TokenPilot. Below is your deterministic cost optimization summary."
  }\n${textSummary}${params.reportUrl ? `\nView your shareable report: ${params.reportUrl}\n` : ""}\nPrivacy notice: Public report URLs exclude your email address and company details. Calculations reflect published list rates and stated traffic assumptions, not a billing guarantee.\n`;

  try {
    const response = await resend.emails.send({
      from: RESEND_FROM_EMAIL,
      to: params.toEmail,
      subject,
      html,
      text,
    });

    if (response.error) {
      return {
        status: "failed",
        messageId: null,
        error: sanitizeResendError(response.error.message),
      };
    }

    return {
      status: "sent",
      messageId: response.data?.id ?? null,
      error: null,
    };
  } catch (err) {
    return {
      status: "failed",
      messageId: null,
      error:
        err instanceof Error
          ? err.message
          : "Unexpected error while sending email through Resend.",
    };
  }
}
