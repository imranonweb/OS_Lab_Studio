# OS Lab Studio

**Understand. Simulate. Visualize.**

An interactive Operating Systems learning simulator powered by **C11** compiled to **WebAssembly** and a static **Next.js** web interface. Built for students, instructors, and developers to explore core OS algorithms step by step in the browser—no backend or local C setup required.

---

## What You Can Simulate

| Module | Route | Algorithms (C11) | Highlights |
|---|---|---|---|
| **CPU Scheduling** | `/cpu/` | FCFS, SJF (Non-preemptive), Priority (Non-preemptive), Round Robin | Animated Gantt chart, idle detection, CT / TAT / WT / RT metrics |
| **Memory Management** | `/memory/` | First Fit, Best Fit, Worst Fit | Fixed-partition memory map, internal fragmentation, block scan trace |
| **Page Replacement** | `/paging/` | FIFO, LRU, Optimal (Belady's MIN) | Step-by-step frame playback, execution matrix, Belady's Anomaly preset |
| **Comparison Lab** | `/comparison/` | All algorithms per domain | Identical-dataset bar charts, metric leaders, trade-off analysis |

Every module supports custom inputs, one-click textbook presets, manual **Run** triggers, playback speed controls (`0.5x`–`4x`), and **CSV / JSON** exports.

---

## Quick Start

> The WebAssembly binary (`public/wasm/os_engine.wasm`) is already compiled and included—you only need **Node.js 20+** to run the web app.

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Working With the C11 Engine (Optional)

All 10 algorithms live in pure C11 under `engine/src/` with zero JavaScript duplicates.

**Run native C11 unit tests (GCC):**
```bash
mingw32-make test   # Windows (MSYS2)
make test           # Linux / macOS
```

**Recompile C11 to WebAssembly (requires [Emscripten SDK](https://emscripten.org/)):**
```bash
npm run build:wasm      # Windows (PowerShell)
npm run build:wasm:sh   # Linux / macOS
```

---

## Project Layout

```text
engine/       Pure C11 algorithms and native GCC unit tests
wasm/         C-to-WASM flat typed-array ABI bridge and build scripts
public/wasm/  Compiled WebAssembly assets (os_engine.js, os_engine.wasm)
src/          Next.js App Router pages, visualizers, and WASM loader
tests/        Vitest suites (Native-vs-WASM parity, validators, UI tests)
docs/         Architecture, algorithm formulas, WASM ABI, and lab report
```

---

## Verification & Production Build

```bash
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint check
npm test            # Native-vs-WASM parity + unit & UI tests
npm run build       # Static export to out/ (deployable to Vercel)
```

---

## Documentation

- [System Architecture](./docs/architecture.md)
- [Algorithm Specifications & Formulas](./docs/algorithms.md)
- [WebAssembly ABI Integration](./docs/wasm-integration.md)
- [Testing Strategy](./docs/testing.md)
- [Academic Project Report](./docs/project-report.md)

---

## Educational Scope

- Discrete-time educational simulator—not an OS kernel or hardware scheduler.
- SJF and Priority run in non-preemptive mode (`smaller priority number = higher priority`).
- Memory management uses a fixed-partition model (internal fragmentation only).
- Input caps: up to 64 processes/partitions, 256 page references, and 16 frames.
