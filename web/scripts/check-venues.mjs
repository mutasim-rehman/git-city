// Node 24. Exercise the same procedural venue data as the renderer.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {box, contact} from "../src/game/physics/Footprints.ts";

registerHooks({resolve(id,ctx,next){
  if (id.startsWith(".") && !id.endsWith(".ts") && !id.endsWith(".js")) return next(id+".ts",ctx);
  return next(id,ctx);
}});
const {soundLayout,parcels} = await import("../src/lib/city/sound.ts");
const {venueLayout} = await import("../src/lib/city/venues.ts");
const {courtyardHomes, developedLot, lotSurface} = await import("../src/lib/city/housing.ts");
const {land} = await import("../src/lib/city/relief.ts");
const {WORLD_DESTINATIONS} = await import("../src/lib/city/landUse.ts");
const {airspace, ground} = await import("../src/game/airspace.ts");
const {colliders, cells, signs} = venueLayout();
const space = airspace([]);
const unmount = colliders.map(c=>space.add(c.x,c.z,c.hw,c.hd,c.h,c.kind,c.label,c.y,c.yaw));
const errors = new Set();
const check = (body, source) => {
  for(const fixture of space.physical.at(body.x,body.z)??[]) {
    if(contact(body,fixture))errors.add(source+" intersects "+fixture.id+" at "+Math.round(fixture.x)+","+Math.round(fixture.z));
  }
};
let samples=0;
for (const r of soundLayout([]).roads) {
  const dx=r.x2-r.x1, dz=r.z2-r.z1, n=Math.ceil(Math.hypot(dx,dz));
  for(let i=0;i<=n;i++) {
    const x=r.x1+dx*i/n,z=r.z1+dz*i/n;
    for(const offset of [-.49,0,.49]) {
      const u=offset*r.width/Math.hypot(dx,dz);
      if(lotSurface(x+dz*u,z-dx*u)!==undefined) errors.add(r.id+" crosses venue pad");
    }
    // Cover the road width, including both lanes, at metre intervals.
    check(box("player","lane",x,z,r.width/2,.51,4,ground(x,z),Math.atan2(dx,dz)),r.id);
    samples++;
  }
}
const homes = courtyardHomes();
const {buildings} = soundLayout(parcels().map((_,id)=>({id,height:45})));
for(const p of buildings) {
  const shell=box("building","plot",p.x,p.z,p.width*.5,p.depth*.425,45);
  for(const fixture of space.physical.nearby(p.x,p.z,Math.max(p.width,p.depth))) {
    if(contact(shell,fixture))errors.add("Developer plot "+p.id+" intersects "+fixture.id);
  }
}
assert.ok(homes.length>=100);
assert.equal(signs.length, new Set(signs.map(s=>s.id)).size);
for(const d of WORLD_DESTINATIONS) {
  assert.ok(cells.some(c=>c.id===d.id));
  assert.ok(developedLot(d.x,d.z));
  // Full-size SUV along each intended entry line, from road to stopping point.
  const approaches={
    workshop:[[-12,52,-8],[0,52,-8],[12,52,-8]],
    petrol:[[-4,65,1],[6,65,6]],
    construction:[[17,53,21]],
    village:[[3,51,23]],
    hospital:[[16,70,14]],
    markaz:[[30,70,3]],
    farmstead:[[-5,34,10]],
    school:[[0,43,17]],
    railway:[[18,37,11]],
  };
  for(const [x,outer,inner] of approaches[d.archetype]??[]) {
    let height;
    for(let z=outer;z>=inner;z-=.5){
      const u=d.x+x*Math.cos(d.yaw)+z*Math.sin(d.yaw);
      const v=d.z-x*Math.sin(d.yaw)+z*Math.cos(d.yaw);
      const y=ground(u,v);
      if(Math.abs(y-height)>.78)errors.add(d.archetype+" has a steep entry at "+x+","+z);
      check(box("player","entry",u,v,2.11,4.99,3.88,y,d.yaw),d.archetype+" entry "+x);
      height=y;
    }
  }
}
for(const p of homes) {
  assert.ok(developedLot(p.x,p.z));
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const id="House "+p.corridor+" "+p.x.toFixed(1)+","+p.z.toFixed(1);
  const drive=(p.seed%2?-1:1)*p.width*.25;
  let height;
  for(let z=p.depth*.5+3;z<p.driveEnd+2;z+=.25) {
    const x=p.x+drive*c+z*s, v=p.z-drive*s+z*c;
    const y=ground(x,v);
    if(Math.abs(y-height)>.78) errors.add(id+" has a steep driveway");
    height=y;
    check(box("player","driveway",x,v,2.11,2.4,3.88,p.y,p.yaw),id);
  }
  if (Math.abs(land(p.x,p.z)-p.y)>.65) errors.add(id+" has uneven foundation");
  assert.ok(Math.abs(ground(p.x,p.z)-p.y-.205)<1e-6);
}
for(const remove of unmount)remove();
for(const p of homes)assert.equal(space.block(p.x,p.z),-Infinity);
console.log({samples,plots:buildings.length,homes:homes.length,venues:WORLD_DESTINATIONS.length,colliders:colliders.length,errors:errors.size});
assert.deepEqual([...errors].slice(0,15),[]);
