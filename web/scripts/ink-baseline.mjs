// INK-01..06 · Project Ink Control, Isolation & Gate B Laboratory Harness
// Usage:
//   node scripts/ink-baseline.mjs --offline --out ../qa/ink/control-v2
//   node scripts/ink-baseline.mjs --control --port 3097 --duration 60 --repeats 3 --out ../qa/ink/control-v2
//   node scripts/ink-baseline.mjs --isolation --port 3098 --out ../qa/ink/review/gate-b-v2
//   node scripts/ink-baseline.mjs --lab --port 3098 --out ../qa/ink/review/gate-b-v2
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const webDir = path.resolve(import.meta.dirname, "..");
const repoDir = path.resolve(webDir, "..");

const args = process.argv.slice(2);
const hasFlag = (f) => args.includes(f);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const outDir = path.resolve(
  webDir,
  getArg(
    "--out",
    hasFlag("--lab") || hasFlag("--isolation")
      ? "../qa/ink/review/gate-b-v3"
      : "../qa/ink/control-v3",
  ),
);
const port = getArg("--port", "3097");
const repeats = Number(getArg("--repeats", "3"));
const durationSec = Number(getArg("--duration", "60"));
const warmupSec = Number(getArg("--warmup", "30"));
const sharp = require("sharp");

function medianOf(nums) {
  const valid = nums.filter((n) => typeof n === "number" && Number.isFinite(n)).sort((a, b) => a - b);
  if (!valid.length) return null;
  const mid = Math.floor(valid.length / 2);
  const val = valid.length % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
  return Number(val.toFixed(3));
}

function spreadSummary(nums) {
  const valid = nums.filter((n) => typeof n === "number" && Number.isFinite(n)).sort((a, b) => a - b);
  if (!valid.length) return { median: null, min: null, max: null, spread: null };
  return {
    median: medianOf(valid),
    min: Number(valid[0].toFixed(3)),
    max: Number(valid[valid.length - 1].toFixed(3)),
    spread: Number((valid[valid.length - 1] - valid[0]).toFixed(3)),
  };
}

function loadPlaywright() {
  for (const candidate of [
    "playwright-core",
    path.join(webDir, "cinema", "node_modules", "playwright-core"),
  ]) {
    try {
      return require(candidate);
    } catch { }
  }
  throw new Error("playwright-core not found in node_modules or cinema/node_modules");
}

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

function gitSha() {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: repoDir,
      encoding: "utf8",
    }).trim();
  } catch {
    return "unknown";
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return null;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return Number(sorted[idx].toFixed(3));
}

function summarizeRawFrames(rawDts) {
  const sorted = [...rawDts].sort((a, b) => a - b);
  return {
    sampleCount: rawDts.length,
    p50Ms: percentile(sorted, 0.5),
    p95Ms: percentile(sorted, 0.95),
    p99Ms: percentile(sorted, 0.99),
    stallsOver50ms: sorted.filter((d) => d > 50).length,
    missedFrames30fps: sorted.filter((d) => d > 33.4).length,
    longestFrameMs: sorted.length ? Number(sorted[sorted.length - 1].toFixed(2)) : null,
  };
}

/** Launch headless Chrome with WebGL2 + precise memory info. */
async function launchChrome() {
  const { chromium } = loadPlaywright();
  return chromium.launch({
    channel: "chrome",
    args: [
      "--enable-precise-memory-info",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
    ],
  });
}

/**
 * Inject non-invasive WebGL2 probe supporting:
 * - Probe toggle (`probesEnabled`) for overhead calibration (probes OFF vs ON)
 * - Async non-blocking EXT_disjoint_timer_query_webgl2 GPU timing (discarding disjoint samples)
 * - Tracking Print internal render target dimensions & shadow map dimensions
 */
async function injectWebGLProbes(page, probesEnabled = true) {
  await page.addInitScript((enableDrawProbes) => {
    window.__inkPerf = {
      frames: [],
      gpuMs: [],
      gpuDisjointDrops: 0,
      drawCalls: 0,
      triangles: 0,
      gpu: "unknown",
      webglVersion: "unknown",
      timerExt: false,
      active: false,
      probesEnabled: enableDrawProbes,
      observedRenderTargets: [],
      observedShadowSizes: [],
      lastPrintTarget: null,
    };

    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) {
      const ctx = origGetContext.call(this, type, attrs);
      if (ctx && (type === "webgl2" || type === "webgl") && !ctx.__inkWrapped) {
        ctx.__inkWrapped = true;
        const dbg = ctx.getExtension("WEBGL_debug_renderer_info");
        window.__inkPerf.gpu = dbg
          ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
          : ctx.getParameter(ctx.RENDERER);
        window.__inkPerf.webglVersion = ctx.getParameter(ctx.VERSION);
        const timerExt = ctx.getExtension("EXT_disjoint_timer_query_webgl2");
        window.__inkPerf.timerExt = !!timerExt;

        // Track Print target & shadow map allocations / viewports
        if (enableDrawProbes) {
          const origViewport = ctx.viewport.bind(ctx);
          ctx.viewport = function (x, y, w, h) {
            if (x === 0 && y === 0) {
              if (w === h && (w === 512 || w === 1024 || w === 1536 || w === 2048 || w === 3072)) {
                if (!window.__inkPerf.observedShadowSizes.includes(w)) {
                  window.__inkPerf.observedShadowSizes.push(w);
                }
              } else if (w > 400 && h > 300) {
                window.__inkPerf.lastPrintTarget = { width: w, height: h };
                const tag = `${w}x${h}`;
                if (!window.__inkPerf.observedRenderTargets.includes(tag)) {
                  window.__inkPerf.observedRenderTargets.push(tag);
                }
              }
            }
            return origViewport(x, y, w, h);
          };

          for (const fn of [
            "drawArrays",
            "drawElements",
            "drawElementsInstanced",
            "drawArraysInstanced",
          ]) {
            const orig = ctx[fn];
            if (!orig) continue;
            ctx[fn] = function (...a) {
              window.__inkPerf.drawCalls++;
              if (a[0] === 4) {
                const count = fn.includes("Arrays") ? a[2] : a[1];
                const inst = fn.includes("Instanced") ? a[a.length - 1] : 1;
                window.__inkPerf.triangles += (count / 3) * inst;
              }
              return orig.apply(this, a);
            };
          }
        }

        // Non-blocking async GPU timer query ring (only when active + timerExt supported)
        let pendingQueries = [];
        let activeQuery = null;

        let lastT = performance.now();
        function tick(now) {
          const dt = now - lastT;
          lastT = now;

          // Poll completed async GPU queries without blocking
          if (timerExt && pendingQueries.length) {
            const nextPending = [];
            for (const q of pendingQueries) {
              const avail = ctx.getQueryParameter(q, ctx.QUERY_RESULT_AVAILABLE);
              const disjoint = ctx.getParameter(timerExt.GPU_DISJOINT_EXT);
              if (avail) {
                if (!disjoint) {
                  const ns = ctx.getQueryParameter(q, ctx.QUERY_RESULT);
                  window.__inkPerf.gpuMs.push(Number((ns / 1e6).toFixed(3)));
                } else {
                  window.__inkPerf.gpuDisjointDrops++;
                }
                ctx.deleteQuery(q);
              } else {
                nextPending.push(q);
              }
            }
            pendingQueries = nextPending;
          }

          if (activeQuery && timerExt) {
            try {
              ctx.endQuery(timerExt.TIME_ELAPSED_EXT);
              pendingQueries.push(activeQuery);
            } catch { }
            activeQuery = null;
          }

          const hasWork = enableDrawProbes ? window.__inkPerf.drawCalls > 0 : true;
          if (window.__inkPerf.active && hasWork) {
            window.__inkPerf.frames.push({
              dt: Number(dt.toFixed(3)),
              calls: window.__inkPerf.drawCalls,
              tris: Math.round(window.__inkPerf.triangles),
            });
          }
          window.__inkPerf.drawCalls = 0;
          window.__inkPerf.triangles = 0;

          if (window.__inkPerf.active && timerExt && enableDrawProbes && pendingQueries.length < 4) {
            try {
              activeQuery = ctx.createQuery();
              ctx.beginQuery(timerExt.TIME_ELAPSED_EXT, activeQuery);
            } catch {
              activeQuery = null;
            }
          }

          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
      return ctx;
    };
  }, probesEnabled);
}

async function samplePerformance(page, durationMs) {
  await page.evaluate(() => {
    window.__inkPerf.frames = [];
    window.__inkPerf.gpuMs = [];
    window.__inkPerf.gpuDisjointDrops = 0;
    window.__inkPerf.observedShadowSizes = [];
    window.__inkPerf.observedRenderTargets = [];
    window.__inkPerf.active = true;
  });
  await page.waitForTimeout(durationMs);
  return page.evaluate(() => {
    window.__inkPerf.active = false;
    const frames = window.__inkPerf.frames;
    const rawDts = frames.map((f) => f.dt);
    const gpuSorted = [...window.__inkPerf.gpuMs].sort((a, b) => a - b);
    const canvas = document.querySelector("canvas");
    const mem = performance.memory
      ? {
        usedJSHeapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
        totalJSHeapMiB: Math.round(performance.memory.totalJSHeapSize / 1048576),
      }
      : { usedJSHeapMiB: null, totalJSHeapMiB: null };
    const lastRT = window.__inkPerf.lastPrintTarget;
    const effectiveScale =
      lastRT && canvas && canvas.width > 0
        ? Number((lastRT.width / canvas.width).toFixed(3))
        : 1.0;

    return {
      gpu: window.__inkPerf.gpu,
      webglVersion: window.__inkPerf.webglVersion,
      timerExt: window.__inkPerf.timerExt,
      probesEnabled: window.__inkPerf.probesEnabled,
      dpr: window.devicePixelRatio,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      canvasBuffer: canvas ? { width: canvas.width, height: canvas.height } : null,
      observedRenderTargets: window.__inkPerf.observedRenderTargets,
      effectivePrintScale: effectiveScale,
      observedShadowSizes: window.__inkPerf.observedShadowSizes,
      avgCalls: frames.length
        ? Math.round(frames.reduce((s, f) => s + f.calls, 0) / frames.length)
        : 0,
      avgTriangles: frames.length
        ? Math.round(frames.reduce((s, f) => s + f.tris, 0) / frames.length)
        : 0,
      gpuQuerySamples: gpuSorted.length,
      gpuDisjointDrops: window.__inkPerf.gpuDisjointDrops,
      gpuP50Ms: gpuSorted.length ? gpuSorted[Math.floor(gpuSorted.length * 0.5)] : null,
      gpuP95Ms: gpuSorted.length ? gpuSorted[Math.floor(gpuSorted.length * 0.95)] : null,
      rawDts,
      ...mem,
    };
  });
}

function buildMetricSummary(sample, rawFileRelativePath) {
  const stats = summarizeRawFrames(sample.rawDts);
  const copy = { ...sample };
  delete copy.rawDts;
  return {
    ...copy,
    ...stats,
    rawFramesFile: rawFileRelativePath,
  };
}

/**
 * Clean offline route setup:
 * - Returns HTTP 204 for /api/city/** so csvClient uses frozen /data/*.csv with ZERO 503 errors
 * - Aborts external origins and optionally records them in blockedExternalTelemetry (separate from local errors)
 */
async function setupOfflineRoutes(page, requestLog = null, blockedExternal = null) {
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url());
    if (requestLog) requestLog.push(`${r.request().method()} ${url.pathname}${url.search}`);
    if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      if (blockedExternal) {
        blockedExternal.push(`${r.request().method()} ${url.origin}${url.pathname}`);
      }
      return r.abort();
    }
    if (url.pathname.startsWith("/api/city/")) {
      return r.fulfill({ status: 204, body: "" });
    }
    return r.continue();
  });
}

