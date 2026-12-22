import { ENGINE_LIMITS } from "@/lib/constants";
import { OsStatus, WasmEngineError } from "@/types/common";
import {
  CPU_ALGO_CODE,
  MEMORY_ALGO_CODE,
  PAGING_ALGO_CODE,
  type CpuAlgorithmId,
  type CpuGanttSegment,
  type CpuProcessInput,
  type CpuProcessMetrics,
  type CpuSimulationResult,
  type MemoryAlgorithmId,
  type MemoryPartitionAllocation,
  type MemoryProcessAllocation,
  type MemorySimulationResult,
  type PagingAlgorithmId,
  type PagingSimulationResult,
  type PagingStepTrace,
} from "@/types/simulation";
import { getWasmEngine } from "./wasm-loader";
import { WasmArena } from "./wasm-memory";
import type { OsEngineModule } from "./wasm-types";

const CPU_PROC_STRIDE = 6;
const CPU_SUMMARY_LEN = 7;
const CPU_SEG_STRIDE = 4;

const MEM_PROC_STRIDE = 3;
const MEM_PART_STRIDE = 3;
const MEM_SUMMARY_LEN = 7;

const PAGING_STEP_STRIDE = 6;
const PAGING_SUMMARY_LEN = 5;

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export async function runCpuSimulation(
  algorithm: CpuAlgorithmId,
  processes: CpuProcessInput[],
  quantum = 2,
  explicitModule?: OsEngineModule
): Promise<CpuSimulationResult> {
  const mod = explicitModule ?? (await getWasmEngine());
  const arena = new WasmArena(mod);
  const n = processes.length;
  const segCap = ENGINE_LIMITS.MAX_GANTT_SEGMENTS;

  try {
    const pidsPtr = arena.writeInt32(processes.map((p) => p.pid));
    const arrivalsPtr = arena.writeInt32(processes.map((p) => p.arrivalTime));
    const burstsPtr = arena.writeInt32(processes.map((p) => p.burstTime));
    const prioritiesPtr = arena.writeInt32(processes.map((p) => p.priority));

    const outMetricsPtr = arena.allocInt32(Math.max(1, n) * CPU_PROC_STRIDE);
    const outSummaryPtr = arena.allocFloat64(CPU_SUMMARY_LEN);
    const outSegmentsPtr = arena.allocInt32(segCap * CPU_SEG_STRIDE);
    const outSegCountPtr = arena.allocInt32(1);

    const t0 = nowMs();
    const status = mod._os_wasm_run_cpu(
      CPU_ALGO_CODE[algorithm],
      quantum | 0,
      n,
      pidsPtr,
      arrivalsPtr,
      burstsPtr,
      prioritiesPtr,
      outMetricsPtr,
      outSummaryPtr,
      outSegmentsPtr,
      segCap,
      outSegCountPtr
    );
    const executionMs = nowMs() - t0;

    if (status !== OsStatus.OK) {
      throw new WasmEngineError(status);
    }

    const segCount = arena.readInt32(outSegCountPtr, 1)[0];
    const metricsBuf = arena.readInt32(outMetricsPtr, n * CPU_PROC_STRIDE);
    const summaryBuf = arena.readFloat64(outSummaryPtr, CPU_SUMMARY_LEN);
    const segBuf = arena.readInt32(outSegmentsPtr, segCount * CPU_SEG_STRIDE);

    const processMetrics: CpuProcessMetrics[] = [];
    for (let i = 0; i < n; i++) {
      const base = i * CPU_PROC_STRIDE;
      processMetrics.push({
        pid: metricsBuf[base + 0],
        arrivalTime: processes[i].arrivalTime,
        burstTime: processes[i].burstTime,
        priority: processes[i].priority,
        completionTime: metricsBuf[base + 1],
        turnaroundTime: metricsBuf[base + 2],
        waitingTime: metricsBuf[base + 3],
        responseTime: metricsBuf[base + 4],
        firstStartTime: metricsBuf[base + 5],
      });
    }

    const segments: CpuGanttSegment[] = [];
    for (let s = 0; s < segCount; s++) {
      const base = s * CPU_SEG_STRIDE;
      const pid = segBuf[base + 0];
      segments.push({
        pid,
        processIndex: segBuf[base + 1],
        startTime: segBuf[base + 2],
        endTime: segBuf[base + 3],
        isIdle: pid < 0,
      });
    }

    return {
      algorithm,
      quantum,
      processes: processMetrics,
      segments,
      summary: {
        avgTurnaroundTime: summaryBuf[0],
        avgWaitingTime: summaryBuf[1],
        avgResponseTime: summaryBuf[2],
        cpuUtilization: summaryBuf[3],
        throughput: summaryBuf[4],
        totalBusyTime: summaryBuf[5],
        makespan: summaryBuf[6],
      },
      executionMs,
    };
  } finally {
    arena.releaseAll();
  }
}

