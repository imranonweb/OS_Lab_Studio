/* ============================================================================
 * CPU Scheduling Types (matching engine/include/cpu_scheduling.h)
 * ============================================================================ */

export type CpuAlgorithmId = "fcfs" | "sjf" | "priority" | "rr";

export const CPU_ALGO_CODE: Record<CpuAlgorithmId, number> = {
  fcfs: 0,
  sjf: 1,
  priority: 2,
  rr: 3,
};

export interface CpuProcessInput {
  pid: number;
  arrivalTime: number;
  burstTime: number;
  priority: number;
}

export interface CpuProcessMetrics {
  pid: number;
  arrivalTime: number;
  burstTime: number;
  priority: number;
  completionTime: number;
  turnaroundTime: number;
  waitingTime: number;
  responseTime: number;
  firstStartTime: number;
}

export interface CpuGanttSegment {
  pid: number; // -1 for CPU IDLE
  processIndex: number; // -1 for CPU IDLE
  startTime: number;
  endTime: number;
  isIdle: boolean;
}

export interface CpuSummaryMetrics {
  avgTurnaroundTime: number;
  avgWaitingTime: number;
  avgResponseTime: number;
  cpuUtilization: number;
  throughput: number;
  totalBusyTime: number;
  makespan: number;
}

export interface CpuSimulationResult {
  algorithm: CpuAlgorithmId;
  quantum: number;
  processes: CpuProcessMetrics[];
  segments: CpuGanttSegment[];
  summary: CpuSummaryMetrics;
  executionMs: number;
}

/* ============================================================================
 * Memory Management Types (matching engine/include/memory_management.h)
 * ============================================================================ */

export type MemoryAlgorithmId = "first_fit" | "best_fit" | "worst_fit";

export const MEMORY_ALGO_CODE: Record<MemoryAlgorithmId, number> = {
  first_fit: 0,
  best_fit: 1,
  worst_fit: 2,
};

export interface MemoryProcessAllocation {
  processIndex: number;
  processSize: number;
  allocatedPartition: number; // -1 if unallocated
  internalFragmentation: number;
  partitionsScanned: number;
  isAllocated: boolean;
}

export interface MemoryPartitionAllocation {
  partitionIndex: number;
  partitionSize: number;
  allocatedProcess: number; // -1 if free
  usedSize: number;
  internalFragmentation: number;
  isFree: boolean;
}

export interface MemorySummaryMetrics {
  allocatedCount: number;
  unallocatedCount: number;
  totalMemory: number;
  totalAllocatedPartitionMemory: number;
  totalUsedMemory: number;
  totalInternalFragmentation: number;
  memoryUtilization: number;
}

export interface MemorySimulationResult {
  algorithm: MemoryAlgorithmId;
  processes: MemoryProcessAllocation[];
  partitions: MemoryPartitionAllocation[];
  summary: MemorySummaryMetrics;
  executionMs: number;
}

/* ============================================================================
 * Page Replacement Types (matching engine/include/page_replacement.h)
 * ============================================================================ */

export type PagingAlgorithmId = "fifo" | "lru" | "optimal";

export const PAGING_ALGO_CODE: Record<PagingAlgorithmId, number> = {
  fifo: 0,
  lru: 1,
  optimal: 2,
};

export interface PagingStepTrace {
  stepIndex: number;
  pageId: number;
  isHit: boolean;
  replacedPage: number; // -1 if hit or placed in empty frame
  targetFrame: number;
  cumulativeHits: number;
  cumulativeFaults: number;
  frames: number[]; // length === numFrames, -1 for empty
}

export interface PagingSummaryMetrics {
  totalReferences: number;
  pageHits: number;
  pageFaults: number;
  hitRatio: number;
  faultRatio: number;
}

export interface PagingSimulationResult {
  algorithm: PagingAlgorithmId;
  numFrames: number;
  references: number[];
  steps: PagingStepTrace[];
  summary: PagingSummaryMetrics;
  executionMs: number;
}