/**
 * Attach structured error listeners separating local application/WebGL/asset errors
 * from intentionally blocked external telemetry (Supabase, GitHub API, fonts, etc.).
 */
function attachSeparatedErrorListeners(page, tag, localErrors, blockedExternal) {
  page.on("pageerror", (e) => {
    localErrors.push(`${tag} pageerror: ${e.message}`);
  });
  page.on("response", (res) => {
    try {
      const url = new URL(res.url());
      if ((url.hostname === "localhost" || url.hostname === "127.0.0.1") && res.status() >= 400) {
        localErrors.push(`${tag} http ${res.status()}: ${url.pathname}${url.search}`);
      }
    } catch { }
  });
  page.on("requestfailed", (req) => {
    try {
      const url = new URL(req.url());
      const errText = req.failure()?.errorText ?? "failed";
      if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
        localErrors.push(`${tag} local requestfailed (${errText}): ${url.pathname}`);
      } else {
        blockedExternal.push(`${tag} external blocked (${errText}): ${url.origin}${url.pathname}`);
      }
    } catch { }
  });
  page.on("console", (m) => {
    const text = m.text();
    if (m.type() === "error") {
      if (
        /ERR_FAILED|WebSocket|SUPABASE|\[ANALYTICS\]|supabase\.co|api\.github\.com|fonts\.googleapis/i.test(text)
      ) {
        blockedExternal.push(`${tag} console.error (external): ${text.slice(0, 260)}`);
      } else {
        localErrors.push(`${tag} console.error: ${text.slice(0, 400)}`);
      }
    } else if (
      m.type() === "warning" &&
      !/PCFSoftShadowMap has been deprecated/i.test(text) &&
      /GL_INVALID|WebGL|shader|texture|CONTEXT_LOST|THREE\.WebGLProgram/i.test(text)
    ) {
      localErrors.push(`${tag} console.warn (webgl): ${text.slice(0, 400)}`);
    }
  });
}

// ─── 1. OFFLINE BASELINE & STALE-WORKER UNIT CHECK ────────────────────────────
function runOfflineChecks() {
  fs.mkdirSync(outDir, { recursive: true });
  const envMeta = {
    recordedAt: new Date().toISOString(),
    gitSha: gitSha(),
    nodeVersion: process.version,
    platform: `${os.platform()} ${os.release()} (${os.arch()})`,
    cpu: os.cpus()[0]?.model ?? "unknown",
    cpuCores: os.cpus().length,
    totalMemGiB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
  };

  // Fixture checksums
  const fixtures = {};
  for (const city of ["islamabad", "karachi", "lahore"]) {
    fixtures[city] = {};
    for (const file of ["roster.csv", "communities.json"]) {
      const full = path.join(webDir, "public", "world", city, file);
      if (fs.existsSync(full)) {
        fixtures[city][file] = {
          bytes: fs.statSync(full).size,
          sha256: sha256File(full),
        };
      }
    }
  }
  fs.writeFileSync(
    path.join(outDir, "fixtures.json"),
    JSON.stringify({ meta: envMeta, fixtures }, null, 2),
  );

  const scripts = [
    "check-islands.mjs",
    "check-skyline.mjs",
    "check-collisions.mjs",
    "check-streaming.mjs",
    "check-frequency.mjs",
    "physics-lab.mjs",
  ];
  const offlineResults = {};
  for (const script of scripts) {
    const t0 = performance.now();
    const res = spawnSync(
      process.execPath,
      ["--experimental-strip-types", path.join("scripts", script)],
      { cwd: webDir, encoding: "utf8", timeout: 120000 },
    );
    offlineResults[script] = {
      exitCode: res.status,
      durationMs: Math.round(performance.now() - t0),
      stdout: (res.stdout || "").trim().slice(0, 2000),
      stderr: (res.stderr || "").trim().slice(0, 1000),
    };
    console.log(`[OFFLINE] ${script}: exit=${res.status} (${offlineResults[script].durationMs} ms)`);
  }

  const resolverPrefix = `
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith('@/')) id = pathToFileURL('src/' + id.slice(2) + '.ts').href;
    return next(id.startsWith('.') && !/\\.[cm]?[jt]s$/.test(id) ? id + '.ts' : id, ctx);
  },
});
`;
  for (const name of ["check-living-city", "check-calder"]) {
    const t0 = performance.now();
    const res = spawnSync(process.execPath, ["--input-type=module"], {
      cwd: webDir,
      input: `${resolverPrefix}\nawait import('./scripts/${name}.mjs');\n`,
      encoding: "utf8",
      timeout: 120000,
    });
    offlineResults[`${name}.mjs`] = {
      exitCode: res.status,
      durationMs: Math.round(performance.now() - t0),
      stdout: (res.stdout || "").trim().slice(0, 2000),
      stderr: (res.stderr || "").trim().slice(0, 1500),
    };
    console.log(`[OFFLINE] ${name}.mjs: exit=${res.status} (${offlineResults[`${name}.mjs`].durationMs} ms)`);
  }

  // INK-02 stale-worker session gate unit test (transpile Mode.tsx via TypeScript)
  const staleRes = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import assert from 'node:assert/strict';
       import fs from 'node:fs';
       import { createRequire } from 'node:module';
       const ts = createRequire(import.meta.url)('typescript');
       const src = fs.readFileSync('src/components/city/ink/Mode.tsx', 'utf8');
       const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
       const mod = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
       const gate = mod.createInkSessionGate();
       const t1 = gate.current();
       assert.equal(gate.isCurrent(t1), true);
       const t2 = gate.advance();
       assert.equal(gate.isCurrent(t1), false, 'Stale worker token must be rejected after session change');
       assert.equal(gate.isCurrent(t2), true);
       assert.equal(mod.parseInkMode('?ink=typo'), 'off');
       assert.equal(mod.parseInkMode('?ink=lab&version=2'), 'off');
       assert.equal(mod.parseInkMode('?ink=lab'), 'lab');
       assert.equal(mod.parseInkMode('?ink=slice'), 'slice');
       console.log(JSON.stringify({ staleWorkerRejected: true, whitelistChecked: true }));`,
    ],
    { cwd: webDir, encoding: "utf8" },
  );
  offlineResults["ink-mode-session-gate"] = {
    exitCode: staleRes.status,
    stdout: (staleRes.stdout || "").trim(),
    stderr: (staleRes.stderr || "").trim(),
  };
  console.log(`[OFFLINE] ink-mode-session-gate: exit=${staleRes.status} ${staleRes.stdout.trim()}`);

  fs.writeFileSync(
    path.join(outDir, "offline-baseline.json"),
    JSON.stringify({ meta: envMeta, offlineResults }, null, 2),
  );
}

// ─── 2. INK-01 COMPLETE CONTROL PROTOCOL (1080p + 720p, WARMUP, OVERHEAD, RAW FRAMES) ─
async function enterLivePlay(page, portNum, urlPath, driverName = "InkControl") {
  const tStart = Date.now();
  await page.goto(`http://localhost:${portNum}${urlPath}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".ns-copy", { timeout: 30000 });
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 15000 });
  await page.getByPlaceholder("Your name").fill(driverName);
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await page.waitForTimeout(800);
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  return Date.now() - tStart;
}

