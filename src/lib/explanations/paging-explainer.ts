import type { PagingSimulationResult } from "@/types/simulation";
import type { ExplanationDetailRow, StepExplanation } from "@/types/explanation";

const ALGO_NAMES: Record<PagingSimulationResult["algorithm"], string> = {
  fifo: "FIFO (First-In, First-Out)",
  lru: "LRU (Least Recently Used)",
  optimal: "Optimal (Belady's MIN)",
};

/**
 * Derives a step-by-step page replacement explanation directly from the C11
 * trace (`result.steps` and `result.references`) without re-simulating decisions.
 */
export function explainPagingStep(
  result: PagingSimulationResult,
  stepIndex: number
): StepExplanation | null {
  if (stepIndex < 0 || stepIndex >= result.steps.length) {
    return null;
  }

  const step = result.steps[stepIndex];
  const totalRefs = result.steps.length;
  const stepNum = stepIndex + 1;
  const stepLabel = `Step ${stepNum} of ${totalRefs} · Reference Page ${step.pageId}`;
  const prevFrames =
    stepIndex > 0
      ? result.steps[stepIndex - 1].frames
      : Array<number>(result.numFrames).fill(-1);

  // Observe load step and last-used step for every page from prior C11 steps
  const loadedAt = new Map<number, number>();
  const lastUsedAt = new Map<number, number>();
  for (let i = 0; i < stepIndex; i++) {
    const s = result.steps[i];
    if (!s.isHit) {
      if (s.replacedPage >= 0) {
        loadedAt.delete(s.replacedPage);
      }
      loadedAt.set(s.pageId, i);
    }
    lastUsedAt.set(s.pageId, i);
  }

  const runningHitPct = ((step.cumulativeHits / stepNum) * 100).toFixed(1);
  const runningFaultPct = ((step.cumulativeFaults / stepNum) * 100).toFixed(1);

  // Case 1: Page Hit
  if (step.isHit) {
    const policyNote =
      result.algorithm === "lru"
        ? ` Under LRU, Page ${step.pageId}'s last-used timestamp refreshes to Step #${stepNum}, making it the most recently used page.`
        : result.algorithm === "fifo"
          ? ` Under FIFO, hits do not change insertion order—Page ${step.pageId} keeps its original load position (Step #${(loadedAt.get(step.pageId) ?? 0) + 1}).`
          : ` Under Optimal, all resident pages remain untouched until the next fault requires future lookahead.`;

    const detailRows: ExplanationDetailRow[] = step.frames.map((p, fIdx) => ({
      label: `Frame ${fIdx + 1}`,
      value: p < 0 ? "Empty" : `Page ${p}`,
      badge: fIdx === step.targetFrame ? "Hit" : p < 0 ? "Empty" : "Retained",
      tone: fIdx === step.targetFrame ? "green" : "muted",
    }));

    return {
      stepLabel,
      statusLabel: "Page Hit",
      statusTone: "green",
      currentStep: `Page ${step.pageId} was already resident in Frame ${step.targetFrame + 1} — PAGE HIT (no replacement required).`,
      decisionReason: `The requested page (${step.pageId}) matched an existing physical frame immediately.${policyNote}`,
      calculations: [
        `Running Hits = ${step.cumulativeHits}/${stepNum} (${runningHitPct}%) · Running Faults = ${step.cumulativeFaults}/${stepNum} (${runningFaultPct}%)`,
      ],
      learningPoint:
        result.algorithm === "lru"
          ? "Repeated hits keep hot working-set pages fresh in LRU, preventing them from being evicted during bursts."
          : "Page hits avoid costly secondary-storage fetches because the virtual page is already mapped in RAM.",
      detailedSummary: `${ALGO_NAMES[result.algorithm]} found Page ${step.pageId} in Frame ${step.targetFrame + 1} with zero evictions.`,
      detailRows,
    };
  }

  // Case 2: Cold Fault into an Empty Frame
  if (step.replacedPage < 0) {
    const emptyBefore = prevFrames.filter((p) => p < 0).length;
    const detailRows: ExplanationDetailRow[] = step.frames.map((p, fIdx) => ({
      label: `Frame ${fIdx + 1}`,
      value: p < 0 ? "Empty" : `Page ${p}`,
      badge: fIdx === step.targetFrame ? "Loaded" : p < 0 ? "Empty" : "Retained",
      tone: fIdx === step.targetFrame ? "cyan" : "muted",
    }));

    return {
      stepLabel,
      statusLabel: "Cold Fault · Loaded",
      statusTone: "cyan",
      currentStep: `Page ${step.pageId} was not in memory (PAGE FAULT) and loaded directly into empty Frame ${step.targetFrame + 1}.`,
      decisionReason: `${emptyBefore} empty frame${emptyBefore === 1 ? "" : "s"} ${emptyBefore === 1 ? "was" : "were"} available before Step #${stepNum}, so ${ALGO_NAMES[result.algorithm]} placed Page ${step.pageId} into the first free slot (Frame ${step.targetFrame + 1}) without evicting any page.`,
      calculations: [
        `Running Faults = ${step.cumulativeFaults}/${stepNum} (${runningFaultPct}%) · Empty Frames Left = ${emptyBefore - 1}`,
      ],
      learningPoint:
        "Compulsory (cold) page faults happen when pages are loaded for the first time into free frames—every replacement policy incurs these identically.",
      detailedSummary: `No victim selection was required because Frame ${step.targetFrame + 1} was unoccupied.`,
      detailRows,
    };
  }

  // Case 3: Page Fault with Victim Replacement
  const victim = step.replacedPage;
  const retainedPages = prevFrames.filter((p) => p >= 0 && p !== victim);

  let decisionReason = "";
  let learningPoint = "";
  const calculations: string[] = [];
  const detailRows: ExplanationDetailRow[] = [];

  if (result.algorithm === "fifo") {
    const victimLoad = (loadedAt.get(victim) ?? 0) + 1;
    const retainedText =
      retainedPages.length > 0
        ? retainedPages.map((p) => `Page ${p} (loaded Step #${(loadedAt.get(p) ?? 0) + 1})`).join(", ")
        : "none";
    decisionReason = `All ${result.numFrames} frames were full. FIFO selected Page ${victim} (Frame ${step.targetFrame + 1}) as the victim because it entered memory earliest at Step #${victimLoad}. Retained pages were loaded later: ${retainedText}.`;
    calculations.push(
      `FIFO Queue Oldest = Page ${victim} (loaded Step #${victimLoad}) → replaced by Page ${step.pageId}`
    );
    calculations.push(
      `Running Faults = ${step.cumulativeFaults}/${stepNum} (${runningFaultPct}%) · Hits = ${step.cumulativeHits}/${stepNum} (${runningHitPct}%)`
    );
    learningPoint =
      "FIFO tracks only insertion order, not recent usage—so an active page loaded early can still be evicted (and can even exhibit Belady's Anomaly with more frames).";

    prevFrames.forEach((p, fIdx) => {
      const loaded = (loadedAt.get(p) ?? 0) + 1;
      detailRows.push({
        label: `Frame ${fIdx + 1} · Page ${p}`,
        value: `Loaded at Step #${loaded}`,
        badge: p === victim ? `Evicted → ${step.pageId}` : "Retained",
        tone: p === victim ? "coral" : "muted",
      });
    });
  } else if (result.algorithm === "lru") {
    const victimUsed = (lastUsedAt.get(victim) ?? 0) + 1;
    const retainedText =
      retainedPages.length > 0
        ? retainedPages.map((p) => `Page ${p} (used Step #${(lastUsedAt.get(p) ?? 0) + 1})`).join(", ")
        : "none";
    decisionReason = `All ${result.numFrames} frames were full. LRU evicted Page ${victim} (Frame ${step.targetFrame + 1}) because it was least recently accessed (last used at Step #${victimUsed}). Retained pages were accessed more recently: ${retainedText}.`;
    calculations.push(
      `Least Recently Used = Page ${victim} (last used Step #${victimUsed}) → replaced by Page ${step.pageId}`
    );
    calculations.push(
      `Running Faults = ${step.cumulativeFaults}/${stepNum} (${runningFaultPct}%) · Hits = ${step.cumulativeHits}/${stepNum} (${runningHitPct}%)`
    );
    learningPoint =
      "LRU exploits temporal locality—assuming recently used pages will be needed again soon—and as a stack algorithm it never suffers from Belady's Anomaly.";

    prevFrames.forEach((p, fIdx) => {
      const used = (lastUsedAt.get(p) ?? 0) + 1;
      detailRows.push({
        label: `Frame ${fIdx + 1} · Page ${p}`,
        value: `Last used at Step #${used}`,
        badge: p === victim ? `Evicted → ${step.pageId}` : "Retained",
        tone: p === victim ? "coral" : "muted",
      });
    });
  } else {
    // Optimal (Belady's MIN) — inspect future references strictly from result.references
    const findNextUse = (page: number): number | null => {
      for (let k = stepIndex + 1; k < result.references.length; k++) {
        if (result.references[k] === page) return k + 1; // 1-indexed step number
      }
      return null;
    };

    const victimNext = findNextUse(victim);
    const victimNextText =
      victimNext === null ? "never referenced again" : `next used at Step #${victimNext}`;
    const retainedText =
      retainedPages.length > 0
        ? retainedPages
            .map((p) => {
              const nu = findNextUse(p);
              return `Page ${p} (${nu === null ? "never again" : `Step #${nu}`})`;
            })
            .join(", ")
        : "none";

    const neverUsedTie =
      victimNext === null && retainedPages.some((p) => findNextUse(p) === null);
    const tieNote = neverUsedTie
      ? ` (tie among never-used-again pages broken deterministically by oldest load order: Step #${(loadedAt.get(victim) ?? 0) + 1})`
      : "";

    decisionReason = `All ${result.numFrames} frames were full. Looking ahead in the reference string, Optimal evicted Page ${victim} (Frame ${step.targetFrame + 1}) because it is ${victimNextText}${tieNote}. Retained pages are needed sooner: ${retainedText}.`;
    calculations.push(
      `Farthest Future Use = Page ${victim} (${victimNextText}) → replaced by Page ${step.pageId}`
    );
    calculations.push(
      `Running Faults = ${step.cumulativeFaults}/${stepNum} (${runningFaultPct}%) · Hits = ${step.cumulativeHits}/${stepNum} (${runningHitPct}%)`
    );
    learningPoint =
      "Optimal replacement achieves the theoretical minimum fault count by using future knowledge—serving as the benchmark against which practical policies like LRU and FIFO are measured.";

    prevFrames.forEach((p, fIdx) => {
      const nu = findNextUse(p);
      const load = (loadedAt.get(p) ?? 0) + 1;
      detailRows.push({
        label: `Frame ${fIdx + 1} · Page ${p}`,
        value:
          nu === null
            ? `Never referenced again (loaded Step #${load})`
            : `Next referenced at Step #${nu} (in ${nu - stepNum} step${nu - stepNum === 1 ? "" : "s"})`,
        badge: p === victim ? `Evicted → ${step.pageId}` : "Retained",
        tone: p === victim ? "coral" : "muted",
      });
    });
  }

  return {
    stepLabel,
    statusLabel: `Fault · Replaced ${victim}`,
    statusTone: "coral",
    currentStep: `PAGE FAULT on Page ${step.pageId} — evicted Page ${victim} from Frame ${step.targetFrame + 1} and loaded Page ${step.pageId}.`,
    decisionReason,
    calculations,
    learningPoint,
    detailedSummary: `${ALGO_NAMES[result.algorithm]} compared all ${result.numFrames} resident frames before Step #${stepNum} to select victim Page ${victim}.`,
    detailRows,
  };
}
