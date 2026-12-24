// Asks the darkroom for pictures and waits for them. Needs loop.mjs running and a page open on /darkroom.
//
//   node shoot.mjs tag=hos1 place=hospital front=8,3.4,62,-4,8,10 air=44,46,70,-4,2,-8 night@20.4=8,3.4,62,-4,8,10
//   node shoot.mjs tag=w1 scene=world at=1140,0 near=90 wait=9000 street=1249,3.1,-160,1249,3.4,-100
//   node shoot.mjs tag=g1 game=1 gate@16.4=0,60,-560,0,40,-900 rain@20.4@3=0,3.4,-200,0,8,-700
//
// tag names the files. place=X means scene=place&is=X. Anything with six numbers is a picture: camera x,y,z, then the
// point it looks at. After an @ comes the hour, and in the game after a second @ the weather (0 clear, 1 cloud, 2 fog,
// 3 rain, 4 snow). In the lab hour=, rain=, snow=, mist=, cloud=, wet= set the air for the whole page. d=2|1|0 is the
// level of detail. Every picture goes to qa/ink/tmp/shots/<tag>-<name>.jpg, and all of them together to <tag>.jpg.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "../../../.."), tmp = path.join(root, "qa/ink/tmp");
const port = process.env.PORT || fs.readFileSync(path.join(tmp, "port.txt"), "utf8").trim(), at = "http://localhost:" + port;
const ask = new URLSearchParams(), shots = [];
let tag = "shot", game = false, wait = 6000, w = 1280, h = 800, sheet = true, limit = 0, first = null;
for (const arg of process.argv.slice(2)) {
  const i = arg.indexOf("="), key = arg.slice(0, i), value = arg.slice(i + 1), nums = value.split(",").map(Number);
  if (key === "tag") tag = value;
  else if (key === "game") game = value !== "0";
  else if (key === "wait") wait = Number(value);
  else if (key === "limit") limit = Number(value) * 1000;
  else if (key === "size") [w, h] = value.split("x").map(Number);
  else if (key === "sheet") sheet = value !== "0";
  else if (key === "place" || key === "home") { ask.set("scene", key); ask.set("is", value); }
  else if (nums.length === 6 && nums.every(Number.isFinite)) { const [name, hour, weather] = key.split("@"); shots.push({ name, view: nums, hour: hour ? Number(hour) : null, weather: weather ? Number(weather) : 0 }); first ??= nums; }
  else ask.set(key, value);
}
if (!shots.length) { console.log("no pictures asked for: give name=x,y,z,lookX,lookY,lookZ"); process.exit(2); }
if (!game) ask.set("view", first.join(",")); else if (!ask.has("sandbox")) ask.set("sandbox", "1");
ask.set("v", String(Date.now() % 1e6));
const wet = shots.filter((s) => s.weather).length;
const job = {
  tag, game, wait, w, h, page: (game ? "/?" : "/lab?") + ask, limit: limit || (game ? 100000 + shots.length * 7000 + wet * 30000 : 60000 + wait + shots.length * 5000),
  shots: shots.map((s) => (game ? [s.name, s.hour ?? 16.4, s.weather, s.view] : s.hour === null ? [s.name, s.view] : [s.name, s.view, { hour: s.hour }])),
};
const get = async (url, init) => { for (let i = 0; ; i++) try { return await (await fetch(at + url, init)).json(); } catch (e) { if (i > 5) { console.log("the test server on port " + port + " does not answer: " + e.message); process.exit(3); } await new Promise((r) => setTimeout(r, 1500)); } };
const { id } = await get("/job", { method: "POST", body: JSON.stringify(job) }), began = Date.now();
let j, told = -1;
for (;;) {
  j = await get("/job?id=" + id);
  if (!j || j.state === "done" || j.state === "failed") break;
  if (j.ahead !== told && j.state === "waiting" && j.ahead) console.log("waiting behind " + (told = j.ahead));
  // Pictures that take very long are picked up later: the files are saved all the same.
  if (Date.now() - began > 560000) { console.log("still not done, look for " + tag + "-*.jpg later"); process.exit(4); }
  await new Promise((r) => setTimeout(r, 700));
}
const out = j?.out ?? {}, files = (out.files ?? []).map((f) => path.join(tmp, "shots", f)).filter((f) => fs.existsSync(f));
if (out.count) console.log(JSON.stringify(out.count));
if (!out.ok) console.log("FAILED: " + (out.why ?? "lost"));
for (const e of out.errors ?? []) console.log("page error: " + e);
for (const f of files) console.log(f.replaceAll("\\", "/"), Math.round(fs.statSync(f).size / 1024) + " KB" + (fs.statSync(f).size < 9000 ? "  BLACK, take it again" : ""));
if (sheet && files.length > 1) console.log("all together: " + execFileSync("node", [path.join(import.meta.dirname, "sheet.cjs"), path.join(tmp, "shots", tag + ".jpg"), files.length > 6 ? "3" : "2", files.length > 6 ? "620" : "900", ...files]).toString().trim().replaceAll("\\", "/"));
console.log(Math.round((Date.now() - began) / 1000) + " s");
process.exit(out.ok ? 0 : 1);
