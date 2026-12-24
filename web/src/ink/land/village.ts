import { SHRINE } from "@/lib/city/decks";
import { onGaragePlot } from "@/lib/city/garages";
import { drawnLand, land, nearestPass, surface, urban } from "@/lib/city/relief";
import { nearestNetworkRoad, settlementPadAt } from "@/lib/city/roadNetwork";
import { PAINTS, iron, jharoka, lime, look, rnd } from "../build/facade";
import type { Floor } from "../build/floor";
import { chhatri, dome } from "../build/house";
import { M, hole, hood, reveal, wall, type Press } from "../build/press";
import type { Block } from "../build/rails";
import { sow, type Garden } from "../nature/garden";
import type { Species } from "../nature/trees";
import { seen } from "../palette";

/**
 * Settlements in the hills. The places were chosen by testing which hillsides a
 * driver looks at from the road, so each one turns up as part of a view.
 */
const { atan2, cos, floor, hypot, max, min, PI, round, sin } = Math;
const s = seen, FLOOR = 3.9;
const WHITE = ["#f5e8d2", "#f1ddc3", "#f7ecd8", "#ead5b8"].map(s), WARM = ["#cf6f4f", "#dc8a5e", "#e3ad66", "#c9583f", "#dfa07a"].map(s), COOL = ["#8fb3a8", "#e5b7a0"].map(s);
const ROOF = s("#cb8468"), TILE = s("#c25a41"), STONE = s("#cda682"), CLAY = s("#c98f62"), YARD = s("#c39a70"), DOOR = ["#2e7a78", "#7b4a30", "#3b5488", "#4e9a8c"].map(s), GREEN = s("#3f8f6a"), COPPER = s("#4f9a8a"), GOLD = s("#dfae4c"), TANK = s("#3d6f8c"), FLAG = ["#2f8f63", "#c93c3e", "#f5e8d2", "#e9ae3c"].map(s);

type Hamlet = {
  x: number; z: number; rows: number; cols: number; seed: number; prayer?: boolean; pitched?: boolean;
  /** Below 1 the houses stand closer together. */
  tight?: number;
  /** Places to leave open: x, z, radius. */
  clear?: [number, number, number][];
};
const HAMLETS: Hamlet[] = [
  // Around Lake Azure, on both shores and in the bowl below the summit.
  { x: -1448, z: -2262, rows: 5, cols: 8, seed: 1, prayer: true }, { x: -900, z: -1838, rows: 4, cols: 9, seed: 2, prayer: true },
  { x: -684, z: -2732, rows: 4, cols: 6, seed: 3 }, { x: -1196, z: -2566, rows: 3, cols: 6, seed: 4 }, { x: -640, z: -1838, rows: 3, cols: 5, seed: 5 },
  // Down the two arms of the pass.
  { x: 152, z: -1900, rows: 4, cols: 6, seed: 6, prayer: true }, { x: 84, z: -1548, rows: 3, cols: 5, seed: 7 }, { x: -396, z: -1968, rows: 3, cols: 5, seed: 8 },
  { x: -1440, z: -1960, rows: 4, cols: 5, seed: 9 }, { x: -1800, z: -1690, rows: 3, cols: 6, seed: 10, prayer: true }, { x: -1262, z: -1372, rows: 3, cols: 5, seed: 11 },
  // Above the ring road and the eastern farms.
  { x: 1090, z: -1650, rows: 4, cols: 6, seed: 12, prayer: true }, { x: 752, z: -1762, rows: 4, cols: 5, seed: 13 }, { x: 2024, z: 1100, rows: 3, cols: 6, seed: 14, prayer: true },
  { x: 1990, z: 480, rows: 3, cols: 5, seed: 15 }, { x: 1000, z: 742, rows: 4, cols: 5, seed: 16 }, { x: -1770, z: -196, rows: 3, cols: 6, seed: 17, prayer: true }, { x: -936, z: -1140, rows: 3, cols: 5, seed: 18 },
];
/** Farms with a walled yard: x, z. */
const FARMS: [number, number][] = [[-1728, -1284], [1476, 804], [648, 948], [540, -1500], [-1224, -708], [1700, 690], [1560, 930], [-1560, -1480], [-1080, -940], [300, -1720], [-240, -2010], [-560, -1990], [1840, 700], [-1840, -420], [-1010, -1290], [1230, -1560], [2060, 760], [1330, 1040], [-1690, -1560], [-1420, -1620]];

