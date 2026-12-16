import type {VehicleState} from "../state";
import type {Vector3} from "three";

export function resolveStatic(car:VehicleState, before:Vector3, occupied:(x:number,z:number)=>boolean) {
  const p=car.position;
  let impact=0;
  // Resolve the normal component only, retaining momentum along a wall.
  if(occupied(p.x,before.z)){
    p.x=before.x;
    impact=Math.abs(car.velocity.x);
    car.velocity.x*=-.18;
  }
  if(occupied(p.x,p.z)){
    p.z=before.z;
    impact=Math.max(impact,Math.abs(car.velocity.z));
    car.velocity.z*=-.18;
  }
  if(impact)car.speed=-car.velocity.x*Math.sin(car.yaw)-car.velocity.z*Math.cos(car.yaw);
  return impact;
}

export function wearAfterImpact(old:number, speed:number, mass:number) {
  const energy=.5*mass*Math.max(0,speed-4)**2;
  return Math.min(100,old+Math.ceil(energy/6000*(1+old/250)));
}
