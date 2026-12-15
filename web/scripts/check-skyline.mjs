import assert from "node:assert/strict";
import { makeCourse, newRun, advance, step } from "../src/game/skyline.ts";

const park = { maxX: -12, minZ: -500, maxZ: 500 };
const roofs = Array.from({ length: 32 }, (_, id) => ({
  id,
  city: "lahore",
  x: 2200 * Math.cos((id * Math.PI) / 16),
  z: 2200 * Math.sin((id * Math.PI) / 16),
}));
for (let day = 0; day < 12; day++) {
  const c = makeCourse(park, roofs, day);
  assert.deepEqual(c, makeCourse(park, roofs, day));
  assert.ok(Math.abs(c.x - Math.sin(c.yaw) * c.distance - c.target.x) < 1e-6);
  assert.ok(Math.abs(c.z - Math.cos(c.yaw) * c.distance - c.target.z) < 1e-6);
  function fly(steer) {
    const r = newRun();
    while (!r.done && r.ticks < 6000) {
      const g = c.gates[r.next];
      const aim = (d, v) =>
        Math.abs(d - 0.11 * v) < 0.5 ? 0 : Math.sign(d - 0.11 * v);
      advance(
        r,
        c,
        steer && g ? aim(g.x - r.x, r.vx) : 0,
        steer && g ? aim(g.y - r.y, r.vy) : 0,
      );
    }
    assert.ok(r.done);
    assert.equal(r.next, c.gates.length);
    assert.equal(r.samples.length, Math.ceil(r.ticks / 4));
    return r;
  }
  const clean = fly(true),
    idle = fly(false);
  assert.equal(clean.perfect, 16);
  assert.ok(clean.ticks * step < idle.ticks * step - 5);
  assert.deepEqual(clean.samples, fly(true).samples);
}
console.log(
  "12 daily flights passed. All gates reachable, clean runs faster, ghost deterministic.",
);
for (const target of [...roofs, {id:"near", x:0,z:0,city:"karachi"}]) {
  const c = makeCourse(park, roofs, 42, target);
  assert.equal(c.target, target);
  assert.ok(Math.abs(c.distance-2200)<1e-6);
  assert.ok(Math.abs(c.x-Math.sin(c.yaw)*c.distance-target.x)<1e-6);
  assert.ok(Math.abs(c.z-Math.cos(c.yaw)*c.distance-target.z)<1e-6);
}
console.log("33 custom rooftop approaches passed.");
