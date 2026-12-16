import {
  getModelById,
  PRICING_LAST_VERIFIED_DATE,
  PRICING_SNAPSHOT_VERSION,
} from "@/lib/models/registry";
import type { QualityRequirement, TaskType } from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { calculateStandardMonthlyMicros } from "./baseline";
import { evaluateBatchPricing } from "./batch";
import { evaluatePromptCaching } from "./caching";
import { evaluateCommittedCapacity, METERLINE_COMMITTED_LABEL } from "./committed";
import { evaluateModelDowngrade } from "./downgrade";
import { fromMicros, roundUsd } from "./precision";
import { evaluateIntelligentRouting } from "./routing";
import type {
  CostEngineOptions,
  LineOptimizationResult,
  OptimizationReportResult,
  WaterfallStep,
} from "./types";

export function calculateLineOptimization(
  line: WorkloadLineInput,
  options: Required<CostEngineOptions>,
): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId "${line.modelId}" in workload line "${line.label}"`);
  }

  // 1. Baseline monthly spend on current model
  const baseline = calculateStandardMonthlyMicros(
    currentModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const currentMonthlyMicros = baseline.totalMicros;

  // 2. Quality-eligible model downgrade
  const downgrade = evaluateModelDowngrade(
    line,
    currentModel,
    currentMonthlyMicros,
  );
  const selectedModel = downgrade.recommendedModel;

  // Mutually exclusive traffic split:
  // If selectedModel supports Batch API, batchEligiblePct goes strictly to Batch; remaining goes to sync (Caching + Routing).
  const batchShareRatio = selectedModel.batch.supported
    ? Math.min(1, Math.max(0, line.batchEligiblePct / 100))
    : 0;
  const syncShareRatio = Math.max(0, 1 - batchShareRatio);

  // 3. Prompt caching on synchronous traffic share
  const caching = evaluatePromptCaching(
    line,
    selectedModel,
    syncShareRatio,
    downgrade.costAfterDowngradeMicros,
  );

  // 4. Batch pricing on batch-eligible traffic share (disjoint from syncShare)
  const batch = evaluateBatchPricing(
    line,
    selectedModel,
    batchShareRatio,
    caching.costAfterCachingMicros,
  );

  // 5. Intelligent routing on remaining synchronous traffic share (net delta over post-caching cost)
  const routing = evaluateIntelligentRouting(
    line,
    selectedModel,
    syncShareRatio,
    caching.syncCachedTotalMicros,
    batch.costAfterBatchMicros,
    options.routingSplitPct,
  );

  // 6. Illustrative Meterline committed-capacity discount (20% assumption on remaining spend)
  const committed = evaluateCommittedCapacity(
    routing.costAfterRoutingMicros,
    options.includeCommittedCapacity,
  );

  const totalSavingsMicros = Math.max(
    0,
    currentMonthlyMicros - committed.finalOptimizedMicros,
  );
  const currentUsd = fromMicros(currentMonthlyMicros);
  const finalUsd = fromMicros(committed.finalOptimizedMicros);
  const totalSavingsUsd = fromMicros(totalSavingsMicros);
  const savingsPercentage =
    currentMonthlyMicros > 0
      ? roundUsd((totalSavingsMicros / currentMonthlyMicros) * 100, 1)
      : 0;

  const lineAssumptions: string[] = [];
  if (baseline.rates.longContextNote) {
    lineAssumptions.push(baseline.rates.longContextNote);
  }
  if (selectedModel.caching.stacksWithBatch && batchShareRatio > 0) {
    lineAssumptions.push(
      `${selectedModel.providerName} supports stacking caching with Batch on a best-effort basis; TokenPilot models caching conservatively on synchronous traffic only.`,
    );
  }
  lineAssumptions.push(caching.evaluation.explanation);
  lineAssumptions.push(batch.evaluation.explanation);
  lineAssumptions.push(routing.evaluation.explanation);
  if (committed.evaluation.applied) {
    lineAssumptions.push(METERLINE_COMMITTED_LABEL);
  }

  const pricingSourcesMap = new Map<
    string,
    {
      providerName: string;
      modelName: string;
      officialPricingUrl: string;
      lastVerifiedDate: string;
    }
  >();
  for (const m of [currentModel, selectedModel]) {
    pricingSourcesMap.set(m.id, {
      providerName: m.providerName,
      modelName: m.modelName,
      officialPricingUrl: m.officialPricingUrl,
      lastVerifiedDate: m.lastVerifiedDate,
    });
  }

  return {
    lineId: line.id,
    label: line.label,
    input: line,
    currentModel,
    recommendedModel: selectedModel,
    currentMonthlyCostUsd: currentUsd,
    costAfterDowngradeUsd: fromMicros(downgrade.costAfterDowngradeMicros),
    costAfterCachingUsd: fromMicros(caching.costAfterCachingMicros),
    costAfterBatchUsd: fromMicros(batch.costAfterBatchMicros),
    costAfterRoutingUsd: fromMicros(routing.costAfterRoutingMicros),
    finalOptimizedCostUsd: finalUsd,
    totalMonthlySavingsUsd: totalSavingsUsd,
    totalAnnualSavingsUsd: fromMicros(totalSavingsMicros * 12),
    savingsPercentage,
    levers: {
      downgradeUsd: fromMicros(downgrade.downgradeSavingsMicros),
      cachingUsd: fromMicros(caching.cachingSavingsMicros),
      batchUsd: fromMicros(batch.batchSavingsMicros),
      routingUsd: fromMicros(routing.routingSavingsMicros),
      committedCapacityUsd: fromMicros(committed.committedSavingsMicros),
    },
    downgradeReason: downgrade.downgradeReason,
    qualityTradeOff: downgrade.qualityTradeOff,
    caching: caching.evaluation,
    batch: batch.evaluation,
    routing: routing.evaluation,
    committedCapacity: committed.evaluation,
    topAlternatives: downgrade.topAlternatives,
    assumptions: lineAssumptions,
    pricingSources: Array.from(pricingSourcesMap.values()),
  };
}

export function calculateOptimizationReport(
  lines: WorkloadLineInput[],
  rawOptions: CostEngineOptions = {},
): OptimizationReportResult {
  const options: Required<CostEngineOptions> = {
    routingSplitPct:
      typeof rawOptions.routingSplitPct === "number"
        ? Math.min(100, Math.max(0, rawOptions.routingSplitPct))
        : 30,
    includeCommittedCapacity:
      rawOptions.includeCommittedCapacity !== undefined
        ? rawOptions.includeCommittedCapacity
        : true,
  };

  if (lines.length === 0) {
    return {
      pricingSnapshotVersion: PRICING_SNAPSHOT_VERSION,
      pricingVerifiedAt: PRICING_LAST_VERIFIED_DATE,
      totalCurrentMonthlyUsd: 0,
      totalOptimizedMonthlyUsd: 0,
      monthlySavingsUsd: 0,
      annualSavingsUsd: 0,
      savingsPercentage: 0,
      leverTotals: {
        downgradeUsd: 0,
        cachingUsd: 0,
        batchUsd: 0,
        routingUsd: 0,
        committedCapacityUsd: 0,
      },
      waterfall: [],
      lines: [],
      assumptions: ["No workload lines were provided."],
      limitations: [
        "Financial estimates depend on representative token counts and published provider rates.",
      ],
      pricingReferences: [],
      reconciliationDiffUsd: 0,
      metadata: {
        routingSplitPct: options.routingSplitPct,
        includeCommittedCapacity: options.includeCommittedCapacity,
        taskTypesPresent: [],
        qualityRequirementsPresent: [],
      },
    };
  }

  const lineResults = lines.map((line) =>
    calculateLineOptimization(line, options),
  );

  // Sum in micro-dollars to avoid floating point drift
  const sumMicros = (getter: (item: LineOptimizationResult) => number) =>
    lineResults.reduce(
      (acc, item) => acc + Math.round(getter(item) * 1_000_000),
      0,
    );

  const totalCurrentMicros = sumMicros((r) => r.currentMonthlyCostUsd);
  const downgradeMicros = sumMicros((r) => r.levers.downgradeUsd);
  const cachingMicros = sumMicros((r) => r.levers.cachingUsd);
  const batchMicros = sumMicros((r) => r.levers.batchUsd);
  const routingMicros = sumMicros((r) => r.levers.routingUsd);
  const committedMicros = sumMicros((r) => r.levers.committedCapacityUsd);
  const totalOptimizedMicros = sumMicros((r) => r.finalOptimizedCostUsd);

  const monthlySavingsMicros = Math.max(
    0,
    totalCurrentMicros - totalOptimizedMicros,
  );
  const summedLeversMicros =
    downgradeMicros +
    cachingMicros +
    batchMicros +
    routingMicros +
    committedMicros;

  const reconciliationDiffUsd = fromMicros(
    Math.abs(monthlySavingsMicros - summedLeversMicros),
  );

  const afterDowngradeMicros = totalCurrentMicros - downgradeMicros;
  const afterCachingMicros = afterDowngradeMicros - cachingMicros;
  const afterBatchMicros = afterCachingMicros - batchMicros;
  const afterRoutingMicros = afterBatchMicros - routingMicros;

  const waterfall: WaterfallStep[] = [
    {
      key: "baseline",
      label: "Current Baseline",
      amountUsd: roundUsd(fromMicros(totalCurrentMicros), 2),
      deltaUsd: 0,
      description: "Unoptimized monthly spend at current model list rates.",
    },
    {
      key: "downgrade",
      label: "Model Downgrade",
      amountUsd: roundUsd(fromMicros(afterDowngradeMicros), 2),
      deltaUsd: -roundUsd(fromMicros(downgradeMicros), 2),
      description:
        "Switching to the cheapest quality-eligible model per workload.",
    },
    {
      key: "caching",
      label: "Prompt Caching",
      amountUsd: roundUsd(fromMicros(afterCachingMicros), 2),
      deltaUsd: -roundUsd(fromMicros(cachingMicros), 2),
      description:
        "95% cache hit assumption on repeated prefixes across synchronous traffic.",
    },
    {
      key: "batch",
      label: "Batch API",
      amountUsd: roundUsd(fromMicros(afterBatchMicros), 2),
      deltaUsd: -roundUsd(fromMicros(batchMicros), 2),
      description:
        "Provider async batch discounts on delay-tolerant request share.",
    },
    {
      key: "routing",
      label: "Smart Routing",
      amountUsd: roundUsd(fromMicros(afterRoutingMicros), 2),
      deltaUsd: -roundUsd(fromMicros(routingMicros), 2),
      description: `Routing ${options.routingSplitPct}% of eligible synchronous traffic to economical models.`,
    },
    {
      key: "committed_capacity",
      label: "Committed Capacity",
      amountUsd: roundUsd(fromMicros(totalOptimizedMicros), 2),
      deltaUsd: -roundUsd(fromMicros(committedMicros), 2),
      description: METERLINE_COMMITTED_LABEL,
    },
    {
      key: "optimized",
      label: "Optimized Spend",
      amountUsd: roundUsd(fromMicros(totalOptimizedMicros), 2),
      deltaUsd: 0,
      description: "Projected monthly inference spend after all levers.",
    },
  ];

  const pricingReferencesMap = new Map<
    string,
    {
      providerName: string;
      modelName: string;
      officialPricingUrl: string;
      lastVerifiedDate: string;
    }
  >();
  for (const lineResult of lineResults) {
    for (const ref of lineResult.pricingSources) {
      pricingReferencesMap.set(`${ref.providerName}:${ref.modelName}`, ref);
    }
    for (const alt of lineResult.topAlternatives) {
      pricingReferencesMap.set(`${alt.providerName}:${alt.modelName}`, {
        providerName: alt.providerName,
        modelName: alt.modelName,
        officialPricingUrl: alt.officialPricingUrl,
        lastVerifiedDate: PRICING_LAST_VERIFIED_DATE,
      });
    }
  }

  const taskTypesPresent = Array.from(
    new Set<TaskType>(lines.map((l) => l.taskType)),
  );
  const qualityRequirementsPresent = Array.from(
    new Set<QualityRequirement>(lines.map((l) => l.qualityRequirement)),
  );

  const globalAssumptions = [
    `Waterfall applies mutually exclusive traffic partitions: batch-eligible requests are excluded from prompt caching and routing so the same token is never discounted twice.`,
    `Prompt caching assumes 95% cache hit efficiency on repeated prefixes meeting each provider's minimum cacheable token floor (5% write/miss refresh overhead).`,
    `Intelligent routing assumes ${options.routingSplitPct}% of eligible synchronous requests route to an economical model when task type and quality constraints allow.`,
    options.includeCommittedCapacity
      ? METERLINE_COMMITTED_LABEL
      : "Committed-capacity discount excluded by configuration.",
  ];

  const limitations = [
    "This report is a deterministic financial estimate using published list prices as of " +
      PRICING_LAST_VERIFIED_DATE +
      ", not a billing guarantee.",
    "Reasoning models (e.g. Gemini 4 or DeepSeek thinking modes) bill hidden thinking tokens as output tokens; actual output volume may exceed visible response length.",
    "Cross-provider model tier placements rely on public leaderboards and vendor documentation; validate prompt accuracy on an internal eval set before switching production traffic.",
    "Meterline's 20% committed-capacity discount is an illustrative assignment assumption, not a publicly verified commercial offer.",
  ];

  const totalCurrentUsd = roundUsd(fromMicros(totalCurrentMicros), 2);
  const totalOptimizedUsd = roundUsd(fromMicros(totalOptimizedMicros), 2);
  const monthlySavingsUsd = roundUsd(fromMicros(monthlySavingsMicros), 2);

  return {
    pricingSnapshotVersion: PRICING_SNAPSHOT_VERSION,
    pricingVerifiedAt: PRICING_LAST_VERIFIED_DATE,
    totalCurrentMonthlyUsd: totalCurrentUsd,
    totalOptimizedMonthlyUsd: totalOptimizedUsd,
    monthlySavingsUsd,
    annualSavingsUsd: roundUsd(fromMicros(monthlySavingsMicros * 12), 2),
    savingsPercentage:
      totalCurrentMicros > 0
        ? roundUsd((monthlySavingsMicros / totalCurrentMicros) * 100, 1)
        : 0,
    leverTotals: {
      downgradeUsd: roundUsd(fromMicros(downgradeMicros), 2),
      cachingUsd: roundUsd(fromMicros(cachingMicros), 2),
      batchUsd: roundUsd(fromMicros(batchMicros), 2),
      routingUsd: roundUsd(fromMicros(routingMicros), 2),
      committedCapacityUsd: roundUsd(fromMicros(committedMicros), 2),
    },
    waterfall,
    lines: lineResults,
    assumptions: globalAssumptions,
    limitations,
    pricingReferences: Array.from(pricingReferencesMap.values()),
    reconciliationDiffUsd,
    metadata: {
      routingSplitPct: options.routingSplitPct,
      includeCommittedCapacity: options.includeCommittedCapacity,
      taskTypesPresent,
      qualityRequirementsPresent,
    },
  };
}
