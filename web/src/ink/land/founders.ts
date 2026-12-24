import { spot, streets, type Spot, type Street } from "@/lib/city/junctions";
import { LEAN, REACH, rockFoot, type Place } from "@/lib/city/passEdges";
import { drawnLand, hash } from "@/lib/city/relief";
import { DRIVES } from "@/lib/city/genesis/drive";
import { BECK, clearOf, FALLS, homeNear, inFront, openView } from "@/lib/city/genesis/hill";
import { beside, between, facing, flanks, FRONT, lights, rocks, runs, THICK, type Flank, type Run } from "@/lib/city/genesis/roadside";
import { floorInk, type Floor } from "../build/floor";
import { M, type Press } from "../build/press";
import type { Block } from "../build/rails";
import { sow, type Garden } from "../nature/garden";
import type { Species } from "../nature/trees";
import { seen } from "../palette";
import type { Stone } from "./hills";
import { cliffs } from "./passage";

/**
 * What grows along Founder's Drive, the rock it is cut through, the beck beside it, and
 * everything a car can run into. The masonry itself is drawn in ink/build/genesis/road.ts.
 */
const { abs, atan2, floor, hypot, max, min, PI, round, sin } = Math;
const STONE = seen("#c79c76");
/** A colour between two others. */
const mix = (a: string, b: string, t: number) => { const n = parseInt(a.slice(1), 16), m = parseInt(b.slice(1), 16), at = (k: number) => round(((n >> k) & 255) * (1 - t) + ((m >> k) & 255) * t); return "#" + ((1 << 24) | (at(16) << 16) | (at(8) << 8) | at(0)).toString(16).slice(1); };
/** Plants change with the height of the road: city trees at the foot, cypress and olive in the middle, pine and cedar on top. */
type Belt = { trees: Species[]; tall: Species; low: Species[]; tints: number[] };
const BELTS: [until: number, belt: Belt][] = [
  [46, { trees: ["flame", "shade", "gold", "blossom"], tall: "palm", low: ["bush", "flower", "bougain"], tints: [0.05, 0.35, 0.9] }],
  [112, { trees: ["shade", "cypress", "blossom", "gold"], tall: "cypress", low: ["bush", "bougain", "flower"], tints: [0.6, 0.9, 0.05] }],
  [Infinity, { trees: ["chir", "deodar", "cypress", "deodar"], tall: "cypress", low: ["bush", "fern", "flower"], tints: [0.6, 0.35, 0.85] }],
];
const belt = (y: number) => BELTS.find(([until]) => y < until)![1];
/** One steady number per place along a side. */
const roll = (f: Flank, s: number, k: number) => hash(round(s * 3) + f.road.index * 911, k * 31 + (f.side > 0 ? 7 : 500));

/** Plants a tree unless it would stand in a view, on a plot or on a road. */
function tree(garden: Garden, kind: Species, [x, , z]: Spot | readonly [number, number, number], h: number, wide = 1, room = 2, level?: number) {
  if (clearOf(x, z) < room || inFront(x, z)) return false;
  const y = level ?? drawnLand(x, z), most = openView(x, z) - y;
  if (most < 3) return false;
  if (h > most) { if (most < 5) return false; h = most; if (kind === "chir" || kind === "deodar" || kind === "palm") kind = "blossom"; }
  sow(garden, kind, x, y - 0.12, z, h, wide);
  return true;
}
const sizeOf = (kind: Species, r: number) => (kind === "cypress" ? 9 + 5 * r : kind === "chir" ? 14 + 8 * r : kind === "deodar" ? 13 + 9 * r : kind === "palm" ? 12 + 4 * r : kind === "blossom" ? 6.5 + 2.5 * r : 9 + 5 * r);

