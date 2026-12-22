"use client";

import { usePathname } from "next/navigation";
import { Menu, CheckCircle2, AlertTriangle, Loader2, Cpu } from "lucide-react";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { NAV_ITEMS, isRouteActive } from "./nav-items";

interface AppHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const pathname = usePathname() ?? "/";
  const { status, telemetry } = useWasmEngine();
  const activeNav = NAV_ITEMS.find((item) => isRouteActive(pathname, item.href)) ?? NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#27364D] bg-[#0B1020]/90 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#27364D] bg-[#111A2E] text-[#EAF0F8] hover:bg-[#17243A] lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#9AAAC0]">OS Lab Studio</span>
          <span className="hidden sm:inline text-[#27364D]">/</span>
          <span className="font-medium text-[#EAF0F8] truncate">{activeNav.label}</span>
        </div>
      </div>

      {/* Live Browser-WASM Execution Indicator */}
      <div className="flex items-center gap-2.5">
        <div
          className="hidden sm:flex items-center gap-2 rounded-md border border-[#27364D] bg-[#111A2E] px-2.5 py-1 text-xs"
          aria-live="polite"
        >
          <Cpu className="h-3.5 w-3.5 text-[#55D6E8]" aria-hidden="true" />
          <span className="text-[#9AAAC0]">Engine:</span>
          {status === "ready" && (
            <span className="inline-flex items-center gap-1 font-mono text-[#4ADEB3]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              C11→WASM
              {telemetry.lastExecutionMs !== null && (
                <span className="text-[#9AAAC0] ml-1">
                  ({telemetry.lastExecutionMs.toFixed(2)}ms)
                </span>
              )}
            </span>
          )}
          {status === "loading" && (
            <span className="inline-flex items-center gap-1 font-mono text-[#55D6E8]">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Initializing...
            </span>
          )}
          {status === "error" && (
            <span className="inline-flex items-center gap-1 font-mono text-[#FB7185]">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              Init Error
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
