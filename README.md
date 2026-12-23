# OS Lab Studio

**Understand. Simulate. Visualize.**

An interactive Operating Systems learning simulator powered by **C11** compiled to **WebAssembly** and a static **Next.js** web interface. Built for students, instructors, and developers to explore core OS algorithms step by step in the browser—no backend required.

---

## What You Can Simulate

| Module | Route | Algorithms (C11) | Highlights |
|---|---|---|---|
| **CPU Scheduling** | `/cpu/` | FCFS, SJF (Non-preemptive), Priority (Non-preemptive), Round Robin | Animated Gantt chart, idle detection, CT / TAT / WT / RT metrics, step-by-step decision explanations |
| **Memory Management** | `/memory/` | First Fit, Best Fit, Worst Fit | Fixed-partition memory map, internal fragmentation, block scan trace, allocation reasoning panel |
| **Page Replacement** | `/paging/` | FIFO, LRU, Optimal (Belady's MIN) | Step-by-step frame playback, execution matrix, Belady's Anomaly preset, victim-selection explanations |
| **Comparison Lab** | `/comparison/` | All algorithms per domain | Identical-dataset bar charts, metric leaders, trade-off analysis |

Every module supports custom inputs, one-click textbook presets, manual **Run** triggers, playback speed controls (`0.5x`–`4x`), synchronized **Why This Happened** step explanations (with expandable candidate inspection), and **CSV / JSON** exports.

---

## Prerequisites

- **Running the web app:** Node.js `>= 20` and npm (the compiled WebAssembly binary in `public/wasm/` is already included).
- **Running native C tests & Native-vs-WASM parity tests:** A C11 compiler on `PATH` (or via `CC=<compiler>`):
  - **Windows:** GCC via [MSYS2 UCRT64](https://www.msys2.org/) (`pacman -S mingw-w64-ucrt-x86_64-gcc`) or MinGW-w64
  - **Linux:** `sudo apt install build-essential` (Debian/Ubuntu) or `sudo dnf install gcc` (Fedora)
  - **macOS:** `xcode-select --install` (Clang / `cc`)
- **Recompiling WebAssembly (optional, only if modifying `engine/` or `wasm/`):** [Emscripten SDK](https://emscripten.org/) (`emcc`).

---

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

---

## Testing & Golden Parity Workflow

The parity test (`tests/wasm-parity.test.ts`) compares the compiled WebAssembly module against native C11 golden output written to `build/native/golden_parity.json` (gitignored). Golden generation runs **automatically** before `npm test` and `npm run test:parity`—no manual steps are needed on a fresh clone.

### Recommended Cross-Platform Commands (Windows / Linux / macOS)

```bash
npm run test:c           # Compile & run all native C11 unit tests (16 tests)
npm run generate:golden  # Compile & run dump_parity -> build/native/golden_parity.json
npm run test:parity      # Auto-generates golden JSON, then runs Native-vs-WASM parity suite
npm test                 # Auto-generates golden JSON, then runs all Vitest suites (parity + UI)
npm run test:all         # Runs native C11 tests + golden generation + all Vitest suites
```

### Using Make or CMake Directly

```bash
# Make (Linux / macOS) or mingw32-make (Windows MSYS2/MinGW)
make test                # Runs native C tests and generates build/native/golden_parity.json
make golden              # Generates build/native/golden_parity.json only
mingw32-make test        # Windows equivalent

# CMake + CTest (Windows / Linux / macOS)
cmake -S . -B build/cmake
cmake --build build/cmake
ctest --test-dir build/cmake --output-on-failure
cmake --build build/cmake --target generate_golden
```

### Recompiling WebAssembly (Optional)

```bash
npm run build:wasm       # Windows (PowerShell)
npm run build:wasm:sh    # Linux / macOS (Bash)
```

### Typecheck, Lint & Production Static Export

```bash
npm run typecheck        # Strict TypeScript check
npm run lint             # ESLint check
npm run build            # Static export to out/ (deployable to Vercel)
```

---

## Project Layout

```text
engine/       Pure C11 algorithms and native unit tests (incl. dump_parity.c)
wasm/         C-to-WASM flat typed-array ABI bridge and build scripts
public/wasm/  Compiled WebAssembly assets (os_engine.js, os_engine.wasm)
scripts/      Cross-platform native C / golden JSON runner & static-export verifier
src/          Next.js App Router pages, visualizers, trace-derived explainers, and WASM loader
tests/        Vitest suites (Native-vs-WASM parity, step explanations, validators, UI tests)
docs/         Architecture, algorithm formulas, WASM ABI, testing, and lab report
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
