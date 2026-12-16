import { z } from "zod";
import { getModelById } from "@/lib/models/registry";

export const providerIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export const taskTypeSchema = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multistep",
]);

export const qualityRequirementSchema = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const workloadLineSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    label: z
      .string()
      .trim()
      .min(1, "Workload label is required")
      .max(120, "Keep label under 120 characters"),
    provider: providerIdSchema,
    modelId: z.string().trim().min(1, "Model selection is required").max(64),
    monthlyRequests: z
      .number()
      .int("Monthly requests must be a whole number")
      .min(1, "Monthly requests must be at least 1")
      .max(500_000_000, "Monthly requests exceeds realistic analyzer limit (500M)"),
    avgInputTokens: z
      .number()
      .int("Input tokens must be a whole number")
      .min(1, "Average input tokens must be at least 1")
      .max(1_000_000, "Average input tokens exceeds 1M context limit"),
    avgOutputTokens: z
      .number()
      .int("Output tokens must be a whole number")
      .min(1, "Average output tokens must be at least 1")
      .max(384_000, "Average output tokens exceeds 384K output limit"),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z
      .number()
      .min(0, "Repeated-prefix % cannot be negative")
      .max(100, "Repeated-prefix % cannot exceed 100"),
    batchEligiblePct: z
      .number()
      .min(0, "Batch-eligible % cannot be negative")
      .max(100, "Batch-eligible % cannot exceed 100"),
    inferredFields: z.array(z.string().max(40)).optional().default([]),
    confidenceNote: z.string().max(300).optional(),
  })
  .superRefine((line, ctx) => {
    const model = getModelById(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Unknown model "${line.modelId}" in central registry`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: "custom",
        path: ["modelId"],
        message: `Model "${model.modelName}" belongs to ${model.providerName}, not ${line.provider}`,
      });
    }
    if (line.avgInputTokens > model.contextWindow) {
      ctx.addIssue({
        code: "custom",
        path: ["avgInputTokens"],
        message: `Average input tokens (${line.avgInputTokens.toLocaleString("en-US")}) exceeds ${model.modelName}'s ${model.contextWindow.toLocaleString("en-US")}-token context window`,
      });
    }
  });

export const analyzeWorkloadPayloadSchema = z.object({
  lines: z
    .array(workloadLineSchema)
    .min(1, "Add at least one workload line")
    .max(20, "Maximum 20 workload lines per report"),
  inputMode: z.enum(["manual", "ai_intake"]).default("manual"),
  routingSplitPct: z
    .number()
    .min(0)
    .max(100)
    .optional()
    .default(30),
  includeCommittedCapacity: z.boolean().optional().default(true),
});

export type WorkloadLineInput = z.infer<typeof workloadLineSchema>;
export type AnalyzeWorkloadPayload = z.infer<typeof analyzeWorkloadPayloadSchema>;
