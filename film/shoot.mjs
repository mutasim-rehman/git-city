// Asks the studio for pictures.
//   node film/shoot.mjs still <shot> [seconds,seconds...] [--w 960] [--m 6] [--p 2] [--name x] [--fresh]
//   node film/shoot.mjs take <shot> [--from 0] [--to 30] [--w 1920] [--m 16] [--p 3] [--draft] [--name x]
//   node film/shoot.mjs ask "k.pass.length"      asks the world for a number or a list
//   node film/shoot.mjs open                     starts the studio and leaves it running (log: film/out/studio.log)
//   node film/shoot.mjs ping | reload | close
import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { OUT, PORT, FILM } from "./tools.mjs";
const [kind, shot, ...rest] = process.argv.slice(2), base = `http://localhost:${PORT}`;
const opt = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : Number(process.argv[i + 1]); };
const text = (k) => { const i = process.argv.indexOf("--" + k); return i < 0 ? undefined : process.argv[i + 1]; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (kind === "open") {
  const up = () => fetch(base + "/health").then((r) => r.ok, () => false);
  if (!(await up())) {
    fs.mkdirSync(OUT, { recursive: true });
    const log = fs.openSync(path.join(OUT, "studio.log"), "w");
    spawn(process.execPath, [path.join(FILM, "studio.mjs")], { detached: true, stdio: ["ignore", log, log], windowsHide: true }).unref();
    for (let i = 0; i < 100 && !(await up()); i++) await wait(200);
  }
  console.log((await up()) ? "the studio is open on " + base : "the studio did not start, see film/out/studio.log");
  process.exit(0);
}
if (kind === "reload" || kind === "close") { await fetch(base + "/film/" + kind); process.exit(0); }
// The shot list is read again whenever one of its files changed.
const files = fs.readdirSync(path.join(FILM, "shots")).filter((f) => f.endsWith(".js") && f !== "index.js").sort(), stamp = files.map((f) => f.slice(0, -3) + "." + Math.round(fs.statSync(path.join(FILM, "shots", f)).mtimeMs)).join(",");
const w = opt("w", kind === "take" ? 1920 : 960), h = opt("h", 2 * Math.round((w * 804) / 1920 / 2));
const order = { kind, shot, w, h, fps: opt("fps", 30), moments: opt("m", undefined), points: opt("p", undefined), fresh: process.argv.includes("--fresh"), draft: process.argv.includes("--draft"), name: text("name"), book: `/repo/film/shots/index.js?v=${stamp}` };
if (kind === "still") order.at = rest[0] && !rest[0].startsWith("--") ? rest[0].split(",").map(Number) : [0];
if (kind === "ask") order.code = shot;
if (kind === "take") Object.assign(order, { from: opt("from", undefined), to: opt("to", undefined) });
const { id } = await (await fetch(base + "/film/ask", { method: "POST", body: JSON.stringify(order) })).json(), limit = Date.now() + opt("limit", 540) * 1000;
for (;;) {
  const j = await (await fetch(base + "/film/job?job=" + id)).json();
  if (j.state === "done" || j.state === "failed") {
    const o = j.out;
    if (!o.ok) console.log("FAILED", o.why);
    if (o.said !== undefined) { console.log(o.said); process.exit(0); }
    for (const n of o.names ?? []) console.log(path.join(OUT, "stills", n));
    console.log([o.file && `${o.file} ${o.frames} frames, ${o.ms} ms each`, o.card, o.calls && `${o.calls} calls, ${o.memory.geometries} shapes, ${o.memory.textures} pictures`, `${o.seconds?.toFixed(1)} s`, o.wrong].filter(Boolean).join(" | "));
    for (const e of o.errors ?? []) console.log("ERROR", e.slice(0, 500));
    process.exit(o.ok ? 0 : 1);
  }
  if (Date.now() > limit) { console.log("still", j.state, "after", opt("limit", 540), "s. Frames:", j.frames, "page last seen", j.page, "ms ago. Job", id); process.exit(2); }
  await wait(250);
}
