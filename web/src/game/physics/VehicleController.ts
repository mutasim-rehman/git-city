import type { VehicleControlState, VehicleState, VehicleTuning } from "../state";

const ratios=[3.3,2.25,1.68,1.31,1];
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
const slow=(v:number,d:number)=>Math.sign(v)*Math.max(0,Math.abs(v)-d);

// Velocity is authoritative, including the residual slip of a collision.
// Wheel loads and road tangent come from the last fixed suspension tick.
export class VehicleController {
  yawVelocity=0;
  traction=1;
  condition=1;
  resistance=1;
  grade=0;
  bank=0;
  load=1;
  pull=0;
  gear=1;
  rpm=900;
  slip=0;
  acceleration=0;
  shift=0;
  readonly tuning:VehicleTuning;
  constructor(tuning:VehicleTuning){this.tuning=tuning}
  reset(){
    this.gear=1;this.rpm=900;this.slip=this.acceleration=this.shift=this.yawVelocity=this.grade=this.bank=0;
    this.traction=this.resistance=this.load=1;
  }
  step(s:VehicleState,input:VehicleControlState,dt:number){
    dt=clamp(dt,0,.05);
    const t=this.tuning,mu=this.traction*this.load;
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    const old=-sn*s.velocity.x-cs*s.velocity.z;
    let forward=old,side=cs*s.velocity.x-sn*s.velocity.z;
    const speed=Math.abs(old),u=speed/t.maxSpeed;
    // Ratios define both the shift points and the available wheel torque.
    const last=this.gear;
    if(this.gear<5 && u*ratios[this.gear-1]>.94)this.gear++;
    else if(this.gear>1 && u*ratios[this.gear-2]<.77)this.gear--;
    if(this.gear!==last)this.shift=.09;
    this.shift=Math.max(0,this.shift-dt);
    const ratio=ratios[this.gear-1];
    this.rpm=clamp(850+u*ratio*5600,850,6600);
    const torque=1-.13*((this.rpm-3950)/3200)**2;
    const drive=clamp(input.throttle-input.brake,-1,1);
    const braking=old*drive<-.15;
    const brake=t.brakeDecel*mu*(input.handbrake ? .85 : Math.abs(drive));
    if(braking||input.handbrake||!this.condition){
      forward=slow(old,(this.condition?brake:t.brakeDecel*mu*.48)*dt);
    }else if(drive){
      const engine=drive>0?t.accel*torque*Math.pow(ratio/3.3,.43)*(this.shift>0 ? .56 : 1):t.reverseAccel;
      forward+=dt*drive*engine*this.condition*mu;
    }else forward=slow(old,t.rollDecel*this.resistance*this.load*dt);
    if(this.load>0 && (drive || speed>.12 || Math.abs(this.grade)>.29)){
      forward-=9.81*Math.sin(this.grade)*dt;
      side-=9.81*Math.sin(this.bank)*dt;
    }
    // A speed governor must never erase an impact or cut speed midair.
    if(forward>t.maxSpeed)forward=Math.max(t.maxSpeed,old-dt*2);
    if(forward< -t.maxReverseSpeed)forward=Math.min(-t.maxReverseSpeed,old+dt*2);
    const steer=clamp(input.steer+this.pull*(.12+u),-1,1)*t.maxSteerAngle/(1+u*u*1.65);
    s.steerAngle+=(steer-s.steerAngle)*(1-Math.pow(1-t.steerResponsiveness,dt*60));
    const wheelbase=t.wheelbase??5.5;
    const transfer=clamp(this.acceleration*(t.centerHeight??1)/(9.81*wheelbase),-.32,.32);
    const yaw=forward*Math.tan(s.steerAngle*.85)/wheelbase;
    const limit=(9.81+6*t.grip)*this.traction/Math.max(3,speed);
    const target=clamp(yaw*(1-transfer),-limit,limit)*(input.handbrake?1.52:1);
    this.yawVelocity+=(target-this.yawVelocity)*(1-Math.exp(-dt*mu*9*Math.sqrt(1350/(t.mass??1350))));
    const angle=this.yawVelocity*dt;
    s.yaw=Math.atan2(Math.sin(s.yaw+angle),Math.cos(s.yaw+angle));
    // Rotate the basis without rotating momentum. Tyres then resist slip
    // within a combined longitudinal / lateral force budget.
    const a=Math.cos(angle),b=Math.sin(angle);
    const lateral=side*a+forward*b;
    forward=forward*a-side*b;
    this.acceleration=(forward-old)/(dt||1);
    const reserve=Math.sqrt(1-.75*clamp(Math.abs(this.acceleration)/t.brakeDecel,0,1)**2);
    const grip=mu*reserve*(input.handbrake ? .17 : 1);
    const force=clamp(lateral*(9*t.grip+4*t.yawStability),-16*t.grip,16*t.grip);
    side=lateral-clamp(force*dt*grip,-Math.abs(lateral),Math.abs(lateral));
    this.slip=Math.abs(side);
    const x=Math.sin(s.yaw),z=Math.cos(s.yaw);
    s.speed=forward;
    s.velocity.set(-x*forward+z*side,0,-z*forward-x*side);
    s.position.addScaledVector(s.velocity,dt);
  }
}

