# Landing Page Copy Specification

## Core Hero Copy

- **Headline (10 words):**  
  `Your AI bill is probably higher than it should be.`
- **Subheadline (19 words):**  
  `Analyze your LLM workload, discover smarter model choices, and uncover defensible opportunities to reduce inference costs without sacrificing quality.`
- **Primary CTA:**  
  `Analyze my LLM costs`

---

## Illustrative Preview & Mocked Social Proof Notice

> **IMPORTANT — Mocked / Illustrative Label:**  
> TokenPilot is a newly built product and does **not** display fabricated customer testimonials or fake usage counters on the live landing page. The illustrative report preview on `/` is explicitly labeled **"Illustrative Sample Report — Simulated Workload (Not Real Customer Data)"**.  
> Below is an explicitly labeled **mocked social proof block** drafted solely to satisfy the `LANDING_COPY.md` deliverable requirement and kept **off** the production UI until real customer quotes are collected:

*[MOCKED SOCIAL PROOF — NOT LIVE ON PRODUCTION UI]*  
*"TokenPilot showed us that 65% of our GPT-class support traffic didn't need frontier reasoning—and stopped us from double-counting batch and caching savings before our Series A margin review."* — **Mocked Persona: VP Engineering, B2B Support SaaS (Illustrative Placeholder)**

---

## Five Genuine FAQ Questions

1. **Is my data stored?**  
   Manual form entries stay in your browser's `localStorage` until you choose to generate a report, and we never save email addresses or company names inside `localStorage`. When you generate a shareable report, TokenPilot stores only your workload configuration and calculated numbers in PostgreSQL. Public report URLs never expose emails or private contact details. Plain-English intake text is processed on the server to extract structured fields and is not persisted unless you save a report.

2. **How accurate is this?**  
   Every financial calculation is 100% deterministic TypeScript using verified provider list prices, documented minimum cache token thresholds, and official batch discounts. We never let an LLM calculate costs or invent savings. Actual invoices can still vary with real cache hit rates, reasoning/thinking token lengths, and prompt length spikes, so treat the output as an auditable financial estimate rather than a billing guarantee.

3. **Does the AI intake calculate my costs or invent pricing?**  
   No. The server-side AI intake endpoint only extracts structured fields (provider, model, volume, tokens, task type) from your plain-English description and flags every inferred assumption visibly. You must review and confirm all rows before the deterministic cost engine runs.

4. **How do you prevent double-counting caching, batch, and routing savings?**  
   TokenPilot partitions traffic into mutually exclusive slices. Batch-eligible requests receive only verified Batch API pricing (and are excluded from prompt caching and routing unless documented otherwise). Prompt caching and smart routing operate only on the remaining synchronous traffic, and routing savings measure the incremental net reduction against post-caching spend.

5. **Do I need an account or email address to see my optimization report?**  
   No login or email is required. You see the complete breakdown, waterfall chart, per-workload explanations, and top-three eligible model alternatives immediately. Email capture is strictly optional after you review your report.