const dry = (x: number, z: number, room: number) => {
  if (urban(x, z) < 24 + room || drawnLand(x, z) < surface(x, z) + 1.6 || nearestPass(x, z).distance < 24 + room) return false;
  const net = nearestNetworkRoad(x, z);
  return net.distance > net.width / 2 + 9 + room && settlementPadAt(x, z).blend < 0.05 && !onGaragePlot(x, z, 10 + room);
};
/** The way the hill falls, as a unit step, and how steep it is. */
function fall(x: number, z: number, e: number) {
  const gx = (land(x + e, z) - land(x - e, z)) / (2 * e), gz = (land(x, z + e) - land(x, z - e)) / (2 * e), l = hypot(gx, gz) || 1;
  return { x: -gx / l, z: -gz / l, steep: l };
}
const round4 = (w: number, d: number) => [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]] as const;

/** A house of plastered stone. Its front faces +z, its floor is at 0 and it is 2w wide and 2d deep. */
export function home(p: Press, w: number, d: number, floors: number, paint: string, trim: string, seed: number, pitched = false, plain = false) {
  const h = floors * FLOOR, r = rnd(seed * 13 + 3), m = max(1, round((2 * w) / 2.8)), n = max(1, round((2 * d) / 3.4));
  p.ink(paint, M.panesPlaster, { phase: [1, 2, 0, 1][seed % 4]! + ((seed % 31) << 3) });
  round4(w, d).forEach(([L, K, yaw], i) => { const c = i % 2 ? n : m; p.at(0, 0, 0, yaw, () => p.quad(-L, 0, K, L, 0, K, L, h, K, -L, h, K, [0, 0.07, c, 0.07, c, floors, 0, floors])); });
  if (pitched) {
    // A tiled roof with deep eaves, its ridge along the hill.
    const e = 0.7, k = h + d * 0.72;
    p.ink(TILE, M.tin).quad(-w - e, h - 0.35, d + e, w + e, h - 0.35, d + e, w + e, k, 0, -w - e, k, 0).quad(w + e, h - 0.35, -d - e, -w - e, h - 0.35, -d - e, -w - e, k, 0, w + e, k, 0);
    p.quad(-w - e, h - 0.5, -d - e, w + e, h - 0.5, -d - e, w + e, h - 0.5, d + e, -w - e, h - 0.5, d + e);
    p.ink(paint, M.plaster);
    for (const q of [-1, 1]) p.at(0, 0, 0, (q * PI) / 2, () => p.quad(-d, h, w, d, h, w, 0.02, k - 0.2, w, -0.02, k - 0.2, w));
  } else {
    const top = h + 0.85, a = w + 0.14, b = d + 0.14, i = 0.34;
    p.ink(trim, M.plaster).box(-a, a, h - 0.2, top, -b, b, "ud");
    for (const [L, K, yaw] of round4(a, b)) p.at(0, 0, 0, yaw, () => { p.quad(-L, top, K, L, top, K, L - i, top, K - i, -L + i, top, K - i); p.quad(L - i, h, K - i, -L + i, h, K - i, -L + i, top, K - i, L - i, top, K - i); });
    p.ink(ROOF, M.roof).slab(-w, w, -d, d, h + 0.06);
    if (!plain) {
      // What people keep on the roof: the stair hut, a tank, washing.
      const q = seed % 2 ? 1 : -1;
      if (r() < 0.8) p.ink(paint, M.plaster).box(q * (w - 1.8) - 1.4, q * (w - 1.8) + 1.4, h, h + 2.7, -d + 0.5, -d + 3, "d").ink(trim, M.plaster).box(q * (w - 1.8) - 1.6, q * (w - 1.8) + 1.6, h + 2.7, h + 2.95, -d + 0.3, -d + 3.2, "d");
      if (r() < 0.4) p.ink(TANK).lathe([[0.85, 0.5], [0.85, 1.9], [0.3, 2.4]], -q * (w - 1.7), h, -d + 1.8, 7, false);
      if (r() < 0.45) for (let k = 0; k < 3; k++) { const u = -w * 0.5 + k * w * 0.42, v = u + 0.9 + 0.5 * r(), z = d * 0.3; p.ink(PAINTS.cloth[floor(r() * 8)]!, M.cloth).quad(u, h + 1, z, v, h + 1, z, v, h + 2.2, z, u, h + 2.2, z, [0, 0, 1, 0, 1, 1, 0, 1]).quad(v, h + 1, z, u, h + 1, z, u, h + 2.2, z, v, h + 2.2, z, [0, 0, 1, 0, 1, 1, 0, 1]); }
    }
  }
  p.ink(DOOR[seed % 4]!, M.plank).box(-0.75, 0.75, 0, 2.75, d, d + 0.08, "bud");
  if (!plain && seed % 3) p.shine(0.6, 0, d + 1, 6.4, 0.72, seed % 2);
  if (!plain && seed % 5 < 3) {
    // A shaded porch, or a timber gallery upstairs.
    const up = floors > 1 && seed % 2 === 0, y = up ? FLOOR : 0, x = w * 0.92, out = up ? 1.7 : 2.6;
    if (up) p.ink(DOOR[(seed >> 2) % 4]!, M.plank).box(-x, x, y - 0.2, y, d, d + out, "b").ink(DOOR[(seed >> 2) % 4]!, M.jali, { phase: 30 }).box(-x, x, y, y + 1, d + out - 0.1, d + out, "ud");
    p.ink(trim);
    for (let k = 0; k < 4; k++) { const u = -x + 0.2 + (k * (2 * x - 0.4)) / 3; p.box(u - 0.14, u + 0.14, y, y + 3, d + out - 0.34, d + out - 0.06, "ud"); }
    p.ink(pitched ? TILE : ROOF, M.tin).quad(-x - 0.3, y + 2.85, d + out + 0.3, x + 0.3, y + 2.85, d + out + 0.3, x + 0.3, y + 3.5, d, -x - 0.3, y + 3.5, d).quad(x + 0.3, y + 2.8, d + out + 0.3, -x - 0.3, y + 2.8, d + out + 0.3, -x - 0.3, y + 3.45, d, x + 0.3, y + 3.45, d);
  }
}
/** The stone terrace a house stands on, down to the lowest ground under it. */
export function terrace(p: Press, w: number, back: number, front: number, foot: number) {
  p.ink(STONE, M.block).box(-w, w, foot, 0, -back, front, "ud").ink(YARD, M.earth).slab(-w, w, -back, front, 0.02);
  p.ink(lime, M.plaster).box(-w, w, 0, 0.7, front - 0.34, front, "d");
}
/** The lowest drawn ground under a turned rectangle. */
function lowest(x: number, z: number, yaw: number, w: number, back: number, front: number) {
  let y = Infinity;
  for (const u of [-w, 0, w]) for (const v of [-back, 0, front]) y = min(y, drawnLand(x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v));
  return y;
}

