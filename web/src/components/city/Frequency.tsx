import {useFrame} from "@react-three/fiber";
import {useRef} from "react";
import * as T from "three";
import {ground} from "@/game/airspace";
import type {Cue} from "@/game/frequency";
export function Arc({point}:{point:Cue}){
 const pulse=useRef<T.MeshBasicMaterial>(null);
 const blink=useRef<T.Group>(null);
 useFrame(({clock})=>{
   const t=clock.elapsedTime;
   pulse.current!.opacity=.32+.19*Math.cos(t*4);
   blink.current!.position.y=.5*Math.sin(t*3);
 });
 return <group position={[point.x,ground(point.x,point.z)+.23,point.z]} rotation-y={point.turn}>
  <mesh><torusGeometry args={[9.1,.12,6,48,Math.PI]}/><meshBasicMaterial color="#ffce69" toneMapped={false}/></mesh>
  <mesh><torusGeometry args={[9.1,.44,6,48,Math.PI]}/><meshBasicMaterial ref={pulse} transparent color="#ffa631" depthWrite={false} blending={T.AdditiveBlending}/></mesh>
  <group ref={blink}>
   {[-2,-1,0,1,2].map(i=><mesh key={i} position={[i*.6,6.3,0]}><boxGeometry args={[.28,2.1-.76*Math.abs(i),.26]}/><meshBasicMaterial color="#ffe695" toneMapped={false}/></mesh>)}
  </group>
  {[-1,1].map(s=><mesh key={s} position-x={s*6} rotation-x={-Math.PI/2}><ringGeometry args={[1.8,2.15,32]}/><meshBasicMaterial color="#ffc45b"/></mesh>)}
 </group>
}
