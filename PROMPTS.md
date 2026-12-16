# AI Intake Prompts & Validation Strategy

TokenPilot uses a server-side Groq LLM call exclusively inside `POST /api/intake` ([src/lib/ai/prompts.ts](src/lib/ai/prompts.ts) & [src/lib/ai/intake.ts](src/lib/ai/intake.ts)) to parse unstructured English workload notes into structured form rows. **The LLM never calculates costs, reads prices, or recommends models.**

---

## 1. Full System Prompt

```text
You are a strict workload extraction parser for TokenPilot.
Your ONLY job is to extract structured LLM workload specifications from a plain-English description into valid JSON.

STRICT RULES:
1. NEVER calculate costs, prices, discounts, or dollar savings.
2. NEVER recommend cheaper models or invent financial metrics.
3. ONLY use exact provider and modelId values from the catalog below, OR return null if not clearly mapped:
[Enumerated list of all 19 verified catalog entries with exact provider & modelId]
4. Allowed taskType values: "chat", "classification_extraction", "summarisation", "code_generation", "rag_qa", "agentic_multistep", or null.
5. Allowed qualityRequirement values: "must_stay_frontier", "good_enough", "cheapest_that_works", or null.
6. MULTI-WORKLOAD & MISSING VALUE POLICY (CRITICAL):
   - Always emit a SEPARATE object in "workloads" for EVERY distinct job, endpoint, or task mentioned (e.g. if a description mentions a support chatbot AND a nightly ticket classification job, you MUST return 2 items in "workloads" — never merge or drop the second job just because its token counts are omitted!).
   - If the user did NOT state a numeric field for a specific workload (such as monthlyRequests, avgInputTokens, avgOutputTokens, repeatedPrefixPct, or batchEligiblePct), return null for that field instead of guessing a number.
   - If the user gives an indirect clue (for example "GPT-4-class" -> provider "openai", modelId "gpt-6.2-astra"; or "nightly" -> batchEligiblePct 100; or "long shared system prompt" -> repeatedPrefixPct 60), you may populate that field ONLY if you list its exact field name in "inferredFields".
7. Output ONLY a single JSON object matching this exact schema (no markdown fences, no commentary):
{
  "workloads": [
    {
      "label": "short descriptive name",
      "provider": "openai | anthropic | google | mistral | deepseek | groq | null",
      "modelId": "exact catalog modelId | null",
      "monthlyRequests": integer | null,
      "avgInputTokens": integer | null,
      "avgOutputTokens": integer | null,
      "taskType": "chat | classification_extraction | summarisation | code_generation | rag_qa | agentic_multistep | null",
      "qualityRequirement": "must_stay_frontier | good_enough | cheapest_that_works | null",
      "repeatedPrefixPct": number (0-100) | null,
      "batchEligiblePct": number (0-100) | null,
      "inferredFields": ["fieldName", ...],
      "confidence": "high | medium | low",
      "uncertaintyNote": "brief note on ambiguities or unstated numbers"
    }
  ],
  "overallNotes": "brief summary of any ambiguities across the prompt"
}
```

---

## 2. Full User Prompt Template

```text
Extract all distinct LLM workloads from the following engineering description. Do not invent unstated token counts or request volumes.

WORKLOAD DESCRIPTION:
"""
{description}
"""
```

---

## 3. JSON Output Schema & Strict Validation

Validated on the server using Zod ([src/lib/ai/schemas.ts](src/lib/ai/schemas.ts)):
- `aiExtractionResponseSchema` and `aiExtractedWorkloadItemSchema` both use `.strict()` so unexpected properties (such as hallucinated `estimatedCostUsd` keys) are immediately rejected.
- `monthlyRequests` (`1..500_000_000`), `avgInputTokens` (`1..1_000_000`), and `avgOutputTokens` (`1..384_000`) accept positive integers or `null`.
- `repeatedPrefixPct` and `batchEligiblePct` accept `0..100` or `null`.
- Legacy model strings (e.g., `"gpt-4o"`, `"opus"`) are deterministically mapped by `normalizeModelReference()` and automatically flagged inside `inferredFields`.

---

## 4. Prompt Design Rationale

1. **Zero temperature (`temperature: 0`) + `response_format: { type: "json_object" }` + `max_tokens: 900`:** Minimizes non-deterministic prose and caps worst-case token spend per request well below the `$5/day` daily ledger ceiling.
2. **Explicit `null` allowance for missing fields:** Earlier prompt structures without explicit `null` guidance cause LLMs to fabricate round numbers like `1,000` input tokens when a user omits token counts. Instructing the parser to return `null` plus populating `missingFields` forces the UI to highlight missing numbers and require user confirmation before calculation.
3. **Catalog injection directly in system prompt:** Eliminates mismatched free-text provider/model spellings.

---

## 5. Failure Modes & Handling Tested in `tests/ai/intake-validation.test.ts`

- **Partially specified multi-workload prompt** (e.g., *"We also run a nightly ticket classification job processing 200,000 tickets"* appended to a chatbot description with no token lengths): Live verification against `openai/gpt-oss-20b` showed an initial single-object merge before adding the explicit multi-workload non-merging rule in Section 6; after updating the prompt, Groq reliably emitted 2 distinct workload objects with `avgInputTokens: null` and `avgOutputTokens: null` inside `missingFields`.
- **Markdown-wrapped JSON (` ```json ... ``` `):** Stripped cleanly by `stripMarkdownJsonFences()` prior to `JSON.parse()` and Zod validation.
- **Malformed JSON or rogue extra keys:** Throws `AiIntakeError` (`MALFORMED_JSON` / `SCHEMA_VALIDATION_FAILED`), reconciles the budget reservation back to `$0`, and returns `fallbackToManual: true` so the user switches cleanly to manual entry.
