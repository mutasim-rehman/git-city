"use client";

import {useFrame,useThree} from "@react-three/fiber";
import {Html,Line} from "@react-three/drei";
import {useEffect,useMemo,useState} from "react";
import * as T from "three";
import type {PositionedBuilding} from "@/lib/types";
import type {Project} from "@/lib/district/district";
import {hash} from "@/lib/district/architecture";
import {frontAt,levelY,storeyAt,STOREY} from "@/lib/city/massing";
import {outside,residenceAt,roofOf} from "@/lib/city/genesis/homes";
import {ground} from "@/game/airspace";
import type {InkStreetManifest} from "./ink/Sites";
import {resolveInkFront,resolveInkPeerAnchorY} from "./ink/Front";

/** The floor you picked and the lines to people who work on the same things, and the ledge under every other floor. */
const CHOSEN="#c23c2c",BRASS="#d9a441";
/** One project on the wall: a window frame with lamplight behind it. */
function Frame({w,h,pick}:{w:number;h:number;pick:()=>void}){
  const [over,hover]=useState(false),t=.13;
  return <group onClick={e=>{e.stopPropagation();pick()}} onPointerOver={()=>hover(true)} onPointerOut={()=>hover(false)}>
    <mesh><planeGeometry args={[w,h]}/><meshBasicMaterial color="#ffc861" transparent opacity={over?.62:.34} depthWrite={false}/></mesh>
    {([[0,h/2,w+t,t],[0,-h/2,w+t,t],[-w/2,0,t,h],[w/2,0,t,h]] as const).map(([x,y,a,b],i)=><mesh key={i} position={[x,y,.06]}><boxGeometry args={[a,b,.16]}/><meshStandardMaterial color={over?CHOSEN:"#f1e2c4"}/></mesh>)}
  </group>;
}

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

export function WorkspaceCamera({building,level,inkManifest=null}:{building:PositionedBuilding;level:number|null;inkManifest?:InkStreetManifest|null}){
  const camera=useThree(s=>s.camera),wide=useThree(s=>s.size.width>900);
  const points=useMemo(()=>{
    // The list covers the right of a wide screen, so the building stands in the part that is left free.
    const aside=wide?.2:0;
    const inkFront=resolveInkFront(inkManifest,building);
    if(inkFront){
      return inkFront.cameraPose(level,null,0);
    }
    const home=residenceAt(building);
    if(home){
      // Stand on the street side, a little to the driveway's side, high enough to see over the wall and the road behind.
      const deep=building.depth/2,far=deep*1.35+building.height*1.1+10,[x,z]=outside(home,Math.sign(home.gate||1)*deep*.55,far);
      const eye=new T.Vector3(x,Math.max(home.y+building.height*.62+6,ground(x,z)+5),z);
      const [u,v]=outside(home,0,deep*.12);
      return {eye,target:new T.Vector3(u,home.y+building.height*.36,v)};
    }
    const {front,face}=frontAt(building,level??1);
    const z=building.z+face*front,y=level===null?Math.min(building.height*.58,22):levelY(building.floors??1,level);
    const distance=level===null?Math.max(20,building.height*1.05):Math.min(23,building.width*.61);
    return {eye:new T.Vector3(building.x+face*distance*(.16+aside),y+distance*.12,z+face*distance),
      target:new T.Vector3(building.x+face*distance*aside,y,z)};
  },[building,level,inkManifest,wide]);
  useFrame((_,dt)=>{
    if(camera.position.distanceToSquared(points.eye)>80**2)camera.position.copy(points.eye);
    else camera.position.lerp(points.eye,1-Math.exp(-dt*13));
    camera.lookAt(points.target);
  });
  return null;
}

export function FacadeWorkspaces({building,level,projects,onFloor,onProject,peers,inkManifest=null}:{
  building:PositionedBuilding;level:number|null;projects:Project[];
  onFloor:(level:number)=>void;onProject:(project:number)=>void;peers:PositionedBuilding[];
  inkManifest?:InkStreetManifest|null;
}){

  // A home on the hill has no floors to pick from. Its rooms are inside.
  const levels=building.home?[]:building.workspaces?.flatMap(w=>Array.from({length:w.end-w.start+1},(_,i)=>({level:w.start+i,user:w.person.username})))??[];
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
              <meshStandardMaterial color={isBandActive?CHOSEN:BRASS}/>
            </mesh>
            <Html position={[-inkFront.span*.36,0,.55]} center zIndexRange={[10,0]}>
              <button
                className="floor-tag"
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
                <Frame w={inkFront.span/windowsPerRow*.86} h={2.2} pick={()=>onProject(i)}/>
                <Html center zIndexRange={[12,1]} position={[0,0,.23]}>
                  <button aria-label={`Walk into ${p.name}`} title={p.name} onClick={()=>onProject(i)} className="floor-tag room">{i+1}</button>
                </Html>
              </group>;
            })}
          </group>;
        })}
      </group>
      {peers.map(p=>{
        const peerY=resolveInkPeerAnchorY(inkManifest,p);
        return <Line key={p.id} color={CHOSEN} lineWidth={3} dashed dashSize={7} gapSize={5} points={[[building.x,srcAnchorY,building.z],[(building.x+p.x)/2,Math.max(peerY,srcAnchorY)+28,(building.z+p.z)/2],[p.x,peerY,p.z]]}/>;
      })}
    </>;
  }

  return <>
   <group position={[building.x,0,building.z]}>
    {levels.filter(f=>level===null||Math.abs(f.level-level)<3).map(f=>{
      const {front,span,x:shift,face}=frontAt(building,f.level);
      // Two people can share a drawn storey in a tall tower: their tags sit side by side.
      const y=levelY(building.floors??1,f.level),twin=f.level>1&&storeyAt(building.floors??1,f.level-1)===storeyAt(building.floors??1,f.level);
      return <group key={f.level} position={[shift*face,y,face*front]} rotation-y={face>0?0:Math.PI}>
        <mesh position={[0,-STOREY*.46,.35]}><boxGeometry args={[span,.16,.5]}/><meshStandardMaterial color={level===f.level?CHOSEN:BRASS}/></mesh>
        {/* The number stands on the ledge at the left end, clear of the project names. */}
        <Html position={[-span*(twin?.36:.47),-STOREY*.46,1.1]} center zIndexRange={[10,0]}>
          <button className="floor-tag" aria-pressed={level===f.level} onClick={()=>onFloor(f.level)} title={`@${f.user}`}>F{f.level}</button>
        </Html>
        {f.level===level&&cells.map((p,i)=>{
          const x=span*((i%windowsPerRow+.5)/windowsPerRow-.5),depth=.23,cellY=i<6?.45:-.75;
          return <group key={p.name} position={[x,cellY,depth]}>
            <Frame w={span/windowsPerRow*.86} h={cells.length>6?1.1:2.2} pick={()=>onProject(i)}/>
            <Html center zIndexRange={[12,1]} position={[0,0,.23]}>
              <button aria-label={`Walk into ${p.name}`} title={p.name} onClick={()=>onProject(i)} className="floor-tag room">{cells.length<5?p.name.replace(/[-_]+/g," ").trim().slice(0,22):i+1}</button>
            </Html>
          </group>
        })}
      </group>;
    })}
   </group>
   {peers.map(p=><Line key={p.id} color={CHOSEN} lineWidth={3} dashed dashSize={7} gapSize={5} points={[[building.x,roofOf(building),building.z],[(building.x+p.x)/2,Math.max(roofOf(p),roofOf(building))+35,(building.z+p.z)/2],[p.x,roofOf(p),p.z]]}/>)}
  </>;
}

