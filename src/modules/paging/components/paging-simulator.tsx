"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  GitCompareArrows,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { ENGINE_LIMITS } from "@/lib/constants";
import { runPagingSimulation } from "@/services/wasm/wasm-service";
import { parseReferenceString, validatePagingInputs } from "@/lib/validators";
import { buildPagingCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useScrollToResults } from "@/hooks/use-scroll-to-results";
import { cn, formatPercent } from "@/lib/utils";
import type { PagingAlgorithmId, PagingSimulationResult } from "@/types/simulation";
import {
  PAGING_ALGO_GUIDES,
  PAGING_ALGO_META,
  PAGING_PRESETS,
} from "@/modules/paging/data/paging-examples";
import { PageHeader } from "@/components/common/page-header";
import { MetricCard } from "@/components/common/metric-card";
import { AlgorithmInfoCard } from "@/components/common/algorithm-info";
import { ExportButtons } from "@/components/common/export-buttons";
import { PresetContextBanner } from "@/components/common/preset-context-banner";
import { EmptyResultState, ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { PageFrameVisualizer } from "@/components/visualizations/page-frame-visualizer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumericInput } from "@/components/ui/numeric-input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: PagingAlgorithmId[] = ["fifo", "lru", "optimal"];

export function PagingSimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();

  const [algorithm, setAlgorithm] = useState<PagingAlgorithmId>("fifo");
  const [activePresetId, setActivePresetId] = useState<string | null>(PAGING_PRESETS[0].id);
  const [numFrames, setNumFrames] = useState<number>(PAGING_PRESETS[0].frames);
  const [refInput, setRefInput] = useState<string>(PAGING_PRESETS[0].references.join(", "));
  const [appendPage, setAppendPage] = useState<string>("");
  const [result, setResult] = useState<PagingSimulationResult | null>(null);
  const [inputsDirty, setInputsDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [scrollToken, setScrollToken] = useState(0);
  const resultsRef = useScrollToResults(scrollToken);

  const parsedPreview = parseReferenceString(refInput);
  const activePreset = useMemo(
    () => (activePresetId ? PAGING_PRESETS.find((p) => p.id === activePresetId) ?? null : null),
    [activePresetId]
  );

  const executeSimulation = useCallback(
    async (
      algo: PagingAlgorithmId,
      frames: number,
      rawRefStr: string,
      userInitiated = true
    ) => {
      const parsed = parseReferenceString(rawRefStr);
      if (parsed.error) {
        setErrors([parsed.error]);
        setResult(null);
        return;
      }
      const validation = validatePagingInputs(parsed.refs, frames);
      if (!validation.valid) {
        setErrors(validation.errors);
        setResult(null);
        return;
      }

      setErrors([]);
      setIsRunning(true);
      try {
        const simResult = await runPagingSimulation(algo, frames, parsed.refs);
        setResult(simResult);
        setInputsDirty(false);
        setRunToken((t) => t + 1);
        if (userInitiated) {
          setScrollToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C paging simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution]
  );

  // Apply optional ?preset= deep link without auto-running the simulation
  useEffect(() => {
    if (!presetParam) return;
    const matched = PAGING_PRESETS.find((p) => p.id === presetParam);
    if (!matched) return;

    const nextAlgo = matched.recommendedAlgo ?? "fifo";
    setAlgorithm(nextAlgo);
    setNumFrames(matched.frames);
    setRefInput(matched.references.join(", "));
    setActivePresetId(matched.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  }, [presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = PAGING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextAlgo = preset.recommendedAlgo ?? algorithm;
    setAlgorithm(nextAlgo);
    setNumFrames(preset.frames);
    setRefInput(preset.references.join(", "));
    setActivePresetId(preset.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  };

  const handleAppendToken = () => {
    const cleaned = appendPage.trim();
    if (!/^\d+$/.test(cleaned)) return;
    const nextStr = refInput.trim() ? `${refInput.trim()}, ${cleaned}` : cleaned;
    setRefInput(nextStr);
    setAppendPage("");
    setActivePresetId(null);
    setErrors([]);
    if (result) setInputsDirty(true);
  };

  const handleRemoveToken = (idxToRemove: number) => {
    if (parsedPreview.error) return;
    const updated = parsedPreview.refs.filter((_, i) => i !== idxToRemove);
    setRefInput(updated.join(", "));
    setActivePresetId(null);
    setErrors([]);
    if (result) setInputsDirty(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Page Replacement"
        description="FIFO, LRU, and Optimal step-by-step frame playback."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/comparison/?domain=paging">
                <GitCompareArrows className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                Compare All 3
              </Link>
            </Button>
            <ExportButtons
              baseFilename={`os-lab-paging-${algorithm}-${numFrames}f`}
              getCsv={() => (result ? buildPagingCsv(result) : "")}
              getJson={() => result}
              disabled={!result}
            />
          </>
        }
      />

      {wasmStatus === "error" && (
        <ErrorBanner
          title="Simulation Engine Unavailable"
          messages={[wasmError ?? "Unable to load the simulation engine. Please refresh or retry."]}
          onRetry={retryWasm}
        />
      )}

      {/* Configuration Card */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Replacement Policy
              </label>
              <div
                role="radiogroup"
                aria-label="Page replacement algorithm"
                className="flex flex-wrap gap-1.5"
              >
                {ALGO_LIST.map((algoId) => {
                  const selected = algorithm === algoId;
                  return (
                    <button
                      key={algoId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setAlgorithm(algoId);
                        setResult(null);
                        setErrors([]);
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#34D399] bg-[#34D399]/15 text-[#34D399]"
                          : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                      )}
                    >
                      {PAGING_ALGO_META[algoId].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#A1A1AA]">{PAGING_ALGO_META[algorithm].policy}</p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-32 space-y-1">
                <label
                  htmlFor="paging-frames-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]"
                >
                  Frames (1–16)
                </label>
                <NumericInput
                  id="paging-frames-input"
                  value={numFrames}
                  invalid={
                    !Number.isInteger(numFrames) ||
                    numFrames < 1 ||
                    numFrames > ENGINE_LIMITS.MAX_FRAMES
                  }
                  onValueChange={(next) => {
                    setNumFrames(next);
                    setActivePresetId(null);
                    setErrors([]);
                    if (result) setInputsDirty(true);
                  }}
                  placeholder="3"
                />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleLoadPreset("classic")}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>

              <Button
                type="button"
                variant="primary"
                disabled={wasmStatus !== "ready" || isRunning}
                onClick={() => void executeSimulation(algorithm, numFrames, refInput)}
              >
                {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              Run Simulation
              </Button>
            </div>
          </div>

          {/* Reference String Input + Quick Token Editor */}
          <div className="space-y-2.5 border-t border-[#27272A]/70 pt-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="paging-ref-input"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]"
                  >
                    Page Reference String (comma or space separated integers)
                  </label>
                  <span className="font-mono text-[10px] text-[#A1A1AA]">
                    {parsedPreview.error ? "Check format" : `${parsedPreview.refs.length} references`}
                  </span>
                </div>
                <Input
                  id="paging-ref-input"
                  value={refInput}
                  aria-invalid={Boolean(parsedPreview.error) || undefined}
                  onChange={(e) => {
                    setRefInput(e.target.value);
                    setActivePresetId(null);
                    setErrors([]);
                    if (result) setInputsDirty(true);
                  }}
                  placeholder="7, 0, 1, 2, 0, 3, 0, 4, 2, 3"
                  className={cn(
                    "font-mono",
                    parsedPreview.error && "border-[#FB7185]/70 focus-visible:border-[#FB7185]"
                  )}
                />
              </div>
              <div className="flex items-end gap-1.5">
                <Input
                  aria-label="Append single page number"
                  type="text"
                  inputMode="numeric"
                  value={appendPage}
                  onChange={(e) => setAppendPage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAppendToken();
                    }
                  }}
                  placeholder="Page #"
                  className="w-24 font-mono-num"
                />
                <Button type="button" variant="secondary" size="md" onClick={handleAppendToken}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </Button>
              </div>
            </div>

            {parsedPreview.error && (
              <p className="text-[11px] text-[#FB7185]">{parsedPreview.error}</p>
            )}

            {/* Interactive Removable Reference Chips */}
            {!parsedPreview.error && parsedPreview.refs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {parsedPreview.refs.map((page, idx) => (
                  <button
                    key={`${page}-${idx}`}
                    type="button"
                    onClick={() => handleRemoveToken(idx)}
                    title={`Remove reference #${idx + 1} (Page ${page})`}
                    className="group inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 font-mono text-xs text-[#FAFAFA] hover:border-[#FB7185]/60 hover:text-[#FB7185] transition-colors cursor-pointer"
                  >
                    <span>{page}</span>
                    <X className="h-2.5 w-2.5 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Presets & Contextual Meaning */}
          <div className="space-y-2.5 border-t border-[#27272A]/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-1">
                <Sparkles className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                Examples:
              </span>
              {PAGING_PRESETS.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleLoadPreset(preset.id)}
                    title={preset.description}
                    className={cn(
                      "rounded border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "border-[#34D399] bg-[#34D399]/15 text-[#FAFAFA] font-medium"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#34D399]/60 hover:text-[#FAFAFA]"
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <PresetContextBanner
              label={activePreset?.label ?? null}
              meaning={activePreset?.meaning}
              whatToWatch={activePreset?.whatToWatch}
              accent="green"
              customHint="Editing a custom page reference string or frame count. Click Run Simulation to trace frame replacements."
            />
          </div>
        </CardContent>
      </Card>

      {errors.length > 0 && <ErrorBanner title="Invalid Input or Execution Error" messages={errors} />}

      {/* Results & Playback */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : result ? (
        <div ref={resultsRef} className="space-y-6 scroll-mt-20">
          {inputsDirty && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
              <span>Reference string or frame count changed — click Run Simulation to update the trace.</span>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => void executeSimulation(algorithm, numFrames, refInput)}
              >
                Re-run Trace
              </Button>
            </div>
          )}
          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Step-by-Step Frame Execution</CardTitle>
                <CardDescription>Step through each frame change.</CardDescription>
              </div>
              <Badge variant="green" className="font-mono text-[10px] self-start sm:self-auto">
                {PAGING_ALGO_META[result.algorithm].label}
              </Badge>
            </CardHeader>
            <CardContent>
              <PageFrameVisualizer result={result} autoPlayKey={runToken} />
            </CardContent>
          </Card>

          <div key={`page-kpi-${runToken}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 animate-os-metric-pop">
            <MetricCard
              label="Total References"
              value={String(result.summary.totalReferences)}
              sublabel={`${result.numFrames} physical frames`}
              tone="blue"
            />
            <MetricCard
              label="Total Page Hits"
              value={String(result.summary.pageHits)}
              sublabel="already in memory"
              tone="green"
            />
            <MetricCard
              label="Total Page Faults"
              value={String(result.summary.pageFaults)}
              sublabel="loads + evictions"
              tone="coral"
            />
            <MetricCard
              label="Hit Ratio"
              value={formatPercent(result.summary.hitRatio * 100)}
              formula={`${result.summary.pageHits}/${result.summary.totalReferences}`}
              tone="cyan"
            />
            <MetricCard
              label="Fault Ratio"
              value={formatPercent(result.summary.faultRatio * 100)}
              formula={`${result.summary.pageFaults}/${result.summary.totalReferences}`}
              tone="amber"
            />
          </div>
        </div>
      ) : (
        <EmptyResultState
          title={`Ready to run ${PAGING_ALGO_META[algorithm].label}`}
          description={`${
            Number.isInteger(numFrames) && numFrames >= 1 ? numFrames : "—"
          } physical frames and ${parsedPreview.error ? "custom" : parsedPreview.refs.length} page references ready. Click Run Simulation to step through frames.`}
          action={
            <Button
              type="button"
              variant="primary"
              disabled={wasmStatus !== "ready" || isRunning}
              onClick={() => void executeSimulation(algorithm, numFrames, refInput)}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Run Simulation
            </Button>
          }
        />
      )}

      <AlgorithmInfoCard guide={PAGING_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
