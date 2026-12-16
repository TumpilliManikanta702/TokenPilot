import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import type { OptimizationReportResult } from "@/lib/cost-engine/types";
import { getDb, reports, workloadLines } from "@/lib/db";
import type { WorkloadLineInput } from "@/lib/validation/workload";

export interface PublicReportRecord {
  publicId: string;
  pricingSnapshotVersion: string;
  pricingVerifiedAt: string;
  inputMode: "manual" | "ai_intake";
  createdAt: string;
  result: OptimizationReportResult;
}

export function generatePublicReportId(): string {
  // 10-byte URL-safe hex/base64url token prefixed with tp_
  return `tp_${randomBytes(8).toString("hex")}`;
}

export async function saveReportToDatabase(params: {
  inputMode: "manual" | "ai_intake";
  lines: WorkloadLineInput[];
  result: OptimizationReportResult;
}): Promise<{ publicId: string; reportUuid: string } | null> {
  const db = getDb();
  if (!db) return null;

  const publicId = generatePublicReportId();

  const inserted = await db
    .insert(reports)
    .values({
      publicId,
      pricingSnapshotVersion: params.result.pricingSnapshotVersion,
      pricingVerifiedAt: params.result.pricingVerifiedAt,
      inputMode: params.inputMode,
      totalCurrentMonthlyUsd: params.result.totalCurrentMonthlyUsd.toFixed(4),
      totalOptimizedMonthlyUsd:
        params.result.totalOptimizedMonthlyUsd.toFixed(4),
      monthlySavingsUsd: params.result.monthlySavingsUsd.toFixed(4),
      annualSavingsUsd: params.result.annualSavingsUsd.toFixed(4),
      savingsPercentage: params.result.savingsPercentage.toFixed(2),
      resultPayload: params.result,
    })
    .returning({ id: reports.id, publicId: reports.publicId });

  const reportRow = inserted[0];
  if (!reportRow) {
    throw new Error("Failed to insert report row into PostgreSQL");
  }

  if (params.lines.length > 0) {
    await db.insert(workloadLines).values(
      params.lines.map((line, index) => ({
        reportId: reportRow.id,
        lineOrder: index + 1,
        label: line.label,
        provider: line.provider,
        modelId: line.modelId,
        monthlyRequests: line.monthlyRequests,
        avgInputTokens: line.avgInputTokens,
        avgOutputTokens: line.avgOutputTokens,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        repeatedPrefixPct: line.repeatedPrefixPct.toFixed(2),
        batchEligiblePct: line.batchEligiblePct.toFixed(2),
        inferredFields: line.inferredFields ?? [],
      })),
    );
  }

  return { publicId: reportRow.publicId, reportUuid: reportRow.id };
}

export async function getPublicReportById(
  publicId: string,
): Promise<PublicReportRecord | null> {
  if (!publicId || publicId.length > 32) return null;
  const db = getDb();
  if (!db) return null;

  const rows = await db
    .select({
      publicId: reports.publicId,
      pricingSnapshotVersion: reports.pricingSnapshotVersion,
      pricingVerifiedAt: reports.pricingVerifiedAt,
      inputMode: reports.inputMode,
      resultPayload: reports.resultPayload,
      createdAt: reports.createdAt,
    })
    .from(reports)
    .where(eq(reports.publicId, publicId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    publicId: row.publicId,
    pricingSnapshotVersion: row.pricingSnapshotVersion,
    pricingVerifiedAt: row.pricingVerifiedAt,
    inputMode: row.inputMode === "ai_intake" ? "ai_intake" : "manual",
    createdAt: row.createdAt.toISOString(),
    result: row.resultPayload,
  };
}
