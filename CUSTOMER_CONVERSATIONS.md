# Customer Conversations — TokenPilot

**Repository:** https://github.com/TumpilliManikanta702/TokenPilot  
**Live Application Walkthrough Target:** https://token-pilot-omega.vercel.app/

> **Status & Integrity Disclosure:** Per Credex assignment requirements, all customer interviews must reflect real conversations (`150–300 words` each once completed). **No monthly spending figures, API usage numbers, participant statements, direct quotes, or feature validations have been invented by the assistant.** Customers 1 (`Snehitha`), 2 (`Harsha`), and 3 (`Mani`) reflect user-submitted interview responses recorded on `2026-12-19`. Pre-interview focus areas and illustrative hypotheses are clearly separated from participant statements.

---

## 10–15 Minute Interview Script (Verbatim Guide)

- **Minute 0–2 (Context):** *"Thanks for taking 10 minutes. I built an open engineering tool called TokenPilot to break down LLM API spend without login or guesswork. Could you share your role, team/company stage, and roughly what your team spends per month on LLM APIs?"*
- **Minute 2–5 (Spend Spike & Model Choice):** *"Tell me about the last time an OpenAI/Anthropic/Gemini API bill surprised you. How does your team currently decide between flagship, mid-tier, and smaller models across endpoints?"*
- **Minute 5–8 (Caching & Batch Barriers):** *"Are you using prompt caching, 24-hour batch APIs, or routing in production right now? If not, what got in the way?"*
- **Minute 8–12 (Live Walkthrough at `https://token-pilot-omega.vercel.app/`):** Open `/analyzer` -> enter one workload -> inspect `/report/[id]`: *"Looking at this waterfall breakdown and Top-3 model table, what feels trustworthy vs. skeptical, and what number or detail is missing?"*
- **Minute 12–15 (Decision Blocker & Close):** *"If you wanted to act on this Monday, what is the single blocker—evals, latency, privacy, governance, or tooling? May I include anonymized quotes from your feedback?"*

---

## Customer 1 — Snehitha (`Neostats Analytics`) — `[CONDUCTED 2026-12-19 — FOLLOW-UP UPDATED]`

- **Perspective:** Analytics startup / business cost management
- **Focus Areas:** Monthly LLM API expenditure & budget visibility, unexpected API billing, choosing cost-effective models, scaling AI features without margin erosion, usefulness of TokenPilot savings reports.

### 1. Role, Stage & Real LLM Spend
- **Interviewer Context:** Analytics startup perspective exploring how inference cost fits into operating budgets (`Neostats Analytics`).
- **Participant Response (Role, Stage & Monthly LLM Spend):** Snehitha works as an **AI Engineer** at **Neostats Analytics** (startup stage). Her team spends approximately **$250/month** on LLM tooling/APIs—mostly using **Cursor**, plus **OpenAI** monthly for **information extraction and client/team projects**—and notes that inference costs feel high for a startup.

### 2. Past Billing Surprises & Model Selection
- **Interviewer Focus:** Triggers behind unexpected API bills and trade-offs when choosing between flagship vs. economical models.
- **Participant Statement:** Reported a billing surprise last month during an engagement for a foreign client company, where actual API costs came in higher than expected. Noted they use mostly **Cursor** and **have not tried accuracy comparisons/evaluations** across alternative models yet. Specific standalone OpenAI model IDs: *[Pending follow-up]*.

### 3. Caching, Batch & Routing Friction
- **Interviewer Focus:** Whether prompt caching, async batch processing, or model routing are used in analytics pipelines today.
- **Participant Statement:** Confirmed her team uses **prompt caching** alongside **model training** workflows, while relying mostly on **Cursor** for day-to-day AI work. Explicit 24-hour batch API and custom request-routing usage: *[Not yet adopted / pending follow-up]*.

### 4. Live TokenPilot Walkthrough
- **Interviewer Observation:** Participant visited the live TokenPilot site (`https://token-pilot-omega.vercel.app/`) during the session on `2026-12-19`.
- **Participant Feedback:** Found the site fast and genuinely helpful for predicting workload cost upfront before committing budget—remarking that if she ran her own company, she would use a tool like TokenPilot to forecast costs ahead of time for financial planning.

