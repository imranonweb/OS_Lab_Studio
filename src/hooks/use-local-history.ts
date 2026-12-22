"use client";

import { useCallback, useEffect, useState } from "react";

export interface SimulationHistoryEntry {
  id: string;
  module: "cpu" | "memory" | "paging" | "comparison";
  algorithmLabel: string;
  summaryText: string;
  timestamp: string;
  href: string;
}

const STORAGE_KEY = "os_lab_studio_recent_runs_v1";
const MAX_ENTRIES = 6;

export function useLocalHistory() {
  const [entries, setEntries] = useState<SimulationHistoryEntry[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SimulationHistoryEntry[];
        if (Array.isArray(parsed)) {
          setEntries(parsed.slice(0, MAX_ENTRIES));
        }
      }
    } catch {
      // Ignore storage read errors (e.g., privacy mode)
    }
  }, []);

  const addEntry = useCallback(
    (entry: Omit<SimulationHistoryEntry, "id" | "timestamp">) => {
      const nextItem: SimulationHistoryEntry = {
        ...entry,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      };

      setEntries((prev) => {
        const updated = [nextItem, ...prev].slice(0, MAX_ENTRIES);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore quota errors
        }
        return updated;
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setEntries([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return { entries, addEntry, clearHistory };
}
