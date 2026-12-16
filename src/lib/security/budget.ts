import { and, eq, sql } from "drizzle-orm";
import { getDb, llmUsageDaily, llmUsageEvents } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

const HARD_DAILY_CAP_MICROS = 5_000_000; // $5.00 hard ceiling

export interface BudgetReservation {
  reserved: boolean;
  usageDate: string;
  reservedMicros: number;
  spentMicros: number;
  capMicros: number;
  store: "postgres" | "memory" | "blocked_no_db";
  reason?: string;
}

export interface BudgetLedger {
  reserve(
    usageDate: string,
    estimatedCostMicros: number,
    capMicros: number,
  ): Promise<BudgetReservation>;
  reconcile(params: {
    usageDate: string;
    reservedMicros: number;
    actualCostMicros: number;
    clientIpHash: string;
    modelId: string;
    promptTokens: number;
    completionTokens: number;
    status: "succeeded" | "failed" | "rejected_budget";
  }): Promise<void>;
}

const memoryDailyLedger = new Map<
  string,
  { spentMicros: number; requestCount: number }
>();

export function resetMemoryBudgetLedger() {
  memoryDailyLedger.clear();
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getDailyCapMicros(): number {
  const { LLM_DAILY_BUDGET_USD } = getServerEnv();
  const configuredMicros = Math.round(LLM_DAILY_BUDGET_USD * 1_000_000);
  return Math.max(1, Math.min(configuredMicros, HARD_DAILY_CAP_MICROS));
}

export function estimateIntakeMaxCostMicros(
  maxInputChars: number,
  maxCompletionTokens: number,
): number {
  // Conservative worst-case estimate (~1 token per 3 chars + system prompt overhead)
  // Using conservative $1.00/M input and $4.00/M output upper bound for Groq hosted open-weight models
  const estimatedPromptTokens = Math.ceil(maxInputChars / 3) + 700;
  const inputMicros = Math.ceil((estimatedPromptTokens * 1.0) / 1);
  const outputMicros = Math.ceil((maxCompletionTokens * 4.0) / 1);
  return Math.max(500, inputMicros + outputMicros);
}

export function calculateActualGroqCostMicros(
  promptTokens: number,
  completionTokens: number,
  modelId: string,
): number {
  // Verified Groq pricing rates (or conservative fallback for unknown model IDs)
  const rates =
    modelId.includes("gpt-oss-20b")
      ? { input: 0.17, output: 0.36 }
      : modelId.includes("gpt-oss-120b")
        ? { input: 0.33, output: 0.71 }
        : { input: 0.8, output: 4.0 };

  const usd =
    (promptTokens * rates.input + completionTokens * rates.output) / 1_000_000;
  return Math.max(1, Math.ceil(usd * 1_000_000));
}

export const defaultMemoryBudgetLedger: BudgetLedger = {
  async reserve(usageDate, estimatedCostMicros, capMicros) {
    const entry = memoryDailyLedger.get(usageDate) ?? {
      spentMicros: 0,
      requestCount: 0,
    };
    if (entry.spentMicros + estimatedCostMicros > capMicros) {
      return {
        reserved: false,
        usageDate,
        reservedMicros: 0,
        spentMicros: entry.spentMicros,
        capMicros,
        store: "memory",
        reason: "Daily AI intake spending cap reached.",
      };
    }
    entry.spentMicros += estimatedCostMicros;
    entry.requestCount += 1;
    memoryDailyLedger.set(usageDate, entry);
    return {
      reserved: true,
      usageDate,
      reservedMicros: estimatedCostMicros,
      spentMicros: entry.spentMicros,
      capMicros,
      store: "memory",
    };
  },

  async reconcile({ usageDate, reservedMicros, actualCostMicros }) {
    const entry = memoryDailyLedger.get(usageDate);
    if (!entry) return;
    const delta = actualCostMicros - reservedMicros;
    entry.spentMicros = Math.max(0, entry.spentMicros + delta);
    memoryDailyLedger.set(usageDate, entry);
  },
};

export async function reserveDailyLlmBudget(
  estimatedCostMicros: number,
  overrideLedger?: BudgetLedger,
): Promise<BudgetReservation> {
  const usageDate = getUtcDateKey();
  const capMicros = getDailyCapMicros();

  if (overrideLedger) {
    return overrideLedger.reserve(usageDate, estimatedCostMicros, capMicros);
  }

  const db = getDb();
  if (!db) {
    if (process.env.NODE_ENV === "production") {
      return {
        reserved: false,
        usageDate,
        reservedMicros: 0,
        spentMicros: 0,
        capMicros,
        store: "blocked_no_db",
        reason:
          "Persistent PostgreSQL budget ledger (DATABASE_URL) is required in production.",
      };
    }
    return defaultMemoryBudgetLedger.reserve(
      usageDate,
      estimatedCostMicros,
      capMicros,
    );
  }

  await db
    .insert(llmUsageDaily)
    .values({
      usageDate,
      spentUsdMicros: 0,
      requestCount: 0,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();

  const updated = await db
    .update(llmUsageDaily)
    .set({
      spentUsdMicros: sql`${llmUsageDaily.spentUsdMicros} + ${estimatedCostMicros}::bigint`,
      requestCount: sql`${llmUsageDaily.requestCount} + 1`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(llmUsageDaily.usageDate, usageDate),
        sql`${llmUsageDaily.spentUsdMicros} + ${estimatedCostMicros}::bigint <= ${capMicros}::bigint`,
      ),
    )
    .returning({
      spentUsdMicros: llmUsageDaily.spentUsdMicros,
    });

  const row = updated[0];
  if (!row) {
    const current = await db
      .select({ spentUsdMicros: llmUsageDaily.spentUsdMicros })
      .from(llmUsageDaily)
      .where(eq(llmUsageDaily.usageDate, usageDate))
      .limit(1);

    return {
      reserved: false,
      usageDate,
      reservedMicros: 0,
      spentMicros: current[0]?.spentUsdMicros ?? capMicros,
      capMicros,
      store: "postgres",
      reason: "Daily AI intake budget cap ($5.00/day max) has been reached.",
    };
  }

  return {
    reserved: true,
    usageDate,
    reservedMicros: estimatedCostMicros,
    spentMicros: row.spentUsdMicros,
    capMicros,
    store: "postgres",
  };
}

export async function reconcileDailyLlmBudget(
  params: {
    usageDate: string;
    reservedMicros: number;
    actualCostMicros: number;
    clientIpHash: string;
    modelId: string;
    promptTokens: number;
    completionTokens: number;
    status: "succeeded" | "failed" | "rejected_budget";
  },
  overrideLedger?: BudgetLedger,
): Promise<void> {
  if (overrideLedger) {
    await overrideLedger.reconcile(params);
    return;
  }

  const db = getDb();
  if (!db) {
    await defaultMemoryBudgetLedger.reconcile(params);
    return;
  }

  const delta = params.actualCostMicros - params.reservedMicros;
  await db
    .update(llmUsageDaily)
    .set({
      spentUsdMicros: sql`GREATEST(0, ${llmUsageDaily.spentUsdMicros} + ${delta}::bigint)`,
      updatedAt: new Date(),
    })
    .where(eq(llmUsageDaily.usageDate, params.usageDate));

  await db.insert(llmUsageEvents).values({
    usageDate: params.usageDate,
    clientIpHash: params.clientIpHash,
    modelId: params.modelId,
    promptTokens: params.promptTokens,
    completionTokens: params.completionTokens,
    estimatedCostMicros: params.actualCostMicros,
    status: params.status,
  });
}
