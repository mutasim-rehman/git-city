const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("E:/git-city/web/node_modules/sharp");

const ROOT = "E:/git-city";
const PACKET = path.join(ROOT, "qa/ink/review/gate-e");
const OUT = path.join(ROOT, "qa/ink/review/gate-e-qa");
const TMP = path.join(ROOT, "qa/ink/tmp");
process.env.TEMP = TMP;
process.env.TMP = TMP;

function sha256File(file) {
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
  const largeGaps = [];
  for (let i = 1; i < timestamps.length; i++) {
    const gap = timestamps[i] - timestamps[i - 1];
    if (gap > maxGap) maxGap = gap;
    if (gap > 200) {
      gapsOver200++;
      largeGaps.push({
        fromMs: Math.round(timestamps[i - 1]),
        toMs: Math.round(timestamps[i]),
        gapMs: Math.round(gap),
      });
    }
  }
  const spanMs = timestamps.length >= 2 ? timestamps[timestamps.length - 1] - timestamps[0] : 0;
  return {
    pixelWidth,
    pixelHeight,
    encodedFrames: timestamps.length,
    firstTimestampMs: timestamps.length ? Math.round(timestamps[0]) : 0,
    lastTimestampMs: timestamps.length ? Math.round(timestamps[timestamps.length - 1]) : 0,
    durationSpanMs: Math.round(spanMs),
    maxFrameGapMs: Math.round(maxGap),
    gapsOver200ms: gapsOver200,
    largeGaps,
  };
}

async function inspectStill(file) {
  const meta = await sharp(file).metadata();
  const { data, info } = await sharp(file)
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
  return {
    file: path.basename(file),
    width: meta.width,
    height: meta.height,
    bytes: fs.statSync(file).size,
    mean: Number(mean.toFixed(2)),
    variance: Number(variance.toFixed(2)),
    uniqueApprox: buckets.size,
    sha256: sha256File(file),
  };
}

async function crop(src, dest, region) {
  await sharp(src).extract(region).png().toFile(dest);
}

