# Go-To-Market Strategy (TokenPilot)

## Target User & Company Stage

TokenPilot targets **CTOs, founding engineers, and AI platform leads** at **Seed to Series B B2B AI SaaS startups** (`$1,500–$40,000/month` in LLM API spend). At this stage, companies have moved past initial prototype validation into steady customer usage, yet lack a dedicated FinOps team or automated multi-provider gateway.

## Demand Trigger Moment

Demand spikes immediately after one of three operational shocks:
1. A monthly OpenAI/Anthropic invoice jumps 2x–4x after an enterprise customer onboarded or a new agentic feature shipped.
2. Board or finance review asks for gross-margin expansion before a Series A/B raise (where 25%–45% inference cost sits directly in COGS).
3. A major model release drops pricing by 50%–80%, prompting founders to ask *"Should we migrate off our flagship model?"*

## Search & Discovery Behavior

Target buyers search pragmatic, engineering-focused queries rather than generic "AI tools":
- *"OpenAI vs Anthropic API cost calculator"*
- *"reduce LLM API costs prompt caching batch"*
- *"when to switch from frontier model to flash or haiku"*
- *"LLM cost optimization waterfall"*

TokenPilot's `/pricing` verified rate card and `/report/[id]` shareable audits capture high-intent long-tail searches and peer engineering Slack shares.

## First 100 Users in 30 Days (Zero Paid Ads)

1. **Developer Communities & Technical Breakdown Posts (Weeks 1–2):** Publish deep, reproducible teardown posts on **Hacker News (Show HN)**, **r/LocalLLaMA**, **r/LLMDevs**, and **X/Twitter** illustrating real math bugs in common savings calculators (such as double-counting batch and prompt caching on OpenAI). Link directly to `/analyzer` with zero login gate.
2. **GitHub & Open-Source Integration (Week 2–3):** Publish our verified 6-provider pricing JSON + TypeScript waterfall engine as an inspectable open reference so engineers bookmark and verify numbers themselves.
3. **Founder & CTO Micro-Outreach (Weeks 2–4):** Engage directly in AI engineering Discord/Slack communities (Latent Space, MLOps Community, YC founder groups) by offering 5-minute deterministic cost audits on anonymized workload snippets and sharing public `/report/[id]` links.

## Meterline-Exclusive Distribution Channel

**Meterline Committed-Capacity Billing & Gateway Onboarding:** Unlike standalone calculators, Meterline already sees real-time token telemetry from gateway users and inbound prospects requesting committed-use API quotas. Embedding TokenPilot directly into Meterline's pre-sales onboarding and monthly usage digest turns every high-spend audit (`>$1,000/mo`) into a warm capacity contract conversation powered by Meterline's own pricing pool.

## Week-One Success Metrics

- **50+ completed workload analyses** (`/analyzer` -> report generated) without login friction.
- **>= 60% analyzer start-to-report completion rate** across manual and AI intake flows.
- **>= 15% of reports above $1,000/mo savings** converting to email capture or Meterline capacity walkthrough requests.
