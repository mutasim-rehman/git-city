import { parked } from "@/game/content/vehicleShapes";
import { CHANNEL, GATES, MINAR, OVAL, PIT, QUARTER, TANK } from "@/lib/city/park";
import { seen } from "../palette";
import { lime, look, rnd, type Look } from "./facade";
import { CREAM, Floor, GRASS, STONE, edge, floorInk } from "./floor";
import { chhatri, dome } from "./house";
import { museum, observatory, vault } from "./finds";
import { bench, pots } from "./props";
import { M, Press, hole, hood, reveal, wall } from "./press";
import { lampPier, railing, type Block } from "./rails";

/** Crown Park, drawn. See lib/city/park.ts for the plan. */
const { abs, atan2, ceil, cos, hypot, max, min, PI, round, sin, sqrt, tan } = Math;
const s = seen;
type Ink = ReturnType<typeof floorInk>;
const lawn = floorInk(GRASS[0]!, M.lawn), mown = floorInk(GRASS[0]!, M.lawn, 1), dark = floorInk("#6b7a35", M.lawn), pale = floorInk("#8d9446", M.lawn), walk = floorInk("#cd9a7c", M.yard), paving = floorInk("#dcb294", M.paving), stone = floorInk(STONE, M.kerb), step = floorInk("#d6b48c", M.block), water = floorInk("#2a7078", M.water, 0, 1);
const marble = s("#f1e0be"), rock = s("#c7a583"), copper = s("#4f9a8a"), teal = s("#2e7a78"), wood = s("#8a5636"), gold = s("#e6b04f"), crimson = s("#c93c3e"), leaf = s("#5f7a35"), foam = s("#eaf0e2");
type Area = [number, number, number, number, Ink | null, number?];

/**
 * Fill a rectangle with ground, cut round the areas laid on it. The first area that fits wins.
 * Every cut runs right across, so neighbours share their corners and no gap opens where the city bends.
 */
