import { CURVED_CORRIDORS, edgeOf } from "@/lib/city/roadNetwork";
import { drawnLand, hash, nearestPass, urban } from "@/lib/city/relief";
import type { Floor } from "../build/floor";
import { cattle, flesh, goat, limb, pot } from "../build/places/farm";
import { C, circle, type Level } from "../build/places/kit";
import { M, type Press, type Pt } from "../build/press";
import type { Block } from "../build/rails";
import { sow, STRIDE, type Garden } from "../nature/garden";
import type { Species } from "../nature/trees";
import { seen } from "../palette";
import { plotAt, room, ROW, type Plot } from "./zones";

/**
 * Life on the ploughed plain: a few people, animals and things, each where it belongs.
 * Straw stands on stubble, the tractor on ploughed earth, a cart on a lane. Most of
 * them stand where a country road passes.
 */
const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
type V3 = [number, number, number];
const s = seen, NEAR: Level = 1;
const STRAW = s("#d9ab4e"), STRAW2 = s("#c28f3c"), BRICK = s("#b9603f"), KILN = s("#a8523a"), CLAY = s("#b98a5e"), WATER = s("#4f9296"), LIME = s("#efdfc2"), WOOD = s("#83542f"), DARK = s("#3a2a26"), HAIR = s("#2a2224"), ROPE = s("#d8ba86");
const SKIN = ["#b57a52", "#a26c47", "#8a5638"].map(s), SHIRT = ["#efe0c2", "#46618a", "#74713f", "#d3b48a", "#7a2c34", "#2f6b6f"].map(s), WRAP = ["#c9402f", "#efe3cc", "#d9962e", "#2f6b6f"].map(s);
const HIDE = ["#3d3436", "#4a3d39"].map(s), GOAT = ["#8a5a36", "#efe3cc", "#3a3336", "#a9683c"].map(s);

/** Someone at work. They face +z. A sitting person needs the height of the seat. */
function farmer(p: Press, x: number, y: number, z: number, yaw: number, seed: number, pose: "stand" | "sit" | "reap", seat = 0.62) {
  const top = SHIRT[seed % 6]!, wrap = WRAP[(seed >> 1) % 4]!, skin = SKIN[seed % 3]!, scarf = seed % 4 === 3, bent = pose === "reap", sits = pose === "sit", low = sits ? seat + 0.12 : 1.3;
  const neck: V3 = bent ? [0, 1.62, 0.62] : [0, low + 0.92, sits ? 0.06 : 0], hy = bent ? 1.68 : neck[1] + 0.3, hz = bent ? 0.94 : neck[2] + 0.05;
  p.at(x, y, z, yaw, () => {
    p.ink(top, M.paint, { line: 1 });
    if (sits) {
      limb(p, [[0, low - 0.1, 0], [0, low + 0.3, 0], [0, low + 0.74, 0.03], [0, low + 0.93, 0.06]], [0.3, 0.27, 0.32, 0.12], 8);
      for (const e of [-1, 1]) limb(p, [[e * 0.15, low, 0.05], [e * 0.2, low + 0.02, 0.62], [e * 0.2, max(0.1, low - 0.62), 0.66]], [0.2, 0.17, 0.13], 6);
    } else {
      limb(p, bent ? [[0, 0.62, -0.1], [0, 1.12, -0.16], [0, 1.45, 0.2], [0, 1.62, 0.52], [0, 1.64, 0.66]] : [[0, 0.7, 0], [0, 1.25, 0], [0, 1.65, 0], [0, 2.06, 0], [0, 2.24, 0]], [0.38, 0.32, 0.27, 0.32, 0.11], 8);
      p.ink(seed % 3 ? top : LIME, M.paint, { line: 1 });
      const foot = (e: number): V3 => [e * (bent ? 0.24 : 0.17), 0.1, bent ? e * 0.18 : 0.02];
      for (const e of [-1, 1]) limb(p, [[e * 0.15, 0.8, -0.05], foot(e)], [0.18, 0.11], 5);
      p.ink(DARK); for (const e of [-1, 1]) { const [u, , v] = foot(e); p.box(u - 0.08, u + 0.08, 0, 0.1, v - 0.1, v + 0.2, "d"); }
    }
    // One hand holds a stick or a sickle, the other rests.
    const hands: V3[] = bent ? [[-0.24, 0.66, 0.92], [0.2, 0.78, 1]] : sits ? [[-0.2, low + 0.14, 0.52], [0.26, low + 0.3, 0.5]] : [[-0.42, 1.36, 0.42], [0.36, 1.22, 0.08]];
    hands.forEach((h, i) => {
      const e = i ? 1 : -1, a: V3 = [e * 0.3, neck[1] - 0.14, neck[2]];
      p.ink(top, M.paint, { line: 1 }); limb(p, [a, [(a[0] + h[0]) / 2 + e * 0.08, (a[1] + h[1]) / 2 - 0.04, (a[2] + h[2]) / 2 - 0.08], h], [0.12, 0.1, 0.075], 5);
      p.ink(skin, M.paint, { line: 1 }); p.at(h[0], h[1], h[2], 0, () => flesh(p, [[-0.08, 0, 0.02, 0.02], [0, -0.03, 0.075, 0.075], [0.1, -0.06, 0.02, 0.02]], 5));
    });
    flesh(p, [[hz - 0.17, hy, 0.05, 0.06], [hz - 0.06, hy, 0.155, 0.18], [hz + 0.08, hy - 0.01, 0.14, 0.18], [hz + 0.17, hy - 0.04, 0.05, 0.09]], 8);
    p.ink(HAIR, M.paint, { line: 0 }).box(-0.1, 0.1, hy - 0.1, hy - 0.06, hz + 0.12, hz + 0.2, "bd");
    if (scarf) { p.ink(wrap, M.paint, { line: 1 }); limb(p, [[0, hy + 0.21, hz - 0.03], [0, hy + 0.1, hz - 0.05], [0, hy - 0.2, hz - 0.1], [0, hy - 0.62, hz - 0.2]], [0.04, 0.19, 0.2, 0.26], 7); }
    else { p.ink(HAIR, M.paint, { line: 0 }).lathe([[0.17, -0.02], [0.165, 0.1]], 0, hy, hz - 0.03, 8); p.ink(wrap, M.paint, { line: 1 }).lathe([[0.17, 0.05], [0.25, 0.09], [0.25, 0.2], [0.13, 0.29], [0.01, 0.3]], 0, hy, hz - 0.03, 8); }
    if (pose === "stand") p.ink(WOOD).rod(-0.44, 0, 0.5, -0.44, 2.3, 0.42, 0.035);
    if (bent) p.ink(C.steel).rod(-0.24, 0.62, 0.96, -0.02, 0.5, 1.2, 0.025).rod(-0.02, 0.5, 1.2, 0.2, 0.55, 1.12, 0.02);
  });
}

