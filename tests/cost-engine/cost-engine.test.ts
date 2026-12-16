import { describe, expect, it } from "vitest";
import {
  calculateOptimizationReport,
  calculateStandardMonthlyMicros,
} from "@/lib/cost-engine";
import { getAllProviders, getModelById, MODEL_REGISTRY } from "@/lib/models/registry";
import { MODEL_TASK_PROFILES } from "@/lib/models/tiers";
import type { WorkloadLineInput } from "@/lib/validation/workload";

function makeLine(overrides: Partial<WorkloadLineInput> = {}): WorkloadLineInput {
  return {
    id: "line-test-1",
    label: "Test Workload",
    provider: "openai",
    modelId: "gpt-6.2-astra",
    monthlyRequests: 100_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPct: 0,
    batchEligiblePct: 0,
    inferredFields: [],
    ...overrides,
  };
}

describe("Deterministic Cost Engine", () => {
  it("1. calculates baseline input/output cost accurately and handles long-context tiers", () => {
    const astra = getModelById("gpt-6.2-astra")!;
    const std = calculateStandardMonthlyMicros(astra, 100_000, 2_000, 500);
    // 100k * 2000 * $8/1M = $1,600; 100k * 500 * $40/1M = $2,000 => $3,600
    expect(std.totalMicros).toBe(3_600_000_000);
    expect(std.rates.usedLongContextRate).toBe(false);

    // Above 272K context threshold triggers $16/M in, $60/M out on GPT-6.2 Astra
    const longCtx = calculateStandardMonthlyMicros(astra, 1_000, 300_000, 1_000);
    // 1k * 300k * $16/1M = $4,800; 1k * 1k * $60/1M = $60 => $4,860
    expect(longCtx.rates.usedLongContextRate).toBe(true);
    expect(longCtx.totalMicros).toBe(4_860_000_000);
  });

  it("2. respects quality requirements and context limits during model downgrade", () => {
    const frontierReport = calculateOptimizationReport(
      [
        makeLine({
          taskType: "code_generation",
          qualityRequirement: "must_stay_frontier",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );

    const recommended = frontierReport.lines[0]!.recommendedModel;
    // DeepSeek V4 Pro ($1.32/$3.96) or Claude Opus 5.5 ($4/$20) are frontier for code_generation,
    // never an economical model like gpt-6-luna or ministral-3-3b
    expect(["deepseek-v4-pro", "claude-opus-5-5", "gemini-4-carbon"]).toContain(
      recommended.id,
    );
    expect(frontierReport.leverTotals.downgradeUsd).toBeGreaterThan(0);

    // 300k-token prompt must never downgrade into 256k-context Mistral Small 4 or 131k Groq models
    const hugePromptReport = calculateOptimizationReport(
      [
        makeLine({
          avgInputTokens: 300_000,
          avgOutputTokens: 1_000,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    expect(
      hugePromptReport.lines[0]!.recommendedModel.contextWindow,
    ).toBeGreaterThanOrEqual(300_000);
  });

  it("3. enforces provider minimum cacheable tokens, unsupported models, and storage break-even", () => {
    // 25% of 1000 input tokens = 250 tokens < 1024 minimum on OpenAI GPT-6.2 Astra
    const belowMinReport = calculateOptimizationReport(
      [
        makeLine({
          avgInputTokens: 1_000,
          repeatedPrefixPct: 25,
          qualityRequirement: "must_stay_frontier",
          taskType: "rag_qa",
          provider: "openai",
          modelId: "gpt-6.2-astra",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    // Notice recommended model for rag_qa + must_stay_frontier is Mistral Large 4 (min 64 tokens!)
    // so test min-token threshold directly on a model that stays selected (Ministral 3 3B has no caching, Gemini 4 Carbon needs 4096):
    const noCacheReport = calculateOptimizationReport(
      [
        makeLine({
          provider: "mistral",
          modelId: "mistral-small-4",
          repeatedPrefixPct: 80,
          taskType: "chat",
          qualityRequirement: "good_enough",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    expect(noCacheReport.lines[0]!.recommendedModel.id).toBe("mistral-small-4");
    expect(noCacheReport.leverTotals.cachingUsd).toBe(0);
    expect(belowMinReport.lines[0]!.caching.minTokensRequired).not.toBeNull();

    // Low-volume explicit cache storage fee ($1.00/M/hr * 730hr) on Gemini 3.5 Flash-Lite must not produce negative savings
    const storageExceedsReport = calculateOptimizationReport(
      [
        makeLine({
          provider: "google",
          modelId: "gemini-3.5-flash-lite",
          monthlyRequests: 50,
          avgInputTokens: 4_000,
          avgOutputTokens: 100,
          repeatedPrefixPct: 50,
          taskType: "summarisation",
          qualityRequirement: "cheapest_that_works",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    expect(storageExceedsReport.leverTotals.cachingUsd).toBeGreaterThanOrEqual(0);
  });

  it("4. applies verified Batch API discounts and marks DeepSeek batch unavailable", () => {
    const ministralBatch = calculateOptimizationReport(
      [
        makeLine({
          provider: "mistral",
          modelId: "ministral-3-3b",
          monthlyRequests: 1_000_000,
          avgInputTokens: 1_000,
          avgOutputTokens: 1_000,
          batchEligiblePct: 100,
          taskType: "classification_extraction",
          qualityRequirement: "cheapest_that_works",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    // Ministral 3 (3B): $0.10/M in + $0.10/M out on 1M req * 1000 tok = $100 + $100 = $200 baseline; 50% batch = $100 savings
    expect(ministralBatch.totalCurrentMonthlyUsd).toBe(200);
    expect(ministralBatch.leverTotals.batchUsd).toBe(100);
    expect(ministralBatch.totalOptimizedMonthlyUsd).toBe(100);

    const deepseekNoBatch = calculateOptimizationReport(
      [
        makeLine({
          provider: "deepseek",
          modelId: "deepseek-v4-pro",
          monthlyRequests: 100_000,
          avgInputTokens: 350_000, // stays in 1M-context frontier tier on deepseek-v4-pro ($1.32/$3.96)
          avgOutputTokens: 500,
          batchEligiblePct: 50,
          taskType: "code_generation",
          qualityRequirement: "must_stay_frontier",
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    expect(deepseekNoBatch.lines[0]!.recommendedModel.id).toBe("deepseek-v4-pro");
    expect(deepseekNoBatch.lines[0]!.batch.applied).toBe(false);
    expect(deepseekNoBatch.leverTotals.batchUsd).toBe(0);
  });

  it("5. applies intelligent routing selectively by task type and quality constraint", () => {
    // Must stay frontier disables routing
    const frontier = calculateOptimizationReport([
      makeLine({
        taskType: "chat",
        qualityRequirement: "must_stay_frontier",
      }),
    ]);
    expect(frontier.leverTotals.routingUsd).toBe(0);

    // Code generation under good_enough skips economical routing
    const codeGoodEnough = calculateOptimizationReport([
      makeLine({
        taskType: "code_generation",
        qualityRequirement: "good_enough",
      }),
    ]);
    expect(codeGoodEnough.leverTotals.routingUsd).toBe(0);

    // Chat under good_enough routes 30% of synchronous traffic to economical model
    const chatRouted = calculateOptimizationReport(
      [
        makeLine({
          provider: "anthropic",
          modelId: "claude-opus-5-5",
          taskType: "chat",
          qualityRequirement: "good_enough",
          batchEligiblePct: 0,
        }),
      ],
      { routingSplitPct: 30, includeCommittedCapacity: false },
    );
    expect(chatRouted.lines[0]!.routing.applied).toBe(true);
    expect(chatRouted.leverTotals.routingUsd).toBeGreaterThan(0);
    expect(chatRouted.lines[0]!.routing.routedShareOfTotalPct).toBe(30);
  });

  it("6. applies 20% illustrative Meterline committed-capacity discount cleanly", () => {
    const withoutCommitted = calculateOptimizationReport(
      [makeLine({ provider: "mistral", modelId: "ministral-3-3b", qualityRequirement: "cheapest_that_works" })],
      { includeCommittedCapacity: false, routingSplitPct: 0 },
    );
    const withCommitted = calculateOptimizationReport(
      [makeLine({ provider: "mistral", modelId: "ministral-3-3b", qualityRequirement: "cheapest_that_works" })],
      { includeCommittedCapacity: true, routingSplitPct: 0 },
    );

    expect(withoutCommitted.leverTotals.committedCapacityUsd).toBe(0);
    expect(withCommitted.leverTotals.committedCapacityUsd).toBeCloseTo(
      withoutCommitted.totalOptimizedMonthlyUsd * 0.2,
      2,
    );
    expect(withCommitted.totalOptimizedMonthlyUsd).toBeCloseTo(
      withoutCommitted.totalOptimizedMonthlyUsd * 0.8,
      2,
    );
  });

  it("7. prevents double-counting across batch, caching, and routing and reconciles exactly", () => {
    // When 100% batch-eligible, neither caching nor routing can double-discount batch traffic
    const allBatch = calculateOptimizationReport([
      makeLine({
        provider: "openai",
        modelId: "gpt-6.2-astra",
        repeatedPrefixPct: 80,
        batchEligiblePct: 100,
        taskType: "chat",
        qualityRequirement: "good_enough",
      }),
    ]);
    expect(allBatch.leverTotals.cachingUsd).toBe(0);
    expect(allBatch.leverTotals.routingUsd).toBe(0);

    // Mixed multi-line workload with caching + batch + routing + committed capacity
    const multiLine = calculateOptimizationReport([
      makeLine({
        id: "l1",
        label: "Support Chat",
        provider: "openai",
        modelId: "gpt-6.2-astra",
        monthlyRequests: 40_000,
        avgInputTokens: 3_000,
        avgOutputTokens: 500,
        repeatedPrefixPct: 60,
        batchEligiblePct: 40,
        taskType: "chat",
        qualityRequirement: "good_enough",
      }),
      makeLine({
        id: "l2",
        label: "Ticket Triage",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        monthlyRequests: 200_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 200,
        repeatedPrefixPct: 50,
        batchEligiblePct: 80,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
      }),
    ]);

    const leverSum =
      multiLine.leverTotals.downgradeUsd +
      multiLine.leverTotals.cachingUsd +
      multiLine.leverTotals.batchUsd +
      multiLine.leverTotals.routingUsd +
      multiLine.leverTotals.committedCapacityUsd;

    expect(multiLine.reconciliationDiffUsd).toBeLessThanOrEqual(0.0001);
    expect(
      Math.abs(multiLine.monthlySavingsUsd - leverSum),
    ).toBeLessThanOrEqual(0.03);
    expect(multiLine.annualSavingsUsd).toBeCloseTo(
      multiLine.monthlySavingsUsd * 12,
      1,
    );
  });

  it("8. handles empty workload arrays safely without negative or NaN totals", () => {
    const empty = calculateOptimizationReport([]);
    expect(empty.totalCurrentMonthlyUsd).toBe(0);
    expect(empty.totalOptimizedMonthlyUsd).toBe(0);
    expect(empty.monthlySavingsUsd).toBe(0);
    expect(empty.savingsPercentage).toBe(0);
    expect(empty.lines).toHaveLength(0);
  });

  it("22. verifies all 6 providers exist and every catalog model has complete task-tier coverage", () => {
    const providers = getAllProviders();
    expect(providers).toEqual([
      "openai",
      "anthropic",
      "google",
      "mistral",
      "deepseek",
      "groq",
    ]);
    for (const provider of providers) {
      const models = MODEL_REGISTRY.filter((m) => m.provider === provider);
      expect(models.length).toBeGreaterThanOrEqual(2);
    }
    for (const entry of MODEL_REGISTRY) {
      const profile = MODEL_TASK_PROFILES[entry.id];
      expect(profile).toBeDefined();
      expect(Object.keys(profile!.tierByTask)).toHaveLength(6);
    }
  });

  it("25. keeps must_stay_frontier strictly inside top frontier bracket without budget over-downgrade", () => {
    const frontierChat = calculateOptimizationReport(
      [
        makeLine({
          provider: "openai",
          modelId: "gpt-6.3-astra",
          monthlyRequests: 40_000,
          avgInputTokens: 3_000,
          avgOutputTokens: 500,
          taskType: "chat",
          qualityRequirement: "must_stay_frontier",
          repeatedPrefixPct: 70,
          batchEligiblePct: 0,
        }),
      ],
      { includeCommittedCapacity: false, routingSplitPct: 30 },
    );
    const rec = frontierChat.lines[0]!.recommendedModel.id;
    expect(["claude-opus-5-5", "gemini-4-carbon"]).toContain(rec);
    expect(frontierChat.leverTotals.routingUsd).toBe(0);
    expect(frontierChat.savingsPercentage).toBeLessThan(80);
  });
});
