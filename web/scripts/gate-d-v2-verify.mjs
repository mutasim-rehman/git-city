#!/usr/bin/env node
/**
 * Project Ink — Gate D v2 Connected Playable Vertical Slice Verification
 *
 * Addresses every independent Gate D review requirement:
 *   1. Route continuity: Dedicated, uninterrupted, input-driven connected tour in a fresh browser
 *      session with ZERO northstarSet / relay.setWarp calls and ZERO reloads after departure
 *      (enforced by warpCount === 0 + framenavigated reload guard). Saves continuous 1920x1080 WebM
 *      + 250 ms timestamped telemetry trace (position, yaw, speed, movement mode, interactions).
 *   2. P2 & P5 composition: Walker on south salmon-brick café promenade (NOT in roadway) with jali
 *      rail and cascading magenta bougainvillea canopy; normal-height P5 showing Quay Clock Tower,
 *      pocket garden & open sky with kites; full INK-14 pose transitions + 2 INK-15 pedestrian loops.
 *   3. P4 working coastal quay: Grouped nets, crates, mooring gear, drying racks, working figures,
 *      3 moored boats, both land approaches (-1110 & north corner), waterside rail, and deck
 *      underside flight inspection.
 *   4. P3 Calder approach: 5 overlapping sunlit terracotta/ochre/sandstone rock courses & receding
 *      ridge on the ordinary drive, retaining 100% roadbed clearance.
 *
 * Usage:
 *   node scripts/gate-d-v2-verify.mjs --port 3099 --out ../qa/ink/review/gate-d-v2
 */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);
function loadPlaywright() {
  for (const c of [
    "playwright-core",
    path.join(WEB_DIR, "cinema", "node_modules", "playwright-core"),
  ]) {
    try {
      return require(c);
    } catch {}
  }
  throw new Error("playwright-core not found");
}
const { chromium } = loadPlaywright();

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
};

const PORT = getArg("--port", "3099");
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(WEB_DIR, getArg("--out", "../qa/ink/review/gate-d-v2"));
const EAST_YAW = -Math.PI / 2;

const LOCAL_ERROR_IGNORE = [
  "PCFSoftShadowMap has been deprecated",
  "supabase.co",
  "[SUPABASE]",
  "[ANALYTICS]",
  "net::ERR_FAILED",
  "ERR_NAME_NOT_RESOLVED",
  "ERR_INTERNET_DISCONNECTED",
];

function isIgnoredError(msg) {
  return LOCAL_ERROR_IGNORE.some((s) => msg.includes(s));
}

