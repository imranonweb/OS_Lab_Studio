"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Play,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Info,
} from "lucide-react";
import { runCpuSimulation } from "@/services/wasm/wasm-service";
import { validateCpuInputs } from "@/lib/validators";
import { buildCpuCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useLocalHistory } from "@/hooks/use-local-history";
import { formatNumber, formatPercent, cn } from "@/lib/utils";
import type {
  CpuAlgorithmId,
  CpuProcessInput,
  CpuSimulationResult,
} from "@/types/simulation";
import {
  CPU_ALGO_GUIDES,
  CPU_ALGO_META,
  CPU_PRESETS,
} from "@/modules/cpu/data/cpu-examples";
import { PageHeader } from "@/components/common/page-header";
import { MetricCard } from "@/components/common/metric-card";
import { AlgorithmInfoCard } from "@/components/common/algorithm-info";
import { ExportButtons } from "@/components/common/export-buttons";
import {
  EmptyResultState,
  ErrorBanner,
  LoadingPanel,
} from "@/components/common/state-banners";
import { GanttChart } from "@/components/visualizations/gantt-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: CpuAlgorithmId[] = ["fcfs", "sjf", "priority", "rr"];

export function CpuSimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();
  const { addEntry } = useLocalHistory();

  const [algorithm, setAlgorithm] = useState<CpuAlgorithmId>("fcfs");
  const [quantum, setQuantum] = useState<number>(2);
  const [processes, setProcesses] = useState<CpuProcessInput[]>(CPU_PRESETS[0].processes);
  const [result, setResult] = useState<CpuSimulationResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [activePid, setActivePid] = useState<number | null>(null);

  const executeSimulation = useCallback(
    async (
      algo: CpuAlgorithmId,
      procs: CpuProcessInput[],
      q: number,
      saveHistory = true,
      autoPlay = true
    ) => {
      const validation = validateCpuInputs(procs, algo, q);
      if (!validation.valid) {
        setErrors(validation.errors);
        setResult(null);
        return;
      }

      setErrors([]);
      setIsRunning(true);
      try {
        const simResult = await runCpuSimulation(algo, procs, q);
        setResult(simResult);
        if (autoPlay) {
          setRunToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
        if (saveHistory) {
          addEntry({
            module: "cpu",
            algorithmLabel: `CPU · ${CPU_ALGO_META[algo].short}`,
            summaryText: `Avg WT ${simResult.summary.avgWaitingTime.toFixed(2)} · Util ${simResult.summary.cpuUtilization.toFixed(0)}%`,
            href: "/cpu/",
          });
        }
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C CPU simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution, addEntry]
  );

  // Handle optional ?preset= deep link and auto-run once WASM is ready
  useEffect(() => {
    if (wasmStatus !== "ready") return;
    const matched = presetParam
      ? CPU_PRESETS.find((p) => p.id === presetParam)
      : undefined;

    if (matched) {
      const nextAlgo = matched.recommendedAlgo ?? algorithm;
      setProcesses(matched.processes);
      setQuantum(matched.quantum);
      setAlgorithm(nextAlgo);
      void executeSimulation(nextAlgo, matched.processes, matched.quantum, false);
    } else if (!result) {
      void executeSimulation(algorithm, processes, quantum, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wasmStatus, presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = CPU_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextAlgo = preset.recommendedAlgo ?? algorithm;
    setProcesses(preset.processes.map((p) => ({ ...p })));
    setQuantum(preset.quantum);
    setAlgorithm(nextAlgo);
    if (wasmStatus === "ready") {
      void executeSimulation(nextAlgo, preset.processes, preset.quantum);
    }
  };

  const handleAddProcess = () => {
    const nextPid =
      processes.length > 0 ? Math.max(...processes.map((p) => p.pid)) + 1 : 1;
    const lastArrival =
      processes.length > 0 ? processes[processes.length - 1].arrivalTime : 0;
    setProcesses((prev) => [
      ...prev,
      { pid: nextPid, arrivalTime: lastArrival + 1, burstTime: 3, priority: 2 },
    ]);
  };

  const handleUpdateField = (
    idx: number,
    field: keyof CpuProcessInput,
    rawVal: string
  ) => {
    const parsed = rawVal === "" ? 0 : Number(rawVal);
    setProcesses((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: Number.isNaN(parsed) ? 0 : parsed } : p))
    );
  };

  const handleRemoveProcess = (idx: number) => {
    setProcesses((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleClear = () => {
    setProcesses([]);
    setResult(null);
    setErrors([]);
  };

  const insightText = useMemo(() => {
    if (!result) return null;
    const idleTime = result.summary.makespan - result.summary.totalBusyTime;
    const idleNote =
      idleTime > 0
        ? `The CPU was idle for ${idleTime} time unit${idleTime === 1 ? "" : "s"} (${(100 - result.summary.cpuUtilization).toFixed(1)}% of makespan).`
        : "The CPU achieved 100% utilization with zero idle gaps across the schedule.";

    if (result.algorithm === "rr") {
      const execSegments = result.segments.filter((s) => !s.isIdle).length;
      return `Round Robin (Q=${result.quantum}) executed ${execSegments} time-slice dispatches, achieving an average response time of ${formatNumber(result.summary.avgResponseTime)} units. ${idleNote}`;
    }
    return `${CPU_ALGO_META[result.algorithm].label} completed ${result.processes.length} processes over makespan ${result.summary.makespan} with average waiting time ${formatNumber(result.summary.avgWaitingTime)} and turnaround ${formatNumber(result.summary.avgTurnaroundTime)}. ${idleNote}`;
  }, [result]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 01 · CPU Scheduling"
        title="CPU Scheduling Visualizer"
        description="Simulate FCFS, Non-preemptive SJF, Non-preemptive Priority (smaller number = higher priority), and Preemptive Round Robin directly in C11 WebAssembly."
        actions={
          <ExportButtons
            baseFilename={`os-lab-cpu-${algorithm}`}
            getCsv={() => (result ? buildCpuCsv(result) : "")}
            getJson={() => result}
            disabled={!result}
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

      {/* Algorithm Selector & Presets Bar */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Algorithm Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
                Scheduling Algorithm
              </label>
              <div
                role="radiogroup"
                aria-label="CPU scheduling algorithm"
                className="flex flex-wrap gap-1.5"
              >
                {ALGO_LIST.map((algoId) => {
                  const meta = CPU_ALGO_META[algoId];
                  const selected = algorithm === algoId;
                  return (
                    <button
                      key={algoId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setAlgorithm(algoId);
                        if (wasmStatus === "ready" && processes.length > 0) {
                          void executeSimulation(algoId, processes, quantum);
                        }
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#55D6E8] bg-[#55D6E8]/15 text-[#55D6E8]"
                          : "border-[#27364D] bg-[#0B1020] text-[#9AAAC0] hover:border-[#374C6B] hover:text-[#EAF0F8]"
                      )}
                    >
                      <span>{meta.short}</span>
                      <span className="ml-1.5 font-mono text-[10px] opacity-70">
                        {meta.mode === "Preemptive" ? "Preempt" : "Non-preempt"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantum Config & Run Button */}
            <div className="flex flex-wrap items-end gap-3">
              {algorithm === "rr" && (
                <div className="w-32 space-y-1">
                  <label
                    htmlFor="rr-quantum-input"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#FBBF63]"
                  >
                    Time Quantum
                  </label>
                  <Input
                    id="rr-quantum-input"
                    type="number"
                    min={1}
                    max={1000}
                    value={quantum}
                    onChange={(e) => setQuantum(Number(e.target.value))}
                    className="font-mono-num"
                  />
                </div>
              )}

              <Button
                type="button"
                variant="primary"
                disabled={wasmStatus !== "ready" || isRunning}
                onClick={() => void executeSimulation(algorithm, processes, quantum)}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Run Simulation
              </Button>
            </div>
          </div>

          {/* Sample Dataset Selector */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#27364D]/70 pt-3">
            <span className="inline-flex items-center gap-1 text-xs text-[#9AAAC0] mr-1">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
              Datasets:
            </span>
            {CPU_PRESETS.map((preset) => (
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

      {/* Process Input Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Process Input Queue</CardTitle>
            <CardDescription>
              Priority convention: <strong className="text-[#FBBF63]">smaller integer = higher priority</strong> (e.g., 1 outranks 3).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={handleAddProcess}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Process
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleLoadPreset("standard")}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Default
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={processes.length === 0}
              onClick={handleClear}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear All
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {processes.length === 0 ? (
            <div className="p-5">
              <EmptyResultState
                title="No processes defined"
                description="Add a process manually or load one of the sample datasets above to run the C11 CPU scheduler."
                action={
                  <Button type="button" size="sm" onClick={handleAddProcess}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add First Process
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase tracking-wider text-[#9AAAC0]">
                  <tr>
                    <th className="px-4 py-2.5">Process ID</th>
                    <th className="px-4 py-2.5">Arrival Time</th>
                    <th className="px-4 py-2.5">Burst Time</th>
                    <th className="px-4 py-2.5">Priority (1 = High)</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27364D]/60">
                  {processes.map((proc, idx) => (
                    <tr key={idx} className="hover:bg-[#17243A]/40">
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[#55D6E8] font-semibold">P</span>
                          <Input
                            aria-label={`Process ${idx + 1} ID`}
                            type="number"
                            min={0}
                            value={proc.pid}
                            onChange={(e) => handleUpdateField(idx, "pid", e.target.value)}
                            className="h-8 w-20 font-mono-num"
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          aria-label={`Process P${proc.pid} Arrival Time`}
                          type="number"
                          min={0}
                          max={10000}
                          value={proc.arrivalTime}
                          onChange={(e) => handleUpdateField(idx, "arrivalTime", e.target.value)}
                          className="h-8 w-28 font-mono-num"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          aria-label={`Process P${proc.pid} Burst Time`}
                          type="number"
                          min={1}
                          max={1000}
                          value={proc.burstTime}
                          onChange={(e) => handleUpdateField(idx, "burstTime", e.target.value)}
                          className="h-8 w-28 font-mono-num"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          aria-label={`Process P${proc.pid} Priority`}
                          type="number"
                          min={0}
                          max={1000}
                          value={proc.priority}
                          onChange={(e) => handleUpdateField(idx, "priority", e.target.value)}
                          className="h-8 w-28 font-mono-num"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveProcess(idx)}
                          aria-label={`Remove process P${proc.pid}`}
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

      {/* Simulation Output */}
      {wasmStatus === "loading" ? (
        <LoadingPanel />
      ) : result ? (
        <div className="space-y-6">
          {/* Aggregate KPI Cards */}
          <div key={`cpu-kpi-${runToken}`} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 animate-os-metric-pop">
            <MetricCard
              label="Avg Waiting Time"
              value={formatNumber(result.summary.avgWaitingTime)}
              sublabel="time units"
              formula="WT = TAT − BT"
              tone="cyan"
            />
            <MetricCard
              label="Avg Turnaround"
              value={formatNumber(result.summary.avgTurnaroundTime)}
              sublabel="time units"
              formula="TAT = CT − AT"
              tone="violet"
            />
            <MetricCard
              label="Avg Response"
              value={formatNumber(result.summary.avgResponseTime)}
              sublabel="time units"
              formula="RT = Start − AT"
              tone="blue"
            />
            <MetricCard
              label="CPU Utilization"
              value={formatPercent(result.summary.cpuUtilization)}
              sublabel={`Busy ${result.summary.totalBusyTime} / ${result.summary.makespan}`}
              tone="green"
            />
            <MetricCard
              label="Throughput"
              value={`${result.summary.throughput.toFixed(3)}`}
              sublabel="proc / time unit"
              tone="amber"
            />
          </div>

          {/* Interactive Gantt Chart */}
          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Execution Gantt Chart</CardTitle>
                <CardDescription>
                  Click any execution block or use playback controls to scrub through the C11 trace.
                </CardDescription>
              </div>
              <Badge variant="cyan" className="font-mono text-[10px] self-start sm:self-auto">
                {CPU_ALGO_META[result.algorithm].short} · {result.executionMs.toFixed(2)} ms
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <GanttChart
                result={result}
                autoPlayKey={runToken}
                onActivePidChange={setActivePid}
              />

              {insightText && (
                <div className="flex items-start gap-2.5 rounded-md border border-[#27364D] bg-[#0B1020] px-3.5 py-2.5 text-xs text-[#9AAAC0]">
                  <Info className="h-4 w-4 shrink-0 text-[#55D6E8] mt-0.5" aria-hidden="true" />
                  <span>{insightText}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Per-Process Metrics Table */}
          <Card>
            <CardHeader>
              <CardTitle>Per-Process Scheduling Metrics</CardTitle>
              <CardDescription>
                Exact values computed in C11 (<code className="font-mono">engine/src/cpu/{result.algorithm === "rr" ? "round_robin" : result.algorithm}.c</code>).
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27364D] bg-[#0E1526] text-[11px] uppercase tracking-wider text-[#9AAAC0]">
                    <tr>
                      <th className="px-4 py-2.5">PID</th>
                      <th className="px-4 py-2.5">AT</th>
                      <th className="px-4 py-2.5">BT</th>
                      <th className="px-4 py-2.5">Priority</th>
                      <th className="px-4 py-2.5">First Start</th>
                      <th className="px-4 py-2.5 text-[#55D6E8]">CT</th>
                      <th className="px-4 py-2.5 text-[#A78BFA]">TAT</th>
                      <th className="px-4 py-2.5 text-[#4ADEB3]">WT</th>
                      <th className="px-4 py-2.5 text-[#60A5FA]">RT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27364D]/60 font-mono-num">
                    {result.processes.map((p) => (
                      <tr
                        key={p.pid}
                        className={cn(
                          "transition-colors duration-200 hover:bg-[#17243A]/40",
                          activePid === p.pid && "bg-[#55D6E8]/12"
                        )}
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#EAF0F8]">P{p.pid}</td>
                        <td className="px-4 py-2.5 text-[#9AAAC0]">{p.arrivalTime}</td>
                        <td className="px-4 py-2.5 text-[#9AAAC0]">{p.burstTime}</td>
                        <td className="px-4 py-2.5 text-[#9AAAC0]">{p.priority}</td>
                        <td className="px-4 py-2.5 text-[#9AAAC0]">{p.firstStartTime}</td>
                        <td className="px-4 py-2.5 text-[#55D6E8] font-medium">{p.completionTime}</td>
                        <td className="px-4 py-2.5 text-[#A78BFA] font-medium">{p.turnaroundTime}</td>
                        <td className="px-4 py-2.5 text-[#4ADEB3] font-medium">{p.waitingTime}</td>
                        <td className="px-4 py-2.5 text-[#60A5FA] font-medium">{p.responseTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Educational Explanation */}
      <AlgorithmInfoCard guide={CPU_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
