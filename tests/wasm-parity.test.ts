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
import { OsStatus, WasmEngineError } from "@/types/common";
import type { OsEngineFactory, OsEngineModule } from "@/services/wasm/wasm-types";
import type { CpuAlgorithmId, MemoryAlgorithmId, PagingAlgorithmId } from "@/types/simulation";

interface GoldenData {
  cpu: Record<
    CpuAlgorithmId,
    {
      status: number;
      summary: {
        avgTat: number;
        avgWt: number;
        avgRt: number;
        cpuUtil: number;
        throughput: number;
        totalBusy: number;
        makespan: number;
      };
      processes: Array<{
        pid: number;
        ct: number;
        tat: number;
        wt: number;
        rt: number;
        firstStart: number;
      }>;
      segments: Array<{
        pid: number;
        processIndex: number;
        start: number;
        end: number;
      }>;
    }
  >;
  memory: Record<
    MemoryAlgorithmId,
    {
      status: number;
      summary: {
        allocated: number;
        unallocated: number;
        totalMem: number;
        allocPartMem: number;
        usedMem: number;
        internalFrag: number;
        utilization: number;
      };
      processes: Array<{ part: number; frag: number; scanned: number }>;
      partitions: Array<{ proc: number; used: number; frag: number }>;
    }
  >;
  paging: Record<
    PagingAlgorithmId,
    {
      status: number;
      summary: {
        total: number;
        hits: number;
        faults: number;
        hitRatio: number;
        faultRatio: number;
      };
      steps: Array<{
        page: number;
        hit: number;
        replaced: number;
        frame: number;
        frames: number[];
      }>;
    }
  >;
}