function planting(garden: Garden, stones: Stone[], f: Flank, q: Run) {
  const avenue = f.road.id === "palaceway", post = (s: number, get: Parameters<typeof between>[2]) => between(f, max(q.lo, min(q.hi, s)), get);
  for (let s = q.a + 0.9; s < q.b - 0.6; s += 1.75) {
    const [r1, r2, r3, r4] = [roll(f, s, 1), roll(f, s, 2), roll(f, s, 3), roll(f, s, 4)], walk = f.walk(s), road = beside(f, s, 0), kinds = belt(road[1]), at = (out: number, up: number) => beside(f, s + (r4 - 0.5), out, up);
    // Beds change every few steps, so no two stretches flower alike.
    const patch = floor(s / 12.25), tint = kinds.tints[(patch * 5 + f.road.index + (f.side > 0 ? 1 : 0)) % 3]!, theme = hash(patch + 40, f.road.index * 3 + (f.side > 0 ? 1 : 2));
    if (!walk && (q.kind === "wall" || (q.kind === "drop" && !avenue))) {
      const u = 0.8 + 1.5 * r1;
      if (theme < 0.42) { sow(garden, "flower", ...at(u, 0.24), 0.85 + 0.35 * r2, 1.5, tint); if (r3 < 0.6) sow(garden, "flower", ...at(2.7 - u * 0.6, 0.24), 0.8 + 0.3 * r1, 1.4, tint); }
      else if (theme < 0.72) sow(garden, r3 < 0.7 ? "bush" : "grass", ...at(u, 0.2), 0.9 + 0.6 * r2);
      else sow(garden, r3 < 0.45 ? "fern" : r3 < 0.8 ? "grass" : "flower", ...at(u, 0.2), 0.9 + 0.5 * r2, 1.1, r3 < 0.8 ? undefined : tint);
    }
    if (q.kind === "wall") {
      const h = post(s, (p) => p.h), back = post(s, (p) => p.back), h2 = post(s, (p) => p.h2), f2 = post(s, (p) => p.front2), b2 = post(s, (p) => p.back2), stepped = h2 > h + 0.5, end = stepped ? f2 : back, deep = end - FRONT - THICK;
      if (deep > 0.9 && r1 < 0.62) sow(garden, r2 < 0.55 ? "bush" : r2 < 0.75 ? "flower" : r2 < 0.88 ? "bougain" : "grass", ...at(FRONT + THICK + 0.5 + min(1.6, deep - 0.6) * r3, h - 0.5), r2 > 0.75 && r2 < 0.88 ? 1.7 : 1 + 0.8 * r4, 1, tint);
      if (deep > 2.6 && r2 < 0.34) sow(garden, kinds.low[floor(r3 * 3)]!, ...at(FRONT + THICK + deep * (0.45 + 0.4 * r1), h - 0.5), 1.4 + 1.1 * r4, 1, tint);
      if (stepped && b2 - f2 > 1.4 && r3 < 0.55) sow(garden, r4 < 0.7 ? "bush" : "bougain", ...at(f2 + THICK + 0.4 + (b2 - f2 - 1.2) * r1, h2 - 0.5), 1.2 + 1.1 * r2);
    }
    if (q.kind === "verge" && !avenue) {
      if (r1 < 0.55) sow(garden, r2 < 0.4 ? "flower" : r2 < 0.8 ? "bush" : "grass", ...at(3.2 + 2.6 * r3, -0.35 * r3), 0.9 + 0.8 * r4, 1.1, tint);
    }
    if (q.kind === "drop") {
      // Bushes at the foot of the wall under the road, and crowns that look over the parapet here and there.
      const [x, , z] = at(4.6 + 2.6 * r2, 0);
      if (r1 < 0.4 && clearOf(x, z) > -4) sow(garden, r3 < 0.75 ? "bush" : "bougain", x, drawnLand(x, z) - 0.15, z, 1.6 + 1.6 * r4);
    }
  }
  // Trees keep a distance that is never quite the same.
  for (let s = q.a + 5, i = 0; s < q.b - 3; s += (avenue ? 10.5 : 11 + 9 * roll(f, s, 9)), i++) {
    const [r1, r2, r3] = [roll(f, s, 11), roll(f, s, 12), roll(f, s, 13)], road = beside(f, s, 0), kinds = belt(road[1]), kind = kinds.trees[floor(r1 * 4)]!;
    if (avenue) { if (q.kind !== "rock") tree(garden, "cypress", beside(f, s, 1.5), 9 + 2.4 * r2, 0.9, -9, road[1] + 0.2); continue; }
    if (q.kind === "wall") {
      const h = post(s, (p) => p.h), back = post(s, (p) => p.back), h2 = post(s, (p) => p.h2), f2 = post(s, (p) => p.front2), b2 = post(s, (p) => p.back2), stepped = h2 > h + 0.5, deep = (stepped ? f2 : back) - FRONT - THICK;
      if (deep > 3 && r3 < 0.72) { const g = beside(f, s, FRONT + THICK + deep * 0.52, h - 0.45), small = deep < 4.4 && kind !== "cypress"; tree(garden, small ? (r1 < 0.5 ? "cypress" : "blossom") : kind, g, small ? 6.5 + 2 * r2 : sizeOf(kind, r2), 1, -1.5, g[1]); if (kind === "cypress" || small) for (const e of [-2.6, 2.6]) { const n = beside(f, s + e, FRONT + THICK + deep * 0.5, h - 0.45); tree(garden, "cypress", n, 5.5 + 2.5 * r3, 1, -1.5, n[1]); } }
      if (stepped && b2 - f2 > 2.4 && r2 < 0.6) { const g = beside(f, s + 4, (f2 + b2) / 2 + 0.4, h2 - 0.45); tree(garden, kinds.trees[floor(r3 * 4)]!, g, sizeOf(kinds.trees[floor(r3 * 4)]!, r1), 1, -1.5, g[1]); }
    } else if (q.kind === "verge") { if (r3 < 0.85) tree(garden, kind, beside(f, s, 6.4 + 1.6 * r2), sizeOf(kind, r1), 1, 1.2); }
    // No tree stands between the road and the front of a home.
    else if (q.kind === "drop" && r3 < 0.42) { const g = beside(f, s, 8.5 + 5 * r2), y = drawnLand(g[0], g[2]); if (homeNear(g[0], g[2]) > 16) tree(garden, kind, g, min(sizeOf(kind, r1), road[1] - y + 4.5), 1, 1); }
    // At the foot of the hill palms mark the way in.
    if (road[1] < 30 && q.kind === "verge" && i % 2 === 0 && !f.walk(s)) tree(garden, "palm", beside(f, s + 5, 4.4), 12 + 4 * r2, 1, -0.6);
  }
  void stones;
}