export async function runMemorySimulation(
  algorithm: MemoryAlgorithmId,
  partitionSizes: number[],
  processSizes: number[],
  explicitModule?: OsEngineModule
): Promise<MemorySimulationResult> {
  const mod = explicitModule ?? (await getWasmEngine());
  const arena = new WasmArena(mod);
  const numParts = partitionSizes.length;
  const numProcs = processSizes.length;

  try {
    const partPtr = arena.writeInt32(partitionSizes);
    const procPtr = arena.writeInt32(processSizes);

    const outProcAllocPtr = arena.allocInt32(Math.max(1, numProcs) * MEM_PROC_STRIDE);
    const outPartStatePtr = arena.allocInt32(Math.max(1, numParts) * MEM_PART_STRIDE);
    const outSummaryPtr = arena.allocFloat64(MEM_SUMMARY_LEN);

    const t0 = nowMs();
    const status = mod._os_wasm_run_memory(
      MEMORY_ALGO_CODE[algorithm],
      numParts,
      partPtr,
      numProcs,
      procPtr,
      outProcAllocPtr,
      outPartStatePtr,
      outSummaryPtr
    );
    const executionMs = nowMs() - t0;

    if (status !== OsStatus.OK) {
      throw new WasmEngineError(status);
    }

    const procBuf = arena.readInt32(outProcAllocPtr, numProcs * MEM_PROC_STRIDE);
    const partBuf = arena.readInt32(outPartStatePtr, numParts * MEM_PART_STRIDE);
    const summaryBuf = arena.readFloat64(outSummaryPtr, MEM_SUMMARY_LEN);

    const processes: MemoryProcessAllocation[] = [];
    for (let i = 0; i < numProcs; i++) {
      const base = i * MEM_PROC_STRIDE;
      const allocPart = procBuf[base + 0];
      processes.push({
        processIndex: i,
        processSize: processSizes[i],
        allocatedPartition: allocPart,
        internalFragmentation: procBuf[base + 1],
        partitionsScanned: procBuf[base + 2],
        isAllocated: allocPart >= 0,
      });
    }

    const partitions: MemoryPartitionAllocation[] = [];
    for (let j = 0; j < numParts; j++) {
      const base = j * MEM_PART_STRIDE;
      const allocProc = partBuf[base + 0];
      partitions.push({
        partitionIndex: j,
        partitionSize: partitionSizes[j],
        allocatedProcess: allocProc,
        usedSize: partBuf[base + 1],
        internalFragmentation: partBuf[base + 2],
        isFree: allocProc < 0,
      });
    }

    return {
      algorithm,
      processes,
      partitions,
      summary: {
        allocatedCount: summaryBuf[0],
        unallocatedCount: summaryBuf[1],
        totalMemory: summaryBuf[2],
        totalAllocatedPartitionMemory: summaryBuf[3],
        totalUsedMemory: summaryBuf[4],
        totalInternalFragmentation: summaryBuf[5],
        memoryUtilization: summaryBuf[6],
      },
      executionMs,
    };
  } finally {
    arena.releaseAll();
  }
}

export async function runPagingSimulation(
  algorithm: PagingAlgorithmId,
  numFrames: number,
  references: number[],
  explicitModule?: OsEngineModule
): Promise<PagingSimulationResult> {
  const mod = explicitModule ?? (await getWasmEngine());
  const arena = new WasmArena(mod);
  const numRefs = references.length;

  try {
    const refsPtr = arena.writeInt32(references);
    const outStepsPtr = arena.allocInt32(Math.max(1, numRefs) * PAGING_STEP_STRIDE);
    const outFramesPtr = arena.allocInt32(Math.max(1, numRefs * Math.max(1, numFrames)));
    const outSummaryPtr = arena.allocFloat64(PAGING_SUMMARY_LEN);

    const t0 = nowMs();
    const status = mod._os_wasm_run_paging(
      PAGING_ALGO_CODE[algorithm],
      numFrames | 0,
      numRefs,
      refsPtr,
      outStepsPtr,
      outFramesPtr,
      Math.max(1, numRefs),
      outSummaryPtr
    );
    const executionMs = nowMs() - t0;

    if (status !== OsStatus.OK) {
      throw new WasmEngineError(status);
    }

    const stepsBuf = arena.readInt32(outStepsPtr, numRefs * PAGING_STEP_STRIDE);
    const framesBuf = arena.readInt32(outFramesPtr, numRefs * numFrames);
    const summaryBuf = arena.readFloat64(outSummaryPtr, PAGING_SUMMARY_LEN);

    const steps: PagingStepTrace[] = [];
    for (let s = 0; s < numRefs; s++) {
      const base = s * PAGING_STEP_STRIDE;
      const frameRow: number[] = [];
      for (let f = 0; f < numFrames; f++) {
        frameRow.push(framesBuf[s * numFrames + f]);
      }
      steps.push({
        stepIndex: s,
        pageId: stepsBuf[base + 0],
        isHit: stepsBuf[base + 1] === 1,
        replacedPage: stepsBuf[base + 2],
        targetFrame: stepsBuf[base + 3],
        cumulativeHits: stepsBuf[base + 4],
        cumulativeFaults: stepsBuf[base + 5],
        frames: frameRow,
      });
    }

    return {
      algorithm,
      numFrames,
      references: [...references],
      steps,
      summary: {
        totalReferences: summaryBuf[0],
        pageHits: summaryBuf[1],
        pageFaults: summaryBuf[2],
        hitRatio: summaryBuf[3],
        faultRatio: summaryBuf[4],
      },
      executionMs,
    };
  } finally {
    arena.releaseAll();
  }
}