function quilt(f: Floor, x0: number, x1: number, z0: number, z1: number, base: Ink, areas: Area[]) {
  const cuts = (lo: number, hi: number, all: number[]) => [lo, ...[...all].sort((a, b) => a - b).filter((v, i, l) => v > lo + 0.06 && v < hi - 0.06 && !(i && v - l[i - 1]! < 0.06)), hi];
  const xs = cuts(x0, x1, areas.flatMap((a) => [a[0], a[1]])), zs = cuts(z0, z1, areas.flatMap((a) => [a[2], a[3]]));
  for (let j = 1; j < zs.length; j++)
    for (let i = 1; i < xs.length; i++) {
      const x = (xs[i]! + xs[i - 1]!) / 2, z = (zs[j]! + zs[j - 1]!) / 2, hit = areas.find((a) => x > a[0] && x < a[1] && z > a[2] && z < a[3]);
      if (!hit || hit[4]) f.rect(hit?.[4] ?? base, xs[i - 1]!, xs[i]!, zs[j - 1]!, zs[j]!, hit?.[5] ?? 0.02);
    }
}
/** An upright strip between two points on the plan. It faces the side where `to` lies. */
function upright(f: Floor, i: Ink, a: number[], b: number[], y0: number, y1: number, to: number[]) {
  const n = max(1, ceil(hypot(b[0]! - a[0]!, b[1]! - a[1]!) / 15)), front = -(b[1]! - a[1]!) * (to[0]! - a[0]!) + (b[0]! - a[0]!) * (to[1]! - a[1]!) > 0;
  for (let k = 0; k < n; k++) {
    const at = (t: number) => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t] as const, [p, q] = [at((front ? k : k + 1) / n), at((front ? k + 1 : k) / n)];
    f.at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2).ink(i.color, i.mat, { phase: i.phase, line: i.line }).quad(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y1, p[1]);
  }
}
/** A low pierced wall with stone piers. */
function parapet(g: Floor, blocks: Block[], ax: number, az: number, bx: number, bz: number, y = 0.1) {
  const l = hypot(bx - ax, bz - az), n = max(1, round(l / 7.4)), yaw = atan2(-(bz - az), bx - ax), w = l / n;
  for (let i = 0; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, p = g.at(x, z);
    p.at(x, y, z, yaw, () => {
      p.ink(rock, M.block).box(0, w, 0, 0.24, -0.26, 0.26, "lrd");
      p.ink(marble).box(0, w, 0.84, 1.0, -0.3, 0.3, "lr");
      p.ink(s("#dcb98e"), M.jali, { phase: 90 }).face(0.36, w - 0.36, 0.24, 0.84, 0.1);
      p.at(w, 0, 0, PI, () => p.face(0.36, w - 0.36, 0.24, 0.84, 0.1));
      const post = (u: number) => { p.ink(marble, M.block).box(u - 0.36, u + 0.36, 0, 1.24, -0.36, 0.36, "d"); p.ink(lime).lathe([[0.3, 1.24], [0.38, 1.44], [0.2, 1.68], [0.02, 1.9]], u, 0, 0, 6, true); };
      post(0);
      if (i === n - 1) post(w);
    });
  }
  blocks.push([(ax + bx) / 2, (az + bz) / 2, 0.36, l / 2, 1.4, "rail", atan2(bx - ax, bz - az)]);
}
/** Clipped hedge. */
function hedge(g: Floor, ax: number, az: number, bx: number, bz: number, h = 1.05, w = 0.55, paint = leaf) {
  const l = hypot(bx - ax, bz - az), n = max(1, ceil(l / 15)), yaw = atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, p = g.at(x, z), u = l / n;
    p.at(x, 0, z, yaw, () => {
      p.ink(paint, M.leaf).face(0, u, 0, h, w).quad(0, h, w, u, h, w, u, h + 0.16, 0, 0, h + 0.16, 0).quad(0, h + 0.16, 0, u, h + 0.16, 0, u, h, -w, 0, h, -w);
      p.at(u, 0, 0, PI, () => p.face(0, u, 0, h, w));
      if (!i) p.quad(0, 0, -w, 0, 0, w, 0, h, w, 0, h, -w);
      if (i === n - 1) p.quad(u, 0, w, u, 0, -w, u, h, -w, u, h, w);
    });
  }
}
/** An eight-sided pavilion: arches below, a wide eave, small domes round the terrace and a great one in the middle. */
function baradari(p: Press, R: number, k: Look, paint: string) {
  const side = 2 * R * tan(PI / 8), C = R / cos(PI / 8), foot = 0.75, h = foot + R * 0.98, at = PI / 8;
  p.ink(rock, M.block).lathe([[C * 1.24, 0], [C * 1.24, 0.38], [C * 1.14, 0.39], [C * 1.14, foot], [0.01, foot + 0.01]], 0, 0, 0, 8, false, at);
  for (let i = 0; i < 8; i++) p.at(0, 0, 0, (i * PI) / 4, () => {
    const o = hole("cusp", 0, side * 0.64, foot, h * 0.52, side * 0.34, 5);
    wall(p.ink(k.wall, k.stuff), -side / 2, side / 2, foot, h, [o], R);
    reveal(p.ink(k.trim, M.paint, { hollow: 0.12 }), o, R - 0.8, R);
    hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), o, 0.36, R, R + 0.14, 0.5);
    p.ink(k.band, M.jali, { phase: 60 }).box(-side / 2, side / 2, h - 1.15, h - 0.45, R, R + 0.09, "bud");
    // The far walls seen through the near arches.
    p.at(0, 0, 0, PI, () => wall(p.ink(k.wall, M.paint, { hollow: 0.16 }), -side / 2 + 0.33, side / 2 - 0.33, foot, h, [o], -R + 0.8));
  });
  p.ink(k.wall, M.paint, { hollow: 0.6 }).lathe([[0.01, h - 0.3], [C * 0.93, h - 0.31]].reverse() as [number, number][], 0, 0, 0, 8, false, at);
  // The eave throws a deep shadow; the terrace stands above it.
  p.ink(k.trim, M.paint, { hollow: 0.5 }).lathe([[C, h - 0.3], [C * 1.3, h - 0.62]], 0, 0, 0, 8, false, at);
  p.ink(k.trim).lathe([[C * 1.3, h - 0.62], [C * 1.02, h + 0.18], [C * 1.02, h + 0.9], [C * 0.96, h + 0.9], [C * 0.96, h + 0.3], [0.01, h + 0.31]], 0, 0, 0, 8, false, at);
  for (let i = 0; i < 8; i++) { const a = at + (i * PI) / 4; chhatri(p, sin(a) * R * 0.94, h + 0.3, cos(a) * R * 0.94, R * 0.115, k, paint, 1); }
  const r = R * 0.52, up = h + 0.3, tall = R * 0.56, w = 2 * r * tan(PI / 8);
  for (let i = 0; i < 8; i++) p.at(0, up, 0, (i * PI) / 4, () => {
    p.ink(k.wall, k.stuff).face(-w / 2, w / 2, 0, tall, r);
    p.ink(k.band, M.jali, { phase: 40 }).quad(-w * 0.28, tall * 0.16, r + 0.04, w * 0.28, tall * 0.16, r + 0.04, w * 0.28, tall * 0.76, r + 0.04, -w * 0.28, tall * 0.76, r + 0.04);
  });
  p.ink(k.trim).lathe([[r * 1.09, up + tall - 0.2], [r * 1.42, up + tall - 0.1], [r * 1.1, up + tall + 0.35]], 0, 0, 0, 8, false, at);
  dome(p, 0, up + tall + 0.2, 0, r * 0.98, paint, k.trim, 2, true);
  return h;
}
/** Water rising from a pipe and falling back in a few pen strokes. */
function jet(p: Press, x: number, y: number, z: number, h: number) {
  p.ink(foam, M.paint, { glow: 0.12, line: 1 }).lathe([[0.05, 0], [0.09, h * 0.5], [0.2, h * 0.86], [0.12, h], [0.01, h * 1.05]], x, y, z, 5, true);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI, c = cos(a), q = sin(a);
    let l = [0.06, h * 0.95];
    for (const [r, v] of [[h * 0.16, h * 0.98], [h * 0.3, h * 0.72], [h * 0.38, h * 0.28], [h * 0.41, 0]]) { p.rod(x + c * l[0]!, y + l[1]!, z + q * l[0]!, x + c * r!, y + v!, z + q * r!, 0.035); l = [r!, v!]; }
  }
}
/** A wooden rowing boat with a painted canopy. */
function boat(p: Press, x: number, y: number, z: number, yaw: number, paint: string, cloth: string) {
  p.at(x, y, z, yaw, () => {
    const at = (t: number) => { const w = 1.05 * (1 - abs(t) ** 2.6), rise = 0.62 + 0.75 * t ** 4; return { l: t * 3.9, w, rise }; };
    for (let i = 0; i < 10; i++) {
      const a = at(-1 + i / 5), b = at(-1 + (i + 1) / 5);
      p.ink(i % 2 ? paint : paint, M.plank);
      p.quad(-b.w * 0.6, -0.1, b.l, -a.w * 0.6, -0.1, a.l, -a.w, a.rise, a.l, -b.w, b.rise, b.l).quad(a.w * 0.6, -0.1, a.l, b.w * 0.6, -0.1, b.l, b.w, b.rise, b.l, a.w, a.rise, a.l);
      p.ink(lime).quad(-b.w - 0.05, b.rise - 0.16, b.l, -a.w - 0.05, a.rise - 0.16, a.l, -a.w - 0.05, a.rise, a.l, -b.w - 0.05, b.rise, b.l).quad(a.w + 0.05, a.rise - 0.16, a.l, b.w + 0.05, b.rise - 0.16, b.l, b.w + 0.05, b.rise, b.l, a.w + 0.05, a.rise, a.l);
      p.ink(wood, M.plank, { hollow: 0.35 }).quad(-a.w * 0.9, 0.3, a.l, a.w * 0.9, 0.3, a.l, b.w * 0.9, 0.3, b.l, -b.w * 0.9, 0.3, b.l);
    }
    p.ink(wood); for (const a of [-1, 1]) for (const b of [-1.2, 1.4]) p.rod(a * 0.8, 0.4, b, a * 0.8, 2.3, b, 0.05);
    for (let i = 0; i < 5; i++) { const a = -1.5 + i * 0.64, c = i % 2 ? s("#f2dcae") : cloth; p.ink(c, M.cloth).quad(1.05, 2.2, a + 0.64, 1.05, 2.2, a, 0, 2.85, a, 0, 2.85, a + 0.64).quad(-1.05, 2.2, a, -1.05, 2.2, a + 0.64, 0, 2.85, a + 0.64, 0, 2.85, a); }
  });
}
/** A pool or channel sunk in the ground: water, inner walls and a stone rim. */
function basin(f: Floor, x0: number, x1: number, z0: number, z1: number, level = -0.24) {
  f.rect(water, x0, x1, z0, z1, level);
  const c = [(x0 + x1) / 2, (z0 + z1) / 2];
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]] as const) upright(f, step, [...a], [...b], level - 0.2, 0.3, c);
  edge(f, stone, x0 - 0.62, x1 + 0.62, z0 - 0.62, z1 + 0.62, 0.3, 0.62);
}
/** Star-shaped flower bed with a clipped tree in the middle. */
function star(f: Floor, g: Floor, x: number, z: number, R: number, colors: string[]) {
  const n = 16, at = (i: number, r: number, y: number) => [x + sin((i / n) * 2 * PI) * r, y, z + cos((i / n) * 2 * PI) * r] as [number, number, number];
  for (let i = 0; i < n; i++) {
    const a = i % 2 ? R * 0.66 : R, b = i % 2 ? R : R * 0.66;
    f.tri(floorInk(colors[(i >> 1) % colors.length]!, M.bloom), at(i, R * 0.2, 0.3), at(i, a, 0.22), at(i + 1, b, 0.22));
    f.tri(floorInk(colors[(i >> 1) % colors.length]!, M.bloom), at(i, R * 0.2, 0.3), at(i + 1, b, 0.22), at(i + 1, R * 0.2, 0.3));
    f.kerb(stone, at(i, a * 1.05, 0.26), at(i + 1, b * 1.05, 0.26), at(i + 1, b * 0.98, 0.26), at(i, a * 0.98, 0.26), i * 2);
    f.quad(walk, at(i, R * 1.08, 0.055), at(i + 1, R * 1.08, 0.055), at(i + 1, R * 1.34, 0.055), at(i, R * 1.34, 0.055));
    f.tri(walk, at(i, a * 1.04, 0.05), at(i + 1, b * 1.04, 0.05), at(i + (i % 2 ? 0 : 1), R * 1.1, 0.05));
  }
  const p = g.at(x, z);
  p.ink(rock, M.block).lathe([[R * 0.21, 0], [R * 0.21, 0.6], [R * 0.17, 0.62]], x, 0, z, 8, false);
  p.ink(leaf, M.leaf).lathe([[R * 0.17, 0.5], [R * 0.2, 1.4], [R * 0.13, 2.5], [R * 0.05, 2.9], [R * 0.13, 3.4], [R * 0.14, 4.1], [R * 0.05, 5.0], [0.02, 5.3]], x, 0, z, 9, true);
}

