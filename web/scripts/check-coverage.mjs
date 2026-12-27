import { PerspectiveCamera } from "three";
import { anchorBend, releaseBend } from "@/components/city/bend";
import { resetCoverage, cover, outside } from "@/components/city/coverage";
import { furnished } from "@/ink/build/genesis/inside";
import { INSIDES } from "@/lib/city/genesis/inside";
import assert from "node:assert/strict";

const camera = new PerspectiveCamera(70, 1.6, 0.1, 500);
camera.updateMatrixWorld();
const quad = new Float32Array([-3, -3, -4, 3, -3, -4, 3, 3, -4, -3, 3, -4]);
const test = (x, z) => outside(x, 0, z, 0.2, 0.2, 0.2, true);
resetCoverage(camera);
assert.equal(test(0, -20), false);
cover(quad, camera);
assert.equal(test(0, -20), true);
assert.equal(test(0, -3), false);
assert.equal(test(18, -20), false);
assert.equal(test(0, 3), true);
assert.equal(outside(0, 0, -4, 6, 2, 3), false);
resetCoverage(camera);
cover(new Float32Array([...quad.slice(0, 3), ...quad.slice(9), ...quad.slice(6, 9), ...quad.slice(3, 6)]), camera);
assert.equal(test(0, -20), false, "back face");
anchorBend(camera, 0.5);
resetCoverage(camera);
cover(quad, camera);
assert.equal(test(0, -20), false, "transition");
releaseBend();
let intervals = 0,
  triangles = 0;
for (const key of Object.keys(INSIDES)) {
  const { ranges, solid } = furnished(key),
    { index, centre, position } = solid;
  let cursor = 0;
  for (const r of ranges) {
    assert.equal(r.start, cursor);
    assert.equal(r.count % 3, 0);
    for (const end = r.start + r.count; cursor < end; cursor++) {
      const j = index[cursor] * 4;
      if (
        Math.abs(centre[0] + 0.01 * position[j] - r.x) > r.w + 0.00001 ||
        Math.abs(centre[1] + 0.01 * position[j + 1] - r.y) > r.h + 0.00001 ||
        Math.abs(centre[2] + 0.01 * position[j + 2] - r.z) > r.d + 0.00001
      )
        throw Error(key + " escaped range: " + cursor);
    }
    intervals++;
  }
  assert.equal(cursor, index.length);
  triangles += cursor / 3;
}
console.log({ intervals, triangles });
