// INK-16A · Full-width Calder pass + Margalla Ringway merge clearance verifier
// Usage from web/:
//   node scripts/check-ink-clearance.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

const webDir = path.resolve(import.meta.dirname, "..");
registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith("@/")) {
      const target = path.join(webDir, "src", id.slice(2));
      const full = fs.existsSync(target + ".ts") ? target + ".ts" : target + ".tsx";
      return next(pathToFileURL(full).href, ctx);
    }
    if (id.startsWith(".") && ctx.parentURL?.startsWith("file:") && !/\.[cm]?[jt]sx?$/.test(id)) {
      const dir = path.dirname(new URL(ctx.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
      const base = path.resolve(dir, id);
      if (fs.existsSync(base + ".ts")) return next(pathToFileURL(base + ".ts").href, ctx);
    }
    return next(id, ctx);
  },
});

const { pass, land, surface, nearestPass } = await import("@/lib/city/relief");
const { passPoint } = await import("@/lib/city/passEdges");
const { CURVED_CORRIDORS, nearestNetworkRoad } = await import("@/lib/city/roadNetwork");

// Exact NW-SE terrain triangulation matching terrain.ts & check-calder.mjs
function meshHeight(x, z) {
  const X = Math.floor(x / 12) * 12;
  const Z = Math.floor(z / 12) * 12;
  const u = (x - X) / 12;
  const v = (z - Z) / 12;
  return (
    land(X, Z) * (1 - Math.max(u, v)) +
    land(X + 12, Z + 12) * Math.min(u, v) +
    land(X + 12, Z) * Math.max(0, u - v) +
    land(X, Z + 12) * Math.max(0, v - u)
  );
}

// 1. Exhaustive full-width Calder pass triangle clearance check (all 305 segments, 16x21 samples/seg)
let passMinGap = Infinity;
let passPilotMinGap = Infinity;
let passNonPositive = 0;
let passSamples = 0;
let worstPass = null;

for (let i = 1; i < pass.length; i++) {
  const l = passPoint(i - 1, -10, 0.08);
  const r = passPoint(i - 1, 10, 0.08);
  const L = passPoint(i, -10, 0.08);
  const R = passPoint(i, 10, 0.08);
  for (let j = 0; j < 16; j++) {
    for (let k = 0; k <= 20; k++) {
      const u = j / 16;
      const v = k / 20;
      const x = l[0] * Math.max(0, 1 - u - v) + R[0] * Math.max(0, u + v - 1) + L[0] * Math.min(u, 1 - v) + r[0] * Math.min(v, 1 - u);
      const y = l[1] * Math.max(0, 1 - u - v) + R[1] * Math.max(0, u + v - 1) + L[1] * Math.min(u, 1 - v) + r[1] * Math.min(v, 1 - u);
      const z = l[2] * Math.max(0, 1 - u - v) + R[2] * Math.max(0, u + v - 1) + L[2] * Math.min(u, 1 - v) + r[2] * Math.min(v, 1 - u);
      const gap = y - meshHeight(x, z);
      passSamples++;
      if (gap <= 0) passNonPositive++;
      if (gap < passMinGap) {
        passMinGap = gap;
        worstPass = { seg: i, x: +x.toFixed(2), z: +z.toFixed(2), y: +y.toFixed(3), gap: +gap.toFixed(4) };
      }
      if (i <= 32 && gap < passPilotMinGap) {
        passPilotMinGap = gap;
      }
    }
  }
}

// 2. Full-width Margalla Ringway merge check around (0, -1380) and entire Ringway corridor
const ringway = CURVED_CORRIDORS.find((c) => c.id === "ringway");
assert.ok(ringway, "Margalla Ringway corridor must exist");
let ringwayMinGap = Infinity;
let ringwayNonPositive = 0;
let ringwaySamples = 0;
let worstRingway = null;
const halfW = ringway.width * 0.5;

for (let i = 1; i < ringway.points.length; i++) {
  const a = ringway.points[i - 1];
  const b = ringway.points[i];
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  for (let s = 0; s <= 8; s++) {
    const t = s / 8;
    const cx = a.x + dx * t;
    const cz = a.z + dz * t;
    const cy = a.y + (b.y - a.y) * t + 0.08;
    for (let w = -4; w <= 4; w++) {
      const lat = (w / 4) * halfW;
      const x = cx + nx * lat;
      const z = cz + nz * lat;
      const gap = cy - meshHeight(x, z);
      ringwaySamples++;
      if (gap <= 0) ringwayNonPositive++;
      if (gap < ringwayMinGap) {
        ringwayMinGap = gap;
        worstRingway = { seg: i, x: +x.toFixed(2), z: +z.toFixed(2), y: +cy.toFixed(3), gap: +gap.toFixed(4) };
      }
    }
  }
}

// 3. Explicit Ringway-to-Calder merge junction box check at (0, -1380)
const mergeCheck = {
  passAtMerge: nearestPass(0, -1380),
  netAtMerge: nearestNetworkRoad(0, -1380),
  soilAtMerge: +meshHeight(0, -1380).toFixed(4),
  surfaceAtMerge: surface(0, -1380),
};
assert.ok(mergeCheck.passAtMerge.y - mergeCheck.soilAtMerge > 0.2, "Merge soil too close to Calder deck");
assert.ok(mergeCheck.netAtMerge.y - mergeCheck.soilAtMerge > 0.2, "Merge soil too close to Ringway deck");
assert.equal(passNonPositive, 0, `Calder pass has ${passNonPositive} nonpositive gaps (worst=${JSON.stringify(worstPass)})`);
assert.equal(ringwayNonPositive, 0, `Margalla Ringway has ${ringwayNonPositive} nonpositive gaps (worst=${JSON.stringify(worstRingway)})`);

console.log(
  "[INK-16A] CLEARANCE PASSED:",
  JSON.stringify({
    passSamples,
    passNonPositive,
    passMinGap: +passMinGap.toFixed(4),
    passPilotMinGap: +passPilotMinGap.toFixed(4),
    worstPass,
    ringwaySamples,
    ringwayNonPositive,
    ringwayMinGap: +ringwayMinGap.toFixed(4),
    worstRingway,
    mergeSoil: mergeCheck.soilAtMerge,
  }),
);
