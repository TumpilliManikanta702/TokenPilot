import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/models/types";
import type { IntakeTrackableField } from "@/lib/ai/schemas";

export interface DraftWorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  modelId: string;
  monthlyRequests: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPct: number | null;
  batchEligiblePct: number | null;
  inferredFields: IntakeTrackableField[];
  missingFields: IntakeTrackableField[];
  confidenceNote?: string;
}

let lineCounter = 0;

export function createLineKey(): string {
  lineCounter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `line-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `line-${lineCounter}`;
}

export function createDefaultDraftLine(index = 1): DraftWorkloadLine {
  return {
    id: createLineKey(),
    label: index === 1 ? "Primary LLM Workload" : `Workload Line ${index}`,
    provider: "openai",
    modelId: "gpt-6.3-astra",
    monthlyRequests: 50_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 40,
    batchEligiblePct: 0,
    inferredFields: [],
    missingFields: [],
  };
}

export function createDuplicateDraftLine(
  target: DraftWorkloadLine,
): DraftWorkloadLine {
  return {
    ...target,
    id: createLineKey(),
    label: `${target.label} (Copy)`,
  };
}
