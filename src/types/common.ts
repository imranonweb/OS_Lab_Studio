export enum OsStatus {
  OK = 0,
  ERR_INVALID_ARG = -1,
  ERR_EMPTY_INPUT = -2,
  ERR_INVALID_VALUE = -3,
  ERR_LIMIT_EXCEEDED = -4,
  ERR_CAPACITY = -5,
  ERR_OUT_OF_MEMORY = -6,
}

export const OS_STATUS_MESSAGES: Record<OsStatus, string> = {
  [OsStatus.OK]: "OK",
  [OsStatus.ERR_INVALID_ARG]: "Invalid argument passed to the C simulation engine.",
  [OsStatus.ERR_EMPTY_INPUT]: "Input dataset cannot be empty.",
  [OsStatus.ERR_INVALID_VALUE]: "One or more input values are outside valid bounds.",
  [OsStatus.ERR_LIMIT_EXCEEDED]: "Input count exceeds engine safety limits.",
  [OsStatus.ERR_CAPACITY]: "Simulation trace exceeded output buffer capacity.",
  [OsStatus.ERR_OUT_OF_MEMORY]: "WebAssembly engine failed to allocate memory.",
};

export function getOsStatusMessage(code: number): string {
  return OS_STATUS_MESSAGES[code as OsStatus] ?? `Engine error (status code ${code}).`;
}

export class WasmEngineError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message?: string) {
    super(message ?? getOsStatusMessage(statusCode));
    this.name = "WasmEngineError";
    this.statusCode = statusCode;
  }
}

export type WasmEngineState = "idle" | "loading" | "ready" | "error";

export interface EngineTelemetry {
  abiVersion: number;
  lastExecutionMs: number | null;
  totalRuns: number;
}
