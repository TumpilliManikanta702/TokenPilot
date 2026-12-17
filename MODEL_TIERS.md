# Model Quality Tiers & Evidence Registry

TokenPilot separates **provider tier slot** (flagship / mid / economical inside a single vendor) from **cross-provider task capability tier** (`frontier` / `strong_mid` / `economical`) encoded in [src/lib/models/tiers.ts](src/lib/models/tiers.ts).

All placements were reviewed on **2026-12-15** using public leaderboards and vendor model cards:
- **Artificial Analysis Intelligence Index (v5.0.2):** https://artificialanalysis.ai/leaderboards/models
- **LMArena (LMSYS Chatbot Arena):** https://lmarena.ai/leaderboard
- Official provider documentation listed in [PRICING_SOURCES.md](PRICING_SOURCES.md).

---

## Quality Requirement Gates

| User Selection | Allowed Capability Tiers | Routing Behavior |
| :--- | :--- | :--- |
| **Must stay frontier** | `frontier` only (`GPT-6.3 Astra`, `GPT-6.2 Astra`, `Claude Opus 5.5`, `Gemini 4 Carbon`) | Smart routing to economical tier disabled |
| **Good enough is fine** | `frontier`, `strong_mid` | Routing allowed on `chat`, `classification_extraction`, `summarisation`, `rag_qa` (skipped on `code_generation` and `agentic_multistep`) |
| **Cheapest that works** | `frontier`, `strong_mid`, `economical` | All verified models eligible if context window fits |

---

## Per-Model Placement Across All 6 Task Types

| Model | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step | Evidence URL & Judgment / Uncertainty |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **GPT-6.3 Astra** | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://artificialanalysis.ai/leaderboards/models — Composite Intelligence Index ~64.0 Max; top coding & agentic tool use. |
| **GPT-6.2 Astra** | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://artificialanalysis.ai/leaderboards/models — Frontier GPT-6 Astra release at identical $8/$40 pricing; check GPT-6.3 Astra or Opus 5.5. |
| **GPT-6.2 Sol** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | https://developers.openai.com/api/docs/pricing — High-efficiency workhorse at $2/$10; trails Astra/Opus on hardest multi-step frontier evals. |
| **GPT-6.1 Terra** | `strong_mid` | `strong_mid` | `strong_mid` | `economical` | `strong_mid` | `economical` | https://developers.openai.com/api/docs/pricing — Balanced $1/$5 mid-low tier; verify complex repo-wide coding against Sol/Astra. |
| **GPT-6 Luna** | `economical` | `strong_mid` | `economical` | `economical` | `economical` | `economical` | https://developers.openai.com/api/docs/pricing — Strong structured extraction/classification; unsuitable for complex multi-step planning without evals. |
| **Claude Opus 5.5** | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://artificialanalysis.ai/leaderboards/models — Leading long-context reasoning & coding (~59–65 index) at half Astra's list price ($4/$20). |
| **Claude Sonnet 5.5** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | https://www.anthropic.com/pricing — Strong balanced coding & RAG workhorse; trails Opus 5.5 on hardest frontier tasks. |
| **Claude Haiku 5.5** | `economical` | `strong_mid` | `economical` | `economical` | `economical` | `economical` | https://www.anthropic.com/pricing — High-speed classifier/extractor under 100K tokens; 5x price jump above 100K tokens reduces long-RAG value. |
| **Gemini 4 Carbon** | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | `frontier` | https://artificialanalysis.ai/leaderboards/models — Unified 1M context frontier flagship (~60–62 index); thinking tokens bill as output. |
| **Gemini 4 Hydrogen** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | https://ai.google.dev/gemini-api/docs/pricing — Mid-tier 1M unified context at $1.50/$7.50; implicit caching requires >= 4,096 prefix tokens. |
| **Gemini 3.5 Flash-Lite** | `economical` | `strong_mid` | `economical` | `economical` | `economical` | `economical` | https://ai.google.dev/gemini-api/docs/pricing — Built for lightweight subagents & parsing; $2.50/M output limits verbose generation savings. |
| **Mistral Large 4** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | https://mistral.ai/pricing — Competitive open-weight MoE ($0.70/$2.10); positioned below Astra/Opus/Carbon on composite frontier benchmarks. |
| **Mistral Small 4** | `strong_mid` | `strong_mid` | `strong_mid` | `economical` | `strong_mid` | `economical` | https://mistral.ai/pricing — Hybrid instruct/reasoning 256K MoE; lacks prompt caching support. |
| **Ministral 3 (3B)** | `economical` | `economical` | `economical` | `economical` | `economical` | `economical` | https://mistral.ai/pricing — Ultra-cheap 3B classifier/router; small parameter count struggles with multi-constraint synthesis. |
| **DeepSeek V4 Pro** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | https://lmarena.ai/leaderboard — High-efficiency reasoning & coding at $1.32/$3.96; text-only and verify data residency requirements. |
| **DeepSeek V4.1 Flash** | `strong_mid` | `strong_mid` | `strong_mid` | `economical` | `strong_mid` | `economical` | https://api-docs.deepseek.com/quick_start/pricing — Strong price-to-intelligence value; relies on Off-Peak UTC rather than async Batch API. |
| **Qwen 3.8 27B (Groq)** | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `strong_mid` | `economical` | https://groq.com/pricing — Fast LPU reasoning/coding open-weight model; 131K context limit and no prompt caching. |
| **GPT-OSS 120B (Groq)** | `strong_mid` | `strong_mid` | `strong_mid` | `economical` | `strong_mid` | `economical` | https://groq.com/pricing — High-throughput 120B open-weight model with caching; not a frontier code/agentic replacement. |
| **GPT-OSS 20B (Groq)** | `economical` | `strong_mid` | `economical` | `economical` | `economical` | `economical` | https://groq.com/pricing — Fast 20B router/extractor; best constrained to JSON schemas and simple routing. |

---

## Limitations & Uncertainty Disclosure

Public benchmarks measure aggregate capability rather than your company's exact prompt distribution, latency SLA, or safety filters. TokenPilot restricts `"Must stay frontier"` strictly to verified top-bracket flagships (`GPT-6.3/6.2 Astra`, `Claude Opus 5.5`, `Gemini 4 Carbon`) so frontier workloads never silently drop to unverified budget models, while encouraging teams to run internal evals before switching production traffic.