/** A small village mosque: three domes, three arches and one minaret. */
export function prayer(p: Press, seed: number) {
  const w = 6.6, d = 4.2, h = 6.4, white = WHITE[seed % 4]!, k = { wall: white, trim: lime }, green = seed % 2 ? GREEN : COPPER;
  const holes = [-4.2, 0, 4.2].map((x, i) => hole("ogee", x, i === 1 ? 3 : 2.5, 0, i === 1 ? 2.9 : 2.6, i === 1 ? 2 : 1.6, 4));
  p.ink(white, M.plaster);
  wall(p, -w, w, 0, h, holes, d);
  p.ink(s("#5a3a2c"), M.paint, { hollow: 0.8 }).face(-w, w, 0, 4.9, d - 1.4);
  p.ink(white, M.plaster, { hollow: 0.2 });
  for (const q of holes) { reveal(p, q, d - 1.4, d, false); }
  for (const q of holes) hood(p.ink(green), q, 0.24, d, d + 0.08, 0, false);
  p.ink(white, M.panesPlaster, { phase: 1 + ((seed % 31) << 3) });
  for (const [L, K, yaw] of round4(w, d).slice(1)) p.at(0, 0, 0, yaw, () => p.quad(-L, 0, K, L, 0, K, L, h, K, -L, h, K, [0, 0.07, round(L), 0.07, round(L), 1, 0, 1]));
  p.ink(lime).course(w, d, h - 0.25, h + 0.2, 0.3).ink(green, M.jali, { phase: 30 }).box(-w, w, h - 1, h - 0.3, d, d + 0.07, "bud").ink(white, M.plaster).slab(-w, w, -d, d, h + 0.2);
  for (const [x, q] of [[-4.2, 1.7], [0, 2.5], [4.2, 1.7]] as const) dome(p, x, h + 0.2, 0, q, x ? white : green, lime, 1);
  for (const x of [-4.2, 0, 4.2]) p.shine(x, 0, d + 1.2, x ? 5.6 : 8, 0.85, 5);
  const X = w + 1.9;
  p.ink(white, M.plaster).lathe([[1.7, -3], [1.6, 0], [1.6, 1.2], [1.3, 1.5], [1.05, 13.4], [1.75, 14.2], [1.75, 15], [1.2, 15.04]], X, 0, d - 1.2, 8, false);
  p.ink(green).lathe([[1.36, 5.6], [1.42, 5.7], [1.42, 6.1], [1.3, 6.2]], X, 0, d - 1.2, 8, false).lathe([[1.22, 10], [1.3, 10.1], [1.3, 10.5], [1.18, 10.6]], X, 0, d - 1.2, 8, false);
  chhatri(p, X, 15.04, d - 1.2, 1.05, k, green, 2, 6);
}

