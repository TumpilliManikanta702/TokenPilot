# TokenPilot Public Production Deployment Checklist

**Status Note:** Local build, typecheck, ESLint, 27 automated tests, live Neon PostgreSQL migrations, live Groq extraction, live Resend delivery (`delivered@resend.dev` via `onboarding@resend.dev`), and local OG image/PII verification are complete. Public GitHub push, GitHub Actions CI run, custom Resend domain verification (for arbitrary user recipients), Vercel deployment, and mobile Lighthouse measurement remain unexecuted until you complete the manual steps below.

---

## 1. Git Hygiene & Secret Safety (Pre-Push)

- [x] Verified [.gitignore](.gitignore) excludes `.env` and `.env.*` while allowing [.env.example](.env.example).
- [x] Verified `git check-ignore -v .env .env.local .env.production.local` ignores all secret env files.
- [x] Verified [.env.example](.env.example) contains safe placeholders only (no Neon URLs, Groq keys, Resend keys, or production salts).
- [x] Scanned repository source, tests, and docs for leaked credentials (`postgres://`, `gsk_`, `re_`) — zero real secrets found.
- [ ] Run `git status` locally to confirm `.env.local` is **not** listed as tracked/untracked before committing:
  ```powershell
  git status
  git add .
  git commit -m "feat: prepare TokenPilot for production deployment"
  ```

---

## 2. Public GitHub Repository & CI

- [ ] Create a public repository on GitHub and push `main`:
  ```powershell
  git remote add origin https://github.com/<your-username>/<your-repo>.git
  git push -u origin main
  ```
- [ ] Verify [.github/workflows/ci.yml](.github/workflows/ci.yml) passes green on GitHub Actions (`npm ci`, `npm run lint`, `npm run typecheck`, `npm run test:run`, `npm run build`).
- [ ] Maintain real, meaningful commits across at least **5 distinct calendar days** inside the assignment's 6-day window.

---

## 3. Neon PostgreSQL Production Configuration

- [x] Schema defined in [src/lib/db/schema.ts](src/lib/db/schema.ts) (`reports`, `workload_lines`, `leads`, `llm_usage_daily`, `llm_usage_events`, `rate_limits`) using `@neondatabase/serverless` HTTP driver (stateless, Vercel Serverless compatible).
- [x] SQL migration generated in [drizzle/0000_spooky_umar.sql](drizzle/0000_spooky_umar.sql) and applied cleanly against your `.env.local` Neon database via `npx drizzle-kit migrate`.
- [ ] If you provision a **separate production** Neon branch/database for Vercel (recommended to isolate staging smoke-test rows from production), run migrations against the production `DATABASE_URL`:
  ```powershell
  $env:DATABASE_URL="postgresql://..." ; npx drizzle-kit migrate
  ```

---

## 4. Vercel Project Setup & Environment Variables

- [ ] Import the GitHub repository in **Vercel** (`Framework Preset: Next.js`, `Install Command: npm install`, `Build Command: npm run build`).
- [ ] Configure all environment variables in **Vercel -> Project Settings -> Environment Variables** (Production & Preview):

| Variable | Scope | Value / Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | Server-only | Neon PostgreSQL pooled connection string (`?sslmode=require`) |
| `GROQ_API_KEY` | Server-only | Groq API key (`gsk_...`) |
| `GROQ_INTAKE_MODEL` | Server-only | `openai/gpt-oss-20b` |
| `RESEND_API_KEY` | Server-only | Resend API key (`re_...`) — required for live report emails |
| `RESEND_FROM_EMAIL` | Server-only | Verified sender domain or `TokenPilot <onboarding@resend.dev>` for initial sandbox tests |
| `NEXT_PUBLIC_APP_URL` | Public | Your canonical production URL (e.g., `https://tokenpilot.vercel.app`, no trailing slash). `getAppBaseUrl()` automatically falls back to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` on Preview builds if omitted. |
| `LLM_DAILY_BUDGET_USD` | Server-only | `5.00` (server enforces hard cap `<= 5.00`) |
| `LLM_MAX_INPUT_CHARACTERS` | Server-only | `4000` |
| `LLM_RATE_LIMIT_PER_HOUR` | Server-only | `15` |
| `LEAD_RATE_LIMIT_PER_HOUR` | Server-only | `10` |
| `IP_HASH_SALT` | Server-only | Strong random 32+ character string (do not reuse the dev placeholder) |

- [ ] Trigger a production deployment and confirm build logs finish green.

---

## 5. Post-Deployment Smoke Verification (Production URL)

Once deployed to `https://<your-app>.vercel.app`:

1. **Health & Graceful Degradation:**
   - Visit `https://<your-app>.vercel.app/api/health` -> verify `status: "ok"`, `capabilities.database: true`, `capabilities.aiIntake: true` (and `capabilities.emailDelivery: true` once `RESEND_API_KEY` is added).
   - If `RESEND_API_KEY` is omitted, confirm submitting the post-report lead form saves to Neon `leads` and honestly notifies the user that email delivery was skipped rather than claiming success.
2. **AI Intake & Manual Fallback:**
   - Open `/analyzer`, run the example plain-English prompt, verify amber `Inferred`/`Required` markers appear, confirm and submit.
3. **Persisted Shareable Report, OG Image & PII Exclusion:**
   - Copy the generated `/report/<publicId>` URL and inspect:
     - `https://<your-app>.vercel.app/report/<publicId>/opengraph-image` returns a valid `1200x630` PNG showing savings metrics (zero email/company PII).
     - `https://<your-app>.vercel.app/api/reports/<publicId>` returns workload & cost data only (zero lead PII).
     - Test link preview in [OpenGraph.xyz](https://www.opengraph.xyz/) or X Card Validator.
4. **Resend Email Verification (after adding `RESEND_API_KEY`):**
   - Submit your own email on a persisted `/report/<publicId>` page and verify actual inbox delivery and working share link.
5. **Mobile Lighthouse Audit (Production URL):**
   - Run Lighthouse (Mobile preset) against `https://<your-app>.vercel.app` and `/analyzer`:
     - Performance `>= 85`
     - Accessibility `>= 90`
     - Best Practices `>= 90`

---

## 6. Final Submission Updates

- [ ] Update [README.md](README.md) with your live **Deployed URL** and **Demo Video Link** (genuine screenshots in `public/screenshots/` are already embedded).
- [ ] Complete 3 real interviews in [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md).
- [ ] Complete daily log entries for Days 2–6 in [BUILD_LOG.md](BUILD_LOG.md).
