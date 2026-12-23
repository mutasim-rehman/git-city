#!/usr/bin/env node
/**
 * Project Ink — Gate D v3 Targeted Remediation Verification
 *
 * Addresses ONLY the 3 remaining independent Gate D v2 findings (preserving accepted connected tour,
 * INK-16A clearance, P2, P3, and P5):
 *   1. P4 Working Waterfront gameplay composition (both south & reverse north views showing readable
 *      boats below the slim rail, grouped nets, crates, drying racks, workers & white/teal frontage).
 *   2. INK-16 Deck inspection: real Kestrel helicopter airborne pass (H key + ship telemetry),
 *      low waterline underside & shore-seam inspection (y = -5.8 m looking up at quay coping & seawall),
 *      and continuous motion recording of both -1110 walking approaches (west->east & east->west).
 *   3. INK-15 Pedestrian loops: tracks an identified Gate D market walker via __inkCrowdProbe()
 *      through >= 2 complete return loops (turnCount >= 4) with zero stall/car/roadway overlap,
 *      failing loudly if cycles are incomplete.
 *
 * Usage:
 *   node scripts/gate-d-v3-verify.mjs --port 3099 --out ../qa/ink/review/gate-d-v3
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
const OUT_DIR = path.resolve(WEB_DIR, getArg("--out", "../qa/ink/review/gate-d-v3"));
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
}

function assertCheck(failures, cond, message) {
  if (!cond) {
    failures.push(message);
    console.error(`[GATE-D-V3 FAIL] ${message}`);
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
  await page.getByPlaceholder("Your name").fill("GateDV3");
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForFunction(() => typeof window.northstarSet === "function", { timeout: 60000 });
  await page.waitForTimeout(2000);
}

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
    const stream = canvas.captureStream(24);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm;codecs=vp8";
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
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

async function startCanvasRecording(page, bps = 7_000_000) {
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
    window.__gateDV3Rec = { rec, chunks, stream };
    rec.start(400);
  }, bps);
}

async function stopCanvasRecording(page, outFile) {
  const b64 = await page.evaluate(async () => {
    const r = window.__gateDV3Rec;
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

async function walkToPoint(page, tx, tz, opts = {}) {
  const { arriveDist = 2.0, maxMs = 18000, sprint = true } = opts;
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
      if (!probe?.pose) break;
      const { x, z, yaw } = probe.pose;
      const dist = Math.hypot(tx - x, tz - z);
      if (dist <= arriveDist) break;
      const targetYaw = Math.atan2(-(tx - x), -(tz - z));
      const err = wrapAngle(targetYaw - yaw);
      await setKeys(Math.abs(err) < 0.55, sprint && dist > 4.5, err > 0.08, err < -0.08);
      await page.waitForTimeout(80);
    }
  } finally {
    await setKeys(false, false, false, false);
  }
}

async function turnWalkerToYaw(page, targetYaw) {
  let heldL = false, heldR = false;
  const setKeys = async (l, r) => {
    if (l !== heldL) { await (l ? page.keyboard.down("ArrowLeft") : page.keyboard.up("ArrowLeft")); heldL = l; }
    if (r !== heldR) { await (r ? page.keyboard.down("ArrowRight") : page.keyboard.up("ArrowRight")); heldR = r; }
  };
  try {
    for (let i = 0; i < 45; i++) {
      const probe = await page.evaluate(() => window.northstarProbe?.());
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
    p4QuayApproachesAndSightlines: {},
    ink16AirbornePassAndWaterline: {},
    ink15TrackedPedestrianLoops: {},
    capturedFiles: [],
    localErrors: [],
    failures,
  };

  try {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const bucket = { localErrors: [] };
    attachLoggers(page, bucket);
    await enterPlay(page, "slice");

    // =========================================================================
    // 1. P4 Working Waterfront Sightlines + Moving West->East & East->West Approaches
    // =========================================================================
    await page.evaluate(([yaw]) => {
      window.northstarView = undefined;
      window.northstarSet?.(431, -1110, 16.75, 0, "high", yaw);
    }, [EAST_YAW]);
    await page.waitForTimeout(2000);
    await page.locator("canvas").click({ position: { x: 960, y: 540 } });
    // Roll forward 1-2 m and brake so React uiPose syncs to the parked street location before pressing F
    await page.keyboard.down("w");
    await page.waitForTimeout(220);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await page.waitForTimeout(450);
    await page.keyboard.up("Space");
    await page.waitForTimeout(300);

    await warmCanvasRecorder(page);
    await startCanvasRecording(page, 8_000_000);

    // Record exact parked car pose before pressing F so east->west return walks to exact park coordinates!
    const carPark = await page.evaluate(() => window.northstarProbe?.()?.pose);
    const carX = carPark?.x ?? 433;
    const carZ = carPark?.z ?? -1110;
    // Exit car via F and walk WEST->EAST across -1110 onto the busy Working Coastal Quay!
    await page.keyboard.press("f");
    await page.waitForTimeout(650);
    await walkToPoint(page, 458, -1110, { arriveDist: 2.0, sprint: true });
    await walkToPoint(page, 479.0, -1110, { arriveDist: 1.8, sprint: true });

    // Walk SOUTH along the waterside promenade (x=478.5) so boats/hulls on left & nets/workers/frontage on right fill P4!
    await walkToPoint(page, 478.5, -1097, { arriveDist: 1.6, sprint: false });
    await turnWalkerToYaw(page, Math.PI);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-south-slice-1080p.png") });
    report.capturedFiles.push("p4-quay-south-slice-1080p.png");

    // Walk NORTH along the promenade (x=478.5) for P4 reverse view!
    await walkToPoint(page, 478.5, -1116, { arriveDist: 1.6, sprint: false });
    await turnWalkerToYaw(page, 0);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-reverse-north-slice-1080p.png") });
    report.capturedFiles.push("p4-quay-reverse-north-slice-1080p.png");

    // Verify waterside rail stops sea-walk
    await turnWalkerToYaw(page, EAST_YAW);
    await page.keyboard.down("w");
    await page.waitForTimeout(900);
    await page.keyboard.up("w");
    const railProbe = await page.evaluate(() => window.northstarProbe?.());

    // Walk EAST->WEST cleanly via (478.5, -1110) straight through the 12 m wide -1110 opening back to parked car!
    await walkToPoint(page, 478.5, -1110, { arriveDist: 1.8, sprint: true });
    await walkToPoint(page, 458, -1110, { arriveDist: 2.0, sprint: true });
    await walkToPoint(page, carX + 3.0, carZ, { arriveDist: 2.5, sprint: true });
    await page.waitForTimeout(700);
    const preReturn = await page.evaluate(() => window.northstarProbe?.()?.pose);
    await page.keyboard.press("f");
    await page.waitForTimeout(700);
    const backInCar = await page.evaluate(
      () => /W drive/i.test(document.body.innerText) || !(window.northstarProbe?.()?.walking ?? true),
    );

    const approachesVid = await stopCanvasRecording(page, path.join(OUT_DIR, "p4-quay-approaches-motion-1080p.webm"));
    report.capturedFiles.push(approachesVid.file);
    report.p4QuayApproachesAndSightlines = {
      railX: Number((railProbe?.pose?.x ?? 0).toFixed(2)),
      parkedCar: { x: Number(carX.toFixed(2)), z: Number(carZ.toFixed(2)) },
      returnedPose: preReturn ? { x: Number(preReturn.x.toFixed(2)), z: Number(preReturn.z.toFixed(2)) } : null,
      stoppedAtWatersideRail: (railProbe?.pose?.x ?? 999) < 483.8 && (railProbe?.pose?.x ?? 0) > 475,
      returnedToCarOffQuay: backInCar,
      video: approachesVid,
    };
    assertCheck(
      failures,
      report.p4QuayApproachesAndSightlines.stoppedAtWatersideRail && backInCar && approachesVid.gapsOver200ms === 0,
      `P4 quay approaches/rail check failed: ${JSON.stringify(report.p4QuayApproachesAndSightlines)}`,
    );
    console.log("[1/3] P4 quay approaches & sightlines complete:", JSON.stringify(report.p4QuayApproachesAndSightlines));

    // =========================================================================
    // 2. INK-16 Real Kestrel Airborne Pass + Low Waterline Underside & Shore Seam Inspection
    // =========================================================================
    // 2A. Low waterline underside & shore seam captures (camera at y = -5.8 m looking UP & IN at quay coping & seawall!)
    await page.evaluate(() => {
      window.northstarView = [494.5, -5.8, -1108, 483.5, -1.6, -1108];
    });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-waterline-underside-slice-1080p.png") });
    report.capturedFiles.push("p4-quay-waterline-underside-slice-1080p.png");

    await page.evaluate(() => {
      window.northstarView = [492, -4.6, -1159, 482, -2.0, -1148];
    });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-shore-seam-north-slice-1080p.png") });
    report.capturedFiles.push("p4-quay-shore-seam-north-slice-1080p.png");

    // 2B. Real Kestrel helicopter airborne pass along the quay waterfront!
    await page.evaluate(() => {
      window.northstarView = undefined;
      window.northstarSet?.(432, -1148, 16.75, 0, "high", Math.PI); // face south near north end of quay
    });
    await page.waitForTimeout(1500);
    await page.keyboard.press("h"); // launch Kestrel helicopter!
    await page.waitForTimeout(600);
    const heliOn = await page.evaluate(() => !!window.northstarProbe?.()?.ship);
    assertCheck(failures, heliOn, "Failed to enter Kestrel helicopter via H key");

    await startCanvasRecording(page, 8_000_000);
    const flightSamples = [];
    // Climb gently to ~14-22 m AGL & bank east out over the harbor channel, then sweep south past the quay wall & boats!
    await page.keyboard.down("Space"); // collective up
    await page.keyboard.down("d");     // bank east over quay/water
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(180);
      const s = await page.evaluate(() => window.northstarProbe?.()?.ship);
      if (s) flightSamples.push({ t: i * 180, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), agl: +s.agl.toFixed(1) });
    }
    await page.keyboard.up("Space");
    for (let i = 8; i < 16; i++) {
      await page.waitForTimeout(180);
      const s = await page.evaluate(() => window.northstarProbe?.()?.ship);
      if (s) flightSamples.push({ t: i * 180, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), agl: +s.agl.toFixed(1) });
    }
    await page.keyboard.up("d");

    // Sweep forward south along the quay waterfront at low-to-mid altitude!
    await page.keyboard.down("w");
    for (let i = 0; i < 24; i++) {
      await page.waitForTimeout(180);
      const s = await page.evaluate(() => window.northstarProbe?.()?.ship);
      if (s) flightSamples.push({ t: (18 + i) * 180, x: +s.x.toFixed(1), y: +s.y.toFixed(1), z: +s.z.toFixed(1), agl: +s.agl.toFixed(1) });
      if (i === 12) {
        await page.screenshot({ path: path.join(OUT_DIR, "p4-quay-airborne-pass-slice-1080p.png") });
        report.capturedFiles.push("p4-quay-airborne-pass-slice-1080p.png");
      }
    }
    await page.keyboard.up("w");
    const flightVid = await stopCanvasRecording(page, path.join(OUT_DIR, "p4-quay-airborne-pass-1080p.webm"));
    report.capturedFiles.push(flightVid.file);

    const maxAgl = flightSamples.length ? Math.max(...flightSamples.map((s) => s.agl)) : 0;
    const minZFlight = flightSamples.length ? Math.min(...flightSamples.map((s) => s.z)) : 0;
    const maxZFlight = flightSamples.length ? Math.max(...flightSamples.map((s) => s.z)) : 0;
    report.ink16AirbornePassAndWaterline = {
      helicopterEngaged: heliOn,
      sampleCount: flightSamples.length,
      maxAgl: Number(maxAgl.toFixed(2)),
      zSpan: [minZFlight, maxZFlight],
      flightVideo: flightVid,
      samples: flightSamples,
    };
    assertCheck(
      failures,
      heliOn && flightSamples.length >= 20 && maxAgl > 4 && flightVid.gapsOver200ms === 0,
      `INK-16 airborne helicopter pass failed: ${JSON.stringify(report.ink16AirbornePassAndWaterline)}`,
    );
    console.log("[2/3] INK-16 airborne helicopter pass & waterline underside complete:", JSON.stringify({ maxAgl, samples: flightSamples.length, video: flightVid }));

    // =========================================================================
    // 3. INK-15 Tracked Pedestrian Loops (>= 2 complete return loops / >= 4 turns!)
    // =========================================================================
    // Open a fresh clean ground session to observe an identified café-frontage walker complete >= 2 full loops!
    await ctx.close();
    const ctx2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page2 = await ctx2.newPage();
    attachLoggers(page2, bucket);
    await enterPlay(page2, "slice");

    // Park cleanly on north lane near x=330, z=-1159 (well clear of south sidewalk!) and frame the 312..346 café sidewalk
    await page2.evaluate(([yaw]) => {
      window.northstarSet?.(330, -1159, 16.75, 0, "high", yaw);
      window.northstarView = [329, 7.5, -1156, 329, 1.5, -1144];
    }, [EAST_YAW]);
    await page2.waitForTimeout(2000);

    const initialCrowd = await page2.evaluate(() => window.__inkCrowdProbe?.() ?? []);
    // Pick the south café-frontage walker (minX === 312, laneZ > -1155 -> south sidewalk!)
    const targetAgent =
      initialCrowd.find((a) => a.minX === 312 && a.laneZ > -1155) ??
      initialCrowd.find((a) => a.minX === 312) ??
      initialCrowd[0];
    assertCheck(failures, !!targetAgent, `No Gate D market walker found in __inkCrowdProbe()`);

    const startTurnCount = targetAgent ? targetAgent.turnCount : 0;
    const targetId = targetAgent ? targetAgent.id : -1;
    const loopTrace = [];
    const turnEvents = [];
    let lastTurnCount = startTurnCount;
    let conflicts = 0;

    // Known south café tables & rickshaw bay for automated overlap audit
    const CAFE_TABLES = [
      [317.5, -1141.4], [324.0, -1141.4], [332.5, -1141.4],
      [341.0, -1141.4], [374.0, -1140.5], [382.5, -1140.5],
    ];
    const RICKSHAW = [299.5, -1141.6];

    await warmCanvasRecorder(page2);
    await startCanvasRecording(page2, 5_500_000);
    const loopStartMs = Date.now();
    const MAX_LOOP_WAIT_MS = 125_000; // enough for >= 2 complete ~38-45 s loops with dwell!

    while (Date.now() - loopStartMs < MAX_LOOP_WAIT_MS) {
      const crowd = await page2.evaluate(() => window.__inkCrowdProbe?.() ?? []);
      const cur = crowd.find((a) => a.id === targetId);
      if (cur) {
        const deltaTurns = cur.turnCount - startTurnCount;
        const completed = Math.floor(deltaTurns / 2);
        const tMs = Date.now() - loopStartMs;

        // Audit zero overlap with roadway, café tables, rickshaw, and parked car (330, -1159)
        const inRoadway = cur.z > -1162.5 && cur.z < -1147.5;
        const hitsTable = CAFE_TABLES.some(([tx, tz]) => Math.hypot(cur.x - tx, cur.z - tz) < 1.15);
        const hitsRickshaw = Math.hypot(cur.x - RICKSHAW[0], cur.z - RICKSHAW[1]) < 1.8;
        const hitsCar = Math.hypot(cur.x - 330, cur.z - -1159) < 3.0;
        if (inRoadway || hitsTable || hitsRickshaw || hitsCar) {
          conflicts++;
        }

        if (cur.turnCount > lastTurnCount) {
          lastTurnCount = cur.turnCount;
          turnEvents.push({ tMs, turnNumber: deltaTurns, x: cur.x, z: cur.z, nextTx: cur.tx });
          console.log(`[INK-15] Walker #${targetId} turn ${deltaTurns} at (${cur.x}, ${cur.z}) -> next tx=${cur.tx} (t=${(tMs / 1000).toFixed(1)}s)`);
        }
        loopTrace.push({ tMs, x: cur.x, z: cur.z, yaw: cur.yaw, turns: deltaTurns, loops: completed });
        if (completed >= 2) break;
      }
      await page2.waitForTimeout(250);
    }

    const loopsVid = await stopCanvasRecording(page2, path.join(OUT_DIR, "ink15-pedestrian-loops-1080p.webm"));
    report.capturedFiles.push(loopsVid.file);
    const finalTurns = lastTurnCount - startTurnCount;
    const completedLoops = Math.floor(finalTurns / 2);
    const xs = loopTrace.map((p) => p.x);
    report.ink15TrackedPedestrianLoops = {
      trackedAgentId: targetId,
      corridor: targetAgent ? { minX: targetAgent.minX, maxX: targetAgent.maxX, laneZ: targetAgent.laneZ } : null,
      observedTurns: finalTurns,
      completedLoops,
      xRangeObserved: xs.length ? [Math.min(...xs), Math.max(...xs)] : null,
      overlapConflicts: conflicts,
      turnEvents,
      sampleCount: loopTrace.length,
      video: loopsVid,
    };

    assertCheck(
      failures,
      completedLoops >= 2 && finalTurns >= 4,
      `INK-15 tracked walker #${targetId} completed only ${completedLoops} loops (${finalTurns} turns), required >= 2 loops`,
    );
    assertCheck(
      failures,
      conflicts === 0,
      `INK-15 tracked walker #${targetId} had ${conflicts} overlap conflicts with stalls/car/roadway`,
    );
    assertCheck(
      failures,
      loopsVid.pixelWidth === 1920 && loopsVid.pixelHeight === 1080 && loopsVid.gapsOver200ms === 0,
      `INK-15 loops video failed continuity: ${JSON.stringify(loopsVid)}`,
    );
    console.log("[3/3] INK-15 tracked pedestrian loops complete:", JSON.stringify({
      id: targetId,
      completedLoops,
      observedTurns: finalTurns,
      conflicts,
      video: loopsVid,
    }));

    report.localErrors.push(...bucket.localErrors);
    await ctx2.close();
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local console/page errors: ${report.localErrors.join(" | ")}`);
  fs.writeFileSync(path.join(OUT_DIR, "gate-d-v3-metrics.json"), JSON.stringify(report, null, 2));
  console.log(`[GATE-D-V3] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("[GATE-D-V3 FATAL]", err);
  process.exit(1);
});
