import type { Metadata } from "next";
import { Binary, Cpu, Layers, MemoryStick, ShieldAlert, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Architecture & How It Works",
  description:
    "How OS Lab Studio compiles pure C11 operating system algorithms into WebAssembly for browser-native simulation.",
};

export default function AboutPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Architecture"
        title="How OS Lab Studio Works"
        description="A transparent look at the C11 algorithm engine, Emscripten WebAssembly ABI, static Next.js frontend, and educational scope."
      />

      {/* Four-Layer Architecture */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Binary className="h-4 w-4 text-[#55D6E8]" aria-hidden="true" />
              Layered Architecture
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-[#9AAAC0]">
            <div className="rounded-md border border-[#27364D] bg-[#0B1020] p-3">
              <div className="font-mono text-[#55D6E8] font-semibold">Layer 4 — Pure C11 Engine (engine/)</div>
              <p className="mt-1">
                Implements all 10 algorithms with zero browser or DOM dependencies. Compiled natively with GCC (<code className="font-mono text-[#EAF0F8]">-std=c11 -Wall -Wextra -Werror</code>) and verified by independent C unit test suites.
              </p>
            </div>
            <div className="rounded-md border border-[#27364D] bg-[#0B1020] p-3">
              <div className="font-mono text-[#A78BFA] font-semibold">Layer 3 — WebAssembly ABI Bridge (wasm/ + src/services/wasm/)</div>
              <p className="mt-1">
                Emscripten compiles the identical C11 source files into <code className="font-mono text-[#EAF0F8]">public/wasm/os_engine.wasm</code>. Data crosses the boundary via flat typed arrays (<code className="font-mono text-[#EAF0F8]">HEAP32</code> / <code className="font-mono text-[#EAF0F8]">HEAPF64</code>) with explicit buffer capacities, deterministic status codes, and RAII-style <code className="font-mono text-[#EAF0F8]">try/finally</code> memory release.
              </p>
            </div>
            <div className="rounded-md border border-[#27364D] bg-[#0B1020] p-3">
              <div className="font-mono text-[#4ADEB3] font-semibold">Layer 1 &amp; 2 — Next.js App Router Presentation (src/)</div>
              <p className="mt-1">
                Static-exported (<code className="font-mono text-[#EAF0F8]">output: &quot;export&quot;</code>) React + TypeScript interface. Initializes the WASM singleton client-side only, validates UX inputs, renders custom interactive visualizations, and exports authentic C outputs to CSV and JSON.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#4ADEB3]" aria-hidden="true" />
              Supported Algorithms &amp; Conventions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-[#9AAAC0]">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#EAF0F8]">
                <Cpu className="h-3.5 w-3.5 text-[#55D6E8]" aria-hidden="true" />
                CPU Scheduling (4 Algorithms)
              </div>
              <p>
                FCFS, SJF (Non-preemptive), Priority (Non-preemptive; <strong className="text-[#EAF0F8]">smaller number = higher priority</strong>), and Round Robin (Preemptive). Clock starts at <code className="font-mono">t = 0</code>; idle intervals are emitted explicitly. At Round Robin quantum boundaries, newly arriving processes are enqueued before re-queuing a preempted process.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#EAF0F8]">
                <MemoryStick className="h-3.5 w-3.5 text-[#A78BFA]" aria-hidden="true" />
                Memory Management (3 Algorithms)
              </div>
              <p>
                First Fit, Best Fit, and Worst Fit operating under a strict{" "}
                <strong className="text-[#EAF0F8]">fixed-partition</strong> model (at most one process per partition). Reports internal fragmentation (<code className="font-mono">Partition Size − Process Size</code>) and memory utilization; external fragmentation is deliberately excluded for fixed partitions.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-[#EAF0F8]">
                <Layers className="h-3.5 w-3.5 text-[#4ADEB3]" aria-hidden="true" />
                Page Replacement (3 Algorithms)
              </div>
              <p>
                FIFO, LRU, and Optimal (Belady&apos;s MIN). Records every frame snapshot, hit/fault status, victim page, and cumulative ratios in C so step-by-step playback reflects genuine algorithm state.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Technology Stack */}
      <Card>
        <CardHeader>
          <CardTitle>Technology Stack</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {[
            "C11",
            "GCC (Native Verification)",
            "Emscripten SDK (WebAssembly)",
            "CMake & Makefile",
            "Next.js App Router (Static Export)",
            "React 19",
            "TypeScript (Strict)",
            "Tailwind CSS v4",
            "Radix UI / shadcn Patterns",
            "Lucide React Icons",
            "Recharts",
            "Vitest + React Testing Library",
          ].map((tech) => (
            <Badge key={tech} variant="default" className="font-mono text-xs py-1 px-2.5">
              {tech}
            </Badge>
          ))}
        </CardContent>
      </Card>

      {/* Honest Educational Limitations */}
      <Card className="border-[#FBBF63]/35">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#FBBF63]">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            Educational Scope &amp; Limitations
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs leading-relaxed text-[#9AAAC0] sm:grid-cols-2">
          <ul className="space-y-1.5 list-disc pl-4">
            <li>
              <strong className="text-[#EAF0F8]">Simulator, not a kernel:</strong> Models textbook discrete-time algorithms without real hardware interrupts, context-switch overhead, or multicore SMP queues.
            </li>
            <li>
              <strong className="text-[#EAF0F8]">Non-preemptive SJF &amp; Priority:</strong> SRTF (preemptive SJF) and priority aging are intentionally outside v1 scope to keep baseline syllabus semantics crisp.
            </li>
          </ul>
          <ul className="space-y-1.5 list-disc pl-4">
            <li>
              <strong className="text-[#EAF0F8]">Fixed-partition memory:</strong> Does not split partitions dynamically or perform compaction/coalescing, so external fragmentation is not reported.
            </li>
            <li>
              <strong className="text-[#EAF0F8]">Bounded dataset sizes:</strong> Enforces safe input limits (up to 64 processes/partitions, 256 page references, 16 frames) to keep browser execution instantaneous.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
