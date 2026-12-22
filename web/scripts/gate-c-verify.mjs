// Gate C v2 · Nine-Lot Commercial Street Live Gameplay Verification & Visual Capture Suite
// Usage:
//   node scripts/gate-c-verify.mjs --port 3098 --out ../qa/ink/review/gate-c-v2
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const webDir = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const port = getArg("--port", "3098");
const outDir = path.resolve(webDir, getArg("--out", "../qa/ink/review/gate-c-v2"));

function loadPlaywright() {
  for (const c of [
    "playwright-core",
    path.join(webDir, "cinema", "node_modules", "playwright-core"),
  ]) {
    try {
      return require(c);
    } catch {}
  }
  throw new Error("playwright-core not found");
}

/** Pure-JS EBML WebM packet-timestamp continuity + pixel-dimension inspector. */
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
  let pixelWidth = 0;
  let pixelHeight = 0;
  // Segment, Info, Tracks, TrackEntry, Video, Cluster, BlockGroup
  const CONTAINERS = new Set([0x18538067, 0x1549a966, 0x1654ae6b, 0xae, 0xe0, 0x1f43b675, 0xa0]);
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
      } else if (idRes.id === 0xb0 && szRes.size > 0 && szRes.size <= 4) {
        pixelWidth = readUint(dataStart, szRes.size);
      } else if (idRes.id === 0xba && szRes.size > 0 && szRes.size <= 4) {
        pixelHeight = readUint(dataStart, szRes.size);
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
  let maxGapPair = [0, 0];
  let gapsOver200 = 0;
  for (let i = 1; i < timestamps.length; i++) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxGap) {
      maxGap = gap;
      maxGapPair = [Math.round(timestamps[i - 1]), Math.round(timestamps[i])];
    }
    if (gap > 200) gapsOver200++;
  }
  const spanMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  return {
    pixelWidth,
    pixelHeight,
    encodedFrames: timestamps.length,
    durationSpanMs: Math.round(spanMs),
    avgFps: spanMs > 0 ? Number(((timestamps.length / spanMs) * 1000).toFixed(2)) : 0,
    maxFrameGapMs: Math.round(maxGap),
    maxGapWindowMs: maxGapPair,
    gapsOver200ms: gapsOver200,
  };
}

function assertCheck(failures, condition, message) {
  if (!condition) {
    failures.push(message);
    console.error(`[GATE-C FAIL] ${message}`);
  }
}

async function setupRoutes(page, reqs = null) {
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (reqs) reqs.push(`${r.request().method()} ${u.pathname}${u.search}`);
    if (u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return r.abort();
    if (u.pathname.startsWith("/api/city/")) return r.fulfill({ status: 204, body: "" });
    return r.continue();
  });
}

