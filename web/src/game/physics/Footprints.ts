// Half extents in world metres. Positive yaw turns the forward (-Z) axis west.
export type Kind = "building"|"trunk"|"pole"|"bench"|"planter"|"counter"|"rail"|"npc"|"player"|"terrain"|"road"|"trigger";
export type Box = {id:string;kind:Kind;x:number;z:number;y:number;w:number;d:number;h:number;yaw:number};
export type Contact={body:Box;nx:number;nz:number;x:number;z:number;depth:number;speed:number;impulse:number};
export function box(kind:Kind,id:string,x:number,z:number,w:number,d:number,h:number,y=0,yaw=0):Box{
  return {kind,id,x,z,w,d,h,y,yaw};
}

export class GroundIndex {
  private cells=new Map<number,Set<Box>>();
  add(b:Box){
    // Expand the insertion range by the longest vehicle's circumradius.
    const r=Math.hypot(b.w,b.d)+6, lists:Set<Box>[]=[];
    for(let i=Math.floor((b.x-r)/64);i<=Math.floor((b.x+r)/64);i++)
      for(let j=Math.floor((b.z-r)/64);j<=Math.floor((b.z+r)/64);j++){
        const key=i*10000+j;
        if(!this.cells.has(key))this.cells.set(key,new Set());
        const list=this.cells.get(key)!;
        list.add(b);lists.push(list);
      }
    return ()=>{for(const list of lists)list.delete(b)};
  }
  at(x:number,z:number){return this.cells.get(Math.floor(x/64)*10000+Math.floor(z/64))}
  nearby(x:number,z:number,r:number){
    const result=new Set<Box>();
    for(let i=Math.floor((x-r)/64);i<=Math.floor((x+r)/64);i++)
      for(let j=Math.floor((z-r)/64);j<=Math.floor((z+r)/64);j++)
        this.cells.get(i*10000+j)?.forEach(b=>result.add(b));
    return result;
  }
}

function radius(b:Box,c:number,s:number,x:number,z:number){
  return Math.abs(c*x-s*z)*b.w+Math.abs(s*x+c*z)*b.d;
}
// Separating axes of both rectangles. Return the shallowest outward normal.
export function contact(a:Box,b:Box):Contact|null {
  if(b.kind==="trigger"||b.kind==="road"||a.y>=b.y+b.h||b.y>=a.y+a.h)return null;
  const dx=a.x-b.x,dz=a.z-b.z;
  if(Math.abs(dx)>6+b.w+b.d||Math.abs(dz)>6+b.w+b.d)return null;
  const ac=Math.cos(a.yaw),as=Math.sin(a.yaw),bc=Math.cos(b.yaw),bs=Math.sin(b.yaw);
  let depth=Infinity,nx=0,nz=0;
  for(let i=0;i<4;i++){
    const c=i<2?ac:bc,s=i<2?as:bs;
    const x=i%2?s:c,z=i%2?c:-s;
    const dist=dx*x+dz*z;
    const overlap=radius(a,ac,as,x,z)+radius(b,bc,bs,x,z)-Math.abs(dist);
    if(overlap<=1e-7)return null;
    if(overlap<depth){depth=overlap;nx=dist<0?-x:x;nz=dist<0?-z:z}
  }
  const tangent=dx*(-nz)+dz*nx;
  const ta=radius(a,ac,as,-nz,nx),tb=radius(b,bc,bs,-nz,nx);
  const mid=(Math.max(-tb,tangent-ta)+Math.min(tb,tangent+ta))/2;
  const face=radius(b,bc,bs,nx,nz);
  return {body:b,nx,nz,depth,x:b.x+nx*face-nz*mid,z:b.z+nz*face+nx*mid,speed:0,impulse:0};
}

type Pose={x:number;z:number;yaw:number};
export type Motion={x:number;z:number;spin:number};
export type Moving={body:Box;vx:number;vz:number;spin?:number;mass:number;
  /** Receives the change in velocity and spin that the hit gives this body. */
  push:(dx:number,dz:number,spin:number)=>void};
