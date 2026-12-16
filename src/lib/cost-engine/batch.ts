import type { ModelCatalogEntry } from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { getEffectiveListRates } from "./baseline";
import { computeTokenCostMicros, fromMicros } from "./precision";
import type { BatchEvaluation } from "./types";

export interface BatchStepResult {
  costAfterBatchMicros: number;
  batchSavingsMicros: number;
  batchFinalCostMicros: number;
  evaluation: BatchEvaluation;
}

export function evaluateBatchPricing(
  line: WorkloadLineInput,
  model: ModelCatalogEntry,
  batchShareRatio: number,
  costAfterCachingMicros: number,
): BatchStepResult {
  const batchSharePct = Number((batchShareRatio * 100).toFixed(1));

  if (line.batchEligiblePct <= 0) {
    return {
      costAfterBatchMicros: costAfterCachingMicros,
      batchSavingsMicros: 0,
      batchFinalCostMicros: 0,
      evaluation: {
        applied: false,
        batchSharePct: 0,
        savingsUsd: 0,
        explanation:
          "0% of requests were marked batch-eligible (real-time latency required).",
      },
    };
  }

  if (
    !model.batch.supported ||
    model.batch.discountMultiplier === null ||
    model.batch.inputPerMillionUsd === null ||
    model.batch.outputPerMillionUsd === null
  ) {
    return {
      costAfterBatchMicros: costAfterCachingMicros,
      batchSavingsMicros: 0,
      batchFinalCostMicros: 0,
      evaluation: {
        applied: false,
        batchSharePct: 0,
        savingsUsd: 0,
        explanation: `${model.modelName} does not support an async Batch API (${model.batch.notes}).`,
      },
    };
  }

  const rates = getEffectiveListRates(model, line.avgInputTokens);
  const batchRequests = line.monthlyRequests * batchShareRatio;
  const standardBatchSliceMicros =
    computeTokenCostMicros(
      batchRequests,
      line.avgInputTokens,
      rates.inputPerMillionUsd,
    ) +
    computeTokenCostMicros(
      batchRequests,
      line.avgOutputTokens,
      rates.outputPerMillionUsd,
    );

  // Scale batch price proportionally if long-context tier applies
  const batchInputRate = rates.usedLongContextRate
    ? rates.inputPerMillionUsd * model.batch.discountMultiplier
    : model.batch.inputPerMillionUsd;
  const batchOutputRate = rates.usedLongContextRate
    ? rates.outputPerMillionUsd * model.batch.discountMultiplier
    : model.batch.outputPerMillionUsd;

  const discountedBatchSliceMicros =
    computeTokenCostMicros(
      batchRequests,
      line.avgInputTokens,
      batchInputRate,
    ) +
    computeTokenCostMicros(
      batchRequests,
      line.avgOutputTokens,
      batchOutputRate,
    );

  const savingsMicros = Math.max(
    0,
    standardBatchSliceMicros - discountedBatchSliceMicros,
  );
  const costAfterBatchMicros = Math.max(
    0,
    costAfterCachingMicros - savingsMicros,
  );

  return {
    costAfterBatchMicros,
    batchSavingsMicros: savingsMicros,
    batchFinalCostMicros: discountedBatchSliceMicros,
    evaluation: {
      applied: savingsMicros > 0,
      batchSharePct,
      savingsUsd: fromMicros(savingsMicros),
      explanation: `Shifted ${batchSharePct}% delay-tolerant requests to ${model.providerName} Batch API (${Math.round((1 - model.batch.discountMultiplier) * 100)}% discount: $${batchInputRate}/M in, $${batchOutputRate}/M out). Excluded from caching/routing to prevent double-counting.`,
    },
  };
}