### 5. Decision Blocker
- **Participant Statement (Primary Blocker):** Has **not tried accuracy evaluations** yet (team relies mostly on **Cursor** rather than benchmarking cheaper direct-API models on their extraction tasks).
- **Direct Quotes (cleaned slightly for typos from interviewer notes, `2026-12-19`):**
  1. *"In a startup it costs high... our team uses LLMs monthly to extract information."*
  2. *"Last month we used [OpenAI] for a foreign company and we got more than we expected in costs."*
  3. *"I went to this website—it gives very fast how much it costs and predicts it. If I had my own company, I would use this type of application to predict beforehand how much it costs so we have planning."*
- **Most Surprising Interviewer Observation:** At ~$250/month with prompt caching and Cursor already in daily use, unexpected client-project cost spikes still caught the team off guard, and they had not yet run accuracy checks—making **upfront pre-project cost forecasting** as valuable to her as post-hoc bill optimization.
- **Resulting Product Changes (Confirmed Only After Interview):** Documented pre-project budget planning and the need for lightweight accuracy confidence before switching models; no application source code modified in this documentation update.

---

## Customer 2 — Harsha (`Cognizant`) — `[UPDATED 2026-12-19]`

- **Perspective:** Enterprise / production engineering & reliability
- **Focus Areas:** Balancing cost vs. client reliability, enterprise approval & security guardrails, pricing transparency & methodology trust.

### 1. Role, Stage & Real LLM Spend
- **Interviewer Context:** Enterprise / MNC engineering perspective (`Cognizant`) focused on client application delivery and production stability.
- **Participant Response:** **Software Engineer at Cognizant** developing and maintaining enterprise client applications. Team explores and uses **OpenAI GPT** and **Azure OpenAI** models; he does not directly manage the API budget, noting usage varies by project requirements and client workloads *(exact monthly USD figure not disclosed / outside his billing visibility)*.

### 2. Past Billing Surprises & Model Selection
- **Participant Statement:** Identified balancing cost and output quality as the primary challenge: enterprise clients expect consistent, reliable results, so teams cannot switch to a cheaper model without proper testing for accuracy, performance, and application impact.

### 3. Caching, Batch & Routing Friction
- **Participant Statement:** Uses prompt optimization and explores caching where possible, but noted that adopting batch processing or automatic model routing on enterprise projects requires formal technical evaluation and client approval due to security policies, data privacy, and production stability.

### 4. Live TokenPilot Walkthrough
- **Participant Feedback:** Stated that trusting a report requires understanding how savings are calculated and whether pricing is current, clearly seeing current vs. estimated savings alongside quality/latency impact, and having transparency on data security and model selection.

### 5. Decision Blocker
- **Participant Statement (Primary Blocker):** Client approval requirements, security/data-privacy policies, pre-switch accuracy testing, and clear proof of updated pricing and quality/latency trade-offs.
- **Direct Quotes:**
  1. *"Our team explores and uses models like OpenAI GPT and Azure OpenAI for AI-related features. I don't directly manage the API budget, but usage depends on the project requirements and client workloads."*
  2. *"Even if a cheaper model is available, we cannot switch without proper testing because it might affect accuracy, performance, or the overall application."*
  3. *"Security policies, data privacy, and production stability are the main considerations."*
- **Most Surprising Interviewer Observation:** Engineers building enterprise AI features often lack visibility into the underlying API bill—so TokenPilot also serves as an internal alignment artifact showing quality, latency, and updated pricing to budget owners and client approvers.
- **Resulting Product Changes:** Reinforced preserving transparent pricing verification dates, privacy disclosures (no PII in public reports), and explicit quality-tier evidence; no application source code modified in this documentation update.

---

## Customer 3 — Mani (`Infosys`) — `[UPDATED 2026-12-19]`

