export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type ProviderTierRole = "flagship" | "mid" | "economical";

export type CapabilityTier = "frontier" | "strong_mid" | "economical";

export interface ModelCachingRule {
  supported: boolean;
  mode: "automatic" | "explicit" | "implicit" | "none";
  writePerMillionUsd: number | null;
  readPerMillionUsd: number | null;
  storagePerMillionPerHourUsd?: number | null;
  minTokens: number | null;
  stacksWithBatch: boolean;
  notes: string;
}

export interface ModelBatchRule {
  supported: boolean;
  discountMultiplier: number | null; // e.g. 0.5 means 50% of standard price
  inputPerMillionUsd: number | null;
  outputPerMillionUsd: number | null;
  notes: string;
}

export interface ModelCatalogEntry {
  id: string;
  provider: ProviderId;
  providerName: string;
  modelName: string;
  apiModelId: string;
  providerTier: ProviderTierRole;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  longContextThresholdTokens?: number;
  longContextInputPerMillionUsd?: number;
  longContextOutputPerMillionUsd?: number;
  contextWindow: number;
  caching: ModelCachingRule;
  batch: ModelBatchRule;
  officialPricingUrl: string;
  lastVerifiedDate: string;
  pricingNotes: string;
}

export interface TaskTierPlacement {
  modelId: string;
  taskType: TaskType;
  tier: CapabilityTier;
  evidenceSummary: string;
  evidenceUrl: string;
  uncertaintyNote: string;
  lastCheckedDate: string;
}
