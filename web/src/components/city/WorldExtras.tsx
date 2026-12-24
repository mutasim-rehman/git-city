"use client";

import { InkLamp } from "@/ink/Lamp";
import { bentLabel } from "./bend";
import {useLook,sample} from "@/game/input/FreeLook";
import {Html} from "@react-three/drei";
import {useFrame,useThree} from "@react-three/fiber";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import * as T from "three";
import type {CityId} from "@/lib/types";
import type {CityLayoutResult} from "@/lib/city/layout";

export function PhotoCamera({fov,capture}:{fov:number;capture:number}){
 const {camera,scene,gl}=useThree();
 const handled=useRef(capture);
 useFrame(()=>{
   if(camera instanceof T.PerspectiveCamera&&camera.fov!==fov){
     Object.assign(camera,{fov});
     camera.updateProjectionMatrix();
   }
   if(handled.current===capture)return;
   handled.current=capture;
   gl.render(scene,camera);
   gl.domElement.toBlob(blob=>{
     if(!blob)return;
     const url=URL.createObjectURL(blob);
     const link=document.createElement("a");
     link.href=url;link.download="git-city.png";link.click();
     setTimeout(()=>URL.revokeObjectURL(url),1000);
   });
 });
 return null;
}

const titles:Record<CityId,string[]> = {
 islamabad:["Margalla Observatory","Saidpur Computing Museum","Hill Vault"],
 lahore:["Ravi Observatory","Walled City Computing Museum","Brick Archive"],
 karachi:["Harbour Observatory","Saddar Computing Museum","Coastal Vault"],
};
const week=()=>Math.floor(Date.now()/604800000);
const exhibits=[
 "The observatory overlooks the city from the central park.",
 "An exhibition of the city's public projects. Each occupied floor in the city leads to its developers' work.",
 "Explore the archive beneath the park. The lit portal returns to the surface.",
];

export function CityDiscoveries({city,layout,pose,onExplore,hidden=false}:{city:CityId;layout:CityLayoutResult;pose:{x:number;z:number}|null;onExplore:(active:boolean)=>void;hidden?:boolean}){
 const {park}=layout;
 const [opened,setOpened]=useState<number|null>(null);
 const [visit,setVisit]=useState<number|null>(null);
 const [guide,setGuide]=useState(false);
 const [discovered,setDiscovered]=useState<string[]>(()=>{
   try{return JSON.parse(localStorage.getItem("git-city-discoveries")??"[]")}catch{return []}
 });
 const x=(park.minX+park.maxX)/2,z=(park.minZ+park.maxZ)/2;
 const positions=[[-76,-56],[69,-44],[56,62]];
 const weekly=week()%positions.length;
 function discover(i:number){
   const token=city+"-"+i+(weekly===i?"-"+week():"");
   const next=[...new Set([...discovered,token])];
   setDiscovered(next);setOpened(i);
   try{localStorage.setItem("git-city-discoveries",JSON.stringify(next))}catch{}
 }
 return <group position={[x,0,z]}>
   {visit===null&&!hidden&&<Html fullscreen calculatePosition={(_object,_camera,size)=>[size.width/2,size.height/2]} onOcclude={()=>{}} style={{pointerEvents:"none"}} zIndexRange={[46,45]}><div className="pointer-events-none absolute right-4 top-16"><button className="pp-btn small pointer-events-auto" onClick={()=>setGuide(v=>!v)}>Park guide</button>{guide&&<section className="pp park-guide"><p>Look around inside. Your car waits where it is.</p>{titles[city].map((title,i)=><button key={title} className="pp-btn small" onClick={()=>{discover(i);setOpened(null);setVisit(i);setGuide(false);onExplore(true)}}>{title}</button>)}</section>}</div></Html>}
   {positions.map(([dx,dz],i)=>{
    const near=pose&&Math.hypot(pose.x-x-dx,pose.z-z-dz)<150;
    return <group key={i} position={[dx,0,dz]}>
      {near&&<Html center calculatePosition={bentLabel} position={[0,i===2?11:21,0]} zIndexRange={[5,0]}>
        <button className="floor-tag" onClick={()=>discover(i)}>{titles[city][i]}{weekly===i?" (this week’s find)":""}</button>
      </Html>}
      {near&&opened===i&&<Html center calculatePosition={bentLabel} position={[0,24,0]} zIndexRange={[9,3]}>
        <article className="pp landmark"><button className="pp-btn small" onClick={()=>setOpened(null)}>Close</button><h3>{titles[city][i]}</h3><p>{exhibits[i]}</p><small>{discovered.length} of 3 landmarks found</small><button className="pp-btn go" onClick={()=>{setVisit(i);setOpened(null);onExplore(true)}}>Enter {i===0?"observatory":i===1?"museum":"underground archive"}</button></article>
      </Html>}
    </group>;
   })}
   {visit!==null&&<DiscoveryVisit kind={visit} title={titles[city][visit]} origin={[x+positions[visit][0],z+positions[visit][1]]} local={positions[visit]} onExit={()=>{setVisit(null);onExplore(false)}}/>}
 </group>;
}

