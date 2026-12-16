import type { ModelCatalogEntry } from "@/lib/models/types";
import type { EffectiveRates } from "./types";
import { computeTokenCostMicros } from "./precision";

export function getEffectiveListRates(
  model: ModelCatalogEntry,
  avgInputTokens: number,
): EffectiveRates {
  if (
    model.longContextThresholdTokens &&
    avgInputTokens > model.longContextThresholdTokens &&
    typeof model.longContextInputPerMillionUsd === "number" &&
    typeof model.longContextOutputPerMillionUsd === "number"
  ) {
    return {
      inputPerMillionUsd: model.longContextInputPerMillionUsd,
      outputPerMillionUsd: model.longContextOutputPerMillionUsd,
      usedLongContextRate: true,
      longContextNote: `${model.modelName} prompts above ${model.longContextThresholdTokens.toLocaleString("en-US")} input tokens use long-context pricing ($${model.longContextInputPerMillionUsd}/M in, $${model.longContextOutputPerMillionUsd}/M out).`,
    };
  }

  return {
    inputPerMillionUsd: model.inputPerMillionUsd,
    outputPerMillionUsd: model.outputPerMillionUsd,
    usedLongContextRate: false,
    longContextNote: null,
  };
}

export function calculateStandardMonthlyMicros(
  model: ModelCatalogEntry,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): {
  totalMicros: number;
  inputMicros: number;
  outputMicros: number;
  rates: EffectiveRates;
} {
  const rates = getEffectiveListRates(model, avgInputTokens);
  const inputMicros = computeTokenCostMicros(
    monthlyRequests,
    avgInputTokens,
    rates.inputPerMillionUsd,
  );
  const outputMicros = computeTokenCostMicros(
    monthlyRequests,
    avgOutputTokens,
    rates.outputPerMillionUsd,
  );

  return {
    totalMicros: inputMicros + outputMicros,
    inputMicros,
    outputMicros,
    rates,
  };
}
