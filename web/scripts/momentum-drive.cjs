// Run on the opt-in fixture build, in a disposable offline Edge profile.
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const out="../qa/momentum";
fs.mkdirSync(out,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:"msedge",args:["--enable-precise-memory-info"]});
  const mobile=process.argv.includes("--touch");
  const p=await browser.newPage(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1200,height:675}});
  const errors=[];
  const state=()=>p.evaluate(()=>window.northstarPhysics);
  const snap=name=>p.screenshot({path:out+"/"+name+".jpg",quality:92});
  p.on("pageerror",e=>errors.push(e.message));
  p.on("console",m=>{if(m.type()==="error"&&/shader|WebGL/i.test(m.text()))errors.push(m.text().slice(0,420))});
  try{
    p.setDefaultTimeout(65000);
    await p.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
    await p.routeWebSocket("**/*",()=>{});
    await p.route("**/api/city/**",r=>r.fulfill({status:503,body:"{}"}));
    await p.goto("http://127.0.0.1:"+(process.argv[2]||3177)+"/?garage=1&sandbox=1",{waitUntil:"domcontentloaded"});
    await p.getByPlaceholder("Your name").fill("River");
    await p.getByText(/Choose your car/).first().click();
    await p.getByText(/^Drive$/).first().click();
    await p.waitForFunction(()=>!!window.northstarPhysics&&!!window.northstarSet);
    await p.locator(".tools-toggle").first().waitFor();
    await p.waitForTimeout(1800);
    async function place(x,z,yaw=0,hour=15,rain=0){
      await p.evaluate(args=>window.northstarSet(...args),[x,z,hour,rain,"medium",yaw]);
      await p.waitForFunction(([x,z])=>Math.hypot(window.northstarPhysics.x-x,window.northstarPhysics.z-z)<1,[x,z],{timeout:7000});
      await p.waitForTimeout(rain?18000:2400);
    }
    async function measure(duration=3200){
      return p.evaluate(duration=>new Promise((resolve,reject)=>{
        const rows=[];
        const renderer=window.northstarRenderer;
        let frame=-1,start;
        requestAnimationFrame(function step(t){
          start??=t;
          const {ms,active}=window.northstarPhysics;
          if(frame!==renderer.info.render.frame){
            frame=renderer.info.render.frame;
            rows.push([t,ms,active]);
          }
          if(t-start<duration)return requestAnimationFrame(step);
          if(rows.length<2||t-rows.at(-1)[0]>500||renderer.getContext().isContextLost())
            return reject(new Error("No live WebGL frames"));
          const durations=rows.slice(1).map(([t],i)=>t-rows[i][0]).sort((a,b)=>a-b);
          const costs=rows.map(r=>r[1]).sort((a,b)=>a-b);
          const q=(a,v)=>+a[Math.floor(a.length*v)].toFixed(3);
          resolve({frames:rows.length,median:q(durations,.5),p95:q(durations,.95),
            p99:q(durations,.99),over33:durations.filter(v=>v>33.33).length,
            stepMedian:q(costs,.5),step95:q(costs,.95),peak:Math.max(...rows.map(r=>r[2]))});
        });
      }),duration);
    }
    const result={};
    if(process.argv.includes("--profile")){
      await place(3,-712);
      for(const [label,args] of Object.entries({market:[1143,71,0,16],highway:[1004,-1598,1.08,14]})){
        await place(...args);
        result[label]=await measure(20000);
        console.log(label,result[label]);
      }
      assert.deepEqual(errors,[]);
      fs.writeFileSync(out+(mobile?"/touch":"/desktop")+".json",JSON.stringify(result,null,2));
      return;
    }
    for(const [label,args] of Object.entries({downtown:[3,-712],market:[1143,71,0,16],highway:[1004,-1598,1.08,14]})){
      await place(...args);
      result[label]=await measure();
      console.log(label,result[label]);
    }
    const drive=async(ms)=>{
      await p.keyboard.down("w");
      await p.waitForTimeout(ms);
      await p.keyboard.up("w");
      await p.keyboard.down("Space");
      await p.waitForTimeout(1750);
      await p.keyboard.up("Space");
      return state();
    };
    await place(7.24,-307);
    const before=await state();
    await p.keyboard.down("w");
    result.drive=await measure();
    await p.keyboard.up("w");
    await p.keyboard.down("Space");
    await p.waitForTimeout(1800);
    await p.keyboard.up("Space");
    result.cones=await state();
    console.log("cone run",result.cones);
    await snap("cones");
    assert.ok(result.cones.moved>before.moved);
    await place(-5,-262,-Math.PI/2);
    const poles=(await state()).poles;
    result.lamp=await drive(2320);
    console.log("lamp",result.lamp);
    await snap("lamp");
    assert.ok(result.lamp.poles<poles);
    await place(180,-210);
    result.wall=await drive(3400);
    await snap("impact");
    assert.ok(result.wall.damage>0);
    await p.evaluate(()=>window.dispatchEvent(new CustomEvent("northstar-service",{detail:{kind:"refuel"}})));
    await p.waitForTimeout(160);
    assert.equal((await state()).damage,result.wall.damage);
    await p.keyboard.press("Shift+y");
    await p.waitForTimeout(850);
    result.recovery=await state();
    assert.ok(Math.hypot(result.wall.x-result.recovery.x,result.wall.z-result.recovery.z)>3);
    assert.equal(result.recovery.damage,result.wall.damage);
    await p.keyboard.press("y");
    await p.waitForTimeout(400);
    assert.equal((await state()).damage,0);
    await place(1143,71,0,16,3);
    result.rain=await measure();
    console.log("rain",result.rain);
    assert.deepEqual(errors,[]);
    fs.writeFileSync(out+"/drive.json",JSON.stringify(result,null,2));
    console.log("Driving, lamp, impact, recovery and repair passed");
  }catch(e){console.error(errors.slice(0,3),await state().catch(()=>null));await snap("diagnostic").catch(()=>{});throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
