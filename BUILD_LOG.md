# TokenPilot Build Log

## Day 1 — 2026-12-15
**Hours worked:** 6
**Shipped today:** Initialized the TokenPilot Next.js 16 + TypeScript strict repository, Tailwind CSS v4 + self-hosted `geist` design system, verified 6-provider model pricing registry (`src/lib/models/registry.ts`) and task tier matrix (`src/lib/models/tiers.ts`), pure deterministic 6-stage cost engine (`src/lib/cost-engine/`), Groq AI intake endpoint (`POST /api/intake`) with strict Zod validation and `$5/day` atomic budget cap, multi-line `localStorage`-persisted `/analyzer` UI, `/report/[id]` and `/report/local` views with Recharts waterfall chart, dynamic Open Graph + Twitter metadata, Neon PostgreSQL + Drizzle ORM schema/migration (`drizzle/0000_spooky_umar.sql`), `POST /api/leads` with Resend integration, GitHub Actions CI workflow (`.github/workflows/ci.yml`), 21 automated Vitest + RTL tests, and project documentation.
**Learned:** Live pricing verification is mandatory—OpenAI GPT-6 (`Astra`/`Sol`/`Luna`), Anthropic Claude 5.5 (`Opus`/`Sonnet`/`Haiku`), Google Gemini 4/3.5, Mistral Large 4/Small 4/Ministral 3, DeepSeek V4 Pro/V4.1 Flash, and Groq GPT-OSS/Qwen have strict incompatibilities (e.g., OpenAI and Groq do not stack Batch API with prompt caching, DeepSeek uses scheduled Off-Peak UTC instead of an async Batch API, and Gemini 4 enforces a 4,096-token implicit cache floor). Switching from `next/font/google` to the self-hosted `geist` package also made `next build` succeed completely offline.
**Stuck on:** Resolved three blockers during build and verification: (1) React 19 ESLint `react-hooks/set-state-in-effect` and `react-hooks/purity` rules on `localStorage`/`sessionStorage` hydration (solved cleanly via `useSyncExternalStore`), (2) single-use Fetch `Response` stream consumption causing a 502 on the second call in a mocked rate-limit test, and (3) Windows EPERM file-lock when cleaning up headless Chrome's temporary profile right after killing the process. Live Neon PostgreSQL migration push, Groq/Resend credential testing, Vercel deployment, real customer interviews, and demo video recording remain pending user environment setup and outreach.
**Tomorrow:** Provision Neon PostgreSQL (`DATABASE_URL`), Groq (`GROQ_API_KEY`), and Resend (`RESEND_API_KEY`) credentials, run `npx drizzle-kit migrate`, deploy to Vercel, and begin real user outreach for `CUSTOMER_CONVERSATIONS.md`.

## Day 2 — 2026-12-16
**Hours worked:** 2
**Shipped today:** Completed live Neon PostgreSQL migrations (`drizzle/0000_spooky_umar.sql`), verified Groq (`POST /api/intake`) and Resend (`delivered@resend.dev`) sandbox integration, performed an end-to-end Chrome DevTools audit fixing nine runtime/UI bugs (including `React #418` `en-US` locale parity, `src/app/icon.svg`, resilient clipboard sharing, and `/analyzer` `0.328` CLS removal), pushed initial commit `9fd151d` to public GitHub (`TumpilliManikanta702/TokenPilot`), and confirmed green GitHub Actions CI run `49716858998`.
**Learned:** Windows/Chrome OS locales (`en-IN`) cause `React error #418` text mismatches during SSR hydration if `.toLocaleString()` omits `"en-US"`; `navigator.clipboard.writeText` can reject in automated Chrome without triggering legacy fallback branches unless nested separately.
**Stuck on:** Localhost mobile Lighthouse `/analyzer` Performance reached `83` (`CLS = 0`, down from `76`), still 2 points below `85` due to `3.4s` LCP from client-gated SSR rendering. Live Vercel deployment and custom Resend domain verification remain queued.
**Tomorrow:** Fix `/analyzer` SSR LCP so mobile Performance clears `>= 85`, align `PRICING_SOURCES.md` and `UNIT_ECONOMICS.md` formatting with the assignment brief, deploy to Vercel, and begin real user outreach.

