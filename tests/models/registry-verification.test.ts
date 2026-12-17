import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  MODEL_REGISTRY,
  PROVIDER_META,
  getModelById,
} from "@/lib/models/registry";

const EXPECTED_OPENAI_PRICING = {
  "gpt-6.3-astra": {
    input: 8.0,
    output: 40.0,
    longIn: 16.0,
    longOut: 60.0,
    cacheWrite: 10.0,
    cacheRead: 0.4,
    batchIn: 4.0,
    batchOut: 20.0,
    url: "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
  },
  "gpt-6.2-astra": {
    input: 8.0,
    output: 40.0,
    longIn: 16.0,
    longOut: 60.0,
    cacheWrite: 10.0,
    cacheRead: 0.4,
    batchIn: 4.0,
    batchOut: 20.0,
    url: "https://developers.openai.com/api/docs/models/gpt-6.2-astra",
  },
  "gpt-6.2-sol": {
    input: 2.0,
    output: 10.0,
    longIn: 4.0,
    longOut: 15.0,
    cacheWrite: 2.5,
    cacheRead: 0.1,
    batchIn: 1.0,
    batchOut: 5.0,
    url: "https://developers.openai.com/api/docs/models/gpt-6.2-sol",
  },
  "gpt-6.1-terra": {
    input: 1.0,
    output: 5.0,
    longIn: 2.0,
    longOut: 7.5,
    cacheWrite: 1.25,
    cacheRead: 0.05,
    batchIn: 0.5,
    batchOut: 2.5,
    url: "https://developers.openai.com/api/docs/models/gpt-6.1-terra",
  },
  "gpt-6-luna": {
    input: 0.1,
    output: 0.5,
    longIn: 0.2,
    longOut: 0.75,
    cacheWrite: 0.125,
    cacheRead: 0.01,
    batchIn: 0.05,
    batchOut: 0.25,
    url: "https://developers.openai.com/api/docs/models/gpt-6-luna",
  },
} as const;

describe("Model Registry Verification & Governance Guardrails", () => {
  it("29. enforces valid official documentation URLs, dates, and positive rates across all registered models", () => {
    for (const model of MODEL_REGISTRY) {
      expect(model.apiModelId.trim().length).toBeGreaterThan(2);
      expect(model.modelName.trim().length).toBeGreaterThan(2);
      expect(model.lastVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(model.officialPricingUrl.startsWith("https://")).toBe(true);
      expect(Number.isFinite(model.inputPerMillionUsd)).toBe(true);
      expect(Number.isFinite(model.outputPerMillionUsd)).toBe(true);
      expect(model.inputPerMillionUsd).toBeGreaterThan(0);
      expect(model.outputPerMillionUsd).toBeGreaterThanOrEqual(
        model.inputPerMillionUsd,
      );
      expect(model.contextWindow).toBeGreaterThan(0);
    }

    expect(PROVIDER_META.openai.officialPricingUrl).toBe(
      "https://developers.openai.com/api/docs/pricing",
    );
  });

  it("30. blocks unverified OpenAI models and locks verified GPT-6 list, cache, batch, and >272K prices", () => {
    const openaiModels = MODEL_REGISTRY.filter((m) => m.provider === "openai");
    const actualIds = openaiModels.map((m) => m.id).sort();
    const expectedIds = Object.keys(EXPECTED_OPENAI_PRICING).sort();

    expect(actualIds).toEqual(expectedIds);

    for (const [id, spec] of Object.entries(EXPECTED_OPENAI_PRICING)) {
      const model = getModelById(id);
      expect(model).toBeDefined();
      expect(model?.apiModelId).toBe(id);
      expect(model?.inputPerMillionUsd).toBe(spec.input);
      expect(model?.outputPerMillionUsd).toBe(spec.output);
      expect(model?.longContextThresholdTokens).toBe(272_000);
      expect(model?.longContextInputPerMillionUsd).toBe(spec.longIn);
      expect(model?.longContextOutputPerMillionUsd).toBe(spec.longOut);
      expect(model?.caching.supported).toBe(true);
      expect(model?.caching.minTokens).toBe(1024);
      expect(model?.caching.writePerMillionUsd).toBe(spec.cacheWrite);
      expect(model?.caching.readPerMillionUsd).toBe(spec.cacheRead);
      expect(model?.batch.supported).toBe(true);
      expect(model?.batch.inputPerMillionUsd).toBe(spec.batchIn);
      expect(model?.batch.outputPerMillionUsd).toBe(spec.batchOut);
      expect(model?.officialPricingUrl).toBe(spec.url);
      expect(model?.officialPricingUrl).not.toBe(
        "https://openai.com/api/pricing/",
      );
    }
  });

  it("31. ensures PRICING_SOURCES.md matches registered OpenAI model IDs, pricing, and official URLs", () => {
    const pricingDoc = fs.readFileSync(
      path.resolve(process.cwd(), "PRICING_SOURCES.md"),
      "utf8",
    );
    const openaiModels = MODEL_REGISTRY.filter((m) => m.provider === "openai");

    for (const model of openaiModels) {
      expect(pricingDoc).toContain(`(\`${model.apiModelId}\`)`);
      expect(pricingDoc).toContain(model.officialPricingUrl);
      expect(pricingDoc).toContain(`$${model.inputPerMillionUsd.toFixed(2)}`);
      expect(pricingDoc).toContain(`$${model.outputPerMillionUsd.toFixed(2)}`);
    }
  });
});