/** The faces of living rock beside the road, cut from the same beds as the mountain but in the stone of this hill. */
function rockFaces(g: Floor, garden: Garden, stones: Stone[]) {
  const SHIFT = 4.6, tone = (c: string) => mix(c, STONE, 0.74);
  for (const [id, side, from, to, height] of rocks()) {
    // The rock builder counts sides the way the mountain pass does, which is the other way round.
    const road = streets().streets.find((r) => r.id === id)!, line: Street = { ...road, hw: 0, top: 0, bank: undefined, side: road.side.map(([x, z]) => [-x, -z]), pts: road.pts.map(([x, y, z], i): Spot => [x - side * SHIFT * road.side[i]![0], y, z - side * SHIFT * road.side[i]![1]]) };
    const n = floor((to - from) / 6), list: Place[] = Array.from({ length: n + 1 }, (_, i) => {
      const s = from + i * 6, y = spot(road, s, side * road.hw, 0)[1], hill = REACH.map((o) => { const [x, , z] = spot(line, s, -side * o); return drawnLand(x, z) - y; }), t = i / n;
      return { s, kind: "cut" as const, y, top: min(hill[4]! + 3, height * min(1, 0.45 + 2.4 * t, 0.45 + 2.4 * (1 - t)) + 2.4 * sin(s * 0.21)), hill };
    });
    cliffs(g, line, list, -side, garden, stones, true, tone);
  }
}

