// Gate C v3 · Focused INK-11 Junction Ownership Retest (Overhead + Low Orbits + Bidirectional Drive + Stock Control)
// Usage:
//   node scripts/gate-c-junction-retest.mjs --port 3099 --out ../qa/ink/review/gate-c-v3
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
const port = getArg("--port", "3099");
const outDir = path.resolve(webDir, getArg("--out", "../qa/ink/review/gate-c-v3"));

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

function assertCheck(failures, cond, msg) {
  if (!cond) {
    failures.push(msg);
    console.error(`[GATE-C-V3 FAIL] ${msg}`);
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

async function enterPlay(page, urlPath, driver) {
  await page.goto(`http://localhost:${port}${urlPath}`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".ns-copy", { timeout: 30000 });
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 20000 });
  await page.getByPlaceholder("Your name").fill(driver);
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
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
    sliceJunctionCaptures: [],
    stockControlCaptures: [],
    eastboundDriveVideo: null,
    westboundDrive: null,
    modeIsolation: {},
    localErrors: [],
    failures: [],
  };

  const wireErrors = (page, tag) => {
    page.on("pageerror", (e) => report.localErrors.push(`${tag} pageerror: ${e.message}`));
    page.on("console", (m) => {
      const t = m.text();
      if (m.type() === "error" && !/ERR_FAILED|SUPABASE|\[ANALYTICS\]|WebSocket|supabase\.co/i.test(t)) {
        report.localErrors.push(`${tag} console.error: ${t.slice(0, 300)}`);
      }
    });
  };

  const EAST_YAW = -Math.PI / 2;
  const WEST_YAW = Math.PI / 2;
  const AXIS_Z = -1155;

  try {
    // ── 1. Slice Mode: Overhead + Low Orbits for ALL 3 Junctions (x=0, 144, 288) + Chase Stills + Bidirectional Drive ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.setDefaultTimeout(120000);
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, "slice-junctions");

      await enterPlay(page, "/?ink=slice&sandbox=1", "GateCV3Slice");

      // Stream Meridian & check all 3 junctions from above (overhead) and two low-orbit perspectives
      const junctions = [
        { tag: "x000", x: 0 },
        { tag: "x144", x: 144 },
        { tag: "x288", x: 288 },
      ];
      for (const j of junctions) {
        // Park player car well clear of the apron (30 m away) so the apron is 100% unobstructed in overhead/orbit shots
        const parkX = j.x === 288 ? 248 : j.x + 32;
        await page.evaluate(
          ([px, z, yaw]) => {
            window.northstarView = undefined;
            window.northstarSet?.(px, z, 16.75, 0, "high", yaw);
          },
          [parkX, AXIS_Z, EAST_YAW],
        );
        await page.waitForTimeout(2200);

        const views = [
          // Overhead straight down (slight 0.2 m Z offset avoids lookAt gimbal singularity)
          { id: `junction-${j.tag}-overhead-slice-1080p.png`, cam: [j.x, 38, AXIS_Z + 0.4, j.x, 0, AXIS_Z] },
          // Low orbit A (SW -> NE oblique across apron & curbs)
          { id: `junction-${j.tag}-low-orbit-sw-slice-1080p.png`, cam: [j.x - 19, 6.2, AXIS_Z + 17, j.x, 0.3, AXIS_Z] },
          // Low orbit B (NE -> SW oblique across apron & opposite connecting streets)
          { id: `junction-${j.tag}-low-orbit-ne-slice-1080p.png`, cam: [j.x + 19, 6.2, AXIS_Z - 17, j.x, 0.3, AXIS_Z] },
        ];
        for (const v of views) {
          await page.evaluate((cam) => {
            window.northstarView = cam;
          }, v.cam);
          await page.waitForTimeout(700);
          await page.screenshot({ path: path.join(outDir, v.id) });
          report.sliceJunctionCaptures.push(v.id);
          console.log(`[GATE-C-V3] Captured ${v.id}`);
        }
      }

      // Restore normal chase camera and capture exact matched chase-cam views at x=144, x=55, x=190
      await page.evaluate(() => {
        window.northstarView = undefined;
      });
      await page.evaluate(
        ([z, yaw]) => window.northstarSet?.(144, z, 16.75, 0, "high", yaw - 0.35),
        [AXIS_Z, EAST_YAW],
      );
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(outDir, "p1-junction-x144-slice-1080p.png") });
      report.sliceJunctionCaptures.push("p1-junction-x144-slice-1080p.png");

      await page.evaluate(
        ([z, yaw]) => window.northstarSet?.(55, z, 16.75, 0, "high", yaw),
        [AXIS_Z, EAST_YAW],
      );
      await page.waitForTimeout(2500);
      await page.screenshot({ path: path.join(outDir, "p1-x055-slice-1080p.png") });
      report.sliceJunctionCaptures.push("p1-x055-slice-1080p.png");

      await page.evaluate(
        ([z, yaw]) => window.northstarSet?.(190, z, 16.75, 0, "high", yaw),
        [AXIS_Z, EAST_YAW],
      );
      await page.waitForTimeout(2200);
      await page.screenshot({ path: path.join(outDir, "p1-x190-slice-1080p.png") });
      report.sliceJunctionCaptures.push("p1-x190-slice-1080p.png");

      // ── Continuous 1920x1080 Eastbound Drive through ALL THREE junctions (x=0, x=144, x=288) ──
      await page.evaluate(
        ([z, yaw]) => window.northstarSet?.(-28, z, 16.75, 0, "high", yaw),
        [AXIS_Z, EAST_YAW],
      );
      await page.waitForTimeout(1800);
      await page.locator("canvas").click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(500);

      // Warm MediaRecorder encoder after focus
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

      // Start full eastbound drive recording covering x=-28 -> >305 (ALL THREE junctions!)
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
        }, 250);
        window.__gateCV3Rec = {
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

      await page.keyboard.down("w");
      await page.waitForTimeout(19200);
      await page.keyboard.up("w");
      await page.keyboard.down("Space");
      await page.waitForTimeout(1100);
      await page.keyboard.up("Space");

      const recOut = await page.evaluate(async () => {
        const r = window.__gateCV3Rec;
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
      const exs = recOut.trace.map((s) => s.x);
      const eMin = exs.length ? Math.min(...exs) : 0;
      const eMax = exs.length ? Math.max(...exs) : 0;
      report.eastboundDriveVideo = {
        file: "p1-drive-through-1080p.webm",
        mib: Number((fs.statSync(vidPath).size / 1048576).toFixed(2)),
        ...cont,
        startX: exs[0] ?? null,
        endX: exs[exs.length - 1] ?? null,
        crossedJunctionX0: eMin < 0 && eMax > 0,
        crossedJunctionX144: eMin < 144 && eMax > 144,
        crossedJunctionX288: eMin < 288 && eMax > 288,
        positionTrace: recOut.trace,
      };
      console.log(
        "[GATE-C-V3] Eastbound video:",
        JSON.stringify({ ...report.eastboundDriveVideo, positionTrace: `${recOut.trace.length} samples` }),
      );
      assertCheck(failures, cont.pixelWidth === 1920 && cont.pixelHeight === 1080, `Expected 1920x1080, got ${cont.pixelWidth}x${cont.pixelHeight}`);
      assertCheck(failures, cont.maxFrameGapMs <= 200 && cont.gapsOver200ms === 0, `Max gap ${cont.maxFrameGapMs} ms (${cont.gapsOver200ms} > 200 ms)`);
      assertCheck(
        failures,
        report.eastboundDriveVideo.crossedJunctionX0 &&
          report.eastboundDriveVideo.crossedJunctionX144 &&
          report.eastboundDriveVideo.crossedJunctionX288,
        `Eastbound did not cross all 3 junctions x=0, 144, 288 (range ${eMin}..${eMax})`,
      );

      // ── Continuous Westbound Drive through ALL THREE junctions (x=288 -> x=144 -> x=0) ──
      await page.evaluate(
        ([z, yaw]) => window.northstarSet?.(316, z, 16.75, 0, "high", yaw),
        [AXIS_Z, WEST_YAW],
      );
      await page.waitForTimeout(1200);
      const westTrace = [];
      await page.keyboard.down("w");
      const w0 = Date.now();
      while (Date.now() - w0 < 20500) {
        await page.waitForTimeout(300);
        const p = await page.evaluate(() => window.northstarProbe?.()?.pose);
        if (p) {
          westTrace.push({
            tMs: Date.now() - w0,
            x: Number(p.x.toFixed(2)),
            z: Number(p.z.toFixed(2)),
            speed: Number(p.speed.toFixed(2)),
          });
          if (p.x < -18) break;
        }
      }
      await page.keyboard.up("w");
      await page.keyboard.down("Space");
      await page.waitForTimeout(600);
      await page.keyboard.up("Space");
      await page.evaluate(() => document.exitPointerLock?.());

      const wxs = westTrace.map((s) => s.x);
      const wMin = wxs.length ? Math.min(...wxs) : 999;
      const wMax = wxs.length ? Math.max(...wxs) : -999;
      report.westboundDrive = {
        startX: wxs[0] ?? null,
        endX: wxs[wxs.length - 1] ?? null,
        crossedJunctionX288: wMax > 288 && wMin < 288,
        crossedJunctionX144: wMax > 144 && wMin < 144,
        crossedJunctionX0: wMax > 0 && wMin < 0,
        samples: westTrace.length,
      };
      console.log("[GATE-C-V3] Westbound drive:", JSON.stringify(report.westboundDrive));
      assertCheck(
        failures,
        report.westboundDrive.crossedJunctionX288 &&
          report.westboundDrive.crossedJunctionX144 &&
          report.westboundDrive.crossedJunctionX0,
        `Westbound did not cross all 3 junctions x=288, 144, 0 (range ${wMax}..${wMin})`,
      );

      report.modeIsolation.sliceInkAssets = [...new Set(reqs.filter((u) => u.includes("/ink/")))];
      assertCheck(failures, report.modeIsolation.sliceInkAssets.length > 0, "Expected Ink assets in slice mode");
      await ctx.close();
    }

    // ── 2. Stock Control (?ink=off): Verify stock junctions & connecting roads preserved with 0 Ink assets ──
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const reqs = [];
      await setupRoutes(page, reqs);
      wireErrors(page, "off-junctions");

      await enterPlay(page, "/?ink=off&sandbox=1", "GateCV3Off");
      for (const j of [
        { tag: "x000", x: 0 },
        { tag: "x144", x: 144 },
        { tag: "x288", x: 288 },
      ]) {
        await page.evaluate(
          ([px, z, yaw]) => {
            window.northstarView = undefined;
            window.northstarSet?.(px, z, 16.75, 0, "high", yaw);
          },
          [j.x === 288 ? 248 : j.x + 32, AXIS_Z, EAST_YAW],
        );
        await page.waitForTimeout(1800);
        await page.evaluate((cam) => {
          window.northstarView = cam;
        }, [j.x, 38, AXIS_Z + 0.4, j.x, 0, AXIS_Z]);
        await page.waitForTimeout(700);
        const file = `junction-${j.tag}-overhead-off-1080p.png`;
        await page.screenshot({ path: path.join(outDir, file) });
        report.stockControlCaptures.push(file);
        console.log(`[GATE-C-V3] Captured stock control ${file}`);
      }
      const offInk = reqs.filter((u) => u.includes("/ink/"));
      report.modeIsolation.offInkAssetsCount = offInk.length;
      assertCheck(failures, offInk.length === 0, `Stock ?ink=off loaded ${offInk.length} Ink assets!`);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local errors: ${JSON.stringify(report.localErrors)}`);
  report.failures = failures;
  fs.writeFileSync(path.join(outDir, "gate-c-v3-metrics.json"), JSON.stringify(report, null, 2));
  console.log(`[GATE-C-V3] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  if (failures.length > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error("[GATE-C-V3] Fatal:", err);
  process.exitCode = 1;
});