async function runControlProtocol() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.join(outDir, "raw"), { recursive: true });
  const browser = await launchChrome();

  const report = {
    meta: {
      recordedAt: new Date().toISOString(),
      gitSha: gitSha(),
      nodeVersion: process.version,
      os: `${os.platform()} ${os.release()}`,
      browser: "chrome",
      port,
      warmupSec,
      durationSec,
      repeats,
      apiIntercept: "HTTP 204 on /api/city/** -> clean frozen /data/{city}.csv fixture (0 HTTP 503)",
    },
    defaultProductionBuildCheck: {},
    probeOverheadCalibration: {},
    profiles: {},
    errors: [],
  };

  try {
    // A. Verify default production build rejects ?ink=lab and ?ink=slice
    const chkCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const chkPage = await chkCtx.newPage();
    await setupOfflineRoutes(chkPage);
    for (const q of ["?ink=lab", "?ink=slice", "?ink=typo", "?ink=lab&version=2"]) {
      await chkPage.goto(`http://localhost:${port}/${q}`, { waitUntil: "domcontentloaded" });
      await chkPage.waitForSelector("main.ns", { timeout: 20000 });
      const modeAttr = await chkPage.locator("main.ns").getAttribute("data-ink-mode");
      report.defaultProductionBuildCheck[q] = {
        dataInkMode: modeAttr,
        labMounted: (await chkPage.locator('[data-ink-lab-ready="1"]').count()) > 0,
      };
    }
    await chkCtx.close();
    console.log("[INK-01/02] Default production build mode check:", JSON.stringify(report.defaultProductionBuildCheck));

    // B. Probe overhead calibration at 1280x720 (probes OFF vs ON on identical route)
    for (const probesOn of [false, true]) {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(90000);
      await injectWebGLProbes(page, probesOn);
      await setupOfflineRoutes(page);
      await enterLivePlay(page, port, "/?sandbox=1", "OverheadCal");
      await page.waitForTimeout(5000);
      await page.keyboard.down("w");
      const sample = await samplePerformance(page, 12000);
      await page.keyboard.up("w");
      const rawName = `raw/overhead-probes-${probesOn ? "on" : "off"}.json`;
      fs.writeFileSync(path.join(outDir, rawName), JSON.stringify(sample.rawDts));
      report.probeOverheadCalibration[probesOn ? "probesOn" : "probesOff"] =
        buildMetricSummary(sample, rawName);
      await ctx.close();
    }
    const offP50 = report.probeOverheadCalibration.probesOff.p50Ms;
    const onP50 = report.probeOverheadCalibration.probesOn.p50Ms;
    report.probeOverheadCalibration.deltaP50Ms = Number((onP50 - offP50).toFixed(3));
    console.log(
      `[INK-01] Probe overhead calibration: off=${offP50}ms on=${onP50}ms delta=${report.probeOverheadCalibration.deltaP50Ms}ms`,
    );

    // C. Full Desktop 1920x1080 + Constrained 1280x720 DPR 1 runs (30 s warm-up + repeats)
    const profiles = [
      { id: "desktop-1080p", width: 1920, height: 1080, dpr: 1, tiers: ["low", "medium", "high", "ultra"] },
      { id: "constrained-720p", width: 1280, height: 720, dpr: 1, tiers: ["low", "medium", "high", "ultra"] },
    ];

    for (const prof of profiles) {
      const ctx = await browser.newContext({
        viewport: { width: prof.width, height: prof.height },
        deviceScaleFactor: prof.dpr,
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      await injectWebGLProbes(page, true);
      const reqs = [];
      await setupOfflineRoutes(page, reqs);
      page.on("pageerror", (e) => report.errors.push(`${prof.id} pageerror: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() === "error" && !/WebSocket|SUPABASE/i.test(m.text())) {
          report.errors.push(`${prof.id} console.error: ${m.text().slice(0, 300)}`);
        }
      });

      const coldStartMs = await enterLivePlay(page, port, "/?sandbox=1", `Ctrl_${prof.id}`);
      console.log(`[INK-01] ${prof.id}: cold start ${coldStartMs} ms, warming ${warmupSec}s...`);

      // Warm-up period (30 s per 06-PERFORMANCE-ARCHITECTURE.md)
      await page.keyboard.down("w");
      await page.waitForTimeout(warmupSec * 1000);
      await page.keyboard.up("w");

      // Open scene tools to switch tiers
      await page.locator(".tools-toggle").first().click();
      await page.waitForTimeout(400);

      const tierResults = {};
      for (const tier of prof.tiers) {
        await page.getByLabel("Graphics quality").selectOption(tier);
        await page.waitForTimeout(2500);
        const runs = [];
        for (let r = 0; r < repeats; r++) {
          // Deterministic driving loop: drive forward, slight right turn, reverse briefly, resume
          const segMs = Math.max(1000, Math.floor((durationSec * 1000) / 3));
          const samplerPromise = samplePerformance(page, durationSec * 1000);
          await page.keyboard.down("w");
          await page.waitForTimeout(segMs);
          await page.keyboard.down("d");
          await page.waitForTimeout(Math.min(1200, segMs / 2));
          await page.keyboard.up("d");
          await page.waitForTimeout(Math.max(200, segMs - 1200));
          await page.keyboard.up("w");
          await page.keyboard.down("s");
          await page.waitForTimeout(Math.min(1500, segMs / 2));
          await page.keyboard.up("s");
          await page.keyboard.down("w");
          const sample = await samplerPromise;
          await page.keyboard.up("w");

          const rawName = `raw/${prof.id}-${tier}-run${r + 1}.json`;
          fs.writeFileSync(path.join(outDir, rawName), JSON.stringify(sample.rawDts));
          const summary = buildMetricSummary(sample, rawName);
          runs.push(summary);
          console.log(
            `[INK-01] ${prof.id} ${tier} run ${r + 1}/${repeats}: p50=${summary.p50Ms}ms p95=${summary.p95Ms}ms p99=${summary.p99Ms}ms gpuP50=${summary.gpuP50Ms}ms scale=${summary.effectivePrintScale} shadows=${JSON.stringify(summary.observedShadowSizes)}`,
          );
        }
        tierResults[tier] = runs;
        await page.screenshot({ path: path.join(outDir, `${prof.id}-${tier}.png`) });
      }

      report.profiles[prof.id] = {
        viewport: { width: prof.width, height: prof.height, dpr: prof.dpr },
        coldStartMs,
        inkAssetRequests: reqs.filter((u) => u.includes("/ink/")),
        tiers: tierResults,
      };
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  const metricsFile = `${path.basename(outDir)}-metrics.json`;
  fs.writeFileSync(
    path.join(outDir, metricsFile),
    JSON.stringify(report, null, 2),
  );
  console.log(`[INK-01] Saved complete control protocol report to ${outDir}/${metricsFile} (errors=${report.errors.length})`);
}

// ─── 2B. INK-01 COMPARABLE-START ROUTE COVERAGE (DRIVE/REVERSAL, INSPECT, WARP, FLIGHT) ─
async function executeRouteAction(page, routeId, durationMs) {
  const meta = { routeId, events: [] };
  const t0 = Date.now();
  const remaining = () => Math.max(0, durationMs - (Date.now() - t0));

  if (routeId === "drive-boundary-reversal") {
    // High-speed straight drive crossing district boundaries -> braking + fast 180 deg reversal -> return leg
    const leg1 = Math.floor(durationMs * 0.44);
    const reverseTurn = Math.min(3400, Math.floor(durationMs * 0.12));
    await page.keyboard.down("w");
    meta.events.push("forward-leg-start");
    await page.waitForTimeout(leg1);
    await page.keyboard.up("w");
    await page.keyboard.down("s");
    await page.keyboard.down("a");
    meta.events.push("fast-reversal-turn");
    await page.waitForTimeout(reverseTurn);
    await page.keyboard.up("s");
    await page.keyboard.up("a");
    await page.keyboard.down("w");
    meta.events.push("return-leg-start");
    await page.waitForTimeout(Math.max(500, remaining()));
    await page.keyboard.up("w");
    meta.events.push("drive-complete");
  } else if (routeId === "building-inspection") {
    // Drive briefly -> open map -> People -> Inspect building -> cycle floors -> exit -> repeat
    let cycles = 0;
    while (remaining() > 5000) {
      await page.keyboard.down("w");
      await page.waitForTimeout(Math.min(2500, remaining()));
      await page.keyboard.up("w");
      if (remaining() < 4000) break;

      const mapCard = page.locator(".post-card").first();
      if (await mapCard.isVisible().catch(() => false)) {
        await mapCard.click();
      } else {
        await page.keyboard.press("m");
      }
      await page.waitForSelector(".roadmap", { timeout: 10000 }).catch(() => { });
      const searchBtn = page.getByRole("button", { name: /Search places & people/i });
      if (await searchBtn.isVisible().catch(() => false)) {
        await searchBtn.click();
      }
      const peopleBtn = page.locator(".roadmap nav button", { hasText: /^People$/i }).first();
      if (await peopleBtn.isVisible().catch(() => false)) {
        await peopleBtn.click();
        await page.waitForTimeout(350);
      }
      const hitIdx = cycles % 5;
      const personRow = page.locator(".roadmap aside section button").nth(hitIdx);
      if (await personRow.isVisible().catch(() => false)) {
        await personRow.click();
        await page.waitForTimeout(300);
      }
      const inspectBtn = page.locator(".roadmap article button", { hasText: /^Inspect$/i }).first();
      if (await inspectBtn.isVisible().catch(() => false)) {
        await inspectBtn.click();
        const dirVisible = await page
          .locator('section[aria-label="Building directory"]')
          .waitFor({ state: "visible", timeout: 8000 })
          .then(() => true)
          .catch(() => false);
        if (dirVisible) {
          meta.events.push(`inspect-opened-${cycles + 1}`);
          // Step through occupant floors to exercise FacadeWorkspaces camera + UI
          const floorBtns = page.locator('section[aria-label="Building directory"] > button');
          const count = Math.min(4, await floorBtns.count());
          for (let f = 1; f < count && remaining() > 2500; f++) {
            await floorBtns.nth(f).click().catch(() => { });
            await page.waitForTimeout(1400);
          }
          await page.waitForTimeout(Math.min(1800, remaining()));
          await page.keyboard.press("Escape");
          await page.waitForTimeout(600);
          meta.events.push(`inspect-closed-${cycles + 1}`);
        }
      } else {
        // Close map if inspect wasn't available
        await page.locator(".roadmap nav button", { hasText: /^Close$/i }).first().click().catch(() => { });
      }
      cycles++;
    }
    if (remaining() > 100) await page.waitForTimeout(remaining());
    meta.cyclesCompleted = cycles;
  } else if (routeId === "map-warp-fast-travel") {
    // Open map -> Places -> pick distant landmarks -> Fast travel -> drive after streaming arrival
    const placeIndices = [2, 5, 8, 11, 3, 7];
    let warps = 0;
    while (remaining() > 7000) {
      const mapCard = page.locator(".post-card").first();
      if (await mapCard.isVisible().catch(() => false)) {
        await mapCard.click();
      } else {
        await page.keyboard.press("m");
      }
      await page.waitForSelector(".roadmap", { timeout: 10000 }).catch(() => { });
      const searchBtn = page.getByRole("button", { name: /Search places & people/i });
      if (await searchBtn.isVisible().catch(() => false)) {
        await searchBtn.click();
      }
      const placesBtn = page.locator(".roadmap nav button", { hasText: /^Places$/i }).first();
      if (await placesBtn.isVisible().catch(() => false)) {
        await placesBtn.click();
        await page.waitForTimeout(300);
      }
      const rows = page.locator(".roadmap aside section button");
      const total = await rows.count();
      if (total > 0) {
        const pickIdx = placeIndices[warps % placeIndices.length] % total;
        await rows.nth(pickIdx).click();
        await page.waitForTimeout(300);
      }
      const warpBtn = page.locator(".roadmap article button", { hasText: /^Fast travel$/i }).first();
      if (await warpBtn.isVisible().catch(() => false)) {
        await warpBtn.click();
        warps++;
        meta.events.push(`warp-${warps}`);
        // Wait for streaming arrival + drive across arrived district
        await page.waitForTimeout(Math.min(3500, remaining()));
        await page.keyboard.down("w");
        await page.waitForTimeout(Math.min(5000, remaining()));
        await page.keyboard.up("w");
      } else {
        await page.locator(".roadmap nav button", { hasText: /^Close$/i }).first().click().catch(() => { });
        await page.waitForTimeout(Math.min(2000, remaining()));
      }
    }
    if (remaining() > 100) await page.waitForTimeout(remaining());
    meta.warpsCompleted = warps;
  } else if (routeId === "helicopter-flight") {
    // Press H to enter helicopter -> climb (W) -> fast forward flight (ArrowUp + periodic W trim + gentle turns)
    await page.keyboard.press("h");
    await page.waitForTimeout(600);
    meta.events.push("helicopter-engaged");
    await page.keyboard.down("w");
    await page.waitForTimeout(Math.min(3500, remaining()));
    await page.keyboard.up("w");
    meta.events.push("climb-complete");

    let leg = 0;
    while (remaining() > 1500) {
      await page.keyboard.down("ArrowUp");
      await page.keyboard.down("w");
      await page.waitForTimeout(Math.min(1200, remaining()));
      await page.keyboard.up("w");
      await page.waitForTimeout(Math.min(4500, remaining()));
      if (remaining() > 1500) {
        const turnKey = leg % 2 === 0 ? "d" : "a";
        await page.keyboard.down(turnKey);
        await page.waitForTimeout(Math.min(1100, remaining()));
        await page.keyboard.up(turnKey);
      }
      await page.keyboard.up("ArrowUp");
      leg++;
    }
    if (remaining() > 100) await page.waitForTimeout(remaining());
    meta.flightLegs = leg;
  }

  return meta;
}

async function runControlRoutesProtocol() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.mkdirSync(path.join(outDir, "raw"), { recursive: true });
  const browser = await launchChrome();

  const routeDurationSec = Number(getArg("--duration", "60"));
  const routeRepeats = Number(getArg("--repeats", "3"));
  const report = {
    meta: {
      recordedAt: new Date().toISOString(),
      gitSha: gitSha(),
      nodeVersion: process.version,
      os: `${os.platform()} ${os.release()}`,
      browser: "chrome",
      port,
      warmupSec,
      durationSec: routeDurationSec,
      repeats: routeRepeats,
      comparableStarts: true,
      comparableStartMethod:
        "Fresh browser context and fresh enterLivePlay('/?sandbox=1') before every repeat so each repeat starts from the exact same spawn pose, time, and city state",
      apiIntercept: "HTTP 204 on /api/city/** -> clean frozen /data/{city}.csv fixture (0 HTTP 503)",
    },
    profiles: {},
    localErrors: [],
    blockedExternalTelemetry: [],
  };

  const profiles = [
    { id: "desktop-1080p", width: 1920, height: 1080, dpr: 1, tier: "medium" },
    { id: "constrained-720p", width: 1280, height: 720, dpr: 1, tier: "medium" },
  ];
  const routes = [
    "drive-boundary-reversal",
    "building-inspection",
    "map-warp-fast-travel",
    "helicopter-flight",
  ];

  try {
    for (const prof of profiles) {
      // 1. Thermal GPU warm-up (30 s) in an isolated warm-up context
      {
        const warmCtx = await browser.newContext({
          viewport: { width: prof.width, height: prof.height },
          deviceScaleFactor: prof.dpr,
        });
        const warmPage = await warmCtx.newPage();
        warmPage.setDefaultTimeout(120000);
        await setupOfflineRoutes(warmPage, null, report.blockedExternalTelemetry);
        const warmColdMs = await enterLivePlay(warmPage, port, "/?sandbox=1", `Warm_${prof.id}`);
        console.log(`[INK-01 v3] ${prof.id}: warm-up cold start ${warmColdMs} ms, warming ${warmupSec}s...`);
        await warmPage.keyboard.down("w");
        await warmPage.waitForTimeout(warmupSec * 1000);
        await warmPage.keyboard.up("w");
        await warmCtx.close();
      }

      const routeResults = {};
      for (const routeId of routes) {
        const runs = [];
        for (let r = 0; r < routeRepeats; r++) {
          const ctx = await browser.newContext({
            viewport: { width: prof.width, height: prof.height },
            deviceScaleFactor: prof.dpr,
          });
          const page = await ctx.newPage();
          page.setDefaultTimeout(120000);
          await injectWebGLProbes(page, true);
          const reqs = [];
          await setupOfflineRoutes(page, reqs, report.blockedExternalTelemetry);
          attachSeparatedErrorListeners(
            page,
            `${prof.id}/${routeId}/r${r + 1}`,
            report.localErrors,
            report.blockedExternalTelemetry,
          );

          const coldStartMs = await enterLivePlay(page, port, "/?sandbox=1", `Route_${routeId}_${r + 1}`);
          // Short post-spawn settle so initial fade finishes cleanly before timed capture
          await page.waitForTimeout(3000);

          const samplerPromise = samplePerformance(page, routeDurationSec * 1000);
          const actionMeta = await executeRouteAction(page, routeId, routeDurationSec * 1000);
          const sample = await samplerPromise;

          const rawName = `raw/${prof.id}-${routeId}-run${r + 1}.json`;
          fs.writeFileSync(path.join(outDir, rawName), JSON.stringify(sample.rawDts));
          const summary = {
            ...buildMetricSummary(sample, rawName),
            coldStartMs,
            inkAssetRequests: reqs.filter((u) => u.includes("/ink/")).length,
            actionMeta,
          };
          runs.push(summary);
          console.log(
            `[INK-01 v3] ${prof.id} ${routeId} r${r + 1}/${routeRepeats}: p50=${summary.p50Ms}ms p95=${summary.p95Ms}ms p99=${summary.p99Ms}ms gpuP50=${summary.gpuP50Ms}ms scale=${summary.effectivePrintScale} events=${actionMeta.events.length}`,
          );

          // Separate screenshot capture AFTER timed run on repeat 1
          if (r === 0) {
            await page.screenshot({ path: path.join(outDir, `${prof.id}-${routeId}.png`) });
          }
          await ctx.close();
        }
        routeResults[routeId] = {
          tier: prof.tier,
          repeats: runs,
          p50Spread: spreadSummary(runs.map((x) => x.p50Ms)),
          p95Spread: spreadSummary(runs.map((x) => x.p95Ms)),
          gpuP50Spread: spreadSummary(runs.map((x) => x.gpuP50Ms)),
          worstP95Ms: Math.max(...runs.map((x) => x.p95Ms ?? 0)),
        };
      }

      report.profiles[prof.id] = {
        viewport: { width: prof.width, height: prof.height, dpr: prof.dpr },
        tier: prof.tier,
        routes: routeResults,
      };
    }
  } finally {
    await browser.close();
  }

  const metricsFile = `${path.basename(outDir)}-metrics.json`;
  fs.writeFileSync(path.join(outDir, metricsFile), JSON.stringify(report, null, 2));
  console.log(
    `[INK-01 v3] Saved comparable-start routes report to ${outDir}/${metricsFile} (localErrors=${report.localErrors.length}, blockedExternal=${report.blockedExternalTelemetry.length})`,
  );
}

// ─── 3. INK-02 FULL GAMEPLAY ISOLATION & DELAYED TERRAIN/ROSTER CITY-SWITCH LIVE DRIVING PROOF ─
async function runIsolationVerification() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await launchChrome();
  const isoReport = {
    meta: { recordedAt: new Date().toISOString(), gitSha: gitSha(), port },
    modes: {},
    delayedTerrainCitySwitchLivePlay: {},
    localErrors: [],
    blockedExternalTelemetry: [],
  };

  try {
    // A. Standard full live-play verification for BOTH off and slice passthrough
    for (const mode of ["off", "slice"]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(90000);
      const reqs = [];
      await setupOfflineRoutes(page, reqs, isoReport.blockedExternalTelemetry);
      attachSeparatedErrorListeners(
        page,
        `iso-${mode}`,
        isoReport.localErrors,
        isoReport.blockedExternalTelemetry,
      );

      const coldStartMs = await enterLivePlay(page, port, `/?ink=${mode}&sandbox=1`, `Iso_${mode}`);
      await page.waitForTimeout(1500);
      await page.keyboard.down("w");
      await page.waitForTimeout(1200);
      await page.keyboard.up("w");
      await page.waitForTimeout(400);

      const mainMode = await page.locator("main.ns").getAttribute("data-ink-mode");
      const canvasMode = await page.locator(".ns-world > div").first().getAttribute("data-ink-mode");
      const inkReqs = reqs.filter((r) => r.includes("/ink/"));
      const shotPath = path.join(outDir, `iso-play-${mode}.png`);
      await page.screenshot({ path: shotPath });

      isoReport.modes[mode] = {
        coldStartMs,
        mainDataInkMode: mainMode,
        canvasDataInkMode: canvasMode,
        totalRequests: reqs.length,
        inkAssetRequests: inkReqs,
        screenshot: path.basename(shotPath),
      };
      console.log(`[INK-02] Full play (${mode}): main=${mainMode} canvas=${canvasMode} inkReqs=${inkReqs.length}`);
      await ctx.close();
    }

    // B. Delayed terrain worker (4 s) + delayed Islamabad roster (2.5 s) city-switch to Lahore
    //    verified all the way through departure -> live driving -> selected city -> input response
    //    for BOTH ?ink=off (ordinary gameplay!) and ?ink=slice!
    for (const mode of ["off", "slice"]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(90000);
      const reqs = [];
      let terrainWorkerDelayed = false;
      let terrainWorkerUrl = null;
      let delayedIslamabadResolved = false;

      await page.route("**/*", async (r) => {
        const url = new URL(r.request().url());
        reqs.push(`${r.request().method()} ${url.pathname}${url.search}`);
        if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
          isoReport.blockedExternalTelemetry.push(`${mode}-switch external: ${url.origin}${url.pathname}`);
          return r.abort();
        }
        if (url.pathname.startsWith("/api/city/")) {
          return r.fulfill({ status: 204, body: "" });
        }
        if (url.pathname.includes("/world/islamabad/roster.csv")) {
          await new Promise((res) => setTimeout(res, 2500));
          delayedIslamabadResolved = true;
          return r.continue();
        }
        if (url.pathname.startsWith("/_next/static/chunks/") && url.pathname.endsWith(".js")) {
          const resp = await r.fetch();
          const body = await resp.text();
          if (
            body.includes("heights") &&
            body.includes("soil") &&
            body.includes("postMessage") &&
            body.includes("transfer")
          ) {
            terrainWorkerDelayed = true;
            terrainWorkerUrl = url.pathname;
            await new Promise((res) => setTimeout(res, 4000));
          }
          return r.fulfill({ response: resp, body });
        }
        return r.continue();
      });

      attachSeparatedErrorListeners(
        page,
        `switch-${mode}`,
        isoReport.localErrors,
        isoReport.blockedExternalTelemetry,
      );

      await page.goto(`http://localhost:${port}/?ink=${mode}&sandbox=1`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".ns-copy", { timeout: 20000 });
      await page.locator(".ns-go").click(); // starts terrain worker (4s delay!) + islamabad roster (2.5s delay!)
      await page.waitForSelector('input[placeholder="Your name"]', { timeout: 15000 });
      await page.getByPlaceholder("Your name").fill(`Switch_${mode}`);
      // Immediately switch to Lahore BEFORE terrain worker or Islamabad roster finishes
      await page.getByRole("button", { name: /^lahore$/i }).click();
      await page.locator(".ns-go").click();

      const driveBtn = page.getByRole("button", { name: /^Drive$/i });
      await driveBtn.waitFor({ state: "visible", timeout: 45000 });
      const garageText = await page.locator("body").innerText();
      const garageShowedLahore = /lahore/i.test(garageText) && !/islamabad/i.test(garageText);

      // Click Drive and verify departure does NOT stall at terrain 35/36!
      const tDepart = Date.now();
      await driveBtn.click();
      await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 60000 });
      const departureMs = Date.now() - tDepart;

      // Verify selected city in live gameplay via RoadMap header ("NORTHSTAR / LAHORE")
      await page.waitForTimeout(800);
      const mapCard = page.locator(".post-card").first();
      if (await mapCard.isVisible().catch(() => false)) {
        await mapCard.click();
      } else {
        await page.keyboard.press("m");
      }
      await page.waitForSelector(".roadmap", { timeout: 10000 });
      const searchBtn = page.getByRole("button", { name: /Search places & people/i });
      if (await searchBtn.isVisible().catch(() => false)) {
        await searchBtn.click();
      }
      await page.waitForTimeout(300);
      const mapHeaderText = await page.locator(".roadmap aside").innerText();
      const liveCityVerifiedLahore =
        /LAHORE/i.test(mapHeaderText) && !/ISLAMABAD/i.test(mapHeaderText);
      await page.locator(".roadmap nav button", { hasText: /^Close$/i }).first().click();
      await page.waitForSelector(".roadmap", { state: "detached", timeout: 8000 });
      await page.waitForTimeout(500);
      await page.locator("canvas").click({ position: { x: 640, y: 360 } });
      await page.waitForTimeout(200);

      // Verify live driving input response (hold W and read speedometer m/s)
      const readSpeed = async () =>
        page.evaluate(() => {
          const el = document.querySelector("b.text-2xl");
          return el ? Number(el.textContent?.trim() || "0") : -1;
        });
      const speedBefore = await readSpeed();
      let peakSpeed = speedBefore;
      await page.keyboard.down("w");
      for (let step = 0; step < 8; step++) {
        await page.waitForTimeout(300);
        const cur = await readSpeed();
        if (cur > peakSpeed) peakSpeed = cur;
      }
      await page.keyboard.up("w");
      const inputResponded = peakSpeed >= 8 && peakSpeed > speedBefore;

      const shotPath = path.join(outDir, `iso-delayed-switch-${mode}.png`);
      await page.screenshot({ path: shotPath });
      const inkReqs = reqs.filter((u) => u.includes("/ink/"));

      const result = {
        mode,
        terrainWorkerDelayed,
        terrainWorkerUrl,
        delayedIslamabadResolvedAfterSwitch: delayedIslamabadResolved,
        garageShowedLahore,
        departedToLiveDrive: true,
        departureMs,
        liveCityVerifiedLahore,
        speedBeforeMs: speedBefore,
        peakSpeedMs: peakSpeed,
        inputResponded,
        inkAssetRequests: inkReqs,
        screenshot: path.basename(shotPath),
        passed:
          terrainWorkerDelayed &&
          garageShowedLahore &&
          liveCityVerifiedLahore &&
          inputResponded &&
          inkReqs.length === 0,
      };
      isoReport.delayedTerrainCitySwitchLivePlay[mode] = result;
      console.log(
        `[INK-02] Delayed terrain+city-switch (${mode}): terrainDelayed=${terrainWorkerDelayed} departed=${departureMs}ms lahore=${liveCityVerifiedLahore} speed=${speedBefore}->${peakSpeed}m/s inkReqs=${inkReqs.length} passed=${result.passed}`,
      );
      await ctx.close();
      if (!result.passed) {
        throw new Error(`[INK-02] Delayed terrain/city-switch live play failed for mode=${mode}: ${JSON.stringify(result)}`);
      }
    }
  } finally {
    await browser.close();
  }

  const outFile = `isolation-${path.basename(outDir)}.json`;
  fs.writeFileSync(path.join(outDir, outFile), JSON.stringify(isoReport, null, 2));
  console.log(`[INK-02] Saved isolation report to ${outDir}/${outFile} (localErrors=${isoReport.localErrors.length})`);
}

// ─── 4. GATE B LABORATORY (STILLS, PIXEL CALIBRATION, 24H INVARIANCE, NATIVE 1080p CONTINUOUS ORBITS, PAIRED COSTS) ─

/**
 * Pure-JS Matroska/WebM EBML packet inspector: parses Segment -> Info(TimecodeScale) &
 * Cluster(Timecode + SimpleBlock/Block) to report exact encoded frame count and maximum
 * inter-frame timestamp gap (ms), catching encoder stalls/freezes even when stills pass.
 */
function inspectWebmContinuity(filePath) {
  const buf = fs.readFileSync(filePath);
  const readVintId = (pos) => {
    const first = buf[pos];
    let len = 1;
    let mask = 0x80;
    while (len <= 4 && (first & mask) === 0) {
      mask >>= 1;
      len++;
    }
    let val = 0;
    for (let i = 0; i < len; i++) val = val * 256 + buf[pos + i];
    return { id: val, len };
  };
  const readVintSize = (pos) => {
    const first = buf[pos];
    let len = 1;
    let mask = 0x80;
    while (len <= 8 && (first & mask) === 0) {
      mask >>= 1;
      len++;
    }
    let val = first & (mask - 1);
    let allOnes = val === mask - 1;
    for (let i = 1; i < len; i++) {
      const b = buf[pos + i];
      if (b !== 0xff) allOnes = false;
      val = val * 256 + b;
    }
    return { size: allOnes ? -1 : val, len };
  };
  const readUint = (pos, len) => {
    let val = 0;
    for (let i = 0; i < len; i++) val = val * 256 + buf[pos + i];
    return val;
  };

  const timestamps = [];
  let timecodeScaleNs = 1_000_000;
  let clusterTimecode = 0;
  const CONTAINERS = new Set([0x18538067, 0x1549a966, 0x1f43b675, 0xa0]);

  function walk(start, end) {
    let pos = start;
    while (pos < end - 2) {
      const idRes = readVintId(pos);
      if (pos + idRes.len >= end) break;
      const szRes = readVintSize(pos + idRes.len);
      const dataStart = pos + idRes.len + szRes.len;
      const dataEnd = szRes.size < 0 ? end : Math.min(end, dataStart + szRes.size);

      if (idRes.id === 0x2ad7b1 && szRes.size > 0 && szRes.size <= 8) {
        timecodeScaleNs = readUint(dataStart, szRes.size);
      } else if (idRes.id === 0xe7 && szRes.size > 0 && szRes.size <= 8) {
        clusterTimecode = readUint(dataStart, szRes.size);
      } else if ((idRes.id === 0xa3 || idRes.id === 0xa1) && dataEnd - dataStart >= 4) {
        const trk = readVintSize(dataStart);
        const rel = buf.readInt16BE(dataStart + trk.len);
        timestamps.push((clusterTimecode + rel) * (timecodeScaleNs / 1e6));
      } else if (CONTAINERS.has(idRes.id)) {
        walk(dataStart, dataEnd);
      }
      if (szRes.size < 0) break;
      pos = dataEnd;
    }
  }

  walk(0, buf.length);
  timestamps.sort((a, b) => a - b);
  let maxGap = 0;
  let gapsOver200 = 0;
  for (let i = 1; i < timestamps.length; i++) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxGap) maxGap = gap;
    if (gap > 200) gapsOver200++;
  }
  const spanMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  return {
    encodedFrames: timestamps.length,
    firstTsMs: timestamps[0] ?? null,
    lastTsMs: timestamps[timestamps.length - 1] ?? null,
    durationSpanMs: Math.round(spanMs),
    avgFps: spanMs > 0 ? Number(((timestamps.length / spanMs) * 1000).toFixed(2)) : 0,
    maxFrameGapMs: Math.round(maxGap),
    gapsOver200ms: gapsOver200,
  };
}

