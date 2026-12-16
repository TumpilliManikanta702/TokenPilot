import { z } from "zod";
import {
  providerIdSchema,
  qualityRequirementSchema,
  taskTypeSchema,
} from "@/lib/validation/workload";

export const INTAKE_TRACKABLE_FIELD_NAMES = [
  "label",
  "provider",
  "modelId",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPct",
  "batchEligiblePct",
] as const;

export type IntakeTrackableField = (typeof INTAKE_TRACKABLE_FIELD_NAMES)[number];

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(4000, "Description cannot exceed 4,000 characters."),
});

export const aiExtractedWorkloadItemSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    provider: providerIdSchema.nullable(),
    modelId: z.string().trim().max(64).nullable(),
    monthlyRequests: z.number().int().min(1).max(500_000_000).nullable(),
    avgInputTokens: z.number().int().min(1).max(1_000_000).nullable(),
    avgOutputTokens: z.number().int().min(1).max(384_000).nullable(),
    taskType: taskTypeSchema.nullable(),
    qualityRequirement: qualityRequirementSchema.nullable(),
    repeatedPrefixPct: z.number().min(0).max(100).nullable(),
    batchEligiblePct: z.number().min(0).max(100).nullable(),
    inferredFields: z.array(z.enum(INTAKE_TRACKABLE_FIELD_NAMES)).default([]),
    confidence: z.enum(["high", "medium", "low"]).default("medium"),
    uncertaintyNote: z.string().trim().max(280).optional().default(""),
  })
  .strict();

export const aiExtractionResponseSchema = z
  .object({
    workloads: z.array(aiExtractedWorkloadItemSchema).min(1).max(12),
    overallNotes: z.string().trim().max(400).optional().default(""),
  })
  .strict();

export type AiExtractedWorkloadItem = z.infer<
  typeof aiExtractedWorkloadItemSchema
>;
export type AiExtractionResponse = z.infer<typeof aiExtractionResponseSchema>;

export interface NormalizedIntakeLine {
  id: string;
  label: string;
  provider: z.infer<typeof providerIdSchema> | null;
  modelId: string | null;
  monthlyRequests: number | null;
  avgInputTokens: number | null;
  avgOutputTokens: number | null;
  taskType: z.infer<typeof taskTypeSchema> | null;
  qualityRequirement: z.infer<typeof qualityRequirementSchema> | null;
  repeatedPrefixPct: number | null;
  batchEligiblePct: number | null;
  inferredFields: IntakeTrackableField[];
  missingFields: IntakeTrackableField[];
  confidence: "high" | "medium" | "low";
  uncertaintyNote: string;
}

export interface IntakeApiSuccessPayload {
  ok: true;
  workloads: NormalizedIntakeLine[];
  overallNotes: string;
  requiresConfirmation: true;
  meta: {
    modelUsed: string;
    remainingDailyBudgetUsd: number;
  };
}
