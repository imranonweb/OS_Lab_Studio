import React from "react";
import { cn } from "@/lib/utils";

type AccentTone = "cyan" | "violet" | "green" | "amber" | "coral" | "blue" | "neutral";

const TONE_MAP: Record<AccentTone, { value: string; dot: string }> = {
  cyan: { value: "text-[#FAFAFA]", dot: "bg-[#38BDF8]" },
  violet: { value: "text-[#FAFAFA]", dot: "bg-[#A78BFA]" },
  green: { value: "text-[#34D399]", dot: "bg-[#34D399]" },
  amber: { value: "text-[#FBBF24]", dot: "bg-[#FBBF24]" },
  coral: { value: "text-[#FB7185]", dot: "bg-[#FB7185]" },
  blue: { value: "text-[#FAFAFA]", dot: "bg-[#60A5FA]" },
  neutral: { value: "text-[#FAFAFA]", dot: "bg-[#52525B]" },
};

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  formula?: string;
  tone?: AccentTone;
  className?: string;
}

export function MetricCard({
  label,
  value,
  sublabel,
  formula,
  tone = "neutral",
  className,
}: MetricCardProps) {
  const styles = TONE_MAP[tone];
  return (
    <div
      className={cn(
        "rounded-xl border border-[#27272A] bg-[#111114] px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition-colors hover:border-[#3F3F46]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
          {label}
        </span>
        <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", styles.dot)} aria-hidden="true" />
      </div>
      <div className={cn("mt-2 font-mono-num text-2xl font-semibold tracking-tight", styles.value)}>
        {value}
      </div>
      {(sublabel || formula) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#A1A1AA]">
          {sublabel && <span className="truncate">{sublabel}</span>}
          {formula && <span className="font-mono text-[10px] text-[#71717A] shrink-0">{formula}</span>}
        </div>
      )}
    </div>
  );
}