export function hamlet(g: Floor, garden: Garden, blocks: Block[], v: Hamlet) {
  const r = rnd(v.seed * 97 + 11), down = fall(v.x, v.z, 60), cx = -down.z, cz = down.x, taken: [number, number, number][] = [...(v.clear ?? [])], k = v.tight ?? 1;
  const free = (x: number, z: number, room: number) => dry(x, z, room) && taken.every(([a, b, q]) => hypot(a - x, b - z) > q + room);
  /** Puts something on its own terrace and turns it to look down the hill. */
  const place = (x: number, z: number, w: number, back: number, front: number, h: number, make: (p: Press) => void) => {
    const f = fall(x, z, 16), t = 0.35 * min(1, f.steep * 3), yaw = atan2(down.x * (1 - t) + f.x * t, down.z * (1 - t) + f.z * t) + (r() - 0.5) * 0.42, y = drawnLand(x, z) + 0.35 + 1.2 * min(1, f.steep), foot = lowest(x, z, yaw, w, back, front) - y - 0.8;
    g.at(x, z).at(x, y, z, yaw, () => { terrace(g.at(x, z), w, back, front, min(-0.5, foot)); make(g.at(x, z)); });
    const m = (front - back) / 2, X = x + sin(yaw) * m, Z = z + cos(yaw) * m;
    blocks.push([X, Z, w, (front + back) / 2, h - foot, "building", yaw, y + foot]);
    taken.push([x, z, max(w, back)]);
    return { y, yaw };
  };
  if (v.prayer) for (const [a, b] of [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12], [18, 10]] as const) { const x = v.x + cx * a + down.x * b, z = v.z + cz * a + down.z * b; if (free(x, z, 9)) { place(x, z, 10, 6, 8.5, 7, (p) => prayer(p, v.seed)); break; } }
  for (let j = 0; j < v.rows; j++) for (let i = 0; i < v.cols; i++) {
    // Rows slide past one another and bend with the hill, the way a village grows.
    const slide = 9 * sin(j * 2.4 + v.seed * 1.7), a = (i + 0.5 * (j & 1) - (v.cols - 1) / 2) * 13 * k + slide + (r() - 0.5) * 6.5, b = ((v.rows - 1) / 2 - j) * 13.5 * k + (r() - 0.5) * 5 + 4.5 * sin(a * 0.05 + v.seed) + 2.2 * sin(a * 0.17 + v.seed * 3), [r1, r2, r3, r4] = [r(), r(), r(), r()];
    const x = v.x + cx * a + down.x * b, z = v.z + cz * a + down.z * b, edge = hypot(a / (v.cols * 6.5 * k), b / (v.rows * 6.75 * k + 4));
    const w = 3.3 + 2 * r1, d = 2.9 + 1.1 * r2;
    if (edge > 0.8 + 0.36 * r3 || !free(x, z, 5 * k * k) || fall(x, z, 14).steep > 1.05) {
      // Where no house fits there is a tree.
      if (dry(x, z, 1) && taken.every(([p, q, m]) => hypot(p - x, q - z) > m + 1.5) && r4 < 0.8) { const kind: Species = r4 < 0.2 ? "poplar" : r4 < 0.44 ? "shade" : r4 < 0.56 ? "cypress" : r4 < 0.66 ? "flame" : "gold"; sow(garden, kind, x, drawnLand(x, z) - 0.2, z, kind === "poplar" ? 16 + 5 * r1 : 9 + 6 * r1); }
      continue;
    }
    const seed = floor(r() * 997), floors = r3 < 0.58 ? 1 : r3 < 0.95 ? 2 : 3, paint = r4 < 0.58 ? WHITE[seed % 4]! : r4 < 0.92 ? WARM[seed % 5]! : COOL[seed % 2]!, trim = r4 < 0.58 && seed % 3 ? s("#cf7a5c") : lime;
    const { y, yaw } = place(x, z, w + 0.9, d + 0.8, d + 3.6, floors * FLOOR + 0.8, (p) => {
      home(p, w, d, floors, paint, trim, seed, v.pitched);
      // A lower wing makes the outline step.
      if (seed % 3 === 0 && floors > 1) p.at((seed % 2 ? 1 : -1) * (w + 1.5), 0, -0.6, 0, () => home(p, 1.8, d - 0.7, floors - 1, seed % 4 ? paint : WARM[seed % 5]!, trim, seed + 4, v.pitched, true));
    });
    if (r1 < 0.36) sow(garden, "bougain", x + sin(yaw) * (d + 1.6) + cos(yaw) * w * 0.8, y, z + cos(yaw) * (d + 1.6) - sin(yaw) * w * 0.8, 2.6 + 1.6 * r2);
    if (r2 < 0.42) { const u = x - sin(yaw) * (d + 4.5) + cos(yaw) * (r3 - 0.5) * 8, q = z - cos(yaw) * (d + 4.5) - sin(yaw) * (r3 - 0.5) * 8; if (dry(u, q, 0) && taken.every(([p, b2, m]) => hypot(p - u, b2 - q) > m + 0.5)) sow(garden, r1 < 0.5 ? "shade" : "cypress", u, drawnLand(u, q) - 0.2, q, 8 + 5 * r3); }
  }
}

