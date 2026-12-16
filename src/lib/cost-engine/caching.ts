import type { ModelCatalogEntry } from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { getEffectiveListRates } from "./baseline";
import { computeTokenCostMicros, fromMicros } from "./precision";
import type { CachingEvaluation } from "./types";

const HOURS_PER_MONTH = 730;
// Conservative amortized cache miss/refresh assumption (95% cache hit rate on repeated prefix once warmed)
const DEFAULT_CACHE_HIT_RATIO = 0.95;

export interface CachingStepResult {
  costAfterCachingMicros: number;
  cachingSavingsMicros: number;
  syncUncachedTotalMicros: number;
  syncCachedTotalMicros: number;
  evaluation: CachingEvaluation;
}

export function evaluatePromptCaching(
  line: WorkloadLineInput,
  model: ModelCatalogEntry,
  syncShareRatio: number,
  costAfterDowngradeMicros: number,
): CachingStepResult {
  const rates = getEffectiveListRates(model, line.avgInputTokens);
  const syncRequests = line.monthlyRequests * syncShareRatio;
  const syncUncachedInputMicros = computeTokenCostMicros(
    syncRequests,
    line.avgInputTokens,
    rates.inputPerMillionUsd,
  );
  const syncOutputMicros = computeTokenCostMicros(
    syncRequests,
    line.avgOutputTokens,
    rates.outputPerMillionUsd,
  );
  const syncUncachedTotalMicros = syncUncachedInputMicros + syncOutputMicros;

  const prefixPct = line.repeatedPrefixPct / 100;
  const repeatedTokensPerRequest = Math.floor(line.avgInputTokens * prefixPct);
  const syncSharePct = Number((syncShareRatio * 100).toFixed(1));

  if (!model.caching.supported || model.caching.readPerMillionUsd === null) {
    return {
      costAfterCachingMicros: costAfterDowngradeMicros,
      cachingSavingsMicros: 0,
      syncUncachedTotalMicros,
      syncCachedTotalMicros: syncUncachedTotalMicros,
      evaluation: {
        applied: false,
        eligibleTokensPerRequest: repeatedTokensPerRequest,
        minTokensRequired: model.caching.minTokens,
        syncSharePct,
        savingsUsd: 0,
        explanation: `${model.modelName} does not publish prompt caching support (${model.caching.notes}).`,
      },
    };
  }

  if (syncRequests <= 0 || prefixPct <= 0) {
    return {
      costAfterCachingMicros: costAfterDowngradeMicros,
      cachingSavingsMicros: 0,
      syncUncachedTotalMicros,
      syncCachedTotalMicros: syncUncachedTotalMicros,
      evaluation: {
        applied: false,
        eligibleTokensPerRequest: repeatedTokensPerRequest,
        minTokensRequired: model.caching.minTokens,
        syncSharePct,
        savingsUsd: 0,
        explanation:
          syncRequests <= 0
            ? "100% of traffic is allocated to Batch processing; prompt caching is not stacked onto batch traffic."
            : "Repeated-prefix percentage is 0%, so no static prefix is available to cache.",
      },
    };
  }

  const minTokens = model.caching.minTokens ?? 1;
  if (repeatedTokensPerRequest < minTokens) {
    return {
      costAfterCachingMicros: costAfterDowngradeMicros,
      cachingSavingsMicros: 0,
      syncUncachedTotalMicros,
      syncCachedTotalMicros: syncUncachedTotalMicros,
      evaluation: {
        applied: false,
        eligibleTokensPerRequest: repeatedTokensPerRequest,
        minTokensRequired: minTokens,
        syncSharePct,
        savingsUsd: 0,
        explanation: `Repeated prefix (${repeatedTokensPerRequest.toLocaleString("en-US")} tokens) is below ${model.modelName}'s ${minTokens.toLocaleString("en-US")}-token minimum cache threshold.`,
      },
    };
  }

  // Model conservative read vs write split on repeated prefix
  const writeRate =
    model.caching.writePerMillionUsd ?? rates.inputPerMillionUsd;
  let readRate = model.caching.readPerMillionUsd;
  // Handle Claude Haiku 5.5 >100K long-context multiplier for cache reads proportionally
  if (rates.usedLongContextRate && model.inputPerMillionUsd > 0) {
    readRate =
      model.caching.readPerMillionUsd *
      (rates.inputPerMillionUsd / model.inputPerMillionUsd);
  }

  const effectiveHitRatio =
    syncRequests < 20
      ? Math.max(0, (syncRequests - 1) / syncRequests)
      : DEFAULT_CACHE_HIT_RATIO;
  const writeRatio = 1 - effectiveHitRatio;

  const uncachedPrefixMicros = computeTokenCostMicros(
    syncRequests,
    repeatedTokensPerRequest,
    rates.inputPerMillionUsd,
  );
  const cachedReadMicros = computeTokenCostMicros(
    syncRequests * effectiveHitRatio,
    repeatedTokensPerRequest,
    readRate,
  );
  const cachedWriteMicros = computeTokenCostMicros(
    syncRequests * writeRatio,
    repeatedTokensPerRequest,
    writeRate,
  );
  const storageMicros =
    model.caching.storagePerMillionPerHourUsd &&
    model.caching.storagePerMillionPerHourUsd > 0
      ? computeTokenCostMicros(
          HOURS_PER_MONTH,
          repeatedTokensPerRequest,
          model.caching.storagePerMillionPerHourUsd,
        )
      : 0;

  const netCachedPrefixMicros =
    cachedReadMicros + cachedWriteMicros + storageMicros;

  if (netCachedPrefixMicros >= uncachedPrefixMicros) {
    return {
      costAfterCachingMicros: costAfterDowngradeMicros,
      cachingSavingsMicros: 0,
      syncUncachedTotalMicros,
      syncCachedTotalMicros: syncUncachedTotalMicros,
      evaluation: {
        applied: false,
        eligibleTokensPerRequest: repeatedTokensPerRequest,
        minTokensRequired: minTokens,
        syncSharePct,
        savingsUsd: 0,
        explanation: `Cache write and storage overhead ($${fromMicros(netCachedPrefixMicros).toFixed(2)}/mo) meets or exceeds standard prefix input cost ($${fromMicros(uncachedPrefixMicros).toFixed(2)}/mo) at this volume.`,
      },
    };
  }

  const savingsMicros = uncachedPrefixMicros - netCachedPrefixMicros;
  const costAfterCachingMicros = Math.max(
    0,
    costAfterDowngradeMicros - savingsMicros,
  );
  const syncCachedTotalMicros = Math.max(
    0,
    syncUncachedTotalMicros - savingsMicros,
  );

  return {
    costAfterCachingMicros,
    cachingSavingsMicros: savingsMicros,
    syncUncachedTotalMicros,
    syncCachedTotalMicros,
    evaluation: {
      applied: true,
      eligibleTokensPerRequest: repeatedTokensPerRequest,
      minTokensRequired: minTokens,
      syncSharePct,
      savingsUsd: fromMicros(savingsMicros),
      explanation: `Applied ${model.caching.mode} prompt caching to ${repeatedTokensPerRequest.toLocaleString("en-US")} repeated tokens across ${syncSharePct}% synchronous traffic (${Math.round(effectiveHitRatio * 100)}% read hit rate at $${readRate.toFixed(4)}/M vs $${rates.inputPerMillionUsd}/M standard).`,
    },
  };
}
