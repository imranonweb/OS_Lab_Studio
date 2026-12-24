import type { AlgorithmGuide } from "@/components/common/algorithm-info";
import type { CpuAlgorithmId, CpuProcessInput } from "@/types/simulation";

export interface CpuPreset {
  id: string;
  label: string;
  description: string;
  meaning: string;
  whatToWatch: string;
  recommendedAlgo?: CpuAlgorithmId;
  quantum: number;
  processes: CpuProcessInput[];
}

export const CPU_PRESETS: CpuPreset[] = [
  {
    id: "standard",
    label: "Textbook Standard",
    description: "Staggered arrivals with mixed bursts and priorities",
    meaning:
      "Four processes arrive at staggered times (t = 0, 1, 2, 4) with varied burst lengths (2–6) and priorities (1–3), representing a balanced general-purpose workload.",
    whatToWatch:
      "Notice how P1 starts first at t = 0 while P2, P3, and P4 queue up—then SJF picks P3 (BT=2) next, Priority picks P2 (Priority=1), and Round Robin shares time slices every 2 units.",
    quantum: 2,
    processes: [
      { pid: 1, arrivalTime: 0, burstTime: 6, priority: 2 },
      { pid: 2, arrivalTime: 1, burstTime: 4, priority: 1 },
      { pid: 3, arrivalTime: 2, burstTime: 2, priority: 3 },
      { pid: 4, arrivalTime: 4, burstTime: 3, priority: 2 },
    ],
  },
  {
    id: "convoy",
    label: "Convoy Effect",
    description: "One long CPU-bound job blocks three short jobs under FCFS",
    meaning:
      "P1 arrives at t = 0 with a long 18-unit CPU burst while three short jobs (bursts 1–2) arrive immediately after at t = 1, 2, and 3.",
    whatToWatch:
      "Under FCFS, all three short jobs wait behind P1 (high Avg Waiting & Response Time). In Round Robin (Q=2), short jobs finish early with dramatically lower response time.",
    recommendedAlgo: "fcfs",
    quantum: 2,
    processes: [
      { pid: 1, arrivalTime: 0, burstTime: 18, priority: 3 },
      { pid: 2, arrivalTime: 1, burstTime: 2, priority: 1 },
      { pid: 3, arrivalTime: 2, burstTime: 1, priority: 2 },
      { pid: 4, arrivalTime: 3, burstTime: 2, priority: 1 },
    ],
  },
  {
    id: "idle_gaps",
    label: "CPU Idle Intervals",
    description: "Initial delay and mid-run gap demonstrating idle detection",
    meaning:
      "No process exists at t = 0 (P1 arrives at t = 2), and there is a quiet gap before the second batch (P3, P4) arrives at t = 13–14.",
    whatToWatch:
      "Watch for explicit hatched IDLE blocks at [0–2] and [9–13], which extend makespan and drop CPU utilization below 100% across every algorithm.",
    quantum: 3,
    processes: [
      { pid: 1, arrivalTime: 2, burstTime: 4, priority: 2 },
      { pid: 2, arrivalTime: 3, burstTime: 3, priority: 1 },
      { pid: 3, arrivalTime: 13, burstTime: 5, priority: 2 },
      { pid: 4, arrivalTime: 14, burstTime: 2, priority: 1 },
    ],
  },
  {
    id: "rr_boundary",
    label: "RR Quantum Boundary",
    description: "Arrivals land exactly on quantum boundaries to inspect ready-queue order",
    meaning:
      "With Time Quantum Q = 2, P3 arrives at t = 2 and P4 arrives at t = 4—landing on the exact instants when P1 and P2 finish their time slices.",
    whatToWatch:
      "Inspect the ready-queue boundary rule: newly arrived processes at t = 2 and t = 4 are enqueued BEFORE the preempted running process returns to the back of the queue.",
    recommendedAlgo: "rr",
    quantum: 2,
    processes: [
      { pid: 1, arrivalTime: 0, burstTime: 5, priority: 2 },
      { pid: 2, arrivalTime: 1, burstTime: 3, priority: 1 },
      { pid: 3, arrivalTime: 2, burstTime: 1, priority: 3 },
      { pid: 4, arrivalTime: 4, burstTime: 4, priority: 2 },
    ],
  },
];

export const CPU_ALGO_META: Record<
  CpuAlgorithmId,
  { short: string; label: string; mode: "Non-preemptive" | "Preemptive" }
> = {
  fcfs: { short: "FCFS", label: "First Come First Serve", mode: "Non-preemptive" },
  sjf: { short: "SJF", label: "Shortest Job First", mode: "Non-preemptive" },
  priority: { short: "Priority", label: "Priority Scheduling", mode: "Non-preemptive" },
  rr: { short: "Round Robin", label: "Round Robin", mode: "Preemptive" },
};

