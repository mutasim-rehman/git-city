// Films every shot of the cut list, one after another. Pictures go to film/out/takes.
//   node film/roll.mjs                      all shots, full size
//   node film/roll.mjs --draft              small and quick, to judge the movement (takes named d-<shot>)
//   node film/roll.mjs s05 s06 --draft      only these
//   node film/roll.mjs --4k                 3840 wide (takes named <shot>-4k)
// A shot in the cut list can ask for more spots on the lens ("points"), for bright things far out of focus.
// The studio has to be open: node film/shoot.mjs open
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { FILM } from "./tools.mjs";
const args = process.argv.slice(2), draft = args.includes("--draft"), big = args.includes("--4k"), only = args.filter((a) => !a.startsWith("--"));
const cut = JSON.parse(fs.readFileSync(path.join(FILM, "cut.json"), "utf8")), extra = draft ? 0 : 4;
const look = draft ? ["--w", "960", "--m", "4", "--p", "2"] : big ? ["--w", "3840", "--m", "12", "--p", "3"] : ["--w", "1920", "--m", "16", "--p", "3"];
const began = Date.now(), wrong = [];
for (const s of cut.shots.flatMap((q) => (q.clean ? [q, { ...q, take: q.clean }] : [q]))) {
  if (only.length && !only.includes(s.take)) continue;
  const name = draft ? "d-" + s.take : big ? s.take + "-4k" : s.take;
  const r = spawnSync(process.execPath, [path.join(FILM, "shoot.mjs"), "take", s.take, "--from", "0", "--to", String(s.from + s.frames + extra), ...look.slice(0, -1), String(draft ? 2 : (s.points ?? 3)), "--name", name, "--limit", "1500"], { encoding: "utf8" });
  console.log(`${name}: ${(r.stdout + r.stderr).trim().split("\n").join(" | ").slice(0, 400)}`);
  if (r.status) wrong.push(name);
}
console.log(`${((Date.now() - began) / 1000).toFixed(0)} s${wrong.length ? ", not good: " + wrong.join(" ") : ", all good"}`);
process.exit(wrong.length ? 1 : 0);
