import assert from "node:assert/strict";
import {Vector3} from "three";
import {VehicleController} from "../src/game/physics/VehicleController.ts";
import {GroundIndex,box,moveBody} from "../src/game/physics/Footprints.ts";
import {profiles} from "../src/game/content/vehicleShapes.ts";
import {wearAfterImpact,impactPanel} from "../src/game/physics/Impact.ts";
import {wheelPlane,roadContact} from "../src/game/physics/RoadContact.ts";
assert.deepEqual([[0,1],[0,-1],[1,0],[-1,0]].map(([x,z])=>impactPanel(x,z,0)),[0,1,2,3]);
assert.equal(impactPanel(1,0,Math.PI/2),0);
const bank=wheelPlane(0,0,0,2,5,0,(x,z)=>.12*x-.08*z);
assert.ok(Math.abs(Math.tan(bank.roll)-.12)<1e-6 && Math.abs(Math.tan(bank.pitch)-.08)<1e-6);
const track=roadContact([{x1:-65,z1:-65,x2:65,z2:65,width:10,id:"test"}]);
assert.equal(track(64,64)?.id,"test");
assert.equal(track(0,9),undefined);
import {CAR_VARIANTS,streetTuning} from "../src/game/content/cars.ts";
import {DEFAULT_VEHICLE_TUNING,createDefaultVehicleState} from "../src/game/state.ts";
for(const id of CAR_VARIANTS){
  const spec=streetTuning(id);
  const controller=new VehicleController({...DEFAULT_VEHICLE_TUNING,...spec});
  const spawn=()=>createDefaultVehicleState(new Vector3(),0);
  let car=spawn();
  const step=(throttle,handbrake=false,steer=0)=>controller.step(car,{throttle,steer,brake:0,handbrake},1/60);
  for(let i=0;i<300;i++)step(1);
  assert.equal(car.speed,spec.maxSpeed);
  const start=car.position.z;
  for(let i=0;i<180;i++)step(0,true);
  assert.ok(car.velocity.length()<.01);
  const braking=start-car.position.z;
  car=spawn();
  for(let i=0;i<300;i++)step(1);
  const wetStart=car.position.z;
  controller.traction=.72;
  for(let i=0;i<240;i++)step(0,true);
  assert.ok(wetStart-car.position.z>braking*1.15 && car.velocity.length()<.01);
  controller.traction=1;
  car=spawn();
  const [w,d,,h]=profiles[id],walls=new GroundIndex();
  walls.add(box("building","wall",0,-56,12,1,5));
  let impact=0;
  for(let i=0;i<300&&!impact;i++){
    const last=car.position.clone();
    step(1);
    const body=box("player",id,last.x,last.z,w,d,h);
    impact=moveBody(body,{x:car.position.x,z:car.position.z,yaw:car.yaw},car.velocity,spec.mass,walls,[],()=>{});
    car.position.z=body.z;
  }
  assert.ok(impact>10 && car.position.z>-55 && Math.abs(car.velocity.z)<1e-6);
  const wear=wearAfterImpact(0,impact,spec.mass);
  assert.ok(wear>0 && wear<100);
  assert.equal(wearAfterImpact(0,3,spec.mass),0);
  const runs=[];
  for(const grip of [1,.72,.65,.52,.42]){
    controller.traction=grip;
    controller.yawVelocity=0;
    car=spawn();
    for(let i=0;i<300;i++)step(1,false,Math.sin(i/25)*.45);
    assert.ok(Number.isFinite(car.yaw));
    runs.push(Math.round(-car.position.z));
  }
  console.log(id,'top m/s',spec.maxSpeed,'stop m',braking.toFixed(1),'wall damage',wear,'slalom progress m',runs);
}