/**
 * Decode a saved .webm file inside Chromium <video> to verify its TRUE decoded pixel dimensions,
 * duration, and non-blank video frame content (rules out CSS-viewport downscaling or blank streams).
 */
async function probeWebmVideo(browser, filePath) {
  const bytes = fs.readFileSync(filePath);
  const ctx = await browser.newContext({ viewport: { width: 320, height: 240 } });
  const page = await ctx.newPage();
  await page.route("http://ink-verify.local/clip.webm", (r) =>
    r.fulfill({
      status: 200,
      headers: {
        "Content-Type": "video/webm",
        "Accept-Ranges": "bytes",
        "Content-Length": String(bytes.length),
      },
      body: bytes,
    }),
  );
  await page.route("http://ink-verify.local/index.html", (r) =>
    r.fulfill({
      status: 200,
      contentType: "text/html",
      body: '<!doctype html><html><body><video id="v" muted playsinline preload="auto"></video></body></html>',
    }),
  );
  await page.goto("http://ink-verify.local/index.html");
  const info = await page.evaluate(async () => {
    const v = document.getElementById("v");
    v.src = "/clip.webm";
    await new Promise((resolve, reject) => {
      v.onloadeddata = resolve;
      v.onerror = () => reject(new Error("video decode error"));
      setTimeout(() => reject(new Error("video decode timeout")), 15000);
    });
    // Resolve Chromium MediaRecorder WebM Infinity duration by seeking to end once
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e6;
      await new Promise((resolve) => {
        v.ontimeupdate = () => {
          v.ontimeupdate = null;
          resolve();
        };
        setTimeout(resolve, 2500);
      });
    }
    const resolvedDuration = Number.isFinite(v.duration) ? v.duration : v.currentTime;
    // Seek to 1.0 s (or 0.25 s if short) and check decoded frame pixel variance
    const targetT = resolvedDuration > 1.5 ? 1.0 : 0.25;
    v.currentTime = targetT;
    await new Promise((resolve) => {
      v.onseeked = resolve;
      setTimeout(resolve, 2500);
    });
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 36;
    const ctx2 = c.getContext("2d");
    ctx2.drawImage(v, 0, 0, 64, 36);
    const data = ctx2.getImageData(0, 0, 64, 36).data;
    let minL = 255;
    let maxL = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      if (lum < minL) minL = lum;
      if (lum > maxL) maxL = lum;
    }
    return {
      videoWidth: v.videoWidth,
      videoHeight: v.videoHeight,
      durationSec: Number.isFinite(resolvedDuration) ? Number(resolvedDuration.toFixed(2)) : null,
      decodedLumaRange: Number((maxL - minL).toFixed(1)),
      nonBlankDecodedFrame: maxL - minL > 20,
    };
  });
  await ctx.close();
  return info;
}

