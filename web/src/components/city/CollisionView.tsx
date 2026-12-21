import {useEffect,useMemo,useRef,useState,type RefObject} from "react";
import {useFrame} from "@react-three/fiber";

import * as T from "three";
import {ground,type Space} from "@/game/airspace";
import {box,type Box,type Contact,type Moving,type Kind} from "@/game/physics/Footprints";
import {stops} from "@/game/post";
import type {RoadGraph} from "@/game/world/RoadGraph";

export type Probe={ride?:import("@/game/physics/Ride").Ride;velocity?:T.Vector3;active?:number;ms?:number;enabled?:boolean;player?:Box;others:Moving[];hit?:Contact;when?:number;hits:number;statics:number};
const colors:Record<Kind,string>={
  building:"#50caff",trunk:"#85ff79",player:"#fff377",npc:"#ff75e9",
  pole:"#ff9638",bench:"#ff9638",counter:"#ff9638",planter:"#ff9638",
  rail:"#a6a1ff",road:"#a6a1ff",terrain:"#57a083",trigger:"#f9f9ff"
};
const fmt=(n:number)=>n.toFixed(2);
const xyz=(b:Box)=>[b.x,b.y,b.z].map(fmt).join(" ");
function details(c:Contact){
  const b=c.body;
  return [b.kind+" / "+b.id,
    "XYZ "+xyz(b),
    "WHD "+[2*b.w,b.h,2*b.d].map(fmt).join(" ")+" m",
    "Contact XZ "+fmt(c.x)+" "+fmt(c.z),
    "Normal XZ "+fmt(c.nx)+" "+fmt(c.nz),
    fmt(c.impulse)+" N·s   "+fmt(c.speed)+" m/s",
    "Penetration "+fmt(c.depth)+" m"].join("\n");
}
type Props={probe:RefObject<Probe>;space:Space;graph:RoadGraph};
export function CollisionView(props:Props){
  const [active,toggle]=useState(false);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.code==="F8"&&!e.repeat){e.preventDefault();toggle(a=>!a)}
    };
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[]);
  return active?<Lines {...props}/>:null;
}

function Lines({probe,space,graph}:Props){
  useEffect(()=>{
    const state=probe.current;
    state.enabled=true;
    return ()=>{state.enabled=false};
  },[probe]);
  const panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const hud=document.createElement("div");
    hud.style.cssText="position:fixed;right:18px;top:74px;background:#07111def;padding:12px;font:12px/1.5 monospace;color:white;white-space:pre-wrap;width:288px;pointer-events:none;z-index:9999";
    panel.current=document.createElement("div");
    hud.append(panel.current,"F9 · cycle test starts\n");
    for(const k of ["building","trunk","player","npc","pole","road","trigger","terrain"] as Kind[]){
      const label=document.createElement("span");
      label.style.color=colors[k];
      label.textContent=(k==="pole"?"furniture":k)+" ";
      hud.append(label);
    }
    document.body.append(hud);
    return ()=>{hud.remove();panel.current=null};
  },[]);
  const data=useMemo(()=>{
    const g=new T.BufferGeometry();
    for(const key of ["position","color"])g.setAttribute(key,new T.BufferAttribute(new Float32Array(96000),3).setUsage(T.DynamicDrawUsage));
    return g;
  },[]);
  const roads=useMemo(()=>graph.segments.map(r=>{
    const dx=r.x2-r.x1,dz=r.z2-r.z1;
    return box("road",r.id,(r.x1+r.x2)/2,(r.z1+r.z2)/2,r.width/2,Math.hypot(dx,dz)/2,.06,ground((r.x1+r.x2)/2,(r.z1+r.z2)/2),Math.atan2(dx,dz));
  }),[graph]);
  useFrame(()=>{
    const {player:p,others,hit,hits,statics}=probe.current;
    if(!p)return;
    let n=0;
    const pos=data.attributes.position,col=data.attributes.color,c=new T.Color();
    function vertex(x:number,y:number,z:number){
      pos.setXYZ(n,x,y,z);col.setXYZ(n++,c.r,c.g,c.b);
    }
    function draw(b:Box){
      if(n+24>pos.count)return;
      c.set(b.id===hit?.body.id&&b.kind===hit.body.kind?"#ff302a":colors[b.kind]);
      const cs=Math.cos(b.yaw),sn=Math.sin(b.yaw);
      const corner=(i:number)=>{
        const u=(i&1?1:-1)*b.w,v=(i&2?1:-1)*b.d;
        vertex(b.x+cs*u+sn*v,b.y+(i&4?b.h:0),b.z-sn*u+cs*v);
      };
      for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit)){corner(i);corner(i|bit)}
    }
    for(const b of space.physical.nearby(p.x,p.z,70))
      if(Math.hypot(b.x-p.x,b.z-p.z)<65+Math.max(b.w,b.d))draw(b);
    for(const r of roads)if(Math.hypot(r.x-p.x,r.z-p.z)<50+r.d)draw(r);
    for(const s of stops){
      if(Math.hypot(s.x-p.x,s.z-p.z)>60)continue;
      c.set(colors.trigger);
      for(let i=0;i<40;i++)for(const k of [i,i+1])
        vertex(s.x+5.8*Math.cos(k*Math.PI/20),.2,s.z+5.8*Math.sin(k*Math.PI/20));
    }
    c.set(colors.terrain);
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const x=Math.floor(p.x/4)*4+i*4,z=Math.floor(p.z/4)*4+j*4;
      const y=ground(x,z);
      vertex(x,y,z);vertex(x+4,ground(x+4,z),z);
      vertex(x,y,z);vertex(x,ground(x,z+4),z+4);
    }
    for(const o of others)draw(o.body);
    draw(p);
    const {ride,velocity,ms,active}=probe.current;
    if(ride)for(const q of ride.wheels){
      c.set(q.compression?"#9cff77":"#fc6219");
      vertex(q.x,p.y+1.6,q.z);vertex(q.x,q.y,q.z);
      vertex(q.x,q.y,q.z);vertex(q.x,q.y+q.force*.065,q.z);
    }
    if(velocity){
      c.set("#35fcff");vertex(p.x,p.y+1,p.z);
      vertex(p.x+velocity.x*.55,p.y+1,p.z+velocity.z*.55);
    }
    if(hit){
      if(hit.body.kind==="pole"||hit.body.kind==="terrain")draw(hit.body);
      c.set("#ff3939");vertex(hit.x,p.y+1,hit.z);const length=Math.min(14,hit.impulse/2000+.2);
      vertex(hit.x+hit.nx*length,p.y+1,hit.z+hit.nz*length);
    }
    data.setDrawRange(0,n);pos.needsUpdate=true;col.needsUpdate=true;
    if(panel.current)panel.current.innerText="F8  CONTACTS  "+hits+"   STATIC  "+statics+"\n"+p.id+"  "+xyz(p)+"\n"+(ride?ride.surface+" · "+(ride.airborne?"airborne":"supported")+" · "+(active??0)+" bodies · "+fmt(ms??0)+" ms\n":"")+(hit?details(hit):"No contact");
  });
  return <>
    <lineSegments geometry={data} frustumCulled={false} renderOrder={999}>
      <lineBasicMaterial vertexColors transparent opacity={.79} depthTest={false} depthWrite={false} toneMapped={false}/>
    </lineSegments>
  </>;
}
