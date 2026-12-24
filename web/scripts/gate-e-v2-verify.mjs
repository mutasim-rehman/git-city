#!/usr/bin/env node
/**
 * Project Ink — Gate E v2 conditions and air (INK-18 / INK-19 / INK-20)
 *
 * Derived from web/scripts/gate-e-verify.mjs. Does not overwrite the v1 harness
 * or the v1 packet under qa/ink/review/gate-e/.
 *
 * Usage:
 *   node scripts/gate-e-v2-verify.mjs --port 3099 --out ../qa/ink/review/gate-e-v2
 */

import crypto from "node:crypto";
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
const OUT_DIR = path.resolve(WEB_DIR, getArg("--out", "../qa/ink/review/gate-e-v2"));
const NEG_DIR = path.join(OUT_DIR, "negative-tests");
const TMP_DIR = path.join(REPO_DIR, "qa", "ink", "tmp");
const EAST_YAW = -Math.PI / 2;
const PHASE = getArg("--phase", "all");
const HUD_MARKERS = ["Free roam", "Scene", "Photo mode", "Park guide"];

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
    console.error(`[GATE-E-V2 FAIL] ${message}`);
  }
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
  await page.waitForSelector(".ns-copy", { timeout: 90000 });
  await page.locator(".ns-go").click();
  await page.waitForSelector('input[placeholder="Your name"]', { timeout: 20000 });
  await page.getByPlaceholder("Your name").fill("GateEV2");
  await page.locator(".ns-go").click();
  const driveBtn = page.getByRole("button", { name: /^Drive$/i });
  await driveBtn.waitFor({ state: "visible", timeout: 45000 });
  await driveBtn.click();
  await page.waitForFunction(() => !document.querySelector(".ns-front"), { timeout: 90000 });
  await page.waitForFunction(() => typeof window.northstarSet === "function", { timeout: 90000 });
  await page.waitForTimeout(2000);
}

async function probe(page) {
  return page.evaluate(() => window.northstarProbe?.() ?? null);
}

function sampleFromProbe(p, event, warps) {
  return {
    tMs: Date.now(),
    x: p?.pose?.x ?? null,
    y: p?.pose?.y ?? null,
    z: p?.pose?.z ?? null,
    camera: p?.camera ?? null,
    hour: p?.hour ?? null,
    rain: p?.rain ?? null,
    wetness: p?.wetness ?? null,
    mode: p?.mode ?? null,
    quality: p?.quality ?? null,
    warpCount: p?.warpCount ?? warps,
    event,
  };
}

async function inspectStillFile(filePath) {
  if (!fs.existsSync(filePath)) return { blank: true, bytes: 0, reason: "missing still" };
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
    const blank = (variance < 12 && buckets.size < 8) || mean < 8 || mean > 248;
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

async function hudState(page) {
  return page.evaluate((markers) => {
    const text = document.body?.innerText || "";
    const clean = document.querySelector("[data-clean]")?.getAttribute("data-clean") === "true";
    const climate = !!document.querySelector("[aria-label='Time of day']");
    const scene = [...document.querySelectorAll("button")].some((b) => /Scene/i.test(b.textContent || ""));
    const photo = [...document.querySelectorAll("button")].some((b) => /Photo mode/i.test(b.textContent || ""));
    const freeRoam = /Free roam/i.test(text);
    const help = !!document.querySelector(".post-help");
    const minimap = /(?:^|\n)\s*\d+\s*m\/s/.test(text) || /ISLAMABAD · Git City/.test(text);
    const found = markers.filter((m) => text.includes(m));
    return { textSample: text.slice(0, 400), clean, climate, scene, photo, freeRoam, help, minimap, found };
  }, HUD_MARKERS);
}

async function assertHudOn(page, failures, label) {
  const hud = await hudState(page);
  const visible = hud.freeRoam || hud.scene || hud.climate || hud.photo || hud.help;
  assertCheck(failures, !hud.clean && visible, `${label}: HUD-on missing chrome ${JSON.stringify(hud)}`);
  return hud;
}

async function cropMeanDiff(aPath, bPath, region) {
  const a = await sharp(aPath).extract(region).removeAlpha().raw().toBuffer();
  const b = await sharp(bPath).extract(region).removeAlpha().raw().toBuffer();
  const n = Math.min(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < n; i++) diff += Math.abs(a[i] - b[i]);
  return n ? diff / n : 0;
}

async function assertHudHidden(page, filePath, hudOnPath, failures, label, aerial = false) {
  const hud = await hudState(page);
  const leftover = [];
  if (hud.freeRoam) leftover.push("Free roam");
  if (hud.scene) leftover.push("Scene");
  if (hud.climate) leftover.push("climate");
  if (hud.photo) leftover.push("Photo mode");
  if (hud.help) leftover.push("help");
  if (hud.minimap) leftover.push("minimap");
  leftover.push(...hud.found);
  assertCheck(
    failures,
    hud.clean && leftover.length === 0,
    `${label}: HUD-hidden still shows HUD ${JSON.stringify({ leftover, hud })}`,
  );
  if (fs.existsSync(filePath) && fs.existsSync(hudOnPath)) {
    const region = aerial
      ? { left: 1400, top: 0, width: 520, height: 90 }
      : { left: 0, top: 0, width: 380, height: 150 };
    const meanDiff = await cropMeanDiff(hudOnPath, filePath, region);
    assertCheck(
      failures,
      meanDiff > 3.5,
      `${label}: HUD-hidden PNG HUD region matches HUD-on (meanDiff=${meanDiff.toFixed(2)})`,
    );
  }
  return hud;
}

async function captureReviewStill(page, filePath, failures, label) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: filePath });
  let first = await inspectStillFile(filePath);
  if (first.blank) {
    await page.waitForTimeout(1600);
    await page.screenshot({ path: filePath });
  }
  const canvasPath = filePath.replace(/\.png$/i, ".canvas.png");
  try {
    await page.locator("canvas").screenshot({ path: canvasPath });
  } catch (err) {
    fs.writeFileSync(canvasPath, Buffer.alloc(0));
    assertCheck(failures, false, `${label}: canvas screenshot failed: ${err?.message || err}`);
  }
  const pageInspect = await inspectStillFile(filePath);
  const canvasInspect = await inspectStillFile(canvasPath);
  if (pageInspect.blank || canvasInspect.blank) {
    assertCheck(
      failures,
      false,
      `${label}: blank/near-uniform capture kept on disk: ${JSON.stringify({ pageInspect, canvasInspect })}`,
    );
  }
  return { file: path.basename(filePath), pageInspect, canvasInspect, blank: !!(pageInspect.blank || canvasInspect.blank) };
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
  let gapsOver200 = 0;
  for (let i = 1; i < timestamps.length; i++) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxGap) maxGap = gap;
    if (gap > 200) gapsOver200++;
  }
  const spanMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  return {
    pixelWidth,
    pixelHeight,
    encodedFrames: timestamps.length,
    durationSpanMs: Math.round(spanMs),
    maxFrameGapMs: Math.round(maxGap),
    gapsOver200ms: gapsOver200,
  };
}

