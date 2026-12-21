import type { RoadSegment } from "../../lib/city/layout";

// Buckets include the shoulders. Query only the bucket under the chassis,
// even when several simulation steps run in one rendered frame.
export function roadContact(roads:RoadSegment[]) {
  const cells=new Map<number,RoadSegment[]>();
  const cell=(x:number)=>Math.floor(x/64);
  for(const r of roads) {
    const w=r.width*.5+2;
    for(let i=cell(Math.min(r.x1,r.x2)-w);i<=cell(Math.max(r.x1,r.x2)+w);i++)
      for(let j=cell(Math.min(r.z1,r.z2)-w);j<=cell(Math.max(r.z1,r.z2)+w);j++){
        const k=i*4096+j;
        let list=cells.get(k);
        if(!list)cells.set(k,list=[]);
        list.push(r);
      }
  }
  return (x:number,z:number)=>{
    const list=cells.get(cell(x)*4096+cell(z));
    if(!list)return;
    let best:RoadSegment|undefined, distance=Infinity;
    for(const r of list){
      const dx=r.x2-r.x1,dz=r.z2-r.z1;
      const t=Math.max(0,Math.min(1,((x-r.x1)*dx+(z-r.z1)*dz)/(dx*dx+dz*dz||1)));
      const d=(r.x1+t*dx-x)**2+(r.z1+t*dz-z)**2;
      if(d<=r.width*r.width*.25 && d<distance){distance=d;best=r}
    }
    return best;
  };
}

export function wheelPlane(x:number,z:number,yaw:number,w:number,d:number,centre:number,height:(x:number,z:number)=>number) {
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  const ax=w*.78*cos,az=-w*.78*sin,bx=d*.61*sin,bz=d*.61*cos;
  // A tyre over a ledge can extend only as far as the suspension allows.
  const sample=(x:number,z:number)=>Math.min(1.15,Math.max(-1.15,height(x,z)-centre));
  const fl=sample(x-bx-ax,z-bz-az),fr=sample(x-bx+ax,z-bz+az);
  const rl=sample(x+bx-ax,z+bz-az),rr=sample(x+bx+ax,z+bz+az);
  return {
    pitch:Math.atan2(fl+fr-rl-rr,2.44*d),
    roll:Math.atan2(fr+rr-fl-rl,3.12*w),
    heave:Math.max(-.08,Math.min(.44,(fl+fr+rl+rr)*.25)),
  };
}
