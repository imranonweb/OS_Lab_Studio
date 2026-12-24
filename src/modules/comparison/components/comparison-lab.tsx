"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Cpu,
  Layers,
  Loader2,
  MemoryStick,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import { ENGINE_LIMITS } from "@/lib/constants";
import {
  runCpuSimulation,
  runMemorySimulation,
  runPagingSimulation,
} from "@/services/wasm/wasm-service";
import {
  parseMemorySizeList,
  parseReferenceString,
  validateCpuInputs,
  validateMemoryInputs,
  validatePagingInputs,
} from "@/lib/validators";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useScrollToResults } from "@/hooks/use-scroll-to-results";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn, formatNumber, formatPercent } from "@/lib/utils";
import type {
  CpuAlgorithmId,
  CpuProcessInput,
  CpuSimulationResult,
  MemoryAlgorithmId,
  MemorySimulationResult,
  PagingAlgorithmId,
  PagingSimulationResult,
} from "@/types/simulation";
import { CPU_ALGO_META, CPU_PRESETS } from "@/modules/cpu/data/cpu-examples";
import { MEMORY_ALGO_META, MEMORY_PRESETS } from "@/modules/memory/data/memory-examples";
import { PAGING_ALGO_META, PAGING_PRESETS } from "@/modules/paging/data/paging-examples";
import { PageHeader } from "@/components/common/page-header";
import { MetricCard } from "@/components/common/metric-card";
import { ExportButtons } from "@/components/common/export-buttons";
import { PresetContextBanner } from "@/components/common/preset-context-banner";
import { EmptyResultState, ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { ComparisonBarChart } from "@/components/visualizations/comparison-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NumericInput } from "@/components/ui/numeric-input";
import { Badge } from "@/components/ui/badge";

type ComparisonDomain = "cpu" | "memory" | "paging";

export function ComparisonLab() {
  const searchParams = useSearchParams();
  const domainParam = searchParams?.get("domain") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();
  const reducedMotion = useReducedMotion();

  const [domain, setDomain] = useState<ComparisonDomain>("cpu");
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runVersion, setRunVersion] = useState(0);
  const [scrollToken, setScrollToken] = useState(0);
  const resultsRef = useScrollToResults(scrollToken);
  const [benchmarkProgress, setBenchmarkProgress] = useState<
    Array<{ label: string; state: "queued" | "running" | "done"; ms?: number }>
  >([]);

  // Shared CPU state
  const [cpuPresetId, setCpuPresetId] = useState<string | null>(CPU_PRESETS[1].id);
  const [cpuProcesses, setCpuProcesses] = useState<CpuProcessInput[]>(
    CPU_PRESETS[1].processes.map((p) => ({ ...p }))
  );
  const [cpuQuantum, setCpuQuantum] = useState<number>(CPU_PRESETS[1].quantum);
  const [cpuResults, setCpuResults] = useState<CpuSimulationResult[] | null>(null);
  const [cpuDirty, setCpuDirty] = useState(false);

  // Shared Memory state (raw text drafts so commas/spaces/backspacing never fight typing)
  const [memPresetId, setMemPresetId] = useState<string | null>(MEMORY_PRESETS[0].id);
  const [memPartitionsStr, setMemPartitionsStr] = useState<string>(
    MEMORY_PRESETS[0].partitions.join(", ")
  );
  const [memProcessesStr, setMemProcessesStr] = useState<string>(
    MEMORY_PRESETS[0].processes.join(", ")
  );
  const [memResults, setMemResults] = useState<MemorySimulationResult[] | null>(null);
  const [memDirty, setMemDirty] = useState(false);

  // Shared Paging state
  const [pagingPresetId, setPagingPresetId] = useState<string | null>(PAGING_PRESETS[0].id);
  const [pagingFrames, setPagingFrames] = useState<number>(PAGING_PRESETS[0].frames);
  const [pagingRefStr, setPagingRefStr] = useState<string>(PAGING_PRESETS[0].references.join(", "));
  const [pagingResults, setPagingResults] = useState<PagingSimulationResult[] | null>(null);
  const [pagingDirty, setPagingDirty] = useState(false);

  const parsedMemParts = useMemo(
    () => parseMemorySizeList(memPartitionsStr, "Partition size", ENGINE_LIMITS.MAX_PARTITIONS),
    [memPartitionsStr]
  );
  const parsedMemProcs = useMemo(
    () => parseMemorySizeList(memProcessesStr, "Process request", ENGINE_LIMITS.MAX_MEM_PROCESSES),
    [memProcessesStr]
  );
  const parsedPagingRefs = useMemo(() => parseReferenceString(pagingRefStr), [pagingRefStr]);

  const activeCpuPreset = useMemo(
    () => (cpuPresetId ? CPU_PRESETS.find((p) => p.id === cpuPresetId) ?? null : null),
    [cpuPresetId]
  );
  const activeMemPreset = useMemo(
    () => (memPresetId ? MEMORY_PRESETS.find((p) => p.id === memPresetId) ?? null : null),
    [memPresetId]
  );
  const activePagingPreset = useMemo(
    () => (pagingPresetId ? PAGING_PRESETS.find((p) => p.id === pagingPresetId) ?? null : null),
    [pagingPresetId]
  );

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const runComparison = useCallback(
    async (targetDomain: ComparisonDomain, userInitiated = true) => {
      setErrors([]);
      setIsRunning(true);
      if (userInitiated) {
        setScrollToken((t) => t + 1);
      }
      const stepDelay = userInitiated && !reducedMotion ? 190 : 0;

      try {
        if (targetDomain === "cpu") {
          const val = validateCpuInputs(cpuProcesses, "rr", cpuQuantum);
          if (!val.valid) {
            setErrors(val.errors);
            setCpuResults(null);
            setBenchmarkProgress([]);
            return;
          }
          const algos: CpuAlgorithmId[] = ["fcfs", "sjf", "priority", "rr"];
          setBenchmarkProgress(
            algos.map((a) => ({ label: CPU_ALGO_META[a].short, state: "queued" }))
          );
          const all: CpuSimulationResult[] = [];
          let totalMs = 0;
          for (let i = 0; i < algos.length; i++) {
            const algo = algos[i];
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) => (idx === i ? { ...item, state: "running" } : item))
            );
            const r = await runCpuSimulation(algo, cpuProcesses, cpuQuantum);
            if (stepDelay > 0) await sleep(stepDelay);
            all.push(r);
            totalMs += r.executionMs;
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) =>
                idx === i ? { ...item, state: "done", ms: r.executionMs } : item
              )
            );
          }
          setCpuResults(all);
          setCpuDirty(false);
          setRunVersion((v) => v + 1);
          recordExecution(totalMs);
        } else if (targetDomain === "memory") {
          const parsedParts = parseMemorySizeList(
            memPartitionsStr,
            "Partition size",
            ENGINE_LIMITS.MAX_PARTITIONS
          );
          const parsedProcs = parseMemorySizeList(
            memProcessesStr,
            "Process request",
            ENGINE_LIMITS.MAX_MEM_PROCESSES
          );
          const parseErrors = [parsedParts.error, parsedProcs.error].filter(
            (e): e is string => Boolean(e)
          );
          if (parseErrors.length > 0) {
            setErrors(parseErrors);
            setMemResults(null);
            setBenchmarkProgress([]);
            return;
          }
          const val = validateMemoryInputs(parsedParts.values, parsedProcs.values);
          if (!val.valid) {
            setErrors(val.errors);
            setMemResults(null);
            setBenchmarkProgress([]);
            return;
          }
          const algos: MemoryAlgorithmId[] = ["first_fit", "best_fit", "worst_fit"];
          setBenchmarkProgress(
            algos.map((a) => ({ label: MEMORY_ALGO_META[a].label, state: "queued" }))
          );
          const all: MemorySimulationResult[] = [];
          let totalMs = 0;
          for (let i = 0; i < algos.length; i++) {
            const algo = algos[i];
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) => (idx === i ? { ...item, state: "running" } : item))
            );
            const r = await runMemorySimulation(algo, parsedParts.values, parsedProcs.values);
            if (stepDelay > 0) await sleep(stepDelay);
            all.push(r);
            totalMs += r.executionMs;
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) =>
                idx === i ? { ...item, state: "done", ms: r.executionMs } : item
              )
            );
          }
          setMemResults(all);
          setMemDirty(false);
          setRunVersion((v) => v + 1);
          recordExecution(totalMs);
        } else {
          const parsed = parseReferenceString(pagingRefStr);
          if (parsed.error) {
            setErrors([parsed.error]);
            setPagingResults(null);
            setBenchmarkProgress([]);
            return;
          }
          const val = validatePagingInputs(parsed.refs, pagingFrames);
          if (!val.valid) {
            setErrors(val.errors);
            setPagingResults(null);
            setBenchmarkProgress([]);
            return;
          }
          const algos: PagingAlgorithmId[] = ["fifo", "lru", "optimal"];
          setBenchmarkProgress(
            algos.map((a) => ({ label: PAGING_ALGO_META[a].label, state: "queued" }))
          );
          const all: PagingSimulationResult[] = [];
          let totalMs = 0;
          for (let i = 0; i < algos.length; i++) {
            const algo = algos[i];
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) => (idx === i ? { ...item, state: "running" } : item))
            );
            const r = await runPagingSimulation(algo, pagingFrames, parsed.refs);
            if (stepDelay > 0) await sleep(stepDelay);
            all.push(r);
            totalMs += r.executionMs;
            setBenchmarkProgress((prev) =>
              prev.map((item, idx) =>
                idx === i ? { ...item, state: "done", ms: r.executionMs } : item
              )
            );
          }
          setPagingResults(all);
          setPagingDirty(false);
          setRunVersion((v) => v + 1);
          recordExecution(totalMs);
        }
      } catch (err) {
        setErrors([err instanceof Error ? err.message : "Failed to run comparison. Please try again."]);
      } finally {
        setIsRunning(false);
      }
    },
    [cpuProcesses, cpuQuantum, memPartitionsStr, memProcessesStr, pagingFrames, pagingRefStr, reducedMotion, recordExecution]
  );

  // Respect ?domain= deep link without auto-running benchmarks
  useEffect(() => {
    if (domainParam === "cpu" || domainParam === "memory" || domainParam === "paging") {
      setDomain(domainParam);
    }
  }, [domainParam]);

  // Metric-specific leaders (NEVER a fake universal score)
  const cpuLeaders = useMemo(() => {
    if (!cpuResults || cpuResults.length === 0) return null;
    const minWt = Math.min(...cpuResults.map((r) => r.summary.avgWaitingTime));
    const minTat = Math.min(...cpuResults.map((r) => r.summary.avgTurnaroundTime));
    const minRt = Math.min(...cpuResults.map((r) => r.summary.avgResponseTime));
    const maxUtil = Math.max(...cpuResults.map((r) => r.summary.cpuUtilization));
    return {
      wt: cpuResults.filter((r) => Math.abs(r.summary.avgWaitingTime - minWt) < 1e-6).map((r) => CPU_ALGO_META[r.algorithm].short),
      tat: cpuResults.filter((r) => Math.abs(r.summary.avgTurnaroundTime - minTat) < 1e-6).map((r) => CPU_ALGO_META[r.algorithm].short),
      rt: cpuResults.filter((r) => Math.abs(r.summary.avgResponseTime - minRt) < 1e-6).map((r) => CPU_ALGO_META[r.algorithm].short),
      minWt,
      minTat,
      minRt,
      maxUtil,
    };
  }, [cpuResults]);

  const memLeaders = useMemo(() => {
    if (!memResults || memResults.length === 0) return null;
    const maxAlloc = Math.max(...memResults.map((r) => r.summary.allocatedCount));
    const minFrag = Math.min(...memResults.map((r) => r.summary.totalInternalFragmentation));
    const maxUtil = Math.max(...memResults.map((r) => r.summary.memoryUtilization));
    return {
      alloc: memResults.filter((r) => r.summary.allocatedCount === maxAlloc).map((r) => MEMORY_ALGO_META[r.algorithm].label),
      frag: memResults.filter((r) => r.summary.totalInternalFragmentation === minFrag).map((r) => MEMORY_ALGO_META[r.algorithm].label),
      util: memResults.filter((r) => Math.abs(r.summary.memoryUtilization - maxUtil) < 1e-6).map((r) => MEMORY_ALGO_META[r.algorithm].label),
      maxAlloc,
      minFrag,
      maxUtil,
    };
  }, [memResults]);

  const pagingLeaders = useMemo(() => {
    if (!pagingResults || pagingResults.length === 0) return null;
    const minFaults = Math.min(...pagingResults.map((r) => r.summary.pageFaults));
    const maxHits = Math.max(...pagingResults.map((r) => r.summary.pageHits));
    return {
      faults: pagingResults.filter((r) => r.summary.pageFaults === minFaults).map((r) => PAGING_ALGO_META[r.algorithm].label),
      minFaults,
      maxHits,
    };
  }, [pagingResults]);

  const buildComparisonCsv = () => {
    if (domain === "cpu" && cpuResults) {
      const lines = ["Algorithm,Avg Waiting Time,Avg Turnaround Time,Avg Response Time,CPU Utilization (%),Throughput"];
      for (const r of cpuResults) {
        lines.push(
          `${CPU_ALGO_META[r.algorithm].short},${r.summary.avgWaitingTime.toFixed(4)},${r.summary.avgTurnaroundTime.toFixed(4)},${r.summary.avgResponseTime.toFixed(4)},${r.summary.cpuUtilization.toFixed(2)},${r.summary.throughput.toFixed(4)}`
        );
      }
      return lines.join("\n");
    }
    if (domain === "memory" && memResults) {
      const lines = ["Algorithm,Allocated,Unallocated,Internal Fragmentation (KB),Allocated Pool (KB),Memory Utilization (%)"];
      for (const r of memResults) {
        lines.push(
          `${MEMORY_ALGO_META[r.algorithm].label},${r.summary.allocatedCount},${r.summary.unallocatedCount},${r.summary.totalInternalFragmentation},${r.summary.totalAllocatedPartitionMemory},${r.summary.memoryUtilization.toFixed(2)}`
        );
      }
      return lines.join("\n");
    }
    if (domain === "paging" && pagingResults) {
      const lines = ["Algorithm,Frames,Total Refs,Page Hits,Page Faults,Hit Ratio,Fault Ratio"];
      for (const r of pagingResults) {
        lines.push(
          `${PAGING_ALGO_META[r.algorithm].label},${r.numFrames},${r.summary.totalReferences},${r.summary.pageHits},${r.summary.pageFaults},${r.summary.hitRatio.toFixed(4)},${r.summary.faultRatio.toFixed(4)}`
        );
      }
      return lines.join("\n");
    }
    return "";
  };

  const activeExportData =
    domain === "cpu" ? cpuResults : domain === "memory" ? memResults : pagingResults;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparison Lab"
        description="Run all algorithms on identical datasets."
        actions={
          <ExportButtons
            baseFilename={`os-lab-compare-${domain}`}
            getCsv={buildComparisonCsv}
            getJson={() => activeExportData}
            disabled={!activeExportData}
          />
        }
      />

      {wasmStatus === "error" && (
        <ErrorBanner
          title="Simulation Engine Unavailable"
          messages={[wasmError ?? "Unable to load the simulation engine. Please refresh or retry."]}
          onRetry={retryWasm}
        />
      )}

      {/* Domain Tabs + Run Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Comparison domain" className="flex flex-wrap gap-2">
          {(
            [
              { id: "cpu", label: "CPU Scheduling (4)", icon: Cpu },
              { id: "memory", label: "Memory Allocation (3)", icon: MemoryStick },
              { id: "paging", label: "Page Replacement (3)", icon: Layers },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = domain === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setDomain(id);
                  setErrors([]);
                  setBenchmarkProgress([]);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#FAFAFA]"
                    : "border-[#27272A] bg-[#111114] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-[#A78BFA]" : "text-[#A1A1AA]")} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="primary"
          disabled={wasmStatus !== "ready" || isRunning}
          onClick={() => void runComparison(domain)}
        >
          {isRunning ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Play className="h-4 w-4" aria-hidden="true" />
        )}
        Run Comparison
        </Button>
      </div>

      {errors.length > 0 && <ErrorBanner title="Validation or Engine Error" messages={errors} />}

      {/* Shared Input Panel per Domain */}
      {domain === "cpu" && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Shared CPU Process Dataset</CardTitle>
              <CardDescription>
                Fed identically to FCFS, SJF, Priority (smaller = higher), and Round Robin (Q=
                {Number.isInteger(cpuQuantum) && cpuQuantum >= 1 ? cpuQuantum : "—"}).
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="cmp-rr-q" className="text-xs text-[#A1A1AA]">
                  RR Quantum:
                </label>
                <NumericInput
                  id="cmp-rr-q"
                  value={cpuQuantum}
                  invalid={!Number.isInteger(cpuQuantum) || cpuQuantum < 1 || cpuQuantum > ENGINE_LIMITS.MAX_QUANTUM}
                  onValueChange={(next) => {
                    setCpuQuantum(next);
                    setCpuPresetId(null);
                    setErrors([]);
                    if (cpuResults) setCpuDirty(true);
                  }}
                  placeholder="2"
                  className="h-8 w-20"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const validPids = cpuProcesses.map((p) => p.pid).filter(Number.isFinite);
                  const nextPid = validPids.length ? Math.max(...validPids) + 1 : 1;
                  const validArrivals = cpuProcesses.map((p) => p.arrivalTime).filter(Number.isFinite);
                  const nextAt = validArrivals.length ? validArrivals[validArrivals.length - 1] + 1 : 0;
                  setCpuProcesses((prev) => [
                    ...prev,
                    { pid: nextPid, arrivalTime: nextAt, burstTime: 3, priority: 2 },
                  ]);
                  setCpuPresetId(null);
                  setErrors([]);
                  if (cpuResults) setCpuDirty(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Process
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCpuProcesses(CPU_PRESETS[1].processes.map((x) => ({ ...x })));
                  setCpuQuantum(CPU_PRESETS[1].quantum);
                  setCpuPresetId(CPU_PRESETS[1].id);
                  setCpuResults(null);
                  setCpuDirty(false);
                  setErrors([]);
                  setBenchmarkProgress([]);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={cpuProcesses.length === 0}
                onClick={() => {
                  setCpuProcesses([]);
                  setCpuPresetId(null);
                  setCpuResults(null);
                  setCpuDirty(false);
                  setErrors([]);
                  setBenchmarkProgress([]);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-0.5">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Examples:
              </span>
              {CPU_PRESETS.map((p) => {
                const isSelected = cpuPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={p.description}
                    onClick={() => {
                      setCpuProcesses(p.processes.map((x) => ({ ...x })));
                      setCpuQuantum(p.quantum);
                      setCpuPresetId(p.id);
                      setCpuResults(null);
                      setCpuDirty(false);
                      setErrors([]);
                      setBenchmarkProgress([]);
                    }}
                    className={cn(
                      "rounded border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#FAFAFA] font-medium"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#A78BFA]/60 hover:text-[#FAFAFA]"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <PresetContextBanner
              label={activeCpuPreset?.label ?? null}
              meaning={activeCpuPreset?.meaning}
              whatToWatch={activeCpuPreset?.whatToWatch}
              accent="cyan"
              customHint="Editing custom CPU processes for side-by-side comparison. Click Run Comparison when ready."
            />

            {cpuProcesses.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B] p-4 text-center text-xs text-[#A1A1AA]">
                No processes in queue. Click <span className="text-[#FAFAFA] font-medium">Add Process</span> or choose an example above.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27272A] text-[11px] uppercase text-[#A1A1AA]">
                    <tr>
                      <th className="py-2 pr-3">PID</th>
                      <th className="py-2 pr-3">Arrival</th>
                      <th className="py-2 pr-3">Burst</th>
                      <th className="py-2 pr-3">Priority (Low = High)</th>
                      <th className="py-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/50">
                    {cpuProcesses.map((proc, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[#38BDF8] font-semibold">P</span>
                            <NumericInput
                              aria-label={`Compare row ${idx + 1} PID`}
                              value={proc.pid}
                              invalid={!Number.isInteger(proc.pid) || proc.pid < 0}
                              onValueChange={(next) => {
                                setCpuProcesses((prev) =>
                                  prev.map((x, i) => (i === idx ? { ...x, pid: next } : x))
                                );
                                setCpuPresetId(null);
                                setErrors([]);
                                if (cpuResults) setCpuDirty(true);
                              }}
                              className="h-8 w-full max-w-[100px]"
                            />
                          </div>
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumericInput
                            aria-label={`Compare P${Number.isFinite(proc.pid) ? proc.pid : idx + 1} arrival`}
                            value={proc.arrivalTime}
                            invalid={
                              !Number.isInteger(proc.arrivalTime) ||
                              proc.arrivalTime < 0 ||
                              proc.arrivalTime > ENGINE_LIMITS.MAX_ARRIVAL_TIME
                            }
                            onValueChange={(next) => {
                              setCpuProcesses((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, arrivalTime: next } : x))
                              );
                              setCpuPresetId(null);
                              setErrors([]);
                              if (cpuResults) setCpuDirty(true);
                            }}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumericInput
                            aria-label={`Compare P${Number.isFinite(proc.pid) ? proc.pid : idx + 1} burst`}
                            value={proc.burstTime}
                            invalid={
                              !Number.isInteger(proc.burstTime) ||
                              proc.burstTime < 1 ||
                              proc.burstTime > ENGINE_LIMITS.MAX_BURST_TIME
                            }
                            onValueChange={(next) => {
                              setCpuProcesses((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, burstTime: next } : x))
                              );
                              setCpuPresetId(null);
                              setErrors([]);
                              if (cpuResults) setCpuDirty(true);
                            }}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="py-1.5 pr-3">
                          <NumericInput
                            aria-label={`Compare P${Number.isFinite(proc.pid) ? proc.pid : idx + 1} priority`}
                            value={proc.priority}
                            invalid={
                              !Number.isInteger(proc.priority) ||
                              proc.priority < 0 ||
                              proc.priority > ENGINE_LIMITS.MAX_PRIORITY
                            }
                            onValueChange={(next) => {
                              setCpuProcesses((prev) =>
                                prev.map((x, i) => (i === idx ? { ...x, priority: next } : x))
                              );
                              setCpuPresetId(null);
                              setErrors([]);
                              if (cpuResults) setCpuDirty(true);
                            }}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="py-1.5 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setCpuProcesses((prev) => prev.filter((_, i) => i !== idx));
                              setCpuPresetId(null);
                              setErrors([]);
                              if (cpuResults) setCpuDirty(true);
                            }}
                            aria-label={`Remove P${Number.isFinite(proc.pid) ? proc.pid : idx + 1}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {domain === "memory" && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Shared Fixed-Partition Memory Dataset</CardTitle>
              <CardDescription>
                Fed identically to First Fit, Best Fit, and Worst Fit (comma or space separated KB values).
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setMemPartitionsStr(MEMORY_PRESETS[0].partitions.join(", "));
                setMemProcessesStr(MEMORY_PRESETS[0].processes.join(", "));
                setMemPresetId(MEMORY_PRESETS[0].id);
                setMemResults(null);
                setMemDirty(false);
                setErrors([]);
                setBenchmarkProgress([]);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Default
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-0.5">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Examples:
              </span>
              {MEMORY_PRESETS.map((p) => {
                const isSelected = memPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={p.description}
                    onClick={() => {
                      setMemPartitionsStr(p.partitions.join(", "));
                      setMemProcessesStr(p.processes.join(", "));
                      setMemPresetId(p.id);
                      setMemResults(null);
                      setMemDirty(false);
                      setErrors([]);
                      setBenchmarkProgress([]);
                    }}
                    className={cn(
                      "rounded border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#FAFAFA] font-medium"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#A78BFA]/60 hover:text-[#FAFAFA]"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <PresetContextBanner
              label={activeMemPreset?.label ?? null}
              meaning={activeMemPreset?.meaning}
              whatToWatch={activeMemPreset?.whatToWatch}
              accent="violet"
              customHint="Editing custom partition and process sizes (KB). Separate values with commas or spaces, then click Run Comparison."
            />

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="cmp-mem-parts" className="text-[11px] font-semibold uppercase text-[#A1A1AA]">
                    Partition Sizes (KB)
                  </label>
                  <span className="font-mono text-[10px] text-[#A1A1AA]">
                    {parsedMemParts.error
                      ? "Check format"
                      : `${parsedMemParts.values.length} blocks · ${parsedMemParts.values.reduce((a, b) => a + b, 0)} KB`}
                  </span>
                </div>
                <Input
                  id="cmp-mem-parts"
                  value={memPartitionsStr}
                  placeholder="e.g., 100, 500, 200, 300, 600"
                  aria-invalid={Boolean(parsedMemParts.error) || undefined}
                  onChange={(e) => {
                    setMemPartitionsStr(e.target.value);
                    setMemPresetId(null);
                    setErrors([]);
                    if (memResults) setMemDirty(true);
                  }}
                  className={cn(
                    "font-mono",
                    parsedMemParts.error && "border-[#FB7185]/70 focus-visible:border-[#FB7185]"
                  )}
                />
                {parsedMemParts.error && (
                  <p className="text-[11px] text-[#FB7185]">{parsedMemParts.error}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="cmp-mem-procs" className="text-[11px] font-semibold uppercase text-[#A1A1AA]">
                    Process Requests (KB)
                  </label>
                  <span className="font-mono text-[10px] text-[#A1A1AA]">
                    {parsedMemProcs.error
                      ? "Check format"
                      : `${parsedMemProcs.values.length} requests · ${parsedMemProcs.values.reduce((a, b) => a + b, 0)} KB`}
                  </span>
                </div>
                <Input
                  id="cmp-mem-procs"
                  value={memProcessesStr}
                  placeholder="e.g., 212, 417, 112, 426"
                  aria-invalid={Boolean(parsedMemProcs.error) || undefined}
                  onChange={(e) => {
                    setMemProcessesStr(e.target.value);
                    setMemPresetId(null);
                    setErrors([]);
                    if (memResults) setMemDirty(true);
                  }}
                  className={cn(
                    "font-mono",
                    parsedMemProcs.error && "border-[#FB7185]/70 focus-visible:border-[#FB7185]"
                  )}
                />
                {parsedMemProcs.error && (
                  <p className="text-[11px] text-[#FB7185]">{parsedMemProcs.error}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {domain === "paging" && (
        <Card>
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Shared Page Reference Dataset</CardTitle>
              <CardDescription>
                Fed identically to FIFO, LRU, and Optimal replacement engines.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setPagingFrames(PAGING_PRESETS[0].frames);
                setPagingRefStr(PAGING_PRESETS[0].references.join(", "));
                setPagingPresetId(PAGING_PRESETS[0].id);
                setPagingResults(null);
                setPagingDirty(false);
                setErrors([]);
                setBenchmarkProgress([]);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Default
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-0.5">
                <Sparkles className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                Examples:
              </span>
              {PAGING_PRESETS.map((p) => {
                const isSelected = pagingPresetId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    title={p.description}
                    onClick={() => {
                      setPagingFrames(p.frames);
                      setPagingRefStr(p.references.join(", "));
                      setPagingPresetId(p.id);
                      setPagingResults(null);
                      setPagingDirty(false);
                      setErrors([]);
                      setBenchmarkProgress([]);
                    }}
                    className={cn(
                      "rounded border px-2.5 py-1 text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "border-[#34D399] bg-[#34D399]/15 text-[#FAFAFA] font-medium"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#34D399]/60 hover:text-[#FAFAFA]"
                    )}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <PresetContextBanner
              label={activePagingPreset?.label ?? null}
              meaning={activePagingPreset?.meaning}
              whatToWatch={activePagingPreset?.whatToWatch}
              accent="green"
              customHint="Editing custom page references and frame count. Click Run Comparison to benchmark FIFO, LRU, and Optimal."
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="cmp-page-refs" className="text-[11px] font-semibold uppercase text-[#A1A1AA]">
                    Reference String
                  </label>
                  <span className="font-mono text-[10px] text-[#A1A1AA]">
                    {parsedPagingRefs.error
                      ? "Check format"
                      : `${parsedPagingRefs.refs.length} references`}
                  </span>
                </div>
                <Input
                  id="cmp-page-refs"
                  value={pagingRefStr}
                  placeholder="e.g., 7, 0, 1, 2, 0, 3, 0, 4"
                  aria-invalid={Boolean(parsedPagingRefs.error) || undefined}
                  onChange={(e) => {
                    setPagingRefStr(e.target.value);
                    setPagingPresetId(null);
                    setErrors([]);
                    if (pagingResults) setPagingDirty(true);
                  }}
                  className={cn(
                    "font-mono",
                    parsedPagingRefs.error && "border-[#FB7185]/70 focus-visible:border-[#FB7185]"
                  )}
                />
                {parsedPagingRefs.error && (
                  <p className="text-[11px] text-[#FB7185]">{parsedPagingRefs.error}</p>
                )}
              </div>
              <div className="w-32 space-y-1.5">
                <label htmlFor="cmp-page-frames" className="block text-[11px] font-semibold uppercase text-[#A1A1AA]">
                  Frames (1–16)
                </label>
                <NumericInput
                  id="cmp-page-frames"
                  value={pagingFrames}
                  invalid={
                    !Number.isInteger(pagingFrames) ||
                    pagingFrames < 1 ||
                    pagingFrames > ENGINE_LIMITS.MAX_FRAMES
                  }
                  onValueChange={(next) => {
                    setPagingFrames(next);
                    setPagingPresetId(null);
                    setErrors([]);
                    if (pagingResults) setPagingDirty(true);
                  }}
                  placeholder="3"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results Display */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : (
        <>
          {/* Live Animated Benchmark Progress Strip */}
          {benchmarkProgress.length > 0 && (
            <div
              ref={resultsRef}
              className="scroll-mt-20 rounded-lg border border-[#27272A] bg-[#09090B] px-4 py-3 space-y-2.5"
              aria-live="polite"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="uppercase tracking-wider text-[#A1A1AA]">
                  {isRunning ? "Comparing algorithms..." : "Comparison complete"}
                </span>
                <span className="text-[#38BDF8] tabular-nums">
                  {benchmarkProgress.filter((b) => b.state === "done").length}/{benchmarkProgress.length} completed
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {benchmarkProgress.map((item) => (
                  <div
                    key={item.label}
                    className={cn(
                      "flex items-center justify-between rounded-md border px-2.5 py-1.5 text-xs transition-all duration-200",
                      item.state === "done"
                        ? "border-[#34D399]/40 bg-[#34D399]/10 text-[#FAFAFA]"
                        : item.state === "running"
                          ? "border-[#38BDF8] bg-[#38BDF8]/12 text-[#38BDF8]"
                          : "border-[#27272A] bg-[#111114] text-[#A1A1AA]/70"
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                      {item.state === "done" ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
                      ) : item.state === "running" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#38BDF8]" aria-hidden="true" />
                      ) : (
                        <span className="h-2 w-2 rounded-full bg-[#27272A]" aria-hidden="true" />
                      )}
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#A1A1AA] tabular-nums">
                      {item.state === "done" && item.ms !== undefined
                        ? `${item.ms.toFixed(2)} ms`
                        : item.state === "running"
                          ? "running"
                          : "queued"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ready State before user clicks Run Comparison */}
          {!isRunning &&
            ((domain === "cpu" && !cpuResults) ||
              (domain === "memory" && !memResults) ||
              (domain === "paging" && !pagingResults)) && (
              <EmptyResultState
                title={`Ready to compare ${
                  domain === "cpu"
                    ? "CPU scheduling algorithms"
                    : domain === "memory"
                      ? "memory fit strategies"
                      : "page replacement policies"
                }`}
                description="Review or edit the shared dataset above, then click Run Comparison to benchmark all algorithms side by side."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    disabled={wasmStatus !== "ready" || isRunning}
                    onClick={() => void runComparison(domain)}
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Run Comparison
                  </Button>
                }
              />
            )}

          {/* CPU Comparison Results */}
          {domain === "cpu" && cpuResults && cpuLeaders && (
            <div key={`cpu-cmp-${runVersion}`} className="space-y-5">
              {cpuDirty && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
                  <span>Inputs changed since the last run — click Run Comparison to update charts and metrics.</span>
                  <Button type="button" size="sm" variant="primary" onClick={() => void runComparison("cpu")}>
                    Refresh Results
                  </Button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-3 animate-os-row-reveal">
                <MetricCard
                  label="Lowest Avg Waiting"
                  value={cpuLeaders.wt.join(" / ")}
                  sublabel={`${formatNumber(cpuLeaders.minWt)} time units`}
                  tone="cyan"
                />
                <MetricCard
                  label="Lowest Avg Turnaround"
                  value={cpuLeaders.tat.join(" / ")}
                  sublabel={`${formatNumber(cpuLeaders.minTat)} time units`}
                  tone="violet"
                />
                <MetricCard
                  label="Lowest Avg Response"
                  value={cpuLeaders.rt.join(" / ")}
                  sublabel={`${formatNumber(cpuLeaders.minRt)} time units`}
                  tone="green"
                />
              </div>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "70ms" }}>
                <CardHeader>
                  <CardTitle>CPU Scheduling Timing Comparison</CardTitle>
                  <CardDescription>Lower values indicate shorter wait, turnaround, or response delays.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    animationKey={runVersion}
                    data={cpuResults.map((r) => ({
                      name: CPU_ALGO_META[r.algorithm].short,
                      wt: Number(r.summary.avgWaitingTime.toFixed(2)),
                      tat: Number(r.summary.avgTurnaroundTime.toFixed(2)),
                      rt: Number(r.summary.avgResponseTime.toFixed(2)),
                    }))}
                    series={[
                      { key: "wt", label: "Avg Waiting", color: "#38BDF8" },
                      { key: "tat", label: "Avg Turnaround", color: "#A78BFA" },
                      { key: "rt", label: "Avg Response", color: "#34D399" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "140ms" }}>
                <CardHeader>
                  <CardTitle>CPU Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase text-[#A1A1AA]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Avg WT</th>
                          <th className="px-4 py-2.5">Avg TAT</th>
                          <th className="px-4 py-2.5">Avg RT</th>
                          <th className="px-4 py-2.5">CPU Util</th>
                          <th className="px-4 py-2.5">Throughput</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27272A]/60 font-mono-num">
                        {cpuResults.map((r, rowIdx) => {
                          const maxWt = Math.max(0.01, ...cpuResults.map((x) => x.summary.avgWaitingTime));
                          const bestWt = Math.abs(r.summary.avgWaitingTime - cpuLeaders.minWt) < 1e-6;
                          const bestRt = Math.abs(r.summary.avgResponseTime - cpuLeaders.minRt) < 1e-6;
                          return (
                            <tr
                              key={r.algorithm}
                              className="hover:bg-[#18181B]/40 animate-os-row-reveal"
                              style={{ animationDelay: `${rowIdx * 65}ms` }}
                            >
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#FAFAFA]">
                                {CPU_ALGO_META[r.algorithm].label}
                                {r.algorithm === "rr" ? ` (Q=${r.quantum})` : ""}
                              </td>
                              <td className="px-4 py-2.5 min-w-[140px]">
                                <div className="flex items-center gap-1.5">
                                  <span className={bestWt ? "text-[#38BDF8] font-semibold" : "text-[#FAFAFA]"}>
                                    {formatNumber(r.summary.avgWaitingTime)}
                                  </span>
                                  {bestWt && (
                                    <Badge variant="cyan" className="text-[10px]">
                                      <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                                      Min
                                    </Badge>
                                  )}
                                </div>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#38BDF8] animate-os-bar-grow"
                                    style={{
                                      width: `${Math.max(4, (r.summary.avgWaitingTime / maxWt) * 100)}%`,
                                      animationDelay: `${rowIdx * 80}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-[#FAFAFA]">
                                {formatNumber(r.summary.avgTurnaroundTime)}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestRt ? "text-[#34D399] font-semibold" : "text-[#FAFAFA]"}>
                                  {formatNumber(r.summary.avgResponseTime)}
                                </span>
                                {bestRt && (
                                  <Badge variant="green" className="ml-2 text-[10px]">
                                    <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                                    Min
                                  </Badge>
                                )}
                              </td>
                              <td className="px-4 py-2.5 min-w-[110px]">
                                <span className="text-[#FAFAFA]">
                                  {formatPercent(r.summary.cpuUtilization)}
                                </span>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#34D399] animate-os-bar-grow"
                                    style={{
                                      width: `${r.summary.cpuUtilization}%`,
                                      animationDelay: `${rowIdx * 80 + 60}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-2.5 text-[#A1A1AA]">
                                {r.summary.throughput.toFixed(4)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <TradeoffCard
                title="CPU Scheduling Trade-Off Analysis"
                body={`No single scheduler is universally optimal: on this dataset, ${cpuLeaders.wt.join("/")} achieved the lowest average waiting time (${formatNumber(cpuLeaders.minWt)}) and ${cpuLeaders.rt.join("/")} achieved the lowest average response time (${formatNumber(cpuLeaders.minRt)}). Non-preemptive SJF favors short jobs when bursts are known, Priority enforces urgency classes (risking low-priority starvation), and Round Robin shares time slices fairly to prevent long bursts from blocking short ones.`}
              />
            </div>
          )}

          {/* Memory Comparison Results */}
          {domain === "memory" && memResults && memLeaders && (
            <div key={`mem-cmp-${runVersion}`} className="space-y-5">
              {memDirty && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
                  <span>Inputs changed since the last run — click Run Comparison to update charts and metrics.</span>
                  <Button type="button" size="sm" variant="primary" onClick={() => void runComparison("memory")}>
                    Refresh Results
                  </Button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-3 animate-os-row-reveal">
                <MetricCard
                  label="Most Processes Placed"
                  value={memLeaders.alloc.join(" / ")}
                  sublabel={`${memLeaders.maxAlloc} of ${memResults[0]?.processes.length ?? 0} processes`}
                  tone="green"
                />
                <MetricCard
                  label="Lowest Internal Frag"
                  value={memLeaders.frag.join(" / ")}
                  sublabel={`${memLeaders.minFrag} KB wasted`}
                  tone="amber"
                />
                <MetricCard
                  label="Highest Utilization"
                  value={memLeaders.util.join(" / ")}
                  sublabel={formatPercent(memLeaders.maxUtil)}
                  tone="violet"
                />
              </div>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "70ms" }}>
                <CardHeader>
                  <CardTitle>Memory Allocation Comparison (KB)</CardTitle>
                  <CardDescription>Used process memory vs. internal fragmentation across fixed partitions.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    animationKey={runVersion}
                    data={memResults.map((r) => ({
                      name: MEMORY_ALGO_META[r.algorithm].label,
                      used: r.summary.totalUsedMemory,
                      frag: r.summary.totalInternalFragmentation,
                    }))}
                    series={[
                      { key: "used", label: "Active Used Memory (KB)", color: "#34D399" },
                      { key: "frag", label: "Internal Fragmentation (KB)", color: "#FBBF24" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "140ms" }}>
                <CardHeader>
                  <CardTitle>Memory Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase text-[#A1A1AA]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Allocated</th>
                          <th className="px-4 py-2.5">Unallocated</th>
                          <th className="px-4 py-2.5">Internal Frag (KB)</th>
                          <th className="px-4 py-2.5">Utilization</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27272A]/60 font-mono-num">
                        {memResults.map((r, rowIdx) => {
                          const maxFrag = Math.max(1, ...memResults.map((x) => x.summary.totalInternalFragmentation));
                          const bestAlloc = r.summary.allocatedCount === memLeaders.maxAlloc;
                          const bestFrag = r.summary.totalInternalFragmentation === memLeaders.minFrag;
                          return (
                            <tr
                              key={r.algorithm}
                              className="hover:bg-[#18181B]/40 animate-os-row-reveal"
                              style={{ animationDelay: `${rowIdx * 65}ms` }}
                            >
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#FAFAFA]">
                                {MEMORY_ALGO_META[r.algorithm].label}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestAlloc ? "text-[#34D399] font-semibold" : "text-[#FAFAFA]"}>
                                  {r.summary.allocatedCount}
                                </span>
                                {bestAlloc && <Badge variant="green" className="ml-2 text-[10px]">Max</Badge>}
                              </td>
                              <td className="px-4 py-2.5 text-[#FB7185]">{r.summary.unallocatedCount}</td>
                              <td className="px-4 py-2.5 min-w-[140px]">
                                <div className="flex items-center gap-1.5">
                                  <span className={bestFrag ? "text-[#FBBF24] font-semibold" : "text-[#FAFAFA]"}>
                                    {r.summary.totalInternalFragmentation} KB
                                  </span>
                                  {bestFrag && <Badge variant="amber" className="text-[10px]">Min</Badge>}
                                </div>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#FBBF24] animate-os-bar-grow"
                                    style={{
                                      width: `${Math.max(4, (r.summary.totalInternalFragmentation / maxFrag) * 100)}%`,
                                      animationDelay: `${rowIdx * 80}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-2.5 min-w-[120px]">
                                <span className="text-[#38BDF8]">
                                  {formatPercent(r.summary.memoryUtilization)}
                                </span>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#A78BFA] animate-os-bar-grow"
                                    style={{
                                      width: `${r.summary.memoryUtilization}%`,
                                      animationDelay: `${rowIdx * 80 + 60}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <TradeoffCard
                title="Fixed-Partition Allocation Trade-Off Analysis"
                body={`First Fit minimizes scan time by taking the earliest valid partition, whereas Best Fit scans all blocks to preserve large partitions and reduce internal fragmentation (${memLeaders.frag.join("/")} had the lowest waste at ${memLeaders.minFrag} KB). Worst Fit intentionally targets the largest free block, which under non-splitting fixed partitions produces higher internal fragmentation.`}
              />
            </div>
          )}

          {/* Paging Comparison Results */}
          {domain === "paging" && pagingResults && pagingLeaders && (
            <div key={`page-cmp-${runVersion}`} className="space-y-5">
              {pagingDirty && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
                  <span>Inputs changed since the last run — click Run Comparison to update charts and metrics.</span>
                  <Button type="button" size="sm" variant="primary" onClick={() => void runComparison("paging")}>
                    Refresh Results
                  </Button>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-3 animate-os-row-reveal">
                <MetricCard
                  label="Fewest Page Faults"
                  value={pagingLeaders.faults.join(" / ")}
                  sublabel={`${pagingLeaders.minFaults} faults`}
                  tone="green"
                />
                <MetricCard
                  label="Most Page Hits"
                  value={pagingLeaders.faults.join(" / ")}
                  sublabel={`${pagingLeaders.maxHits} hits`}
                  tone="cyan"
                />
                <MetricCard
                  label="Physical Frame Pool"
                  value={`${pagingResults[0]?.numFrames ?? 0} Frames`}
                  sublabel={`${pagingResults[0]?.summary.totalReferences ?? 0} references`}
                  tone="blue"
                />
              </div>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "70ms" }}>
                <CardHeader>
                  <CardTitle>Page Hits vs. Page Faults</CardTitle>
                  <CardDescription>Identical reference string across FIFO, LRU, and Optimal.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    animationKey={runVersion}
                    data={pagingResults.map((r) => ({
                      name: PAGING_ALGO_META[r.algorithm].label,
                      hits: r.summary.pageHits,
                      faults: r.summary.pageFaults,
                    }))}
                    series={[
                      { key: "hits", label: "Page Hits", color: "#34D399" },
                      { key: "faults", label: "Page Faults", color: "#FB7185" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card className="animate-os-row-reveal" style={{ animationDelay: "140ms" }}>
                <CardHeader>
                  <CardTitle>Page Replacement Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase text-[#A1A1AA]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Page Faults</th>
                          <th className="px-4 py-2.5">Page Hits</th>
                          <th className="px-4 py-2.5">Hit Ratio</th>
                          <th className="px-4 py-2.5">Fault Ratio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27272A]/60 font-mono-num">
                        {pagingResults.map((r, rowIdx) => {
                          const bestFaults = r.summary.pageFaults === pagingLeaders.minFaults;
                          return (
                            <tr
                              key={r.algorithm}
                              className="hover:bg-[#18181B]/40 animate-os-row-reveal"
                              style={{ animationDelay: `${rowIdx * 65}ms` }}
                            >
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#FAFAFA]">
                                {PAGING_ALGO_META[r.algorithm].label}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestFaults ? "text-[#34D399] font-semibold" : "text-[#FB7185]"}>
                                  {r.summary.pageFaults}
                                </span>
                                {bestFaults && <Badge variant="green" className="ml-2 text-[10px]">Min</Badge>}
                              </td>
                              <td className="px-4 py-2.5 text-[#34D399]">{r.summary.pageHits}</td>
                              <td className="px-4 py-2.5 min-w-[120px]">
                                <span className="text-[#38BDF8]">
                                  {formatPercent(r.summary.hitRatio * 100)}
                                </span>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#34D399] animate-os-bar-grow"
                                    style={{
                                      width: `${r.summary.hitRatio * 100}%`,
                                      animationDelay: `${rowIdx * 80}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                              <td className="px-4 py-2.5 min-w-[120px]">
                                <span className="text-[#FBBF24]">
                                  {formatPercent(r.summary.faultRatio * 100)}
                                </span>
                                <div className="mt-1 h-1 w-full rounded-full bg-[#18181B] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#FB7185] animate-os-bar-grow"
                                    style={{
                                      width: `${r.summary.faultRatio * 100}%`,
                                      animationDelay: `${rowIdx * 80 + 60}ms`,
                                    }}
                                  />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <TradeoffCard
                title="Page Replacement Trade-Off Analysis"
                body={`Optimal establishes the theoretical fault lower bound (${pagingLeaders.minFaults} faults here) using future knowledge unavailable to real OS kernels. LRU approximates Optimal by exploiting temporal locality without Belady's Anomaly, while FIFO trades away recency awareness for minimal O(1) bookkeeping overhead.`}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

function TradeoffCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-[#A78BFA]/30 bg-[#A78BFA]/8 p-4 text-xs leading-relaxed text-[#FAFAFA]/90">
      <Scale className="h-4 w-4 shrink-0 text-[#A78BFA] mt-0.5" aria-hidden="true" />
      <div>
        <div className="font-semibold text-[#A78BFA] mb-1">{title}</div>
        <p className="text-[#A1A1AA]">{body}</p>
      </div>
    </div>
  );
}
