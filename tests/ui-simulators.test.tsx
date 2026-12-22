import React from "react";
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { initWasmEngineWithFactory } from "@/services/wasm/wasm-loader";
import type { OsEngineFactory } from "@/services/wasm/wasm-types";
import { WasmEngineProvider } from "@/hooks/use-wasm-engine";
import { CpuSimulator } from "@/modules/cpu/components/cpu-simulator";
import { MemorySimulator } from "@/modules/memory/components/memory-simulator";
import { PagingSimulator } from "@/modules/paging/components/paging-simulator";

const EMPTY_SEARCH_PARAMS = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useSearchParams: () => EMPTY_SEARCH_PARAMS,
  usePathname: () => "/",
}));

describe("Interactive Simulator UI with Real C11 WebAssembly Engine", () => {
  beforeAll(async () => {
    const wasmJsPath = path.resolve(process.cwd(), "public/wasm/os_engine.js");
    const wasmBinPath = path.resolve(process.cwd(), "public/wasm/os_engine.wasm");
    const imported = (await import(pathToFileURL(wasmJsPath).href)) as {
      default: OsEngineFactory;
    };
    const wasmBinary = new Uint8Array(fs.readFileSync(wasmBinPath));
    await initWasmEngineWithFactory(imported.default, {
      wasmBinary,
      locateFile: () => wasmBinPath,
    });
  });

  it("renders CPU Simulator, executes real FCFS and switches to Round Robin", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <CpuSimulator />
      </WasmEngineProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Execution Gantt Chart")).toBeInTheDocument();
    });

    // Switch to Round Robin and verify Time Quantum input appears
    await user.click(screen.getByRole("radio", { name: /Round Robin/i }));
    expect(screen.getByLabelText(/Time Quantum/i)).toBeInTheDocument();

    // Clear all processes and verify validation error on Run
    await user.click(screen.getByRole("button", { name: /Clear All/i }));
    await user.click(screen.getByRole("button", { name: /Run Simulation/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Add at least one process/i);
  });

  it("renders Memory Simulator and confirms Best Fit allocates all 4 Silberschatz processes", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <MemorySimulator />
      </WasmEngineProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Visual Memory Partition Map")).toBeInTheDocument();
    });

    // Default Silberschatz First Fit leaves 1 unallocated -> 3 / 4
    expect(screen.getByText("3 / 4")).toBeInTheDocument();

    // Switch to Best Fit -> real C engine places all 4 / 4 with 433 KB internal fragmentation
    await user.click(screen.getByRole("radio", { name: /Best Fit/i }));
    await waitFor(() => {
      expect(screen.getByText("4 / 4")).toBeInTheDocument();
      expect(screen.getByText("433 KB")).toBeInTheDocument();
    });
  });

  it("renders Page Replacement Simulator, switches policies, and steps playback controls", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <PagingSimulator />
      </WasmEngineProvider>
    );

    // Classic Silberschatz 20-page trace, 3 frames: FIFO = 15 faults
    await waitFor(() => {
      expect(screen.getByText("Step-by-Step Frame Execution")).toBeInTheDocument();
      expect(screen.getByText("15/20")).toBeInTheDocument();
    });

    // Step forward and back using playback controls
    expect(screen.getByText("1/20")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByText("2/20")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Previous step/i }));
    expect(screen.getByText("1/20")).toBeInTheDocument();

    // Switch to Optimal -> 9 faults
    await user.click(screen.getByRole("radio", { name: /Optimal/i }));
    await waitFor(() => {
      expect(screen.getByText("9/20")).toBeInTheDocument();
    });
  });
});
