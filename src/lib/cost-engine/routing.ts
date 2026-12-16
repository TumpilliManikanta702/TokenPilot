import { MODEL_REGISTRY } from "@/lib/models/registry";
import type { ModelCatalogEntry, TaskType } from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";
import { calculateStandardMonthlyMicros } from "./baseline";
import { evaluatePromptCaching } from "./caching";
import { fromMicros } from "./precision";
import type { RoutingEvaluation } from "./types";

const ROUTABLE_TASKS_FOR_GOOD_ENOUGH = new Set<TaskType>([
  "chat",
  "classification_extraction",
  "summarisation",
  "rag_qa",
]);

export interface RoutingStepResult {
  costAfterRoutingMicros: number;
  routingSavingsMicros: number;
  evaluation: RoutingEvaluation;
}

export function evaluateIntelligentRouting(
  line: WorkloadLineInput,
  primaryModel: ModelCatalogEntry,
  syncShareRatio: number,
  syncCachedTotalMicros: number,
  costAfterBatchMicros: number,
  routingSplitPct: number,
): RoutingStepResult {
  const safeRoutingSplit = Math.min(100, Math.max(0, routingSplitPct));
  const routedShareOfTotalRatio = syncShareRatio * (safeRoutingSplit / 100);
  const routedShareOfTotalPct = Number(
    (routedShareOfTotalRatio * 100).toFixed(1),
  );

  if (safeRoutingSplit <= 0 || syncShareRatio <= 0) {
    return {
      costAfterRoutingMicros: costAfterBatchMicros,
      routingSavingsMicros: 0,
      evaluation: {
        applied: false,
        routedModelId: null,
        routedModelName: null,
        routedShareOfTotalPct: 0,
        savingsUsd: 0,
        explanation:
          syncShareRatio <= 0
            ? "All traffic is already allocated to Batch processing; no remaining synchronous traffic to route."
            : "Routing split is set to 0%.",
      },
    };
  }

  if (line.qualityRequirement === "must_stay_frontier") {
    return {
      costAfterRoutingMicros: costAfterBatchMicros,
      routingSavingsMicros: 0,
      evaluation: {
        applied: false,
        routedModelId: null,
        routedModelName: null,
        routedShareOfTotalPct: 0,
        savingsUsd: 0,
        explanation:
          "Intelligent routing is disabled because quality requirement is 'Must stay frontier'.",
      },
    };
  }

  if (
    line.qualityRequirement === "good_enough" &&
    !ROUTABLE_TASKS_FOR_GOOD_ENOUGH.has(line.taskType)
  ) {
    return {
      costAfterRoutingMicros: costAfterBatchMicros,
      routingSavingsMicros: 0,
      evaluation: {
        applied: false,
        routedModelId: null,
        routedModelName: null,
        routedShareOfTotalPct: 0,
        savingsUsd: 0,
        explanation: `Economical routing is skipped for ${line.taskType.replace(/_/g, " ")} under 'Good enough' to avoid tool-use and multi-file reasoning regressions.`,
      },
    };
  }

  // Primary model's post-caching cost on the exact slice that would be routed
  const primaryRoutedSliceMicros = Math.round(
    syncCachedTotalMicros * (safeRoutingSplit / 100),
  );

  const routingCandidates = MODEL_REGISTRY.filter((candidate) => {
    if (candidate.id === primaryModel.id) return false;
    if (line.avgInputTokens > candidate.contextWindow) return false;
    return true;
  }).map((candidate) => {
    const base = calculateStandardMonthlyMicros(
      candidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens,
    );
    const cachedCandidate = evaluatePromptCaching(
      line,
      candidate,
      routedShareOfTotalRatio,
      Math.round(base.totalMicros * routedShareOfTotalRatio),
    );
    return {
      model: candidate,
      routedSliceMicros: cachedCandidate.syncCachedTotalMicros,
    };
  });

  routingCandidates.sort((a, b) => a.routedSliceMicros - b.routedSliceMicros);
  const bestRoute = routingCandidates[0];

  if (!bestRoute || bestRoute.routedSliceMicros >= primaryRoutedSliceMicros) {
    return {
      costAfterRoutingMicros: costAfterBatchMicros,
      routingSavingsMicros: 0,
      evaluation: {
        applied: false,
        routedModelId: null,
        routedModelName: null,
        routedShareOfTotalPct: 0,
        savingsUsd: 0,
        explanation: `${primaryModel.modelName} is already as cheap as or cheaper than eligible routing alternatives on the synchronous slice.`,
      },
    };
  }

  const routingSavingsMicros = Math.max(
    0,
    primaryRoutedSliceMicros - bestRoute.routedSliceMicros,
  );
  const costAfterRoutingMicros = Math.max(
    0,
    costAfterBatchMicros - routingSavingsMicros,
  );

  return {
    costAfterRoutingMicros,
    routingSavingsMicros,
    evaluation: {
      applied: true,
      routedModelId: bestRoute.model.id,
      routedModelName: bestRoute.model.modelName,
      routedShareOfTotalPct,
      savingsUsd: fromMicros(routingSavingsMicros),
      explanation: `Assumed ${safeRoutingSplit}% of remaining synchronous requests (${routedShareOfTotalPct}% of total traffic) route to ${bestRoute.model.modelName}; remaining ${Number((syncShareRatio * (100 - safeRoutingSplit)).toFixed(1))}% stays on ${primaryModel.modelName}. Net delta calculated against post-caching cost so savings are never double-counted.`,
    },
  };
}
