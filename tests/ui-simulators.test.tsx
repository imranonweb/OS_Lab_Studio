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
import { ComparisonLab } from "@/modules/comparison/components/comparison-lab";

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

  it("does not auto-run CPU Simulator until user clicks Run Simulation, and switches to Round Robin", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <CpuSimulator />
      </WasmEngineProvider>
    );

    // Must wait for explicit user click before rendering simulation results
    expect(screen.queryByText("Execution Gantt Chart")).not.toBeInTheDocument();

    const runButtons = screen.getAllByRole("button", { name: /Run Simulation/i });
    await user.click(runButtons[0]);

    await waitFor(() => {
      expect(screen.getByText("Execution Gantt Chart")).toBeInTheDocument();
      expect(screen.getByText("Why This Happened")).toBeInTheDocument();
    });

    // Step forward and back on Gantt chart and confirm Explanation Panel stays synchronized
    expect(screen.getByText(/Segment 1 of 4/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next Gantt segment/i }));
    expect(screen.getByText(/Segment 2 of 4/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Previous Gantt segment/i }));
    expect(screen.getByText(/Segment 1 of 4/i)).toBeInTheDocument();

    // Expandable Detailed Explanation drawer toggles cleanly
    const detailToggle = screen.getByRole("button", { name: /Detailed Explanation/i });
    expect(detailToggle).toHaveAttribute("aria-expanded", "false");
    await user.click(detailToggle);
    expect(detailToggle).toHaveAttribute("aria-expanded", "true");

    // Switch to Round Robin: shows Time Quantum input without auto-running
    await user.click(screen.getByRole("radio", { name: /Round Robin/i }));
    expect(screen.getByLabelText(/Time Quantum/i)).toBeInTheDocument();
    expect(screen.queryByText("Execution Gantt Chart")).not.toBeInTheDocument();

    // Clear all processes and verify validation error on Run
    await user.click(screen.getByRole("button", { name: /Clear All/i }));
    await user.click(screen.getByRole("button", { name: /Run Simulation/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Add at least one process/i);
  });

  it("does not auto-run Memory Simulator and confirms Best Fit allocates all 4 Silberschatz processes on Run", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <MemorySimulator />
      </WasmEngineProvider>
    );

    expect(screen.queryByText("Visual Memory Partition Map")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Run Allocation/i })[0]);

    await waitFor(() => {
      expect(screen.getByText("Visual Memory Partition Map")).toBeInTheDocument();
      expect(screen.getByText("Why This Happened")).toBeInTheDocument();
    });

    // Step backward to initial all-free state and forward through allocations in sync with Explanation Panel
    await user.click(screen.getByRole("button", { name: /Previous allocation step/i }));
    expect(screen.getByText(/Initial State · 0 of 4 requests processed/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next allocation step/i }));
    expect(screen.getByText(/Request 1 of 4 · Process P1/i)).toBeInTheDocument();

    // Default Silberschatz First Fit leaves 1 unallocated -> 3 / 4
    expect(screen.getByText("3 / 4")).toBeInTheDocument();

    // Switch to Best Fit and explicitly click Run Allocation -> 4 / 4 and 433 KB frag
    await user.click(screen.getByRole("radio", { name: /Best Fit/i }));
    expect(screen.queryByText("Visual Memory Partition Map")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Run Allocation/i })[0]);
    await waitFor(() => {
      expect(screen.getByText("4 / 4")).toBeInTheDocument();
      expect(screen.getByText("433 KB")).toBeInTheDocument();
    });
  });

  it("does not auto-run Page Replacement Simulator and steps playback controls after Run", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <PagingSimulator />
      </WasmEngineProvider>
    );

    expect(screen.queryByText("Step-by-Step Frame Execution")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Run Simulation/i })[0]);

    // Classic Silberschatz 20-page trace, 3 frames: FIFO = 15 faults
    await waitFor(() => {
      expect(screen.getByText("Step-by-Step Frame Execution")).toBeInTheDocument();
      expect(screen.getByText("15/20")).toBeInTheDocument();
    });

    // Step forward and back using playback controls and confirm Explanation Panel updates in lockstep
    expect(screen.getByText("1/20")).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 20 · Reference Page 7/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Next step/i }));
    expect(screen.getByText("2/20")).toBeInTheDocument();
    expect(screen.getByText(/Step 2 of 20 · Reference Page 0/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Previous step/i }));
    expect(screen.getByText("1/20")).toBeInTheDocument();
    expect(screen.getByText(/Step 1 of 20 · Reference Page 7/i)).toBeInTheDocument();

    // Switch to Optimal and explicitly click Run Simulation -> 9 faults
    await user.click(screen.getByRole("radio", { name: /Optimal/i }));
    expect(screen.queryByText("Step-by-Step Frame Execution")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Run Simulation/i })[0]);
    await waitFor(() => {
      expect(screen.getByText("9/20")).toBeInTheDocument();
    });
  });

  it("supports clean manual input editing and contextual preset explanations in Comparison Lab", async () => {
    const user = userEvent.setup();
    render(
      <WasmEngineProvider>
        <ComparisonLab />
      </WasmEngineProvider>
    );

    // Default CPU preset (Convoy Effect) explains its meaning right away
    expect(screen.getByText(/About this example:/i)).toBeInTheDocument();
    expect(screen.getByText(/long 18-unit CPU burst/i)).toBeInTheDocument();

    // Clearing a numeric field must stay empty (not snap to 0) and reject empty submit cleanly
    const p1Burst = screen.getByLabelText(/Compare P1 burst/i);
    await user.clear(p1Burst);
    expect(p1Burst).toHaveValue("");
    expect(screen.getByText(/Custom Dataset/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: /Run Comparison/i })[0]);
    expect(screen.getByRole("alert")).toHaveTextContent(/Burst time must be an integer/i);

    // Typing a new valid number succeeds
    await user.type(p1Burst, "8");
    expect(p1Burst).toHaveValue("8");

    // Memory tab: typing comma/space-separated values must NOT lose commas/spaces while typing
    await user.click(screen.getByRole("tab", { name: /Memory Allocation/i }));
    expect(screen.getByText(/Best Fit places all 4\/4 processes/i)).toBeInTheDocument();

    const partsInput = screen.getByLabelText(/Partition Sizes \(KB\)/i);
    const procsInput = screen.getByLabelText(/Process Requests \(KB\)/i);
    await user.clear(partsInput);
    await user.type(partsInput, "120, 300, 500");
    expect(partsInput).toHaveValue("120, 300, 500");

    await user.clear(procsInput);
    await user.type(procsInput, "100, 250");
    expect(procsInput).toHaveValue("100, 250");

    await user.click(screen.getAllByRole("button", { name: /Run Comparison/i })[0]);
    await waitFor(
      () => {
        expect(screen.getByText("Memory Metrics Comparison Table")).toBeInTheDocument();
        expect(screen.getByText("2 of 2 processes")).toBeInTheDocument();
      },
      { timeout: 4000 }
    );

    // Paging tab: clearing and typing Frames works cleanly and preset meaning is shown
    await user.click(screen.getByRole("tab", { name: /Page Replacement/i }));
    expect(screen.getByText(/20-step virtual memory reference string/i)).toBeInTheDocument();

    const framesInput = screen.getByLabelText(/Frames \(1–16\)/i);
    await user.clear(framesInput);
    expect(framesInput).toHaveValue("");
    await user.type(framesInput, "4");
    expect(framesInput).toHaveValue("4");

    await user.click(screen.getAllByRole("button", { name: /Run Comparison/i })[0]);
    await waitFor(
      () => {
        expect(screen.getByText("Page Replacement Metrics Comparison Table")).toBeInTheDocument();
        expect(screen.getByText("4 Frames")).toBeInTheDocument();
      },
      { timeout: 4000 }
    );
  });
});