/** `g` is the height of the ground beside the thing, `to` turns its own coordinates into the world's, `solid` marks a part as hard: middle, half sizes, height, turn. */
type Site = { p: Press; seed: number; plot: Plot; garden: Garden; g: (u: number, v: number) => number; to: (u: number, v: number) => [number, number]; solid: (u: number, v: number, w: number, d: number, h: number, turn?: number) => void };
const tree = (garden: Garden, kind: Species, [x, z]: [number, number], h: number) => sow(garden, kind, x, drawnLand(x, z) - 0.22, z, h);

/** Straw, combed and stacked into a cone and tied down with rope. */
function stack({ p, g, solid, seed }: Site) {
  for (const [u, v, k] of [[0, 0, 1], [4.4, 1.6, 0.8], ...(seed % 3 ? [[-3.6, 3, 0.62]] : [])] as V3[]) {
    const y = g(u, v) - 0.1;
    p.ink(STRAW, M.lawn).lathe([[1.75 * k, 0], [2.05 * k, 1.5 * k], [1.95 * k, 2.3 * k]], u, y, v, 11).ink(STRAW2, M.lawn).lathe([[2.3 * k, 2.15 * k], [1.35 * k, 3.7 * k], [0.45 * k, 5 * k], [0.12, 5.7 * k]], u, y, v, 11).lathe([[1.95 * k, 2.32 * k], [2.3 * k, 2.15 * k]], u, y, v, 11);
    p.ink(ROPE).lathe([[2.08 * k, 1.2 * k], [2.1 * k, 1.32 * k]], u, y, v, 11).ink(WOOD).rod(u, y + 5.4 * k, v, u + 0.1, y + 6.3 * k, v, 0.05);
    solid(u, v, 1.7 * k, 1.7 * k, 5 * k);
  }
}
/** A pump house, water that shoots into a tank, and people who sit on its edge. */
function well({ p, g, solid, seed, to, garden }: Site) {
  const y = min(g(-3, 0), g(3, 0), g(0, 2)) + 0.05;
  p.at(-2.9, y, 0, 0, () => {
    p.ink(BRICK, M.brick).box(-1.8, 1.8, -0.8, 3.7, -1.6, 1.6, "ud").ink(LIME, M.plaster).box(-2.05, 2.05, 3.7, 4.05, -1.85, 1.85, "").ink(s("#2e7a78"), M.plank).box(-0.6, 0.6, 0, 2.7, 1.6, 1.68, "bud").ink(LIME).box(-0.8, 0.8, 2.7, 2.9, 1.6, 1.74, "b");
    p.ink(DARK, M.paint, { hollow: 0.7 }).box(1.8, 1.86, 2, 2.8, -0.9, 0, "lud").ink(C.glow, M.lamp, { phase: 5 }).box(-0.14, 0.14, 3.1, 3.4, 1.6, 1.9, "b"); p.shine(0, 0, 2.8, 8, 0.8, 1);
    p.ink(C.steel, M.iron).rod(1.8, 1.75, 0.6, 3.5, 1.75, 0.6, 0.16).rod(3.5, 1.75, 0.6, 3.62, 1.6, 0.6, 0.18).ink(s("#cfe5dc"), M.paint, { line: 1 }).rod(3.62, 1.6, 0.6, 4.05, 0.8, 0.6, 0.14);
  });
  p.at(2.4, y, 0.4, 0, () => {
    const W = 2.5, D = 1.8, h = 1.15, t = 0.32;
    p.ink(LIME, M.plaster).box(-W, W, -0.8, h, D - t, D, "d").box(-W, W, -0.8, h, -D, -D + t, "d").box(-W, -W + t, -0.8, h, -D + t, D - t, "dfb").box(W - t, W, -0.8, h, -D + t, D - t, "dfb").ink(WATER, M.water).slab(-W + t, W - t, -D + t, D - t, 0.86);
    farmer(p, 0.9, 0, D - 0.12, 0.2, seed + 3, "sit", h); farmer(p, -0.6, 0, D - 0.12, -0.25, seed + 8, "sit", h); pot(p, -1.7, h, D - 0.2, 0.7, C.clay);
  });
  farmer(p, 0.2, g(0.2, 4.4), 4.4, 3.5, seed + 5, "stand"); pot(p, 1.1, g(1.1, 4.6), 4.6, 0.9, C.clay);
  solid(-2.9, 0, 1.9, 1.7, 4); solid(2.4, 0.4, 2.6, 1.9, 1.3); solid(0.2, 4.4, 0.4, 0.4, 2.6);
  tree(garden, seed % 2 ? "shade" : "banyan", to(-6.4, -2.4), 13 + (seed % 4)); solid(-6.4, -2.4, 0.9, 0.9, 5);
}
function buffaloes({ p, g, solid, seed }: Site) {
  ([[0, 0, 0.5, 0], [4.2, 2.8, -0.9, 0], [-4, 4, 1.9, 1]] as const).forEach(([u, v, a, lying], i) => { cattle(p, u, g(u, v), v, a, NEAR, "buffalo", HIDE[(seed + i) % 2]!, !!lying); solid(u, v, 0.8, 1.7, lying ? 1.7 : 2.6, a); });
  farmer(p, 1.2, g(1.2, 5), 5, 2.9, seed, "stand"); solid(1.2, 5, 0.4, 0.4, 2.6);
}
function goats({ p, g, solid, seed }: Site) {
  ([[0, 0, 0.4, 0], [2.4, 1.3, -0.8, 1], [-2.1, 1.7, 2, 1], [1, 3.6, 1.2, 0], [-3.4, -1.2, -2.2, 1], [3.8, -1.7, 0.1, 1]] as const).forEach(([u, v, a, eats], i) => { goat(p, u, g(u, v), v, a, NEAR, GOAT[(seed + i) % 4]!, GOAT[(seed + i * 3 + 1) % 4]!, 0.95 + 0.05 * (i % 4), !!eats); solid(u, v, 0.4, 0.9, 1.4, a); });
  farmer(p, -1.2, g(-1.2, 4.6), 4.6, 2.6, seed + 1, "stand"); solid(-1.2, 4.6, 0.4, 0.4, 2.6);
}
/** Three people cut the crop side by side. Behind them stand the sheaves. */
function reapers({ p, g, solid, seed }: Site) {
  [-ROW * 1.5, 0, ROW * 1.5].forEach((u, i) => { const v = i === 1 ? 0.9 : 0; farmer(p, u, g(u, v), v, 0.15 * (i - 1), seed + i * 3, i === 2 && seed % 2 ? "stand" : "reap"); solid(u, v, 0.4, 0.6, 2); });
  for (let i = 0; i < 7; i++) {
    const u = (i % 4) * 2.3 - 3.4 + 0.5 * hash(i, seed), v = -3 - 2.4 * floor(i / 4) - 0.6 * hash(seed, i), y = g(u, v) - 0.05;
    p.ink(STRAW, M.lawn).lathe([[0.5, 0], [0.22, 0.72], [0.52, 1.35], [0.3, 1.6], [0.02, 1.62]], u, y, v, 7).ink(STRAW2).lathe([[0.27, 0.64], [0.27, 0.8]], u, y, v, 7); solid(u, v, 0.45, 0.45, 1.5);
  }
}
/** A rope bed in the shade of a tree, a water jar beside it and somebody with nothing to do. */
function rest({ p, g, solid, seed, to, garden }: Site) {
  p.at(0, g(0, 0) + 0.02, 0, 0, () => {
    p.ink(WOOD, M.plank); for (const u of [-1.38, 1.38]) for (const v of [-0.62, 0.62]) p.box(u - 0.08, u + 0.08, -0.2, 0.78, v - 0.08, v + 0.08, "d");
    p.box(-1.38, 1.38, 0.5, 0.64, -0.7, -0.56, "").box(-1.38, 1.38, 0.5, 0.64, 0.56, 0.7, "").ink(ROPE, M.slat).slab(-1.34, 1.34, -0.58, 0.58, 0.6).slab(-1.34, 1.34, -0.58, 0.58, 0.55, true).ink(s("#a92b2f"), M.cloth).box(-1.3, -0.7, 0.6, 0.86, -0.42, 0.42, "d");
    farmer(p, 0.4, 0, 0.2, 0.1, seed, "sit", 0.62);
  });
  pot(p, 2.1, g(2.1, 0.6), 0.6, 1.1, C.clay); pot(p, 2.7, g(2.7, 0), 0, 0.8, s("#a9543f")); farmer(p, -1.6, g(-1.6, 2.4), 2.4, 2.6, seed + 7, "stand");
  solid(0, 0, 1.5, 0.8, 0.9); solid(-1.6, 2.4, 0.4, 0.4, 2.6);
  tree(garden, seed % 2 ? "banyan" : "shade", to(0.8, -3.4), 13 + (seed % 5)); solid(0.8, -3.4, 0.9, 0.9, 5);
}
/** An old kurta on two crooked sticks, stuffed with straw. A clay pot turned upside down is the head. */
function scarecrow({ p, g, solid, seed }: Site) {
  const cloth = [s("#8f2f2c"), s("#33457f"), s("#cdb489")][seed % 3]!, patch = [s("#cf9a3a"), s("#a4513a"), s("#2f6b6f")][seed % 3]!, inside = s("#3b2f33");
  /** Loose straw. It sticks out from one point, between two angles. */
  const straw = (x: number, y: number, z: number, from: number, to: number, long: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + hash(i, seed) * 0.8)) / n, l = long * (0.6 + 0.6 * hash(seed, i)), c = cos(a), q = sin(a);
      p.ink(i % 3 ? STRAW : STRAW2, M.paint, { line: 1 }).rod(x, y, z, x + c * l, y + q * l, z + (hash(i, 5) - 0.5) * l * 1.1, 0.022);
    }
  };
  p.at(0, g(0, 0), 0, 0.2, () => {
    p.ink(WOOD, M.plank); limb(p, [[-0.05, -0.2, 0], [0.1, 0.9, 0.06], [0.02, 2, 0.02], [0.16, 3.05, 0]], [0.085, 0.075, 0.07, 0.06], 5); limb(p, [[-1.52, 2.24, 0.04], [-0.3, 2.62, 0], [0.5, 2.68, 0], [1.56, 2.92, -0.05]], [0.05, 0.06, 0.06, 0.04], 5);
    // The kurta hangs in folds and is torn at the hem.
    const N = 14, rings = [[2.86, 0.12, 0.17, 0.15], [2.68, 0.1, 0.46, 0.22], [2.1, 0.06, 0.42, 0.28], [1.08, 0.02, 0.62, 0.42]] as const;
    const at = (k: number, i: number): V3 => { const [y, x, w, d] = rings[k]!, t = ((i % N) / N) * 2 * PI, fold = k < 2 ? 1 : 1 - (k - 1) * 0.11 * (i % 2); return [x + sin(t) * w * fold, y - (k > 2 ? 0.42 * hash(i % N, seed) * (i % 2 ? 1 : 0.25) : 0), cos(t) * d * fold]; };
    for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const a = at(k + 1, i), b = at(k + 1, i + 1), c = at(k, i + 1), e = at(k, i); p.ink(cloth, M.cloth, { line: 1 }).quad(...a, ...b, ...c, ...e); if (k > 1) p.ink(inside, M.paint, { line: 0 }).quad(...b, ...a, ...e, ...c); }
    // Sleeves far too wide for the stick, sagging under it.
    p.ink(cloth, M.cloth, { line: 1 });
    limb(p, [[-0.3, 2.56, 0], [-0.72, 2.4, 0.02], [-1.12, 2.2, 0.03], [-1.36, 2.1, 0.04]], [0.2, 0.17, 0.22, 0.27], 8); limb(p, [[0.46, 2.6, 0], [0.86, 2.62, 0], [1.2, 2.62, -0.02], [1.42, 2.62, -0.04]], [0.2, 0.18, 0.23, 0.29], 8);
    straw(-1.34, 2.16, 0.04, 2.7, 4.5, 0.46, 7); straw(1.4, 2.68, -0.04, -1.3, 0.7, 0.46, 7); straw(0.14, 2.84, 0.02, -0.5, 3.6, 0.3, 8); straw(0, 1.1, 0.1, 3.9, 5.5, 0.34, 4);
    // Patches, sewn on where the cloth gave way.
    const front = (u: number, y: number): V3 => { const t = (2.1 - y) / 1.02, w = t > 0 ? 0.42 + 0.2 * t : 0.44, d = t > 0 ? 0.28 + 0.14 * t : 0.27; return [0.05 + u, y, d * (1 - 0.4 * (u / w) ** 2) + 0.035]; };
    for (const [u, y, w, h, c] of [[-0.2, 1.46, 0.13, 0.15, patch], [0.2, 2.02, 0.1, 0.12, s("#d8c39a")], [0.17, 1.36, 0.09, 0.1, s("#74713f")]] as [number, number, number, number, string][]) p.ink(c, M.cloth).quad(...front(u - w, y - h), ...front(u + w * 0.9, y - h * 0.8), ...front(u + w, y + h), ...front(u - w * 0.8, y + h * 0.9));
    // The head leans over. `f` turns a point on the pot into one that leans with it.
    const lean = 0.3, f = (u: number, v: number): Pt => [0.16 + u * cos(lean) + v * sin(lean), 2.98 + v * cos(lean) - u * sin(lean)], up = (v: number): V3 => [...f(0, v), 0.02];
    p.ink(s("#b8683f"), M.paint, { line: 1 }); limb(p, [up(-0.02), up(0.06), up(0.14), up(0.3), up(0.48), up(0.66), up(0.78), up(0.82)], [0.23, 0.24, 0.17, 0.35, 0.41, 0.33, 0.15, 0.02], 11);
    const mark = (c: string, o: Pt[], z: number) => p.ink(c, M.paint, { line: 0 }).flat(o.map(([u, v]) => f(u, v)), z);
    for (const e of [-1, 1]) {
      const eye = (k: number): Pt[] => [[e * 0.145 - 0.1 * k, 0.5], [e * 0.145, 0.5 - 0.045 * k], [e * 0.145 + 0.1 * k, 0.5], [e * 0.145, 0.5 + 0.055 * k]];
      mark(DARK, eye(1.3), 0.418); mark(s("#e6d3b0"), eye(0.9), 0.425); mark(DARK, circle(e * 0.145, 0.503, 0.036, 6), 0.432);
      mark(DARK, e > 0 ? [[0.04, 0.585], [0.15, 0.615], [0.25, 0.59], [0.15, 0.64]] : [[-0.25, 0.59], [-0.15, 0.615], [-0.04, 0.585], [-0.15, 0.64]], 0.42);
    }
    mark(DARK, [[0, 0.41], [0.12, 0.37], [0.23, 0.42], [0.12, 0.33], [0, 0.365], [-0.12, 0.33], [-0.23, 0.42], [-0.12, 0.37]], 0.43);
    // A strip of turban, coming undone.
    p.ink(s("#d99a34"), M.cloth, { line: 1 }); limb(p, [up(0.62), up(0.7), up(0.82), up(0.9)], [0.36, 0.42, 0.33, 0.03], 9); limb(p, [[-0.02, 3.62, -0.3], [-0.2, 3.2, -0.42], [-0.26, 2.72, -0.36]], [0.05, 0.1, 0.07], 4);
  });
  solid(0, 0, 0.35, 0.35, 3.4);
}
/** An ox in front of a cart full of straw. It stands on a lane. */
function cart({ p, g, solid, seed }: Site) {
  const y = (g(0, -1.4) + g(0, 1.4)) / 2;
  p.at(0, y, 0, 0, () => {
    for (const e of [-1, 1]) p.at(e * 1.45, 1.15, -0.4, (e * PI) / 2, () => {
      p.ink(DARK).plate(circle(0, 0, 1.15, 14), -0.08, 0.08, true).ink(s("#c9402f")).plate(circle(0, 0, 0.98, 12), 0.08, 0.1).ink(s("#e0a035"));
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 4, c = cos(a) * 0.95, q = sin(a) * 0.95; p.rod(-c, -q, 0.12, c, q, 0.12, 0.05); }
      p.plate(circle(0, 0, 0.24, 8), 0.1, 0.24);
    });
    p.ink(WOOD, M.plank).box(-1.25, 1.25, 1.35, 1.6, -2.6, 1.7, "").box(-1.32, -1.2, 1.6, 2.2, -2.6, 1.7, "").box(1.2, 1.32, 1.6, 2.2, -2.6, 1.7, "").box(-0.1, 0.1, 1.38, 1.52, 1.7, 5.6, "").rod(-0.5, 2.2, 5.3, 1.4, 2.2, 5.3, 0.08);
    p.ink(STRAW, M.lawn); limb(p, [[0, 2, -3], [0, 2.4, -2.5], [0, 2.7, -1], [0, 2.6, 0.5], [0, 2.1, 1]], [0.5, 1.35, 1.6, 1.4, 0.5], 9);
    farmer(p, 0.1, 0, 1.25, 0, seed, "sit", 1.7);
  });
  cattle(p, 0.75, g(0.75, 4.4), 4.4, 0, NEAR, "ox", s("#e6d6bb"));
  solid(0, 1, 1.6, 4.6, 3);
}
/** An old tractor, painted by its owner. It faces +z, and smoke puffs from its stack. */
function engine(p: Press, paint: string, trim: string) {
  const GOLD = s("#dca23a"), CREAM = s("#efe0c2"), TYRE = s("#2b2628");
  p.ink(C.tar, M.iron).box(-0.32, 0.32, 0.5, 0.96, -1.3, 1.9, "").box(-0.86, 0.86, 0.44, 0.58, 1.52, 1.72, "").box(-0.95, 0.95, 0.98, 1.2, -1.14, -0.9, "").box(-0.74, 0.74, 0.7, 0.78, -0.3, 0.3, "");
  const hood = [[-0.42, 0.95], [0.42, 0.95], [0.47, 1.2], [0.46, 1.5], [0.36, 1.7], [0.16, 1.79], [-0.16, 1.79], [-0.36, 1.7], [-0.46, 1.5], [-0.47, 1.2]] as Pt[], inner = (k: number) => hood.map(([a, b]): Pt => [a * k, 1.36 + (b - 1.36) * k]);
  p.ink(paint, M.paint).plate(hood, 0, 2.1, true).ink(CREAM, M.paint, { line: 1 }).flat(inner(0.88), 2.115).ink(DARK, M.slat).flat(inner(0.7), 2.13);
  p.ink(paint).box(-0.42, 0.42, 1.36, 1.46, -1.3, -0.72, "").box(-0.42, 0.42, 1.46, 1.86, -1.36, -1.26, "d");
  p.ink(DARK, M.iron).rod(0, 1.6, 0.05, 0, 2.02, -0.3, 0.035).lathe([[0.27, 0], [0.33, 0.025], [0.27, 0.05]], 0, 2.02, -0.34, 9);
  for (const e of [-1, 1]) {
    const side = (u: number, h: number, v: number, make: () => void) => p.at(u, h, v, (e * PI) / 2, make), dots = (r: number, n: number, k: number, z: number) => { for (let i = 0; i < n; i++) p.flat(circle(...(circle(0, 0, r, n)[i]!), k, 4), z); };
    // Big wheel: lugs round the edge, a painted rim, a dished middle, a hub and its bolts.
    side(e * 0.78, 1.12, -1.02, () => {
      p.ink(TYRE).plate(Array.from({ length: 32 }, (_, i): Pt => { const a = (i / 32) * 2 * PI, r = i % 2 ? 1.12 : 1.045; return [cos(a) * r, sin(a) * r]; }), 0, 0.5, true).ink(s("#4a4244"), M.paint, { line: 1 }).flat(circle(0, 0, 0.88, 16), 0.51);
      p.ink(GOLD).flat(circle(0, 0, 0.7, 16), 0.525).ink(paint, M.paint, { line: 1 }).flat(circle(0, 0, 0.52, 16), 0.535).ink(CREAM).plate(circle(0, 0, 0.2, 8), 0.535, 0.62).ink(DARK, M.paint, { line: 0 }); dots(0.36, 6, 0.055, 0.55);
    });
    side(e * 0.72, 0.56, 1.62, () => {
      p.ink(TYRE).plate(circle(0, 0, 0.56, 16), 0, 0.28, true).ink(GOLD).flat(circle(0, 0, 0.36, 14), 0.29).ink(paint, M.paint, { line: 1 }).flat(circle(0, 0, 0.25, 12), 0.3).ink(CREAM).plate(circle(0, 0, 0.1, 6), 0.3, 0.36).ink(DARK, M.paint, { line: 0 }); dots(0.17, 5, 0.03, 0.31);
    });
    // The mudguard is one round sweep with a pale rolled edge.
    const K = 9, x0 = min(e * 0.6, e * 1.34), x1 = max(e * 0.6, e * 1.34), o = e * 1.345, spot = (i: number, r: number): [number, number] => { const a = 0.2 + (i / K) * 2.35; return [1.12 + sin(a) * r, -1.02 + cos(a) * r]; };
    for (let i = 0; i < K; i++) {
      const [a, b] = spot(i, 1.3), [c, d] = spot(i + 1, 1.3), [m, n] = spot(i, 1.19), [q, r] = spot(i + 1, 1.19);
      p.ink(paint, M.paint, { line: 1 }).quad(x0, a, b, x1, a, b, x1, c, d, x0, c, d).quad(x0, c, d, x1, c, d, x1, a, b, x0, a, b).ink(CREAM, M.paint, { line: 1 });
      if (e > 0) p.quad(o, a, b, o, m, n, o, q, r, o, c, d); else p.quad(o, c, d, o, q, r, o, m, n, o, a, b);
    }
    // Trim on the bonnet: a band with diamonds between two thin lines, as on the trucks.
    side(0, 0, 0, () => {
      const f = (v: number) => -e * v, l = min(f(0.12), f(2)), r = max(f(0.12), f(2));
      p.ink(trim, M.paint, { line: 1 }).face(l, r, 1.22, 1.46, 0.48).ink(CREAM, M.paint, { line: 0 }).face(l, r, 1.48, 1.51, 0.482).face(l, r, 1.17, 1.2, 0.482);
      for (let i = 0; i < 6; i++) { const u = l + (r - l) * ((i + 0.5) / 6); p.ink(i % 2 ? CREAM : GOLD, M.paint, { line: 0 }).flat([[u - 0.13, 1.34], [u, 1.24], [u + 0.13, 1.34], [u, 1.44]], 0.49); }
    });
    p.ink(CREAM, M.paint, { line: 1 }).at(e * 0.4, 1.62, 2.02, 0, () => p.plate(circle(0, 0, 0.13, 9), 0, 0.14));
  }
  p.ink(DARK, M.iron).lathe([[0.055, 1.7], [0.055, 2.1], [0.095, 2.16], [0.095, 2.5], [0.05, 2.56], [0.06, 2.88]], 0.26, 0, 1.42, 6);
  p.ink(s("#d9c6b8"), M.paint, { line: 1 }); limb(p, [[0.26, 2.9, 1.42], [0.28, 3.06, 1.36], [0.32, 3.22, 1.24], [0.34, 3.36, 1.06], [0.44, 3.56, 0.78], [0.5, 3.68, 0.42], [0.62, 3.86, 0.02], [0.7, 3.96, -0.4]], [0.04, 0.13, 0.1, 0.2, 0.15, 0.25, 0.17, 0.02], 8);
}
/** The tractor in the middle of a furrow, with egrets behind it. */
function plough({ p, g, solid, seed }: Site) {
  p.at(0, g(0, 0), 0, 0, () => {
    engine(p, s(seed % 2 ? "#a8322d" : "#2f5f86"), s(seed % 2 ? "#23606a" : "#a8322d")); farmer(p, 0, 0, -0.95, 0, seed, "sit", 1.4);
    p.ink(C.steel, M.iron).box(-1.5, 1.5, 0.75, 0.9, -2.7, -2.5, "").rod(0, 1, -1.2, 0, 0.85, -2.6, 0.08); for (let i = -2; i < 3; i++) p.rod(i * 0.62, 0.8, -2.6, i * 0.62 + 0.1, 0, -2.85, 0.07);
  });
  for (let i = 0; i < 6; i++) {
    const u = -3 + 6 * hash(i, seed), v = -5 - 6 * hash(seed, i + 4);
    p.at(u, g(u, v), v, i * 1.7, () => { p.ink(LIME, M.paint, { line: 1 }); flesh(p, [[-0.5, 0.62, 0.02, 0.03], [-0.2, 0.7, 0.13, 0.13], [0.12, 0.76, 0.1, 0.11], [0.2, 0.9, 0.04, 0.05]], 5); p.rod(0, 0.86, 0.16, 0, 1.28, 0.24, 0.035).ink(s("#e0a035")).rod(0, 1.28, 0.22, 0, 1.24, 0.5, 0.025).ink(DARK).rod(0, 0, 0, 0, 0.62, 0, 0.02); });
  }
  solid(0, 0, 1.4, 2.7, 2.6);
}
/** A brick kiln: a round oven under earth, a tall chimney, and bricks in rows. */
function kiln({ p, g, solid, seed }: Pick<Site, "p" | "g" | "solid" | "seed">) {
  const y = min(g(-10, 0), g(10, 0), g(0, 10), g(0, -10)) - 0.1, wide = (h: number) => 2.7 - 1.35 * (h / 40), top = wide(40);
  p.at(0, y, 0, 0, () => {
    p.ink(KILN, M.brick).lathe([[12.4, -0.8], [11.4, 3.3]], 0, 0, 0, 14, false).ink(CLAY, M.earth).lathe([[11.4, 3.3], [10.4, 3.9], [3, 4.4]], 0, 0, 0, 14, false);
    for (let i = 0; i < 7; i++) p.at(0, 0, 0, ((2 * i + 0.5) / 14) * 2 * PI, () => p.ink(DARK, M.paint, { hollow: 0.85 }).plate([[-0.9, 0], [0.9, 0], [0.9, 1.4], [0, 2.2], [-0.9, 1.4]], 11, 12.2));
    p.ink(BRICK, M.brick).lathe([[3.6, 4], [3.6, 6.4], [wide(7), 7], [top, 40]], 0, 0, 0, 10, false).ink(LIME, M.plaster);
    for (const h of [12, 26]) p.lathe([[wide(h) + 0.12, h], [wide(h + 1.6) + 0.12, h + 1.6]], 0, 0, 0, 10, false);
    p.ink(s("#7c3b2c"), M.brick).lathe([[top + 0.1, 37.6], [top + 0.5, 38.6], [top + 0.5, 40.2], [top - 0.3, 40.3]], 0, 0, 0, 10, false).ink(DARK).lathe([[1.05, 40.25], [0.02, 40.2]], 0, 0, 0, 8, false);
    // Smoke leans with the wind.
    p.ink(s("#c4b3a8"), M.paint, { line: 1 });
    for (const [u, h, r] of [[0.5, 41.6, 1.1], [2, 43.2, 1.7], [4.4, 45.2, 2.3], [7.6, 47.4, 2.9]] as V3[]) p.lathe([[0.05, -r * 0.8], [r * 0.8, -r * 0.5], [r, 0.1], [r * 0.62, r * 0.66], [0.05, r * 0.82]], u, h, 0.4 * u, 8);
  });
  p.shine(0, g(0, 14), 14, 16, 0.9, 1);
  solid(0, 0, 10.6, 10.6, 4.4); solid(0, 0, 3, 3, 40);
  for (let i = 0; i < 5; i++) { const u = -9 + i * 4.4, v = 17 + (i % 2) * 2.2, h = g(u, v); p.ink(i % 2 ? s("#c98f62") : KILN, M.brick).box(u - 1.7, u + 1.7, h - 0.4, h + 1.5, v - 0.6, v + 0.6, "d"); solid(u, v, 1.7, 0.6, 1.5); }
  farmer(p, -6, g(-6, 14.6), 14.6, 0.6, seed, "stand"); solid(-6, 14.6, 0.4, 0.4, 2.6);
  farmer(p, 3.2, g(3.2, 14.9), 14.9, 0.6, seed + 4, "reap"); solid(3.2, 14.9, 0.4, 0.6, 2);
}

