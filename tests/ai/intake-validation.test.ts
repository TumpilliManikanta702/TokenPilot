import { describe, expect, it } from "vitest";
import {
  normalizeExtractedWorkloads,
  parseAndValidateAiJson,
  AiIntakeError,
} from "@/lib/ai/intake";

describe("AI Intake Validation & Normalization", () => {
  it("9. accepts and normalizes a valid structured LLM response", () => {
    const raw = JSON.stringify({
      workloads: [
        {
          label: "Support Chatbot",
          provider: "openai",
          modelId: "gpt-6.2-astra",
          monthlyRequests: 40000,
          avgInputTokens: 2000,
          avgOutputTokens: 500,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 60,
          batchEligiblePct: 30,
          inferredFields: ["provider", "modelId", "qualityRequirement"],
          confidence: "medium",
          uncertaintyNote: "Mapped GPT-4-class to GPT-6.2 Astra.",
        },
      ],
      overallNotes: "One workload extracted.",
    });

    const validated = parseAndValidateAiJson(raw);
    const normalized = normalizeExtractedWorkloads(validated);

    expect(normalized).toHaveLength(1);
    expect(normalized[0]!.modelId).toBe("gpt-6.2-astra");
    expect(normalized[0]!.inferredFields).toContain("modelId");
    expect(normalized[0]!.missingFields).toEqual([]);
  });

  it("10. rejects invalid schema responses including negative values and rogue keys", () => {
    const invalidSchemaPayload = JSON.stringify({
      workloads: [
        {
          label: "Broken Job",
          provider: "openai",
          modelId: "gpt-6.2-astra",
          monthlyRequests: -500, // invalid negative count
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          taskType: "chat",
          qualityRequirement: "good_enough",
          repeatedPrefixPct: 120, // invalid > 100
          batchEligiblePct: 0,
          inferredFields: [],
          confidence: "high",
          inventedMonthlyCostUsd: 9999, // strict mode must reject rogue financial fields
        },
      ],
    });

    expect(() => parseAndValidateAiJson(invalidSchemaPayload)).toThrowError(
      AiIntakeError,
    );
    try {
      parseAndValidateAiJson(invalidSchemaPayload);
    } catch (err) {
      expect((err as AiIntakeError).code).toBe("SCHEMA_VALIDATION_FAILED");
    }
  });

  it("11. preserves missing fields as null and flags legacy model aliases as inferred", () => {
    const missingFieldsRaw = `\`\`\`json
    {
      "workloads": [
        {
          "label": "Nightly Ticket Classifier",
          "provider": null,
          "modelId": "gpt-4o",
          "monthlyRequests": 200000,
          "avgInputTokens": null,
          "avgOutputTokens": null,
          "taskType": "classification_extraction",
          "qualityRequirement": null,
          "repeatedPrefixPct": null,
          "batchEligiblePct": 100,
          "inferredFields": ["batchEligiblePct"],
          "confidence": "low",
          "uncertaintyNote": "Token counts were not stated in the prompt."
        }
      ],
      "overallNotes": "Missing token averages for ticket classifier."
    }
    \`\`\``;

    const validated = parseAndValidateAiJson(missingFieldsRaw);
    const normalized = normalizeExtractedWorkloads(validated);
    const item = normalized[0]!;

    expect(item.provider).toBe("openai");
    expect(item.modelId).toBe("gpt-6.3-astra");
    expect(item.inferredFields).toContain("modelId");
    expect(item.inferredFields).toContain("provider");
    expect(item.inferredFields).toContain("batchEligiblePct");

    expect(item.avgInputTokens).toBeNull();
    expect(item.avgOutputTokens).toBeNull();
    expect(item.missingFields).toEqual(
      expect.arrayContaining([
        "avgInputTokens",
        "avgOutputTokens",
        "qualityRequirement",
        "repeatedPrefixPct",
      ]),
    );
  });

  it("12. throws MALFORMED_JSON cleanly when LLM emits non-JSON prose", () => {
    expect(() =>
      parseAndValidateAiJson("Sure! Here is your estimated savings: $4,200/mo."),
    ).toThrowError(AiIntakeError);

    try {
      parseAndValidateAiJson("{ broken json");
    } catch (err) {
      expect((err as AiIntakeError).code).toBe("MALFORMED_JSON");
    }
  });
});
