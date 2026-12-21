import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {Vector3} from "three";
registerHooks({resolve(id,ctx,next){
  if(id.startsWith("@/"))id=new URL("../src/"+id.slice(2),import.meta.url).href;
  if((id.startsWith(".")||id.startsWith("file:"))&&!/\.[jt]s$/.test(id))id+=".ts";
  return next(id,ctx);
}});
const {Ride}=await import("../src/game/physics/Ride.ts");
const {VehicleController}=await import("../src/game/physics/VehicleController.ts");
const {box,moveBody,GroundIndex}=await import("../src/game/physics/Footprints.ts");
const {freshDamage,damageAt,totalWear}=await import("../src/game/physics/Impact.ts");
const {createDefaultVehicleState,DEFAULT_VEHICLE_TUNING}=await import("../src/game/state.ts");
const {streetTuning,CAR_VARIANTS}=await import("../src/game/content/cars.ts");
const dt=1/60, flat=()=>0,dry=()=>({roadClass:"avenue"}),urban=()=>-1;
const index=new GroundIndex();
const grip={};
for(const id of CAR_VARIANTS){
  const v=createDefaultVehicleState(new Vector3(),0),d=new VehicleController({...DEFAULT_VEHICLE_TUNING,...streetTuning(id)}),ride=new Ride();
  const run=(h=flat,r=dry,u=urban,wet=0,snow=0)=>ride.step(v,d,2,4.8,dt,h,r,u,wet,snow);
  run();
  for(let j=0;j<60;j++)run(x=>x>0 ? .16:0);
  assert.ok(ride.roll>.025&&ride.roll<.1);
  ride.vy=7;
  let flight=0,landing=0,highest=0;
  for(let i=0;i<240;i++){
    run();flight+=+ride.airborne;
    landing=Math.max(landing,ride.landing);
    highest=Math.max(highest,ride.y);
  }
  assert.ok(highest>1.8&&flight>50&&landing>5&&Math.abs(ride.y)<.01,id);
  run(flat,()=>({roadClass:"dirt"}),()=>1,1);
  grip[id]=d.traction;
  run(()=>145,dry,()=>1,0,1);
  assert.ok(d.traction<.25);
}
assert.ok(grip.cm6>grip.cm3);
for(const [x,z,vx,vz] of [[0,-6,0,-20],[0,6,0,20],[4,-1,20,0]]){
  const a=box("player","a",0,0,1.9,2.9,2);
  const b=box("npc","b",x,z,1.9,2.9,2);
  const v={x:vx,z:vz}, spin={yawVelocity:0};
  let jx=0,jz=0;
  const hit=moveBody(a,{x:vx/40,z:vz/40,yaw:0},v,1000,index,[{body:b,vx:0,vz:0,mass:1500,push:(x,z)=>{jx+=x;jz+=z}}],()=>{},spin);
  assert.ok(hit>5&&Math.abs(jx+1000*(v.x-vx))<.01&&Math.abs(jz+1000*(v.z-vz))<.01);
  if(x)assert.ok(Math.abs(spin.yawVelocity)>.1);
}
assert.equal(totalWear(damageAt(freshDamage(),0,2,1500,.9,-1)),0);
const hard=damageAt(freshDamage(),0,21,1500,-.92,-1);
assert.ok(hard.glass&&hard.engine&&hard.wheels[0]&&!hard.wheels[1]);
console.log("Six suspension drops, curb roll, off-road grip, frost, three collision axes and localized damage passed");

