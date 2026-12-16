import { fromMicros } from "./precision";
import type { CommittedCapacityEvaluation } from "./types";

export const METERLINE_COMMITTED_DISCOUNT_PCT = 20;
export const METERLINE_COMMITTED_LABEL =
  "Illustrative Meterline committed-capacity discount: 20% assumption.";

export interface CommittedStepResult {
  finalOptimizedMicros: number;
  committedSavingsMicros: number;
  evaluation: CommittedCapacityEvaluation;
}

export function evaluateCommittedCapacity(
  costAfterRoutingMicros: number,
  includeCommittedCapacity: boolean,
): CommittedStepResult {
  if (!includeCommittedCapacity || costAfterRoutingMicros <= 0) {
    return {
      finalOptimizedMicros: costAfterRoutingMicros,
      committedSavingsMicros: 0,
      evaluation: {
        applied: false,
        discountPct: METERLINE_COMMITTED_DISCOUNT_PCT,
        savingsUsd: 0,
        label: METERLINE_COMMITTED_LABEL,
      },
    };
  }

  const committedSavingsMicros = Math.round(
    costAfterRoutingMicros * (METERLINE_COMMITTED_DISCOUNT_PCT / 100),
  );
  const finalOptimizedMicros = Math.max(
    0,
    costAfterRoutingMicros - committedSavingsMicros,
  );

  return {
    finalOptimizedMicros,
    committedSavingsMicros,
    evaluation: {
      applied: true,
      discountPct: METERLINE_COMMITTED_DISCOUNT_PCT,
      savingsUsd: fromMicros(committedSavingsMicros),
      label: METERLINE_COMMITTED_LABEL,
    },
  };
}
