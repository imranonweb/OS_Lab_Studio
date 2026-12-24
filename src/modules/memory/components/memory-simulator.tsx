"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { ENGINE_LIMITS } from "@/lib/constants";
import { runMemorySimulation } from "@/services/wasm/wasm-service";
import { validateMemoryInputs } from "@/lib/validators";
import { buildMemoryCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useScrollToResults } from "@/hooks/use-scroll-to-results";
import { cn, formatPercent } from "@/lib/utils";
import type { MemoryAlgorithmId, MemorySimulationResult } from "@/types/simulation";
import {
  MEMORY_ALGO_GUIDES,
  MEMORY_ALGO_META,
  MEMORY_PRESETS,
} from "@/modules/memory/data/memory-examples";
import { PageHeader } from "@/components/common/page-header";
import { MetricCard } from "@/components/common/metric-card";
import { AlgorithmInfoCard } from "@/components/common/algorithm-info";
import { ExportButtons } from "@/components/common/export-buttons";
import { PresetContextBanner } from "@/components/common/preset-context-banner";
import { EmptyResultState, ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { MemoryMap } from "@/components/visualizations/memory-map";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: MemoryAlgorithmId[] = ["first_fit", "best_fit", "worst_fit"];

export function MemorySimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();

  const [algorithm, setAlgorithm] = useState<MemoryAlgorithmId>("first_fit");
  const [activePresetId, setActivePresetId] = useState<string | null>(MEMORY_PRESETS[0].id);
  const [partitions, setPartitions] = useState<number[]>([...MEMORY_PRESETS[0].partitions]);
  const [processes, setProcesses] = useState<number[]>([...MEMORY_PRESETS[0].processes]);
  const [result, setResult] = useState<MemorySimulationResult | null>(null);
  const [inputsDirty, setInputsDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [scrollToken, setScrollToken] = useState(0);
  const resultsRef = useScrollToResults(scrollToken);
  const [activeProcIdx, setActiveProcIdx] = useState<number | null>(null);

  const activePreset = useMemo(
    () => (activePresetId ? MEMORY_PRESETS.find((p) => p.id === activePresetId) ?? null : null),
    [activePresetId]
  );

  const executeSimulation = useCallback(
    async (
      algo: MemoryAlgorithmId,
      parts: number[],
      procs: number[],
      userInitiated = true
    ) => {
      const validation = validateMemoryInputs(parts, procs);
      if (!validation.valid) {
        setErrors(validation.errors);
        setResult(null);
        return;
      }

      setErrors([]);
      setIsRunning(true);
      try {
        const simResult = await runMemorySimulation(algo, parts, procs);
        setResult(simResult);
        setInputsDirty(false);
        setRunToken((t) => t + 1);
        if (userInitiated) {
          setScrollToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C memory simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution]
  );

  // Apply optional ?preset= deep link without auto-running the simulation
  useEffect(() => {
    if (!presetParam) return;
    const matched = MEMORY_PRESETS.find((p) => p.id === presetParam);
    if (!matched) return;
    setPartitions([...matched.partitions]);
    setProcesses([...matched.processes]);
    setActivePresetId(matched.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  }, [presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = MEMORY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPartitions([...preset.partitions]);
    setProcesses([...preset.processes]);
    setActivePresetId(preset.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Memory Management"
        description="Fixed-partition First Fit, Best Fit, and Worst Fit."
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link href="/comparison/?domain=memory">
                <GitCompareArrows className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Compare All 3
              </Link>
            </Button>
            <ExportButtons
              baseFilename={`os-lab-memory-${algorithm}`}
              getCsv={() => (result ? buildMemoryCsv(result) : "")}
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

      {/* Algorithm Selector & Presets */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Allocation Strategy
              </label>
              <div
                role="radiogroup"
                aria-label="Memory allocation algorithm"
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
                          ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#A78BFA]"
                          : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                      )}
                    >
                      {MEMORY_ALGO_META[algoId].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#A1A1AA]">{MEMORY_ALGO_META[algorithm].rule}</p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleLoadPreset("classic")}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Default
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={wasmStatus !== "ready" || isRunning}
                onClick={() => void executeSimulation(algorithm, partitions, processes)}
              >
                {isRunning ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4" aria-hidden="true" />
              )}
              Run Allocation
              </Button>
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#27272A]/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-1">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Examples:
              </span>
              {MEMORY_PRESETS.map((preset) => {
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
                        ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#FAFAFA] font-medium"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#A78BFA]/60 hover:text-[#FAFAFA]"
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
              accent="violet"
              customHint="Editing custom fixed partition blocks and process sizes (KB). Click Run Allocation to inspect placement."
            />
          </div>
        </CardContent>
      </Card>

      {errors.length > 0 && <ErrorBanner title="Invalid Input or Execution Error" messages={errors} />}

      {/* Side-by-Side Partition & Process Inputs */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Fixed Memory Partitions (KB)</CardTitle>
              <CardDescription>Each partition can hold at most one process.</CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setPartitions((prev) => [...prev, 256]);
                setActivePresetId(null);
                setErrors([]);
                if (result) setInputsDirty(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Block
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {partitions.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#27272A] bg-[#09090B] px-3 py-4 text-center text-xs text-[#A1A1AA]">
                No memory partitions defined. Click <span className="text-[#FAFAFA] font-medium">Add Block</span> above.
              </p>
            ) : (
              partitions.map((size, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 font-mono text-xs text-[#A1A1AA]">
                    Partition #{idx + 1}
                  </span>
                  <NumericInput
                    aria-label={`Partition ${idx + 1} size in KB`}
                    value={size}
                    invalid={
                      !Number.isInteger(size) || size < 1 || size > ENGINE_LIMITS.MAX_MEM_SIZE
                    }
                    onValueChange={(next) => {
                      setPartitions((prev) => prev.map((item, i) => (i === idx ? next : item)));
                      setActivePresetId(null);
                      setErrors([]);
                      if (result) setInputsDirty(true);
                    }}
                    className="h-8"
                  />
                  <span className="font-mono text-xs text-[#A1A1AA]">KB</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove Partition ${idx + 1}`}
                    onClick={() => {
                      setPartitions((prev) => prev.filter((_, i) => i !== idx));
                      setActivePresetId(null);
                      setErrors([]);
                      if (result) setInputsDirty(true);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Process Memory Requests (KB)</CardTitle>
              <CardDescription>Allocated sequentially in queue order.</CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setProcesses((prev) => [...prev, 128]);
                setActivePresetId(null);
                setErrors([]);
                if (result) setInputsDirty(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Process
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {processes.length === 0 ? (
              <p className="rounded-md border border-dashed border-[#27272A] bg-[#09090B] px-3 py-4 text-center text-xs text-[#A1A1AA]">
                No process requests defined. Click <span className="text-[#FAFAFA] font-medium">Add Process</span> above.
              </p>
            ) : (
              processes.map((size, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 font-mono text-xs text-[#38BDF8] font-medium">
                    Process P{idx + 1}
                  </span>
                  <NumericInput
                    aria-label={`Process P${idx + 1} size in KB`}
                    value={size}
                    invalid={
                      !Number.isInteger(size) || size < 1 || size > ENGINE_LIMITS.MAX_MEM_SIZE
                    }
                    onValueChange={(next) => {
                      setProcesses((prev) => prev.map((item, i) => (i === idx ? next : item)));
                      setActivePresetId(null);
                      setErrors([]);
                      if (result) setInputsDirty(true);
                    }}
                    className="h-8"
                  />
                  <span className="font-mono text-xs text-[#A1A1AA]">KB</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove Process P${idx + 1}`}
                    onClick={() => {
                      setProcesses((prev) => prev.filter((_, i) => i !== idx));
                      setActivePresetId(null);
                      setErrors([]);
                      if (result) setInputsDirty(true);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Results */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : result ? (
        <div ref={resultsRef} className="space-y-6 scroll-mt-20">
          {inputsDirty && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
              <span>Partitions or process sizes changed — click Run Allocation to refresh the memory map.</span>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => void executeSimulation(algorithm, partitions, processes)}
              >
                Re-run Allocation
              </Button>
            </div>
          )}
          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Visual Memory Partition Map</CardTitle>
                <CardDescription>Fixed partitions · internal fragmentation only.</CardDescription>
              </div>
              <Badge variant="violet" className="font-mono text-[10px] self-start sm:self-auto">
                {MEMORY_ALGO_META[result.algorithm].label}
              </Badge>
            </CardHeader>
            <CardContent>
              <MemoryMap
                result={result}
                autoPlayKey={runToken}
                onActiveProcessChange={setActiveProcIdx}
              />
            </CardContent>
          </Card>

          <div key={`mem-kpi-${runToken}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 animate-os-metric-pop">
            <MetricCard
              label="Allocated"
              value={`${result.summary.allocatedCount} / ${result.processes.length}`}
              sublabel="processes placed"
              tone="green"
            />
            <MetricCard
              label="Unallocated"
              value={String(result.summary.unallocatedCount)}
              sublabel="failed requests"
              tone={result.summary.unallocatedCount > 0 ? "coral" : "neutral"}
            />
            <MetricCard
              label="Internal Fragmentation"
              value={`${result.summary.totalInternalFragmentation} KB`}
              sublabel="unused in allocated blocks"
              tone="amber"
            />
            <MetricCard
              label="Allocated Pool"
              value={`${result.summary.totalAllocatedPartitionMemory} KB`}
              sublabel={`of ${result.summary.totalMemory} KB total`}
              tone="violet"
            />
            <MetricCard
              label="Memory Utilization"
              value={formatPercent(result.summary.memoryUtilization)}
              sublabel={`${result.summary.totalUsedMemory} KB active data`}
              tone="cyan"
            />
          </div>

          {/* Allocation Details Table */}
          <Card>
            <CardHeader>
              <CardTitle>Process Allocation Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    <tr>
                      <th className="px-4 py-2.5">Process</th>
                      <th className="px-4 py-2.5">Requested</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Assigned Partition</th>
                      <th className="px-4 py-2.5">Internal Frag</th>
                      <th className="px-4 py-2.5">Blocks Scanned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/60 font-mono-num">
                    {result.processes.map((p) => {
                      const part =
                        p.allocatedPartition >= 0
                          ? result.partitions[p.allocatedPartition]
                          : null;
                      return (
                        <tr
                          key={p.processIndex}
                          className={cn(
                            "transition-colors duration-200 hover:bg-[#18181B]/40",
                            activeProcIdx === p.processIndex && "bg-[#A78BFA]/12"
                          )}
                        >
                          <td className="px-4 py-2.5 font-semibold text-[#FAFAFA]">
                            P{p.processIndex + 1}
                          </td>
                          <td className="px-4 py-2.5 text-[#A1A1AA]">{p.processSize} KB</td>
                          <td className="px-4 py-2.5">
                            {p.isAllocated ? (
                              <Badge variant="green" className="font-mono text-[10px]">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Allocated
                              </Badge>
                            ) : (
                              <Badge variant="coral" className="font-mono text-[10px]">
                                <XCircle className="h-3 w-3" aria-hidden="true" />
                                Unallocated
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-[#FAFAFA]">
                            {part
                              ? `Partition #${part.partitionIndex + 1} (${part.partitionSize} KB)`
                              : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[#FBBF24]">
                            {p.isAllocated ? `${p.internalFragmentation} KB` : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[#A1A1AA]">
                            {p.partitionsScanned} / {result.partitions.length}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <EmptyResultState
          title={`Ready to run ${MEMORY_ALGO_META[algorithm].label}`}
          description={`${partitions.length} partitions and ${processes.length} process requests configured. Click Run Allocation to animate placement.`}
          action={
            <Button
              type="button"
              variant="primary"
              disabled={wasmStatus !== "ready" || isRunning}
              onClick={() => void executeSimulation(algorithm, partitions, processes)}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Run Allocation
            </Button>
          }
        />
      )}

      <AlgorithmInfoCard guide={MEMORY_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