const TEAL = seen("#4f9a9c"), VEIL = seen("#a3cfc9"), PALE = seen("#cfe5dc"), FOAM = seen("#eef3e6");
/** A sheet of water that falls towards +z in front of the rock: uneven strands, long streaks and foam where it lands. */
function curtain(p: Press, x: number, top: readonly [y: number, z: number, half: number], foot: readonly [y: number, z: number, half: number], seed: number) {
  const N = 10, R = 5, h = top[0] - foot[0];
  const at = (e: number, t: number, out = 0): Spot => {
    const w = top[2] + (foot[2] - top[2]) * t, ragged = abs(e) > 0.85 ? 0.5 * sin(t * 8 + seed + e) : 0;
    return [x + e * w + ragged, top[0] - h * t, top[1] + (foot[1] - top[1]) * t + 0.7 + 1.7 * sin(PI * min(1, t + 0.12)) + 0.5 * sin(e * 6.3 + seed) + out];
  };
  for (let i = 0; i < N; i++) {
    const a = -1 + (2 * i) / N, b = a + 2 / N, k = hash(i + seed, 71);
    p.ink(k < 0.3 ? TEAL : k < 0.72 ? VEIL : PALE, M.paint, { line: 1 });
    for (let j = 0; j < R; j++) { const t = j / R, u = (j + 1) / R; p.quad(...at(a, u), ...at(b, u), ...at(b, t), ...at(a, t)); }
  }
  for (let i = 0; i < 26; i++) {
    const e = -0.94 + 1.88 * hash(i, seed + 5), t = 0.72 * hash(i + 3, seed) , u = min(0.99, t + 0.16 + 0.34 * hash(seed, i + 9)), w = 0.03 + 0.03 * hash(i, 8), m = (t + u) / 2;
    p.ink(i % 4 ? FOAM : TEAL, M.paint, { line: 0 });
    p.quad(...at(e, u, 0.14), ...at(e + w, m, 0.18), ...at(e, t, 0.14), ...at(e - w, m, 0.18));
  }
  // The bright lip, and round heaps of foam at the foot.
  p.ink(FOAM, M.paint, { line: 1 });
  for (let i = 0; i < N; i++) { const a = -1 + (2 * i) / N; p.quad(...at(a, 0.03, 0.12), ...at(a + 2 / N, 0.03, 0.12), ...at(a + 2 / N, -0.012, -0.3), ...at(a, -0.012, -0.3)); }
  for (let i = 0; i < 11; i++) { const e = -1.08 + (2.16 * i) / 10, r = 0.9 + 1.1 * hash(i, seed + 31), [fx, , fz] = at(e, 1); p.lathe([[r, -0.4], [r * 1.08, r * 0.2], [r * 0.9, r * 0.56], [r * 0.48, r * 0.8], [0.03, r * 0.88]], fx, foot[0], fz + 0.5 + 1.5 * hash(i, 44), 9, true, i); }
}
/** The beck that comes down the cliff in two falls, runs beside the third bend and feeds the pond. */
function beck(g: Floor, garden: Garden, stones: Stone[]) {
  const WATER = floorInk("#2f7d84", M.water, 0, 1), RAPID = floorInk("#69a9a8", M.water, 0, 1), WHITE = floorInk("#eef3e6", M.paint, 0, 0);
  const pts: { x: number; z: number; y: number; w: number }[] = [];
  for (let i = 1; i < BECK.length; i++) { const [ax, az, ay, aw] = BECK[i - 1]!, [bx, bz, by, bw] = BECK[i]!, n = max(1, round(hypot(bx - ax, bz - az) / 6)); for (let k = 0; k < n; k++) { const t = k / n; pts.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: ay + (by - ay) * t + 0.75, w: (aw + (bw - aw) * t) * 0.92 }); } }
  const lean = (i: number) => { const a = pts[max(0, i - 1)]!, b = pts[min(pts.length - 1, i + 1)]!, l = hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l] as const; };
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!, b = pts[i + 1]!, [nx, nz] = lean(i), [mx, mz] = lean(i + 1), drop = (a.y - b.y) / hypot(b.x - a.x, b.z - a.z), P = (e: number, t: number): Spot => { const w = a.w + (b.w - a.w) * t; return [a.x + (b.x - a.x) * t + (nx + (mx - nx) * t) * e * w, a.y + (b.y - a.y) * t + 0.03, a.z + (b.z - a.z) * t + (nz + (mz - nz) * t) * e * w]; };
    if (a.y < -6.5) break;
    const falling = FALLS.some(([i0, i1]) => a.z > BECK[i0]![1] - 0.1 && b.z < BECK[i1]![1] + 0.1 && a.z < -445);
    if (falling) continue;
    for (const [e, o] of [[-1, 0], [0, 1]] as const) g.quad(drop > 0.55 ? RAPID : WATER, P(e, 0), P(o, 0), P(o, 1), P(e, 1), undefined, false);
    const many = drop > 1 ? 11 : drop > 0.5 ? 7 : 3;
    for (let k = 0; k < many; k++) { const e = -0.86 + (1.6 * (k + hash(i, k))) / many, t = hash(k + 3, i) * 0.45, u = t + (drop > 1 ? 0.55 : 0.3), w = 0.05 + 0.07 * hash(i + 9, k), up = (q: Spot): Spot => [q[0], q[1] + 0.06, q[2]]; g.quad(WHITE, up(P(e, t)), up(P(e + w, t)), up(P(e + w * 0.7, u)), up(P(e + w * 0.2, u))); }
    for (const e of [-1, 1]) {
      const r = hash(i * 5 + e, 57), d = a.w + 0.6 + 1.8 * hash(i, 13 + e), x = a.x + nx * d * e, z = a.z + nz * d * e, y = drawnLand(x, z), s = 1.5 + 2.8 * hash(i, 91 + e) ** 2;
      if (r > 0.2 && a.z > -424) stones.push([x, y - 0.5, z, s * 1.25, s * 0.85, s, i * 2.1 + e, i % 3]);
      if (r < 0.7 && a.x < 2020) sow(garden, r < 0.35 ? "fern" : "bush", x + nx * e * 1.7, drawnLand(x + nx * e * 1.7, z + nz * e * 1.7) - 0.1, z + nz * e * 1.7, 1.3 + 1.2 * r);
      if (r > 0.72 && a.x < 2000) tree(garden, a.y > 100 ? "deodar" : a.y > 45 ? "chir" : "shade", [x + nx * e * 6, 0, z + nz * e * 6], 10 + 7 * r, 1, 6);
    }
  }
}

