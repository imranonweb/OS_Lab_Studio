# System Architecture — OS Lab Studio

## Overview

OS Lab Studio uses a four-layer architecture that strictly separates core Operating Systems algorithm logic (written in pure C11) from WebAssembly transport and interactive browser visualization (Next.js App Router with static export).

```mermaid
flowchart LR
    UI["Layer 1: Presentation<br/>Next.js App Router + React + Tailwind"]
    SVC["Layer 2: Application Services<br/>Validators, Presets, CSV/JSON Exporters"]
    BRIDGE["Layer 3: WebAssembly Bridge<br/>wasm-loader.ts + WasmArena + wasm/bridge.c"]
    ENGINE["Layer 4: Pure C11 Engine<br/>engine/src/cpu, memory, paging"]
    NATIVE["Native GCC Unit Tests<br/>test_cpu, test_memory, test_paging"]

    UI --> SVC
    SVC --> BRIDGE
    BRIDGE --> ENGINE
    NATIVE --> ENGINE
```

## Non-Negotiable Architectural Invariant

**Single Source of Truth in C11:** Both the native GCC verification binaries (`build/native/*`) and the Emscripten WebAssembly binary (`public/wasm/os_engine.wasm`) compile the exact same `.c` files under `engine/src/`. TypeScript never duplicates scheduling, memory allocation, or page replacement logic.

## Layer Responsibilities

### Layer 4 — C11 Algorithm Engine (`engine/`)
- Zero dependency on browser APIs, DOM, or React.
- Deterministic, stateless functions (no mutable global state) returning explicit `OsStatus` error codes.
- Enforces strict input bounds (`OS_MAX_PROCESSES = 64`, `OS_MAX_PARTITIONS = 64`, `OS_MAX_PAGE_REFS = 256`, `OS_MAX_FRAMES = 16`, `OS_MAX_GANTT_SEGMENTS = 4096`) and output buffer capacities before writing.

### Layer 3 — C-to-WASM ABI Bridge (`wasm/` & `src/services/wasm/`)
- Exposes flat typed-array C exports (`_os_wasm_run_cpu`, `_os_wasm_run_memory`, `_os_wasm_run_paging`, `_os_wasm_abi_version`).
- Avoids fragile C struct padding assumptions or JSON parsers inside C.
- `WasmArena` (`src/services/wasm/wasm-memory.ts`) manages every `_malloc` / `_free` pair inside a `try / finally` block and re-acquires live `Module.HEAP32` / `Module.HEAPF64` views on every read/write so WebAssembly memory growth (`-sALLOW_MEMORY_GROWTH=1`) can never reference a detached `ArrayBuffer`.
- `wasm-loader.ts` initializes the Emscripten singleton once in the browser (strictly client-side, never during Next.js Server Component rendering).

### Layer 2 — Application Services (`src/lib/`, `src/hooks/`)
- UX input validation (`src/lib/validators.ts`) mirroring C engine limits.
- Trace-derived step explainers (`src/lib/explanations/`) that read C11-generated simulation traces (`CpuSimulationResult`, `MemorySimulationResult`, `PagingSimulationResult`) to explain *why* each decision occurred without re-implementing or altering algorithm logic.
- Real-output CSV and JSON exporters (`src/lib/exporters.ts`).
- Reduced-motion detection and smooth scroll-to-animation hooks (`src/hooks/`).

### Layer 1 — Next.js Presentation (`src/app/`, `src/components/`, `src/modules/`)
- Configured with `output: "export"` and `trailingSlash: true` for zero-backend static deployment on Vercel.
- Dedicated domain visualizations: scaled Gantt timeline with playback scrubber, proportional fixed-partition memory map with internal fragmentation hatch, synchronized page-frame stack + execution matrix, and Recharts Comparison Lab.
