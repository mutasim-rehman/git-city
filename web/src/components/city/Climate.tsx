import {useEffect,useMemo,useRef,useState} from "react"
import {useFrame} from "@react-three/fiber"
import * as T from "three"
import {wet,seconds,daylight,sunVector} from "./Surfaces"
export function useClimate(run:boolean){
 const [hour,set]=useState(17.35),[auto,play]=useState(true),[sky,change]=useState(0)
 useEffect(()=>{if(!auto||!run)return;const timer=setInterval(()=>set(h=>(h+.003)%24),500);return()=>clearInterval(timer)},[auto,run])
 const sun=Math.cos((hour-12)*Math.PI/12)
 const day=T.MathUtils.smoothstep(sun,-.18,.36),high=T.MathUtils.smoothstep(sun,.14,.85)
 return {hour,auto,play,set,sky,change,day,high,night:sun<-.045,weather:sky===2?2:high>.55?3:hour<12?1:0}
}
export type Climate=ReturnType<typeof useClimate>
export function Almanac({a}:{a:Climate}){
 return <div className="almanac"><button onClick={()=>a.play(!a.auto)}>{a.auto?"Ⅱ":"▶"}　{String(Math.floor(a.hour)).padStart(2,"0")}∶{String(Math.floor(a.hour%1*60)).padStart(2,"0")}</button>
 <input aria-label="Time of day" type="range" min="0" max="23.99" step=".01" value={a.hour} onChange={e=>{a.play(false);a.set(+e.target.value)}}/>
 {["Clear","Cloud","Fog","Rain"].map((x,i)=><button key={x} aria-pressed={a.sky===i} onClick={()=>a.change(i)}>{x}</button>)}</div>
}
export function Air({a,street}:{a:Climate,street:boolean}){
 const rain=useRef<T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>>(null)
 const points=useMemo(()=>{const p=[];for(let i=0;i<2300;i++){
 const x=Math.random()*76-38,y=Math.random()*52,z=Math.random()*76-38
 p.push(x,y,z,x+.07,y-.84,z+.02)
 }return new Float32Array(p)},[])
 const fog=useMemo(()=>new T.Color(),[])
 useFrame(({scene,camera,clock},dt)=>{
 const m=rain.current!
 seconds.value=clock.elapsedTime
 daylight.value=a.day
 sunVector.value.set(570*Math.sin((a.hour-12)*Math.PI/12),245+445*a.high,-280).normalize()
 scene.environmentIntensity=.18+a.day*(a.sky?.51:.41)
 wet.value=T.MathUtils.damp(wet.value,a.sky===3?1:0,1.4,dt)
 m.visible=wet.value>.015
 m.material.opacity=wet.value*.33
 m.position.copy(camera.position);m.position.y-=26
 if(m.visible){
 const pos=m.geometry.attributes.position
 for(let i=0;i<pos.count;i+=2){const y=(points[3*i+1]+52-clock.elapsedTime*28%52)%52;pos.setY(i,y);pos.setY(i+1,y-.84)}
 pos.needsUpdate=true
 }
 if(scene.fog instanceof T.Fog&&street){
 fog.set(a.sky?"#99acbc":"#f9be95").lerp(new T.Color("#a8cbde"),a.high*(a.sky?.17:1)).lerp(new T.Color("#222e53"),1-a.day)
 scene.fog.color.lerp(fog,Math.min(1,dt*3))
 scene.fog.near=T.MathUtils.damp(scene.fog.near,a.sky===2?14:55,3,dt)
 scene.fog.far=T.MathUtils.damp(scene.fog.far,[1940,1420,440,810][a.sky]+Math.max(0,camera.position.y)*(a.sky?2:5.2),2,dt)
 }
 })
 return <lineSegments ref={rain} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry><lineBasicMaterial transparent depthWrite={false} color="#cfedff"/></lineSegments>
}
