"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  XCircle,
} from "lucide-react";
import { PLAYBACK_SPEEDS, getProcessColor } from "@/lib/constants";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { explainMemoryStep } from "@/lib/explanations/memory-explainer";
import { StepExplanationPanel } from "@/components/common/step-explanation-panel";
import type { MemorySimulationResult } from "@/types/simulation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MemoryMapProps {
  result: MemorySimulationResult;
  autoPlayKey?: number;
  onActiveProcessChange?: (processIndex: number | null) => void;
}

export function MemoryMap({
  result,
  autoPlayKey = 0,
  onActiveProcessChange,
}: MemoryMapProps) {
  const reducedMotion = useReducedMotion();
  const totalSteps = result.processes.length;
  const [stepCount, setStepCount] = useState(totalSteps);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1);

  // Auto-play allocation sequence on explicit Run / strategy change / preset load
  useEffect(() => {
    if (autoPlayKey > 0 && totalSteps > 1 && !reducedMotion) {
      setStepCount(1);
      setIsPlaying(true);
    } else {
      setStepCount(totalSteps);
      setIsPlaying(false);
    }
  }, [result, autoPlayKey, totalSteps, reducedMotion]);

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

  const currentProcess = stepCount > 0 ? result.processes[stepCount - 1] : null;
  const progressPct = totalSteps > 0 ? (stepCount / totalSteps) * 100 : 0;

  useEffect(() => {
    if (!onActiveProcessChange) return;
    if (currentProcess && (isPlaying || stepCount < totalSteps)) {
      onActiveProcessChange(currentProcess.processIndex);
    } else {
      onActiveProcessChange(null);
    }
  }, [currentProcess, isPlaying, stepCount, totalSteps, onActiveProcessChange]);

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
    const scannedCount = currentProcess ? currentProcess.partitionsScanned : 0;

    return result.partitions.map((part) => {
      const claim = map.get(part.partitionIndex);
      const isLatestClaim =
        Boolean(currentProcess?.isAllocated) &&
        currentProcess?.allocatedPartition === part.partitionIndex;
      const wasScannedThisStep =
        stepCount > 0 && part.partitionIndex < scannedCount;
      return {
        ...part,
        displayProcess: claim ? claim.processIndex : -1,
        displayUsed: claim ? claim.usedSize : 0,
        displayFrag: claim ? claim.internalFrag : 0,
        isOccupiedNow: Boolean(claim),
        isLatestClaim,
        wasScannedThisStep,
      };
    });
  }, [result, stepCount, currentProcess]);

  const maxPartSize = Math.max(
    1,
    ...result.partitions.map((p) => p.partitionSize)
  );

  const activeExplanation = useMemo(
    () => explainMemoryStep(result, stepCount),
    [result, stepCount]
  );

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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5">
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
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={stepCount >= totalSteps}
            onClick={() => {
              setIsPlaying(false);
              setStepCount(totalSteps);
            }}
            aria-label="Jump to final allocation"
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

        {/* Active Step Status */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs" aria-live="polite">
          <span className="text-[#A1A1AA]">
            Request <strong className="text-[#FAFAFA]">{stepCount}/{totalSteps}</strong>
          </span>
          {currentProcess && (
            <>
              <span className="text-[#27272A]">|</span>
              {currentProcess.isAllocated ? (
                <span
                  key={`alloc-${stepCount}-${autoPlayKey}`}
                  className="inline-flex items-center gap-1.5 text-[#34D399] animate-os-page-enter"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  P{currentProcess.processIndex + 1} ({currentProcess.processSize} KB) → Block #{currentProcess.allocatedPartition + 1}
                  <span className="text-[#FBBF24]">
                    (frag {currentProcess.internalFragmentation} KB · scanned {currentProcess.partitionsScanned})
                  </span>
                </span>
              ) : (
                <span
                  key={`fail-${stepCount}-${autoPlayKey}`}
                  className="inline-flex items-center gap-1.5 text-[#FB7185] animate-os-shake"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  P{currentProcess.processIndex + 1} ({currentProcess.processSize} KB) → Unallocated (scanned {currentProcess.partitionsScanned})
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Allocation Sequence Progress Bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#18181B]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#A78BFA] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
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
              key={`${part.partitionIndex}-${part.isLatestClaim ? `${stepCount}-${autoPlayKey}` : "idle"}`}
              role="listitem"
              className={cn(
                "relative overflow-hidden rounded-lg border bg-[#09090B] p-3.5 transition-all duration-200",
                part.isLatestClaim
                  ? "border-[#38BDF8] animate-os-mem-claim"
                  : part.wasScannedThisStep && (isPlaying || stepCount < totalSteps)
                    ? "border-[#A78BFA]/45"
                    : "border-[#27272A]",
                part.wasScannedThisStep && (isPlaying || stepCount < totalSteps) && "animate-os-mem-scan"
              )}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-[#FAFAFA]">
                    Partition #{part.partitionIndex + 1}
                  </span>
                  <span className="font-mono text-[#A1A1AA] tabular-nums">
                    {part.partitionSize} KB capacity
                  </span>
                  {part.isLatestClaim && (
                    <Badge variant="cyan" className="font-mono text-[10px]">
                      Selected
                    </Badge>
                  )}
                  {!part.isLatestClaim && part.wasScannedThisStep && (isPlaying || stepCount < totalSteps) && (
                    <Badge variant="violet" className="font-mono text-[10px]">
                      Scanned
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
              <div className="w-full rounded bg-[#111114]/50 p-1">
                <div
                  style={{ width: `${relativeScalePct}%` }}
                  className="flex h-10 overflow-hidden rounded border border-[#27272A] bg-[#111114] transition-all duration-300"
                >
                  {part.isOccupiedNow && color ? (
                    <>
                      <div
                        style={{
                          width: `${usedPct}%`,
                          backgroundColor: color.soft,
                          borderRight:
                            part.displayFrag > 0
                              ? "1px dashed rgba(251, 191, 36, 0.7)"
                              : undefined,
                        }}
                        className={cn(
                          "relative flex items-center justify-center overflow-hidden px-2 transition-all duration-300 ease-out",
                          part.isLatestClaim && "animate-os-bar-grow"
                        )}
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
                          className={cn(
                            "flex items-center justify-center overflow-hidden bg-hatch-frag px-1.5 transition-all duration-300 ease-out",
                            part.isLatestClaim && "animate-os-bar-grow"
                          )}
                          title={`Internal fragmentation: ${part.displayFrag} KB unused inside Partition #${part.partitionIndex + 1}`}
                        >
                          <span className="truncate rounded border border-[#FBBF24]/30 bg-[#09090B]/85 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#FBBF24]">
                            +{part.displayFrag} KB
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex w-full items-center justify-center font-mono text-[11px] text-[#A1A1AA]/75">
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
      <div className="flex flex-wrap items-center gap-4 border-t border-[#27272A]/70 pt-3 text-xs text-[#A1A1AA]">
        <div className="flex items-center gap-2">
          <span className="flex h-3 w-5 overflow-hidden rounded-sm border border-[#27272A]" aria-hidden="true">
            <span className="h-full flex-1 bg-[#38BDF8]/70" />
            <span className="h-full flex-1 bg-[#A78BFA]/70" />
            <span className="h-full flex-1 bg-[#34D399]/70" />
          </span>
          <span>Allocated Process Space</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm border border-[#FBBF24]/50 bg-hatch-frag" aria-hidden="true" />
          <span>Internal Fragmentation (Partition − Process)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm border border-[#27272A] bg-[#111114]" aria-hidden="true" />
          <span>Free Partition</span>
        </div>
      </div>

      {/* Interactive Step-by-Step Explanation Panel (synced to stepCount) */}
      <StepExplanationPanel explanation={activeExplanation} />
    </div>
  );
}
