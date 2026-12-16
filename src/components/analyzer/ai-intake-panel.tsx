"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { NormalizedIntakeLine } from "@/lib/ai/schemas";
import { Button } from "@/components/ui/button";

const EXAMPLE_DESCRIPTION =
  "We run a support chatbot using GPT-4-class models with 40,000 conversations per month. Each conversation has approximately 2,000 input tokens and 500 output tokens. We also run a nightly ticket classification job processing 200,000 tickets. We use a long shared system prompt and around 30% of requests can wait until the next day.";

const MAX_CHARS = 4000;

interface AiIntakePanelProps {
  onExtracted: (lines: NormalizedIntakeLine[], overallNotes: string) => void;
  onFallbackToManual: () => void;
}

type IntakeUiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; count: number; overallNotes: string }
  | { status: "error"; code: string; message: string };

export function AiIntakePanel({
  onExtracted,
  onFallbackToManual,
}: AiIntakePanelProps) {
  const [description, setDescription] = useState("");
  const [uiState, setUiState] = useState<IntakeUiState>({ status: "idle" });

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setUiState({
        status: "error",
        code: "VALIDATION",
        message:
          "Describe your workload in at least 10 characters, or switch to manual entry.",
      });
      return;
    }

    setUiState({ status: "loading" });

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload = (await res.json()) as {
        ok: boolean;
        workloads?: NormalizedIntakeLine[];
        overallNotes?: string;
        code?: string;
        error?: string;
      };

      if (!res.ok || !payload.ok || !payload.workloads) {
        setUiState({
          status: "error",
          code: payload.code ?? "INTAKE_FAILED",
          message:
            payload.error ??
            "AI extraction failed. You can edit all workloads directly in the manual form.",
        });
        return;
      }

      setUiState({
        status: "success",
        count: payload.workloads.length,
        overallNotes: payload.overallNotes ?? "",
      });
      onExtracted(payload.workloads, payload.overallNotes ?? "");
    } catch {
      setUiState({
        status: "error",
        code: "NETWORK_ERROR",
        message:
          "Network error reaching the AI intake endpoint. Falling back to manual form.",
      });
    }
  }

  const charCount = description.length;
  const overLimit = charCount > MAX_CHARS;

  return (
    <form
      onSubmit={handleExtract}
      className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            Plain-English Workload Extraction
          </div>
          <p className="text-xs text-slate-400">
            Describe your LLM endpoints in plain English. The AI extracts structured
            fields only—it never computes pricing or estimates savings.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setDescription(EXAMPLE_DESCRIPTION);
            setUiState({ status: "idle" });
          }}
        >
          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
          Load example prompt
        </Button>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="workload-plain-english" className="sr-only">
          Describe your LLM workload in plain English
        </label>
        <textarea
          id="workload-plain-english"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={EXAMPLE_DESCRIPTION}
          className="w-full rounded-xl border border-slate-800 bg-[#060913] p-3.5 text-sm text-slate-100 placeholder:text-slate-600 focus-visible:outline-none focus-visible:border-cyan-400/70 focus-visible:ring-2 focus-visible:ring-cyan-400/30"
        />
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">
            Missing numbers remain blank or flagged as inferred for your review.
          </span>
          <span
            className={`font-mono tabular-nums ${
              overLimit ? "text-rose-400" : "text-slate-500"
            }`}
          >
            {charCount.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")}
          </span>
        </div>
      </div>

      {uiState.status === "loading" && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs sm:text-sm text-cyan-200"
        >
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
          <span>
            Extracting structured workload parameters on the server and checking
            missing fields...
          </span>
        </div>
      )}

      {uiState.status === "success" && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">
              Extracted {uiState.count} workload line
              {uiState.count === 1 ? "" : "s"} into the structured editor below.
            </p>
            {uiState.overallNotes && (
              <p className="text-emerald-300/80 text-xs">{uiState.overallNotes}</p>
            )}
          </div>
        </div>
      )}

      {uiState.status === "error" && (
        <div
          role="alert"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="font-medium">
                {uiState.code === "RATE_LIMITED"
                  ? "Rate limit reached"
                  : uiState.code === "DAILY_BUDGET_EXHAUSTED"
                    ? "Daily AI intake cap reached"
                    : "AI extraction unavailable — manual entry ready"}
              </p>
              <p className="text-xs text-amber-200/85">{uiState.message}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onFallbackToManual}
            className="shrink-0"
          >
            Edit manually
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Button
          type="submit"
          disabled={uiState.status === "loading" || overLimit}
        >
          {uiState.status === "loading" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Extracting workload...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Analyze my workload
            </>
          )}
        </Button>

        <button
          type="button"
          onClick={onFallbackToManual}
          className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4 cursor-pointer"
        >
          Skip AI and enter lines manually
        </button>
      </div>
    </form>
  );
}
