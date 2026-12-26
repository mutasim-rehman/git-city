import {createRequire} from "node:module";
import fs from "node:fs";
const {chromium}=createRequire(import.meta.url)("playwright-core");
const {RESIDENCES,PAD}=await import("@/lib/city/genesis");
const {INSIDES}=await import("@/lib/city/genesis/inside");
const out="../qa/genesis-tour";
fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader"]});
try{
const p=await b.newPage({viewport:{width:960,height:540}});
p.setDefaultTimeout(120000);
p.on("pageerror",e=>console.log(e.message.slice(0,200)));
await p.route("**/*",r=>new URL(r.request().url()).hostname==="localhost"?r.continue():r.abort());
await p.routeWebSocket("**/*",()=>{});
await p.goto("http://localhost:3096/?garage=1&sandbox=1",{waitUntil:"domcontentloaded"});
const wait=t=>p.waitForTimeout(t);
const snap=async id=>{await p.screenshot({path:out+"/"+id+".jpg",quality:90}); console.log(id)};
await wait(4500);await snap("start");
const name=p.getByPlaceholder(/Type a name/);
await name.fill("River");await p.getByRole("button",{name:/Pick a garage/}).click();
await p.getByRole("button",{name:/Open the doors/}).click();
await snap("ready");
await p.getByRole("button",{name:/^Drive$/i}).click();
await p.waitForFunction(()=>!!window.northstarSet);await wait(3000);
for(const key of process.argv.slice(2)){
 const r=RESIDENCES.find(h=>h.key===key),c=Math.cos(r.yaw),s=Math.sin(r.yaw);
 const pt=(x,y,z)=>[r.x+c*x+s*z,r.y+y,r.z-s*x+c*z];
 const [x,,z]=pt(r.gate,0,PAD[r.tier][1]-2);
 await p.evaluate(([x,z,yaw])=>{delete window.northstarView;window.northstarSet(x,z,15,0,"medium",yaw)},[x,z,r.yaw]);
 await wait(5000);await snap(key+"-gate");
 await p.keyboard.press("KeyF");await wait(2000);
 await snap(key+"-walk");
 console.log(await p.evaluate(()=>[window.northstarProbe().mode,document.querySelector(".visit-home")?.textContent]));
 await p.waitForSelector(".visit-home",{timeout:10000});
 await p.keyboard.press("KeyI");await wait(1800);await snap(key+"-arrival");
 await p.waitForFunction(()=>document.querySelector(".visit-home")?.textContent.includes("Leave"),null,{timeout:5000});
 for(const room of INSIDES[key].rooms){
 const [a,b,d,e]=room.box,u=(a+b)/2,v=(d+e)/2;
 await p.evaluate(view=>window.northstarView=view,[...pt(u-1.6,room.y+2.6,e-.85),...pt(u+.6,room.y+1.9,v-1.6)]);
 await wait(450);await snap(key+"-"+room.key);
 }
 await p.evaluate(()=>delete window.northstarView);await p.keyboard.press("KeyI");await wait(1000);await p.keyboard.press("KeyF");await wait(1200);
}
}finally{await b.close()}


