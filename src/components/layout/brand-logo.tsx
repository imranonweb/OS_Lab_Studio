import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Custom geometric logo mark representing overlapping CPU time slices,
 * memory blocks, and page frames inside a dark precision die tile.
 */
export function BrandLogoMark({ className }: { className?: string }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="8"
        fill="#111114"
        stroke="#27272A"
        strokeWidth="1.5"
      />
      {/* Top slice: CPU scheduling bar */}
      <rect x="6.5" y="7.5" width="12" height="4.5" rx="2" fill="#38BDF8" />
      <rect x="20.5" y="7.5" width="5" height="4.5" rx="2" fill="#38BDF8" fillOpacity="0.35" />
      {/* Middle slice: Memory partition allocation */}
      <rect x="6.5" y="13.75" width="7" height="4.5" rx="2" fill="#A78BFA" fillOpacity="0.45" />
      <rect x="15.5" y="13.75" width="10" height="4.5" rx="2" fill="#A78BFA" />
      {/* Bottom slice: Page frame hit slots */}
      <rect x="6.5" y="20" width="5" height="4.5" rx="2" fill="#34D399" />
      <rect x="13.5" y="20" width="5" height="4.5" rx="2" fill="#34D399" fillOpacity="0.5" />
      <rect x="20.5" y="20" width="5" height="4.5" rx="2" fill="#FB7185" fillOpacity="0.85" />
    </svg>
  );
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandLogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-[#FAFAFA]">
            OS Lab <span className="text-[#38BDF8]">Studio</span>
          </span>
          <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-[#A1A1AA]">
            OS Simulator
          </span>
        </span>
      )}
    </span>
  );
}
