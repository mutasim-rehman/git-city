"use client";
import dynamic from "next/dynamic";
import {useEffect, useRef, useState} from "react";
import type {CityId} from "@/lib/types";
import type {CityLayoutResult} from "@/lib/city/layout";
import {CAR_VARIANTS,DEFAULT_CAR_VARIANT,type CarVariant} from "@/game/content/cars";
import "../components/city/road.css";
import "../components/city/post.css";
import "../components/city/relay.css";
import "../components/city/skyline.css";
import "./northstar.css";

const Garage=dynamic(()=>import("@/components/CarShowroom").then(m=>m.CarShowroom),{ssr:false,loading:()=> <div className="ns-copy"><small>Preparing the workshop…</small></div>});
const World=dynamic(()=>import("@/components/CityCanvas").then(m=>m.CityCanvas),{ssr:false});
const cities:CityId[]=["islamabad","lahore","karachi"];
type Phase="title"|"license"|"garage"|"departure"|"play";
const storage="northstar.garage.v1";
export default function Home(){
 const [phase,set]=useState<Phase>("title"),[name,identify]=useState(""),[returning,remember]=useState(false);
 const [city,select]=useState<CityId>("islamabad"),[car,choose]=useState(DEFAULT_CAR_VARIANT);
 const [data,receive]=useState<{city:CityId;layout:CityLayoutResult}|null>(null);
 const [status,report]=useState("Opening the city archive"),[error,fail]=useState(""),[stream,measure]=useState(0);
 const [slow,delay]=useState(false),[music,sound]=useState(false),[free,roam]=useState(false);
 const [destination,address]=useState<string|null>(null),[legacy,old]=useState(false);
 const audio=useRef<HTMLAudioElement>(null);
 const prepare=phase!=="title";
 const layout=data?.city===city?data.layout:null;
 useEffect(()=>{
   const q=new URLSearchParams(location.search);
   old(q.get("version")==="2"); address(q.get("destination"));roam(q.has("sandbox"));
   try{
     const v=JSON.parse(localStorage.getItem(storage)||"{}");
     if(cities.includes(v.city)&&!q.has("destination"))select(v.city);
     if(CAR_VARIANTS.includes(v.car))choose(v.car);
     if(typeof v.name==="string"&&v.name.trim()){identify(v.name.slice(0,24));remember(CAR_VARIANTS.includes(v.car))}
   }catch{}
   if(q.has("garage")||q.has("destination")||q.get("version")==="2")set("license");
 },[]);
 function musicOn(on:boolean){
   sound(on);
   if(!audio.current)return;
   audio.current.volume=.32;
   if(on)void audio.current.play().catch(()=>sound(false));else audio.current.pause();
 }
 useEffect(()=>{
   if(phase!=="play")return;
   const a=audio.current!;
   const id=setInterval(()=>{a.volume=Math.max(0,a.volume-.016);if(!a.volume){a.pause();clearInterval(id)}},70);
   return ()=>clearInterval(id);
 },[phase]);
 useEffect(()=>{
   if(!prepare)return;
   let stale=false,worker:Worker|undefined;
   fail("");measure(0);receive(null);report("Reading the city roster");
   void import("@/components/CarShowroom").catch(()=>{if(!stale)fail("The garage could not open.")});
   async function build(){
    const {loadWorld}=await import("@/lib/district/world");
    const lots=await loadWorld(city,legacy);
    if(stale)return;
    report("Laying out streets and addresses");
    const result=await new Promise<CityLayoutResult>((resolve,reject)=>{
      function fallback(){
        worker?.terminate();
        void import("@/lib/city/layout").then(m=>m.computeCityLayout(lots)).then(resolve,reject);
      }
      try{
        worker=new Worker(new URL("../lib/city/layout.worker.ts",import.meta.url));
        worker.onmessage=({data})=>{worker?.terminate();resolve(data)};
        worker.onerror=fallback;
        worker.postMessage(lots);
      }catch{fallback()}
    });
    if(stale)return;
    if(!result.buildings.length)throw Error("Empty roster");
    receive({city,layout:result});report("Preparing terrain and vehicle physics");
    void import("@/components/CityCanvas").catch(()=>{if(!stale)fail("The world module could not load.")});
   }
   void build().catch(()=>{if(!stale)fail("Could not prepare "+city+". Check your connection and retry.")});
   return ()=>{stale=true;worker?.terminate()};
 },[prepare,city,legacy]);
 useEffect(()=>{
   if(phase!=="departure"&&phase!=="garage")return;
   const id=setTimeout(()=>delay(true),24000);
   function lost(e:Event){e.preventDefault();fail("Graphics connection lost. Reload to reconnect.")}
   document.addEventListener("webglcontextlost",lost,true);
   return ()=>{clearTimeout(id);delay(false);document.removeEventListener("webglcontextlost",lost,true)};
 },[phase]);
 function enter(id:CarVariant){
   if(!name.trim()||error)return;
   choose(id);
   try{localStorage.setItem(storage,JSON.stringify({car:id,city,name:name.trim(),biome:"alpine"}))}catch{}
   const q=new URLSearchParams(location.search);
   q.delete("garage"); if(free)q.set("sandbox","1");else q.delete("sandbox");
   history.replaceState(null,"",location.pathname+(q.size?"?"+q:""));
   set("departure");
 }
 return <main className="ns">
 <audio ref={audio} src="/audios/afterhours.mp3" preload="none" loop/>
 {(phase==="departure"||phase==="play")&&layout&&<div className="ns-world">
   <World city={city} buildings={layout.buildings} layoutResult={layout} playerName={name.trim()} carVariant={car}
     startInStreetMode fullHeight initialBiome="alpine" destinationUsername={city==="islamabad"?destination:null}
     cityActive={phase==="play"} onStream={measure} onPrepared={phase==="departure"?()=>set("play"):undefined}/>
 </div>}
 {phase!=="play"&&<div className={"ns-front "+phase}>
  <div className="ns-art"/><div className="ns-shade"/>
  {phase==="garage"&&<><Garage initialCar={car} driver={name} cityLabel={city} onStart={enter} back={()=>set("license")}/></>}
  {(phase==="title"||phase==="license")&&<>
    <div className="ns-mast"><b>✦</b> NORTHSTAR　/　FM 88.4</div>
    <div className="ns-copy">
    {phase==="title"?<>
      <h1>Northstar</h1>
      <div className="ns-band">The Lost Frequency</div>
      <p>{returning?"Welcome back, "+name+". Your "+city+" save is ready.":"A silent station is broadcasting again. Follow the sound into the mountains."}</p>
      <button className="ns-go" onClick={()=>{musicOn(true);if(returning)enter(car);else set("license")}}>{returning?"Continue":"Start journey"}　→</button>
      {returning&&<button className="ns-link" onClick={()=>{musicOn(true);set("license")}}>Driver & garage</button>}
    </>:<form onSubmit={e=>{e.preventDefault();if(name.trim())set("garage")}}>
      <small>01　 /　 Driver’s licence</small>
      <h2>Who’s driving?</h2>
      <input autoFocus required placeholder="Your name" aria-label="Driver name" value={name} maxLength={24} onChange={e=>identify(e.target.value)}/>
      <small>Choose your city</small>
      <div className="ns-options">{cities.map(c=><button type="button" key={c} aria-pressed={c===city} onClick={()=>{select(c);address(null)}}>{c}</button>)}</div>
      <div className="ns-options">{["Lost Frequency","Free roam"].map((m,i)=><button key={m} type="button" aria-pressed={free===!!i} onClick={()=>roam(!!i)}>{m}</button>)}</div>
      <button disabled={!name.trim()} className="ns-go">Choose your car　→</button>
      <button type="button" className="ns-link" onClick={()=>set("title")}>Back</button>
    </form>}
    </div></>}
  {phase==="departure"&&<div className="ns-copy" role="status">
    <small>En route　 /　 {name}</small><h2 style={{textTransform:"capitalize"}}>{city}</h2>
    <p>{free?"M opens the atlas. Pick any road to plot a route.":"Listen for the three notes. Drive through the amber arcs to catch the transmission."}</p>
    <div className="ns-meter"><i style={stream?{width:stream+"%",animation:"none"}:undefined}/></div>
    <small>{stream===100?"Checking the first frames":stream?"Streaming nearby blocks · "+stream+"%":status}</small>
  </div>}
  {phase!=="garage"&&<footer><a href="/music.txt" target="_blank">♫　Music credits</a><button onClick={()=>musicOn(!music)}>Sound　{music?"on":"off"}</button></footer>}
  {(error||slow&&phase==="departure")&&<div className="ns-error" role="alert">{error||"Still preparing the drive. You can keep waiting."} <button onClick={()=>location.reload()}>Retry ↻</button></div>}
 </div>}
 </main>
}
