// Node microbench. Measures worker work and main-thread adoption separately.
import { furnished } from "@/ink/build/genesis/inside";
import { INSIDES } from "@/lib/city/genesis/inside";
import { Press } from "@/ink/build/press";
import { printed } from "@/ink/build/masonry";
import { boxOf } from "@/components/city/cull";
import { Mesh, Box3 } from "three";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import fs from "node:fs";
const out = "../qa/velocity/" + (process.argv[2] || "local");
fs.mkdirSync(out, { recursive: true });
const result = {},
  old = Press.prototype.done;
let pack = 0;
Press.prototype.done = function () {
  const t = performance.now(),
    v = old.call(this);
  pack += performance.now() - t;
  return v;
};
const median = (values) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
for (let j = -1; j < 5; j++) {
  let generate = 0,
    adopt = 0,
    bytes = 0,
    triangles = 0,
    points = 0;
  const hash = createHash("sha256");
  pack = 0;
  for (const key of Object.keys(INSIDES)) {
    const f = furnished(key);
    generate += f.ms;
    for (const p of [f.solid, ...f.leaves.map((l) => l.printed)]) {
      const a = performance.now(),
        g = printed(p),
        m = new Mesh(g);
      m.position.set(...p.centre);
      m.scale.setScalar(0.01);
      const box = boxOf(m);
      adopt += performance.now() - a;
      const pos = g.attributes.position;
      assert.ok(new Box3().setFromBufferAttribute(pos).applyMatrix4(m.matrixWorld).equals(box));
      const data = new Int16Array(pos.count * 4);
      for (let i = 0; i < pos.count; i++) {
        data[i * 4] = pos.getX(i);
        data[i * 4 + 1] = pos.getY(i);
        data[i * 4 + 2] = pos.getZ(i);
        data[i * 4 + 3] = g.attributes.cell?.getX(i) ?? 0;
      }
      hash.update(data);
      for (const b of [p.index, p.normal, p.tint, p.pen, p.uv]) hash.update(b);
      for (const b of Object.values(p)) if (ArrayBuffer.isView(b)) bytes += b.byteLength;
      points += pos.count;
      triangles += p.index.length / 3;
      g.dispose();
      m.material.dispose();
    }
  }
  if (j < 0) continue;
  for (const [k, v] of Object.entries({ generate, pack, adopt })) (result[k] ??= []).push(v);
  Object.assign(result, { bytes, points, triangles, hash: hash.digest("hex") });
}
result.medians = Object.fromEntries(["generate", "pack", "adopt"].map((k) => [k, median(result[k].slice())]));
console.log(result);
fs.writeFileSync(out + "/mesh.json", JSON.stringify(result, null, 2));