type Fits = (q: Plot | null, inside: boolean) => boolean;
const crop = (...k: number[]): Fits => (q, inside) => !!q && inside && k.includes(q.crop), lane = (a: number, b: number): Fits => (q) => !!q && q.lane > a && q.lane < b;
/** What can turn up, how much room it needs, how it is turned, how many there are at most and where it belongs. */
const KINDS: { make: (o: Site) => void; r: number; face: "road" | "rows" | "lane"; most: number; fits: Fits }[] = [
  { make: stack, r: 6, face: "road", most: 11, fits: crop(1, 6) },
  { make: well, r: 7, face: "road", most: 6, fits: lane(9, 18) },
  { make: buffaloes, r: 6, face: "road", most: 7, fits: (q, inside) => !q || (inside && (q.crop === 5 || q.crop === 6)) },
  { make: reapers, r: 5, face: "rows", most: 8, fits: crop(1, 5) },
  { make: plough, r: 5, face: "rows", most: 6, fits: crop(3) },
  { make: scarecrow, r: 1.5, face: "road", most: 8, fits: crop(0, 2) },
  { make: rest, r: 5, face: "road", most: 7, fits: lane(6, 13) },
  { make: goats, r: 6, face: "road", most: 7, fits: (q) => !q },
  { make: cart, r: 4, face: "lane", most: 5, fits: lane(-1, 1.1) },
];
/** Middle of each kiln. Chosen by testing where the plain is wide and a road looks at it. */
const KILNS: [number, number][] = [[-980, -985], [82, -1604]];

