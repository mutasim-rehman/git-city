// Fast test loop. Runs the game in the browser without a Next build.
// It compiles each source file when it changes (a second or two) and keeps the result.
//
//   node qa/production/gallery/tools/loop.mjs            serves http://localhost:3100
//   /            the whole game, test hooks on, database switched off
//   /lab?scene=  small scenes for trying out a look (qa/ink/lab)
//   /darkroom    a page that takes the pictures asked for with shoot.mjs, one job after another
// PORT picks another port, so a second copy of the project can run its own.
//
// Screenshots posted by the page are saved to qa/ink/tmp/shots, or to a gallery folder with ?dir=.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { spawn } from "node:child_process";

const root = path.resolve(import.meta.dirname, "../../../..");
const web = path.join(root, "web");
const src = path.join(web, "src");
const lab = path.join(root, "qa/ink/lab");
const cacheDir = path.join(root, "qa/ink/tmp/loop-cache");
const shots = path.join(root, "qa/ink/tmp/shots");
for (const d of [cacheDir, shots, lab]) fs.mkdirSync(d, { recursive: true });

const need = createRequire(path.join(web, "package.json"));
const swc = need(`@next/swc-${process.platform}-${process.arch}${process.platform === "win32" ? "-msvc" : process.platform === "linux" ? "-gnu" : ""}`);
const VERSION = "7";

const slash = (p) => p.replaceAll("\\", "/");
const idOf = (file) => slash(path.relative(root, file));

/* ---- memory guard: the page closes itself before the computer runs out ---- */
let spare = 9999;
if (process.platform === "win32" && !process.argv.includes("--check")) {
  const meter = spawn("typeperf", ["\\Memory\\Committed Bytes", "\\Memory\\Commit Limit", "-si", "1"], { windowsHide: true });
  meter.stdout.on("data", (d) => {
    const m = /"([\d.]+)","([\d.]+)"/.exec(String(d));
    if (m) spare = Math.round((+m[2] - +m[1]) / 1048576);
  });
  meter.on("error", () => {});
  process.on("exit", () => meter.kill());
}
const GUARD = `<script>window.__errors=[];{const e=console.error;console.error=(...a)=>{window.__errors.push(a.map(String).join(" ").slice(0,2500));e(...a)};addEventListener("error",v=>window.__errors.push(String(v.error&&v.error.stack||v.message).slice(0,1500)));addEventListener("unhandledrejection",v=>window.__errors.push(String(v.reason&&v.reason.stack||v.reason).slice(0,1500)))}setInterval(()=>fetch("/health").then(r=>r.json()).then(h=>{window.__spare=h.spare;if(h.spare<130&&!window.__reckless)location.replace("/stopped")}).catch(()=>{}),2000)</script>`;

// Browsers slow a hidden tab to one frame a second, or stop it. This clock keeps test runs at about 30, on or off screen.
// Every request is kept until it has run, so none is lost when the browser goes to sleep between two frames.
const CLOCK = `<script>(()=>{const native=requestAnimationFrame.bind(window),drop=cancelAnimationFrame.bind(window);let last=performance.now(),n=1e9;const waiting=new Map();
const watch=()=>{last=performance.now();native(watch)};native(watch);
const slow=()=>performance.now()-last>280;
window.requestAnimationFrame=f=>{const id=++n;waiting.set(id,{f,h:native(t=>{if(waiting.delete(id))f(t)})});return id};
window.cancelAnimationFrame=id=>{const w=waiting.get(id);if(w){waiting.delete(id);drop(w.h)}else drop(id)};
const w=new Worker(URL.createObjectURL(new Blob(["onmessage=()=>setTimeout(()=>postMessage(0),24)"],{type:"text/javascript"})));
// Sizes are not reported to a sleeping page either, and a canvas waits for its size before it draws.
const Native=window.ResizeObserver,all=new Set(),say=r=>r.width.toFixed(1)+"x"+r.height.toFixed(1);
window.ResizeObserver=class{constructor(f){this.f=f;this.m=new Map();this.o=new Native(e=>{for(const x of e)this.m.set(x.target,say(x.target.getBoundingClientRect()));f(e,this)})}
observe(el,op){this.m.set(el,"");this.o.observe(el,op);all.add(this)}unobserve(el){this.m.delete(el);this.o.unobserve(el)}disconnect(){this.m.clear();this.o.disconnect();all.delete(this)}
poke(){const e=[];for(const [target,old] of this.m){const r=target.getBoundingClientRect(),s=say(r),b=[{inlineSize:r.width,blockSize:r.height}];if(s!==old){this.m.set(target,s);e.push({target,contentRect:r,contentBoxSize:b,borderBoxSize:b,devicePixelContentBoxSize:b})}}if(e.length)this.f(e,this)}};
w.onmessage=()=>{if(slow()){for(const o of [...all])try{o.poke()}catch(e){reportError(e)}const t=performance.now();for(const [id,r] of [...waiting]){waiting.delete(id);drop(r.h);try{r.f(t)}catch(e){reportError(e)}}}w.postMessage(0)};w.postMessage(0);
window.__hidden=slow})()</script>`;

