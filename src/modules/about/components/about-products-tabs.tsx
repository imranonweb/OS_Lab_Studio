"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Download,
  GitCompareArrows,
  Layers,
  MemoryStick,
  PlayCircle,
  Sliders,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type ProductTabId = "cpu" | "memory" | "paging" | "comparison";

interface ProductSpec {
  id: ProductTabId;
  tabLabel: string;
  title: string;
  tagline: string;
  href: string;
  ctaLabel: string;
  icon: typeof Cpu;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  algorithms: string[];
  capabilities: string[];
  outputs: string[];
}

const PRODUCTS: ProductSpec[] = [
  {
    id: "cpu",
    tabLabel: "CPU Scheduling",
    title: "CPU Scheduling Visualizer",
    tagline:
      "Model how an operating system dispatches ready processes across time, handles idle gaps, and balances waiting vs. response times.",
    href: "/cpu/",
    ctaLabel: "Open CPU Scheduling",
    icon: Cpu,
    accentText: "text-[#38BDF8]",
    accentBg: "bg-[#38BDF8]/10",
    accentBorder: "border-[#38BDF8]/30",
    algorithms: [
      "First Come First Serve (FCFS)",
      "Shortest Job First (Non-preemptive)",
      "Priority Scheduling (Non-preemptive)",
      "Round Robin (Preemptive)",
    ],
    capabilities: [
      "Add, edit, or remove processes with custom arrival time, burst time, and priority",
      "Configure Round Robin time quantum and inspect preemption boundaries",
      "Step forward, backward, pause, or replay the interactive Gantt chart at 0.5x–4x speed",
      "Test classic scenarios like the Convoy Effect and CPU idle intervals with one click",
    ],
    outputs: [
      "Scaled interactive Gantt chart with live process state badges",
      "Completion (CT), Turnaround (TAT), Waiting (WT), and Response Time (RT)",
      "CPU Utilization, Throughput, and downloadable CSV / JSON reports",
    ],
  },
  {
    id: "memory",
    tabLabel: "Memory Management",
    title: "Fixed-Partition Memory Simulator",
    tagline:
      "Visualize how contiguous fixed partitions are scanned and assigned to incoming memory requests, revealing internal fragmentation.",
    href: "/memory/",
    ctaLabel: "Open Memory Management",
    icon: MemoryStick,
    accentText: "text-[#A78BFA]",
    accentBg: "bg-[#A78BFA]/10",
    accentBorder: "border-[#A78BFA]/30",
    algorithms: ["First Fit", "Best Fit", "Worst Fit"],
    capabilities: [
      "Define custom partition sizes and process memory requests in KB",
      "Watch partitions get scanned and claimed step-by-step during playback",
      "Distinguish used process memory, internal fragmentation, and free blocks visually",
      "Identify unallocated requests immediately when no free partition fits",
    ],
    outputs: [
      "Proportional visual memory map with hatched internal fragmentation zones",
      "Allocated vs. unallocated counts, total internal fragmentation, and memory utilization",
      "Per-process block scan count and downloadable CSV / JSON reports",
    ],
  },
  {
    id: "paging",
    tabLabel: "Page Replacement",
    title: "Virtual Memory Page Replacement",
    tagline:
      "Trace every page reference through physical frames to compare hit rates, victim evictions, and anomalies across frame sizes.",
    href: "/paging/",
    ctaLabel: "Open Page Replacement",
    icon: Layers,
    accentText: "text-[#34D399]",
    accentBg: "bg-[#34D399]/10",
    accentBorder: "border-[#34D399]/30",
    algorithms: ["FIFO", "LRU", "Optimal (Belady's MIN)"],
    capabilities: [
      "Enter custom page reference strings or edit page chips interactively",
      "Adjust physical frame counts from 1 to 16 to explore Belady's Anomaly",
      "Step forward, backward, jump to any column, or animate playback at 0.5x–4x speed",
      "Track live running fault rate alongside physical frame snapshots at every step",
    ],
    outputs: [
      "Synchronized physical frame stack + clickable frame-by-frame execution matrix",
      "Total page hits, total page faults, hit ratio, and fault ratio",
      "Exact evicted victim page per fault and downloadable CSV / JSON reports",
    ],
  },
  {
    id: "comparison",
    tabLabel: "Comparison Lab",
    title: "Side-by-Side Comparison Lab",
    tagline:
      "Run all algorithms in a domain on the exact same dataset to see trade-offs clearly without guessing which policy fits a workload.",
    href: "/comparison/",
    ctaLabel: "Open Comparison Lab",
    icon: GitCompareArrows,
    accentText: "text-[#FBBF24]",
    accentBg: "bg-[#FBBF24]/10",
    accentBorder: "border-[#FBBF24]/30",
    algorithms: [
      "CPU: FCFS vs. SJF vs. Priority vs. Round Robin",
      "Memory: First Fit vs. Best Fit vs. Worst Fit",
      "Paging: FIFO vs. LRU vs. Optimal",
    ],
    capabilities: [
      "Switch between CPU, Memory, and Paging comparison workspaces",
      "Edit one shared dataset and benchmark every algorithm on identical inputs",
      "Spot metric-specific leaders (lowest wait, fewest faults, least fragmentation)",
      "Read tailored trade-off summaries explaining why different policies win on different metrics",
    ],
    outputs: [
      "Interactive side-by-side comparison bar charts",
      "Structured comparison tables with metric-specific leader badges",
      "Downloadable CSV and JSON benchmark exports",
    ],
  },
];

