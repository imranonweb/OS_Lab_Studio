"use client";

import React, { useState } from "react";
import { BookOpen, ChevronDown, ChevronUp, Check, AlertTriangle, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface AlgorithmGuide {
  name: string;
  category: string;
  definition: string;
  howItWorks: string[];
  advantages: string[];
  limitations: string[];
  complexity: string;
  walkthrough: string;
}

export function AlgorithmInfoCard({ guide }: { guide: AlgorithmGuide }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card>
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#17243A]/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#27364D] bg-[#17243A] text-[#55D6E8]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#EAF0F8]">
                How {guide.name} Works
              </span>
              <Badge variant="muted" className="font-mono text-[10px]">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {guide.complexity}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#9AAAC0] line-clamp-1">{guide.definition}</p>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#9AAAC0]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#9AAAC0]" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <CardContent className="border-t border-[#27364D]/80 space-y-4 text-sm">
          <p className="text-[#EAF0F8]/90 leading-relaxed">{guide.definition}</p>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#55D6E8] mb-2">
              Execution Logic
            </h4>
            <ol className="list-decimal space-y-1 pl-5 text-xs text-[#9AAAC0] leading-relaxed">
              {guide.howItWorks.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-[#4ADEB3]/25 bg-[#4ADEB3]/5 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4ADEB3] mb-2">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Advantages
              </h4>
              <ul className="space-y-1 text-xs text-[#EAF0F8]/85">
                {guide.advantages.map((adv, idx) => (
                  <li key={idx}>• {adv}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-md border border-[#FBBF63]/25 bg-[#FBBF63]/5 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FBBF63] mb-2">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Limitations & Trade-offs
              </h4>
              <ul className="space-y-1 text-xs text-[#EAF0F8]/85">
                {guide.limitations.map((lim, idx) => (
                  <li key={idx}>• {lim}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-md border border-[#27364D] bg-[#0B1020] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A78BFA] mb-1">
              Quick Walkthrough
            </div>
            <p className="font-mono text-xs text-[#9AAAC0] leading-relaxed">{guide.walkthrough}</p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