/* ---- stand-ins for the few framework modules the client uses ---- */
const VIRTUAL = {
  "next/dynamic": `const R=require("react");exports.__esModule=true;exports.default=function(load,o={}){
 const L=R.lazy(async()=>{const m=await load();return{default:m&&m.default?m.default:m}});const F=o.loading;
 return function Dynamic(p){return R.createElement(R.Suspense,{fallback:F?R.createElement(F):null},R.createElement(L,p))}};`,
  "next/link": `const R=require("react");exports.__esModule=true;exports.default=(p)=>R.createElement("a",p);`,
  "next/navigation": `exports.redirect=()=>{};exports.useRouter=()=>({push(){},replace(){}});exports.useSearchParams=()=>new URLSearchParams(location.search);exports.usePathname=()=>location.pathname;`,
  "@supabase/supabase-js": `const off=()=>new Proxy(function(){}, {get:(t,k)=>k==="then"?undefined:off(),apply:()=>off()});exports.createClient=()=>off();`,
  "@react-three/drei": `const g=(k,f)=>Object.defineProperty(exports,k,{enumerable:true,get:f});
g("Html",()=>require("@react-three/drei/web/Html.cjs.js").Html);g("useCursor",()=>require("@react-three/drei/web/useCursor.cjs.js").useCursor);
g("OrbitControls",()=>require("@react-three/drei/core/OrbitControls.cjs.js").OrbitControls);g("Line",()=>require("@react-three/drei/core/Line.cjs.js").Line);
g("Edges",()=>require("@react-three/drei/core/Edges.cjs.js").Edges);g("Stars",()=>require("@react-three/drei/core/Stars.cjs.js").Stars);`,
  "entry:game": `const R=require("react");const{createRoot}=require("react-dom/client");const P=require("@/app/page").default;
createRoot(document.getElementById("root")).render(R.createElement(P));`,
  "entry:lab": `require("@lab/main");`,
  "entry:film": `require("@/film/main");`,
};

const STDLIB = path.join(web, "node_modules/three-stdlib");
function stdlib() {
  // Only the parts drei's OrbitControls and Line need, each loaded on first use.
  const index = fs.readFileSync(path.join(STDLIB, "index.cjs"), "utf8");
  const want = ["OrbitControls", "Line2", "LineGeometry", "LineMaterial", "LineSegments2", "LineSegmentsGeometry"];
  return want
    .map((name) => {
      const bind = new RegExp(`exports\\.${name} = (\\w+)\\.${name}`).exec(index);
      const file = bind && new RegExp(`const ${bind[1]} = require\\(["']([^"']+)["']\\)`).exec(index);
      return file ? `Object.defineProperty(exports,"${name}",{enumerable:true,get:()=>require("three-stdlib/${file[1].replace("./", "")}").${name}});` : "";
    })
    .join("\n");
}

