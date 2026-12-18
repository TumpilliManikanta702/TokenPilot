# TokenPilot — LLM Cost Intelligence & Optimization Platform

TokenPilot helps engineering leaders and founders analyze multi-provider LLM workloads, discover quality-safe model downgrades, and quantify prompt caching, batch processing, intelligent routing, and committed-capacity savings before any login or email prompt. It combines optional Groq-powered natural-language workload extraction with a pure, deterministic micro-dollar calculation engine backed by verified provider pricing.

**Built for:** CTOs, founding engineers, AI engineering leads, and backend engineers managing production LLM expenditure across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.

- **Deployed URL:** https://token-pilot-omega.vercel.app
- **Demo Video:** *Pending walkthrough recording*

---

## Core Features

1. **Dual-Mode Workload Analyzer (`/analyzer`):** Switch between Plain-English AI Intake (`POST /api/intake`) and a multi-line structured editor supporting all 6 required providers (flagship, mid-tier, and economical tiers), 6 task types, 3 quality gates, `localStorage` draft persistence (zero PII), and add/duplicate/remove/reset actions.
2. **Strict AI Guardrails & Human Review Gate:** The LLM extracts fields only (never computes dollars), flags inferred values in amber, preserves missing numbers as `null`, enforces IP rate limits + a persistent `$5.00/day` atomic PostgreSQL spending cap, and falls back smoothly to manual entry on any failure.
3. **Non-Double-Counted Deterministic Waterfall (`src/lib/cost-engine/`):** Evaluates baseline spend, quality-eligible downgrades, prompt caching (with min-token thresholds & storage break-even checks), async Batch API discounts, selective smart routing, and the illustrative 20% Meterline committed-capacity assumption over mutually exclusive traffic slices.
4. **Financial Intelligence Report (`/report/[id]`):** Headline metrics, Recharts waterfall chart, per-workload explanations, top-three eligible model comparisons with benchmark/pricing links, conditional CTAs (`>$1,000/mo` Meterline capacity vs `<$50/mo` honest lean-stack price alert), dynamic OG image, and Twitter card metadata.
5. **Privacy-First Persistence & Email Delivery:** Neon PostgreSQL + Drizzle ORM stores non-PII public reports separately from optional post-report leads (`POST /api/leads`), and Resend delivery reports true sent/failed status without blocking lead persistence.

---

## Screenshots

*(Captured genuinely from the compiled production server running locally at `http://127.0.0.1:3199`.)*

### 1. Landing Page (`/`)
![TokenPilot Landing Page](public/screenshots/landing.png)

### 2. Workload Analyzer (`/analyzer`)
![TokenPilot Workload Analyzer](public/screenshots/analyzer.png)

### 3. Optimization Report & Waterfall (`/report/[id]`)
![TokenPilot Optimization Report](public/screenshots/report.png)

---

## Local Installation & Development

### Prerequisites
- Node.js `22+` (verified on `v24.16.0`) and `npm`
- Optional for persistence, AI extraction, and email: Neon PostgreSQL database, Groq API key, Resend API key

### Setup

```bash
git clone https://github.com/TumpilliManikanta702/TokenPilot.git
cd TokenPilot
npm install
cp .env.example .env.local
```

Run local development server:

```bash
npm run dev
```

Open `http://localhost:3000`. Even without environment variables configured, the landing page, `/pricing`, `/docs`, `/analyzer`, and deterministic `/report/local` calculation preview work out of the box.

### Database Migrations (Neon PostgreSQL + Drizzle)

Once `DATABASE_URL` is configured in `.env.local`:

```bash
npx drizzle-kit migrate
```

---

## Environment Variables

See [.env.example](.env.example) for the full template. All API keys remain server-only.

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | For persisted reports/leads/prod ledger | `""` | Neon PostgreSQL connection string |
| `GROQ_API_KEY` | For AI intake | `""` | Server-only Groq API key |
| `GROQ_INTAKE_MODEL` | No | `openai/gpt-oss-20b` | Groq structured extraction model |
| `RESEND_API_KEY` | For transactional email | `""` | Server-only Resend API key |
| `RESEND_FROM_EMAIL` | No | `TokenPilot <reports@tokenpilot.dev>` | Verified sender address (`TokenPilot <onboarding@resend.dev>` for Resend sandbox) |
| `NEXT_PUBLIC_APP_URL` | Yes in prod | `http://localhost:3000` | Canonical base URL for share links & OG cards |
| `LLM_DAILY_BUDGET_USD` | No | `5.00` | Server-enforced cap (hard ceiling `<= 5.00`) |
| `LLM_MAX_INPUT_CHARACTERS` | No | `4000` | Max plain-English character limit |
| `LLM_RATE_LIMIT_PER_HOUR` | No | `15` | Hourly IP limit on `POST /api/intake` |
| `LEAD_RATE_LIMIT_PER_HOUR` | No | `10` | Hourly IP limit on `POST /api/leads` |
| `IP_HASH_SALT` | Yes in prod | dev fallback | Secret salt for SHA-256 IP hashing |

