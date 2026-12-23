import type { CpuSimulationResult } from "@/types/simulation";
import type { ExplanationDetailRow, StepExplanation } from "@/types/explanation";

const ALGO_NAMES: Record<CpuSimulationResult["algorithm"], string> = {
  fcfs: "First Come First Serve (FCFS)",
  sjf: "Shortest Job First (Non-preemptive)",
  priority: "Priority Scheduling (Non-preemptive)",
  rr: "Round Robin (Preemptive)",
};

/**
 * Derives a contextual, step-level explanation purely from the C11-generated
 * CPU scheduling trace without re-implementing or altering scheduling decisions.
 */
export function explainCpuStep(
  result: CpuSimulationResult,
  segmentIndex: number
): StepExplanation | null {
  if (segmentIndex < 0 || segmentIndex >= result.segments.length) {
    return null;
  }

  const seg = result.segments[segmentIndex];
  const duration = seg.endTime - seg.startTime;
  const totalSegments = result.segments.length;
  const stepLabel = `Segment ${segmentIndex + 1} of ${totalSegments} · t = ${seg.startTime} → ${seg.endTime}`;

  // Observe prior CPU time consumed by each process from earlier C11 segments
  const executedBefore = new Map<number, number>();
  for (const p of result.processes) {
    executedBefore.set(p.pid, 0);
  }
  for (let i = 0; i < segmentIndex; i++) {
    const prev = result.segments[i];
    if (!prev.isIdle) {
      executedBefore.set(
        prev.pid,
        (executedBefore.get(prev.pid) ?? 0) + (prev.endTime - prev.startTime)
      );
    }
  }

  // Handle CPU IDLE segment
  if (seg.isIdle) {
    const nextArrivals = result.processes
      .filter((p) => p.arrivalTime === seg.endTime)
      .map((p) => `P${p.pid}`);
    const futureProcs = result.processes.filter(
      (p) => p.arrivalTime > seg.startTime && (executedBefore.get(p.pid) ?? 0) < p.burstTime
    );

    const detailRows: ExplanationDetailRow[] = futureProcs.map((p) => ({
      label: `P${p.pid}`,
      value: `Arrives at t = ${p.arrivalTime} (BT = ${p.burstTime}, Priority = ${p.priority})`,
      badge: p.arrivalTime === seg.endTime ? "Next Arrival" : "Pending",
      tone: p.arrivalTime === seg.endTime ? "cyan" : "muted",
    }));

    return {
      stepLabel,
      statusLabel: "CPU Idle",
      statusTone: "muted",
      currentStep: `CPU remained idle for ${duration} time unit${duration === 1 ? "" : "s"} from t = ${seg.startTime} to t = ${seg.endTime}.`,
      decisionReason:
        nextArrivals.length > 0
          ? `No unfinished process had arrived by t = ${seg.startTime}. The scheduler advanced the clock until ${nextArrivals.join(", ")} arrived at t = ${seg.endTime}.`
          : `No ready processes were available in the ready queue during [${seg.startTime}, ${seg.endTime}].`,
      calculations: [
        `Idle Duration = ${seg.endTime} − ${seg.startTime} = ${duration} unit${duration === 1 ? "" : "s"}`,
        `Overall CPU Utilization = (${result.summary.totalBusyTime} / ${result.summary.makespan}) × 100 = ${result.summary.cpuUtilization.toFixed(1)}%`,
      ],
      learningPoint:
        "Idle intervals occur when the ready queue is empty while future processes have not yet arrived, extending total makespan and lowering CPU utilization.",
      detailedSummary: `${ALGO_NAMES[result.algorithm]} does not invent work when the ready queue is empty; it records an explicit IDLE interval until the earliest future arrival.`,
      detailRows,
    };
  }

  // Handle Process Execution segment
  const proc = result.processes[seg.processIndex];
  const ranBefore = executedBefore.get(proc.pid) ?? 0;
  const remBefore = proc.burstTime - ranBefore;
  const remAfter = remBefore - duration;
  const isFirstRun = seg.startTime === proc.firstStartTime;
  const isFinished = seg.endTime === proc.completionTime;

  // Observe other processes that had arrived by seg.startTime and still had work left
  const waitingPeers = result.processes.filter((p) => {
    if (p.pid === proc.pid) return false;
    const done = executedBefore.get(p.pid) ?? 0;
    return p.arrivalTime <= seg.startTime && done < p.burstTime;
  });

  const waitingListText =
    waitingPeers.length > 0
      ? waitingPeers.map((p) => `P${p.pid}`).join(", ")
      : "none";

  let decisionReason = "";
  let learningPoint = "";
  let detailedSummary = "";

  if (result.algorithm === "fcfs") {
    const tiedAt = waitingPeers.filter((p) => p.arrivalTime === proc.arrivalTime);
    if (waitingPeers.length === 0) {
      decisionReason = `Process P${proc.pid} (AT = ${proc.arrivalTime}) was the only ready process in the queue at t = ${seg.startTime}, so FCFS dispatched it immediately for its full burst (${proc.burstTime}).`;
    } else if (tiedAt.length > 0) {
      decisionReason = `Process P${proc.pid} tied with ${tiedAt.map((p) => `P${p.pid}`).join(", ")} at arrival time AT = ${proc.arrivalTime}, and was selected by deterministic input order while ${waitingListText} waited.`;
    } else {
      decisionReason = `Process P${proc.pid} was selected because it had the earliest arrival time (AT = ${proc.arrivalTime}) among all waiting processes (${waitingListText}).`;
    }
    learningPoint =
      "FCFS runs each process to completion in strict arrival order. It prevents starvation, but a long early job can delay shorter jobs behind it (the Convoy Effect).";
    detailedSummary = `Non-preemptive FCFS holds the CPU for the entire burst of ${proc.burstTime} units once P${proc.pid} starts at t = ${seg.startTime}.`;
  } else if (result.algorithm === "sjf") {
    const tiedBt = waitingPeers.filter((p) => p.burstTime === proc.burstTime);
    if (waitingPeers.length === 0) {
      decisionReason = `Process P${proc.pid} (BT = ${proc.burstTime}) was the only process ready at t = ${seg.startTime}, so SJF ran it non-preemptively to completion.`;
    } else if (tiedBt.length > 0) {
      decisionReason = `Process P${proc.pid} tied for the shortest burst time (BT = ${proc.burstTime}) with ${tiedBt.map((p) => `P${p.pid}`).join(", ")} and won the deterministic tie-break (earlier arrival AT = ${proc.arrivalTime} / input order) while ${waitingListText} waited.`;
    } else {
      const peerDesc = waitingPeers.map((p) => `P${p.pid} (BT=${p.burstTime})`).join(", ");
      decisionReason = `Process P${proc.pid} was selected because it had the shortest burst time (BT = ${proc.burstTime}) among all arrived ready processes; waiting: ${peerDesc}.`;
    }
    learningPoint =
      "Non-preemptive SJF minimizes average waiting time for a fixed ready set, though it requires knowing burst times in advance and can starve long jobs.";
    detailedSummary = `At t = ${seg.startTime}, SJF compared burst times of all arrived unfinished processes and dispatched P${proc.pid} until completion at t = ${seg.endTime}.`;
  } else if (result.algorithm === "priority") {
    const tiedPr = waitingPeers.filter((p) => p.priority === proc.priority);
    if (waitingPeers.length === 0) {
      decisionReason = `Process P${proc.pid} (Priority = ${proc.priority}) was the only process ready at t = ${seg.startTime}, so it executed non-preemptively for ${proc.burstTime} units.`;
    } else if (tiedPr.length > 0) {
      decisionReason = `Process P${proc.pid} tied for the highest priority (Priority = ${proc.priority}; smaller = higher) with ${tiedPr.map((p) => `P${p.pid}`).join(", ")} and won by earlier arrival (AT = ${proc.arrivalTime}) / input order while ${waitingListText} waited.`;
    } else {
      const peerDesc = waitingPeers.map((p) => `P${p.pid} (Prio=${p.priority})`).join(", ");
      decisionReason = `Process P${proc.pid} was selected because it held the highest priority (Priority = ${proc.priority}; smaller number = higher priority) among ready processes; waiting: ${peerDesc}.`;
    }
    learningPoint =
      "Priority scheduling lets urgent work run ahead of lower-priority jobs, but without aging, low-priority processes can experience starvation.";
    detailedSummary = `Using the convention (smaller integer = higher priority), P${proc.pid} outranked all ready peers at t = ${seg.startTime} and ran non-preemptively to t = ${seg.endTime}.`;
  } else {
    // Round Robin
    const arrivedDuringSlice = result.processes
      .filter((p) => p.pid !== proc.pid && p.arrivalTime > seg.startTime && p.arrivalTime <= seg.endTime)
      .map((p) => `P${p.pid} (AT=${p.arrivalTime})`);

    const sliceReason = `Process P${proc.pid} was next in the FIFO ready queue and received a time slice of min(remaining ${remBefore}, quantum ${result.quantum}) = ${duration} unit${duration === 1 ? "" : "s"}.`;
    if (remAfter > 0) {
      const arrivalOrderNote =
        arrivedDuringSlice.length > 0
          ? ` Newly arrived ${arrivedDuringSlice.join(", ")} entered the ready queue before P${proc.pid} was re-enqueued.`
          : "";
      decisionReason = `${sliceReason} Because ${remAfter} unit${remAfter === 1 ? "" : "s"} remained, P${proc.pid} was preempted and placed at the back of the ready queue.${arrivalOrderNote}`;
      learningPoint =
        "Round Robin prevents any single job from monopolizing the CPU by preempting unfinished processes after one time quantum, keeping response times predictable.";
    } else {
      decisionReason = `${sliceReason} P${proc.pid} finished its remaining work within the quantum and exited the ready queue${waitingPeers.length > 0 ? ` while ${waitingListText} waited` : ""}.`;
      learningPoint =
        "When a process's remaining burst is less than or equal to the time quantum, it finishes early and yields the CPU immediately without wasting the unused slice.";
    }
    detailedSummary = `Time quantum Q = ${result.quantum}. Before this slice P${proc.pid} had ${remBefore} of ${proc.burstTime} units left; after running [${seg.startTime}, ${seg.endTime}] it has ${remAfter} unit${remAfter === 1 ? "" : "s"} remaining.`;
  }

  // Build exact calculation lines from C11 output metrics
  const calculations: string[] = [
    result.algorithm === "rr"
      ? `Slice = min(Rem ${remBefore}, Q ${result.quantum}) = ${duration} → [${seg.startTime}, ${seg.endTime}]`
      : `Execution = [${seg.startTime}, ${seg.startTime} + ${proc.burstTime}] = [${seg.startTime}, ${seg.endTime}]`,
  ];

  if (isFirstRun) {
    calculations.push(
      `RT = First Start (${proc.firstStartTime}) − AT (${proc.arrivalTime}) = ${proc.responseTime}`
    );
  }
  if (isFinished) {
    calculations.push(
      `CT = ${proc.completionTime} · TAT = ${proc.completionTime} − ${proc.arrivalTime} = ${proc.turnaroundTime}`
    );
    calculations.push(
      `WT = TAT (${proc.turnaroundTime}) − BT (${proc.burstTime}) = ${proc.waitingTime}`
    );
  } else {
    calculations.push(
      `Remaining Burst = ${remBefore} − ${duration} = ${remAfter} (re-queued)`
    );
  }

  const detailRows: ExplanationDetailRow[] = [
    {
      label: `P${proc.pid}`,
      value: `AT=${proc.arrivalTime}, BT=${proc.burstTime}, Prio=${proc.priority}, Rem ${remBefore}→${remAfter}`,
      badge: isFinished ? "Selected · Completed" : "Selected · Preempted",
      tone: isFinished ? "green" : "cyan",
    },
    ...waitingPeers.map((p) => {
      const pRem = p.burstTime - (executedBefore.get(p.pid) ?? 0);
      return {
        label: `P${p.pid}`,
        value: `AT=${p.arrivalTime}, BT=${p.burstTime}, Prio=${p.priority}, Rem=${pRem}`,
        badge: "Waiting",
        tone: "amber" as const,
      };
    }),
  ];

  return {
    stepLabel,
    statusLabel: isFinished ? `P${proc.pid} Completed` : `P${proc.pid} Time Slice`,
    statusTone: isFinished ? "green" : "cyan",
    currentStep: isFinished
      ? `Process P${proc.pid} executed from t = ${seg.startTime} to t = ${seg.endTime} (${duration} unit${duration === 1 ? "" : "s"}) and completed.`
      : `Process P${proc.pid} executed from t = ${seg.startTime} to t = ${seg.endTime} (${duration} unit${duration === 1 ? "" : "s"}) and returned to the ready queue with ${remAfter} remaining.`,
    decisionReason,
    calculations,
    learningPoint,
    detailedSummary,
    detailRows,
  };
}
