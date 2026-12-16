import { z } from "zod";

export const leadIntentSchema = z.enum([
  "full_report",
  "meterline_intro",
  "price_alert",
]);

export const createLeadSchema = z.object({
  email: z
    .string()
    .trim()
    .min(3, "Email is required")
    .max(254, "Email address is too long")
    .email("Enter a valid work or personal email address")
    .transform((value) => value.toLowerCase()),
  companyName: z
    .string()
    .trim()
    .max(120, "Company name must be under 120 characters")
    .optional()
    .default(""),
  role: z
    .string()
    .trim()
    .max(100, "Role must be under 100 characters")
    .optional()
    .default(""),
  monthlySpendBand: z
    .string()
    .trim()
    .max(64, "Spend band value is invalid")
    .optional()
    .default(""),
  publicReportId: z
    .string()
    .trim()
    .max(32)
    .optional()
    .default(""),
  intent: leadIntentSchema.default("full_report"),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type LeadIntent = z.infer<typeof leadIntentSchema>;
