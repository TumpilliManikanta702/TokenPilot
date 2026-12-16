import { MODEL_REGISTRY } from "@/lib/models/registry";
import {
  getModelTaskTier,
  getTaskTierPlacement,
  isModelEligibleForQuality,
} from "@/lib/models/tiers";
import type { ModelCatalogEntry } from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { calculateStandardMonthlyMicros, getEffectiveListRates } from "./baseline";
import { fromMicros } from "./precision";
import type { ModelAlternativeOption } from "./types";

export interface DowngradeResult {
  recommendedModel: ModelCatalogEntry;
  costAfterDowngradeMicros: number;
  downgradeSavingsMicros: number;
  downgradeReason: string;
  qualityTradeOff: string;
  topAlternatives: ModelAlternativeOption[];
}

export function evaluateModelDowngrade(
  line: WorkloadLineInput,
  currentModel: ModelCatalogEntry,
  currentBaselineMicros: number,
): DowngradeResult {
  const candidates = MODEL_REGISTRY.filter(
    (candidate) =>
      line.avgInputTokens <= candidate.contextWindow &&
      isModelEligibleForQuality(
        candidate.id,
        line.taskType,
        line.qualityRequirement,
      ),
  ).map((candidate) => {
    const cost = calculateStandardMonthlyMicros(
      candidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    return {
      model: candidate,
      costMicros: cost.totalMicros,
      rates: cost.rates,
    };
  });

  candidates.sort((a, b) => {
    if (a.costMicros !== b.costMicros) {
      return a.costMicros - b.costMicros;
    }
    if (a.model.provider === currentModel.provider && b.model.provider !== currentModel.provider) {
      return -1;
    }
    if (b.model.provider === currentModel.provider && a.model.provider !== currentModel.provider) {
      return 1;
    }
    return a.model.id.localeCompare(b.model.id);
  });

  const bestCandidate = candidates[0];
  let recommendedModel = currentModel;
  let costAfterDowngradeMicros = currentBaselineMicros;
  let downgradeSavingsMicros = 0;

  if (
    bestCandidate &&
    bestCandidate.costMicros < currentBaselineMicros &&
    bestCandidate.model.id !== currentModel.id
  ) {
    recommendedModel = bestCandidate.model;
    costAfterDowngradeMicros = bestCandidate.costMicros;
    downgradeSavingsMicros = currentBaselineMicros - bestCandidate.costMicros;
  }

  const placement = getTaskTierPlacement(recommendedModel.id, line.taskType);
  const currentTier = getModelTaskTier(currentModel.id, line.taskType);
  const recommendedTier = getModelTaskTier(recommendedModel.id, line.taskType);

  let downgradeReason: string;
  let qualityTradeOff: string;

  if (downgradeSavingsMicros > 0) {
    const currentEffective = getEffectiveListRates(
      currentModel,
      line.avgInputTokens,
    );
    const recommendedEffective = getEffectiveListRates(
      recommendedModel,
      line.avgInputTokens,
    );
    downgradeReason = `${recommendedModel.modelName} satisfies "${line.qualityRequirement.replace(/_/g, " ")}" for ${line.taskType.replace(/_/g, " ")} at $${recommendedEffective.inputPerMillionUsd}/M input and $${recommendedEffective.outputPerMillionUsd}/M output vs ${currentModel.modelName} ($${currentEffective.inputPerMillionUsd}/M in, $${currentEffective.outputPerMillionUsd}/M out).`;
    qualityTradeOff =
      currentTier === recommendedTier
        ? `Stays in the same ${recommendedTier.replace("_", " ")} tier (${placement?.uncertaintyNote ?? "verify on your eval suite"}).`
        : `Moves from ${currentTier.replace("_", " ")} to ${recommendedTier.replace("_", " ")} tier. ${placement?.uncertaintyNote ?? ""}`;
  } else {
    downgradeReason =
      candidates.length <= 1
        ? `No cheaper quality-eligible model exists in the verified catalog under your "${line.qualityRequirement.replace(/_/g, " ")}" constraint and ${line.avgInputTokens.toLocaleString("en-US")}-token prompt size.`
        : `${currentModel.modelName} is already the lowest-cost quality-eligible option for this workload.`;
    qualityTradeOff = `Zero quality downgrade applied; ${currentModel.modelName} remains selected.`;
  }

  const topThree = candidates.slice(0, 3);
  const topAlternatives: ModelAlternativeOption[] = topThree.map((entry) => {
    const entryPlacement = getTaskTierPlacement(entry.model.id, line.taskType);
    const diffMicros = currentBaselineMicros - entry.costMicros;
    return {
      modelId: entry.model.id,
      provider: entry.model.provider,
      providerName: entry.model.providerName,
      modelName: entry.model.modelName,
      inputPerMillionUsd: entry.rates.inputPerMillionUsd,
      outputPerMillionUsd: entry.rates.outputPerMillionUsd,
      estimatedMonthlyCostUsd: fromMicros(entry.costMicros),
      monthlySavingsVsCurrentUsd: fromMicros(Math.max(0, diffMicros)),
      capabilityTier: getModelTaskTier(entry.model.id, line.taskType),
      tradeOff:
        entryPlacement?.uncertaintyNote ??
        "Validate latency and prompt adherence on representative production samples.",
      qualificationReason:
        entryPlacement?.evidenceSummary ??
        "Qualified by verified task tier placement.",
      officialPricingUrl: entry.model.officialPricingUrl,
      evidenceUrl:
        entryPlacement?.evidenceUrl ?? entry.model.officialPricingUrl,
      isCurrent: entry.model.id === currentModel.id,
      isRecommended: entry.model.id === recommendedModel.id,
    };
  });

  return {
    recommendedModel,
    costAfterDowngradeMicros,
    downgradeSavingsMicros,
    downgradeReason,
    qualityTradeOff,
    topAlternatives,
  };
}
