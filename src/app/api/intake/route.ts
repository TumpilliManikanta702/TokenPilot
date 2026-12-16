import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import {
  AiIntakeError,
  callGroqWorkloadExtractor,
  INTAKE_MAX_COMPLETION_TOKENS,
  normalizeExtractedWorkloads,
} from "@/lib/ai/intake";
import { intakeRequestSchema } from "@/lib/ai/schemas";
import {
  calculateActualGroqCostMicros,
  estimateIntakeMaxCostMicros,
  reconcileDailyLlmBudget,
  reserveDailyLlmBudget,
} from "@/lib/security/budget";
import { extractClientIp, hashClientIp } from "@/lib/security/hash";
import { checkIpRateLimit } from "@/lib/security/rate-limit";

export const maxDuration = 20;

export async function POST(request: Request) {
  const env = getServerEnv();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_JSON",
        error: "Request body must be valid JSON.",
        fallbackToManual: true,
      },
      { status: 400 },
    );
  }

  // Enforce explicit maximum input length before schema parsing if needed
  const rawDescription =
    typeof rawBody === "object" &&
    rawBody !== null &&
    "description" in rawBody &&
    typeof (rawBody as { description: unknown }).description === "string"
      ? (rawBody as { description: string }).description
      : "";

  if (rawDescription.trim().length > env.LLM_MAX_INPUT_CHARACTERS) {
    return NextResponse.json(
      {
        ok: false,
        code: "INPUT_TOO_LONG",
        error: `Input exceeds maximum length of ${env.LLM_MAX_INPUT_CHARACTERS} characters.`,
        fallbackToManual: true,
      },
      { status: 400 },
    );
  }

  const parsedInput = intakeRequestSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        error:
          parsedInput.error.issues[0]?.message ??
          "Invalid workload description.",
        fallbackToManual: true,
      },
      { status: 400 },
    );
  }

  if (!env.GROQ_API_KEY) {
    return NextResponse.json(
      {
        ok: false,
        code: "AI_UNCONFIGURED",
        error:
          "AI intake is currently disabled (GROQ_API_KEY not configured). Please use the manual workload form.",
        fallbackToManual: true,
      },
      { status: 503 },
    );
  }

  const ipHash = hashClientIp(extractClientIp(request));
  const rateLimit = await checkIpRateLimit(
    "intake",
    ipHash,
    env.LLM_RATE_LIMIT_PER_HOUR,
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: `Rate limit reached (${rateLimit.limit} AI extractions/hour). Continue using the manual workload editor, or retry in ${rateLimit.retryAfterSeconds}s.`,
        fallbackToManual: true,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  const reservedMicrosEstimate = estimateIntakeMaxCostMicros(
    parsedInput.data.description.length,
    INTAKE_MAX_COMPLETION_TOKENS,
  );

  const reservation = await reserveDailyLlmBudget(reservedMicrosEstimate);
  if (!reservation.reserved) {
    return NextResponse.json(
      {
        ok: false,
        code: "DAILY_BUDGET_EXHAUSTED",
        error:
          reservation.reason ??
          "Daily AI intake spending cap ($5.00/day) reached. Manual workload entry remains fully available.",
        fallbackToManual: true,
      },
      { status: 503 },
    );
  }

  try {
    const extraction = await callGroqWorkloadExtractor(
      parsedInput.data.description,
    );
    const actualMicros = calculateActualGroqCostMicros(
      extraction.promptTokens,
      extraction.completionTokens,
      extraction.modelUsed,
    );

    await reconcileDailyLlmBudget({
      usageDate: reservation.usageDate,
      reservedMicros: reservation.reservedMicros,
      actualCostMicros: actualMicros,
      clientIpHash: ipHash,
      modelId: extraction.modelUsed,
      promptTokens: extraction.promptTokens,
      completionTokens: extraction.completionTokens,
      status: "succeeded",
    });

    const normalized = normalizeExtractedWorkloads(extraction.validated);
    const remainingMicros = Math.max(
      0,
      reservation.capMicros -
        (reservation.spentMicros - reservation.reservedMicros + actualMicros),
    );

    return NextResponse.json({
      ok: true,
      workloads: normalized,
      overallNotes: extraction.validated.overallNotes,
      requiresConfirmation: true,
      meta: {
        modelUsed: extraction.modelUsed,
        remainingDailyBudgetUsd: Number((remainingMicros / 1_000_000).toFixed(4)),
      },
    });
  } catch (error) {
    // Release unused budget reservation cleanly on failed call
    await reconcileDailyLlmBudget({
      usageDate: reservation.usageDate,
      reservedMicros: reservation.reservedMicros,
      actualCostMicros: 0,
      clientIpHash: ipHash,
      modelId: env.GROQ_INTAKE_MODEL,
      promptTokens: 0,
      completionTokens: 0,
      status: "failed",
    });

    if (error instanceof AiIntakeError) {
      return NextResponse.json(
        {
          ok: false,
          code: error.code,
          error: error.message,
          fallbackToManual: true,
        },
        { status: error.status },
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "INTERNAL_ERROR",
        error:
          "AI intake encountered an unexpected error. Please enter your workload manually.",
        fallbackToManual: true,
      },
      { status: 500 },
    );
  }
}
