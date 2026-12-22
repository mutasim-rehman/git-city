"use client";

import {useFrame,useThree} from "@react-three/fiber";
import {Html,Line} from "@react-three/drei";
import {useEffect,useMemo,useState} from "react";
import * as T from "three";
import type {PositionedBuilding} from "@/lib/types";
import type {Project} from "@/lib/district/district";
import {hash} from "@/lib/district/architecture";
import type {InkStreetManifest} from "./ink/Sites";
import {resolveInkFront,resolveInkPeerAnchorY} from "./ink/Front";

type LinkEvidence=[peer:string,project:string,peerProject:string,topics:string[],terms:string[]];
type ProjectSheet={projects:Project[];links:LinkEvidence[]};
const shards=new Map<string,Promise<Record<string,ProjectSheet>>>();
const empty:ProjectSheet={projects:[],links:[]};
export function useWorkspace(city:string,developer:string|undefined){
  const uid=developer?.toLowerCase();
  const [result,setResult]=useState<{key:string;value:ProjectSheet;error?:boolean}>();
  useEffect(()=>{
    if(!uid)return;
    const url=`/world/${city}/projects-${hash(uid)%32}.json`;
    let response=shards.get(url);
    if(!response){
      if(shards.size>=12)shards.delete(shards.keys().next().value!);
      response=fetch(url).then(async r=>{
        if(!r.ok)throw Error("Project file unavailable");
        return r.json();
      });
      shards.set(url,response);
    }
    let active=true;
    response.then(people=>{if(active)setResult({key:city+uid,value:people[uid]??empty})},()=>{
      shards.delete(url);
      if(active)setResult({key:city+uid,value:empty,error:true});
    });
    return ()=>{active=false};
  },[city,uid]);
  return uid&&result?.key===city+uid?result:null;
}

// Match the setback planes of the shells in Fabric.
function facadeAt(b:PositionedBuilding,level:number){
  const k=b.architecture;
  let width=.83,depth=b.depth*.425;
  if(k==='deco'||k==='gothic'){
    if(level>Math.floor(b.floors*.8)){depth=b.depth*.295;width=.42;}
    else if(level>Math.floor(b.floors*.36)){depth=b.depth*.37;width=.6;}
  } else if(k==='prism'){
    width=.49;
    const cut=Math.floor(b.floors*.43);
    depth=b.depth*(level<=cut?.42-.015*(level-.5)/cut:.405-.025*(level-.5-cut)/(b.floors-cut));
  } else if(k==='row')depth=b.depth*.42+1.5;
  else if(k==='slab') depth=b.depth*.39;
  return {front:depth+.03,span:b.width*width};
}

export function WorkspaceCamera({building,level,project=null,projectCount=0,inkManifest=null}:{building:PositionedBuilding;level:number|null;project?:number|null;projectCount?:number;inkManifest?:InkStreetManifest|null}){
  const {camera}=useThree();
  const points=useMemo(()=>{
    const inkFront=resolveInkFront(inkManifest,building);
    if(inkFront){
      return inkFront.cameraPose(level,project,projectCount);
    }
    const {front,span}=facadeAt(building,level??1);
    const z=building.z+front,y=level===null?Math.min(building.height*.58,22):5+(level-.5)*3.5;
    if(project!==null&&level!==null){
      const columns=Math.max(1,Math.min(projectCount,6));
      const x=building.x+span*((project%columns+.5)/columns-.5);
      return {eye:new T.Vector3(x+2,y+2.8,z+12),target:new T.Vector3(x+1.8,y+.3,z+2)};
    }
    const distance=level===null?Math.max(20,building.height*1.05):Math.min(23,building.width*.61);
    return {eye:new T.Vector3(building.x+distance*.16,y+distance*.12,z+distance),
      target:new T.Vector3(building.x+building.width*.05,y,z)};
  },[building,level,project,projectCount,inkManifest]);
  useFrame((_,dt)=>{
    if(camera.position.distanceToSquared(points.eye)>80**2)camera.position.copy(points.eye);
    else camera.position.lerp(points.eye,1-Math.exp(-dt*13));
    camera.lookAt(points.target);
  });
  return null;
}