/** A farm: two rooms behind a mud wall, with a shade tree, hay and a rope bed. */
function farm(g: Floor, garden: Garden, blocks: Block[], x: number, z: number, seed: number) {
  if (!dry(x, z, 11)) return;
  const r = rnd(seed * 41 + 7), f = fall(x, z, 24), yaw = f.steep > 0.04 ? atan2(f.x, f.z) : r() * 6, y = drawnLand(x, z) + 0.5 + 5 * min(0.3, f.steep), p = g.at(x, z), W = 11, B = 8.5, F = 9.5, foot = lowest(x, z, yaw, W, B, F) - y - 0.8, tone = [CLAY, s("#d8a878"), s("#b97a56")][seed % 3]!;
  p.at(x, y, z, yaw, () => {
    p.ink(STONE, M.block).box(-W, W, foot, 0, -B, F, "ud").ink(YARD, M.earth).slab(-W, W, -B, F, 0.02);
    // Mud walls with rounded tops, open at the gate.
    const run = (x0: number, x1: number, z0: number, z1: number) => p.ink(tone, M.plaster).box(x0, x1, 0, 2.1, z0, z1, "ud").box(x0 + 0.08, x1 - 0.08, 2.1, 2.35, z0 + 0.08, z1 - 0.08, "d");
    run(-W, -W + 0.6, -B, F); run(W - 0.6, W, -B, F); run(-W + 0.6, -2.2, F - 0.6, F); run(2.2, W - 0.6, F - 0.6, F); run(-W + 0.6, W - 0.6, -B, -B + 0.6);
    for (const q of [-1, 1]) p.ink(tone, M.plaster).box(q * 2.7 - 0.6, q * 2.7 + 0.6, 0, 3.6, F - 0.9, F + 0.3, "d").ink(lime, M.plaster).box(q * 2.7 - 0.75, q * 2.7 + 0.75, 3.6, 3.9, F - 1.05, F + 0.45, "d");
    p.at(-2.4, 0, -B + 4.6, 0, () => home(p, 7, 3.2, 1, tone, lime, seed * 3 + 1));
    p.shine(-1, 0, 0.6, 7.5, 0.8, 1);
    if (seed % 2) p.at(8.2, 0, -2.5, -PI / 2, () => home(p, 3.4, 2.1, 1, tone, lime, seed + 6, false, true));
    // Hay under a mud cap, and firewood.
    for (let i = 0; i < 1 + (seed % 3); i++) p.ink(GOLD, M.lawn).lathe([[1.5, 0], [1.75, 1.3], [1.2, 2.6], [0.05, 3.7]], -W + 3.2 + i * 3.4, 0, F - 3.4 - (i % 2), 9, true);
    p.ink(DOOR[1]!, M.plank).box(5.6, 8.2, 0.55, 0.72, 3.4, 4.8, "");
    for (const u of [5.75, 8.05]) for (const v of [3.55, 4.65]) p.box(u - 0.09, u + 0.09, 0, 0.55, v - 0.09, v + 0.09, "ud");
  });
  blocks.push([x + sin(yaw) * (F - B) / 2, z + cos(yaw) * (F - B) / 2, W, (F + B) / 2, 2.4 - foot, "building", yaw, y + foot]);
  const at = (u: number, v: number) => [x + cos(yaw) * u + sin(yaw) * v, z - sin(yaw) * u + cos(yaw) * v] as const, [tx, tz] = at(6, 1.4);
  sow(garden, seed % 3 ? "shade" : "banyan", tx, y, tz, 10 + 4 * r());
  for (let i = 0; i < 5; i++) { const [u, v] = at(-W - 3 - 2 * r(), -B + i * 4.4); if (dry(u, v, 0)) sow(garden, "poplar", u, drawnLand(u, v) - 0.2, v, 15 + 6 * r()); }
}

