"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getLoadedWasmEngineSync, getWasmEngine } from "@/services/wasm/wasm-loader";
import type { EngineTelemetry, WasmEngineState } from "@/types/common";

interface WasmEngineContextValue {
  status: WasmEngineState;
  error: string | null;
  telemetry: EngineTelemetry;
  retry: () => void;
  recordExecution: (durationMs: number) => void;
}

const WasmEngineContext = createContext<WasmEngineContextValue>({
  status: "idle",
  error: null,
  telemetry: { abiVersion: 0, lastExecutionMs: null, totalRuns: 0 },
  retry: () => {},
  recordExecution: () => {},
});

export function WasmEngineProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<WasmEngineState>(() =>
    getLoadedWasmEngineSync() ? "ready" : "loading"
  );
  const [error, setError] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<EngineTelemetry>(() => {
    const syncMod = getLoadedWasmEngineSync();
    return {
      abiVersion: syncMod ? syncMod._os_wasm_abi_version() : 0,
      lastExecutionMs: null,
      totalRuns: 0,
    };
  });

  const initialize = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const mod = await getWasmEngine();
      setTelemetry((prev) => ({
        ...prev,
        abiVersion: mod._os_wasm_abi_version(),
      }));
      setStatus("ready");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to initialize the C11 WebAssembly engine.";
      setError(msg);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  const recordExecution = useCallback((durationMs: number) => {
    setTelemetry((prev) => ({
      ...prev,
      lastExecutionMs: durationMs,
      totalRuns: prev.totalRuns + 1,
    }));
  }, []);

  return (
    <WasmEngineContext.Provider
      value={{ status, error, telemetry, retry: () => void initialize(), recordExecution }}
    >
      {children}
    </WasmEngineContext.Provider>
  );
}

export function useWasmEngine() {
  return useContext(WasmEngineContext);
}
