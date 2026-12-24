import { seen } from "../../../palette";
import { BACK, DOORS, FRONT, SIDE, WALLS, type Wall } from "@/lib/city/garageWalls";
import { BAY, DRIVE, PLOT } from "@/lib/city/garages";
import { W, cable, cat, plant } from "../../fittings";
import { C, M, PI, ball, box, circle, cos, cut, disc, floor, max, min, rnd, round, seen as paint, sin, tube, type Extras, type Matter, type Press, type Pt, type V3 } from "../../places/kit";
import { RUBBER, enamel, star, tyre, tyreStack, upright } from "../../places/workshop";
import type { Level } from "../../house";

/**
 * What the eight garages share: the floor, the two open bays and the things on their
 * walls. Everything is in the garage's own axes. The road is towards +z, and the bay in
 * the middle stays empty from the kerb to the back wall.
 */
export * from "../../places/kit";
export { BACK, DOORS, FRONT, RUBBER, SIDE, W, WALLS, cable, cat, enamel, paint, plant, star, tyre, tyreStack, upright };
export type Street = (p: Press, high: Press, d: Level, out: Extras) => void;
export type { Level };
/** Height of the floor, a finger above the pavement. */
export const FL = 0.12;
/** Panes with these numbers have a light on after dark. */
export const LIT = [31, 66, 101, 136, 171, 206, 241];
const s = seen;

/** One of the solid walls, drawn as it stands in the list. */
export const block = (p: Press, [x, z, hw, hd, h]: Wall, y0 = 0, y1 = h, skip = "d") => p.box(x - hw, x + hw, y0, y1, z - hd, z + hd, skip);
/** Draws on a side wall as if it were a front. e = 1 is the right side, -1 the left. The local x runs along the wall, back to front on the left side. */
export const onSide = (p: Press, e: number, x: number, z: number, make: () => void) => p.at(x, 0, z, (e * PI) / 2, make);
/** Draws on the back wall. The local x runs the other way. */
export const onBack = (p: Press, z: number, make: () => void) => p.at(0, 0, z, PI, make);
/** A glowing tube through points in space. */
export function neon(p: Press, points: V3[], light: string, r = 0.07) {
  p.ink(light, M.lamp, { phase: 8, line: 1 });
  for (let i = 1; i < points.length; i++) p.rod(...points[i - 1]!, ...points[i]!, r);
}
/** Letters bent from glass tube, each in a box one unit high. */
const TUBES: Record<string, Pt[][]> = {
  A: [[[0, 0], [0.32, 1], [0.64, 0]], [[0.12, 0.36], [0.52, 0.36]]], I: [[[0.1, 0], [0.1, 1]]], M: [[[0, 0], [0, 1], [0.36, 0.4], [0.72, 1], [0.72, 0]]],
  P: [[[0, 0], [0, 1], [0.44, 1], [0.56, 0.86], [0.56, 0.62], [0.44, 0.48], [0, 0.48]]], R: [[[0, 0], [0, 1], [0.44, 1], [0.56, 0.86], [0.56, 0.64], [0.44, 0.5], [0, 0.5]], [[0.26, 0.5], [0.58, 0]]],
  S: [[[0.56, 0.86], [0.44, 1], [0.12, 1], [0, 0.86], [0, 0.64], [0.12, 0.52], [0.44, 0.48], [0.56, 0.36], [0.56, 0.14], [0.44, 0], [0.12, 0], [0, 0.14]]], T: [[[0.3, 0], [0.3, 1]], [[0, 1], [0.6, 1]]], X: [[[0, 0], [0.58, 1]], [[0, 1], [0.58, 0]]],
};
const WIDE: Record<string, number> = { A: 0.64, I: 0.2, M: 0.72, P: 0.56, R: 0.58, S: 0.56, T: 0.6, X: 0.58 };
/** A word in neon on the plane z. It starts at x and stands on y. */
export function tubeWord(p: Press, word: string, x: number, y: number, z: number, k: number, light: string, r = 0.06, down = false) {
  let u = x, v = y;
  for (const l of word) {
    const off = down ? (-WIDE[l]! * k) / 2 : 0;
    for (const line of TUBES[l] ?? []) neon(p, line.map(([a, b]): V3 => [u + off + a * k, v + b * k, z]), light, r);
    if (down) v -= k * 1.36; else u += (WIDE[l]! + 0.3) * k;
  }
}

