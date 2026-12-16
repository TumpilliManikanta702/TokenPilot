# TokenPilot Build Log

## Day 1 — 2026-12-15
**Hours worked:** 6
**Shipped today:** Initialized the TokenPilot Next.js 16 + TypeScript strict repository, Tailwind CSS v4 + self-hosted `geist` design system, verified 6-provider model pricing registry (`src/lib/models/registry.ts`) and task tier matrix (`src/lib/models/tiers.ts`), pure deterministic 6-stage cost engine (`src/lib/cost-engine/`), Groq AI intake endpoint (`POST /api/intake`) with strict Zod validation and `$5/day` atomic budget cap, multi-line `localStorage`-persisted `/analyzer` UI, `/report/[id]` and `/report/local` views with Recharts waterfall chart, dynamic Open Graph + Twitter metadata, Neon PostgreSQL + Drizzle ORM schema/migration (`drizzle/0000_spooky_umar.sql`), `POST /api/leads` with Resend integration, GitHub Actions CI workflow (`.github/workflows/ci.yml`), 21 automated Vitest + RTL tests, and project documentation.
**Learned:** Live pricing verification is mandatory—OpenAI GPT-6 (`Astra`/`Sol`/`Luna`), Anthropic Claude 5.5 (`Opus`/`Sonnet`/`Haiku`), Google Gemini 4/3.5, Mistral Large 4/Small 4/Ministral 3, DeepSeek V4 Pro/V4.1 Flash, and Groq GPT-OSS/Qwen have strict incompatibilities (e.g., OpenAI and Groq do not stack Batch API with prompt caching, DeepSeek uses scheduled Off-Peak UTC instead of an async Batch API, and Gemini 4 enforces a 4,096-token implicit cache floor). Switching from `next/font/google` to the self-hosted `geist` package also made `next build` succeed completely offline.
**Stuck on:** Resolved three blockers during build and verification: (1) React 19 ESLint `react-hooks/set-state-in-effect` and `react-hooks/purity` rules on `localStorage`/`sessionStorage` hydration (solved cleanly via `useSyncExternalStore`), (2) single-use Fetch `Response` stream consumption causing a 502 on the second call in a mocked rate-limit test, and (3) Windows EPERM file-lock when cleaning up headless Chrome's temporary profile right after killing the process. Live Neon PostgreSQL migration push, Groq/Resend credential testing, Vercel deployment, real customer interviews, and demo video recording remain pending user environment setup and outreach.
**Tomorrow:** Provision Neon PostgreSQL (`DATABASE_URL`), Groq (`GROQ_API_KEY`), and Resend (`RESEND_API_KEY`) credentials, run `npx drizzle-kit migrate`, deploy to Vercel, and begin real user outreach for `CUSTOMER_CONVERSATIONS.md`.

## Day 2 — 2026-12-16
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day in the six-day window). Planned: configure live Neon PostgreSQL, Groq, and Resend credentials, verify live DB persistence + email delivery, and deploy staging preview to Vercel.
**Learned:** Pending.
**Stuck on:** Pending live environment credentials.
**Tomorrow:** Run end-to-end verification on deployed URL, measure mobile Lighthouse scores, and conduct Customer Conversation 1.

## Day 3 — 2026-12-17
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day). Planned: conduct real customer interviews (1–2), document verbatim quotes in `CUSTOMER_CONVERSATIONS.md`, and refine analyzer defaults based on feedback.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Complete Customer Conversation 3 and verify social OG preview cards on external validators.

## Day 4 — 2026-12-18
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day). Planned: implement UX refinements from customer interviews and verify green GitHub Actions CI across commits.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Record live product walkthrough video and run final Lighthouse mobile audit.

## Day 5 — 2026-12-19
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day). Planned: record walkthrough demo video, embed live deployed URL and Lighthouse scores in `README.md`, and finalize entrepreneurial docs.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Final submission audit against Section 22 checklist.

## Day 6 — 2026-12-20
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day). Planned: final end-to-end smoke test on production Vercel URL, verify all 13 root Markdown files and CI status, and submit.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Assignment submission complete.