- **Perspective:** Developer / technical implementation
- **Focus Areas:** Token estimation & API usage workflows, comparing models on cost vs. capability, ease of starting in TokenPilot Analyzer, understanding optimization recommendations, developer-focused improvements.

### 1. Role, Stage & Real LLM Spend
- **Interviewer Context:** Hands-on implementation developer perspective (`Infosys`) focused on workflow friction and technical tooling.
- **Participant Response:** **Digital Specialist Engineer at Infosys** working on software development, backend engineering, enterprise applications, and AI integrations using approved AI services for text generation, summarization, and automation. API spending is managed at the project level *(exact monthly USD figure not available to him)*.

### 2. Past Billing Surprises & Model Selection
- **Participant Statement:** Estimates costs pre-launch from input tokens, expected output tokens, and anticipated request volume. Prefers smaller models for simple tasks (lower cost and latency) and selects stronger models via testing for complex work, noting unexpected bills come from usage spikes or unnecessarily large prompts.

### 3. Caching, Batch & Routing Friction
- **Participant Statement:** Has explored prompt optimization and caching to reduce repeated API calls and wants broader model routing, but faces integration complexity, output-quality consistency concerns, and enterprise security approvals *(explicit 24-hour batch API usage not separately specified)*.

### 4. Live TokenPilot Walkthrough
- **Participant Feedback:** Found the Analyzer easy to understand and populate, and liked comparing model costs; asked for direct API integration, real-time token tracking, and side-by-side comparisons of cost, latency, and output quality to evaluate recommendations pre-production.

### 5. Decision Blocker
- **Participant Statement (Primary Blocker):** Integration complexity for routing, maintaining consistent output quality, enterprise security approvals, and needing side-by-side latency/quality evidence alongside cost.
- **Direct Quotes:**
  1. *"We generally use approved AI services depending on project requirements. API spending is managed at the project level, so I don't have an exact monthly figure."*
  2. *"Unexpected costs can arise from increased usage or unnecessarily large prompts, so monitoring and optimization are important."*
  3. *"From a developer's perspective, I'd appreciate direct API integration, real-time token tracking, and side-by-side comparisons of cost, latency, and output quality."*
- **Most Surprising Interviewer Observation:** Even engineers who already estimate input/output tokens and request volume pre-launch still struggle with prompt bloat and want TokenPilot's model comparison paired with real-time token tracking and latency benchmarks.
- **Resulting Product Changes:** Documented developer demand for direct API/telemetry integration and side-by-side latency + quality metrics alongside cost; no application source code modified in this documentation update.

---

## Illustrative Pre-Interview Hypotheses (`[NON-EVIDENCE PLANNING NOTES]`)

> **Notice:** The points below capture initial **interviewer hypotheses** prepared prior to recording participant responses above. They are **not** real participant statements, validated requests, or evidence of customer interviews.

### 1. Snehitha — Neostats Analytics *(Startup / Business Cost Management Hypothesis)*
- Controlling operational expenses is expected to be a priority because rising LLM API costs directly compress startup budgets.
- TokenPilot's model recommendations and savings waterfall may help identify lower-cost alternatives and cost-comparison tradeoffs before selecting a provider.
- *Hypothesis to test:* Whether simple monthly budget tracking and spending alerts are valuable.

### 2. Harsha — Cognizant *(Enterprise / MNC Hypothesis)*
- Tracking API spend across multiple enterprise teams and projects is expected to be challenging without centralized cost attribution.
- Cost savings likely depend on preserving strict output quality/reliability and giving engineering leads defensible reports for decision-makers.
- *Hypothesis to test:* Whether team-level cost breakdowns, usage analytics, and deeper side-by-side optimization comparisons are required for enterprise adoption.

### 3. Mani — Infosys *(Developer / Technical Implementation Hypothesis)*
- Developers often lack fast ways to estimate token volume and compare model cost vs. performance before deployment.
- Plain-English workload intake and structured recommendations may reduce manual rate-card comparison work.
- *Hypothesis to test:* Whether concrete API integration snippets and richer model performance comparisons would increase developer utility.
