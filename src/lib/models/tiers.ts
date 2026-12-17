import type {
  CapabilityTier,
  QualityRequirement,
  TaskTierPlacement,
  TaskType,
} from "./types";
import { PRICING_LAST_VERIFIED_DATE } from "./registry";

const EVIDENCE_URL_ARENA = "https://lmarena.ai/leaderboard";
const EVIDENCE_URL_AA = "https://artificialanalysis.ai/leaderboards/models";

interface ModelTaskProfile {
  tierByTask: Record<TaskType, CapabilityTier>;
  evidenceSummary: string;
  evidenceUrl: string;
  uncertaintyNote: string;
}

export const MODEL_TASK_PROFILES: Record<string, ModelTaskProfile> = {
  "gpt-6.3-astra": {
    tierByTask: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    evidenceSummary:
      "Top tier across LMArena human preference and Artificial Analysis Intelligence Index (64.0 Max) for multi-step coding, reasoning, and tool use.",
    evidenceUrl: EVIDENCE_URL_AA,
    uncertaintyNote:
      "Highest OpenAI per-token cost; frequently overprovisioned for deterministic extraction or single-turn chat.",
  },
  "gpt-6.2-astra": {
    tierByTask: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    evidenceSummary:
      "Frontier GPT-6 Astra release in top Artificial Analysis Intelligence Index bracket alongside GPT-6.3 Astra and Claude Opus 5.5.",
    evidenceUrl: EVIDENCE_URL_AA,
    uncertaintyNote:
      "Same list pricing as GPT-6.3 Astra ($8/$40); check GPT-6.3 Astra or Claude Opus 5.5 before renewing legacy snapshots.",
  },
  "gpt-6.2-sol": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "strong_mid",
    },
    evidenceSummary:
      "High-efficiency GPT-6 workhorse delivering strong quality across chat, coding, and RAG at 4x lower list cost than Astra.",
    evidenceUrl: "https://developers.openai.com/api/docs/pricing",
    uncertaintyNote:
      "Sits in the strong_mid bracket below GPT-6.3 Astra and Claude Opus 5.5 on hardest multi-step coding/reasoning evals.",
  },
  "gpt-6.1-terra": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "economical",
      rag_qa: "strong_mid",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Balanced $1/$5 GPT-6 tier well suited to multimodal chat, summarisation, and RAG.",
    evidenceUrl: "https://developers.openai.com/api/docs/pricing",
    uncertaintyNote:
      "Verify complex repository-level coding and multi-step tool chains against Sol or Astra before migrating.",
  },
  "gpt-6-luna": {
    tierByTask: {
      chat: "economical",
      classification_extraction: "strong_mid",
      summarisation: "economical",
      code_generation: "economical",
      rag_qa: "economical",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "High accuracy on structured JSON extraction and single-turn classification at 80x lower price than Astra.",
    evidenceUrl: "https://developers.openai.com/api/docs/pricing",
    uncertaintyNote:
      "Not recommended for complex multi-step planning or ambiguous legal/code reasoning without eval verification.",
  },
  "claude-opus-5-5": {
    tierByTask: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    evidenceSummary:
      "Consistently ranked in the top Artificial Analysis Intelligence Index bracket (~59–65) for long-context reasoning, coding, and agentic adherence.",
    evidenceUrl: EVIDENCE_URL_AA,
    uncertaintyNote:
      "Half the list price of GPT-6.3/6.2 Astra ($4/$20 vs $8/$40) while remaining inside the verified SOTA frontier bracket.",
  },
  "claude-sonnet-5-5": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "strong_mid",
    },
    evidenceSummary:
      "Balanced mid-tier Anthropic model for production coding, RAG synthesis, and customer chat workflows.",
    evidenceUrl: "https://www.anthropic.com/pricing",
    uncertaintyNote:
      "Strong default replacement for Opus/Astra on 'good enough' workloads; trails Opus 5.5 on hardest frontier tasks.",
  },
  "claude-haiku-5-5": {
    tierByTask: {
      chat: "economical",
      classification_extraction: "strong_mid",
      summarisation: "economical",
      code_generation: "economical",
      rag_qa: "economical",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Fast, low-cost model well suited to classification, routing classifiers, and templated extraction under 100K input tokens.",
    evidenceUrl: "https://www.anthropic.com/pricing",
    uncertaintyNote:
      "Input pricing jumps 5x above 100K tokens ($0.50/$2.50), reducing its advantage for huge single-prompt RAG.",
  },
  "gemini-4-carbon": {
    tierByTask: {
      chat: "frontier",
      classification_extraction: "frontier",
      summarisation: "frontier",
      code_generation: "frontier",
      rag_qa: "frontier",
      agentic_multistep: "frontier",
    },
    evidenceSummary:
      "Frontier Gemini 4 flagship (60.0–62.0 Artificial Analysis Intelligence Index) with unified 1M context and multimodal reasoning.",
    evidenceUrl: EVIDENCE_URL_AA,
    uncertaintyNote:
      "Thinking tokens count as output tokens; real cost can increase on reasoning-heavy prompts if thinking budget is uncapped.",
  },
  "gemini-4-hydrogen": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "strong_mid",
    },
    evidenceSummary:
      "High-value mid-tier Gemini 4 model preserving 1M unified context at $1.50/$7.50 per million tokens.",
    evidenceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    uncertaintyNote:
      "Implicit caching requires >= 4,096 prefix tokens; short system prompts do not receive caching discounts.",
  },
  "gemini-3.5-flash-lite": {
    tierByTask: {
      chat: "economical",
      classification_extraction: "strong_mid",
      summarisation: "economical",
      code_generation: "economical",
      rag_qa: "economical",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Optimized for subagents, classification, and fast document parsing with 1M context.",
    evidenceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    uncertaintyNote:
      "Higher output price ($2.50/M) than GPT-6 Luna ($0.50/M) makes it less optimal for verbose generation workloads.",
  },
  "mistral-large-4": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "strong_mid",
    },
    evidenceSummary:
      "Competitive open-weight MoE excelling in multilingual RAG, enterprise chat, and domain synthesis at $0.70/$2.10.",
    evidenceUrl: "https://mistral.ai/pricing",
    uncertaintyNote:
      "Ranked below GPT-6.3 Astra, Claude Opus 5.5, and Gemini 4 Carbon on Artificial Analysis composite frontier scores; suited for 'good enough' rather than strict frontier parity.",
  },
  "mistral-small-4": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "economical",
      rag_qa: "strong_mid",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Hybrid instruct/reasoning 256K MoE well suited for structured classification, summarisation, and mid-tier chat.",
    evidenceUrl: "https://mistral.ai/pricing",
    uncertaintyNote:
      "No published prompt caching support; evaluate batch savings instead for offline jobs.",
  },
  "ministral-3-3b": {
    tierByTask: {
      chat: "economical",
      classification_extraction: "economical",
      summarisation: "economical",
      code_generation: "economical",
      rag_qa: "economical",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Ultra-low-cost 3B model for simple binary classification, keyword routing, and boilerplate extraction.",
    evidenceUrl: "https://mistral.ai/pricing",
    uncertaintyNote:
      "Small parameter count limits nuanced multi-constraint instruction following.",
  },
  "deepseek-v4-pro": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "strong_mid",
    },
    evidenceSummary:
      "High-efficiency coding and mathematical reasoning performance at $1.32/$3.96 peak pricing.",
    evidenceUrl: EVIDENCE_URL_ARENA,
    uncertaintyNote:
      "Text-only input; check data residency & compliance policies before routing regulated PII workloads, and validate vs Opus 5.5/Astra for strict frontier parity.",
  },
  "deepseek-flash": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "economical",
      rag_qa: "strong_mid",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "DeepSeek-V4.1-Flash provides strong price-to-intelligence ratio with 98% cache-hit savings.",
    evidenceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    uncertaintyNote:
      "No async Batch API; cost optimization relies on automatic caching and Off-Peak UTC scheduling.",
  },
  "qwen-3.8-27b": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "strong_mid",
      rag_qa: "strong_mid",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "Strong open-weight 27B model hosted on Groq LPU for low-latency reasoning and structured tasks.",
    evidenceUrl: "https://groq.com/pricing",
    uncertaintyNote:
      "131K context limit and lack of prompt caching limit savings on long repeated system prompts.",
  },
  "gpt-oss-120b": {
    tierByTask: {
      chat: "strong_mid",
      classification_extraction: "strong_mid",
      summarisation: "strong_mid",
      code_generation: "economical",
      rag_qa: "strong_mid",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "120B open-weight model offering fast Groq throughput at $0.33/$0.71 with automatic prefix caching.",
    evidenceUrl: "https://groq.com/pricing",
    uncertaintyNote:
      "Not a frontier replacement for deep multi-file coding or complex tool-use chains.",
  },
  "gpt-oss-20b": {
    tierByTask: {
      chat: "economical",
      classification_extraction: "strong_mid",
      summarisation: "economical",
      code_generation: "economical",
      rag_qa: "economical",
      agentic_multistep: "economical",
    },
    evidenceSummary:
      "20B open-weight model optimized for high-speed extraction, classification, and intent routing.",
    evidenceUrl: "https://groq.com/pricing",
    uncertaintyNote:
      "Best suited for constrained schemas and routing rather than open-ended synthesis.",
  },
};