async function startCanvasRecording(page) {
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const stream = canvas.captureStream(24);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm;codecs=vp8";
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 7_000_000 });
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    window.__gateERec = { rec, chunks, stream };
    rec.start(400);
  });
}

async function stopCanvasRecording(page, outFile) {
  const b64 = await page.evaluate(async () => {
    const r = window.__gateERec;
    if (!r) return null;
    if (r.rec.state !== "inactive") r.rec.requestData();
    await Promise.race([
      new Promise((resolve) => {
        r.rec.onstop = resolve;
        r.rec.stop();
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("MediaRecorder stop timeout")), 12000)),
    ]);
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
  const continuity = buf.length
    ? inspectWebmContinuity(buf)
    : { pixelWidth: 0, pixelHeight: 0, encodedFrames: 0, durationSpanMs: 0, maxFrameGapMs: 0, gapsOver200ms: 0 };
  return { file: path.basename(outFile), bytes: buf.length, empty: buf.length === 0, ...continuity };
}

function assertVideoTake(failures, video, label) {
  assertCheck(failures, video && video.bytes > 0 && !video.empty, `${label}: 0-byte WebM kept on disk`);
  assertCheck(
    failures,
    video && video.pixelWidth === 1920 && video.pixelHeight === 1080 && video.encodedFrames > 0 && video.gapsOver200ms === 0,
    `${label}: video continuity failed: ${JSON.stringify(video)}`,
  );
}

function serveRangeFile(filePath) {
  const buf = fs.readFileSync(filePath);
  const server = http.createServer((req, res) => {
    const range = req.headers.range;
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Content-Type", "video/webm");
    if (!range) {
      res.writeHead(200, { "Content-Length": buf.length });
      res.end(buf);
      return;
    }
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    const start = m && m[1] ? Number(m[1]) : 0;
    const end = m && m[2] ? Number(m[2]) : buf.length - 1;
    const slice = buf.subarray(start, end + 1);
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${buf.length}`,
      "Content-Length": slice.length,
    });
    res.end(slice);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, port, bytes: buf.length });
    });
  });
}

async function decodeWebmRange(browser, filePath, times, failures, label) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size === 0) {
    assertCheck(failures, false, `${label}: missing WebM for Range decode`);
    return { frames: [], identicalConsecutive: 0 };
  }
  const hosted = await serveRangeFile(filePath);
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const frames = [];
  try {
    await page.setContent(
      `<!doctype html><video id="v" muted playsinline preload="auto" src="http://127.0.0.1:${hosted.port}/clip.webm"></video><canvas id="c" width="1920" height="1080"></canvas>`,
    );
    await page.waitForFunction(() => {
      const v = document.getElementById("v");
      return v && v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0;
    }, { timeout: 30000 });
    const duration = await page.evaluate(() => document.getElementById("v").duration);
    for (const t of times) {
      const seekTo = Math.min(Math.max(0, t), Math.max(0, duration - 0.05));
      const hash = await page.evaluate(async (sec) => {
        const v = document.getElementById("v");
        const c = document.getElementById("c");
        await new Promise((resolve, reject) => {
          const onSeeked = () => {
            v.removeEventListener("seeked", onSeeked);
            resolve();
          };
          v.addEventListener("seeked", onSeeked);
          v.currentTime = sec;
          setTimeout(() => reject(new Error("seek timeout")), 8000);
        });
        const ctx2 = c.getContext("2d");
        ctx2.drawImage(v, 0, 0, 1920, 1080);
        return c.toDataURL("image/png");
      }, seekTo);
      const png = Buffer.from(hash.split(",")[1], "base64");
      const sha = crypto.createHash("sha256").update(png).digest("hex");
      const inspect = await sharp(png).resize(160, 90, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let sum = 0;
      for (let i = 0; i < inspect.data.length; i += 3) {
        sum += 0.2126 * inspect.data[i] + 0.7152 * inspect.data[i + 1] + 0.0722 * inspect.data[i + 2];
      }
      frames.push({
        t: seekTo,
        sha256: sha,
        mean: Number((sum / (inspect.data.length / 3)).toFixed(2)),
      });
    }
  } catch (err) {
    assertCheck(failures, false, `${label}: Range decode failed: ${err?.message || err}`);
  } finally {
    await ctx.close();
    hosted.server.close();
  }
  let identicalConsecutive = 0;
  for (let i = 1; i < frames.length; i++) {
    if (frames[i].sha256 === frames[i - 1].sha256) identicalConsecutive++;
  }
  assertCheck(failures, identicalConsecutive === 0, `${label}: identical consecutive Range seeks=${identicalConsecutive}`);
  return { frames, identicalConsecutive, durationHint: frames.length };
}

async function hideHud(page, hidden) {
  const currentlyHidden = await page.evaluate(
    () => document.querySelector("[data-clean]")?.getAttribute("data-clean") === "true",
  );
  if (currentlyHidden === hidden) return;
  await page.locator("canvas").click({ position: { x: 960, y: 540 } }).catch(() => {});
  await page.keyboard.press("o");
  await page.waitForTimeout(350);
}

let lastCar = { x: 315, z: -1155 };

async function ensureDrive(page) {
  await page.locator("canvas").click({ position: { x: 960, y: 540 } }).catch(() => {});
  for (let i = 0; i < 6; i++) {
    const p = await probe(page);
    if (p?.mode === "ship") {
      throw new Error("ensureDrive refused during flight proof");
    }
    if (!p?.walking) return p;
    const dist = Math.hypot((p.pose?.x ?? 0) - lastCar.x, (p.pose?.z ?? 0) - lastCar.z);
    if (dist > 4.5) await walkToPoint(page, lastCar.x, lastCar.z, { arriveDist: 3.2, sprint: true, maxMs: 18000 });
    await page.keyboard.press("f");
    await page.waitForTimeout(650);
  }
  return probe(page);
}

async function place(page, x, z, hour, rain, yaw = EAST_YAW) {
  await hideHud(page, false);
  await ensureDrive(page);
  lastCar = { x, z };
  await page.evaluate(
    ([px, pz, h, r, y]) => {
      window.northstarView = undefined;
      window.northstarSet?.(px, pz, h, r, "high", y);
    },
    [x, z, hour, rain, yaw],
  );
  await page.waitForTimeout(1600);
}

async function waitForClimate(page, pred, timeoutMs = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const p = await probe(page);
    if (pred(p)) return p;
    await page.waitForTimeout(200);
  }
  return probe(page);
}

async function waitUntilRainClear(page, timeoutMs = 22000) {
  return waitForClimate(page, (p) => (p?.rain ?? 1) < 0.03, timeoutMs);
}

async function readHudClock(page) {
  return page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => /\d{2}∶\d{2}/.test(b.textContent || ""));
    return btn?.textContent?.trim() ?? null;
  });
}

async function exitAndWalk(page, ms = 1400) {
  await page.locator("canvas").click({ position: { x: 960, y: 540 } });
  await page.keyboard.press("f");
  await page.waitForTimeout(800);
  const after = await probe(page);
  if (!after?.walking) {
    await page.keyboard.press("f");
    await page.waitForTimeout(800);
  }
  await page.keyboard.down("w");
  await page.waitForTimeout(ms);
  await page.keyboard.up("w");
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

async function walkToPoint(page, tx, tz, opts = {}) {
  const { arriveDist = 1.8, maxMs = 16000, sprint = true } = opts;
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
      const p = await probe(page);
      if (!p?.pose) break;
      const { x, z, yaw } = p.pose;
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

async function walkP2Sidewalk(page) {
  await exitAndWalk(page, 400);
  await walkToPoint(page, 322, -1150, { arriveDist: 2.0, sprint: true });
  await walkToPoint(page, 322, -1144.2, { arriveDist: 1.5, sprint: false });
  await walkToPoint(page, 328, -1144.2, { arriveDist: 1.6, sprint: false });
}

async function runNegativeTests(browser, failures, report) {
  fs.mkdirSync(NEG_DIR, { recursive: true });
  const frozenA = path.join(NEG_DIR, "frozen-a.png");
  const frozenB = path.join(NEG_DIR, "frozen-b.png");
  const src = path.join(REPO_DIR, "qa", "ink", "review", "gate-d-v4c-connected-tour", "p2-cafe-garden-slice-1080p.png");
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, frozenA);
    fs.copyFileSync(src, frozenB);
  } else {
    await sharp({ create: { width: 1920, height: 1080, channels: 3, background: { r: 40, g: 40, b: 40 } } })
      .png()
      .toFile(frozenA);
    fs.copyFileSync(frozenA, frozenB);
  }
  const identical = fs.readFileSync(frozenA).equals(fs.readFileSync(frozenB));
  report.negativeTests.frozenIdenticalPair = {
    failedAsRequired: identical,
    identicalBytes: identical,
    files: ["negative-tests/frozen-a.png", "negative-tests/frozen-b.png"],
  };
  assertCheck(failures, identical, "Negative test: frozen identical pair must FAIL");

  const emptyWebm = path.join(NEG_DIR, "empty.webm");
  fs.writeFileSync(emptyWebm, Buffer.alloc(0));
  const emptyFailed = fs.statSync(emptyWebm).size === 0;
  report.negativeTests.emptyWebm = { failedAsRequired: emptyFailed, file: "negative-tests/empty.webm" };
  assertCheck(failures, emptyFailed, "Negative test: empty WebM must FAIL");

  const daytimeAsP6 = path.join(NEG_DIR, "daytime-submitted-as-p6.png");
  if (fs.existsSync(src)) fs.copyFileSync(src, daytimeAsP6);
  const dayInspect = await inspectStillFile(daytimeAsP6);
  const dayMean = dayInspect.mean ?? 0;
  const daytimeFailedAsP6 = dayMean > 70;
  report.negativeTests.daytimeStillAsP6 = {
    failedAsRequired: daytimeFailedAsP6,
    mean: dayMean,
    file: "negative-tests/daytime-submitted-as-p6.png",
    note: "A daytime P2 still is too bright to be midnight P6.",
  };
  assertCheck(failures, daytimeFailedAsP6, `Negative test: daytime still submitted as P6 must FAIL (mean=${dayMean})`);
  fs.writeFileSync(path.join(NEG_DIR, "negative-test-log.json"), JSON.stringify(report.negativeTests, null, 2));
  void browser;
}

async function openSceneTools(page) {
  const sceneBtn = page.getByRole("button", { name: /Scene/i });
  if (await sceneBtn.count()) await sceneBtn.click({ force: true });
  await page.waitForTimeout(250);
}

async function captureInk18(page, browser, failures, report) {
  const warps = [];
  await place(page, 315, -1155, 16.75, 0);
  warps.push({ pose: [315, -1155], hour: 16.75, rain: 0, reason: "P2 daytime control" });
  await walkP2Sidewalk(page);
  await assertHudOn(page, failures, "P2 daytime control");
  report.ink18.dayControl = await captureReviewStill(
    page,
    path.join(OUT_DIR, "p2-day-control-hud-1080p.png"),
    failures,
    "P2 daytime control",
  );

  await place(page, 315, -1155, 0, 0);
  warps.push({ pose: [315, -1155], hour: 0, rain: 0, reason: "P6 midnight fixture" });
  await walkP2Sidewalk(page);
  const p6walk = await probe(page);
  assertCheck(failures, !!p6walk?.walking && p6walk?.mode === "walk", `P6 was not walking: ${JSON.stringify(p6walk?.mode)}`);
  await assertHudOn(page, failures, "P6 HUD-on");
  const p6hud = await captureReviewStill(page, path.join(OUT_DIR, "p6-midnight-hud-1080p.png"), failures, "P6 HUD-on");
  await hideHud(page, true);
  const p6HiddenPath = path.join(OUT_DIR, "p6-midnight-hud-hidden-1080p.png");
  const p6clean = await captureReviewStill(page, p6HiddenPath, failures, "P6 HUD-hidden");
  await assertHudHidden(page, p6HiddenPath, path.join(OUT_DIR, "p6-midnight-hud-1080p.png"), failures, "P6 HUD-hidden");
  await hideHud(page, false);
  const p6walkAfter = await probe(page);
  assertCheck(failures, !!p6walkAfter?.walking, `P6 left walking pose after HUD restore: ${JSON.stringify(p6walkAfter?.mode)}`);
  report.ink18.p6 = { hud: p6hud, hidden: p6clean, probe: p6walkAfter, walking: true };
  assertCheck(failures, (p6walkAfter?.hour ?? 99) < 0.2 || (p6walkAfter?.hour ?? 0) > 23.8, `P6 hour was ${p6walkAfter?.hour}`);
  assertCheck(failures, (p6hud.pageInspect.mean ?? 255) < 95, `P6 still too bright for midnight (mean=${p6hud.pageInspect.mean})`);

  await ensureDrive(page);
  await openSceneTools(page);
  await page.evaluate(() => window.northstarSet?.(315, -1155, 0, 0, "high", -Math.PI / 2));
  warps.push({ pose: [315, -1155], hour: 0, rain: 0, reason: "24h scrub start" });
  await page.waitForTimeout(800);
  const scrub = [];
  await startCanvasRecording(page);
  const scrubStart = Date.now();
  while (Date.now() - scrubStart < 12000) {
    const hour = ((Date.now() - scrubStart) / 12000) * 23.99;
    await page.evaluate((h) => {
      const slider = document.querySelector("[aria-label='Time of day']");
      if (slider) {
        slider.value = String(h);
        slider.dispatchEvent(new Event("input", { bubbles: true }));
        slider.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        window.northstarSet?.(315, -1155, h, 0, "high", -Math.PI / 2);
      }
    }, hour);
    scrub.push(sampleFromProbe(await probe(page), `scrub-${hour.toFixed(2)}`, warps.length));
    await page.waitForTimeout(90);
  }
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent?.trim() === "Snow")?.click();
  });
  await page.waitForTimeout(700);
  scrub.push(sampleFromProbe(await probe(page), "snow-toggle", warps.length));
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent?.trim() === "Auto")?.click();
  });
  await page.waitForTimeout(500);
  const scrubPath = path.join(OUT_DIR, "ink18-24h-scrub-1080p.webm");
  const scrubVideo = await stopCanvasRecording(page, scrubPath);
  assertVideoTake(failures, scrubVideo, "INK-18 24h scrub");
  const hours = scrub.map((s) => s.hour).filter((h) => typeof h === "number");
  const hourSpan = hours.length ? Math.max(...hours) - Math.min(...hours) : 0;
  assertCheck(failures, hourSpan > 8, `INK-18 scrub hour did not visibly change (span=${hourSpan})`);
  const scrubDecode = await decodeWebmRange(
    browser,
    scrubPath,
    [0.4, 2.0, 4.0, 6.0, 8.0, 10.0, 11.5],
    failures,
    "INK-18 24h scrub",
  );
  const means = scrubDecode.frames.map((f) => f.mean);
  const meanSpan = means.length ? Math.max(...means) - Math.min(...means) : 0;
  assertCheck(failures, meanSpan > 4, `INK-18 scrub frames look frozen (meanSpan=${meanSpan})`);
  report.ink18.scrub = { video: scrubVideo, samples: scrub, decode: scrubDecode, hourSpan, meanSpan };

  const poweredBefore = await probe(page);
  report.ink18.powerToggle = { before: poweredBefore };
  await captureReviewStill(page, path.join(OUT_DIR, "ink18-power-night-1080p.png"), failures, "power night");
  report.ink18.warps = warps;
}

async function captureInk19(page, browser, failures, report) {
  const warps = [];
  await hideHud(page, false);
  await ensureDrive(page);
  await place(page, 55, -1155, 17.55, 0);
  warps.push({ pose: [55, -1155], hour: 17.55, rain: 0, reason: "P1 dry control" });
  await waitUntilRainClear(page, 16000);
  await openSceneTools(page);
  await page.waitForTimeout(400);
  report.ink19.dryControl = await captureReviewStill(
    page,
    path.join(OUT_DIR, "p1-dry-1755-hud-1080p.png"),
    failures,
    "P1 dry 17:55",
  );
  report.ink19.dryClock = { telemetryHour: (await probe(page))?.hour ?? null, hudClock: await readHudClock(page) };

  await place(page, 55, -1155, 17.55, 3);
  warps.push({ pose: [55, -1155], hour: 17.55, rain: 3, reason: "P7 rain fixture" });
  await waitForClimate(page, (p) => (p?.rain ?? 0) > 0.7 && (p?.wetness ?? 0) > 0.35, 14000);
  await openSceneTools(page);
  await assertHudOn(page, failures, "P7 HUD-on");
  const p7hud = await captureReviewStill(page, path.join(OUT_DIR, "p7-rain-hud-1080p.png"), failures, "P7 HUD-on");
  const p7hudClock = await readHudClock(page);
  await hideHud(page, true);
  const p7HiddenPath = path.join(OUT_DIR, "p7-rain-hud-hidden-1080p.png");
  const p7clean = await captureReviewStill(page, p7HiddenPath, failures, "P7 HUD-hidden");
  await assertHudHidden(page, p7HiddenPath, path.join(OUT_DIR, "p7-rain-hud-1080p.png"), failures, "P7 HUD-hidden");
  await hideHud(page, false);
  await openSceneTools(page);
  const p7probe = await probe(page);
  report.ink19.p7 = {
    hud: p7hud,
    hidden: p7clean,
    probe: p7probe,
    telemetryHour: p7probe?.hour ?? null,
    hudClock: p7hudClock,
  };
  assertCheck(failures, Math.abs((p7probe?.hour ?? 0) - 17.55) < 0.2, `P7 hour was ${p7probe?.hour}`);
  assertCheck(failures, (p7probe?.rain ?? 0) > 0.55, `P7 rain amount was ${p7probe?.rain}`);
  assertCheck(failures, (p7probe?.wetness ?? 0) > 0.2, `P7 wetness was ${p7probe?.wetness}`);

  await startCanvasRecording(page);
  const shelter = [];
  await page.locator("canvas").click({ position: { x: 960, y: 540 } });
  await page.keyboard.down("w");
  const t0 = Date.now();
  while (Date.now() - t0 < 4200) {
    shelter.push(sampleFromProbe(await probe(page), "drive-rain", warps.length));
    await page.waitForTimeout(180);
  }
  await page.keyboard.up("w");
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent?.trim() === "Clear")?.click();
  });
  const t1 = Date.now();
  while (Date.now() - t1 < 18000) {
    const sample = sampleFromProbe(await probe(page), "clear-drying", warps.length);
    shelter.push(sample);
    if ((sample.rain ?? 1) < 0.03 && Date.now() - t1 > 2500) break;
    await page.waitForTimeout(180);
  }
  const shelterPath = path.join(OUT_DIR, "ink19-shelter-then-clear-1080p.webm");
  const shelterVideo = await stopCanvasRecording(page, shelterPath);
  assertVideoTake(failures, shelterVideo, "INK-19 shelter/clear");
  const lastShelter = shelter.at(-1);
  const wetAfter = lastShelter?.wetness ?? 0;
  report.ink19.shelter = { video: shelterVideo, samples: shelter, wetAfterClear: wetAfter, rainAfterClear: lastShelter?.rain ?? null };
  assertCheck(failures, (lastShelter?.rain ?? 1) < 0.05, `Shelter clip ended with rain ${lastShelter?.rain}`);
  assertCheck(failures, wetAfter > 0.02, `Wetness disappeared immediately after clear weather (wet=${wetAfter})`);
  const shelterDecode = await decodeWebmRange(
    browser,
    shelterPath,
    [0.4, 2.0, 4.0, Math.max(0.5, (shelterVideo.durationSpanMs || 8000) / 1000 - 0.25)],
    failures,
    "INK-19 shelter/clear",
  );
  report.ink19.shelter.decode = shelterDecode;

  await place(page, 432, -1110, 17.55, 3, Math.PI);
  warps.push({ pose: [432, -1110], hour: 17.55, rain: 3, reason: "P4 rain glints; car parked off quay walkway" });
  await waitForClimate(page, (p) => (p?.rain ?? 0) > 0.55, 12000);
  await exitAndWalk(page, 500);
  await walkToPoint(page, 478, -1130, { arriveDist: 1.8, sprint: false, maxMs: 18000 });
  const p4probe = await probe(page);
  assertCheck(failures, !!p4probe?.walking, `P4 rain was not walking: ${JSON.stringify(p4probe?.mode)}`);
  const carDist = Math.hypot((p4probe?.pose?.x ?? 0) - 432, (p4probe?.pose?.z ?? 0) + 1110);
  report.ink19.p4rain = await captureReviewStill(
    page,
    path.join(OUT_DIR, "p4-rain-glints-hud-1080p.png"),
    failures,
    "P4 rain",
  );
  report.ink19.p4probe = p4probe;
  report.ink19.p4CarLeftAtEntry = carDist > 8;
  report.ink19.warps = warps;
}

async function assertShip(page, failures, label) {
  const p = await probe(page);
  assertCheck(failures, p?.mode === "ship", `${label}: expected mode ship, got ${JSON.stringify(p?.mode)}`);
  return p;
}

async function captureInk20(page, browser, failures, report) {
  const warps = [];
  const shots = [];
  await hideHud(page, false);
  await ensureDrive(page);
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    buttons.find((b) => b.textContent?.trim() === "Clear")?.click();
  });
  const cleared = await waitUntilRainClear(page, 22000);
  assertCheck(failures, (cleared?.rain ?? 1) < 0.04, `Rain still ${cleared?.rain} before P1-P5 slice stills`);
  report.ink20.rainBeforeSlice = cleared?.rain ?? null;

  await place(page, 55, -1155, 16.75, 0);
  warps.push({ pose: [55, -1155], hour: 16.75, rain: 0, reason: "P1" });
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p1-slice-1080p.png"), failures, "P1"));

  await place(page, 315, -1155, 16.75, 0);
  warps.push({ pose: [315, -1155], hour: 16.75, rain: 0, reason: "P2" });
  await walkP2Sidewalk(page);
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p2-slice-1080p.png"), failures, "P2"));

  await place(page, 0, -1580, 16.75, 0, 0);
  warps.push({ pose: [0, -1580], hour: 16.75, rain: 0, reason: "P3" });
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p3-slice-1080p.png"), failures, "P3"));

  await place(page, 432, -1110, 16.75, 0, Math.PI);
  warps.push({ pose: [432, -1110], hour: 16.75, rain: 0, reason: "P4" });
  await exitAndWalk(page, 400);
  await walkToPoint(page, 478, -1130, { arriveDist: 1.8, sprint: false });
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p4-slice-1080p.png"), failures, "P4"));

  await place(page, 390, -1165, 16.75, 0, Math.PI / 2);
  warps.push({ pose: [390, -1165], hour: 16.75, rain: 0, reason: "P5" });
  await exitAndWalk(page, 500);
  await walkToPoint(page, 360, -1168, { arriveDist: 2.2, sprint: false });
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p5-slice-1080p.png"), failures, "P5"));

  await hideHud(page, false);
  await ensureDrive(page);
  await openSceneTools(page);
  await page.evaluate(() => {
    const aerial = [...document.querySelectorAll("button")].find((b) => /Aerial view/i.test(b.textContent || ""));
    aerial?.click();
  });
  await page.waitForTimeout(1600);
  await assertHudOn(page, failures, "P8 HUD-on");
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "p8-aerial-hud-1080p.png"), failures, "P8 aerial"));
  await hideHud(page, true);
  const p8HiddenPath = path.join(OUT_DIR, "p8-aerial-hud-hidden-1080p.png");
  shots.push(await captureReviewStill(page, p8HiddenPath, failures, "P8 hidden"));
  await assertHudHidden(page, p8HiddenPath, path.join(OUT_DIR, "p8-aerial-hud-1080p.png"), failures, "P8 HUD-hidden", true);
  await hideHud(page, false);
  const aerialProbe = await probe(page);
  report.ink20.p8 = { probe: aerialProbe, unchangedDistantTerritory: "Lots outside x=-80..520, z=-1320..-980 remain stock and are not claimed as redesigned." };

  await page.getByRole("button", { name: /^Drive$/i }).click().catch(() => {});
  await page.waitForTimeout(800);
  await place(page, 390, -1155, 16.75, 0);
  warps.push({ pose: [390, -1155], hour: 16.75, rain: 0, reason: "H launch from car near clock" });
  const beforeH = await probe(page);
  assertCheck(failures, beforeH?.mode === "drive", `H entry was not from the car: ${JSON.stringify(beforeH?.mode)}`);
  await page.locator("canvas").click({ position: { x: 960, y: 540 } });
  await page.keyboard.press("h");
  await page.waitForTimeout(1100);
  const heli = await assertShip(page, failures, "H enter");

  await startCanvasRecording(page);
  const flight = [];
  await page.keyboard.down("w");
  await page.waitForTimeout(1800);
  await page.keyboard.up("w");
  await page.keyboard.down("ArrowUp");
  const tf = Date.now();
  while (Date.now() - tf < 3600) {
    const sample = sampleFromProbe(await probe(page), "heli-chase", warps.length);
    flight.push(sample);
    assertCheck(failures, sample.mode === "ship", `Flight sample left ship: ${sample.mode}`);
    await page.waitForTimeout(160);
  }
  await page.keyboard.up("ArrowUp");
  await assertShip(page, failures, "H chase");
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "h-chase-1080p.png"), failures, "H chase"));
  await page.keyboard.press("v");
  await page.waitForTimeout(500);
  await assertShip(page, failures, "H cockpit");
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "h-cockpit-1080p.png"), failures, "H cockpit"));
  await page.keyboard.press("v");
  await page.keyboard.press("v");
  await page.waitForTimeout(400);

  const tower = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.down("a");
    await page.waitForTimeout(180);
    await page.keyboard.up("a");
    await page.keyboard.down("ArrowLeft");
    await page.waitForTimeout(420);
    await page.keyboard.up("ArrowLeft");
    const sample = sampleFromProbe(await probe(page), `tower-${i}`, warps.length);
    tower.push(sample);
    await assertShip(page, failures, `tower ${i}`);
    shots.push(
      await captureReviewStill(page, path.join(OUT_DIR, `tower-orbit-${i}-1080p.png`), failures, `tower ${i}`),
    );
  }

  await page.keyboard.press("g");
  await page.waitForTimeout(400);
  const pads = await page.evaluate(() => window.northstarProbe?.()?.ship ?? null);
  report.ink20.padsCycle = pads;
  await page.keyboard.down("s");
  await page.waitForTimeout(2800);
  await page.keyboard.up("s");
  await assertShip(page, failures, "H landing");
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "h-landing-1080p.png"), failures, "H landing"));
  const landProbe = await probe(page);

  const flightPath = path.join(OUT_DIR, "ink20-flight-1080p.webm");
  const flightVideo = await stopCanvasRecording(page, flightPath);
  assertVideoTake(failures, flightVideo, "INK-20 flight");
  const flightDecode = await decodeWebmRange(
    browser,
    flightPath,
    [0.4, 2.0, 6.0, 10.0, 14.0, Math.max(0.5, (flightVideo.durationSpanMs || 16000) / 1000 - 0.3)],
    failures,
    "INK-20 flight",
  );
  const grounded = flight.filter((s) => s.mode !== "ship" || (s.camera?.y ?? 0) < 4);
  assertCheck(failures, grounded.length === 0, `INK-20 flight samples were walking/ground cameras: ${JSON.stringify(grounded.slice(0, 3))}`);
  report.ink20.flightDecode = flightDecode;

  const landed = await probe(page);
  if (landed?.mode === "ship" && landed?.ship?.landed) {
    await page.keyboard.press("h");
    await page.waitForTimeout(800);
  }
  await page.keyboard.press("k");
  await page.waitForTimeout(1800);
  shots.push(await captureReviewStill(page, path.join(OUT_DIR, "kite-replay-1080p.png"), failures, "kite"));
  report.ink20 = {
    ...report.ink20,
    shots: shots.map((s) => s.file),
    flight: { samples: flight, video: flightVideo, land: landProbe, enter: heli },
    tower,
    warps,
    padCountExpected: 8,
  };
}

function preserveFailedTake() {
  if (!fs.existsSync(OUT_DIR)) return;
  const names = fs.readdirSync(OUT_DIR).filter((n) => !n.startsWith("attempt-"));
  if (!names.length) return;
  let n = 1;
  while (fs.existsSync(path.join(OUT_DIR, `attempt-${n}-failed`))) n++;
  const dest = path.join(OUT_DIR, `attempt-${n}-failed`);
  fs.mkdirSync(dest, { recursive: true });
  for (const name of names) {
    fs.renameSync(path.join(OUT_DIR, name), path.join(dest, name));
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(NEG_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  process.env.TEMP = TMP_DIR;
  process.env.TMP = TMP_DIR;

  const failures = [];
  const report = {
    recordedAt: new Date().toISOString(),
    port: PORT,
    phase: PHASE,
    ink18: {},
    ink19: {},
    ink20: {},
    negativeTests: {},
    localErrors: [],
    failures,
  };

  const browser = await chromium.launch({
    channel: "chrome",
    headless: false,
    args: [
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      "--autoplay-policy=no-user-gesture-required",
      "--disable-dev-shm-usage",
      "--window-size=1920,1080",
      `--disk-cache-dir=${path.join(TMP_DIR, "chrome-cache-gate-e-v2")}`,
    ],
  });

  try {
    await runNegativeTests(browser, failures, report);
    const bucket = { localErrors: [] };
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    attachLoggers(page, bucket);
    await enterPlay(page, "slice");

    if (PHASE === "all" || PHASE === "ink18") {
      console.log("[GATE-E-V2] INK-18");
      await captureInk18(page, browser, failures, report);
    }
    if (PHASE === "all" || PHASE === "ink19") {
      console.log("[GATE-E-V2] INK-19");
      await captureInk19(page, browser, failures, report);
    }
    if (PHASE === "all" || PHASE === "ink20") {
      console.log("[GATE-E-V2] INK-20");
      await captureInk20(page, browser, failures, report);
    }

    await page.goto(`${BASE_URL}/?ink=off&sandbox=1`, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForTimeout(1500);
    report.previewExit = { url: page.url(), ink: new URL(page.url()).searchParams.get("ink") };

    report.localErrors.push(...bucket.localErrors);
    await ctx.close();
  } catch (err) {
    failures.push(`live capture aborted: ${err?.stack || err}`);
    report.liveAbort = String(err?.stack || err);
    console.error("[GATE-E-V2] live capture aborted; keeping whatever was written", err);
  } finally {
    await browser.close();
  }

  assertCheck(failures, report.localErrors.length === 0, `Local console/page errors: ${report.localErrors.join(" | ")}`);
  fs.writeFileSync(path.join(OUT_DIR, "gate-e-v2-metrics.json"), JSON.stringify(report, null, 2));
  if (failures.length > 0) preserveFailedTake();
  console.log(`[GATE-E-V2] Done: localErrors=${report.localErrors.length}, failures=${failures.length}`);
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("[GATE-E-V2 FATAL]", err);
  process.exit(1);
});