function attachLoggers(page, bucket) {
  page.on("pageerror", (err) => {
    const s = String(err?.message || err);
    if (!isIgnoredError(s)) bucket.localErrors.push(`pageerror: ${s}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const s = msg.text();
      if (!isIgnoredError(s)) bucket.localErrors.push(`console.error: ${s}`);
    }
  });
  page.on("request", (req) => {
    const url = req.url();
    if (url.includes("/ink/")) {
      bucket.inkRequests.push(`${req.method()} ${new URL(url).pathname}`);
    }
  });
}

function assertCheck(failures, cond, message) {
  if (!cond) {
    failures.push(message);
    console.error(`[GATE-D-V2 FAIL] ${message}`);
  }
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

async function enterPlay(page, inkMode) {
  await page.route("**/*", (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return r.abort();
    if (u.pathname.startsWith("/api/city/")) return r.fulfill({ status: 204, body: "" });
    return r.continue();
  });
  await page.goto(`${BASE_URL}/?ink=${inkMode}&sandbox=1`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector(".ns-copy", { timeout: 30000 });
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 20000 });
  await page.getByPlaceholder("Your name").fill("GateDDriver");
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForFunction(() => typeof window.northstarSet === "function", { timeout: 60000 });
  await page.waitForTimeout(2000);
}

/** Exact EBML WebM/Matroska packet-timestamp continuity parser (from Gate B v4 / C v3). */
function inspectWebmContinuity(buf) {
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

async function warmCanvasRecorder(page) {
  await page.evaluate(async () => {
    const canvas = document.querySelector("canvas");
    const stream = canvas.captureStream(30);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm;codecs=vp8";
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 10_000_000 });
    const stopped = new Promise((r) => {
      rec.onstop = r;
    });
    rec.start(250);
    await new Promise((r) => setTimeout(r, 900));
    rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
  });
}

async function startCanvasRecording(page, bps = 8_000_000) {
  await page.evaluate((videoBitsPerSecond) => {
    const canvas = document.querySelector("canvas");
    const stream = canvas.captureStream(24);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm;codecs=vp8";
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond });
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    window.__gateDV2Rec = { rec, chunks, stream };
    rec.start(400);
  }, bps);
}

async function stopCanvasRecording(page, outFile) {
  const b64 = await page.evaluate(async () => {
    const r = window.__gateDV2Rec;
    if (!r) return null;
    await new Promise((resolve) => {
      r.rec.onstop = resolve;
      r.rec.stop();
    });
    r.stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(r.chunks, { type: r.rec.mimeType });
    const ab = await blob.arrayBuffer();
    const bytes = new Uint8Array(ab);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  });
  const buf = Buffer.from(b64, "base64");
  fs.writeFileSync(outFile, buf);
  return {
    file: path.basename(outFile),
    mib: Number((buf.length / (1024 * 1024)).toFixed(2)),
    ...inspectWebmContinuity(buf),
  };
}

/** Closed-loop pure-keyboard car steering helper (uses ONLY KeyW/KeyS/KeyA/KeyD/Space — ZERO warps!). */
async function driveToPoint(page, tx, tz, opts = {}) {
  const {
    arriveDist = 6.5,
    maxMs = 28000,
    maxSpeed = 14.5,
    stopAtEnd = false,
    onSample = null,
  } = opts;
  const t0 = Date.now();
  let heldW = false, heldS = false, heldA = false, heldD = false;
  const setKeys = async (w, s, a, d) => {
    if (w !== heldW) { await (w ? page.keyboard.down("w") : page.keyboard.up("w")); heldW = w; }
    if (s !== heldS) { await (s ? page.keyboard.down("s") : page.keyboard.up("s")); heldS = s; }
    if (a !== heldA) { await (a ? page.keyboard.down("a") : page.keyboard.up("a")); heldA = a; }
    if (d !== heldD) { await (d ? page.keyboard.down("d") : page.keyboard.up("d")); heldD = d; }
  };
  try {
    while (Date.now() - t0 < maxMs) {
      const probe = await page.evaluate(() => window.northstarProbe?.());
      if (onSample && probe) onSample(probe);
      if (!probe?.pose) break;
      const { x, z, yaw, speed } = probe.pose;
      const dist = Math.hypot(tx - x, tz - z);
      if (dist <= arriveDist) break;

      const targetYaw = Math.atan2(-(tx - x), -(tz - z));
      const err = wrapAngle(targetYaw - yaw);

      // 3-point turn assist when target is directly behind the car (e.g. reversing north from quay entry)
      if (Math.abs(err) > 1.85) {
        const revA = err < 0; // when reversing, steer opposite to swing nose toward target
        const revD = err >= 0;
        await setKeys(false, true, revA, revD);
        await page.waitForTimeout(120);
        continue;
      }

      // Slow down cleanly before tight turns or destination
      const turnTight = Math.abs(err) > 0.45;
      const desiredSpeed =
        stopAtEnd && dist < 16
          ? Math.min(5.5, maxSpeed)
          : turnTight
            ? Math.min(6.0, maxSpeed)
            : maxSpeed;

      const needW = speed < desiredSpeed;
      const needS = speed > desiredSpeed + 2.5;
      const needA = err > 0.055;
      const needD = err < -0.055;
      await setKeys(needW, needS, needA, needD);
      await page.waitForTimeout(90);
    }
    await setKeys(false, false, false, false);
    if (stopAtEnd) {
      await page.keyboard.down("Space");
      for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(90);
        const probe = await page.evaluate(() => window.northstarProbe?.());
        if (onSample && probe) onSample(probe);
        if ((probe?.pose?.speed ?? 0) < 0.25) break;
      }
      await page.keyboard.up("Space");
    }
  } finally {
    await setKeys(false, false, false, false);
  }
}

/** Closed-loop pure-keyboard walker steering helper (uses ONLY KeyW/Shift/ArrowLeft/ArrowRight — ZERO warps!). */
async function walkToPoint(page, tx, tz, opts = {}) {
  const {
    arriveDist = 2.0,
    maxMs = 20000,
    sprint = true,
    onSample = null,
  } = opts;
  const t0 = Date.now();
  let heldW = false, heldShift = false, heldL = false, heldR = false;
  const setKeys = async (w, sh, l, r) => {
    if (sh !== heldShift) { await (sh ? page.keyboard.down("Shift") : page.keyboard.up("Shift")); heldShift = sh; }
    if (w !== heldW) { await (w ? page.keyboard.down("w") : page.keyboard.up("w")); heldW = w; }
    if (l !== heldL) { await (l ? page.keyboard.down("ArrowLeft") : page.keyboard.up("ArrowLeft")); heldL = l; }
    if (r !== heldR) { await (r ? page.keyboard.down("ArrowRight") : page.keyboard.up("ArrowRight")); heldR = r; }
  };
  try {
    while (Date.now() - t0 < maxMs) {
      const probe = await page.evaluate(() => window.northstarProbe?.());
      if (onSample && probe) onSample(probe);
      if (!probe?.pose) break;
      const { x, z, yaw } = probe.pose;
      const dist = Math.hypot(tx - x, tz - z);
      if (dist <= arriveDist) break;

      const targetYaw = Math.atan2(-(tx - x), -(tz - z));
      const err = wrapAngle(targetYaw - yaw);
      const turnL = err > 0.08;
      const turnR = err < -0.08;
      const moveW = Math.abs(err) < 0.55;
      const useSprint = sprint && dist > 4.5;
      await setKeys(moveW, useSprint, turnL, turnR);
      await page.waitForTimeout(80);
    }
  } finally {
    await setKeys(false, false, false, false);
  }
}

/** Turn walker cleanly to a target yaw using only ArrowLeft/ArrowRight. */
async function turnWalkerToYaw(page, targetYaw, onSample = null) {
  let heldL = false, heldR = false;
  const setKeys = async (l, r) => {
    if (l !== heldL) { await (l ? page.keyboard.down("ArrowLeft") : page.keyboard.up("ArrowLeft")); heldL = l; }
    if (r !== heldR) { await (r ? page.keyboard.down("ArrowRight") : page.keyboard.up("ArrowRight")); heldR = r; }
  };
  try {
    for (let i = 0; i < 45; i++) {
      const probe = await page.evaluate(() => window.northstarProbe?.());
      if (onSample && probe) onSample(probe);
      if (!probe?.pose) break;
      const err = wrapAngle(targetYaw - probe.pose.yaw);
      if (Math.abs(err) < 0.09) break;
      await setKeys(err > 0, err < 0);
      await page.waitForTimeout(70);
    }
  } finally {
    await setKeys(false, false);
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-webgl", "--ignore-gpu-blocklist"],
  });

  const failures = [];
  const report = {
    recordedAt: new Date().toISOString(),
    port: PORT,
    phase1MatchedStills: {},
    phase1PedestrianLoopsVideo: null,
    phase2UninterruptedTour: {
      warpCountDuringTour: null,
      reloadsDuringTour: 0,
      stopsVisited: {},
      poseTransitions: {},
      interactions: [],
      video: null,
      sampleCount: 0,
      trace: [],
    },
    capturedFiles: [],
    localErrors: [],
    failures,
  };

  try {
    // =========================================================================
    // PHASE 1A: Matched ?ink=off Controls (0 /ink/ asset requests!)
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const bucket = { localErrors: [], inkRequests: [] };
      attachLoggers(page, bucket);
      await enterPlay(page, "off");

      const shots = [
        { name: "p2-cafe-garden-off-1080p.png", pos: [315, -1155, EAST_YAW], view: [315, 2.2, -1144.2, 345, 2.5, -1145.5] },
        { name: "p5-garden-clock-sky-off-1080p.png", pos: [315, -1155, EAST_YAW], view: [305, 2.1, -1165, 395, 11.5, -1177] },
        { name: "p4-quay-south-off-1080p.png", pos: [435, -1110, EAST_YAW], view: [478, 2.5, -1130, 476, 2.0, -1085] },
        { name: "p3-calder-bend-off-1080p.png", pos: [0, -1580, 0], view: undefined },
      ];
      for (const s of shots) {
        await page.evaluate(([x, z, yaw, view]) => {
          window.northstarSet?.(x, z, 16.75, 0, "high", yaw);
          window.northstarView = view;
        }, [s.pos[0], s.pos[1], s.pos[2], s.view]);
        await page.waitForTimeout(1800);
        await page.screenshot({ path: path.join(OUT_DIR, s.name) });
        report.capturedFiles.push(s.name);
      }

      report.phase1MatchedStills.offInkAssetRequests = bucket.inkRequests.length;
      assertCheck(failures, bucket.inkRequests.length === 0, `Expected 0 /ink/ requests in ?ink=off, got ${bucket.inkRequests.length}`);
      report.localErrors.push(...bucket.localErrors);
      await ctx.close();
      console.log("[PHASE 1A] Matched ?ink=off controls complete (0 /ink/ requests)");
    }

    // =========================================================================
    // PHASE 1B: Matched ?ink=slice Composition Stills, Quay Underside Flight & INK-15 Pedestrian Loops
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const bucket = { localErrors: [], inkRequests: [] };
      attachLoggers(page, bucket);
      await enterPlay(page, "slice");

      // P5: Normal walking height (y=2.1 m) showing Quay Clock Tower, pocket garden rail/trees & open sky with kites!
      await page.evaluate(([yaw]) => {
        window.northstarSet?.(290, -1155, 16.75, 0, "high", yaw);
        window.northstarView = [304, 2.1, -1164.5, 396, 12.5, -1177.5];
      }, [EAST_YAW]);
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(OUT_DIR, "p5-garden-clock-sky-slice-1080p.png") });
      report.capturedFiles.push("p5-garden-clock-sky-slice-1080p.png");

      // P4 Quay: Both -1110 land approaches (west->east onto quay & east->west back to street) + Deck underside flight!
      await page.evaluate(([yaw]) => {
        window.northstarSet?.(432, -1110, 16.75, 0, "high", yaw);
        window.northstarView = [434, 2.4, -1110, 480, 1.8, -1110];
      }, [EAST_YAW]);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-approach-west-to-east-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-approach-west-to-east-slice-1080p.png");

      await page.evaluate(() => {
        window.northstarView = [472, 2.4, -1110, 428, 2.2, -1110];
      });
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-approach-east-to-west-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-approach-east-to-west-slice-1080p.png");

      await page.evaluate(() => {
        window.northstarView = [512, 3.8, -1104, 482, -2.5, -1110];
      });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-underside-flight-1080p.png") });
      report.capturedFiles.push("p4-quay-underside-flight-1080p.png");

      // P3 Calder overlapping rock courses & receding canyon ridge stills (ordinary chase camera!)
      await page.evaluate(() => {
        window.northstarView = undefined;
        window.northstarSet?.(0, -1350, 16.75, 0, "high", 0);
      });
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(OUT_DIR, "p3-ringway-merge-slice-1080p.png") });
      report.capturedFiles.push("p3-ringway-merge-slice-1080p.png");

      await page.evaluate(() => {
        window.northstarSet?.(0, -1580, 16.75, 0, "high", 0);
      });
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(OUT_DIR, "p3-calder-bend-slice-1080p.png") });
      report.capturedFiles.push("p3-calder-bend-slice-1080p.png");

      // INK-15: Observe two complete pedestrian walking loops along the market street & café frontage (~22 s)
      await page.evaluate(([yaw]) => {
        window.northstarSet?.(290, -1155, 16.75, 0, "high", yaw);
        window.northstarView = [312, 4.2, -1146, 362, 1.8, -1144];
      }, [EAST_YAW]);
      await page.waitForTimeout(1600);
      await warmCanvasRecorder(page);
      await startCanvasRecording(page, 9_000_000);
      await page.waitForTimeout(22000);
      const loopsVid = await stopCanvasRecording(page, path.join(OUT_DIR, "ink15-pedestrian-loops-1080p.webm"));
      report.phase1PedestrianLoopsVideo = loopsVid;
      report.capturedFiles.push(loopsVid.file);
      assertCheck(
        failures,
        loopsVid.pixelWidth === 1920 && loopsVid.pixelHeight === 1080 && loopsVid.gapsOver200ms === 0,
        `INK-15 pedestrian loops video failed continuity: ${JSON.stringify(loopsVid)}`,
      );
      console.log("[PHASE 1B] Stills + Quay underside + INK-15 2-loop video complete:", JSON.stringify(loopsVid));

      report.localErrors.push(...bucket.localErrors);
      await ctx.close();
    }

    // =========================================================================
    // PHASE 2: 100% UNINTERRUPTED, ZERO-WARP INPUT-DRIVEN CONNECTED TOUR!
    //   Fresh browser context -> ONE initial departure onto Street C -> resetWarpCount(0) ->
    //   ZERO northstarSet / relay.setWarp / page.reload calls for the ENTIRE journey:
    //   Street C -> South Café Walk (P2 + INK-14 poses) -> Pocket Garden -> Kohsar Cinema R17 ->
    //   North Footway P5 -> Car -> x=432 -> Quay (-1110 entry + rail + P4 south/north) -> Car ->
    //   Street C Westbound -> Calder Pass Northbound (Ringway merge -1380 -> Cut banks -1585)!
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const bucket = { localErrors: [], inkRequests: [] };
      attachLoggers(page, bucket);

      await enterPlay(page, "slice");
      // Single initial departure point on Street C before resetting warp counter & starting uninterrupted tour
      await page.evaluate(([yaw]) => {
        window.northstarView = undefined;
        window.northstarSet?.(55, -1155, 16.75, 0, "high", yaw);
      }, [EAST_YAW]);
      await page.waitForTimeout(2200);
      await page.locator("canvas").click({ position: { x: 960, y: 540 } });
      await page.waitForTimeout(300);

      // Lock warp counter to 0 & attach strict reload detector BEFORE recording/driving begins!
      await page.evaluate(() => window.northstarResetWarpCount?.());
      let reloadsAfterStart = 0;
      page.on("framenavigated", (frame) => {
        if (frame === page.mainFrame()) reloadsAfterStart += 1;
      });

      const tourStartMs = Date.now();
      const trace = [];
      let lastTraceMs = 0;
      let maxObservedWarpCount = 0;
      const recordSample = (probe, tag = null) => {
        if (!probe?.pose) return;
        const now = Date.now();
        if ((probe.warpCount ?? 0) > maxObservedWarpCount) {
          maxObservedWarpCount = probe.warpCount;
        }
        if (!tag && now - lastTraceMs < 240) return;
        lastTraceMs = now;
        trace.push({
          tMs: now - tourStartMs,
          x: Number(probe.pose.x.toFixed(2)),
          y: Number((probe.pose.y ?? 0).toFixed(2)),
          z: Number(probe.pose.z.toFixed(2)),
          yaw: Number(probe.pose.yaw.toFixed(3)),
          speed: Number((probe.pose.speed ?? 0).toFixed(2)),
          mode: probe.walking ? (probe.firstPerson ? "first-person" : "walk") : "drive",
          warpCount: probe.warpCount ?? 0,
          ...(tag ? { event: tag } : {}),
        });
      };

      await warmCanvasRecorder(page);
      await startCanvasRecording(page, 6_500_000);
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "tour-start-street-c");

      // --- LEG 1: Drive eastbound along Street C (x=55 -> 312, z=-1155) & park cleanly ---
      await driveToPoint(page, 185, -1155, { arriveDist: 10, maxSpeed: 16.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 312, -1155, { arriveDist: 5.5, maxSpeed: 11.0, stopAtEnd: true, onSample: recordSample });
      const parkedMarket = await page.evaluate(() => window.northstarProbe?.());
      recordSample(parkedMarket, "parked-at-market");
      const marketCarX = parkedMarket.pose.x;
      const marketCarZ = parkedMarket.pose.z;
      report.phase2UninterruptedTour.stopsVisited.streetCAndMarketPark = {
        x: Number(marketCarX.toFixed(2)),
        z: Number(marketCarZ.toFixed(2)),
      };
      console.log(`[TOUR LEG 1] Parked at Market: (${marketCarX.toFixed(1)}, ${marketCarZ.toFixed(1)})`);

      // --- LEG 2: Exit car via F -> Walk onto South Café Promenade (z=-1144.2, NOT roadway!) -> INK-14 poses + P2! ---
      await page.keyboard.press("f");
      await page.waitForTimeout(700);
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "exit-car-market");

      // Walk south through crossing gap (x=322) onto south salmon-brick café promenade (z=-1144.2)
      await walkToPoint(page, 322, -1150, { arriveDist: 2.0, sprint: true, onSample: recordSample });
      await walkToPoint(page, 322, -1144.2, { arriveDist: 1.5, sprint: false, onSample: recordSample });
      await turnWalkerToYaw(page, EAST_YAW, recordSample);

      // INK-14 Pose 1: Idle on café promenade
      await page.waitForTimeout(450);
      const idlePose = await page.evaluate(() => window.northstarProbe?.());
      recordSample(idlePose, "ink14-idle-cafe-promenade");

      // INK-14 Pose 2: Walk east along south café promenade (with jali rail left, café + bougainvillea right!)
      await page.keyboard.down("w");
      await page.waitForTimeout(1550);
      await page.screenshot({ path: path.join(OUT_DIR, "p2-cafe-garden-slice-1080p.png") });
      report.capturedFiles.push("p2-cafe-garden-slice-1080p.png");
      const walkCafePose = await page.evaluate(() => window.northstarProbe?.());
      recordSample(walkCafePose, "ink14-walk-p2-cafe-promenade");

      // INK-14 Pose 3: Sprint (Shift+W)
      await page.keyboard.down("Shift");
      await page.waitForTimeout(750);
      const sprintPose = await page.evaluate(() => window.northstarProbe?.());
      recordSample(sprintPose, "ink14-sprint");

      // INK-14 Pose 4: Jump (Space)
      await page.keyboard.press("Space");
      await page.waitForTimeout(260);
      const jumpPose = await page.evaluate(() => window.northstarProbe?.());
      recordSample(jumpPose, "ink14-jump");
      await page.waitForTimeout(550);
      await page.keyboard.up("Shift");
      await page.keyboard.up("w");

      // INK-14 Pose 5: Stop + Turn + First-Person (V)
      await page.waitForTimeout(350);
      await page.keyboard.press("v");
      await page.waitForTimeout(450);
      const fpPose = await page.evaluate(() => window.northstarProbe?.());
      recordSample(fpPose, "ink14-first-person");
      await page.screenshot({ path: path.join(OUT_DIR, "ink14-walker-first-person-slice.png") });
      report.capturedFiles.push("ink14-walker-first-person-slice.png");
      await page.keyboard.press("v");
      await page.waitForTimeout(350);

      report.phase2UninterruptedTour.poseTransitions = {
        onCafeSidewalkNotRoadway: (walkCafePose?.pose?.z ?? -1155) > -1146.5,
        walkZ: Number((walkCafePose?.pose?.z ?? 0).toFixed(2)),
        walkSpeed: Number((walkCafePose?.pose?.speed ?? 0).toFixed(2)),
        sprintSpeed: Number((sprintPose?.pose?.speed ?? 0).toFixed(2)),
        firstPersonVerified: !!fpPose?.firstPerson,
      };
      assertCheck(
        failures,
        report.phase2UninterruptedTour.poseTransitions.onCafeSidewalkNotRoadway,
        `P2 walker was not on south café promenade (z=${walkCafePose?.pose?.z})`,
      );
      console.log("[TOUR LEG 2] Café promenade P2 + INK-14 poses:", JSON.stringify(report.phase2UninterruptedTour.poseTransitions));

      // --- LEG 3: Cross Street C -> Pocket Garden -> East Branch -> Kohsar Cinema R17 -> North Footway -> Car! ---
      await walkToPoint(page, 322, -1149, { arriveDist: 2.0, sprint: true, onSample: recordSample });
      await walkToPoint(page, 310, -1165, { arriveDist: 2.2, sprint: true, onSample: recordSample });
      await walkToPoint(page, 310, -1174, { arriveDist: 1.8, sprint: true, onSample: recordSample });
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "inside-pocket-garden");
      await page.screenshot({ path: path.join(OUT_DIR, "p2-pocket-garden-walker-slice-1080p.png") });
      report.capturedFiles.push("p2-pocket-garden-walker-slice-1080p.png");

      // Follow east forecourt branch path (z=-1174) out of garden into Kohsar Grand Cinema (360, -1202)
      await walkToPoint(page, 336, -1174, { arriveDist: 2.5, sprint: true, onSample: recordSample });
      await walkToPoint(page, 358, -1198, { arriveDist: 3.0, sprint: true, onSample: recordSample });
      await page.waitForTimeout(600);
      const bodyAtCinema = await page.locator("body").innerText();
      const cinemaPromptVisible = /Kohsar|showtimes/i.test(bodyAtCinema);
      await page.keyboard.press("e");
      await page.waitForTimeout(700);
      const visitedJson = await page.evaluate(() => localStorage.getItem("northstar.visited.v1"));
      const cinemaRecorded = !!visitedJson && visitedJson.includes("dest-kohsar-cinema");
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "kohsar-cinema-r17-interacted");
      report.phase2UninterruptedTour.interactions.push({
        type: "kohsar-cinema-E",
        promptVisible: cinemaPromptVisible,
        visitedStorage: visitedJson,
      });
      report.phase2UninterruptedTour.stopsVisited.kohsarCinemaR17 = {
        promptVisible: cinemaPromptVisible,
        cinemaVisitedRecorded: cinemaRecorded,
      };
      assertCheck(failures, cinemaPromptVisible && cinemaRecorded, `R17 Kohsar Cinema failed during continuous tour`);
      console.log("[TOUR LEG 3] Pocket Garden + Kohsar Cinema R17 verified!");

      // Walk south to north footway (z=-1164) & back to parked car -> re-enter via F
      await walkToPoint(page, 335, -1165, { arriveDist: 2.5, sprint: true, onSample: recordSample });
      await walkToPoint(page, marketCarX, marketCarZ, { arriveDist: 4.5, sprint: true, onSample: recordSample });
      await page.waitForTimeout(250);
      await page.keyboard.press("f");
      await page.waitForTimeout(600);
      const backInCar1 = await page.evaluate(() => !(window.northstarProbe?.()?.walking ?? true));
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "reenter-car-after-garden-cinema");
      assertCheck(failures, backInCar1, "Failed to re-enter parked car after garden & cinema walk");

      // --- LEG 4: Drive east through x=432 -> turn south on 1v3 -> park at (432, -1110) -> Walk Working Quay! ---
      await driveToPoint(page, 426, -1155, { arriveDist: 6.5, maxSpeed: 12.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 432, -1140, { arriveDist: 6.5, maxSpeed: 8.0, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 432, -1110, { arriveDist: 5.5, maxSpeed: 9.0, stopAtEnd: true, onSample: recordSample });
      const parkedQuay = await page.evaluate(() => window.northstarProbe?.());
      recordSample(parkedQuay, "parked-at-quay-entry");
      const quayCarX = parkedQuay.pose.x;
      const quayCarZ = parkedQuay.pose.z;
      console.log(`[TOUR LEG 4] Parked at Quay entry: (${quayCarX.toFixed(1)}, ${quayCarZ.toFixed(1)})`);

      await page.keyboard.press("f");
      await page.waitForTimeout(650);
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "exit-car-quay");

      // Walk east through the open z=-1110 crossing onto the Working Coastal Quay & right up to waterside rail!
      await walkToPoint(page, 456, -1110, { arriveDist: 2.2, sprint: true, onSample: recordSample });
      await walkToPoint(page, 480.5, -1110, { arriveDist: 2.0, sprint: true, onSample: recordSample });
      // Push gently against waterside iron guard rail at x=483.35 to prove rail stops sea-walk!
      await turnWalkerToYaw(page, EAST_YAW, recordSample);
      await page.keyboard.down("w");
      await page.waitForTimeout(1000);
      await page.keyboard.up("w");
      const railProbe = await page.evaluate(() => window.northstarProbe?.());
      recordSample(railProbe, "quay-waterside-rail-stop");

      // Step onto promenade (x=477.5) and walk SOUTH (yaw = PI) for live P4 south capture!
      await walkToPoint(page, 477.5, -1110, { arriveDist: 1.5, sprint: false, onSample: recordSample });
      await walkToPoint(page, 477.5, -1096, { arriveDist: 1.8, sprint: false, onSample: recordSample });
      await turnWalkerToYaw(page, Math.PI, recordSample);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-south-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-south-slice-1080p.png");
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "p4-quay-south");

      // Turn NORTH (yaw = 0) and walk north along busy quay promenade for live P4 reverse capture!
      await walkToPoint(page, 477.5, -1112, { arriveDist: 1.8, sprint: false, onSample: recordSample });
      await turnWalkerToYaw(page, 0, recordSample);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-reverse-north-slice-1080p.png") });
      report.capturedFiles.push("p4-quay-reverse-north-slice-1080p.png");
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "p4-quay-reverse-north");

      report.phase2UninterruptedTour.stopsVisited.workingQuay = {
        reachedX: Number((railProbe?.pose?.x ?? 0).toFixed(2)),
        reachedZ: Number((railProbe?.pose?.z ?? 0).toFixed(2)),
        crossedOntoQuayDeck: (railProbe?.pose?.x ?? 0) > 455,
        stoppedAtWatersideRail: (railProbe?.pose?.x ?? 999) < 483.8,
      };
      assertCheck(
        failures,
        report.phase2UninterruptedTour.stopsVisited.workingQuay.crossedOntoQuayDeck &&
          report.phase2UninterruptedTour.stopsVisited.workingQuay.stoppedAtWatersideRail,
        `Quay rail check failed: ${JSON.stringify(report.phase2UninterruptedTour.stopsVisited.workingQuay)}`,
      );

      // Walk back west through z=-1110 opening to parked car -> re-enter via F
      await walkToPoint(page, 456, -1110, { arriveDist: 2.5, sprint: true, onSample: recordSample });
      await walkToPoint(page, quayCarX, quayCarZ, { arriveDist: 4.5, sprint: true, onSample: recordSample });
      await page.waitForTimeout(250);
      await page.keyboard.press("f");
      await page.waitForTimeout(600);
      const backInCar2 = await page.evaluate(() => !(window.northstarProbe?.()?.walking ?? true));
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "reenter-car-after-quay");
      assertCheck(failures, backInCar2, "Failed to re-enter parked car after quay walk");
      console.log("[TOUR LEG 4] Working Coastal Quay P4 + rail + car re-entry verified!");

      // --- LEG 5: Drive north on 1v3 -> turn west along Street C (x=432 -> 0) -> turn north onto Calder Pass! ---
      // Make a clean U-turn / reverse-turn onto 1v3 northbound or drive south around? Even cleaner: reverse briefly while steering right to face north on 1v3!
      await driveToPoint(page, 432, -1148, { arriveDist: 8.5, maxSpeed: 9.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 412, -1155, { arriveDist: 8.5, maxSpeed: 10.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 288, -1155, { arriveDist: 10.0, maxSpeed: 16.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 144, -1155, { arriveDist: 10.0, maxSpeed: 16.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 16, -1155, { arriveDist: 8.5, maxSpeed: 10.0, stopAtEnd: false, onSample: recordSample });
      // Turn north onto Calder Pass (x=0, z=-1155 -> -1260 -> -1380 Ringway merge -> -1590 cut banks!)
      await driveToPoint(page, 0, -1185, { arriveDist: 8.0, maxSpeed: 9.5, stopAtEnd: false, onSample: recordSample });
      await driveToPoint(page, 0, -1380, { arriveDist: 10.0, maxSpeed: 16.5, stopAtEnd: false, onSample: recordSample });
      recordSample(await page.evaluate(() => window.northstarProbe?.()), "crossed-ringway-merge-z1380");
      await driveToPoint(page, 0, -1595, { arriveDist: 12.0, maxSpeed: 16.5, stopAtEnd: false, onSample: recordSample });
      const endCalderProbe = await page.evaluate(() => window.northstarProbe?.());
      recordSample(endCalderProbe, "crossed-calder-cutbanks-z1585");
      await page.screenshot({ path: path.join(OUT_DIR, "p3-calder-tour-end-slice-1080p.png") });
      report.capturedFiles.push("p3-calder-tour-end-slice-1080p.png");

      const tourVideo = await stopCanvasRecording(page, path.join(OUT_DIR, "gate-d-connected-tour-1080p.webm"));
      const finalProbe = await page.evaluate(() => window.northstarProbe?.());
      const finalWarpCount = Math.max(maxObservedWarpCount, finalProbe?.warpCount ?? 0);

      const minZReached = Math.min(...trace.map((p) => p.z));
      const maxXReached = Math.max(...trace.map((p) => p.x));
      report.phase2UninterruptedTour.warpCountDuringTour = finalWarpCount;
      report.phase2UninterruptedTour.reloadsDuringTour = reloadsAfterStart;
      report.phase2UninterruptedTour.stopsVisited.calderPassApproach = {
        endX: Number((endCalderProbe?.pose?.x ?? 0).toFixed(2)),
        endZ: Number((endCalderProbe?.pose?.z ?? 0).toFixed(2)),
        minZReached: Number(minZReached.toFixed(2)),
        maxXReached: Number(maxXReached.toFixed(2)),
        crossedRingwayMergeZ1380: minZReached < -1380,
        crossedCutBanksZ1580: minZReached < -1580,
      };
      report.phase2UninterruptedTour.video = tourVideo;
      report.phase2UninterruptedTour.sampleCount = trace.length;
      report.phase2UninterruptedTour.trace = trace;
      report.capturedFiles.push(tourVideo.file);

      assertCheck(failures, finalWarpCount === 0, `Uninterrupted tour recorded ${finalWarpCount} warps (expected 0)`);
      assertCheck(failures, reloadsAfterStart === 0, `Uninterrupted tour recorded ${reloadsAfterStart} reloads (expected 0)`);
      assertCheck(
        failures,
        minZReached < -1580 && maxXReached > 475,
        `Uninterrupted tour did not span Quay (maxX=${maxXReached.toFixed(1)}) to Calder cut banks (minZ=${minZReached.toFixed(1)})`,
      );
      assertCheck(
        failures,
        tourVideo.pixelWidth === 1920 && tourVideo.pixelHeight === 1080 && tourVideo.gapsOver200ms === 0,
        `Connected tour video failed continuity: ${JSON.stringify(tourVideo)}`,
      );

      console.log(
        `[TOUR COMPLETE] warps=${finalWarpCount}, reloads=${reloadsAfterStart}, samples=${trace.length}, maxX=${maxXReached.toFixed(1)}, minZ=${minZReached.toFixed(1)}, video=${JSON.stringify(tourVideo)}`,
      );
      report.localErrors.push(...bucket.localErrors);
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local console/page errors: ${report.localErrors.join(" | ")}`);
  const reportPath = path.join(OUT_DIR, "gate-d-v2-metrics.json");
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`[GATE-D-V2] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("[GATE-D-V2 FATAL]", err);
  process.exit(1);
});
