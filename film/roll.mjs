// Films every shot of the cut list, one after another. Pictures go to film/out/takes.
//   node film/roll.mjs                      all shots, full size
//   node film/roll.mjs --draft              small and quick, to judge the movement (takes named d-<shot>)
//   node film/roll.mjs s05 s06 --draft      only these
//   node film/roll.mjs --4k                 3840 wide (takes named <shot>-4k)
// A shot in the cut list can ask for more spots on the lens ("points"), for bright things far out of focus,
// and for more slices of time in every frame ("moments"), for things that rush past close to the camera.
// The studio has to be open: node film/shoot.mjs open
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { FILM } from "./tools.mjs";
const all = process.argv.slice(2), ci = all.indexOf("--cut"), list = ci < 0 ? path.join(FILM, "cut.json") : path.resolve(all[ci + 1]), args = all.filter((_, i) => ci < 0 || (i !== ci && i !== ci + 1)), draft = args.includes("--draft"), big = args.includes("--4k"), only = args.filter((a) => !a.startsWith("--"));
const cut = JSON.parse(fs.readFileSync(list, "utf8")), extra = draft ? 0 : 4;
const wide = draft ? 960 : big ? 3840 : 1920, slices = (s) => (draft ? 4 : Math.round((s.moments ?? 16) * (big ? 0.75 : 1))), spots = (s) => (draft ? 2 : (s.points ?? 3));
// Other programs need memory too. A take waits up to ten minutes until there is room for it.
const need = (big ? 3 : 1.5) * 2 ** 30, rest = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const room = () => { for (let i = 0; i < 120 && os.freemem() < need; i++) { if (!i) console.log(`waiting for memory, ${(os.freemem() / 2 ** 30).toFixed(1)} GB free`); rest(5000); } };
const began = Date.now(), wrong = [];
for (const s of cut.shots.flatMap((q) => (q.clean ? [q, { ...q, take: q.clean }] : [q]))) {
  if (only.length && !only.includes(s.take)) continue;
  room();
  const name = draft ? "d-" + s.take : big ? s.take + "-4k" : s.take;
  const r = spawnSync(process.execPath, [path.join(FILM, "shoot.mjs"), "take", s.take, "--from", "0", "--to", String(s.from + s.frames + extra), "--w", String(wide), "--m", String(slices(s)), "--p", String(spots(s)), "--name", name, "--limit", "1500"], { encoding: "utf8" });
  console.log(`${name}: ${(r.stdout + r.stderr).trim().split("\n").join(" | ").slice(0, 400)}`);
  if (r.status) wrong.push(name);
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s${wrong.length ? ", not good: " + wrong.join(" ") : ", all good"}`);
process.exit(wrong.length ? 1 : 0);
