"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { getModelsByProvider } from "@/lib/models/registry";
import type { NormalizedIntakeLine } from "@/lib/ai/schemas";
import {
  analyzeWorkloadPayloadSchema,
  type WorkloadLineInput,
} from "@/lib/validation/workload";
import { AiIntakePanel } from "@/components/analyzer/ai-intake-panel";
import {
  type DraftWorkloadLine,
} from "@/components/analyzer/types";
import { WorkloadForm } from "@/components/analyzer/workload-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "tokenpilot:analyzer:v1";
const STORAGE_EVENT = "tokenpilot:analyzer-storage";
const EPHEMERAL_REPORT_KEY = "tokenpilot:ephemeral-report";

interface StoredAnalyzerState {
  mode: "ai" | "manual";
  lines: DraftWorkloadLine[];
  routingSplitPct: number;
  includeCommittedCapacity: boolean;
  requiresReviewConfirmation?: boolean;
  userConfirmedReview?: boolean;
}

const DEFAULT_ANALYZER_LINE: DraftWorkloadLine = {
  id: "line-default-1",
  label: "Primary LLM Workload",
  provider: "openai",
  modelId: "gpt-6.3-astra",
  monthlyRequests: 50_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPct: 40,
  batchEligiblePct: 0,
  inferredFields: [],
  missingFields: [],
};

const DEFAULT_ANALYZER_STATE: StoredAnalyzerState = {
  mode: "ai",
  lines: [DEFAULT_ANALYZER_LINE],
  routingSplitPct: 30,
  includeCommittedCapacity: true,
  requiresReviewConfirmation: false,
  userConfirmedReview: false,
};

let memoryStorageFallback: string | null = null;

function subscribeAnalyzerStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getClientStorageSnapshot(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? memoryStorageFallback;
  } catch {
    return memoryStorageFallback;
  }
}

function getServerStorageSnapshot(): string | null {
  return null;
}

function parseStoredAnalyzerState(raw: string | null): StoredAnalyzerState {
  if (!raw) return DEFAULT_ANALYZER_STATE;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAnalyzerState>;
    const restoredLines =
      Array.isArray(parsed.lines) && parsed.lines.length > 0
        ? parsed.lines
        : DEFAULT_ANALYZER_STATE.lines;
    const hasAiFlags = restoredLines.some(
      (line) =>
        (line.inferredFields?.length ?? 0) > 0 ||
        (line.missingFields?.length ?? 0) > 0,
    );
    return {
      mode: parsed.mode === "manual" || parsed.mode === "ai" ? parsed.mode : "ai",
      lines: restoredLines,
      routingSplitPct:
        typeof parsed.routingSplitPct === "number" ? parsed.routingSplitPct : 30,
      includeCommittedCapacity:
        typeof parsed.includeCommittedCapacity === "boolean"
          ? parsed.includeCommittedCapacity
          : true,
      requiresReviewConfirmation:
        Boolean(parsed.requiresReviewConfirmation) || hasAiFlags,
      userConfirmedReview: Boolean(parsed.userConfirmedReview),
    };
  } catch {
    return DEFAULT_ANALYZER_STATE;
  }
}