const CORE_CAPABILITIES = [
  {
    icon: PlayCircle,
    title: "Run on Demand",
    description: "Configure your exact inputs first—nothing runs until you click Run.",
  },
  {
    icon: Sliders,
    title: "Control Every Step",
    description: "Play, pause, step backward or forward, and adjust animation speed (0.5x–4x).",
  },
  {
    icon: GitCompareArrows,
    title: "Fair Comparisons",
    description: "Test competing algorithms against identical workloads and inspect trade-offs.",
  },
  {
    icon: Download,
    title: "Export Results",
    description: "Download structured CSV and JSON outputs for lab reports and study notes.",
  },
];

export function AboutProductsTabs() {
  const [activeTab, setActiveTab] = useState<ProductTabId>("cpu");
  const current = PRODUCTS.find((p) => p.id === activeTab) ?? PRODUCTS[0];
  const ActiveIcon = current.icon;

  return (
    <div className="space-y-8">
      {/* What You Can Do — 4 equal capability cards (Law of Similarity & Proximity) */}
      <section aria-labelledby="capabilities-heading" className="space-y-3">
        <h2
          id="capabilities-heading"
          className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]"
        >
          What You Can Do
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-xl border border-[#27272A] bg-[#111114] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
              >
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B] text-[#FAFAFA]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-sm font-semibold text-[#FAFAFA]">{cap.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{cap.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Products — Organized Interactive Tabs (Progressive Disclosure + Miller's Law) */}
      <section aria-labelledby="products-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="products-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]"
            >
              Main Products
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Select a workspace to explore what it simulates and measures.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="OS Lab Studio products"
            className="flex flex-wrap gap-1.5 rounded-xl border border-[#27272A] bg-[#0D0D10] p-1"
          >
            {PRODUCTS.map((product) => {
              const Icon = product.icon;
              const selected = product.id === activeTab;
              return (
                <button
                  key={product.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`product-panel-${product.id}`}
                  id={`product-tab-${product.id}`}
                  onClick={() => setActiveTab(product.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer",
                    selected
                      ? "bg-[#222226] text-[#FAFAFA] ring-1 ring-inset ring-[#3F3F46]"
                      : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-[#FAFAFA]"
                  )}
                >
                  <Icon
                    className={cn("h-3.5 w-3.5", selected ? product.accentText : "text-[#A1A1AA]")}
                    aria-hidden="true"
                  />
                  <span>{product.tabLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Product Detail Region (Law of Common Region) */}
        <div
          role="tabpanel"
          id={`product-panel-${current.id}`}
          aria-labelledby={`product-tab-${current.id}`}
          key={current.id}
          className="rounded-xl border border-[#27272A] bg-[#111114] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] animate-os-enter space-y-6"
        >
          <div className="flex flex-col gap-4 border-b border-[#27272A] pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <div
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center rounded-lg border",
                    current.accentBg,
                    current.accentBorder,
                    current.accentText
                  )}
                >
                  <ActiveIcon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-[#FAFAFA]">
                  {current.title}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-[#A1A1AA]">{current.tagline}</p>
            </div>

            <Button asChild className="shrink-0">
              <Link href={current.href}>
                {current.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Capabilities */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                What You Can Do
              </h4>
              <ul className="space-y-2.5 text-xs leading-relaxed text-[#FAFAFA]/90">
                {current.capabilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2
                      className={cn("h-4 w-4 shrink-0 mt-0.5", current.accentText)}
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Included Algorithms & Outputs */}
            <div className="space-y-5">
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Included Algorithms
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {current.algorithms.map((alg) => (
                    <Badge key={alg} variant="default" className="font-mono text-[11px] py-1">
                      {alg}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  What You Get
                </h4>
                <ul className="space-y-1.5 text-xs text-[#A1A1AA] list-disc pl-4">
                  {current.outputs.map((out) => (
                    <li key={out}>{out}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
