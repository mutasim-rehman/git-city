// node --experimental-strip-types scripts/check-calder.mjs
import assert from "node:assert/strict";
import { pass, land, surface, nearestPass } from "../src/lib/city/relief.ts";
let length = 0,
  grade = 0;
assert.deepEqual(pass[0], { x: 0, z: -1260, y: 0 });
assert.deepEqual(pass.at(-1), { x: -1150, z: -420, y: 0 });
// Match the NW-SE triangulation of the high-detail terrain patches.
function mesh(x, z) {
  const X = Math.floor(x / 12) * 12,
    Z = Math.floor(z / 12) * 12,
    u = (x - X) / 12,
    v = (z - Z) / 12;
  return (
    land(X, Z) * (1 - Math.max(u, v)) +
    land(X + 12, Z + 12) * Math.min(u, v) +
    land(X + 12, Z) * Math.max(0, u - v) +
    land(X, Z + 12) * Math.max(0, v - u)
  );
}
for (let i = 1; i < pass.length; i++) {
  const a = pass[i - 1],
    b = pass[i],
    d = Math.hypot(b.x - a.x, b.z - a.z);
  assert.ok(d > 0);
  length += d;
  grade = Math.max(grade, Math.abs(b.y - a.y) / d);
  for (let j = 0; j < 10; j++) {
    const t = j / 10,
      x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t,
      y = a.y + (b.y - a.y) * t;
    assert.ok(Math.abs(nearestPass(x, z).y - y) < 1e-6);
    assert.ok(surface(x, z) < y);
    assert.ok(mesh(x, z) < y, "Buried road at " + i);
  }
}
assert.ok(grade < 0.18);
assert.ok(land(-905, -2220) < surface(-905, -2220));
console.log({ length, grade, peak: Math.max(...pass.map((p) => p.y)) });
