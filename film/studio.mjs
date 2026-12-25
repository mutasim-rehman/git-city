// The film studio. It serves the game's own source to a hidden browser, hands it one
// order after another and writes down what comes back: stills, or a take frame by frame.
//
//   node film/studio.mjs            starts the studio on http://localhost:3180 and its browser
//   node film/shoot.mjs still ...   asks it for pictures (see shoot.mjs)
//
// Nothing here records a screen. The browser draws each frame off the screen, as slowly
// as it needs to, and sends the finished numbers.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { FFMPEG, OUT, PORT, root } from "./tools.mjs";

const stills = path.join(OUT, "stills"), takes = path.join(OUT, "takes"), profile = path.join(OUT, "browser");
for (const d of [stills, takes, profile, path.join(OUT, "tmp")]) fs.mkdirSync(d, { recursive: true });
process.env.TEMP = process.env.TMP = path.join(OUT, "tmp");
process.env.PORT = String(PORT);
process.env.LOOP_MINUTES ??= "240";

const orders = new Map(); let count = 0, page = 0;
const body = (req, then) => { const parts = []; req.on("data", (c) => parts.push(c)); req.on("end", () => then(Buffer.concat(parts))); };
const json = (res, v) => res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }).end(JSON.stringify(v ?? null));

/** Frames may arrive out of turn. They go into the file in order. The file gets its name when it is whole, so a take that fails leaves the one before it alone. */
function reel(o) {
  const file = path.join(takes, (o.name ?? o.shot) + ".mkv"), part = file.slice(0, -4) + ".part.mkv";
  // Ten bits a colour, no colour thinning, and so little loss that nobody can see or measure it on a screen.
  // The encoder keeps no pictures in stock. Left to itself it holds back sixteen of them, which is more than two gigabytes in 4K, and the browser needs that room.
  const p = spawn(FFMPEG, ["-y", "-loglevel", "error", "-thread_queue_size", "1", "-f", "rawvideo", "-pix_fmt", "x2bgr10le", "-s", `${o.w}x${o.h}`, "-r", String(o.fps ?? 30), "-i", "-", "-vf", "vflip", "-c:v", "libx264", "-preset", "veryfast", "-crf", o.draft ? "14" : "5", "-pix_fmt", "yuv444p10le", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-g", "15", "-threads", "4", "-x264-params", "sliced-threads=1:rc-lookahead=0:sync-lookahead=0:bframes=0:ref=1", part], { stdio: ["pipe", "ignore", "pipe"], windowsHide: true });
  let next = 0, wrong = ""; const waiting = new Map();
  p.stderr.on("data", (d) => (wrong += d));
  p.stdin.on("error", () => {});
  return {
    file,
    put(i, data) { waiting.set(i, data); let ok = true; while (waiting.has(next)) { ok = p.stdin.write(waiting.get(next)); waiting.delete(next++); } return ok ? Promise.resolve() : new Promise((r) => p.stdin.once("drain", r)); },
    close: (good) => new Promise((r) => { p.on("close", () => { if (good && !wrong) fs.renameSync(part, file); else fs.rmSync(part, { force: true }); r({ frames: next, wrong: wrong.slice(0, 600) }); }); p.stdin.end(); }),
    drop() { p.on("close", () => fs.rmSync(part, { force: true })); p.kill(); },
  };
}

globalThis.__studio = (req, res, url) => {
  const p = url.pathname, id = Number(url.searchParams.get("job")), o = orders.get(id);
  if (p === "/stopped") { console.log("the page stopped itself to save memory. Spare", url.searchParams.get("spare") ?? "", "MB"); page = 0; return false; }
  if (!p.startsWith("/film/")) return false;
  if (p === "/film/next") {
    page = Date.now();
    const n = [...orders.values()].find((x) => x.state === "waiting");
    if (n) { n.state = "running"; n.began = Date.now(); if (n.kind === "take") n.reel = reel(n); }
    json(res, n && { ...n, reel: undefined, state: undefined });
  } else if (p === "/film/frame") body(req, async (data) => { page = Date.now(); if (!o?.reel) return res.writeHead(409).end(); await o.reel.put(Number(url.searchParams.get("i")), data); o.frames = (o.frames ?? 0) + 1; res.writeHead(200).end(); });
  else if (p === "/film/still") body(req, (data) => { page = Date.now(); fs.writeFileSync(path.join(stills, path.basename(url.searchParams.get("name")).replace(/[^\w.-]/g, "_")), data); res.writeHead(200).end(); });
  else if (p === "/film/done") body(req, async (data) => { const out = JSON.parse(data.toString() || "{}"); if (o) { if (o.reel) { out.file = o.reel.file; Object.assign(out, await o.reel.close(out.ok)); if (out.ok && out.wrong) Object.assign(out, { ok: false, why: "the encoder complained" }); } Object.assign(o, { state: out.ok ? "done" : "failed", out, reel: null }); } res.writeHead(200).end(); });
  else if (p === "/film/ask") body(req, (data) => { const n = { ...JSON.parse(data.toString()), id: ++count, state: "waiting" }; orders.set(n.id, n); json(res, { id: n.id }); });
  else if (p === "/film/job") json(res, o && { state: o.state, out: o.out, frames: o.frames ?? 0, ahead: [...orders.values()].filter((x) => x.id < id && (x.state === "waiting" || x.state === "running")).length, page: Date.now() - page });
  else if (p === "/film/say") body(req, (data) => { console.log("page:", data.toString().slice(0, 1500)); res.writeHead(200).end(); });
  else if (p === "/film/reload") { json(res, true); launch(); }
  else if (p === "/film/close") { json(res, true); setTimeout(() => stop(), 100); }
  else return false;
  return true;
};

let browser = null;
const CHROME = [process.env.FILM_BROWSER, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => f && fs.existsSync(f));
function launch() {
  for (const o of orders.values()) if (o.state === "running") { o.reel?.drop(); Object.assign(o, { state: "failed", out: { ok: false, why: "the browser was started again" }, reel: null }); }
  if (browser) { const old = browser; browser = null; if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(old.pid), "/t", "/f"], { windowsHide: true }); else old.kill(); }
  // The old browser may still hold its files for a moment. An old cache does no harm.
  try { fs.rmSync(path.join(profile, "Default", "Cache"), { recursive: true, force: true }); } catch {}
  browser = spawn(CHROME, [
    "--headless=new", "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-sync", "--disable-background-networking", "--disable-component-update", "--mute-audio",
    "--force_high_performance_gpu", "--ignore-gpu-blocklist", "--disable-gpu-watchdog", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows",
    "--disk-cache-size=1", "--js-flags=--max-old-space-size=3500", "--window-size=1100,600", `http://localhost:${PORT}/film`,
  ], { stdio: "ignore", windowsHide: true });
  console.log("browser started, process", browser.pid);
}
function stop() { if (browser) { if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(browser.pid), "/t", "/f"], { windowsHide: true }); else browser.kill(); browser = null; } process.exit(0); }
process.on("SIGINT", stop); process.on("SIGTERM", stop); process.on("exit", () => { if (browser && process.platform === "win32") spawnSync("taskkill", ["/pid", String(browser.pid), "/t", "/f"], { windowsHide: true }); });

// A page that says nothing for a while has died or stopped itself. Orders that wait bring it back.
let born = Date.now();
setInterval(() => {
  const list = [...orders.values()], busy = list.find((o) => o.state === "running"), waits = list.some((o) => o.state === "waiting");
  if (!browser || Date.now() - born < 60000) return;
  if ((busy && Date.now() - Math.max(page, busy.began) > 120000) || (!busy && waits && Date.now() - page > 20000)) { console.log("the page went quiet, starting the browser again"); born = Date.now(); launch(); }
}, 5000).unref();

await import("../qa/production/gallery/tools/loop.mjs");
if (!process.argv.includes("--no-browser")) launch();
