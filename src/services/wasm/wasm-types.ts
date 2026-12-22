export interface OsEngineModule {
  _malloc(bytes: number): number;
  _free(ptr: number): void;
  _os_wasm_abi_version(): number;
  _os_wasm_run_cpu(
    algoId: number,
    quantum: number,
    n: number,
    pidsPtr: number,
    arrivalsPtr: number,
    burstsPtr: number,
    prioritiesPtr: number,
    outMetricsPtr: number,
    outSummaryPtr: number,
    outSegmentsPtr: number,
    segCap: number,
    outSegCountPtr: number
  ): number;
  _os_wasm_run_memory(
    algoId: number,
    numParts: number,
    partSizesPtr: number,
    numProcs: number,
    procSizesPtr: number,
    outProcAllocPtr: number,
    outPartStatePtr: number,
    outSummaryPtr: number
  ): number;
  _os_wasm_run_paging(
    algoId: number,
    numFrames: number,
    numRefs: number,
    refsPtr: number,
    outStepsPtr: number,
    outFramesPtr: number,
    stepsCap: number,
    outSummaryPtr: number
  ): number;
  HEAP32: Int32Array;
  HEAPF64: Float64Array;
}

export type OsEngineFactory = (options?: {
  locateFile?: (path: string, scriptDirectory: string) => string;
  wasmBinary?: ArrayBuffer | Uint8Array;
}) => Promise<OsEngineModule>;
