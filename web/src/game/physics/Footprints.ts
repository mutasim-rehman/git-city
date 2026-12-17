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
export type Moving={body:Box;vx:number;vz:number;mass:number;slow:(dv:number)=>void};
export function moveBody(a:Box,to:Pose,v:{x:number;z:number},mass:number,index:GroundIndex,others:Moving[],report:(c:Contact)=>void){
  const dx=to.x-a.x,dz=to.z-a.z;
  const turn=Math.atan2(Math.sin(to.yaw-a.yaw),Math.cos(to.yaw-a.yaw));
  // Bound corner travel under simultaneous translation and rotation.
  const count=Math.max(1,Math.ceil((Math.hypot(dx,dz)+Math.abs(turn)*Math.hypot(a.w,a.d))/.15));
  let sx=dx/count,sz=dz/count,da=turn/count;
  let strongest=0;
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
      const closing=Math.max(0,-((v.x-(other?.vx??0))*nx+(v.z-(other?.vz??0))*nz));
      const impulse=closing/(1/mass+(other?1/other.mass:0));
      hit.speed=Math.hypot(v.x,v.z);hit.impulse=impulse;
      v.x+=nx*impulse/mass;v.z+=nz*impulse/mass;
      if(other&&impulse)other.slow(impulse/other.mass);
      strongest=Math.max(strongest,impulse/mass);
      report(hit);
    };
    index.at(a.x,a.z)?.forEach(b=>solve(b));
    for(const o of others)solve(o.body,o);
  }
  return strongest;
}