const TIER_ALLOWANCE: Record<QualityRequirement, Set<CapabilityTier>> = {
  must_stay_frontier: new Set<CapabilityTier>(["frontier"]),
  good_enough: new Set<CapabilityTier>(["frontier", "strong_mid"]),
  cheapest_that_works: new Set<CapabilityTier>([
    "frontier",
    "strong_mid",
    "economical",
  ]),
};

export function getModelTaskTier(
  modelId: string,
  taskType: TaskType,
): CapabilityTier {
  const profile = MODEL_TASK_PROFILES[modelId];
  return profile ? profile.tierByTask[taskType] : "economical";
}

export function isModelEligibleForQuality(
  modelId: string,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
): boolean {
  const tier = getModelTaskTier(modelId, taskType);
  return TIER_ALLOWANCE[qualityRequirement].has(tier);
}

export function getTaskTierPlacement(
  modelId: string,
  taskType: TaskType,
): TaskTierPlacement | null {
  const profile = MODEL_TASK_PROFILES[modelId];
  if (!profile) return null;
  return {
    modelId,
    taskType,
    tier: profile.tierByTask[taskType],
    evidenceSummary: profile.evidenceSummary,
    evidenceUrl: profile.evidenceUrl,
    uncertaintyNote: profile.uncertaintyNote,
    lastCheckedDate: PRICING_LAST_VERIFIED_DATE,
  };
}