// Bounce fades out for gentle touches, so parking against a wall does not rattle.
const bounce=(closing:number,most:number)=>most*Math.min(1,Math.max(0,(closing-1.5)/5));
const SCRAPE=.42;
/** Resistance to being spun, for a solid box of this footprint. */
export const inertia=(b:{w:number;d:number},mass:number)=>mass*(b.w*b.w+b.d*b.d)/3;
/**
 * Sweep a body to a new pose. Every hit trades momentum at the point of contact:
 * it bounces along the surface normal, scrapes along the surface, and spins the
 * car when the hit lands off centre. Returns the largest change in speed.
 */
export function moveBody(a:Box,to:Pose,v:Motion,mass:number,index:GroundIndex,others:Moving[],report:(c:Contact)=>void){
  const dx=to.x-a.x,dz=to.z-a.z;
  const turn=Math.atan2(Math.sin(to.yaw-a.yaw),Math.cos(to.yaw-a.yaw));
  // Bound corner travel under simultaneous translation and rotation.
  const count=Math.max(1,Math.ceil((Math.hypot(dx,dz)+Math.abs(turn)*Math.hypot(a.w,a.d))/.15));
  let sx=dx/count,sz=dz/count,da=turn/count;
  let strongest=0;
  const own=inertia(a,mass);
  const resolved=new Set<Box>();
  for(let i=0;i<count;i++){
    const oldX=a.x,oldZ=a.z,oldYaw=a.yaw;
    a.x+=sx;a.z+=sz;a.yaw+=da;
    const solve=(body:Box,other?:Moving)=>{
      let hit=contact(a,body);
      if(!hit)return;
      if(da){
        const unturned=contact({...a,yaw:oldYaw},body);
        if(!unturned||unturned.depth<hit.depth){
          a.yaw=oldYaw;da=0;hit=unturned;
          if(!hit)return;
        }
      }
      const {nx,nz,depth}=hit;
      const previous=contact({...a,x:oldX,z:oldZ,yaw:oldYaw},body);
      if(previous&&depth<previous.depth)return; // let overlapping spawns escape
      const correction=Math.min(depth,.16);
      a.x+=nx*correction;a.z+=nz*correction;
      const into=Math.min(0,sx*nx+sz*nz);
      sx-=nx*into;sz-=nz*into;
      if(resolved.has(body))return;
      resolved.add(body);
      // Speed of each body at the point where they touch.
      const rx=hit.x-a.x,rz=hit.z-a.z,qx=hit.x-body.x,qz=hit.z-body.z,theirs=other?.spin??0;
      const wx=v.x+v.spin*rz-(other?other.vx+theirs*qz:0),wz=v.z-v.spin*rx-(other?other.vz-theirs*qx:0);
      const closing=-(wx*nx+wz*nz);
      hit.speed=Math.hypot(v.x,v.z);
      if(closing<=0){report(hit);return}
      const heavy=other&&Number.isFinite(other.mass),their=heavy?inertia(body,other.mass):Infinity;
      const ease=(x:number,z:number)=>{
        const arm=rz*x-rx*z,far=qz*x-qx*z;
        return 1/mass+arm*arm/own+(heavy?1/other.mass+far*far/their:0);
      };
      const j=(1+bounce(closing,other?.3:.24))*closing/ease(nx,nz);
      // Scraping along the surface, limited by how hard the two are pressed together.
      let tx=wx+closing*nx,tz=wz+closing*nz;
      const slideSpeed=Math.hypot(tx,tz);
      let k=0;
      if(slideSpeed>1e-3){tx/=-slideSpeed;tz/=-slideSpeed;k=Math.min(SCRAPE*j,slideSpeed/ease(tx,tz))}
      const ix=nx*j+tx*k,iz=nz*j+tz*k,was={x:v.x,z:v.z};
      v.x+=ix/mass;v.z+=iz/mass;v.spin+=(rz*ix-rx*iz)/own;
      if(heavy)other.push(-ix/other.mass,-iz/other.mass,-(qz*ix-qx*iz)/their);
      hit.impulse=j;
      strongest=Math.max(strongest,Math.hypot(v.x-was.x,v.z-was.z));
      report(hit);
    };
    index.at(a.x,a.z)?.forEach(b=>solve(b));
    for(const o of others)solve(o.body,o);
  }
  return strongest;
}
