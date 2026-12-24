"use client";

import React from "react";
import { BookOpen, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PresetContextBannerProps {
  label: string | null;
  meaning?: string;
  whatToWatch?: string;
  accent?: "cyan" | "violet" | "green";
  customHint?: string;
  className?: string;
}

/**
 * Compact educational callout displayed directly beneath example preset buttons.
 * Explains what the selected textbook dataset represents and what behavior to
 * look for—or confirms when the user is editing a custom manual dataset.
 */
export function PresetContextBanner({
  label,
  meaning,
  whatToWatch,
  accent = "violet",
  customHint = "Editing custom manual values. Click Run when ready, or pick an example above to explore a textbook scenario.",
  className,
}: PresetContextBannerProps) {
  const accentText =
    accent === "cyan"
      ? "text-[#38BDF8]"
      : accent === "green"
        ? "text-[#34D399]"
        : "text-[#A78BFA]";

  if (!label || !meaning) {
    return (
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/70 px-3 py-2 text-xs text-[#A1A1AA]",
          className
        )}
      >
        <SlidersHorizontal
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A1A1AA]"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <span className="font-medium text-[#FAFAFA]">Custom Dataset</span>
          <span className="mx-1.5 text-[#27272A]" aria-hidden="true">·</span>
          <span>{customHint}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-[#27272A] bg-[#09090B] px-3.5 py-2.5 text-xs space-y-1.5",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <BookOpen className={cn("h-3.5 w-3.5 shrink-0", accentText)} aria-hidden="true" />
        <span className="font-semibold text-[#FAFAFA]">About this example:</span>
        <Badge variant={accent} className="font-mono text-[10px]">
          {label}
        </Badge>
      </div>
      <p className="leading-relaxed text-[#FAFAFA]/85">{meaning}</p>
      {whatToWatch && (
        <p className="leading-relaxed text-[#A1A1AA]">
          <span className={cn("font-medium", accentText)}>What to watch: </span>
          {whatToWatch}
        </p>
      )}
    </div>
  );
}
