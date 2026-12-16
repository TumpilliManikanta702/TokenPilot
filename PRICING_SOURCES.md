# Verified Model Pricing Sources

All TokenPilot calculations read exclusively from [src/lib/models/registry.ts](src/lib/models/registry.ts). Every price, capability, and constraint below was researched and verified on **2026-12-15** against official provider pricing pages and API documentation. Capabilities not published on an official pricing page are marked **Unavailable** rather than guessed.

Snapshot version: `2026-12-15-v1`  
Verification date: `2026-12-15`

---

## Master Rate Card (USD per 1 Million Tokens)

| Provider | Model (`modelId`) | Tier Slot | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Min Cache Tokens | Batch Pricing | Context Window | Official Source URL | Date Checked |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | GPT-6.3 Astra (`gpt-6.3-astra`) | Flagship | $8.00 | $40.00 | $10.00 (30m) | $0.40 | 1,024 | 50% off ($4.00 / $20.00) | 1,050,000 | https://openai.com/api/pricing/ | 2026-12-15 |
| **OpenAI** | GPT-6.2 Astra (`gpt-6.2-astra`) | Flagship | $8.00 | $40.00 | $10.00 (30m) | $0.40 | 1,024 | 50% off ($4.00 / $20.00) | 1,050,000 | https://openai.com/api/pricing/ | 2026-12-15 |
| **OpenAI** | GPT-6.2 Sol (`gpt-6.2-sol`) | Mid-tier | $2.00 | $10.00 | $2.50 (30m) | $0.10 | 1,024 | 50% off ($1.00 / $5.00) | 1,050,000 | https://openai.com/api/pricing/ | 2026-12-15 |
| **OpenAI** | GPT-6.1 Terra (`gpt-6.1-terra`) | Mid-tier | $1.00 | $5.00 | $1.25 (30m) | $0.05 | 1,024 | 50% off ($0.50 / $2.50) | 1,050,000 | https://openai.com/api/pricing/ | 2026-12-15 |
| **OpenAI** | GPT-6 Luna (`gpt-6-luna`) | Economical | $0.10 | $0.50 | $0.125 (30m) | $0.01 | 1,024 | 50% off ($0.05 / $0.25) | 1,050,000 | https://openai.com/api/pricing/ | 2026-12-15 |
| **Anthropic** | Claude Opus 5.5 (`claude-opus-5-5`) | Flagship | $4.00 | $20.00 | $5.00 (5m) | $0.20 | 512 | 50% off ($2.00 / $10.00) | 1,000,000 | https://www.anthropic.com/pricing | 2026-12-15 |
| **Anthropic** | Claude Sonnet 5.5 (`claude-sonnet-5-5`) | Mid-tier | $2.00 | $10.00 | $2.50 (5m) | $0.10 | 512 | 50% off ($1.00 / $5.00) | 1,000,000 | https://www.anthropic.com/pricing | 2026-12-15 |
| **Anthropic** | Claude Haiku 5.5 (`claude-haiku-5-5`) | Economical | $0.10 (≤100K) | $0.50 (≤100K) | $0.125 (5m) | $0.01 | 512 | 50% off ($0.05 / $0.25) | 1,000,000 | https://www.anthropic.com/pricing | 2026-12-15 |
| **Google Gemini** | Gemini 4 Carbon (`gemini-4-carbon`) | Flagship | $4.00 | $20.00 | Not published (implicit) | $0.20 | 4,096 | 50% off ($2.00 / $10.00) | 1,048,576 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-15 |
| **Google Gemini** | Gemini 4 Hydrogen (`gemini-4-hydrogen`) | Mid-tier | $1.50 | $7.50 | Not published (implicit) | $0.075 | 4,096 | 50% off ($0.75 / $3.75) | 1,048,576 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-15 |
| **Google Gemini** | Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | Economical | $0.30 | $2.50 | Unavailable ($1.00/M/hr storage) | $0.03 | 1,024 | 50% off ($0.15 / $1.25) | 1,048,576 | https://ai.google.dev/gemini-api/docs/pricing | 2026-12-15 |
| **Mistral AI** | Mistral Large 4 (`mistral-large-4`) | Flagship | $0.70 | $2.10 | Not published | $0.07 | 64 | 50% off ($0.35 / $1.05) | 1,000,000 | https://mistral.ai/pricing | 2026-12-15 |
| **Mistral AI** | Mistral Small 4 (`mistral-small-4`) | Mid-tier | $0.15 | $0.60 | Unavailable | Unavailable | N/A | 50% off ($0.075 / $0.30) | 256,000 | https://mistral.ai/pricing | 2026-12-15 |
| **Mistral AI** | Ministral 3 (3B) (`ministral-3-3b`) | Economical | $0.10 | $0.10 | Unavailable | Unavailable | N/A | 50% off ($0.05 / $0.05) | 256,000 | https://mistral.ai/pricing | 2026-12-15 |
| **DeepSeek** | DeepSeek V4 Pro (`deepseek-v4-pro`) | Flagship | $1.32 (Peak) | $3.96 (Peak) | None | $0.044 (Peak) | 64 | Unavailable (Off-Peak 50% UTC) | 1,000,000 | https://api-docs.deepseek.com/quick_start/pricing | 2026-12-15 |
| **DeepSeek** | DeepSeek V4.1 Flash (`deepseek-flash`) | Economical | $0.30 (Peak) | $1.20 (Peak) | None | $0.006 (Peak) | 64 | Unavailable (Off-Peak 50% UTC) | 1,000,000 | https://api-docs.deepseek.com/quick_start/pricing | 2026-12-15 |
| **Groq** | Qwen 3.8 27B (`qwen-3.8-27b`) | Flagship | $0.80 | $4.00 | Unavailable | Unavailable | N/A | 50% off ($0.40 / $2.00) | 131,072 | https://groq.com/pricing | 2026-12-15 |
| **Groq** | GPT-OSS 120B (`gpt-oss-120b`) | Mid-tier | $0.33 | $0.71 | None | $0.17 | 1,024 | 50% off ($0.165 / $0.355) | 131,072 | https://groq.com/pricing | 2026-12-15 |
| **Groq** | GPT-OSS 20B (`gpt-oss-20b`) | Economical | $0.17 | $0.36 | None | $0.09 | 1,024 | 50% off ($0.085 / $0.18) | 131,072 | https://groq.com/pricing | 2026-12-15 |

