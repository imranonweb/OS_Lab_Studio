#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT_DIR = process.cwd();
const BUILD_DIR = path.join(ROOT_DIR, "build", "native");
const GOLDEN_JSON = path.join(BUILD_DIR, "golden_parity.json");
const IS_WIN = process.platform === "win32";
const EXE_EXT = IS_WIN ? ".exe" : "";

const ENGINE_SRCS = [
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
];

const NATIVE_TESTS = [
  { name: "test_cpu", src: "engine/tests/test_cpu.c" },
  { name: "test_memory", src: "engine/tests/test_memory.c" },
  { name: "test_paging", src: "engine/tests/test_paging.c" },
];

function fail(message) {
  console.error(`\n[native-c] ERROR: ${message}\n`);
  process.exit(1);
}

function compilerInstallHint() {
  if (IS_WIN) {
    return (
      "Install GCC via MSYS2 UCRT64 (pacman -S mingw-w64-ucrt-x86_64-gcc) or MinGW-w64,\n" +
      "and ensure the bin directory containing gcc.exe is on your PATH (or set CC=<compiler>)."
    );
  }
  if (process.platform === "darwin") {
    return "Install Xcode Command Line Tools: xcode-select --install (or set CC=clang / CC=gcc).";
  }
  return "Install GCC: sudo apt install build-essential  (Debian/Ubuntu) or sudo dnf install gcc  (Fedora).";
}

function resolveCompiler() {
  const explicitCc = process.env.CC?.trim();
  const candidates = explicitCc ? [explicitCc] : ["gcc", "cc", "clang"];

  for (const candidate of candidates) {
    const probe = spawnSync(candidate, ["--version"], {
      stdio: "pipe",
      encoding: "utf8",
    });
    if (!probe.error && probe.status === 0) {
      return candidate;
    }
  }

  if (explicitCc) {
    fail(
      `Configured C compiler CC="${explicitCc}" could not be executed.\n` +
        `Check that "${explicitCc}" is installed and on PATH.\n${compilerInstallHint()}`
    );
  }

  fail(
    `No C11 compiler (gcc, cc, or clang) was found on PATH.\n` +
      `A native C compiler is required to run native C tests and generate build/native/golden_parity.json.\n` +
      compilerInstallHint()
  );
}

function ensureBuildDir() {
  fs.mkdirSync(BUILD_DIR, { recursive: true });
}

function compileExecutable(cc, name, entrySrc) {
  ensureBuildDir();
  const outPath = path.join(BUILD_DIR, `${name}${EXE_EXT}`);
  const args = [
    "-std=c11",
    "-Wall",
    "-Wextra",
    "-Werror",
    "-O2",
    "-Iengine/include",
    ...ENGINE_SRCS,
    entrySrc,
    "-o",
    outPath,
  ];
  if (!IS_WIN) {
    args.push("-lm");
  }

  const res = spawnSync(cc, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
  });

  if (res.error) {
    fail(`Failed to invoke "${cc}": ${res.error.message}`);
  }
  if (res.status !== 0) {
    fail(`Compilation failed for ${name} (compiler "${cc}" exited with code ${res.status}).`);
  }
  return outPath;
}

function runExecutable(binPath, args = []) {
  const res = spawnSync(binPath, args, {
    cwd: ROOT_DIR,
    stdio: "inherit",
  });
  if (res.error) {
    fail(`Failed to execute ${path.relative(ROOT_DIR, binPath)}: ${res.error.message}`);
  }
  if (res.status !== 0) {
    fail(`${path.relative(ROOT_DIR, binPath)} exited with code ${res.status}.`);
  }
}

function runGolden() {
  const cc = resolveCompiler();
  const dumpBin = compileExecutable(cc, "dump_parity", "engine/tests/dump_parity.c");
  runExecutable(dumpBin, [GOLDEN_JSON]);

  let parsed;
  try {
    const raw = fs.readFileSync(GOLDEN_JSON, "utf8");
    parsed = JSON.parse(raw);
  } catch (err) {
    fail(`Generated golden JSON at ${path.relative(ROOT_DIR, GOLDEN_JSON)} is invalid: ${err.message}`);
  }

  if (!parsed?.cpu || !parsed?.memory || !parsed?.paging) {
    fail(`Generated golden JSON is missing required sections (cpu/memory/paging).`);
  }

  console.log(
    `[native-c] Generated ${path.relative(ROOT_DIR, GOLDEN_JSON)} using ${cc}`
  );
}

function runNativeTests() {
  const cc = resolveCompiler();
  for (const t of NATIVE_TESTS) {
    const bin = compileExecutable(cc, t.name, t.src);
    runExecutable(bin);
  }
}

function runClean() {
  if (fs.existsSync(BUILD_DIR)) {
    fs.rmSync(BUILD_DIR, { recursive: true, force: true });
    console.log(`[native-c] Removed ${path.relative(ROOT_DIR, BUILD_DIR)}`);
  }
}

const command = process.argv[2] ?? "all";
switch (command) {
  case "golden":
    runGolden();
    break;
  case "test":
    runNativeTests();
    break;
  case "all":
    runNativeTests();
    runGolden();
    break;
  case "clean":
    runClean();
    break;
  default:
    fail(`Unknown command "${command}". Expected one of: golden, test, all, clean.`);
}
