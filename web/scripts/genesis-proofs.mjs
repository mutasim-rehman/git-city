// Standalone proofing rig. Uses the production mesh and room shader, without the city or Finish pass.
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url),
  { chromium } = require("playwright-core");
const out = process.env.BENCHMARK ? "../qa/genesis-benchmark" : process.env.PROOF_ROOMS ? "../qa/genesis-reference" : "../qa/genesis-proofs";
const metrics = {};
fs.mkdirSync(out, { recursive: true });
const built = await require("esbuild").build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from "three";
import {INSIDES,SEATS} from "@/lib/city/genesis/inside";
import {RESIDENCES} from "@/lib/city/genesis";
import {furnished,ROWS} from "@/ink/build/genesis/inside";
import {masonry,printed,solid} from "@/ink/build/masonry";
import {inkUniforms as u,page} from "@/ink/language";

import {readPage} from "@/ink/chapters";
import "@/components/city/worldShader";
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
gl.setSize(720,450);document.body.append(gl.domElement);
const camera=new T.PerspectiveCamera(74,1.6,.05,250);
const width=RESIDENCES.length*SEATS,data=new Float32Array(width*ROWS*4);
const sheet=new T.DataTexture(data,width,ROWS,T.RGBAFormat,T.FloatType);
u.inkHomes.value=sheet;
window.keys=Object.keys(INSIDES);
window.loadHome=key=>{
 const home=RESIDENCES.find(h=>h.key===key),rooms=INSIDES[key].rooms;
 const scene=new T.Scene(),f=furnished(key);
 const body=new T.Mesh(printed(f.solid),masonry(false,false,true));
 body.position.set(...f.solid.centre);body.scale.setScalar(.01);scene.add(body);
 for(const leaf of f.leaves){
  const hinge=new T.Group();hinge.position.set(leaf.x,leaf.y,leaf.z);hinge.rotation.y=leaf.yaw;
  hinge.add(solid(leaf.printed,false));scene.add(hinge);
 }
 for(let n=0;n<rooms.length;n++)for(let j=0;j<ROWS;j++){
  const off=(n*ROWS+j)*4;data.set(f.light.subarray(off,off+4),(j*width+f.from+n)*4);
 }
 sheet.needsUpdate=true;
 window.disposeHome=()=>scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}});
 window.shot=(index,hour,eye)=>{
  readPage({hour,rain:0,snow:0,mist:0,cloud:0},page);
  scene.background=page.mid;u.inkAir.value.set(page.night,0,0,1);u.inkOn.value=T.MathUtils.smoothstep(page.lamp,.12,.7);
  u.inkLamp.value.setRGB(2.5,1.22,.36).multiplyScalar(page.lamp*(.25+.75*page.night));
  const room=rooms[index],[a,b,d,e]=room.box,x=(a+b)/2,z=(d+e)/2;
  const pt=(i,y,j)=>new T.Vector3(i,room.y+y,j).applyAxisAngle(new T.Vector3(0,1,0),home.yaw).add(new T.Vector3(home.x,home.y,home.z));
  const angle=home.key==="sixteen"?0:room.things[0]?.[3]??0;
  const point=(i,y,j)=>pt(x+i*Math.cos(angle)+j*Math.sin(angle),y,z+j*Math.cos(angle)-i*Math.sin(angle));
  camera.position.copy(point(-.16*(b-a),2.65,(e-d)*.425));camera.lookAt(point(.4,1.8,-1));
  if(eye){camera.position.copy(pt(x+eye[0],eye[1],z+eye[2]));camera.lookAt(pt(x+eye[3],eye[4],z+eye[5]))}
  const start=performance.now();
  gl.render(scene,camera);
  if(eye){gl.getContext().finish();window.stats={ms:performance.now()-start,calls:gl.info.render.calls,triangles:gl.info.render.triangles}}
  return gl.domElement.toDataURL("image/jpeg",.91).split(",")[1];
 };
 return {names:rooms.map(r=>r.key),ms:Math.round(f.ms),leaves:f.leaves.length};
};
`,
  },
  tsconfig: "tsconfig.json",
  write: false,
  bundle: true,
  define: { "process.env.NODE_ENV": '"production"' },
});
const browser = await chromium.launch({
  channel: "msedge",
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(-900));
  });
  await p.addScriptTag({ content: built.outputFiles[0].text });
  for (const key of process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => window.keys)) {
    const { names, ms, leaves } = await p.evaluate((k) => window.loadHome(k), key);
    metrics[key] = { rooms: names.length, buildMs: ms, doorLeaves: leaves };
    console.log(key, names.length, ms, leaves);
    if(process.env.BENCHMARK){
      const index=names.findIndex(n=>key==="sixteen"?n==="hall":n.startsWith(key==="winter"?"P_":"T_"));
      const shots=key==="sixteen"?[[0,2.3,4.45,0,3.75,-3],[-2,7.25,-3.25,1,2,2],[5,2.5,3,-1,2,-3]]:[[0,2.4,6,0,4.6,-3],[-3,9.1,5.05,1,3,-3],[3.6,2.3,4.6,-1,3.5,-4]];
      for(const [n,eye] of shots.entries())for(const hour of [15,22]){
        const jpg=await p.evaluate(args=>window.shot(...args),[index,hour,eye]);
        metrics[key][n+"-"+hour]=await p.evaluate(()=>window.stats);
        fs.writeFileSync(out+"/"+key+"-"+n+"-"+hour+".jpg",Buffer.from(jpg,"base64"));
      }
      await p.evaluate(()=>window.disposeHome());
      continue;
    }
    for (const [i, name] of [...names.entries(), [0, "night"]]) {
      if (process.env.PROOF_ROOMS && !new RegExp(process.env.PROOF_ROOMS).test(name)) continue;
      const jpg = await p.evaluate(([n, h]) => window.shot(n, h), [i, name === "night" ? 22 : 15]);
      fs.writeFileSync(out + "/" + key + "-" + name + ".jpg", Buffer.from(jpg, "base64"));
    }
    await p.evaluate(() => window.disposeHome());
  }
  if (process.argv.length === 2 || process.env.BENCHMARK) fs.writeFileSync(out + "/measurements.json", JSON.stringify(metrics, null, 2));
} finally {
  await browser.close();
}
