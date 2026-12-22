"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  GitCompareArrows,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { runMemorySimulation } from "@/services/wasm/wasm-service";
import { validateMemoryInputs } from "@/lib/validators";
import { buildMemoryCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useLocalHistory } from "@/hooks/use-local-history";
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
import { ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { MemoryMap } from "@/components/visualizations/memory-map";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: MemoryAlgorithmId[] = ["first_fit", "best_fit", "worst_fit"];

export function MemorySimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();
  const { addEntry } = useLocalHistory();

  const [algorithm, setAlgorithm] = useState<MemoryAlgorithmId>("first_fit");
  const [partitions, setPartitions] = useState<number[]>(MEMORY_PRESETS[0].partitions);
  const [processes, setProcesses] = useState<number[]>(MEMORY_PRESETS[0].processes);
  const [result, setResult] = useState<MemorySimulationResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [activeProcIdx, setActiveProcIdx] = useState<number | null>(null);

  const executeSimulation = useCallback(
    async (
      algo: MemoryAlgorithmId,
      parts: number[],
      procs: number[],
      saveHistory = true,
      autoPlay = true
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
        if (autoPlay) {
          setRunToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
        if (saveHistory) {
          addEntry({
            module: "memory",
            algorithmLabel: `MEM · ${MEMORY_ALGO_META[algo].label}`,
            summaryText: `${simResult.summary.allocatedCount}/${procs.length} allocated · Frag ${simResult.summary.totalInternalFragmentation} KB`,
            href: "/memory/",
          });
        }
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C memory simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution, addEntry]
  );

  useEffect(() => {
    if (wasmStatus !== "ready") return;
    const matched = presetParam
      ? MEMORY_PRESETS.find((p) => p.id === presetParam)
      : undefined;

    if (matched) {
      setPartitions([...matched.partitions]);
      setProcesses([...matched.processes]);
      void executeSimulation(algorithm, matched.partitions, matched.processes, false);
    } else if (!result) {
      void executeSimulation(algorithm, partitions, processes, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wasmStatus, presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = MEMORY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setPartitions([...preset.partitions]);
    setProcesses([...preset.processes]);
    if (wasmStatus === "ready") {
      void executeSimulation(algorithm, preset.partitions, preset.processes);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 02 · Fixed-Partition Memory Allocation"
        title="Memory Management Simulator"
        description="Compare First Fit, Best Fit, and Worst Fit under a strict fixed-partition allocation model (one process per partition) executed in C11 WebAssembly."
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
          title="WebAssembly Engine Initialization Failed"
          messages={[wasmError ?? "Unable to load /wasm/os_engine.wasm."]}
          onRetry={retryWasm}
        />
      )}

      {/* Algorithm Selector & Presets */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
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
                        if (wasmStatus === "ready" && partitions.length > 0 && processes.length > 0) {
                          void executeSimulation(algoId, partitions, processes);
                        }
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#A78BFA]"
                          : "border-[#27364D] bg-[#0B1020] text-[#9AAAC0] hover:border-[#374C6B] hover:text-[#EAF0F8]"
                      )}
                    >
                      {MEMORY_ALGO_META[algoId].label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#9AAAC0]">{MEMORY_ALGO_META[algorithm].rule}</p>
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
                <Play className="h-4 w-4" aria-hidden="true" />
                Run Allocation
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#27364D]/70 pt-3">
            <span className="inline-flex items-center gap-1 text-xs text-[#9AAAC0] mr-1">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              Datasets:
            </span>
            {MEMORY_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleLoadPreset(preset.id)}
                title={preset.description}
                className="rounded border border-[#27364D] bg-[#0B1020] px-2.5 py-1 text-xs text-[#9AAAC0] hover:border-[#A78BFA]/60 hover:text-[#EAF0F8] transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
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
              onClick={() => setPartitions((prev) => [...prev, 256])}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Block
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {partitions.map((size, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-24 shrink-0 font-mono text-xs text-[#9AAAC0]">
                  Partition #{idx + 1}
                </span>
                <Input
                  aria-label={`Partition ${idx + 1} size in KB`}
                  type="number"
                  min={1}
                  max={1048576}
                  value={size}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPartitions((prev) =>
                      prev.map((item, i) => (i === idx ? (Number.isNaN(v) ? 0 : v) : item))
                    );
                  }}
                  className="h-8 font-mono-num"
                />
                <span className="font-mono text-xs text-[#9AAAC0]">KB</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove Partition ${idx + 1}`}
                  onClick={() => setPartitions((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                </Button>
              </div>
            ))}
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
              onClick={() => setProcesses((prev) => [...prev, 128])}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Process
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {processes.map((size, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-24 shrink-0 font-mono text-xs text-[#55D6E8] font-medium">
                  Process P{idx + 1}
                </span>
                <Input
                  aria-label={`Process P${idx + 1} size in KB`}
                  type="number"
                  min={1}
                  max={1048576}
                  value={size}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setProcesses((prev) =>
                      prev.map((item, i) => (i === idx ? (Number.isNaN(v) ? 0 : v) : item))
                    );
                  }}
                  className="h-8 font-mono-num"
                />
                <span className="font-mono text-xs text-[#9AAAC0]">KB</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove Process P${idx + 1}`}
                  onClick={() => setProcesses((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Results */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : result ? (
        <div className="space-y-6">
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

          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Visual Memory Partition Map</CardTitle>
                <CardDescription>
                  Fixed-partition model: shows used process space vs. internal fragmentation inside each allocated block. External fragmentation is not applicable to fixed partitions.
                </CardDescription>
              </div>
              <Badge variant="violet" className="font-mono text-[10px] self-start sm:self-auto">
                {MEMORY_ALGO_META[result.algorithm].label} · {result.executionMs.toFixed(2)} ms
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

          {/* Allocation Details Table */}
          <Card>
            <CardHeader>
              <CardTitle>Process Allocation Breakdown</CardTitle>
              <CardDescription>
                Decision record returned directly from <code className="font-mono">engine/src/memory/{result.algorithm}.c</code>.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase tracking-wider text-[#9AAAC0]">
                    <tr>
                      <th className="px-4 py-2.5">Process</th>
                      <th className="px-4 py-2.5">Requested</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Assigned Partition</th>
                      <th className="px-4 py-2.5">Internal Frag</th>
                      <th className="px-4 py-2.5">Blocks Scanned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27364D]/60 font-mono-num">
                    {result.processes.map((p) => {
                      const part =
                        p.allocatedPartition >= 0
                          ? result.partitions[p.allocatedPartition]
                          : null;
                      return (
                        <tr
                          key={p.processIndex}
                          className={cn(
                            "transition-colors duration-200 hover:bg-[#17243A]/40",
                            activeProcIdx === p.processIndex && "bg-[#A78BFA]/12"
                          )}
                        >
                          <td className="px-4 py-2.5 font-semibold text-[#EAF0F8]">
                            P{p.processIndex + 1}
                          </td>
                          <td className="px-4 py-2.5 text-[#9AAAC0]">{p.processSize} KB</td>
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
                          <td className="px-4 py-2.5 text-[#EAF0F8]">
                            {part
                              ? `Partition #${part.partitionIndex + 1} (${part.partitionSize} KB)`
                              : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[#FBBF63]">
                            {p.isAllocated ? `${p.internalFragmentation} KB` : "—"}
                          </td>
                          <td className="px-4 py-2.5 text-[#9AAAC0]">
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
      ) : null}

      <AlgorithmInfoCard guide={MEMORY_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
