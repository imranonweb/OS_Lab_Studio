"use client";

import React, { useState } from "react";
import {
  Calculator,
  ChevronDown,
  ChevronUp,
  Compass,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { StepExplanation } from "@/types/explanation";

interface StepExplanationPanelProps {
  explanation: StepExplanation | null;
  className?: string;
}

export function StepExplanationPanel({
  explanation,
  className,
}: StepExplanationPanelProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (!explanation) {
    return null;
  }

  return (
    <section
      aria-label="Step-by-step algorithm explanation"
      aria-live="polite"
      className={`rounded-xl border border-[#27272A] bg-[#0D0D10] overflow-hidden ${className ?? ""}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] bg-[#111114] px-4 py-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#FAFAFA]">Why This Happened</span>
          <span className="hidden sm:inline text-[#27272A]" aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-[#A1A1AA] truncate">
            {explanation.stepLabel}
          </span>
        </div>

        <Badge variant={explanation.statusTone} className="font-mono text-[10px]">
          {explanation.statusLabel}
        </Badge>
      </div>

      {/* 4 Structured Educational Zones */}
      <div className="grid gap-3 p-4 md:grid-cols-2">
        {/* 1. Current Step */}
        <div className="rounded-lg border border-[#27272A] bg-[#111114] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Current Step</span>
          </div>
          <p className="text-xs leading-relaxed text-[#FAFAFA]">
            {explanation.currentStep}
          </p>
        </div>

        {/* 2. Decision Reason */}
        <div className="rounded-lg border border-[#27272A] bg-[#111114] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Decision Reason</span>
          </div>
          <p className="text-xs leading-relaxed text-[#FAFAFA]/90">
            {explanation.decisionReason}
          </p>
        </div>

        {/* 3. Calculation */}
        <div className="rounded-lg border border-[#27272A] bg-[#111114] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#34D399]">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Calculation</span>
          </div>
          <ul className="space-y-1 font-mono text-[11px] leading-relaxed text-[#FAFAFA]/90">
            {explanation.calculations.map((line, i) => (
              <li key={i} className="tabular-nums">
                {line}
              </li>
            ))}
          </ul>
        </div>

        {/* 4. Learning Point */}
        <div className="rounded-lg border border-[#27272A] bg-[#111114] p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FBBF24]">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Learning Point</span>
          </div>
          <p className="text-xs leading-relaxed text-[#A1A1AA]">
            {explanation.learningPoint}
          </p>
        </div>
      </div>

      {/* Progressive Disclosure: Detailed Explanation */}
      {explanation.detailRows.length > 0 && (
        <div className="border-t border-[#27272A]/80">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-[#A1A1AA] transition-colors hover:bg-[#111114] hover:text-[#FAFAFA] cursor-pointer"
          >
            <span>Detailed Explanation ({explanation.detailRows.length} items inspected)</span>
            {showDetails ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>

          {showDetails && (
            <div className="border-t border-[#27272A]/60 bg-[#09090B] px-4 py-3 space-y-2.5 animate-os-enter">
              <p className="text-xs text-[#A1A1AA]">{explanation.detailedSummary}</p>
              <div className="divide-y divide-[#27272A]/60 rounded-lg border border-[#27272A] bg-[#111114]">
                {explanation.detailRows.map((row, idx) => (
                  <div
                    key={`${row.label}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-[#FAFAFA]">
                        {row.label}
                      </span>
                      <span className="font-mono text-[11px] text-[#A1A1AA]">
                        {row.value}
                      </span>
                    </div>
                    {row.badge && (
                      <Badge variant={row.tone ?? "muted"} className="font-mono text-[10px]">
                        {row.badge}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
