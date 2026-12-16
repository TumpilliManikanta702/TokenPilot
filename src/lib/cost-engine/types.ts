import type {
  CapabilityTier,
  ModelCatalogEntry,
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/models/types";
import type { WorkloadLineInput } from "@/lib/validation/workload";

export interface CostEngineOptions {
  routingSplitPct?: number;
  includeCommittedCapacity?: boolean;
}

export interface EffectiveRates {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  usedLongContextRate: boolean;
  longContextNote: string | null;
}

export interface ModelAlternativeOption {
  modelId: string;
  provider: ProviderId;
  providerName: string;
  modelName: string;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  estimatedMonthlyCostUsd: number;
  monthlySavingsVsCurrentUsd: number;
  capabilityTier: CapabilityTier;
  tradeOff: string;
  qualificationReason: string;
  officialPricingUrl: string;
  evidenceUrl: string;
  isCurrent: boolean;
  isRecommended: boolean;
}

export interface CachingEvaluation {
  applied: boolean;
  eligibleTokensPerRequest: number;
  minTokensRequired: number | null;
  syncSharePct: number;
  savingsUsd: number;
  explanation: string;
}

export interface BatchEvaluation {
  applied: boolean;
  batchSharePct: number;
  savingsUsd: number;
  explanation: string;
}

export interface RoutingEvaluation {
  applied: boolean;
  routedModelId: string | null;
  routedModelName: string | null;
  routedShareOfTotalPct: number;
  savingsUsd: number;
  explanation: string;
}

export interface CommittedCapacityEvaluation {
  applied: boolean;
  discountPct: number;
  savingsUsd: number;
  label: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  input: WorkloadLineInput;
  currentModel: ModelCatalogEntry;
  recommendedModel: ModelCatalogEntry;
  currentMonthlyCostUsd: number;
  costAfterDowngradeUsd: number;
  costAfterCachingUsd: number;
  costAfterBatchUsd: number;
  costAfterRoutingUsd: number;
  finalOptimizedCostUsd: number;
  totalMonthlySavingsUsd: number;
  totalAnnualSavingsUsd: number;
  savingsPercentage: number;
  levers: {
    downgradeUsd: number;
    cachingUsd: number;
    batchUsd: number;
    routingUsd: number;
    committedCapacityUsd: number;
  };
  downgradeReason: string;
  qualityTradeOff: string;
  caching: CachingEvaluation;
  batch: BatchEvaluation;
  routing: RoutingEvaluation;
  committedCapacity: CommittedCapacityEvaluation;
  topAlternatives: ModelAlternativeOption[];
  assumptions: string[];
  pricingSources: Array<{
    providerName: string;
    modelName: string;
    officialPricingUrl: string;
    lastVerifiedDate: string;
  }>;
}

export interface WaterfallStep {
  key:
    | "baseline"
    | "downgrade"
    | "caching"
    | "batch"
    | "routing"
    | "committed_capacity"
    | "optimized";
  label: string;
  amountUsd: number;
  deltaUsd: number;
  description: string;
}

export interface OptimizationReportResult {
  pricingSnapshotVersion: string;
  pricingVerifiedAt: string;
  totalCurrentMonthlyUsd: number;
  totalOptimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPercentage: number;
  leverTotals: {
    downgradeUsd: number;
    cachingUsd: number;
    batchUsd: number;
    routingUsd: number;
    committedCapacityUsd: number;
  };
  waterfall: WaterfallStep[];
  lines: LineOptimizationResult[];
  assumptions: string[];
  limitations: string[];
  pricingReferences: Array<{
    providerName: string;
    modelName: string;
    officialPricingUrl: string;
    lastVerifiedDate: string;
  }>;
  reconciliationDiffUsd: number;
  metadata: {
    routingSplitPct: number;
    includeCommittedCapacity: boolean;
    taskTypesPresent: TaskType[];
    qualityRequirementsPresent: QualityRequirement[];
  };
}