export const CPU_ALGO_GUIDES: Record<CpuAlgorithmId, AlgorithmGuide> = {
  fcfs: {
    name: "First Come First Serve (FCFS)",
    category: "Non-preemptive CPU Scheduling",
    definition:
      "Dispatches processes strictly in order of their arrival time, running each process to completion without preemption.",
    howItWorks: [
      "Sort processes by Arrival Time ascending (ties break deterministically by input row order).",
      "If the CPU clock is behind the next process's arrival time, record an IDLE segment and advance the clock.",
      "Execute the selected process uninterrupted for its full Burst Time.",
      "Compute CT, TAT = CT - AT, WT = TAT - BT, and RT = First Start - AT.",
    ],
    advantages: [
      "Simplest scheduling policy with minimal scheduler overhead.",
      "Zero starvation — every arrived process eventually executes.",
      "Deterministic and easy to reason about in batch queues.",
    ],
    limitations: [
      "Suffers from the Convoy Effect: short processes wait behind one long CPU-bound job.",
      "Often produces high average waiting and response times for interactive workloads.",
    ],
    complexity: "O(n log n)",
    walkthrough:
      "If P1(AT=0, BT=18) arrives before P2(AT=1, BT=2), FCFS runs P1 for [0..18] before P2 starts at t=18, giving P2 a waiting time of 17.",
  },
  sjf: {
    name: "Shortest Job First (Non-preemptive)",
    category: "Non-preemptive CPU Scheduling",
    definition:
      "Among all processes currently in the ready queue, selects the process with the smallest CPU burst time and runs it to completion.",
    howItWorks: [
      "At the current clock time t, inspect all uncompleted processes with Arrival Time <= t.",
      "If none are ready, emit a CPU IDLE interval until the earliest future arrival.",
      "Choose the ready process with minimum Burst Time (ties break by earlier Arrival Time, then input order).",
      "Run the chosen process to completion and advance t.",
    ],
    advantages: [
      "Provably minimizes average waiting time among non-preemptive schedules for a fixed ready set.",
      "Eliminates severe convoy delays for short jobs arriving while the CPU is busy.",
    ],
    limitations: [
      "Requires knowing or accurately predicting future CPU burst lengths.",
      "Long jobs can suffer starvation if shorter jobs keep arriving continuously.",
    ],
    complexity: "O(n²)",
    walkthrough:
      "When P1 finishes at t=7 and P2(BT=4), P3(BT=1), P4(BT=4) are waiting, SJF runs P3 first ([7..8]), then P2 before P4 by earlier arrival.",
  },
  priority: {
    name: "Priority Scheduling (Non-preemptive)",
    category: "Non-preemptive CPU Scheduling",
    definition:
      "Assigns each process a numeric priority (smaller number = higher priority) and always dispatches the highest-priority ready process.",
    howItWorks: [
      "At clock time t, gather all uncompleted processes with Arrival Time <= t.",
      "If no process is ready, emit a CPU IDLE segment and jump to the next arrival time.",
      "Select the ready process with the lowest priority number (ties break by earlier Arrival Time, then input order).",
      "Execute to completion before selecting the next highest-priority process.",
    ],
    advantages: [
      "Allows critical system or latency-sensitive tasks to bypass background batch jobs.",
      "Maps naturally to static or dynamic OS priority queues.",
    ],
    limitations: [
      "Low-priority processes can starve indefinitely without an aging mechanism.",
      "Non-preemptive mode still delays a newly arrived high-priority job until the current burst finishes.",
    ],
    complexity: "O(n²)",
    walkthrough:
      "With priority 1 > priority 3, a newly arrived P2(Priority=1) runs immediately after the currently executing job finishes, ahead of earlier Priority=3 jobs.",
  },
  rr: {
    name: "Round Robin (Preemptive)",
    category: "Preemptive CPU Scheduling",
    definition:
      "Time-sharing scheduler that cycles through a FIFO ready queue, granting each process up to one fixed Time Quantum per turn.",
    howItWorks: [
      "Maintain a FIFO ready queue initialized with processes arriving at or before t.",
      "Dequeue the front process and run it for slice = min(remaining_burst, quantum).",
      "Enqueue all newly arrived processes (Arrival Time <= t + slice) BEFORE re-enqueuing the preempted process if it has remaining burst.",
      "If the ready queue becomes empty while future arrivals remain, emit an IDLE segment.",
    ],
    advantages: [
      "Delivers low, predictable response times ideal for interactive time-sharing systems.",
      "Fair CPU allocation with zero starvation.",
    ],
    limitations: [
      "Too small a quantum increases context-switch overhead in real systems.",
      "Too large a quantum degenerates Round Robin into FCFS.",
    ],
    complexity: "O(n + total_slices)",
    walkthrough:
      "With Q=2 and P1(AT=0,BT=5), P2(AT=1,BT=3), P3(AT=2,BT=1): P1 runs [0..2]; P2 & P3 arrive by t=2 and enter the queue before P1 re-queues -> [P2, P3, P1].",
  },
};
