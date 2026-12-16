# TokenPilot System Architecture

## 1. High-Level Architecture Diagram

```mermaid
flowchart TD
    User["Engineer / CTO Browser"] --> Landing["Landing Page (/)"]
    User --> Analyzer["Workload Analyzer (/analyzer)"]
    Analyzer -->|"Plain-English text"| IntakeAPI["POST /api/intake"]
    IntakeAPI -->|"Hashed IP check"| RateLimit[("PostgreSQL rate_limits")]
    IntakeAPI -->|"Atomic reserve <= $5/day"| BudgetLedger[("PostgreSQL llm_usage_daily")]
    IntakeAPI -->|"Structured JSON extraction"| Groq["Groq Chat Completions API"]
    Groq -->|"Zod strict validation"| IntakeAPI
    IntakeAPI -->|"Inferred + null markers"| Analyzer
    Analyzer -->|"User confirms rows"| ReportsAPI["POST /api/reports"]
    ReportsAPI -->|"Pure TS calculations"| CostEngine["lib/cost-engine (6-stage waterfall)"]
    CostEngine -->|"Reads rate cards"| Registry["lib/models (Verified 6-provider registry)"]
    ReportsAPI -->|"Persists non-PII payload"| ReportsDB[("PostgreSQL reports + workload_lines")]
    User --> ReportPage["Public Report (/report/[id]) & OG Image"]
    ReportPage -->|"Reads non-PII snapshot"| ReportsDB
    ReportPage -->|"Optional post-report CTA"| LeadsAPI["POST /api/leads"]
    LeadsAPI -->|"Saves PII separately"| LeadsDB[("PostgreSQL leads")]
    LeadsAPI -->|"Transactional summary"| Resend["Resend Email API"]
```

---

## 2. Frontend & Backend Architecture

- **Framework:** Next.js App Router (`src/app/`) with TypeScript `strict: true` and `noUncheckedIndexedAccess: true`.
- **Server vs. Client Split:**
  - Server Components handle `/`, `/pricing`, `/docs`, `/report/[id]`, and `opengraph-image.tsx` to minimize client JavaScript and prevent private DB credentials or lead records from reaching the browser.
  - Client Components are isolated to interactive workflows: `IllustrativePreview` (`/`), `AiIntakePanel` and `WorkloadForm` (`/analyzer`), `WaterfallChart` (`recharts`), and `LeadCaptureCard` (`/report/[id]`).
- **Styling:** Tailwind CSS v4 + self-hosted `geist` fonts (`geist/font/sans` & `geist/font/mono`), using dark obsidian navy (`#060913` / `#0B1120`) surfaces, hairline borders, `tabular-nums` monospace alignment for currency figures, and high-contrast electric cyan (`#22D3EE`) accents.

---

## 3. Data Flow: Natural Language to Public Report

1. **Intake (`POST /api/intake`):** Accepts up to `4,000` characters, validates JSON, checks IP rate limit (`LLM_RATE_LIMIT_PER_HOUR`), and atomically reserves worst-case estimated expenditure against `llm_usage_daily` (`<= $5.00/day`).
2. **Extraction (`src/lib/ai/intake.ts`):** Calls Groq (`temperature: 0`, `max_tokens: 900`, `12s` timeout) to extract workloads. Strict Zod validation rejects extra keys or bad types; legacy model names are mapped cleanly and marked `inferredFields`; omitted numeric fields remain `null` (`missingFields`).
3. **Human Confirmation Gate (`/analyzer`):** Users review amber-flagged inferred/missing fields, edit any parameter, and check the confirmation gate before submitting. Manual entry remains 100% functional if AI intake is unconfigured, rate-limited, or budget-exhausted (`fallbackToManual: true`). Form state persists in `localStorage` without PII.
4. **Calculation & Persistence (`POST /api/reports`):** Validates `AnalyzeWorkloadPayload`, executes the pure deterministic `calculateOptimizationReport()` engine, saves to `reports` and `workload_lines` in Neon PostgreSQL, and redirects to `/report/[publicId]` (or ephemeral `/report/local` preview when `DATABASE_URL` is unconfigured).
5. **Post-Report Lead Capture (`POST /api/leads`):** Optionally captures email, company, role, and spend band after report viewing, stores in the isolated `leads` table, and sends an email via Resend without blocking persistence if Resend fails.

---

## 4. Database Design (`src/lib/db/schema.ts`)

Managed with Drizzle ORM + `@neondatabase/serverless` (`drizzle/0000_spooky_umar.sql`):
- `reports`: Public ID (`tp_*`), pricing snapshot version & date, input mode, summary USD metrics, and non-PII `result_payload` JSONB. Indexed on `public_id` (unique) and `created_at`.
- `workload_lines`: Normalized child rows linked via `report_id` FK (`ON DELETE CASCADE`).
- `leads`: Isolated table for email/company/role/spend band + `email_delivery_status` + `email_provider_message_id`. Never joined or returned by public report queries.
- `llm_usage_daily` & `llm_usage_events`: Persistent UTC daily ledger (`spent_usd_micros`, `request_count`) and audit log using hashed client IPs (`SHA-256`).
- `rate_limits`: Atomic PostgreSQL sliding/fixed window buckets keyed by `<namespace>:<ipHash>`.

