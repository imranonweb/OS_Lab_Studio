import type {
  CpuSimulationResult,
  MemorySimulationResult,
  PagingSimulationResult,
} from "@/types/simulation";

function csvEscape(val: string | number | boolean): string {
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCpuCsv(result: CpuSimulationResult): string {
  const lines: string[] = [];
  lines.push(`# OS Lab Studio — CPU Scheduling (${result.algorithm.toUpperCase()})`);
  lines.push("PID,Arrival Time,Burst Time,Priority,First Start,Completion Time,Turnaround Time,Waiting Time,Response Time");
  for (const p of result.processes) {
    lines.push(
      [
        `P${p.pid}`,
        p.arrivalTime,
        p.burstTime,
        p.priority,
        p.firstStartTime,
        p.completionTime,
        p.turnaroundTime,
        p.waitingTime,
        p.responseTime,
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  lines.push("");
  lines.push("Metric,Value");
  lines.push(`Avg Turnaround Time,${result.summary.avgTurnaroundTime.toFixed(4)}`);
  lines.push(`Avg Waiting Time,${result.summary.avgWaitingTime.toFixed(4)}`);
  lines.push(`Avg Response Time,${result.summary.avgResponseTime.toFixed(4)}`);
  lines.push(`CPU Utilization (%),${result.summary.cpuUtilization.toFixed(2)}`);
  lines.push(`Throughput (proc/unit),${result.summary.throughput.toFixed(4)}`);
  lines.push(`Total Busy Time,${result.summary.totalBusyTime}`);
  lines.push(`Makespan,${result.summary.makespan}`);
  return lines.join("\n");
}

export function buildMemoryCsv(result: MemorySimulationResult): string {
  const lines: string[] = [];
  lines.push(`# OS Lab Studio — Fixed-Partition Memory Allocation (${result.algorithm})`);
  lines.push("Process,Size (KB),Status,Assigned Partition,Internal Fragmentation (KB),Partitions Scanned");
  for (const p of result.processes) {
    lines.push(
      [
        `P${p.processIndex + 1}`,
        p.processSize,
        p.isAllocated ? "Allocated" : "Unallocated",
        p.isAllocated ? `Partition ${p.allocatedPartition + 1}` : "None",
        p.internalFragmentation,
        p.partitionsScanned,
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  lines.push("");
  lines.push("Metric,Value");
  lines.push(`Allocated Processes,${result.summary.allocatedCount}`);
  lines.push(`Unallocated Processes,${result.summary.unallocatedCount}`);
  lines.push(`Total Memory (KB),${result.summary.totalMemory}`);
  lines.push(`Allocated Partition Memory (KB),${result.summary.totalAllocatedPartitionMemory}`);
  lines.push(`Used Process Memory (KB),${result.summary.totalUsedMemory}`);
  lines.push(`Total Internal Fragmentation (KB),${result.summary.totalInternalFragmentation}`);
  lines.push(`Memory Utilization (%),${result.summary.memoryUtilization.toFixed(2)}`);
  return lines.join("\n");
}

export function buildPagingCsv(result: PagingSimulationResult): string {
  const lines: string[] = [];
  lines.push(`# OS Lab Studio — Page Replacement (${result.algorithm.toUpperCase()}, ${result.numFrames} frames)`);
  const frameHeaders = Array.from({ length: result.numFrames }, (_, i) => `Frame ${i + 1}`);
  lines.push(["Step", "Page Ref", "Status", "Replaced Page", "Target Frame", ...frameHeaders, "Cum. Hits", "Cum. Faults"].join(","));

  for (const s of result.steps) {
    lines.push(
      [
        s.stepIndex + 1,
        s.pageId,
        s.isHit ? "HIT" : "FAULT",
        s.replacedPage >= 0 ? s.replacedPage : "-",
        s.targetFrame + 1,
        ...s.frames.map((f) => (f >= 0 ? f : "-")),
        s.cumulativeHits,
        s.cumulativeFaults,
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  lines.push("");
  lines.push("Metric,Value");
  lines.push(`Total References,${result.summary.totalReferences}`);
  lines.push(`Page Hits,${result.summary.pageHits}`);
  lines.push(`Page Faults,${result.summary.pageFaults}`);
  lines.push(`Hit Ratio,${result.summary.hitRatio.toFixed(4)}`);
  lines.push(`Fault Ratio,${result.summary.faultRatio.toFixed(4)}`);
  return lines.join("\n");
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
