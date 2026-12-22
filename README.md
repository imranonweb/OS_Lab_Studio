# OS Lab Studio

**Understand. Simulate. Visualize.**

OS Lab Studio is an interactive educational Operating Systems simulator powered by a pure **C11** algorithm engine compiled to **WebAssembly (Emscripten)** and presented through a static-exported **Next.js (App Router)** web interface.

> **Scope Note:** OS Lab Studio is an educational simulator designed for students, instructors, and developers—not an operating system kernel. Every algorithm calculation executes in compiled C11 inside the browser via WebAssembly with zero backend servers and zero duplicated JavaScript algorithm implementations.

---

## Core Features

### 1. CPU Scheduling Visualizer (`/cpu/`)
- **Algorithms (C11):** First Come First Serve (FCFS), Shortest Job First (Non-preemptive), Priority Scheduling (Non-preemptive; smaller number = higher priority), and Round Robin (Preemptive).
- **Capabilities:** Editable process table, time quantum configuration, curated datasets (*Textbook Standard*, *Convoy Effect*, *CPU Idle Intervals*, *RR Quantum Boundary*), interactive Gantt chart with playhead scrubber and speed controls (`0.5x`–`4x`), live process state pills, per-process metrics (`CT, TAT, WT, RT`), aggregate metrics (`Avg WT, Avg TAT, Avg RT, CPU Utilization, Throughput`), and CSV/JSON export.

### 2. Memory Management Simulator (`/memory/`)
- **Algorithms (C11):** First Fit, Best Fit, and Worst Fit using a strict **fixed-partition** allocation model (at most one process per partition).
- **Capabilities:** Editable partition and process lists, proportional architectural memory map displaying allocated space vs. hatched internal fragmentation zones, step-by-step allocation playback, partition scan counts, and CSV/JSON export. External fragmentation is deliberately excluded for fixed partitions.

### 3. Page Replacement Simulator (`/paging/`)
- **Algorithms (C11):** FIFO, LRU, and Optimal (Belady's MIN).
- **Capabilities:** Configurable frame count (`1–16`), reference string editor with removable page chips, curated presets including *Silberschatz Classic* and *Belady's Anomaly*, synchronized active frame-stack inspector + clickable frame-by-frame execution matrix, full playback controls (`Play, Pause, Prev, Next, Restart, Jump to End, 0.5x–4x`), and CSV/JSON export.

### 4. Algorithm Performance Comparison Lab (`/comparison/`)
- Runs all algorithms within CPU, Memory, or Paging on the **exact same dataset** via C11 WebAssembly.
- Displays Recharts comparison bar charts, comparison tables with metric-specific leader badges (no arbitrary universal score), and explicit engineering trade-off explanations.

---

## Architecture

```text
Next.js App Router (Static Export: src/)
        │  Typed inputs + UI validation
        ▼
TypeScript WASM Service (src/services/wasm/)
        │  WasmArena (_malloc/_free + live HEAP32/HEAPF64 views)
        ▼
Emscripten WASM Module (public/wasm/os_engine.{js,wasm} ← wasm/bridge.c)
        │  Flat typed-array C ABI (v1.0.0)
        ▼
Pure C11 Algorithm Engine (engine/src/{common,cpu,memory,paging}/)
        ▲
Native GCC Unit Tests (engine/tests/ — compiles identical C11 sources)
```

Detailed technical docs live in [`docs/`](./docs/):
- [`docs/architecture.md`](./docs/architecture.md)
- [`docs/algorithms.md`](./docs/algorithms.md)
- [`docs/wasm-integration.md`](./docs/wasm-integration.md)
- [`docs/testing.md`](./docs/testing.md)
- [`docs/project-report.md`](./docs/project-report.md)

---

## Technology Stack

- **Algorithm Engine:** C11, GCC (native verification), Emscripten SDK (`emcc`), CMake & Makefile
- **Frontend:** Next.js 15 (App Router, `output: "export"`), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn patterns, Lucide React, Recharts
- **Testing:** Native C unit tests, Vitest, React Testing Library, automated Native GCC vs. WebAssembly parity suite

---

## Local Setup & Development

### Prerequisites
- Node.js `>= 20` and npm
- GCC (e.g., MSYS2 UCRT64 on Windows or `build-essential` on Linux/macOS) for native C tests
- Emscripten SDK (`emsdk`) if modifying and recompiling the C engine to WebAssembly

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Compile & Run Native C11 Unit Tests (GCC)
Windows (PowerShell) or POSIX with Make:
```bash
mingw32-make test   # Windows (MSYS2)
make test           # Linux / macOS
```
Or with CMake + CTest:
```bash
cmake -S . -B build/cmake
cmake --build build/cmake
ctest --test-dir build/cmake --output-on-failure
```

### 3. Build WebAssembly Engine (Emscripten)
Compiles `engine/src/**/*.c` + `wasm/bridge.c` into `public/wasm/os_engine.js` and `public/wasm/os_engine.wasm`:
```bash
npm run build:wasm      # Windows (PowerShell)
npm run build:wasm:sh   # Linux / macOS (Bash)
```

### 4. Run Frontend Dev Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Verification Suites
```bash
npm run typecheck
npm run lint
npm test                # Runs Native-vs-WASM parity + validator/exporter + real-WASM UI tests
```

---

## Production Build & Vercel Deployment

Next.js is configured with `output: "export"` and `trailingSlash: true`, producing a pure static bundle in `out/` alongside `out/wasm/os_engine.{js,wasm}`:

```bash
npm run build
```

Deploy directly to Vercel by importing the GitHub repository with:
- **Framework Preset:** Next.js
- **Build Command:** `npm run build`
- **Output Directory:** `out`
- `vercel.json` ensures `.wasm` binaries are served with `Content-Type: application/wasm`.

**Live Demo:** _Pending deployment_

---

## Limitations

- Educational discrete-time simulator; does not model kernel context-switch latency, hardware interrupts, or SMP multicore scheduling.
- SJF and Priority scheduling are strictly non-preemptive in v1.
- Memory management implements fixed-partition allocation (no partition splitting/compaction, so external fragmentation is not reported).
- Safety caps enforce at most 64 processes/partitions, 256 page references, 16 frames, and 4,096 Gantt segments per simulation.
