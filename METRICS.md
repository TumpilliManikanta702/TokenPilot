# Product Metrics & Instrumentation Plan

## North Star Metric

**Weekly Qualified Optimization Reports Completed (`reports_with_savings_over_100_usd_per_week`)** — the number of non-duplicate workload reports generated each week that uncover at least `$100/month` in defensible optimization savings. Unlike vanity Daily Active Users (DAU), this directly measures genuine engineering value delivered and qualified top-of-funnel demand for committed-capacity routing.

---

## Three Core Input Metrics

1. **Analyzer Start-to-Report Completion Rate (`%`):** Ratio of users opening `/analyzer` who submit a confirmed workload and reach `/report/[id]`. Tracks UX clarity across both AI intake and manual entry.
2. **AI Intake Acceptance Without Full Re-Entry (`%`):** Share of AI-extracted sessions where users confirm and submit extracted workloads rather than abandoning or resetting to scratch. Measures prompt schema precision.
3. **Post-Report Action Conversion (`%`):** Percentage of viewers on `/report/[id]` who copy a shareable report link, click a high-savings Meterline capacity CTA, or subscribe to price-change alerts (`POST /api/leads`).

---

## Initial Instrumentation & Event Tracking

Server-side instrumentation logs non-PII operational events in PostgreSQL without storing raw user prompts or private lead fields alongside report events:
- `intake_requested` / `intake_succeeded` / `intake_fallback` (`status`, `prompt_tokens`, `completion_tokens`, `cost_micros` in `llm_usage_events`)
- `report_generated` (`input_mode`, `line_count`, `monthly_savings_usd`, `pricing_snapshot_version` in `reports`)
- `lead_captured` (`intent`: `full_report | meterline_intro | price_alert`, `email_delivery_status` in `leads`)

Frontend interaction counters (optional privacy-first telemetry without third-party trackers):
- `analyzer_mode_switched`, `report_link_copied`, `pricing_source_clicked`.

---

## Pivot Triggers (What Changes Product Direction)

1. **Analyzer drop-off > 55% at token input fields:** Indicates engineers do not know their average input/output tokens offhand -> prioritize CSV billing export upload from OpenAI/Anthropic dashboards.
2. **High report volume but < 5% lead/share action rate:** Signals static calculators feel one-off -> pivot toward continuous price-drop alerts and Slack/GitHub CI spend-drift monitoring.
3. **AI intake fallback rate > 20%:** Re-evaluate prompt extraction reliability or switch `GROQ_INTAKE_MODEL` to a larger structured-output model within the `$5/day` budget.
