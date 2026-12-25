/**
 * Step 1 of the illustrated map. Reads the real land, woods and villages of the
 * game and writes them down for draw.mjs.
 *   node --no-warnings --import ./scripts/map/hook.mjs scripts/map/survey.mjs OUT
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2];
mkdirSync(out, { recursive: true });
const { land, surface, urban } = await import("@/lib/city/relief");
const { patch } = await import("@/ink/land/hills");
const { drawCountry } = await import("@/ink/land/country");
const { farm, FARM, plotAt, room } = await import("@/ink/land/zones");
const { GARAGES } = await import("@/lib/city/garages");

// The city: every street, every plot, and the park.
const { streets } = await import("@/lib/city/junctions");
const { parcels } = await import("@/lib/city/sound");
const { QUARTER, TANK, CHANNEL, OVAL, MINAR, parkTrees } = await import("@/lib/city/park");
const { QUAY, LIGHT } = await import("@/lib/city/harbour");
const { landmarks } = await import("@/ink/build/landmarks");
const { WORLD_DESTINATIONS } = await import("@/lib/city/landUse");
const { roofOn, roadPaint } = await import("@/lib/city/cartography");
const { PALACE, palace, sketches } = await import("@/lib/city/genesis/chart");
const whole = Math.round, roads = streets().streets.map((r) => {
  const pts = [];
  r.pts.forEach((p, i) => { const q = [whole(p[0]), whole(p[2])], last = pts[pts.length - 1]; if (!last || i === r.pts.length - 1 || Math.hypot(q[0] - last[0], q[1] - last[1]) > 13) pts.push(q); });
  return { id: r.id, hw: r.hw, kind: r.surface, paint: roadPaint(r.id, r.hw * 2, r.surface), pts };
});
writeFileSync(join(out, "city.json"), JSON.stringify({
  roads, plots: parcels().map((p) => [whole(p.x * 10) / 10, whole(p.z * 10) / 10, whole(p.width * 10) / 10, whole(p.depth * 10) / 10, roofOn(p.kind, p.floors, p.x, p.z), p.floors, p.seed]),
  park: { QUARTER, TANK, CHANNEL, OVAL, MINAR, trees: parkTrees().map(([x, z, h, k]) => [whole(x), whole(z), h, k]) }, quay: QUAY, light: LIGHT,
  marks: landmarks().filter((m) => m.name !== "Gatehouse" && m.name !== "Strings").map((m) => [m.name, whole(m.x), whole(m.z)]),
  places: WORLD_DESTINATIONS.map((d) => [d.archetype, whole(d.x), whole(d.z)]),
  // Every home on Genesis Heights, and the palace again as a sign.
  homes: sketches().map(({ home, ...h }) => ({ palace: home === palace, z: whole(home.z), ...h })),
  palace: palace ? { x: whole(palace.x), z: whole(palace.z), sign: PALACE } : null,
}));
if (process.argv[3] === "city") { console.log("city only:", roads.length, "roads"); process.exit(0); }

const N = 1600, STEP = 4, X0 = -3200, Z0 = -3760, t0 = performance.now();
const high = new Float32Array(N * N), wet = new Float32Array(N * N), fields = new Uint8Array(N * N), town = new Float32Array(N * N);
for (let j = 0; j < N; j++)
  for (let i = 0; i < N; i++) {
    const x = X0 + (i + 0.5) * STEP, z = Z0 + (j + 0.5) * STEP, k = j * N + i, h = land(x, z), d = urban(x, z);
    high[k] = h; wet[k] = h - surface(x, z); town[k] = d;
  }
// Fields: 1 is a terrace on a slope, 2 is ploughed flat land. The same rules as in the game.
for (let j = 1; j < N - 1; j++)
  for (let i = 1; i < N - 1; i++) {
    const k = j * N + i, h = high[k], x = X0 + (i + 0.5) * STEP, z = Z0 + (j + 0.5) * STEP;
    if (town[k] < 24 || wet[k] < 5 || h > 132) continue;
    const steep = 1 - 1 / Math.hypot((high[k + 1] - high[k - 1]) / (2 * STEP), 1, (high[k + N] - high[k - N]) / (2 * STEP));
    if (steep < 0.036 && plotAt(x, z).tilled && room(x, z, h, steep) > 0) fields[k] = 2;
    else if (steep > 0.008 && town[k] > 30 && h < 96 && farm(x, z) > FARM) fields[k] = 1;
  }
// Every plot of the flat land, as fine as the map is painted: 1 to 7 is the crop, 8 more on a pen row, 16 a bank, 17 a lane.
const S = 5120, plots = new Uint8Array(S * S);
for (let y = 0; y < S; y++)
  for (let x = 0; x < S; x++) {
    if (fields[Math.floor(y / S * N) * N + Math.floor(x / S * N)] !== 2) continue;
    const { crop, bank, lane, row } = plotAt(X0 + (x + 0.5) / S * N * STEP, Z0 + (y + 0.5) / S * N * STEP);
    plots[y * S + x] = lane < 2.6 ? 17 : bank < 1.5 ? 16 : crop + 1 + (row - 3.6 * Math.floor(row / 3.6) < 0.75 ? 8 : 0);
  }
console.log("land", Math.round(performance.now() - t0), "ms");
const wild = { garden: {}, stones: [] }, heights = new Uint8Array(512 * 512);
for (let X = -6; X < 6; X++) for (let Z = -7; Z < 5; Z++) patch(X, Z, wild, heights);
const { blocks } = drawCountry(wild.garden, wild.stones);
const trees = {};
for (const [kind, list] of Object.entries(wild.garden)) { trees[kind] = []; for (let i = 0; i < list.length; i += 8) trees[kind].push([Math.round(list[i]), Math.round(list[i + 2]), Math.round(list[i + 3])]); }
const houses = blocks.filter((b) => b[5] === "building" && b[4] > 3).map((b) => [...b.slice(0, 5).map((v) => Math.round(v * 10) / 10), Math.round((b[6] ?? 0) * 100) / 100]);
writeFileSync(join(out, "high.f32"), high); writeFileSync(join(out, "wet.f32"), wet); writeFileSync(join(out, "town.f32"), town); writeFileSync(join(out, "fields.u8"), fields); writeFileSync(join(out, "plots.u8"), plots);
writeFileSync(join(out, "things.json"), JSON.stringify({ trees, houses, garages: GARAGES.map((g) => [g.id, g.x, g.z]) }));
let top = 0, low = 0; for (const h of high) { top = Math.max(top, h); low = Math.min(low, h); }
console.log("done", Math.round(performance.now() - t0), "ms; heights", Math.round(low), "to", Math.round(top), "; trees", Object.entries(trees).map(([k, v]) => k + " " + v.length).join(", "), "; houses", houses.length);

