import assert from "node:assert/strict";
import {Vector3} from "three";
import {VehicleController} from "../src/game/physics/VehicleController.ts";
import {resolveStatic,wearAfterImpact} from "../src/game/physics/Impact.ts";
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
  let impact=0;
  for(let i=0;i<300&&!impact;i++){
    const last=car.position.clone();
    step(1);
    impact=resolveStatic(car,last,(_x,z)=>z<=-55);
  }
  assert.ok(impact>10 && car.position.z>-55 && car.velocity.z>0);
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
