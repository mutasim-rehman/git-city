// Node 24. Build the actual worker geometry rather than a simplified collision scene.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(id,ctx,next) {
  if(id.startsWith("@/"))id=new URL("../src/"+id.slice(2),import.meta.url).href;
  if((id.startsWith(".")||id.startsWith("file:"))&&!/\.[jt]s$/.test(id))id+=".ts";
  return next(id,ctx);
}});
const {generateTerrain,terrainSolids}=await import("../src/components/city/terrain.ts");
const {soundLayout}=await import("../src/lib/city/sound.ts");
const {ground,airspace}=await import("../src/game/airspace.ts");
const {box,contact}=await import("../src/game/physics/Footprints.ts");
const {route,tiles}=generateTerrain();
const {physical:index,block}=airspace([]);
const solids=[...route.barriers,...[route,...tiles].flatMap(t=>terrainSolids(t.g))];
const remove=index.addStatic(solids);
const overhead=solids.filter(b=>b.overhead);
assert.ok(overhead.length>0);
for(const b of overhead){
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
  const u=b.w+3.99,v=b.d+3.99;
  assert.ok(block(b.x+u*c+v*s,b.z-u*s+v*c,4)>=b.y+b.h,b.id);
}
let samples=0;
const blocked=new Set();
for (const r of soundLayout([]).roads){
  const dx=r.x2-r.x1,dz=r.z2-r.z1,n=Math.ceil(Math.hypot(dx,dz));
  for(let j=0;j<=n;j++) {
    const x=r.x1+dx*j/n,z=r.z1+dz*j/n;
    const player=box("player","car",x,z,2.15,5.12,3.9,ground(x,z),Math.atan2(dx,dz));
    for(const other of index.at(x,z)??[])
      if(contact(player,other))blocked.add(r.id+" "+other.id);
    samples++;
  }
}
console.log({solids:solids.length,samples,blocked:[...blocked].slice(0,12)});
assert.equal(blocked.size,0);
remove();
for(const b of solids)assert.ok(!index.at(b.x,b.z)?.has(b));
const tree=overhead.find(b=>b.kind==="trunk" && block(b.x,b.z)<b.y+b.h);
assert.ok(tree);
const unmount=index.addStatic([tree]);
assert.equal(block(tree.x,tree.z),tree.y+tree.h);
unmount();
assert.ok(block(tree.x,tree.z)<tree.y+tree.h);
