// Plays the release build by itself, in a hidden browser of its own, and reports what went wrong.
//   sh qa/production/gallery/tools/build.sh                 first, makes the build
//   node qa/production/gallery/tools/play.mjs               then plays it for about a minute and a half
// It starts the game with a dead database address, enters it like a new player, visits the places below, measures the
// time for one picture (1280 x 800, High), drives with real keys and lists every error the browser reports.
// Pictures go to qa/ink/tmp/play. Nothing is left running.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "../../../.."), out = path.join(root, "qa/ink/tmp/play"), PORT = Number(process.env.PORT ?? 3190), DEBUG = 9341;
const CHROME = [process.env.FILM_BROWSER, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => f && fs.existsSync(f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });

const kids = [];
const end = (code) => { for (const k of kids) process.platform === "win32" ? spawnSync("taskkill", ["/pid", String(k.pid), "/t", "/f"], { windowsHide: true }) : k.kill(); process.exit(code); };
process.on("SIGINT", () => end(1));

// The same settings as build.sh: no live service is ever called.
const env = { ...process.env, TEMP: path.join(root, "qa/ink/tmp"), TMP: path.join(root, "qa/ink/tmp"), NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_RENDER_TEST: "1", NEXT_PUBLIC_INK_PREVIEW: "1", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9", NEXT_PUBLIC_SUPABASE_ANON_KEY: "offline-audit", SUPABASE_SERVICE_ROLE_KEY: "offline-audit" };
kids.push(spawn(process.execPath, ["--max-old-space-size=512", "node_modules/next/dist/bin/next", "start", "-H", "localhost", "-p", String(PORT)], { cwd: path.join(root, "web"), env, stdio: "ignore", windowsHide: true }));
for (let i = 0; ; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} if (i > 60) { console.log("the server did not start"); end(1); } await sleep(500); }

const profile = path.join(root, "qa/ink/tmp/play-profile");
fs.rmSync(profile, { recursive: true, force: true });
kids.push(spawn(CHROME, ["--headless=new", "--user-data-dir=" + profile, "--remote-debugging-port=" + DEBUG, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-networking", "--disable-component-update", "--mute-audio", "--ignore-gpu-blocklist", "--disable-renderer-backgrounding", "--window-size=1280,800", "about:blank"], { stdio: "ignore", windowsHide: true }));
let target;
for (let i = 0; !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find((t) => t.type === "page"); } catch {} if (i > 40) { console.log("the browser did not start"); end(1); } await sleep(300); }
const wire = new WebSocket(target.webSocketDebuggerUrl), open = new Map(), wrong = [];
await new Promise((r, no) => { wire.onopen = r; wire.onerror = no; });
let id = 0;
const send = (method, params = {}) => new Promise((yes, no) => { open.set(++id, [yes, no]); wire.send(JSON.stringify({ id, method, params })); });
wire.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { const [yes, no] = open.get(m.id); open.delete(m.id); return m.error ? no(Error(m.error.message)) : yes(m.result); }
  if (m.method === "Runtime.exceptionThrown") wrong.push("error: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") { const said = m.params.args.map((a) => a.value ?? a.description ?? "").join(" "); if (!/ANALYTICS.*Failed to fetch/.test(said)) wrong.push("console: " + said.slice(0, 300)); }
  // The dead database address is meant to fail.
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/127\.0\.0\.1:9\b/.test((m.params.entry.url ?? "") + m.params.entry.text)) wrong.push("log: " + m.params.entry.text.slice(0, 200) + " " + (m.params.entry.url ?? ""));
};
const run = async (code) => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const picture = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 90 }); fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from(data, "base64")); };
const key = (type, code) => send("Input.dispatchKeyEvent", { type, code, key: code.replace("Key", "").toLowerCase(), windowsVirtualKeyCode: code.startsWith("Key") ? code.charCodeAt(3) : { ShiftLeft: 16, Space: 32 }[code] });

