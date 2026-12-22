"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Cpu,
  Layers,
  MemoryStick,
  Play,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";
import {
  runCpuSimulation,
  runMemorySimulation,
  runPagingSimulation,
} from "@/services/wasm/wasm-service";
import {
  parseReferenceString,
  validateCpuInputs,
  validateMemoryInputs,
  validatePagingInputs,
} from "@/lib/validators";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useLocalHistory } from "@/hooks/use-local-history";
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
import { ErrorBanner, LoadingPanel } from "@/components/common/state-banners";
import { ComparisonBarChart } from "@/components/visualizations/comparison-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type ComparisonDomain = "cpu" | "memory" | "paging";

export function ComparisonLab() {
  const searchParams = useSearchParams();
  const domainParam = searchParams?.get("domain") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();
  const { addEntry } = useLocalHistory();

  const [domain, setDomain] = useState<ComparisonDomain>("cpu");
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  // Shared CPU state
  const [cpuProcesses, setCpuProcesses] = useState<CpuProcessInput[]>(CPU_PRESETS[1].processes);
  const [cpuQuantum, setCpuQuantum] = useState<number>(2);
  const [cpuResults, setCpuResults] = useState<CpuSimulationResult[] | null>(null);

  // Shared Memory state
  const [memPartitions, setMemPartitions] = useState<number[]>(MEMORY_PRESETS[0].partitions);
  const [memProcesses, setMemProcesses] = useState<number[]>(MEMORY_PRESETS[0].processes);
  const [memResults, setMemResults] = useState<MemorySimulationResult[] | null>(null);

  // Shared Paging state
  const [pagingFrames, setPagingFrames] = useState<number>(PAGING_PRESETS[0].frames);
  const [pagingRefStr, setPagingRefStr] = useState<string>(PAGING_PRESETS[0].references.join(", "));
  const [pagingResults, setPagingResults] = useState<PagingSimulationResult[] | null>(null);

  const runComparison = useCallback(
    async (targetDomain: ComparisonDomain, saveHistory = true) => {
      setErrors([]);
      setIsRunning(true);
      try {
        if (targetDomain === "cpu") {
          const val = validateCpuInputs(cpuProcesses, "rr", cpuQuantum);
          if (!val.valid) {
            setErrors(val.errors);
            setCpuResults(null);
            return;
          }
          const algos: CpuAlgorithmId[] = ["fcfs", "sjf", "priority", "rr"];
          const all: CpuSimulationResult[] = [];
          let totalMs = 0;
          for (const algo of algos) {
            const r = await runCpuSimulation(algo, cpuProcesses, cpuQuantum);
            all.push(r);
            totalMs += r.executionMs;
          }
          setCpuResults(all);
          recordExecution(totalMs);
          if (saveHistory) {
            addEntry({
              module: "comparison",
              algorithmLabel: "COMPARE · CPU",
              summaryText: `4 algorithms · ${cpuProcesses.length} processes (Q=${cpuQuantum})`,
              href: "/comparison/?domain=cpu",
            });
          }
        } else if (targetDomain === "memory") {
          const val = validateMemoryInputs(memPartitions, memProcesses);
          if (!val.valid) {
            setErrors(val.errors);
            setMemResults(null);
            return;
          }
          const algos: MemoryAlgorithmId[] = ["first_fit", "best_fit", "worst_fit"];
          const all: MemorySimulationResult[] = [];
          let totalMs = 0;
          for (const algo of algos) {
            const r = await runMemorySimulation(algo, memPartitions, memProcesses);
            all.push(r);
            totalMs += r.executionMs;
          }
          setMemResults(all);
          recordExecution(totalMs);
          if (saveHistory) {
            addEntry({
              module: "comparison",
              algorithmLabel: "COMPARE · MEM",
              summaryText: `3 fit strategies · ${memPartitions.length} blocks vs ${memProcesses.length} procs`,
              href: "/comparison/?domain=memory",
            });
          }
        } else {
          const parsed = parseReferenceString(pagingRefStr);
          if (parsed.error) {
            setErrors([parsed.error]);
            setPagingResults(null);
            return;
          }
          const val = validatePagingInputs(parsed.refs, pagingFrames);
          if (!val.valid) {
            setErrors(val.errors);
            setPagingResults(null);
            return;
          }
          const algos: PagingAlgorithmId[] = ["fifo", "lru", "optimal"];
          const all: PagingSimulationResult[] = [];
          let totalMs = 0;
          for (const algo of algos) {
            const r = await runPagingSimulation(algo, pagingFrames, parsed.refs);
            all.push(r);
            totalMs += r.executionMs;
          }
          setPagingResults(all);
          recordExecution(totalMs);
          if (saveHistory) {
            addEntry({
              module: "comparison",
              algorithmLabel: "COMPARE · PAGE",
              summaryText: `FIFO/LRU/OPT · ${parsed.refs.length} refs · ${pagingFrames} frames`,
              href: "/comparison/?domain=paging",
            });
          }
        }
      } catch (err) {
        setErrors([err instanceof Error ? err.message : "Failed to run comparison in C11 WASM."]);
      } finally {
        setIsRunning(false);
      }
    },
    [cpuProcesses, cpuQuantum, memPartitions, memProcesses, pagingFrames, pagingRefStr, recordExecution, addEntry]
  );

  // Respect ?domain= deep link and auto-run on initial WASM readiness
  useEffect(() => {
    if (domainParam === "cpu" || domainParam === "memory" || domainParam === "paging") {
      setDomain(domainParam);
    }
  }, [domainParam]);

  useEffect(() => {
    if (wasmStatus !== "ready") return;
    if (domain === "cpu" && !cpuResults) void runComparison("cpu", false);
    if (domain === "memory" && !memResults) void runComparison("memory", false);
    if (domain === "paging" && !pagingResults) void runComparison("paging", false);
  }, [wasmStatus, domain, cpuResults, memResults, pagingResults, runComparison]);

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
        eyebrow="Cross-Algorithm Benchmark"
        title="Algorithm Performance Comparison Lab"
        description="Execute every algorithm in a domain against the exact same dataset through the C11 WebAssembly engine. Inspect metric-specific leaders and engineering trade-offs."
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
          title="WebAssembly Engine Initialization Failed"
          messages={[wasmError ?? "Unable to load /wasm/os_engine.wasm."]}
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
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#EAF0F8]"
                    : "border-[#27364D] bg-[#111A2E] text-[#9AAAC0] hover:border-[#374C6B] hover:text-[#EAF0F8]"
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-[#A78BFA]" : "text-[#9AAAC0]")} aria-hidden="true" />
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
          <Play className="h-4 w-4" aria-hidden="true" />
          Run Identical-Dataset Benchmark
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
                Fed identically to FCFS, SJF, Priority (1 = high), and Round Robin (Q={cpuQuantum}).
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label htmlFor="cmp-rr-q" className="text-xs text-[#9AAAC0]">
                  RR Quantum:
                </label>
                <Input
                  id="cmp-rr-q"
                  type="number"
                  min={1}
                  max={1000}
                  value={cpuQuantum}
                  onChange={(e) => setCpuQuantum(Number(e.target.value))}
                  className="h-8 w-20 font-mono-num"
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const nextPid = cpuProcesses.length ? Math.max(...cpuProcesses.map((p) => p.pid)) + 1 : 1;
                  setCpuProcesses((prev) => [...prev, { pid: nextPid, arrivalTime: prev.length, burstTime: 3, priority: 2 }]);
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              {CPU_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setCpuProcesses(p.processes.map((x) => ({ ...x })));
                    setCpuQuantum(p.quantum);
                  }}
                  className="rounded border border-[#27364D] bg-[#0B1020] px-2.5 py-1 text-xs text-[#9AAAC0] hover:border-[#A78BFA]/60 hover:text-[#EAF0F8] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#27364D] text-[11px] uppercase text-[#9AAAC0]">
                  <tr>
                    <th className="py-2 pr-3">PID</th>
                    <th className="py-2 pr-3">Arrival</th>
                    <th className="py-2 pr-3">Burst</th>
                    <th className="py-2 pr-3">Priority</th>
                    <th className="py-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27364D]/50">
                  {cpuProcesses.map((proc, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 pr-3 font-mono text-[#55D6E8]">P{proc.pid}</td>
                      <td className="py-1.5 pr-3">
                        <Input
                          aria-label={`Compare P${proc.pid} arrival`}
                          type="number"
                          min={0}
                          value={proc.arrivalTime}
                          onChange={(e) =>
                            setCpuProcesses((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, arrivalTime: Number(e.target.value) } : x))
                            )
                          }
                          className="h-7 w-24 font-mono-num"
                        />
                      </td>
                      <td className="py-1.5 pr-3">
                        <Input
                          aria-label={`Compare P${proc.pid} burst`}
                          type="number"
                          min={1}
                          value={proc.burstTime}
                          onChange={(e) =>
                            setCpuProcesses((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, burstTime: Number(e.target.value) } : x))
                            )
                          }
                          className="h-7 w-24 font-mono-num"
                        />
                      </td>
                      <td className="py-1.5 pr-3">
                        <Input
                          aria-label={`Compare P${proc.pid} priority`}
                          type="number"
                          min={0}
                          value={proc.priority}
                          onChange={(e) =>
                            setCpuProcesses((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, priority: Number(e.target.value) } : x))
                            )
                          }
                          className="h-7 w-24 font-mono-num"
                        />
                      </td>
                      <td className="py-1.5 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setCpuProcesses((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Remove P${proc.pid}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {domain === "memory" && (
        <Card>
          <CardHeader>
            <CardTitle>Shared Fixed-Partition Memory Dataset</CardTitle>
            <CardDescription>
              Fed identically to First Fit, Best Fit, and Worst Fit (comma-separated KB values).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              {MEMORY_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setMemPartitions([...p.partitions]);
                    setMemProcesses([...p.processes]);
                  }}
                  className="rounded border border-[#27364D] bg-[#0B1020] px-2.5 py-1 text-xs text-[#9AAAC0] hover:border-[#A78BFA]/60 hover:text-[#EAF0F8] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="cmp-mem-parts" className="text-[11px] font-semibold uppercase text-[#9AAAC0]">
                  Partition Sizes (KB)
                </label>
                <Input
                  id="cmp-mem-parts"
                  value={memPartitions.join(", ")}
                  onChange={(e) => {
                    const nums = e.target.value
                      .split(/[\s,]+/)
                      .filter(Boolean)
                      .map(Number)
                      .filter((n) => !Number.isNaN(n));
                    setMemPartitions(nums);
                  }}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="cmp-mem-procs" className="text-[11px] font-semibold uppercase text-[#9AAAC0]">
                  Process Requests (KB)
                </label>
                <Input
                  id="cmp-mem-procs"
                  value={memProcesses.join(", ")}
                  onChange={(e) => {
                    const nums = e.target.value
                      .split(/[\s,]+/)
                      .filter(Boolean)
                      .map(Number)
                      .filter((n) => !Number.isNaN(n));
                    setMemProcesses(nums);
                  }}
                  className="font-mono"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {domain === "paging" && (
        <Card>
          <CardHeader>
            <CardTitle>Shared Page Reference Dataset</CardTitle>
            <CardDescription>
              Fed identically to FIFO, LRU, and Optimal replacement engines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#4ADEB3]" aria-hidden="true" />
              {PAGING_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPagingFrames(p.frames);
                    setPagingRefStr(p.references.join(", "));
                  }}
                  className="rounded border border-[#27364D] bg-[#0B1020] px-2.5 py-1 text-xs text-[#9AAAC0] hover:border-[#4ADEB3]/60 hover:text-[#EAF0F8] cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex-1 space-y-1">
                <label htmlFor="cmp-page-refs" className="text-[11px] font-semibold uppercase text-[#9AAAC0]">
                  Reference String
                </label>
                <Input
                  id="cmp-page-refs"
                  value={pagingRefStr}
                  onChange={(e) => setPagingRefStr(e.target.value)}
                  className="font-mono"
                />
              </div>
              <div className="w-32 space-y-1">
                <label htmlFor="cmp-page-frames" className="text-[11px] font-semibold uppercase text-[#9AAAC0]">
                  Frames
                </label>
                <Input
                  id="cmp-page-frames"
                  type="number"
                  min={1}
                  max={16}
                  value={pagingFrames}
                  onChange={(e) => setPagingFrames(Number(e.target.value))}
                  className="font-mono-num"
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
          {/* CPU Comparison Results */}
          {domain === "cpu" && cpuResults && cpuLeaders && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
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

              <Card>
                <CardHeader>
                  <CardTitle>CPU Scheduling Timing Comparison</CardTitle>
                  <CardDescription>Lower values indicate shorter wait, turnaround, or response delays.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    data={cpuResults.map((r) => ({
                      name: CPU_ALGO_META[r.algorithm].short,
                      wt: Number(r.summary.avgWaitingTime.toFixed(2)),
                      tat: Number(r.summary.avgTurnaroundTime.toFixed(2)),
                      rt: Number(r.summary.avgResponseTime.toFixed(2)),
                    }))}
                    series={[
                      { key: "wt", label: "Avg Waiting", color: "#55D6E8" },
                      { key: "tat", label: "Avg Turnaround", color: "#A78BFA" },
                      { key: "rt", label: "Avg Response", color: "#4ADEB3" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>CPU Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase text-[#9AAAC0]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Avg WT</th>
                          <th className="px-4 py-2.5">Avg TAT</th>
                          <th className="px-4 py-2.5">Avg RT</th>
                          <th className="px-4 py-2.5">CPU Util</th>
                          <th className="px-4 py-2.5">Throughput</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27364D]/60 font-mono-num">
                        {cpuResults.map((r) => {
                          const bestWt = Math.abs(r.summary.avgWaitingTime - cpuLeaders.minWt) < 1e-6;
                          const bestRt = Math.abs(r.summary.avgResponseTime - cpuLeaders.minRt) < 1e-6;
                          return (
                            <tr key={r.algorithm} className="hover:bg-[#17243A]/40">
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#EAF0F8]">
                                {CPU_ALGO_META[r.algorithm].label}
                                {r.algorithm === "rr" ? ` (Q=${r.quantum})` : ""}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestWt ? "text-[#55D6E8] font-semibold" : "text-[#EAF0F8]"}>
                                  {formatNumber(r.summary.avgWaitingTime)}
                                </span>
                                {bestWt && (
                                  <Badge variant="cyan" className="ml-2 text-[10px]">
                                    <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                                    Min
                                  </Badge>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-[#EAF0F8]">
                                {formatNumber(r.summary.avgTurnaroundTime)}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestRt ? "text-[#4ADEB3] font-semibold" : "text-[#EAF0F8]"}>
                                  {formatNumber(r.summary.avgResponseTime)}
                                </span>
                                {bestRt && (
                                  <Badge variant="green" className="ml-2 text-[10px]">
                                    <Trophy className="h-2.5 w-2.5" aria-hidden="true" />
                                    Min
                                  </Badge>
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-[#EAF0F8]">
                                {formatPercent(r.summary.cpuUtilization)}
                              </td>
                              <td className="px-4 py-2.5 text-[#9AAAC0]">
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
                body={`No single scheduler is universally optimal: SJF optimizes average waiting time (${formatNumber(cpuLeaders.minWt)}) when burst lengths are known, but risks starving long jobs. Round Robin prioritizes interactive responsiveness (${cpuLeaders.rt.join("/")} led response time at ${formatNumber(cpuLeaders.minRt)}), while Priority respects urgency classes at the cost of potential low-priority starvation.`}
              />
            </div>
          )}

          {/* Memory Comparison Results */}
          {domain === "memory" && memResults && memLeaders && (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <MetricCard
                  label="Most Processes Placed"
                  value={memLeaders.alloc.join(" / ")}
                  sublabel={`${memLeaders.maxAlloc} of ${memProcesses.length} processes`}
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

              <Card>
                <CardHeader>
                  <CardTitle>Memory Allocation Comparison (KB)</CardTitle>
                  <CardDescription>Used process memory vs. internal fragmentation across fixed partitions.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    data={memResults.map((r) => ({
                      name: MEMORY_ALGO_META[r.algorithm].label,
                      used: r.summary.totalUsedMemory,
                      frag: r.summary.totalInternalFragmentation,
                    }))}
                    series={[
                      { key: "used", label: "Active Used Memory (KB)", color: "#4ADEB3" },
                      { key: "frag", label: "Internal Fragmentation (KB)", color: "#FBBF63" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Memory Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase text-[#9AAAC0]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Allocated</th>
                          <th className="px-4 py-2.5">Unallocated</th>
                          <th className="px-4 py-2.5">Internal Frag (KB)</th>
                          <th className="px-4 py-2.5">Utilization</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27364D]/60 font-mono-num">
                        {memResults.map((r) => {
                          const bestAlloc = r.summary.allocatedCount === memLeaders.maxAlloc;
                          const bestFrag = r.summary.totalInternalFragmentation === memLeaders.minFrag;
                          return (
                            <tr key={r.algorithm} className="hover:bg-[#17243A]/40">
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#EAF0F8]">
                                {MEMORY_ALGO_META[r.algorithm].label}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestAlloc ? "text-[#4ADEB3] font-semibold" : "text-[#EAF0F8]"}>
                                  {r.summary.allocatedCount}
                                </span>
                                {bestAlloc && <Badge variant="green" className="ml-2 text-[10px]">Max</Badge>}
                              </td>
                              <td className="px-4 py-2.5 text-[#FB7185]">{r.summary.unallocatedCount}</td>
                              <td className="px-4 py-2.5">
                                <span className={bestFrag ? "text-[#FBBF63] font-semibold" : "text-[#EAF0F8]"}>
                                  {r.summary.totalInternalFragmentation} KB
                                </span>
                                {bestFrag && <Badge variant="amber" className="ml-2 text-[10px]">Min</Badge>}
                              </td>
                              <td className="px-4 py-2.5 text-[#55D6E8]">
                                {formatPercent(r.summary.memoryUtilization)}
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
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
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
                  value={`${pagingFrames} Frames`}
                  sublabel={`${pagingResults[0]?.summary.totalReferences ?? 0} references`}
                  tone="blue"
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Page Hits vs. Page Faults</CardTitle>
                  <CardDescription>Identical reference string across FIFO, LRU, and Optimal.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ComparisonBarChart
                    data={pagingResults.map((r) => ({
                      name: PAGING_ALGO_META[r.algorithm].label,
                      hits: r.summary.pageHits,
                      faults: r.summary.pageFaults,
                    }))}
                    series={[
                      { key: "hits", label: "Page Hits", color: "#4ADEB3" },
                      { key: "faults", label: "Page Faults", color: "#FB7185" },
                    ]}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Page Replacement Metrics Comparison Table</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase text-[#9AAAC0]">
                        <tr>
                          <th className="px-4 py-2.5">Algorithm</th>
                          <th className="px-4 py-2.5">Page Faults</th>
                          <th className="px-4 py-2.5">Page Hits</th>
                          <th className="px-4 py-2.5">Hit Ratio</th>
                          <th className="px-4 py-2.5">Fault Ratio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#27364D]/60 font-mono-num">
                        {pagingResults.map((r) => {
                          const bestFaults = r.summary.pageFaults === pagingLeaders.minFaults;
                          return (
                            <tr key={r.algorithm} className="hover:bg-[#17243A]/40">
                              <td className="px-4 py-2.5 font-sans font-semibold text-[#EAF0F8]">
                                {PAGING_ALGO_META[r.algorithm].label}
                              </td>
                              <td className="px-4 py-2.5">
                                <span className={bestFaults ? "text-[#4ADEB3] font-semibold" : "text-[#FB7185]"}>
                                  {r.summary.pageFaults}
                                </span>
                                {bestFaults && <Badge variant="green" className="ml-2 text-[10px]">Min</Badge>}
                              </td>
                              <td className="px-4 py-2.5 text-[#4ADEB3]">{r.summary.pageHits}</td>
                              <td className="px-4 py-2.5 text-[#55D6E8]">
                                {formatPercent(r.summary.hitRatio * 100)}
                              </td>
                              <td className="px-4 py-2.5 text-[#FBBF63]">
                                {formatPercent(r.summary.faultRatio * 100)}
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
    <div className="flex items-start gap-3 rounded-lg border border-[#A78BFA]/30 bg-[#A78BFA]/8 p-4 text-xs leading-relaxed text-[#EAF0F8]/90">
      <Scale className="h-4 w-4 shrink-0 text-[#A78BFA] mt-0.5" aria-hidden="true" />
      <div>
        <div className="font-semibold text-[#A78BFA] mb-1">{title}</div>
        <p className="text-[#9AAAC0]">{body}</p>
      </div>
    </div>
  );
}
