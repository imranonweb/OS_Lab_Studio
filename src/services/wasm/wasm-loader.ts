import { EXPECTED_ABI_VERSION } from "@/lib/constants";
import type { OsEngineFactory, OsEngineModule } from "./wasm-types";

let enginePromise: Promise<OsEngineModule> | null = null;
let engineInstance: OsEngineModule | null = null;

/**
 * Loads the Emscripten-compiled OS engine once and caches the singleton promise.
 * Strictly client-side in Next.js: never invoke during Server Component rendering.
 */
export async function getWasmEngine(): Promise<OsEngineModule> {
  if (engineInstance) {
    return engineInstance;
  }
  if (enginePromise) {
    return enginePromise;
  }

  if (typeof window === "undefined") {
    throw new Error(
      "OS Lab Studio WASM engine can only initialize in the browser (use initWasmEngineWithFactory for Node tests)."
    );
  }

  enginePromise = (async () => {
    const scriptUrl = new URL("/wasm/os_engine.js", window.location.origin).href;
    const imported = (await import(
      /* webpackIgnore: true */ scriptUrl
    )) as { default?: OsEngineFactory };

    if (typeof imported.default !== "function") {
      throw new Error("Failed to load Emscripten module factory from /wasm/os_engine.js.");
    }

    const mod = await imported.default({
      locateFile: (file: string) => `/wasm/${file}`,
    });

    const abi = mod._os_wasm_abi_version();
    if (abi !== EXPECTED_ABI_VERSION) {
      throw new Error(
        `WASM ABI version mismatch: expected ${EXPECTED_ABI_VERSION}, received ${abi}.`
      );
    }

    engineInstance = mod;
    return mod;
  })().catch((err) => {
    // Reset cached promise on failure so the user can retry cleanly
    enginePromise = null;
    engineInstance = null;
    throw err;
  });

  return enginePromise;
}

/**
 * Allows Node / Vitest integration suites to initialize the exact same
 * Emscripten ES6 module artifact directly from disk without browser globals.
 */
export async function initWasmEngineWithFactory(
  factory: OsEngineFactory,
  options?: {
    wasmBinary?: ArrayBuffer | Uint8Array;
    locateFile?: (path: string, scriptDirectory: string) => string;
  }
): Promise<OsEngineModule> {
  const mod = await factory(options);
  const abi = mod._os_wasm_abi_version();
  if (abi !== EXPECTED_ABI_VERSION) {
    throw new Error(
      `WASM ABI version mismatch: expected ${EXPECTED_ABI_VERSION}, received ${abi}.`
    );
  }
  engineInstance = mod;
  enginePromise = Promise.resolve(mod);
  return mod;
}

export function resetWasmEngineForTests(): void {
  enginePromise = null;
  engineInstance = null;
}

export function getLoadedWasmEngineSync(): OsEngineModule | null {
  return engineInstance;
}
