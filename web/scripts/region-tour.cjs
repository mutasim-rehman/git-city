// NEXT_PUBLIC_RENDER_TEST=1 npm run build, then start the production server.
// node scripts/region-tour.cjs <port> <output directory> [comma-separated stops]
const fs = require("node:fs");
const { chromium } = require("playwright-core");
const [, , port, out, filter] = process.argv;
const shots = {
  downtown: [3, -712, 15],
  residential: [-1153, 247, 15],
  market: [1143, 71, 16],
  hospital: [-1430, -52, 11, Math.PI/2],
  construction: [-360, -1155, 14],
  cinema: [360, -1155, 21],
  petrol: [1126, 762, 16, .45],
  highway: [1004, -1598, 14, 1.08],
  village: [1820, 540, 16, -1.35],
  mountain: [-753, -2920, 14, 1.12],
  waterfront: [432, 840, 16.6, -1.74],
  countryside: [1570, 697, 22, -.98],
  exterior: [4, -229, 15],
  cockpit: [4, -229, 14],
  minimap: [4, -190, 17.25],
  map: [4, -190, 17.25],
  aerial: [4, -190, 15],
  outskirts: [1800.1, 2.8, 15, 1.372],
  pine: [-1851.5, -1038.4, 15, 2.583],
  rain: [1143, 71, 16, 0, 3],
  orchard: [-1491.8, -578.1, 15, .929],
  driver: [4, -229, 14],
  crossing: [3, -701, 15],
};
async function run(filter) {
  fs.mkdirSync(out, {recursive:true});
  const b = await chromium.launch({channel:"msedge", args:["--enable-precise-memory-info"]});
  try {
    const p = await b.newPage({viewport:{width:1200,height:675}});
    p.setDefaultTimeout(65000);
    const errors = [];
    p.on("pageerror", e=>{errors.push(e.message);console.error(e.message)});
    p.on("console", m=>{if (m.type()==="error" && /WebGL|shader error/i.test(m.text()))console.log(m.text().slice(0,450))});
    await p.route("**/*", r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
    await p.routeWebSocket("**/*",()=>{});
    await p.route("**/api/city/**",r=>r.fulfill({status:503,body:"{}"}));
    const tick = ms=>p.waitForTimeout(ms);
    const press = key=>p.keyboard.press(key);
    const snap = name=>p.screenshot({path:out+"/"+name+".jpg",quality:92});
    try {
      await p.goto("http://127.0.0.1:"+port+"/?garage=1&sandbox=1",{waitUntil:"domcontentloaded"});
      await p.getByPlaceholder("Your name").fill("River");
      await p.getByText(/Choose your car/).first().click();
      await p.getByText(/^Drive$/).first().click();
      await p.waitForFunction(()=>!!window.northstarSet);
      await p.locator(".tools-toggle").first().waitFor();
      await tick(1800);
      const metrics = await p.evaluate(()=>{
        const gl=window.northstarRenderer.getContext();
        let calls=0, triangles=0;
        for(const name of ["drawArrays","drawElements","drawElementsInstanced","drawArraysInstanced"]){
          const draw=gl[name];
          gl[name]=function(...a){
            calls++;
            if(a[0]===4) triangles+=a[name.includes("Arrays")?2:1]/3*(name.includes("Instanced")?a.at(-1):1);
            return draw.apply(this,a);
          };
        }
        window.samples=[];
        requestAnimationFrame(function sample(t){
          if(calls) window.samples.push([t,calls,triangles]);
          calls=triangles=0;
          requestAnimationFrame(sample);
        });
        return {gpu:gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)};
      });
      if (filter && fs.existsSync(out+"/performance.json"))
        Object.assign(metrics,JSON.parse(fs.readFileSync(out+"/performance.json","utf8")));
      console.log(metrics.gpu);
      for(const [name,[x,z,h,yaw=0,rain=0]] of Object.entries(shots)){
        if(filter&&!filter.split(",").includes(name))continue;
        await p.evaluate(([x,z,h,rain,yaw,name])=>{
          // The two vehicle detail studies are the only fixed camera views.
          window.northstarView=name==="exterior"?[10,2.45,-218,4,1.4,-229]:
            name==="cockpit"?[3.28,2.57,-229.55,3.28,0,-244]:null;
          window.northstarSet(x,z,h,rain,"medium",yaw);
        },[x,z,h,rain,yaw,name]);
        await tick(rain?18000:2400);
        if(name==="driver"){for(let i=0;i<3;i++)await press("v");await tick(1500)}
        // Observe live crossing behavior. Leave the clock and traffic running.
        if(name==="crossing")await p.waitForFunction(()=>window.northstarCrossing(-722)||window.northstarCrossing(-748),null,{timeout:96000});
        if(name==="map"){await press("m");await tick(1100)}
        if(name==="aerial"){await press("h");await tick(1400);await p.keyboard.down("w");await tick(5500);await p.keyboard.up("w")}
        if(["downtown","market","highway","countryside","rain","village"].includes(name)){
          await p.evaluate(()=>window.samples.length=0);
          await tick(3200);
          metrics[name]=await p.evaluate(()=>{
            const rows=window.samples,r=window.northstarRenderer;
            const ms=rows.slice(1).map(([t],i)=>t-rows[i][0]).sort((a,b)=>a-b);
            const mean=i=>Math.round(rows.reduce((s,a)=>s+a[i],0)/rows.length);
            return {frames:rows.length, ms50:ms[Math.floor(ms.length*.5)],ms95:ms[Math.floor(ms.length*.95)],calls:mean(1),triangles:mean(2),heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),...r.info.memory,width:r.domElement.width,height:r.domElement.height};
          });
          fs.writeFileSync(out+"/performance.json",JSON.stringify(metrics,null,2));
        }
        await snap(name);
        console.log(name,metrics[name]?.ms50 ?? "captured");
        if(name==="driver"){await press("v");await tick(500)}
        if(name==="map"){await press("m");await tick(500)}
      }
      if(errors.length)throw Error(errors.join("\n"));
    }catch(e){await snap("diagnostic").catch(()=>{});throw e}
  }finally{await b.close()}
}
// The second profile starts clear on the ground after the flight benchmark.
const last = Object.keys(shots).indexOf("aerial")+1;
// Keep the benchmark sequence identical to the baseline. Start a clear
// third profile for the extra driver and residential views.
const stops=Object.keys(shots), extras=stops.indexOf("orchard");
const groups = [stops.slice(0,last), stops.slice(last,extras), stops.slice(extras)];
(async()=>{
  for (const group of groups) {
    const stops=group.filter(s=>!filter||filter.split(",").includes(s));
    if(stops.length) await run(stops.join(","));
  }
})().catch(e=>{console.error(e);process.exitCode=1});
