const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = "E:/git-city/qa/ink/review/gate-d-v4b";
const flight = JSON.parse(fs.readFileSync(path.join(ROOT, "ink16-flight-trace.json"), "utf8"));
const loops = JSON.parse(fs.readFileSync(path.join(ROOT, "ink15-loop-trace.json"), "utf8"));
const approaches = JSON.parse(fs.readFileSync(path.join(ROOT, "p4-approaches-trace.json"), "utf8"));

const DECK = { minX: 440, maxX: 484, minZ: -1150, maxZ: -1060 };

function jumps(samples, tKey = "t") {
  const out = [];
  for (let i = 1; i < samples.length; i++) {
    const dtSec = Math.max(0.05, ((samples[i][tKey] ?? 0) - (samples[i - 1][tKey] ?? 0)) / 1000);
    const dx = samples[i].x - samples[i - 1].x;
    const dz = samples[i].z - samples[i - 1].z;
    const jump = Math.hypot(dx, dz);
    const maxJump = Math.max(28, 90 * dtSec);
    out.push({
      i,
      t0: samples[i - 1][tKey],
      t1: samples[i][tKey],
      dtMs: (samples[i][tKey] ?? 0) - (samples[i - 1][tKey] ?? 0),
      x0: samples[i - 1].x,
      x1: samples[i].x,
      jump: Number(jump.toFixed(3)),
      impliedSpeed: Number((jump / dtSec).toFixed(2)),
      maxJump: Number(maxJump.toFixed(2)),
      flagged: jump > maxJump,
      gapOver200: (samples[i][tKey] ?? 0) - (samples[i - 1][tKey] ?? 0) > 200,
    });
  }
  return out;
}

const flightJumps = jumps(flight, "t");
const airborne = flight.filter((s) => (s.agl ?? 0) > 4 && s.mode !== "drive" && s.mode !== "walk");
const before = airborne.filter((s) => s.x < DECK.minX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
const within = airborne.filter((s) => s.x >= DECK.minX && s.x <= DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);
const beyond = airborne.filter((s) => s.x > DECK.maxX && s.z >= DECK.minZ && s.z <= DECK.maxZ);

const loopSamples = loops.samples;
const loopJumps = jumps(loopSamples, "tMs");
const ids = [...new Set(loopSamples.map((s) => s.id))];
const fixture = loopSamples.filter((s) => s.fixtureView);
const camY = loopSamples.map((s) => s.camera?.y).filter((y) => y != null);
const modes = [...new Set(loopSamples.map((s) => s.player?.mode))];
const yawFlips = [];
for (let i = 1; i < loopSamples.length; i++) {
  if (Math.sign(loopSamples[i].yaw) !== Math.sign(loopSamples[i - 1].yaw) && loopSamples[i].yaw !== loopSamples[i - 1].yaw) {
    yawFlips.push({ tMs: loopSamples[i].tMs, from: loopSamples[i - 1].yaw, to: loopSamples[i].yaw, x: loopSamples[i].x });
  }
}

const frozenA = fs.readFileSync(path.join(ROOT, "negative-tests/frozen-identical-a.png"));
const frozenB = fs.readFileSync(path.join(ROOT, "negative-tests/frozen-identical-b.png"));
const emptyWebm = fs.statSync(path.join(ROOT, "negative-tests/empty-0byte.webm")).size;
const blankStill = fs.statSync(path.join(ROOT, "negative-tests/blank-near-uniform.png")).size;

const v3 = JSON.parse(fs.readFileSync("E:/git-city/qa/ink/review/gate-d-v3/gate-d-v3-metrics.json", "utf8"));
const v3samples = v3.ink16AirbornePassAndWaterline?.samples ?? [];
const v3stuck = v3samples.length > 0 && v3samples.every((s) => s.x === 432 && s.z === -1148);

const out = {
  flight: {
    sampleCount: flight.length,
    start: flight[0],
    end: flight[flight.length - 1],
    zUnique: [...new Set(flight.map((s) => s.z))],
    warpCounts: [...new Set(flight.map((s) => s.warpCount))],
    fixtureViews: flight.filter((s) => s.fixtureView).length,
    modes: [...new Set(flight.map((s) => s.mode))],
    beforeCount: before.length,
    withinCount: within.length,
    beyondCount: beyond.length,
    withinXs: within.map((s) => s.x),
    beyondXs: beyond.map((s) => s.x),
    maxDtMs: Math.max(...flightJumps.map((j) => j.dtMs)),
    gapsOver200: flightJumps.filter((j) => j.gapOver200),
    flaggedWarps: flightJumps.filter((j) => j.flagged),
    gap5652: flightJumps.find((j) => j.t0 === 5652),
    climbGap: flightJumps.find((j) => j.t0 === 1253),
    allJumps: flightJumps,
  },
  loops: {
    startTurn: loops.startTurn,
    startSide: loops.startSide,
    expectedSides: loops.expectedSides,
    turnEvents: loops.turnEvents,
    sampleCount: loopSamples.length,
    ids,
    fixtureCount: fixture.length,
    cameraYRange: camY.length ? [Math.min(...camY), Math.max(...camY)] : null,
    modes,
    xRange: [Math.min(...loopSamples.map((s) => s.x)), Math.max(...loopSamples.map((s) => s.x))],
    maxDtMs: Math.max(...loopJumps.map((j) => j.dtMs)),
    gapsOver200Count: loopJumps.filter((j) => j.gapOver200).length,
    gapsOver200: loopJumps.filter((j) => j.gapOver200).map((j) => ({ t0: j.t0, t1: j.t1, dtMs: j.dtMs, x0: j.x0, x1: j.x1 })),
    yawFlips,
    first: loopSamples[0],
    last: loopSamples[loopSamples.length - 1],
  },
  approaches: {
    sampleCount: approaches.length,
    events: approaches.map((s) => ({ event: s.event, x: s.x, z: s.z, mode: s.mode, camY: s.camera?.y })),
  },
  negativesIndependent: {
    frozenIdenticalBytes: frozenA.equals(frozenB),
    frozenShaA: crypto.createHash("sha256").update(frozenA).digest("hex"),
    frozenShaB: crypto.createHash("sha256").update(frozenB).digest("hex"),
    emptyWebmBytes: emptyWebm,
    blankStillBytes: blankStill,
    v3SampleCount: v3samples.length,
    v3AllStuckAt432Neg1148: v3stuck,
  },
};

fs.writeFileSync("E:/git-city/qa/ink/review/gate-d-v4b-qa/trace-analysis.json", JSON.stringify(out, null, 2));
console.log(JSON.stringify({
  flightGap: out.flight.gap5652,
  climbGap: out.flight.climbGap,
  flightGapsOver200: out.flight.gapsOver200.length,
  withinXs: out.flight.withinXs,
  beyondXs: out.flight.beyondXs,
  loopMaxDt: out.loops.maxDtMs,
  loopGapsOver200: out.loops.gapsOver200Count,
  loopIds: out.loops.ids,
  negatives: out.negativesIndependent,
}, null, 2));
