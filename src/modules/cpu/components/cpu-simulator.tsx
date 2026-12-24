"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Loader2,
  Play,
  Plus,
  Trash2,
  RotateCcw,
  Sparkles,
  Info,
} from "lucide-react";
import { ENGINE_LIMITS } from "@/lib/constants";
import { runCpuSimulation } from "@/services/wasm/wasm-service";
import { validateCpuInputs } from "@/lib/validators";
import { buildCpuCsv } from "@/lib/exporters";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { useScrollToResults } from "@/hooks/use-scroll-to-results";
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
import { PresetContextBanner } from "@/components/common/preset-context-banner";
import {
  EmptyResultState,
  ErrorBanner,
  LoadingPanel,
} from "@/components/common/state-banners";
import { GanttChart } from "@/components/visualizations/gantt-chart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { NumericInput } from "@/components/ui/numeric-input";
import { Badge } from "@/components/ui/badge";

const ALGO_LIST: CpuAlgorithmId[] = ["fcfs", "sjf", "priority", "rr"];

export function CpuSimulator() {
  const searchParams = useSearchParams();
  const presetParam = searchParams?.get("preset") ?? null;
  const { status: wasmStatus, error: wasmError, retry: retryWasm, recordExecution } = useWasmEngine();

  const [algorithm, setAlgorithm] = useState<CpuAlgorithmId>("fcfs");
  const [activePresetId, setActivePresetId] = useState<string | null>(CPU_PRESETS[0].id);
  const [quantum, setQuantum] = useState<number>(CPU_PRESETS[0].quantum);
  const [processes, setProcesses] = useState<CpuProcessInput[]>(
    CPU_PRESETS[0].processes.map((p) => ({ ...p }))
  );
  const [result, setResult] = useState<CpuSimulationResult | null>(null);
  const [inputsDirty, setInputsDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [scrollToken, setScrollToken] = useState(0);
  const resultsRef = useScrollToResults(scrollToken);
  const [activePid, setActivePid] = useState<number | null>(null);

  const activePreset = useMemo(
    () => (activePresetId ? CPU_PRESETS.find((p) => p.id === activePresetId) ?? null : null),
    [activePresetId]
  );

  const executeSimulation = useCallback(
    async (
      algo: CpuAlgorithmId,
      procs: CpuProcessInput[],
      q: number,
      userInitiated = true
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
        setInputsDirty(false);
        setRunToken((t) => t + 1);
        if (userInitiated) {
          setScrollToken((t) => t + 1);
        }
        recordExecution(simResult.executionMs);
      } catch (err) {
        setResult(null);
        setErrors([err instanceof Error ? err.message : "Failed to execute C CPU simulation."]);
      } finally {
        setIsRunning(false);
      }
    },
    [recordExecution]
  );

  // Apply optional ?preset= deep link without auto-running the simulation
  useEffect(() => {
    if (!presetParam) return;
    const matched = CPU_PRESETS.find((p) => p.id === presetParam);
    if (!matched) return;

    const nextAlgo = matched.recommendedAlgo ?? "fcfs";
    setProcesses(matched.processes.map((p) => ({ ...p })));
    setQuantum(matched.quantum);
    setAlgorithm(nextAlgo);
    setActivePresetId(matched.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  }, [presetParam]);

  const handleLoadPreset = (presetId: string) => {
    const preset = CPU_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const nextAlgo = preset.recommendedAlgo ?? algorithm;
    setProcesses(preset.processes.map((p) => ({ ...p })));
    setQuantum(preset.quantum);
    setAlgorithm(nextAlgo);
    setActivePresetId(preset.id);
    setResult(null);
    setInputsDirty(false);
    setErrors([]);
  };

  const handleAddProcess = () => {
    const validPids = processes.map((p) => p.pid).filter(Number.isFinite);
    const nextPid = validPids.length > 0 ? Math.max(...validPids) + 1 : 1;
    const validArrivals = processes.map((p) => p.arrivalTime).filter(Number.isFinite);
    const lastArrival = validArrivals.length > 0 ? validArrivals[validArrivals.length - 1] : -1;
    setProcesses((prev) => [
      ...prev,
      { pid: nextPid, arrivalTime: lastArrival + 1, burstTime: 3, priority: 2 },
    ]);
    setActivePresetId(null);
    setErrors([]);
    if (result) setInputsDirty(true);
  };

  const handleUpdateField = (
    idx: number,
    field: keyof CpuProcessInput,
    nextVal: number
  ) => {
    setProcesses((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: nextVal } : p))
    );
    setActivePresetId(null);
    setErrors([]);
    if (result) setInputsDirty(true);
  };

  const handleRemoveProcess = (idx: number) => {
    setProcesses((prev) => prev.filter((_, i) => i !== idx));
    setActivePresetId(null);
    setErrors([]);
    if (result) setInputsDirty(true);
  };

  const handleClear = () => {
    setProcesses([]);
    setActivePresetId(null);
    setResult(null);
    setInputsDirty(false);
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
        title="CPU Scheduling"
        description="FCFS, SJF, Priority (1 = high), and Round Robin."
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
          title="Simulation Engine Unavailable"
          messages={[wasmError ?? "Unable to load the simulation engine. Please refresh or retry."]}
          onRetry={retryWasm}
        />
      )}

      {/* Algorithm Selector & Presets Bar */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Algorithm Selector */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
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
                        setResult(null);
                        setErrors([]);
                      }}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]"
                          : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:border-[#3F3F46] hover:text-[#FAFAFA]"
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
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#FBBF24]"
                  >
                    Time Quantum
                  </label>
                  <NumericInput
                    id="rr-quantum-input"
                    value={quantum}
                    invalid={
                      !Number.isInteger(quantum) ||
                      quantum < 1 ||
                      quantum > ENGINE_LIMITS.MAX_QUANTUM
                    }
                    onValueChange={(next) => {
                      setQuantum(next);
                      setActivePresetId(null);
                      setErrors([]);
                      if (result) setInputsDirty(true);
                    }}
                    placeholder="2"
                  />
                </div>
              )}

              <Button
                type="button"
                variant="primary"
                disabled={wasmStatus !== "ready" || isRunning}
                onClick={() => void executeSimulation(algorithm, processes, quantum)}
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

          {/* Sample Dataset Selector & Contextual Meaning */}
          <div className="space-y-2.5 border-t border-[#27272A]/70 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] mr-1">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Examples:
              </span>
              {CPU_PRESETS.map((preset) => {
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
                        ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#FAFAFA] font-medium"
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
              accent="cyan"
              customHint="Editing custom CPU processes. Adjust PIDs, arrival times, bursts, priorities, or quantum, then click Run Simulation."
            />
          </div>
        </CardContent>
      </Card>

      {errors.length > 0 && <ErrorBanner title="Invalid Input or Execution Error" messages={errors} />}

      {/* Process Input Table */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Process Queue</CardTitle>
            <CardDescription>Lower priority number = higher priority.</CardDescription>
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
                description="Add a process manually or load an example above to run the simulation."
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
                <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-2.5">Process ID</th>
                    <th className="px-4 py-2.5">Arrival Time</th>
                    <th className="px-4 py-2.5">Burst Time</th>
                    <th className="px-4 py-2.5">Priority (1 = High)</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]/60">
                  {processes.map((proc, idx) => {
                    const pidLabel = Number.isFinite(proc.pid) ? `P${proc.pid}` : `Row ${idx + 1}`;
                    return (
                      <tr key={idx} className="hover:bg-[#18181B]/40">
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[#38BDF8] font-semibold">P</span>
                            <NumericInput
                              aria-label={`Process ${idx + 1} ID`}
                              value={proc.pid}
                              invalid={!Number.isInteger(proc.pid) || proc.pid < 0}
                              onValueChange={(next) => handleUpdateField(idx, "pid", next)}
                              className="h-8 w-full max-w-[120px]"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2">
                          <NumericInput
                            aria-label={`Process ${pidLabel} Arrival Time`}
                            value={proc.arrivalTime}
                            invalid={
                              !Number.isInteger(proc.arrivalTime) ||
                              proc.arrivalTime < 0 ||
                              proc.arrivalTime > ENGINE_LIMITS.MAX_ARRIVAL_TIME
                            }
                            onValueChange={(next) => handleUpdateField(idx, "arrivalTime", next)}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <NumericInput
                            aria-label={`Process ${pidLabel} Burst Time`}
                            value={proc.burstTime}
                            invalid={
                              !Number.isInteger(proc.burstTime) ||
                              proc.burstTime < 1 ||
                              proc.burstTime > ENGINE_LIMITS.MAX_BURST_TIME
                            }
                            onValueChange={(next) => handleUpdateField(idx, "burstTime", next)}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <NumericInput
                            aria-label={`Process ${pidLabel} Priority`}
                            value={proc.priority}
                            invalid={
                              !Number.isInteger(proc.priority) ||
                              proc.priority < 0 ||
                              proc.priority > ENGINE_LIMITS.MAX_PRIORITY
                            }
                            onValueChange={(next) => handleUpdateField(idx, "priority", next)}
                            className="h-8 w-full max-w-[140px]"
                          />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveProcess(idx)}
                            aria-label={`Remove process ${pidLabel}`}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#FB7185]" aria-hidden="true" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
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
        <div ref={resultsRef} className="space-y-6 scroll-mt-20">
          {inputsDirty && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FBBF24]/40 bg-[#FBBF24]/10 px-3.5 py-2 text-xs text-[#FBBF24]">
              <span>Process inputs changed since the last run — click Run Simulation to update the schedule.</span>
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => void executeSimulation(algorithm, processes, quantum)}
              >
                Re-run Schedule
              </Button>
            </div>
          )}
          {/* Interactive Gantt Chart */}
          <Card>
            <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle>Execution Gantt Chart</CardTitle>
                <CardDescription>Click any block or scrub playback.</CardDescription>
              </div>
              <Badge variant="cyan" className="font-mono text-[10px] self-start sm:self-auto">
                {CPU_ALGO_META[result.algorithm].short}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <GanttChart
                result={result}
                autoPlayKey={runToken}
                onActivePidChange={setActivePid}
              />

              {insightText && (
                <div className="flex items-start gap-2.5 rounded-md border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
                  <Info className="h-4 w-4 shrink-0 text-[#38BDF8] mt-0.5" aria-hidden="true" />
                  <span>{insightText}</span>
                </div>
              )}
            </CardContent>
          </Card>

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

          {/* Per-Process Metrics Table */}
          <Card>
            <CardHeader>
              <CardTitle>Per-Process Scheduling Metrics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] uppercase tracking-wider text-[#A1A1AA]">
                    <tr>
                      <th className="px-4 py-2.5">PID</th>
                      <th className="px-4 py-2.5">AT</th>
                      <th className="px-4 py-2.5">BT</th>
                      <th className="px-4 py-2.5">Priority</th>
                      <th className="px-4 py-2.5">First Start</th>
                      <th className="px-4 py-2.5 text-[#38BDF8]">CT</th>
                      <th className="px-4 py-2.5 text-[#A78BFA]">TAT</th>
                      <th className="px-4 py-2.5 text-[#34D399]">WT</th>
                      <th className="px-4 py-2.5 text-[#60A5FA]">RT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/60 font-mono-num">
                    {result.processes.map((p) => (
                      <tr
                        key={p.pid}
                        className={cn(
                          "transition-colors duration-200 hover:bg-[#18181B]/40",
                          activePid === p.pid && "bg-[#38BDF8]/12"
                        )}
                      >
                        <td className="px-4 py-2.5 font-semibold text-[#FAFAFA]">P{p.pid}</td>
                        <td className="px-4 py-2.5 text-[#A1A1AA]">{p.arrivalTime}</td>
                        <td className="px-4 py-2.5 text-[#A1A1AA]">{p.burstTime}</td>
                        <td className="px-4 py-2.5 text-[#A1A1AA]">{p.priority}</td>
                        <td className="px-4 py-2.5 text-[#A1A1AA]">{p.firstStartTime}</td>
                        <td className="px-4 py-2.5 text-[#38BDF8] font-medium">{p.completionTime}</td>
                        <td className="px-4 py-2.5 text-[#A78BFA] font-medium">{p.turnaroundTime}</td>
                        <td className="px-4 py-2.5 text-[#34D399] font-medium">{p.waitingTime}</td>
                        <td className="px-4 py-2.5 text-[#60A5FA] font-medium">{p.responseTime}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : processes.length > 0 ? (
        <EmptyResultState
          title={`Ready to run ${CPU_ALGO_META[algorithm].label}`}
          description={`${processes.length} process${processes.length === 1 ? "" : "es"} configured${
            algorithm === "rr"
              ? ` with time quantum ${Number.isInteger(quantum) && quantum >= 1 ? quantum : "—"}`
              : ""
          }. Click Run Simulation to animate the Gantt schedule.`}
          action={
            <Button
              type="button"
              variant="primary"
              disabled={wasmStatus !== "ready" || isRunning}
              onClick={() => void executeSimulation(algorithm, processes, quantum)}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Run Simulation
            </Button>
          }
        />
      ) : null}

      {/* Educational Explanation */}
      <AlgorithmInfoCard guide={CPU_ALGO_GUIDES[algorithm]} />
    </div>
  );
}
