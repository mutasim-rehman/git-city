// Plays the game in a hidden browser that stays open between runs, so trying something takes seconds, not minutes.
// Needs loop.mjs (or a release build) to be running.
//
//   node act.mjs start [http://localhost:3100/]     opens the browser and enters the game
//   node act.mjs run steps.mjs [more words]         runs `export default async (t) => {...}` from that file
//   node act.mjs stop                               closes it
//
// In the steps: await t.run("return northstarProbe()") runs code in the page, t.press("KeyF") taps a key, t.hold("KeyW", 900)
// keeps it down, t.shot("name") saves qa/ink/tmp/act/name.jpg, t.go(x, z, yaw, hour, weather) moves the car, t.wait(ms),
// t.look([x,y,z, x,y,z]) puts the camera anywhere (null gives it back), t.says() is the prompt on screen. Errors of the page are listed at the end.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const root = path.resolve(import.meta.dirname, "../../../.."), tmp = path.join(root, "qa/ink/tmp"), out = path.join(tmp, "act"), DEBUG = Number(process.env.DEBUG_PORT ?? 9351), note = path.join(tmp, `act-${DEBUG}.json`);
const CHROME = [process.env.FILM_BROWSER, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => f && fs.existsSync(f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), [what, arg, ...rest] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
if (what === "stop") {
  if (fs.existsSync(note)) { const { pid } = JSON.parse(fs.readFileSync(note, "utf8")); process.platform === "win32" ? spawnSync("taskkill", ["/pid", String(pid), "/t", "/f"], { windowsHide: true }) : process.kill(pid); fs.rmSync(note); }
  console.log("closed"); process.exit(0);
}
if (what === "start") {
  const profile = path.join(tmp, "act-profile-" + DEBUG);
  fs.rmSync(profile, { recursive: true, force: true });
  const kid = spawn(CHROME, ["--headless=new", "--user-data-dir=" + profile, "--remote-debugging-port=" + DEBUG, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-networking", "--disable-component-update", "--mute-audio", "--ignore-gpu-blocklist", "--disable-renderer-backgrounding", "--window-size=1280,800", "about:blank"], { stdio: "ignore", windowsHide: true, detached: true });
  kid.unref(); fs.writeFileSync(note, JSON.stringify({ pid: kid.pid }));
}
let target;
for (let i = 0; !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find((t) => t.type === "page"); } catch {} if (i > 40) { console.log("no browser: run `act.mjs start` first"); process.exit(1); } if (!target) await sleep(300); }
const wire = new WebSocket(target.webSocketDebuggerUrl), open = new Map(), wrong = [];
await new Promise((r, no) => { wire.onopen = r; wire.onerror = no; });
let id = 0;
const send = (method, params = {}) => new Promise((yes, no) => { open.set(++id, [yes, no]); wire.send(JSON.stringify({ id, method, params })); });
wire.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { const [yes, no] = open.get(m.id); open.delete(m.id); return m.error ? no(Error(m.error.message)) : yes(m.result); }
  if (m.method === "Runtime.exceptionThrown") wrong.push("error: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 400));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") { const said = m.params.args.map((a) => a.value ?? a.description ?? "").join(" "); if (!/ANALYTICS|Failed to fetch/.test(said)) wrong.push("console: " + said.slice(0, 400)); }
};
const run = async (code) => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const NUM = { ShiftLeft: 16, Space: 32, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const key = (type, code) => send("Input.dispatchKeyEvent", { type, code, key: code.replace("Key", "").toLowerCase(), windowsVirtualKeyCode: NUM[code] ?? code.charCodeAt(3) });
const t = {
  run, wait: sleep, args: rest, key,
  press: async (c) => { await key("rawKeyDown", c); await sleep(90); await key("keyUp", c); await sleep(350); },
  hold: async (c, ms) => { for (const k of [c].flat()) await key("rawKeyDown", k); await sleep(ms); for (const k of [c].flat()) await key("keyUp", k); await sleep(120); },
  shot: async (name) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 }), f = path.join(out, name + ".jpg"); fs.writeFileSync(f, Buffer.from(data, "base64")); console.log("picture", f.replaceAll("\\", "/")); },
  go: async (x, z, yaw = 0, hour = 16.4, weather = 0) => { await run(`window.__view=undefined;northstarSet(${x},${z},${hour},${weather},"high",${yaw})`); await sleep(1200); },
  look: (v) => run(`window.__view=${v ? JSON.stringify(v) : "undefined"}`),
  probe: () => run("return northstarProbe()"),
  says: () => run(`return document.querySelector(".post-help")?.innerText??""`),
};
let bad = 0;
try {
  await Promise.all(["Runtime", "Page"].map((d) => send(d + ".enable")));
  if (what === "start") {
    await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: arg ?? "http://localhost:3100/" });
    await sleep(3000);
    for (let i = 0; i < 100 && !(await run("return document.querySelectorAll('button').length>0")); i++) await sleep(500);
    await run(fs.readFileSync(path.join(import.meta.dirname, "capture.js"), "utf8"));
    const began = Date.now();
    await run("await window.__enter()");
    await run("for(let i=0;i<900&&!(window.__scene&&window.northstarProbe);i++)await new Promise(r=>setTimeout(r,100));if(!window.__scene)throw Error('no picture')");
    console.log("playing after", ((Date.now() - began) / 1000).toFixed(0), "s");
  } else await (await import(pathToFileURL(path.resolve(arg)).href + "?" + Date.now())).default(t);
} catch (e) { bad = 1; console.log("FAILED: " + (e?.stack ?? e)); try { await t.shot("wrong"); } catch {} }
for (const w of new Set(wrong)) console.log(w);
process.exit(bad);
