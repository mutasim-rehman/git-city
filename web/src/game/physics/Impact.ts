export type Crush = [number,number,number,number]; // nose, boot, left, right
export function impactPanel(nx:number,nz:number,yaw:number) {
  // Contact normals point into the car, so the struck panel faces away.
  const side=nx*Math.cos(yaw)-nz*Math.sin(yaw);
  const longitudinal=nx*Math.sin(yaw)+nz*Math.cos(yaw);
  return Math.abs(side)>Math.abs(longitudinal) ? (side>0?2:3) : (longitudinal>0?0:1);
}
export function wearAfterImpact(old:number, speed:number, mass:number) {
  const energy=.5*mass*Math.max(0,speed-4)**2;
  return Math.min(100,old+Math.ceil(energy/6000*(1+old/250)));
}

export type DamageState={panels:Crush; wheels:Crush; glass:number; engine:number};
export function freshDamage(panels:Crush=[0,0,0,0]):DamageState{
  return {panels,wheels:[0,0,0,0],glass:Math.max(0,panels[0]-23),engine:Math.max(0,panels[0]-10)};
}
export const totalWear=(s:DamageState)=>s.panels.reduce((a,b)=>a+b,0);
export function damageAt(state:DamageState,panel:number,speed:number,mass:number,side:number,long:number){
  const old=totalWear(state),added=wearAfterImpact(old,speed,mass)-old;
  if(!added)return state;
  const panels:Crush=[...state.panels],wheels:Crush=[...state.wheels];
  panels[panel]+=added;
  if(Math.abs(side)>.46 && Math.abs(long)>.32){
    const corner=(side>0?1:0)+(long>0?2:0);
    wheels[corner]=Math.min(100,wheels[corner]+added*1.6);
  }
  return {panels,wheels,glass:Math.min(100,state.glass+(panel===0?Math.max(0,added-12):panel>=2?Math.max(0,added-32):0)),
    engine:Math.min(100,state.engine+(panel===0?Math.max(0,added-3):0))};
}
export function readDamage(id:string){
  try{
    const amount=Math.min(100,Math.max(0,Number(localStorage.getItem("wear."+id))||0));
    const saved=JSON.parse(localStorage.getItem("mechanical."+id)??"null");
    const valid=(v:number)=>Number.isFinite(v)&&v>=0&&v<=100;
    const four=(a:number[])=>Array.isArray(a)&&a.length===4&&a.every(valid);
    if(saved&&four(saved.panels)&&four(saved.wheels)&&valid(saved.engine)&&valid(saved.glass)&&totalWear(saved)===amount)return saved as DamageState;
    const parts=JSON.parse(localStorage.getItem("panels."+id)??"null");
    return freshDamage(four(parts)&&parts.reduce((a:number,b:number)=>a+b,0)===amount?parts:[amount,0,0,0]);
  }catch{return freshDamage()}
}
