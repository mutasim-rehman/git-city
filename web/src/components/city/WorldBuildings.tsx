"use client";
import {useEffect,useMemo,useRef,useState,useLayoutEffect} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import type {PositionedBuilding} from "@/lib/types";
import type {Space} from "@/game/airspace";
import {FabricCity} from "./Fabric";
import {HighStreet,lettering} from "./HighStreet";
import {cell,shops,shell,prepare,buffers,type Block} from "./blocks";
import {painterlyCompile} from "./painterly";
import type {InkStreetManifest} from "./ink/Sites";

type Point={x:number;z:number};
type Pose=Point & {speed?:number;yaw?:number;vx?:number;vz?:number};
type Tile=Point & {key:string;lots:PositionedBuilding[];distance:number;priority:number};
const stores=shops().map(shell);
function ShopShells(){
  const ref=useRef<T.InstancedMesh>(null);
  useLayoutEffect(()=>{
    const mesh=ref.current!,matrix=new T.Matrix4(),color=new T.Color();
    stores.forEach((b,i)=>{
      mesh.setMatrixAt(i,matrix.makeScale(5.97,b.h,18.97).setPosition(b.x,b.h/2,b.z));
      mesh.setColorAt(i,color.set(b.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();
  },[]);
  return <instancedMesh castShadow receiveShadow ref={ref} args={[undefined,undefined,stores.length]}>
    <boxGeometry/><meshStandardMaterial roughness={0.88} metalness={0.02} onBeforeCompile={(shader)=>painterlyCompile(shader,0.2,0.16)} customProgramCacheKey={()=>"shop-paint"} />
  </instancedMesh>
}
function manifest(buildings:PositionedBuilding[]){
  const tiles=new Map<string,Tile>();
  function at(p:Point){
    const key=cell(p.x,p.z);
    if(!tiles.has(key))tiles.set(key,{key,x:Math.floor(p.x/144)*144+72,z:Math.floor(p.z/144)*144+72,lots:[],distance:Infinity,priority:Infinity});
    return tiles.get(key)!;
  }
  buildings.forEach(b=>at(b).lots.push(b));
  shops().forEach(at);
  return [...tiles.values()];
}
function bytes(b:Block){return buffers(b).reduce((n,a)=>n+a.byteLength,0)}
type Props={city:import("@/lib/types").CityId;buildings:PositionedBuilding[];night:boolean;powered:number;space:Space;
  detailAt:Pose|null;air:boolean;route:Point[];target:Point|null;
  inkManifest?:InkStreetManifest|null;
  progress?:(percent:number)=>void;arrive:()=>void};
export default function WorldBuildings({city,buildings,night,powered,space,detailAt,air,route,target,inkManifest=null,progress,arrive}:Props){
  const tiles=useMemo(()=>manifest(buildings),[buildings]);
  const atlas=useMemo(()=>lettering(city),[city]);
  const ownerRevision=inkManifest?inkManifest.digest:"stock";
  const skipIdsArray=useMemo(()=>(inkManifest?[...inkManifest.ownedIds]:[]),[inkManifest]);
  const expectedRef=useRef({city,night,revision:ownerRevision,reqId:0});
  useLayoutEffect(()=>{
    expectedRef.current.city=city;
    expectedRef.current.night=night;
    expectedRef.current.revision=ownerRevision;
  },[city,night,ownerRevision]);
  const [visible,show]=useState<Block[]>([]);
  const stream=useMemo(()=>({
    cache:new Map<string,Block>(),worker:null as Worker|null,busy:false,ms:0,bytes:0,
    integrate:0,start:0,stable:0,percent:-1,frame:16,upload:0,jobs:0,nextScan:0,busyMs:0,since:performance.now()
  }),[tiles]);
  const hud=useRef<HTMLPreElement|null>(null);
  useLayoutEffect(()=>{
    const clean=stores.map(({x,z,h})=>space.add(x,z,3,9.5,h,"building","shop "+x+","+z));
    return ()=>clean.forEach(f=>f());
  },[space]);
  useLayoutEffect(()=>{
    if(stream.start){stream.integrate=performance.now()-stream.start;stream.start=0}
  },[visible,stream]);
  useEffect(()=>{
    const s=stream;
    try{
      const worker=new Worker(new URL("./blocks.worker.ts",import.meta.url));
      s.worker=worker;
      worker.onmessage=({data:b}:{data:Block})=>{
        s.busy=false;
        // Reject stale worker replies before cache insertion (06-PERFORMANCE-ARCHITECTURE & INK-11)
        const exp=expectedRef.current;
        if(b.city!==exp.city||b.revision!==exp.revision||b.night!==exp.night)return;
        s.cache.set(b.key,b);s.ms=b.ms;s.busyMs+=b.ms;s.jobs++;
      };
      worker.onerror=()=>{worker.terminate();s.worker=null;s.busy=false};
    }catch{s.worker=null}
    return ()=>{s.worker?.terminate();s.busy=false;s.cache.clear();atlas.dispose()};
  },[stream,atlas]);
  useEffect(()=>{
    if(process.env.NODE_ENV!=="development")return;
    const panel=document.createElement("pre");
    panel.style.cssText="position:fixed;top:74px;right:16px;background:#061824ed;color:#aeffe5;z-index:9999;padding:14px;font:12px/1.6 monospace;pointer-events:none";
    function toggle(e:KeyboardEvent){
      if(e.code!=="F7"||e.repeat)return;
      e.preventDefault();
      if(panel.isConnected){panel.remove();hud.current=null}
      else{document.body.append(panel);hud.current=panel}
    }
    window.addEventListener("keydown",toggle);
    return ()=>{window.removeEventListener("keydown",toggle);panel.remove();hud.current=null};
  },[]);
  useFrame(({camera,gl},dt)=>{
    const s=stream;
    if(process.env.NODE_ENV==="development"){
      if(hud.current)gl.info.autoReset=false;
      else if(!gl.info.autoReset)gl.info.autoReset=true;
    }
    s.frame=.92*s.frame+.08*Math.min(100,dt*1000);
    // Once settled, scan at 12 Hz. Even at 60 m/s this spends only five
    // metres of the preload margin. Never delay an explicit travel request.
    const now=performance.now();
    if(!target&&!hud.current&&now<s.nextScan)return;
    const p:Pose=detailAt??{x:0,z:-200};
    const speed=p.speed??0,yaw=p.yaw??0;
    const lead=Math.min(9,(air?6:4)+s.ms*.01);
    const x=p.x+(p.vx??-Math.sin(yaw)*speed)*lead,z=p.z+(p.vz??-Math.cos(yaw)*speed)*lead;
    const view=camera.getWorldDirection(new T.Vector3());
    const active=new Map(visible.map(b=>[b.key,b]));
    const range=(t:Tile,a:Point)=>Math.hypot(Math.max(0,Math.abs(t.x-a.x)-72),Math.max(0,Math.abs(t.z-a.z)-72));
    const focus=target??p;
    const wanted:Tile[]=[];
    let total=0,done=0,local=0;
    for(const t of tiles){
      const d=t.distance=range(t,p),goal=target?range(t,focus):d;
      if(d<100)local++;
      const ahead=range(t,{x,z});
      const gps=d<700&&route.some(r=>range(t,r)<90);
      const look=range(t,{x:p.x+view.x*165,z:p.z+view.z*165});
      t.priority=Math.min(d,ahead+35,look+85,gps?170:Infinity,target?goal-400:Infinity);
      if(goal<180){total++;const cur=active.get(t.key);if(cur&&cur.revision===ownerRevision&&cur.night===night)done++}
      if(d<285||goal<245||ahead<(air?310:230)||look<180||gps)wanted.push(t);
    }
    wanted.sort((a,b)=>a.priority-b.priority);
    const pending=wanted.filter(t=>{
      const c=s.cache.get(t.key);
      return !c||c.night!==night||c.revision!==ownerRevision;
    });
    const job=pending[0];
    if(job&&!s.busy){
      const reqId=++expectedRef.current.reqId;
      if(s.worker){
        s.busy=true;
        s.worker.postMessage({
          key:job.key,
          lots:job.lots,
          night,
          city,
          skipBuildingIds:skipIdsArray,
          revision:ownerRevision,
          requestId:reqId,
        });
      } else {
        s.cache.set(
          job.key,
          prepare(job.lots,job.key,night,city,{
            skipBuildingIds:skipIdsArray,
            revision:ownerRevision,
            requestId:reqId,
          }),
        );
      }
    }
    const load=wanted.find(t=>{
      const b=s.cache.get(t.key);
      return (t.distance<205||range(t,focus)<190||range(t,{x,z})<155)&&b&&b.night===night&&b.revision===ownerRevision&&active.get(t.key)!==b;
    });
    if(!target&&!load&&!pending.length&&s.stable>=4)s.nextScan=now+80;
    const keep=new Set(wanted.map(t=>t.key));
    for(const t of tiles)if(t.distance<380)keep.add(t.key);
    const retained=new Set(tiles.filter(t=>t.distance<265||range(t,focus)<220||range(t,{x,z})<195).map(t=>t.key));
    const drop=visible.find(b=>!retained.has(b.key));
    s.upload=0;
    if(!s.start&&(load||drop)&&(s.frame<20&&dt<.025||target||done<total||gl.info.render.frame%3===0)){
      if(drop)active.delete(drop.key);
      if(load){
        const b=s.cache.get(load.key)!;
        active.set(load.key,b);s.upload=bytes(b);
      }
      s.start=performance.now();
      show([...active.values()]);
    }
    const limit=((navigator as Navigator & {deviceMemory?:number}).deviceMemory??8)<6?24:56;
    s.bytes=0;
    for(const b of s.cache.values())s.bytes+=bytes(b);
    for(const [key,b] of s.cache){
      if(s.bytes<=limit*1048576)break;
      if(!keep.has(key)){s.cache.delete(key);s.bytes-=bytes(b)}
    }
    s.stable=done===total?s.stable+1:0;
    const percent=s.stable>=4?100:Math.min(99,Math.floor(100*done/Math.max(1,total)));
    if(percent!==s.percent){s.percent=percent;progress?.(percent)}
    if(target&&s.stable>=4)arrive();
    if(hud.current){
      const danger=tiles.some(t=>t.distance<90&&!active.has(t.key));
      hud.current.style.color=danger?"#ff9272":"#aeffe5";
      hud.current.textContent=[
        "F7   WORLD    "+(danger?"DETAIL LATE":"COLLIDERS READY"),
        "Near "+local+"   L0 "+visible.length+"   shells "+tiles.length,
        "Cached "+s.cache.size+"   pending "+pending.length,
        "Next "+(job?.key??"—")+"   priority "+(job?.priority.toFixed(0)??"—"),
        "Worker "+(s.worker?(100*s.busyMs/(performance.now()-s.since)).toFixed(1)+"%":"fallback")+"   last "+s.ms.toFixed(1)+" ms",
        "React commit latency "+s.integrate.toFixed(1)+" ms",
        "Upload queued "+(s.upload/1024).toFixed(0)+" KiB",
        "Arrays "+(s.bytes/1048576).toFixed(1)+" MiB   GPU geometries "+gl.info.memory.geometries,
        "Frame "+s.frame.toFixed(1)+" ms   calls "+gl.info.render.calls,
        "Lookahead "+Math.round(x)+", "+Math.round(z)
      ].join("\n");
      gl.info.reset();
    }
  });
  return <>
    <FabricCity buildings={buildings} powered={powered} skipBuildingIds={inkManifest?.ownedIds}/>
    <ShopShells/>
    {visible.map(block=><HighStreet key={block.key+Number(block.night)+block.revision} block={block} atlas={atlas}/>)}
  </>;
}
