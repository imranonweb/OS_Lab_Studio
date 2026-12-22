$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$OutDir = Join-Path $RootDir "public\wasm"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

# Locate emcc via PATH or EMSDK install
$emccCmd = Get-Command emcc -ErrorAction SilentlyContinue
if (-not $emccCmd) {
    $candidates = @(
        $env:EMSDK,
        "C:\emsdk",
        "$HOME\emsdk"
    ) | Where-Object { $_ -and (Test-Path $_) }

    foreach ($sdk in $candidates) {
        $envScript = Join-Path $sdk "emsdk_env.ps1"
        if (Test-Path $envScript) {
            . $envScript
        } else {
            $emBin = Join-Path $sdk "upstream\emscripten"
            if (Test-Path $emBin) {
                $env:PATH = "$sdk;$emBin;$env:PATH"
                $pyDir = Get-ChildItem (Join-Path $sdk "python") -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($pyDir) { $env:EMSDK_PYTHON = Join-Path $pyDir.FullName "python.exe" }
                $nodeDir = Get-ChildItem (Join-Path $sdk "node") -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($nodeDir) { $env:EMSDK_NODE = Join-Path $nodeDir.FullName "node.exe" }
            }
        }
        $emccCmd = Get-Command emcc -ErrorAction SilentlyContinue
        if ($emccCmd) { break }
    }
}

if (-not $emccCmd) {
    throw "emcc not found on PATH or in C:\emsdk. Install and activate Emscripten SDK first."
}

$EngineSrcs = @(
    "engine/src/common/common.c",
    "engine/src/cpu/fcfs.c",
    "engine/src/cpu/sjf.c",
    "engine/src/cpu/priority.c",
    "engine/src/cpu/round_robin.c",
    "engine/src/memory/first_fit.c",
    "engine/src/memory/best_fit.c",
    "engine/src/memory/worst_fit.c",
    "engine/src/paging/fifo.c",
    "engine/src/paging/lru.c",
    "engine/src/paging/optimal.c",
    "wasm/bridge.c"
) | ForEach-Object { Join-Path $RootDir $_ }

$OutFile = Join-Path $OutDir "os_engine.js"

& emcc `
    -std=c11 `
    -Wall -Wextra -Werror `
    -O2 `
    "-I$(Join-Path $RootDir 'engine\include')" `
    "-I$(Join-Path $RootDir 'wasm')" `
    @EngineSrcs `
    "-sMODULARIZE=1" `
    "-sEXPORT_ES6=1" `
    "-sEXPORT_NAME=createOsEngine" `
    "-sENVIRONMENT=web,node" `
    "-sALLOW_MEMORY_GROWTH=1" `
    '-sEXPORTED_FUNCTIONS=["_malloc","_free","_os_wasm_abi_version","_os_wasm_run_cpu","_os_wasm_run_memory","_os_wasm_run_paging"]' `
    '-sEXPORTED_RUNTIME_METHODS=["HEAP32","HEAPF64"]' `
    -o $OutFile

if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

Get-Item (Join-Path $OutDir "os_engine.js"), (Join-Path $OutDir "os_engine.wasm") |
    Select-Object Name, Length, LastWriteTime
