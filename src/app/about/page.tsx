import type { Metadata } from "next";
import { ArrowRight, Binary, Cpu, Layers, MemoryStick, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Architecture & Docs",
  description: "How OS Lab Studio runs pure C11 algorithms via Emscripten WebAssembly.",
};

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Architecture"
        title="How It Works"
        description="Pure C11 algorithms compiled to WebAssembly. Zero backend."
      />

      {/* Visual Pipeline Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        {[
          { step: "01", title: "C11 Core", meta: "engine/src/", tone: "border-[#38BDF8]/40 text-[#38BDF8]" },
          { step: "02", title: "GCC Tests", meta: "16/16 pass", tone: "border-[#60A5FA]/40 text-[#60A5FA]" },
          { step: "03", title: "Emscripten ABI", meta: "os_engine.wasm", tone: "border-[#A78BFA]/40 text-[#A78BFA]" },
          { step: "04", title: "Next.js UI", meta: "Static export", tone: "border-[#34D399]/40 text-[#34D399]" },
        ].map((item, idx) => (
          <div
            key={item.step}
            className={`relative rounded-xl border bg-[#111114] p-4 ${item.tone}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] opacity-75">{item.step}</span>
              {idx < 3 && (
                <ArrowRight className="hidden sm:block h-3.5 w-3.5 text-[#A1A1AA]" aria-hidden="true" />
              )}
            </div>
            <div className="mt-2 text-sm font-semibold text-[#FAFAFA]">{item.title}</div>
            <div className="font-mono text-[11px] text-[#A1A1AA]">{item.meta}</div>
          </div>
        ))}
      </div>

      {/* Bento Algorithm & Scope Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 md:col-span-4 space-y-2">
          <Cpu className="h-4 w-4 text-[#38BDF8]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#FAFAFA]">CPU Scheduling</h2>
          <p className="font-mono text-[11px] text-[#A1A1AA]">FCFS · SJF · Priority · RR</p>
          <p className="text-xs text-[#A1A1AA]">Smaller priority = higher. Arrivals enqueue before RR requeue.</p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 md:col-span-4 space-y-2">
          <MemoryStick className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Memory Management</h2>
          <p className="font-mono text-[11px] text-[#A1A1AA]">First Fit · Best Fit · Worst Fit</p>
          <p className="text-xs text-[#A1A1AA]">Fixed-partition model. Internal fragmentation only.</p>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 md:col-span-4 space-y-2">
          <Layers className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#FAFAFA]">Page Replacement</h2>
          <p className="font-mono text-[11px] text-[#A1A1AA]">FIFO · LRU · Optimal</p>
          <p className="text-xs text-[#A1A1AA]">Full per-step frame matrices recorded in C.</p>
        </div>

        {/* Stack Tile */}
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-5 md:col-span-7 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
            <Binary className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
            Stack
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              "C11",
              "GCC",
              "Emscripten",
              "CMake / Make",
              "Next.js 15",
              "React 19",
              "TypeScript",
              "Tailwind v4",
              "Radix UI",
              "Recharts",
              "Vitest",
            ].map((tech) => (
              <Badge key={tech} variant="default" className="font-mono text-[11px] py-1 px-2.5">
                {tech}
              </Badge>
            ))}
          </div>
        </div>

        {/* Scope Tile */}
        <div className="rounded-xl border border-[#FBBF24]/35 bg-[#111114] p-5 md:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Scope &amp; Limits
          </div>
          <ul className="space-y-1 text-xs text-[#A1A1AA] list-disc pl-4">
            <li>Educational simulator — not a kernel.</li>
            <li>Non-preemptive SJF &amp; Priority in v1.</li>
            <li>Caps: 64 procs/blocks, 256 refs, 16 frames.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
