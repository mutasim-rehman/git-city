import type { VehicleState } from "../state";
import type { VehicleController } from "./VehicleController";
import type { RoadSegment } from "../../lib/city/layout";

export const surfaces = {
  asphalt:[1,1,.003], wet:[.72,1.12,.003], concrete:[.91,1.12,.005],
  grass:[.59,1.85,.042], gravel:[.69,1.6,.032], dirt:[.66,1.65,.023],
  mud:[.38,3.2,.054], sand:[.46,2.65,.03], snow:[.42,1.9,.019], ice:[.19,1.02,.003],
} as const;
export type Surface=keyof typeof surfaces;
type RoadAt=(x:number,z:number)=>RoadSegment|undefined;
type Sample=(x:number,z:number)=>number;
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const blend=(a:number,b:number,u:number)=>a+(b-a)*u;
function material(r:RoadSegment|undefined,y:number,city:boolean):Surface {
  if(!r)return city?"concrete":y<1?"sand":y>85?"gravel":"grass";
  if(r.roadClass==="dirt")return "dirt";
  if(r.roadClass==="pier"||r.roadClass==="service")return "concrete";
  return "asphalt";
}

// Unsprung contact samples with a single sprung chassis. Four unilateral
// spring/dampers act at the wheel centres, including pitch and roll moments.
export class Ride {
  wheels=Array.from({length:4},()=>({x:0,y:0,z:0,compression:0,force:0,travel:0,angle:0}));
  y=NaN; vy=0; pitch=0; roll=0; spin=0; lean=0;
  previousY=0; previousPitch=0; previousRoll=0;
  surface:Surface="asphalt";
  airborne=false;
  landing=0;
  steer=0;
  reset(){this.y=NaN;this.vy=this.spin=this.lean=this.pitch=this.roll=0;this.airborne=false}
  step(car:VehicleState,driver:VehicleController,w:number,d:number,dt:number,
    ground:Sample,road:RoadAt,urban:Sample,wet:number,snow:number){
    this.steer=car.steerAngle;
    const {x,z}=car.position,base=ground(x,z),t=driver.tuning;
    const c=Math.cos(car.yaw),s=Math.sin(car.yaw),track=w*.78,axle=d*.61;
    const k=(t.spring??13)**2,rest=9.81/k,damper=1.35*Math.sqrt(k);
    const city=urban(x,z)<0;
    const init=!Number.isFinite(this.y);
    if(init)this.y=base;
    this.previousY=this.y;this.previousPitch=this.pitch;this.previousRoll=this.roll;
    let acceleration=-9.81,pitchMoment=0,rollMoment=0,contacts=0,mu=0,drag=0;
    let height=0,front=0,right=0;
    for(let i=0;i<4;i++){
      const q=this.wheels[i],u=i%2?1:-1,v=i<2?1:-1;
      q.x=x+u*track*c-v*axle*s;
      q.z=z-u*track*s-v*axle*c;
      const r=road(q.x,q.z),h=ground(q.x,q.z);
      const kind=material(r,h,city);
      const loose=kind==="grass"||kind==="dirt"||kind==="sand"||kind==="gravel";
      const damp=loose?"mud":"wet";
      const frost=h>115&&!loose?"ice":"snow";
      const wetMix=kind==="concrete"?wet*.8:wet;
      const grip=blend(blend(surfaces[kind][0],surfaces[damp][0],wetMix),surfaces[frost][0],snow);
      mu+=Math.min(1,grip*(loose?t.trailGrip??1:1));
      drag+=blend(blend(surfaces[kind][1],surfaces[damp][1],wetMix),surfaces[frost][1],snow);
      if(i===0)this.surface=snow>.55?frost:wetMix>.5?damp:kind;
      const bump=surfaces[kind][2]*(1+(r?.wear??0))*(Math.sin(q.x*1.9+q.z*2.7)+.5*Math.sin(q.z*5.4));
      q.y=h+bump+(!r&&city&&Math.abs(h)<.05 ? .12:0);
      const diff=clamp(q.y-base,-1.25,1.25);
      height+=diff;front+=v*diff;right+=u*diff;
    }
    const grade=Math.atan2(front,4*axle),bank=Math.atan2(right,4*track);
    if(init){
      this.y=this.previousY=base+height*.25;
      this.pitch=this.previousPitch=grade;this.roll=this.previousRoll=bank;
    }
    for(let i=0;i<4;i++){
      const q=this.wheels[i],u=i%2?1:-1,v=i<2?1:-1;
      const a=v*axle,b=u*track;
      const offset=this.y+a*this.pitch+b*this.roll;
      q.travel=clamp(q.y-offset,-.23,.19);
      q.angle=(q.angle-car.speed*dt)%(Math.PI*200);
      q.compression=clamp(q.y-offset+rest,0,.52);
      const rate=this.vy+a*this.spin+b*this.lean;
      q.force=q.compression>0?clamp(k*q.compression-rate*damper,0,110):0;
      if(q.compression>0)contacts++;
      acceleration+=q.force*.25;
      pitchMoment+=q.force*.25*a;
      rollMoment+=q.force*.25*b;
    }
    const cg=t.centerHeight??1;
    driver.load=contacts/4;
    driver.grade=grade;driver.bank=bank;
    driver.traction=mu*.25;driver.resistance=drag*.25;
    this.landing=this.airborne && contacts ? Math.max(0,-this.vy):0;
    this.airborne=contacts===0;
    this.vy+=acceleration*dt;
    this.y+=this.vy*dt;
    const floor=base+height*.25-.26;
    if(this.y<floor){this.y=floor;this.vy=Math.max(0,this.vy)}
    this.spin+=dt*(pitchMoment+driver.acceleration*cg*driver.load)/(axle*axle);
    this.lean+=dt*(rollMoment-driver.yawVelocity*car.speed*cg*driver.load)/(track*track);
    this.pitch=clamp(this.pitch+dt*clamp(this.spin,-1.7,1.7),-.85,.85);
    this.roll=clamp(this.roll+dt*clamp(this.lean,-2,2),-.85,.85);
    car.position.y=this.y+1.5;
  }
}