---

## Testing & Verification

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint (Next.js + React Compiler checks)
npm run test:run    # Vitest (31 tests across 5 suites; mocks external APIs)
npm run build       # Production Next.js Turbopack build
```

See [TESTS.md](TESTS.md) for the complete inventory of all 31 automated tests and CI run [`50021759851`](https://github.com/TumpilliManikanta702/TokenPilot/actions/runs/50021759851) (commit `6316fde`, passed).

---

## Deployment (Vercel + Neon)

- **Production Status (`https://token-pilot-omega.vercel.app`):** Deployed live with GitHub Actions CI (`548213a` and prior commits) passing, `/api/health` returning HTTP `200` (`database: true`, `aiIntake: true`, `emailDelivery: true`), Neon PostgreSQL connectivity verified, Groq AI intake configured, public report sharing verified, lead capture persisted in PostgreSQL, and optimization report email delivered and received in the Resend account inbox. Live deployed mobile Lighthouse measurements: `/` **99 Perf / 95 A11y / 100 BP**; `/analyzer` **99 Perf / 97 A11y / 100 BP**. *(Note: Resend delivery was verified for the account owner email; arbitrary external recipients require a verified custom sending domain. Demo video recording remains pending.)*

Setup steps for replicating deployment:

1. Create a Neon PostgreSQL database and apply migrations (`npx drizzle-kit migrate`).
2. Import the GitHub repository into Vercel.
3. Configure environment variables (`DATABASE_URL`, `GROQ_API_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `NEXT_PUBLIC_APP_URL`, `IP_HASH_SALT`).
4. Deploy and verify `/api/health` returns `capabilities.database: true`.
5. Measure Lighthouse Performance (`>= 85`), Accessibility (`>= 90`), and Best Practices (`>= 90`) on mobile against the deployed URL.

---

## Decisions (Key Engineering & Product Trade-Offs)

1. **Integer Micro-Dollar Arithmetic vs. IEEE-754 Floats:** All token pricing calculations convert USD into integer micro-dollars (`1 USD = 1,000,000 micros`) and telescope sequentially (`costBefore - costAfter`) inside `src/lib/cost-engine/`. This eliminates floating-point drift on sub-cent per-million rates and reconciles baseline-to-optimized spend within `$0.0001`.
2. **Disjoint Traffic Partitions vs. Naive Discount Multiplication:** Because OpenAI and Groq forbid stacking Batch API with prompt caching, and Anthropic batch cache hits are best-effort only, TokenPilot splits `batchShare` and `syncShare = 1 - batchShare` cleanly so caching and routing never double-discount batch traffic. The trade-off is slightly conservative savings on Anthropic batch+cache workloads, which is documented transparently on every report.
3. **LLM Field Extraction Only vs. End-to-End AI Recommendations:** Groq is strictly isolated to parsing English text into a `.strict()` Zod schema inside `POST /api/intake`, returning `null` for unstated token numbers and flagging inferences in amber. Pricing lookups, quality filtering, and cost calculations remain 100% deterministic TypeScript so the app never hallucinates prices and stays fully usable when `GROQ_API_KEY` is unset or the `$5/day` cap is hit.
4. **Atomic PostgreSQL Cost Reservation vs. Post-Hoc Counters:** `reserveDailyLlmBudget()` performs a conditional `UPDATE ... WHERE spent_usd_micros + estimated <= cap` before calling Groq and reconciles afterward, rather than incrementing after the API returns. This prevents concurrent request bursts from breaching the `$5/day` ceiling.
5. **Self-Hosted `geist` Font Package vs. Remote Google Fonts Fetch:** Using Vercel's `geist` package bundles local `.woff2` font files directly inside the Next.js build instead of fetching `fonts.googleapis.com` at compile time, guaranteeing deterministic offline/CI builds and zero third-party font requests.

---

## Required Documentation Index

- [ARCHITECTURE.md](ARCHITECTURE.md) · [PRICING_SOURCES.md](PRICING_SOURCES.md) · [MODEL_TIERS.md](MODEL_TIERS.md) · [PROMPTS.md](PROMPTS.md) · [TESTS.md](TESTS.md) · [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md)
- [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY.md](LANDING_COPY.md) · [METRICS.md](METRICS.md)
