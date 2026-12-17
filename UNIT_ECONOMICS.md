# Unit Economics & Path to $1M ARR (Meterline + TokenPilot)

*Note: Figures below represent explicit financial modeling assumptions for Meterline's commercial model paired with TokenPilot as a top-of-funnel acquisition engine.*

---

## 1. Core Commercial Assumptions

- **Target Paying Customer Profile:** Seed/Series A AI SaaS spending `$10,000/month` average gross LLM inference before optimization.
- **Post-Optimization Committed Spend:** After TokenPilot's model downgrade, caching, batch, and routing optimizations (~45% architectural reduction), net metered spend flows through Meterline at `$5,500/month` gross token volume (`$66,000/year` per customer).
- **Meterline Revenue Model:** Meterline buys bulk upstream provider capacity at ~28%–32% committed volume discount and resells committed capacity + routing gateway at a **20% list-price discount** to the customer (`$5,500/month` billed to customer -> `$4,675/month` upstream capacity cost, yielding an **15% net gross margin** on committed token pass-through plus a **$499/month** routing gateway platform fee).
- **Monthly Revenue per Paying Customer:**
  - Platform fee: `$499/mo` (`90%` gross margin -> `$449/mo` gross profit)
  - Committed token spread (`15%` margin on `$5,500/mo`): `$825/mo` gross profit
  - **Total Gross Profit / Customer / Month:** `$1,274/mo` (`$15,288/year` gross profit; blended ACV including platform + spread = `$15,888/year` net revenue, or `$71,988/year` gross GMV).
  - **Blended Gross Margin on Net Revenue (platform fee + spread):** ~`96%` (`$1,274 / $1,324`); on total GMV including pass-through tokens: ~`21.2%`.

---

## 2. Channel-by-Channel CAC, Funnel Conversion & LTV

- **TokenPilot Infrastructure Variable Cost per Report:** `< $0.01` hosting/DB + `~$0.0005` Groq extraction (50% usage rate).
- **Per-Channel Acquisition Cost (Matching [GTM.md](GTM.md)):**
  1. **Show HN / r/LocalLLaMA / X Breakdown Posts:** `~8 hrs` engineering writing time (`$600` amortized) generating `~60` reports = **$10/report**.
  2. **Open-Source Rate Card & SEO Traffic:** `~10 hrs` catalog maintenance (`$750` amortized) generating `~125` organic reports/quarter = **$6/report**.
  3. **Founder Discord/Slack Audits (Micro-Outreach):** `~20 min` bespoke founder review per qualified lead (`$25` time) generating `1` targeted report = **$25/report**.
  4. **Meterline Pre-Sales Telemetry (Exclusive Channel):** Zero incremental media spend; embedded in gateway onboarding (`~$2/report` AE ops overhead).
  - **Blended Acquisition Cost Across Channels:** **~$12/qualified report** (using `$18/report` conservatively in unit math below).
- **Funnel Math (High-Savings Cohort `>$1,000/mo`):**
  - **Lead capture rate on qualified reports:** `20%`
  - **Report-to-call conversion:** `35%` of qualified leads (`7%` of qualified reports)
  - **Call-to-paying-customer conversion:** `25%` (`1.75%` report-to-close overall)
- **Customer Acquisition Cost (CAC):**
  - `57` qualified reports per closed customer × `$18` conservative organic CAC/report + `$450` founder/AE closing time = **$1,476 CAC** (`$1,134` at `$12` blended CAC).
- **Customer Lifetime Value (LTV):**
  - Assuming `2.5%` monthly logo churn (40-month average lifetime, conservative for sticky API gateway infrastructure):
  - `LTV = $1,274 gross profit/mo × 40 months` = **$50,960**.
  - **LTV : CAC Ratio:** `34.5x` (and **CAC Payback Period:** `1.16 months` — under 6 weeks!).

---

## 3. Path to $1M ARR in 18 Months

Counting **net ARR** (`platform fee + committed token margin = $1,324/mo = $15,888/year` per customer):
- **Customers needed for $1M Net ARR:** `$1,000,000 / $15,888` ≈ **63 paying customers** (or ~14 customers if counting gross committed token GMV of `$72K/yr`, though net ARR is the disciplined SaaS metric).
- **Monthly Customer Acquisition Needed (Months 1–18):**
  - Months 1–6 (Community + organic TokenPilot launch): `2` net new customers/mo = `12` customers (`$191K` ARR).
  - Months 7–12 (Case studies, SEO rate cards, outbound on high-savings cohort): `4` net new customers/mo = `24` cumulative + `12` = `36` customers (`$572K` ARR).
  - Months 13–18 (Meterline gateway referrals + expanded capacity contracts): `5` net new customers/mo = `30` added - `3` churned = **63 net active customers** = **$1.001M Net ARR** by Month 18.
