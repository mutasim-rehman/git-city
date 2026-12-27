import assert from "node:assert/strict";
import { PerspectiveCamera, Vector3 } from "three";
import { anchorBend, bendOffset, bendPoint } from "@/components/city/bend";
const camera = new PerspectiveCamera(),
  scratch = new Vector3();
const tiles = Array.from({ length: 2048 }, (_, i) => {
  const point = new Vector3(((i % 64) - 32) * 80, i % 120, ((i >> 6) - 16) * 96);
  return { point, offset: bendOffset(point) };
});
function frame(i, cached, check) {
  camera.position.set(i * 3, 5 + i, i - 100);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  anchorBend(camera, i < 5 ? i / 5 : 1);
  let hash = 0;
  for (const t of tiles) {
    const v = bendPoint(scratch.copy(t.point), cached ? t.offset : undefined);
    hash += v.x + v.y + v.z;
    if (check) assert.ok(v.equals(bendPoint(t.point.clone())));
  }
  return hash;
}
for (let i = 0; i < 100; i++) frame(i, true, true);
const results = [[], []];
for (let j = 0; j < 6; j++)
  for (const cached of [false, true, true, false]) {
    const start = performance.now();
    let h = 0;
    for (let i = 0; i < 100; i++) h += frame(i, cached, false);
    assert.ok(Number.isFinite(h));
    results[+cached].push((performance.now() - start) / 100);
  }
console.log(
  "median ms per 2048 static centres (dynamic, cached)",
  results.map((r) => r.sort((a, b) => a - b)[6]),
);
