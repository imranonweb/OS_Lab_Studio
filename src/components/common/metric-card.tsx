import React from "react";
import { cn } from "@/lib/utils";

type AccentTone = "cyan" | "violet" | "green" | "amber" | "coral" | "blue" | "neutral";

const TONE_MAP: Record<AccentTone, { border: string; value: string; dot: string }> = {
  cyan: { border: "border-l-[#55D6E8]", value: "text-[#55D6E8]", dot: "bg-[#55D6E8]" },
  violet: { border: "border-l-[#A78BFA]", value: "text-[#A78BFA]", dot: "bg-[#A78BFA]" },
  green: { border: "border-l-[#4ADEB3]", value: "text-[#4ADEB3]", dot: "bg-[#4ADEB3]" },
  amber: { border: "border-l-[#FBBF63]", value: "text-[#FBBF63]", dot: "bg-[#FBBF63]" },
  coral: { border: "border-l-[#FB7185]", value: "text-[#FB7185]", dot: "bg-[#FB7185]" },
  blue: { border: "border-l-[#60A5FA]", value: "text-[#60A5FA]", dot: "bg-[#60A5FA]" },
  neutral: { border: "border-l-[#27364D]", value: "text-[#EAF0F8]", dot: "bg-[#9AAAC0]" },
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
        "rounded-lg border border-[#27364D] border-l-2 bg-[#111A2E] px-4 py-3.5 transition-colors hover:border-[#374C6B]",
        styles.border,
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#9AAAC0]">
          {label}
        </span>
        <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} aria-hidden="true" />
      </div>
      <div className={cn("mt-1.5 font-mono-num text-2xl font-semibold tracking-tight", styles.value)}>
        {value}
      </div>
      {(sublabel || formula) && (
        <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#9AAAC0]">
          {sublabel && <span className="truncate">{sublabel}</span>}
          {formula && <span className="font-mono text-[10px] text-[#9AAAC0]/75 shrink-0">{formula}</span>}
        </div>
      )}
    </div>
  );
}
