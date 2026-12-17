# Automated Test Inventory

All automated tests run via **Vitest** and **React Testing Library** without requiring live paid LLM API keys or a live database connection (external network/DB boundaries are mocked or tested via injected in-memory ledgers).

## Command to Execute

```bash
npm run test:run
```

For full CI verification (typecheck, lint, tests, and production build):

```bash
npm run typecheck && npm run lint && npm run test:run && npm run build
```

---

## Test Suite Breakdown (31 Tests Across 5 Suites)

### 1. Cost Engine Suite — [tests/cost-engine/cost-engine.test.ts](tests/cost-engine/cost-engine.test.ts) (10 tests)

- **Test 1 — Baseline & Long-Context Calculation:** Verifies `(requests * tokens * price) / 1,000,000` in micro-dollars and checks OpenAI long-context pricing (`>272K` input tokens).
- **Test 2 — Quality-Gated Model Downgrade & Context Guard:** Verifies `must_stay_frontier` blocks economical downgrades and `300K`-token prompts never downgrade into `256K` or `131K` models.
- **Test 3 — Prompt Caching Rules:** Verifies unsupported caching (`mistral-small-4`), minimum prefix token thresholds, and storage break-even clamping (`gemini-3.5-flash-lite` never yields negative savings).
- **Test 4 — Batch Pricing & DeepSeek Unavailability:** Verifies 50% batch discounts (`ministral-3-3b`) and confirms DeepSeek models mark async Batch API unavailable.
- **Test 5 — Selective Intelligent Routing:** Verifies `must_stay_frontier` disables routing, `code_generation` under `good_enough` skips economical routing, and `chat` routes `30%` of synchronous traffic cleanly.
- **Test 6 — Committed Capacity Assumption:** Verifies the illustrative 20% Meterline discount applies to remaining post-routing spend and toggles cleanly when disabled.
- **Test 7 — Non-Double-Counting & Waterfall Reconciliation:** Verifies `100%` batch traffic records `$0` caching and `$0` routing, and multi-line workloads reconcile `baseline - optimized` against summed levers within `$0.0001` micro-precision (`<= $0.03` display rounding).
- **Test 8 — Zero / Empty Input Handling:** Confirms empty workload arrays return `$0` totals safely without `NaN` or negative savings.
- **Test 22 — Registry & Task-Tier Completeness:** Confirms all 6 required providers exist in `MODEL_REGISTRY` and every model has complete 6-task coverage in `MODEL_TASK_PROFILES`.
- **Test 25 — Strict Frontier Guard:** Confirms `must_stay_frontier` on `gpt-6.3-astra` recommends `claude-opus-5-5` or `gemini-4-carbon` without dropping into budget tiers.

### 2. AI Intake Validation Suite — [tests/ai/intake-validation.test.ts](tests/ai/intake-validation.test.ts) (4 tests)

- **Test 9 — Valid Structured Response:** Parses and normalizes valid Groq JSON into catalog-verified workload rows.
- **Test 10 — Strict Schema Rejection:** Rejects negative request counts, percentages `>100`, and unauthorized hallucinated cost keys (`inventedMonthlyCostUsd`).
- **Test 11 — Missing Fields & Inferred Alias Handling:** Preserves unstated numeric fields as `null` inside `missingFields` and maps legacy aliases (e.g. `gpt-4o`) into `inferredFields`.
- **Test 12 — Malformed JSON Fallback:** Verifies non-JSON prose and truncated JSON throw `AiIntakeError("MALFORMED_JSON")`.

### 3. API, Security & Privacy Suite — [tests/api/security-and-routes.test.ts](tests/api/security-and-routes.test.ts) (10 tests)