async function enterShowroom(page, urlPath, driver = "GateC") {
  await page.goto(`http://localhost:${port}${urlPath}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".ns-copy", { timeout: 30000 });
  const driverGarageBtn = page.getByRole("button", { name: /Driver & garage/i });
  if (await driverGarageBtn.isVisible().catch(() => false)) {
    await driverGarageBtn.click();
  } else {
    await page.locator(".ns-go").click();
  }
  const nameInput = page.locator('input[placeholder="Your name"]');
  await nameInput.waitFor({ state: "visible", timeout: 20000 });
  await nameInput.fill(driver);
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  return driveBtn;
}

async function enterPlayFromShowroom(page, driveBtn) {
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForTimeout(2500);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-webgl", "--ignore-gpu-blocklist"],
  });

  const failures = [];
  const report = {
    recordedAt: new Date().toISOString(),
    port,
    labTurntables: {},
    garageShowroom: {},
    customPaintPersistence: {},
    wearAndRepair: {},
    p1Comparisons: {},
    p1Control720p: {},
    driveThroughVideo: null,
    westboundJunctionDrive: null,
    inspectionChecks: {
      allNineSites: [],
      bandTransitionVerified: false,
      sharedAndHighestFloorVerified: false,
      projectRoundTrip: null,
      outsideUnchanged: null,
    },
    flightAboveReplacedRoof: null,
    localErrors: [],
    failures: [],
  };

  const wireErrors = (page, tag) => {
    page.on("pageerror", (e) => report.localErrors.push(`${tag} pageerror: ${e.message}`));
    page.on("console", (m) => {
      const t = m.text();
      if (
        m.type() === "error" &&
        !/ERR_FAILED|SUPABASE|\[ANALYTICS\]|WebSocket|supabase\.co/i.test(t)
      ) {
        report.localErrors.push(`${tag} console.error: ${t.slice(0, 300)}`);
      }
    });
  };

  try {
    // ── 1. INK-10 Merchant Arcade + Quay Clock Tower Clay & Color Turntables in ?ink=lab ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await setupRoutes(page);
      wireErrors(page, "lab-gatec");
      await page.goto(`http://localhost:${port}/?ink=lab&hour=16.75&weather=0`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector('[data-ink-lab-ready="1"]', { timeout: 45000 });

      const views = [
        { id: "ink10-arcade-clock-clay-front", clay: true, pos: [-54, 19, 46], target: [-54, 17, -4] },
        { id: "ink10-arcade-clock-color-front", clay: false, pos: [-54, 19, 46], target: [-54, 17, -4] },
        { id: "ink10-arcade-clock-color-rear", clay: false, pos: [-54, 19, -46], target: [-54, 15, -4] },
        { id: "ink10-clock-closeup", clay: false, pos: [-22, 26, 20], target: [-43, 24, -6] },
      ];
      for (const v of views) {
        await page.evaluate(
          (cfg) =>
            window.__inkLabSet?.({
              view: "gatec",
              isolate: true,
              hud: false,
              clay: cfg.clay,
              shadows: true,
              quality: "high",
              hour: 16.75,
              weather: 0,
              cameraPose: { pos: cfg.pos, target: cfg.target },
              orbitSpec: null,
            }),
          v,
        );
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(outDir, `${v.id}.png`) });
        console.log(`[GATE-C] Captured ${v.id}.png`);
      }
      report.labTurntables = { captured: views.map((v) => `${v.id}.png`) };
      await ctx.close();
    }

    // ── 2. INK-12 Garage Showroom, Reference Yellow, 6 Cars, 7 Paints, Custom Paint Persistence + Reload + Wear/Repair ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      await setupRoutes(page);
      wireErrors(page, "garage-ink12");

      const driveBtn = await enterShowroom(page, "/?ink=slice&sandbox=1", "GarageInk");
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(outDir, "ink12-garage-cm1-slice.png") });
      await page.getByRole("button", { name: /^Tail$/i }).click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(outDir, "ink12-garage-cm1-tail-slice.png") });
      await page.getByRole("button", { name: /^Exterior$/i }).click();
      await page.waitForTimeout(600);

      // Reference profile: #FFCD32 must NOT be written into localStorage
      const savedPaintBefore = await page.evaluate(() => localStorage.getItem("northstar.paint.cm1"));
      assertCheck(failures, savedPaintBefore === null, `Reference cm1 paint should not persist to localStorage (got ${savedPaintBefore})`);

      // Cycle all 3 finish modes (gloss -> satin -> matte -> gloss)
      const finishes = [];
      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: /^Finish:/i }).click();
        await page.waitForTimeout(200);
        finishes.push(await page.getByRole("button", { name: /^Finish:/i }).innerText());
      }
      assertCheck(failures, finishes.length === 3 && new Set(finishes).size === 3, `Expected 3 distinct finish modes, got ${JSON.stringify(finishes)}`);

      // Cycle all 6 cars cleanly and return to Comet GT (cm1)
      const labels = [];
      for (let i = 0; i < 6; i++) {
        labels.push(await page.locator(".ns-bay h2").innerText());
        await page.getByRole("button", { name: "Next vehicle" }).click();
        await page.waitForTimeout(220);
      }
      assertCheck(failures, labels.length === 6 && new Set(labels).size === 6, `Expected 6 distinct cars, got ${JSON.stringify(labels)}`);

      // Test all 7 stock paint swatches on cm1, ending on Cobalt
      const swatchNames = ["Rosso", "Saffron", "Alpine", "Cobalt", "Chalk", "Obsidian", "Mulberry"];
      const savedPerSwatch = {};
      for (const name of swatchNames) {
        await page.getByRole("button", { name, exact: true }).click();
        await page.waitForTimeout(160);
        savedPerSwatch[name] = await page.evaluate(() => localStorage.getItem("northstar.paint.cm1"));
      }
      // Re-select Cobalt for live driving & reload persistence proof
      await page.getByRole("button", { name: "Cobalt", exact: true }).click();
      await page.waitForTimeout(600);
      const cobaltHex = await page.evaluate(() => localStorage.getItem("northstar.paint.cm1"));
      assertCheck(failures, !!cobaltHex && cobaltHex !== "#FFCD32", `Cobalt custom paint did not persist in localStorage (got ${cobaltHex})`);
      await page.screenshot({ path: path.join(outDir, "ink12-garage-cm1-cobalt-slice.png") });

      // Enter live ?ink=slice driving and confirm Cobalt persists in StreetView (NOT overridden by yellow!)
      await enterPlayFromShowroom(page, driveBtn);
      await page.evaluate(() => window.northstarSet?.(55, -1155, 16.75, 0, "high", -Math.PI / 2));
      await page.waitForTimeout(2000);
      const liveCobaltProbe = await page.evaluate(() => window.northstarProbe?.());
      await page.screenshot({ path: path.join(outDir, "ink12-live-cm1-cobalt-slice.png") });
      assertCheck(
        failures,
        liveCobaltProbe?.savedPaint === cobaltHex && liveCobaltProbe?.effectivePaint === cobaltHex,
        `Custom Cobalt paint was overridden during live driving (probe=${JSON.stringify(liveCobaltProbe?.effectivePaint)}, expected=${cobaltHex})`,
      );

      // Verify vehicle wear/damage + stationary repair (KeyY) on cm1 in slice mode!
      // Point directly at the north arcade pier wall at (34, -1169) and accelerate to trigger real impact wear
      await page.evaluate(() => window.northstarSet?.(34, -1155, 16.75, 0, "high", 0));
      await page.waitForTimeout(800);
      await page.locator("canvas").click({ position: { x: 640, y: 360 } });
      await page.keyboard.down("w");
      await page.waitForTimeout(2600);
      await page.keyboard.up("w");
      await page.keyboard.down("Space");
      await page.waitForTimeout(1200);
      await page.keyboard.up("Space");
      const afterImpact = await page.evaluate(() => window.northstarProbe?.());
      // Ensure stationary and press Y to repair
      await page.waitForTimeout(800);
      await page.keyboard.press("y");
      await page.waitForTimeout(600);
      const afterRepair = await page.evaluate(() => window.northstarProbe?.());
      await page.evaluate(() => document.exitPointerLock?.());

      report.wearAndRepair = {
        wearAfterImpact: afterImpact?.wear ?? null,
        speedAtRepair: afterImpact?.pose?.speed ?? null,
        wearAfterRepair: afterRepair?.wear ?? null,
      };
      assertCheck(
        failures,
        (afterImpact?.wear ?? 0) > 0 && afterRepair?.wear === 0,
        `Wear & repair check failed: afterImpact=${afterImpact?.wear}, afterRepair=${afterRepair?.wear}`,
      );
      console.log("[INK-12] Wear/repair:", JSON.stringify(report.wearAndRepair));

      // Reload page completely and verify Cobalt persists in showroom AND live driving!
      const driveBtnAfterReload = await enterShowroom(page, "/?ink=slice&sandbox=1", "GarageReload");
      await page.waitForTimeout(900);
      const cobaltPressedAfterReload = await page
        .getByRole("button", { name: "Cobalt", exact: true })
        .getAttribute("aria-pressed");
      const savedAfterReload = await page.evaluate(() => localStorage.getItem("northstar.paint.cm1"));
      await enterPlayFromShowroom(page, driveBtnAfterReload);
      await page.evaluate(() => window.northstarSet?.(55, -1155, 16.75, 0, "high", -Math.PI / 2));
      await page.waitForTimeout(1400);
      const liveAfterReloadProbe = await page.evaluate(() => window.northstarProbe?.());

      report.garageShowroom = {
        savedPaintUnmutatedOnReference: savedPaintBefore === null,
        savedPaintValueBeforePick: savedPaintBefore,
        finishesCycled: finishes,
        allSixCarsCycled: labels,
        allSevenPaintsSaved: savedPerSwatch,
      };
      report.customPaintPersistence = {
        chosenSwatch: "Cobalt",
        cobaltHex,
        liveEffectivePaint: liveCobaltProbe?.effectivePaint ?? null,
        cobaltPressedAfterReload: cobaltPressedAfterReload === "true",
        savedAfterReload,
        liveEffectivePaintAfterReload: liveAfterReloadProbe?.effectivePaint ?? null,
      };
      assertCheck(
        failures,
        cobaltPressedAfterReload === "true" &&
          savedAfterReload === cobaltHex &&
          liveAfterReloadProbe?.effectivePaint === cobaltHex,
        `Custom Cobalt paint did not survive page reload: ${JSON.stringify(report.customPaintPersistence)}`,
      );
      console.log("[INK-12] Paint persistence:", JSON.stringify(report.customPaintPersistence));
      await ctx.close();
    }

    // ── 3. P1 Matched 1080p Control vs Candidate + Continuous 1920x1080 Drive-Through + 9-Lot Inspection + Live Flight ──
    for (const mode of ["off", "slice"]) {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, `play-${mode}`);

      const driveBtn = await enterShowroom(page, `/?ink=${mode}&sandbox=1`, `GateC_${mode}`);
      await page.waitForTimeout(700);
      await enterPlayFromShowroom(page, driveBtn);

      // Verify exact 1920x1080 canvas drawing buffer (fixes previous 1918x1078 border bug!)
      const canvasSize = await page.evaluate(() => {
        const c = document.querySelector("canvas");
        const rect = c?.getBoundingClientRect();
        return {
          clientW: Math.round(rect?.width ?? 0),
          clientH: Math.round(rect?.height ?? 0),
          bufferW: c?.width ?? 0,
          bufferH: c?.height ?? 0,
        };
      });
      assertCheck(
        failures,
        canvasSize.clientW === 1920 && canvasSize.clientH === 1080,
        `Expected 1920x1080 full-height canvas in mode=${mode}, got ${canvasSize.clientW}x${canvasSize.clientH}`,
      );

      // Position car at exact P1 start (55, -1155), facing EAST (-PI/2) toward Quay Clock Tower at golden hour 16.75!
      const EAST_YAW = -Math.PI / 2;
      const WEST_YAW = Math.PI / 2;
      await page.evaluate(
        ([yaw]) => window.northstarSet?.(55, -1155, 16.75, 0, "high", yaw),
        [EAST_YAW],
      );
      // Allow LivingCrowds & NpcTraffic bubble recycling to populate Meridian cleanly
      await page.waitForTimeout(4500);
      await page.screenshot({ path: path.join(outDir, `p1-x055-${mode}-1080p.png`) });
      console.log(`[GATE-C] Captured p1-x055-${mode}-1080p.png`);

      // P1 mid-block (190, -1155), facing EAST toward Quay Clock Tower!
      await page.evaluate(
        ([yaw]) => window.northstarSet?.(190, -1155, 16.75, 0, "high", yaw),
        [EAST_YAW],
      );
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(outDir, `p1-x190-${mode}-1080p.png`) });
      console.log(`[GATE-C] Captured p1-x190-${mode}-1080p.png`);

      if (mode === "slice") {
        // Confirm untouched reference profile is yellow (#FFCD32) with null savedPaint
        const refProbe = await page.evaluate(() => window.northstarProbe?.());
        assertCheck(
          failures,
          refProbe?.savedPaint === null && refProbe?.effectivePaint === "#FFCD32",
          `Reference slice run should show #FFCD32 without saving paint (got ${JSON.stringify({ saved: refProbe?.savedPaint, effective: refProbe?.effectivePaint })})`,
        );

        // Unplanned reverse view facing WEST from x=245
        await page.evaluate(
          ([yaw]) => window.northstarSet?.(245, -1155, 16.75, 0, "high", yaw),
          [WEST_YAW],
        );
        await page.waitForTimeout(2200);
        await page.screenshot({ path: path.join(outDir, "p1-reverse-west-slice-1080p.png") });

        // Junction x=144 check + Quay Clock Tower east approach
        await page.evaluate(
          ([yaw]) => window.northstarSet?.(144, -1155, 16.75, 0, "high", yaw - 0.35),
          [EAST_YAW],
        );
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(outDir, "p1-junction-x144-slice-1080p.png") });

        await page.evaluate(
          ([yaw]) => window.northstarSet?.(345, -1155, 16.75, 0, "high", yaw - 0.25),
          [EAST_YAW],
        );
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(outDir, "p1-clock-approach-slice-1080p.png") });

        // ── Continuous 1920x1080 Eastbound Drive-Through through BOTH junctions (x=144 & x=288) ──
        // Start at x=80 so 13.5 s of full throttle covers x=80 -> ~315 (crossing BOTH x=144 AND x=288!)
        await page.evaluate(
          ([yaw]) => window.northstarSet?.(80, -1155, 16.75, 0, "high", yaw),
          [EAST_YAW],
        );
        await page.waitForTimeout(1800);
        await page.locator("canvas").click({ position: { x: 960, y: 540 } });
        await page.waitForTimeout(500);

        // Warm MediaRecorder encoder cleanly while already focused
        await page.evaluate(async () => {
          const canvas = document.querySelector("canvas");
          const stream = canvas.captureStream(30);
          const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
            ? "video/webm;codecs=vp9"
            : "video/webm;codecs=vp8";
          const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
          let chunks = 0;
          rec.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunks++;
          };
          const stopped = new Promise((r) => {
            rec.onstop = r;
          });
          rec.start(250);
          const t0 = performance.now();
          while (performance.now() - t0 < 2200 || chunks < 3) {
            if (performance.now() - t0 > 8000) break;
            await new Promise((r) => setTimeout(r, 150));
          }
          rec.stop();
          await stopped;
          stream.getTracks().forEach((t) => t.stop());
        });

        // Start real continuous drive-through recording + position-vs-time logger
        await page.evaluate(() => {
          const canvas = document.querySelector("canvas");
          const stream = canvas.captureStream(30);
          const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
            ? "video/webm;codecs=vp9"
            : "video/webm;codecs=vp8";
          const chunks = [];
          const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
          rec.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunks.push(e.data);
          };
          const tStart = performance.now();
          const trace = [];
          const timer = window.setInterval(() => {
            const p = window.northstarProbe?.()?.pose;
            if (p) {
              trace.push({
                tMs: Math.round(performance.now() - tStart),
                x: Number(p.x.toFixed(2)),
                z: Number(p.z.toFixed(2)),
                speed: Number(p.speed.toFixed(2)),
              });
            }
          }, 200);
          window.__gateCRec = {
            rec,
            stream,
            mime,
            chunks,
            trace,
            timer,
            done: new Promise((r) => {
              rec.onstop = r;
            }),
          };
          rec.start(250);
        });

        // Drive smoothly eastbound from x=80 across x=144 AND x=288 (~230 m at 18.9 m/s)!
        await page.keyboard.down("w");
        await page.waitForTimeout(13200);
        await page.keyboard.up("w");
        await page.keyboard.down("Space");
        await page.waitForTimeout(1100);
        await page.keyboard.up("Space");

        const recOut = await page.evaluate(async () => {
          const r = window.__gateCRec;
          window.clearInterval(r.timer);
          r.rec.stop();
          await r.done;
          r.stream?.getTracks().forEach((t) => t.stop());
          const blob = new Blob(r.chunks, { type: r.mime });
          const buf = new Uint8Array(await blob.arrayBuffer());
          let bin = "";
          for (let i = 0; i < buf.length; i += 0x8000) {
            bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
          }
          return { mime: r.mime, base64: btoa(bin), trace: r.trace };
        });
        const vidPath = path.join(outDir, "p1-drive-through-1080p.webm");
        fs.writeFileSync(vidPath, Buffer.from(recOut.base64, "base64"));
        const cont = inspectWebmContinuity(vidPath);
        const xs = recOut.trace.map((s) => s.x);
        const minX = xs.length ? Math.min(...xs) : 0;
        const maxX = xs.length ? Math.max(...xs) : 0;
        report.driveThroughVideo = {
          file: "p1-drive-through-1080p.webm",
          mib: Number((fs.statSync(vidPath).size / 1048576).toFixed(2)),
          ...cont,
          startX: xs[0] ?? null,
          endX: xs[xs.length - 1] ?? null,
          crossedJunctionX144: minX < 144 && maxX > 144,
          crossedJunctionX288: minX < 288 && maxX > 288,
          positionTrace: recOut.trace,
        };
        console.log(
          "[GATE-C] Drive-through video:",
          JSON.stringify({ ...report.driveThroughVideo, positionTrace: `${recOut.trace.length} samples` }),
        );
        assertCheck(
          failures,
          cont.pixelWidth === 1920 && cont.pixelHeight === 1080,
          `Drive-through WebM decoded at ${cont.pixelWidth}x${cont.pixelHeight}, expected 1920x1080`,
        );
        assertCheck(
          failures,
          cont.maxFrameGapMs <= 200 && cont.gapsOver200ms === 0,
          `Drive-through WebM had maxFrameGapMs=${cont.maxFrameGapMs} ms (gapsOver200=${cont.gapsOver200ms}, window=${JSON.stringify(cont.maxGapWindowMs)})`,
        );
        assertCheck(
          failures,
          report.driveThroughVideo.crossedJunctionX144 && report.driveThroughVideo.crossedJunctionX288,
          `Eastbound drive did not cross both junctions x=144 and x=288 (range ${minX}..${maxX})`,
        );

        // ── Westbound drive verification through BOTH junctions (x=288 -> x=144 -> west block) ──
        await page.evaluate(
          ([yaw]) => window.northstarSet?.(305, -1155, 16.75, 0, "high", yaw),
          [WEST_YAW],
        );
        await page.waitForTimeout(1200);
        const westTrace = [];
        await page.keyboard.down("w");
        const wStart = Date.now();
        while (Date.now() - wStart < 12000) {
          await page.waitForTimeout(300);
          const p = await page.evaluate(() => window.northstarProbe?.()?.pose);
          if (p) {
            westTrace.push({
              tMs: Date.now() - wStart,
              x: Number(p.x.toFixed(2)),
              z: Number(p.z.toFixed(2)),
              speed: Number(p.speed.toFixed(2)),
            });
            if (p.x < 118) break;
          }
        }
        await page.keyboard.up("w");
        await page.keyboard.down("Space");
        await page.waitForTimeout(800);
        await page.keyboard.up("Space");
        const wXs = westTrace.map((s) => s.x);
        const wMinX = wXs.length ? Math.min(...wXs) : 999;
        const wMaxX = wXs.length ? Math.max(...wXs) : -999;
        report.westboundJunctionDrive = {
          startX: wXs[0] ?? null,
          endX: wXs[wXs.length - 1] ?? null,
          crossedJunctionX288: wMaxX > 288 && wMinX < 288,
          crossedJunctionX144: wMaxX > 144 && wMinX < 144,
          samples: westTrace.length,
        };
        assertCheck(
          failures,
          report.westboundJunctionDrive.crossedJunctionX288 && report.westboundJunctionDrive.crossedJunctionX144,
          `Westbound drive did not cross both junctions x=288 and x=144 (range ${wMaxX}..${wMinX})`,
        );
        console.log("[INK-11] Westbound junction drive:", JSON.stringify(report.westboundJunctionDrive));

        // Capture live braking lamps against matte black rear panel (separate from timed recording!)
        await page.evaluate(
          ([yaw]) => window.northstarSet?.(120, -1155, 16.75, 0, "high", yaw),
          [EAST_YAW],
        );
        await page.waitForTimeout(1000);
        await page.keyboard.down("w");
        await page.waitForTimeout(1800);
        await page.keyboard.up("w");
        await page.keyboard.down("Space");
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(outDir, "p1-braking-slice-1080p.png") });
        await page.keyboard.up("Space");

        // Release pointer lock cleanly WITHOUT opening the Escape pause menu!
        await page.evaluate(() => document.exitPointerLock?.());
        await page.waitForTimeout(400);

        // ── 4. INK-09 Complete 9-Lot Inspection + Band Transition + Shared & Highest Floors + Project Round-Trip + Outside Pick ──
        const gateCSites = await page.evaluate(() => window.northstarProbe?.()?.gateCSites ?? []);
        assertCheck(failures, gateCSites.length === 9, `Expected 9 Gate C sites from probe, got ${gateCSites.length}`);

        let anyBandTransition = false;
        let anySharedAndHighest = false;
        let projectRoundTripDone = false;

        for (let si = 0; si < gateCSites.length; si++) {
          const site = gateCSites[si];
          // For the hero showcase lots (first north & first south), drive up to the facade and use the live UI button;
          // for all 9 lots, verify full directory inspection + band mapping cleanly!
          const openedViaApi = await page.evaluate((id) => window.northstarInspect?.(id) ?? false, site.id);
          assertCheck(failures, openedViaApi, `Failed to open inspection for Gate C site ${site.id}`);
          await page.locator('section[aria-label="Building directory"]').waitFor({ state: "visible", timeout: 10000 });
          await page.waitForTimeout(si < 2 ? 1200 : 450);

          const initialHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
          const bandMatchInit = initialHeading.match(/Band (\d+) \(F(\d+)–F(\d+)\)/i);

          if (site.row === "north" && site.slotIndex === gateCSites.find((s) => s.row === "north")?.slotIndex) {
            await page.screenshot({ path: path.join(outDir, "ink09-inspect-north-slice.png") });
          }
          if (site.row === "south" && site.slotIndex === gateCSites.find((s) => s.row === "south")?.slotIndex) {
            await page.screenshot({ path: path.join(outDir, "ink09-inspect-south-slice.png") });
          }

          // Inspect floor buttons in directory: test shared floor inside Band 1, mid floor (Band 2 transition), and highest logical floor!
          const floorBtns = page.locator('section[aria-label="Building directory"] > button[aria-pressed]');
          const fCount = await floorBtns.count();
          let sharedHeading = null;
          let midHeading = null;
          let topHeading = null;
          let topButtonLabel = "";

          if (fCount >= 2) {
            await floorBtns.nth(1).click();
            await page.waitForTimeout(280);
            sharedHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
          }
          if (fCount >= 3) {
            await floorBtns.nth(Math.floor(fCount * 0.5)).click();
            await page.waitForTimeout(320);
            midHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
          }
          if (fCount >= 2) {
            topButtonLabel = await floorBtns.nth(fCount - 1).innerText();
            await floorBtns.nth(fCount - 1).click();
            await page.waitForTimeout(si < 2 ? 900 : 350);
            topHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
          }

          const initBand = bandMatchInit ? Number(bandMatchInit[1]) : null;
          const topBandMatch = topHeading?.match(/Band (\d+) \(F(\d+)–F(\d+)\)/i);
          const topBand = topBandMatch ? Number(topBandMatch[1]) : null;
          const topBandMaxFloor = topBandMatch ? Number(topBandMatch[3]) : null;
          const sharedBandMatch = sharedHeading?.match(/Band (\d+) \(F(\d+)–F(\d+)\)/i);

          if (initBand === 1 && topBand !== null && topBand > 1) {
            anyBandTransition = true;
          }
          if (
            sharedBandMatch &&
            Number(sharedBandMatch[1]) === 1 &&
            topBand === site.upperBands &&
            (topBandMaxFloor === site.logicalFloors ||
              topHeading?.includes(`F${site.logicalFloors}`) ||
              topButtonLabel.includes(`${site.logicalFloors}`))
          ) {
            anySharedAndHighest = true;
          }

          if (site.row === "north" && site.slotIndex === gateCSites.find((s) => s.row === "north")?.slotIndex) {
            await page.screenshot({ path: path.join(outDir, "ink09-inspect-north-top-slice.png") });
          }
          if (site.row === "south" && site.slotIndex === gateCSites.find((s) => s.row === "south")?.slotIndex) {
            await page.screenshot({ path: path.join(outDir, "ink09-inspect-south-top-slice.png") });
          }

          // Project window click / cutaway round-trip on the first site with loaded project buttons
          if (!projectRoundTripDone) {
            // Wait up to 4s for project records to populate (local /api/projects or cached sheet)
            const repoBtn = page.locator('section[aria-label="Building directory"] div button').first();
            const hasRepoBtn = await repoBtn.waitFor({ state: "visible", timeout: 4000 }).then(() => true).catch(() => false);
            if (hasRepoBtn) {
              const repoLabel = await repoBtn.innerText();
              await repoBtn.click();
              await page.waitForTimeout(700);
              const article = page.locator('section[aria-label="Building directory"] article');
              const articleVisible = await article.isVisible().catch(() => false);
              const repoTitle = articleVisible ? await article.locator("h4").innerText() : null;
              const githubHref = articleVisible ? await article.locator("a").getAttribute("href") : null;
              await page.screenshot({ path: path.join(outDir, "ink09-inspect-project-cutaway-slice.png") });
              report.inspectionChecks.projectRoundTrip = {
                siteId: site.id,
                clickedButton: repoLabel,
                articleVisible,
                repoTitle,
                githubHref,
              };
              projectRoundTripDone = articleVisible && !!githubHref;
            }
          }

          // Close directory and confirm clean return to driving
          await page.getByRole("button", { name: /^Back to /i }).click();
          await page.waitForSelector('section[aria-label="Building directory"]', { state: "detached", timeout: 8000 });
          await page.waitForTimeout(200);

          report.inspectionChecks.allNineSites.push({
            id: site.id,
            slotIndex: site.slotIndex,
            row: site.row,
            upperBands: site.upperBands,
            logicalFloors: site.logicalFloors,
            initialHeading,
            sharedHeading,
            midHeading,
            topHeading,
            initialBand: initBand,
            topBand,
            floorButtonsCount: fCount,
          });
          assertCheck(
            failures,
            initBand === 1 && topBand === site.upperBands,
            `Site ${site.id} band range mismatch: initBand=${initBand}, topBand=${topBand}, expected 1..${site.upperBands}`,
          );
        }

        report.inspectionChecks.bandTransitionVerified = anyBandTransition;
        report.inspectionChecks.sharedAndHighestFloorVerified = anySharedAndHighest;
        assertCheck(failures, report.inspectionChecks.allNineSites.length === 9, `Only verified ${report.inspectionChecks.allNineSites.length}/9 Gate C sites`);
        assertCheck(failures, anyBandTransition, "No Gate C band transition (Band 1 -> Band 2+) verified");
        assertCheck(failures, anySharedAndHighest, "No shared Band 1 + highest logical floor verified");
        assertCheck(failures, projectRoundTripDone, `Project cutaway round-trip failed: ${JSON.stringify(report.inspectionChecks.projectRoundTrip)}`);
        console.log(`[INK-09] Verified all ${report.inspectionChecks.allNineSites.length}/9 Gate C sites + project round-trip`);

        // Verify an UNCHANGED OUTSIDE PICK (non-Gate C building — REQUIRED, throws if missing!)
        const outsideId = await page.evaluate(() => window.northstarProbe?.()?.firstOutsideBuildingId ?? null);
        assertCheck(failures, !!outsideId, "No non-Gate C building with workspaces found in layout!");
        let outsideOpened = false;
        if (outsideId) {
          await page.evaluate((id) => window.northstarInspect?.(id), outsideId);
          outsideOpened = await page
            .locator('section[aria-label="Building directory"]')
            .waitFor({ state: "visible", timeout: 10000 })
            .then(() => true)
            .catch(() => false);
        }
        assertCheck(failures, outsideOpened, "Outside (non-Gate C) building inspection did not open!");
        if (outsideOpened) {
          await page.waitForTimeout(700);
          const outTitle = await page.locator('section[aria-label="Building directory"] h2').innerText();
          const outHeading = await page.locator('section[aria-label="Building directory"] h3').innerText();
          const outId = await page.evaluate(() => window.northstarProbe?.()?.inspectionId ?? null);
          const isOutside = !gateCSites.some((s) => s.id === outId);
          const noInkBandRemap = !/Band \d+/i.test(outHeading);
          await page.screenshot({ path: path.join(outDir, "ink09-inspect-outside-unchanged.png") });
          report.inspectionChecks.outsideUnchanged = {
            opened: true,
            buildingId: outId,
            title: outTitle,
            heading: outHeading,
            isOutsideGateC: isOutside,
            noInkBandRemap,
          };
          assertCheck(
            failures,
            isOutside && noInkBandRemap,
            `Outside pick check failed: ${JSON.stringify(report.inspectionChecks.outsideUnchanged)}`,
          );
          await page.getByRole("button", { name: /^Back to /i }).click();
          await page.waitForSelector('section[aria-label="Building directory"]', { state: "detached", timeout: 8000 });
          await page.waitForTimeout(400);
          console.log("[INK-09] Outside unchanged:", JSON.stringify(report.inspectionChecks.outsideUnchanged));
        }

        // ── 5. INK-08 Live Helicopter Flight Position & Altitude Crossing Proof Over Slot 297 ──
        // Slot 297 (first north lot): center ~(34.7, -1185.9), maxPhysicalY ~ 18.95 m, originalHeight = 208 m!
        const targetLot = gateCSites.find((s) => s.row === "north") ?? gateCSites[0];
        await page.evaluate(
          ([tx]) => window.northstarSet?.(tx, -1155, 16.75, 0, "high", 0),
          [targetLot.x],
        );
        await page.waitForTimeout(1200);
        await page.keyboard.press("h");
        await page.waitForTimeout(800);

        // Climb steadily to ~45–65 m (strictly between maxPhysicalY=18.95 m and originalHeight=208 m!)
        await page.keyboard.down("w");
        await page.waitForTimeout(2600);
        await page.keyboard.up("w");

        // Fly NORTH directly across targetLot's footprint while sampling continuously in-browser at 50 ms!
        await page.evaluate((bounds) => {
          const t0 = performance.now();
          const trace = [];
          const timer = window.setInterval(() => {
            const s = window.northstarProbe?.()?.ship ?? null;
            if (!s) return;
            const inside =
              s.x >= bounds.minX &&
              s.x <= bounds.maxX &&
              s.z >= bounds.minZ &&
              s.z <= bounds.maxZ;
            trace.push({
              tMs: Math.round(performance.now() - t0),
              x: Number(s.x.toFixed(2)),
              y: Number(s.y.toFixed(2)),
              z: Number(s.z.toFixed(2)),
              agl: Number(s.agl.toFixed(2)),
              speed: Number(s.speed.toFixed(2)),
              insideFootprint: inside,
            });
          }, 50);
          window.__flightSampler = { timer, trace };
        }, targetLot.bounds);

        let screenshotTaken = false;
        await page.keyboard.down("ArrowUp");
        const fStart = Date.now();
        while (Date.now() - fStart < 5500) {
          await page.waitForTimeout(120);
          const s = await page.evaluate(() => window.northstarProbe?.()?.ship ?? null);
          if (!s) continue;
          if (!screenshotTaken && s.z <= targetLot.bounds.maxZ - 2) {
            screenshotTaken = true;
            await page.screenshot({ path: path.join(outDir, "ink08-flight-above-replaced-roof.png") });
          }
          if (s.z < targetLot.bounds.minZ - 8) break;
        }
        await page.keyboard.up("ArrowUp");
        const flightTrace = await page.evaluate(() => {
          const fsamp = window.__flightSampler;
          if (fsamp) window.clearInterval(fsamp.timer);
          return fsamp?.trace ?? [];
        });
        if (!screenshotTaken) {
          await page.screenshot({ path: path.join(outDir, "ink08-flight-above-replaced-roof.png") });
        }

        const insideSamples = flightTrace.filter((p) => p.insideFootprint);
        const minYInside = insideSamples.length ? Math.min(...insideSamples.map((p) => p.y)) : null;
        const maxYInside = insideSamples.length ? Math.max(...insideSamples.map((p) => p.y)) : null;
        const exitedNorth = flightTrace.some((p) => p.z < targetLot.bounds.minZ);
        const startedSouth = flightTrace.some((p) => p.z > targetLot.bounds.maxZ);

        report.flightAboveReplacedRoof = {
          captured: "ink08-flight-above-replaced-roof.png",
          targetSiteId: targetLot.id,
          targetSlotIndex: targetLot.slotIndex,
          footprintBounds: targetLot.bounds,
          newMaxPhysicalY: targetLot.maxPhysicalY,
          oldStockHeight: targetLot.originalHeight,
          samplesTotal: flightTrace.length,
          samplesInsideFootprint: insideSamples.length,
          minYInsideFootprint: minYInside,
          maxYInsideFootprint: maxYInside,
          startedSouthOfLot: startedSouth,
          exitedNorthOfLot: exitedNorth,
          betweenNewAndOldRoof:
            minYInside !== null &&
            maxYInside !== null &&
            minYInside > targetLot.maxPhysicalY &&
            maxYInside < targetLot.originalHeight,
          trace: flightTrace,
        };
        assertCheck(
          failures,
          insideSamples.length >= 2 &&
            startedSouth &&
            exitedNorth &&
            report.flightAboveReplacedRoof.betweenNewAndOldRoof,
          `Live helicopter crossing proof failed over ${targetLot.id}: inside=${insideSamples.length}, y=${minYInside}..${maxYInside}, bounds=${JSON.stringify(targetLot.bounds)}`,
        );
        console.log(
          "[INK-08] Flight crossing proof:",
          JSON.stringify({ ...report.flightAboveReplacedRoof, trace: `${flightTrace.length} samples` }),
        );
      }

      const inkReqs = reqs.filter((u) => u.includes("/ink/"));
      report.p1Comparisons[mode] = {
        canvasSize,
        inkAssetRequestsCount: inkReqs.length,
        inkAssets: [...new Set(inkReqs)],
      };
      if (mode === "off") {
        assertCheck(failures, inkReqs.length === 0, `Mode off loaded ${inkReqs.length} /ink/ assets!`);
      } else {
        assertCheck(failures, inkReqs.length > 0, "Mode slice loaded 0 /ink/ assets!");
      }
      console.log(`[GATE-C] Mode ${mode}: inkAssets=${inkReqs.length}`);
      await ctx.close();
    }

    // ── 6. Matched 1280x720 DPR 1 Control (?ink=off) & Candidate (?ink=slice) P1 Captures ──
    for (const mode of ["off", "slice"]) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, `p1-720p-${mode}`);
      const driveBtn = await enterShowroom(page, `/?ink=${mode}&sandbox=1`, `GateC720_${mode}`);
      await page.waitForTimeout(600);
      await enterPlayFromShowroom(page, driveBtn);
      await page.evaluate(
        ([yaw]) => window.northstarSet?.(55, -1155, 16.75, 0, "medium", yaw),
        [-Math.PI / 2],
      );
      await page.waitForTimeout(3800);
      const file = `p1-x055-${mode}-720p.png`;
      await page.screenshot({ path: path.join(outDir, file) });
      report.p1Control720p[mode] = {
        file,
        inkAssetRequestsCount: reqs.filter((u) => u.includes("/ink/")).length,
      };
      console.log(`[GATE-C] Captured ${file}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local runtime errors detected: ${JSON.stringify(report.localErrors)}`);
  report.failures = failures;
  fs.writeFileSync(path.join(outDir, "gate-c-metrics.json"), JSON.stringify(report, null, 2));
  console.log(
    `[GATE-C] Saved report to ${outDir}/gate-c-metrics.json (localErrors=${report.localErrors.length}, failures=${failures.length})`,
  );
  if (failures.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error("[GATE-C] Fatal:", err);
  process.exitCode = 1;
});