/** North-west: steps down to the water, a causeway and a pavilion on its island. */
function tankGarden(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z, w, d, cut, water: level, isle } = TANK, W = w + 7.6, D = d + 7.6, c = [x, z];
  quilt(f, -QUARTER.out, -QUARTER.in, -QUARTER.far, -QUARTER.near, lawn, [
    [x - w, x + w, z - d, z + d, null], [x - W, x + W, z - D, z + D, paving, 0.05], [x + W, -QUARTER.in, z - 4, z + 4, paving, 0.05],
    [-79, -73, z + D, -66, walk, 0.05], [-66, -QUARTER.in, -58.6, -53.4, walk, 0.05], [-43.2, -38.8, -53.4, -44, walk, 0.05],
  ]);
  const ring = (inset: number) => { const a = w - inset, b = d - inset, k = cut - inset * 0.586; return [[k - a, -b], [a - k, -b], [a, k - b], [a, b - k], [a - k, b], [k - a, b], [-a, b - k], [-a, k - b]].map(([u, v]) => [x + u!, z + v!]); };
  // The corners reach half a metre under the paving beside them, so that no gap opens where the ground bends.
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.tri(paving, [x + a * (w + 0.5), 0.04, z + b * (d + 0.5)], [x + a * (w - cut - 0.5), 0.04, z + b * (d + 0.5)], [x + a * (w + 0.5), 0.04, z + b * (d - cut - 0.5)]);
  for (let k = 0; k < 4; k++) {
    const outer = ring(k * 0.95 - 0.45), inner = ring(k * 0.95 + 0.5), y = 0.14 - k * 0.47;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, A = outer[i]!, B = outer[j]!, C = inner[j]!, E = inner[i]!, n = max(1, ceil(hypot(B[0]! - A[0]!, B[1]! - A[1]!) / 15));
      const mix = (p: number[], q: number[], t: number): [number, number, number] => [p[0]! + (q[0]! - p[0]!) * t, y, p[1]! + (q[1]! - p[1]!) * t];
      for (let m = 0; m < n; m++) f.quad(k ? step : stone, mix(A, B, m / n), mix(A, B, (m + 1) / n), mix(E, C, (m + 1) / n), mix(E, C, m / n));
      upright(f, step, E, C, y - (k === 3 ? 1.4 : 0.47), y, c);
      if (!k) upright(f, stone, A, B, 0.02, y, [A[0]! * 2 - c[0]!, A[1]! * 2 - c[1]!]);
    }
  }
  { // The water, laid as three strips and four corners.
    const a = w - 3.3, b = d - 3.3, k = cut - 1.9;
    f.rect(water, x - a + k, x + a - k, z - b, z + b, level);
    for (const e of [-1, 1]) {
      f.rect(water, min(x + e * a, x + e * (a - k)), max(x + e * a, x + e * (a - k)), z - b + k, z + b - k, level);
      for (const o of [-1, 1]) f.tri(water, [x + e * a, level, z + o * (b - k)], [x + e * (a - k), level, z + o * b], [x + e * (a - k), level, z + o * (b - k)]);
    }
  }
  const rim = ring(0.05);
  for (let i = 0; i < 8; i++) {
    const [ax, az] = rim[i]!, [bx, bz] = rim[(i + 1) % 8]!;
    if (i !== 2) parapet(g, blocks, ax!, az!, bx!, bz!);
    else { parapet(g, blocks, ax!, az!, bx!, z - 3.3); parapet(g, blocks, bx!, z + 3.3, bx!, bz!); }
  }
  // Causeway on four arches.
  const from = x + isle - 0.2, to = x + w + 0.4, mid = (from + to) / 2, half = (to - from) / 2;
  f.rect(paving, from, to, z - 3, z + 3, 0.16);
  const p = g.at(mid, z);
  p.at(mid, 0, z, 0, () => {
    const n = 4, b = (2 * half) / n, holes = Array.from({ length: n }, (_, i) => hole("segment", -half + (i + 0.5) * b, b * 0.62, level - 1.2, level + 0.5, 0.95, 4));
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { wall(p.ink(rock, M.block), -half, half, level - 1.2, 0.16, holes, 3.05); for (const h of holes) hood(p.ink(s("#e39c78"), M.ring), h, 0.3, 3.05, 3.15); });
    for (const h of holes) reveal(p.ink(rock, M.block, { hollow: 0.35 }), h, -3.05, 3.05, false);
  });
  for (const e of [-1, 1]) parapet(g, blocks, from, z + e * 3.15, to, z + e * 3.15);
  // The island.
  const q = g.at(x, z), C = isle / cos(PI / 8), corner = (i: number, r: number) => { const a = PI / 8 + (i * PI) / 4; return [x + sin(a) * r, z + cos(a) * r] as const; };
  q.ink(rock, M.block).lathe([[C, level - 1.5], [C, -0.1], [C + 0.3, -0.05], [C + 0.3, 0.16]], x, 0, z, 8, false, PI / 8);
  for (let i = 0; i < 8; i++) {
    const [ax, az] = corner(i, C + 0.3), [bx, bz] = corner(i + 1, C + 0.3), [px, pz] = corner(i, C - 0.4), [qx, qz] = corner(i + 1, C - 0.4);
    f.tri(paving, [x, 0.16, z], [ax, 0.16, az], [bx, 0.16, bz]);
    if (i !== 1) parapet(g, blocks, px, pz, qx, qz, 0.14);
  }
  q.at(x, 0.16, z, 0, () => baradari(q, 7.9, { ...look("saddar", 4), wall: marble, trim: lime }, copper));
  blocks.push([x, z, 6.4, 6.4, 9, "building"]);
  // A brick gate stands where the causeway leaves the bank.
  const k = look("brick", 5), gx = x + w + 4, o = g.at(gx, z);
  o.at(gx, 0.05, z, PI / 2, () => {
    const h = hole("cusp", 0, 4.6, 0, 3.7, 2.4, 6);
    for (const yaw of [0, PI]) o.at(0, 0, 0, yaw, () => {
      wall(o.ink(k.wall, M.brick), -4.7, 4.7, 0, 8.4, [h], 1.2);
      hood(o.ink(s("#e39c78"), M.ring), h, 0.42, 1.2, 1.36, 0.6);
      for (const e of [-1, 1]) o.ink(k.band, M.jali, { phase: 90 }).quad(e * 3.55 - 0.7, 2.2, 1.24, e * 3.55 + 0.7, 2.2, 1.24, e * 3.55 + 0.7, 5.6, 1.24, e * 3.55 - 0.7, 5.6, 1.24);
      o.ink(lime).box(-5, 5, 8.1, 8.6, 0.9, 1.7, "b");
    });
    reveal(o.ink(k.wall, M.brick, { hollow: 0.2 }), h, -1.2, 1.2, false);
    o.ink(k.wall, M.brick).box(-4.7, 4.7, 0, 8.4, -1.2, 1.2, "fbud");
    o.ink(s("#c79a80"), M.roof).slab(-4.7, 4.7, -1.2, 1.2, 8.5);
    for (const e of [-1, 1]) chhatri(o, e * 3.6, 8.6, 0, 0.95, k, copper, 2);
    dome(o, 0, 8.6, 0, 1.15, copper, lime, 2);
  });
  for (const e of [-1, 1]) blocks.push([gx, z + e * 3.5, 1.2, 1.2, 9, "building"]);
  boat(g.at(-84, -230), -84, level, -230, 0.5, teal, crimson);
  boat(g.at(-52, -222), -52, level, -222, -0.9, crimson, s("#e9ae3c"));
  boat(g.at(-78, -128), -78, level, -128, 1.9, s("#3b5488"), crimson);
  for (const [a, b] of [[x - W + 1, z - D + 1], [x + W - 1, z - D + 1], [x - W + 1, z + D - 1], [x + W - 1, z + D - 1], [x + W - 1, z - 46], [x + W - 1, z + 46]] as const) lampPier(g.at(a, b), a, b, true);

  // The observatory, with the great stone sundial beside it.
  observatory(f, g, blocks);
  sundial(g.at(-41, -34), -41, -34, blocks);
}
/** A stair that points at the pole star and throws its shadow on two marble arcs. */
function sundial(p: Press, x: number, z: number, blocks: Block[]) {
  const paint = s("#d9825f"), R = 7.2;
  p.at(x, 0, z, PI / 2, () => {
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { const e = yaw ? -1 : 1; p.ink(paint, M.plaster); if (e > 0) p.quad(-9, 0, 0.9, 9, 0, 0.9, 9, 10.6, 0.9, 9, 10.6, 0.9); else p.quad(-9, 0, 0.9, 9, 0, 0.9, -9, 10.6, 0.9, -9, 10.6, 0.9); });
    p.ink(paint, M.plaster).quad(9, 0, 0.9, 9, 0, -0.9, 9, 10.6, -0.9, 9, 10.6, 0.9);
    p.ink(marble).quad(-9, 0.02, 0.9, 9, 10.62, 0.9, 9, 10.62, -0.9, -9, 0.02, -0.9);
    for (let i = 1; i < 15; i++) { const u = -9 + i * 1.2; p.ink(marble, M.block).box(u, u + 1.2, (i - 0.4) * 0.7066, (i + 0.35) * 0.7066, -0.62, 0.62, "drb"); }
    chhatri(p, 9, 10.6, 0, 0.9, { wall: marble, trim: lime }, copper, 2);
    for (const e of [-1, 1]) p.at(3, 0, e * 0.9, e > 0 ? -PI / 2 : PI / 2, () => {
      const n = 9, inner = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI * 0.5; return [e * -1 * sin(a) * -R, R - cos(a) * R + 0.5] as [number, number]; }), outer = inner.map(([u, v], i) => { const a = (i / n) * PI * 0.5; return [u + e * sin(a) * 1.1, v - cos(a) * 0.5 + 0.2 * sin(a)] as [number, number]; });
      p.ink(paint, M.plaster);
      for (const zz of [-1, 1]) for (let i = 0; i < n; i++) { const [a, b, c, d] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!]; if (zz * e > 0) p.quad(a[0], a[1], zz, b[0], b[1], zz, c[0], c[1], zz, d[0], d[1], zz); else p.quad(b[0], b[1], zz, a[0], a[1], zz, d[0], d[1], zz, c[0], c[1], zz); }
      p.ink(marble);
      for (let i = 0; i < n; i++) { const a = inner[i]!, b = inner[i + 1]!; if (e > 0) p.quad(a[0], a[1], 1, b[0], b[1], 1, b[0], b[1], -1, a[0], a[1], -1); else p.quad(a[0], a[1], -1, b[0], b[1], -1, b[0], b[1], 1, a[0], a[1], 1); }
    });
  });
  blocks.push([x, z, 1, 9, 10, "building"], [x + 4.4, z - 3, 4, 1.1, 3, "rail"], [x - 4.4, z - 3, 4, 1.1, 3, "rail"]);
}

