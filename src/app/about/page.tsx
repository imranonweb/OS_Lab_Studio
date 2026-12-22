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
          { step: "01", title: "C11 Core", meta: "engine/src/", tone: "border-[#55D6E8]/40 text-[#55D6E8]" },
          { step: "02", title: "GCC Tests", meta: "16/16 pass", tone: "border-[#60A5FA]/40 text-[#60A5FA]" },
          { step: "03", title: "Emscripten ABI", meta: "os_engine.wasm", tone: "border-[#A78BFA]/40 text-[#A78BFA]" },
          { step: "04", title: "Next.js UI", meta: "Static export", tone: "border-[#4ADEB3]/40 text-[#4ADEB3]" },
        ].map((item, idx) => (
          <div
            key={item.step}
            className={`relative rounded-xl border bg-[#111A2E] p-4 ${item.tone}`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] opacity-75">{item.step}</span>
              {idx < 3 && (
                <ArrowRight className="hidden sm:block h-3.5 w-3.5 text-[#9AAAC0]" aria-hidden="true" />
              )}
            </div>
            <div className="mt-2 text-sm font-semibold text-[#EAF0F8]">{item.title}</div>
            <div className="font-mono text-[11px] text-[#9AAAC0]">{item.meta}</div>
          </div>
        ))}
      </div>

      {/* Bento Algorithm & Scope Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-4 space-y-2">
          <Cpu className="h-4 w-4 text-[#55D6E8]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#EAF0F8]">CPU Scheduling</h2>
          <p className="font-mono text-[11px] text-[#9AAAC0]">FCFS · SJF · Priority · RR</p>
          <p className="text-xs text-[#9AAAC0]">Smaller priority = higher. Arrivals enqueue before RR requeue.</p>
        </div>

        <div className="rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-4 space-y-2">
          <MemoryStick className="h-4 w-4 text-[#A78BFA]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#EAF0F8]">Memory Management</h2>
          <p className="font-mono text-[11px] text-[#9AAAC0]">First Fit · Best Fit · Worst Fit</p>
          <p className="text-xs text-[#9AAAC0]">Fixed-partition model. Internal fragmentation only.</p>
        </div>

        <div className="rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-4 space-y-2">
          <Layers className="h-4 w-4 text-[#4ADEB3]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#EAF0F8]">Page Replacement</h2>
          <p className="font-mono text-[11px] text-[#9AAAC0]">FIFO · LRU · Optimal</p>
          <p className="text-xs text-[#9AAAC0]">Full per-step frame matrices recorded in C.</p>
        </div>

        {/* Stack Tile */}
        <div className="rounded-xl border border-[#27364D] bg-[#111A2E] p-5 md:col-span-7 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9AAAC0]">
            <Binary className="h-3.5 w-3.5 text-[#55D6E8]" aria-hidden="true" />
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
        <div className="rounded-xl border border-[#FBBF63]/35 bg-[#111A2E] p-5 md:col-span-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FBBF63]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Scope &amp; Limits
          </div>
          <ul className="space-y-1 text-xs text-[#9AAAC0] list-disc pl-4">
            <li>Educational simulator — not a kernel.</li>
            <li>Non-preemptive SJF &amp; Priority in v1.</li>
            <li>Caps: 64 procs/blocks, 256 refs, 16 frames.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