---

## 5. Deterministic Cost Engine & Optimization Order (`src/lib/cost-engine/`)

All arithmetic executes in integer micro-dollars (`1 USD = 1,000,000 micros`) to prevent floating-point drift and reconciles within `$0.0001`:
1. **Baseline:** `(requests * inputTokens * effectiveInputRate + requests * outputTokens * effectiveOutputRate) / 1e6`, automatically applying documented long-context thresholds (`>272K` on OpenAI Astra/Sol, `>100K` on Claude Haiku 5.5).
2. **Model Downgrade:** Filters `MODEL_REGISTRY` by `contextWindow >= avgInputTokens` and `MODEL_TASK_PROFILES` eligibility for `(taskType, qualityRequirement)`. Selects the lowest-cost eligible model strictly cheaper than baseline.
3. **Disjoint Traffic Partitioning:** Splits requests into `batchShare = batchEligiblePct / 100` (if selected model supports Batch API) and `syncShare = 1 - batchShare`.
4. **Prompt Caching (`syncShare`):** Applies only when caching is supported, `repeatedTokens >= minTokens` (512–4,096 depending on vendor), and net cost (95% read hits + 5% write overhead + explicit hourly storage where applicable) is strictly below uncached cost.
5. **Async Batch Pricing (`batchShare`):** Applies verified 50% batch discounts strictly to `batchShare` (disabled on DeepSeek, which uses Off-Peak UTC instead of an async Batch API). Excluded from caching/routing so the same request is never double-discounted.
6. **Intelligent Routing (`syncShare * routingSplitPct`):** Routes configurable share (default `30%`) of remaining synchronous requests to an economical model when task type and quality requirements allow (`must_stay_frontier` disables routing; `code_generation` and `agentic_multistep` skip economical routing under `good_enough`). Savings compute the exact net delta against post-caching synchronous spend.
7. **Meterline Committed Capacity:** Applies the assignment's illustrative flat `20%` discount to remaining post-routing spend, explicitly labelled as an illustrative assumption.

---

## 6. Security, Abuse Prevention & Spend Limits

- **Daily $5 LLM Ceiling:** `getServerEnv()` caps `LLM_DAILY_BUDGET_USD <= 5.00`. Before calling Groq, `reserveDailyLlmBudget()` atomically checks `spent_usd_micros + reserved_micros <= cap_micros` inside PostgreSQL (`UPDATE ... WHERE`), then `reconcileDailyLlmBudget()` adjusts to actual token usage after response/error. Concurrent bursts cannot exceed `$5/day`.
- **Rate Limits & Input Bounds:** Hourly hashed-IP limits on `/api/intake` (`15/hr`) and `/api/leads` (`10/hr`), `4,000`-char input cap, `900` max completion tokens, and `12s` fetch timeout.
- **Headers & Privacy:** `next.config.ts` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, and `Cache-Control: no-store` on `/api/*`. Raw client IPs are hashed with `IP_HASH_SALT` and never stored.

---

## 7. Stack Rationale & Scaling to 10,000 Reports / Day

- **Why Next.js + Drizzle + Neon + Groq + Resend:** Next.js App Router co-locates UI, server metadata/OG image generation, and typed Route Handlers in one deployable unit. Drizzle provides zero-runtime-bloat typed SQL over HTTP for serverless Neon PostgreSQL. Groq delivers sub-second structured extraction for `/api/intake`. Resend gives clean API-first delivery status tracking.
- **Latency & Spend Profile:** Manual calculation + DB insert takes `<50ms` compute + 1–2 serverless DB queries; AI intake stays `<2s` typical with a hard `12s` cutoff. At `$0.17/$0.36` per 1M tokens (`openai/gpt-oss-20b`), `$5/day` covers ~7,000–10,000 typical intake calls/day.
- **Scaling to 10,000 Reports / Day (~0.12 avg RPS, ~2–5 peak RPS):**
  1. Neon serverless pooling handles 10K daily writes effortlessly (~300K rows/month).
  2. Public `/report/[id]` pages are immutable snapshots and can be cached at the CDN (`Cache-Control: public, s-maxage=86400`) after creation, dropping DB read load by >90%.
  3. Move `rate_limits` hot-path checks to Upstash Redis / Vercel KV if burst RPS exceeds 50 RPS to avoid PostgreSQL row lock contention.
  4. Add asynchronous queue retry for Resend email delivery so transient email outages never degrade report-save latency.
