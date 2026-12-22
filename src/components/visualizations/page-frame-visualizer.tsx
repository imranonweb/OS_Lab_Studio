"use client";

import React, { useEffect, useState } from "react";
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
import type { PagingSimulationResult } from "@/types/simulation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PageFrameVisualizerProps {
  result: PagingSimulationResult;
}

export function PageFrameVisualizer({ result }: PageFrameVisualizerProps) {
  const totalSteps = result.steps.length;
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x default

  // Reset playback cursor cleanly when a new simulation arrives
  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(false);
  }, [result]);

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

  const currentStep = result.steps[activeStepIdx];
  if (!currentStep) return null;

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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27364D] bg-[#0B1020] px-3.5 py-2.5">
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

        {/* Step Counter & Running Totals */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs" aria-live="polite">
          <span className="text-[#9AAAC0]">
            Step{" "}
            <strong className="text-[#EAF0F8] tabular-nums">
              {activeStepIdx + 1}/{totalSteps}
            </strong>
          </span>
          <span className="text-[#27364D]">|</span>
          <span className="text-[#4ADEB3] tabular-nums">
            Hits: {currentStep.cumulativeHits}
          </span>
          <span className="text-[#FB7185] tabular-nums">
            Faults: {currentStep.cumulativeFaults}
          </span>
        </div>
      </div>

      {/* Synchronized Active Frame Stack Inspector */}
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Incoming Reference & Event Summary */}
        <div className="flex flex-col justify-between rounded-lg border border-[#27364D] bg-[#0B1020] p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
                Current Reference
              </span>
              {currentStep.isHit ? (
                <Badge variant="green" className="font-mono text-[11px]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  PAGE HIT
                </Badge>
              ) : (
                <Badge variant="coral" className="font-mono text-[11px]">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  PAGE FAULT
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex h-14 w-14 items-center justify-center rounded-lg border font-mono text-2xl font-bold tabular-nums transition-colors duration-200",
                  currentStep.isHit
                    ? "border-[#4ADEB3]/60 bg-[#4ADEB3]/12 text-[#4ADEB3]"
                    : "border-[#FB7185]/60 bg-[#FB7185]/12 text-[#FB7185]"
                )}
              >
                {currentStep.pageId}
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-medium text-[#EAF0F8]">
                  Target: <span className="font-mono text-[#55D6E8]">Frame {currentStep.targetFrame + 1}</span>
                </div>
                {currentStep.isHit ? (
                  <p className="text-[#9AAAC0]">Already resident — no eviction required.</p>
                ) : currentStep.replacedPage >= 0 ? (
                  <p className="inline-flex items-center gap-1 font-mono text-[#FBBF63]">
                    Evicted {currentStep.replacedPage}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    Loaded {currentStep.pageId}
                  </p>
                ) : (
                  <p className="text-[#9AAAC0]">Loaded into free frame slot.</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 border-t border-[#27364D]/70 pt-3 font-mono text-[11px] text-[#9AAAC0]">
            Running Fault Rate:{" "}
            <span className="text-[#EAF0F8] font-medium">
              {((currentStep.cumulativeFaults / (activeStepIdx + 1)) * 100).toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Visual Frame Slots */}
        <div className="rounded-lg border border-[#27364D] bg-[#0B1020] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
              Physical Memory Frames ({result.numFrames} slots)
            </span>
            <span className="font-mono text-[11px] text-[#9AAAC0]">
              State after Step #{activeStepIdx + 1}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {currentStep.frames.map((pageVal, fIdx) => {
              const isTarget = fIdx === currentStep.targetFrame;
              const isEmpty = pageVal < 0;
              return (
                <div
                  key={fIdx}
                  className={cn(
                    "relative flex flex-col justify-between rounded-md border p-3 transition-all duration-200",
                    isTarget && currentStep.isHit
                      ? "border-[#4ADEB3] bg-[#4ADEB3]/12 ring-1 ring-[#4ADEB3]/40"
                      : isTarget && !currentStep.isHit
                        ? "border-[#FB7185] bg-[#FB7185]/12 ring-1 ring-[#FB7185]/40"
                        : "border-[#27364D] bg-[#111A2E]"
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#9AAAC0]">
                    <span>Frame {fIdx + 1}</span>
                    {isTarget && (
                      <span
                        className={cn(
                          "font-semibold",
                          currentStep.isHit ? "text-[#4ADEB3]" : "text-[#FB7185]"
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
                      isEmpty ? "text-[#9AAAC0]/35" : "text-[#EAF0F8]"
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
        <div className="flex items-center justify-between text-xs text-[#9AAAC0]">
          <span className="font-semibold uppercase tracking-wider text-[11px]">
            Frame-by-Frame Execution Matrix
          </span>
          <span className="text-[11px]">Click any column to jump playback to that step</span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#27364D] bg-[#0B1020]">
          <table className="w-full border-collapse text-center font-mono text-xs">
            <thead>
              <tr className="border-b border-[#27364D] bg-[#0E1526] text-[11px] text-[#9AAAC0]">
                <th className="sticky left-0 z-10 border-r border-[#27364D] bg-[#0E1526] px-3 py-2 text-left font-sans font-semibold">
                  Step / Ref
                </th>
                {result.steps.map((s) => {
                  const isActive = s.stepIndex === activeStepIdx;
                  return (
                    <th
                      key={s.stepIndex}
                      className={cn(
                        "min-w-[48px] border-r border-[#27364D]/50 px-2 py-2 cursor-pointer transition-colors",
                        isActive
                          ? "bg-[#55D6E8]/20 text-[#55D6E8]"
                          : "hover:bg-[#17243A]"
                      )}
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(s.stepIndex);
                      }}
                    >
                      <div className="text-[9px] text-[#9AAAC0]/70">#{s.stepIndex + 1}</div>
                      <div className="text-sm font-bold text-[#EAF0F8]">{s.pageId}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {Array.from({ length: result.numFrames }, (_, fIdx) => (
                <tr key={fIdx} className="border-b border-[#27364D]/50">
                  <td className="sticky left-0 z-10 border-r border-[#27364D] bg-[#111A2E] px-3 py-2 text-left text-[11px] text-[#9AAAC0] whitespace-nowrap">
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
                          "border-r border-[#27364D]/40 px-2 py-2 tabular-nums cursor-pointer transition-colors",
                          isActiveCol && "bg-[#55D6E8]/10",
                          isFuture && "opacity-40",
                          isTargetCell &&
                            !isFuture &&
                            (s.isHit
                              ? "text-[#4ADEB3] font-bold"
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
              <tr className="bg-[#0E1526]">
                <td className="sticky left-0 z-10 border-r border-[#27364D] bg-[#0E1526] px-3 py-2 text-left font-sans text-[11px] font-semibold text-[#9AAAC0]">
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
                        "border-r border-[#27364D]/40 px-1.5 py-2 cursor-pointer",
                        isActiveCol && "bg-[#55D6E8]/15",
                        isFuture && "opacity-40"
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
                            ? "bg-[#4ADEB3]/15 text-[#4ADEB3]"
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
    </div>
  );
}
