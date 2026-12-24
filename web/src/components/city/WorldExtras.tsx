"use client";

import { bentLabel } from "./bend";
import {release} from "@/game/input/FreeLook";
import {FINDS} from "@/lib/city/park";
import {openVisit} from "@/components/DiscoveryScreen";
import {Html} from "@react-three/drei";
import {useFrame,useStore,useThree} from "@react-three/fiber";
import {useCallback,useEffect,useRef,useState} from "react";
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
const about=[
 "A brick tower with its dome open. Go up to look through the telescope and see the city at night.",
 "An old village house that tells the story of counting, from beads on a rod to the phone in your pocket.",
 "Steps lead down to a vault under the lawn. Tapes, seeds and old papers are kept safe there.",
];
const enter=["Go up to the dome","Go into the museum","Go down to the vault"];

/** A name or a card hangs over its place, but stays on the screen when you stand right in front of it. */
const within=(edge:number):typeof bentLabel=>(object,camera,size)=>{
 const [px,py]=bentLabel(object,camera,size) as [number,number];
 return [px,T.MathUtils.clamp(py,edge,Math.max(edge,size.height-edge))];
};
const tagSpot=within(44),cardSpot=within(150);

/** The three places in Crown Park. Their outsides stand in the garden, see ink/build/finds.ts. */
export function CityDiscoveries({city,layout,pose,onExplore,hidden=false}:{city:CityId;layout:CityLayoutResult;pose:{x:number;z:number}|null;onExplore:(active:boolean)=>void;hidden?:boolean}){
 const {park}=layout,store=useStore();
 const [opened,setOpened]=useState<number|null>(null);
 const [inside,setInside]=useState(false);
 const [guide,setGuide]=useState(false);
 const [found,setFound]=useState<string[]>(()=>{
   try{return JSON.parse(localStorage.getItem("git-city-discoveries")??"[]")}catch{return []}
 });
 const x=(park.minX+park.maxX)/2,z=(park.minZ+park.maxZ)/2;
 const weekly=week()%FINDS.length;
 // A place found in two weeks is still one place.
 const count=new Set(found.filter(t=>t.startsWith(city+"-")).map(t=>t.split("-")[1])).size;
 const close=useRef<(()=>void)|null>(null);
 function discover(i:number){
   const token=city+"-"+i+(weekly===i?"-"+week():"");
   const next=[...new Set([...found,token])];
   setFound(next);setOpened(i);
   try{localStorage.setItem("git-city-discoveries",JSON.stringify(next))}catch{}
 }
 // The visit is a page over the game. The city keeps its place and stops drawing until you are back.
 const pause=useCallback((still:boolean)=>{Object.assign(store.getState().internal,{active:!still})},[store]);
 function visit(i:number){
   if(close.current)return;
   discover(i);setOpened(null);setGuide(false);setInside(true);onExplore(true);release();pause(true);
   const [ox,oz]=[x+FINDS[0].x,z+FINDS[0].z];
   close.current=openVisit({city,kind:i,title:titles[city][i],towers:i?[]:layout.buildings.map(b=>({x:b.x-ox,z:b.z-oz,w:b.width,d:b.depth,h:b.height})),back:()=>{
     close.current?.();close.current=null;pause(false);setInside(false);onExplore(false);
   }});
 }
 useEffect(()=>()=>{if(!close.current)return;close.current();close.current=null;pause(false)},[pause]);
 if(inside)return null;
 return <group position={[x,0,z]}>
   {!hidden&&<Html fullscreen calculatePosition={(_object,_camera,size)=>[size.width/2,size.height/2]} onOcclude={()=>{}} style={{pointerEvents:"none"}} zIndexRange={[46,45]}><div className="pointer-events-none absolute right-4 top-16"><button className="pp-btn small pointer-events-auto" onClick={()=>setGuide(v=>!v)}>Park guide</button>{guide&&<section className="pp park-guide"><p>Three places to visit. Your car waits where it is.</p>{titles[city].map((title,i)=><button key={title} className="pp-btn small" onClick={()=>visit(i)}>{title}</button>)}<small>{count} of 3 found</small></section>}</div></Html>}
   {FINDS.map((f,i)=>{
    const near=pose&&Math.hypot(pose.x-x-f.x,pose.z-z-f.z)<150;
    return near&&<group key={i} position={[f.x,0,f.z]}>
      <Html center calculatePosition={tagSpot} position={[0,f.tag,0]} zIndexRange={[5,0]}>
        <button className="floor-tag" onClick={()=>discover(i)}>{titles[city][i]}{weekly===i?" (this week’s find)":""}</button>
      </Html>
      {opened===i&&<Html center calculatePosition={cardSpot} position={[0,f.tag+3,0]} zIndexRange={[9,3]}>
        <article className="pp landmark"><h3>{titles[city][i]}</h3><p>{about[i]}</p><small>{count} of 3 places found in this park</small><div className="landmark-ways"><button className="pp-btn go" onClick={()=>visit(i)}>{enter[i]}</button><button className="pp-btn small" onClick={()=>setOpened(null)}>Close</button></div></article>
      </Html>}
    </group>;
   })}
 </group>;
}
