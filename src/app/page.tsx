import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Binary,
  BookOpen,
  Cpu,
  GitCompareArrows,
  Layers,
  MemoryStick,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RecentRunsPanel } from "@/components/dashboard/recent-runs";

const PRESET_CHIPS = [
  { label: "Convoy Effect", tag: "CPU", href: "/cpu/?preset=convoy" },
  { label: "5-Block Benchmark", tag: "MEM", href: "/memory/?preset=classic" },
  { label: "Belady's Anomaly", tag: "PAGE", href: "/paging/?preset=belady" },
  { label: "4-Algo CPU Race", tag: "CMP", href: "/comparison/?domain=cpu" },
];

export default function HomePage() {
  return (
    <div className="space-y-8 pb-4">
      {/* =================================================================
          HERO SECTION — Clean, punchy, visual-first
         ================================================================= */}
      <section className="relative overflow-hidden rounded-2xl border border-[#27364D] bg-[#0F172A] px-6 py-12 sm:px-10 sm:py-16 lg:py-20">
        {/* Subtle radial glow & dot grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-blueprint-grid opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[640px] -translate-x-1/2 rounded-full bg-[#55D6E8]/10 blur-3xl"
        />

        <div className="relative z-10 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          {/* Left: Minimal Copy + CTAs */}
          <div className="space-y-6 text-center lg:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              <Badge variant="cyan" className="rounded-full px-3 py-1 font-mono text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#55D6E8] animate-pulse" aria-hidden="true" />
                C11 → WebAssembly
              </Badge>
              <Badge variant="muted" className="rounded-full px-3 py-1 font-mono text-[11px]">
                10 Algorithms
              </Badge>
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-[#EAF0F8] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Understand. Simulate.
              <span className="block bg-gradient-to-r from-[#55D6E8] via-[#60A5FA] to-[#A78BFA] bg-clip-text text-transparent">
                Visualize OS Concepts.
              </span>
            </h1>

            <p className="mx-auto max-w-md text-sm text-[#9AAAC0] sm:text-base lg:mx-0">
              Interactive CPU, memory, and paging simulations executed directly in your browser.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 lg:justify-start">
              <Button asChild size="lg" className="rounded-full px-6">
                <Link href="/cpu/">
                  Launch Simulator
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg" className="rounded-full px-6">
                <Link href="/comparison/">
                  <GitCompareArrows className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  Comparison Lab
                </Link>
              </Button>
            </div>
          </div>

          {/* Right: Live Stylized Visual Workbench Preview */}
          <div
            aria-hidden="true"
            className="mx-auto w-full max-w-md rounded-xl border border-[#27364D] bg-[#0B1020]/95 p-4 shadow-2xl shadow-black/40"
          >
            {/* Mini Window Chrome */}
            <div className="mb-4 flex items-center justify-between border-b border-[#27364D]/80 pb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#FB7185]/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF63]/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#4ADEB3]/70" />
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#9AAAC0]">
                os_engine.wasm
              </span>
            </div>

            <div className="space-y-4">
              {/* Mini Gantt Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#9AAAC0]">
                  <span>CPU Gantt</span>
                  <span className="text-[#55D6E8]">RR · Q=2</span>
                </div>
                <div className="flex h-8 w-full overflow-hidden rounded-md border border-[#27364D] bg-[#111A2E]">
                  <div className="flex w-[26%] items-center justify-center border-r border-[#27364D] bg-[#55D6E8]/20 font-mono text-[10px] font-semibold text-[#55D6E8] animate-os-gantt-grow">
                    P1
                  </div>
                  <div
                    className="flex w-[22%] items-center justify-center border-r border-[#27364D] bg-[#A78BFA]/20 font-mono text-[10px] font-semibold text-[#A78BFA] animate-os-gantt-grow"
                    style={{ animationDelay: "120ms" }}
                  >
                    P2
                  </div>
                  <div
                    className="flex w-[12%] items-center justify-center border-r border-[#27364D] bg-hatch-idle font-mono text-[9px] text-[#9AAAC0] animate-os-gantt-grow"
                    style={{ animationDelay: "220ms" }}
                  >
                    IDLE
                  </div>
                  <div
                    className="flex w-[20%] items-center justify-center border-r border-[#27364D] bg-[#4ADEB3]/20 font-mono text-[10px] font-semibold text-[#4ADEB3] animate-os-gantt-grow"
                    style={{ animationDelay: "320ms" }}
                  >
                    P3
                  </div>
                  <div
                    className="flex w-[20%] items-center justify-center bg-[#FBBF63]/20 font-mono text-[10px] font-semibold text-[#FBBF63] animate-os-gantt-grow"
                    style={{ animationDelay: "420ms" }}
                  >
                    P4
                  </div>
                </div>
              </div>

              {/* Mini Memory Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#9AAAC0]">
                  <span>Fixed Partition</span>
                  <span className="text-[#FBBF63]">Internal Frag</span>
                </div>
                <div className="flex h-7 w-full overflow-hidden rounded-md border border-[#27364D] bg-[#111A2E]">
                  <div
                    className="flex w-[68%] items-center justify-center border-r border-dashed border-[#FBBF63]/70 bg-[#A78BFA]/20 font-mono text-[10px] font-medium text-[#A78BFA] animate-os-bar-grow"
                    style={{ animationDelay: "180ms" }}
                  >
                    Used
                  </div>
                  <div
                    className="flex w-[32%] items-center justify-center bg-hatch-frag font-mono text-[9px] text-[#FBBF63] animate-os-bar-grow"
                    style={{ animationDelay: "360ms" }}
                  >
                    Frag
                  </div>
                </div>
              </div>

              {/* Mini Page Frame Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#9AAAC0]">
                  <span>Page Frames</span>
                  <span className="text-[#4ADEB3]">Hit / Fault</span>
                </div>
                <div className="grid grid-cols-5 gap-1.5 font-mono text-[11px] font-semibold">
                  {[
                    { p: "7", hit: false },
                    { p: "0", hit: false },
                    { p: "1", hit: false },
                    { p: "0", hit: true },
                    { p: "2", hit: false },
                  ].map((item, i) => (
                    <div
                      key={i}
                      style={{ animationDelay: `${i * 75}ms` }}
                      className={`flex flex-col items-center rounded border py-1.5 animate-os-page-enter ${
                        item.hit
                          ? "border-[#4ADEB3]/50 bg-[#4ADEB3]/12 text-[#4ADEB3]"
                          : "border-[#FB7185]/45 bg-[#FB7185]/10 text-[#FB7185]"
                      }`}
                    >
                      <span>{item.p}</span>
                      <span className="text-[8px] opacity-80">{item.hit ? "H" : "F"}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          ASYMMETRIC BENTO GRID
         ================================================================= */}
      <section aria-label="Simulator modules bento grid" className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* BENTO 1: CPU Scheduling (Large 7-col) */}
        <Link
          href="/cpu/"
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#27364D] bg-[#111A2E] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#55D6E8]/60 md:col-span-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#55D6E8]/30 bg-[#55D6E8]/10 text-[#55D6E8]">
                <Cpu className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="pt-2 text-xl font-semibold tracking-tight text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
                CPU Scheduling
              </h2>
              <p className="text-xs text-[#9AAAC0]">
                Interactive Gantt playback &amp; queue metrics.
              </p>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-[#9AAAC0] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#55D6E8]" aria-hidden="true" />
          </div>

          {/* Mini Gantt Graphic */}
          <div aria-hidden="true" className="my-6 flex h-11 w-full overflow-hidden rounded-lg border border-[#27364D] bg-[#0B1020]">
            <div className="flex w-[30%] items-center justify-center border-r border-[#27364D] bg-[#55D6E8]/18 font-mono text-xs font-semibold text-[#55D6E8] transition-colors group-hover:bg-[#55D6E8]/28">
              P1
            </div>
            <div className="flex w-[20%] items-center justify-center border-r border-[#27364D] bg-[#A78BFA]/18 font-mono text-xs font-semibold text-[#A78BFA]">
              P2
            </div>
            <div className="flex w-[15%] items-center justify-center border-r border-[#27364D] bg-[#4ADEB3]/18 font-mono text-xs font-semibold text-[#4ADEB3]">
              P3
            </div>
            <div className="flex w-[13%] items-center justify-center border-r border-[#27364D] bg-hatch-idle font-mono text-[10px] text-[#9AAAC0]">
              IDLE
            </div>
            <div className="flex w-[22%] items-center justify-center bg-[#FBBF63]/18 font-mono text-xs font-semibold text-[#FBBF63]">
              P4
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["FCFS", "SJF", "Priority", "Round Robin"].map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#27364D] bg-[#0B1020] px-2.5 py-1 font-mono text-[11px] text-[#9AAAC0]"
              >
                {tag}
              </span>
            ))}
          </div>
        </Link>

        {/* BENTO 2: Comparison Lab (5-col violet highlight) */}
        <Link
          href="/comparison/"
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#A78BFA]/35 bg-[#111A2E] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A78BFA]/80 md:col-span-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#A78BFA]/35 bg-[#A78BFA]/12 text-[#A78BFA]">
                <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="pt-2 text-xl font-semibold tracking-tight text-[#EAF0F8] group-hover:text-[#A78BFA] transition-colors">
                Comparison Lab
              </h2>
              <p className="text-xs text-[#9AAAC0]">
                Identical datasets. Side-by-side trade-offs.
              </p>
            </div>
            <Badge variant="violet" className="font-mono text-[10px]">Lab</Badge>
          </div>

          {/* Mini Rising Bar Chart Graphic */}
          <div aria-hidden="true" className="my-6 flex h-16 items-end gap-2.5 rounded-lg border border-[#27364D] bg-[#0B1020] px-4 pt-4 pb-0">
            <div className="h-[88%] flex-1 rounded-t bg-[#FB7185]/65 transition-all duration-300 group-hover:h-[94%]" />
            <div className="h-[46%] flex-1 rounded-t bg-[#4ADEB3]/75 transition-all duration-300 group-hover:h-[52%]" />
            <div className="h-[68%] flex-1 rounded-t bg-[#A78BFA]/75 transition-all duration-300 group-hover:h-[74%]" />
            <div className="h-[58%] flex-1 rounded-t bg-[#55D6E8]/75 transition-all duration-300 group-hover:h-[64%]" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["CPU", "Memory", "Paging"].map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#A78BFA]/30 bg-[#A78BFA]/8 px-2.5 py-1 font-mono text-[11px] text-[#A78BFA]"
              >
                {tag}
              </span>
            ))}
          </div>
        </Link>

        {/* BENTO 3: Memory Management (5-col) */}
        <Link
          href="/memory/"
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#27364D] bg-[#111A2E] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A78BFA]/60 md:col-span-5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#A78BFA]/30 bg-[#A78BFA]/10 text-[#A78BFA]">
                <MemoryStick className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="pt-2 text-xl font-semibold tracking-tight text-[#EAF0F8] group-hover:text-[#A78BFA] transition-colors">
                Memory Map
              </h2>
              <p className="text-xs text-[#9AAAC0]">
                Fixed partitions &amp; internal fragmentation.
              </p>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-[#9AAAC0] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#A78BFA]" aria-hidden="true" />
          </div>

          {/* Mini Partition Stack Graphic */}
          <div aria-hidden="true" className="my-6 space-y-2 rounded-lg border border-[#27364D] bg-[#0B1020] p-3">
            <div className="flex h-4 w-[92%] overflow-hidden rounded border border-[#27364D]">
              <div className="w-[70%] bg-[#55D6E8]/25 border-r border-dashed border-[#FBBF63]/70" />
              <div className="w-[30%] bg-hatch-frag" />
            </div>
            <div className="flex h-4 w-[66%] overflow-hidden rounded border border-[#27364D]">
              <div className="w-[85%] bg-[#4ADEB3]/25 border-r border-dashed border-[#FBBF63]/70" />
              <div className="w-[15%] bg-hatch-frag" />
            </div>
            <div className="flex h-4 w-[48%] overflow-hidden rounded border border-[#27364D] bg-[#111A2E]" />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["First Fit", "Best Fit", "Worst Fit"].map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#27364D] bg-[#0B1020] px-2.5 py-1 font-mono text-[11px] text-[#9AAAC0]"
              >
                {tag}
              </span>
            ))}
          </div>
        </Link>

        {/* BENTO 4: Page Replacement (Large 7-col) */}
        <Link
          href="/paging/"
          className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#27364D] bg-[#111A2E] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#4ADEB3]/60 md:col-span-7"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#4ADEB3]/30 bg-[#4ADEB3]/10 text-[#4ADEB3]">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="pt-2 text-xl font-semibold tracking-tight text-[#EAF0F8] group-hover:text-[#4ADEB3] transition-colors">
                Page Replacement
              </h2>
              <p className="text-xs text-[#9AAAC0]">
                Animated frame stacks &amp; Belady&apos;s Anomaly traces.
              </p>
            </div>
            <ArrowUpRight className="h-5 w-5 shrink-0 text-[#9AAAC0] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4ADEB3]" aria-hidden="true" />
          </div>

          {/* Mini Page Matrix Graphic */}
          <div aria-hidden="true" className="my-6 grid grid-cols-7 gap-2 rounded-lg border border-[#27364D] bg-[#0B1020] p-3 font-mono text-[11px]">
            {[
              { p: 7, s: "F" },
              { p: 0, s: "F" },
              { p: 1, s: "F" },
              { p: 2, s: "F" },
              { p: 0, s: "H" },
              { p: 3, s: "F" },
              { p: 0, s: "H" },
            ].map((cell, i) => (
              <div
                key={i}
                className={`flex flex-col items-center rounded-md border py-2 ${
                  cell.s === "H"
                    ? "border-[#4ADEB3]/45 bg-[#4ADEB3]/12 text-[#4ADEB3]"
                    : "border-[#27364D] bg-[#111A2E] text-[#EAF0F8]"
                }`}
              >
                <span className="font-semibold">{cell.p}</span>
                <span
                  className={`mt-0.5 text-[9px] font-bold ${
                    cell.s === "H" ? "text-[#4ADEB3]" : "text-[#FB7185]"
                  }`}
                >
                  {cell.s}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["FIFO", "LRU", "Optimal"].map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-[#27364D] bg-[#0B1020] px-2.5 py-1 font-mono text-[11px] text-[#9AAAC0]"
              >
                {tag}
              </span>
            ))}
          </div>
        </Link>

        {/* BENTO 5: Quick Experiments (4-col) */}
        <div className="rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9AAAC0]">
            <Sparkles className="h-3.5 w-3.5 text-[#FBBF63]" aria-hidden="true" />
            Quick Presets
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {PRESET_CHIPS.map((preset) => (
              <Link
                key={preset.href}
                href={preset.href}
                className="group flex items-center justify-between rounded-lg border border-[#27364D] bg-[#0B1020] px-3 py-2 text-xs transition-colors hover:border-[#55D6E8]/50"
              >
                <span className="font-medium text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
                  {preset.label}
                </span>
                <span className="font-mono text-[10px] text-[#9AAAC0]">{preset.tag}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* BENTO 6: WASM Pipeline (4-col) */}
        <div className="flex flex-col justify-between rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-4 gap-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9AAAC0]">
              <Binary className="h-3.5 w-3.5 text-[#55D6E8]" aria-hidden="true" />
              Engine Pipeline
            </span>
            <Badge variant="green" className="font-mono text-[10px]">0 JS Math</Badge>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#27364D] bg-[#0B1020] p-4 font-mono text-xs">
            <div className="rounded border border-[#55D6E8]/40 bg-[#55D6E8]/10 px-2.5 py-1.5 text-[#55D6E8] font-semibold">
              C11
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[#9AAAC0]" aria-hidden="true" />
            <div className="rounded border border-[#A78BFA]/40 bg-[#A78BFA]/10 px-2.5 py-1.5 text-[#A78BFA] font-semibold">
              emcc
            </div>
            <ArrowRight className="h-3.5 w-3.5 text-[#9AAAC0]" aria-hidden="true" />
            <div className="rounded border border-[#4ADEB3]/40 bg-[#4ADEB3]/10 px-2.5 py-1.5 text-[#4ADEB3] font-semibold">
              WASM
            </div>
          </div>

          <p className="font-mono text-[11px] text-[#9AAAC0]">
            Native GCC parity verified across all 10 algorithms.
          </p>
        </div>

        {/* BENTO 7: Architecture & Docs (4-col) */}
        <Link
          href="/about/"
          className="group flex flex-col justify-between rounded-xl border border-[#27364D] bg-[#111A2E] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#55D6E8]/50 md:col-span-4 gap-4"
        >
          <div className="flex items-start justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9AAAC0]">
              <BookOpen className="h-3.5 w-3.5 text-[#60A5FA]" aria-hidden="true" />
              Docs &amp; Specs
            </span>
            <ArrowUpRight className="h-4 w-4 text-[#9AAAC0] group-hover:text-[#55D6E8]" aria-hidden="true" />
          </div>

          <div>
            <div className="text-base font-semibold text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
              Architecture &amp; ABI
            </div>
            <p className="mt-1 text-xs text-[#9AAAC0]">
              Memory layout, formulas &amp; scope.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
            {["Next.js", "TypeScript", "Tailwind", "Recharts"].map((t) => (
              <span key={t} className="rounded border border-[#27364D] bg-[#0B1020] px-2 py-0.5 text-[#9AAAC0]">
                {t}
              </span>
            ))}
          </div>
        </Link>
      </section>

      {/* Optional Local History Strip (only appears after user runs simulations) */}
      <RecentRunsPanel />
    </div>
  );
}