/**
 * Record a continuous slow-orbit clip directly from the native WebGL drawing buffer
 * (`canvas.captureStream(30)` + `MediaRecorder`), guaranteeing 1:1 physical 1920x1080 pixels
 * even at DPR 1.5 (1280x720 CSS viewport * 1.5 DPR = 1920x1080 physical canvas buffer).
 *
 * Enforces:
 * - Page, console, WebGL/shader, context-loss, and local asset error collection on every page
 * - Genuine health pre-check via `__inkLabCheckHealth()` BEFORE recording starts (atlases loaded,
 *   GL error 0, shaders valid, requested state active, native 1920x1080 buffer, solid coverage pass)
 * - Per-keyframe health verification through the entire turn
 * - Failure retention (saves FAILED-*.png + FAILED-*.json on any anomaly)
 * - Post-save decoded `.webm` dimension & frame verification via `probeWebmVideo`
 */
async function recordOrbitVideo(browser, portNum, outPath, opts) {
  const {
    width,
    height,
    dpr,
    initialState,
    orbitSpec,
    durationMs = 7200,
    keyframeDir = null,
    keyframePrefix = "",
  } = opts;
  const expectedPhysW = Math.round(width * dpr);
  const expectedPhysH = Math.round(height * dpr);

  const localErrors = [];
  const blockedExternal = [];
  let contextLostCount = 0;

  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(60000);

  await page.addInitScript(() => {
    window.__inkContextLost = 0;
    window.addEventListener(
      "webglcontextlost",
      () => {
        window.__inkContextLost++;
      },
      true,
    );
  });
  await setupOfflineRoutes(page, null, blockedExternal);
  attachSeparatedErrorListeners(page, path.basename(outPath), localErrors, blockedExternal);

  await page.goto(
    `http://localhost:${portNum}/?ink=lab&hour=${initialState.hour ?? 16.75}&weather=${initialState.weather ?? 0}`,
    { waitUntil: "domcontentloaded" },
  );
  await page.waitForSelector('[data-ink-lab-ready="1"]', { timeout: 45000 });
  await page.evaluate(
    ({ st, orb }) => window.__inkLabSet?.({ ...st, hud: false, isolate: true, orbitSpec: orb }),
    { st: initialState, orb: orbitSpec },
  );

  // Poll health until atlases, shaders, requested state, native buffer size & solid coverage all pass
  let preHealth = null;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(250);
    preHealth = await page.evaluate(() => window.__inkLabCheckHealth?.() || null);
    const stateOk =
      preHealth &&
      preHealth.activeState.view === initialState.view &&
      preHealth.activeState.clay === Boolean(initialState.clay) &&
      preHealth.activeState.shadows === Boolean(initialState.shadows) &&
      preHealth.activeState.isolate === true;
    const bufOk =
      preHealth &&
      preHealth.canvasBuffer.width === expectedPhysW &&
      preHealth.canvasBuffer.height === expectedPhysH;
    if (
      preHealth &&
      preHealth.ready &&
      preHealth.atlasesReady &&
      preHealth.atlasErrors.length === 0 &&
      preHealth.glError === 0 &&
      preHealth.glErrorsObserved.length === 0 &&
      preHealth.shadersOk &&
      stateOk &&
      bufOk &&
      preHealth.solidCoverage.passed
    ) {
      break;
    }
  }

  contextLostCount = await page.evaluate(() => window.__inkContextLost || 0);
  const prePassed = Boolean(
    preHealth &&
    preHealth.ready &&
    preHealth.atlasesReady &&
    preHealth.atlasErrors.length === 0 &&
    preHealth.glError === 0 &&
    preHealth.glErrorsObserved.length === 0 &&
    preHealth.shadersOk &&
    preHealth.canvasBuffer.width === expectedPhysW &&
    preHealth.canvasBuffer.height === expectedPhysH &&
    preHealth.solidCoverage.passed &&
    contextLostCount === 0 &&
    localErrors.length === 0,
  );

  if (!prePassed) {
    const failStem = `FAILED-${keyframePrefix || path.basename(outPath, ".webm")}`;
    await page.screenshot({ path: path.join(keyframeDir || outDir, `${failStem}.png`), scale: "device" });
    fs.writeFileSync(
      path.join(keyframeDir || outDir, `${failStem}.json`),
      JSON.stringify({ file: path.basename(outPath), preHealth, contextLostCount, localErrors, blockedExternal }, null, 2),
    );
    await ctx.close();
    throw new Error(
      `[ORBIT PRE-CHECK FAILED] ${path.basename(outPath)}: solid=${preHealth?.solidCoverage?.passed} glErr=${preHealth?.glError} buf=${JSON.stringify(preHealth?.canvasBuffer)} localErrors=${localErrors.length}`,
    );
  }

  // Warm up Chromium VP9/WebM MediaRecorder pipeline before the real timed turn so cold
  // encoder startup cannot stall frame timestamps on the first clip!
  await page.evaluate(async () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) throw new Error("No WebGL canvas found for captureStream warmup");
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 12_000_000,
    });
    let chunks = 0;
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks++;
    };
    const stopped = new Promise((resolve) => {
      rec.onstop = resolve;
    });
    rec.start(250);
    const t0 = performance.now();
    while (performance.now() - t0 < 2200 || chunks < 2) {
      if (performance.now() - t0 > 9000) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
  });

  // Reset orbit angle back to exact start pose after encoder warm-up
  await page.evaluate(
    ({ st, orb }) => window.__inkLabSet?.({ ...st, hud: false, isolate: true, orbitSpec: { ...orb } }),
    { st: initialState, orb: orbitSpec },
  );
  await page.waitForTimeout(250);

  // Start native drawing-buffer MediaRecorder capture from <canvas> at 30 fps
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) throw new Error("No WebGL canvas found for captureStream");
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";
    const chunks = [];
    const rec = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 12_000_000,
    });
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    window.__inkRec = {
      rec,
      stream,
      mime,
      chunks,
      done: new Promise((resolve, reject) => {
        rec.onstop = resolve;
        rec.onerror = (e) => reject(e.error || new Error("MediaRecorder error"));
      }),
    };
    rec.start(250);
  });

  // Capture 4 cardinal native-resolution keyframes AND check render health through the entire turn
  const keyframeHealth = [];
  const step = Math.floor(durationMs / 4);
  for (let k = 0; k < 4; k++) {
    const kfHealth = await page.evaluate(() => window.__inkLabCheckHealth?.() || null);
    let kfDims = null;
    if (keyframeDir && keyframePrefix) {
      const kfPath = path.join(keyframeDir, `${keyframePrefix}-q${k}.png`);
      await page.screenshot({ path: kfPath, scale: "device" });
      const meta = await sharp(kfPath).metadata();
      kfDims = { width: meta.width, height: meta.height };
    }
    keyframeHealth.push({
      quadrant: k,
      glError: kfHealth?.glError ?? -1,
      solidPassed: Boolean(kfHealth?.solidCoverage?.passed),
      solidRatio: kfHealth?.solidCoverage?.ratio ?? 0,
      pngDims: kfDims,
    });
    await page.waitForTimeout(step);
  }

  // Stop MediaRecorder and stream the exact native WebM bytes back to disk
  const recResult = await page.evaluate(async () => {
    const r = window.__inkRec;
    r.rec.stop();
    await r.done;
    r.stream?.getTracks().forEach((t) => t.stop());
    const blob = new Blob(r.chunks, { type: r.mime });
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < buf.length; i += chunkSize) {
      bin += String.fromCharCode(...buf.subarray(i, i + chunkSize));
    }
    return { mime: r.mime, byteLength: buf.length, base64: btoa(bin) };
  });

  contextLostCount = await page.evaluate(() => window.__inkContextLost || 0);
  const postHealth = await page.evaluate(() => window.__inkLabCheckHealth?.() || null);
  await ctx.close();

  fs.writeFileSync(outPath, Buffer.from(recResult.base64, "base64"));

  // Verify decoded WebM dimensions, non-blank frames, AND full-clip frame timestamp continuity!
  const decoded = await probeWebmVideo(browser, outPath);
  const continuity = inspectWebmContinuity(outPath);
  const minFramesExpected = Math.max(60, Math.floor((durationMs / 1000) * 20));
  const continuityOk =
    continuity.encodedFrames >= minFramesExpected &&
    continuity.maxFrameGapMs <= 200 &&
    continuity.gapsOver200ms === 0;
  const allKeyframesOk = keyframeHealth.every(
    (k) =>
      k.glError === 0 &&
      k.solidPassed &&
      (!k.pngDims || (k.pngDims.width === expectedPhysW && k.pngDims.height === expectedPhysH)),
  );
  const decodedOk =
    decoded.videoWidth === expectedPhysW &&
    decoded.videoHeight === expectedPhysH &&
    decoded.nonBlankDecodedFrame;
  const passed =
    allKeyframesOk &&
    decodedOk &&
    continuityOk &&
    contextLostCount === 0 &&
    localErrors.length === 0 &&
    (postHealth?.glErrorsObserved?.length ?? 1) === 0;

  if (!passed) {
    const failStem = `FAILED-POST-${keyframePrefix || path.basename(outPath, ".webm")}`;
    fs.copyFileSync(outPath, path.join(keyframeDir || outDir, `${failStem}.webm`));
    fs.writeFileSync(
      path.join(keyframeDir || outDir, `${failStem}.json`),
      JSON.stringify(
        {
          file: path.basename(outPath),
          preHealth,
          keyframeHealth,
          postHealth,
          decoded,
          continuity,
          continuityOk,
          contextLostCount,
          localErrors,
          blockedExternal,
        },
        null,
        2,
      ),
    );
    throw new Error(
      `[ORBIT POST-CHECK FAILED] ${path.basename(outPath)}: decoded=${decoded.videoWidth}x${decoded.videoHeight} frames=${continuity.encodedFrames} maxGap=${continuity.maxFrameGapMs}ms allKf=${allKeyframesOk} localErr=${localErrors.length}`,
    );
  }

  console.log(
    `[GATE-B v4] Recorded & verified orbit: ${path.basename(outPath)} (${decoded.videoWidth}x${decoded.videoHeight}, ${decoded.durationSec ?? "?"}s, frames=${continuity.encodedFrames}, maxGap=${continuity.maxFrameGapMs}ms, ${(fs.statSync(outPath).size / 1048576).toFixed(2)} MiB, glErr=0, solid=4/4)`,
  );

  return {
    file: `orbits/${path.basename(outPath)}`,
    bytes: fs.statSync(outPath).size,
    mimeType: recResult.mime,
    captureMethod: "canvas.captureStream(30)+MediaRecorder (warmed native WebGL drawing buffer)",
    viewport: `${width}x${height}`,
    dpr,
    physicalPixels: `${expectedPhysW}x${expectedPhysH}`,
    decodedWidth: decoded.videoWidth,
    decodedHeight: decoded.videoHeight,
    decodedDurationSec: decoded.durationSec,
    decodedLumaRange: decoded.decodedLumaRange,
    nonBlankDecodedFrame: decoded.nonBlankDecodedFrame,
    continuity,
    preHealth: {
      atlasesReady: preHealth.atlasesReady,
      glError: preHealth.glError,
      shadersOk: preHealth.shadersOk,
      solidCoverage: preHealth.solidCoverage,
    },
    keyframeHealth,
    contextLostCount,
    localErrors,
    blockedExternalCount: blockedExternal.length,
    passed,
  };
}

