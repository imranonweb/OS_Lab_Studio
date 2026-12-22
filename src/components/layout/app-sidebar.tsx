"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, AlertTriangle, Loader2, RefreshCw, Terminal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { NAV_ITEMS, isRouteActive } from "./nav-items";

interface AppSidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function BrandMark() {
  return (
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#55D6E8]/35 bg-[#55D6E8]/10 text-[#55D6E8]">
      <Terminal className="h-4 w-4" aria-hidden="true" />
    </div>
  );
}

export function AppSidebar({ mobileOpen = false, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname() ?? "/";
  const { status, telemetry, retry } = useWasmEngine();

  const navContent = (
    <div className="flex h-full flex-col bg-[#0E1526] border-r border-[#27364D]">
      {/* Brand Header */}
      <div className="flex h-14 items-center justify-between border-b border-[#27364D] px-4">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 group focus-visible:outline-none"
        >
          <BrandMark />
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
              OS Lab Studio
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#9AAAC0]">
              C11 · WebAssembly
            </span>
          </div>
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[#9AAAC0] hover:bg-[#17243A] hover:text-[#EAF0F8] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#9AAAC0]/75">
          Modules
        </div>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onCloseMobile}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex items-center justify-between rounded-md px-2.5 py-2 text-sm transition-colors duration-150",
                    active
                      ? "bg-[#55D6E8]/12 text-[#55D6E8] border border-[#55D6E8]/25 font-medium"
                      : "text-[#9AAAC0] border border-transparent hover:bg-[#17243A]/70 hover:text-[#EAF0F8]"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        active ? "text-[#55D6E8]" : "text-[#9AAAC0] group-hover:text-[#EAF0F8]"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={cn(
                        "ml-2 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px]",
                        active
                          ? "bg-[#55D6E8]/15 text-[#55D6E8]"
                          : "bg-[#17243A] text-[#9AAAC0]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Live WASM Engine Telemetry Footer */}
      <div className="border-t border-[#27364D] p-3">
        <div className="rounded-md border border-[#27364D] bg-[#111A2E] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#9AAAC0]">
              C Engine Runtime
            </span>
            {status === "ready" && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4ADEB3]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ready
              </span>
            )}
            {status === "loading" && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#55D6E8]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                Loading
              </span>
            )}
            {status === "error" && (
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FB7185] hover:underline cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#27364D]/70 pt-2 font-mono text-[11px]">
            <div>
              <div className="text-[#9AAAC0]/70 text-[10px]">ABI</div>
              <div className="text-[#EAF0F8]">
                {telemetry.abiVersion > 0 ? `v${(telemetry.abiVersion / 100).toFixed(1)}` : "—"}
              </div>
            </div>
            <div>
              <div className="text-[#9AAAC0]/70 text-[10px]">Last Run</div>
              <div className="text-[#55D6E8] tabular-nums">
                {telemetry.lastExecutionMs !== null
                  ? `${telemetry.lastExecutionMs.toFixed(2)} ms`
                  : "idle"}
              </div>
            </div>
          </div>

          {status === "error" && (
            <div className="mt-2 flex items-start gap-1.5 rounded bg-[#FB7185]/10 p-1.5 text-[11px] text-[#FB7185]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>WASM failed to initialize</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile & Tablet drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#0B1020]/75 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw]">{navContent}</div>
        </div>
      )}
    </>
  );
}