(async () => {
  fs.mkdirSync(path.join(OUT, "crops"), { recursive: true });
  const stillNames = [
    "p6-midnight-hud-1080p.png",
    "p6-midnight-hud-hidden-1080p.png",
    "p2-day-control-hud-1080p.png",
    "p7-rain-hud-1080p.png",
    "p7-rain-hud-hidden-1080p.png",
    "p1-dry-1755-hud-1080p.png",
    "p8-aerial-hud-1080p.png",
    "p8-aerial-hud-hidden-1080p.png",
    "p1-slice-1080p.png",
    "p2-slice-1080p.png",
    "p3-slice-1080p.png",
    "p4-slice-1080p.png",
    "p5-slice-1080p.png",
    "p4-rain-glints-hud-1080p.png",
    "ink18-power-night-1080p.png",
  ];
  const stills = [];
  for (const name of stillNames) {
    stills.push(await inspectStill(path.join(PACKET, name)));
  }

  const attempt4 = [];
  for (const name of [
    "h-chase-1080p.png",
    "h-cockpit-1080p.png",
    "h-landing-1080p.png",
    "kite-replay-1080p.png",
    "p8-aerial-hud-1080p.png",
    "tower-orbit-0-1080p.png",
    "tower-orbit-4-1080p.png",
    "tower-orbit-7-1080p.png",
  ]) {
    attempt4.push(await inspectStill(path.join(PACKET, "attempt-4-failed", name)));
  }

  const frozenA = path.join(PACKET, "negative-tests/frozen-a.png");
  const frozenB = path.join(PACKET, "negative-tests/frozen-b.png");
  const emptyWebm = path.join(PACKET, "negative-tests/empty.webm");
  const daytime = path.join(PACKET, "negative-tests/daytime-submitted-as-p6.png");
  const frozenABytes = fs.readFileSync(frozenA);
  const frozenBBytes = fs.readFileSync(frozenB);
  const daytimeInspect = await inspectStill(daytime);
  const negatives = {
    frozenIdenticalPair: {
      identicalBytes: frozenABytes.equals(frozenBBytes),
      sha256A: crypto.createHash("sha256").update(frozenABytes).digest("hex"),
      sha256B: crypto.createHash("sha256").update(frozenBBytes).digest("hex"),
      bytesA: frozenABytes.length,
      bytesB: frozenBBytes.length,
      wouldFailPixelMotionCheck: frozenABytes.equals(frozenBBytes),
    },
    emptyWebm: {
      bytes: fs.statSync(emptyWebm).size,
      wouldFailEmptyCheck: fs.statSync(emptyWebm).size === 0,
    },
    daytimeStillAsP6: {
      ...daytimeInspect,
      meanAbove70: daytimeInspect.mean > 70,
      p6HudMean: stills.find((s) => s.file === "p6-midnight-hud-1080p.png")?.mean ?? null,
    },
  };

  const clips = [
    path.join(PACKET, "ink18-24h-scrub-1080p.webm"),
    path.join(PACKET, "ink19-shelter-then-clear-1080p.webm"),
    path.join(PACKET, "attempt-4-failed/ink20-flight-1080p.webm"),
    path.join(PACKET, "attempt-1-failed/ink18-24h-scrub-1080p.webm"),
    path.join(PACKET, "attempt-4-failed/ink18-24h-scrub-1080p.webm"),
  ];
  const webm = [];
  for (const file of clips) {
    const buf = fs.readFileSync(file);
    webm.push({
      file: path.relative(PACKET, file).replaceAll("\\", "/"),
      bytes: buf.length,
      empty: buf.length === 0,
      ...inspectWebmContinuity(buf),
    });
  }

  const crops = [
    ["p6-midnight-hud-1080p.png", "p6-hud-windows.png", { left: 1180, top: 80, width: 720, height: 520 }],
    ["p6-midnight-hud-1080p.png", "p6-hud-route.png", { left: 520, top: 420, width: 780, height: 520 }],
    ["p6-midnight-hud-1080p.png", "p6-hud-sky.png", { left: 420, top: 0, width: 700, height: 280 }],
    ["p6-midnight-hud-hidden-1080p.png", "p6-hidden-hud-corner.png", { left: 0, top: 0, width: 520, height: 220 }],
    ["p6-midnight-hud-hidden-1080p.png", "p6-hidden-minimap.png", { left: 0, top: 820, width: 280, height: 260 }],
    ["p7-rain-hud-1080p.png", "p7-taillights.png", { left: 760, top: 560, width: 400, height: 280 }],
    ["p7-rain-hud-1080p.png", "p7-road.png", { left: 620, top: 620, width: 700, height: 400 }],
    ["p7-rain-hud-1080p.png", "p7-left-shops.png", { left: 40, top: 80, width: 520, height: 520 }],
    ["p7-rain-hud-1080p.png", "p7-rain-particles.png", { left: 200, top: 180, width: 360, height: 360 }],
    ["p1-slice-1080p.png", "p1-slice-rain.png", { left: 200, top: 80, width: 500, height: 400 }],
    ["p8-aerial-hud-1080p.png", "p8-roofs.png", { left: 620, top: 280, width: 700, height: 480 }],
    ["p8-aerial-hud-hidden-1080p.png", "p8-hidden-hud.png", { left: 1180, top: 0, width: 740, height: 160 }],
    ["p4-rain-glints-hud-1080p.png", "p4-rain-water.png", { left: 1180, top: 280, width: 700, height: 420 }],
  ];
  for (const [src, dest, region] of crops) {
    await crop(path.join(PACKET, src), path.join(OUT, "crops", dest), region);
  }

  const report = {
    recordedAt: new Date().toISOString(),
    stills,
    attempt4Stills: attempt4,
    negatives,
    webm,
    latestPacketMissing: {
      hChase: !fs.existsSync(path.join(PACKET, "h-chase-1080p.png")),
      hCockpit: !fs.existsSync(path.join(PACKET, "h-cockpit-1080p.png")),
      hLanding: !fs.existsSync(path.join(PACKET, "h-landing-1080p.png")),
      kiteReplay: !fs.existsSync(path.join(PACKET, "kite-replay-1080p.png")),
      towerOrbit0: !fs.existsSync(path.join(PACKET, "tower-orbit-0-1080p.png")),
      ink20Flight: !fs.existsSync(path.join(PACKET, "ink20-flight-1080p.webm")),
      connectedTourDir: fs.existsSync(path.join(ROOT, "qa/ink/review/gate-e-connected-tour")),
    },
  };
  fs.writeFileSync(path.join(OUT, "packet-analysis.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ stills: stills.length, webm, negatives, missing: report.latestPacketMissing }, null, 2));
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
