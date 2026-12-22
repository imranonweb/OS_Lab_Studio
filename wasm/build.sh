#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/public/wasm"
mkdir -p "${OUT_DIR}"

ENGINE_SRCS=(
  "${ROOT_DIR}/engine/src/common/common.c"
  "${ROOT_DIR}/engine/src/cpu/fcfs.c"
  "${ROOT_DIR}/engine/src/cpu/sjf.c"
  "${ROOT_DIR}/engine/src/cpu/priority.c"
  "${ROOT_DIR}/engine/src/cpu/round_robin.c"
  "${ROOT_DIR}/engine/src/memory/first_fit.c"
  "${ROOT_DIR}/engine/src/memory/best_fit.c"
  "${ROOT_DIR}/engine/src/memory/worst_fit.c"
  "${ROOT_DIR}/engine/src/paging/fifo.c"
  "${ROOT_DIR}/engine/src/paging/lru.c"
  "${ROOT_DIR}/engine/src/paging/optimal.c"
  "${ROOT_DIR}/wasm/bridge.c"
)

emcc \
  -std=c11 \
  -Wall -Wextra -Werror \
  -O2 \
  -I"${ROOT_DIR}/engine/include" \
  -I"${ROOT_DIR}/wasm" \
  "${ENGINE_SRCS[@]}" \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sEXPORT_NAME="createOsEngine" \
  -sENVIRONMENT="web,node" \
  -sALLOW_MEMORY_GROWTH=1 \
  -sEXPORTED_FUNCTIONS='["_malloc","_free","_os_wasm_abi_version","_os_wasm_run_cpu","_os_wasm_run_memory","_os_wasm_run_paging"]' \
  -sEXPORTED_RUNTIME_METHODS='["HEAP32","HEAPF64"]' \
  -o "${OUT_DIR}/os_engine.js"

echo "Built WASM artifacts:"
ls -lh "${OUT_DIR}/os_engine.js" "${OUT_DIR}/os_engine.wasm"
