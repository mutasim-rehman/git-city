// Long straight runs between the park and Meridian. Only the block buffers
// cycle in and out of memory. Physical footprints remain registered.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {Vector3} from "three";
registerHooks({resolve(id,ctx,next){
  if(id.startsWith("@/"))id=new URL("../src/"+id.slice(2),import.meta.url).href;
  if((id.startsWith(".")||id.startsWith("file:"))&&!/\.[jt]s$/.test(id))id+=".ts";
  return next(id,ctx);
}});
const {cell,prepare,buffers}=await import("../src/components/city/blocks.ts");
const {soundLayout,parcels}=await import("../src/lib/city/sound.ts");
const {scenery}=await import("../src/lib/city/scenery.ts");
const {airspace,ground}=await import("../src/game/airspace.ts");
const {urban}=await import("../src/lib/city/relief.ts");
const {roadContact}=await import("../src/game/physics/RoadContact.ts");
const {Ride}=await import("../src/game/physics/Ride.ts");
const {VehicleController}=await import("../src/game/physics/VehicleController.ts");
const {box,moveBody}=await import("../src/game/physics/Footprints.ts");
const {createDefaultVehicleState,DEFAULT_VEHICLE_TUNING}=await import("../src/game/state.ts");
const {streetTuning}=await import("../src/game/content/cars.ts");
const layout=soundLayout(parcels().map((_,i)=>({id:String(i),height:42})));
const region=airspace(layout.buildings);
const scene=scenery(layout,127),at=roadContact(layout.roads);
for(const [x,z,h] of scene.trunks)region.add(x,z,.5,.5,h*.7,"trunk");
const driver=new VehicleController({...DEFAULT_VEHICLE_TUNING,...streetTuning("cm1")});
const v=createDefaultVehicleState(new Vector3(3,1.5,215),0),ride=new Ride();
const car=box("player","cm1",3,215,2.06,4.85,2.91);
const cache=new Map(),times=[];
let last="",transfers=0,reverse=false,metres=0,directionChanges=0;
const dt=1/60;
for(let i=0;i<21600;i++){
  if(!reverse&&v.position.z< -1100){reverse=true;directionChanges++}
  if(reverse&&v.position.z>245){reverse=false;directionChanges++}
  const key=cell(v.position.x,v.position.z);
  if(last!==key){
    const block=prepare(layout.buildings.filter(b=>cell(b.x,b.z)===key),key,reverse,"islamabad");
    cache.set(key,structuredClone(block,{transfer:buffers(block)}));
    if(cache.size>4)cache.delete(cache.keys().next().value);
    transfers++;last=key;
  }
  const t=performance.now();
  driver.step(v,{throttle:+!reverse,brake:+reverse,handbrake:false,steer:0},dt);
  const old=car.z;
  moveBody(car,{x:v.position.x,z:v.position.z,yaw:v.yaw},v.velocity,1280,region.physical,[],
    hit=>assert.fail("Unexpected contact with "+hit.body.id+" at "+car.z),driver);
  v.position.x=car.x;v.position.z=car.z;
  ride.step(v,driver,car.w,car.d,dt,ground,at,urban,.4+.4*Math.sin(i/1200),0);
  car.y=ride.y;
  times.push(performance.now()-t);
  metres+=Math.abs(old-car.z);
  assert.ok(Number.isFinite(ride.y)&&Math.abs(ride.y-ground(car.x,car.z))<.6);
}
times.sort((a,b)=>a-b);
assert.ok(directionChanges>=2&&transfers>20&&metres>3000);
console.log({metres,transfers,directionChanges,median:times[10800],p95:times[20520]});