/** North-east: four lawns between channels of running water, as Mughal gardens are laid out. */
function channelGarden(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z, half: h, pool } = CHANNEL, I = QUARTER.in, O = QUARTER.out, k = 0.62, side = 7.2;
  const runs: [number, number, number, number][] = [[x - h, x + h, -294, z - pool - 5], [x - h, x + h, z + pool + 5, -80], [I + 5, x - pool - 5, z - h, z + h], [x + pool + 5, O - 4, z - h, z + h]];
  quilt(f, I, O, -QUARTER.far, -QUARTER.near, mown, [
    ...runs.map(([a, b, c, d]): Area => [a - k, b + k, c - k, d + k, null]),
    [x - pool - k, x + pool + k, z - pool - k, z + pool + k, null],
    [x - pool - 5, x + pool + 5, z - pool - 5, z + pool + 5, paving, 0.05],
    [x - side, x + side, -298, -76, walk, 0.05], [I, O, z - side, z + side, walk, 0.05],
    [I, O, -76, -70, walk, 0.05], [53.9, 59.1, -70, -55, walk, 0.05], [I, 52, -46.6, -41.4, walk, 0.05],
  ]);
  for (const r of runs) {
    basin(f, ...r);
    const long = r[1] - r[0] > r[3] - r[2], n = round(max(r[1] - r[0], r[3] - r[2]) / 18);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = long ? r[0] + (r[1] - r[0]) * t : x, v = long ? z : r[2] + (r[3] - r[2]) * t, p = g.at(u, v); p.ink(marble).lathe([[0.42, -0.4], [0.5, 0.05], [0.16, 0.12]], u, 0, v, 8, false); jet(p, u, 0.05, v, 1.9); }
  }
  basin(f, x - pool, x + pool, z - pool, z + pool);
  const p = g.at(x, z);
  p.ink(marble, M.block).lathe([[4.2, -0.5], [4.2, 0.4], [3.7, 0.42], [3.7, 0.7], [0.7, 0.72], [0.5, 2.3], [2.3, 2.75], [2.4, 3.0], [2.1, 3.0], [0.4, 2.7], [0.3, 4.2], [1.1, 4.5], [1.1, 4.66], [0.2, 4.6], [0.1, 5.2]], x, 0, z, 12, false);
  jet(p, x, 5.1, z, 3.2);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; jet(p, x + sin(a) * 7.2, -0.2, z + cos(a) * 7.2, 2.6); }
  blocks.push([x, z, pool + 0.6, pool + 0.6, 1.2, "rail"]);
  for (const [a, b, c, d] of runs) blocks.push([(a + b) / 2, (c + d) / 2, (b - a) / 2 + 0.6, (d - c) / 2 + 0.6, 0.62, "rail"]);
  // Lawns edged with clipped hedges, each with a star of flowers.
  const beds = [["#c93c3e", "#e9ae3c"], ["#c2417a", "#f0d8ae"], ["#e07a3a", "#c93c3e"], ["#7a3b72", "#e9ae3c"]];
  [[I + 1.4, x - side - 1.6, -299, z - side - 1.6], [x + side + 1.6, O - 1.4, -299, z - side - 1.6], [I + 1.4, x - side - 1.6, z + side + 1.6, -77.6], [x + side + 1.6, O - 1.4, z + side + 1.6, -77.6]].forEach(([a, b, c, d], i) => {
    const mx = (a! + b!) / 2, mz = (c! + d!) / 2;
    star(f, g, mx, mz, 13, beds[i]!);
    for (const [ax, az, bx, bz] of [[a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c]] as number[][]) {
      const l = hypot(bx! - ax!, bz! - az!), u = (bx! - ax!) / l, v = (bz! - az!) / l, gap = 3.4;
      hedge(g, ax! + u * 1.4, az! + v * 1.4, ax! + u * (l / 2 - gap), az! + v * (l / 2 - gap));
      hedge(g, ax! + u * (l / 2 + gap), az! + v * (l / 2 + gap), bx! - u * 1.4, bz! - v * 1.4);
    }
    for (const e of [-1, 1]) { f.rect(walk, mx - 2, mx + 2, e < 0 ? c! : mz + 17.2, e < 0 ? mz - 17.2 : d!, 0.045); f.rect(walk, e < 0 ? a! : mx + 17.2, e < 0 ? mx - 17.2 : b!, mz - 2, mz + 2, 0.045); }
  });
  for (const e of [-1, 1]) for (const o of [-1, 1]) { const a = x + e * (pool + 3.4), b = z + o * (pool + 3.4); lampPier(g.at(a, b), a, b, true); }

  museum(f, g, blocks);
}