const steepAt = (x: number, z: number) => 1 - 1 / hypot((drawnLand(x + 5, z) - drawnLand(x - 5, z)) / 10, 1, (drawnLand(x, z + 5) - drawnLand(x, z - 5)) / 10);
/** How far inside open flat land a place is. */
export const spaceAt = (x: number, z: number) => (urban(x, z) < 20 ? -9 : room(x, z, drawnLand(x, z), steepAt(x, z)));
/** Which way the nearest lane runs. */
function laneYaw(x: number, z: number) {
  const u = plotAt(x + 2.5, z).lane - plotAt(x - 2.5, z).lane, v = plotAt(x, z + 2.5).lane - plotAt(x, z - 2.5).lane;
  return abs(u) + abs(v) < 0.4 ? 0 : atan2(-v, u);
}

/** Everything that already grows or stands here, sorted into squares so that a look round is quick. */
function crowd(garden: Garden, blocks: Block[]) {
  const cells = new Map<number, V3[]>(), key = (x: number, z: number) => floor(x / 24) * 4096 + floor(z / 24);
  const add = (x: number, z: number, r: number) => { const k = key(x, z), l = cells.get(k); if (l) l.push([x, z, r]); else cells.set(k, [[x, z, r]]); };
  for (const k of Object.keys(garden) as Species[]) if (k !== "grass" && k !== "crop" && k !== "flower" && k !== "fern") { const l = garden[k]!; for (let i = 0; i < l.length; i += STRIDE) add(l[i]!, l[i + 2]!, k === "bush" || k === "reed" ? 0.8 : 1.6); }
  for (const [x, z, w, d] of blocks) if (max(w, d) < 60) add(x, z, max(w, d));
  const free = (x: number, z: number, r: number) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b, q] of cells.get(key(x + i * 24, z + j * 24)) ?? []) if (hypot(a - x, b - z) < r + q) return false; return true; };
  return { add, free };
}

