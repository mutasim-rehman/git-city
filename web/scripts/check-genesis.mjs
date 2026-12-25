/**
 * Checks Genesis Heights after a change to RESIDENCES, to the hill or to the city's lists:
 * who lives where, whether the plots are clear of each other and of the roads, whether
 * every gate can be driven to, and whether search finds every owner.
 *   cd web && node --no-warnings --import ./scripts/map/hook.mjs scripts/check-genesis.mjs
 * It reads the files in public/ and never the live database. It ends with code 1 if something is wrong.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const files = join(import.meta.dirname, "../public");
/** What the live list answers. Null is the usual test server, which has none. */
let live = null;
globalThis.fetch = async (url) => {
  if (String(url).startsWith("/api/")) return live ? new Response(JSON.stringify(live)) : new Response(null, { status: 204 });
  const file = join(files, String(url));
  return existsSync(file) ? new Response(readFileSync(file)) : new Response(null, { status: 404 });
};

const { RESIDENCES, PAD, GROUNDS, residenceOf } = await import("@/lib/city/genesis");
const { HILL, awayFrom, gateOf, landing, outside, residenceAt } = await import("@/lib/city/genesis/homes");
const { loadWorld } = await import("@/lib/district/world");
const { computeCityLayout } = await import("@/lib/city/layout");
const { streets } = await import("@/lib/city/junctions");
const { createGridRoadGraph, nearestRoadNode, snapToDrivingLane } = await import("@/game/world/RoadGraph");
const { aStar } = await import("@/game/routing/aStar");
const { address, lookUp, residents } = await import("@/game/directions");
const { ground } = await import("@/game/airspace");

const wrong = [], fail = (key, what) => { wrong.push([key, what]); return "NO"; };
const { abs, cos, hypot, max, min, sin } = Math;

/* ---- who lives where ---- */
const flats = (lots) => { const at = new Map(); lots.forEach((lot, i) => lot.workspaces.forEach((w) => at.set(w.person.username.toLowerCase(), [i, lot.id, lot.communityName, w.start].join("|")))); return at; };
const roster = readFileSync(join(files, "world", HILL.city, "roster.csv"), "utf8").trim().split("\n").slice(1).map((l) => l.split(",")[0].toLowerCase());
const listed = (r) => roster.filter((u) => u === r.owner.toLowerCase()).length;

let city, moved = 0, people = 0;
for (const name of ["islamabad", "lahore", "karachi"]) {
  const [before, after] = [await loadWorld(name, false, false), await loadWorld(name, false)].map((lots) => ({ at: flats(lots), plan: computeCityLayout(lots) }));
  for (const [who, home] of before.at) if (!(name === HILL.city && residenceOf(who))) { people++; if (after.at.get(who) !== home) moved++; }
  const same = before.plan.buildings.length === after.plan.buildings.length && before.plan.buildings.every((b, i) => { const c = after.plan.buildings[i]; return b.id === c.id && b.x === c.x && b.z === c.z && b.height === c.height && b.floors === c.floors; });
  if (!same) fail(name, "the buildings in town changed");
  if (name === HILL.city) city = after.plan;
  else if (after.plan.homes?.length) fail(name, "this city has nobody on the hill, yet homes were handed out");
}
if (moved) fail("town", moved + " other people changed address");
if (new Set(RESIDENCES.map((r) => r.owner.toLowerCase())).size !== RESIDENCES.length) fail("list", "an owner has two homes");
if (new Set(RESIDENCES.map((r) => r.key)).size !== RESIDENCES.length) fail("list", "two homes share a key");

