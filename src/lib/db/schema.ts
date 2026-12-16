import {
  bigint,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import type { OptimizationReportResult } from "@/lib/cost-engine/types";

export const reports = pgTable(
  "reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    publicId: varchar("public_id", { length: 32 }).notNull(),
    pricingSnapshotVersion: varchar("pricing_snapshot_version", {
      length: 32,
    }).notNull(),
    pricingVerifiedAt: varchar("pricing_verified_at", { length: 32 }).notNull(),
    inputMode: varchar("input_mode", { length: 16 }).notNull(),
    totalCurrentMonthlyUsd: numeric("total_current_monthly_usd", {
      precision: 14,
      scale: 4,
    }).notNull(),
    totalOptimizedMonthlyUsd: numeric("total_optimized_monthly_usd", {
      precision: 14,
      scale: 4,
    }).notNull(),
    monthlySavingsUsd: numeric("monthly_savings_usd", {
      precision: 14,
      scale: 4,
    }).notNull(),
    annualSavingsUsd: numeric("annual_savings_usd", {
      precision: 14,
      scale: 4,
    }).notNull(),
    savingsPercentage: numeric("savings_percentage", {
      precision: 6,
      scale: 2,
    }).notNull(),
    resultPayload: jsonb("result_payload")
      .$type<OptimizationReportResult>()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("reports_public_id_idx").on(table.publicId),
    index("reports_created_at_idx").on(table.createdAt),
  ],
);

export const workloadLines = pgTable(
  "workload_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportId: uuid("report_id")
      .notNull()
      .references(() => reports.id, { onDelete: "cascade" }),
    lineOrder: integer("line_order").notNull(),
    label: varchar("label", { length: 120 }).notNull(),
    provider: varchar("provider", { length: 32 }).notNull(),
    modelId: varchar("model_id", { length: 64 }).notNull(),
    monthlyRequests: integer("monthly_requests").notNull(),
    avgInputTokens: integer("avg_input_tokens").notNull(),
    avgOutputTokens: integer("avg_output_tokens").notNull(),
    taskType: varchar("task_type", { length: 32 }).notNull(),
    qualityRequirement: varchar("quality_requirement", { length: 32 }).notNull(),
    repeatedPrefixPct: numeric("repeated_prefix_pct", {
      precision: 5,
      scale: 2,
    }).notNull(),
    batchEligiblePct: numeric("batch_eligible_pct", {
      precision: 5,
      scale: 2,
    }).notNull(),
    inferredFields: jsonb("inferred_fields")
      .$type<string[]>()
      .default([])
      .notNull(),
  },
  (table) => [index("workload_lines_report_id_idx").on(table.reportId)],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportId: uuid("report_id").references(() => reports.id, {
      onDelete: "set null",
    }),
    publicReportId: varchar("public_report_id", { length: 32 }),
    email: varchar("email", { length: 255 }).notNull(),
    companyName: varchar("company_name", { length: 160 }),
    role: varchar("role", { length: 120 }),
    monthlySpendBand: varchar("monthly_spend_band", { length: 64 }),
    intent: varchar("intent", { length: 32 }).notNull(),
    emailDeliveryStatus: varchar("email_delivery_status", {
      length: 32,
    }).notNull(),
    emailProviderMessageId: varchar("email_provider_message_id", {
      length: 128,
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("leads_email_idx").on(table.email),
    index("leads_report_id_idx").on(table.reportId),
    index("leads_created_at_idx").on(table.createdAt),
  ],
);

export const llmUsageDaily = pgTable("llm_usage_daily", {
  usageDate: varchar("usage_date", { length: 10 }).primaryKey(),
  spentUsdMicros: bigint("spent_usd_micros", { mode: "number" })
    .default(0)
    .notNull(),
  requestCount: integer("request_count").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const llmUsageEvents = pgTable(
  "llm_usage_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    usageDate: varchar("usage_date", { length: 10 }).notNull(),
    clientIpHash: varchar("client_ip_hash", { length: 64 }).notNull(),
    modelId: varchar("model_id", { length: 64 }).notNull(),
    promptTokens: integer("prompt_tokens").notNull(),
    completionTokens: integer("completion_tokens").notNull(),
    estimatedCostMicros: bigint("estimated_cost_micros", {
      mode: "number",
    }).notNull(),
    status: varchar("status", { length: 24 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("llm_usage_events_date_idx").on(table.usageDate)],
);

export const rateLimits = pgTable("rate_limits", {
  bucketKey: varchar("bucket_key", { length: 128 }).primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  hitCount: integer("hit_count").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
