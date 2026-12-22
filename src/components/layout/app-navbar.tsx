"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Menu,
  RefreshCw,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useWasmEngine } from "@/hooks/use-wasm-engine";
import { BrandLogo } from "./brand-logo";
import { NAV_ITEMS, isRouteActive } from "./nav-items";

export function AppNavbar() {
  const pathname = usePathname() ?? "/";
  const { status, telemetry, retry } = useWasmEngine();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close drawer on route change
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const statusPill = (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-[#27364D] bg-[#111A2E] px-2.5 py-1 text-[11px] font-mono"
      aria-live="polite"
    >
      {status === "ready" && (
        <>
          <span className="h-1.5 w-1.5 rounded-full bg-[#4ADEB3]" aria-hidden="true" />
          <span className="text-[#4ADEB3]">WASM Ready</span>
          {telemetry.lastExecutionMs !== null && (
            <span className="text-[#9AAAC0] tabular-nums">
              {telemetry.lastExecutionMs.toFixed(1)}ms
            </span>
          )}
        </>
      )}
      {status === "loading" && (
        <>
          <Loader2 className="h-3 w-3 animate-spin text-[#55D6E8]" aria-hidden="true" />
          <span className="text-[#55D6E8]">Loading WASM</span>
        </>
      )}
      {status === "error" && (
        <button
          type="button"
          onClick={retry}
          className="inline-flex items-center gap-1 text-[#FB7185] hover:underline cursor-pointer"
        >
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          <span>Retry</span>
          <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#27364D]/90 bg-[#0B1020]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#55D6E8]"
          aria-label="OS Lab Studio Home"
        >
          <BrandLogo />
        </Link>

        {/* Center: Clean Desktop Pill Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 rounded-full border border-[#27364D] bg-[#0E1526]/90 p-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap",
                  active
                    ? "bg-[#17243A] text-[#55D6E8] shadow-sm ring-1 ring-inset ring-[#55D6E8]/30"
                    : "text-[#9AAAC0] hover:bg-[#17243A]/60 hover:text-[#EAF0F8]"
                )}
              >
                {item.shortLabel}
              </Link>
            );
          })}
        </nav>

        {/* Right: Engine Pill + Hamburger Toggle */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:block">{statusPill}</div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#27364D] bg-[#111A2E] text-[#EAF0F8] transition-colors hover:border-[#55D6E8]/50 hover:bg-[#17243A] md:hidden cursor-pointer"
          >
            {menuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Hamburger Drawer */}
      {menuOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#27364D] bg-[#0E1526] md:hidden animate-os-enter"
        >
          <nav aria-label="Mobile navigation" className="mx-auto max-w-[1360px] space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-[#55D6E8]/12 text-[#55D6E8] border border-[#55D6E8]/25 font-medium"
                      : "text-[#9AAAC0] border border-transparent hover:bg-[#17243A] hover:text-[#EAF0F8]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span className="rounded bg-[#17243A] px-1.5 py-0.5 font-mono text-[10px] text-[#9AAAC0]">
                      {item.badge} algos
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="flex items-center justify-between border-t border-[#27364D] px-3 pt-3 mt-2 sm:hidden">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#9AAAC0]">
                Engine
              </span>
              {status === "ready" ? (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4ADEB3]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  C11 · WASM Ready
                </span>
              ) : (
                statusPill
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
