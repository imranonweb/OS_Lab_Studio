// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { initWasmEngineWithFactory } from "@/services/wasm/wasm-loader";
import {
  runCpuSimulation,
  runMemorySimulation,
  runPagingSimulation,
} from "@/services/wasm/wasm-service";
import type { OsEngineFactory, OsEngineModule } from "@/services/wasm/wasm-types";
import { explainCpuStep } from "@/lib/explanations/cpu-explainer";
import { explainMemoryStep } from "@/lib/explanations/memory-explainer";
import { explainPagingStep } from "@/lib/explanations/paging-explainer";

describe("Interactive Algorithm Explanation System (Derived from Real C11 WASM Traces)", () => {
  let mod: OsEngineModule;

  beforeAll(async () => {
    const wasmJsPath = path.resolve(process.cwd(), "public/wasm/os_engine.js");
    const wasmBinPath = path.resolve(process.cwd(), "public/wasm/os_engine.wasm");
    const imported = (await import(pathToFileURL(wasmJsPath).href)) as {
      default: OsEngineFactory;
    };
    const wasmBinary = new Uint8Array(fs.readFileSync(wasmBinPath));
    mod = await initWasmEngineWithFactory(imported.default, {
      wasmBinary,
      locateFile: () => wasmBinPath,
    });
  });

  describe("CPU Scheduling Explanations", () => {
    it("explains FCFS arrival selection, waiting peers, calculations, and CPU Idle intervals", async () => {
      const procs = [
        { pid: 1, arrivalTime: 0, burstTime: 4, priority: 2 },
        { pid: 2, arrivalTime: 1, burstTime: 3, priority: 1 },
        { pid: 3, arrivalTime: 10, burstTime: 2, priority: 3 },
      ];
      const result = await runCpuSimulation("fcfs", procs, 2, mod);
      // Segments: P1 [0..4], P2 [4..7], IDLE [7..10], P3 [10..12]
      expect(result.segments).toHaveLength(4);

      const seg0 = explainCpuStep(result, 0)!;
      expect(seg0.statusLabel).toBe("P1 Completed");
      expect(seg0.currentStep).toContain("P1");
      expect(seg0.decisionReason).toContain("only ready process");
      expect(seg0.calculations.join("\n")).toContain("RT = First Start (0) − AT (0) = 0");
      expect(seg0.calculations.join("\n")).toContain("CT = 4");

      const seg1 = explainCpuStep(result, 1)!;
      expect(seg1.statusLabel).toBe("P2 Completed");
      expect(seg1.calculations.join("\n")).toContain("WT = TAT (6) − BT (3) = 3");

      const idleSeg = explainCpuStep(result, 2)!;
      expect(idleSeg.statusLabel).toBe("CPU Idle");
      expect(idleSeg.statusTone).toBe("muted");
      expect(idleSeg.currentStep).toContain("idle for 3 time units");
      expect(idleSeg.decisionReason).toContain("P3 arrived at t = 10");
      expect(idleSeg.calculations[0]).toContain("Idle Duration = 10 − 7 = 3");
      expect(idleSeg.detailRows.some((r) => r.label === "P3" && r.badge === "Next Arrival")).toBe(
        true
      );

      expect(explainCpuStep(result, -1)).toBeNull();
      expect(explainCpuStep(result, 99)).toBeNull();
    });

    it("explains SJF shortest-burst selection and waiting peer comparison", async () => {
      const procs = [
        { pid: 1, arrivalTime: 0, burstTime: 6, priority: 1 },
        { pid: 2, arrivalTime: 1, burstTime: 2, priority: 2 },
        { pid: 3, arrivalTime: 2, burstTime: 4, priority: 3 },
      ];
      const result = await runCpuSimulation("sjf", procs, 2, mod);
      // P1 [0..6], then P2 (BT=2) beats P3 (BT=4) at t=6
      const seg1 = explainCpuStep(result, 1)!;
      expect(seg1.statusLabel).toBe("P2 Completed");
      expect(seg1.decisionReason).toContain("shortest burst time (BT = 2)");
      expect(seg1.decisionReason).toContain("P3 (BT=4)");
      expect(seg1.detailRows.some((r) => r.label === "P3" && r.badge === "Waiting")).toBe(true);
    });

    it("explains Priority (non-preemptive, smaller = higher) selection over lower-priority peers", async () => {
      const procs = [
        { pid: 1, arrivalTime: 0, burstTime: 5, priority: 3 },
        { pid: 2, arrivalTime: 1, burstTime: 3, priority: 2 },
        { pid: 3, arrivalTime: 2, burstTime: 4, priority: 1 },
      ];
      const result = await runCpuSimulation("priority", procs, 2, mod);
      // P1 [0..5], then P3 (Prio=1) beats P2 (Prio=2) at t=5
      const seg1 = explainCpuStep(result, 1)!;
      expect(seg1.statusLabel).toBe("P3 Completed");
      expect(seg1.decisionReason).toContain("highest priority (Priority = 1; smaller number = higher priority)");
      expect(seg1.decisionReason).toContain("P2 (Prio=2)");
    });

    it("explains Round Robin quantum slices, preemption/re-queuing, arrival ordering, and final completion", async () => {
      const procs = [
        { pid: 1, arrivalTime: 0, burstTime: 5, priority: 1 },
        { pid: 2, arrivalTime: 1, burstTime: 2, priority: 1 },
      ];
      const result = await runCpuSimulation("rr", procs, 2, mod);
      // Segments: P1 [0..2] (rem 5->3, P2 arrived at t=1), P2 [2..4] (done), P1 [4..6] (rem 3->1), P1 [6..7] (done)
      const slice0 = explainCpuStep(result, 0)!;
      expect(slice0.statusLabel).toBe("P1 Time Slice");
      expect(slice0.statusTone).toBe("cyan");
      expect(slice0.decisionReason).toContain("min(remaining 5, quantum 2) = 2");
      expect(slice0.decisionReason).toContain("preempted and placed at the back of the ready queue");
      expect(slice0.decisionReason).toContain("P2 (AT=1) entered the ready queue before P1 was re-enqueued");
      expect(slice0.calculations.join("\n")).toContain("Remaining Burst = 5 − 2 = 3 (re-queued)");

      const finalSeg = explainCpuStep(result, result.segments.length - 1)!;
      expect(finalSeg.statusLabel).toBe("P1 Completed");
      expect(finalSeg.statusTone).toBe("green");
      expect(finalSeg.calculations.join("\n")).toContain("CT = 7");
      expect(finalSeg.calculations.join("\n")).toContain("WT = TAT (7) − BT (5) = 2");
    });
  });

  describe("Memory Management Explanations", () => {
    const silberschatzPartitions = [100, 500, 200, 300, 600];
    const silberschatzProcesses = [212, 417, 112, 426];

    it("explains initial all-free state at step 0", async () => {
      const result = await runMemorySimulation(
        "first_fit",
        silberschatzPartitions,
        silberschatzProcesses,
        mod
      );
      const init = explainMemoryStep(result, 0)!;
      expect(init.statusLabel).toBe("All Free");
      expect(init.currentStep).toContain("All 5 fixed memory partitions");
      expect(init.detailRows).toHaveLength(5);
      expect(init.detailRows.every((r) => r.badge === "Free")).toBe(true);
    });

    it("explains First Fit early stop, skipped blocks, internal fragmentation, and allocation failure", async () => {
      const result = await runMemorySimulation(
        "first_fit",
        silberschatzPartitions,
        silberschatzProcesses,
        mod
      );

      // Request 1: P1 (212 KB) -> Partition #2 (500 KB), stops after scanning 2 blocks
      const step1 = explainMemoryStep(result, 1)!;
      expect(step1.statusLabel).toBe("Allocated → Block #2");
      expect(step1.decisionReason).toContain("first free block ≥ 212 KB");
      expect(step1.decisionReason).toContain("#1 too small (100 KB)");
      expect(step1.calculations[0]).toContain("Internal Fragmentation = 500 KB − 212 KB = 288 KB");
      expect(step1.detailRows.filter((r) => r.badge === "Skipped")).toHaveLength(3);

      // Request 4: P4 (426 KB) -> Unallocated (free blocks are 100 KB and 300 KB)
      const step4 = explainMemoryStep(result, 4)!;
      expect(step4.statusLabel).toBe("Unallocated");
      expect(step4.statusTone).toBe("coral");
      expect(step4.decisionReason).toContain("could fit 426 KB");
      expect(step4.calculations.join("\n")).toContain("Shortfall = 426 − 300 = 126 KB");
      expect(step4.detailRows.filter((r) => r.badge === "Too Small")).toHaveLength(2);
    });

    it("explains Best Fit minimal waste, rejected alternatives, and exact-fit 0 KB learning point", async () => {
      const result = await runMemorySimulation(
        "best_fit",
        silberschatzPartitions,
        silberschatzProcesses,
        mod
      );
      // P1 (212 KB) -> Partition #4 (300 KB), frag 88 KB
      const step1 = explainMemoryStep(result, 1)!;
      expect(step1.statusLabel).toBe("Allocated → Block #4");
      expect(step1.decisionReason).toContain("minimized internal fragmentation (88 KB)");
      expect(step1.decisionReason).toContain("#2: 288 KB waste");
      expect(step1.decisionReason).toContain("#5: 388 KB waste");

      // Exact fit check
      const exactResult = await runMemorySimulation("best_fit", [100, 250], [250], mod);
      const exactStep = explainMemoryStep(exactResult, 1)!;
      expect(exactStep.calculations[0]).toContain("Internal Fragmentation = 250 KB − 250 KB = 0 KB");
      expect(exactStep.learningPoint).toContain("0 KB of internal fragmentation");
    });

    it("explains Worst Fit largest-block selection and zero-free-partitions failure", async () => {
      const result = await runMemorySimulation("worst_fit", [200, 500], [100, 150, 50], mod);
      // P1 (100 KB) -> Block #2 (500 KB); P2 (150 KB) -> Block #1 (200 KB); P3 (50 KB) -> no free blocks left
      const step1 = explainMemoryStep(result, 1)!;
      expect(step1.statusLabel).toBe("Allocated → Block #2");
      expect(step1.decisionReason).toContain("largest fitting free block");

      const step3 = explainMemoryStep(result, 3)!;
      expect(step3.statusLabel).toBe("Unallocated");
      expect(step3.decisionReason).toContain("All 2 fixed partitions were already occupied");
      expect(step3.calculations[0]).toContain("Free Partitions Remaining: 0 of 2");
    });
  });

  describe("Page Replacement Explanations", () => {
    const silberschatzRefs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];

    it("explains cold empty-frame fault, FIFO victim eviction by insertion order, and FIFO page hit", async () => {
      const result = await runPagingSimulation("fifo", 3, silberschatzRefs, mod);

      // Step 0 (Page 7): Cold fault into empty Frame 1
      const step0 = explainPagingStep(result, 0)!;
      expect(step0.statusLabel).toBe("Cold Fault · Loaded");
      expect(step0.statusTone).toBe("cyan");
      expect(step0.decisionReason).toContain("3 empty frames were available");
      expect(step0.calculations[0]).toContain("Empty Frames Left = 2");

      // Step 3 (Page 2): Evicts Page 7 (loaded Step #1) in FIFO
      const step3 = explainPagingStep(result, 3)!;
      expect(step3.statusLabel).toBe("Fault · Replaced 7");
      expect(step3.statusTone).toBe("coral");
      expect(step3.decisionReason).toContain("entered memory earliest at Step #1");
      expect(step3.decisionReason).toContain("Page 0 (loaded Step #2)");
      expect(step3.decisionReason).toContain("Page 1 (loaded Step #3)");

      // Step 4 (Page 0): Page hit
      const step4 = explainPagingStep(result, 4)!;
      expect(step4.statusLabel).toBe("Page Hit");
      expect(step4.statusTone).toBe("green");
      expect(step4.decisionReason).toContain("hits do not change insertion order");

      expect(explainPagingStep(result, -1)).toBeNull();
      expect(explainPagingStep(result, 999)).toBeNull();
    });

    it("explains LRU recency refresh on hit and least-recently-used victim selection", async () => {
      const result = await runPagingSimulation("lru", 3, silberschatzRefs, mod);

      // Step 4 (Page 0): Hit refreshes recency to Step #5
      const hitStep = explainPagingStep(result, 4)!;
      expect(hitStep.statusLabel).toBe("Page Hit");
      expect(hitStep.decisionReason).toContain("timestamp refreshes to Step #5");

      // Step 5 (Page 3): Frames before are [2, 0, 1]; Page 1 was last used at Step #3 (oldest), so Page 1 is evicted
      const evictStep = explainPagingStep(result, 5)!;
      expect(evictStep.statusLabel).toBe("Fault · Replaced 1");
      expect(evictStep.decisionReason).toContain("least recently accessed (last used at Step #3)");
      expect(evictStep.decisionReason).toContain("Page 2 (used Step #4)");
      expect(evictStep.decisionReason).toContain("Page 0 (used Step #5)");
    });

    it("explains Optimal future lookahead and never-referenced-again victim selection", async () => {
      const result = await runPagingSimulation("optimal", 3, silberschatzRefs, mod);

      // Step 3 (Page 2): Frames before are [7, 0, 1]; next uses: 7->Step #18, 0->Step #5, 1->Step #14 -> evicts 7
      const step3 = explainPagingStep(result, 3)!;
      expect(step3.statusLabel).toBe("Fault · Replaced 7");
      expect(step3.decisionReason).toContain("next used at Step #18");
      expect(step3.decisionReason).toContain("Page 0 (Step #5)");
      expect(step3.decisionReason).toContain("Page 1 (Step #14)");

      // Never-referenced-again + deterministic oldest-load tie-break test
      const tieResult = await runPagingSimulation("optimal", 2, [5, 6, 7], mod);
      // At Step 2 (Page 7): neither 5 nor 6 is referenced again -> evicts 5 (loaded Step #1)
      const tieStep = explainPagingStep(tieResult, 2)!;
      expect(tieStep.statusLabel).toBe("Fault · Replaced 5");
      expect(tieStep.decisionReason).toContain("never referenced again");
      expect(tieStep.decisionReason).toContain("oldest load order: Step #1");
    });
  });
});