/** The two falls themselves, the rocks that frame them and rings of foam on the pool. */
function falls(g: Floor, garden: Garden, stones: Stone[]) {
  const at = (i: number) => { const [, z, y, w] = BECK[i]!; return [y + 0.75, z, w * 0.94] as const; };
  FALLS.forEach(([a, b], i) => curtain(g.at(BECK[a]![0], BECK[a]![1]), BECK[a]![0], at(a), at(b), 3 + i * 8));
  for (const [x, y, z, s, k] of [
    [2030.4, 195, -485, 4.6, 0], [2044.6, 196, -486, 5.4, 1], [2028.6, 146, -466, 5.2, 2], [2046, 147, -467, 6, 0], [2045.4, 128, -456, 4.4, 1], [2027.4, 118, -449, 6.4, 2], [2047.6, 117.5, -447, 6.8, 1],
    [2035.4, 142.6, -461, 2.5, 0], [2047.8, 111.2, -437, 3.8, 2], [2024.6, 110.8, -437.5, 3.4, 0], [2039.5, 111, -428, 3, 1], [2030.8, 111.2, -440, 2.2, 1], [2043.4, 111.4, -443, 2, 0],
  ] as const) stones.push([x, y - s * 0.4, z, s * 1.2, s * 1.05, s, x * 1.7 + z, k]);
  const p = g.at(2037, -440); p.ink(FOAM, M.paint, { line: 0 });
  for (const [r, from, to] of [[4.4, 0.35, 1.2], [4.6, 1.7, 2.8], [6.6, 0.7, 1.5], [6.9, 1.9, 2.5]] as const) for (let i = 0; i < 6; i++) {
    const a = from + ((to - from) * i) / 6, b = from + ((to - from) * (i + 1)) / 6, w = (k: number) => 0.05 + 0.32 * sin((PI * k) / 6), P = (t: number, q: number): Spot => [2037 + Math.cos(t) * q * 1.15, 112.3, -447.5 + sin(t) * q];
    p.quad(...P(a, r + w(i)), ...P(b, r + w(i + 1)), ...P(b, r - w(i + 1)), ...P(a, r - w(i)));
    p.quad(...P(a, r - w(i)), ...P(b, r - w(i + 1)), ...P(b, r + w(i + 1)), ...P(a, r + w(i)));
  }
  // Cedars stand back on both sides, ferns and flowers grow in the spray.
  for (const [x, z, h] of [[2015, -470, 17], [2011, -456, 14], [2020, -487, 15], [2060, -478, 18], [2067, -462, 15], [2058, -494, 16], [2025, -500, 14]] as const) tree(garden, "deodar", [x, 0, z], h, 1, 4);
  for (const [x, z, k] of [[2026, -444, 1.9], [2049, -441, 2.1], [2050.5, -432, 1.6], [2022, -434, 1.7], [2024, -421, 1.6], [2051, -448, 2], [2023, -452, 1.8]] as const) sow(garden, k > 1.75 ? "fern" : "bush", x, drawnLand(x, z) - 0.1, z, k);
}

