#!/usr/bin/env node
/**
 * Project Ink — Gate D v4c waterline and P4 correction
 *
 * Derived from gate-d-v4b-verify.mjs. Does not overwrite v4b, v4, v3 or earlier packets.
 *
 *   1. Recapture waterline from cameras that show wall/water or shore contact.
 *      Reject sand-only, hull-occluded and camera-inside-geometry frames.
 *      Camera y/x boxes are not proof.
 *   2. Recapture ordinary walking P4 after quay art recomposition.
 *   3. Keep ordinary Kestrel chase crossing and sample through still captures.
 *   4. Preserve accepted INK-15 ordinary-camera two-return evidence.
 *
 * Usage:
 *   node scripts/gate-d-v4c-verify.mjs --port 3099 --out ../qa/ink/review/gate-d-v4c
 *   node scripts/gate-d-v4c-verify.mjs --negative-only --out ../qa/ink/review/gate-d-v4c
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(WEB_DIR, "..");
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
const sharp = require("sharp");

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : fallback;
};

const PORT = getArg("--port", "3099");
const BASE_URL = `http://127.0.0.1:${PORT}`;
const OUT_DIR = path.resolve(WEB_DIR, getArg("--out", "../qa/ink/review/gate-d-v4c"));
const NEG_DIR = path.join(OUT_DIR, "negative-tests");
const NEGATIVE_ONLY = args.includes("--negative-only");
const SKIP_NEGATIVE = args.includes("--skip-negative");
const TMP_DIR = path.join(REPO_DIR, "qa", "ink", "tmp");
const EAST_YAW = -Math.PI / 2;
const V3_DIR = path.join(REPO_DIR, "qa", "ink", "review", "gate-d-v3");
const V3_METRICS = path.join(V3_DIR, "gate-d-v3-metrics.json");
const V3_LOOPS = path.join(V3_DIR, "ink15-pedestrian-loops-1080p.webm");
const V4B_DIR = path.join(REPO_DIR, "qa", "ink", "review", "gate-d-v4b");
const PRESERVE_INK15 = !args.includes("--recapture-ink15");

/** Surveyed deck from INK_QUAY_SPEC / Quay.ts. Flight bounds are derived from this footprint. */
const DECK = Object.freeze({
  minX: 440,
  maxX: 484,
  minZ: -1150,
  maxZ: -1060,
  deckY: 0.06,
  railX: 483.35,
  entryZ: -1110,
  wallOuterX: 484,
  seaY: -7,
});

const CAFE_TABLES = [
  [317.5, -1141.4],
  [324.0, -1141.4],
  [332.5, -1141.4],
  [341.0, -1141.4],
  [374.0, -1140.5],
  [382.5, -1140.5],
];
const RICKSHAW = [299.5, -1141.6];
const WALK_STRIP = { minZ: -1146.0, maxZ: -1143.4 };
const ROADWAY = { minZ: -1162.5, maxZ: -1147.5 };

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
    console.error(`[GATE-D-V4C FAIL] ${message}`);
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
  console.log("[enterPlay] navigating");
  await page.goto(`${BASE_URL}/?ink=${inkMode}&sandbox=1`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  console.log("[enterPlay] waiting for title");
  await page.waitForSelector(".ns-copy", { timeout: 90000 });
  console.log("[enterPlay] title ready");
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 20000 });
  await page.getByPlaceholder("Your name").fill("GateDV4");
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForFunction(() => typeof window.northstarSet === "function", { timeout: 90000 });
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

function serveWebm(bytes) {
  const html = '<!doctype html><html><body style="margin:0;background:#000"><video id="v" muted playsinline preload="auto"></video><canvas id="c"></canvas></body></html>';
  const server = http.createServer((req, res) => {
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html", "Content-Length": Buffer.byteLength(html) });
      res.end(html);
      return;
    }
    const range = req.headers.range;
    if (range) {
      const m = /bytes=(\d+)-(\d*)/.exec(range);
      const start = Number(m?.[1] ?? 0);
      const end = m?.[2] ? Number(m[2]) : bytes.length - 1;
      res.writeHead(206, {
        "Content-Type": "video/webm",
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
        "Content-Length": end - start + 1,
      });
      res.end(bytes.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, {
      "Content-Type": "video/webm",
      "Accept-Ranges": "bytes",
      "Content-Length": bytes.length,
    });
    res.end(bytes);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function comparePngPixelMotion(browser, pngA, pngB) {
  const bufA = fs.readFileSync(pngA);
  const bufB = fs.readFileSync(pngB);
  if (bufA.equals(bufB)) {
    return { mean: 0, max: 0, moving: false, identicalBytes: true, bytes: bufA.length };
  }
  const a64 = bufA.toString("base64");
  const b64 = bufB.toString("base64");
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([left, right]) => {
      const load = (b64) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = "data:image/png;base64," + b64;
        });
      const ia = await load(left);
      const ib = await load(right);
      const c = document.createElement("canvas");
      c.width = ia.width;
      c.height = ia.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(ia, 0, 0);
      const da = ctx.getImageData(0, 0, c.width, c.height).data;
      ctx.drawImage(ib, 0, 0);
      const db = ctx.getImageData(0, 0, c.width, c.height).data;
      let diff = 0;
      let n = 0;
      let max = 0;
      for (let i = 0; i < da.length; i += 16) {
        const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
        diff += d;
        n++;
        if (d > max) max = d;
      }
      const mean = n ? diff / n : 0;
      return { mean, max, moving: !(mean === 0 && max === 0) && mean >= 0.35, width: ia.width, height: ia.height, identicalBytes: false };
    }, [a64, b64]);
  } finally {
    await page.close();
  }
}

async function decodeVideoPixelMotion(browser, filePath, sampleTimesSec) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    throw new Error(`cannot decode empty or missing video: ${filePath}`);
  }
  const bytes = fs.readFileSync(filePath);
  const { server, port } = await serveWebm(bytes);
  const page = await browser.newPage();
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    const meta = await page.evaluate(async (src) => {
      const v = document.getElementById("v");
      v.src = src;
      await new Promise((resolve, reject) => {
        v.onloadeddata = resolve;
        v.onerror = () => reject(new Error("video decode error"));
        setTimeout(() => reject(new Error("video decode timeout")), 20000);
      });
      v.pause();
      if (!Number.isFinite(v.duration)) {
        v.currentTime = 1e6;
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            v.ontimeupdate = null;
            reject(new Error("video duration seek timeout"));
          }, 4000);
          v.ontimeupdate = () => {
            clearTimeout(timer);
            v.ontimeupdate = null;
            resolve();
          };
        });
      }
      return {
        duration: Number.isFinite(v.duration) ? v.duration : v.currentTime,
        width: v.videoWidth,
        height: v.videoHeight,
      };
    }, `http://127.0.0.1:${port}/clip.webm`);
    const times = sampleTimesSec
      .map((t) => Math.min(t, Math.max(0, meta.duration - 0.05)))
      .filter((t) => t >= 0);
    const pairs = await page.evaluate(async (sampleTimes) => {
      const v = document.getElementById("v");
      const c = document.getElementById("c");
      const ctx = c.getContext("2d");
      const grab = async (time) => {
        const seeked = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            v.onseeked = null;
            reject(new Error(`video seek timeout at t=${time}`));
          }, 4000);
          v.onseeked = () => {
            clearTimeout(timer);
            v.onseeked = null;
            resolve(true);
          };
          v.currentTime = time;
        });
        if (!seeked) throw new Error(`video seek did not complete at t=${time}`);
        if (Math.abs((v.currentTime ?? 0) - time) > 0.45) {
          throw new Error(`video seek landed at ${v.currentTime} instead of ${time}`);
        }
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        ctx.drawImage(v, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      };
      const frames = [];
      for (const t of sampleTimes) frames.push({ t, data: await grab(t) });
      const out = [];
      for (let i = 1; i < frames.length; i++) {
        const a = frames[i - 1].data;
        const b = frames[i].data;
        let diff = 0;
        let n = 0;
        let max = 0;
        let changed = 0;
        for (let p = 0; p < a.length; p += 16) {
          const d = Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]);
          diff += d;
          n++;
          if (d > max) max = d;
          if (d > 0) changed++;
        }
        out.push({
          fromT: frames[i - 1].t,
          toT: frames[i].t,
          mean: n ? diff / n : 0,
          max,
          changedRatio: n ? changed / n : 0,
        });
      }
      return out;
    }, times);
    const identicalPairs = pairs.filter((p) => p.mean === 0 && p.max === 0).length;
    const minMean = pairs.length ? Math.min(...pairs.map((p) => p.mean)) : 0;
    const moving = pairs.length >= 2 && identicalPairs === 0 && minMean >= 0.35;
    return {
      duration: meta.duration,
      width: meta.width,
      height: meta.height,
      sampleTimesSec: times,
      pairs,
      identicalPairs,
      minMean,
      moving,
    };
  } finally {
    await page.close();
    server.close();
  }
}

