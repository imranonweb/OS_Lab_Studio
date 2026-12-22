import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(process.cwd(), "out");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  let filePath = path.join(OUT_DIR, urlPath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

const routes = [
  "/",
  "/cpu/",
  "/memory/",
  "/paging/",
  "/comparison/",
  "/about/",
  "/wasm/os_engine.js",
  "/wasm/os_engine.wasm",
];

server.listen(0, "127.0.0.1", async () => {
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  let failed = 0;

  try {
    for (const route of routes) {
      const resp = await fetch(`http://127.0.0.1:${port}${route}`);
      const ct = resp.headers.get("content-type") || "";
      const body = await resp.arrayBuffer();
      const ok =
        resp.status === 200 &&
        body.byteLength > 0 &&
        (!route.endsWith(".wasm") || ct.includes("application/wasm"));

      console.log(
        `${ok ? "PASS" : "FAIL"} ${route} -> HTTP ${resp.status} (${ct}, ${body.byteLength} bytes)`
      );
      if (!ok) failed++;
    }
  } finally {
    server.close();
  }

  if (failed > 0) {
    process.exit(1);
  }
});