- **Test 13 — Form & Schema Validation:** Confirms `workloadLineSchema` rejects zero requests, out-of-range percentages, and context-window overflows.
- **Test 14 — AI Fallback & IP Rate Limiting:** Verifies `POST /api/intake` returns `503` with `fallbackToManual: true` when unconfigured and `429` once hourly IP limit is exceeded (using mocked `fetch`).
- **Test 15 — Hard $5/Day LLM Budget Enforcement:** Verifies `LLM_DAILY_BUDGET_USD > 5.00` fails server env validation and `reserveDailyLlmBudget()` blocks requests past `$5.00`.
- **Test 16 — Ephemeral Report Calculation & Lead Validation:** Verifies `POST /api/reports` computes real deterministic output without DB, `createLeadSchema` rejects bad emails, and `POST /api/leads` returns `503` honestly when DB is absent.
- **Test 20 — Public Report Privacy & Metadata:** Confirms `GET /api/reports/[id]` omits email/company PII and `generateMetadata` returns dynamic savings title, canonical URL, and `summary_large_image` Twitter metadata.
- **Test 21 — Honest Resend Delivery Failure Reporting:** Verifies `POST /api/leads` persists the lead (`saved: true`) while honestly returning `emailSent: false` when Resend fails.
- **Test 23 — Concurrent $5/Day Budget Enforcement & Production DB Guard:** Fires 25 concurrent `reserveDailyLlmBudget` calls and verifies the `$5.00` ceiling is never exceeded, and confirms `NODE_ENV=production` fails closed without `DATABASE_URL`.
- **Test 26 — Live Health Check Reachability:** Verifies `/api/health` returns `503 degraded` if `DATABASE_URL` fails `SELECT 1` and `200 ok` when unconfigured.
- **Test 27 — Resend Email Payload Readiness:** Verifies `sendReportEmail()` behavior when `RESEND_API_KEY` is unconfigured and handles `html` + `text` formatting.
- **Test 28 — Resend Sandbox Error Sanitization:** Confirms `sanitizeResendError()` strips owner email addresses from Resend sandbox rejection messages so private contact information never leaks to form visitors.

### 4. UI & Conditional Business CTA Suite — [tests/components/analyzer-and-cta.test.tsx](tests/components/analyzer-and-cta.test.tsx) (4 tests)

- **Test 17 — High-Savings Meterline CTA (`>$1,000/mo`):** Verifies prominent committed-capacity CTA renders above `$1,000/mo`.
- **Test 18 — Low-Savings Honest Message (`<$50/mo`):** Verifies honest efficiency message and `"Get notified when prices change for your stack"` CTA render below `$50/mo`.
- **Test 19 — Public Report View Privacy:** Verifies `ReportView` renders workload lines, top-3 comparisons, and explicit PII exclusion notice.
- **Test 24 — Reload Persistence & Review Confirmation Gate:** Verifies `/analyzer` preserves the AI confirmation gate after `localStorage` reload and stores zero email/company PII.

### 5. Registry Governance & Source Parity Suite — [tests/models/registry-verification.test.ts](tests/models/registry-verification.test.ts) (3 tests)

- **Test 29 — Registry URL, Date & Rate Invariants:** Verifies every model entry enforces `https://` official documentation URLs (with OpenAI pointing directly to `developers.openai.com/api/docs/pricing`), `YYYY-MM-DD` check dates, positive prices (`output >= input`), and valid context windows.
- **Test 30 — OpenAI Allowlist & Verified Pricing Lock:** Prevents unverified OpenAI model IDs or modified standard/cache/batch/`>272K` long-context prices (`gpt-6.3-astra`, `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-6-luna`) from silently entering the catalog.
- **Test 31 — `PRICING_SOURCES.md` Parity:** Reads `PRICING_SOURCES.md` directly and verifies every registered OpenAI `apiModelId`, input/output rate, and model doc URL matches the documentation verbatim.

---

## CI & Production Verification Snapshot (2026-12-17)

- **GitHub Actions CI (Commit `6316fde`):** Passed ([Run #50021759851](https://github.com/TumpilliManikanta702/TokenPilot/actions/runs/50021759851) — `Lint`, `TypeScript type-check`, `31/31` Vitest tests, and `Production build`).
- **Live Production URL:** https://token-pilot-omega.vercel.app
  - **`GET /api/health`:** Returned HTTP `200` (`status: "ok"`, `capabilities: { database: true, aiIntake: true, emailDelivery: true }`).
  - **Integrations Verified Live:** Neon PostgreSQL connectivity, Groq AI intake configuration, PostgreSQL lead persistence, public report sharing, and Resend optimization report email delivery received in the account owner inbox (email delivery is verified for the Resend account email; sending to arbitrary external recipients requires a verified custom sending domain).
  - **Not Yet Claimed / Pending:** Deployed production mobile Lighthouse scores and real customer interviews remain unexecuted until explicitly measured/conducted.