export function drawFields(f: Floor, garden: Garden, blocks: Block[]) {
  const others = crowd(garden, blocks), used = KINDS.map(() => 0), done: V3[] = [];
  const site = (x: number, z: number, yaw: number) => {
    const y = drawnLand(x, z), c = cos(yaw), q = sin(yaw), to = (u: number, v: number): [number, number] => [x + c * u + q * v, z - q * u + c * v];
    return { y, to, g: (u: number, v: number) => drawnLand(...to(u, v)) - y, solid: (u: number, v: number, w: number, d: number, h: number, turn = 0) => { const [X, Z] = to(u, v); blocks.push([X, Z, w, d, h + 0.4, "building", yaw + turn, drawnLand(X, Z) - 0.4]); } };
  };
  KILNS.forEach(([x, z], i) => { const o = site(x, z, 0), p = f.at(x, z); p.at(x, o.y, z, 0, () => kiln({ p, seed: 11 + i * 6, ...o })); done.push([x, z, 60]); });
  let turn = 0, more = 0;
  /** Puts something here if it fits. `toRoad` is the way it looks when it looks at the road. */
  const settle = (x: number, z: number, toRoad: number, chance: number) => {
    if (done.some(([p, q, r]) => hypot(p - x, q - z) < r)) return;
    const space = spaceAt(x, z);
    if (space < 8) return;
    const q = plotAt(x, z), plot = q.tilled ? q : null;
    // The ground is drawn from corners that stand well apart, so a field has to go on a little all round before it shows.
    if (plot && [[11, 0], [-11, 0], [0, 11], [0, -11]].some(([u, v]) => spaceAt(x + u!, z + v!) < 4.5)) return;
    for (let t = 0; t < KINDS.length; t++) {
      const id = (turn + t) % KINDS.length, kind = KINDS[id]!;
      if (used[id]! >= kind.most + more || !kind.fits(plot, q.bank > kind.r + 1.4) || space < kind.r + 3 || !others.free(x, z, kind.r * 0.8)) continue;
      const yaw = kind.face === "road" ? toRoad + (chance - 0.5) * 0.9 : kind.face === "lane" ? laneYaw(x, z) : atan2(-q.nz, q.nx) + (chance * 7 % 1 < 0.5 ? PI : 0);
      const p = f.at(x, z), o = site(x, z, yaw);
      p.at(x, o.y, z, yaw, () => kind.make({ p, seed: floor(hash(x, z) * 900) + 3, plot: q, garden, ...o }));
      used[id]!++; turn = id + 1; done.push([x, z, 72]); others.add(x, z, kind.r);
      return;
    }
  };
  for (const road of CURVED_CORRIDORS) {
    if (road.estate) continue;
    for (let i = 1, run = 0; i < road.points.length; i++) {
      const a = road.points[i - 1]!, b = road.points[i]!, l = hypot(b.x - a.x, b.z - a.z), n = max(1, ceil(l / 9)), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l;
      for (let k = 0; k < n; k++, run++) for (const side of [-1, 1]) for (const out of [12, 20, 31, 46]) {
        const off = edgeOf(road) + out + 5 * hash(run, out), x = a.x + (b.x - a.x) * (k / n) - uz * side * off, z = a.z + (b.z - a.z) * (k / n) + ux * side * off;
        settle(x, z, atan2(uz * side, -ux * side), hash(run, 3));
      }
    }
  }
  // The plain in the west lies beside the pass road, which is not one of the country roads.
  more = 2;
  for (let i = -95; i < 95; i++) for (let j = -95; j < 60; j++) {
    const x = (i + hash(i, j)) * 21, z = (j + hash(j, i + 7)) * 21, d = nearestPass(x, z).distance;
    if (d > 24 && d < 74) settle(x, z, atan2(nearestPass(x - 4, z).distance - nearestPass(x + 4, z).distance, nearestPass(x, z - 4).distance - nearestPass(x, z + 4).distance), hash(i, j + 5));
  }
}