export function FacadeWorkspaces({building,level,projects,selected,onFloor,onProject,peers,inkManifest=null}:{
  building:PositionedBuilding;level:number|null;projects:Project[];selected:number|null;
  onFloor:(level:number)=>void;onProject:(project:number)=>void;peers:PositionedBuilding[];
  inkManifest?:InkStreetManifest|null;
}){

  const levels=building.workspaces?.flatMap(w=>Array.from({length:w.end-w.start+1},(_,i)=>({level:w.start+i,user:w.person.username})))??[];
  const cells=projects.slice(0,12);
  const windowsPerRow=Math.min(cells.length,6);
  const inkFront=resolveInkFront(inkManifest,building);

  if(inkFront){
    const activeBand=level!==null?inkFront.levelToBand(level):null;
    const srcAnchorY=resolveInkPeerAnchorY(inkManifest,building);
    return <>
      <group position={[building.x,0,building.z]} rotation-y={inkFront.rotY}>
        {/* One plaque per physical band showing logical floor ranges (no stacked overlapping plaques!) */}
        {inkFront.site.bands.map(band=>{
          const isBandActive=activeBand?.band===band.band;
          const targetFloor=isBandActive&&level!==null?level:band.minFloor;
          const label=band.minFloor===band.maxFloor?`F${band.minFloor}`:`F${band.minFloor}–${band.maxFloor}`;
          return <group key={band.band} position={[0,band.centerY,inkFront.outwardFrontDist]}>
            <mesh position={[0,-1.45,.12]}>
              <boxGeometry args={[inkFront.span,.14,.22]}/>
              <meshStandardMaterial color={isBandActive?"#e9ac58":"#787d6d"}/>
            </mesh>
            <Html position={[-inkFront.span*.36,0,.55]} center zIndexRange={[10,0]}>
              <button
                className="whitespace-nowrap rounded border border-amber-300/70 bg-slate-950/95 px-2 py-1 text-xs text-amber-100"
                aria-pressed={isBandActive}
                onClick={()=>onFloor(targetFloor)}
                title={`Band ${band.band+1} · Logical floors ${label}`}
              >
                {isBandActive&&level!==null?`F${level} (${label})`:label}
              </button>
            </Html>
            {/* Project ONLY the selected logical suite onto one dedicated outward-facing plane */}
            {isBandActive&&level!==null&&cells.map((p,i)=>{
              const x=inkFront.span*((i%windowsPerRow+.5)/windowsPerRow-.5),depth=.23,cellY=i<6?.45:-.75;
              return <group key={p.name} position={[x,cellY,depth]}>
                <mesh onClick={e=>{e.stopPropagation();onProject(i)}}>
                  <boxGeometry args={[inkFront.span/windowsPerRow*.83,1,.35]}/>
                  <meshStandardMaterial color={selected===i?"#fbd69b":"#c99b60"} emissive="#f4b462" emissiveIntensity={selected===i?.8:.25}/>
                </mesh>
                <Html center zIndexRange={[12,1]} position={[0,0,.23]}>
                  <button aria-label={`Open ${p.name} window`} title={p.name} onClick={()=>onProject(i)} className="rounded border border-amber-200 bg-slate-900 px-1.5 text-xs text-amber-100">{i+1}</button>
                </Html>
                {selected===i&&<RepositoryRoom project={p}/>}
              </group>;
            })}
          </group>;
        })}
      </group>
      {peers.map(p=>{
        const peerY=resolveInkPeerAnchorY(inkManifest,p);
        return <Line key={p.id} color="#ffe0a0" lineWidth={2} dashed dashSize={7} gapSize={5} points={[[building.x,srcAnchorY,building.z],[(building.x+p.x)/2,Math.max(peerY,srcAnchorY)+28,(building.z+p.z)/2],[p.x,peerY,p.z]]}/>;
      })}
    </>;
  }

  return <>
   <group position={[building.x,0,building.z]}>
    {levels.filter(f=>level===null||Math.abs(f.level-level)<3).map(f=>{
      const {front,span}=facadeAt(building,f.level);
      const y=5+(f.level-.5)*3.5;
      return <group key={f.level} position={[0,y,front]}>
        <mesh position={[0,-1.45,.15]}><boxGeometry args={[span,.14,.24]}/><meshStandardMaterial color={level===f.level?"#e9ac58":"#787d6d"}/></mesh>
        <Html position={[-span*.34,0,.65]} center zIndexRange={[10,0]}>
          <button className="whitespace-nowrap rounded border border-amber-300/60 bg-slate-950/95 px-2 py-1 text-xs text-amber-100" aria-pressed={level===f.level} onClick={()=>onFloor(f.level)} title={`@${f.user}`}>F{f.level}</button>
        </Html>
        {f.level===level&&cells.map((p,i)=>{
          const x=span*((i%windowsPerRow+.5)/windowsPerRow-.5),depth=.23,cellY=i<6?.45:-.75;
          return <group key={p.name} position={[x,cellY,depth]}>
            <mesh onClick={e=>{e.stopPropagation();onProject(i)}}>
              <boxGeometry args={[span/windowsPerRow*.83,1,.35]}/>
              <meshStandardMaterial color={selected===i?"#fbd69b":"#c99b60"} emissive="#f4b462" emissiveIntensity={selected===i?.8:.25}/>
            </mesh>
            <Html center zIndexRange={[12,1]} position={[0,0,.23]}>
              <button aria-label={`Open ${p.name} window`} title={p.name} onClick={()=>onProject(i)} className="rounded border border-amber-200 bg-slate-900 px-1.5 text-xs text-amber-100">{i+1}</button>
            </Html>
            {selected===i&&<RepositoryRoom project={p}/>}
          </group>
        })}
      </group>;
    })}
   </group>
   {peers.map(p=><Line key={p.id} color="#ffe0a0" lineWidth={2} dashed dashSize={7} gapSize={5} points={[[building.x,building.height,building.z],[(building.x+p.x)/2,Math.max(p.height,building.height)+35,(building.z+p.z)/2],[p.x,p.height,p.z]]}/>)}
  </>;
}

