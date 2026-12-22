# Testing & Validation Strategy — OS Lab Studio

OS Lab Studio validates algorithm correctness across three independent test tiers.

## 1. Native C11 Unit Tests (GCC)

Compiled with `-std=c11 -Wall -Wextra -Werror -O2` directly against `engine/src/`:

- **`engine/tests/test_cpu.c` (7 tests):** Single process with initial IDLE, out-of-order arrivals & mid-run IDLE gap, SJF non-preemptive tie-breaking, Priority non-preemptive (smaller = higher), Round Robin exact quantum-boundary arrival ordering, Round Robin IDLE gap + `OS_ERR_CAPACITY` overflow protection, and invalid-argument/validation errors.
- **`engine/tests/test_memory.c` (5 tests):** Exact-fit single partition, oversized process rejection, classic Silberschatz 5-partition benchmark across First Fit / Best Fit / Worst Fit, equal-partition lowest-index tie-breaking, and invalid-input errors.
- **`engine/tests/test_paging.c` (4 tests):** Classic Silberschatz 20-page reference string (FIFO = 15, LRU = 12, Optimal = 9 faults), Belady's Anomaly in FIFO (9 faults at 3 frames vs 10 faults at 4 frames), single-frame / repeated / all-unique edge cases, and validation/capacity errors.

## 2. Native GCC vs. Emscripten WebAssembly Parity Tests

- `engine/tests/dump_parity.c` runs fixed golden datasets across all 10 algorithms natively via GCC and writes `build/native/golden_parity.json`.
- `tests/wasm-parity.test.ts` loads `public/wasm/os_engine.js` + `public/wasm/os_engine.wasm` in Node via Vitest and verifies exact numerical and trace parity for all 10 algorithms, plus C error-code propagation and a 200-iteration sequential stress run confirming zero heap leaks.

## 3. Frontend Validation, Export & Real-WASM UI Integration Tests

- `tests/validators-and-exporters.test.ts`: Verifies frontend validation rules and CSV export formatting.
- `tests/ui-simulators.test.tsx`: Mounts `CpuSimulator`, `MemorySimulator`, and `PagingSimulator` against the real compiled C11 WebAssembly binary using React Testing Library, testing algorithm switching, validation alerts, real C metric outputs, and playback stepping.

## Commands

```powershell
# 1. Native C tests (GCC)
mingw32-make test

# 2. Rebuild WebAssembly binary (Emscripten)
npm run build:wasm

# 3. TypeScript, ESLint, and all Vitest suites (Parity + UI)
npm run typecheck
npm run lint
npm test
```