## Day 3 — 2026-12-17
**Hours worked:** 3
**Shipped today:** Audited all repository deliverables against the assignment rubric, verified OpenAI API model IDs and pricing directly against live `developers.openai.com/api/docs/pricing` and model pages (adding `gpt-6-luna` >272K rates, surfacing `apiModelId` in the UI, and adding 3 registry verification guardrail tests for `31/31` total passing tests), refactored `/analyzer` SSR hydration (`95/97/100` localhost mobile Lighthouse), pushed `6316fde` with green GitHub Actions CI (`50021759851`), and deployed live to production at `https://token-pilot-omega.vercel.app`. Verified production `/api/health` HTTP `200` (`database: true`, `aiIntake: true`, `emailDelivery: true`), Neon PostgreSQL connectivity, Groq AI intake configuration, public report sharing, PostgreSQL lead persistence, and Resend report email delivery received in the Resend account inbox (verified for the account owner email; arbitrary external recipients require verifying a custom sending domain).
**Learned:** Separating `useSyncExternalStore` subscription cleanly removes post-hydration double-mount TBT on `/analyzer`, and verifying production health + DB/email flags directly after deployment confirms environment parity without exposing secrets.
**Stuck on:** Deployed URL mobile Lighthouse scores have not been measured yet, arbitrary external recipient emails require verifying a custom sending domain in Resend, and `CUSTOMER_CONVERSATIONS.md` (3 real interviews) + demo video recording remain pending.
**Tomorrow:** Measure mobile Lighthouse against `https://token-pilot-omega.vercel.app`, conduct real customer interviews for `CUSTOMER_CONVERSATIONS.md`, and record walkthrough demo video.

## Day 4 — 2026-12-18
**Hours worked:** 1
**Shipped today:** Audited the live production deployment (`https://token-pilot-omega.vercel.app`) and accessibility diagnostics (`lh-prod-home.json` and `lh-prod-analyzer.json`). Added `src/app/robots.ts` and `src/app/sitemap.ts` (replacing `404` responses on `/robots.txt` and `/sitemap.xml` with canonical SEO metadata), fixed the Lighthouse `heading-order` warning in `src/components/layout/footer.tsx` (`<h4>` -> `<h2>`), upgraded low-contrast `text-slate-500` captions to WCAG AA-compliant `text-slate-400` across core pages/forms, and updated `README.md` with the exact repository clone URL and verified Vercel mobile Lighthouse scores (`99/95/100` on `/` and `99/97/100` on `/analyzer`).
**Learned:** Running Lighthouse directly against the production deployment surfaced subtle heading-hierarchy and `text-slate-500` contrast deductions as well as missing `robots.txt`/`sitemap.xml` routes that functional UI tests alone didn't catch.
**Stuck on:** `CUSTOMER_CONVERSATIONS.md` (3 real customer interviews), custom Resend sending domain verification for arbitrary external recipients, and walkthrough demo video recording remain pending.
**Tomorrow:** Conduct real customer interviews for `CUSTOMER_CONVERSATIONS.md`, record the walkthrough demo video, and update `README.md` + `BUILD_LOG.md` Day 5.

## Day 5 — 2026-12-19
**Hours worked:** 1
**Shipped today:** Documented three stakeholder/customer conversations (`Snehitha` at Neostats Analytics, `Harsha` at Cognizant, and `Mani` at Infosys) in `CUSTOMER_CONVERSATIONS.md` with structured roles, spend/budget context, direct quotes, observations, and product takeaways, and reviewed remaining deliverables against `FINAL_SUBMISSION_AUDIT.md`.
**Learned:** Early-stage startup teams highlight upfront pre-project cost prediction for budget planning alongside post-hoc bill audits, whereas enterprise engineers emphasize accuracy validation, security/privacy approvals, and latency/quality clarity before switching models or enabling routing.
**Stuck on:** Walkthrough demo video recording (`README.md`), optional Resend custom domain verification for external recipients, and Day 6 final verification remain open before submission.
**Tomorrow:** Record and link the walkthrough demo video in `README.md`, update Day 6 in `BUILD_LOG.md` and `FINAL_SUBMISSION_AUDIT.md`, run final production/CI verification, and submit.

## Day 6 — 2026-12-20
**Hours worked:** 0
**Shipped today:** Not worked yet (upcoming calendar day). Planned: final end-to-end smoke test on production Vercel URL, verify all 13 root Markdown files and CI status, and submit.
**Learned:** Pending.
**Stuck on:** Pending.
**Tomorrow:** Assignment submission complete.