/** Everything solid beside the two roads. */
function solids(blocks: Block[]) {
  const along = (f: Flank, a: number, b: number, out: number, half: number, h: number, low = 0.4) => {
    const [ax, ay, az] = beside(f, a, out), [bx, by, bz] = beside(f, b, out);
    blocks.push([(ax + bx) / 2, (az + bz) / 2, half, hypot(bx - ax, bz - az) / 2 + 0.05, h + low + abs(by - ay), "rail", atan2(bx - ax, bz - az), min(ay, by) - low]);
  };
  for (const f of flanks()) for (const q of runs(f)) {
    if (q.kind === "open" || q.kind === "verge") continue;
    const n = max(1, round((q.b - q.a) / 7));
    for (let i = 0; i < n; i++) {
      const a = q.a + ((q.b - q.a) * i) / n, b = q.a + ((q.b - q.a) * (i + 1)) / n;
      if (q.kind === "wall") along(f, a, b, FRONT + THICK / 2, THICK / 2 + 0.1, max(1.1, between(f, (a + b) / 2, (p) => p.h)));
      else if (q.kind === "drop") along(f, a, b, 3.02, 0.34, 1.7);
      else along(f, a, b, max(2.6, rockFoot((a + b) / 2, -f.side) + LEAN - 4.6 - f.hw + 0.2) + 1, 1, 9);
    }
  }
  for (const { flank: f, s, on } of lights()) if (on !== "rail") { const [x, y, z] = beside(f, s, on === "wall" || !f.walk(s) ? 1.55 : 3.15); blocks.push([x, z, 0.3, 0.3, 5, "rail", facing(f, s), y]); }
}

export function drawFounders(g: Floor, garden: Garden, stones: Stone[], blocks: Block[]) {
  rockFaces(g, garden, stones);
  beck(g, garden, stones);
  falls(g, garden, stones);
  for (const f of flanks()) for (const q of runs(f)) if (q.kind !== "open" && q.kind !== "rock") planting(garden, stones, f, q);
  solids(blocks);
  void DRIVES; void PI;
}
