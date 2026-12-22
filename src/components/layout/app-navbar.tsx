"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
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
  const { status, retry } = useWasmEngine();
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

  const statusPill = status === "ready" ? null : (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-[#27272A] bg-[#111114] px-2.5 py-1 text-[11px] font-mono"
      aria-live="polite"
    >
      {status === "loading" && (
        <>
          <Loader2 className="h-3 w-3 animate-spin text-[#38BDF8]" aria-hidden="true" />
          <span className="text-[#38BDF8]">Starting engine</span>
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
    <header className="sticky top-0 z-40 border-b border-[#27272A]/80 bg-[#09090B]/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-8">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="justify-self-start rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          aria-label="OS Lab Studio Home"
        >
          <BrandLogo />
        </Link>

        {/* Center: True-centered Desktop Pill Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden justify-self-center md:flex items-center gap-1 rounded-full border border-[#27272A] bg-[#0D0D10]/90 p-1"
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
                    ? "bg-[#222226] text-[#FAFAFA] ring-1 ring-inset ring-[#3F3F46]"
                    : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                )}
              >
                {item.shortLabel}
              </Link>
            );
          })}
        </nav>

        {/* Right: Symmetrical slot (Engine Status when loading/error + Mobile Hamburger) */}
        <div className="flex items-center justify-self-end gap-2.5">
          <div className="hidden sm:block">{statusPill}</div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#27272A] bg-[#111114] text-[#FAFAFA] transition-colors hover:border-[#38BDF8]/50 hover:bg-[#18181B] md:hidden cursor-pointer"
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
          className="border-t border-[#27272A] bg-[#0D0D10] md:hidden animate-os-enter"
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
                      ? "bg-[#38BDF8]/12 text-[#38BDF8] border border-[#38BDF8]/25 font-medium"
                      : "text-[#A1A1AA] border border-transparent hover:bg-[#18181B] hover:text-[#FAFAFA]"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                </Link>
              );
            })}

          </nav>
        </div>
      )}
    </header>
  );
}
