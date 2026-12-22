# OS Lab Studio — C-to-WebAssembly Bridge

This directory defines the flat typed-array C ABI (`bridge.h` / `bridge.c`) and Emscripten build scripts (`build.sh` / `build.ps1`) that compile the exact same C11 source files in `engine/src/` into `public/wasm/os_engine.js` and `public/wasm/os_engine.wasm`.

## Exported Functions

- `_malloc` / `_free`: Managed exclusively by `src/services/wasm/wasm-memory.ts` inside `try / finally` blocks.
- `_os_wasm_abi_version() -> int32`: Returns `100` (ABI v1.0.0).
- `_os_wasm_run_cpu(...) -> int32`: Executes FCFS (`0`), SJF (`1`), Priority (`2`), or Round Robin (`3`).
- `_os_wasm_run_memory(...) -> int32`: Executes First Fit (`0`), Best Fit (`1`), or Worst Fit (`2`).
- `_os_wasm_run_paging(...) -> int32`: Executes FIFO (`0`), LRU (`1`), or Optimal (`2`).

## Build Commands

Windows (PowerShell):
```powershell
.\wasm\build.ps1
```

Linux / macOS (Bash):
```bash
./wasm/build.sh
```
