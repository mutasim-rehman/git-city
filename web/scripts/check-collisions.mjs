// Node 24. Use the same procedural inputs as the browser, without a WebGL scene.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {box,GroundIndex,contact,moveBody} from "../src/game/physics/Footprints.ts";
import {profiles,parked} from "../src/game/content/vehicleShapes.ts";
registerHooks({resolve(id,ctx,next){
  if(id.startsWith(".")&&!id.endsWith(".ts")&&!id.endsWith(".js"))return next(id+".ts",ctx);
  return next(id,ctx);
}});
const {airspace,ground}=await import("../src/game/airspace.ts");
const {parcels,soundLayout}=await import("../src/lib/city/sound.ts");
const {scenery}=await import("../src/lib/city/scenery.ts");
const {design}=await import("../src/lib/city/design.ts");
const {stops}=await import("../src/game/post.ts");
const {surface}=await import("../src/lib/city/relief.ts");
const layout=soundLayout(parcels().map((_,i)=>({id:i,height:45})));
const space=airspace(layout.buildings);
const {trunks,rails,stone,supports}=scenery(layout,1);
const {harbors}=await import("../src/lib/city/relief.ts");
for(const {name,path} of harbors){
  const warehouses=stone.filter(part=>part[6]==="#875746");
  for(const p of path){
    for(const [x,,z,w,,d] of warehouses){
      assert.ok(Math.abs(p.x-x)>w/2+8 || Math.abs(p.z-z)>d/2+8,name+" approach blocked by a warehouse");
    }
  }
}
const clear=[];
const {passEdges}=await import("../src/lib/city/passEdges.ts");
const {barriers}=passEdges();
assert.ok(barriers.length>0);
for(const [x,z,w,d,h,y] of supports)clear.push(space.add(x,z,w,d,h,"building","bridge support",y));
for(const rail of barriers)clear.push(space.physical.add(rail));
console.log(barriers.length,"pass edge sections");
const {shops,shell}=await import("../src/components/city/blocks.ts");
for(const {x,z,h} of shops().map(shell))clear.push(space.add(x,z,3,9.5,h,"building","shop "+x+","+z));
for(const [x,z,h] of trunks)clear.push(space.add(x,z,.5,.5,h*.7,"trunk"));
for(const [x,z,w,d,h] of rails)clear.push(space.add(x,z,w,d,h,"rail"));
const district=design(new Set());
for(const {x,z,id} of parked){
  const [w,d,,h]=profiles[id];
  assert.ok(x-w>10);
  clear.push(space.add(x,z,w,d,h,"npc","parked "+id));
}
for(const [x,,z,w,h,d] of district.structures)clear.push(space.add(x,z,w/2,d/2,h,w<1?"pole":"building"));
for(const {x,z,id} of district.poles)clear.push(space.add(x,z,.315,.315,9,"pole",id));
for(const [i,s] of stops.entries()){
  clear.push(space.add(s.x+3,s.z,1.45,2.45,2.92,"counter",s.name),
    space.add(s.x+1.22,s.z,.43,2.475,1.09,"counter",s.name+" shelf"));
  if(i<4)clear.push(space.add(s.x-2.35,s.z+4.85,.055,.055,3.2,"pole",s.name+" bus sign"));
}
for(let j=0;j<6;j++){
  clear.push(space.add(-13,-185-18*j,2,6,1.1,"planter"),space.add(-10.06,-185-18*j,.565,2.5,1.09,"bench"));
}
// Crown Park trace. The old test collided at the simulated centre, well clear of the rendered car.
assert.ok(Math.hypot(1.09281,-283.56889+279.56945)<4.4);
assert.equal(contact(box("player","cm1",0,-279.56945,2.06,4.85,2.91),
  box("npc","cm4 #18",4.48784,-283.38521,1.94,4.96,3.02,0,-.05405)),null);
console.log(layout.buildings.length,"buildings",trunks.length,"trees",layout.roads.length,"road segments");
const failures=new Set();
for(const [id,[w,d,,h]] of Object.entries(profiles)){
  let checks=0;
  for(const r of layout.roads){
    const dx=r.x2-r.x1,dz=r.z2-r.z1,n=Math.ceil(Math.hypot(dx,dz));
    let prev;
    for(let i=0;i<=n;i++){
      const x=r.x1+dx*i/n,z=r.z1+dz*i/n,y=ground(x,z);
      const a=box("player",id,x,z,w,d,h,y,Math.atan2(dx,dz));
      for(const b of space.physical.at(x,z)??[]){
        if(contact(a,b))failures.add(r.id+" "+b.kind+" "+b.id);
      }
      if(y<surface(x,z)||Math.abs(y-prev)>.85)failures.add(r.id+" terrain "+x+" "+z);
      prev=y;checks++;
    }
  }
  // Parallel clearance and a true impact including thin objects at 60 m/s.
  for(const kind of ["building","pole","trunk","bench","npc"]){
    const index=new GroundIndex(),half=kind==="building"?9:.14;
    const obstacle=box(kind,"fixture",0,-20,half,half,4);
    const remove=index.add(obstacle);
    const a=box("player",id,w+half+.01,0,w,d,h);
    const v={x:0,z:-60};
    const move=(x,z)=>moveBody(a,{x,z,yaw:0},v,1300,index,[],()=>{});
    assert.equal(move(a.x,-40),0);
    a.x=0;a.z=0;
    assert.equal(move(0,-40),60);
    assert.ok(a.z>=-20+d+half-1e-6);
    v.z=4;assert.equal(move(0,0),0);assert.ok(Math.abs(a.z)<1e-6);
    remove();remove();
    assert.equal(index.at(0,-20).size,0);
  }
  const tiles=new GroundIndex();
  for(let cycle=0;cycle<3;cycle++){
    const remove=tiles.add(box("building","corner",64,64,3,15,6));
    assert.equal(tiles.nearby(64,64,12).size,1);
    const slide=box("player",id,60-w,62,w,d,h),velocity={x:3,z:12};
    moveBody(slide,{x:62-w,z:68,yaw:0},velocity,1300,tiles,[],()=>{});
    assert.equal(velocity.x,0);assert.equal(velocity.z,12);
    assert.ok(Math.abs(slide.z-68)<1e-6);
    remove();assert.equal(tiles.nearby(64,64,12).size,0);
  }
  const body=box("player",id,63,63,w,d,h);
  for(const kind of ["trigger","road"])assert.equal(contact(body,box(kind,"curb",64,64,6,6,.2)),null);
  assert.equal(contact(body,box("trunk","canopy",64,64,6,6,3,5)),null);
  const npc=box("npc","side",63+w+2.01,63,2,5,3);
  assert.equal(contact(body,npc),null);
  npc.yaw=Math.PI/2;assert.ok(contact(body,npc));
  const v={x:0,z:-20};
  const moving={body:box("npc","rear",63,48,2,4,3),mass:1300,vx:0,vz:0,slow:()=>{}};
  const impact=moveBody(body,{x:63,z:40,yaw:0},v,1300,new GroundIndex(),[moving],()=>{});
  assert.equal(impact,10);
  console.log(id,checks,"centre samples plus contact and recovery tests");
}
for(const remove of clear)remove();
assert.ok([...space.physical.nearby(0,0,500)].every(b=>b.kind==="building"));
console.log(failures.size,"obstructions", [...failures].slice(0,40));
assert.equal(failures.size,0);
