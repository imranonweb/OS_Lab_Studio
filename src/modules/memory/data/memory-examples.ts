import type { AlgorithmGuide } from "@/components/common/algorithm-info";
import type { MemoryAlgorithmId } from "@/types/simulation";

export interface MemoryPreset {
  id: string;
  label: string;
  description: string;
  meaning: string;
  whatToWatch: string;
  partitions: number[];
  processes: number[];
}

export const MEMORY_PRESETS: MemoryPreset[] = [
  {
    id: "classic",
    label: "Silberschatz Classic",
    description: "Best Fit allocates all 4 processes; First Fit & Worst Fit leave P4 unallocated",
    meaning:
      "The standard Operating System Concepts textbook benchmark: five fixed partitions [100, 500, 200, 300, 600 KB] receiving four requests [212, 417, 112, 426 KB].",
    whatToWatch:
      "Best Fit places all 4/4 processes by saving the 500 KB and 600 KB blocks for P2 and P4, whereas First Fit and Worst Fit consume large blocks early and fail on P4 (426 KB).",
    partitions: [100, 500, 200, 300, 600],
    processes: [212, 417, 112, 426],
  },
  {
    id: "fragmentation",
    label: "Fragmentation Contrast",
    description: "Highlights internal fragmentation differences across partition sizes",
    meaning:
      "Power-of-two-style partitions [128, 256, 512, 1024, 384 KB] paired with medium-to-large requests [120, 300, 500, 240 KB] where every strategy can place all 4 processes.",
    whatToWatch:
      "Even when all 4 processes fit, compare how much unused internal space (yellow hatch) Worst Fit wastes inside the 1024 KB block compared to Best Fit.",
    partitions: [128, 256, 512, 1024, 384],
    processes: [120, 300, 500, 240],
  },
  {
    id: "oversized",
    label: "Exact Fit & Oversized",
    description: "Includes an exact 0-waste match and an oversized unallocated request",
    meaning:
      "Includes P1 (300 KB) which exactly matches Partition #2 (300 KB), alongside P3 (600 KB) which is larger than every single fixed partition (max 450 KB).",
    whatToWatch:
      "See 0 KB internal fragmentation on an exact-fit placement and observe how P3 fails cleanly with a 150 KB shortfall because fixed partitions cannot be combined.",
    partitions: [150, 300, 450, 200],
    processes: [300, 180, 600, 140],
  },
  {
    id: "ties",
    label: "Equal-Partition Ties",
    description: "Demonstrates deterministic lowest-index tie-breaking",
    meaning:
      "Three identical 256 KB partitions followed by one 512 KB partition, with requests [128, 200, 256, 400 KB].",
    whatToWatch:
      "When multiple free partitions tie for Best Fit or Worst Fit, the C engine breaks ties deterministically by selecting the lowest partition index (#1 → #2 → #3).",
    partitions: [256, 256, 256, 512],
    processes: [128, 200, 256, 400],
  },
];

export const MEMORY_ALGO_META: Record<
  MemoryAlgorithmId,
  { label: string; rule: string }
> = {
  first_fit: {
    label: "First Fit",
    rule: "First free partition large enough (lowest index)",
  },
  best_fit: {
    label: "Best Fit",
    rule: "Smallest fitting free partition (minimizes internal waste)",
  },
  worst_fit: {
    label: "Worst Fit",
    rule: "Largest fitting free partition (maximizes leftover space)",
  },
};

export const MEMORY_ALGO_GUIDES: Record<MemoryAlgorithmId, AlgorithmGuide> = {
  first_fit: {
    name: "First Fit (Fixed-Partition)",
    category: "Contiguous Memory Allocation",
    definition:
      "Scans fixed memory partitions sequentially from index 0 and assigns each process to the very first free partition that is at least as large as the process.",
    howItWorks: [
      "Iterate through partitions in order starting from Partition 1.",
      "Skip partitions that are already occupied or smaller than the process request.",
      "Stop immediately at the first fitting free partition and mark it allocated.",
      "Compute Internal Fragmentation = Partition Size − Process Size.",
    ],
    advantages: [
      "Fastest allocation lookup because scanning stops on the first match.",
      "Simple to implement with low CPU overhead.",
    ],
    limitations: [
      "Can place a small process into a large early partition, blocking larger subsequent requests.",
      "Fixed partitions cannot be split, causing internal fragmentation whenever a process is smaller than its partition.",
    ],
    complexity: "O(p × m) worst-case, fast in practice",
    walkthrough:
      "With partitions [100, 500, 200, 300, 600], P1(212 KB) skips 100 KB and immediately claims Partition 2 (500 KB), leaving 288 KB of internal fragmentation.",
  },
  best_fit: {
    name: "Best Fit (Fixed-Partition)",
    category: "Contiguous Memory Allocation",
    definition:
      "Evaluates every free partition and chooses the smallest partition capable of holding the process, minimizing internal fragmentation for that placement.",
    howItWorks: [
      "Scan all partitions to find every free partition with Partition Size >= Process Size.",
      "Pick the candidate minimizing (Partition Size − Process Size).",
      "Break ties deterministically by choosing the lowest partition index.",
      "Allocate the partition to the process and record internal fragmentation.",
    ],
    advantages: [
      "Minimizes wasted space inside allocated fixed partitions.",
      "Preserves large partitions for later large processes (e.g., fitting all 4 jobs in the Silberschatz benchmark).",
    ],
    limitations: [
      "Must inspect every partition on every allocation request (full scan).",
      "Still subject to internal fragmentation whenever exact partition sizes are unavailable.",
    ],
    complexity: "O(p × m)",
    walkthrough:
      "With partitions [100, 500, 200, 300, 600], P1(212 KB) scans all 5 blocks and chooses Partition 4 (300 KB) for only 88 KB internal fragmentation instead of 288 KB.",
  },
  worst_fit: {
    name: "Worst Fit (Fixed-Partition)",
    category: "Contiguous Memory Allocation",
    definition:
      "Evaluates every free partition and assigns the process to the largest available partition that fits.",
    howItWorks: [
      "Scan all partitions to find every free partition with Partition Size >= Process Size.",
      "Select the partition maximizing (Partition Size − Process Size).",
      "Break ties deterministically by lowest partition index.",
      "Allocate the partition and record its internal fragmentation.",
    ],
    advantages: [
      "In dynamic-partition systems, tends to leave larger usable remainders after splitting.",
      "Useful educational contrast against Best Fit when studying fixed-partition fragmentation.",
    ],
    limitations: [
      "Under a fixed-partition model (where partitions are NOT split), Worst Fit maximizes internal fragmentation and consumes large partitions early.",
      "Requires a full scan of all partitions for each allocation.",
    ],
    complexity: "O(p × m)",
    walkthrough:
      "With partitions [100, 500, 200, 300, 600], P1(212 KB) claims the largest block — Partition 5 (600 KB) — creating 388 KB of unused internal space.",
  },
};