/** South-east: a cricket ground, and the stair down to the archive. The cricket club beside it is a place of its own. */
function cricket(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z, w, d } = OVAL, I = QUARTER.in, O = QUARTER.out;
  quilt(f, I, O, QUARTER.near, QUARTER.far, lawn, [[PIT.x0, 59.4, PIT.z0, PIT.z1, null], [59.4, PIT.x1, 59.4, 64.6, null], [40, 45, 42.6, 56, walk, 0.045], [40, 45, 68, 101, walk, 0.045], [I, O, 37.4, 42.6, walk, 0.05], [I, 129.6, 101, 107, walk, 0.05], [125.4, 129.6, 107, 252, walk, 0.05]]);
  // Mown in bands of light and dark.
  const n = 20, wide = (v: number) => w * sqrt(max(0, 1 - ((v - z) / d) ** 2));
  for (let i = 0; i < n; i++) {
    const a = z - d + (2 * d * i) / n, b = z - d + (2 * d * (i + 1)) / n;
    for (let k = 0; k < 6; k++) { const t = -1 + k / 3, u = -1 + (k + 1) / 3; f.quad(i % 2 ? pale : dark, [x + wide(a) * t, 0.075, a], [x + wide(a) * u, 0.075, a], [x + wide(b) * u, 0.075, b], [x + wide(b) * t, 0.075, b]); }
  }
  const rope = floorInk(CREAM, M.kerb), P = (i: number, k: number, y: number) => { const a = (i / 72) * 2 * PI; return [x + cos(a) * w * k, y, z + sin(a) * d * k] as [number, number, number]; };
  for (let i = 0; i < 72; i++) f.kerb(rope, P(i, 0.985, 0.28), P(i + 1, 0.985, 0.28), P(i + 1, 0.976, 0.28), P(i, 0.976, 0.28), i * 5);
  f.rect(floorInk("#d3ae7c", M.earth), x - 2.6, x + 2.6, z - 15, z + 15, 0.12);
  const chalk = floorInk(CREAM, M.mark, 0, 1);
  for (const e of [-1, 1]) {
    f.rect(chalk, x - 2.4, x + 2.4, min(z + e * 11.4, z + e * 11.6), max(z + e * 11.4, z + e * 11.6), 0.15);
    f.rect(chalk, x - 2.4, x + 2.4, min(z + e * 13.4, z + e * 13.6), max(z + e * 13.4, z + e * 13.6), 0.15);
    const p = g.at(x, z + e * 13.5);
    for (const o of [-0.24, 0, 0.24]) p.ink(s("#e8c98c")).lathe([[0.05, 0.1], [0.05, 1.42], [0.01, 1.48]], x + o, 0, z + e * 13.5, 5, true);
    // Sight screens on wheels.
    const v = z + e * (d + 2.2);
    p.at(x, 0, v, e > 0 ? PI : 0, () => { p.ink(marble, M.plank).box(-7, 7, 1, 6.6, -0.12, 0.12, ""); p.ink(teal); for (const o of [-6.4, 0, 6.4]) p.box(o - 0.14, o + 0.14, 0.2, 6.8, -0.4, -0.12, "d").rod(o, 0.2, -2, o, 4.6, -0.3, 0.09); });
    blocks.push([x, v, 7, 0.8, 6, "rail"]);
  }
  vault(f, g, blocks);
}

