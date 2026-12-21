import { chromium } from "playwright-core";
import fs from "node:fs";
import { build, stop } from "esbuild";
import http from "node:http";
import { resolve } from "node:path";
import shots from "./shots.js";
fs.mkdirSync("tmp", { recursive: true });
await build({
  entryPoints: ["film.jsx"],
  outfile: "tmp/film.js",
  bundle: true,
  format: "esm",
  jsx: "automatic",
  alias: { "@": resolve("../src") },
  define: { "process.env.NODE_ENV": '"production"' },
});
await stop();
const server = http.createServer((req, res) => {
  const p = req.url.split("?")[0];
  const file =
    p === "/"
      ? "index.html"
      : p === "/film.jsx"
        ? "tmp/film.js"
        : "../public" + p;
  if (p.startsWith("/api/city/") || p === "/favicon.ico") {
    res.writeHead(204);
    return res.end();
  }
  if (p.includes("..") || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    p === "/"
      ? "text/html"
      : p === "/film.jsx"
        ? "text/javascript"
        : "application/octet-stream",
  );
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const [size = "720", mode = "scout", ...indices] = process.argv.slice(2);
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--js-flags=--expose-gc",
    "--disable-gpu-shader-disk-cache",
    "--disable-gpu-compositing",
    "--disable-extensions",
    "--disable-background-networking",
    "--disable-dev-shm-usage",
    "--ignore-gpu-blocklist",
    "--use-angle=d3d11",
    "--enable-gpu",
    "--force_high_performance_gpu",
  ],
});
try {
  const page = await browser.newPage();
  let failure;
  page.on("console", (m) => {
    if (m.type() === "error") failure = new Error(m.text());
    if (m.type() !== "warning") console.log(m.text().slice(0, 400));
  });
  page.on("pageerror", (e) => {
    failure = e;
    console.log(e.stack);
  });
  page.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  await page.goto("http://127.0.0.1:" + server.address().port + "/?" + size);
  await page.waitForFunction(() => window.setup !== undefined, null, {
    timeout: 25000,
  });
  for (let i of indices.length ? indices.map(Number) : shots.keys()) {
    const n = await page.evaluate(
      (i) =>
        Promise.race([
          window.setup(i),
          new Promise((_, reject) =>
            setTimeout(() => reject("scene stalled"), 30000),
          ),
        ]),
      i,
    );
    fs.mkdirSync(mode + "/" + i, { recursive: true });
    for (let f of mode === "scout"
      ? [0, n >> 1, n - 1]
      : Array.from({ length: n }, (_, k) => k)) {
      const data = await page.evaluate((f) => window.frame(f), f);
      if (failure) throw failure;
      if (data.length < 14000) throw Error("Blank capture");
      fs.writeFileSync(
        mode + "/" + i + "/" + f + ".jpg",
        Buffer.from(data, "base64"),
      );
      if (f % 30 === 0) console.log(new Date(), i, f);
    }
  }
} finally {
  await browser.close();
  await server.close();
}
