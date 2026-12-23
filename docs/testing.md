# Testing & Validation Strategy — OS Lab Studio

OS Lab Studio validates algorithm correctness across three independent test tiers. All build outputs (`build/native/*`) are gitignored and generated automatically on demand from a fresh clone.

## Prerequisites

- **Node.js `>= 20`** and **npm**
- **C11 compiler** on `PATH` (or specified via `CC=<compiler>`):
  - **Windows:** GCC via MSYS2 UCRT64 (`pacman -S mingw-w64-ucrt-x86_64-gcc`) or MinGW-w64
  - **Linux:** GCC (`sudo apt install build-essential` or `sudo dnf install gcc`)
  - **macOS:** Clang/GCC via Xcode Command Line Tools (`xcode-select --install`)

## 1. Native C11 Unit Tests

Compiled with `-std=c11 -Wall -Wextra -Werror -O2` directly against `engine/src/`:

- **`engine/tests/test_cpu.c` (7 tests):** Single process with initial IDLE, out-of-order arrivals & mid-run IDLE gap, SJF non-preemptive tie-breaking, Priority non-preemptive (smaller = higher), Round Robin exact quantum-boundary arrival ordering, Round Robin IDLE gap + `OS_ERR_CAPACITY` overflow protection, and invalid-argument/validation errors.
- **`engine/tests/test_memory.c` (5 tests):** Exact-fit single partition, oversized process rejection, classic Silberschatz 5-partition benchmark across First Fit / Best Fit / Worst Fit, equal-partition lowest-index tie-breaking, and invalid-input errors.
- **`engine/tests/test_paging.c` (4 tests):** Classic Silberschatz 20-page reference string (FIFO = 15, LRU = 12, Optimal = 9 faults), Belady's Anomaly in FIFO (9 faults at 3 frames vs 10 faults at 4 frames), single-frame / repeated / all-unique edge cases, and validation/capacity errors.

## 2. Golden Parity Generation & Native-vs-WASM Parity Tests

- **`scripts/native-c.mjs golden`** compiles `engine/tests/dump_parity.c` against the exact `engine/src/` C11 files into `build/native/dump_parity(.exe)` and executes `dump_parity build/native/golden_parity.json`.
- `dump_parity` opens the output file in binary mode (`"wb"`), producing deterministic LF-only UTF-8 JSON across Windows, Linux, and macOS (avoiding shell stdout encoding quirks such as PowerShell UTF-16LE redirection).
- **`tests/wasm-parity.test.ts`** loads `public/wasm/os_engine.js` + `public/wasm/os_engine.wasm` in Node via Vitest and verifies exact numerical and trace parity against `build/native/golden_parity.json` across all 10 algorithms, plus C error-code propagation and a 200-iteration sequential stress run confirming zero heap leaks.
- Both `npm test` and `npm run test:parity` automatically invoke `pretest` / `pretest:parity` (`node scripts/native-c.mjs golden`) so golden data is always generated before Vitest executes.

## 3. Frontend Validation, Explanations, Export & Real-WASM UI Integration Tests

- **`tests/explanations.test.ts`:** Runs real C11 WebAssembly simulations across all 10 algorithms and verifies step-level explanations (`explainCpuStep`, `explainMemoryStep`, `explainPagingStep`) for scheduling decisions, CPU idle gaps, Round Robin preemption/re-queuing, memory fit choices, allocation failures, page hits, cold empty-frame faults, and FIFO/LRU/Optimal victim selection.
- **`tests/validators-and-exporters.test.ts`:** Verifies frontend validation rules and CSV export formatting.
- **`tests/ui-simulators.test.tsx`:** Mounts `CpuSimulator`, `MemorySimulator`, and `PagingSimulator` against the real compiled C11 WebAssembly binary using React Testing Library, verifying manual-run behavior, algorithm switching, validation alerts, real C metric outputs, playback stepping, and live synchronization with the `StepExplanationPanel` ("Why This Happened") and its expandable details drawer.

## Complete Commands

### Cross-Platform (Windows PowerShell/cmd, Linux, macOS)

```bash
# Run native C11 unit tests
npm run test:c

# Generate golden parity dataset only (build/native/golden_parity.json)
npm run generate:golden

# Run Native-vs-WASM parity tests (auto-generates golden JSON first)
npm run test:parity

# Run all Vitest suites: parity + validators + real-WASM UI tests (auto-generates golden JSON first)
npm test

# Run everything: native C11 tests + golden generation + all Vitest suites
npm run test:all

# Static checks
npm run typecheck
npm run lint
```

### Make / MinGW Make

```bash
# Linux / macOS
make clean && make test

# Windows (MSYS2 / MinGW)
mingw32-make clean && mingw32-make test
```

Both `test` and `golden` targets create `build/native/` automatically and generate `build/native/golden_parity.json`.

### CMake + CTest

```bash
cmake -S . -B build/cmake
cmake --build build/cmake
ctest --test-dir build/cmake --output-on-failure
cmake --build build/cmake --target generate_golden
```

### Custom C Compiler Override

```bash
# Linux / macOS
CC=clang npm run test:all

# Windows PowerShell
$env:CC="gcc"; npm run test:all
```
