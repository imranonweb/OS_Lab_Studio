"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FastForward,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from "lucide-react";
import { PLAYBACK_SPEEDS } from "@/lib/constants";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { explainPagingStep } from "@/lib/explanations/paging-explainer";
import { StepExplanationPanel } from "@/components/common/step-explanation-panel";
import type { PagingSimulationResult } from "@/types/simulation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PageFrameVisualizerProps {
  result: PagingSimulationResult;
  autoPlayKey?: number;
}

export function PageFrameVisualizer({
  result,
  autoPlayKey = 0,
}: PageFrameVisualizerProps) {
  const reducedMotion = useReducedMotion();
  const totalSteps = result.steps.length;
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x default
  const activeColRef = useRef<HTMLTableCellElement | null>(null);

  // Reset playback cursor cleanly; auto-play when user runs/switches/loads preset
  useEffect(() => {
    setActiveStepIdx(0);
    if (autoPlayKey > 0 && totalSteps > 1 && !reducedMotion) {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [result, autoPlayKey, totalSteps, reducedMotion]);

  useEffect(() => {
    if (!isPlaying) return;
    if (activeStepIdx >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveStepIdx((prev) => Math.min(totalSteps - 1, prev + 1));
    }, PLAYBACK_SPEEDS[speedIdx].intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, activeStepIdx, totalSteps, speedIdx]);

  // Smoothly keep the active matrix column visible during playback
  useEffect(() => {
    if (isPlaying && activeColRef.current && typeof activeColRef.current.scrollIntoView === "function") {
      activeColRef.current.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [activeStepIdx, isPlaying, reducedMotion]);

  const activeExplanation = useMemo(
    () => explainPagingStep(result, activeStepIdx),
    [result, activeStepIdx]
  );

  const currentStep = result.steps[activeStepIdx];
  if (!currentStep) return null;

  const progressPct = totalSteps > 0 ? ((activeStepIdx + 1) / totalSteps) * 100 : 0;
  const faultRatePct = (currentStep.cumulativeFaults / (activeStepIdx + 1)) * 100;

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (activeStepIdx >= totalSteps - 1) {
        setActiveStepIdx(0);
      }
      setIsPlaying(true);
    }
  };

  return (
    <div className="space-y-5">
      {/* Playback Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? "Pause page replacement playback" : "Play page replacement playback"}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {activeStepIdx >= totalSteps - 1 ? "Replay" : "Play"}
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={activeStepIdx <= 0}
            onClick={() => {
              setIsPlaying(false);
              setActiveStepIdx((s) => Math.max(0, s - 1));
            }}
            aria-label="Previous step"
            title="Previous step"
          >
            <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon"
            disabled={activeStepIdx >= totalSteps - 1}
            onClick={() => {
              setIsPlaying(false);
              setActiveStepIdx((s) => Math.min(totalSteps - 1, s + 1));
            }}
            aria-label="Next step"
            title="Next step"
          >
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setIsPlaying(false);
              setActiveStepIdx(0);
            }}
            aria-label="Restart from step 1"
            title="Restart"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={activeStepIdx >= totalSteps - 1}
            onClick={() => {
              setIsPlaying(false);
              setActiveStepIdx(totalSteps - 1);
            }}
            aria-label="Jump to final step"
            title="Jump to final step"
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

        {/* Step Counter & Running Totals */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs" aria-live="polite">
          <span className="text-[#A1A1AA]">
            Step{" "}
            <strong className="text-[#FAFAFA] tabular-nums">
              {activeStepIdx + 1}/{totalSteps}
            </strong>
          </span>
          <span className="text-[#27272A]">|</span>
          <span className="text-[#34D399] tabular-nums">
            Hits: {currentStep.cumulativeHits}
          </span>
          <span className="text-[#FB7185] tabular-nums">
            Faults: {currentStep.cumulativeFaults}
          </span>
        </div>
      </div>

      {/* Smooth Progress Rail */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#18181B]" aria-hidden="true">
        <div
          className="h-full rounded-full bg-[#34D399] transition-all duration-300 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Synchronized Active Frame Stack Inspector */}
      <div className="grid gap-4 lg:grid-cols-[270px_1fr]">
        {/* Incoming Reference & Event Summary */}
        <div className="flex flex-col justify-between rounded-lg border border-[#27272A] bg-[#09090B] p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
                Current Reference
              </span>
              {currentStep.isHit ? (
                <Badge
                  key={`hit-b-${activeStepIdx}-${autoPlayKey}`}
                  variant="green"
                  className="font-mono text-[11px] animate-os-page-enter"
                >
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  PAGE HIT
                </Badge>
              ) : (
                <Badge
                  key={`flt-b-${activeStepIdx}-${autoPlayKey}`}
                  variant="coral"
                  className="font-mono text-[11px] animate-os-page-enter"
                >
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  PAGE FAULT
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div
                key={`tile-${activeStepIdx}-${autoPlayKey}`}
                className={cn(
                  "flex h-14 w-14 items-center justify-center rounded-lg border font-mono text-2xl font-bold tabular-nums",
                  currentStep.isHit
                    ? "border-[#34D399]/60 bg-[#34D399]/12 text-[#34D399] animate-os-page-hit"
                    : "border-[#FB7185]/60 bg-[#FB7185]/12 text-[#FB7185] animate-os-page-fault"
                )}
              >
                {currentStep.pageId}
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-medium text-[#FAFAFA]">
                  Target: <span className="font-mono text-[#38BDF8]">Frame {currentStep.targetFrame + 1}</span>
                </div>
                {currentStep.isHit ? (
                  <p className="text-[#A1A1AA]">Already resident — no eviction required.</p>
                ) : currentStep.replacedPage >= 0 ? (
                  <p
                    key={`rep-${activeStepIdx}`}
                    className="inline-flex items-center gap-1 font-mono text-[#FBBF24] animate-os-page-enter"
                  >
                    Evicted {currentStep.replacedPage}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    Loaded {currentStep.pageId}
                  </p>
                ) : (
                  <p className="text-[#A1A1AA]">Loaded into free frame slot.</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[#27272A]/70 pt-3">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
              <span>Running Fault Rate</span>
              <span className="text-[#FAFAFA] font-medium tabular-nums">
                {faultRatePct.toFixed(1)}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#18181B]">
              <div
                className="h-full rounded-full bg-[#FB7185] transition-all duration-300 ease-out"
                style={{ width: `${faultRatePct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Visual Frame Slots */}
        <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-4">
          <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Physical Memory Frames ({result.numFrames} slots)
            </span>
            <span className="font-mono text-[11px] text-[#A1A1AA]">
              State after Step #{activeStepIdx + 1}
            </span>
          </div>

          <div
            className={cn(
              "grid gap-2.5",
              result.numFrames === 1
                ? "grid-cols-1"
                : result.numFrames === 2
                  ? "grid-cols-1 sm:grid-cols-2"
                  : result.numFrames === 3
                    ? "grid-cols-1 sm:grid-cols-3"
                    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
            )}
          >
            {currentStep.frames.map((pageVal, fIdx) => {
              const isTarget = fIdx === currentStep.targetFrame;
              const isEmpty = pageVal < 0;
              return (
                <div
                  key={`${fIdx}-${isTarget ? `${activeStepIdx}-${autoPlayKey}` : "static"}`}
                  className={cn(
                    "relative flex min-w-0 flex-col justify-between rounded-md border p-3 transition-all duration-200",
                    isTarget && currentStep.isHit
                      ? "border-[#34D399] bg-[#34D399]/12 animate-os-page-hit"
                      : isTarget && !currentStep.isHit
                        ? currentStep.replacedPage >= 0
                          ? "border-[#FB7185] bg-[#FB7185]/12 animate-os-page-fault"
                          : "border-[#38BDF8] bg-[#38BDF8]/12 animate-os-page-enter"
                        : "border-[#27272A] bg-[#111114]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                    <span className="shrink-0">Frame {fIdx + 1}</span>
                    {isTarget && (
                      <span
                        className={cn(
                          "truncate font-semibold",
                          currentStep.isHit
                            ? "text-[#34D399]"
                            : currentStep.replacedPage >= 0
                              ? "text-[#FB7185]"
                              : "text-[#38BDF8]"
                        )}
                      >
                        {currentStep.isHit
                          ? "HIT"
                          : currentStep.replacedPage >= 0
                            ? `REPLACED ${currentStep.replacedPage}`
                            : "LOADED"}
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      "mt-2 font-mono text-2xl font-bold tabular-nums",
                      isEmpty ? "text-[#A1A1AA]/35" : "text-[#FAFAFA]"
                    )}
                  >
                    {isEmpty ? "—" : pageVal}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full Frame-by-Frame Execution Matrix (click any step to inspect) */}
      <div className="space-y-2">
        <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between text-xs text-[#A1A1AA]">
          <span className="font-semibold uppercase tracking-wider text-[11px]">
            Frame-by-Frame Execution Matrix
          </span>
          <span className="text-[11px]">Click any column to jump playback</span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#27272A] bg-[#09090B]">
          <table className="w-full border-collapse text-center font-mono text-xs">
            <thead>
              <tr className="border-b border-[#27272A] bg-[#0D0D10] text-[11px] text-[#A1A1AA]">
                <th className="sticky left-0 z-10 border-r border-[#27272A] bg-[#0D0D10] px-3 py-2 text-left font-sans font-semibold">
                  Step / Ref
                </th>
                {result.steps.map((s) => {
                  const isActive = s.stepIndex === activeStepIdx;
                  return (
                    <th
                      key={s.stepIndex}
                      ref={isActive ? activeColRef : null}
                      className={cn(
                        "min-w-[48px] border-r border-[#27272A]/50 px-2 py-2 cursor-pointer transition-colors",
                        isActive
                          ? "bg-[#38BDF8]/20 text-[#38BDF8]"
                          : "hover:bg-[#18181B]"
                      )}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(s.stepIndex);
                      }}
                    >
                      <div className="text-[9px] text-[#A1A1AA]/70">#{s.stepIndex + 1}</div>
                      <div className="text-sm font-bold text-[#FAFAFA]">{s.pageId}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {Array.from({ length: result.numFrames }, (_, fIdx) => (
                <tr key={fIdx} className="border-b border-[#27272A]/50">
                  <td className="sticky left-0 z-10 border-r border-[#27272A] bg-[#111114] px-3 py-2 text-left text-[11px] text-[#A1A1AA] whitespace-nowrap">
                    Frame {fIdx + 1}
                  </td>
                  {result.steps.map((s) => {
                    const val = s.frames[fIdx];
                    const isActiveCol = s.stepIndex === activeStepIdx;
                    const isFuture = s.stepIndex > activeStepIdx;
                    const isTargetCell = s.targetFrame === fIdx;
                    return (
                      <td
                        key={s.stepIndex}
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveStepIdx(s.stepIndex);
                        }}
                        className={cn(
                          "border-r border-[#27272A]/40 px-2 py-2 tabular-nums cursor-pointer transition-all duration-200",
                          isActiveCol && "bg-[#38BDF8]/10",
                          isFuture && "opacity-35",
                          isTargetCell &&
                            !isFuture &&
                            (s.isHit
                              ? "text-[#34D399] font-bold"
                              : "text-[#FB7185] font-bold")
                        )}
                      >
                        {val >= 0 ? val : "·"}
                      </td>
                    );
                  })}
                </tr>
              ))}

              {/* Status Row */}
              <tr className="bg-[#0D0D10]">
                <td className="sticky left-0 z-10 border-r border-[#27272A] bg-[#0D0D10] px-3 py-2 text-left font-sans text-[11px] font-semibold text-[#A1A1AA]">
                  Outcome
                </td>
                {result.steps.map((s) => {
                  const isActiveCol = s.stepIndex === activeStepIdx;
                  const isFuture = s.stepIndex > activeStepIdx;
                  return (
                    <td
                      key={s.stepIndex}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(s.stepIndex);
                      }}
                      className={cn(
                        "border-r border-[#27272A]/40 px-1.5 py-2 cursor-pointer transition-opacity duration-200",
                        isActiveCol && "bg-[#38BDF8]/15",
                        isFuture && "opacity-35"
                      )}
                      title={
                        s.isHit
                          ? `Step ${s.stepIndex + 1}: Page ${s.pageId} HIT in Frame ${s.targetFrame + 1}`
                          : s.replacedPage >= 0
                            ? `Step ${s.stepIndex + 1}: FAULT — replaced Page ${s.replacedPage} in Frame ${s.targetFrame + 1}`
                            : `Step ${s.stepIndex + 1}: FAULT — loaded into empty Frame ${s.targetFrame + 1}`
                      }
                    >
                      <span
                        className={cn(
                          "inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold",
                          s.isHit
                            ? "bg-[#34D399]/15 text-[#34D399]"
                            : "bg-[#FB7185]/15 text-[#FB7185]"
                        )}
                      >
                        {s.isHit ? "H" : "F"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Step-by-Step Explanation Panel (synced to activeStepIdx) */}
      <StepExplanationPanel explanation={activeExplanation} />
    </div>
  );
}
