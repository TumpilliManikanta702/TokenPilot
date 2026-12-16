import { getModelById } from "@/lib/models/registry";
import { getServerEnv } from "@/lib/env";
import {
  aiExtractionResponseSchema,
  type AiExtractedWorkloadItem,
  type AiExtractionResponse,
  type IntakeTrackableField,
  type NormalizedIntakeLine,
} from "./schemas";
import { buildIntakeSystemPrompt, buildIntakeUserPrompt } from "./prompts";

const GROQ_CHAT_COMPLETIONS_URL =
  "https://api.groq.com/openai/v1/chat/completions";
const INTAKE_TIMEOUT_MS = 12_000;
export const INTAKE_MAX_COMPLETION_TOKENS = 900;

export class AiIntakeError extends Error {
  readonly code:
    | "UNCONFIGURED"
    | "TIMEOUT"
    | "PROVIDER_ERROR"
    | "MALFORMED_JSON"
    | "SCHEMA_VALIDATION_FAILED";
  readonly status: number;

  constructor(
    code: AiIntakeError["code"],
    message: string,
    status = 502,
  ) {
    super(message);
    this.name = "AiIntakeError";
    this.code = code;
    this.status = status;
  }
}

export function stripMarkdownJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  return trimmed;
}

export function parseAndValidateAiJson(rawContent: string): AiExtractionResponse {
  const cleaned = stripMarkdownJsonFences(rawContent);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    throw new AiIntakeError(
      "MALFORMED_JSON",
      "The AI parser returned malformed JSON. Please review or enter your workload manually.",
      502,
    );
  }

  const validated = aiExtractionResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AiIntakeError(
      "SCHEMA_VALIDATION_FAILED",
      "The AI parser response failed schema validation. Falling back to manual entry.",
      502,
    );
  }

  return validated.data;
}

function normalizeModelReference(item: AiExtractedWorkloadItem): {
  provider: NormalizedIntakeLine["provider"];
  modelId: string | null;
  modelInferred: boolean;
} {
  if (!item.modelId) {
    return {
      provider: item.provider,
      modelId: null,
      modelInferred: item.inferredFields.includes("modelId"),
    };
  }

  const exact = getModelById(item.modelId);
  if (exact) {
    return {
      provider: exact.provider,
      modelId: exact.id,
      modelInferred: item.inferredFields.includes("modelId"),
    };
  }

  // Safely map well-known legacy aliases to the corresponding verified flagship/mid entry and mark as inferred
  const normalizedAlias = item.modelId.toLowerCase();
  if (normalizedAlias.includes("6.3") || normalizedAlias.includes("gpt-4") || normalizedAlias.includes("gpt-5")) {
    return { provider: "openai", modelId: "gpt-6.3-astra", modelInferred: true };
  }
  if (normalizedAlias.includes("terra")) {
    return { provider: "openai", modelId: "gpt-6.1-terra", modelInferred: true };
  }
  if (normalizedAlias.includes("opus")) {
    return { provider: "anthropic", modelId: "claude-opus-5-5", modelInferred: true };
  }
  if (normalizedAlias.includes("sonnet")) {
    return { provider: "anthropic", modelId: "claude-sonnet-5-5", modelInferred: true };
  }
  if (normalizedAlias.includes("haiku")) {
    return { provider: "anthropic", modelId: "claude-haiku-5-5", modelInferred: true };
  }
  if (normalizedAlias.includes("gemini") && normalizedAlias.includes("flash")) {
    return {
      provider: "google",
      modelId: "gemini-3.5-flash-lite",
      modelInferred: true,
    };
  }
  if (normalizedAlias.includes("gemini")) {
    return { provider: "google", modelId: "gemini-4-carbon", modelInferred: true };
  }

  return {
    provider: item.provider,
    modelId: null,
    modelInferred: false,
  };
}

export function normalizeExtractedWorkloads(
  validated: AiExtractionResponse,
): NormalizedIntakeLine[] {
  return validated.workloads.map((item, idx) => {
    const { provider, modelId, modelInferred } = normalizeModelReference(item);
    const inferredSet = new Set<IntakeTrackableField>(item.inferredFields);
    if (modelInferred && modelId) {
      inferredSet.add("modelId");
      inferredSet.add("provider");
    }
    if (!modelId) {
      inferredSet.delete("modelId");
    }

    const missingFields: IntakeTrackableField[] = [];
    if (!provider) missingFields.push("provider");
    if (!modelId) missingFields.push("modelId");
    if (item.monthlyRequests === null) missingFields.push("monthlyRequests");
    if (item.avgInputTokens === null) missingFields.push("avgInputTokens");
    if (item.avgOutputTokens === null) missingFields.push("avgOutputTokens");
    if (!item.taskType) missingFields.push("taskType");
    if (!item.qualityRequirement) missingFields.push("qualityRequirement");
    if (item.repeatedPrefixPct === null) missingFields.push("repeatedPrefixPct");
    if (item.batchEligiblePct === null) missingFields.push("batchEligiblePct");

    return {
      id: `ai-line-${idx + 1}-${Date.now()}`,
      label: item.label,
      provider,
      modelId,
      monthlyRequests: item.monthlyRequests,
      avgInputTokens: item.avgInputTokens,
      avgOutputTokens: item.avgOutputTokens,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPct: item.repeatedPrefixPct,
      batchEligiblePct: item.batchEligiblePct,
      inferredFields: Array.from(inferredSet),
      missingFields,
      confidence: item.confidence,
      uncertaintyNote: item.uncertaintyNote,
    };
  });
}

export interface GroqCallResult {
  validated: AiExtractionResponse;
  promptTokens: number;
  completionTokens: number;
  modelUsed: string;
}

export async function callGroqWorkloadExtractor(
  description: string,
  fetchFn: typeof fetch = fetch,
): Promise<GroqCallResult> {
  const { GROQ_API_KEY, GROQ_INTAKE_MODEL } = getServerEnv();
  if (!GROQ_API_KEY) {
    throw new AiIntakeError(
      "UNCONFIGURED",
      "AI intake is unavailable because GROQ_API_KEY is not configured. Use the manual workload form below.",
      503,
    );
  }

  let response: Response;
  try {
    response = await fetchFn(GROQ_CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_INTAKE_MODEL,
        temperature: 0,
        max_tokens: INTAKE_MAX_COMPLETION_TOKENS,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildIntakeSystemPrompt() },
          { role: "user", content: buildIntakeUserPrompt(description) },
        ],
      }),
      signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    throw new AiIntakeError(
      isTimeout ? "TIMEOUT" : "PROVIDER_ERROR",
      isTimeout
        ? "AI extraction timed out after 12 seconds. Falling back to manual workload entry."
        : "Failed to reach AI extraction service. Please use the manual form.",
      504,
    );
  }

  if (!response.ok) {
    throw new AiIntakeError(
      "PROVIDER_ERROR",
      `AI extraction provider returned status ${response.status}. Please use manual entry.`,
      502,
    );
  }

  let body: {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
    model?: string;
  };

  try {
    body = (await response.json()) as typeof body;
  } catch {
    throw new AiIntakeError(
      "MALFORMED_JSON",
      "AI provider returned an unreadable response.",
      502,
    );
  }

  const content = body.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new AiIntakeError(
      "MALFORMED_JSON",
      "AI provider returned an empty payload.",
      502,
    );
  }

  const validated = parseAndValidateAiJson(content);
  return {
    validated,
    promptTokens: body.usage?.prompt_tokens ?? 500,
    completionTokens: body.usage?.completion_tokens ?? 250,
    modelUsed: body.model ?? GROQ_INTAKE_MODEL,
  };
}
