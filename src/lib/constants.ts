export const ENGINE_LIMITS = {
  MAX_PROCESSES: 64,
  MAX_ARRIVAL_TIME: 10000,
  MAX_BURST_TIME: 1000,
  MAX_PRIORITY: 1000,
  MAX_QUANTUM: 1000,
  MAX_GANTT_SEGMENTS: 4096,

  MAX_PARTITIONS: 64,
  MAX_MEM_PROCESSES: 64,
  MAX_MEM_SIZE: 1048576,

  MAX_PAGE_REFS: 256,
  MAX_PAGE_ID: 9999,
  MAX_FRAMES: 16,
} as const;

export const EXPECTED_ABI_VERSION = 100;

/**
 * Deterministic, accessible color palette for process tracks in Gantt & Memory maps.
 * Designed for high legibility on #0B1020 / #111A2E surfaces.
 */
export const PROCESS_TRACK_COLORS = [
  { bg: "#55D6E8", soft: "rgba(85, 214, 232, 0.16)", border: "rgba(85, 214, 232, 0.55)", text: "#55D6E8" },
  { bg: "#A78BFA", soft: "rgba(167, 139, 250, 0.16)", border: "rgba(167, 139, 250, 0.55)", text: "#A78BFA" },
  { bg: "#4ADEB3", soft: "rgba(74, 222, 179, 0.16)", border: "rgba(74, 222, 179, 0.55)", text: "#4ADEB3" },
  { bg: "#FBBF63", soft: "rgba(251, 191, 99, 0.16)", border: "rgba(251, 191, 99, 0.55)", text: "#FBBF63" },
  { bg: "#60A5FA", soft: "rgba(96, 165, 250, 0.16)", border: "rgba(96, 165, 250, 0.55)", text: "#60A5FA" },
  { bg: "#FB7185", soft: "rgba(251, 113, 133, 0.16)", border: "rgba(251, 113, 133, 0.55)", text: "#FB7185" },
  { bg: "#38BDF8", soft: "rgba(56, 189, 248, 0.16)", border: "rgba(56, 189, 248, 0.55)", text: "#38BDF8" },
  { bg: "#C084FC", soft: "rgba(192, 132, 252, 0.16)", border: "rgba(192, 132, 252, 0.55)", text: "#C084FC" },
] as const;

export function getProcessColor(index: number) {
  return PROCESS_TRACK_COLORS[Math.abs(index) % PROCESS_TRACK_COLORS.length];
}

export const PLAYBACK_SPEEDS = [
  { label: "0.5x", value: 0.5, intervalMs: 1400 },
  { label: "1x", value: 1, intervalMs: 750 },
  { label: "2x", value: 2, intervalMs: 375 },
  { label: "4x", value: 4, intervalMs: 180 },
] as const;