function DiscoveryVisit({kind,title,origin,local,onExit}:{kind:number;title:string;origin:number[];local:number[];onExit:()=>void}){
 const keys=useRef(new Set<string>()),position=useRef(new T.Vector3(origin[0],kind===2?-8:kind===1?4.4:16,origin[1]+(kind===0?16:5)));
 const look=useLook(true);
 const yaw=useRef(kind===0?Math.PI:0);
 const [exhibit,setExhibit]=useState<number|null>(null);
 useEffect(()=>{
  const down=(e:KeyboardEvent)=>{if(e.key==="Escape")onExit();if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","w","a","s","d"].includes(e.key)){e.preventDefault();keys.current.add(e.key)}};
  const up=(e:KeyboardEvent)=>keys.current.delete(e.key);
  const clear=()=>keys.current.clear();
  window.addEventListener("keydown",down);window.addEventListener("keyup",up);window.addEventListener("blur",clear);
  return ()=>{window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",clear)};
 },[onExit]);
 useFrame(({camera},delta)=>{
  const held=keys.current,dt=Math.min(delta,.05);
  yaw.current+=(Number(held.has("ArrowLeft"))-Number(held.has("ArrowRight")))*dt*1.3;
  const heading=yaw.current+look.current.yaw;
  const forward=Number(held.has("w")||held.has("ArrowUp"))-Number(held.has("s")||held.has("ArrowDown"));
  const side=Number(held.has("d"))-Number(held.has("a"));
  position.current.x+=(-Math.sin(heading)*forward+Math.cos(heading)*side)*dt*5;
  position.current.z+=(-Math.cos(heading)*forward-Math.sin(heading)*side)*dt*5;
  position.current.x=T.MathUtils.clamp(position.current.x,origin[0]-9,origin[0]+9);
  position.current.z=T.MathUtils.clamp(position.current.z,origin[1]+(kind===0?11:-6),origin[1]+(kind===0?20:6));
  const a=sample(look.current,dt,false);
  camera.position.copy(position.current);
  camera.rotation.set(-a.pitch,yaw.current+a.yaw,0,"YXZ");
 });
 const y=kind===2?-10:kind===1?2.3:14;
 const labels=["Project communities","Developer floors","Repository windows"];
 const descriptions=["Shared addresses require direct project evidence between occupants. Similarity is an inference, not proof of collaboration.","Each resident receives one to three floors. Search a username in the navigation panel to reach their address.","Select a lit pane on a developer floor to reveal a project studio, its public metadata and the repository link."];
 const slab=(key:string,p:[number,number,number],size:[number,number,number],color:string)=><mesh key={key} position={p} receiveShadow><boxGeometry args={size}/><meshStandardMaterial color={color}
   roughness={key==="rug"?.98:key==="frame"?.3:.66} metalness={key==="frame"?.65:.04}
   emissive={key==="light"||key.startsWith("text")?color:"#000000"} emissiveIntensity={1.7}/></mesh>;
 return <group position={[local[0],y,local[1]]}>
  {slab("floor",[0,-.2,kind===0?15:0],[24,.4,kind===0?12:18],"#85796c")}
  {kind!==0&&<>
   {slab("ceiling",[0,4.1,0],[24,.3,18],"#333b40")}
   {slab("entry-wall",[0,2,8],[24,4,.4],"#4b555b")}
   {slab("back",[0,2,-8],[24,4,.4],"#354550")}
   {[-1,1].map(side=>slab("wall"+side,[side*11.5,2,0],[.4,4,16],"#62676a"))}
   <group position={[0,3.4,2]}><InkLamp slot={0} color="#ffd29c" reach={19} power={1.5}/></group>
   <group position={[0,3.34,-5.8]}><InkLamp slot={1} color="#ffb070" reach={13} power={1.4}/></group>
   {[-1,1].map(s=><group key={s}>
     {slab("wainscot",[0,.48,7.67*s],[22.6,.88,.22],"#63392d")}
     {slab("rail",[0,.98,7.58*s],[22.6,.08,.19],"#c69957")}
     {slab("cornice",[0,3.62,7.6*s],[22.6,.28,.34],"#916144")}
   </group>)}
   {Array.from({length:11},(_,i)=>slab("batten"+i,[(i-5)*2,3.8,0],[.14,.26,15.4],"#754732"))}
   {kind===1&&<>
    <GalleryDetails/>
    {slab("rug",[0,.24,0],[17,.045,11],"#285854")}
    {[-1,1].map(side=><group key={side}>
     {slab("trim",[0,.29,side*5.22],[16,.04,.09],"#f3bb62")}
     {slab("light",[side*5,3.89,0],[.38,.16,13],"#ffdc98")}
     {slab("bench",[side*7,.52,1],[1.8,.62,5],"#9c523a")}
     {slab("seat",[side*7,.9,1],[1.82,.24,5.1],"#edb266")}
    </group>)}
    {[-1,0,1].map(i=><group key={i} position={[i*6,0,-4.6]}>
     {slab("foot",[0,.345,0],[2.36,.19,1.47],"#281c21")}
     {slab("ledge",[0,1.18,0],[2.34,.11,1.42],"#edd6a6")}
     {slab("plinth",[0,.7,0],[2.2,1,1.32],"#bf8558")}
     {slab("case",[0,1.71,0],[1.47,1.12,1],"#dbc79f")}
     {slab("screen",[0,1.73,.51],[1.17,.77,.04],"#143237")}
     {slab("keys",[0,1.22,.72],[1.28,.1,.48],"#f3e1be")}
     {[0,1,2].map(k=>slab("text"+k,[-k*.07,1.95-k*.18,.54],[.88-k*.14,.06,.03],"#85f5cf"))}
    </group>)}
   </>}
   {labels.map((label,i)=><group key={label} position={[(i-1)*6,1.9,-7.7]}>
    {slab("frame",[0,0,0],[4.7,2.7,.18],"#b08c55")}
    {slab("panel",[0,0,.105],[4.48,2.5,.062],"#183331")}
    {slab("light",[0,1.46,.23],[2.7,.059,.18],"#ffd48d")}
    <Html center calculatePosition={bentLabel} position={[0,.85,.2]} zIndexRange={[18,4]}><button onClick={()=>setExhibit(i)} className="floor-tag">{label}</button></Html>
   </group>)}
   {kind===2&&[-1,1].map(side=>slab("archive"+side,[side*9,1,1],[2,2,8],"#785e48"))}
  </>}
  <Html fullscreen calculatePosition={(_object,_camera,size)=>[size.width/2,size.height/2]} onOcclude={()=>{}} style={{pointerEvents:"none"}} zIndexRange={[45,40]}><div className="pointer-events-none absolute inset-0 p-5"><section className="pp landmark pointer-events-auto"><h2 style={{fontSize:25}}>{title}</h2><p><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> to walk, arrow keys to turn.</p><button className="pp-btn go" onClick={onExit}>Back to the car</button>{exhibit!==null&&<article><h3>{labels[exhibit]}</h3><p>{descriptions[exhibit]}</p></article>}</section></div></Html>
 </group>;
}




// One shared batch for the keycaps, port surrounds and gallery joinery.
function galleryParts(){
 const pieces:[number,number,number,number,number,number,string][]=[];
 for(const i of [-1,0,1]){
  const x=i*6;
  for(let j=0;j<12;j++)for(let k=0;k<4;k++)
    pieces.push([x-.55+j*.099,1.284,-4.03+k*.099,.084,.046,.077,j===0||j===11?"#aa6638":"#64554b"]);
  for(let k=0;k<6;k++)pieces.push([x+.78,1.4+k*.09,-4.3,.23,.037,.45,"#433938"]);
  for(const side of [-1,1]){
    pieces.push([x+side*.92,.7,-3.925,.048,.87,.028,"#9c6c37"]);
    pieces.push([x+side*1.85,2.05,-7.34,.091,2.3,.15,"#b19359"]);
  }
  pieces.push([x,.77,-3.91,1.27,.32,.064,"#34464a"]);
  for(let j=0;j<5;j++)pieces.push([x-.39+j*.19,.77,-3.867,.115,.043,.025,"#d6b069"]);
  for(let j=0;j<17;j++)pieces.push([x-2.66+j*.33,3.34,-7.59,.183,.49,.21,j%2?"#9f603d":"#d4a565"]);
 }
 for(let j=-19;j<=19;j++)for(const s of [-1,1]){
  pieces.push([j*.419,.273,4.88*s,.21,.009,.21,j%2?"#b45735":"#dda465"]);
  pieces.push([j*.419,.273,4.51*s,.29,.009,.081,"#e1bc75"]);
 }
 return pieces;
}
const pieces=galleryParts();
function GalleryDetails(){
 const geometry=useRef<T.InstancedMesh>(null);
 useLayoutEffect(()=>{
  const m=geometry.current!,mat=new T.Matrix4(),color=new T.Color();
  pieces.forEach(([x,y,z,w,h,d,tint],i)=>{
   m.setMatrixAt(i,mat.makeScale(w,h,d).setPosition(x,y,z));
   m.setColorAt(i,color.set(tint));
  });
  m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
  m.computeBoundingSphere();
 },[]);
 return <instancedMesh ref={geometry} args={[undefined,undefined,pieces.length]} receiveShadow>
 <boxGeometry/><meshStandardMaterial roughness={.65}/></instancedMesh>
}
