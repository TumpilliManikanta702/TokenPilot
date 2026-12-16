"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is my data stored?",
    answer:
      "Manual form entries stay in your browser's localStorage until you choose to generate a report, and we never save email addresses or company names inside localStorage. When you generate a shareable report, TokenPilot stores only your workload configuration and calculated numbers in PostgreSQL. Public report URLs never expose emails or private contact details. Plain-English intake text is processed on the server to extract structured fields and is not persisted unless you save a report.",
  },
  {
    question: "How accurate is this?",
    answer:
      "Every financial calculation is 100% deterministic TypeScript using verified provider list prices, documented minimum cache token thresholds, and official batch discounts. We never let an LLM calculate costs or invent savings. Actual invoices can still vary with real cache hit rates, reasoning/thinking token lengths, and prompt length spikes, so treat the output as an auditable financial estimate rather than a billing guarantee.",
  },
  {
    question: "Does the AI intake calculate my costs or invent pricing?",
    answer:
      "No. The server-side AI intake endpoint only extracts structured fields (provider, model, volume, tokens, task type) from your plain-English description and flags every inferred assumption visibly. You must review and confirm all rows before the deterministic cost engine runs.",
  },
  {
    question: "How do you prevent double-counting caching, batch, and routing savings?",
    answer:
      "TokenPilot partitions traffic into mutually exclusive slices. Batch-eligible requests receive only verified Batch API pricing (and are excluded from prompt caching and routing unless documented otherwise). Prompt caching and smart routing operate only on the remaining synchronous traffic, and routing savings measure the incremental net reduction against post-caching spend.",
  },
  {
    question: "Do I need an account or email address to see my optimization report?",
    answer:
      "No login or email is required. You see the complete breakdown, waterfall chart, per-workload explanations, and top-three eligible model alternatives immediately. Email capture is strictly optional after you review your report.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-800/80 rounded-2xl border border-slate-800/90 bg-[#0B1120]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question} className="px-5 py-4 sm:px-6">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left text-sm sm:text-base font-medium text-slate-100 hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
            >
              <span>{item.question}</span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-cyan-300" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                {item.answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
