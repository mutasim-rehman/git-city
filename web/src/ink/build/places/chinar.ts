import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { DYKES, HOMES, LESSON, type Home } from "@/lib/city/layouts/chinar";
import { cattle, flesh, goat, hen, limb, onSlope, pot, strings, tractor } from "./farm";
import { C, CLOTH, M, PI, abs, around, ball, board, canopy, cedarPost, ceil, chimney, circle, cos, cut, degh, disc2, doors, festoon, fire, flag, floor, footing, framed, hole, hood, hypot, lantern, max, min, person, pitched, rail, reveal, rnd, ropeBed, round, seen, sheet, sin, stall, wall, type Arch, type Draw, type Look, type Pt, type V3 } from "./kit";

/**
 * Chinar: a village in a side valley of Swat. Everything turns round one great plane
 * tree, gold and red from the first cold night. Behind it the houses climb on ever
 * higher feet of stone, their roofs orange, yellow and crimson with drying fruit.
 */
const STONE = seen("#b79c83"), ROCK = seen("#a08672"), MUD = seen("#d8a05c"), LIME = seen("#f2e4cb"), BEAM = seen("#6a412a"), CARVED = seen("#8f5a34"), HONEY = seen("#c98f58"), SOIL = seen("#b88a62"), COBBLE = seen("#d2ab8a"), DUST = seen("#c69c74");
const RED = seen("#b2452e"), TEAL = seen("#33706c"), GREEN = seen("#4d8f7c"), WATER = "#2a7078", RIND = seen("#6f5240"), HIGH = 3.5, INK_ = "#1c1b1e";
const TREE = { x: 1, z: 6 };
let known: ((x: number, z: number) => number) | undefined;
/** Height of the ground at a point of the village. */
const g = (x: number, z: number) => (known ??= footing(WORLD_DESTINATIONS.find((w) => w.archetype === "village")!))(x, z);

type Style = {
  wall: "stone" | "lime" | "mud"; paint?: string; wood: string; trim?: string; shut?: string; roof: "flat" | "gable" | "hip"; tin?: string; rise?: number;
  /** The floor whose front opens on a carved gallery. */ gallery?: number; arch?: Arch; rail?: string;
  /** What dries on the roof and under the eaves. */ crop?: string[]; strings?: string[]; seed: number; /** A shop instead of a front room. */ shop?: number;
  /** Anything else, drawn from the floor of the house. */ more?: (top: number) => void;
};
type Folk = [x: number, z: number, yaw: number, pose: number, look: Exclude<Look, "courier" | "courierCap">, lift?: number];

