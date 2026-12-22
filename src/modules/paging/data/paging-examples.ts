import type { AlgorithmGuide } from "@/components/common/algorithm-info";
import type { PagingAlgorithmId } from "@/types/simulation";

export interface PagingPreset {
  id: string;
  label: string;
  description: string;
  frames: number;
  recommendedAlgo?: PagingAlgorithmId;
  references: number[];
}

export const PAGING_PRESETS: PagingPreset[] = [
  {
    id: "classic",
    label: "Silberschatz Classic",
    description: "20-page textbook trace: FIFO 15 faults, LRU 12 faults, Optimal 9 faults (3 frames)",
    frames: 3,
    references: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1],
  },
  {
    id: "belady",
    label: "Belady's Anomaly (FIFO)",
    description: "Classic FIFO anomaly: 9 faults at 3 frames vs 10 faults at 4 frames!",
    frames: 4,
    recommendedAlgo: "fifo",
    references: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
  },
  {
    id: "locality",
    label: "Temporal Locality",
    description: "Hot working set favoring LRU over FIFO",
    frames: 3,
    recommendedAlgo: "lru",
    references: [1, 2, 3, 1, 2, 4, 1, 2, 5, 1, 2, 3, 1, 2],
  },
  {
    id: "thrashing",
    label: "Sequential Loop (Thrash)",
    description: "Loop larger than available frame count demonstrates high fault rate",
    frames: 3,
    references: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  },
];

export const PAGING_ALGO_META: Record<
  PagingAlgorithmId,
  { label: string; policy: string }
> = {
  fifo: { label: "FIFO", policy: "Evicts the page loaded earliest into memory" },
  lru: { label: "LRU", policy: "Evicts the page least recently referenced" },
  optimal: { label: "Optimal", policy: "Evicts the page needed farthest in the future" },
};

export const PAGING_ALGO_GUIDES: Record<PagingAlgorithmId, AlgorithmGuide> = {
  fifo: {
    name: "First-In, First-Out (FIFO)",
    category: "Page Replacement",
    definition:
      "Tracks the load order of resident pages in a simple queue and evicts whichever page has been in memory the longest upon a page fault.",
    howItWorks: [
      "Check whether the requested page is already in any frame (HIT).",
      "On a FAULT, place the page into the first empty frame if one is available.",
      "If all frames are full, evict the page with the oldest load timestamp and insert the new page in its slot.",
      "Ignore page hits when updating load age — arrival time alone governs eviction.",
    ],
    advantages: [
      "Trivial O(1) queue logic with minimal hardware support required.",
      "Completely deterministic and easy to audit.",
    ],
    limitations: [
      "Frequently used pages can be evicted simply because they were loaded early.",
      "Subject to Belady's Anomaly: adding more frames can occasionally increase page faults (try the Belady preset with 3 vs 4 frames).",
    ],
    complexity: "O(r × f)",
    walkthrough:
      "With 3 frames and [1, 2, 3, 4, 1, 2, 5...], loading page 4 evicts page 1 (loaded at step 1), even though page 1 is referenced again immediately at step 5.",
  },
  lru: {
    name: "Least Recently Used (LRU)",
    category: "Page Replacement",
    definition:
      "Approximates Optimal replacement by assuming that pages referenced recently are likely to be referenced again soon (temporal locality).",
    howItWorks: [
      "Check resident frames for the requested page.",
      "On a HIT, refresh that frame's last-used timestamp to the current step.",
      "On a FAULT with an empty frame, load the page and stamp last-used = current step.",
      "When full, evict the frame with the smallest last-used timestamp.",
    ],
    advantages: [
      "Strong real-world hit rates on workloads with temporal locality.",
      "Stack algorithm: immune to Belady's Anomaly — more frames never cause more faults.",
    ],
    limitations: [
      "True LRU requires tracking recency on every memory access, which is expensive in real MMU hardware (kernels often approximate it with Clock/Second-Chance).",
      "Performs poorly on pure sequential scans larger than frame capacity.",
    ],
    complexity: "O(r × f)",
    walkthrough:
      "When frames hold [2, 0, 1] and page 0 is hit at step 5, page 0's recency updates; on the next fault for page 3, page 1 (oldest touch) is evicted instead of page 0.",
  },
  optimal: {
    name: "Optimal (Belady's MIN)",
    category: "Page Replacement",
    definition:
      "Theoretical lower-bound policy that evicts the resident page whose next reference lies farthest in the future, or which will never be referenced again.",
    howItWorks: [
      "Check resident frames for the requested page (HIT if present).",
      "On a FAULT when full, scan forward in the reference string from step + 1 for every resident page.",
      "Select the page with the largest next-use index (or infinity if never used again; ties break deterministically by oldest load order).",
      "Evict that victim page and load the requested page.",
    ],
    advantages: [
      "Provably achieves the minimum possible number of page faults for any reference string and frame count.",
      "Immune to Belady's Anomaly and serves as the gold benchmark for evaluating practical policies.",
    ],
    limitations: [
      "Impossible to implement in general-purpose OS kernels because future memory accesses are unknown in advance.",
    ],
    complexity: "O(r² × f)",
    walkthrough:
      "At step 4 of [7, 0, 1, 2, 0, 3, ...], frames hold [7, 0, 1]. Next uses are 0@step 5, 1@step 14, and 7@step 18 — so Optimal evicts 7.",
  },
};