/** South-west: the minar on its star, at the end of a walk of flags. */
function minarSquare(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z, r: R } = MINAR, I = QUARTER.in, O = QUARTER.out, n = 32;
  quilt(f, -O, -I, QUARTER.near, QUARTER.far, lawn, [[x - 7, x + 7, 13, z - R + 6, paving, 0.05], [x + R - 6, -I, z - 5, z + 5, paving, 0.05], [x - 7, x + 7, z + R - 6, 299, walk, 0.05], [-O, -I, 37.4, 42.6, walk, 0.05], [-O + 2, -I - 2, 236, 241, walk, 0.05]]);
  const P = (i: number, r: number, y = 0.09) => [x + sin((i / n) * 2 * PI) * r, y, z + cos((i / n) * 2 * PI) * r] as [number, number, number];
  const bands: [number, number, Ink, Ink][] = [[14, 20, paving, walk], [20, 21.4, stone, stone], [21.4, 27, walk, walk], [27, 34, floorInk("#c93c3e", M.bloom), walk], [34, 35.4, stone, stone], [35.4, R, paving, paving]];
  for (let i = 0; i < n; i++) {
    for (const [a, b, p, q] of bands) { const bed = p.mat === M.bloom && i % 4 < 2; f.quad(p.mat === M.bloom ? (bed ? floorInk(["#c93c3e", "#e9ae3c", "#c2417a", "#e07a3a"][(i >> 2) % 4]!, M.bloom) : q) : i % 2 ? p : q, P(i, a, bed ? 0.3 : 0.09), P(i + 1, a, bed ? 0.3 : 0.09), P(i + 1, b, bed ? 0.3 : 0.09), P(i, b, bed ? 0.3 : 0.09)); }
    f.kerb(stone, P(i, R + 0.4, 0.26), P(i + 1, R + 0.4, 0.26), P(i + 1, R - 0.1, 0.26), P(i, R - 0.1, 0.26), i * 8);
    if (i % 4 < 2) { f.kerb(stone, P(i, 26.6, 0.4), P(i + 1, 26.6, 0.4), P(i + 1, 27.1, 0.4), P(i, 27.1, 0.4), i); f.kerb(stone, P(i, 34.4, 0.4), P(i + 1, 34.4, 0.4), P(i + 1, 33.9, 0.4), P(i, 33.9, 0.4), i); }
  }
  const p = g.at(x, z), brick = s("#c87358");
  p.at(x, 0, z, 0, () => {
    p.ink(rock, M.block).lathe([[15, 0], [15, 0.6], [13.4, 0.61], [13.4, 1.2], [11.8, 1.21], [11.8, 1.8], [10.2, 1.81], [10.2, 2.4], [0.01, 2.41]], 0, 0, 0, 16, false, PI / 16);
    // Eight stone petals open round the foot.
    for (let i = 0; i < 8; i++) p.at(0, 2.4, 0, (i * PI) / 4, () => {
      const line = [[8.8, 0, 2.9], [7.3, 4.2, 2.5], [6.9, 8.4, 1.9], [7.7, 12.4, 1.0], [9.0, 15.2, 0.06]];
      for (let j = 1; j < line.length; j++) {
        const [a, u, v] = line[j - 1]!, [b, q, w] = line[j]!;
        p.ink(i % 2 ? marble : s("#e6b98c"), M.block).quad(-v!, u!, a!, v!, u!, a!, w!, q!, b!, -w!, q!, b!);
        p.ink(marble, M.block, { hollow: 0.14 }).quad(v!, u!, a! - 0.5, -v!, u!, a! - 0.5, -w!, q!, b! - 0.3, w!, q!, b! - 0.3);
        p.ink(lime).quad(v!, u!, a!, v!, u!, a! - 0.5, w!, q!, b! - 0.3, w!, q!, b!).quad(-v!, u!, a! - 0.5, -v!, u!, a!, -w!, q!, b!, -w!, q!, b! - 0.3);
      }
    });
    // The shaft narrows in four stages, each with its own balcony.
    const stage = [[5.1, 2.4, 4.3, 26], [4.0, 26, 3.4, 48], [3.1, 48, 2.7, 66], [2.4, 66, 2.1, 80]];
    stage.forEach(([a, y, b, t], i) => {
      p.ink(i % 2 ? s("#e3b488") : brick, i % 2 ? M.block : M.brick).lathe([[a!, y!], [b!, t!]], 0, 0, 0, 12, false);
      p.ink(marble); for (let j = 0; j < 12; j += 2) { const c = (j / 12) * 2 * PI, q = 1.03; p.rod(sin(c) * a! * q, y!, cos(c) * a! * q, sin(c) * b! * q, t!, cos(c) * b! * q, 0.2 - i * 0.03); }
      p.ink(s("#a9543f"), M.jali, { phase: 60 }).lathe([[b! * 1.03, t! - 4.4], [b! * 1.03, t! - 2.6]], 0, 0, 0, 12, false);
      const c = b! + 1.5;
      p.ink(marble, M.paint, { hollow: 0.35 }).lathe([[b!, t! - 1.9], [c, t! - 0.2]], 0, 0, 0, 12, false);
      p.ink(lime).lathe([[c, t! - 0.2], [c + 0.15, t! + 0.1], [c, t! + 0.3], [b! - 0.4, t! + 0.31]], 0, 0, 0, 12, false);
      p.ink(marble, M.jali, { phase: 60 }).lathe([[c - 0.1, t! + 0.3], [c - 0.1, t! + 1.5]], 0, 0, 0, 12, false);
      p.ink(lime).lathe([[c, t! + 1.5], [c, t! + 1.7], [c - 0.3, t! + 1.7]], 0, 0, 0, 12, false);
      for (let j = 0; j < 4; j++) p.at(0, 0, 0, (j * PI) / 2 + PI / 12, () => p.ink(teal, M.glass, { phase: i * 40 + j * 9 }).quad(-0.5, y! + (t! - y!) * 0.45, a! * 0.955, 0.5, y! + (t! - y!) * 0.45, a! * 0.955, 0.45, y! + (t! - y!) * 0.62, a! * 0.94, -0.45, y! + (t! - y!) * 0.62, a! * 0.94, [0, 0, 1, 0, 1, 3, 0, 3]));
    });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.ink(marble).lathe([[0.16, 80.3], [0.14, 84.6]], sin(a) * 1.75, 0, cos(a) * 1.75, 5, true); }
    p.ink(s("#ffcf7a"), M.lamp, { glow: 1 }).lathe([[0.7, 80.4], [0.9, 82.4], [0.7, 84.2]], 0, 0, 0, 8, true);
    p.ink(lime).lathe([[1.7, 84.4], [2.7, 84.5], [2.0, 85.3]], 0, 0, 0, 12, false);
    dome(p, 0, 85.2, 0, 1.9, copper, lime, 2, true);
    p.ink(gold, M.iron).lathe([[0.12, 89], [0.05, 96]], 0, 0, 0, 5, true);
  });
  blocks.push([x, z, 13, 13, 2.4, "building"], [x, z, 5.4, 5.4, 96, "building"]);
  for (let v = 29; v <= 100; v += 10.5) for (const e of [-1, 1]) { const u = x + e * 12.6; flag(g.at(u, v), u, v, e); }
  for (let i = 0; i < 8; i++) { const a = PI / 8 + (i * PI) / 4, u = x + sin(a) * 38, v = z + cos(a) * 38; lampPier(g.at(u, v), u, v, true); }
}
/** Green and white cloth on a tall white pole. */
function flag(p: Press, x: number, z: number, e: number) {
  p.ink(marble).lathe([[0.4, 0], [0.4, 0.5], [0.13, 0.7], [0.08, 11.4], [0.16, 11.5], [0.02, 11.9]], x, 0, z, 6, true);
  p.at(x, 0, z, e * 0.5 + 0.4, () => {
    let u = 0.08, w = 0;
    for (let i = 0; i < 5; i++) {
      const b = u + 0.92, c = 0.34 * sin((i + 1) * 1.25), g = 0.07 * (i + 1);
      p.ink(i ? s("#2c6a4a") : marble, M.cloth).quad(u, 8.6 - g + 0.07, w, b, 8.6 - g, c, b, 11.1 - g, c, u, 11.1 - g + 0.07, w).quad(b, 8.6 - g, c, u, 8.6 - g + 0.07, w, u, 11.1 - g + 0.07, w, b, 11.1 - g, c);
      u = b; w = c;
    }
  });
}