const EXT = ["", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", "/index.ts", "/index.tsx", "/index.js"];
const asFile = (p) => {
  for (const e of EXT) {
    const f = p + e;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  }
  return null;
};
function resolve(spec, from) {
  if (VIRTUAL[spec] || spec === "three-stdlib") return "virtual:" + spec;
  if (spec.startsWith("@lab/")) return asFile(path.join(lab, spec.slice(5)));
  if (spec.startsWith("@/")) return asFile(path.join(src, spec.slice(2)));
  if (spec.startsWith("three-stdlib/")) return path.join(STDLIB, spec.slice(13));
  if (spec.startsWith("@react-three/drei/")) return path.join(web, "node_modules", spec);
  if (spec.startsWith(".")) return asFile(path.resolve(path.dirname(from), spec));
  const at = from.startsWith("virtual:") || !slash(from).includes("/node_modules/") ? need : createRequire(from);
  return at.resolve(spec);
}

/* ---- compile one file ---- */
const memory = new Map(), broken = new Map();
function compile(file) {
  if (file.startsWith("virtual:")) {
    const spec = file.slice(8);
    return finish(file, spec === "three-stdlib" ? stdlib() : VIRTUAL[spec], 0);
  }
  const stat = fs.statSync(file);
  const stamp = stat.mtimeMs + ":" + stat.size;
  const known = memory.get(file);
  if (known && known.stamp === stamp) return known;
  const key = crypto.createHash("sha1").update(VERSION + file + stamp).digest("hex");
  const saved = path.join(cacheDir, key + ".js");
  let code;
  if (fs.existsSync(saved)) code = fs.readFileSync(saved, "utf8");
  else {
    try { code = transform(file, fs.readFileSync(file, "utf8")); } catch (e) {
      if (!known) throw e;
      broken.set(file, String(e).slice(0, 700));
      return known;
    }
    fs.writeFileSync(saved, code);
  }
  broken.delete(file);
  return finish(file, code, stamp);
}
function transform(file, text) {
  if (file.endsWith(".json")) return "module.exports=" + text;
  if (file.endsWith(".css")) return "";
  const packaged = slash(file).includes("/node_modules/");
  if (packaged) {
    // Keep only the production half of the usual development switch.
    text = text.replace(/if \(process\.env\.NODE_ENV === ['"]production['"]\) \{([\s\S]*?)\} else \{[\s\S]*?\n?\}/, "$1");
    if (!/^\s*(import|export)[\s{*]/m.test(text)) return text;
  } else {
    text = text.replace(/new URL\(\s*(['"])([^'"]+)\1,\s*import\.meta\.url,?\s*\)/g, (_, q, p) => {
      const target = asFile(path.resolve(path.dirname(file), p));
      return JSON.stringify("/worker.js?entry=" + idOf(target));
    });
  }
  const options = {
    filename: file, sourceMaps: false, swcrc: false, configFile: false, isModule: true,
    jsc: {
      parser: packaged ? { syntax: "ecmascript" } : { syntax: "typescript", tsx: file.endsWith("x"), dynamicImport: true },
      target: "es2022", externalHelpers: false,
      transform: { react: { runtime: "automatic", development: false } },
    },
    module: { type: "commonjs" },
  };
  return swc.transformSync(text, false, Buffer.from(JSON.stringify(options))).code;
}
function finish(file, code, stamp) {
  const deps = {};
  for (const m of code.matchAll(/\brequire\(\s*["']([^"']+)["']\s*\)/g)) {
    if (deps[m[1]] !== undefined) continue;
    if (/\.css$/.test(m[1])) { deps[m[1]] = null; continue; }
    try {
      const target = resolve(m[1], file);
      if (!target) throw Error("not found");
      deps[m[1]] = target;
    } catch (e) {
      deps[m[1]] = null;
      if (!file.includes("node_modules")) console.log("cannot find", m[1], "from", idOf(file));
    }
  }
  const made = { file, code, deps, stamp };
  memory.set(file, made);
  return made;
}

/* ---- put files together ---- */
const nameOf = (file) => (file.startsWith("virtual:") ? file : idOf(file));
const wrap = (m) =>
  `__d(${JSON.stringify(nameOf(m.file))},${JSON.stringify(Object.fromEntries(Object.entries(m.deps).map(([k, v]) => [k, v && nameOf(v)])))},function(require,module,exports){${m.code}\n});\n`;
const RUNTIME = `(function(g){var defs={},cache={};g.process=g.process||{env:{NODE_ENV:"production",NEXT_PUBLIC_RENDER_TEST:"1",NEXT_PUBLIC_INK_PREVIEW:"1",NEXT_PUBLIC_SUPABASE_URL:"",NEXT_PUBLIC_SUPABASE_ANON_KEY:""}};
g.__d=function(id,deps,fn){defs[id]={deps:deps,fn:fn}};
g.__r=function(id){var c=cache[id];if(c)return c.exports;var d=defs[id];if(!d)throw Error("module not loaded: "+id);var m=cache[id]={exports:{}};
d.fn(function(s){var t=d.deps[s];if(!t)return {};return g.__r(t)},m,m.exports);return m.exports};
g.__forget=function(id){delete cache[id]};g.__defs=defs;})(typeof window==="undefined"?self:window);\n`;
function graph(entry) {
  const seen = new Map(), queue = [entry];
  while (queue.length) {
    const f = queue.pop();
    if (seen.has(f)) continue;
    let m;
    try { m = compile(f); } catch (e) { console.log("compile failed", f, String(e).slice(0, 1200)); throw e; }
    seen.set(f, m);
    for (const d of Object.values(m.deps)) if (d && !seen.has(d)) queue.push(d);
  }
  return [...seen.values()];
}
function bundle(entry, part) {
  const all = graph(entry);
  const vendor = (m) => m.file.startsWith("virtual:") ? !m.file.startsWith("virtual:entry") : slash(m.file).includes("/node_modules/");
  if (part === "vendor") return RUNTIME + all.filter(vendor).map(wrap).join("");
  const body = all.filter((m) => !vendor(m)).map(wrap).join("");
  const start = `__r(${JSON.stringify(nameOf(entry))});`;
  const notes = [...broken].map(([f, e]) => `console.error(${JSON.stringify("OLD VERSION OF " + idOf(f) + " IS RUNNING, the new one does not compile: " + e)});`).join("\n");
  return part === "app" ? notes + body + start : RUNTIME + all.map(wrap).join("") + start;
}

/* ---- styles: the last built Tailwind sheet, then the plain sheets as they are now ---- */
const built = path.join(web, ".next/static/css");
const sheets = ["components/city/road.css", "components/city/post.css", "components/city/relay.css", "components/city/skyline.css", "app/northstar.css", "app/paper.css"];
function base() {
  if (!fs.existsSync(built)) return "";
  const f = fs.readdirSync(built).map((n) => fs.readFileSync(path.join(built, n), "utf8")).find((t) => t.includes("tailwindcss") || t.includes("__variable_"));
  return f || "";
}
const variables = [...new Set(base().match(/__variable_[a-z0-9]+/g) || [])].join(" ");
const html = (entry, title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="icon" href="/icon.png"><link rel="stylesheet" href="/style.css">${GUARD}${CLOCK}</head>
<body class="${variables} antialiased"><div id="root" style="display:contents"></div><script src="/js/${entry}/vendor.js"></script><script src="/js/${entry}/app.js"></script></body></html>`;

const TYPES = { ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mjs": "text/javascript", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".csv": "text/csv", ".txt": "text/plain", ".bin": "application/octet-stream" };
function sendFile(req, res, file) {
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  const size = fs.statSync(file).size, range = /bytes=(\d+)-(\d*)/.exec(req.headers.range || "");
  const head = { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" };
  if (range) {
    const from = +range[1], to = range[2] ? +range[2] : size - 1;
    res.writeHead(206, { ...head, "content-range": `bytes ${from}-${to}/${size}`, "content-length": to - from + 1 });
    return fs.createReadStream(file, { start: from, end: to }).pipe(res);
  }
  res.writeHead(200, { ...head, "content-length": size });
  fs.createReadStream(file).pipe(res);
}
const inside = (base, rel) => { const f = path.resolve(base, "." + rel); return f.startsWith(path.resolve(base)) ? f : base; };

/* ---- the darkroom: a few hidden pages take everybody's pictures in turn, so any number of people can share one graphics chip ---- */
const PORT = Number(process.env.PORT ?? 3100);
fs.writeFileSync(path.join(root, "qa/ink/tmp/port.txt"), String(PORT));
const jobs = new Map(), kept = { no: 0 };
// The whole game needs far more memory than a lab scene. While one copy of the project wants it, the other copies hold back.
const FLAG = path.join(root, "../git-city/qa/ink/tmp/game.flag");
const wanted = () => { try { return Date.now() - fs.statSync(FLAG).mtimeMs < 9000 ? fs.readFileSync(FLAG, "utf8") : ""; } catch { return ""; } };
const read = (req, then) => { const parts = []; req.on("data", (c) => parts.push(c)); req.on("end", () => then(JSON.parse(Buffer.concat(parts).toString("utf8") || "{}"))); };
function nextJob(by) {
  const now = Date.now();
  for (const j of jobs.values()) {
    // A page that went quiet gives its job back once.
    if (j.state === "running" && now - j.began > j.limit + 25000) j.state = j.tries++ ? "failed" : "waiting";
    if (j.state !== "waiting" && j.state !== "running" && now - j.at > 1800000) jobs.delete(j.id);
  }
  const all = [...jobs.values()], mine = "port " + PORT, other = wanted(), game = all.some((j) => j.state === "running" && j.game);
  const free = !other || other === mine;
  if (free && all.some((j) => j.game && (j.state === "waiting" || j.state === "running"))) fs.writeFileSync(FLAG, mine);
  const j = all.find((j) => j.state === "waiting" && (j.game ? free && !game && spare > 2000 : spare > (wanted() ? 3000 : 1300)));
  if (!j) return null;
  Object.assign(j, { state: "running", began: now, by });
  return j;
}
const DARKROOM = `<!doctype html><meta charset="utf-8"><title>Darkroom</title><body style="margin:0;background:#222;color:#ccc;font:14px sans-serif"><p id="say">waiting</p><script>
// Timers of hidden pages run late, so this one keeps time in a worker.
const clock=new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])"],{type:"text/javascript"}))),due=new Map();let no=0;
clock.onmessage=e=>{const f=due.get(e.data);due.delete(e.data);f&&f()};
const sleep=ms=>new Promise(r=>{due.set(++no,r);clock.postMessage([no,ms])});
const say=t=>{document.title="Darkroom: "+t;document.getElementById("say").textContent=t};
async function take(job){
  const f=document.createElement("iframe");f.style.cssText="position:absolute;left:0;top:0;border:0;width:"+(job.w||1280)+"px;height:"+(job.h||800)+"px";f.src=job.page;document.body.append(f);
  const w=f.contentWindow,out={files:[],errors:[],count:null},until=performance.now()+job.limit;
  const late=()=>{if(performance.now()>until)throw Error("took longer than "+Math.round(job.limit/1000)+" s");if(w.location.pathname==="/stopped")throw Error("stopped: the computer was short of memory")};
  const errors=()=>{out.errors=(w.__errors||[]).filter(e=>!/^Script error/.test(e)).slice(0,6).map(e=>String(e).slice(0,900));out.count=w.__count||null};
  try{
    if(job.game){
      while(w.location.pathname==="about:blank"||!w.document.body||!w.document.querySelector("button")){late();await sleep(300)}
      w.eval(await (await fetch("/tools.js?"+Date.now())).text());
      w.__go(job.tag,["avenue"],job.shots);
      for(;;){late();await sleep(900);const log=w.__log||[];say(job.tag+" "+log.join(" "));if(log.length>1&&log.at(-1)==="done"&&log.length>=job.shots.length+1&&!log.some(l=>/^avenue/.test(l)))break}
      out.files=w.__log.filter(l=>l.includes(":")).map(l=>job.tag+"-"+l.split(":")[0]+".jpg");
    }else{
      const place=/scene=(place|home)\\b/.test(job.page);
      for(;;){late();errors();if(w.__grab&&w.document.querySelector("canvas")&&(!place||w.__ready))break;if(out.errors.length&&performance.now()>until-job.limit+9000)throw Error("the scene did not start");await sleep(250)}
      await sleep(job.wait);
      for(const [name,view,air] of job.shots){late();if(air){w.__air(air);await sleep(1300)}const r=await w.__grab(job.tag+"-"+name,view);out.files.push(r[0]+".jpg");if(r[1]<9000){await sleep(4000);await w.__grab(job.tag+"-"+name,view)}}
    }
    errors();out.ok=true;
  }catch(e){try{errors()}catch{}out.ok=false;out.why=String(e&&e.message||e)}
  try{for(const c of w.document.querySelectorAll("canvas"))c.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext()}catch{}
  f.src="about:blank";
  return out;
}
(async()=>{
  const me=new URLSearchParams(location.search).get("by")||"1";
  for(;;){
    let job=null;try{job=await (await fetch("/job/next?by="+me)).json()}catch{}
    if(!job){await sleep(900);continue}
    say(job.tag);
    const out=await Promise.race([take(job),sleep(job.limit+12000).then(()=>({ok:false,why:"no answer",files:[],errors:[]}))]);
    await fetch("/job/done?id="+job.id,{method:"POST",body:JSON.stringify(out)});
    await sleep(500);location.reload();return;
  }
})();
</script>`;

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost"), p = decodeURIComponent(url.pathname);
    const js = (text) => res.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-store" }).end(text);
    // A release build on another port of this computer may load the tools and save its pictures here.
    const from = req.headers.origin ?? "";
    if (/^http:\/\/localhost:\d+$/.test(from)) { res.setHeader("access-control-allow-origin", from); res.setHeader("access-control-allow-headers", "content-type"); }
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    try {
      // The film studio (film/studio.mjs) runs inside this server and answers for its own pages.
      if (globalThis.__studio?.(req, res, url)) return;
      if (req.method === "POST" && p === "/save") {
        const name = (url.searchParams.get("name") || "shot.jpg").replace(/[^a-z0-9._-]/gi, "_");
        const dir = (url.searchParams.get("dir") || "").replace(/[^a-z0-9_-]/gi, "");
        const into = dir ? path.join(root, "qa/production/gallery", dir) : shots;
        fs.mkdirSync(into, { recursive: true });
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", () => { fs.writeFileSync(path.join(into, name), Buffer.concat(chunks)); res.writeHead(200).end("ok"); });
        return;
      }
      const json = (v) => res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(v ?? null));
      if (p === "/darkroom") return res.writeHead(200, { "content-type": "text/html", "cache-control": "no-store" }).end(DARKROOM);
      if (p === "/job/next") return json(nextJob(url.searchParams.get("by")));
      if (p === "/job/done") return read(req, (out) => { const j = jobs.get(Number(url.searchParams.get("id"))); if (j) Object.assign(j, { state: out.ok ? "done" : "failed", out }); json(1); });
      if (p === "/job" && req.method === "POST") return read(req, (j) => { const id = ++kept.no; jobs.set(id, { ...j, id, state: "waiting", tries: 0, at: Date.now() }); json({ id }); });
      if (p === "/job") { const j = jobs.get(Number(url.searchParams.get("id"))); return json(j && { state: j.state, out: j.out, ahead: [...jobs.values()].filter((o) => o.id < j.id && (o.state === "waiting" || o.state === "running")).length }); }
      if (p === "/jobs") return json([...jobs.values()].map((j) => [j.id, j.tag, j.state, j.by ?? "", j.out?.why ?? ""]));
      // The policy lets a page profile itself: new Profiler({ sampleInterval: 10, maxBufferSize: 20000 }).
      if (p === "/") return res.writeHead(200, { "content-type": "text/html", "document-policy": "js-profiling" }).end(html("game", "Git City"));
      if (p === "/health") return res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify({ spare }));
      // Empties the browser cache for this address only, so test pages never fill the system drive.
      if (p === "/clear") return res.writeHead(200, { "content-type": "text/html", "clear-site-data": "\"cache\"" }).end("<title>Cleared</title>Test cache cleared");
      if (p === "/stopped") return res.writeHead(200, { "content-type": "text/html" }).end("<title>Stopped</title>Stopped to protect the computer's memory. Spare: " + spare + " MB");
      if (p === "/film") return res.writeHead(200, { "content-type": "text/html" }).end(html("film", "Film"));
      if (p === "/lab") return res.writeHead(200, { "content-type": "text/html", "document-policy": "js-profiling" }).end(html("lab", "Ink lab"));
      if (p === "/style.css") return res.writeHead(200, { "content-type": "text/css", "cache-control": "no-store" }).end(base() + "\n" + sheets.map((f) => fs.readFileSync(path.join(src, f), "utf8")).join("\n"));
      const part = /^\/js\/(game|lab|film)\/(vendor|app)\.js$/.exec(p);
      if (part) return js(bundle("virtual:entry:" + part[1], part[2]));
      if (p === "/worker.js") return js(bundle(inside(root, "/" + url.searchParams.get("entry")), "all"));
      if (p === "/mod.js") return js(wrap(compile(inside(root, "/" + url.searchParams.get("f")))));
      if (p === "/tools.js") return js(["compile.js", "capture.js", "joins.js", "bot.js", "sky.js", "drive.js", "profile.js"].map((f) => fs.readFileSync(path.join(import.meta.dirname, f), "utf8")).join("\n").replaceAll("http://localhost:3999/save", "/save"));
      if (p.startsWith("/live/")) return sendFile(req, res, inside(path.join(root, "qa/ink/tmp/live"), p.slice(5)));
      if (p.startsWith("/repo/")) return sendFile(req, res, inside(root, p.slice(5)));
      if (p.startsWith("/_next/static/")) return sendFile(req, res, inside(path.join(web, ".next/static"), p.slice(13)));
      if (p.startsWith("/api/")) return res.writeHead(503, { "content-type": "application/json" }).end('{"offline":true}');
      return sendFile(req, res, inside(path.join(web, "public"), p));
    } catch (e) {
      console.log(String(e).slice(0, 1500));
      if (!res.headersSent) js(`console.error(${JSON.stringify(String(e).slice(0, 3000))});document.title="Build failed";document.body.innerHTML="<pre>"+${JSON.stringify(String(e).slice(0, 3000).replaceAll("<", "&lt;"))}+"</pre>"`);
    }
  })
  .listen(PORT, "127.0.0.1", () => console.log("test loop on http://localhost:" + PORT));
// It always ends by itself, so a forgotten test server cannot keep the memory.
const MINUTES = Number(process.env.LOOP_MINUTES ?? 110);
setTimeout(() => (console.log("stopped by itself after " + MINUTES + " minutes"), process.exit(0)), MINUTES * 60000);

if (process.argv.includes("--check")) {
  const t = performance.now(), all = graph("virtual:entry:game");
  console.log(all.length, "files", (all.reduce((n, m) => n + m.code.length, 0) / 1e6).toFixed(1), "MB", Math.round(performance.now() - t), "ms", Math.round(process.memoryUsage().rss / 1e6), "MB memory");
  process.exit(0);
}
