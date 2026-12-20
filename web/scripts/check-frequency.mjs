// Node 24. Run from web with node scripts/check-frequency.mjs.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(id, ctx, next) {
    if (id.startsWith("@/"))
      id = new URL("../src/" + id.slice(2), import.meta.url).href;
    return next(
      (id.startsWith(".") || id.startsWith("file:")) && !/\.[jt]s$/.test(id)
        ? id + ".ts"
        : id,
      ctx,
    );
  },
});
const { approachCue, catchSignal, cueAt, count, tapes } =
  await import("../src/game/frequency.ts");
const { ground, distance } = await import("../src/game/airspace.ts");
const { nearestPass, onPier, surface, land } =
  await import("../src/lib/city/relief.ts");
let n = 0;
assert.equal(tapes.length, 7);
assert.equal(cueAt(-1), null);
for (const [i, tape] of tapes.entries()) {
  for (const [step, c] of tape.path.entries()) {
    const start = approachCue(n);
    assert.ok(start && Number.isFinite(start.yaw));
    const dx = c.x - start.x,
      dz = c.z - start.z;
    assert.ok(-dx * Math.sin(start.yaw) - dz * Math.cos(start.yaw) > 10);
    const cue = cueAt(n++);
    assert.equal(cue.point, c);
    assert.equal(cue.step, step);
    assert.equal(cue.i, i);
    assert.ok(Number.isFinite(c.turn));
    assert.ok(ground(c.x, c.z) >= surface(c.x, c.z));
    if (i === 0 || i === 1) assert.equal(c.x, 0);
    if (i >= 2 && i <= 4) assert.ok(nearestPass(c.x, c.z).distance < 0.01);
    if (i > 4) assert.ok(onPier(c.x, c.z));
    if (step) assert.ok(distance(c, tape.path[step - 1]) > 25);
    assert.ok(catchSignal(c, { x: c.x - 4, z: c.z }, c, 11));
    assert.ok(!catchSignal(c, c, c, 0), "Parked cars cannot collect signals");
    assert.ok(
      !catchSignal(c, { x: c.x - 80, z: c.z }, c, 16),
      "No jump rewards",
    );
    assert.ok(
      !catchSignal(c, { x: c.x - 12, z: c.z }, { x: c.x - 14, z: c.z }, 8),
    );
  }
}
assert.equal(n, count);
assert.equal(cueAt(count), null);
assert.ok(land(-898, -2560) > 130);
assert.ok(land(-898, -2450) < surface(-898, -2450));
console.log(
  "Validated",
  n,
  "signals across",
  tapes.length,
  "tapes and waterfall clearance.",
);