/** A round watchtower of brick and stone with an open lantern on top. */
function watchtower(g: Floor, blocks: Block[], x: number, z: number, seed: number) {
  const y = drawnLand(x, z), foot = lowest(x, z, 0, 7, 7, 7) - y - 2, p = g.at(x, z), k = look("brick", seed), copper = [COPPER, GREEN][seed % 2]!;
  p.at(x, y, z, fall(x, z, 40).x, () => {
    p.ink(STONE, M.block).lathe([[7.4, foot], [6.6, 0.4], [6.2, 1.2], [5.7, 8.4]], 0, 0, 0, 8, false).ink(lime).lathe([[5.7, 8.4], [6.3, 8.8], [6.3, 9.3], [5.3, 9.4]], 0, 0, 0, 8, false);
    p.ink(k.wall, M.brick).lathe([[5.1, 9.4], [4.6, 18]], 0, 0, 0, 8, false);
    for (let i = 0; i < 8; i++) p.at(0, 0, 0, ((i + 0.5) / 8) * 2 * PI, () => {
      for (const [h, q] of [[10.4, 4.72], [14, 4.4]] as const) { const a = hole("point", 0, 1.3, h, h + 1.6, 1.1, 3); p.ink(s("#4a332b"), M.paint, { hollow: 0.8 }).plate([[-0.65, h], [0.65, h], [0.65, h + 1.6], [0, h + 2.7], [-0.65, h + 1.6]], q - 0.1, q + 0.04); hood(p.ink(lime), a, 0.2, q, q + 0.14, 1.6, false); }
      p.ink(s("#5a3a2c"), M.paint, { hollow: 0.7 }).box(-0.2, 0.2, 3, 5, 5.5, 5.72, "bud");
    });
    p.ink(lime).lathe([[4.6, 17.4], [5.6, 18.2], [5.6, 18.8], [4.7, 18.82]], 0, 0, 0, 8, false).ink(ROOF, M.roof).lathe([[4.7, 18.82], [0.02, 18.84]], 0, 0, 0, 8, false);
    p.ink(k.wall, M.brick);
    for (let i = 0; i < 16; i++) p.at(0, 0, 0, (i / 16) * 2 * PI, () => p.box(-0.55, 0.55, 18.8, 19.9, 4.75, 5.2, "d"));
    chhatri(p, 0, 18.84, 0, 3, k, copper, 2, 8);
    p.ink(iron, M.iron).rod(0, 27, 0, 0, 33, 0, 0.09).ink(FLAG[seed % 2]!, M.cloth).quad(0.1, 30.8, 0, 3.1, 30.5, 0.4, 3.1, 32.3, 0.4, 0.1, 32.8, 0, [0, 0, 1, 0, 1, 1, 0, 1]).quad(3.1, 30.5, 0.4, 0.1, 30.8, 0, 0.1, 32.8, 0, 3.1, 32.3, 0.4, [0, 0, 1, 0, 1, 1, 0, 1]);
  });
  blocks.push([x, z, 5.6, 5.6, 30 - foot, "building", 0, y + foot]);
}
/** A white shrine in the lake, with a green dome, steps down to the water, flags, and an arched causeway to the shore. */
function shrine(g: Floor, garden: Garden, blocks: Block[]) {
  const { x, z, y, w: X, d: Z, shore, half } = SHRINE, p = g.at(x, z), white = WHITE[0]!, k = { wall: white, trim: lime }, under = -6;
  p.at(x, y, z, 0, () => {
    p.ink(STONE, M.block).box(-X, X, under, 0, -Z, Z, "ud").ink(s("#e2c7a2"), M.paving).slab(-X, X, -Z, Z, 0.02);
    for (let i = 1; i < 4; i++) p.ink(STONE, M.block).box(-X - i * 0.9, X + i * 0.9, under, -0.38 * i, -Z - i * 0.9, Z - 0.6, "d");
    const w = 5.6, h = 7;
    for (const [, , a] of round4(1, 1)) p.at(0, 0, -2, a, () => {
      const holes = [-3.5, 0, 3.5].map((u, i) => hole("cusp", u, i === 1 ? 2.8 : 2.1, 0, i === 1 ? 3 : 2.8, i === 1 ? 2 : 1.4, 4));
      p.ink(white, M.plaster); wall(p, -w, w, 0, h, holes, w);
      p.ink(white, M.plaster, { hollow: 0.25 }); for (const q of holes) reveal(p, q, w - 1, w, false);
      p.ink(s("#4a3a34"), M.paint, { hollow: 0.75 }).face(-w, w, 0, 5.2, w - 1);
      for (const q of holes) hood(p.ink(GREEN), q, 0.22, w, w + 0.08, 0, false);
      p.ink(GREEN, M.jali, { phase: 30 }).box(-w, w, h - 1.2, h - 0.4, w, w + 0.07, "bud");
    });
    p.at(0, 0, -2, 0, () => {
      p.ink(lime).course(w, w, h - 0.3, h + 0.3, 0.6).ink(white, M.plaster).slab(-w, w, -w, w, h + 0.3);
      p.ink(white, M.plaster).lathe([[4.5, h + 0.3], [4.5, h + 2.2]], 0, 0, 0, 8, false, PI / 8);
      dome(p, 0, h + 2.2, 0, 4.1, GREEN, lime, 2, true);
      for (const u of [-1, 1]) for (const v of [-1, 1]) { p.ink(white, M.plaster).lathe([[0.85, 0], [0.7, h + 1.4]], u * w, 0, v * w, 8, false); chhatri(p, u * w, h + 1.4, v * w, 0.85, k, GREEN, 2, 4); }
    });
    // Pavilions at the corners of the platform, and flags left by travellers.
    for (const u of [-1, 1]) for (const v of [-1, 1]) chhatri(p, u * (X - 1.6), 0, v * (Z - 1.6), 1.25, k, v > 0 ? white : GREEN, 2, 4);
    for (let i = 0; i < 10; i++) { const u = (i < 5 ? -1 : 1) * (X - 4 - (i % 5) * 0.7), v = Z - 2.4 - (i % 5) * 1.3, t = 5.6 + ((i * 37) % 5) * 0.8, c = FLAG[i % 4]!; p.ink(DOOR[1]!).rod(u, 0, v, u, t, v, 0.06).ink(c, M.cloth).quad(u, t - 1.3, v, u + 1.9, t - 1.6, v + 0.3, u + 1.8, t - 0.4, v + 0.3, u, t, v, [0, 0, 1, 0, 1, 1, 0, 1]).quad(u + 1.9, t - 1.6, v + 0.3, u, t - 1.3, v, u, t, v, u + 1.8, t - 0.4, v + 0.3, [0, 0, 1, 0, 1, 1, 0, 1]); }
    // A low wall round the edge, open to the causeway.
    const rim = (x0: number, x1: number, z0: number, z1: number) => { p.ink(white, M.paint).box(x0, x1, 0, 0.8, z0, z1, "ud").ink(lime, M.paint).box(x0 - 0.06, x1 + 0.06, 0.8, 1, z0 - 0.06, z1 + 0.06, "d"); blocks.push([x + (x0 + x1) / 2, z + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 1.6, "rail", 0, y]); };
    rim(-X, -X + 0.4, -Z, Z); rim(X - 0.4, X, -Z, Z); rim(-X, X, -Z, -Z + 0.4); rim(-X, -half, Z - 0.4, Z); rim(half, X, Z - 0.4, Z);
  });
  blocks.push([x, z - 2, 6.4, 6.4, 14, "building", 0, y - 1]);
  sow(garden, "banyan", x + 9.4, y, z - 6.5, 12); sow(garden, "cypress", x - 9.4, y, z - 7.6, 12); sow(garden, "cypress", x - 9.4, y, z + 0.4, 10); sow(garden, "bougain", x + 9.8, y, z + 1.6, 3.4);
  const z0 = z + Z, n = round((shore - z0) / 10), L = (shore - z0) / n;
  for (let i = 0; i < n; i++) {
    const c = z0 + (i + 0.5) * L, q = g.at(x, c), h = hole("point", 0, L * 0.66, under, -2.7, 1.9, 5);
    q.at(x, y, c, PI / 2, () => {
      for (const yaw of [0, PI]) q.at(0, 0, 0, yaw, () => {
        q.ink(STONE, M.block); wall(q, -L / 2, L / 2, under, 0, [h], half);
        hood(q.ink(lime), h, 0.3, half, half + 0.1, 0, false);
        q.ink(white, M.paint).box(-L / 2, L / 2, 0, 0.75, half - 0.42, half, "lrd").ink(lime, M.paint).box(-L / 2, L / 2, 0.75, 0.95, half - 0.5, half + 0.08, "lrd");
        q.ink(lime, M.paint).box(-L / 2 - 0.35, -L / 2 + 0.35, under, 1.5, half - 0.6, half + 0.35, "db");
      });
      q.ink(STONE, M.block, { hollow: 0.35 }); reveal(q, h, -half, half, false);
      q.ink(s("#e2c7a2"), M.paving).slab(-L / 2, L / 2, -half, half, 0.02);
    });
  }
  for (const e of [-1, 1]) blocks.push([x + e * (half - 0.2), (z0 + shore) / 2, 0.3, (shore - z0) / 2, 1.6, "rail", 0, y]);
}
/** The old fort: timber-laced walls on a rock, white rooms on top and galleries over the drop. */
function fort(g: Floor, garden: Garden, blocks: Block[], x: number, z: number, yaw: number) {
  const y = drawnLand(x, z) + 1, p = g.at(x, z), foot = lowest(x, z, yaw, 19, 14, 14) - y - 3, mud = s("#d9ae80"), beam = s("#7b4a30"), k = look("haveli", 4);
  p.at(x, y, z, yaw, () => {
    /** A block whose walls lean in, tied with timber. */
    const keep = (X: number, Z: number, w: number, d: number, y0: number, y1: number, lean: number, tone: string) => p.at(X, 0, Z, 0, () => {
      p.ink(tone, M.plaster);
      for (const [L, K, a] of round4(w, d)) p.at(0, 0, 0, a, () => p.quad(-L, y0, K, L, y0, K, L - lean, y1, K - lean, -L + lean, y1, K - lean));
      p.ink(beam, M.plank);
      for (let h = max(y0, 0) + 2.2; h < y1 - 1; h += 3.1) { const t = (lean * (h - y0)) / (y1 - y0); for (const [L, K, a] of round4(w - t, d - t)) p.at(0, 0, 0, a, () => p.box(-L - 0.1, L + 0.1, h, h + 0.3, K - 0.1, K + 0.12, "b")); }
      p.ink(ROOF, M.roof).slab(-w + lean, w - lean, -d + lean, d - lean, y1);
    });
    keep(0, 0, 18, 12.5, foot, 11, 1.8 + (11 - foot) * 0.03, mud);
    p.ink(lime, M.plaster).course(16.1, 10.6, 11, 12, 0.3);
    p.at(-3, 11, -2.6, 0, () => home(p, 11, 6.4, 2, WHITE[1]!, s("#cf7a5c"), 21, false, true));
    p.at(-6.5, 11 + 2 * FLOOR, -3.4, 0, () => home(p, 6, 4.6, 2, s("#e6b98a"), lime, 33, false, true));
    p.at(-6.5, 11 + 4 * FLOOR, -3.4, 0, () => home(p, 3, 2.6, 1, WHITE[0]!, s("#cf7a5c"), 8, false, true));
    keep(12, 4.5, 4.4, 4.4, 5, 24, 0.7, mud);
    chhatri(p, 12, 24, 4.5, 2.6, k, COPPER, 2, 4);
    // Galleries hang over the drop.
    for (const [u, h, w, v] of [[-9, 13, 3.6, 3.8], [-2.5, 13, 4.4, 3.8], [4, 13, 3.6, 3.8], [-6.5, 21, 5, 1.2]] as const) p.at(0, 0, v, 0, () => jharoka(p, u, h, w, 4, 1.7, k.wood, k.trim, u | 0, false));
    p.ink(iron, M.iron).rod(-6.5, 34, -3.4, -6.5, 42, -3.4, 0.1).ink(FLAG[0]!, M.cloth).quad(-6.4, 38.8, -3.4, -2.2, 38.4, -3, -2.2, 41, -3, -6.4, 41.8, -3.4, [0, 0, 1, 0, 1, 1, 0, 1]).quad(-2.2, 38.4, -3, -6.4, 38.8, -3.4, -6.4, 41.8, -3.4, -2.2, 41, -3, [0, 0, 1, 0, 1, 1, 0, 1]);
  });
  blocks.push([x, z, 18, 12.5, 30 - foot, "building", yaw, y + foot]);
  for (let i = 0; i < 9; i++) { const a = yaw + PI * 0.6 + i * 0.26, u = x + sin(a) * (24 + (i % 3) * 3), v = z + cos(a) * (24 + (i % 3) * 3); sow(garden, i % 3 ? "poplar" : "deodar", u, drawnLand(u, v) - 0.3, v, 14 + (i % 4) * 2.4); }
}

export function drawSettlements(g: Floor, garden: Garden, blocks: Block[]) {
  for (const v of HAMLETS) hamlet(g, garden, blocks, v);
  FARMS.forEach(([x, z], i) => farm(g, garden, blocks, x, z, i + 1));
  watchtower(g, blocks, -180, -2724, 1);
  watchtower(g, blocks, 1224, 876, 2);
  watchtower(g, blocks, 1044, -1590, 3);
  fort(g, garden, blocks, -2006, -988, atan2(0.92, 0.38));
  shrine(g, garden, blocks);
}