/* ---- plots and roads ---- */
const plot = (r, more = 0) => ({ x: r.x, z: r.z, width: PAD[r.tier][0] * 2 + more, depth: PAD[r.tier][1] * 2 + more, rotationY: r.yaw });
const corners = (r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => outside(r, i * PAD[r.tier][0], j * PAD[r.tier][1]));
/** The space between two plots, along the line that parts them best. */
function gap(a, b) {
  const A = corners(a), B = corners(b);
  return max(...[a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2].map((t) => { const on = (P) => P.map(([x, z]) => x * cos(t) - z * sin(t)), p = on(A), q = on(B); return max(min(...q) - max(...p), min(...p) - max(...q)); }));
}
const roads = streets().streets.map((s) => ({ id: s.id, half: s.hw, pts: s.pts }));
/** The nearest edge of a road that is not the home's own way in, and which road it is. */
function roadside(r) {
  let best = [Infinity, ""];
  const own = r.tier === "palace" ? /^palaceway/ : new RegExp("^drive-" + r.key + "$");
  for (const s of roads) if (!own.test(s.id)) for (let i = 1; i < s.pts.length; i++) {
    const [ax, , az] = s.pts[i - 1], [bx, , bz] = s.pts[i], n = Math.ceil(hypot(bx - ax, bz - az) / 2);
    if (min(hypot(ax - r.x, az - r.z), hypot(bx - r.x, bz - r.z)) > 260 + n * 2) continue;
    for (let k = 0; k <= n; k++) { const d = awayFrom(plot(r), ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n) - s.half; if (d < best[0]) best = [d, s.id]; }
  }
  return best;
}

/* ---- the way there ---- */
const graph = createGridRoadGraph(city), middle = nearestRoadNode(graph, 0, 320);
function drive(r) {
  const gate = gateOf(r), lane = snapToDrivingLane(graph, gate.x, gate.z), path = aStar(graph, middle, nearestRoadNode(graph, lane.x, lane.z)), at = path.map((id) => graph.nodes.get(id));
  const long = at.reduce((sum, p, i) => (i ? sum + hypot(p.x - at[i - 1].x, p.z - at[i - 1].z) : 0), 0), last = at.at(-1);
  return { long, short: last ? hypot(last.x - gate.x, last.z - gate.z) : Infinity, off: hypot(lane.x - gate.x, lane.z - gate.z), rise: abs(ground(gate.x, gate.z) - r.y) };
}
/** Is something solid in the way of a car between the road and the plot? */
function blocked(r) {
  const deep = PAD[r.tier][1];
  return (GROUNDS[r.key]?.solids ?? []).some(([x, z, w, d, h, turn = 0, foot = 0]) => {
    if (foot > 3 || h < 0.35) return false;
    // A car is 4 wide. Try points along the last few metres of the driveway.
    for (let v = deep - 5; v <= deep + 11; v++) for (let u = -2; u <= 2; u++) { const a = r.gate + u - x, b = v - z, c = cos(turn), s = sin(turn); if (abs(a * c - b * s) < w && abs(a * s + b * c) < d) return true; }
    return false;
  });
}

/* ---- search ---- */
const book = residents([...city.buildings, ...(city.homes ?? [])]);
const finds = (text, r, place) => { const rows = lookUp(book, text), i = rows.findIndex((p) => p.building?.home === r.key); return i >= 0 && i <= place && rows[i].building.communityName === HILL.name + " · " + r.title && rows[i].name === (r.guest ?? "@" + r.owner); };
function search(r) {
  const n = r.owner, part = n.slice(0, max(4, Math.ceil(n.length * 0.6)));
  for (const [text, place] of [[n, 0], [n.toUpperCase(), 0], ["@" + n.toLowerCase(), 0], [part, 14], [n.slice(-5).toLowerCase(), 14], [r.title, 14], ...(r.guest ? [[r.guest, 0], [r.guest.toLowerCase(), 0]] : [])]) if (!finds(text, r, place)) return text;
  return "";
}