const {Momentum}=await import("../src/game/physics/Momentum.ts");
const {TrafficPhysics}=await import("../src/game/physics/TrafficPhysics.ts");
const {airspace}=await import("../src/game/airspace.ts");
const {NpcTraffic}=await import("../src/game/ai/NpcTraffic.ts");
const {createGridRoadGraph}=await import("../src/game/world/RoadGraph.ts");
const {soundLayout}=await import("../src/lib/city/sound.ts");
const field=new Momentum(),far={x:1000,z:1000};
{
  const site=new Momentum();
  const cone=site.props.find(p=>p.shape==="cone");
  const rev=site.revision;
  site.step(dt,index,flat,cone.home);
  assert.equal(site.revision,rev);
  cone.push(0,-24,0);
  for(let i=0;i<240;i++)site.step(dt,index,flat,cone.home);
  assert.ok(cone.sleeping && site.revision>rev);
  assert.ok(Math.abs(cone.body.h-2*cone.home.w)<1e-6);
  assert.ok(Math.abs(cone.body.w-cone.home.h/2)<1e-6);
  assert.ok(Math.sin(cone.tilt)*Math.sin(cone.body.yaw)<-.99);
  const bin=site.props.find(p=>p.shape==="bin");
  bin.body.x=cone.home.x;bin.body.z=cone.home.z;
  cone.age=26;
  site.step(dt,index,flat,far);
  assert.ok(cone.tip);
  Object.assign(bin.body,bin.home);
  site.step(dt,index,flat,far);
  assert.deepEqual(cone.body,cone.home);
}
for(const shape of ["cone","skip","fence","car","glass","barricade"]){
  const field=new Momentum();
  const p=field.props.find(item=>item.shape===shape),b=p.body;
  const hit=(speed)=>{
    const car=box("player","test",b.x,b.z+b.d+2.1,1,2,2);
    moveBody(car,{x:b.x,z:car.z-.2,yaw:0},{x:0,z:-speed},1500,index,[p],()=>{},{yawVelocity:0});
  };
  if(p.threshold){hit(.25);assert.ok(!p.broken);hit(16);assert.ok(p.broken,shape)}
  else {
    hit(14);assert.ok(!p.sleeping&&p.vz<0,shape);
    for(let i=0;i<540;i++)field.step(dt,index,flat,far);
    assert.ok(b.z<p.home.z-.2 && p.sleeping,shape);
  }
}
{
  const skip=field.props.find(p=>p.shape==="skip");
  const bin=field.props.find(p=>p.shape==="bin");
  bin.body.x=skip.body.x;bin.body.z=skip.body.z-3;
  skip.push(0,-5100,0);
  for(let i=0;i<18;i++)field.step(dt,index,flat,skip.home);
  assert.ok(bin.vz<0&&!bin.sleeping,"sliding skip should wake the bin");
}
const pool=field.pieces.length;
for(let i=0;i<50;i++)field.burst(0,1,0,"steel",16,0);
assert.equal(field.pieces.length,pool);
const space=airspace([]),traffic=new NpcTraffic(createGridRoadGraph(soundLayout([])),12,{x:0,z:-200});
const fleet=new TrafficPhysics(traffic.getCars());
const [first,second]=traffic.getCars();
const focus={x:3,z:-200};
for(const [i,c] of [first,second].entries()){
  c.active=true;c.vehicle.position.set(3,1.5,-200-i*(first.profile.d+second.profile.d+.1));
}
fleet.begin();
first.vehicle.velocity.z=-22;first.vehicle.position.z-=22*dt;
fleet.finish(space,focus,dt);
assert.ok(first.stun>0&&second.stun>0&&second.vehicle.velocity.z<0&&first.damage>0);
const pushed=second.vehicle.position.z;
fleet.begin();traffic.step(dt,null,1);fleet.finish(space,focus,dt);
assert.ok(second.vehicle.position.z<pushed);
console.log("Prop thresholds, displacement, sleeping, particle bounds, traffic impulse and AI handoff passed");
const timings=[];
let peak=0;
const player=createDefaultVehicleState(new Vector3(3,1.5,-200),0);
for(let i=0;i<10800;i++){
  player.position.z=-200-800*(.5-.5*Math.cos(i/1500));
  const start=performance.now();
  fleet.begin();traffic.step(dt,player,i*dt);fleet.finish(space,player.position,dt);
  space.motion.step(dt,index,flat,player.position);
  if(i>100)timings.push(performance.now()-start);
  peak=Math.max(peak,fleet.near.length+space.motion.active);
}
timings.sort((a,b)=>a-b);
console.log("10800 traffic + prop ticks, peak nearby bodies",peak,"ms p50/p95",...[.5,.95].map(n=>timings[Math.floor(timings.length*n)].toFixed(3)));
assert.ok(peak>0&&peak<=12+space.motion.props.length);
const {recall}=await import("../src/game/physics/Recovery.ts");
const {capsuleHits}=await import("../src/game/physics/Footprints.ts");
const {floatHull,vessel}=await import("../src/game/physics/Hydro.ts");
const {craft,tick}=await import("../src/game/airspace.ts");
const moored=vessel(1,true),ship=vessel(0);
let rise=0,widest=0;
for(let i=0;i<1200;i++){
  floatHull(moored,i*dt,dt,1);
  floatHull(ship,i*dt,dt,.6,(x,z)=>z>46);
  assert.ok(ship.z<=46);
  rise=Math.max(rise,moored.heave);
  widest=Math.max(widest,Math.abs(moored.x));
}
assert.ok(widest===.48&&rise>.1);
const region=airspace([]),landed=craft({x:3,z:-200,yaw:0});
Object.assign(landed,{y:1,vy:-14,landed:false,rpm:1});
for(let i=0;i<15;i++)tick(landed,new Set(),region,1/90,null);
assert.ok(landed.damage>0);
const cone=region.motion.props.find(p=>p.shape==="cone");
Object.assign(region.motion.wash,{power:1,x:cone.body.x-4,z:cone.body.z});
region.motion.step(dt,index,flat,focus);
assert.ok(cone.vx>0);
const obstacle=box("building","wall",3,-200,2,4,5);
const release=region.physical.add(obstacle);
const rescue=recall(region,{x:3,z:-200,yaw:0},2,4,3,()=>true);
assert.ok(rescue&&Math.hypot(rescue.x-3,rescue.z+200)>4);
assert.ok(!capsuleHits(obstacle,5.32,-195.68,0,.4)&&capsuleHits(obstacle,5.1,-195.9,0,.4));
release();
assert.equal(totalWear(freshDamage()),0);
console.log("Fender constraint, buoyancy, grounding, hard landing, wash, capsule and clear recovery passed");
const {buildVehicleCoach}=await import("../src/game/content/vehicleBuilder.ts");
const {wheelRig}=await import("../src/game/content/WheelRig.ts");
for(const id of CAR_VARIANTS){
  const model=buildVehicleCoach(id,"#bc6323",0,"gloss");
  const rig=wheelRig(model,[]);
  assert.ok(rig,id+" needs four actual wheel pivots");
  assert.equal(rig.mesh.skeleton.bones.length,5);
  const ride=new Ride();
  ride.wheels[2].travel=.15;
  ride.steer=.25;
  const y=rig.mesh.skeleton.bones[3].position.y;
  rig.update(ride);
  assert.equal(rig.mesh.skeleton.bones[3].position.y,y+.15);
  assert.equal(rig.mesh.skeleton.bones[1].rotation.y,.25);
  rig.mesh.skeleton.dispose();
  model.dispose();
}
console.log("All six procedural wheel rigs passed");
