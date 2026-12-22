# OS Lab Studio — Academic Project Report

## 1. Introduction
Operating Systems concepts such as CPU scheduling, contiguous memory allocation, and virtual-memory page replacement are traditionally studied through static textbook diagrams or terminal-only C programs. **OS Lab Studio** bridges systems programming and interactive visualization by executing 10 textbook OS algorithms written in pure **C11** directly inside the browser via **WebAssembly (Emscripten)**, paired with a responsive **Next.js** web workbench.

## 2. Problem Statement
Students learning Operating Systems often face two disconnected experiences:
1. Command-line C lab programs that verify formulas accurately but make execution traces (preemption boundaries, idle intervals, internal fragmentation, frame evictions) hard to visualize.
2. Web-based visualizers written entirely in JavaScript that do not demonstrate real systems programming in C or allow side-by-side comparison across identical datasets.

## 3. Objectives
- Implement all 10 core OS algorithms in portable, deterministic **C11** with zero frontend dependencies.
- Compile the identical C11 source files natively with **GCC** (for unit testing) and to **WebAssembly** with **Emscripten** (for browser execution).
- Verify exact numerical and trace parity between native GCC and WebAssembly outputs.
- Build dedicated interactive visualizers for CPU Scheduling, Fixed-Partition Memory Allocation, Page Replacement, and an identical-dataset Comparison Lab.
- Deliver a backend-free static web deployment accessible from any modern browser.

## 4. System Architecture
OS Lab Studio follows a strict four-layer design (detailed in `docs/architecture.md`):
1. **C11 Algorithm Engine (`engine/`):** Stateless, deterministic implementations with input bounds and buffer-capacity validation.
2. **WebAssembly ABI Bridge (`wasm/bridge.c` & `src/services/wasm/`):** Flat typed-array ABI (`HEAP32`/`HEAPF64`) with deterministic `try/finally` memory release (`WasmArena`) and live view re-acquisition across memory growth.
3. **Application Services (`src/lib/`, `src/hooks/`):** Input validation, curated OS lab presets, CSV/JSON exporters, and optional local-storage run history.
4. **Presentation Layer (`src/app/`, `src/components/`, `src/modules/`):** Static-exported Next.js App Router UI with Tailwind CSS v4, custom SVG/CSS instruments, and Recharts comparison graphs.

## 5. Technology Stack
- **Systems Layer:** C11, GCC 15.2.0, Emscripten SDK 7.0.5, CMake / Makefile
- **Web Layer:** Next.js 15 (`output: "export"`), React 19, TypeScript 5, Tailwind CSS v4, Radix UI, Lucide React, Recharts
- **Verification:** Native C unit test suites, Vitest 3, React Testing Library

## 6. Algorithm Design
All algorithm rules, deterministic tie-breakers, and formulas are documented in `docs/algorithms.md`:
- **CPU Scheduling:** FCFS, SJF (Non-preemptive), Priority (Non-preemptive; smaller = higher), Round Robin (Preemptive with arrival-before-requeue quantum-boundary rule).
- **Memory Management:** First Fit, Best Fit, Worst Fit under fixed-partition allocation (internal fragmentation only).
- **Page Replacement:** FIFO, LRU, and Optimal (Belady's MIN) recording full frame matrices per reference.

## 7. Implementation Details
- Zero duplicated OS algorithms in JavaScript/TypeScript.
- Compiled WebAssembly output sizes: `public/wasm/os_engine.js` (~6.3 KB) and `public/wasm/os_engine.wasm` (~17.8 KB) under `-O2`.
- Client-only singleton WASM initialization prevents Server Component execution errors during Next.js static export.

## 8. Results & Screenshots
- Verified classic textbook benchmarks directly through the C11 WebAssembly engine:
  - **Silberschatz Memory Benchmark (`[100, 500, 200, 300, 600]` KB vs `[212, 417, 112, 426]` KB):** First Fit allocates 3/4 (559 KB internal frag), Best Fit allocates 4/4 (433 KB internal frag), Worst Fit allocates 3/4 (659 KB internal frag).
  - **Silberschatz Page Replacement (`7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1`, 3 frames):** FIFO = 15 faults (25% hit ratio), LRU = 12 faults (40% hit ratio), Optimal = 9 faults (55% hit ratio).
  - **Belady's Anomaly (`1,2,3,4,1,2,5,1,2,3,4,5`):** FIFO produces 9 faults with 3 frames and 10 faults with 4 frames.
- *(Add live deployment screenshots here after Vercel deployment.)*

## 9. Testing & Validation
All tests below were executed and verified locally:
- **Native GCC C11 Tests (`-std=c11 -Wall -Wextra -Werror -O2`):** 16/16 tests passed (`test_cpu`: 7/7, `test_memory`: 5/5, `test_paging`: 4/4).
- **Native-vs-WASM Parity Suite (`tests/wasm-parity.test.ts`):** 4/4 tests passed, confirming exact parity across all 10 algorithms, clean C error-code propagation, and 200 consecutive leak-free runs.
- **Frontend & Real-WASM UI Integration Suites (`tests/validators-and-exporters.test.ts`, `tests/ui-simulators.test.tsx`):** 7/7 tests passed.
- **Static Quality Gates:** `tsc --noEmit` (0 errors) and `next lint` (0 warnings/errors).

## 10. Limitations
- Discrete-time educational simulator; excludes real kernel context-switch costs, I/O blocking interrupts, and multicore scheduling.
- Non-preemptive SJF and Priority only (no SRTF or aging in v1).
- Fixed-partition memory model only (no dynamic splitting or compaction).

## 11. Conclusion
OS Lab Studio demonstrates that classical systems-level C11 implementations can run natively in modern browsers at sub-millisecond speeds via WebAssembly, delivering both algorithmic rigor and intuitive interactive visualizations suitable for undergraduate Operating Systems coursework.

## 12. References
1. Abraham Silberschatz, Peter B. Galvin, Greg Gagne — *Operating System Concepts* (10th Edition), Wiley.
2. Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau — *Operating Systems: Three Easy Pieces (OSTEP)*.
3. Emscripten Documentation — <https://emscripten.org/docs/>
4. Next.js Static Exports Documentation — <https://nextjs.org/docs/app/guides/static-exports>
