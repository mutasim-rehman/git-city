// Node 24. Use the same procedural inputs as the browser, without a WebGL scene.
import assert from "node:assert/strict";
import "./map/hook.mjs";
const {box,GroundIndex,contact,moveBody}=await import("../src/game/physics/Footprints.ts");
const {profiles,parked}=await import("../src/game/content/vehicleShapes.ts");
const {drawGround}=await import("../src/ink/build/works.ts");
const {airspace,ground}=await import("../src/game/airspace.ts");
const {parcels,soundLayout,shores}=await import("../src/lib/city/sound.ts");
const {scenery}=await import("../src/lib/city/scenery.ts");
const {design}=await import("../src/lib/city/design.ts");
const {stops}=await import("../src/game/post.ts");
const {jobs}=await import("../src/lib/city/jobs.ts");
const {surface}=await import("../src/lib/city/relief.ts");
const layout=soundLayout(parcels().map((_,i)=>({id:i,height:45})));
const space=airspace(layout.buildings);
const {trunks}=scenery(layout);
// Quays, bridges, piers and the park, exactly as the game registers them.
const works=drawGround().blocks;
const {harbors}=await import("../src/lib/city/relief.ts");
for(const {name,path} of harbors){
  for(const p of path)for(const [x,z,w,d,,kind,yaw] of works){
    if(kind!=="building"||yaw)continue;
    assert.ok(Math.abs(p.x-x)>w+8 || Math.abs(p.z-z)>d+8,name+" approach blocked at "+x+","+z);
  }
}
const clear=[];
const {passEdges}=await import("../src/lib/city/passEdges.ts");
const {barriers}=passEdges();
assert.ok(barriers.length>0);
for(const rail of barriers)clear.push(space.physical.add(rail));
console.log(barriers.length,"pass edge sections");
const {landmarks}=await import("../src/ink/build/landmarks.ts");
for(const l of landmarks())for(const [x,z,w,d,h] of l.blocks)clear.push(space.add(x,z,w,d,h,"building",l.name+" "+Math.round(x)+","+Math.round(z)));
// The drawn garages. Every car must fit where a drive starts, along the way out, and in the empty bay.
const {GARAGES,garagePoint,garageExit}=await import("../src/lib/city/garages.ts");
const {wallsOf}=await import("../src/lib/city/garageWalls.ts");
let drawn=0;
for(const g of GARAGES){
  const y=g.y??0,walls=wallsOf(g.id).map(([name,[across,out,w,d,h]])=>{const p=garagePoint(g,across,out);return box("building",g.name+" "+name,p.x,p.z,w,d,h,y,g.yaw)});
  if(!walls.length)continue;
  drawn++;
  for(const b of walls)clear.push(space.physical.add(b));
  const show=garagePoint(g,6.45,-2.3),[sw,sd,,sh]=profiles[g.cars[1]],car=box("npc",g.name+" show car",show.x,show.z,sw,sd,sh,y,g.yaw+Math.PI);
  for(const b of walls)assert.equal(contact(car,b),null,"show car stands in "+b.id);
  clear.push(space.physical.add(car));
  for(const [id,[w,d,,h]] of Object.entries(profiles)){
    const e=garageExit(g),free=(x,z,yaw,where)=>{const a=box("player",id,x,z,w,d,h,y,yaw);for(const b of [...walls,car])assert.equal(contact(a,b),null,id+" "+where+" touches "+b.id)};
    for(let s=0;s<=16;s++){const p=garagePoint(g,.2-s,g.start??6.8);free(p.x,p.z,e.yaw,"on the way out")}
    for(let out=(g.start??6.8);out>=-7.5+d;out-=.5){const p=garagePoint(g,.2,out);free(p.x,p.z,g.yaw,"in the empty bay")}
  }
}
console.log(drawn,"garages with a free start, way out and bay");
// Special places, homes and the gates and stops of Genesis Heights: solid, clear of every road, and never inside each other.
const {placeSolids}=await import("../src/game/placeSolids.ts");
const {placed}=await import("../src/lib/city/places.ts");
clear.push(...placeSolids(space));
const corners=(x,z,yaw,w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+Math.cos(yaw)*u+Math.sin(yaw)*v,z-Math.sin(yaw)*u+Math.cos(yaw)*v]);
const apart=(A,B)=>[A,B].some(P=>P.some(([x0,z0],i)=>{const [x1,z1]=P[(i+1)%4],over=Q=>Q.map(([x,z])=>x*(z1-z0)-z*(x1-x0)),a=over(A),b=over(B);return Math.max(...a)<=Math.min(...b)||Math.max(...b)<=Math.min(...a)}));
const plots=[...placed().flatMap(({dest,place,at})=>place.solids.map(([x,z,w,d,,turn=0])=>({of:dest.id,what:x+","+z,at:corners(...at(x,z),dest.yaw+turn,w,d)}))),...GARAGES.map(g=>({of:"garage "+g.id,what:"plot",at:corners(g.x,g.z,g.yaw,10.5,8.5)}))];
const inside=[];
for(const [i,a] of plots.entries())for(const b of plots.slice(i+1))if(a.of!==b.of&&!apart(a.at,b.at))inside.push(a.of+" ["+a.what+"] in "+b.of+" ["+b.what+"]");
assert.deepEqual(inside,[],"places stand inside each other");
console.log(plots.length,"walls of places and garage plots, none inside another");
for(const [x,z,h] of trunks)clear.push(space.add(x,z,.55,.55,h*.45,"trunk"));
for(const [i,[x,z,w,d,h,kind,yaw]] of works.entries())clear.push(yaw?space.physical.add(box(kind,"works "+i+" at "+Math.round(x)+","+Math.round(z),x,z,w,d,h,0,yaw)):space.add(x,z,w,d,h,kind,"works "+i+" at "+Math.round(x)+","+Math.round(z)));
for(const [i,tasks] of jobs.entries())for(const [,a,b] of tasks)for(const e of [-1,1]){
  const s=shores[i],x=s.x+a*s.w+e*11.4,z=s.z+b*s.d+e*11.4;
  clear.push(space.add(x,z,.95,.95,6,"pole","beacon "+x+","+z));
}
const district=design(new Set());
for(const {x,z,id} of parked){
  const [w,d,,h]=profiles[id];
  assert.ok(x-w>10);
  clear.push(space.add(x,z,w,d,h,"npc","parked "+id));
}
for(const [x,z,sign] of district.signals)clear.push(space.add(x-sign*1.2,z,.24,.24,8,"pole"));
for(const {x,z,id} of district.poles)clear.push(space.add(x,z,.315,.315,9,"pole",id));
for(const [i,s] of stops.entries()){
  clear.push(space.add(s.x+3,s.z,1.45,2.45,2.92,"counter",s.name),
    space.add(s.x+1.22,s.z,.43,2.475,1.09,"counter",s.name+" shelf"));
  if(i<4)clear.push(space.add(s.x-.45,s.z+4.85,.09,.09,3.4,"pole",s.name+" bus sign"));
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
    const v={x:0,z:-60,spin:0};
    const move=(x,z)=>moveBody(a,{x,z,yaw:0},v,1300,index,[],()=>{});
    assert.equal(move(a.x,-40),0);
    a.x=0;a.z=0;
    // Stops dead, then bounces back at about a quarter of the speed. Never passes through.
    const jolt=move(0,-40);assert.ok(jolt>66&&jolt<78,"wall jolt "+jolt);assert.ok(v.z>6&&v.z<18,"rebound "+v.z);
    assert.ok(a.z>=-20+d+half-1e-6);
    v.x=v.spin=0;v.z=4;assert.equal(move(0,0),0);assert.ok(Math.abs(a.z)<1e-6);
    remove();remove();
    assert.equal(index.at(0,-20).size,0);
  }
  const tiles=new GroundIndex();
  for(let cycle=0;cycle<3;cycle++){
    const remove=tiles.add(box("building","corner",64,64,3,15,6));
    assert.equal(tiles.nearby(64,64,12).size,1);
    const slide=box("player",id,60-w,62,w,d,h),velocity={x:3,z:12,spin:0};
    moveBody(slide,{x:62-w,z:68,yaw:0},velocity,1300,tiles,[],()=>{});
    // Scraping along a wall: no longer moving into it, and a little speed lost to friction.
    assert.ok(velocity.x<=1e-6&&velocity.x>-1.5,"into wall "+velocity.x);assert.ok(velocity.z<12&&velocity.z>9,"along wall "+velocity.z);
    assert.ok(Math.abs(slide.z-68)<1e-6);
    remove();assert.equal(tiles.nearby(64,64,12).size,0);
  }
  const body=box("player",id,63,63,w,d,h);
  for(const kind of ["trigger","road"])assert.equal(contact(body,box(kind,"curb",64,64,6,6,.2)),null);
  assert.equal(contact(body,box("trunk","canopy",64,64,6,6,3,5)),null);
  const npc=box("npc","side",63+w+2.01,63,2,5,3);
  assert.equal(contact(body,npc),null);
  npc.yaw=Math.PI/2;assert.ok(contact(body,npc));
  const v={x:0,z:-20,spin:0};
  let shoved=0;
  const moving={body:box("npc","rear",63,48,2,4,3),mass:1300,vx:0,vz:0,push:(_,z)=>{shoved+=z}};
  const impact=moveBody(body,{x:63,z:40,yaw:0},v,1300,new GroundIndex(),[moving],()=>{});
  // Equal weights: the momentum is shared, and the car in front takes the larger part.
  assert.ok(impact>10&&impact<13.5,"rear-end "+impact);
  assert.ok(Math.abs(v.z+shoved+20)<1e-6,"momentum kept");
  console.log(id,checks,"centre samples plus contact and recovery tests");
}
for(const remove of clear)remove();
assert.ok([...space.physical.nearby(0,0,500)].every(b=>b.kind==="building"));
console.log(failures.size,"obstructions", [...failures].slice(0,40));
assert.equal(failures.size,0);
