import {useEffect,useMemo,useRef,useState} from "react"
import {useFrame} from "@react-three/fiber"
import * as T from "three"
export const wet={value:0}
export function useClimate(run:boolean){
 const [hour,set]=useState(17.35),[auto,play]=useState(true),[sky,change]=useState(0)
 useEffect(()=>{if(!auto||!run)return;const timer=setInterval(()=>set(h=>(h+.0125)%24),500);return()=>clearInterval(timer)},[auto,run])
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
 wet.value=T.MathUtils.damp(wet.value,a.sky===3?1:0,1.4,dt)
 m.visible=wet.value>.015
 m.material.opacity=wet.value*.33
 m.position.copy(camera.position);m.position.y-=26+clock.elapsedTime*28%26
 if(m.visible){
 const pos=m.geometry.attributes.position
 for(let i=0;i<pos.count;i+=2){const y=(points[3*i+1]+52-clock.elapsedTime*28%52+clock.elapsedTime*28%26)%52;pos.setY(i,y);pos.setY(i+1,y-.84)}
 pos.needsUpdate=true
 }
 if(scene.fog instanceof T.Fog&&street){
 fog.set(a.sky?"#99acbc":"#f9be95").lerp(new T.Color("#a8cbde"),a.high*(a.sky?.17:1)).lerp(new T.Color("#222e53"),1-a.day)
 scene.fog.color.lerp(fog,Math.min(1,dt*3))
 scene.fog.near=T.MathUtils.damp(scene.fog.near,a.sky===2?14:55,3,dt)
 scene.fog.far=T.MathUtils.damp(scene.fog.far,[2200,1480,415,920][a.sky]+Math.max(0,camera.position.y)*2,2,dt)
 }
 })
 return <lineSegments ref={rain} frustumCulled={false}><bufferGeometry><bufferAttribute attach="attributes-position" args={[points,3]}/></bufferGeometry><lineBasicMaterial transparent depthWrite={false} color="#cfedff"/></lineSegments>
}
export function asphalt(shader:T.WebGLProgramParametersWithUniforms){
 shader.uniforms.rain=wet
 shader.vertexShader="varying vec3 roadPos;varying float pavementMask;\n"+shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
 roadPos=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 pavementMask=step(.99,normal.y)*step(0.,roadPos.y)*step(roadPos.y,.085)*step(12.,max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)));`)
 shader.fragmentShader="uniform float rain;varying vec3 roadPos;varying float pavementMask;\n"+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
 if(pavementMask>.5 && diffuseColor.b>diffuseColor.r){
 vec2 p=roadPos.xz;
 float grit=fract(52.982*fract(dot(floor(p*13.),vec2(.06711,.00583))))-.5;
 float wave=sin(p.y*.57+sin(p.x*.87))*sin(p.x*1.3+p.y*.23);
 float puddle=smoothstep(-.58,.35,wave+.14*grit);
 diffuseColor.rgb*=1.+.22*grit+.068*wave-rain*(.27+.48*puddle);
 vec3 eye=normalize(cameraPosition-roadPos);
 float rim=pow(1.-abs(eye.y),3.);
 float lamps=pow(max(0.,cos(p.x*.64+wave*.14)),20.);
 diffuseColor.rgb+=rain*rim*puddle*(vec3(.08,.14,.21)+vec3(.46,.21,.08)*lamps);
 }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.24,rain*pavementMask);`)
}
