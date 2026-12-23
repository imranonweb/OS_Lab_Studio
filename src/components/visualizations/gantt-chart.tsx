"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { PLAYBACK_SPEEDS, getProcessColor } from "@/lib/constants";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { explainCpuStep } from "@/lib/explanations/cpu-explainer";
import { StepExplanationPanel } from "@/components/common/step-explanation-panel";
import type { CpuSimulationResult } from "@/types/simulation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface GanttChartProps {
  result: CpuSimulationResult;
  autoPlayKey?: number;
  onActivePidChange?: (pid: number | null) => void;
}

export function GanttChart({
  result,
  autoPlayKey = 0,
  onActivePidChange,
}: GanttChartProps) {
  const reducedMotion = useReducedMotion();
  const totalSegments = result.segments.length;
  const makespan = Math.max(1, result.summary.makespan);

  const [visibleCount, setVisibleCount] = useState<number>(totalSegments);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x default
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Sync & auto-play from segment 1 whenever the user triggers a new Run/switch
  useEffect(() => {
    setHoveredIdx(null);
    if (autoPlayKey > 0 && totalSegments > 1 && !reducedMotion) {
      setVisibleCount(1);
      setIsPlaying(true);
    } else {
      setVisibleCount(totalSegments);
      setIsPlaying(false);
    }
  }, [result, autoPlayKey, totalSegments, reducedMotion]);

  // Animated playback stepping through C-returned segments
  useEffect(() => {
    if (!isPlaying) return;
    if (visibleCount >= totalSegments) {
      setIsPlaying(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(totalSegments, prev + 1));
    }, PLAYBACK_SPEEDS[speedIdx].intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, visibleCount, totalSegments, speedIdx]);

  const activeSegment =
    visibleCount > 0 ? result.segments[visibleCount - 1] : null;
  const currentTime = activeSegment ? activeSegment.endTime : 0;
  const progressPct = Math.min(100, (currentTime / makespan) * 100);

  // Notify parent table of the currently executing process
  useEffect(() => {
    if (!onActivePidChange) return;
    if (isPlaying && activeSegment && !activeSegment.isIdle) {
      onActivePidChange(activeSegment.pid);
    } else if (activeSegment && !activeSegment.isIdle && visibleCount < totalSegments) {
      onActivePidChange(activeSegment.pid);
    } else {
      onActivePidChange(null);
    }
  }, [activeSegment, isPlaying, visibleCount, totalSegments, onActivePidChange]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (visibleCount >= totalSegments) {
        setVisibleCount(1);
      }
      setIsPlaying(true);
    }
  };

  // Compute live status of each process at `currentTime`
  const processStatuses = useMemo(() => {
    return result.processes.map((proc, idx) => {
      let state: "not_arrived" | "ready" | "running" | "completed" = "not_arrived";
      if (activeSegment && !activeSegment.isIdle && activeSegment.pid === proc.pid) {
        state = currentTime >= proc.completionTime && visibleCount >= totalSegments
          ? "completed"
          : "running";
      } else if (currentTime >= proc.completionTime) {
        state = "completed";
      } else if (currentTime >= proc.arrivalTime) {
        state = "ready";
      }
      return { proc, idx, state };
    });
  }, [result.processes, activeSegment, currentTime, visibleCount, totalSegments]);

  const inspectedSegment =
    hoveredIdx !== null ? result.segments[hoveredIdx] : activeSegment;

  const activeExplanation = useMemo(
    () => explainCpuStep(result, visibleCount - 1),
    [result, visibleCount]
  );

  return (
    <div className="space-y-4">
      {/* Controls & Playhead Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "Pause Gantt playback" : "Play Gantt playback"}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {visibleCount >= totalSegments ? "Replay" : "Play"}
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={visibleCount <= 1}
            onClick={() => {
              setIsPlaying(false);
              setVisibleCount((v) => Math.max(1, v - 1));
            }}
            aria-label="Previous Gantt segment"
            title="Previous segment"
          >
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={visibleCount >= totalSegments}
            onClick={() => {
              setIsPlaying(false);
              setVisibleCount((v) => Math.min(totalSegments, v + 1));
            }}
            aria-label="Next Gantt segment"
            title="Next segment"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setIsPlaying(false);
              setVisibleCount(1);
            }}
            aria-label="Restart Gantt playback"
            title="Restart from segment 1"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={visibleCount >= totalSegments}
            onClick={() => {
              setIsPlaying(false);
              setVisibleCount(totalSegments);
            }}
            aria-label="Jump to final segment"
            title="Jump to end"
          >
            <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>

          <div className="ml-1 flex items-center rounded-md border border-[#27272A] bg-[#111114] p-0.5">
            {PLAYBACK_SPEEDS.map((sp, i) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => setSpeedIdx(i)}
                className={cn(
                  "rounded px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer",
                  speedIdx === i
                    ? "bg-[#38BDF8]/20 text-[#38BDF8] font-medium"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                )}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Telemetry Readout */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs" aria-live="polite">
          <span className="text-[#A1A1AA]">
            Segment{" "}
            <strong className="text-[#FAFAFA] tabular-nums">
              {visibleCount}/{totalSegments}
            </strong>
          </span>
          <span className="hidden sm:inline text-[#27272A]" aria-hidden="true">|</span>
          <span className="text-[#A1A1AA]">
            Clock <strong className="text-[#38BDF8] tabular-nums">t = {currentTime}</strong>
          </span>
          {inspectedSegment && (
            <>
              <span className="hidden sm:inline text-[#27272A]" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1.5">
                <Activity
                  className={cn(
                    "h-3.5 w-3.5 text-[#34D399]",
                    hoveredIdx === null && isPlaying && "animate-pulse"
                  )}
                  aria-hidden="true"
                />
                {hoveredIdx !== null && (
                  <span className="rounded bg-[#18181B] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#A1A1AA]">
                    Hover
                  </span>
                )}
                {inspectedSegment.isIdle ? (
                  <span className="text-[#A1A1AA]">
                    CPU IDLE [{inspectedSegment.startTime}→{inspectedSegment.endTime}]
                  </span>
                ) : (
                  <span className="text-[#FAFAFA]">
                    P{inspectedSegment.pid} [{inspectedSegment.startTime}→{inspectedSegment.endTime}] (Δ
                    {inspectedSegment.endTime - inspectedSegment.startTime})
                  </span>
                )}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Smooth Timeline Progress Rail */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#18181B]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#38BDF8] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Scrollable Scaled Gantt Track */}
      <div className="overflow-x-auto pb-2">
        <div
          className="relative px-1"
          style={{ minWidth: `${Math.max(520, totalSegments * 58)}px` }}
        >
          {/* Execution Blocks */}
          <div
            role="list"
            aria-label="CPU execution Gantt timeline"
            className="relative flex h-16 w-full overflow-hidden rounded-lg border border-[#27272A] bg-[#09090B]"
          >
            {result.segments.map((seg, idx) => {
              const duration = seg.endTime - seg.startTime;
              const widthPct = (duration / makespan) * 100;
              const isRevealed = idx < visibleCount;
              const isCurrent = idx === visibleCount - 1;
              const color = seg.isIdle ? null : getProcessColor(seg.processIndex);

              return (
                <button
                  key={`${autoPlayKey}-${seg.pid}-${seg.startTime}-${idx}`}
                  type="button"
                  role="listitem"
                  onClick={() => {
                    setIsPlaying(false);
                    setVisibleCount(idx + 1);
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    width: `${widthPct}%`,
                    minWidth: "32px",
                    backgroundColor: !isRevealed
                      ? "transparent"
                      : seg.isIdle
                        ? undefined
                        : color?.soft,
                    borderRight:
                      idx < totalSegments - 1 ? "1px solid #27272A" : undefined,
                  }}
                  className={cn(
                    "relative flex flex-col items-center justify-center px-1 text-center transition-all duration-200 cursor-pointer focus-visible:z-10",
                    isRevealed && seg.isIdle && "bg-hatch-idle",
                    isRevealed && isCurrent && "animate-os-gantt-grow ring-1 ring-inset ring-[#38BDF8]",
                    !isRevealed && "opacity-15 border-dashed"
                  )}
                  title={
                    seg.isIdle
                      ? `CPU IDLE: t=${seg.startTime} to t=${seg.endTime} (duration ${duration})`
                      : `Process P${seg.pid}: t=${seg.startTime} to t=${seg.endTime} (duration ${duration})`
                  }
                >
                  {/* Top semantic accent bar */}
                  {isRevealed && !seg.isIdle && color && (
                    <span
                      className="absolute inset-x-0 top-0 h-[3px]"
                      style={{ backgroundColor: color.bg }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      "font-mono text-xs font-semibold leading-none",
                      seg.isIdle ? "text-[#A1A1AA]" : "text-[#FAFAFA]"
                    )}
                    style={!seg.isIdle && isRevealed && color ? { color: color.text } : undefined}
                  >
                    {seg.isIdle ? "IDLE" : `P${seg.pid}`}
                  </span>
                  <span className="mt-1 font-mono text-[10px] text-[#A1A1AA] tabular-nums">
                    {seg.startTime}–{seg.endTime}
                  </span>
                </button>
              );
            })}

            {/* Live animated playhead cursor needle */}
            {visibleCount < totalSegments && (
              <div
                aria-hidden="true"
                style={{ left: `${progressPct}%` }}
                className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-[#38BDF8] transition-all duration-300 ease-out animate-os-playhead"
              />
            )}
          </div>

          {/* Exact Timeline Axis Ticks */}
          <div className="relative mt-1.5 flex h-5 w-full font-mono text-[10px] text-[#A1A1AA] tabular-nums">
            <span className="absolute left-0">0</span>
            {result.segments.map((seg, idx) => {
              const isLast = idx === result.segments.length - 1;
              const leftPct = (seg.endTime / makespan) * 100;
              const isPastOrCurrent = idx < visibleCount;
              return (
                <span
                  key={`tick-${idx}`}
                  style={isLast ? { right: 0 } : { left: `${leftPct}%` }}
                  className={cn(
                    "absolute transition-colors duration-200 whitespace-nowrap",
                    !isLast && "-translate-x-1/2",
                    idx === visibleCount - 1
                      ? "text-[#38BDF8] font-semibold"
                      : isPastOrCurrent
                        ? "text-[#A1A1AA]"
                        : "text-[#A1A1AA]/40"
                  )}
                >
                  {seg.endTime}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Process Legend & Status Strip */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[#27272A]/70 pt-3">
        {processStatuses.map(({ proc, idx, state }) => {
          const color = getProcessColor(idx);
          return (
            <div
              key={proc.pid}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border bg-[#09090B] px-2.5 py-1 text-xs transition-all duration-200",
                state === "running"
                  ? "border-[#38BDF8] bg-[#38BDF8]/10"
                  : "border-[#27272A]"
              )}
            >
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-sm shrink-0",
                  state === "running" && "animate-pulse"
                )}
                style={{ backgroundColor: color.bg }}
                aria-hidden="true"
              />
              <span className="font-mono font-medium text-[#FAFAFA]">P{proc.pid}</span>
              <Badge
                variant={
                  state === "running"
                    ? "cyan"
                    : state === "completed"
                      ? "green"
                      : state === "ready"
                        ? "amber"
                        : "muted"
                }
                className="font-mono text-[10px] px-1.5 py-0"
              >
                {state === "running"
                  ? "Running"
                  : state === "completed"
                    ? "Done"
                    : state === "ready"
                      ? "Waiting"
                      : "Pending"}
              </Badge>
            </div>
          );
        })}

        <div className="inline-flex items-center gap-2 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs text-[#A1A1AA]">
          <span className="h-2.5 w-4 rounded-sm border border-[#27272A] bg-hatch-idle" aria-hidden="true" />
          <span className="font-mono text-[11px]">CPU Idle</span>
        </div>
      </div>

      {/* Interactive Step-by-Step Explanation Panel (synced to visibleCount) */}
      <StepExplanationPanel explanation={activeExplanation} />
    </div>
  );
}
