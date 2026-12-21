import {box,moveBody,type Moving} from "./Footprints";
import type {NpcCar} from "../ai/NpcTraffic";
import {ground,type Space,type Point} from "../airspace";
import {wearAfterImpact} from "./Impact";

// AI proposes a route step. Sweep it once. An impact temporarily hands the
// chassis to inertia and braking until it settles, then resumes its route.
function proxy(car:NpcCar){
  const p=car.profile,v=car.vehicle;
  const b=box("npc",p.model+" #"+car.id,0,0,p.w,p.d,p.h);
  const mover:Moving={body:b,mass:p.mass,vx:0,vz:0,push:(x,z,t)=>{
    const dv=Math.hypot(x,z)/p.mass;
    if(dv<.15)return;
    v.velocity.x+=x/p.mass;v.velocity.z+=z/p.mass;
    car.yawVelocity=Math.min(3,Math.max(-3,car.yawVelocity+3*t/(p.mass*(p.w*p.w+p.d*p.d))));
    car.stun=Math.max(car.stun,Math.min(3,.6+dv*.19));
    car.damage=wearAfterImpact(car.damage,dv,p.mass);
    mover.vx=v.velocity.x;mover.vz=v.velocity.z;mover.spin=car.yawVelocity;
  }};
  return {car,mover,active:false,x:0,z:0,yaw:0,inertial:false};
}

export class TrafficPhysics {
  readonly fleet:ReturnType<typeof proxy>[];
  readonly near:Moving[]=[];
  private neighbors:Moving[]=[];
  constructor(cars:NpcCar[]){this.fleet=cars.map(proxy)}
  begin(){
    for(const e of this.fleet){
      const v=e.car.vehicle;
      e.x=v.position.x;e.z=v.position.z;e.yaw=v.yaw;
      e.active=e.car.active;e.inertial=e.car.stun>0;
    }
  }
  finish(space:Space,focus:Point,dt:number){
    this.near.length=0;
    for(const e of this.fleet){
      const {car,mover:m}=e,v=car.vehicle,b=m.body;
      if(!car.active)continue;
      b.x=v.position.x;b.z=v.position.z;b.yaw=v.yaw;b.y=v.position.y-1.5;
      m.vx=v.velocity.x;m.vz=v.velocity.z;m.spin=car.yawVelocity;
      if((b.x-focus.x)**2+(b.z-focus.z)**2<110**2)this.near.push(m);
    }
    for(const e of this.fleet){
      const {car,mover:m}=e,v=car.vehicle,b=m.body;
      if(!car.active||!e.active)continue;
      if(!e.inertial&&(b.x-focus.x)**2+(b.z-focus.z)**2>110**2)continue;
      if(e.inertial){
        const speed=v.velocity.length();
        v.velocity.multiplyScalar(Math.max(0,1-6.8*dt/(speed||1)));
        car.yawVelocity*=Math.exp(-dt*2.5);
        v.yaw+=dt*car.yawVelocity;
        v.position.addScaledVector(v.velocity,dt);
      }
      const others=this.neighbors;
      others.length=0;
      for(const o of this.near)if(o!==m&&Math.abs(o.body.x-e.x)<17&&Math.abs(o.body.z-e.z)<17)others.push(o);
      for(const o of space.motion.props)if(!o.broken&&Math.abs(o.body.x-e.x)<13&&Math.abs(o.body.z-e.z)<13)others.push(o);
      b.x=e.x;b.z=e.z;b.yaw=e.yaw;
      const impact=moveBody(b,{x:v.position.x,z:v.position.z,yaw:v.yaw},v.velocity,m.mass,space.physical,others,()=>{},car);
      if(impact>.5){
        car.stun=Math.max(car.stun,.55+impact*.11);
        car.damage=wearAfterImpact(car.damage,impact,m.mass);
        if(impact>4)space.motion.notify(b.x,b.z,19);
      }
      v.position.set(b.x,ground(b.x,b.z)+1.5,b.z);v.yaw=b.yaw;
      v.speed=v.velocity.length();
      m.vx=v.velocity.x;m.vz=v.velocity.z;m.spin=car.yawVelocity;
    }
  }
}
