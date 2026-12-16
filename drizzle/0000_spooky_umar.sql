CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid,
	"public_report_id" varchar(32),
	"email" varchar(255) NOT NULL,
	"company_name" varchar(160),
	"role" varchar(120),
	"monthly_spend_band" varchar(64),
	"intent" varchar(32) NOT NULL,
	"email_delivery_status" varchar(32) NOT NULL,
	"email_provider_message_id" varchar(128),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llm_usage_daily" (
	"usage_date" varchar(10) PRIMARY KEY NOT NULL,
	"spent_usd_micros" bigint DEFAULT 0 NOT NULL,
	"request_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llm_usage_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usage_date" varchar(10) NOT NULL,
	"client_ip_hash" varchar(64) NOT NULL,
	"model_id" varchar(64) NOT NULL,
	"prompt_tokens" integer NOT NULL,
	"completion_tokens" integer NOT NULL,
	"estimated_cost_micros" bigint NOT NULL,
	"status" varchar(24) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"bucket_key" varchar(128) PRIMARY KEY NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"hit_count" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(32) NOT NULL,
	"pricing_snapshot_version" varchar(32) NOT NULL,
	"pricing_verified_at" varchar(32) NOT NULL,
	"input_mode" varchar(16) NOT NULL,
	"total_current_monthly_usd" numeric(14, 4) NOT NULL,
	"total_optimized_monthly_usd" numeric(14, 4) NOT NULL,
	"monthly_savings_usd" numeric(14, 4) NOT NULL,
	"annual_savings_usd" numeric(14, 4) NOT NULL,
	"savings_percentage" numeric(6, 2) NOT NULL,
	"result_payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workload_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"line_order" integer NOT NULL,
	"label" varchar(120) NOT NULL,
	"provider" varchar(32) NOT NULL,
	"model_id" varchar(64) NOT NULL,
	"monthly_requests" integer NOT NULL,
	"avg_input_tokens" integer NOT NULL,
	"avg_output_tokens" integer NOT NULL,
	"task_type" varchar(32) NOT NULL,
	"quality_requirement" varchar(32) NOT NULL,
	"repeated_prefix_pct" numeric(5, 2) NOT NULL,
	"batch_eligible_pct" numeric(5, 2) NOT NULL,
	"inferred_fields" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workload_lines" ADD CONSTRAINT "workload_lines_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "leads_email_idx" ON "leads" USING btree ("email");--> statement-breakpoint
CREATE INDEX "leads_report_id_idx" ON "leads" USING btree ("report_id");--> statement-breakpoint
CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "llm_usage_events_date_idx" ON "llm_usage_events" USING btree ("usage_date");--> statement-breakpoint
CREATE UNIQUE INDEX "reports_public_id_idx" ON "reports" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "reports_created_at_idx" ON "reports" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "workload_lines_report_id_idx" ON "workload_lines" USING btree ("report_id");