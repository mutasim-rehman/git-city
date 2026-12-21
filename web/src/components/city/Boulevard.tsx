"use client";
import {useFrame} from "@react-three/fiber";
import {daylight,wet,groundFinish,grain,seconds,clockHour} from "./Surfaces";
import { venueLayout } from "@/lib/city/venues";
import type { WorldDestination } from "@/lib/city/landUse";
import { isBusinessOpenFactor } from "@/lib/city/schedule";
import {InteractionLayer} from "./InteractionLayer";
import {shops,venues} from "./blocks";

import {design} from "@/lib/city/design";
import { useState, useMemo, useLayoutEffect, useRef, useEffect } from "react";
import * as T from "three";

type Box = [number, number, number, number, number, number, string, number?];
type Emitter = {x:number; y:number; z:number; power:number; tint:T.Color; hours?:WorldDestination};
function DistrictKit({ parts, lit = false, flowers=false }: { parts: Box[]; lit?: boolean; flowers?:boolean }) {
  const ref = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!,
      o = new T.Object3D(),
      c = new T.Color();
    parts.forEach(([x, y, z, w, h, d, t, a = 0], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.z = a;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(t));
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
    m.computeBoundingSphere();
  }, [parts]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, parts.length]}
      castShadow={!lit}
      receiveShadow
    >
      {flowers?<icosahedronGeometry args={[.5,0]}/>:<boxGeometry />}
      {flowers?<meshStandardMaterial roughness={.84}/>:lit ? (
        <meshBasicMaterial color={new T.Color(1.65,1.28,1.03)} toneMapped={false} />
      ) : (
        <meshStandardMaterial roughness={0.79} onBeforeCompile={groundFinish} />
      )}
    </instancedMesh>
  );
}
function pond(s:T.WebGLProgramParametersWithUniforms){
  Object.assign(s.uniforms,{grain,seconds,wet});
  s.vertexShader="varying vec2 shore;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n shore=position.xz;");
  s.fragmentShader="uniform sampler2D grain;uniform float seconds,wet;varying vec2 shore;\n"+s.fragmentShader
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec2 p=shore*vec2(2.4,7.8);
      vec2 wave=texture2D(grain,p+vec2(.0,.017*seconds)).rg-.5;
      wave+=texture2D(grain,p*.51+vec2(.015*seconds,0.)).gr-.5;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.47,.34),smoothstep(.81,1.,length(shore)+wave.r*.018));`)
    .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      normal=normalize(normal+mat3(viewMatrix)*vec3(wave.x,0.,wave.y)*(.12+.134*wet));`);
}
function Poster({
  i,
  x,
  z,
  angle,
}: {
  i: number;
  x: number;
  z: number;
  angle: number;
}) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 640;
    const ctx = c.getContext("2d")!;
    const colors = [
      "#ff513e",
      "#1948db",
      "#fdac26",
      "#00675c",
      "#ab2c65",
      "#20233b",
    ];
    ctx.fillStyle = colors[i % 6];
    ctx.fillRect(0, 0, 384, 640);
    ctx.fillStyle = "#fff1c9";
    ctx.textAlign = "center";
    ctx.font = "bold 26px monospace";
    ctx.fillText("NORTHSTAR   /   0" + (i + 1), 192, 55);
    ctx.strokeStyle = "#fff4c8";
    ctx.lineWidth = 5;
    for (let j = 0; j < 13; j++) {
      ctx.beginPath();
      for(let n=0;n<=16;n++){
        const a=n*Math.PI/8+j*.031, r=(n%2?.61:1)*(32+j*10);
        ctx.lineTo(192+Math.cos(a)*r,290+Math.sin(a)*r);
      }
      ctx.stroke();
    }
    ctx.font = "900 88px Arial";
    ctx.fillText(
      ["SITAR", "METRO", "MEHFIL", "RAVI", "RANG", "CHAND"][i % 6],
      192,
      548,
      354,
    );
    ctx.font = "bold 23px monospace";
    ctx.fillText("MERIDIAN   •   TONIGHT", 192, 601);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, [i]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[x, 35, z]} rotation-y={angle}>
      <planeGeometry args={[30, 50]} />
      <meshBasicMaterial map={map} toneMapped={false} side={T.DoubleSide} />
    </mesh>
  );
}
// A bounded pair of lights handles nearby vertical surfaces. Instanced,
// additive falloff disks carry illumination down the rest of the avenue.
function Lamps({lights}:{lights:Box[]}){
  const pools=useRef<T.InstancedMesh>(null);
  const nearby=useRef<T.Group>(null);
  const sources=useMemo(()=>lights.filter(b=>b[1]===8.83),[lights]);
  // Share the same light budget as the lamps. Place virtual emitters
  // just outside display glass and below the downtown billboard edges.
  const bounce=useMemo<Emitter[]>(()=>[
    ...venueLayout().cells.flatMap(({parts,hours})=>hours?
      parts.lit.filter(([,y,,w,h,d])=>y-hours.y>2 && y-hours.y<10 && Math.max(w,h,d)>2)
        .map(([x,y,z,w,,d,color])=>({
          x,y:y-.76,z,tint:new T.Color(color).lerp(new T.Color("#ffcc98"),.28),
          power: Math.min(220,52+8*Math.max(w,d)),hours
        })):[]),
    ...shops().map(({x,z,angle,venue})=>({
      x:x+Math.sin(angle)*3.65,z:z+Math.cos(angle)*3.65,
      y:3.05,tint:new T.Color(venues[venue][3]).lerp(new T.Color("#ffcca3"),.47),power:53
    })),
    ...[-1,1].map(side=>({x:side*22,z:-785,y:9,tint:new T.Color(side>0?"#32e5cf":"#ff9744"),power:490})),
    ...[-1,1].map(side=>({x:side*46,z:-852,y:9,tint:new T.Color(side>0?"#f98e59":"#fb578f"),power:410}))
  ],[]);
  useLayoutEffect(()=>{
    const o=new T.Object3D(), mesh=pools.current!;
    sources.forEach(([x,,z],i)=>{
      o.position.set(x,.185,z);o.rotation.x=-Math.PI/2;o.updateMatrix();
      mesh.setMatrixAt(i,o.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
  },[sources]);
  useFrame(({camera})=>{
    const power=1-daylight.value;
    pools.current!.visible=power>.012;
    if(!nearby.current||!sources.length)return;
    nearby.current.visible=power>.01;
    if(power<=.01)return;
    let a=Infinity,b=Infinity,i=0,j=0;
    sources.forEach(([x,,z],k)=>{
      const d=(camera.position.x-x)**2+(camera.position.z-z)**2;
      if(d<a){b=a;j=i;a=d;i=k}else if(d<b){b=d;j=k}
    });
    let closest=Infinity;
    let index=0;
    bounce.forEach(({x,y,z},id)=>{
      const d=(camera.position.x-x)**2+(camera.position.z-z)**2+(camera.position.y-y)**2;
      if(d<closest){closest=d;index=id;}
    });
    nearby.current.children.forEach((child,k)=>{
      if(k===2){
        const light=child as T.PointLight;
        const origin=bounce[index];
        light.position.set(origin.x,origin.y,origin.z);
        light.color.copy(origin.tint);
        const activity=origin.hours ? .12+.88*isBusinessOpenFactor(clockHour.value,origin.hours.openHour,origin.hours.closeHour):1;
        light.intensity=power*activity*origin.power*(1-T.MathUtils.smoothstep(closest,1600,6400));
        return;
      }
      const [x,y,z]=sources[k?j:i];
      child.position.set(x,y-.25,z);
      (child as T.PointLight).intensity=power*136*(1-T.MathUtils.smoothstep(k?b:a,144,740));
    });
  });
  return <>
    <group ref={nearby}>{[0,1].map(k=><pointLight key={k} color="#ffbc75" distance={19} intensity={0}/>)}<pointLight distance={25} intensity={0}/></group>
    <instancedMesh ref={pools} args={[undefined,undefined,sources.length]}>
      <planeGeometry args={[25,35]}/>
      <shaderMaterial transparent depthWrite={false} blending={T.AdditiveBlending}
        uniforms={{daylight,wet}}
        vertexShader={`varying vec2 v; varying float across; void main(){
          vec2 axis=cameraPosition.xz-instanceMatrix[3].xz;
          axis/=max(length(axis),.01);
          across=dot(vec2(axis.y,-axis.x),position.xy*vec2(1.,-1.4));
          v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`}
        fragmentShader={`varying vec2 v; varying float across; uniform float daylight,wet;void main(){
          float f=max(0.,1.-dot(v,v));
          float spread=f*f+.9*wet*exp(-3.2*across*across)*f;
          gl_FragColor=vec4(.048,.031,.016,spread*(1.-daylight));
          #include <colorspace_fragment>
        }`}/>
    </instancedMesh>
  </>;
}
export function Boulevard({space}:{space:import("@/game/airspace").Space}) {
  const [fallen,setFallen]=useState(()=>new Set<string>());
  const { stone, light, poles, structures,petals } = useMemo(() => design(fallen), [fallen]);
  useLayoutEffect(()=>{
    const clear=poles.map(({id,x,z})=>{
      const remove=space.add(x,z,.315,.315,9,"pole",id);
      space.poles.set(id,{x,z,fall:()=>setFallen(old=>new Set(old).add(id))});
      return ()=>{remove();space.poles.delete(id)};
    });
    for(const [x,y,z,w,h,d] of stone)if(y===.34&&w===8.8&&d===.26)
      clear.push(space.add(x,z,w/2,d/2,h,"rail","fallen "+x+","+z,y-h/2));
    for(const [x,,z,w,h,d] of structures)clear.push(space.add(x,z,w/2,d/2,h,w<1?"pole":"building"));
    for(let j=0;j<6;j++){
      clear.push(space.add(-13,-185-18*j,2,6,1.1,"planter"),space.add(-10.06,-185-18*j,.565,2.5,.52,"bench"),space.add(-10.51,-185-18*j,.11,2.5,1.09,"bench"));
    }
    return ()=>clear.forEach(fn=>fn());
  },[space,poles,structures,stone]);
  return (
    <>
      <DistrictKit parts={stone} />
      <DistrictKit parts={petals} flowers/>
      <DistrictKit parts={light} lit />
      <Lamps lights={light}/>
      <InteractionLayer space={space}/>
      <mesh position={[-76, 0.5, -180]} scale={[51, 1, 95]}>
        <cylinderGeometry args={[1, 1, 0.13, 48]} />
        <meshStandardMaterial
          color="#28787b"
          roughness={.225}
          metalness={.31}
          onBeforeCompile={pond}
        />
      </mesh>
      {[-1, 1].flatMap((s, i) => [
        <Poster key={i} x={s * 54} z={-751} angle={0} i={i} />,
        <Poster
          key={i + 3}
          x={s * 28}
          z={-785}
          angle={(-s * Math.PI) / 2}
          i={i + 2}
        />,
        <Poster key={i + 6} x={s * 46} z={-860} angle={0} i={i + 4} />,
      ])}
    </>
  );
}
