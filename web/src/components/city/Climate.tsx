import {useEffect,useMemo,useRef,useState} from "react"
import {useFrame} from "@react-three/fiber"
import * as T from "three"
import {wet,seconds,daylight,sunVector} from "./Surfaces"
export function useClimate(run:boolean){
 const [hour,set]=useState(17.35),[auto,play]=useState(true),[sky,change]=useState(0)
 useEffect(()=>{if(!auto||!run)return;const timer=setInterval(()=>set(h=>(h+.003)%24),500);return()=>clearInterval(timer)},[auto,run])
 const [front,mix]=useState({cloud:0,rain:0,mist:0,snow:0})
 const [dynamic,cycle]=useState(true)
 useEffect(()=>{
   if(!run||!dynamic)return
   let index=0
   const pattern=[1,3,1,0,2,0,3,0]
   const timer=setInterval(()=>change(pattern[index++%pattern.length]),92000)
   return ()=>clearInterval(timer)
 },[run,dynamic])
 useEffect(()=>{
   if(!run)return
   const timer=setInterval(()=>mix(old=>{
     const approach=(value:number,target:number,rise:number,fall=rise)=>Math.abs(target-value)<.002?target:value+(target-value)*(value<target?rise:fall)
     const cloud=approach(old.cloud,[0,.58,.83,1,.94][sky],.033,.015)
     const rain=approach(old.rain,sky===3&&cloud>.62?1:0,.035,.039)
     const mist=approach(old.mist,sky===2?1:0,.018)
     const snow=approach(old.snow,sky===4&&cloud>.56?1:0,.027)
     return cloud===old.cloud&&rain===old.rain&&mist===old.mist&&snow===old.snow?old:{cloud,rain,mist,snow}
   }),150)
   return ()=>clearInterval(timer)
 },[run,sky])
 const sun=Math.cos((hour-12)*Math.PI/12)
 const day=T.MathUtils.smoothstep(sun,-.18,.36),high=T.MathUtils.smoothstep(sun,.14,.85)
 return {...front,dynamic,cycle,hour,auto,play,set,sky,change,day,high,night:sun<-.045,weather:high>.55?3:hour<12?1:0}
}
export type Climate=ReturnType<typeof useClimate>
export function Almanac({a}:{a:Climate}){
 return <div className="almanac"><button onClick={()=>a.play(!a.auto)}>{a.auto?"Ⅱ":"▶"}　{String(Math.floor(a.hour)).padStart(2,"0")}∶{String(Math.floor(a.hour%1*60)).padStart(2,"0")}</button>
 <input aria-label="Time of day" type="range" min="0" max="23.99" step=".01" value={a.hour} onChange={e=>{a.play(false);a.set(+e.target.value)}}/>
 {["Clear","Cloud","Fog","Rain","Snow"].map((x,i)=><button key={x} aria-pressed={a.sky===i} onClick={()=>{a.cycle(false);a.change(i)}}>{x}</button>) }<button aria-pressed={a.dynamic} onClick={()=>a.cycle(!a.dynamic)}>Auto</button></div>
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
 scene.environmentIntensity=.18+a.day*(.41+.1*a.cloud)
 wet.value=T.MathUtils.damp(wet.value,a.rain+.18*a.snow,a.rain>wet.value?.23:.028,Math.min(dt,.2))
 m.visible=a.rain+a.snow>.01
 m.material.opacity=a.rain*.37+a.snow*.8
 m.position.copy(camera.position);m.position.y-=26
 if(m.visible){
 const pos=m.geometry.attributes.position
 for(let i=0;i<pos.count;i+=2){const snow=i%4===0&&a.snow>0||a.snow>a.rain;const y=(points[3*i+1]+52-clock.elapsedTime*(snow?3.4:28)%52)%52;const x=points[3*i]+Math.sin(clock.elapsedTime+i)*(snow?1.5:.06);pos.setXYZ(i,x,y,points[3*i+2]);pos.setXYZ(i+1,x+(snow?.06:.16*a.cloud),y-(snow?.085:.84),points[3*i+2])}
 pos.needsUpdate=true
 }
 if(scene.fog instanceof T.Fog&&street){
 fog.set("#f9be95").lerp(new T.Color("#a8cbde"),a.high).lerp(new T.Color("#99acbc"),a.cloud).lerp(new T.Color("#222e53"),1-a.day)
 scene.fog.color.lerp(fog,Math.min(1,dt*3))
 scene.fog.near=T.MathUtils.damp(scene.fog.near,55-41*a.mist,3,dt)
 scene.fog.far=T.MathUtils.damp(scene.fog.far,Math.max(410,1940-920*a.cloud-210*a.rain-760*a.mist-300*a.snow)+Math.max(0,camera.position.y)*(5.2-3.2*a.cloud),2,dt)
 }
 })
 return <lineSegments ref={rain} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry><lineBasicMaterial transparent depthWrite={false} color="#cfedff"/></lineSegments>
}
