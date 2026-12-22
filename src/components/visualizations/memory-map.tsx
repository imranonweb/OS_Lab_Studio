"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  XCircle,
} from "lucide-react";
import { PLAYBACK_SPEEDS, getProcessColor } from "@/lib/constants";
import type { MemorySimulationResult } from "@/types/simulation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MemoryMapProps {
  result: MemorySimulationResult;
}

export function MemoryMap({ result }: MemoryMapProps) {
  const totalSteps = result.processes.length;
  const [stepCount, setStepCount] = useState(totalSteps);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);

  useEffect(() => {
    setStepCount(result.processes.length);
    setIsPlaying(false);
  }, [result]);

  useEffect(() => {
    if (!isPlaying) return;
    if (stepCount >= totalSteps) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepCount((s) => Math.min(totalSteps, s + 1));
    }, PLAYBACK_SPEEDS[speedIdx].intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepCount, totalSteps, speedIdx]);

  // Reconstruct partition occupancy up to `stepCount` strictly from C-returned allocation decisions
  const displayedPartitions = useMemo(() => {
    const map = new Map<number, { processIndex: number; usedSize: number; internalFrag: number }>();
    for (let i = 0; i < stepCount; i++) {
      const p = result.processes[i];
      if (p.isAllocated) {
        map.set(p.allocatedPartition, {
          processIndex: p.processIndex,
          usedSize: p.processSize,
          internalFrag: p.internalFragmentation,
        });
      }
    }
    return result.partitions.map((part) => {
      const claim = map.get(part.partitionIndex);
      return {
        ...part,
        displayProcess: claim ? claim.processIndex : -1,
        displayUsed: claim ? claim.usedSize : 0,
        displayFrag: claim ? claim.internalFrag : 0,
        isOccupiedNow: Boolean(claim),
        isLatestClaim:
          stepCount > 0 &&
          result.processes[stepCount - 1]?.allocatedPartition === part.partitionIndex,
      };
    });
  }, [result, stepCount]);

  const maxPartSize = Math.max(
    1,
    ...result.partitions.map((p) => p.partitionSize)
  );
  const currentProcess = stepCount > 0 ? result.processes[stepCount - 1] : null;

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (stepCount >= totalSteps) setStepCount(1);
      setIsPlaying(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Step Playback Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27364D] bg-[#0B1020] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" variant="primary" size="sm" onClick={handleTogglePlay}>
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {stepCount >= totalSteps ? "Replay Steps" : "Play"}
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={stepCount <= 0}
            onClick={() => {
              setIsPlaying(false);
              setStepCount((s) => Math.max(0, s - 1));
            }}
            aria-label="Previous allocation step"
          >
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={stepCount >= totalSteps}
            onClick={() => {
              setIsPlaying(false);
              setStepCount((s) => Math.min(totalSteps, s + 1));
            }}
            aria-label="Next allocation step"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setIsPlaying(false);
              setStepCount(0);
            }}
            aria-label="Reset allocation playback"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>

          <div className="ml-1 flex items-center rounded-md border border-[#27364D] bg-[#111A2E] p-0.5">
            {PLAYBACK_SPEEDS.map((sp, i) => (
              <button
                key={sp.label}
                type="button"
                onClick={() => setSpeedIdx(i)}
                className={cn(
                  "rounded px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer",
                  speedIdx === i
                    ? "bg-[#55D6E8]/20 text-[#55D6E8] font-medium"
                    : "text-[#9AAAC0] hover:text-[#EAF0F8]"
                )}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Step Status */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs" aria-live="polite">
          <span className="text-[#9AAAC0]">
            Request <strong className="text-[#EAF0F8]">{stepCount}/{totalSteps}</strong>
          </span>
          {currentProcess && (
            <>
              <span className="text-[#27364D]">|</span>
              {currentProcess.isAllocated ? (
                <span className="inline-flex items-center gap-1.5 text-[#4ADEB3]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  P{currentProcess.processIndex + 1} ({currentProcess.processSize} KB) → Block #{currentProcess.allocatedPartition + 1}
                  <span className="text-[#FBBF63]">
                    (frag {currentProcess.internalFragmentation} KB)
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[#FB7185]">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  P{currentProcess.processIndex + 1} ({currentProcess.processSize} KB) → Unallocated
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Architectural Fixed-Partition Visual Blocks */}
      <div className="space-y-3" role="list" aria-label="Fixed memory partitions map">
        {displayedPartitions.map((part) => {
          const usedPct = part.isOccupiedNow
            ? (part.displayUsed / part.partitionSize) * 100
            : 0;
          const fragPct = part.isOccupiedNow
            ? (part.displayFrag / part.partitionSize) * 100
            : 0;
          const relativeScalePct = Math.max(
            24,
            Math.round((part.partitionSize / maxPartSize) * 100)
          );
          const color = part.isOccupiedNow
            ? getProcessColor(part.displayProcess)
            : null;

          return (
            <div
              key={part.partitionIndex}
              role="listitem"
              className={cn(
                "rounded-lg border bg-[#0B1020] p-3.5 transition-all duration-200",
                part.isLatestClaim
                  ? "border-[#55D6E8] ring-1 ring-[#55D6E8]/40"
                  : "border-[#27364D]"
              )}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#EAF0F8]">
                    Partition #{part.partitionIndex + 1}
                  </span>
                  <span className="font-mono text-[#9AAAC0] tabular-nums">
                    {part.partitionSize} KB capacity
                  </span>
                  {part.isLatestClaim && (
                    <Badge variant="cyan" className="font-mono text-[10px]">
                      Selected
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2 font-mono text-[11px]">
                  {part.isOccupiedNow ? (
                    <>
                      <Badge variant="green" className="font-mono text-[10px]">
                        Allocated · P{part.displayProcess + 1} ({part.displayUsed} KB)
                      </Badge>
                      <Badge
                        variant={part.displayFrag > 0 ? "amber" : "muted"}
                        className="font-mono text-[10px]"
                      >
                        Internal Frag: {part.displayFrag} KB
                      </Badge>
                    </>
                  ) : (
                    <Badge variant="muted" className="font-mono text-[10px]">
                      Free · {part.partitionSize} KB
                    </Badge>
                  )}
                </div>
              </div>

              {/* Proportional Memory Block Bar */}
              <div className="w-full rounded bg-[#111A2E]/50 p-1">
                <div
                  style={{ width: `${relativeScalePct}%` }}
                  className="flex h-10 overflow-hidden rounded border border-[#27364D] bg-[#111A2E] transition-all duration-200"
                >
                  {part.isOccupiedNow && color ? (
                    <>
                      <div
                        style={{
                          width: `${usedPct}%`,
                          backgroundColor: color.soft,
                          borderRight:
                            part.displayFrag > 0
                              ? "1px dashed rgba(251, 191, 99, 0.7)"
                              : undefined,
                        }}
                        className="relative flex items-center justify-center overflow-hidden px-2 transition-all duration-200"
                        title={`Process P${part.displayProcess + 1}: ${part.displayUsed} KB used`}
                      >
                        <span
                          className="absolute inset-y-0 left-0 w-1"
                          style={{ backgroundColor: color.bg }}
                          aria-hidden="true"
                        />
                        <span
                          className="font-mono text-xs font-semibold truncate"
                          style={{ color: color.text }}
                        >
                          P{part.displayProcess + 1} ({part.displayUsed} KB)
                        </span>
                      </div>

                      {part.displayFrag > 0 && (
                        <div
                          style={{ width: `${fragPct}%` }}
                          className="flex items-center justify-center overflow-hidden bg-hatch-frag px-1.5 transition-all duration-200"
                          title={`Internal fragmentation: ${part.displayFrag} KB unused inside Partition #${part.partitionIndex + 1}`}
                        >
                          <span className="font-mono text-[10px] font-medium text-[#FBBF63] truncate">
                            +{part.displayFrag} KB
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex w-full items-center justify-center font-mono text-[11px] text-[#9AAAC0]/75">
                      Free Partition ({part.partitionSize} KB)
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 border-t border-[#27364D]/70 pt-3 text-xs text-[#9AAAC0]">
        <div className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm border border-[#55D6E8]/60 bg-[#55D6E8]/20" aria-hidden="true" />
          <span>Allocated Process Space</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm border border-[#FBBF63]/50 bg-hatch-frag" aria-hidden="true" />
          <span>Internal Fragmentation (Partition − Process)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm border border-[#27364D] bg-[#111A2E]" aria-hidden="true" />
          <span>Free Partition</span>
        </div>
      </div>
    </div>
  );
}