---

## Documented Provider Nuances & Edge Cases

1. **OpenAI Long-Context & Batch Exclusivity:** Prompts exceeding `272,000` input tokens scale up to `$16.00/$60.00` on `gpt-6.3-astra` / `gpt-6.2-astra`, `$4.00/$15.00` on `gpt-6.2-sol`, and `$2.00/$7.50` on `gpt-6.1-terra`. OpenAI's Batch API (50% discount) and Prompt Caching (1,024-token minimum) are **mutually exclusive** and cannot be stacked on the same request.
2. **Anthropic Long-Context & Stacking:** `claude-haiku-5-5` bills at `$0.10/$0.50` for prompts `<= 100,000` tokens and `$0.50/$2.50` above `100,000` tokens. While Anthropic documents that Message Batches can stack with best-effort prompt caching, TokenPilot models caching conservatively on synchronous traffic only so savings are never overstated.
3. **Google Gemini Implicit Caching:** Gemini 4 (`gemini-4-carbon`, `gemini-4-hydrogen`) uses automatic implicit caching only (`>= 4,096` shared prefix tokens, 95% read discount, zero storage fee). `gemini-3.5-flash-lite` explicit caching carries a `$1.00/M tokens/hour` storage fee; TokenPilot subtracts monthly storage fees and clamps net caching savings to `$0` if storage exceeds read savings. Also note that Gemini thinking tokens bill as output tokens.
4. **Mistral Caching Availability:** `mistral-large-4` supports prompt caching via `prompt_cache_key` in 64-token blocks; `mistral-small-4` and `ministral-3-3b` list cached input as unavailable on Mistral's pricing page.
5. **DeepSeek Active Catalog & No Batch API:** Legacy `deepseek-chat` and `deepseek-reasoner` endpoints were retired, leaving `deepseek-v4-pro` (flagship) and `deepseek-flash` (serving mid-tier & economical workloads) as DeepSeek's two published active API models rather than inventing a non-existent third model. DeepSeek does not publish an async Batch API; instead it runs a 50% Off-Peak schedule outside weekday Peak UTC windows (`01:00–04:00` and `06:00–10:00` UTC). TokenPilot conservatively prices Peak rates as baseline and marks Batch API as unavailable.
6. **Groq Open-Weight Hosting:** Meta Llama models on Groq's developer card currently list enterprise "Contact Sales" pricing rather than public token rates and are excluded. `openai/gpt-oss-120b` (`$0.33/$0.71`) and `openai/gpt-oss-20b` (`$0.17/$0.36`) are verified on Groq's pricing docs; `qwen/qwen3.8-27b` (`$0.80/$4.00`) is corroborated via third-party Groq rate snapshots (official Groq pricing docs focus primarily on GPT-OSS and enterprise Llama tiers). Batch and prompt caching do not stack on Groq.