async function runLabV2Capture() {
  fs.mkdirSync(outDir, { recursive: true });
  const orbitDir = path.join(outDir, "orbits");
  fs.mkdirSync(orbitDir, { recursive: true });
  const browser = await launchChrome();

  const labReport = {
    meta: {
      recordedAt: new Date().toISOString(),
      gitSha: gitSha(),
      port,
    },
    srgbPixelCalibration: null,
    programCountInvariance: {},
    canopyCostBreakdown: {},
    canopyPairedSummary: {},
    obliqueSweepDistancesM: [2, 8, 25, 60, 100],
    orbitVideos: [],
    diagnostics: null,
    localErrors: [],
    blockedExternalTelemetry: [],
  };

  try {
    // A. Main 1080p DPR 1 Lab session (stills, pixel-only 20-patch check, 24h program invariance, oblique sweep, paired canopy costs)
    const ctx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(60000);
    await injectWebGLProbes(page, true);
    await setupOfflineRoutes(page, null, labReport.blockedExternalTelemetry);
    attachSeparatedErrorListeners(page, "lab-main", labReport.localErrors, labReport.blockedExternalTelemetry);

    await page.goto(`http://localhost:${port}/?ink=lab&hour=16.75&weather=0`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForSelector('[data-ink-lab-ready="1"]', { timeout: 45000 });
    await page.waitForTimeout(1200);

    // 1. Pixel-only 20-patch sRGB calibration in isolated unobstructed signs view
    await page.evaluate(() =>
      window.__inkLabSet?.({
        view: "signs",
        hour: 12.0,
        weather: 0,
        clay: false,
        shadows: true,
        isolate: true,
        hud: false,
        cameraPose: null,
        orbitSpec: null,
      }),
    );
    await page.waitForTimeout(700);
    labReport.srgbPixelCalibration = await page.evaluate(() => window.__inkLabMeasurePatches?.() || null);
    await page.screenshot({ path: path.join(outDir, "lab-06-atlas-signs.png") });
    console.log(
      `[INK-03] Pixel-only 20-patch calibration: sampled=${labReport.srgbPixelCalibration?.sampledCount}/20 maxDelta=${labReport.srgbPixelCalibration?.maxChannelDelta} passed=${labReport.srgbPixelCalibration?.passed}`,
    );

    // 2. Repeated 24h lighting cycle program-count invariance (both Shadows ON and Shadows OFF)
    for (const shadowsOn of [true, false]) {
      const label = shadowsOn ? "shadowsOn" : "shadowsOff";
      await page.evaluate((sh) =>
        window.__inkLabSet?.({
          view: "hero",
          isolate: false,
          clay: false,
          shadows: sh,
          quality: sh ? "high" : "low",
          hour: 7.5,
          weather: 0,
          hud: false,
        }),
        shadowsOn,
      );
      await page.waitForTimeout(800);
      const counts = [];
      const hours = [7.5, 12.0, 16.75, 17.92, 18.58, 0.0, 17.92, 12.0];
      const weathers = [0, 0, 0, 0, 0, 0, 3, 2];
      // Two full consecutive passes across all 6 time keys + rain + fog
      for (let cycle = 0; cycle < 2; cycle++) {
        for (let i = 0; i < hours.length; i++) {
          await page.evaluate(
            ([h, w]) => window.__inkLabSet?.({ hour: h, weather: w }),
            [hours[i], weathers[i]],
          );
          await page.waitForTimeout(450);
          const prog = await page.evaluate(() => window.__inkLabDiagnostics?.programs ?? -1);
          counts.push({ cycle: cycle + 1, hour: hours[i], weather: weathers[i], programs: prog });
        }
      }
      const unique = [...new Set(counts.map((c) => c.programs))];
      labReport.programCountInvariance[label] = {
        constant: unique.length === 1,
        uniqueCounts: unique,
        samples: counts,
      };
      console.log(`[INK-03] Program count invariance (${label}): constant=${unique.length === 1} counts=${JSON.stringify(unique)}`);
    }

    // 3. Stills across all Gate B views (1080p)
    const stills = [
      { id: "lab-01-golden-hud", state: { view: "hero", isolate: false, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: true } },
      { id: "lab-02-golden-clean", state: { view: "hero", isolate: false, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-03-clay-arch", state: { view: "arch", isolate: true, hour: 16.75, weather: 0, clay: true, shadows: true, quality: "high", hud: false } },
      { id: "lab-04-color-arch", state: { view: "arch", isolate: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-05-coupe-fender", state: { view: "fender", isolate: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-07-contours-concave", state: { view: "concave", isolate: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-08-tree-comparison", state: { view: "trees", isolate: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false, singleTreeOnly: false, showSprays: true } },
      { id: "lab-09-tree-backlight", state: { view: "treesBack", isolate: true, hour: 17.92, weather: 0, clay: false, shadows: true, quality: "high", hud: false, singleTreeOnly: false, showSprays: true } },
      { id: "lab-10-grove-50", state: { view: "grove", isolate: true, grove: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false, showSprays: true } },
      { id: "lab-11-morning-0730", state: { view: "hero", isolate: false, grove: false, hour: 7.5, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-12-midday-1200", state: { view: "hero", isolate: false, hour: 12.0, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-13-sunset-1755", state: { view: "hero", isolate: false, hour: 17.92, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-14-blue-1835", state: { view: "hero", isolate: false, hour: 18.58, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-15-midnight-0000", state: { view: "hero", isolate: false, hour: 0.0, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-16-rain-overlay", state: { view: "hero", isolate: false, hour: 17.92, weather: 3, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-17-fog-overlay", state: { view: "hero", isolate: false, hour: 12.0, weather: 2, clay: false, shadows: true, quality: "high", hud: false } },
      { id: "lab-18-low-tier-noshadow", state: { view: "hero", isolate: false, hour: 16.75, weather: 0, clay: false, shadows: false, quality: "low", hud: false } },
      { id: "lab-19-instanced-parity", state: { view: "parity", isolate: true, hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high", hud: false } },
    ];

    for (const s of stills) {
      await page.evaluate(
        (st) => window.__inkLabSet?.({ ...st, cameraPose: null, orbitSpec: null }),
        s.state,
      );
      await page.waitForTimeout(s.id === "lab-08-tree-comparison" ? 1300 : 600);
      await page.screenshot({ path: path.join(outDir, `${s.id}.png`) });
      console.log(`[GATE-B v2] Captured ${s.id}.png`);
    }

    // 4. INK-04 Oblique 2–100 m distance sweep across extruded shop fascia, masonry & curb
    for (const distM of labReport.obliqueSweepDistancesM) {
      const yaw = 0.56; // ~32 deg oblique angle
      const target = [-2.3, 4.2, -1.4];
      const pos = [
        target[0] - Math.sin(yaw) * distM,
        Math.max(2.2, 3.6 + distM * 0.08),
        target[2] + Math.cos(yaw) * distM,
      ];
      await page.evaluate(
        (pose) =>
          window.__inkLabSet?.({
            view: "arch",
            isolate: false,
            hour: 16.75,
            weather: 0,
            clay: false,
            shadows: true,
            quality: "high",
            hud: false,
            orbitSpec: null,
            cameraPose: pose,
          }),
        { pos, target },
      );
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(outDir, `oblique-${String(distM).padStart(3, "0")}m.png`) });
      console.log(`[INK-04] Captured oblique-${String(distM).padStart(3, "0")}m.png`);
    }

    // 5. INK-06 Paired interleaved GPU runs (after 8 s warm-up) to establish median & spread
    const canopyGroups = [
      {
        group: "single",
        cases: [
          { id: "single_noSpray_noShadow", view: "trees", grove: false, singleTreeOnly: true, showSprays: false, shadows: false },
          { id: "single_withSpray_noShadow", view: "trees", grove: false, singleTreeOnly: true, showSprays: true, shadows: false },
          { id: "single_withSpray_withShadow", view: "trees", grove: false, singleTreeOnly: true, showSprays: true, shadows: true },
        ],
      },
      {
        group: "grove50",
        cases: [
          { id: "grove50_noSpray_noShadow", view: "grove", grove: true, singleTreeOnly: false, showSprays: false, shadows: false },
          { id: "grove50_withSpray_noShadow", view: "grove", grove: true, singleTreeOnly: false, showSprays: true, shadows: false },
          { id: "grove50_withSpray_withShadow", view: "grove", grove: true, singleTreeOnly: false, showSprays: true, shadows: true },
        ],
      },
    ];

    // GPU warm-up on grove50 before paired repeats so clock frequencies stabilize
    await page.evaluate(() =>
      window.__inkLabSet?.({
        view: "grove",
        isolate: true,
        grove: true,
        singleTreeOnly: false,
        showSprays: true,
        shadows: true,
        quality: "high",
        clay: false,
        hour: 16.75,
        weather: 0,
        hud: false,
        cameraPose: null,
        orbitSpec: null,
      }),
    );
    console.log("[INK-06] Warming GPU 8s before 5 interleaved paired canopy repeats...");
    await page.waitForTimeout(8000);

    const canopyRepeats = 5;
    for (const grp of canopyGroups) {
      const byCase = Object.fromEntries(grp.cases.map((c) => [c.id, []]));
      for (let r = 0; r < canopyRepeats; r++) {
        // Alternate order on odd repeats (ABC / CBA) to cancel thermal drift
        const order = r % 2 === 0 ? grp.cases : [...grp.cases].reverse();
        for (const c of order) {
          await page.evaluate(
            (cfg) =>
              window.__inkLabSet?.({
                view: cfg.view,
                isolate: true,
                grove: cfg.grove,
                singleTreeOnly: cfg.singleTreeOnly,
                showSprays: cfg.showSprays,
                shadows: cfg.shadows,
                quality: "high",
                clay: false,
                hour: 16.75,
                weather: 0,
                hud: false,
                cameraPose: null,
                orbitSpec: null,
              }),
            c,
          );
          await page.waitForTimeout(650);
          const sample = await samplePerformance(page, 3000);
          const summary = buildMetricSummary(sample, null);
          byCase[c.id].push(summary);
          console.log(
            `[INK-06] ${c.id} r${r + 1}/${canopyRepeats}: p50=${summary.p50Ms}ms gpuP50=${summary.gpuP50Ms}ms calls=${sample.avgCalls} tris=${sample.avgTriangles}`,
          );
        }
      }

      for (const c of grp.cases) {
        const runs = byCase[c.id];
        labReport.canopyCostBreakdown[c.id] = {
          repeats: runs,
          frameP50: spreadSummary(runs.map((x) => x.p50Ms)),
          gpuP50: spreadSummary(runs.map((x) => x.gpuP50Ms)),
          gpuP95: spreadSummary(runs.map((x) => x.gpuP95Ms)),
          avgCalls: runs[0]?.avgCalls ?? 0,
          avgTriangles: runs[0]?.avgTriangles ?? 0,
        };
      }

      const [baseId, sprayId, shadowId] = grp.cases.map((c) => c.id);
      const sprayDeltas = [];
      const shadowDeltas = [];
      for (let r = 0; r < canopyRepeats; r++) {
        const b = byCase[baseId][r]?.gpuP50Ms;
        const sp = byCase[sprayId][r]?.gpuP50Ms;
        const sh = byCase[shadowId][r]?.gpuP50Ms;
        if (typeof b === "number" && typeof sp === "number") sprayDeltas.push(Number((sp - b).toFixed(3)));
        if (typeof sp === "number" && typeof sh === "number") shadowDeltas.push(Number((sh - sp).toFixed(3)));
      }
      labReport.canopyPairedSummary[grp.group] = {
        repeats: canopyRepeats,
        interleavedOrder: "ABC / CBA alternating after 8s GPU warm-up",
        sprayOverdrawDeltaGpuMs: spreadSummary(sprayDeltas),
        shadowProxyDeltaGpuMs: spreadSummary(shadowDeltas),
        rawSprayDeltasMs: sprayDeltas,
        rawShadowDeltasMs: shadowDeltas,
      };
      console.log(
        `[INK-06] Paired ${grp.group}: sprayDelta=${JSON.stringify(labReport.canopyPairedSummary[grp.group].sprayOverdrawDeltaGpuMs)} shadowDelta=${JSON.stringify(labReport.canopyPairedSummary[grp.group].shadowProxyDeltaGpuMs)}`,
      );
    }

    labReport.diagnostics = await page.evaluate(() => window.__inkLabDiagnostics || null);
    await ctx.close();

    // B. INK-05 & INK-06 Continuous Slow-Orbit Native 1920x1080 Motion Recordings (all 7 clips incl. DPR 1.5 shadows ON & OFF pair)
    const orbitJobs = [
      {
        file: "orbit-clay-arch-1080p-dpr1.webm",
        width: 1920,
        height: 1080,
        dpr: 1,
        initialState: { view: "arch", hour: 16.75, weather: 0, clay: true, shadows: true, quality: "high" },
        orbitSpec: { center: [0, 3.6, -2.0], radius: 13.5, elevation: 1.4, speed: 0.85, angleRad: -0.7 },
        keyframePrefix: "kf-clay-arch",
      },
      {
        file: "orbit-color-arch-1080p-dpr1.webm",
        width: 1920,
        height: 1080,
        dpr: 1,
        initialState: { view: "arch", hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high" },
        orbitSpec: { center: [0, 3.6, -2.0], radius: 13.5, elevation: 1.4, speed: 0.85, angleRad: -0.7 },
        keyframePrefix: "kf-color-arch",
      },
      {
        file: "orbit-concave-shadows-on-1080p-dpr1.webm",
        width: 1920,
        height: 1080,
        dpr: 1,
        initialState: { view: "concave", hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high" },
        orbitSpec: { center: [9.8, 2.0, 1.4], radius: 7.4, elevation: 1.0, speed: 0.9, angleRad: 0.0 },
        keyframePrefix: "kf-concave-shon-dpr1",
      },
      {
        file: "orbit-concave-shadows-off-1080p-dpr1.webm",
        width: 1920,
        height: 1080,
        dpr: 1,
        initialState: { view: "concave", hour: 16.75, weather: 0, clay: false, shadows: false, quality: "high" },
        orbitSpec: { center: [9.8, 2.0, 1.4], radius: 7.4, elevation: 1.0, speed: 0.9, angleRad: 0.0 },
        keyframePrefix: "kf-concave-shoff-dpr1",
      },
      {
        file: "orbit-concave-shadows-on-1080p-dpr15.webm",
        width: 1280,
        height: 720,
        dpr: 1.5, // Native 1920x1080 drawing buffer captured 1:1 via canvas.captureStream!
        initialState: { view: "concave", hour: 16.75, weather: 0, clay: false, shadows: true, quality: "high" },
        orbitSpec: { center: [9.8, 2.0, 1.4], radius: 7.4, elevation: 1.0, speed: 0.9, angleRad: 0.0 },
        keyframePrefix: "kf-concave-shon-dpr15",
      },
      {
        file: "orbit-concave-shadows-off-1080p-dpr15.webm",
        width: 1280,
        height: 720,
        dpr: 1.5, // Native 1920x1080 drawing buffer captured 1:1 via canvas.captureStream!
        initialState: { view: "concave", hour: 16.75, weather: 0, clay: false, shadows: false, quality: "high" },
        orbitSpec: { center: [9.8, 2.0, 1.4], radius: 7.4, elevation: 1.0, speed: 0.9, angleRad: 0.0 },
        keyframePrefix: "kf-concave-shoff-dpr15",
      },
      {
        file: "orbit-tree-backlit-1080p-dpr1.webm",
        width: 1920,
        height: 1080,
        dpr: 1,
        initialState: { view: "trees", hour: 17.92, weather: 0, clay: false, shadows: true, quality: "high", singleTreeOnly: true, showSprays: true },
        orbitSpec: { center: [21.1, 3.0, -1.0], radius: 9.8, elevation: 1.0, speed: 0.9, angleRad: 0.0 },
        keyframePrefix: "kf-tree-backlit",
      },
    ];

    for (const job of orbitJobs) {
      const targetFile = path.join(orbitDir, job.file);
      const orbitMeta = await recordOrbitVideo(browser, port, targetFile, {
        ...job,
        durationMs: 7200,
        keyframeDir: orbitDir,
      });
      labReport.orbitVideos.push(orbitMeta);
    }
  } finally {
    await browser.close();
  }

  const metricsFile = `${path.basename(outDir)}-metrics.json`;
  fs.writeFileSync(
    path.join(outDir, metricsFile),
    JSON.stringify(labReport, null, 2),
  );
  console.log(
    `[GATE-B v3] Saved complete report to ${outDir}/${metricsFile} (localErrors=${labReport.localErrors.length}, blockedExternal=${labReport.blockedExternalTelemetry.length})`,
  );
}

(async () => {
  if (hasFlag("--offline")) {
    runOfflineChecks();
  } else if (hasFlag("--control")) {
    await runControlProtocol();
  } else if (hasFlag("--control-routes")) {
    await runControlRoutesProtocol();
  } else if (hasFlag("--isolation")) {
    await runIsolationVerification();
  } else if (hasFlag("--lab")) {
    await runLabV2Capture();
  } else {
    console.log("Specify --offline, --control, --control-routes, --isolation, or --lab");
  }
})().catch((err) => {
  console.error("[INK-HARNESS] Fatal:", err);
  process.exitCode = 1;
});