const rows = [];
for (const r of RESIDENCES) {
  const me = r.owner.toLowerCase(), homes = (city.homes ?? []).filter((h) => h.workspaces.some((w) => w.person.username.toLowerCase() === me)), lines = listed(r);
  const list = r.guest ? (lines ? fail(r.key, "marked guest, but on the city's list") : "guest") : lines === 1 ? "yes" : fail(r.key, r.owner + " is on the city's list " + lines + " times");
  const one = homes.length === 1 && homes[0].home === r.key && residenceAt(homes[0]) === r ? "yes" : fail(r.key, r.owner + " has " + homes.length + " homes on the hill");
  const left = city.buildings.some((b) => b.workspaces.some((w) => w.person.username.toLowerCase() === me)) ? fail(r.key, r.owner + " still has a flat in town") : "yes";
  const near = RESIDENCES.filter((o) => o !== r).map((o) => [gap(r, o), o.key]).sort((a, b) => a[0] - b[0])[0] ?? [Infinity, ""], road = roadside(r), way = drive(r), miss = search(r);
  if (near[0] < 1) fail(r.key, "its plot runs into " + near[1]);
  if (road[0] < -0.05) fail(r.key, "its plot runs into the road " + road[1]);
  if (!(way.short < 12) || way.off > 2) fail(r.key, "no road leads to its gate");
  if (blocked(r)) fail(r.key, "something solid stands in its driveway");
  if (way.rise > 3.5) fail(r.key, "the gate stands " + way.rise.toFixed(1) + " above or below the plot");
  if (miss) fail(r.key, 'search does not find it with "' + miss + '"');
  rows.push([r.title, address(homes[0] ?? { username: r.owner, x: 0, z: 0 }).name, r.tier, list, one, left, near[0].toFixed(0), road[0].toFixed(1), way.long.toFixed(0), miss ? "NO" : "yes"]);
}
/* ---- two homes are the palace's nearest neighbours, by road and in a straight line ---- */
const crown = RESIDENCES.find((r) => r.tier === "palace"), beside = ["noor", "gulmohar"], others = RESIDENCES.filter((r) => r !== crown), node = (r) => nearestRoadNode(graph, gateOf(r).x, gateOf(r).z);
const byRoad = (r) => aStar(graph, node(crown), node(r)).map((id) => graph.nodes.get(id)).reduce((sum, p, i, at) => (i ? sum + hypot(p.x - at[i - 1].x, p.z - at[i - 1].z) : 0), 0);
for (const [how, far] of [["by road", byRoad], ["in a straight line", (r) => hypot(r.x - crown.x, r.z - crown.z)]]) {
  const order = others.map((r) => [far(r), r.key]).sort((a, b) => a[0] - b[0]);
  console.log("Nearest to the palace " + how + ": " + order.slice(0, 3).map(([d, key]) => key + " " + d.toFixed(0)).join(", "));
  if (order.slice(0, beside.length).some(([, key]) => !beside.includes(key))) fail("neighbours", beside.join(" and ") + " should be nearest to the palace " + how + ", not " + order[0][1] + " and " + order[1][1]);
}

const all = lookUp(book, HILL.name).filter((p) => p.building.home);
if (all.length !== RESIDENCES.length) fail("search", '"' + HILL.name + '" finds ' + all.length + " of " + RESIDENCES.length + " homes");

/* ---- the palace pad, and a live list from before the owners were added ---- */
const spot = landing(), palace = RESIDENCES.find((r) => r.tier === "palace");
if (palace && (!spot || awayFrom(plot(palace, -22), spot.x, spot.z) > 0)) fail("helipad", "it does not fit on the palace plot");
live = readFileSync(join(files, "world", HILL.city, "roster.csv"), "utf8").trim().split("\n").slice(1, 400).map((l) => l.split(",")[0]).filter((u) => !residenceOf(u)).map((Username) => ({ Username, "Public Repos": "3", Commits: "9" }));
const late = await loadWorld(HILL.city, false), up = late.filter((b) => b.home);
if (up.length !== RESIDENCES.length || up.some((b) => !b.guest && !b.publicRepos)) fail("live list", "owners it does not know lose their home or their numbers");

const head = ["home", "owner", "tier", "on list", "one home", "left town", "next plot", "road edge", "drive", "found"], wide = head.map((h, i) => max(h.length, ...rows.map((r) => r[i].length)));
for (const r of [head, ...rows]) console.log(r.map((c, i) => c.padEnd(wide[i])).join("  "));
console.log("\n" + (people - moved).toLocaleString("en") + " of " + people.toLocaleString("en") + " other people kept their address, in three cities.");
console.log(wrong.length ? "\nWrong:\n" + wrong.map(([k, w]) => "  " + k + ": " + w).join("\n") : "All good.");
process.exit(wrong.length ? 1 : 0);