try {
  await Promise.all(["Runtime", "Log", "Page"].map((d) => send(d + ".enable")));
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `http://localhost:${PORT}/` });
  await sleep(4000);
  await run(fs.readFileSync(path.join(import.meta.dirname, "capture.js"), "utf8") + ";" + fs.readFileSync(path.join(import.meta.dirname, "profile.js"), "utf8"));
  const began = Date.now();
  await run("await window.__enter()");
  console.log("entered in", ((Date.now() - began) / 1000).toFixed(1), "s, on", await run('const g=document.createElement("canvas").getContext("webgl2"),e=g.getExtension("WEBGL_debug_renderer_info");return g.getParameter(e.UNMASKED_RENDERER_WEBGL)'));
  // The first picture waits until every shader is built. In a new browser that is the longest wait a player ever has.
  await run("for(let i=0;i<600&&!window.__scene;i++)await new Promise(r=>setTimeout(r,100));if(!window.__scene)throw Error('no picture after a minute')");
  console.log("first picture after", ((Date.now() - began) / 1000).toFixed(1), "s");

  // name, hour, weather (3 = rain), free view [from, to] or null for the player's own view from place `at`.
  const TOUR = [
    ["avenue", 16.75, 0, null, [0, -200, 0]], ["bazaar-night", 21, 0, null, [55, -1155, -1.5708]], ["bazaar-rain", 21, 3, null, [55, -1155, -1.5708]],
    ["star-over-the-city", 20.5, 0, [0, 60, 700, 0, 100, 0]], ["falls", 16.4, 0, [-960, 112, -1794, -960, 120, -1900]], ["train", 16.4, 0, [640, 24, -1720, 690, 22, -1640]], ["kites", 16.75, 0, [0, 30, 420, 60, 60, 0]],
  ];
  for (const [name, hour, weather, view, at] of TOUR) {
    if (view) { const [x, , z, a, , b] = view, l = Math.hypot(a - x, b - z) || 1; await run(`northstarSet(${x - ((a - x) / l) * 34},${z - ((b - z) / l) * 34},${hour},${weather},"high",${Math.atan2(-(a - x), -(b - z))});window.__view=${JSON.stringify(view)}`); }
    else await run(`window.__view=undefined;northstarSet(${at[0]},${at[1]},${hour},${weather},"high",${at[2]})`);
    await sleep(weather ? 14000 : 3500);
    const gpu = await run("return JSON.stringify(await window.__gpu(2500))"), gaps = await run("const g=[];let a=performance.now();await new Promise(r=>{const t=()=>{const n=performance.now();g.push(n-a);a=n;g.length<120?requestAnimationFrame(t):r()};requestAnimationFrame(t)});g.sort((x,y)=>x-y);return [g[60],g[114]].map(v=>v.toFixed(1)).join(' ms, slowest of twenty ')+' ms'");
    await picture(name);
    console.log(name.padEnd(20), "middle frame", gaps, "|", String(gpu).slice(0, 170));
  }
  // A short drive with real keys: off, round a bend, brake.
  await run('window.__view=undefined;northstarSet(0,-200,16.75,0,"high",0)'); await sleep(3000);
  const from = await run("const p=northstarProbe().pose;return [p.x,p.z]");
  await key("rawKeyDown", "KeyW"); await sleep(5000); const fast = await run("return northstarProbe().pose.speed"); await picture("drive");
  await key("rawKeyDown", "KeyD"); await sleep(700); await key("keyUp", "KeyD"); await sleep(1500); await key("keyUp", "KeyW"); await key("rawKeyDown", "Space"); await sleep(2500); await key("keyUp", "Space");
  const to = await run("const p=northstarProbe().pose;return [p.x,p.z,p.speed]");
  console.log(`drive: ${Math.hypot(to[0] - from[0], to[1] - from[1]).toFixed(0)} units, top speed ${Math.abs(fast).toFixed(1)}, after the brake ${Math.abs(to[2]).toFixed(1)}`);
} catch (e) { wrong.push("the test itself: " + (e?.stack ?? e)); try { await picture("wrong"); } catch {} }
const list = [...new Set(wrong)];
console.log(list.length ? `${list.length} problems:\n  ` + list.join("\n  ") : "no errors");
end(list.length ? 1 : 0);
