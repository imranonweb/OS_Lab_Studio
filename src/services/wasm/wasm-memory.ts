import { OsStatus, WasmEngineError } from "@/types/common";
import type { OsEngineModule } from "./wasm-types";

/**
 * Tracks all WebAssembly heap allocations for a single call and guarantees
 * deterministic release via `releaseAll()`, while always re-acquiring live
 * HEAP32 / HEAPF64 views right at read/write time to stay safe across memory growth.
 */
export class WasmArena {
  private readonly mod: OsEngineModule;
  private readonly ptrs: number[] = [];

  constructor(mod: OsEngineModule) {
    this.mod = mod;
  }

  public allocInt32(length: number): number {
    const bytes = Math.max(1, length) * Int32Array.BYTES_PER_ELEMENT;
    const ptr = this.mod._malloc(bytes);
    if (ptr === 0) {
      throw new WasmEngineError(OsStatus.ERR_OUT_OF_MEMORY);
    }
    this.ptrs.push(ptr);
    return ptr;
  }

  public allocFloat64(length: number): number {
    const bytes = Math.max(1, length) * Float64Array.BYTES_PER_ELEMENT;
    const ptr = this.mod._malloc(bytes);
    if (ptr === 0) {
      throw new WasmEngineError(OsStatus.ERR_OUT_OF_MEMORY);
    }
    this.ptrs.push(ptr);
    return ptr;
  }

  public writeInt32(values: readonly number[]): number {
    const ptr = this.allocInt32(values.length);
    // Re-acquire live HEAP32 view AFTER allocation in case WASM memory grew
    const view = this.mod.HEAP32;
    const offset = ptr >> 2;
    for (let i = 0; i < values.length; i++) {
      view[offset + i] = values[i] | 0;
    }
    return ptr;
  }

  public readInt32(ptr: number, length: number): Int32Array {
    // Re-acquire live HEAP32 view AFTER C call in case WASM memory grew
    const offset = ptr >> 2;
    return this.mod.HEAP32.slice(offset, offset + length);
  }

  public readFloat64(ptr: number, length: number): Float64Array {
    // Re-acquire live HEAPF64 view AFTER C call in case WASM memory grew
    const offset = ptr >> 3;
    return this.mod.HEAPF64.slice(offset, offset + length);
  }

  public releaseAll(): void {
    for (let i = this.ptrs.length - 1; i >= 0; i--) {
      this.mod._free(this.ptrs[i]);
    }
    this.ptrs.length = 0;
  }
}