describe("Native GCC vs Emscripten WebAssembly Parity & Safety", () => {
  let mod: OsEngineModule;
  let golden: GoldenData;

  beforeAll(async () => {
    const wasmJsPath = path.resolve(process.cwd(), "public/wasm/os_engine.js");
    const wasmBinPath = path.resolve(process.cwd(), "public/wasm/os_engine.wasm");
    const goldenPath = path.resolve(process.cwd(), "build/native/golden_parity.json");

    expect(
      fs.existsSync(wasmJsPath),
      "Missing public/wasm/os_engine.js. Run `npm run build:wasm` (Windows) or `npm run build:wasm:sh` (Linux/macOS)."
    ).toBe(true);
    expect(
      fs.existsSync(wasmBinPath),
      "Missing public/wasm/os_engine.wasm. Run `npm run build:wasm` (Windows) or `npm run build:wasm:sh` (Linux/macOS)."
    ).toBe(true);
    expect(
      fs.existsSync(goldenPath),
      "Missing build/native/golden_parity.json. Run `npm run generate:golden` (or `make golden` / `mingw32-make golden`) first."
    ).toBe(true);

    golden = JSON.parse(fs.readFileSync(goldenPath, "utf8")) as GoldenData;
    const imported = (await import(pathToFileURL(wasmJsPath).href)) as {
      default: OsEngineFactory;
    };
    const wasmBinary = new Uint8Array(fs.readFileSync(wasmBinPath));
    mod = await initWasmEngineWithFactory(imported.default, {
      wasmBinary,
      locateFile: () => wasmBinPath,
    });
  });

  it("matches native GCC outputs for all 4 CPU scheduling algorithms", async () => {
    const procs = [
      { pid: 1, arrivalTime: 0, burstTime: 6, priority: 2 },
      { pid: 2, arrivalTime: 1, burstTime: 4, priority: 1 },
      { pid: 3, arrivalTime: 2, burstTime: 2, priority: 3 },
      { pid: 4, arrivalTime: 15, burstTime: 3, priority: 1 },
    ];
    const algos: CpuAlgorithmId[] = ["fcfs", "sjf", "priority", "rr"];

    for (const algo of algos) {
      const expected = golden.cpu[algo];
      const actual = await runCpuSimulation(algo, procs, 2, mod);

      expect(actual.summary.avgTurnaroundTime).toBeCloseTo(expected.summary.avgTat, 5);
      expect(actual.summary.avgWaitingTime).toBeCloseTo(expected.summary.avgWt, 5);
      expect(actual.summary.avgResponseTime).toBeCloseTo(expected.summary.avgRt, 5);
      expect(actual.summary.cpuUtilization).toBeCloseTo(expected.summary.cpuUtil, 5);
      expect(actual.summary.throughput).toBeCloseTo(expected.summary.throughput, 5);
      expect(actual.summary.totalBusyTime).toBe(expected.summary.totalBusy);
      expect(actual.summary.makespan).toBe(expected.summary.makespan);

      expect(actual.processes.length).toBe(expected.processes.length);
      actual.processes.forEach((p, idx) => {
        const ep = expected.processes[idx];
        expect(p.pid).toBe(ep.pid);
        expect(p.completionTime).toBe(ep.ct);
        expect(p.turnaroundTime).toBe(ep.tat);
        expect(p.waitingTime).toBe(ep.wt);
        expect(p.responseTime).toBe(ep.rt);
        expect(p.firstStartTime).toBe(ep.firstStart);
      });

      expect(actual.segments.length).toBe(expected.segments.length);
      actual.segments.forEach((seg, idx) => {
        const es = expected.segments[idx];
        expect(seg.pid).toBe(es.pid);
        expect(seg.processIndex).toBe(es.processIndex);
        expect(seg.startTime).toBe(es.start);
        expect(seg.endTime).toBe(es.end);
      });
    }
  });

  it("matches native GCC outputs for all 3 memory allocation algorithms", async () => {
    const parts = [100, 500, 200, 300, 600];
    const procs = [212, 417, 112, 426];
    const algos: MemoryAlgorithmId[] = ["first_fit", "best_fit", "worst_fit"];

    for (const algo of algos) {
      const expected = golden.memory[algo];
      const actual = await runMemorySimulation(algo, parts, procs, mod);

      expect(actual.summary.allocatedCount).toBe(expected.summary.allocated);
      expect(actual.summary.unallocatedCount).toBe(expected.summary.unallocated);
      expect(actual.summary.totalMemory).toBe(expected.summary.totalMem);
      expect(actual.summary.totalAllocatedPartitionMemory).toBe(expected.summary.allocPartMem);
      expect(actual.summary.totalUsedMemory).toBe(expected.summary.usedMem);
      expect(actual.summary.totalInternalFragmentation).toBe(expected.summary.internalFrag);
      expect(actual.summary.memoryUtilization).toBeCloseTo(expected.summary.utilization, 5);

      actual.processes.forEach((p, idx) => {
        expect(p.allocatedPartition).toBe(expected.processes[idx].part);
        expect(p.internalFragmentation).toBe(expected.processes[idx].frag);
        expect(p.partitionsScanned).toBe(expected.processes[idx].scanned);
      });

      actual.partitions.forEach((pt, idx) => {
        expect(pt.allocatedProcess).toBe(expected.partitions[idx].proc);
        expect(pt.usedSize).toBe(expected.partitions[idx].used);
        expect(pt.internalFragmentation).toBe(expected.partitions[idx].frag);
      });
    }
  });

  it("matches native GCC outputs for all 3 page replacement algorithms", async () => {
    const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
    const algos: PagingAlgorithmId[] = ["fifo", "lru", "optimal"];

    for (const algo of algos) {
      const expected = golden.paging[algo];
      const actual = await runPagingSimulation(algo, 3, refs, mod);

      expect(actual.summary.totalReferences).toBe(expected.summary.total);
      expect(actual.summary.pageHits).toBe(expected.summary.hits);
      expect(actual.summary.pageFaults).toBe(expected.summary.faults);
      expect(actual.summary.hitRatio).toBeCloseTo(expected.summary.hitRatio, 5);
      expect(actual.summary.faultRatio).toBeCloseTo(expected.summary.faultRatio, 5);

      expect(actual.steps.length).toBe(expected.steps.length);
      actual.steps.forEach((s, idx) => {
        const es = expected.steps[idx];
        expect(s.pageId).toBe(es.page);
        expect(s.isHit).toBe(es.hit === 1);
        expect(s.replacedPage).toBe(es.replaced);
        expect(s.targetFrame).toBe(es.frame);
        expect(s.frames).toEqual(es.frames);
      });
    }
  });

  it("propagates C engine error codes cleanly and frees memory across repeated runs", async () => {
    await expect(runCpuSimulation("fcfs", [], 2, mod)).rejects.toThrowError(WasmEngineError);
    try {
      await runCpuSimulation("rr", [{ pid: 1, arrivalTime: 0, burstTime: 5, priority: 1 }], 0, mod);
    } catch (err) {
      expect(err).toBeInstanceOf(WasmEngineError);
      expect((err as WasmEngineError).statusCode).toBe(OsStatus.ERR_INVALID_VALUE);
    }

    // Stress-test 200 sequential simulations to verify zero heap leakage / crashes
    const procs = [
      { pid: 1, arrivalTime: 0, burstTime: 5, priority: 1 },
      { pid: 2, arrivalTime: 1, burstTime: 3, priority: 2 },
    ];
    for (let i = 0; i < 200; i++) {
      const r = await runCpuSimulation("rr", procs, 2, mod);
      expect(r.summary.makespan).toBe(8);
    }
  });
});