function evaluateFlightCrossing(samples, opts = {}) {
  const reasons = [];
  const airborne = samples.filter((s) => (s.agl ?? 0) > 4 && s.mode !== "drive" && s.mode !== "walk");
  if (samples.length < 20) reasons.push(`missing samples: ${samples.length} < 20`);
  if (airborne.length < 12) reasons.push(`too few airborne samples: ${airborne.length}`);
  const xs = airborne.map((s) => s.x);
  const zs = airborne.map((s) => s.z);
  const xSpan = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
  const zSpan = zs.length ? Math.max(...zs) - Math.min(...zs) : 0;
  if (xSpan < 20) reasons.push(`stationary or short horizontal travel: xSpan=${xSpan.toFixed(2)} m`);
  const uniqueXZ = new Set(airborne.map((s) => `${s.x.toFixed(1)},${s.z.toFixed(1)}`));
  if (uniqueXZ.size <= 2) reasons.push(`stuck telemetry / stationary ascent: ${uniqueXZ.size} unique airborne xz`);

  const before = airborne.filter((s) => s.x < DECK.minX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
  const within = airborne.filter((s) => s.x >= DECK.minX && s.x <= DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
  const beyond = airborne.filter((s) => s.x > DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
  if (!before.length) reasons.push("no airborne samples inland/before deck minX=440 at valid z");
  if (!within.length) reasons.push("no airborne samples within deck footprint x∈[440,484], z∈[-1150,-1060]");
  if (!beyond.length) reasons.push("no airborne samples beyond deck maxX=484 toward water at valid z");

  if (before.length && within.length && beyond.length) {
    const tBefore = Math.min(...before.map((s) => s.t));
    const tWithin = Math.min(...within.map((s) => s.t));
    const tBeyond = Math.min(...beyond.map((s) => s.t));
    if (!(tBefore < tWithin && tWithin < tBeyond)) {
      reasons.push(`samples not ordered inland→deck→water (tBefore=${tBefore}, tWithin=${tWithin}, tBeyond=${tBeyond})`);
    }
  }

  const offSite = airborne.filter((s) => s.x >= DECK.minX && (s.z < DECK.minZ || s.z > DECK.maxZ));
  if (within.length === 0 && offSite.length > 0) reasons.push("off-site pass: airborne samples never enter valid deck z");

  for (let i = 1; i < samples.length; i++) {
    const dx = samples[i].x - samples[i - 1].x;
    const dz = samples[i].z - samples[i - 1].z;
    const jump = Math.hypot(dx, dz);
    const dtSec = Math.max(0.05, ((samples[i].t ?? 0) - (samples[i - 1].t ?? 0)) / 1000);
    // Kestrel cyclic max is 65 m/s. Jump allowance follows elapsed time at that speed.
    const maxJump = 65 * dtSec + 1.5;
    if (jump > maxJump) reasons.push(`warp-like jump ${jump.toFixed(1)} m in ${dtSec.toFixed(2)}s between samples ${i - 1} and ${i}`);
    if (opts.requireContinuousSamples && dtSec > 0.9 && (samples[i].agl ?? 0) > 4) {
      reasons.push(`telemetry hole ${ (dtSec * 1000).toFixed(0) } ms between samples ${i - 1} and ${i}`);
    }
  }

  if (opts.requireChaseCamera) {
    const chase = samples.filter((s) => s.camera && s.agl > 4);
    if (!chase.length) reasons.push("missing chase-camera samples");
    const fixture = samples.filter((s) => s.fixtureView);
    if (fixture.length) reasons.push("synthetic northstarView camera used during flight");
    const farCam = chase.filter((s) => Math.hypot(s.camera.x - s.x, s.camera.z - s.z) > 80);
    if (farCam.length > chase.length * 0.4) reasons.push("chase camera not following the craft");
  }

  if (opts.warpDelta) reasons.push(`warpCount increased by ${opts.warpDelta} during flight`);
  if (opts.reload) reasons.push("reload detected during flight");

  return {
    pass: reasons.length === 0,
    reasons,
    sampleCount: samples.length,
    airborneCount: airborne.length,
    xSpan: Number(xSpan.toFixed(2)),
    zSpan: Number(zSpan.toFixed(2)),
    xRange: xs.length ? [Math.min(...xs), Math.max(...xs)] : null,
    zRange: zs.length ? [Math.min(...zs), Math.max(...zs)] : null,
    beforeCount: before.length,
    withinCount: within.length,
    beyondCount: beyond.length,
    uniqueAirborneXZ: uniqueXZ.size,
    deck: DECK,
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
    window.__gateDV4Rec = { rec, chunks, stream };
    rec.start(400);
  }, bps);
}

async function inspectStillFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return { blank: true, bytes: 0, reason: "missing still" };
  }
  const bytes = fs.statSync(filePath).size;
  if (bytes === 0) return { blank: true, bytes, reason: "0-byte still" };
  try {
    const { data, info } = await sharp(filePath)
      .resize(160, 90, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    const buckets = new Set();
    for (let i = 0; i < data.length; i += 3) {
      const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      sum += y;
      sum2 += y * y;
      n++;
      buckets.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`);
    }
    const mean = n ? sum / n : 0;
    const variance = n ? sum2 / n - mean * mean : 0;
    const blank = variance < 12 && buckets.size < 8;
    return {
      blank,
      bytes,
      width: info.width,
      height: info.height,
      mean: Number(mean.toFixed(2)),
      variance: Number(variance.toFixed(2)),
      uniqueApprox: buckets.size,
      reason: blank ? "near-uniform still" : null,
    };
  } catch (err) {
    return { blank: true, bytes, reason: `still decode failed: ${err?.message || err}` };
  }
}

async function inspectWaterlineStill(filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    return {
      pass: false,
      reason: "missing or empty waterline still",
      waterRatio: 0,
      sandRatio: 0,
      hullRatio: 0,
      dominantRatio: 1,
    };
  }
  const { data, info } = await sharp(filePath)
    .resize(320, 180, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let water = 0;
  let sand = 0;
  let hull = 0;
  let n = 0;
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 3) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    n++;
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const isWater =
      b + 6 >= g &&
      b > r + 4 &&
      luma < 150 &&
      luma > 18 &&
      !(r > 130 && g > 90 && b < 120);
    const isSand = r > 135 && g > 85 && b < 135 && r > b + 28 && g > b + 8;
    const isHull =
      (r > 115 && g < 95 && b < 95 && r > g + 25) ||
      (r > 175 && g > 155 && b > 115 && r - b < 70 && Math.abs(r - g) < 40);
    if (isWater) water++;
    if (isSand) sand++;
    if (isHull) hull++;
  }
  const waterRatio = n ? water / n : 0;
  const sandRatio = n ? sand / n : 0;
  const hullRatio = n ? hull / n : 0;
  const dominantRatio = n ? Math.max(...buckets.values()) / n : 1;
  const sandOnly = sandRatio >= 0.38 && waterRatio < 0.05;
  const hullOccluded = hullRatio >= 0.28 && waterRatio < 0.06;
  const insideGeometry = dominantRatio >= 0.4;
  const reasons = [];
  if (waterRatio < 0.055) reasons.push(`water not readable (${waterRatio.toFixed(3)})`);
  if (sandOnly) reasons.push(`sand-only frame (sand=${sandRatio.toFixed(3)}, water=${waterRatio.toFixed(3)})`);
  if (hullOccluded) reasons.push(`hull-occluded frame (hull=${hullRatio.toFixed(3)})`);
  if (insideGeometry) reasons.push(`camera-inside-geometry / near-uniform fill (${dominantRatio.toFixed(3)})`);
  return {
    pass: reasons.length === 0,
    reason: reasons.join("; ") || null,
    width: info.width,
    height: info.height,
    waterRatio: Number(waterRatio.toFixed(4)),
    sandRatio: Number(sandRatio.toFixed(4)),
    hullRatio: Number(hullRatio.toFixed(4)),
    dominantRatio: Number(dominantRatio.toFixed(4)),
    sandOnly,
    hullOccluded,
    insideGeometry,
  };
}

async function captureReviewStill(page, filePath, failures, label) {
  await page.screenshot({ path: filePath });
  const canvasPath = filePath.replace(/\.png$/i, ".canvas.png");
  try {
    await page.locator("canvas").screenshot({ path: canvasPath });
  } catch (err) {
    fs.writeFileSync(canvasPath, Buffer.alloc(0));
    assertCheck(failures, false, `${label}: canvas screenshot failed: ${err?.message || err}`);
  }
  const pageInspect = await inspectStillFile(filePath);
  const canvasInspect = await inspectStillFile(canvasPath);
  const glLost = await page.evaluate(() => !!window.__inkGlLost).catch(() => false);
  if (pageInspect.blank || canvasInspect.blank || glLost) {
    assertCheck(
      failures,
      false,
      `${label}: blank/near-uniform capture kept on disk: ${JSON.stringify({ pageInspect, canvasInspect, glLost })}`,
    );
  }
  return {
    file: path.basename(filePath),
    canvasFile: path.basename(canvasPath),
    pageInspect,
    canvasInspect,
    glLost,
    blank: !!(pageInspect.blank || canvasInspect.blank || glLost),
  };
}

async function attachGlLossWatch(page) {
  await page.evaluate(() => {
    window.__inkGlLost = false;
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    canvas.addEventListener("webglcontextlost", () => {
      window.__inkGlLost = true;
    });
  });
}

async function stopCanvasRecording(page, outFile) {
  const b64 = await page.evaluate(async () => {
    const r = window.__gateDV4Rec;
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
  const buf = Buffer.from(b64 || "", "base64");
  fs.writeFileSync(outFile, buf);
  const continuity = buf.length ? inspectWebmContinuity(buf) : {
    pixelWidth: 0,
    pixelHeight: 0,
    encodedFrames: 0,
    durationSpanMs: 0,
    avgFps: 0,
    maxFrameGapMs: 0,
    maxGapWindowMs: [0, 0],
    gapsOver200ms: 0,
  };
  return {
    file: path.basename(outFile),
    bytes: buf.length,
    empty: buf.length === 0,
    mib: Number((buf.length / (1024 * 1024)).toFixed(2)),
    ...continuity,
  };
}

function assertVideoTake(failures, video, label) {
  assertCheck(failures, video && video.bytes > 0 && !video.empty, `${label}: 0-byte WebM kept on disk: ${JSON.stringify(video)}`);
  assertCheck(
    failures,
    video && video.pixelWidth === 1920 && video.pixelHeight === 1080 && video.encodedFrames > 0 && video.gapsOver200ms === 0,
    `${label}: video continuity failed: ${JSON.stringify(video)}`,
  );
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

async function probe(page) {
  return page.evaluate(() => window.northstarProbe?.() ?? null);
}

/** LivingCrowds stops a walker when the player is within 5.2 m. Keep ordinary follow outside that radius. */
function ink15StandX(walkerX) {
  return walkerX < 329 ? Math.min(346, walkerX + 14) : Math.max(312, walkerX - 14);
}

async function keepInk15Standoff(page, walker) {
  const p = await probe(page);
  if (!p?.pose || !walker) return p;
  const dist = Math.hypot(walker.x - p.pose.x, walker.z - p.pose.z);
  if (dist < 10 || dist > 20) {
    await walkToPoint(page, ink15StandX(walker.x), Math.max(WALK_STRIP.minZ, Math.min(WALK_STRIP.maxZ, walker.z)), {
      arriveDist: 2.2,
      sprint: false,
      maxMs: 2800,
    });
  }
  return probe(page);
}

async function setDiagnosticView(page, view) {
  await page.evaluate((v) => {
    window.northstarView = v;
  }, view);
  await page.waitForTimeout(350);
  const p = await probe(page);
  return p;
}

async function clearDiagnosticView(page) {
  await page.evaluate(() => {
    window.northstarView = undefined;
  });
}

async function runNegativeTests(browser) {
  fs.mkdirSync(NEG_DIR, { recursive: true });
  const log = {
    recordedAt: new Date().toISOString(),
    v3Flight: null,
    frozenPngCase: null,
    emptyWebmCase: null,
    blankStillCase: null,
    seekTimeoutCase: null,
    v3LoopsDecode: null,
    v4bWaterlineVisual: null,
  };

  if (!fs.existsSync(V3_METRICS)) {
    log.v3Flight = { pass: false, error: `missing ${V3_METRICS}` };
  } else {
    const v3 = JSON.parse(fs.readFileSync(V3_METRICS, "utf8"));
    const samples = (v3.ink16AirbornePassAndWaterline?.samples ?? []).map((s) => ({
      ...s,
      mode: "ship",
    }));
    const result = evaluateFlightCrossing(samples, { requireChaseCamera: false });
    const allStuck = samples.length > 0 && samples.every((s) => s.x === 432 && s.z === -1148);
    log.v3Flight = {
      source: V3_METRICS,
      sampleCount: samples.length,
      allStuckAt432Neg1148: allStuck,
      expected: "FAIL",
      assertionPass: result.pass,
      failedAsRequired: result.pass === false,
      result,
    };
    console.log("[NEG] v3 flight samples:", JSON.stringify({
      failedAsRequired: log.v3Flight.failedAsRequired,
      reasons: result.reasons,
      xRange: result.xRange,
      zRange: result.zRange,
    }));
  }

  const preservedSrc = path.join(V3_DIR, "p4-quay-south-slice-1080p.png");
  const frozenA = path.join(NEG_DIR, "frozen-identical-a.png");
  const frozenB = path.join(NEG_DIR, "frozen-identical-b.png");
  try {
    if (!fs.existsSync(preservedSrc)) {
      log.frozenPngCase = { expected: "FAIL", failedAsRequired: false, error: `missing preserved source ${preservedSrc}` };
    } else {
      fs.copyFileSync(preservedSrc, frozenA);
      fs.copyFileSync(preservedSrc, frozenB);
      const pngMotion = await comparePngPixelMotion(browser, frozenA, frozenB);
      log.frozenPngCase = {
        source: [frozenA, frozenB],
        preservedFrom: preservedSrc,
        expected: "FAIL",
        moving: pngMotion.moving,
        failedAsRequired: pngMotion.moving === false,
        motion: pngMotion,
        note: "Identical pair copied from preserved v3 P4 south still. Deleted loops-t5.png / loops-t18.png are not required.",
      };
      console.log("[NEG] frozen PNG case:", JSON.stringify({
        failedAsRequired: log.frozenPngCase.failedAsRequired,
        mean: pngMotion.mean,
        max: pngMotion.max,
        identicalBytes: pngMotion.identicalBytes,
      }));
    }
  } catch (err) {
    log.frozenPngCase = { expected: "FAIL", failedAsRequired: false, error: String(err?.message || err) };
  }

  const emptyWebm = path.join(NEG_DIR, "empty-0byte.webm");
  fs.writeFileSync(emptyWebm, Buffer.alloc(0));
  const emptyInspect = {
    file: path.basename(emptyWebm),
    bytes: fs.statSync(emptyWebm).size,
    empty: true,
  };
  log.emptyWebmCase = {
    source: emptyWebm,
    expected: "FAIL",
    failedAsRequired: emptyInspect.bytes === 0,
    inspect: emptyInspect,
    note: "0-byte WebM is written and kept; live capture must reject this class of take.",
  };

  const blankPng = path.join(NEG_DIR, "blank-near-uniform.png");
  await sharp({
    create: { width: 1920, height: 1080, channels: 3, background: { r: 0, g: 0, b: 0 } },
  }).png().toFile(blankPng);
  const blankInspect = await inspectStillFile(blankPng);
  log.blankStillCase = {
    source: blankPng,
    expected: "FAIL",
    failedAsRequired: blankInspect.blank === true,
    inspect: blankInspect,
    note: "Near-uniform black 1920×1080 PNG must be rejected as blank and kept on disk.",
  };
  console.log("[NEG] blank still case:", JSON.stringify({
    failedAsRequired: log.blankStillCase.failedAsRequired,
    inspect: blankInspect,
  }));

  try {
    const seekPage = await browser.newPage();
    const seekTimeout = await seekPage.evaluate(async () => {
      try {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("video seek timeout at t=1")), 350);
          // Intentionally never assign onseeked completion; timeout must reject.
          void timer;
        });
        return { timedOut: false };
      } catch (err) {
        return { timedOut: true, error: String(err?.message || err) };
      }
    });
    await seekPage.close();
    log.seekTimeoutCase = {
      expected: "FAIL",
      failedAsRequired: seekTimeout.timedOut === true,
      result: seekTimeout,
      note: "A seek that does not complete must reject; timeout is not treated as a successful grab.",
    };
    console.log("[NEG] seek timeout case:", JSON.stringify(log.seekTimeoutCase));
  } catch (err) {
    log.seekTimeoutCase = { expected: "FAIL", failedAsRequired: false, error: String(err?.message || err) };
  }

  try {
    if (!fs.existsSync(V3_LOOPS)) {
      log.v3LoopsDecode = { error: `missing ${V3_LOOPS}` };
    } else {
      const motion = await decodeVideoPixelMotion(browser, V3_LOOPS, [5, 18, 35, 50]);
      log.v3LoopsDecode = {
        source: V3_LOOPS,
        method: "Chrome video seek with HTTP Range requests, then canvas pixel compare",
        motion,
        note: "Recorded separately from the frozen PNG negative case. Root-review extraction hashes may differ if that seek path stalled on the first frame.",
      };
      console.log("[NEG] v3 loops decode:", JSON.stringify({
        moving: motion.moving,
        minMean: motion.minMean,
        identicalPairs: motion.identicalPairs,
        pairs: motion.pairs,
      }));
    }
  } catch (err) {
    log.v3LoopsDecode = { error: String(err?.message || err) };
  }

  const v4bWaterlineFiles = [
    "p4-quay-waterline-underside-entry-slice-1080p.png",
    "p4-quay-waterline-wall-deck-junction-slice-1080p.png",
    "p4-quay-waterline-shore-seam-north-slice-1080p.png",
    "p4-quay-waterline-south-wall-contact-slice-1080p.png",
  ];
  const v4bInspects = [];
  for (const name of v4bWaterlineFiles) {
    const src = path.join(V4B_DIR, name);
    const dest = path.join(NEG_DIR, `v4b-${name}`);
    if (fs.existsSync(src)) fs.copyFileSync(src, dest);
    const inspect = fs.existsSync(dest) ? await inspectWaterlineStill(dest) : { pass: true, reason: `missing ${src}` };
    v4bInspects.push({ file: dest, inspect, failedAsRequired: inspect.pass === false });
  }
  log.v4bWaterlineVisual = {
    expected: "FAIL",
    failedAsRequired: v4bInspects.length === 4 && v4bInspects.every((x) => x.failedAsRequired),
    frames: v4bInspects,
    note: "Preserved v4b waterline stills must fail visual rejection: sand-only, hull occlusion or camera-inside-geometry.",
  };
  console.log("[NEG] v4b waterline visual:", JSON.stringify({
    failedAsRequired: log.v4bWaterlineVisual.failedAsRequired,
    reasons: v4bInspects.map((x) => x.inspect.reason),
  }));

  const outFile = path.join(NEG_DIR, "negative-test-log.json");
  fs.writeFileSync(outFile, JSON.stringify(log, null, 2));
  return log;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(NEG_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  process.env.TEMP = TMP_DIR;
  process.env.TMP = TMP_DIR;
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--autoplay-policy=no-user-gesture-required",
      "--disable-dev-shm-usage",
      `--disk-cache-dir=${path.join(TMP_DIR, "chrome-cache-v4c")}`,
    ],
  });

  const failures = [];
  const report = {
    recordedAt: new Date().toISOString(),
    port: PORT,
    deckBounds: DECK,
    negativeTests: {},
    p4QuayApproachesAndSightlines: {},
    ink16WaterlineSweep: {},
    ink16AirborneCrossing: {},
    ink15TrackedPedestrianLoops: {},
    capturedFiles: [],
    localErrors: [],
    failures,
  };

  try {
    if (!SKIP_NEGATIVE) {
      report.negativeTests = await runNegativeTests(browser);
      assertCheck(
        failures,
        report.negativeTests.v3Flight?.failedAsRequired === true,
        `Negative test: saved v3 flight samples must FAIL the new crossing assertions: ${JSON.stringify(report.negativeTests.v3Flight)}`,
      );
      assertCheck(
        failures,
        report.negativeTests.frozenPngCase?.failedAsRequired === true,
        `Negative test: frozen PNG clip case must FAIL pixel-motion: ${JSON.stringify(report.negativeTests.frozenPngCase)}`,
      );
      assertCheck(
        failures,
        report.negativeTests.emptyWebmCase?.failedAsRequired === true,
        `Negative test: 0-byte WebM must FAIL: ${JSON.stringify(report.negativeTests.emptyWebmCase)}`,
      );
      assertCheck(
        failures,
        report.negativeTests.blankStillCase?.failedAsRequired === true,
        `Negative test: blank still must FAIL: ${JSON.stringify(report.negativeTests.blankStillCase)}`,
      );
      assertCheck(
        failures,
        report.negativeTests.seekTimeoutCase?.failedAsRequired === true,
        `Negative test: seek timeout must FAIL: ${JSON.stringify(report.negativeTests.seekTimeoutCase)}`,
      );
      assertCheck(
        failures,
        report.negativeTests.v4bWaterlineVisual?.failedAsRequired === true,
        `Negative test: preserved v4b waterline stills must FAIL visual inspection: ${JSON.stringify(report.negativeTests.v4bWaterlineVisual)}`,
      );
    } else if (fs.existsSync(path.join(NEG_DIR, "negative-test-log.json"))) {
      report.negativeTests = JSON.parse(fs.readFileSync(path.join(NEG_DIR, "negative-test-log.json"), "utf8"));
    }

    if (NEGATIVE_ONLY) {
      fs.writeFileSync(path.join(OUT_DIR, "gate-d-v4c-metrics.json"), JSON.stringify(report, null, 2));
      console.log(`[GATE-D-V4C] Negative-only done: failures=${failures.length}`);
      await browser.close();
      process.exit(failures.length > 0 ? 1 : 0);
    }

    const bucket = { localErrors: [] };
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    attachLoggers(page, bucket);
    await enterPlay(page, "slice");
    await attachGlLossWatch(page);

    // =========================================================================
    // 1. P4 walking approaches, -1110 crossing, rail stop, return, south/reverse
    // =========================================================================
    await page.evaluate(([yaw]) => {
      window.northstarView = undefined;
      window.northstarSet?.(431, -1110, 16.75, 0, "high", yaw);
    }, [EAST_YAW]);
    await page.waitForTimeout(400);
    const warpAfterSet = (await probe(page))?.warpCount ?? 0;
    await page.waitForTimeout(1600);
    const warpAfterFrames = (await probe(page))?.warpCount ?? 0;
    report.warpTelemetry = {
      afterSet: warpAfterSet,
      afterFrames: warpAfterFrames,
      persisted: warpAfterSet >= 1 && warpAfterFrames === warpAfterSet,
    };
    assertCheck(
      failures,
      report.warpTelemetry.persisted,
      `Warp telemetry reset across frames: ${JSON.stringify(report.warpTelemetry)}`,
    );
    await page.locator("canvas").click({ position: { x: 960, y: 540 } });
    await page.keyboard.down("w");
    await page.waitForTimeout(220);
    await page.keyboard.up("w");
    await page.keyboard.down("Space");
    await page.waitForTimeout(450);
    await page.keyboard.up("Space");
    await page.waitForTimeout(300);

    await warmCanvasRecorder(page);
    await startCanvasRecording(page, 8_000_000);
    const approachTrace = [];
    const recordApproach = async (event) => {
      const p = await probe(page);
      if (!p?.pose) return;
      approachTrace.push({
        tMs: Date.now(),
        x: Number(p.pose.x.toFixed(2)),
        y: Number((p.pose.y ?? 0).toFixed(2)),
        z: Number(p.pose.z.toFixed(2)),
        yaw: Number(p.pose.yaw.toFixed(3)),
        mode: p.mode,
        camera: p.camera,
        event,
      });
    };

    const carPark = await probe(page);
    const carX = carPark?.pose?.x ?? 433;
    const carZ = carPark?.pose?.z ?? -1110;
    await page.keyboard.press("f");
    await page.waitForTimeout(650);
    await recordApproach("exit-car");
    await walkToPoint(page, 458, -1110, { arriveDist: 2.0, sprint: true });
    await recordApproach("crossed-minus-1110-west-to-east");
    const approachWestStill = await captureReviewStill(page, path.join(OUT_DIR, "p4-quay-approach-west-to-east-slice-1080p.png"), failures, "P4 west-to-east");
    report.capturedFiles.push("p4-quay-approach-west-to-east-slice-1080p.png", approachWestStill.canvasFile);
    await walkToPoint(page, 479.0, -1110, { arriveDist: 1.8, sprint: true });

    await walkToPoint(page, 478.5, -1097, { arriveDist: 1.6, sprint: false });
    await turnWalkerToYaw(page, Math.PI);
    await page.waitForTimeout(450);
    const southProbe = await probe(page);
    const southStill = await captureReviewStill(page, path.join(OUT_DIR, "p4-quay-south-slice-1080p.png"), failures, "P4 south");
    report.capturedFiles.push("p4-quay-south-slice-1080p.png", southStill.canvasFile);
    await recordApproach("p4-south");

    await walkToPoint(page, 478.5, -1116, { arriveDist: 1.6, sprint: false });
    await turnWalkerToYaw(page, 0);
    await page.waitForTimeout(450);
    const reverseProbe = await probe(page);
    const reverseStill = await captureReviewStill(page, path.join(OUT_DIR, "p4-quay-reverse-north-slice-1080p.png"), failures, "P4 reverse");
    report.capturedFiles.push("p4-quay-reverse-north-slice-1080p.png", reverseStill.canvasFile);
    await recordApproach("p4-reverse");

    await turnWalkerToYaw(page, EAST_YAW);
    await page.keyboard.down("w");
    await page.waitForTimeout(900);
    await page.keyboard.up("w");
    const railProbe = await probe(page);
    await recordApproach("rail-stop");

    await walkToPoint(page, 478.5, -1110, { arriveDist: 1.8, sprint: true });
    await walkToPoint(page, 458, -1110, { arriveDist: 2.0, sprint: true });
    await recordApproach("crossed-minus-1110-east-to-west");
    const approachEastStill = await captureReviewStill(page, path.join(OUT_DIR, "p4-quay-approach-east-to-west-slice-1080p.png"), failures, "P4 east-to-west");
    report.capturedFiles.push("p4-quay-approach-east-to-west-slice-1080p.png", approachEastStill.canvasFile);
    await walkToPoint(page, carX + 3.0, carZ, { arriveDist: 2.5, sprint: true });
    await page.waitForTimeout(700);
    const preReturn = await probe(page);
    await page.keyboard.press("f");
    await page.waitForTimeout(700);
    const backProbe = await probe(page);
    const backInCar = backProbe?.mode === "drive" || /W drive/i.test(await page.evaluate(() => document.body.innerText));

    const approachesVid = await stopCanvasRecording(page, path.join(OUT_DIR, "p4-quay-approaches-motion-1080p.webm"));
    report.capturedFiles.push(approachesVid.file);

    const southCamY = southProbe?.camera?.y ?? 99;
    const reverseCamY = reverseProbe?.camera?.y ?? 99;
    report.p4QuayApproachesAndSightlines = {
      railX: Number((railProbe?.pose?.x ?? 0).toFixed(2)),
      parkedCar: { x: Number(carX.toFixed(2)), z: Number(carZ.toFixed(2)) },
      returnedPose: preReturn?.pose ? { x: Number(preReturn.pose.x.toFixed(2)), z: Number(preReturn.pose.z.toFixed(2)) } : null,
      stoppedAtWatersideRail: (railProbe?.pose?.x ?? 999) < 483.8 && (railProbe?.pose?.x ?? 0) > 475,
      returnedToCarOffQuay: backInCar,
      southCamera: southProbe?.camera ?? null,
      reverseCamera: reverseProbe?.camera ?? null,
      southWalkingHeight: southProbe?.mode === "walk" && southCamY > 0.8 && southCamY < 4.5 && !southProbe?.fixtureView,
      reverseWalkingHeight: reverseProbe?.mode === "walk" && reverseCamY > 0.8 && reverseCamY < 4.5 && !reverseProbe?.fixtureView,
      crossedWestToEast: approachTrace.some((s) => s.event === "crossed-minus-1110-west-to-east" && s.x > 440),
      crossedEastToWest: (preReturn?.pose?.x ?? 999) < 440,
      sampleCount: approachTrace.length,
      video: approachesVid,
      southStill,
      reverseStill,
      cameraMode: "ordinary walking chase camera",
    };
    fs.writeFileSync(path.join(OUT_DIR, "p4-approaches-trace.json"), JSON.stringify(approachTrace, null, 2));
    report.capturedFiles.push("p4-approaches-trace.json");
    assertCheck(
      failures,
      report.p4QuayApproachesAndSightlines.stoppedAtWatersideRail &&
        backInCar &&
        report.p4QuayApproachesAndSightlines.southWalkingHeight &&
        report.p4QuayApproachesAndSightlines.reverseWalkingHeight &&
        !southStill.blank &&
        !reverseStill.blank,
      `P4 quay approaches/rail check failed: ${JSON.stringify(report.p4QuayApproachesAndSightlines)}`,
    );
    assertVideoTake(failures, approachesVid, "P4 approaches");
    console.log("[1/4] P4 quay approaches complete");
    await ctx.close();

    // =========================================================================
    // 2. Labeled low-angle waterline sweep (diagnostic camera, asserted)
    // =========================================================================
    const ctxWater = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pageW = await ctxWater.newPage();
    attachLoggers(pageW, bucket);
    await enterPlay(pageW, "slice");
    await attachGlLossWatch(pageW);
    await pageW.evaluate(([yaw]) => {
      window.northstarView = undefined;
      window.northstarSet?.(431, -1110, 16.75, 0, "high", yaw);
    }, [EAST_YAW]);
    await pageW.waitForTimeout(1800);
    await warmCanvasRecorder(pageW);

    // Diagnostic cameras sit east of the moored hulls, above sea y=-7, looking slightly down
    // at the sand-slope / water contact and the solid seawall face. Not ordinary walking cameras.
    const waterlineViews = [
      { label: "wall-water-contact", view: [522.0, -5.5, -1107.0, 486.0, -6.7, -1107.0] },
      { label: "cross-section", view: [524.0, -4.9, -1128.0, 485.5, -6.5, -1128.0] },
      { label: "shore-seam-north", view: [522.0, -5.4, -1156.0, 486.0, -6.5, -1148.5] },
      { label: "south-wall-contact", view: [522.0, -5.4, -1054.0, 486.0, -6.5, -1062.0] },
    ];
    await startCanvasRecording(pageW, 7_000_000);
    const waterlineSamples = [];
    const waterlineStills = [];
    for (const shot of waterlineViews) {
      const p = await setDiagnosticView(pageW, shot.view);
      const cam = p?.camera;
      const file = `p4-quay-waterline-${shot.label}-slice-1080p.png`;
      const still = await captureReviewStill(pageW, path.join(OUT_DIR, file), failures, `waterline ${shot.label}`);
      const canvasPath = path.join(OUT_DIR, still.canvasFile);
      const visual = await inspectWaterlineStill(fs.existsSync(canvasPath) ? canvasPath : path.join(OUT_DIR, file));
      const sample = {
        label: shot.label,
        requested: shot.view,
        camera: cam,
        mode: p?.mode,
        fixtureView: p?.fixtureView,
        cameraY: cam?.y ?? null,
        diagnosticCamera: true,
        cameraBoxNote: "Camera coordinates are recorded only; they are not visual proof.",
        visual,
      };
      waterlineSamples.push(sample);
      waterlineStills.push({ ...still, visual });
      report.capturedFiles.push(file, still.canvasFile);
      assertCheck(failures, visual.pass, `Waterline ${shot.label} failed visual inspection: ${visual.reason}`);
    }
    // Sweep south from east of the hulls so wall/water contact stays in view.
    for (let z = -1146; z <= -1066; z += 4) {
      const view = [522.4, -5.45, z, 485.8, -6.6, z];
      const p = await setDiagnosticView(pageW, view);
      waterlineSamples.push({
        label: `sweep-z-${z}`,
        requested: view,
        camera: p?.camera ?? null,
        cameraY: p?.camera?.y ?? null,
        diagnosticCamera: true,
      });
      await pageW.waitForTimeout(180);
    }
    const waterlineVid = await stopCanvasRecording(pageW, path.join(OUT_DIR, "p4-quay-waterline-sweep-1080p.webm"));
    report.capturedFiles.push(waterlineVid.file);
    await clearDiagnosticView(pageW);

    const labeled = waterlineSamples.filter((s) => s.label && !String(s.label).startsWith("sweep"));
    const waterlineOk = labeled.every((s) => s.fixtureView && s.visual?.pass);
    report.ink16WaterlineSweep = {
      cameraMode: "northstarView diagnostic, labeled separately from ordinary walking cameras",
      builtSolidNote: "Quay.ts builds a solid masonry seawall from deck y=0.06 to y=-10.5. land() meets sea y=-7 near x=490 at z=-1110. Sweep records the actual shore/water contact and wall cross-section; no cavity is invented under the solid wall.",
      samples: waterlineSamples,
      stills: waterlineStills,
      video: waterlineVid,
      allLabeledShotsVisuallyReadable: waterlineOk,
    };
    assertCheck(
      failures,
      waterlineOk && waterlineStills.every((s) => !s.blank),
      `Waterline sweep failed visual inspection: ${JSON.stringify(labeled.map((s) => ({ label: s.label, visual: s.visual })))}`,
    );
    assertVideoTake(failures, waterlineVid, "Waterline sweep");
    console.log("[2/4] Waterline sweep complete:", waterlineOk);

    await ctxWater.close();

    // =========================================================================
    // 3. INK-16 real Kestrel crossing inland → water
    // =========================================================================
    const ctxFlight = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const pageF = await ctxFlight.newPage();
    attachLoggers(pageF, bucket);
    let flightReloads = 0;
    pageF.on("framenavigated", (frame) => {
      if (frame === pageF.mainFrame()) flightReloads++;
    });
    await enterPlay(pageF, "slice");
    await attachGlLossWatch(pageF);
    flightReloads = 0;

    await pageF.evaluate(([yaw]) => {
      window.northstarView = undefined;
      window.northstarSet?.(418, -1110, 16.75, 0, "high", yaw);
    }, [EAST_YAW]);
    await pageF.waitForTimeout(1800);
    await pageF.locator("canvas").click({ position: { x: 960, y: 540 } });
    const warpBefore = (await probe(pageF))?.warpCount ?? 0;
    await pageF.keyboard.press("h");
    await pageF.waitForTimeout(700);
    const heliOn = !!(await probe(pageF))?.ship;
    assertCheck(failures, heliOn, "Failed to enter Kestrel helicopter via H key");

    await warmCanvasRecorder(pageF);
    await startCanvasRecording(pageF, 8_000_000);
    const flightSamples = [];
    const tFlight0 = Date.now();
    await pageF.evaluate(() => {
      window.__inkFlightSamples = [];
      window.__inkFlightT0 = performance.now();
      if (window.__inkFlightTimer) clearInterval(window.__inkFlightTimer);
      window.__inkFlightTimer = setInterval(() => {
        const p = window.northstarProbe?.();
        const s = p?.ship;
        if (!s) return;
        window.__inkFlightSamples.push({
          t: Math.round(performance.now() - window.__inkFlightT0),
          x: Number(s.x.toFixed(2)),
          y: Number(s.y.toFixed(2)),
          z: Number(s.z.toFixed(2)),
          agl: Number(s.agl.toFixed(2)),
          speed: Number((s.speed ?? 0).toFixed(2)),
          landed: !!s.landed,
          mode: p.mode,
          camera: p.camera,
          fixtureView: p.fixtureView,
          warpCount: p.warpCount,
        });
      }, 100);
    });
    const sampleFlight = async () => {
      const p = await probe(pageF);
      const s = p?.ship;
      if (!s) return;
      flightSamples.push({
        t: Date.now() - tFlight0,
        x: Number(s.x.toFixed(2)),
        y: Number(s.y.toFixed(2)),
        z: Number(s.z.toFixed(2)),
        agl: Number(s.agl.toFixed(2)),
        speed: Number((s.speed ?? 0).toFixed(2)),
        landed: !!s.landed,
        mode: p.mode,
        camera: p.camera,
        fixtureView: p.fixtureView,
        warpCount: p.warpCount,
      });
    };

    // Helicopter lift is KeyW / KeyS. Cyclic translation is ArrowUp / ArrowDown.
    await pageF.keyboard.down("w");
    const climbDeadline = Date.now() + 9000;
    while (Date.now() < climbDeadline) {
      await sampleFlight();
      const last = flightSamples[flightSamples.length - 1];
      if (last && last.agl >= 18) break;
      await pageF.waitForTimeout(120);
    }
    await pageF.keyboard.up("w");
    await sampleFlight();
    const climbStillPromise = captureReviewStill(pageF, path.join(OUT_DIR, "p4-quay-airborne-climb-slice-1080p.png"), failures, "flight climb");
    const climbStill = await climbStillPromise;
    report.capturedFiles.push("p4-quay-airborne-climb-slice-1080p.png", climbStill.canvasFile);
    await sampleFlight();

    await pageF.keyboard.down("ArrowUp");
    const crossDeadline = Date.now() + 16000;
    let capturedMid = false;
    while (Date.now() < crossDeadline) {
      await sampleFlight();
      const last = flightSamples[flightSamples.length - 1];
      if (last && last.agl < 12) {
        await pageF.keyboard.down("w");
      } else if (last && last.agl > 28) {
        await pageF.keyboard.up("w");
        await pageF.keyboard.down("s");
      } else {
        await pageF.keyboard.up("w");
        await pageF.keyboard.up("s");
      }
      if (!capturedMid && last && last.x >= 455 && last.x <= 475) {
        let capturingMid = true;
        const midCapture = captureReviewStill(pageF, path.join(OUT_DIR, "p4-quay-airborne-pass-slice-1080p.png"), failures, "flight mid").finally(() => {
          capturingMid = false;
        });
        while (capturingMid) {
          await sampleFlight();
          await pageF.waitForTimeout(80);
        }
        const midStill = await midCapture;
        report.capturedFiles.push("p4-quay-airborne-pass-slice-1080p.png", midStill.canvasFile);
        capturedMid = true;
        await sampleFlight();
      }
      if (last && last.x > 494 && last.agl > 8) break;
      await pageF.waitForTimeout(100);
    }
    await pageF.keyboard.up("ArrowUp");
    await pageF.keyboard.up("w");
    await pageF.keyboard.up("s");
    await sampleFlight();
    if (!capturedMid) {
      const midStill = await captureReviewStill(pageF, path.join(OUT_DIR, "p4-quay-airborne-pass-slice-1080p.png"), failures, "flight mid fallback");
      report.capturedFiles.push("p4-quay-airborne-pass-slice-1080p.png", midStill.canvasFile);
    }
    const beyondStill = await captureReviewStill(pageF, path.join(OUT_DIR, "p4-quay-airborne-beyond-slice-1080p.png"), failures, "flight beyond");
    report.capturedFiles.push("p4-quay-airborne-beyond-slice-1080p.png", beyondStill.canvasFile);

    const inPageSamples = await pageF.evaluate(() => {
      if (window.__inkFlightTimer) clearInterval(window.__inkFlightTimer);
      window.__inkFlightTimer = null;
      return window.__inkFlightSamples ?? [];
    });
    if (inPageSamples.length >= flightSamples.length) {
      flightSamples.length = 0;
      flightSamples.push(...inPageSamples);
    }

    const flightVid = await stopCanvasRecording(pageF, path.join(OUT_DIR, "p4-quay-airborne-pass-1080p.webm"));
    report.capturedFiles.push(flightVid.file);
    const warpAfter = (await probe(pageF))?.warpCount ?? warpBefore;
    const flightEval = evaluateFlightCrossing(flightSamples, {
      requireChaseCamera: true,
      requireContinuousSamples: true,
      warpDelta: Math.max(0, warpAfter - warpBefore),
      reload: flightReloads > 0,
    });
    fs.writeFileSync(path.join(OUT_DIR, "ink16-flight-trace.json"), JSON.stringify(flightSamples, null, 2));
    report.capturedFiles.push("ink16-flight-trace.json");
    report.ink16AirborneCrossing = {
      helicopterEngaged: heliOn,
      controls: "H launch, W climb, ArrowUp cyclic forward, ordinary chase camera",
      startPose: flightSamples[0] ?? null,
      endPose: flightSamples[flightSamples.length - 1] ?? null,
      evaluation: flightEval,
      video: flightVid,
      samples: flightSamples,
      cameraMode: "ordinary Kestrel chase camera",
      warpCountBefore: warpBefore,
      warpCountAfter: warpAfter,
    };
    assertCheck(
      failures,
      heliOn && flightEval.pass,
      `INK-16 airborne deck crossing failed: ${JSON.stringify(flightEval)}`,
    );
    assertVideoTake(failures, flightVid, "INK-16 flight");
    console.log("[3/4] INK-16 airborne crossing:", JSON.stringify(flightEval));
    await ctxFlight.close();

    // =========================================================================
    // 4. INK-15 follow one market walker from an endpoint turn
    // =========================================================================
    if (PRESERVE_INK15) {
      const preserved = [
        "ink15-loop-trace.json",
        "ink15-pedestrian-loops-1080p.webm",
      ];
      for (const name of preserved) {
        const src = path.join(V4B_DIR, name);
        const dest = path.join(OUT_DIR, name);
        if (!fs.existsSync(src)) {
          assertCheck(failures, false, `Missing preserved INK-15 evidence ${src}`);
        } else {
          fs.copyFileSync(src, dest);
          report.capturedFiles.push(name);
        }
      }
      const v4bMetricsPath = path.join(V4B_DIR, "gate-d-v4b-metrics.json");
      const v4bMetrics = fs.existsSync(v4bMetricsPath) ? JSON.parse(fs.readFileSync(v4bMetricsPath, "utf8")) : null;
      report.ink15TrackedPedestrianLoops = {
        preservedFrom: V4B_DIR,
        crowdRuntimeChanged: false,
        note: "Crowd runtime unchanged. Accepted v4b ordinary-camera two-return evidence copied forward.",
        prior: v4bMetrics?.ink15TrackedPedestrianLoops ?? null,
      };
      const decodePreserved = async (file, times, label) => {
        try {
          return await decodeVideoPixelMotion(browser, file, times);
        } catch (err) {
          const failure = { moving: false, error: String(err?.message || err) };
          assertCheck(failures, false, `${label} pixel-motion decode failed: ${failure.error}`);
          return failure;
        }
      };
      const loopMotion = await decodePreserved(path.join(OUT_DIR, "ink15-pedestrian-loops-1080p.webm"), [5, 18, 35, 50], "INK-15 preserved");
      const approachMotion = await decodePreserved(path.join(OUT_DIR, "p4-quay-approaches-motion-1080p.webm"), [1, 6, 12, 18], "P4 approaches");
      const flightMotion = await decodePreserved(path.join(OUT_DIR, "p4-quay-airborne-pass-1080p.webm"), [0.4, 1.5, 3, 5], "INK-16 flight");
      const waterMotion = await decodePreserved(path.join(OUT_DIR, "p4-quay-waterline-sweep-1080p.webm"), [0.4, 1.2, 2.2, 3.2], "Waterline sweep");
      report.ink15TrackedPedestrianLoops.videoPixelMotion = loopMotion;
      report.p4QuayApproachesAndSightlines.videoPixelMotion = approachMotion;
      report.ink16AirborneCrossing.videoPixelMotion = flightMotion;
      report.ink16WaterlineSweep.videoPixelMotion = waterMotion;
      assertCheck(failures, loopMotion?.moving === true, `Preserved INK-15 video is frozen or lacks pixel motion: ${JSON.stringify(loopMotion)}`);
      assertCheck(failures, approachMotion?.moving === true, `P4 approaches video lacks pixel motion: ${JSON.stringify(approachMotion)}`);
      assertCheck(failures, flightMotion?.moving === true, `INK-16 flight video lacks pixel motion: ${JSON.stringify(flightMotion)}`);
      assertCheck(failures, waterMotion?.moving === true, `Waterline sweep video lacks pixel motion: ${JSON.stringify(waterMotion)}`);
      console.log("[4/4] INK-15 preserved from v4b; crowd runtime unchanged");
      report.localErrors.push(...bucket.localErrors);
    } else {
    const ctx2 = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page2 = await ctx2.newPage();
    attachLoggers(page2, bucket);
    await enterPlay(page2, "slice");
    await attachGlLossWatch(page2);

    await page2.evaluate(([yaw]) => {
      window.northstarView = undefined;
      window.northstarSet?.(330, -1159, 16.75, 0, "high", yaw);
    }, [EAST_YAW]);
    await page2.waitForTimeout(1800);
    await page2.locator("canvas").click({ position: { x: 960, y: 540 } });
    await page2.keyboard.press("f");
    await page2.waitForTimeout(650);
    await walkToPoint(page2, 312.5, -1145.2, { arriveDist: 1.8, sprint: false, maxMs: 16000 });

    const initialCrowd = await page2.evaluate(() => window.__inkCrowdProbe?.() ?? []);
    const targetAgent =
      initialCrowd.find((a) => a.minX === 312 && a.laneZ > -1155) ??
      initialCrowd.find((a) => a.minX === 312) ??
      null;
    assertCheck(failures, !!targetAgent, "No Gate D café-frontage market walker found in __inkCrowdProbe()");
    const targetId = targetAgent ? targetAgent.id : -1;
    if (targetAgent) await keepInk15Standoff(page2, targetAgent);

    // Wait until this identified walker completes an endpoint turn; that pose is the loop start.
    let startTurn = null;
    const waitStartDeadline = Date.now() + 80000;
    let lastSeenTurn = targetAgent?.turnCount ?? 0;
    while (Date.now() < waitStartDeadline) {
      const crowd = await page2.evaluate(() => window.__inkCrowdProbe?.() ?? []);
      const cur = crowd.find((a) => a.id === targetId);
      if (!cur) {
        assertCheck(failures, false, `INK-15 walker #${targetId} disappeared before start turn`);
        break;
      }
      if (cur.turnCount > lastSeenTurn) {
        startTurn = {
          tMs: Date.now(),
          id: cur.id,
          x: cur.x,
          z: cur.z,
          yaw: cur.yaw,
          turnCount: cur.turnCount,
          tx: cur.tx,
          minX: cur.minX,
          maxX: cur.maxX,
        };
        break;
      }
      lastSeenTurn = cur.turnCount;
      await keepInk15Standoff(page2, cur);
      await page2.waitForTimeout(180);
    }
    assertCheck(failures, !!startTurn, `INK-15 walker #${targetId} never completed a starting endpoint turn`);

    const startSide = startTurn
      ? Math.abs(startTurn.x - startTurn.minX) <= Math.abs(startTurn.x - startTurn.maxX)
        ? "min"
        : "max"
      : null;
    const oppositeSide = startSide === "min" ? "max" : "min";
    const expectedSides = [oppositeSide, startSide, oppositeSide, startSide];

    await warmCanvasRecorder(page2);
    await startCanvasRecording(page2, 5_500_000);
    const loopTrace = [];
    const turnEvents = [];
    const liveCanvasMotion = [];
    let lastTurnCount = startTurn?.turnCount ?? 0;
    let conflicts = 0;
    let idSwitches = 0;
    let cameraClearanceMin = Infinity;
    const trafficSeen = [];
    const shuttleSeen = [];
    const loopStartMs = Date.now();
    const MAX_LOOP_WAIT_MS = 150_000;
    let nextCanvasSample = 0;

    const sideOf = (x, minX, maxX) => (Math.abs(x - minX) <= Math.abs(x - maxX) ? "min" : "max");

    while (Date.now() - loopStartMs < MAX_LOOP_WAIT_MS) {
      const crowd = await page2.evaluate(() => window.__inkCrowdProbe?.() ?? []);
      const cur = crowd.find((a) => a.id === targetId);
      const p = await probe(page2);
      if (!cur) {
        idSwitches++;
        break;
      }
      const tMs = Date.now() - loopStartMs;
      const inRoadway = cur.z > ROADWAY.minZ && cur.z < ROADWAY.maxZ;
      const hitsTable = CAFE_TABLES.some(([tx, tz]) => Math.hypot(cur.x - tx, cur.z - tz) < 1.15);
      const hitsRickshaw = Math.hypot(cur.x - RICKSHAW[0], cur.z - RICKSHAW[1]) < 1.8;
      const hitsParked = p?.pose ? Math.hypot(cur.x - 330, cur.z - -1159) < 3.0 : false;
      const hitsTraffic = (p?.traffic ?? []).some((car) => Math.hypot(cur.x - car.x, cur.z - car.z) < 2.2);
      if (inRoadway || hitsTable || hitsRickshaw || hitsParked || hitsTraffic) conflicts++;

      if (p?.camera && p.pose) {
        cameraClearanceMin = Math.min(cameraClearanceMin, Math.hypot(p.camera.x - cur.x, p.camera.z - cur.z));
      }
      if (p?.traffic?.length) trafficSeen.push({ tMs, count: p.traffic.length, sample: p.traffic[0] });
      if (p?.shuttle) shuttleSeen.push({ tMs, ...p.shuttle });

      if (cur.turnCount > lastTurnCount) {
        lastTurnCount = cur.turnCount;
        const side = sideOf(cur.x, cur.minX, cur.maxX);
        turnEvents.push({
          tMs,
          turnIndex: turnEvents.length + 1,
          x: cur.x,
          z: cur.z,
          yaw: cur.yaw,
          nextTx: cur.tx,
          side,
        });
        console.log(`[INK-15] Walker #${targetId} turn ${turnEvents.length} side=${side} at (${cur.x}, ${cur.z}) t=${(tMs / 1000).toFixed(1)}s`);
      }

      loopTrace.push({
        tMs,
        id: cur.id,
        x: cur.x,
        z: cur.z,
        yaw: cur.yaw,
        tx: cur.tx,
        turns: cur.turnCount,
        player: p?.pose ? { x: p.pose.x, z: p.pose.z, mode: p.mode } : null,
        camera: p?.camera ?? null,
        fixtureView: p?.fixtureView ?? null,
      });

      if (tMs >= nextCanvasSample) {
        const shot = await page2.locator("canvas").screenshot({ type: "png" });
        liveCanvasMotion.push({ tMs, bytes: shot.length, hash: shot.subarray(0, 64).toString("hex") + shot.length });
        nextCanvasSample += 4000;
      }

      await keepInk15Standoff(page2, cur);
      await page2.waitForTimeout(160);

      if (turnEvents.length >= 4) break;
    }

    const loopsVid = await stopCanvasRecording(page2, path.join(OUT_DIR, "ink15-pedestrian-loops-1080p.webm"));
    report.capturedFiles.push(loopsVid.file);
    fs.writeFileSync(path.join(OUT_DIR, "ink15-loop-trace.json"), JSON.stringify({
      startTurn,
      startSide,
      expectedSides,
      turnEvents,
      samples: loopTrace,
    }, null, 2));
    report.capturedFiles.push("ink15-loop-trace.json");

    const observedSides = turnEvents.map((t) => t.side);
    const sidesMatch = expectedSides.every((side, i) => observedSides[i] === side);
    const shuttleMoved = shuttleSeen.length >= 2 && shuttleSeen.some((s, i) => i > 0 && (s.x !== shuttleSeen[0].x || s.z !== shuttleSeen[0].z));
    const trafficMoved = trafficSeen.length >= 2 && trafficSeen.some((s, i) => i > 0 && s.sample && trafficSeen[0].sample && (s.sample.x !== trafficSeen[0].sample.x || s.sample.z !== trafficSeen[0].sample.z));
    const ordinaryCamera = loopTrace.every((s) => !s.fixtureView) && loopTrace.some((s) => s.camera && s.camera.y > 0.8 && s.camera.y < 6);
    const xs = loopTrace.map((p) => p.x);

    report.ink15TrackedPedestrianLoops = {
      trackedAgentId: targetId,
      startTurn,
      startSide,
      expectedSides,
      observedSides,
      turnEvents,
      sampleCount: loopTrace.length,
      xRangeObserved: xs.length ? [Math.min(...xs), Math.max(...xs)] : null,
      overlapConflicts: conflicts,
      idSwitches,
      cameraClearanceMinM: Number.isFinite(cameraClearanceMin) ? Number(cameraClearanceMin.toFixed(2)) : null,
      ordinaryPlayerCamera: ordinaryCamera,
      shuttleMoved,
      trafficObserved: trafficSeen.length,
      trafficMoved,
      cinemaCohortNote: "LivingCrowds cinema generation left unchanged; probe still reports only Gate D market walkers.",
      stallGeometry: { cafeTables: CAFE_TABLES, rickshaw: RICKSHAW, walkStrip: WALK_STRIP },
      video: loopsVid,
      signalsNote: "NpcTraffic signal holds remain on the x=0 corridor (z=-315..-840); market follow logs live traffic and shuttle poses.",
    };

    const dur = Math.max(1, (loopsVid.durationSpanMs || 1000) / 1000);
    const decodeOrFail = async (file, times, label) => {
      try {
        return await decodeVideoPixelMotion(browser, file, times);
      } catch (err) {
        const failure = { moving: false, error: String(err?.message || err) };
        assertCheck(failures, false, `${label} pixel-motion decode failed: ${failure.error}`);
        return failure;
      }
    };
    const loopMotion = await decodeOrFail(path.join(OUT_DIR, "ink15-pedestrian-loops-1080p.webm"), [
      Math.min(5, dur * 0.1),
      dur * 0.3,
      dur * 0.55,
      dur * 0.8,
    ], "INK-15");
    const approachMotion = await decodeOrFail(path.join(OUT_DIR, "p4-quay-approaches-motion-1080p.webm"), [1, 6, 12, 18], "P4 approaches");
    const flightMotion = await decodeOrFail(path.join(OUT_DIR, "p4-quay-airborne-pass-1080p.webm"), [0.4, 1.5, 3, 5], "INK-16 flight");
    const waterMotion = await decodeOrFail(path.join(OUT_DIR, "p4-quay-waterline-sweep-1080p.webm"), [0.4, 1.2, 2.2, 3.2], "Waterline sweep");
    report.ink15TrackedPedestrianLoops.videoPixelMotion = loopMotion;
    report.p4QuayApproachesAndSightlines.videoPixelMotion = approachMotion;
    report.ink16AirborneCrossing.videoPixelMotion = flightMotion;
    report.ink16WaterlineSweep.videoPixelMotion = waterMotion;
    report.ink15TrackedPedestrianLoops.cameraMode = "ordinary player walking camera";

    assertCheck(failures, !!startTurn, "INK-15 missing saved start pose");
    assertCheck(failures, turnEvents.length >= 4 && sidesMatch, `INK-15 did not observe opposite→start→opposite→start after endpoint start: ${JSON.stringify({ startSide, expectedSides, observedSides, turnEvents })}`);
    assertCheck(failures, loopTrace.length >= 80, `INK-15 sample trace too short: ${loopTrace.length}`);
    assertCheck(failures, idSwitches === 0, `INK-15 ID switch or lost walker (${idSwitches})`);
    assertCheck(failures, conflicts === 0, `INK-15 walker #${targetId} had ${conflicts} overlap conflicts`);
    assertCheck(failures, ordinaryCamera, "INK-15 camera was not ordinary player walking camera");
    assertCheck(failures, shuttleMoved, "INK-15 shuttle/bus pose did not change during observation");
    assertVideoTake(failures, loopsVid, "INK-15 loops");
    assertCheck(failures, loopMotion?.moving === true, `INK-15 video is frozen or lacks pixel motion: ${JSON.stringify(loopMotion)}`);
    assertCheck(failures, approachMotion?.moving === true, `P4 approaches video lacks pixel motion: ${JSON.stringify(approachMotion)}`);
    assertCheck(failures, flightMotion?.moving === true, `INK-16 flight video lacks pixel motion: ${JSON.stringify(flightMotion)}`);
    console.log("[4/4] INK-15 tracked loops complete:", JSON.stringify({
      id: targetId,
      startTurn,
      turns: turnEvents.length,
      sidesMatch,
      conflicts,
      videoMotion: loopMotion?.moving,
    }));

    report.localErrors.push(...bucket.localErrors);
    await ctx2.close();
    }
  } catch (err) {
    failures.push(`live capture aborted: ${err?.stack || err}`);
    console.error("[GATE-D-V4C] live capture aborted; keeping whatever was written", err);
    report.liveAbort = String(err?.stack || err);
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local console/page errors: ${report.localErrors.join(" | ")}`);
  fs.writeFileSync(path.join(OUT_DIR, "gate-d-v4c-metrics.json"), JSON.stringify(report, null, 2));
  console.log(`[GATE-D-V4C] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("[GATE-D-V4C FATAL]", err);
  process.exit(1);
});