/** Only the selected repository gets an illustrative, facade-attached cutaway. */
function RepositoryRoom({project}:{project:Project}){
  const technical=(project.topics??[]).join(" ")+" "+project.name;
  const lab=/machine|robot|ai|data|learn/.test(technical);
  const accent=lab?"#78b8aa":"#cc925f";
  const box=(key:string,p:[number,number,number],s:[number,number,number],color:string)=><mesh key={key} position={p} castShadow><boxGeometry args={s}/><meshStandardMaterial color={color} roughness={.7}/></mesh>;
  return <group position={[0,-1.25,.55]}>
    {box("floor",[0,0,1.7],[5.2,.18,3.8],"#b59976")}
    {box("back",[0,1.5,-.2],[5.2,3,.14],"#223440")}
    {box("side",[-2.56,1.5,1.7],[.14,3,3.8],"#657781")}
    {box("rug",[.1,.11,2.1],[3.4,.03,2.2],lab?"#3c6668":"#9b6655")}
    {box("desk",[.4,1.12,.7],[3,.14,1.2],"#d6b27b")}
    {[-.8,1.6].map((x,i)=>box("leg"+i,[x,.55,.7],[.12,1.1,.8],"#313b41"))}
    {box("chair",[.5,.68,1.9],[.75,.16,.75],"#3f505e")}
    {box("chair-back",[.5,1.08,2.23],[.75,.85,.13],"#3f505e")}
    {box("monitor",[.4,1.65,.36],[1.7,.94,.13],"#141e2b")}
    <mesh position={[.4,1.65,.44]}><planeGeometry args={[1.5,.76]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={.8}/></mesh>
    {[0,1,2,3].map(i=>box("code"+i,[.25,1.85-i*.13,.46],[1.03-i*.17,.035,.025],"#d5eecc"))}
    {box("shelf",[-1.95,1.38,.35],[.8,2.5,.65],"#8d7154")}
    {[0,1,2].map(i=>box("shelf-slot"+i,[-1.95,.7+i*.68,.7],[.64,.5,.1],["#536b7a","#94a37c","#b7745a"][i]))}
    {box("pot",[2.05,.45,2.7],[.5,.7,.5],"#a96d4c")}
    <mesh position={[2.05,1.1,2.7]}><sphereGeometry args={[.49,8,6]}/><meshStandardMaterial color="#5c855c"/></mesh>
    <pointLight position={[0,2.5,2]} intensity={13} distance={7} color="#ffe0ad"/>
    <Html position={[0,3.3,1]} center zIndexRange={[14,2]}><div className="w-56 rounded bg-slate-950/95 px-3 py-2 text-center text-xs text-amber-100"><strong>{project.name}</strong><div className="mt-1 text-[10px] text-slate-300">Illustrative {lab?"research lab":"project studio"} · {project.language??"Language unavailable"}</div></div></Html>
  </group>;
}
