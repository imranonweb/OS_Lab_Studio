import { describe, it, expect } from "vitest";
import {
  parseMemorySizeList,
  parseReferenceString,
  validateCpuInputs,
  validateMemoryInputs,
  validatePagingInputs,
} from "@/lib/validators";
import { buildCpuCsv, buildMemoryCsv, buildPagingCsv } from "@/lib/exporters";

describe("Frontend Input Validators", () => {
  it("validates CPU inputs and rejects edge-case violations", () => {
    expect(validateCpuInputs([], "fcfs", 2).valid).toBe(false);
    expect(
      validateCpuInputs([{ pid: 1, arrivalTime: -1, burstTime: 4, priority: 1 }], "fcfs", 2).valid
    ).toBe(false);
    expect(
      validateCpuInputs([{ pid: 1, arrivalTime: 0, burstTime: 0, priority: 1 }], "fcfs", 2).valid
    ).toBe(false);
    expect(
      validateCpuInputs(
        [
          { pid: 1, arrivalTime: 0, burstTime: 3, priority: 1 },
          { pid: 1, arrivalTime: 1, burstTime: 2, priority: 2 },
        ],
        "sjf",
        2
      ).valid
    ).toBe(false);
    expect(
      validateCpuInputs([{ pid: 1, arrivalTime: 0, burstTime: 3, priority: 1 }], "rr", 0).valid
    ).toBe(false);
    expect(
      validateCpuInputs([{ pid: 1, arrivalTime: 0, burstTime: 3, priority: 1 }], "rr", 2).valid
    ).toBe(true);
  });

  it("validates fixed-partition memory inputs", () => {
    expect(validateMemoryInputs([], [100]).valid).toBe(false);
    expect(validateMemoryInputs([100], []).valid).toBe(false);
    expect(validateMemoryInputs([0, 200], [100]).valid).toBe(false);
    expect(validateMemoryInputs([100, 200], [-5]).valid).toBe(false);
    expect(validateMemoryInputs([100, 500], [212]).valid).toBe(true);
  });

  it("parses comma/space-separated memory size lists cleanly and rejects invalid tokens", () => {
    expect(parseMemorySizeList("", "Partition size", 64).error).not.toBeNull();
    expect(parseMemorySizeList("100, abc, 200", "Partition size", 64).error).toContain("abc");
    expect(parseMemorySizeList("100, 0, 200", "Partition size", 64).error).toContain("between 1");
    expect(parseMemorySizeList("100, -50", "Process request", 64).error).not.toBeNull();

    const parsed = parseMemorySizeList("100, 500 200; 300", "Partition size", 64);
    expect(parsed.error).toBeNull();
    expect(parsed.values).toEqual([100, 500, 200, 300]);
  });

  it("parses and validates page reference strings", () => {
    expect(parseReferenceString("").error).not.toBeNull();
    expect(parseReferenceString("7, 0, abc").error).not.toBeNull();
    expect(parseReferenceString("7, -1, 2").error).not.toBeNull();

    const ok = parseReferenceString("7, 0 1; 2");
    expect(ok.error).toBeNull();
    expect(ok.refs).toEqual([7, 0, 1, 2]);

    expect(validatePagingInputs(ok.refs, 0).valid).toBe(false);
    expect(validatePagingInputs(ok.refs, 17).valid).toBe(false);
    expect(validatePagingInputs(ok.refs, 3).valid).toBe(true);
  });
});

describe("CSV Exporters", () => {
  it("formats CPU, Memory, and Paging results into structured CSV", () => {
    const cpuCsv = buildCpuCsv({
      algorithm: "fcfs",
      quantum: 2,
      executionMs: 0.1,
      processes: [
        {
          pid: 1,
          arrivalTime: 0,
          burstTime: 4,
          priority: 1,
          firstStartTime: 0,
          completionTime: 4,
          turnaroundTime: 4,
          waitingTime: 0,
          responseTime: 0,
        },
      ],
      segments: [{ pid: 1, processIndex: 0, startTime: 0, endTime: 4, isIdle: false }],
      summary: {
        avgTurnaroundTime: 4,
        avgWaitingTime: 0,
        avgResponseTime: 0,
        cpuUtilization: 100,
        throughput: 0.25,
        totalBusyTime: 4,
        makespan: 4,
      },
    });
    expect(cpuCsv).toContain("PID,Arrival Time,Burst Time");
    expect(cpuCsv).toContain("P1,0,4,1,0,4,4,0,0");

    const memCsv = buildMemoryCsv({
      algorithm: "best_fit",
      executionMs: 0.1,
      processes: [
        {
          processIndex: 0,
          processSize: 212,
          allocatedPartition: 3,
          internalFragmentation: 88,
          partitionsScanned: 5,
          isAllocated: true,
        },
      ],
      partitions: [
        {
          partitionIndex: 3,
          partitionSize: 300,
          allocatedProcess: 0,
          usedSize: 212,
          internalFragmentation: 88,
          isFree: false,
        },
      ],
      summary: {
        allocatedCount: 1,
        unallocatedCount: 0,
        totalMemory: 300,
        totalAllocatedPartitionMemory: 300,
        totalUsedMemory: 212,
        totalInternalFragmentation: 88,
        memoryUtilization: 70.67,
      },
    });
    expect(memCsv).toContain("P1,212,Allocated,Partition 4,88,5");

    const pageCsv = buildPagingCsv({
      algorithm: "lru",
      numFrames: 2,
      references: [1, 1],
      executionMs: 0.1,
      steps: [
        {
          stepIndex: 0,
          pageId: 1,
          isHit: false,
          replacedPage: -1,
          targetFrame: 0,
          cumulativeHits: 0,
          cumulativeFaults: 1,
          frames: [1, -1],
        },
        {
          stepIndex: 1,
          pageId: 1,
          isHit: true,
          replacedPage: -1,
          targetFrame: 0,
          cumulativeHits: 1,
          cumulativeFaults: 1,
          frames: [1, -1],
        },
      ],
      summary: {
        totalReferences: 2,
        pageHits: 1,
        pageFaults: 1,
        hitRatio: 0.5,
        faultRatio: 0.5,
      },
    });
    expect(pageCsv).toContain("1,1,FAULT,-,1,1,-,0,1");
    expect(pageCsv).toContain("2,1,HIT,-,1,1,-,1,1");
  });
});
