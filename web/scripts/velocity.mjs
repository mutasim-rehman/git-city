// Run with node --import ./scripts/map/hook.mjs scripts/velocity.mjs <label> after a render-test Next production build.
import fs from "node:fs";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { RESIDENCES, PAD } from "@/lib/city/genesis";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const out = "../qa/velocity/" + (process.argv[2] || "local");
fs.mkdirSync(out, {recursive:true});
const port=3179, url="http://127.0.0.1:"+port;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{stdio:"inherit",windowsHide:true});
let browser;
const results={build:fs.readFileSync(".next/BUILD_ID","utf8"),runs:{}};
const save=()=>fs.writeFileSync(out+"/game.json",JSON.stringify(results,null,2));
try{
 for(let i=0;i<60;i++){
   if(server.exitCode!==null)throw Error("Next exited");
   try{if((await fetch(url)).ok)break;}catch{}
   await new Promise(r=>setTimeout(r,500));
 }
 browser=await chromium.launch({channel:"msedge",args:["--enable-precise-memory-info","--disable-extensions","--no-first-run","--enable-unsafe-swiftshader"]});
 const p=await browser.newPage({viewport:{width:960,height:540}});
 p.setDefaultTimeout(120000);
 p.on("pageerror",e=>console.warn(e.message.slice(0,200)));
 p.on("crash",()=>{console.warn("renderer crashed");void browser.close()});
 await p.route("**/*",r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 await p.routeWebSocket("**/*",()=>{});
 await p.addInitScript(()=>{
   window.__sharp=true;
   window.long=[];
   new PerformanceObserver(list=>{for(const e of list.getEntries())long.push([e.startTime,e.duration])}).observe({type:"longtask",buffered:true});
   const gl=document.createElement("canvas").getContext("webgl2");
   if(gl){const ext=gl.getExtension("WEBGL_debug_renderer_info");window.gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):"hidden";gl.getExtension("WEBGL_lose_context")?.loseContext()}
 });
 const snap=async id=>{await p.screenshot({path:out+"/"+id+".png",timeout:30000});console.log(id)};
 await p.goto(url+"/?garage=1&sandbox=1",{waitUntil:"domcontentloaded"});
 results.gpu=await p.evaluate(()=>window.gpu);console.log(results.gpu);
 await p.getByPlaceholder(/Type a name/).fill("River");
 await p.getByRole("button",{name:/Pick a garage/}).click();
 await p.getByRole("button",{name:/Open the doors/}).click();
 await p.getByRole("button",{name:/^Drive$/i}).waitFor();
 results.showroomMs=await p.evaluate(()=>performance.now());save();await snap("showroom");
 await p.getByRole("button",{name:/^Drive$/i}).click();
 await p.waitForFunction(()=>window.northstarRenderer&&window.__scene&&window.northstarProbe().mode==="drive");
 results.worldMs=await p.evaluate(()=>performance.now());save();
 const cdp=await p.context().newCDPSession(p);
 await cdp.send("Performance.enable");
 const perf=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
 // Separate draw attribution and CPU samples from the timed stretch.
 const inventory=()=>p.evaluate(async()=>{
   const gl=northstarRenderer, draw=gl.renderBufferDirect, bins={},costs={};
   gl.renderBufferDirect=function(...a){
     const [, ,g,m,o]=a;
     const bin=(m.isMeshDepthMaterial?"shadow":m.customProgramCacheKey().slice(0,40))+":"+Object.keys(g.attributes).join(",")+(o.isInstancedMesh?":inst":"");
     const before=gl.info.render.triangles;
     const v=draw.apply(this,a);
     const stats=bins[bin]??=[0,0];stats[0]++;stats[1]+=gl.info.render.triangles-before;
     return v;
   };
   try{await new Promise(requestAnimationFrame);for(const k of Object.keys(bins))delete bins[k];await new Promise(requestAnimationFrame)}finally{gl.renderBufferDirect=draw}
   return bins;
 });
 const run=async (name,view)=>{
   if(view)await p.evaluate(v=>window.northstarView=v,view);
   await p.waitForTimeout(2500);
   const start=await perf();
   const r=await p.evaluate(async count=>{
     const renderer=window.northstarRenderer, gl=renderer.getContext(),info=renderer.info;
     const timer=gl.getExtension("EXT_disjoint_timer_query_webgl2"),queries=[],gpu=[],frames=[];
     let last,begin=performance.now(),objects=0,visible=0;
     window.__scene.traverse(()=>objects++);window.__scene.traverseVisible(()=>visible++);
     const auto=info.autoReset;info.autoReset=false;info.reset();
     let query;
     try{
       for(let i=0;i<=count;i++){
         const now=await new Promise(requestAnimationFrame);
         if(query){gl.endQuery(timer.TIME_ELAPSED_EXT);queries.push(query);query=null}
         if(last!=null)frames.push([now-last,info.render.calls,info.render.triangles]);
         info.reset();last=now;
         if(timer){
           if(gl.getParameter(timer.GPU_DISJOINT_EXT)){queries.forEach(q=>gl.deleteQuery(q));queries.length=0}
           while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){
             const q=queries.shift();gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)
           }
           if(i<count){query=gl.createQuery();gl.beginQuery(timer.TIME_ELAPSED_EXT,query)}
         }
       }
     }finally{info.autoReset=auto;queries.forEach(q=>gl.deleteQuery(q))}
     return {frames,gpu,objects,visible,memory:{...info.memory},programs:info.programs.length,heap:performance.memory?.usedJSHeapSize,long:long.filter(e=>e[0]>=begin),quality:northstarProbe().quality,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],bytes:performance.getEntriesByType("resource").reduce((n,r)=>n+r.transferSize,0)};
   },Number(process.env.FRAMES||120));
   const end=await perf();
   for(const k of ["TaskDuration","ScriptDuration","LayoutDuration","RecalcStyleDuration"])r[k]=end[k]-start[k];
   const times=r.frames.map(f=>f[0]).sort((a,b)=>a-b),mean=a=>a.reduce((s,t)=>s+t,0)/a.length;
   r.summary={fps:1000/mean(times),ms:[.5,.95,.99].map(q=>times[Math.ceil(times.length*q)-1]),low:1000/mean(times.slice(-Math.ceil(times.length*.01))),calls:mean(r.frames.map(f=>f[1])),triangles:mean(r.frames.map(f=>f[2]))};
   r.draws=await inventory();
   if(["spawn","heights","palace"].includes(name)){
     await cdp.send("Profiler.enable");await cdp.send("Profiler.start");
     await p.waitForTimeout(1300);const {profile}=await cdp.send("Profiler.stop");
     r.samples=profile.nodes.sort((a,b)=>b.hitCount-a.hitCount).slice(0,24).map(({hitCount,callFrame:f})=>[hitCount,f.functionName,f.url.split("/").pop(),f.lineNumber,f.columnNumber]);
     await cdp.send("Profiler.disable");
   }
   console.log(name,r.summary);results.runs[name]=r;save();await snap(name);
 };
 await run("spawn");
 await p.keyboard.down("w");try{await run("driving")}finally{await p.keyboard.up("w")}
 await run("aerial",[0,270,-400,0,0,0]);
 await p.evaluate(()=>{delete window.northstarView;window.northstarSet(0,-200,22,1,"medium")});
 await run("rain",[0,12,-200,0,4,-300]);
 await p.evaluate(()=>{delete window.northstarView;window.northstarSet(-1622,-1640,15,0,"medium")});
 await p.waitForFunction(()=>Math.abs(northstarProbe().pose.x+1622)<20);
 await run("forest");
 const home=RESIDENCES.find(h=>h.key==="palace"),z=PAD[home.tier][1]-2;
 const x0=home.x+Math.cos(home.yaw)*home.gate+Math.sin(home.yaw)*z,z0=home.z-Math.sin(home.yaw)*home.gate+Math.cos(home.yaw)*z;
 await p.evaluate(([x,z,yaw])=>{delete window.northstarView;window.northstarSet(x,z,15,0,"medium",yaw)},[x0,z0,home.yaw]);
 await p.waitForFunction(([x,z])=>{const a=northstarProbe().pose;return Math.hypot(a.x-x,a.z-z)<10},[x0,z0]);
 await run("heights");
 await p.keyboard.press("KeyF");
 await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Enter"));
 const t=Date.now();await p.keyboard.press("KeyI");
 await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Leave"));
 results.enterMs=Date.now()-t;await run("palace");await p.keyboard.press("KeyI");
 await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Enter"));
 results.revisit=[];
 for(let i=0;i<4;i++){
   const start=Date.now();await p.keyboard.press("KeyI");
   await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Leave"));
   results.revisit.push([Date.now()-start,await p.evaluate(()=>({...northstarRenderer.info.memory,heap:performance.memory.usedJSHeapSize}))]);
   await p.keyboard.press("KeyI");
   await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Enter"));
 }
 // Record independently of benchmarks. Preserve presentation timestamps from Chromium.
 const frames=[];
 cdp.on("Page.screencastFrame",e=>{frames.push(e);void cdp.send("Page.screencastFrameAck",{sessionId:e.sessionId})});
 await cdp.send("Page.startScreencast",{format:"jpeg",quality:85,everyNthFrame:3});
 await p.evaluate(async()=>{
   const c=window.__camera.position.clone();
   for(let i=0;i<180;i++){
     const angle=i*Math.PI/90;
     window.northstarView=[c.x,c.y,c.z,c.x+Math.sin(angle),c.y,c.z+Math.cos(angle)];
     await new Promise(requestAnimationFrame);
   }
 });
 await cdp.send("Page.stopScreencast");
 if(frames.length<2)throw Error("No rotation frames recorded");
 const sharp=createRequire(import.meta.url)("sharp"),images=[];
 for(const f of frames)images.push(await sharp(Buffer.from(f.data,"base64")).resize(640,360).removeAlpha().raw().toBuffer());
 const delay=frames.map((f,i)=>Math.max(10,Math.round(((frames[i+1]?.metadata.timestamp??(f.metadata.timestamp+.05))-f.metadata.timestamp)*1000)));
 await sharp(Buffer.concat(images),{raw:{width:640,height:360*frames.length,pageHeight:360,channels:3}}).webp({delay,loop:0,quality:83}).toFile(out+"/rotation.webp");
 console.log("rotation frames",frames.length);
}finally{save();await browser?.close();server.kill()}
