import { ENGINE_LIMITS } from "@/lib/constants";
import type { CpuAlgorithmId, CpuProcessInput } from "@/types/simulation";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateCpuInputs(
  processes: CpuProcessInput[],
  algorithm: CpuAlgorithmId,
  quantum: number
): ValidationResult {
  const errors: string[] = [];

  if (processes.length === 0) {
    errors.push("Add at least one process before running the simulation.");
  }
  if (processes.length > ENGINE_LIMITS.MAX_PROCESSES) {
    errors.push(`Maximum ${ENGINE_LIMITS.MAX_PROCESSES} processes are supported.`);
  }

  if (algorithm === "rr") {
    if (!Number.isInteger(quantum) || quantum < 1 || quantum > ENGINE_LIMITS.MAX_QUANTUM) {
      errors.push(`Time quantum must be an integer between 1 and ${ENGINE_LIMITS.MAX_QUANTUM}.`);
    }
  }

  const seenPids = new Set<number>();
  processes.forEach((p, idx) => {
    const label = `Row ${idx + 1}`;
    if (!Number.isInteger(p.pid) || p.pid < 0) {
      errors.push(`${label}: Process ID must be a non-negative integer.`);
    } else if (seenPids.has(p.pid)) {
      errors.push(`${label}: Duplicate Process ID P${p.pid}.`);
    } else {
      seenPids.add(p.pid);
    }

    if (!Number.isInteger(p.arrivalTime) || p.arrivalTime < 0 || p.arrivalTime > ENGINE_LIMITS.MAX_ARRIVAL_TIME) {
      errors.push(`${label}: Arrival time must be an integer between 0 and ${ENGINE_LIMITS.MAX_ARRIVAL_TIME}.`);
    }
    if (!Number.isInteger(p.burstTime) || p.burstTime < 1 || p.burstTime > ENGINE_LIMITS.MAX_BURST_TIME) {
      errors.push(`${label}: Burst time must be an integer between 1 and ${ENGINE_LIMITS.MAX_BURST_TIME}.`);
    }
    if (!Number.isInteger(p.priority) || p.priority < 0 || p.priority > ENGINE_LIMITS.MAX_PRIORITY) {
      errors.push(`${label}: Priority must be an integer between 0 and ${ENGINE_LIMITS.MAX_PRIORITY}.`);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function validateMemoryInputs(
  partitions: number[],
  processes: number[]
): ValidationResult {
  const errors: string[] = [];

  if (partitions.length === 0) {
    errors.push("Define at least one memory partition.");
  }
  if (partitions.length > ENGINE_LIMITS.MAX_PARTITIONS) {
    errors.push(`Maximum ${ENGINE_LIMITS.MAX_PARTITIONS} partitions are supported.`);
  }
  if (processes.length === 0) {
    errors.push("Add at least one process memory request.");
  }
  if (processes.length > ENGINE_LIMITS.MAX_MEM_PROCESSES) {
    errors.push(`Maximum ${ENGINE_LIMITS.MAX_MEM_PROCESSES} memory processes are supported.`);
  }

  partitions.forEach((size, idx) => {
    if (!Number.isInteger(size) || size < 1 || size > ENGINE_LIMITS.MAX_MEM_SIZE) {
      errors.push(`Partition #${idx + 1}: Size must be an integer between 1 and ${ENGINE_LIMITS.MAX_MEM_SIZE} KB.`);
    }
  });

  processes.forEach((size, idx) => {
    if (!Number.isInteger(size) || size < 1 || size > ENGINE_LIMITS.MAX_MEM_SIZE) {
      errors.push(`Process P${idx + 1}: Size must be an integer between 1 and ${ENGINE_LIMITS.MAX_MEM_SIZE} KB.`);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function parseMemorySizeList(
  raw: string,
  fieldLabel: string,
  maxItems: number
): { values: number[]; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      values: [],
      error: `Enter at least one ${fieldLabel.toLowerCase()} (e.g., 100, 500, 200).`,
    };
  }

  const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
  const values: number[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!/^\d+$/.test(token)) {
      return {
        values: [],
        error: `Invalid ${fieldLabel.toLowerCase()} "${token}" at position ${i + 1}. Use positive integers (KB) separated by commas or spaces.`,
      };
    }
    const val = Number(token);
    if (!Number.isInteger(val) || val < 1 || val > ENGINE_LIMITS.MAX_MEM_SIZE) {
      return {
        values: [],
        error: `${fieldLabel} #${i + 1} (${token} KB) must be an integer between 1 and ${ENGINE_LIMITS.MAX_MEM_SIZE} KB.`,
      };
    }
    values.push(val);
  }

  if (values.length > maxItems) {
    return {
      values: [],
      error: `${fieldLabel} count (${values.length}) exceeds the maximum of ${maxItems}.`,
    };
  }

  return { values, error: null };
}

export function parseReferenceString(raw: string): { refs: number[]; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { refs: [], error: "Enter a page reference string (e.g., 7, 0, 1, 2, 0, 3)." };
  }
  const tokens = trimmed.split(/[\s,;]+/).filter(Boolean);
  const refs: number[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!/^\d+$/.test(token)) {
      return {
        refs: [],
        error: `Invalid page reference "${token}" at position ${i + 1}. Use non-negative integers only.`,
      };
    }
    const val = Number(token);
    if (!Number.isInteger(val) || val < 0 || val > ENGINE_LIMITS.MAX_PAGE_ID) {
      return {
        refs: [],
        error: `Page ID ${token} must be between 0 and ${ENGINE_LIMITS.MAX_PAGE_ID}.`,
      };
    }
    refs.push(val);
  }

  if (refs.length > ENGINE_LIMITS.MAX_PAGE_REFS) {
    return {
      refs: [],
      error: `Reference string length (${refs.length}) exceeds the maximum of ${ENGINE_LIMITS.MAX_PAGE_REFS} references.`,
    };
  }

  return { refs, error: null };
}

export function validatePagingInputs(refs: number[], numFrames: number): ValidationResult {
  const errors: string[] = [];

  if (refs.length === 0) {
    errors.push("Enter at least one page reference.");
  }
  if (refs.length > ENGINE_LIMITS.MAX_PAGE_REFS) {
    errors.push(`Maximum ${ENGINE_LIMITS.MAX_PAGE_REFS} page references are supported.`);
  }
  if (!Number.isInteger(numFrames) || numFrames < 1 || numFrames > ENGINE_LIMITS.MAX_FRAMES) {
    errors.push(`Frame count must be an integer between 1 and ${ENGINE_LIMITS.MAX_FRAMES}.`);
  }
  refs.forEach((p, idx) => {
    if (!Number.isInteger(p) || p < 0 || p > ENGINE_LIMITS.MAX_PAGE_ID) {
      errors.push(`Reference #${idx + 1}: Page ID must be an integer between 0 and ${ENGINE_LIMITS.MAX_PAGE_ID}.`);
    }
  });

  return { valid: errors.length === 0, errors };
}
