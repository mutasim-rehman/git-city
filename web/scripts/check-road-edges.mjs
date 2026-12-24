// Height difference where the driving surface leaves a road, sampled on both sides
// of every road edge. A car rolls over small steps; large ones act as walls.
import {registerHooks} from "node:module";
registerHooks({resolve(id,ctx,next){
  if(id.startsWith("@/"))return next(new URL("../src/"+id.slice(2)+(/\.[jt]s$/.test(id)?"":".ts"),import.meta.url).href,ctx);
  if(id.startsWith(".")&&!/\.[jt]s$/.test(id))return next(id+".ts",ctx);
  return next(id,ctx);
}});
const {ground}=await import("../src/game/airspace.ts");
const {CURVED_CORRIDORS,edgeOf}=await import("../src/lib/city/roadNetwork.ts");
const {pass,surface}=await import("../src/lib/city/relief.ts");
const show=(name,list)=>{
  list.sort((a,b)=>a.step-b.step);
  const at=q=>list[Math.floor(q*(list.length-1))].step.toFixed(2);
  const worst=list.filter(s=>Math.abs(s.step)>.5).length;
  console.log(name.padEnd(10),"edge samples",list.length,"step min",at(0),"10%",at(.1),"median",at(.5),"90%",at(.9),"max",at(1),"| over 0.5:",worst);
};
const sweep=(points,half)=>{
  const list=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    if(l<.1)continue;
    const nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l;
    for(let k=0;k<3;k++)for(const s of [-1,1]){
      const t=k/3,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      const inside=ground(x+nx*s*(half-.1),z+nz*s*(half-.1)),outside=ground(x+nx*s*(half+.1),z+nz*s*(half+.1));
      if(outside<surface(x,z))continue;
      list.push({step:outside-inside,x,z});
    }
  }
  return list;
};
show("pass",sweep(pass,10));
for(const c of CURVED_CORRIDORS)show(c.id,sweep(c.points,edgeOf(c)));
// How steep is open country? Share of land by slope angle.
const bins=Array(9).fill(0);let n=0;
for(let x=-2400;x<2400;x+=37)for(let z=-2600;z<2000;z+=41){
  if(ground(x,z)<surface(x,z)+1)continue;
  const gx=(ground(x+1.5,z)-ground(x-1.5,z))/3,gz=(ground(x,z+1.5)-ground(x,z-1.5))/3;
  bins[Math.min(8,Math.floor(Math.atan(Math.hypot(gx,gz))*180/Math.PI/10))]++;n++;
}
console.log("land by slope (0-10, 10-20 .. degrees):",bins.map(b=>(100*b/n).toFixed(1)+"%").join(" "));