export const chinar: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, { lay, track, dyke } = onSlope(p, g, near ? 4.2 : 12);
  let nth = 0;
  /** Someone who is part of the picture, only seen from close by. */
  const who = (x: number, y: number, z: number, yaw: number, pose: number, look: Folk[4]) => { if (fine) person(p, out, x, y, z, yaw, 31 + 17 * nth++, pose, look); };
  square();
  village();
  tower();
  mosque();
  plane();
  dhaba();
  school();
  fields();
  if (near) { spring(); green(); }
  if (fine) life();

  /* ---- the ground ---- */
  /** Rings of cobbles round the tree, and lanes that climb away between the houses. */
  function square() {
    const n = near ? 24 : 12, R = (t: number) => 14.8 + 1.3 * sin(3 * t + 0.6) + 0.8 * sin(5 * t + 2), at = (i: number, r: number): Pt => { const t = (i / n) * 2 * PI; return [TREE.x + sin(t) * r, TREE.z + cos(t) * r]; };
    if (!near) p.ink(COBBLE, M.paving);
    for (let i = 0; i < n; i++) {
      const a = R((i / n) * 2 * PI), b = R(((i + 1) / n) * 2 * PI);
      if (!near) { lay(at(i, 5.8), at(i + 1, 5.8), at(i + 1, b), at(i, a)); continue; }
      p.ink(COBBLE, M.paving); lay(at(i, 5.8), at(i + 1, 5.8), at(i + 1, 9.3), at(i, 9.3)); lay(at(i, 10), at(i + 1, 10), at(i + 1, b), at(i, a));
      p.ink(C.stone, M.block); lay(at(i, 9.3), at(i + 1, 9.3), at(i + 1, 10), at(i, 10));
    }
    const lanes: [number, number, number][][] = [
      [[-2.6, -5, 2.1], [-3, -13, 1.8], [-5.4, -19.6, 1.9], [-7.8, -27, 1.9], [-4.3, -34, 1.8], [-2.7, -41, 1.8], [-2.8, -49, 1.7]], [[12, -5, 2], [11.4, -13, 1.8], [8.9, -19.6, 1.8], [7.3, -27, 1.8], [8.4, -34, 1.7], [8.9, -41, 1.7], [9.6, -49, 1.6]], [[-5, -19.6, 1.6], [2, -19.5, 1.5], [9.4, -19.6, 1.6]],
    ], ways: [number, number, number][][] = [[[-33.6, 28.4, 3.2], [-25, 24.4, 2.5], [-11, 15, 2.6]], [[0, 48, 3], [-1.4, 38, 2.2], [1.6, 29, 2.1], [1.4, 19, 2.6]], [[14, 13.6, 2], [20.4, 18, 2]], [[14.6, -1.6, 1.6], [20, -5.4, 1.2], [29, -9.6, 1.4], [41, -11, 1.3]]];
    for (const w of ways) track(w, DUST, M.earth, 0.05);
    for (const l of lanes) {
      const dots = track(l, COBBLE, M.paving, 0.08);
      if (!fine) continue;
      // A step wherever the lane has climbed a hand's breadth.
      let last = g(dots[0]![0], dots[0]![1]);
      for (let i = 1; i < dots.length; i++) { const [x, z, h] = dots[i]!, [u, v] = dots[i - 1]!, y = g(x, z); if (y - last < 0.16) continue; last = y; p.ink(C.stone, M.block); p.at(x, y, z, Math.atan2(u - x, v - z), () => p.box(-h, h, -0.3, 0.13, -0.24, 0.24, "db")); }
    }
  }

  /* ---- the houses ---- */
  /** A flat roof of packed earth on round timbers, thick as a mattress. */
  function earthen(x0: number, x1: number, z0: number, z1: number, y: number) {
    p.ink(BEAM, M.plank).box(x0, x1, y, y + 0.2, z0, z1, "d"); p.ink(SOIL, M.earth).box(x0 + 0.1, x1 - 0.1, y + 0.2, y + 0.58, z0 + 0.1, z1 - 0.1, "d");
    if (near) p.ink(HONEY, M.plank, { hollow: 0.1 }).slab(x0, x1, z0, z1, y, true);
    if (!fine) return;
    p.ink(CARVED); const n = round((x1 - x0) / 1.05), m = round((z1 - z0) / 1.7);
    for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; p.box(x - 0.1, x + 0.1, y - 0.21, y, z1 - 0.7, z1 + 0.14, "bu"); }
    for (let i = 0; i < m; i++) { const z = z0 + ((i + 0.5) * (z1 - z0)) / m; for (const e of [-1, 1]) p.box(e < 0 ? x0 - 0.14 : x1 - 0.6, e < 0 ? x0 + 0.6 : x1 + 0.14, y - 0.21, y, z - 0.1, z + 0.1, e < 0 ? "ur" : "ul"); }
  }
  /** Fruit laid out on a mat to dry. */
  function drying(x: number, z: number, w: number, l: number, y: number, paint: string, phase: number) {
    p.ink(C.hay, M.slat).box(x - w / 2 - 0.16, x + w / 2 + 0.16, y, y + 0.07, z - l / 2 - 0.16, z + l / 2 + 0.16, "d"); p.ink(paint, M.goods, { phase, line: 1 }).box(x - w / 2, x + w / 2, y + 0.07, y + 0.2, z - l / 2, z + l / 2, "d");
  }
  function window(x: number, y: number, w: number, h: number, z: number, o: Style, phase: number, plain: boolean) {
    const trim = o.trim ?? C.cream;
    if (o.wall === "mud" && near) p.ink(C.white, M.paint).face(x - w / 2 - 0.44, x + w / 2 + 0.44, y - 0.42, y + h + 0.46, z + 0.015);
    if (!plain) return framed(p, x, y, w, h, z + 0.02, { trim: o.wall === "mud" ? o.wood : trim, wood: o.wood, cols: 2, rows: 3, phase, shut: o.shut });
    p.ink(o.wall === "mud" ? o.wood : trim).face(x - w / 2 - 0.15, x + w / 2 + 0.15, y - 0.15, y + h + 0.17, z + 0.03); p.ink(o.wood, M.glass, { phase }).quad(x - w / 2, y, z + 0.045, x + w / 2, y, z + 0.045, x + w / 2, y + h, z + 0.045, x - w / 2, y + h, z + 0.045, [0, 0, 2, 0, 2, 2, 0, 2]);
  }
  /** Posts, pointed arches and a pierced rail along the front of a floor. */
  function gallery(W: number, D: number, y: number, h: number, reach: number, o: Style) {
    const z = D + reach, n = max(3, round((2 * W) / 2.4)), B = (2 * W - 0.3) / n, wood = o.wood, X = (i: number) => -W + 0.15 + i * B;
    if (y > 0.1) {
      p.ink(BEAM, M.plank).box(-W - 0.12, W + 0.12, y - 0.24, y + 0.02, D, z + 0.12, "bd"); p.ink(HONEY, M.plank, { hollow: 0.1 }).slab(-W - 0.12, W + 0.12, D, z + 0.12, y - 0.24, true);
      if (fine) { p.ink(CARVED); for (let i = 0; i <= n; i++) p.rod(X(i), y - 1.7, D, X(i), y - 0.26, z - 0.1, 0.085); }
    }
    for (let i = 0; i <= n; i++) if (fine) p.ink(wood, M.plank).lathe([[0.17, 0], [0.17, 0.95], [0.1, 1.05], [0.19, 1.24], [0.09, 1.42], [0.09, h - 0.92]], X(i), y, z - 0.1, 5, true); else p.ink(wood).box(X(i) - 0.1, X(i) + 0.1, y, y + h - 0.8, z - 0.2, z, "udb");
    const holes = Array.from({ length: n }, (_, i) => hole(o.arch ?? "point", X(i + 0.5), B - 0.3, y + h - 0.95, y + h - 0.95, 0.72, fine ? 3 : 1));
    p.ink(wood, M.plank); wall(p, -W, W, y + h - 0.95, y + h, holes, z); if (fine) { p.ink(wood); for (const q of holes) reveal(p, q, z - 0.18, z, false); }
    const paint = o.rail ?? wood;
    if (y > 0.1) { rail(p, -W + 0.1, z - 0.06, W - 0.1, z - 0.06, y, 1.05, paint, d, "jali"); if (fine) for (const e of [-1, 1]) rail(p, e * (W - 0.06), e < 0 ? D : z - 0.1, e * (W - 0.06), e < 0 ? z - 0.1 : D, y, 1.05, paint, d, "jali"); }
    if (fine && o.strings) strings(p, -W + 0.4, W - 0.4, y + h - 0.02, z - 0.34, round(W * 1.4), o.strings);
  }
  function house(at: Home, o: Style) {
    const { w, d: hd, floors, step } = at, flat = o.roof === "flat", top = floors * HIGH + (flat ? 0 : 0.8), foot = -at.up - 1.1, G = o.gallery ?? -1, reach = G < 0 ? 0 : 1.9, r = rnd(o.seed * 7 + 1), H = top - max(0, G) * HIGH - (flat ? 0 : 0.95);
    p.at(at.x, g(at.x, at.z) + at.up, at.z, at.yaw, () => {
      p.ink(ROCK, M.block).box(-w - 0.4, w + 0.4, foot, 0, -hd - 0.4, hd + step, "d");
      if (near) p.ink(C.stone, M.block).box(-w - 0.52, w + 0.52, -0.14, 0.05, hd + step - 0.5, hd + step + 0.12, "b");
      if (near && at.up > 0.6) { const n = ceil(at.up / 0.34), e = o.seed % 2 ? 1 : -1, t = min(0.55, (2 * w - 0.6) / n); p.ink(C.stone, M.block); for (let i = 0; i < n; i++) { const a = e * (w + 0.3 - i * t), b = a - e * t; p.box(min(a, b), max(a, b), foot, -at.up + ((i + 1) * at.up) / (n + 1), hd + step, hd + step + 1.25, "bd"); } }
      if (near && at.up > 2.6) around(p, w + 0.4, hd + 0.4, (W, D, i) => {
        const z = i ? D + 0.02 : hd + step + 0.02, y = -at.up + 0.15, xs = i ? [-W * 0.4, W * 0.45] : [(o.seed % 2 ? -1 : 1) * W * 0.62];
        for (const [k, x] of xs.entries()) if ((k + i) % 2 === 0) { p.ink(BEAM).box(x - 0.95, x + 0.95, y + 2.3, y + 2.56, z, z + 0.16, "b"); p.ink(o.wood, M.plank).face(x - 0.7, x + 0.7, y - 0.3, y + 2.3, z + 0.02); } else window(x, y + 1.1, 0.8, 0.8, z, o, 12, true);
        if (at.up > 5) window(i ? 0 : W * 0.5 * (o.seed % 2 ? 1 : -1), -2.3, 0.9, 1.1, z, o, 101, true);
      });
      around(p, w, hd, (W, D, i) => {
        const stone = o.wall === "stone", paint = o.paint ?? (stone ? STONE : o.wall === "mud" ? MUD : LIME);
        if (!near) { p.ink(paint, stone ? M.panesBlock : M.panesPlaster, { phase: 1 + ((o.seed % 31) << 3) }); const c = round(W * 0.8); p.quad(-W, 0, D, W, 0, D, W, top, D, -W, top, D, [0, 0.07, c, 0.07, c, floors, 0, floors]); return; }
        if (stone) p.ink(paint, M.block).face(-W, W, 0, top, D); else { p.ink(ROCK, M.block).face(-W, W, 0, 0.9, D); p.ink(paint, M.plaster, { phase: 100 + ((o.seed * 17) % 150) }).face(-W, W, 0.9, top, D); }
        p.ink(BEAM, M.plank);
        for (let f = 0; f < floors; f++) for (const b of stone && fine ? [0.02, 0.78, HIGH - 0.5] : [HIGH - 0.5]) p.box(-W - 0.16, W + 0.16, f * HIGH + b, f * HIGH + b + 0.24, D, D + 0.12, "b");
        const bays = i % 2 ? max(1, round(W * 0.62)) : max(2, round(W * 0.66)), B = (2 * W) / bays;
        for (let f = 0; f < floors; f++) for (let k = 0; k < bays; k++) {
          const x = -W + (k + 0.5) * B, q = r(), door = !i && abs(x) < 1.3 && (f === 0 || f === G);
          if (!i && !f && o.shop !== undefined) continue;
          if (door) { if (fine) doors(p, x, f * HIGH + 0.03, 1.6, 2.75, D, o.wood, CARVED, f ? 1 : d, false); else p.ink(o.wood, M.plank).face(x - 0.8, x + 0.8, f * HIGH, f * HIGH + 2.75, D + 0.03); continue; }
          if (i && q < 0.3) continue;
          window(x, f * HIGH + 1.14, 1.15 + 0.2 * q, 1.4 + 0.25 * q, D, o, [31, 7, 66, 101, 12, 136, 171][floor(q * 97) % 7]!, !fine || i === 2 || (i > 0 && at.up > 3.2));
        }
        if (!i && o.shop !== undefined) {
          p.ink(C.amber, M.room, { phase: o.shop, hollow: 0.1 }).face(-W + 0.5, W - 0.5, 0.95, 2.9, D + 0.03); p.ink(o.wood, M.plank).box(-W + 0.3, W - 0.3, 0.1, 1.02, D, D + 0.8, "b");
          if (fine) for (let k = 0; k < 5; k++) { const x = -W + 0.95 + k * ((2 * W - 1.9) / 4); p.ink(CLOTH[(k * 3) % 8]!, M.goods, { phase: k * 21, line: 1 }).lathe([[0.36, 0], [0.3, 0.2], [0.14, 0.34], [0.02, 0.38]], x, 1.02, D + 0.42, 8, true); }
          canopy(p, [-W + 0.1, 2.75, D + 2], [W - 0.1, 2.75, D + 2], [W - 0.1, 3.25, D + 0.05], [-W + 0.1, 3.25, D + 0.05], C.mustard, true); p.shine(0, 0, D + 1.4, 7, 1, 0);
        }
      });
      if (G >= 0 && near) gallery(w, hd, G * HIGH, H, reach, o);
      if (flat) {
        const z1 = hd + reach + 0.7; earthen(-w - 0.8, w + 0.8, -hd - 0.7, z1, top);
        if (near && o.crop) o.crop.forEach((paint, i) => { const n = o.crop!.length, l = (2 * w - 0.6) / n; drying(-w + 0.3 + (i + 0.5) * l, z1 - 2.1 + 0.3 * sin(i * 3), l - 0.7, 2.6, top + 0.58, paint, i * 40); });
      } else {
        const rise = o.rise ?? 3, tin = o.tin ?? RED;
        pitched(p, w + 0.05, hd + 0.05, top, rise, 0.95, tin, d, { trim: CARVED, gable: [CARVED, M.plank], hip: o.roof === "hip" ? hd : 0 });
        if (G >= 0) { const y = top - 0.95, z1 = hd + reach + 0.75; p.ink(tin, M.tin); sheet(p, [-w - 0.7, y, z1], [w + 0.7, y, z1], [w + 0.7, top + 0.16, hd], [-w - 0.7, top + 0.16, hd]); if (near) { p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [w + 0.7, y - 0.1, z1], [-w - 0.7, y - 0.1, z1], [-w - 0.7, top + 0.04, hd], [w + 0.7, top + 0.04, hd]); p.ink(CARVED).box(-w - 0.76, w + 0.76, y - 0.16, y + 0.06, z1 - 0.08, z1 + 0.05, "b"); } }
      }
      if (G >= 0) p.shine(w * 0.4, 0, hd + step + 1, 7.5, 0.8, o.seed % 2);
      if (fine && G >= 0) lantern(p, w * 0.5, G * HIGH + H - 1.1, hd + reach - 0.5, 1, C.glow, 0.35);
      o.more?.(top);
    });
  }
  function village() {
    const H = HOMES;
    house(H.headman, { wall: "stone", wood: CARVED, rail: C.crimson, shut: C.teal, roof: "flat", gallery: 1, arch: "cusp", crop: [C.orange, C.hay, C.crimson], strings: [C.hay, C.hay, C.crimson], seed: 3, more: (y) => { who(-2.6, HIGH + 0.04, 4.7, 0.3, 0, "dupatta"); who(1.8, HIGH + 0.04, 4.7, -0.2, 8, "child"); who(3, y + 0.6, 1, 1.2, 7, "dupatta"); quilts(-4.4, -1.4, HIGH + 1.1, 5.44, 2); } });
    house(H.spring, { wall: "lime", wood: C.teal, trim: CARVED, roof: "flat", gallery: 0, arch: "ogee", crop: [C.orange, C.orange, C.mustard], strings: [C.crimson], seed: 4, more: () => { who(-2.6, 0.02, 3.9, 0.5, 2, "elder"); who(-1.4, 0.02, 4.2, -1.2, 2, "sadri"); } });
    house(H.corn, { wall: "mud", wood: C.indigo, roof: "flat", gallery: 1, crop: [C.hay, C.mustard], strings: [C.hay, C.mustard], seed: 7, more: (y) => chimney(p, -2.6, -1.8, 1, y, y + 2.4, MUD, M.plaster, near ? 1 : 0) });
    house(H.shop, { wall: "lime", wood: C.indigo, trim: C.white, shut: C.crimson, roof: "gable", tin: RED, rise: 2.6, gallery: 1, shop: 22, seed: 5 });
    house(H.weaver, { wall: "stone", wood: TEAL, rail: C.mustard, roof: "gable", tin: RED, rise: 3.2, gallery: 1, arch: "ogee", seed: 9, more: (y) => chimney(p, 2.6, -1.2, 1.1, y, y + 4.6, ROCK, M.block, near ? 1 : 0) });
    house(H.chilli, { wall: "mud", paint: seen("#d08a52"), wood: C.crimson, rail: CARVED, roof: "flat", gallery: 1, crop: [C.crimson, C.crimson], strings: [C.crimson, C.orange], seed: 12, more: (y) => { who(1.6, HIGH + 0.04, 4.4, 0, 0, "braid"); who(-2, 0.02, 4.2, 0.6, 7, "dupatta"); who(-2.4, y + 0.6, 2.6, 0.4, 7, "dupatta"); quilts(0.4, 4, HIGH + 1.1, 5.14, 5); } });
    house(H.smith, { wall: "lime", wood: TEAL, trim: CARVED, shut: C.mustard, roof: "flat", crop: [C.mustard, C.crimson], seed: 15, more: (y) => { p.ink(LIME, M.plaster, { phase: 140 }).box(-3.6, -0.6, y + 0.5, y + 3.3, -2.9, 0, "d"); pitched(p, 1.6, 1.6, y + 3.3, 1, 0.5, RED, near ? 1 : 0, { trim: CARVED }); } });
    house(H.barn, { wall: "stone", wood: CARVED, roof: "gable", tin: TEAL, rise: 2.8, seed: 20 });
    house(H.cedar, { wall: "stone", wood: CARVED, rail: C.teal, roof: "hip", tin: TEAL, rise: 3.6, gallery: 1, arch: "cusp", strings: [C.hay], seed: 23, more: (y) => chimney(p, -3, -1, 1.1, y, y + 4.8, ROCK, M.block, near ? 1 : 0) });
    house(H.lime, { wall: "lime", wood: C.indigo, trim: CARVED, rail: C.crimson, roof: "flat", gallery: 1, crop: [C.orange, C.hay], strings: [C.orange, C.crimson], seed: 26, more: () => who(-1, HIGH + 0.04, 4.5, 0.1, 5, "elder") });
  }
  /** Bedding hung over the rail to air. */
  function quilts(x0: number, x1: number, y: number, z: number, seed: number) {
    if (!near) return;
    const n = max(1, round((x1 - x0) / 1.4)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.08, b = a + w - 0.16, l = 0.9 + 0.3 * ((i + seed) % 2); p.ink(CLOTH[(seed * 3 + i * 5) % 8]!, M.cloth, { phase: (i + seed) % 2 }).quad(a, y - l, z + 0.08, b, y - l, z + 0.08, b, y + 0.06, z + 0.06, a, y + 0.06, z + 0.06, [0, 0, 3, 0, 3, 1, 0, 1]).quad(a, y + 0.06, z + 0.06, b, y + 0.06, z + 0.06, b, y + 0.06, z - 0.2, a, y + 0.06, z - 0.2, [0, 0, 3, 0, 3, 0.2, 0, 0.2]); }
  }
  /** The old watchtower: stone tied with timber, and a gallery on top for whoever stood guard. */
  function tower() {
    const top = 16.2, a = 3.2, b = 2.55, R = (h: number) => a + ((b - a) * h) / top;
    p.at(3.4, g(3.4, -41.6) + 2.4, -41.6, -0.08, () => {
      p.ink(STONE, M.block).lathe([[(a + 0.5) * 1.414, -3.6], [b * 1.414, top]], 0, 0, 0, 4, false, PI / 4);
      if (near) for (let h = 1.4; h < top - 0.6; h += fine ? 1.62 : 3.24) around(p, R(h), R(h), (W, D) => p.ink(BEAM, M.plank).box(-W - 0.22, W + 0.22, h, h + 0.24, D - 0.1, D + 0.1, "b"));
      if (near) around(p, 1, 1, (_W, _D, i) => { for (const h of [5.2, 9.8, 13.4]) if ((i + h) % 2 > 0.3 || !i) window(0, h, 0.8, 1.5, R(h) + 0.02, { wall: "stone", wood: C.crimson, trim: CARVED, roof: "flat", seed: 1 }, [66, 31, 7, 101][i]!, !fine); });
      p.ink(BEAM, M.plank).box(-3.7, 3.7, top, top + 0.26, -3.7, 3.7, "d"); p.ink(HONEY, M.plank, { hollow: 0.1 }).slab(-3.7, 3.7, -3.7, 3.7, top, true); p.ink(LIME, M.plaster, { phase: 130 }).box(-2, 2, top + 0.26, top + 3.3, -2, 2, "ud");
      around(p, 3.5, 3.5, (W, D) => {
        if (near) { rail(p, -W, D - 0.06, W, D - 0.06, top + 0.26, 1.1, C.crimson, d, "jali"); p.ink(CARVED, M.plank); wall(p, -W, W, top + 2.4, top + 3.3, [-1.5, 0, 1.5].map((x) => hole("point", x * 1.52, 2, top + 2.4, top + 2.4, 0.66, fine ? 3 : 1)), D); if (fine) for (const x of [-2.4, 0, 2.4]) p.ink(CARVED).rod(x, top - 1.8, 2.6, x, top, D - 0.1, 0.09); }
        p.ink(CARVED); for (const x of near ? [-W, -W / 3, W / 3] : [-W]) p.box(x - 0.12, x + 0.12, top, top + 2.6, D - 0.24, D, "ud");
      });
      pitched(p, 3.4, 3.4, top + 3.3, 3.4, 1, TEAL, d, { hip: 4.4, trim: CARVED });
      flag(p, 0, 0, top + 6.6, 4.6, C.green, near ? 1 : 0, C.white);
    });
  }

  /** Cedar and lattice under three roofs and a spire, as the woodcarvers of Kashmir built them. */
  function mosque() {
    p.at(25, g(25, 2.4) + 0.62, 2.4, -PI / 2 + 0.06, () => {
      const q2 = Math.SQRT2, tier = (r0: number, y0: number, r1: number, y1: number) => {
        p.ink(GREEN, M.tin).lathe([[r0 * q2, y0], [r1 * q2, y1]], 0, 0, 0, 4, false, PI / 4);
        if (near) { p.ink(HONEY, M.plank, { hollow: 0.1 }).lathe([[r1 * q2, y0 - 0.22], [r0 * q2, y0 - 0.22]], 0, 0, 0, 4, false, PI / 4); around(p, r0, r0, (W, D) => { p.ink(C.mustard).box(-W, W, y0 - 0.24, y0 + 0.05, D - 0.1, D + 0.04, "b"); if (fine) { p.ink(CARVED); const n = round(W * 2.4); for (let i = 0; i < n; i++) { const x = -W + ((i + 0.5) * 2 * W) / n, t = W / n - 0.05; p.flat([[x - t, y0 - 0.24], [x, y0 - 0.6], [x + t, y0 - 0.24]], D - 0.02); } } }); }
      };
      p.ink(ROCK, M.block).box(-6.4, 6.4, -1.8, 0, -5.6, 7.4, "d"); if (near) { p.ink(C.stone, M.block).box(-6.55, 6.55, -0.16, 0.05, 6.9, 7.55, "b"); for (let i = 0; i < 2; i++) p.box(-2.6, 2.6, -1.8, -0.22 - i * 0.22, 7.5 + i * 0.55, 8.05 + i * 0.55, "db"); }
      around(p, 4.6, 4.6, (W, D, i) => {
        p.ink(HONEY, M.plank).face(-W, W, 0, 4.7, D);
        if (!near) return;
        p.ink(BEAM, M.plank).box(-W - 0.1, W + 0.1, 0, 0.5, D, D + 0.16, "b").box(-W - 0.1, W + 0.1, 3.95, 4.3, D, D + 0.14, "b"); for (const x of [-W, W]) p.box(x - 0.2, x + 0.2, 0.5, 3.95, D, D + 0.16, "bud");
        for (const x of [-2.9, 0, 2.9]) {
          const h = hole("ogee", x, 1.9, 0.8, 2.5, 1.1, fine ? 4 : 2), door = !i && !x;
          if (door) { p.ink(GREEN, M.plank).face(-0.95, 0.95, 0.05, 2.7, D + 0.04); hood(p.ink(C.mustard), h, 0.22, D, D + 0.16, 2.4, fine); continue; }
          p.ink(C.cream, M.jali, { phase: 60 }).face(x - 0.95, x + 0.95, 0.8, 2.6, D + 0.03); hood(p.ink(GREEN), h, 0.2, D, D + 0.13, 1.7, fine);
        }
      });
      // The porch: four carved posts under the first roof.
      if (near) for (const x of [-5.6, -1.9, 1.9, 5.6]) cedarPost(p, x, 6.5, 0, 4.7, CARVED, d, 0, 1.2); else p.ink(CARVED).box(-5.8, 5.8, 0, 4.7, 6.3, 6.6, "ud");
      if (near) { p.ink(CARVED, M.plank).box(-6, 6, 4.4, 4.75, 6.3, 6.7, ""); if (fine) for (const x of [-3.7, 0, 3.7]) lantern(p, x, 3.2, 5.9, 1.15, C.glow, 0.7); p.shine(0, 0, 6.6, 9, 0.95, 1); }
      tier(7.5, 4.9, 4, 8.1);
      around(p, 4, 4, (W, D) => { p.ink(HONEY, M.plank).face(-W, W, 7.8, 9.5, D); if (near) { p.ink(C.cream, M.jali, { phase: 60 }).face(-W + 0.4, W - 0.4, 8.3, 9.2, D + 0.03); p.ink(BEAM).box(-W, W, 9.2, 9.5, D, D + 0.1, "b"); } });
      tier(5.4, 9.5, 2.3, 12.4);
      around(p, 1.9, 1.9, (W, D) => { if (!near) return void p.ink(CARVED).face(-W, W, 12, 14.4, D); p.ink(CARVED, M.plank); const h = hole("cusp", 0, 2.8, 12.2, 13.3, 0.9, fine ? 4 : 2); wall(p, -W, W, 12, 14.4, [h], D); });
      p.ink(C.glow, M.lamp, { phase: 8 }); if (near) ball(p, 0, 13.3, 0, 0.5, 0.6, 8);
      // The spire, with a small gable on each side.
      p.ink(GREEN, M.tin).lathe([[2.8 * q2, 14.2], [1.5 * q2, 16], [0.75 * q2, 19], [0.12, 23.4]], 0, 0, 0, 4, false, PI / 4);
      if (near) around(p, 2.8, 2.8, (W, D) => { p.ink(C.mustard).box(-W, W, 14, 14.24, D - 0.1, D + 0.04, "b"); p.ink(HONEY, M.plank).flat([[-1.1, 14.3], [1.1, 14.3], [0, 16.4]], D - 0.35); p.ink(GREEN, M.tin); for (const e of [-1, 1]) { const A: V3 = [e * 1.35, 14.15, D - 0.2], B: V3 = [0, 16.75, D - 0.2], E: V3 = [0, 16.75, 0.7], F: V3 = [e * 1.35, 14.15, 1.4]; if (e > 0) p.quad(...A, ...F, ...E, ...B); else p.quad(...F, ...A, ...B, ...E); } });
      p.ink(C.brass, M.iron).lathe([[0.12, 0], [0.34, 0.4], [0.1, 0.8], [0.24, 1.15], [0.07, 1.5], [0.05, 2.5]], 0, 23.2, 0, near ? 8 : 4, true);
      if (near) { const o = [...circle(0, 26.4, 0.62, 10, -0.9, PI * 1.6 + 0.2)], q = [...circle(0.16, 26.52, 0.46, 10, -0.7, PI * 1.6 - 0.2)].reverse(); cut(p, [...o, ...q], -0.05, 0.05); }
    });
  }

  /** The plane tree has a seat of stone round it, and roots that lifted the first one. */
  function plane() {
    const { x, z } = TREE, y = g(x, z), n = fine ? 16 : near ? 10 : 6;
    p.ink(ROCK, M.block).lathe([[6.3, -1], [6.3, 0.2], [5.3, 0.2]], x, y, z, n, false).lathe([[5.3, 0.2], [5.3, 0.72], [5.44, 0.74], [5.44, 0.9], [4.7, 0.9]], x, y, z, n, false); p.ink(C.stone, M.paving).lathe([[4.7, 0.9], [2.4, 0.9]], x, y, z, n, false); p.ink(SOIL, M.earth).lathe([[2.4, 0.9], [0.4, 1.1]], x, y, z, n, false);
    if (near) for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.25 * sin(i * 5), r = 2.9 + 0.9 * sin(i * 2.3), q = (k: number, h: number, t = 0): V3 => [x + sin(a + t) * k, y + h, z + cos(a + t) * k]; p.ink(RIND, M.plank, { line: 1 }); limb(p, [q(0.5, 7.4), q(0.86, 4.2), q(1.35, 2.3), q(2.05, 1.35, 0.08), q(r * 0.86, 1.02, 0.18), q(r + 0.6, 0.8, 0.32)], [0.08, 0.52, 0.56, 0.42, 0.26, 0.06], fine ? 7 : 4); }
    if (!fine) return;
    // Leaves come down all day.
    const red = [seen("#c2482b"), seen("#d9702f"), seen("#e0a035"), seen("#a83a2c")];
    for (let i = 0; i < 120; i++) {
      const a = i * 0.56984 * 2 * PI, r = 2.6 + 15.5 * ((i * 0.75488) % 1) ** 0.8, u = x + sin(a) * r, v = z + cos(a) * r, h = r < 5.3 ? y + 0.93 : r < 6.3 ? y + 0.24 : g(u, v) + 0.11, s = 0.16 + 0.1 * abs(sin(i * 1.7));
      p.ink(red[i % 4]!, M.paint, { line: 0 }); p.at(u, h, v, i, () => { p.quad(-s, 0, 0, 0, 0.03, s * 0.36, s, 0.05, 0, 0, 0, -s * 0.36); p.quad(0, 0.01, s, s * 0.36, 0.03, 0, 0, 0.05, -s, -s * 0.36, 0, 0); });
    }
  }
  /** Water comes out of the wall under the spring house, summer and winter, and runs off to the fields. */
  function spring() {
    track([[8.6, -7.3, 0.75], [13, -6, 0.75], [17.4, -5.2, 0.75], [24, -5.6, 0.75], [31, -7, 0.75], [38, -8.6, 0.8], [42, -9.4, 0.8]], C.stone, M.block, 0.1); track([[8.6, -7.3, 0.42], [13, -6, 0.42], [17.4, -5.2, 0.42], [24, -5.6, 0.42], [31, -7, 0.42], [38, -8.6, 0.45], [42, -9.4, 0.45]], WATER, M.water, 0.14);
    const h = HOMES.spring;
    p.at(h.x, g(h.x, h.z), h.z, h.yaw, () => {
      const z = h.d + h.step, x = 2.7, a = hole("ogee", x, 1.7, 0.1, 1.05, 0.72, fine ? 4 : 2);
      p.ink(C.teal, M.block); p.flat([[x - 0.85, 0.1], [x + 0.85, 0.1], ...[...a.head].reverse()], z + 0.03); hood(p.ink(C.cream, M.block), a, 0.26, z, z + 0.16, 0.95, fine);
      p.ink(C.stone, M.block).box(x - 0.26, x + 0.26, 0.98, 1.34, z, z + 0.5, "b").box(x - 1.9, x + 1.9, -0.5, 0.66, z + 0.1, z + 0.34, "d").box(x - 1.9, x + 1.9, -0.5, 0.66, z + 1.5, z + 1.76, "d").box(x - 1.9, x - 1.66, -0.5, 0.66, z + 0.34, z + 1.5, "dfb").box(x + 1.66, x + 1.9, -0.5, 0.66, z + 0.34, z + 1.5, "dfb");
      p.ink(WATER, M.water).slab(x - 1.66, x + 1.66, z + 0.34, z + 1.5, 0.52);
      const fall: [number, number][] = [[0.5, 1.12], [0.64, 1.08], [0.76, 0.9], [0.84, 0.52]]; p.ink(seen("#cfe6e0"), M.paint, { line: 1 }); for (let i = 1; i < fall.length; i++) { const [u, v] = fall[i - 1]!, [s, t] = fall[i]!; for (const q of [0, PI / 2]) if (!q) p.quad(x - 0.13, t, z + s, x + 0.13, t, z + s, x + 0.11, v, z + u, x - 0.11, v, z + u); else p.quad(x + 0.11, v, z + u, x + 0.13, t, z + s, x + 0.13, t, z + s - 0.16, x + 0.11, v, z + u - 0.1); }
      if (!fine) return;
      for (const [u, v, k, paint] of [[x - 2.5, z + 1.2, 1, C.brass], [x - 2.2, z + 2.1, 0.8, C.clay], [x + 2.6, z + 1.5, 1.05, C.brass], [x + 0.9, z + 1.62, 0.7, C.brass]] as const) pot(p, u, v < z + 1.7 && u < x + 2 && u > x ? 0.66 : 0.06, v, k, paint);
      p.shine(x, 0, z + 2, 7, 0.8, 3);
      who(x - 0.6, 0.05, z + 2.5, PI - 0.2, 7, "dupatta"); who(x + 1.5, 0.05, z + 3, PI + 0.7, 2, "braid"); who(x + 3.6, 0.05, z + 3.4, -2.2, 6, "dupatta"); who(x - 2.6, 0.05, z + 3.2, 2.4, 2, "dupatta"); who(x + 0.4, 0.05, z + 4.4, 2.6, 0, "child");
    });
  }

  /** Chinar Dhaba: a kitchen, a tin roof and the best seat on the road. */
  function dhaba() {
    const X = -25.6, Z = 12.4;
    p.at(X, g(X, Z), Z, -1, () => {
      const W = 6.4, F = 0.16, tin = seen("#a93f2e");
      p.ink(ROCK, M.block).box(-W - 0.4, W + 0.4, -1.3, F - 0.01, -4.2, 5.2, "du"); p.ink(C.stone, M.paving).slab(-W - 0.4, W + 0.4, -4.2, 5.2, F);
      p.at(0, F, -1.7, 0, () => around(p, W, 2.2, (w, D, i) => {
        if (!near) return void p.ink(i ? STONE : C.amber, i ? M.block : M.room, { phase: 9 }).face(-w, w, 0, 4.4, D);
        p.ink(STONE, M.block).face(-w, w, 0, 1, D); p.ink(i ? LIME : seen("#5f9a90"), M.plaster, { phase: 130 + i }).face(-w, w, 1, 4.4, D); p.ink(BEAM, M.plank).box(-w - 0.1, w + 0.1, 4.05, 4.35, D, D + 0.12, "b");
        if (i === 0) { p.ink(C.amber, M.room, { phase: 9, hollow: 0.1 }).face(-5.8, 1.7, 1.15, 3.5, D + 0.03); p.ink(C.mustard).box(-6, 1.9, 3.5, 3.72, D, D + 0.16, "b").box(-6, 1.9, 1, 1.15, D, D + 0.7, "b"); if (fine) doors(p, 4, 0, 1.8, 3, D, C.crimson, C.mustard, d); }
        else if (i === 2) { board(p, out, "dhaba", 0, 3.3, D + 0.02, 6.4, C.crimson); window(-4.6, 1.3, 1.2, 1.3, D, { wall: "lime", wood: C.crimson, trim: C.mustard, roof: "flat", seed: 1 }, 101, true); }
        else window(0, 1.3, 1.3, 1.5, D, { wall: "lime", wood: C.crimson, trim: C.mustard, shut: C.teal, roof: "flat", seed: 1 }, 66, !fine);
      }));
      earthen(-W - 0.5, W + 0.5, -4.5, 0.9, F + 4.4);
      const eave = F + 3.75, z1 = 5.9;
      p.ink(tin, M.tin); sheet(p, [-W - 0.8, eave, z1], [W + 0.8, eave, z1], [W + 0.8, F + 4.9, 0.4], [-W - 0.8, F + 4.9, 0.4]);
      for (let i = 0; i < 5; i++) { const x = -W + 0.2 + (i * (2 * W - 0.4)) / 4; if (near) p.ink([C.teal, C.crimson][i % 2]!, M.plank).lathe([[0.26, 0], [0.26, 0.5], [0.15, 0.6], [0.15, 1.5], [0.2, 1.6], [0.14, 1.7], [0.13, eave - F - 0.1]], x, F, 4.9, 6, false); else p.ink(C.crimson).box(x - 0.14, x + 0.14, F, eave, 4.76, 5.04, "ud"); }
      const h = 10.6 / 8; board(p, out, "dhaba", 0, eave + 0.42 + h / 2, z1 - 0.62, 10.6, C.crimson, 0.2); p.at(0, 0, 0, PI, () => p.ink(C.crimson, M.plank).face(-5.4, 5.4, eave + 0.3, eave + h + 0.6, -(z1 - 0.62)));
      p.shine(-3, F, 4.6, 9, 1.1, 2); p.shine(3, F, 4.6, 9, 1.05, 0); p.shine(0, 0, 10, 10, 0.9, 1);
      if (!near) return;
      p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [W + 0.8, eave - 0.1, z1], [-W - 0.8, eave - 0.1, z1], [-W - 0.8, F + 4.8, 0.4], [W + 0.8, F + 4.8, 0.4]); p.ink(C.mustard).box(-W - 0.86, W + 0.86, eave - 0.2, eave + 0.06, z1 - 0.08, z1 + 0.05, "b");
      // A clay stove as long as a bus: a fire under every pot.
      p.ink(seen("#e0c9a6"), M.plaster, { phase: 120 }).box(-6, -0.6, F, F + 1.02, 2.5, 4, "d"); p.ink(C.stone, M.block).box(-6.1, -0.5, F + 1.02, F + 1.12, 2.4, 4.1, "");
      for (const x of [-5, -3.3, -1.6]) { p.ink(INK_).face(x - 0.52, x + 0.52, F + 0.1, F + 0.74, 4.01); if (fine) fire(p, x, F + 0.1, 4.03, 0.8, 0.5, 4); else p.ink(C.orange, M.lamp, { phase: 8 }).face(x - 0.36, x + 0.36, F + 0.1, F + 0.42, 4.03); }
      degh(p, -5, F + 1.12, 3.2, 0.68, C.brass, C.hay); degh(p, -3.3, F + 1.12, 3.2, 0.6, C.steel, C.orange); p.ink(C.ink, M.iron).lathe([[0.3, 0], [0.66, 0.16], [0.82, 0.4], [0.86, 0.4], [0.7, 0.26], [0.02, 0.22]], -1.6, F + 1.12, 3.2, fine ? 11 : 6, true);
      // Tea at the other end, and the owner beside the money.
      p.ink(C.teal, M.plank).box(1.4, 5.4, F, F + 1.15, 3.1, 4.1, "d"); p.ink(C.cream).box(1.3, 5.5, F + 1.15, F + 1.26, 3, 4.2, "");
      p.ink(C.brass, M.iron).lathe([[0.28, 0], [0.4, 0.14], [0.42, 0.84], [0.24, 1.08], [0.1, 1.18], [0.1, 1.36], [0.02, 1.42]], 2, F + 1.26, 3.6, fine ? 9 : 5, true);
      // The road runs past here while the village is still drawn for a distance, so cooks and guests are always in.
      for (const [x, z, yaw, seed, sat] of [[-4.6, 8.6, 0.12, 3, 2], [-0.6, 9.4, -0.1, 7, 1], [3.6, 8.4, 0.2, 11, 1]] as const) {
        ropeBed(p, out, x, z, yaw, d, seed, sat); if (!fine) p.at(x, 0, z, yaw, () => { for (let i = 0; i < sat; i++) person(p, out, -0.3 + i * 0.9, 0.02, 0.3, i ? 0.25 : -0.2, seed * 7 + i, 1, i ? "kameez" : "elder"); });
      }
      ([[-4.2, F, 1.9, 0.1, 7, "worker"], [-1.9, F, 1.8, -0.1, 7, "kameez"], [4.4, F, 2.4, 0, 4, "sadri"], [-6.7, 0, 3.4, 0.3 - PI / 2, 7, "kameez"], [-3.4, 0, 6.7, 0.5, 6, "kameez"], [6.2, 0, 7.4, -2.4, 3, "office"], [7.6, 0, 9.6, -1.9, 2, "elder"]] as const).forEach(([x, y, z, yaw, pose, look], i) => person(p, out, x, y, z, yaw, 611 + 17 * i, pose, look));
      if (!fine) return;
      p.ink(C.mustard); for (let i = 0; i < 5; i++) { const x = 1.8 + i * 0.8; p.flat([[x - 0.3, F + 0.6], [x, F + 0.25], [x + 0.3, F + 0.6], [x, F + 0.95]], 4.13); }
      for (let i = 0; i < 6; i++) p.ink(i % 2 ? seen("#c9803f") : C.white, M.paint, { line: 1 }).lathe([[0.07, 0], [0.1, 0.2]], 3 + i * 0.3, F + 1.26, 3.9 - (i % 2) * 0.2, 6, true);
      p.ink(C.clay, M.plaster, { phase: 120 }).lathe([[0.95, 0], [1, 0.4], [0.8, 0.9], [0.58, 1.02], [0.54, 0.86]], -7.6, 0, 4.4, 10, true); p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[0.55, 0.86], [0.02, 0.88]], -7.6, 0, 4.4, 8, false); p.shine(-7.6, 0, 5.4, 6, 0.9, 2);
      board(p, out, "menu", 5.9, F + 2.4, 5.08, 1.5); for (const x of [-4.8, 0, 4.8]) lantern(p, x, eave - 1.05, 5.2, 1.15, C.glow, 0.5);
      strings(p, -W + 0.6, -1, eave + 0.32, 3.6, 6, [C.crimson, C.hay]);
      p.ink(BEAM).rod(-9.4, -0.6, 10.4, -9.4, 5.6, 10.4, 0.1); festoon(p, [-7.1, eave - 0.1, 5.96], [-9.4, 5.5, 10.4], 0.5, 7, d, [C.glow], 0.1); festoon(p, [-7.1, eave - 0.16, 5.98], [0, eave - 0.16, 5.98], 0.22, 9, d, [C.glow], 0.1); festoon(p, [0, eave - 0.16, 5.98], [7.1, eave - 0.16, 5.98], 0.22, 9, d, [C.glow], 0.1);
      p.ink(C.wood, M.plank).box(-3, -1.9, 0.5, 0.6, 8.3, 9.4, "").box(1.1, 2.2, 0.5, 0.6, 8.5, 9.6, ""); p.ink(BEAM); for (const x of [-2.45, 1.65]) p.box(x - 0.3, x + 0.3, -0.3, 0.5, 8.7, 9.1, "ud"); for (const [x, z] of [[-2.7, 8.6], [-2.2, 9.1], [1.4, 8.8], [1.9, 9.3]] as const) { p.ink(C.white); disc2(p, x, 0.6, z, 0.24, 0.05, 8); }
    });
  }

  /** One long room for forty children, so on fine days the class sits outside. */
  function school() {
    const X = 27, Z = 25, yaw = -1.15;
    p.at(X, g(X, Z), Z, yaw, () => {
      const W = 7, D = 2.8, F = 0.2, h = 4.1, tile = seen("#b8573c");
      p.ink(ROCK, M.block).box(-W - 0.4, W + 0.4, -1.4, F, -D - 0.4, D + 3, "d");
      p.at(0, F, 0, 0, () => {
        around(p, W, D, (w, q, i) => {
          if (!near) return void p.ink(LIME, M.panesPlaster, { phase: 9 }).quad(-w, 0, q, w, 0, q, w, h, q, -w, h, q, [0, 0.07, round(w), 0.07, round(w), 1, 0, 1]);
          p.ink(C.indigo, M.plaster, { phase: 110 }).face(-w, w, 0, 1.3, q); p.ink(LIME, M.plaster, { phase: 116 }).face(-w, w, 1.3, h, q); p.ink(C.mustard).box(-w, w, 1.24, 1.38, q, q + 0.05, "blr");
          if (i % 2) return window(0, 1.7, 1.3, 1.5, q, { wall: "lime", wood: C.indigo, trim: C.white, roof: "flat", seed: 1 }, 66, true);
          for (const x of [-5.6, -1.2, 1.2, 5.6]) window(x, 1.65, 1.3, 1.6, q, { wall: "lime", wood: C.indigo, trim: C.white, roof: "flat", seed: 1 }, x > 0 ? 101 : 31, !fine || i === 2);
          if (!i) for (const x of [-3.4, 3.4]) if (fine) doors(p, x, 0, 1.7, 3, q, C.indigo, C.mustard, 1, false); else p.ink(C.indigo, M.plank).face(x - 0.85, x + 0.85, 0, 3, q + 0.03);
        });
        pitched(p, W + 0.05, D + 0.05, h, 2.5, 0.75, tile, d, { stuff: M.roof, trim: C.white, gable: [LIME, M.plaster] });
        p.ink(tile, M.roof); sheet(p, [-W - 0.7, h - 0.95, D + 3.1], [W + 0.7, h - 0.95, D + 3.1], [W + 0.7, h - 0.05, D], [-W - 0.7, h - 0.05, D]);
        if (near) { p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [W + 0.7, h - 1.05, D + 3.1], [-W - 0.7, h - 1.05, D + 3.1], [-W - 0.7, h - 0.15, D], [W + 0.7, h - 0.15, D]); p.ink(C.white).box(-W - 0.74, W + 0.74, h - 1.12, h - 0.9, D + 3.02, D + 3.14, "b"); }
        for (let i = 0; i < 7; i++) { const x = -W + 0.3 + (i * (2 * W - 0.6)) / 6; if (fine) p.ink(C.white).lathe([[0.24, 0], [0.24, 0.3], [0.14, 0.42], [0.12, h - 1.5], [0.24, h - 1.2], [0.24, h - 1.05]], x, 0, D + 2.7, 7, true); else p.ink(C.white).box(x - 0.12, x + 0.12, 0, h - 1, D + 2.6, D + 2.8, "udb"); }
        board(p, out, "school", 0, h - 0.42, D + 2.95, 5.4, C.indigo, 0.14); p.shine(0, 0, D + 2, 8, 0.8, 1);
        if (fine) { lantern(p, -5, h - 2.1, D + 1.9, 1, C.glow, 0.5); lantern(p, 5, h - 2.1, D + 1.9, 1, C.glow, 0.5); p.ink(C.brass, M.iron).lathe([[0.3, 0], [0.24, 0.12], [0.16, 0.36], [0.02, 0.44]], -W - 0.5, h - 1.9, D + 2.9, 8, true).rod(-W - 0.5, h - 1.5, D + 2.9, -W - 0.5, h - 1.1, D + 2.9, 0.03); }
      });
      flag(p, -9.4, 5, 0, 9.5, C.green, near ? 1 : 0, C.white);
    });
    if (!near) return;
    // The lesson under the walnut: today's subject is the mountain behind the teacher.
    p.at(LESSON.x, g(LESSON.x, LESSON.z), LESSON.z, LESSON.yaw, () => {
      p.ink(CARVED, M.plank); for (const e of [-1, 1]) p.rod(e * 1.3, -0.4, 0.2, e * 1.05, 3.3, -0.1, 0.07).rod(e * 1.3, -0.4, -1, e * 1.05, 3.2, -0.16, 0.06);
      p.ink(seen("#2f4a43"), M.paint).box(-1.8, 1.8, 1.15, 3.1, -0.06, 0.04, ""); if (!fine) return;
      p.ink(C.white, M.paint, { line: 0 }); const chalk = (a: Pt[], t = 0.03) => { for (let i = 1; i < a.length; i++) { const [x, y] = a[i - 1]!, [u, v] = a[i]!, l = hypot(u - x, v - y) || 1, n = (-(v - y) / l) * t, m = ((u - x) / l) * t; p.quad(x - n, y - m, 0.05, u - n, v - m, 0.05, u + n, v + m, 0.05, x + n, y + m, 0.05); } };
      chalk([[-1.6, 1.5], [-0.9, 2.5], [-0.5, 1.95], [0.1, 2.8], [0.9, 1.5]]); chalk([[-0.1, 2.52], [0.06, 2.38], [0.2, 2.5], [0.3, 2.4]]); chalk([[1.02, 1.4], [1.02, 1.8], [1.3, 2.06], [1.58, 1.8], [1.58, 1.4], [1.02, 1.4]]); p.ink(C.mustard, M.paint, { line: 0 }); p.at(1.2, 2.62, 0.05, 0, () => p.flat(circle(0, 0, 0.19, 9), 0));
      for (let j = 0; j < 2; j++) { p.ink(CARVED, M.plank).box(-3.1, 3.1, 0.52, 0.64, 3 + j * 1.7, 3.5 + j * 1.7, ""); for (const x of [-2.6, 2.6]) p.box(x - 0.1, x + 0.1, -0.4, 0.52, 3.1 + j * 1.7, 3.4 + j * 1.7, "ud"); }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) if (i + j < 4) who(-2.4 + i * 1.6 + 0.1 * sin(i * 7), 0, 3.3 + j * 1.7, PI + 0.12 * sin(i * 5 + j), 1, (["child", "braid", "child", "child", "braid"] as const)[(i + j) % 5]!);
      who(-2.5, 0, 0.9, 0.5, 7, "sadri"); who(3.6, 0, 1.6, -0.9, 0, "child");
    });
  }

  /** Terraces that follow the hill: flooded rice, ripe barley and rows of greens, each held by a wall of field stone. */
  function fields() {
    const edge = (z: number, level: number) => { let a = 28, b = 80; for (let i = 0; i < 13; i++) { const m = (a + b) / 2; if (g(m, z) > level) a = m; else b = m; } return (a + b) / 2; };
    const levels = [-0.12, -0.8, -1.55, -2.5, -3.6, -4.9], step = near ? 5.4 : 13.5, from = -43, n = round(78 / step), at = levels.map((l) => Array.from({ length: n + 1 }, (_, i) => edge(from + i * step, l)));
    const sort = (i: number, k: number) => (floor((i + k * 2) / (near ? 4 : 2)) + k * 2 + 2) % 3, GOLD = seen("#d3a53c"), SPROUT = seen("#7d9a3e");
    for (let k = 0; k < levels.length - 1; k++) for (let i = 0; i < n; i++) {
      const z0 = from + i * step, z1 = z0 + step, [a, b, c, e] = [at[k]![i]!, at[k]![i + 1]!, at[k + 1]![i + 1]!, at[k + 1]![i]!], y = levels[k]! + 0.1, low = levels[k + 1]! - 0.5, kind = sort(i, k);
      const back = (t: number) => a - 0.3 + (e - a + 0.3) * t, front = (t: number) => b - 0.3 + (c - b + 0.3) * t;
      /** A strip along the hill between two shares of the field's width. */
      const strip = (t: number, u: number, h: number, v = h) => p.quad(back(t), y + h, z0, front(t), y + h, z1, front(u), y + v, z1, back(u), y + v, z0);
      if (!kind) {
        p.ink(WATER, M.water); strip(0, 1, -0.05);
        // Young rice, set out by hand in rows.
        if (fine && k < 2) { p.ink(seen("#93b848"), M.paint, { line: 1 }); for (let j = 0; j < 4; j++) for (let t = 0.1; t < 0.92; t += 1.4 / max(3, e - a)) { const q = (j + 0.5) / 4 + 0.03 * sin(t * 40 + i), x = back(t) + (front(t) - back(t)) * q; tuft(x, y - 0.1, z0 + step * q, 0.85 + 0.25 * sin(x * 7 + j)); } }
      } else if (kind === 1) {
        p.ink(near ? SOIL : GOLD, near ? M.earth : M.lawn); strip(0, 1, 0);
        // Barley with a lane for whoever cuts it. The ears on top are plants of the land, see `crops` in the layout.
        if (near) for (const [t, u] of fine && k < 3 ? [[0.05, 0.46], [0.55, 0.93]] : [[0.05, 0.93]]) {
          const h = fine ? 0.24 : 0.7; p.ink(GOLD, M.lawn); strip(t!, u!, h); p.ink(seen("#bd8a30"), M.lawn);
          p.quad(back(t!), y, z0, front(t!), y, z1, front(t!), y + h, z1, back(t!), y + h, z0).quad(front(u!), y, z1, back(u!), y, z0, back(u!), y + h, z0, front(u!), y + h, z1);
          if (sort(i + 1, k) !== 1 || i === n - 1) p.quad(front(t!), y, z1, front(u!), y, z1, front(u!), y + h, z1, front(t!), y + h, z1); if (sort(i - 1, k) !== 1 || !i) p.quad(back(u!), y, z0, back(t!), y, z0, back(t!), y + h, z0, back(u!), y + h, z0);
        }
      } else {
        p.ink(fine && k < 3 ? SOIL : SPROUT, fine && k < 3 ? M.earth : M.lawn); strip(0, 1, 0);
        // Greens in ridges that bend with the hill.
        if (fine && k < 3) { p.ink(k % 2 ? C.dark : SPROUT, M.leaf, { line: 1 }); const m = max(3, round((e - a) / 1.5)); for (let j = 0; j < m; j++) { const t = (j + 0.16) / m, u = (j + 0.8) / m, o = (t + u) / 2; strip(t, o, -0.02, 0.42); strip(o, u, 0.42, -0.02); } }
      }
      // The wall leans on its field and stands a hand above it.
      p.ink(ROCK, M.block).quad(c + 0.15, low, z1, e + 0.15, low, z0, e - 0.1, y + 0.16, z0, c - 0.1, y + 0.16, z1); p.ink(C.stone, M.block).quad(c - 0.1, y + 0.16, z1, e - 0.1, y + 0.16, z0, e - 0.55, y + 0.16, z0, c - 0.55, y + 0.16, z1); if (near) p.quad(e - 0.55, y - 0.1, z0, c - 0.55, y - 0.1, z1, c - 0.55, y + 0.16, z1, e - 0.55, y + 0.16, z0);
      // Where one crop ends and the next begins there is a bank to walk on.
      if (near && i && kind !== sort(i - 1, k)) { p.ink(SOIL, M.earth); p.quad(a - 0.3, y + 0.12, z0 + 0.4, e, y + 0.12, z0 + 0.4, e, y + 0.12, z0 - 0.4, a - 0.3, y + 0.12, z0 - 0.4); p.quad(a - 0.3, y - 0.12, z0 + 0.42, e, y - 0.12, z0 + 0.42, e, y + 0.12, z0 + 0.4, a - 0.3, y + 0.12, z0 + 0.4); }
    }
  }
  /** A young rice plant: blades that open from one foot. */
  function tuft(x: number, y: number, z: number, s: number) {
    p["room"](15, 10);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257 + x * 5, u = sin(a), v = cos(a), n = p.n, out = 0.34 * s * (1 - 0.4 * (k % 2));
      p.point(x + v * 0.07, y, z - u * 0.07, u * 0.5, 0.87, v * 0.5); p.point(x - v * 0.07, y, z + u * 0.07, u * 0.5, 0.87, v * 0.5); p.point(x + u * out, y + s * (0.72 + 0.26 * (k % 2)), z + v * out, u * 0.5, 0.87, v * 0.5);
      p["tri"](n, n + 1, n + 2); p["tri"](n, n + 2, n + 1);
    }
  }
  /** The green in front: cricket, fruit, a tractor, and goats that belong to somebody. */
  function green() {
    const on = (x: number, z: number, yaw: number, make: () => void) => p.at(x, g(x, z), z, yaw, make);
    for (const w of DYKES) dyke(w);
    on(-9.4, 36.6, -0.58, () => stall(p, out, 0, 0, 0, "fruit", "fruit", 8, d));
    on(10.6, 41, 2.45, () => { tractor(p, 0, 0, 0, 0, d, seen("#3a6ea0")); trolley(); });
    // Hay on poles, as high as the house.
    for (const [x, z, k] of [[35.4, -15.4, 1], [37, -19.4, 0.8], [24.4, -29.6, 0.9]] as const) on(x, z, 0, () => { p.ink(C.hay, M.lawn).lathe([[1.7 * k, -0.4], [2 * k, 1.4 * k], [1.6 * k, 2.8 * k], [0.7 * k, 4 * k], [0.05, 4.7 * k]], 0, 0, 0, fine ? 11 : 6, true); p.ink(BEAM).rod(0, 4.4 * k, 0, 0, 5.4 * k, 0, 0.07); });
    if (!fine) return;
    const [a, b, c] = [seen("#8a5a36"), seen("#efe3cc"), seen("#4a403f")];
    for (const [x, z, yaw, fore, rear, k, eat] of [[-17.4, 33, 0.7, a, b, 1, true], [-14.8, 34.8, 2.2, c, a, 1, false], [-19.6, 30.6, -0.4, b, b, 0.95, true], [-16.2, 30.4, 1.6, b, c, 0.62, false]] as const) on(x, z, yaw, () => goat(p, 0, 0, 0, 0, d, fore, rear, k, eat));
    on(29.2, -15.4, 1.9, () => { cattle(p, 0, 0, 0, 0, d, "buffalo", seen("#474046"), true); p.ink(C.stone, M.block).box(-1.4, 1.4, -0.4, 0.7, 3.7, 4.9, "d"); p.ink(C.hay, M.lawn).box(-1.2, 1.2, 0.6, 0.95, 3.85, 4.75, "d"); });
    for (const [x, z, yaw, paint, cock, eat] of [[-14.4, -6.4, 0.5, C.rust, false, true], [-13.2, -7, 2.4, C.white, false, false], [-15.2, -7.8, -1, C.orange, true, false]] as const) on(x, z, yaw, () => hen(p, 0, 0, 0, 0, d, paint, cock, eat));
    // Three sticks, a worn strip and an argument about the last ball.
    track([[-6.6, 30.4, 1.2], [-15.6, 25.6, 1.2]], DUST, M.earth, 0.06); on(-5.7, 30.9, -1.08, () => { p.ink(C.cream, M.plank); for (const x of [-0.22, 0, 0.22]) p.rod(x, -0.2, 0, x, 1.3, 0, 0.045); });
    on(-6.8, 30.3, -1.08, () => { p.ink(C.pale, M.plank); p.at(0.55, 0, 0.35, 0.3, () => cut(p, [[-0.1, 0.1], [0.1, 0.1], [0.1, 1], [0.04, 1.1], [0.04, 1.5], [-0.04, 1.5], [-0.04, 1.1], [-0.1, 1]], -0.05, 0.05)); });
  }
  /** A farm cart full of apples behind the tractor. */
  function trolley() {
    p.ink(C.crimson, M.plank).box(-1.35, 1.35, 1, 1.16, -6.6, -2.9, "").box(-1.4, 1.4, 1.16, 1.9, -2.95, -2.85, "d").box(-1.4, 1.4, 1.16, 1.9, -6.65, -6.55, "d").box(-1.42, -1.32, 1.16, 1.9, -6.6, -2.9, "dfb").box(1.32, 1.42, 1.16, 1.9, -6.6, -2.9, "dfb");
    p.ink(INK_, M.iron).rod(0, 0.8, -1.6, 0, 1, -3, 0.07); for (const e of [-1, 1]) p.at(e * 1.5, 0.62, -5, (e * PI) / 2, () => { p.ink(INK_).plate(circle(0, 0, 0.62, fine ? 12 : 7), -0.14, 0.14, fine); p.ink(C.mustard).plate(circle(0, 0, 0.36, fine ? 9 : 6), 0.1, 0.17); });
    p.ink(C.hay, M.lawn); flesh(p, [[-7, 2.5, 0.7, 0.4], [-6.8, 2.5, 1.6, 1.05], [-5.8, 2.6, 1.95, 1.36], [-4.4, 2.62, 1.98, 1.4], [-3.2, 2.52, 1.7, 1.1], [-2.8, 2.5, 0.8, 0.5]], fine ? 12 : 7); p.ink(C.crimson, M.paint, { line: 1 }); if (fine) for (const q of [-5.8, -4.2]) for (let i = 0; i < 8; i++) { const a = -1.7 + i * 0.425, b = a + 0.425; p.rod(sin(a) * 2, 2.6 + cos(a) * 1.42, q, sin(b) * 2, 2.6 + cos(b) * 1.42, q, 0.03); }
  }
  /** Everybody else. */
  function life() {
    const { x, z } = TREE, y = g(x, z);
    // The elders have sat here since morning.
    for (const [a, pose, look] of [[-0.5, 1, "elder"], [-0.24, 1, "elder"], [0.06, 1, "sadri"], [0.62, 1, "elder"], [-1.7, 1, "elder"], [-1.98, 1, "sadri"]] as const) who(x + sin(a) * 5.15, y + 0.27, z + cos(a) * 5.15, a + 0.16 * sin(a * 9), pose, look);
    const folk: Folk[] = [
      [0.4, 13.6, 2.9, 2, "elder"], [-3.4, 13.8, 2.4, 4, "kameez"], [9.6, 13, -2.2, 2, "office"], [10.6, 11.7, -1.6, 2, "youth"], [-9.4, 4.2, 1.4, 8, "child"], [-7.7, 5.4, 0.7, 0, "child"], [14.4, 6.4, 1.5, 5, "elder"], [-13.2, 1.2, -2.1, 0, "dupatta"],
      [-3.2, -10.4, 0.2, 6, "dupatta"], [-5.4, -20.6, 0.4, 2, "braid"], [-4.6, -19.6, -2.4, 2, "dupatta"], [8, -27.4, -0.1, 6, "kameez"], [-6.9, 30.2, -1.08, 7, "youth"], [-15, 25.8, 2.06, 8, "child"], [-4.4, 31.6, -1.1, 7, "child"], [-11, 31.8, 2.6, 0, "child"],
      [8.2, 38.4, 0.8, 2, "worker"], [9, 37.2, -0.4, 2, "kameez"], [32.6, -13.4, 0.9, 7, "worker"], [24.6, -12.2, -1.8, 7, "dupatta"], [21.8, 14.6, -0.7, 5, "sadri"],
    ];
    for (const [u, v, yaw, pose, look] of folk) who(u, g(u, v) + 0.07, v, yaw, pose, look);
    for (const [u, v, yaw, look] of [[45, 6, 1.2, "kameez"], [47, 8.4, 2, "dupatta"], [52.4, -13, 0.6, "worker"]] as const) who(u, max(g(u, v), -0.8) - 0.12, v, yaw, 7, look);
    // Bulbs from the tree to every roof that has a wire.
    const [a, b, c] = [HOMES.headman, HOMES.shop, HOMES.corn];
    for (const [u, h, v] of [[a.x + 4.6, g(a.x, a.z) + 7.4, a.z + 5], [b.x + 4.6, g(b.x, b.z) + 7, b.z - 1], [18.4, g(18, 2) + 5.3, 0.6], [c.x - 4, g(c.x, c.z) + 7.4, c.z + 4.6]] as const) festoon(p, [x, y + 9, z], [u, h, v], 1.5, 8, d);
    p.shine(x, y, z + 9, 13, 0.75, 1); p.shine(x - 8, y, z - 4, 10, 0.6, 0); p.shine(x + 9, y, z - 4, 10, 0.6, 0);
  }
};