function writeStoredAnalyzerState(next: StoredAnalyzerState | null): void {
  const serialized = next ? JSON.stringify(next) : null;
  memoryStorageFallback = serialized;
  try {
    if (serialized === null) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, serialized);
    }
  } catch {
    // Ignore quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

export default function AnalyzerPage() {
  return <AnalyzerWorkspace />;
}

function AnalyzerWorkspace() {
  const storedRaw = useSyncExternalStore(
    subscribeAnalyzerStorage,
    getClientStorageSnapshot,
    getServerStorageSnapshot,
  );
  const state = useMemo(() => parseStoredAnalyzerState(storedRaw), [storedRaw]);
  const {
    mode,
    lines,
    routingSplitPct,
    includeCommittedCapacity,
    requiresReviewConfirmation = false,
    userConfirmedReview = false,
  } = state;

  const router = useRouter();
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});
  const [submitState, setSubmitState] = useState<{
    loading: boolean;
    error: string | null;
  }>({ loading: false, error: null });

  function updateState(
    updater: (prev: StoredAnalyzerState) => StoredAnalyzerState,
  ) {
    const current = parseStoredAnalyzerState(getClientStorageSnapshot());
    writeStoredAnalyzerState(updater(current));
  }

  const unconfirmedAiCount = useMemo(
    () =>
      lines.reduce(
        (acc, line) =>
          acc + line.inferredFields.length + line.missingFields.length,
        0,
      ),
    [lines],
  );

  function handleAiExtracted(extracted: NormalizedIntakeLine[]) {
    const mapped: DraftWorkloadLine[] = extracted.map((item) => {
      const resolvedProvider = item.provider ?? "openai";
      const providerDefaultModel =
        getModelsByProvider(resolvedProvider)[0]?.id ?? "gpt-6.2-astra";
      const resolvedModelId = item.modelId ?? providerDefaultModel;

      return {
        id: item.id,
        label: item.label,
        provider: resolvedProvider,
        modelId: resolvedModelId,
        monthlyRequests: item.monthlyRequests,
        avgInputTokens: item.avgInputTokens,
        avgOutputTokens: item.avgOutputTokens,
        taskType: item.taskType ?? "chat",
        qualityRequirement: item.qualityRequirement ?? "good_enough",
        repeatedPrefixPct: item.repeatedPrefixPct,
        batchEligiblePct: item.batchEligiblePct,
        inferredFields: Array.from(
          new Set([
            ...item.inferredFields,
            ...(!item.provider ? (["provider"] as const) : []),
            ...(!item.modelId ? (["modelId"] as const) : []),
            ...(!item.taskType ? (["taskType"] as const) : []),
            ...(!item.qualityRequirement ? (["qualityRequirement"] as const) : []),
          ]),
        ),
        missingFields: item.missingFields.filter(
          (f) =>
            f === "monthlyRequests" ||
            f === "avgInputTokens" ||
            f === "avgOutputTokens" ||
            f === "repeatedPrefixPct" ||
            f === "batchEligiblePct",
        ),
        confidenceNote: item.uncertaintyNote || undefined,
      };
    });

    updateState((prev) => ({
      ...prev,
      lines: mapped,
      requiresReviewConfirmation: true,
      userConfirmedReview: false,
    }));
    setValidationErrors({});
  }

  function handleReset() {
    writeStoredAnalyzerState(null);
    setValidationErrors({});
    setSubmitState({ loading: false, error: null });
  }

  function validateDrafts(): WorkloadLineInput[] | null {
    const errors: Record<string, string> = {};
    const coerced: WorkloadLineInput[] = [];

    lines.forEach((line, idx) => {
      if (line.monthlyRequests === null) {
        errors[`${idx}.monthlyRequests`] = "Enter monthly request count";
      }
      if (line.avgInputTokens === null) {
        errors[`${idx}.avgInputTokens`] = "Enter average input tokens";
      }
      if (line.avgOutputTokens === null) {
        errors[`${idx}.avgOutputTokens`] = "Enter average output tokens";
      }
      if (line.repeatedPrefixPct === null) {
        errors[`${idx}.repeatedPrefixPct`] = "Enter 0-100%";
      }
      if (line.batchEligiblePct === null) {
        errors[`${idx}.batchEligiblePct`] = "Enter 0-100%";
      }

      coerced.push({
        id: line.id,
        label: line.label.trim(),
        provider: line.provider,
        modelId: line.modelId,
        monthlyRequests: line.monthlyRequests ?? 0,
        avgInputTokens: line.avgInputTokens ?? 0,
        avgOutputTokens: line.avgOutputTokens ?? 0,
        taskType: line.taskType,
        qualityRequirement: line.qualityRequirement,
        repeatedPrefixPct: line.repeatedPrefixPct ?? 0,
        batchEligiblePct: line.batchEligiblePct ?? 0,
        inferredFields: line.inferredFields,
        confidenceNote: line.confidenceNote,
      });
    });

    const schemaResult = analyzeWorkloadPayloadSchema.safeParse({
      lines: coerced,
      inputMode: requiresReviewConfirmation ? "ai_intake" : "manual",
      routingSplitPct,
      includeCommittedCapacity,
    });

    if (!schemaResult.success) {
      for (const issue of schemaResult.error.issues) {
        if (issue.path[0] === "lines" && typeof issue.path[1] === "number") {
          const lineIdx = issue.path[1];
          const field = String(issue.path[2] ?? "label");
          const key = `${lineIdx}.${field}`;
          if (!errors[key]) errors[key] = issue.message;
        }
      }
      setValidationErrors(errors);
      return null;
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return null;
    }

    setValidationErrors({});
    return schemaResult.data.lines;
  }

  async function handleGenerateReport() {
    setSubmitState({ loading: false, error: null });

    if (requiresReviewConfirmation && !userConfirmedReview) {
      setSubmitState({
        loading: false,
        error:
          "Please review all AI-extracted and amber-flagged fields and check the confirmation box in the review banner above before running the cost engine.",
      });
      return;
    }

    const validatedLines = validateDrafts();
    if (!validatedLines) return;

    setSubmitState({ loading: true, error: null });

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: validatedLines,
          inputMode: requiresReviewConfirmation ? "ai_intake" : "manual",
          routingSplitPct,
          includeCommittedCapacity,
        }),
      });

      const payload = (await response.json()) as {
        ok: boolean;
        persisted?: boolean;
        publicUrl?: string;
        warning?: string;
        error?: string;
        result?: unknown;
      };

      if (!response.ok || !payload.ok || !payload.result) {
        setSubmitState({
          loading: false,
          error:
            payload.error ??
            "Could not calculate optimization report. Please check your inputs.",
        });
        return;
      }

      if (payload.persisted && payload.publicUrl) {
        router.push(payload.publicUrl);
        return;
      }

      // Ephemeral preview mode when PostgreSQL DATABASE_URL is not configured yet
      try {
        window.sessionStorage.setItem(
          EPHEMERAL_REPORT_KEY,
          JSON.stringify({
            warning: payload.warning ?? "Database unconfigured preview mode.",
            result: payload.result,
            createdAt: new Date().toISOString(),
          }),
        );
      } catch {
        // ignore
      }
      router.push("/report/local");
    } catch {
      setSubmitState({
        loading: false,
        error: "Network error while generating optimization report.",
      });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="cyan">Workload Analyzer · Zero Login Required</Badge>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50">
            Configure Your LLM Workloads
          </h1>
          <p className="text-sm text-slate-400">
            Start with a plain-English description or build structured workload lines
            directly. All calculations run deterministically after you confirm.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Workload entry method"
          className="inline-flex rounded-xl border border-slate-800 bg-[#0B1120] p-1 self-start"
        >
          <button
            role="tab"
            type="button"
            aria-selected={mode === "ai"}
            onClick={() => updateState((prev) => ({ ...prev, mode: "ai" }))}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === "ai"
                ? "bg-slate-800 text-cyan-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Plain-English AI Intake
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={mode === "manual"}
            onClick={() => updateState((prev) => ({ ...prev, mode: "manual" }))}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              mode === "manual"
                ? "bg-slate-800 text-cyan-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Manual Form
          </button>
        </div>
      </div>

      {mode === "ai" && (
        <AiIntakePanel
          onExtracted={handleAiExtracted}
          onFallbackToManual={() =>
            updateState((prev) => ({ ...prev, mode: "manual" }))
          }
        />
      )}

      {requiresReviewConfirmation && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                Review AI-extracted fields before calculating
              </p>
              <p className="text-xs text-amber-200/85 leading-relaxed">
                Fields marked <span className="font-semibold">Inferred</span> or{" "}
                <span className="font-semibold">Required</span> below were estimated
                or left blank because they were not explicit in your text. Edit any
                value below ({unconfirmedAiCount} flagged field
                {unconfirmedAiCount === 1 ? "" : "s"} remaining).
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-100 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={userConfirmedReview}
              onChange={(e) => {
                const checked = e.target.checked;
                updateState((prev) => ({
                  ...prev,
                  userConfirmedReview: checked,
                }));
                if (checked) {
                  setSubmitState((prev) => ({ ...prev, error: null }));
                }
              }}
              className="h-4 w-4 rounded border-amber-400 bg-slate-900 accent-cyan-400 cursor-pointer"
            />
            <span>
              I have reviewed the extracted workload lines and confirm these inputs
              for deterministic cost modeling.
            </span>
          </label>
        </div>
      )}

      <WorkloadForm
        lines={lines}
        onChangeLines={(updated) => {
          updateState((prev) => ({ ...prev, lines: updated }));
          setValidationErrors({});
        }}
        routingSplitPct={routingSplitPct}
        onChangeRoutingSplitPct={(val) =>
          updateState((prev) => ({ ...prev, routingSplitPct: val }))
        }
        includeCommittedCapacity={includeCommittedCapacity}
        onChangeIncludeCommittedCapacity={(val) =>
          updateState((prev) => ({ ...prev, includeCommittedCapacity: val }))
        }
        onReset={handleReset}
        validationErrors={validationErrors}
      />

      {submitState.error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {submitState.error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-800/80 pt-6">
        <p className="flex items-center gap-2 text-xs text-slate-400">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          100% deterministic TypeScript calculations · Results shown immediately
          without email
        </p>

        <Button
          size="lg"
          onClick={handleGenerateReport}
          disabled={submitState.loading}
        >
          {submitState.loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Calculating optimization report...
            </>
          ) : (
            <>
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calculate optimization report
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
