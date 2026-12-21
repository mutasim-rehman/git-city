import {box,contact,moveBody,type Box,type Moving,type GroundIndex,type Material} from "./Footprints";
import {parked,profiles} from "../content/vehicleShapes";
import {streetTuning,type CarVariant} from "../content/cars";

type Ground=(x:number,z:number)=>number;
type Shape="cone"|"crate"|"bin"|"skip"|"fence"|"glass"|"car"|"barricade";
export type Prop=Moving & {shape:Shape;model?:CarVariant;vy:number;spin:number;tilt:number;
  sleeping:boolean;broken:boolean;home:Box;threshold:number;age:number;tip:number};
type Chip={x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;
  duration:number;color:number;size:number;angle:number;floor:number;mode:"chip"|"puff"|"mark"};
const noop=()=>{};
const colors={steel:0xffbb54,glass:0xade5fa,plastic:0xff7623,wood:0xca9867,stone:0x9f9480,rubber:0x44423e};
const cap=(x:number,n:number)=>Math.max(-n,Math.min(n,x));

// One bounded pool per loaded world. The small roster sleeps in place and
// shares the very same oriented boxes with traffic, walking and driving.
export class Momentum {
  props:Prop[]=[];
  pieces:Chip[]=Array.from({length:192},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,duration:1,
    color:0,size:0,angle:0,floor:0,mode:"chip"}));
  cursor=0;
  active=0;
  revision=0;
  shock={x:0,z:0,radius:0,life:0};
  wash={x:0,z:0,power:0};
  private neighbours:Prop[]=[];
  constructor(ground:Ground=()=>0){
    for(const p of parked){
      const [w,d,,h]=profiles[p.id];
      this.add("car",p.x,p.z,w,d,h,streetTuning(p.id).mass,"steel",0,p.id);
    }
    for(const side of [-1,1]){
      for(let i=0;i<6;i++)this.add("cone",side*8.95,-334-i*5,.32,.32,1.04,6,"plastic");
      this.add("barricade",side*12.6,-368,1.75,.29,1.25,38,"wood",260);
      this.add("bin",side*12.2,-391,.53,.5,1.25,35,"plastic");
      this.add("skip",side*13.6,-457,1.6,1.08,1.7,510,"steel");
      this.add("glass",side*14.5,-475,.12,1.68,2.45,85,"glass",145);
      this.add("fence",side*15,-479,.14,2,1.48,78,"wood",475);
      for(let i=0;i<3;i++)this.add("crate",1140+side*11.6,54+1.45*i,.47,.5,.84,14,"wood",145);
    }
    // A tapered work zone, a loading bay and a farm produce stand.
    for(let i=0;i<6;i++)this.add("cone",-352.9+i*.44,-1170-i*4,.32,.32,1.04,6,"plastic");
    this.add("barricade",-350,-1195,1.75,.29,1.25,38,"wood",260);
    this.add("skip",-347,-1199,1.6,1.08,1.7,510,"steel");
    for(let i=0;i<4;i++){
      this.add("bin",-1442,-76-i*1.5,.53,.5,1.25,35,"plastic");
      this.add("crate",1836+i*1.22,549,.47,.5,.84,14,"wood",145);
    }
    for(const p of this.props)p.body.y=p.home.y=ground(p.home.x,p.home.z)+.09;
  }
  add(shape:Shape,x:number,z:number,w:number,d:number,h:number,mass:number,material:Material,threshold=0,model?:CarVariant){
    const b=box(model?"npc":"counter",shape+"-"+this.props.length,x,z,w,d,h,.09,model?Math.PI:0);
    b.material=material;
    const p:Prop={body:b,home:{...b},mass,shape,model,threshold,vx:0,vz:0,spin:0,vy:0,
      sleeping:true,broken:false,tilt:0,tip:0,age:0,yieldAt:threshold,
      push:(jx,jz,torque)=>{
        const impulse=Math.hypot(jx,jz);
        if(!impulse||p.broken)return;
        if(threshold && impulse>=threshold){
          this.revision++;
          p.broken=true;
          this.burst(b.x,b.y+.58,b.z,material,Math.min(24,impulse/mass),b.y);
          return;
        }
        if(threshold)return;
        p.sleeping=false;p.age=0;
        p.vx+=jx/mass;p.vz+=jz/mass;
        p.spin+=cap(3*torque/(mass*(w*w+d*d)),5);
        if(mass<100){
          p.vy=Math.min(4,impulse/mass*.31);
          // Local +X rotates down for a negative roll. Align square bases
          // with the shove only on the initial tip, never flip a fallen prop.
          if(!p.tip && impulse/mass>1.4){
            if(w===d)b.yaw=Math.atan2(-jz,jx);
            const lateral=jx*Math.cos(b.yaw)-jz*Math.sin(b.yaw);
            p.tip=lateral<0?Math.PI/2:-Math.PI/2;
          }
        }
      }};
    this.props.push(p);
    this.revision++;
    return p;
  }
  top(x:number,z:number,r:number){
    let h=-Infinity;
    for(const p of this.props){
      const b=p.body;
      if(p.broken||Math.abs(x-b.x)>7+r||Math.abs(z-b.z)>7+r)continue;
      const dx=x-b.x,dz=z-b.z,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
      if(Math.abs(dx*c-dz*s)<b.w+r&&Math.abs(dx*s+dz*c)<b.d+r)h=Math.max(h,b.y+b.h);
    }
    return h;
  }
  emit(x:number,y:number,z:number,color:number,size:number,life:number,mode:Chip["mode"],vx=0,vy=0,vz=0,floor=y,angle=0){
    const q=this.pieces[this.cursor++%this.pieces.length];
    q.x=x;q.y=y;q.z=z;q.vx=vx;q.vy=vy;q.vz=vz;q.floor=floor;q.angle=angle;
    q.size=size;q.duration=q.life=life;q.mode=mode;q.color=color;
  }
  burst(x:number,y:number,z:number,m:Material,speed:number,floor:number){
    for(let i=0;i<Math.min(31,speed*1.4);i++){
      const a=i*2.4,v=(1+i%5)*Math.min(1.7,speed/10);
      this.emit(x,y,z,colors[m],m==="steel" ? .052:.095,.38+.08*(i%9),"chip",
        v*Math.cos(a),1+.65*v,v*Math.sin(a),floor,a);
    }
  }
  notify(x:number,z:number,radius:number){
    Object.assign(this.shock,{x,z,radius,life:1.25});
  }
  step(dt:number,index:GroundIndex,ground:Ground,focus:{x:number;z:number}){
    this.active=0;this.shock.life=Math.max(0,this.shock.life-dt);
    for(const p of this.props){
      const b=p.body;
      // Count time after settling too. A sleeping prop used to stop ageing forever.
      if(!p.broken&&(p.age>0||!p.sleeping))p.age+=dt;
      if((p.broken||(p.sleeping&&p.age>25))&&Math.hypot(focus.x-b.x,focus.z-b.z)>240&&Math.hypot(focus.x-p.home.x,focus.z-p.home.z)>240){
        if(this.props.some(o=>o!==p&&!o.broken&&contact(p.home,o.body)))continue;
        this.revision++;
        Object.assign(b,p.home);
        p.broken=false;p.sleeping=true;p.tip=p.tilt=p.age=p.vx=p.vz=p.vy=p.spin=0;
      }
      if(p.broken)continue;
      if(this.wash.power>0&&p.mass<45){
        const dx=b.x-this.wash.x,dz=b.z-this.wash.z,r=Math.hypot(dx,dz);
        if(r<16&&r>.1){
          const k=(16-r)*this.wash.power*dt*9/r;
          p.push!(dx*k,dz*k,k);
        }
      }
      if(p.sleeping)continue;
      this.active++;
      this.revision++;
      const h=ground(b.x,b.z)+.09;
      p.vy-=9.81*dt;
      b.y+=p.vy*dt;
      const onGround=b.y<=h;
      if(onGround){
        b.y=h;p.vy=p.vy< -1?-p.vy*.22:0;
        p.vx+=cap(h-ground(b.x+.5,b.z)-.09,.45)*19.62*dt;
        p.vz+=cap(h-ground(b.x,b.z+.5)-.09,.45)*19.62*dt;
        const speed=Math.hypot(p.vx,p.vz);
        const scale=Math.max(0,1-(p.model?4.3:3.4)*dt/(speed||1));
        p.vx*=scale;p.vz*=scale;
        p.spin*=Math.exp(-dt*3);
      }
      const velocity={x:p.vx,z:p.vz};
      const spin={yawVelocity:p.spin};
      // Include sleepers so a sliding skip can knock over a line of bins.
      const near=this.neighbours;
      near.length=0;
      const reach=b.w+b.d+Math.hypot(p.vx,p.vz)*dt;
      for(const o of this.props){
        if(o===p||o.broken)continue;
        const range=reach+o.body.w+o.body.d;
        if(Math.abs(o.body.x-b.x)<range&&Math.abs(o.body.z-b.z)<range)near.push(o);
      }
      moveBody(b,{x:b.x+p.vx*dt,z:b.z+p.vz*dt,yaw:b.yaw+p.spin*dt},velocity,p.mass,index,near,noop,spin);
      p.vx=velocity.x;p.vz=velocity.z;p.spin=spin.yawVelocity;
      if(p.tip){
        p.tilt+=(p.tip-p.tilt)*Math.min(1,dt*8);
        if(Math.abs(p.tip-p.tilt)<.03)p.tilt=p.tip;
        const c=Math.abs(Math.cos(p.tilt)),s=Math.abs(Math.sin(p.tilt));
        b.h=c*p.home.h+s*p.home.w*2;
        b.w=c*p.home.w+s*p.home.h/2;
      }
      if(onGround&&Math.hypot(p.vx,p.vz,p.spin,p.vy)<.04&&Math.abs(p.tip-p.tilt)<.03){
        p.sleeping=true;p.vx=p.vz=p.spin=0;
      }
    }
    for(const q of this.pieces){
      if(q.life<=0)continue;
      q.life-=dt;
      if(q.mode==="mark")continue;
      q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;
      if(q.mode==="chip"){
        q.vy-=12*dt;q.angle+=dt*8;
        if(q.y<q.floor){q.y=q.floor;q.vy*=-.25;q.vx*=.6;q.vz*=.6}
      }
    }
  }
}
