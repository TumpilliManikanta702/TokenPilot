import { z } from "zod";

const HARD_MAX_DAILY_LLM_BUDGET_USD = 5.0;

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().trim().optional().default(""),
  GROQ_API_KEY: z.string().trim().optional().default(""),
  GROQ_INTAKE_MODEL: z
    .string()
    .trim()
    .optional()
    .default("openai/gpt-oss-20b"),
  RESEND_API_KEY: z.string().trim().optional().default(""),
  RESEND_FROM_EMAIL: z
    .string()
    .trim()
    .optional()
    .default("TokenPilot <reports@tokenpilot.dev>"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .trim()
    .url()
    .optional()
    .default("http://localhost:3000"),
  LLM_DAILY_BUDGET_USD: z.coerce
    .number()
    .positive()
    .max(HARD_MAX_DAILY_LLM_BUDGET_USD)
    .optional()
    .default(HARD_MAX_DAILY_LLM_BUDGET_USD),
  LLM_MAX_INPUT_CHARACTERS: z.coerce
    .number()
    .int()
    .min(200)
    .max(10000)
    .optional()
    .default(4000),
  LLM_RATE_LIMIT_PER_HOUR: z.coerce
    .number()
    .int()
    .min(1)
    .max(500)
    .optional()
    .default(15),
  LEAD_RATE_LIMIT_PER_HOUR: z.coerce
    .number()
    .int()
    .min(1)
    .max(200)
    .optional()
    .default(10),
  IP_HASH_SALT: z
    .string()
    .trim()
    .min(8)
    .optional()
    .default("tokenpilot-dev-salt-change-me"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv && process.env.NODE_ENV !== "test") {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL || undefined,
    GROQ_API_KEY: process.env.GROQ_API_KEY || undefined,
    GROQ_INTAKE_MODEL: process.env.GROQ_INTAKE_MODEL || undefined,
    RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL || undefined,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
    LLM_DAILY_BUDGET_USD: process.env.LLM_DAILY_BUDGET_USD || undefined,
    LLM_MAX_INPUT_CHARACTERS: process.env.LLM_MAX_INPUT_CHARACTERS || undefined,
    LLM_RATE_LIMIT_PER_HOUR: process.env.LLM_RATE_LIMIT_PER_HOUR || undefined,
    LEAD_RATE_LIMIT_PER_HOUR: process.env.LEAD_RATE_LIMIT_PER_HOUR || undefined,
    IP_HASH_SALT: process.env.IP_HASH_SALT || undefined,
  });

  if (!parsed.success) {
    // Clamp daily budget safely and report invalid configuration clearly without leaking secrets
    const issueSummary = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issueSummary}`);
  }

  const clampedEnv: ServerEnv = {
    ...parsed.data,
    LLM_DAILY_BUDGET_USD: Math.min(
      parsed.data.LLM_DAILY_BUDGET_USD,
      HARD_MAX_DAILY_LLM_BUDGET_USD,
    ),
  };

  if (process.env.NODE_ENV !== "test") {
    cachedEnv = clampedEnv;
  }

  return clampedEnv;
}

export function isDatabaseConfigured(): boolean {
  return getServerEnv().DATABASE_URL.length > 0;
}

export function isGroqConfigured(): boolean {
  return getServerEnv().GROQ_API_KEY.length > 0;
}

export function isResendConfigured(): boolean {
  return getServerEnv().RESEND_API_KEY.length > 0;
}
