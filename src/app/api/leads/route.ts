import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, leads, reports } from "@/lib/db";
import { sendReportEmail } from "@/lib/email/resend";
import { getServerEnv } from "@/lib/env";
import { extractClientIp, hashClientIp } from "@/lib/security/hash";
import { checkIpRateLimit } from "@/lib/security/rate-limit";
import { getAppBaseUrl } from "@/lib/utils";
import { createLeadSchema } from "@/lib/validation/lead";

export async function POST(request: Request) {
  const env = getServerEnv();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const parsed = createLeadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid form input.",
      },
      { status: 400 },
    );
  }

  const ipHash = hashClientIp(extractClientIp(request));
  const rateLimit = await checkIpRateLimit(
    "lead",
    ipHash,
    env.LEAD_RATE_LIMIT_PER_HOUR,
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many requests. Please try again in ${rateLimit.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        saved: false,
        emailSent: false,
        error:
          "PostgreSQL database (DATABASE_URL) is not configured. Your details were not saved.",
      },
      { status: 503 },
    );
  }

  const data = parsed.data;
  const cleanPublicId =
    data.publicReportId && data.publicReportId !== "local"
      ? data.publicReportId
      : "";

  let linkedReportUuid: string | null = null;
  let reportSummary:
    | {
        totalCurrentMonthlyUsd: number;
        totalOptimizedMonthlyUsd: number;
        monthlySavingsUsd: number;
        savingsPercentage: number;
      }
    | undefined;

  if (cleanPublicId) {
    const found = await db
      .select({
        id: reports.id,
        resultPayload: reports.resultPayload,
      })
      .from(reports)
      .where(eq(reports.publicId, cleanPublicId))
      .limit(1);

    const row = found[0];
    if (row) {
      linkedReportUuid = row.id;
      reportSummary = {
        totalCurrentMonthlyUsd: row.resultPayload.totalCurrentMonthlyUsd,
        totalOptimizedMonthlyUsd: row.resultPayload.totalOptimizedMonthlyUsd,
        monthlySavingsUsd: row.resultPayload.monthlySavingsUsd,
        savingsPercentage: row.resultPayload.savingsPercentage,
      };
    }
  }

  const reportUrl = cleanPublicId
    ? `${getAppBaseUrl()}/report/${cleanPublicId}`
    : null;

  // Attempt transactional email via Resend; saving the lead is never blocked on email outcome
  const emailResult = await sendReportEmail({
    toEmail: data.email,
    companyName: data.companyName || undefined,
    intent: data.intent,
    reportUrl,
    monthlyCurrentUsd: reportSummary?.totalCurrentMonthlyUsd,
    monthlyOptimizedUsd: reportSummary?.totalOptimizedMonthlyUsd,
    monthlySavingsUsd: reportSummary?.monthlySavingsUsd,
    savingsPct: reportSummary?.savingsPercentage,
  });

  await db.insert(leads).values({
    reportId: linkedReportUuid,
    publicReportId: cleanPublicId || null,
    email: data.email,
    companyName: data.companyName || null,
    role: data.role || null,
    monthlySpendBand: data.monthlySpendBand || null,
    intent: data.intent,
    emailDeliveryStatus: emailResult.status,
    emailProviderMessageId: emailResult.messageId,
  });

  return NextResponse.json(
    {
      ok: true,
      saved: true,
      emailSent: emailResult.status === "sent",
      emailDeliveryStatus: emailResult.status,
      emailError: emailResult.error,
    },
    { status: 201 },
  );
}
