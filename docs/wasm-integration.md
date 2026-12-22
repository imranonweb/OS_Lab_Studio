# WebAssembly Integration & C ABI Specification — OS Lab Studio

## Build Pipeline

The Emscripten build scripts (`wasm/build.ps1` for Windows, `wasm/build.sh` for POSIX) compile the exact same C11 algorithm sources in `engine/src/` together with `wasm/bridge.c` into:

- `public/wasm/os_engine.js` — ES6 factory module (`createOsEngine`)
- `public/wasm/os_engine.wasm` — Optimized (`-O2`) WebAssembly binary

### Emscripten Flags Used
- `-std=c11 -Wall -Wextra -Werror -O2`
- `-sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createOsEngine`
- `-sENVIRONMENT=web,node` (enables identical execution in browser and Node/Vitest parity tests)
- `-sALLOW_MEMORY_GROWTH=1`
- Minimal explicit exports: `_malloc`, `_free`, `_os_wasm_abi_version`, `_os_wasm_run_cpu`, `_os_wasm_run_memory`, `_os_wasm_run_paging`
- Runtime methods: `HEAP32`, `HEAPF64`

## C ABI Layout (v1.0.0 — `OS_WASM_ABI_VERSION = 100`)

### 1. `_os_wasm_run_cpu`
- **Inputs:** `algo_id (0..3)`, `quantum`, `n`, `pids[n]`, `arrivals[n]`, `bursts[n]`, `priorities[n]`
- **Outputs:**
  - `out_metrics_i32[n * 6]`: `[pid, ct, tat, wt, rt, first_start]` per process
  - `out_summary_f64[7]`: `[avg_tat, avg_wt, avg_rt, cpu_util, throughput, total_busy, makespan]`
  - `out_segments_i32[seg_cap * 4]`: `[pid (-1=IDLE), process_index (-1=IDLE), start, end]`
  - `out_seg_count[1]`: actual segment count written

### 2. `_os_wasm_run_memory`
- **Inputs:** `algo_id (0..2)`, `num_parts`, `part_sizes[num_parts]`, `num_procs`, `proc_sizes[num_procs]`
- **Outputs:**
  - `out_proc_alloc_i32[num_procs * 3]`: `[allocated_partition (-1=none), internal_frag, partitions_scanned]`
  - `out_part_state_i32[num_parts * 3]`: `[allocated_process (-1=free), used_size, internal_frag]`
  - `out_summary_f64[7]`: `[alloc_cnt, unalloc_cnt, total_mem, alloc_part_mem, used_mem, internal_frag, util]`

### 3. `_os_wasm_run_paging`
- **Inputs:** `algo_id (0..2)`, `num_frames`, `num_refs`, `refs[num_refs]`
- **Outputs:**
  - `out_steps_i32[num_refs * 6]`: `[page_id, is_hit, replaced_page, target_frame, cum_hits, cum_faults]`
  - `out_frames_i32[num_refs * num_frames]`: flattened frame snapshots (`-1 = empty`)
  - `out_summary_f64[5]`: `[total_refs, page_hits, page_faults, hit_ratio, fault_ratio]`

## Memory Ownership & Next.js Static Export Safety

1. **Client-Only Initialization:** `src/services/wasm/wasm-loader.ts` checks `typeof window === "undefined"`, dynamically imports `/wasm/os_engine.js` with `/* webpackIgnore: true */`, verifies ABI version `100`, and caches a single reusable module instance.
2. **Zero Leaks:** `WasmArena` (`src/services/wasm/wasm-memory.ts`) tracks every `_malloc` pointer per invocation and frees all pointers in reverse order inside `finally`.
3. **Memory Growth Safety:** Every read and write re-acquires `mod.HEAP32` / `mod.HEAPF64` dynamically after allocations and C calls so memory growth never accesses a detached buffer.
