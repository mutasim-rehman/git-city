/** Run with node --import ./scripts/map/hook.mjs scripts/check-gates.mjs */
import assert from "node:assert/strict";
import { visit, crossGate } from "@/game/world/visit";
import { opened, roomAt, standing } from "@/lib/city/genesis/inside";
import { PAD, RESIDENCES } from "@/lib/city/genesis";
import { furnished } from "@/ink/build/genesis/inside";

assert.equal(opened().length, RESIDENCES.length);
for (const { r, c, s } of opened()) {
  if (r.key === "sixteen") continue;
  const d = PAD[r.tier][1] + 3;
  const p = { x: r.x + c*r.gate + s*d, z: r.z - s*r.gate + c*d, y: r.y, yaw: 0 };
  const start = { ...p };
  let count = 0;
  const space = { add() { count++; return () => count--; } };
  const mesh = furnished(r.key);
  assert(mesh.solid.position.length > 0 && mesh.light.every(Number.isFinite));
  assert(!crossGate(p, space));
  visit.ready.add(r.key);
  assert(crossGate(p, space), r.key);
  assert(count > 0);
  assert.equal(roomAt(p.x, p.y, p.z)?.home.r.key, r.key);
  assert.equal(standing(p.x, p.z, p.y, r.y), p.y);
  assert(crossGate(p, space));
  assert.deepEqual(p, start);
  assert.equal(count, 0);
}
console.log(visit.ready.size, "gate round trips passed");