/** The promenade beside the avenue, the railings round each quarter and their gates. */
function bounds(f: Floor, g: Floor, rails: Floor, blocks: Block[]) {
  const { walk: W, in: I, out: O, near: N, far: F } = QUARTER, r = rnd(77);
  const fence = (ax: number, az: number, bx: number, bz: number) => {
    if (hypot(bx - ax, bz - az) < 3) return;
    railing(g, rails, ax, az, bx, bz, 0.04, false);
    blocks.push([(ax + bx) / 2, (az + bz) / 2, abs(bx - ax) / 2 + 0.25, abs(bz - az) / 2 + 0.25, 1.9, "rail"]);
  };
  const pier = (x: number, z: number) => {
    const p = g.at(x, z), k = look("brick", 8);
    p.ink(k.wall, M.brick).box(x - 0.85, x + 0.85, 0, 4.3, z - 0.85, z + 0.85, "d"); p.ink(lime).box(x - 1.05, x + 1.05, 4.3, 4.7, z - 1.05, z + 1.05, "").box(x - 1, x + 1, 0, 0.6, z - 1, z + 1, "d");
    chhatri(p, x, 4.7, z, 0.72, k, copper, 1);
    blocks.push([x, z, 1, 1, 5, "building"]);
  };
  for (const e of [-1, 1]) for (const o of [-1, 1]) {
    // It reaches a hand's width under the pavement of the avenue. Edge to edge, the bend of the city would open a crack.
    f.rect(paving, min(e * (W - 0.2), e * I), max(e * (W - 0.2), e * I), min(o * N, o * F), max(o * N, o * F), 0.085);
    // Beside the avenue, broken by the gates.
    let from = o < 0 ? -F : N;
    for (const [, at, w] of GATES.filter(([side, at]) => side === e && at * o > 0).sort((a, b) => a[1] - b[1])) { fence(e * I, from, e * I, at - w); pier(e * I, at - w); pier(e * I, at + w); from = at + w; }
    fence(e * I, from, e * I, o < 0 ? -N : F);
    // Along the cross street, with a way through to the minar.
    if (e < 0 && o > 0) { fence(-O, N, MINAR.x - 8, N); fence(MINAR.x + 8, N, -I, N); pier(MINAR.x - 8, N); pier(MINAR.x + 8, N); }
    else fence(e * I, o * N, e * O, o * N);
    fence(e * I, o * F, e * O, o * F);
    if (e < 0 && o < 0) { fence(-O, -F, -O, -199); fence(-O, -169, -O, -N); }
    else fence(e * O, o * N, e * O, o * F);
    // Seats and pots between the trees.
    for (let i = 0; i < 9; i++) {
      const z = o * (30 + i * 30), x = e * 18.4, p = g.at(x, z);
      if (GATES.some(([side, at, w]) => side === e && abs(z - at) < w + 3) || (e > 0 && o < 0 && (abs(z + 200) < 14 || abs(z + 281) < 14))) continue;
      p.at(x, 0.1, z, e > 0 ? -PI / 2 : PI / 2, () => (r() < 0.7 ? bench(p) : pots(p)));
      blocks.push([x, z, 0.6, 1.5, 1.2, "planter"]);
    }
  }
}
/** Painted bays under the cars parked beside the promenade. */
function bays(f: Floor) {
  const line = floorInk(CREAM, M.mark, 0, 1);
  for (const { x, z } of parked) {
    for (const e of [-1, 1]) f.rect(line, x - 3.9, x + 3.9, z + e * 5.7 - 0.09, z + e * 5.7 + 0.09, 0.13);
    f.rect(line, x + 3.72, x + 3.9, z - 5.7, z + 5.7, 0.13);
  }
}
export function drawPark(f: Floor, g: Floor, rails: Floor, blocks: Block[]) {
  bays(f);
  tankGarden(f, g, blocks);
  channelGarden(f, g, blocks);
  cricket(f, g, blocks);
  minarSquare(f, g, blocks);
  bounds(f, g, rails, blocks);
}
