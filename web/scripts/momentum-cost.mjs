// Identical chassis and SAT workload across revisions. Discard warmup.
import { Vector3 } from "three";
import { VehicleController } from "../src/game/physics/VehicleController.ts";
import { GroundIndex,box,moveBody } from "../src/game/physics/Footprints.ts";
import { streetTuning } from "../src/game/content/cars.ts";
import { createDefaultVehicleState,DEFAULT_VEHICLE_TUNING } from "../src/game/state.ts";
const index=new GroundIndex();
for(let i=0;i<64;i++)index.add(box("building",String(i),i%2?15:-15,20-10*Math.floor(i/2),3,4,8));
const controls={throttle:1,brake:0,steer:0,handbrake:false};
const samples=[];
const report=()=>{};
for(let j=0;j<230;j++){
  const car=createDefaultVehicleState(new Vector3(),0);
  const driver=new VehicleController({...DEFAULT_VEHICLE_TUNING,...streetTuning("cm3")});
  const b=box("player","cm3",0,0,2.09,4.51,2.42);
  const t=performance.now();
  for(let i=0;i<600;i++){
    controls.steer=.045*Math.sin(i/20);
    driver.step(car,controls,1/60);
    moveBody(b,{x:car.position.x,z:car.position.z,yaw:car.yaw},car.velocity,1490,index,[],report,driver);
    car.position.x=b.x;car.position.z=b.z;
  }
  if(j>=30)samples.push((performance.now()-t)*1000/600);
}
samples.sort((a,b)=>a-b);
console.log("1 chassis, 64 static, microseconds/step (600-step batches)",samples[100].toFixed(3),samples[190].toFixed(3));