/* ---- the open bays ---- */
type Skin = [color: string, stuff: Matter, phase?: number];
export type Bays = {
  floor: Skin; wall: Skin; low: Skin; ceil: Skin; /** Height of the ceiling. */ h: number; dado?: number;
  /** Where the left wall of the empty bay stands, and the inside of the right wall. */
  x0?: number; x1?: number;
};
/** Floor, ceiling and three walls. They are drawn in lamplight, so the bays read warm after dark. */
export function bays(p: Press, d: Level, { floor: F, wall, low, ceil, h, dado = 1.7, x0 = -2.87, x1 = 9.1 }: Bays) {
  const z0 = -7.6, z1 = FRONT, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, lit = 0.5;
  p.ink(F[0], F[1], { phase: F[2] ?? 0 }).slab(x0, x1, z0, z1 + 0.02, FL);
  p.ink(ceil[0], ceil[1], { hollow: 0.34, glow: 0.3, phase: ceil[2] ?? 0 }).slab(x0, x1, z0, z1, h, true);
  // e tells which way the wall faces: 0 the road, 1 to the right, -1 to the left.
  const side = (x: number, e: number) => p.at(x, 0, e ? mid : z0, (e * PI) / 2, () => {
    const a = e ? -half : x0, b = e ? half : x1;
    p.ink(wall[0], wall[1], { hollow: 0.14, glow: lit, phase: wall[2] ?? 0 }).face(a, b, d ? dado : FL, h, 0);
    if (d) p.ink(low[0], low[1], { hollow: 0.2, glow: lit, phase: low[2] ?? 0 }).face(a, b, FL, dado, 0.01);
  });
  side(0, 0); side(x0, 1); side(x1, -1);
  p.shine(0.2, FL, -2.6, 8.5, 0.95, 1).shine(6.4, FL, -1.2, 8, 0.95, 1);
}
/** Yellow lines and the shade of old oil on the floor of the empty bay. */
export function marked(p: Press, d: Level, color: string, stain = s("#6d5a52")) {
  if (!d) return;
  p.ink(color, M.mark); for (const x of [-2.35, 2.75]) p.slab(x - 0.08, x + 0.08, -6.8, FRONT + 1.2, FL + 0.02);
  if (d < 2) return;
  p.ink(stain, M.paint, { line: 0 });
  for (const [x, z, r] of [[0.4, -4.4, 0.9], [-0.6, -1.2, 0.6], [6.3, 1.4, 0.7]] as const) p.at(x, FL + 0.015, z, 0, () => { const o = circle(0, 0, 1, 9).map(([a, b], i): Pt => [a * r * (1 + 0.2 * sin(i * 2.4)), b * r * 0.75 * (1 + 0.2 * cos(i * 1.9))]); o.forEach(([a, b], i) => { const [u, v] = o[(i + 1) % o.length]!; p.quad(u, 0, v, a, 0, b, 0, 0, 0, 0, 0, 0); }); });
}
/** Tools on a painted board, each over its own outline. */
export function tools(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, board: string, seed: number) {
  const H = y1 - y0, r = rnd(seed + 19), Z = z + 0.08, bar = (c: string, a: number, b: number, e: number, f: number, t = 0.06) => p.ink(c, M.paint, { line: 1 }).box(a, b, e, f, Z, Z + t, "b");
  p.ink(board, M.plank, { glow: 0.5 }).box(x0, x1, y0, y1, z, z + 0.08, "b");
  let x = x0 + 0.34;
  for (let i = floor(r() * 5); x < x1 - 0.24; i++) {
    const kind = i % 6, top = y1 - 0.16;
    if (kind < 3) { const l = H * (0.8 - kind * 0.14); bar(W.steel, x - 0.05, x + 0.05, top - l, top); bar(W.steel, x - 0.13, x + 0.13, top - 0.16, top + 0.04); bar(W.steel, x - 0.12, x + 0.12, top - l - 0.06, top - l + 0.12); x += 0.4; }
    else if (kind === 3) { bar(W.pale, x - 0.05, x + 0.05, top - H * 0.76, top - 0.16); bar(W.iron, x - 0.24, x + 0.2, top - 0.24, top + 0.02, 0.14); x += 0.6; }
    else if (kind === 4) { p.ink(W.steel, M.paint, { line: 1 }).flat([[x - 0.1, top - H * 0.8], [x + 0.06, top - H * 0.8], [x + 0.26, top - 0.38], [x - 0.1, top - 0.38]], Z + 0.03); bar(W.wood, x - 0.12, x + 0.3, top - 0.4, top, 0.08); x += 0.66; }
    else { const c = r() < 0.5 ? W.crimson : W.mustard; bar(W.steel, x - 0.03, x + 0.03, top - H * 0.72, top - 0.4, 0.04); bar(c, x - 0.08, x + 0.08, top - 0.44, top, 0.1); x += 0.4; }
  }
}
const TINTS = [C.crimson, C.mustard, C.teal, C.cream, C.orange, C.indigo, C.olive, C.steel];
/** A shelf on brackets with tins, boxes and jars. */
export function shelfOf(p: Press, x0: number, x1: number, y: number, z: number, seed: number, wood = C.wood, deep = 0.55) {
  const r = rnd(seed + 41);
  p.ink(wood, M.plank, { glow: 0.4 }).box(x0, x1, y - 0.1, y, z, z + deep, "b");
  for (let x = x0 + 0.12; x < x1 - 0.42; ) {
    const c = TINTS[floor(r() * 8)]!, w = 0.26 + r() * 0.4, h = 0.3 + r() * 0.5;
    if (r() < 0.42) { p.ink(c, M.paint, { glow: 0.4 }).lathe([[0.18, 0], [0.18, h], [0.02, h]], x + 0.2, y, z + deep * 0.5, 7, false).ink(C.cream, M.paint, { line: 0, glow: 0.4 }).lathe([[0.186, h * 0.25], [0.186, h * 0.65]], x + 0.2, y, z + deep * 0.5, 7, false); x += 0.46; }
    else { p.ink(c, M.paint, { glow: 0.4 }).box(x, x + w, y, y + h, z + 0.05, z + deep - 0.06, "bd"); x += w + 0.05; }
  }
}
/** A red chest of drawers on wheels, with a spanner left on top. */
export function chest(p: Press, x: number, z: number, yaw: number, color: string, d: Level, y = FL) {
  p.at(x, y, z, yaw, () => {
    p.ink(color).box(-0.74, 0.74, 0.18, 1.42, -0.4, 0.4, "");
    if (d < 2) return;
    p.ink(W.iron).box(-0.8, 0.8, 1.42, 1.5, -0.46, 0.46, "d").box(-0.6, -0.4, 0, 0.18, -0.3, 0.3, "ud").box(0.4, 0.6, 0, 0.18, -0.3, 0.3, "ud");
    for (let i = 0; i < 4; i++) p.ink(i % 2 ? C.cream : color, M.paint, { line: 1 }).box(-0.66, 0.66, 0.26 + i * 0.28, 0.5 + i * 0.28, 0.4, 0.44, "b").ink(W.steel, M.iron, { line: 0 }).box(-0.3, 0.3, 0.42 + i * 0.28, 0.46 + i * 0.28, 0.44, 0.5, "b");
    p.ink(W.steel, M.iron, { line: 1 }).rod(-0.5, 1.53, 0.1, 0.1, 1.53, -0.1, 0.05); p.ink(C.mustard).box(0.26, 0.6, 1.5, 1.66, -0.2, 0.2, "d");
  });
}
/** An engine out of its car. */
export function motor(p: Press, x: number, y: number, z: number, yaw: number, color: string, k = 1, d: Level = 2) {
  p.at(x, y, z, yaw, () => {
    const b = (a: number, c: number, e: number, f: number, g: number, h: number) => p.box(a * k, c * k, e * k, f * k, g * k, h * k, "");
    p.ink(W.steel); b(-0.7, 0.7, 0, 0.3, -0.34, 0.34); p.ink(color); b(-0.8, 0.8, 0.3, 0.86, -0.44, 0.44);
    p.ink(W.red); for (const e of [-1, 1]) b(-0.76, 0.76, 0.86, 1.08, e * 0.3 - 0.13, e * 0.3 + 0.13);
    if (d < 2) return;
    p.ink(W.iron).lathe([[0.36 * k, 1.1 * k], [0.4 * k, 1.16 * k], [0.4 * k, 1.34 * k], [0.02, 1.4 * k]], 0, 0, 0, 10, true);
    p.ink(W.dark, M.iron); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) p.rod((-0.5 + i * 0.34) * k, 0.9 * k, e * 0.44 * k, (-0.42 + i * 0.3) * k, 0.3 * k, e * 0.62 * k, 0.06 * k);
    p.at(0.82 * k, 0, 0, PI / 2, () => { p.ink(W.iron); disc(p, 0, 0.34 * k, 0, 0.26 * k, 0.1 * k, 10); disc(p, -0.24 * k, 0.86 * k, 0, 0.17 * k, 0.09 * k, 8); p.ink(W.steel); disc(p, 0, 0.34 * k, 0.1 * k, 0.12 * k, 0.03 * k, 8); });
  });
}
/** Block and tackle: the hook hangs at y, the rail is at top. */
export function hook(p: Press, x: number, z: number, top: number, y: number, color = C.mustard) {
  p.ink(color).box(x - 0.36, x + 0.36, top - 0.5, top, z - 0.26, z + 0.26, "u");
  p.ink(W.iron, M.iron, { line: 1 }).rod(x - 0.12, y + 0.4, z, x - 0.12, top - 0.5, z, 0.035).rod(x + 0.12, y + 0.4, z, x + 0.12, top - 0.5, z, 0.035);
  p.ink(color).box(x - 0.2, x + 0.2, y + 0.2, y + 0.5, z - 0.12, z + 0.12, "");
  p.ink(W.iron, M.iron); cable(p, [[x, y + 0.2, z], [x + 0.14, y + 0.06, z], [x + 0.1, y - 0.12, z], [x - 0.08, y - 0.12, z]], 0.05);
}
/** An enamel road sign on a wall: a warning, no entry, or the way ahead. */
export function roadPlate(p: Press, x: number, y: number, z: number, r: number, kind: number) {
  const tri = (k: number): Pt[] => [[x - k, y - k * 0.6], [x + k, y - k * 0.6], [x, y + k * 1.1]];
  if (kind % 3 === 0) p.ink(W.crimson).plate(tri(r), z, z + 0.05).ink(W.cream).flat(tri(r * 0.66), z + 0.06).ink(W.iron, M.paint, { line: 0 }).box(x - r * 0.07, x + r * 0.07, y - r * 0.24, y + r * 0.4, z + 0.06, z + 0.08, "b");
  else if (kind % 3 === 1) { p.ink(W.crimson); disc(p, x, y, z, r, 0.05, 14); p.ink(W.cream, M.paint, { line: 0 }).box(x - r * 0.62, x + r * 0.62, y - r * 0.16, y + r * 0.16, z + 0.05, z + 0.07, "b"); }
  else { p.ink(s("#2f5fa0")); disc(p, x, y, z, r, 0.05, 14); p.ink(W.cream, M.paint, { line: 0 }).box(x - r * 0.1, x + r * 0.1, y - r * 0.55, y + r * 0.2, z + 0.05, z + 0.07, "b").flat([[x - r * 0.4, y + r * 0.1], [x + r * 0.4, y + r * 0.1], [x, y + r * 0.66]], z + 0.07); }
}
/** A life ring in two colours, facing +z. */
export function lifeRing(p: Press, x: number, y: number, z: number, r: number, a: string, b = C.cream, n = 12) {
  for (let i = 0; i < n; i++) { const u = (i / n) * 2 * PI, v = ((i + 1) / n) * 2 * PI; p.ink(floor((i * 8) / n) % 2 ? a : b); tube(p, [x + r * cos(u), y + r * sin(u), z], [x + r * cos(v), y + r * sin(v), z], r * 0.26, r * 0.26, 5, false); }
}
/** Rope laid in a coil. */
export const coil = (p: Press, x: number, y: number, z: number, r: number, turns = 3, color = s("#c9a467")) => { p.ink(color, M.ring); for (let i = 0; i < turns; i++) p.lathe([[r * 0.62, 0], [r * 0.98, 0.02], [r, 0.12], [r * 0.9, 0.2], [r * 0.62, 0.18]], x + 0.03 * (i % 2), y + i * 0.17, z, 12, true); };
/** A plank bench without a back. */
export function plankBench(p: Press, x: number, z: number, w: number, yaw = 0, color = C.wood, y = FL) {
  p.at(x, y, z, yaw, () => { p.ink(color, M.plank).box(-w / 2, w / 2, 0.52, 0.64, -0.3, 0.3, ""); p.ink(C.bark); for (const e of [-1, 1]) p.box(e * (w / 2 - 0.24) - 0.07, e * (w / 2 - 0.24) + 0.07, 0, 0.52, -0.24, 0.24, "ud"); });
}
/** A clay or painted pot with a clipped cone or a round bush in it. */
export function topiary(p: Press, x: number, z: number, h: number, pot: string, d: Level, tall = true, leaf = C.dark, y = FL) {
  p.ink(pot).lathe(d > 1 ? [[0.3, 0], [0.5, 0.62], [0.58, 0.66], [0.58, 0.8], [0.44, 0.8]] : [[0.34, 0], [0.56, 0.8], [0.4, 0.8]], x, y, z, d > 1 ? 9 : 6, d > 1);
  p.ink(leaf, M.leaf).lathe(tall ? [[0.2, 0.74], [0.5, 0.9 + h * 0.08], [0.52, 0.9 + h * 0.3], [0.32, 0.9 + h * 0.7], [0.03, 0.9 + h]] : [[0.16, 0.74], [0.62, 0.9 + h * 0.2], [0.72, 0.9 + h * 0.5], [0.46, 0.9 + h * 0.86], [0.03, 0.9 + h]], x, y, z, d > 1 ? 9 : 6, d > 1);
}
/** Flowers that climb a wall and hang over its edge. The heads stand in a fan of leaves. */
export function climber(p: Press, spots: [x: number, y: number, r: number][], z: number, leaf: string, bloom: string, d: Level, seed = 1) {
  const r = rnd(seed + 7);
  for (const [x, y, k] of spots) {
    p.ink(leaf, M.leaf).lathe([[0.03, -k * 0.9], [k * 0.86, -k * 0.5], [k, k * 0.1], [k * 0.6, k * 0.7], [0.03, k * 0.9]], x, y, z, d > 1 ? 7 : 5, d > 1);
    if (!d) continue;
    p.ink(bloom, M.paint, { line: 1 });
    for (let i = 0; i < (d > 1 ? round(k * 7) : 2); i++) { const a = r() * PI * 2, e = r() * 1.5 - 0.6; ball(p, x + cos(e) * sin(a) * k * 0.95, y + sin(e) * k * 0.8, z + Math.abs(cos(e) * cos(a)) * k * 0.95, 0.12 + 0.08 * r(), 0.1, 5); }
  }
}
/** Lamps on a mains cord inside the bays: one over the car on show, one over the empty floor. */
export function bayLamps(p: Press, d: Level, top: number, color: string, y = top - 1.3, spots: [number, number][] = [[0.2, 0.4], [0.2, -4.6], [6.45, 1.2]]) {
  if (!d) return;
  for (const [x, z] of spots) enamel(p, x, y, z, color, top - y, d > 1 ? 1 : 0.9);
}
/** The outline of a figure cut from sheet iron or board, with both its faces. */
export const sheetCut = (p: Press, o: Pt[], z: number, t = 0.12) => cut(p, o, z - t / 2, z + t / 2);
/** Splits a length into n even steps. */
export const steps2 = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / max(1, n));
export { box as post };
/** The drive of a garage in the country, from the yard down to the road, with stones along both edges. drop is how far the road lies below the yard. */
export function drive(p: Press, d: Level, drop: number, bed: string, stuff: Matter, stones: string[], y = 0.09) {
  const [x0, x1, z0, z1, n] = [BAY.x - DRIVE.w, BAY.x + DRIVE.w, PLOT.d, PLOT.d + DRIVE.l + 0.2, 9], at = (z: number) => { const t = min((z - z0) / DRIVE.l, 1); return y + drop * t + 0.07 * sin(PI * t); };
  // A little higher in the middle, so the verge of the road stays under it.
  p.ink(bed, stuff); for (let i = 0; i < 4; i++) { const a = z0 + ((z1 - z0) * i) / 4, b = z0 + ((z1 - z0) * (i + 1)) / 4; p.quad(x0, at(b), b, x1, at(b), b, x1, at(a), a, x0, at(a), a); }
  for (const e of [-1, 1]) p.at(e < 0 ? x0 : x1, 0, (z0 + z1) / 2, (e * PI) / 2, () => p.face((z0 - z1) / 2, (z1 - z0) / 2, -1.6, y - 0.06, 0));
  if (!d) return;
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const l = (z1 - z0) / n, z = z0 + (i + 0.5) * l, x = (e < 0 ? x0 : x1) + e * 0.24, h = 0.2 + 0.1 * Math.abs(sin(i * 2.3 + e));
    p.ink(stones[(i * 2 + (e > 0 ? 1 : 0)) % stones.length]!); p.at(x, at(z), z, 0.09 * sin(i * 5.1 + e), () => p.box(-0.26, 0.26, -0.5, h, -l / 2 + 0.05, l / 2 - 0.05, "d"));
  }
}
/** Bougainvillea: ragged paper flowers in heaps, with dark leaves between them. Heaps at the corner of the house (|x| > 9.4) show on both its sides. */
export function vine(p: Press, d: Level, spots: [x: number, y: number, r: number][], z: number, seed: number, leaf = C.dark, blooms = [s("#cf3f7c"), s("#a92a66"), s("#e0598f")]) {
  const r = rnd(seed), fine = d > 1, rag = (x: number, y: number, k: number, n: number, q: number): Pt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + q, w = k * (i % 2 ? 0.62 : 0.9 + 0.2 * sin(i * 4 + q * 9)); return [x + cos(a) * w, y + sin(a) * w]; });
  for (const [x, y, k] of spots) for (const [yaw, e] of [[0, 0], [x > 0 ? PI / 2 : -PI / 2, 1]] as const) {
    if (e && Math.abs(x) < 9.4) continue;
    p.at(x, y, z - (e ? k * 0.5 : 0), yaw, () => {
      const lift = e ? 0.25 : 0, n = fine ? round((e ? 6 : 10) + k * (e ? 6 : 13)) : 3;
      p.ink(leaf, M.leaf).flat(rag(0, 0, k * 1.12, fine ? 14 : 8, 1), lift); p.ink(C.dark, M.paint, { line: 1 }).flat(rag(k * 0.2, -k * 0.5, k * 0.7, fine ? 12 : 6, 2), lift + 0.03);
      for (let i = 0; i < n; i++) { const a = r() * 2 * PI, q = Math.sqrt(r()) * k * 0.86; p.ink(blooms[i % blooms.length]!, M.paint, { line: 1 }).flat(rag(cos(a) * q, sin(a) * q + k * 0.1, k * (fine ? 0.2 : 0.44), 6, a), lift + 0.05 + i * 0.008); }
    });
  }
}
