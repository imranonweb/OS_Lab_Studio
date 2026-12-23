import type { MemorySimulationResult } from "@/types/simulation";
import type { ExplanationDetailRow, StepExplanation } from "@/types/explanation";

const ALGO_NAMES: Record<MemorySimulationResult["algorithm"], string> = {
  first_fit: "First Fit",
  best_fit: "Best Fit",
  worst_fit: "Worst Fit",
};

/**
 * Derives a contextual allocation explanation strictly from the C11-generated
 * fixed-partition memory trace up to `stepCount` (1-indexed; 0 = initial state).
 */
export function explainMemoryStep(
  result: MemorySimulationResult,
  stepCount: number
): StepExplanation | null {
  const totalSteps = result.processes.length;
  if (totalSteps === 0) return null;

  if (stepCount <= 0) {
    return {
      stepLabel: `Initial State · 0 of ${totalSteps} requests processed`,
      statusLabel: "All Free",
      statusTone: "muted",
      currentStep: `All ${result.partitions.length} fixed memory partitions (${result.summary.totalMemory} KB total) are free and ready for allocation.`,
      decisionReason: `Press Play or Next Step to trace how ${ALGO_NAMES[result.algorithm]} evaluates partitions for Process P1 (${result.processes[0].processSize} KB).`,
      calculations: [
        `Total Memory Pool = ${result.summary.totalMemory} KB across ${result.partitions.length} partition${result.partitions.length === 1 ? "" : "s"}`,
      ],
      learningPoint:
        "In fixed-partition memory allocation, each partition holds at most one process and cannot be split or merged.",
      detailedSummary: `Starting state before any allocation under ${ALGO_NAMES[result.algorithm]}.`,
      detailRows: result.partitions.map((pt) => ({
        label: `Partition #${pt.partitionIndex + 1}`,
        value: `${pt.partitionSize} KB`,
        badge: "Free",
        tone: "muted",
      })),
    };
  }

  const idx = Math.min(stepCount, totalSteps) - 1;
  const proc = result.processes[idx];
  const stepLabel = `Request ${idx + 1} of ${totalSteps} · Process P${proc.processIndex + 1} (${proc.processSize} KB)`;

  // Observe which partitions were already occupied BEFORE this request
  const occupiedBefore = new Map<number, number>();
  for (let i = 0; i < idx; i++) {
    const prev = result.processes[i];
    if (prev.isAllocated) {
      occupiedBefore.set(prev.allocatedPartition, prev.processIndex);
    }
  }

  const freeParts = result.partitions.filter((pt) => !occupiedBefore.has(pt.partitionIndex));
  const fittingParts = freeParts.filter((pt) => pt.partitionSize >= proc.processSize);

  // Case 1: Allocation Failed
  if (!proc.isAllocated) {
    const largestFree = freeParts.reduce<(typeof freeParts)[number] | null>(
      (best, pt) => (!best || pt.partitionSize > best.partitionSize ? pt : best),
      null
    );

    const decisionReason =
      freeParts.length === 0
        ? `All ${result.partitions.length} fixed partitions were already occupied by earlier processes, leaving no free block for P${proc.processIndex + 1} (${proc.processSize} KB).`
        : `Scanned ${proc.partitionsScanned} partition${proc.partitionsScanned === 1 ? "" : "s"}, but none of the ${freeParts.length} free partition${freeParts.length === 1 ? "" : "s"} (${freeParts.map((p) => `#${p.partitionIndex + 1}: ${p.partitionSize} KB`).join(", ")}) could fit ${proc.processSize} KB.`;

    const calculations = largestFree
      ? [
          `Requested: ${proc.processSize} KB · Largest Free Block: Partition #${largestFree.partitionIndex + 1} (${largestFree.partitionSize} KB)`,
          `Shortfall = ${proc.processSize} − ${largestFree.partitionSize} = ${proc.processSize - largestFree.partitionSize} KB`,
        ]
      : [
          `Requested: ${proc.processSize} KB · Free Partitions Remaining: 0 of ${result.partitions.length}`,
        ];

    const detailRows: ExplanationDetailRow[] = result.partitions.map((pt) => {
      const owner = occupiedBefore.get(pt.partitionIndex);
      if (owner !== undefined) {
        return {
          label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
          value: `Already holds P${owner + 1}`,
          badge: "Occupied",
          tone: "muted",
        };
      }
      return {
        label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
        value: `Short by ${proc.processSize - pt.partitionSize} KB`,
        badge: "Too Small",
        tone: "coral",
      };
    });

    return {
      stepLabel,
      statusLabel: "Unallocated",
      statusTone: "coral",
      currentStep: `Allocation failed for Process P${proc.processIndex + 1} (${proc.processSize} KB).`,
      decisionReason,
      calculations,
      learningPoint:
        "Even if total free memory across multiple blocks exceeds a request, fixed partitions cannot be combined—placement order directly determines whether later large jobs fit.",
      detailedSummary: `${ALGO_NAMES[result.algorithm]} inspected ${proc.partitionsScanned} of ${result.partitions.length} partitions and found 0 fitting free blocks.`,
      detailRows,
    };
  }

  // Case 2: Successfully Allocated
  const chosen = result.partitions[proc.allocatedPartition];
  const otherFitting = fittingParts.filter((pt) => pt.partitionIndex !== chosen.partitionIndex);
  const usedPct = ((proc.processSize / chosen.partitionSize) * 100).toFixed(1);

  let decisionReason = "";
  let learningPoint = "";

  if (result.algorithm === "first_fit") {
    const skippedEarlier = result.partitions.filter((pt) => pt.partitionIndex < chosen.partitionIndex);
    const skippedNote =
      skippedEarlier.length > 0
        ? ` Earlier block${skippedEarlier.length === 1 ? "" : "s"} (${skippedEarlier
            .map((pt) =>
              occupiedBefore.has(pt.partitionIndex)
                ? `#${pt.partitionIndex + 1} occupied`
                : `#${pt.partitionIndex + 1} too small (${pt.partitionSize} KB)`
            )
            .join(", ")}) were skipped.`
        : "";
    const uninspected = result.partitions.length - proc.partitionsScanned;
    const stopNote =
      uninspected > 0
        ? ` Scanning stopped immediately, leaving ${uninspected} later block${uninspected === 1 ? "" : "s"} unchecked.`
        : "";
    decisionReason = `First Fit selected Partition #${chosen.partitionIndex + 1} (${chosen.partitionSize} KB) because it was the first free block ≥ ${proc.processSize} KB.${skippedNote}${stopNote}`;
    learningPoint =
      "First Fit minimizes search time by taking the earliest valid block, though claiming a large early partition can waste space and block larger later requests.";
  } else if (result.algorithm === "best_fit") {
    const rejectedNote =
      otherFitting.length > 0
        ? ` Other fitting blocks (${otherFitting
            .map((pt) => `#${pt.partitionIndex + 1}: ${pt.partitionSize - proc.processSize} KB waste`)
            .join(", ")}) were rejected because they left equal or greater waste.`
        : " It was the only free partition large enough to fit this request.";
    decisionReason = `Best Fit scanned all ${result.partitions.length} partitions and selected Partition #${chosen.partitionIndex + 1} (${chosen.partitionSize} KB) because it minimized internal fragmentation (${proc.internalFragmentation} KB).${rejectedNote}`;
    learningPoint =
      proc.internalFragmentation === 0
        ? "An exact fit produces 0 KB of internal fragmentation, achieving 100% utilization of that partition."
        : "Best Fit preserves larger partitions for bigger future processes by choosing the tightest fitting block, at the cost of scanning every partition.";
  } else {
    const rejectedNote =
      otherFitting.length > 0
        ? ` Smaller fitting blocks (${otherFitting
            .map((pt) => `#${pt.partitionIndex + 1}: ${pt.partitionSize} KB`)
            .join(", ")}) were rejected in favor of the largest available size.`
        : " It was the only free partition large enough to fit this request.";
    decisionReason = `Worst Fit scanned all ${result.partitions.length} partitions and selected Partition #${chosen.partitionIndex + 1} (${chosen.partitionSize} KB) because it was the largest fitting free block.${rejectedNote}`;
    learningPoint =
      "Under fixed partitions (no splitting), Worst Fit maximizes internal fragmentation and consumes the largest blocks first.";
  }

  const detailRows: ExplanationDetailRow[] = result.partitions.map((pt) => {
    if (pt.partitionIndex === chosen.partitionIndex) {
      return {
        label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
        value: `Fits P${proc.processIndex + 1} (${proc.processSize} KB) · ${proc.internalFragmentation} KB internal frag`,
        badge: "Selected",
        tone: "green",
      };
    }
    const owner = occupiedBefore.get(pt.partitionIndex);
    if (owner !== undefined) {
      return {
        label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
        value: `Already holds P${owner + 1}`,
        badge: "Occupied",
        tone: "muted",
      };
    }
    if (result.algorithm === "first_fit" && pt.partitionIndex >= proc.partitionsScanned) {
      return {
        label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
        value: "Not scanned (First Fit stopped at first match)",
        badge: "Skipped",
        tone: "muted",
      };
    }
    if (pt.partitionSize < proc.processSize) {
      return {
        label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
        value: `Smaller than ${proc.processSize} KB`,
        badge: "Too Small",
        tone: "coral",
      };
    }
    return {
      label: `Partition #${pt.partitionIndex + 1} (${pt.partitionSize} KB)`,
      value: `Would leave ${pt.partitionSize - proc.processSize} KB internal frag`,
      badge: "Not Chosen",
      tone: "amber",
    };
  });

  return {
    stepLabel,
    statusLabel: `Allocated → Block #${chosen.partitionIndex + 1}`,
    statusTone: "green",
    currentStep: `Process P${proc.processIndex + 1} (${proc.processSize} KB) was placed into Partition #${chosen.partitionIndex + 1} (${chosen.partitionSize} KB).`,
    decisionReason,
    calculations: [
      `Internal Fragmentation = ${chosen.partitionSize} KB − ${proc.processSize} KB = ${proc.internalFragmentation} KB`,
      `Partition Occupancy = (${proc.processSize} / ${chosen.partitionSize}) × 100 = ${usedPct}% · Blocks Scanned = ${proc.partitionsScanned}/${result.partitions.length}`,
    ],
    learningPoint,
    detailedSummary: `${ALGO_NAMES[result.algorithm]} examined ${proc.partitionsScanned} of ${result.partitions.length} partitions (${fittingParts.length} free block${fittingParts.length === 1 ? "" : "s"} fit ${proc.processSize} KB).`,
    detailRows,
  };
}
