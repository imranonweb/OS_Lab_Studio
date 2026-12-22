import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  GitCompareArrows,
  Layers,
  MemoryStick,
  Binary,
  ShieldCheck,
  TerminalSquare,
  Zap,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RecentRunsPanel } from "@/components/dashboard/recent-runs";

const CORE_MODULES = [
  {
    title: "CPU Scheduling",
    href: "/cpu/",
    icon: Cpu,
    accent: "text-[#55D6E8] border-[#55D6E8]/30 bg-[#55D6E8]/10",
    algorithms: ["FCFS", "SJF (Non-preemptive)", "Priority", "Round Robin"],
    description:
      "Inspect arrival-aware execution traces, CPU idle intervals, interactive Gantt playback, and per-process CT, TAT, WT, and RT metrics.",
  },
  {
    title: "Memory Management",
    href: "/memory/",
    icon: MemoryStick,
    accent: "text-[#A78BFA] border-[#A78BFA]/30 bg-[#A78BFA]/10",
    algorithms: ["First Fit", "Best Fit", "Worst Fit"],
    description:
      "Simulate fixed-partition allocation with proportional memory maps, internal fragmentation visualization, and partition scan telemetry.",
  },
  {
    title: "Page Replacement",
    href: "/paging/",
    icon: Layers,
    accent: "text-[#4ADEB3] border-[#4ADEB3]/30 bg-[#4ADEB3]/10",
    algorithms: ["FIFO", "LRU", "Optimal"],
    description:
      "Step forward and backward through real C-recorded frame snapshots, page hits, victim evictions, and Belady's Anomaly experiments.",
  },
];

