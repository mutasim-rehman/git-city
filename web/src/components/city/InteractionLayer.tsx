import {useRef} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import type {Space} from "@/game/airspace";
import {Motor} from "@/game/content/Coachwork";

const dummy=new T.Object3D(),tint=new T.Color();
export function InteractionLayer({space}:{space:Space}){
  const pool=space.motion, props=useRef<T.InstancedMesh>(null), fx=useRef<T.InstancedMesh>(null);
  const parked=useRef<T.Group>(null);
  const cache=useRef({pool,revision:-1,x:0,z:0});
  useFrame(({camera})=>{
    const m=props.current!,particles=fx.current!;
    // Sleeping sites need no matrix rebuild or GPU upload between cell crossings.
    const cx=Math.floor(camera.position.x/16),cz=Math.floor(camera.position.z/16);
    const last=cache.current;
    const dirty=last.pool!==pool||last.revision!==pool.revision||last.x!==cx||last.z!==cz;
    let n=0,j=0,k=0;
    if(dirty)for(const p of pool.props){
      const b=p.body;
      if(p.model){
        const car=parked.current!.children[k++];
        car.position.set(b.x,b.y,b.z);
        car.rotation.y=b.yaw;
        continue;
      }
      if(p.broken || (b.x-cx*16-8)**2+(b.z-cz*16-8)**2>332**2)continue;
      const c=Math.cos(b.yaw),s=Math.sin(b.yaw),ct=Math.cos(p.tilt),st=Math.sin(p.tilt);
      const piece=(x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{
        const u=ct*x-st*y+st*p.home.h*.5;
        dummy.position.set(b.x+c*u+s*z,b.y+ct*y+st*x+Math.abs(st)*p.home.w,b.z-s*u+c*z);
        dummy.rotation.set(0,b.yaw,p.tilt,"YXZ");dummy.scale.set(w,h,d);dummy.updateMatrix();
        m.setMatrixAt(n,dummy.matrix);m.setColorAt(n++,tint.setHex(color));
      };
      switch(p.shape){
        case "cone":
          piece(0,.06,0,.64,.12,.64,0x282931);
          for(let i=0;i<7;i++)piece(0,.18+i*.13,0,.48-.056*i,.135,.48-.056*i,i===2||i===4?0xfdf1dd:0xf25d20);
          break;
        case "crate":
          piece(0,.42,0,.94,.84,1,0xb6814d);
          piece(0,.42,0,.15,.85,1.01,0xd9b882);break;
        case "skip": case "bin":
          piece(0,p.home.h*.48,0,2*p.home.w,p.home.h*.96,p.home.d*2,0x2d645e);
          piece(0,p.home.h-.05,0,p.home.w*2+.09,.14,p.home.d*2+.08,0x222e39);
          for(const x of [-1,1])piece(x*p.home.w*.67,.52,0,.1,.91,2*p.home.d+.03,0x59817c);
          break;
        case "glass":
          piece(0,1.24,0,.095,2.35,3.32,0x85abbc);
          for(const z of [-1.6,1.6])piece(0,1.23,z,.24,2.46,.15,0x45525d);
          piece(0,1.3,0,.1,.14,3.24,0xd7f6f3);break;
        case "fence":
          for(let i=-5;i<=5;i++)piece(0,.74,i*.36,.15,1.48,.31,0xa37146);
          for(const y of [.34,1.05])piece(-.08,y,0,.13,.14,4,0x714b32);break;
        case "barricade":
          for(const x of [-1.4,1.4]){
            piece(x,.52,0,.13,1.04,.13,0x633822);
            piece(x,.06,0,.32,.12,.62,0x3f3531);
          }
          for(let i=-4;i<=4;i++)piece(i*.387,1.02,0,.39,.42,.16,i%2?0xf1ebda:0xe55924);
      }
    }
    if(dirty){
      last.pool=pool;last.revision=pool.revision;last.x=cx;last.z=cz;
      m.count=n;
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
    for(const q of pool.pieces){
      if(q.life<=0)continue;
      const size=q.size*(q.mode==="puff"?1.8-q.life/q.duration:Math.min(1,q.life*6));
      dummy.position.set(q.x,q.y,q.z);
      dummy.rotation.set(q.mode==="chip"?q.angle:0,q.angle,0);
      dummy.scale.set(size,q.mode==="mark" ? .012:size*.67,q.mode==="mark"?1.1:size*(q.mode==="chip"?2.9:1));
      dummy.updateMatrix();particles.setMatrixAt(j,dummy.matrix);particles.setColorAt(j++,tint.setHex(q.color));
    }
    particles.count=j;
    if(j){
      particles.instanceMatrix.needsUpdate=true;
      if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
    }
  });
  return <>
    <group ref={parked}>{pool.props.map(p=>p.model?<group key={p.body.id}><Motor id={p.model}/></group>:null)}</group>
    <instancedMesh ref={props} args={[undefined,undefined,384]} frustumCulled={false} castShadow receiveShadow>
      <boxGeometry/><meshStandardMaterial roughness={.76}/>
    </instancedMesh>
    <instancedMesh ref={fx} args={[undefined,undefined,pool.pieces.length]} frustumCulled={false}>
      <boxGeometry/><meshBasicMaterial transparent opacity={.68} depthWrite={false}/>
    </instancedMesh>
  </>;
}
