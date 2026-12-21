// node --experimental-strip-types scripts/check-calder.mjs
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
registerHooks({
  resolve(id, ctx, next) {
    return next(
      id.startsWith(".") && !/\.[jt]s$/.test(id) ? id + ".ts" : id,
      ctx,
    );
  },
});
const { pass, land, surface, nearestPass } = await import("../src/lib/city/relief.ts");
const { passPoint } = await import("../src/lib/city/passEdges.ts");
const {CURVED_CORRIDORS,corridorPoint}=await import("../src/lib/city/roadNetwork.ts");
let clearance = Infinity;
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
  // Use the two actual asphalt triangles, including the outer edges.
  // ground() snaps to the pass centreline and would hide protrusions.
  const l = passPoint(i - 1, -10, 0.08),
    r = passPoint(i - 1, 10, 0.08);
  const L = passPoint(i, -10, 0.08),
    R = passPoint(i, 10, 0.08);
  for (let j = 0; j < 16; j++)
    for (let k = 0; k <= 20; k++) {
      const u = j / 16,
        v = k / 20;
      const [x, y, z] = l.map(
        (d, n) =>
          d * Math.max(0, 1 - u - v) +
          R[n] * Math.max(0, u + v - 1) +
          L[n] * Math.min(u, 1 - v) +
          r[n] * Math.min(v, 1 - u),
      );
      const gap = y - mesh(x, z);
      assert.ok(gap > 0, "Terrain crossed the asphalt at " + [x, z]);
      clearance = Math.min(clearance, gap);
    }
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
console.log({
  length,
  grade,
  clearance,
  samples: (pass.length - 1) * 16 * 21,
  peak: Math.max(...pass.map((p) => p.y)),
});
let worst=Infinity, samples=0;
const buried=new Map();
for(const c of CURVED_CORRIDORS) {
  const deck=c.roadClass==="rural"?.08:c.roadClass==="highway"||c.roadClass==="arterial"?.12:.09;
  for(let i=1;i<c.points.length;i++) {
    const [a,b,d,e]=[i-1,i].flatMap(j=>[1,-1].map(side=>corridorPoint(c,j,side*c.width/2,deck)));
    for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){
      const u=j/6, v=k/8;
      const [x,y,z]=a.map((p,n)=>p*Math.max(0,1-u-v)+e[n]*Math.max(0,u+v-1)+d[n]*Math.min(u,1-v)+b[n]*Math.min(v,1-u));
      const gap=y-mesh(x,z);
      if(gap<=0 && gap<(buried.get(c.id)?.gap??Infinity))buried.set(c.id,{x,z,gap});
      worst=Math.min(worst,gap);
      samples++;
    }
  }
}
console.log({samples,worst,buried});
assert.equal(buried.size,0);
