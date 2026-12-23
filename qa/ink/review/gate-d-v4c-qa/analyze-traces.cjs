const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = "E:/git-city";
const V4C = path.join(ROOT, "qa/ink/review/gate-d-v4c");
const V4B = path.join(ROOT, "qa/ink/review/gate-d-v4b");
const TOUR = path.join(ROOT, "qa/ink/review/gate-d-v4c-connected-tour");

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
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
      if (idRes.id === 0x2ad7b1) timecodeScaleNs = readUint(dataStart, szRes.size);
      else if (idRes.id === 0xb0) pixelWidth = readUint(dataStart, szRes.size);
      else if (idRes.id === 0xba) pixelHeight = readUint(dataStart, szRes.size);
      else if (idRes.id === 0xe7) clusterTimecode = readUint(dataStart, szRes.size);
      else if (idRes.id === 0xa3 || idRes.id === 0xa1) {
        const rel = buf.readInt16BE(dataStart + 1);
        timestamps.push(clusterTimecode + rel);
      } else if (CONTAINERS.has(idRes.id)) {
        walk(dataStart, dataEnd);
      }
      pos = dataEnd;
    }
  }
  walk(0, buf.length);
  timestamps.sort((a, b) => a - b);
  let maxGap = 0;
  let gapsOver200 = 0;
  const scaleMs = timecodeScaleNs / 1e6;
  for (let i = 1; i < timestamps.length; i++) {
    const gap = (timestamps[i] - timestamps[i - 1]) * scaleMs;
    if (gap > maxGap) maxGap = gap;
    if (gap > 200) gapsOver200++;
  }
  const durationMs = timestamps.length ? (timestamps[timestamps.length - 1] - timestamps[0]) * scaleMs : 0;
  return {
    bytes: buf.length,
    encodedFrames: timestamps.length,
    pixelWidth,
    pixelHeight,
    durationSpanMs: Number(durationMs.toFixed(1)),
    maxFrameGapMs: Number(maxGap.toFixed(1)),
    gapsOver200ms: gapsOver200,
  };
}

const flight = JSON.parse(fs.readFileSync(path.join(V4C, "ink16-flight-trace.json"), "utf8"));
const intervals = [];
let maxInterval = 0;
let maxIntervalAt = null;
let maxJump = 0;
let maxJumpAt = null;
for (let i = 1; i < flight.length; i++) {
  const dt = flight[i].t - flight[i - 1].t;
  const jump = Math.hypot(flight[i].x - flight[i - 1].x, flight[i].z - flight[i - 1].z);
  intervals.push(dt);
  if (dt > maxInterval) {
    maxInterval = dt;
    maxIntervalAt = { i, from: flight[i - 1], to: flight[i], dt, jump };
  }
  if (jump > maxJump) {
    maxJump = jump;
    maxJumpAt = { i, from: flight[i - 1], to: flight[i], dt, jump };
  }
}

const DECK = { minX: 440, maxX: 484, minZ: -1150, maxZ: -1060 };
const airborne = flight.filter((s) => (s.agl ?? 0) > 4 && s.mode !== "drive" && s.mode !== "walk");
const before = airborne.filter((s) => s.x < DECK.minX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
const within = airborne.filter((s) => s.x >= DECK.minX && s.x <= DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
const beyond = airborne.filter((s) => s.x > DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
const withinXs = within.map((s) => s.x);
const firstBeyond = beyond[0] || null;
const last = flight[flight.length - 1];
const firstXOver494 = flight.find((s) => s.x > 494);
const firstXOver540 = flight.find((s) => s.x > 540);
const firstXOver600 = flight.find((s) => s.x > 600);

const approaches = JSON.parse(fs.readFileSync(path.join(V4C, "p4-approaches-trace.json"), "utf8"));
const tour = JSON.parse(fs.readFileSync(path.join(TOUR, "gate-d-v2-metrics.json"), "utf8"));
const tourTrace = tour.phase2UninterruptedTour?.trace || [];
const warpNonZero = tourTrace.filter((s) => (s.warpCount ?? 0) !== 0).length;
const modes = [...new Set(tourTrace.map((s) => s.mode))];
const events = [...new Set(tourTrace.map((s) => s.event).filter(Boolean))];

const ink15v4c = path.join(V4C, "ink15-loop-trace.json");
const ink15v4b = path.join(V4B, "ink15-loop-trace.json");
const clip15v4c = path.join(V4C, "ink15-pedestrian-loops-1080p.webm");
const clip15v4b = path.join(V4B, "ink15-pedestrian-loops-1080p.webm");

const videos = [
  path.join(V4C, "p4-quay-approaches-motion-1080p.webm"),
  path.join(V4C, "p4-quay-waterline-sweep-1080p.webm"),
  path.join(V4C, "p4-quay-airborne-pass-1080p.webm"),
  path.join(V4C, "ink15-pedestrian-loops-1080p.webm"),
  path.join(TOUR, "gate-d-connected-tour-1080p.webm"),
  path.join(TOUR, "ink15-pedestrian-loops-1080p.webm"),
  path.join(V4C, "attempt-1-flight-fail/p4-quay-airborne-pass-1080p.webm"),
].map((file) => ({ file, ...inspectWebmContinuity(fs.readFileSync(file)) }));

const report = {
  flight: {
    sampleCount: flight.length,
    tRange: [flight[0].t, last.t],
    xRange: [Math.min(...flight.map((s) => s.x)), Math.max(...flight.map((s) => s.x))],
    zUnique: [...new Set(flight.map((s) => s.z))],
    airborneCount: airborne.length,
    beforeCount: before.length,
    withinCount: within.length,
    beyondCount: beyond.length,
    withinXRange: withinXs.length ? [Math.min(...withinXs), Math.max(...withinXs)] : null,
    maxSampleIntervalMs: maxInterval,
    maxSampleIntervalAt: maxIntervalAt,
    maxJumpM: Number(maxJump.toFixed(2)),
    maxJumpAt,
    firstBeyond,
    firstXOver494,
    firstXOver540,
    firstXOver600,
    endPose: last,
    warpCounts: [...new Set(flight.map((s) => s.warpCount))],
    fixtureViews: flight.filter((s) => s.fixtureView).length,
    modes: [...new Set(flight.map((s) => s.mode))],
  },
  approaches: {
    sampleCount: approaches.length,
    events: approaches.map((s) => ({ event: s.event, x: s.x, z: s.z, y: s.y, cameraY: s.camera?.y })),
  },
  ink15: {
    traceMatch: sha256(ink15v4c) === sha256(ink15v4b),
    clipMatch: sha256(clip15v4c) === sha256(clip15v4b),
    v4cTrace: sha256(ink15v4c),
    v4bTrace: sha256(ink15v4b),
    v4cClip: sha256(clip15v4c),
    v4bClip: sha256(clip15v4b),
  },
  tour: {
    sampleCount: tourTrace.length,
    warpCountDuringTour: tour.phase2UninterruptedTour?.warpCountDuringTour,
    reloadsDuringTour: tour.phase2UninterruptedTour?.reloadsDuringTour,
    warpNonZeroSamples: warpNonZero,
    modes,
    events,
    maxX: Math.max(...tourTrace.map((s) => s.x)),
    minZ: Math.min(...tourTrace.map((s) => s.z)),
    failures: tour.failures,
    localErrors: tour.localErrors,
  },
  videos,
};

fs.writeFileSync(path.join(ROOT, "qa/ink/review/gate-d-v4c-qa/trace-analysis.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
