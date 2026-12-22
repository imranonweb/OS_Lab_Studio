"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  GitCompareArrows,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { runPagingSimulation } from "@/services/wasm/wasm-service";
import { parseReferenceString, validatePagingInputs } from "@/lib/validators";
import { buildPagingCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useLocalHistory } from "@/hooks/use-local-history";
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
import { ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { PageFrameVisualizer } from "@/components/visualizations/page-frame-visualizer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: PagingAlgorithmId[] = ["fifo", "lru", "optimal"];

export function PagingSimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();
  const { addEntry } = useLocalHistory();

  const [algorithm, setAlgorithm] = useState<PagingAlgorithmId>("fifo");
  const [numFrames, setNumFrames] = useState<number>(PAGING_PRESETS[0].frames);
  const [refInput, setRefInput] = useState<string>(PAGING_PRESETS[0].references.join(", "));
  const [appendPage, setAppendPage] = useState<string>("");
  const [result, setResult] = useState<PagingSimulationResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);

  const parsedPreview = parseReferenceString(refInput);

  const executeSimulation = useCallback(
    async (
      algo: PagingAlgorithmId,
      frames: number,
      rawRefStr: string,
      saveHistory = true,
      autoPlay = true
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
        if (autoPlay) {
          setRunToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
        if (saveHistory) {
          addEntry({
            module: "paging",
            algorithmLabel: `PAGE · ${PAGING_ALGO_META[algo].label}`,
            summaryText: `${simResult.summary.pageFaults} faults / ${simResult.summary.totalReferences} refs (${frames}F)`,
            href: "/paging/",
          });
        }
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C paging simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution, addEntry]
  );

  useEffect(() => {
    if (wasmStatus !== "ready") return;
    const matched = presetParam
      ? PAGING_PRESETS.find((p) => p.id === presetParam)
      : undefined;

    if (matched) {
      const nextAlgo = matched.recommendedAlgo ?? algorithm;
      const nextStr = matched.references.join(", ");
      setAlgorithm(nextAlgo);
      setNumFrames(matched.frames);
      setRefInput(nextStr);
      void executeSimulation(nextAlgo, matched.frames, nextStr, false);
    } else if (!result) {
      void executeSimulation(algorithm, numFrames, refInput, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wasmStatus, presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = PAGING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextAlgo = preset.recommendedAlgo ?? algorithm;
    const nextStr = preset.references.join(", ");
    setAlgorithm(nextAlgo);
    setNumFrames(preset.frames);
    setRefInput(nextStr);
    if (wasmStatus === "ready") {
      void executeSimulation(nextAlgo, preset.frames, nextStr);
    }
  };

  const handleAppendToken = () => {
    const cleaned = appendPage.trim();
    if (!/^\d+$/.test(cleaned)) return;
    const nextStr = refInput.trim() ? `${refInput.trim()}, ${cleaned}` : cleaned;
    setRefInput(nextStr);
    setAppendPage("");
  };

  const handleRemoveToken = (idxToRemove: number) => {
    if (parsedPreview.error) return;
    const updated = parsedPreview.refs.filter((_, i) => i !== idxToRemove);
    setRefInput(updated.join(", "));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 03 · Virtual Memory & Page Replacement"
        title="Page Replacement Simulator"
        description="Inspect FIFO, LRU, and Optimal (Belady's MIN) frame states step-by-step using real C11 execution traces compiled to WebAssembly."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/comparison/?domain=paging">
                <GitCompareArrows className="h-3.5 w-3.5 text-[#4ADEB3]" aria-hidden="true" />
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
          title="WebAssembly Engine Initialization Failed"
          messages={[wasmError ?? "Unable to load /wasm/os_engine.wasm."]}
          onRetry={retryWasm}
        />
      )}

      {/* Configuration Card */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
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
                        if (wasmStatus === "ready") {
                          void executeSimulation(algoId, numFrames, refInput);
                        }
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#4ADEB3] bg-[#4ADEB3]/15 text-[#4ADEB3]"
                          : "border-[#27364D] bg-[#0B1020] text-[#9AAAC0] hover:border-[#374C6B] hover:text-[#EAF0F8]"
                      )}
                    >
                      {PAGING_ALGO_META[algoId].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#9AAAC0]">{PAGING_ALGO_META[algorithm].policy}</p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="w-32 space-y-1">
                <label
                  htmlFor="paging-frames-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#55D6E8]"
                >
                  Frames (1–16)
                </label>
                <Input
                  id="paging-frames-input"
                  type="number"
                  min={1}
                  max={16}
                  value={numFrames}
                  onChange={(e) => setNumFrames(Number(e.target.value))}
                  className="font-mono-num"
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
                <Play className="h-4 w-4" aria-hidden="true" />
                Run Simulation
              </Button>
            </div>
          </div>

          {/* Reference String Input + Quick Token Editor */}
          <div className="space-y-2.5 border-t border-[#27364D]/70 pt-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1">
                <label
                  htmlFor="paging-ref-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]"
                >
                  Page Reference String (comma or space separated integers)
                </label>
                <Input
                  id="paging-ref-input"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value)}
                  placeholder="7, 0, 1, 2, 0, 3, 0, 4, 2, 3"
                  className="font-mono"
                />
              </div>
              <div className="flex items-end gap-1.5">
                <Input
                  aria-label="Append single page number"
                  type="number"
                  min={0}
                  max={9999}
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

            {/* Interactive Removable Reference Chips */}
            {!parsedPreview.error && parsedPreview.refs.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {parsedPreview.refs.map((page, idx) => (
                  <button
                    key={`${page}-${idx}`}
                    type="button"
                    onClick={() => handleRemoveToken(idx)}
                    title={`Remove reference #${idx + 1} (Page ${page})`}
                    className="group inline-flex items-center gap-1 rounded border border-[#27364D] bg-[#0B1020] px-2 py-0.5 font-mono text-xs text-[#EAF0F8] hover:border-[#FB7185]/60 hover:text-[#FB7185] transition-colors cursor-pointer"
                  >
                    <span>{page}</span>
                    <X className="h-2.5 w-2.5 opacity-50 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#27364D]/70 pt-3">
            <span className="inline-flex items-center gap-1 text-xs text-[#9AAAC0] mr-1">
              <Sparkles className="h-3.5 w-3.5 text-[#4ADEB3]" aria-hidden="true" />
              Datasets:
            </span>
            {PAGING_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.id)}
                title={preset.description}
                className="rounded border border-[#27364D] bg-[#0B1020] px-2.5 py-1 text-xs text-[#9AAAC0] hover:border-[#4ADEB3]/60 hover:text-[#EAF0F8] transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {errors.length > 0 && <ErrorBanner title="Invalid Input or Execution Error" messages={errors} />}

      {/* Results & Playback */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : result ? (
        <div className="space-y-6">
          <div key={`page-kpi-${runToken}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 animate-os-metric-pop">
            <MetricCard
              label="Total References"
              value={String(result.summary.totalReferences)}
              sublabel={`${result.numFrames} physical frames`}
              tone="blue"
            />
            <MetricCard
              label="Page Hits"
              value={String(result.summary.pageHits)}
              sublabel="already in memory"
              tone="green"
            />
            <MetricCard
              label="Page Faults"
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

          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Step-by-Step Frame Execution</CardTitle>
                <CardDescription>
                  Playback follows the exact C-recorded frame snapshots from <code className="font-mono">engine/src/paging/{result.algorithm}.c</code>.
                </CardDescription>
              </div>
              <Badge variant="green" className="font-mono text-[10px] self-start sm:self-auto">
                {PAGING_ALGO_META[result.algorithm].label} · {result.executionMs.toFixed(2)} ms
              </Badge>
            </CardHeader>
            <CardContent>
              <PageFrameVisualizer result={result} autoPlayKey={runToken} />
            </CardContent>
          </Card>
        </div>
      ) : null}

      <AlgorithmInfoCard guide={PAGING_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
