"use client";

import {
  AlertCircle,
  AlertTriangle,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  getAllProviders,
  getModelById,
  getModelsByProvider,
  PROVIDER_META,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPE_LABELS,
} from "@/lib/models/registry";
import type {
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/models/types";
import type { IntakeTrackableField } from "@/lib/ai/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  createDefaultDraftLine,
  createDuplicateDraftLine,
  type DraftWorkloadLine,
} from "./types";

interface WorkloadFormProps {
  lines: DraftWorkloadLine[];
  onChangeLines: (lines: DraftWorkloadLine[]) => void;
  routingSplitPct: number;
  onChangeRoutingSplitPct: (value: number) => void;
  includeCommittedCapacity: boolean;
  onChangeIncludeCommittedCapacity: (value: boolean) => void;
  onReset: () => void;
  validationErrors: Record<string, string>;
}

function parseNullableInt(raw: string): number | null {
  if (raw.trim() === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return Math.trunc(parsed);
}

function parseNullablePct(raw: string): number | null {
  if (raw.trim() === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

export function WorkloadForm({
  lines,
  onChangeLines,
  routingSplitPct,
  onChangeRoutingSplitPct,
  includeCommittedCapacity,
  onChangeIncludeCommittedCapacity,
  onReset,
  validationErrors,
}: WorkloadFormProps) {
  const providers = getAllProviders();

  function updateLineField<K extends keyof DraftWorkloadLine>(
    index: number,
    field: K,
    value: DraftWorkloadLine[K],
  ) {
    const next = [...lines];
    const current = next[index];
    if (!current) return;

    const updatedInferred = current.inferredFields.filter(
      (item) => item !== (field as IntakeTrackableField),
    );
    const updatedMissing = current.missingFields.filter(
      (item) => item !== (field as IntakeTrackableField),
    );

    next[index] = {
      ...current,
      [field]: value,
      inferredFields: updatedInferred,
      missingFields: updatedMissing,
    };
    onChangeLines(next);
  }

  function handleProviderChange(index: number, provider: ProviderId) {
    const providerModels = getModelsByProvider(provider);
    const defaultModel = providerModels[0];
    const next = [...lines];
    const current = next[index];
    if (!current || !defaultModel) return;

    next[index] = {
      ...current,
      provider,
      modelId: defaultModel.id,
      inferredFields: current.inferredFields.filter(
        (f) => f !== "provider" && f !== "modelId",
      ),
      missingFields: current.missingFields.filter(
        (f) => f !== "provider" && f !== "modelId",
      ),
    };
    onChangeLines(next);
  }

  function handleAddLine() {
    if (lines.length >= 20) return;
    onChangeLines([...lines, createDefaultDraftLine(lines.length + 1)]);
  }

  function handleDuplicateLine(index: number) {
    if (lines.length >= 20) return;
    const target = lines[index];
    if (!target) return;
    const copy = createDuplicateDraftLine(target);
    const next = [...lines];
    next.splice(index + 1, 0, copy);
    onChangeLines(next);
  }

  function handleRemoveLine(index: number) {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((_, i) => i !== index));
  }

  function fieldBadge(line: DraftWorkloadLine, field: IntakeTrackableField) {
    if (line.missingFields.includes(field)) {
      return (
        <Badge variant="rose" className="text-[10px] py-0 px-1.5">
          Required
        </Badge>
      );
    }
    if (line.inferredFields.includes(field)) {
      return (
        <Badge variant="amber" className="text-[10px] py-0 px-1.5">
          Inferred
        </Badge>
      );
    }
    return null;
  }

  function fieldHighlightClass(
    line: DraftWorkloadLine,
    field: IntakeTrackableField,
    errKey: string,
  ): string {
    if (validationErrors[errKey]) return "border-rose-500/70";
    if (line.missingFields.includes(field) || line.inferredFields.includes(field)) {
      return "border-amber-500/60";
    }
    return "";
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Workload Lines ({lines.length})
          </h2>
          <p className="text-xs text-slate-400">
            Entries auto-save locally in your browser (never email or company PII).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onReset}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddLine}
            disabled={lines.length >= 20}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add workload line
          </Button>
        </div>
      </div>

      {lines.map((line, index) => {
        const providerModels = getModelsByProvider(line.provider);
        const selectedModel = getModelById(line.modelId);
        const hasFlags =
          line.inferredFields.length > 0 || line.missingFields.length > 0;

        return (
          <div
            key={line.id}
            className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-4"
          >
            <div className="flex flex-col gap-3 border-b border-slate-800/80 pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-cyan-300">
                  #{index + 1}
                </span>
                <span className="text-sm font-semibold text-slate-100">
                  {line.label || "Untitled Workload"}
                </span>
                {hasFlags && (
                  <Badge variant="amber">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                    Contains AI-inferred / unconfirmed fields
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDuplicateLine(index)}
                  disabled={lines.length >= 20}
                  aria-label={`Duplicate ${line.label}`}
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Duplicate
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleRemoveLine(index)}
                  disabled={lines.length <= 1}
                  aria-label={`Remove ${line.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            </div>

            {line.confidenceNote && (
              <p className="rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-xs text-amber-200/90">
                AI note: {line.confidenceNote}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* Label */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-label-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Workload name
                  </label>
                  {fieldBadge(line, "label")}
                </div>
                <Input
                  id={`line-label-${index}`}
                  value={line.label}
                  onChange={(e) => updateLineField(index, "label", e.target.value)}
                  className={fieldHighlightClass(line, "label", `${index}.label`)}
                  placeholder="e.g. Support Chatbot"
                />
                {validationErrors[`${index}.label`] && (
                  <p className="text-xs text-rose-400">
                    {validationErrors[`${index}.label`]}
                  </p>
                )}
              </div>

              {/* Provider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-provider-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Provider
                  </label>
                  {fieldBadge(line, "provider")}
                </div>
                <Select
                  id={`line-provider-${index}`}
                  value={line.provider}
                  onChange={(e) =>
                    handleProviderChange(index, e.target.value as ProviderId)
                  }
                  className={fieldHighlightClass(
                    line,
                    "provider",
                    `${index}.provider`,
                  )}
                >
                  {providers.map((p) => (
                    <option key={p} value={p}>
                      {PROVIDER_META[p].name}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Model */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-model-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Model
                  </label>
                  {fieldBadge(line, "modelId")}
                </div>
                <Select
                  id={`line-model-${index}`}
                  value={line.modelId}
                  onChange={(e) =>
                    updateLineField(index, "modelId", e.target.value)
                  }
                  className={fieldHighlightClass(
                    line,
                    "modelId",
                    `${index}.modelId`,
                  )}
                >
                  {providerModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.modelName} ({m.apiModelId}) — ${m.inputPerMillionUsd}/$
                      {m.outputPerMillionUsd}
                    </option>
                  ))}
                </Select>
                {selectedModel && (
                  <p className="text-[11px] text-slate-500 font-mono">
                    {selectedModel.apiModelId} · {selectedModel.providerTier} ·{" "}
                    {selectedModel.contextWindow.toLocaleString("en-US")} ctx
                  </p>
                )}
              </div>

              {/* Monthly requests */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-requests-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Monthly requests
                  </label>
                  {fieldBadge(line, "monthlyRequests")}
                </div>
                <Input
                  id={`line-requests-${index}`}
                  type="number"
                  min={1}
                  max={500000000}
                  step={1}
                  value={line.monthlyRequests ?? ""}
                  onChange={(e) =>
                    updateLineField(
                      index,
                      "monthlyRequests",
                      parseNullableInt(e.target.value),
                    )
                  }
                  className={`font-mono tabular-nums ${fieldHighlightClass(
                    line,
                    "monthlyRequests",
                    `${index}.monthlyRequests`,
                  )}`}
                  placeholder="e.g. 40000"
                />
                {validationErrors[`${index}.monthlyRequests`] && (
                  <p className="text-xs text-rose-400">
                    {validationErrors[`${index}.monthlyRequests`]}
                  </p>
                )}
              </div>

              {/* Avg input tokens */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-input-tokens-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Avg input tokens / request
                  </label>
                  {fieldBadge(line, "avgInputTokens")}
                </div>
                <Input
                  id={`line-input-tokens-${index}`}
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  value={line.avgInputTokens ?? ""}
                  onChange={(e) =>
                    updateLineField(
                      index,
                      "avgInputTokens",
                      parseNullableInt(e.target.value),
                    )
                  }
                  className={`font-mono tabular-nums ${fieldHighlightClass(
                    line,
                    "avgInputTokens",
                    `${index}.avgInputTokens`,
                  )}`}
                  placeholder="e.g. 2000"
                />
                {validationErrors[`${index}.avgInputTokens`] && (
                  <p className="text-xs text-rose-400">
                    {validationErrors[`${index}.avgInputTokens`]}
                  </p>
                )}
              </div>

              {/* Avg output tokens */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-output-tokens-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Avg output tokens / request
                  </label>
                  {fieldBadge(line, "avgOutputTokens")}
                </div>
                <Input
                  id={`line-output-tokens-${index}`}
                  type="number"
                  min={1}
                  max={384000}
                  step={1}
                  value={line.avgOutputTokens ?? ""}
                  onChange={(e) =>
                    updateLineField(
                      index,
                      "avgOutputTokens",
                      parseNullableInt(e.target.value),
                    )
                  }
                  className={`font-mono tabular-nums ${fieldHighlightClass(
                    line,
                    "avgOutputTokens",
                    `${index}.avgOutputTokens`,
                  )}`}
                  placeholder="e.g. 500"
                />
                {validationErrors[`${index}.avgOutputTokens`] && (
                  <p className="text-xs text-rose-400">
                    {validationErrors[`${index}.avgOutputTokens`]}
                  </p>
                )}
              </div>

              {/* Task type */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-task-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Task type
                  </label>
                  {fieldBadge(line, "taskType")}
                </div>
                <Select
                  id={`line-task-${index}`}
                  value={line.taskType}
                  onChange={(e) =>
                    updateLineField(
                      index,
                      "taskType",
                      e.target.value as TaskType,
                    )
                  }
                  className={fieldHighlightClass(
                    line,
                    "taskType",
                    `${index}.taskType`,
                  )}
                >
                  {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((key) => (
                    <option key={key} value={key}>
                      {TASK_TYPE_LABELS[key]}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Quality requirement */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`line-quality-${index}`}
                    className="text-xs font-medium text-slate-300"
                  >
                    Quality requirement
                  </label>
                  {fieldBadge(line, "qualityRequirement")}
                </div>
                <Select
                  id={`line-quality-${index}`}
                  value={line.qualityRequirement}
                  onChange={(e) =>
                    updateLineField(
                      index,
                      "qualityRequirement",
                      e.target.value as QualityRequirement,
                    )
                  }
                  className={fieldHighlightClass(
                    line,
                    "qualityRequirement",
                    `${index}.qualityRequirement`,
                  )}
                >
                  {(
                    Object.keys(
                      QUALITY_REQUIREMENT_LABELS,
                    ) as QualityRequirement[]
                  ).map((key) => (
                    <option key={key} value={key}>
                      {QUALITY_REQUIREMENT_LABELS[key]}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Repeated prefix & Batch eligibility */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`line-prefix-${index}`}
                      className="text-xs font-medium text-slate-300 truncate"
                      title="Repeated-prefix percentage"
                    >
                      Prefix %
                    </label>
                    {fieldBadge(line, "repeatedPrefixPct")}
                  </div>
                  <Input
                    id={`line-prefix-${index}`}
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={line.repeatedPrefixPct ?? ""}
                    onChange={(e) =>
                      updateLineField(
                        index,
                        "repeatedPrefixPct",
                        parseNullablePct(e.target.value),
                      )
                    }
                    className={`font-mono tabular-nums ${fieldHighlightClass(
                      line,
                      "repeatedPrefixPct",
                      `${index}.repeatedPrefixPct`,
                    )}`}
                    placeholder="0-100"
                  />
                  {validationErrors[`${index}.repeatedPrefixPct`] && (
                    <p className="text-[11px] text-rose-400">
                      {validationErrors[`${index}.repeatedPrefixPct`]}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`line-batch-${index}`}
                      className="text-xs font-medium text-slate-300 truncate"
                      title="Batch-eligible percentage"
                    >
                      Batch %
                    </label>
                    {fieldBadge(line, "batchEligiblePct")}
                  </div>
                  <Input
                    id={`line-batch-${index}`}
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={line.batchEligiblePct ?? ""}
                    onChange={(e) =>
                      updateLineField(
                        index,
                        "batchEligiblePct",
                        parseNullablePct(e.target.value),
                      )
                    }
                    className={`font-mono tabular-nums ${fieldHighlightClass(
                      line,
                      "batchEligiblePct",
                      `${index}.batchEligiblePct`,
                    )}`}
                    placeholder="0-100"
                  />
                  {validationErrors[`${index}.batchEligiblePct`] && (
                    <p className="text-[11px] text-rose-400">
                      {validationErrors[`${index}.batchEligiblePct`]}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Global transparent assumptions */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#0B1120] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-100">
          Transparent Routing &amp; Capacity Assumptions
        </h3>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="routing-split-input"
                className="font-medium text-slate-300"
              >
                Intelligent routing split on eligible synchronous traffic
              </label>
              <span className="font-mono text-cyan-300 tabular-nums">
                {routingSplitPct}%
              </span>
            </div>
            <input
              id="routing-split-input"
              type="range"
              min={0}
              max={60}
              step={5}
              value={routingSplitPct}
              onChange={(e) =>
                onChangeRoutingSplitPct(Number(e.target.value))
              }
              className="w-full accent-cyan-400 cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">
              Routes this share of unbatched synchronous requests to a verified
              economical model when task quality requirements permit.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#060913] p-3.5">
            <input
              id="include-committed-toggle"
              type="checkbox"
              checked={includeCommittedCapacity}
              onChange={(e) =>
                onChangeIncludeCommittedCapacity(e.target.checked)
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-slate-900 accent-cyan-400 cursor-pointer"
            />
            <label
              htmlFor="include-committed-toggle"
              className="text-xs text-slate-300 space-y-1 cursor-pointer"
            >
              <span className="block font-medium text-slate-100">
                Include illustrative Meterline committed-capacity discount (20%)
              </span>
              <span className="block text-slate-400">
                Applies the assignment&apos;s illustrative 20% flat assumption to
                remaining post-optimization spend.
              </span>
            </label>
          </div>
        </div>
      </div>

      {Object.keys(validationErrors).length > 0 && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Please fix the highlighted validation issues or fill in missing required
            fields before running the calculation.
          </span>
        </div>
      )}
    </div>
  );
}