const QUICK_EXPERIMENTS = [
  {
    label: "Convoy Effect in FCFS vs SJF",
    module: "CPU",
    detail: "Long initial burst followed by short jobs",
    href: "/cpu/?preset=convoy",
  },
  {
    label: "Silberschatz 5-Partition Benchmark",
    module: "Memory",
    detail: "[100, 500, 200, 300, 600] KB vs 4 requests",
    href: "/memory/?preset=classic",
  },
  {
    label: "Belady's Anomaly (FIFO)",
    module: "Paging",
    detail: "1,2,3,4,1,2,5,1,2,3,4,5 — 3 vs 4 frames",
    href: "/paging/?preset=belady",
  },
  {
    label: "All-Algorithm CPU Benchmark",
    module: "Compare",
    detail: "Compare FCFS, SJF, Priority & RR identically",
    href: "/comparison/?domain=cpu",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Hero / Technical Workbench Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#27364D] bg-[#111A2E] bg-blueprint-grid p-6 sm:p-8">
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan" className="font-mono text-[10px] uppercase tracking-wider">
                C11 Engine · Emscripten WASM
              </Badge>
              <Badge variant="muted" className="font-mono text-[10px]">
                10 Algorithms · Browser-Native
              </Badge>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight text-[#EAF0F8] sm:text-4xl">
                OS Lab Studio
              </h1>
              <p className="font-mono text-sm text-[#55D6E8] tracking-wide">
                Understand. Simulate. Visualize.
              </p>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-[#9AAAC0]">
              An interactive Operating Systems simulator where every scheduling, memory allocation,
              and page replacement algorithm runs as real compiled{" "}
              <span className="font-mono text-[#EAF0F8]">C11</span> inside your browser via{" "}
              <span className="font-mono text-[#EAF0F8]">WebAssembly</span>—zero backend servers,
              zero duplicated JavaScript math.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link href="/cpu/">
                  Launch CPU Simulator
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/comparison/">
                  <GitCompareArrows className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
                  Open Comparison Lab
                </Link>
              </Button>
            </div>
          </div>

          {/* Real Architecture Pipeline Card */}
          <div className="rounded-lg border border-[#27364D] bg-[#0B1020]/95 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#27364D] pb-2.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#9AAAC0]">
                Execution Pipeline
              </span>
              <span className="font-mono text-[10px] text-[#4ADEB3]">No JS Fallback</span>
            </div>

            <ol className="space-y-2.5 text-xs">
              <li className="flex items-start gap-2.5">
                <TerminalSquare className="h-4 w-4 shrink-0 text-[#55D6E8] mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#EAF0F8]">1. C11 Core Engine (<code className="font-mono text-[#55D6E8]">engine/src/</code>)</div>
                  <p className="text-[#9AAAC0]">Pure deterministic C11 compiled natively with GCC and tested via unit suites.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Binary className="h-4 w-4 shrink-0 text-[#A78BFA] mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#EAF0F8]">2. Emscripten WASM (<code className="font-mono text-[#A78BFA]">os_engine.wasm</code>)</div>
                  <p className="text-[#9AAAC0]">Flat typed-array ABI (<code className="font-mono">HEAP32/HEAPF64</code>) with capacity checks &amp; parity verification.</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Zap className="h-4 w-4 shrink-0 text-[#4ADEB3] mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-[#EAF0F8]">3. Interactive Visualizers</div>
                  <p className="text-[#9AAAC0]">Gantt timelines, fixed-partition maps, frame playback, and Recharts comparisons.</p>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* Core Simulator Modules */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="modules-heading" className="text-sm font-semibold uppercase tracking-wider text-[#9AAAC0]">
            Simulator Modules
          </h2>
          <span className="font-mono text-xs text-[#9AAAC0]">3 Domains · 10 C11 Algorithms</span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CORE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link key={mod.href} href={mod.href} className="group block">
                <Card className="h-full transition-colors duration-150 group-hover:border-[#55D6E8]/55 group-hover:bg-[#142038]">
                  <CardContent className="flex h-full flex-col justify-between gap-5 p-5">
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-md border ${mod.accent}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <ArrowRight
                          className="h-4 w-4 text-[#9AAAC0] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#55D6E8]"
                          aria-hidden="true"
                        />
                      </div>

                      <div>
                        <h3 className="text-base font-semibold text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
                          {mod.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#9AAAC0]">
                          {mod.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 border-t border-[#27364D]/70 pt-3">
                      {mod.algorithms.map((alg) => (
                        <span
                          key={alg}
                          className="rounded border border-[#27364D] bg-[#0B1020] px-2 py-0.5 font-mono text-[10px] text-[#9AAAC0]"
                        >
                          {alg}
                        </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Comparison Lab Highlight Band */}
      <section className="rounded-lg border border-[#A78BFA]/30 bg-[#111A2E] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-[#EAF0F8]">
                Algorithm Performance Comparison Lab
              </h2>
              <Badge variant="violet" className="font-mono text-[10px]">
                Identical Inputs
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-[#9AAAC0]">
              Run all algorithms in a domain against the exact same dataset through the C11 engine.
              Compare waiting time, internal fragmentation, or page fault ratios side by side with
              explicit trade-off analysis—no arbitrary composite scores.
            </p>
          </div>
          <Button asChild variant="secondary" className="shrink-0 border-[#A78BFA]/40 hover:border-[#A78BFA]">
            <Link href="/comparison/">
              Compare Algorithms
              <ArrowRight className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Curated Quick-Start Presets */}
      <section aria-labelledby="presets-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="presets-heading" className="text-sm font-semibold uppercase tracking-wider text-[#9AAAC0]">
            Curated OS Lab Experiments
          </h2>
          <span className="text-xs text-[#9AAAC0]">One-click preloaded datasets</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_EXPERIMENTS.map((exp) => (
            <Link
              key={exp.href}
              href={exp.href}
              className="group rounded-lg border border-[#27364D] bg-[#111A2E] p-4 transition-colors hover:border-[#55D6E8]/50 hover:bg-[#17243A]/70"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="muted" className="font-mono text-[10px] uppercase">
                  {exp.module}
                </Badge>
                <ArrowRight className="h-3.5 w-3.5 text-[#9AAAC0] group-hover:text-[#55D6E8]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-sm font-medium text-[#EAF0F8] group-hover:text-[#55D6E8] transition-colors">
                {exp.label}
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#9AAAC0]">{exp.detail}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Real Browser Local History (shown only after user runs simulations) */}
      <RecentRunsPanel />

      {/* Academic Scope Note */}
      <footer className="flex flex-col gap-2 rounded-lg border border-[#27364D]/70 bg-[#0E1526] px-4 py-3 text-xs text-[#9AAAC0] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#4ADEB3] shrink-0" aria-hidden="true" />
          <span>
            Educational simulator powered by C11 + Emscripten WebAssembly. Not a kernel or production OS scheduler.
          </span>
        </div>
        <Link href="/about/" className="font-mono text-[#55D6E8] hover:underline shrink-0">
          Read Architecture &amp; Limitations →
        </Link>
      </footer>
    </div>
  );
}
