import { C, M, PI, box, ceil, cos, follow, hole, hood, hypot, max, min, paved, person, postLamp, reveal, rnd, round, seen, sin, steps, wall, type Extras, type Level, type Press, type Pt, type V3 } from "../places/kit";
import { FOAM, LIT, VEIL, WATER, balustrade, bush, drape, fall, fountain, lounger, pool } from "./kit";
import { BRICK, DARK, GOLD, HONEY, INDIGO, IVORY, MARBLE, RED, ROSE, UP, WARM, bow, column, mix, palaceLamp, parapet, petal } from "./palaceKit";

/** The garden of Genesis Palace: water runs from the hall down a stair and a canal into a pool that ends in the sky. */
export const HEDGE = seen("#4c7a34"), CLIPPED = seen("#3c6a34"), LAWN = seen("#7f9a3c"), PATH = seen("#e2b98c"), DECK = seen("#edd3a4");
/** Middle of the landing pad, and of the round garden on the other side. */
export const HELI: Pt = [-62, -36], MOON: Pt = [62, -36];
const EDGE = -64, DEEP = -14;

export function garden(p: Press, d: Level, out: Extras) {
  const near = d > 0, fine = d > 1;
  ground();
  cascade();
  canal();
  for (const e of [-1, 1]) { parterre(e * 21.6, -36.5, 7, 9.4, e > 0 ? 1 : 2); parterre(e * 37.4, -36.5, 7, 9.4, e > 0 ? 3 : 4); deck(e); bastion(e); }
  infinity();
  rampart();
  helipad();
  moon();
  if (fine) people();

  function ground() {
    p.ink(LAWN, M.lawn, { phase: 1 }); for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[13, 46, -63.6, -20], [46, 79.6, -63.6, -20], [65, 79.6, -20, 0], [65, 79.6, 0, 24]] as const) p.slab(e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, z0, z1, 0.03);
    p.ink(PATH, M.paving);
    p.slab(-13, 13, -52.4, -20, 0.05);
    for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[13, 79, -26, -20.2], [13, 79, -51.4, -47], [45.4, 48.4, -47, -26], [69, 75, -20.2, 24]] as const) p.slab(e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, z0, z1, 0.05);
    if (!near) return;
    // Hedges that lead the eye along the walks.
    for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[67.4, 68.4, -18, 22], [75.8, 78.4, -18, 22], [77.6, 78.8, -46, -27]] as const) { p.ink(HEDGE, M.leaf); p.at(e * ((x0 + x1) / 2), 0, (z0 + z1) / 2, PI / 2, () => p.box((z0 - z1) / 2, (z1 - z0) / 2, 0, 1.15, (x0 - x1) / 2, (x1 - x0) / 2, "d")); }
  }

  /** Seven sheets of water between two broad stairs. */
  function cascade() {
    p.at(0, 0, -20, PI, () => {
      const n = 7, run = 1.34, w = 4.4;
      for (let i = 0; i < n; i++) {
        const y1 = UP - 0.1 - (i * (UP - 0.35)) / n, y0 = UP - 0.1 - ((i + 1) * (UP - 0.35)) / n, z = i * run;
        p.ink(WATER, M.water, { line: 1 }).slab(-w, w, z, z + run, y0 + 0.02);
        p.ink(VEIL, M.cloth, { glow: 0.55, line: 1 }).quad(-w, y0, z + 0.12, w, y0, z + 0.12, w, y1, z, -w, y1, z, [0, 0, 26, 0, 26, 1, 0, 1]);
        if (!near) continue;
        p.ink(LIT, M.lamp, { phase: 8, line: 0 }).face(-w, w, y0 + 0.03, y0 + 0.1, z + 0.16);
        if (fine) { p.ink(FOAM, M.paint, { glow: 0.4, line: 0 }); for (let k = 0; k < 9; k++) { const x = -w + ((k + 0.5 + 0.3 * sin(k * 5 + i * 3)) * 2 * w) / 9, t = 0.06 + 0.05 * sin(k * 3 + i) ** 2; p.quad(x - t, y0 + 0.06, z + 0.17, x + t, y0 + 0.06, z + 0.17, x + t * 0.5, y1, z + 0.05, x - t * 0.5, y1, z + 0.05); p.slab(x - 0.3, x + 0.3, z + 0.2, z + 0.5 + 0.2 * sin(k), y0 + 0.05); } }
      }
      // Walls with a lamp on every second step, then the stairs.
      for (const e of [-1, 1]) {
        p.ink(MARBLE, M.block, { glow: 0.3 }); const x0 = e > 0 ? w : -w - 1, x1 = x0 + 1;
        for (let i = 0; i < n; i += 1) { const y = UP + 0.35 - (i * (UP - 0.35)) / n; p.box(x0, x1, 0, y, i * run, (i + 1) * run, i ? "db" : "db"); }
        if (near) for (let i = 1; i < n; i += 2) { const y = UP + 0.35 - (i * (UP - 0.35)) / n, x = (x0 + x1) / 2; p.ink(GOLD).lathe([[0.3, 0], [0.14, 0.2], [0.36, 0.5]], x, y, (i + 0.5) * run, fine ? 7 : 4, true); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.32, 0.5], [0.36, 0.8], [0.02, 1.15]], x, y, (i + 0.5) * run, fine ? 7 : 4, true); p.shine(x, 0, (i + 0.5) * run, 8, 0.9, 3); }
        steps(p, e > 0 ? 5.4 : -13, e > 0 ? 13 : -5.4, 0, 0, UP, MARBLE, M.block, 0.68);
        p.ink(RED, M.block, { glow: 0.3 }).box(e > 0 ? 13 : -14, e > 0 ? 14 : -13, 0, UP, 0, 1.6, "db");
        if (near) balustrade(p, [e * 13.5, UP - 0.1, 1.2], [e * 13.5, 0, 9.6], d, { kind: "screen", paint: MARBLE, top: "lamp", open: "a" });
      }
      // The basin on the terrace that feeds it.
      pool(p, -4.4, 4.4, -5.4, -0.3, UP, d, { rim: MARBLE, tile: INDIGO, lip: 0.3, drop: 0.12, over: "f" });
    });
    // The podium wall: arched niches with ferns and warm light in them.
    p.at(0, 0, -20, PI, () => {
      for (const e of [-1, 1]) {
        const n = 7, x0 = 14.4, pitch = (64 - x0) / n;
        for (let i = 0; i < n; i++) {
          const x = e * (x0 + (i + 0.5) * pitch), g = hole("round", x, 4.4, 0, 1.4, 1.5, fine ? 3 : 1);
          if (!near) { p.ink(BRICK, M.paint, { hollow: 0.3, glow: 0.8 }).face(x - 2, x + 2, 0, 2.7, 0.04); continue; }
          p.ink(MARBLE, M.paint, { glow: 0.3 }); hood(p, g, 0.34, 0, 0.2, 1.4, fine);
          p.ink(BRICK, M.brick, { hollow: 0.25, glow: 0.9 }).flat([[x - 2.2, 0], [x + 2.2, 0], ...[...g.head].reverse()], 0.03);
          if (i % 2) bush(p, x, 0, 0.8, 2.2, C.leaf, d); else { p.ink(IVORY); p.lathe([[0.5, 0], [0.3, 0.3], [0.7, 0.9], [0.8, 1.3], [0.6, 1.3]], x, 0, 0.7, fine ? 8 : 5, true); p.ink(C.dark, M.leaf); p.lathe([[0.3, 1.3], [1, 1.8], [0.6, 2.5], [0.02, 2.8]], x, 0, 0.7, fine ? 7 : 4, false); }
          p.shine(x, 0, 1.4, 5.5, 0.9, 0);
        }
      }
    });
  }

  /** A straight water with jets, lamps on both sides, and stars laid in the paving. */
  function canal() {
    const y = pool(p, -3.6, 3.6, -46.6, -31, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.42, drop: 0.12 });
    if (!near) return;
    p.ink(FOAM, M.paint, { glow: 0.5, line: 0 });
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -32.6 - i * 2.1, at = (t: number): V3 => [e * (3.3 - 2.9 * t), y + 6.8 * t * (1 - t), z]; for (let k = 0; k < (fine ? 5 : 3); k++) { const m = fine ? 5 : 3; p.rod(...at(k / m), ...at((k + 1) / m), 0.04); } }
    for (const e of [-1, 1]) for (const z of [-31, -38.8, -46.6]) palaceLamp(p, e * 6.2, z, 0.05, d);
    if (fine) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) for (const [paint, r, h] of [[MARBLE, 1.5, 0.07], [ROSE, 0.95, 0.09], [HONEY, 0.42, 0.11]] as const) { p.ink(paint, M.paving); star(e * 9.4, -34.8 - i * 4.4 + (i > 1 ? 0 : 0), r, h); }
  }
  function star(x: number, z: number, r: number, y: number) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = a + PI / 8, c = a - PI / 8; p.quad(x, y, z, x + sin(c) * r * 0.62, y, z + cos(c) * r * 0.62, x + sin(a) * r, y, z + cos(a) * r, x + sin(b) * r * 0.62, y, z + cos(b) * r * 0.62); } }

  /** Clipped hedges in a pattern of circles, with flowers between them. */
  function parterre(x: number, z: number, hw: number, hd: number, seed: number) {
    const sets = [[C.crimson, C.mustard], [C.rose, MARBLE], [C.orange, C.crimson], [C.mustard, C.rose]] as const, [one, two] = sets[seed - 1]!;
    p.at(x, 0.05, z, 0, () => {
      p.ink(one, M.bloom, { phase: seed * 9 }).slab(-hw + 0.6, hw - 0.6, -hd + 0.6, hd - 0.6, 0.12);
      if (!near) { p.ink(CLIPPED, M.leaf); for (const e of [-1, 1]) p.box(-hw, hw, 0, 0.8, e * hd - 0.4, e * hd + 0.4, "dlr").box(e * hw - 0.4, e * hw + 0.4, 0, 0.8, -hd, hd, "dfb"); p.slab(-3, 3, -3, 3, 0.4); return; }
      const h = 0.75, t = 0.34, m = fine ? 14 : 8, run = (line: Pt[]) => { p.ink(CLIPPED, M.leaf); follow(p, line, (l) => p.box(-l / 2 - 0.06, l / 2 + 0.06, 0, h, -t, t, "dlr")); };
      run([[-hw, hd], [hw, hd]]); run([[hw, hd], [hw, -hd]]); run([[hw, -hd], [-hw, -hd]]); run([[-hw, -hd], [-hw, hd]]);
      const ring = (cx: number, cz: number, r: number, from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + sin(a) * r, cz + cos(a) * r]; });
      run(ring(0, 0, 3.4, 0, 2 * PI, m));
      p.ink(two, M.bloom, { phase: seed * 5 }); paved(p, ring(0, 0, 3.1, 0, 2 * PI * (1 - 1 / m), m - 1), 0.2);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const from = a > 0 ? (b > 0 ? PI : 1.5 * PI) : b > 0 ? PI / 2 : 0;
        run(ring(a * hw, b * hd, 4.2, from, from + PI / 2, fine ? 5 : 3));
        p.ink(two, M.bloom, { phase: seed * 7 }); paved(p, [[a * hw, b * hd], ...ring(a * hw, b * hd, 3.9, from, from + PI / 2, 4)], 0.22);
        run([[a * 2.5, b * 2.6], [a * (hw - 2.9), b * (hd - 3)]]);
      }
      // A cone of yew on a ball, clipped with a string.
      p.ink(CLIPPED, M.leaf).lathe([[1.1, 0.2], [1.5, 0.9], [1.1, 1.7], [0.5, 1.9], [1.1, 2.2], [0.7, 3.4], [0.03, 5]], 0, 0, 0, fine ? 9 : 5, true);
      if (fine) for (const a of [-1, 1]) for (const b of [-1, 1]) { p.ink(CLIPPED, M.leaf).lathe([[0.1, 0.6], [0.66, 0.9], [0.8, 1.4], [0.6, 1.95], [0.05, 2.2]], a * hw, 0, b * hd, 7, true); }
    });
  }

  /** The pool has no far edge: its water runs over the wall and falls towards the city. */
  function infinity() {
    const y = pool(p, -26, 26, EDGE - 0.35, -53, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.42, drop: 0.12, over: "b", steps: "f", edge: 1 });
    p.at(0, 0, EDGE - 0.35, PI, () => { p.ink(LIT, M.lamp, { phase: 8, line: 1 }).face(-26, 26, y - 0.14, y, 0.01); });
    if (!near) return;
    // Lotus flowers of white stone stand in the water with a light in each.
    for (const x of [-17, 0, 17]) p.at(x, y, -57.6, 0, () => {
      for (const [turn, path, w] of [[0, [[0.5, 0], [1.2, -0.1], [1.9, 0.1], [2.3, 0.7]], 0.75], [0.5, [[0.45, 0.1], [1.1, 0.1], [1.4, 0.7], [1.5, 1.4]], 0.66]] as const) for (let i = 0; i < (fine ? 8 : 5); i++) p.at(0, 0, 0, ((i + turn) / (fine ? 8 : 5)) * 2 * PI, () => petal(p, path as unknown as [Pt, Pt, Pt, Pt], w, 0, { low: MARBLE, high: ROSE, rim: MARBLE, into: MARBLE, cup: 0.3, glow: [0.9, 0.5] }));
      p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.4, 0.1], [0.5, 0.7], [0.02, 1.3]], 0, 0, 0, 6, true);
      p.shine(0, 0, 0, 9, 1.1, 1);
    });
  }
  /** Sun terraces beside the pool, and a pavilion under a bow roof on each. */
  function deck(e: number) {
    p.ink(DECK, M.plank).slab(e > 0 ? 27 : -47, e > 0 ? 47 : -27, EDGE + 0.4, -51.4, 0.07); p.ink(PATH, M.paving).slab(e > 0 ? 47 : -79, e > 0 ? 79 : -47, EDGE + 0.4, -51.4, 0.07);
    p.at(e * 55.5, 0.07, -57.4, 0, () => {
      p.ink(MARBLE, M.block, { glow: 0.3 }).box(-6, 6, 0, 0.6, -4.8, 4.8, "d"); if (near) p.box(-3, 3, 0, 0.3, 4.8, 5.5, "db");
      if (!near) { p.ink(DARK, M.glass, { phase: 101 }).face(-4.6, 4.6, 0.6, 4.6, 0); p.at(0, 0, 0, PI, () => p.face(-4.6, 4.6, 0.6, 4.6, 0)); p.ink(MARBLE, M.paint, { glow: 0.6 }); for (const x of [-4.8, 4.8]) for (const z of [-3.6, 3.6]) p.box(x - 0.35, x + 0.35, 0.6, 5.6, z - 0.35, z + 0.35, "ud"); }
      else { for (const x of [-4.9, -1.7, 1.7, 4.9]) for (const z of [-3.8, 3.8]) column(p, x, 0.6, z, 5, 0.3, d, MARBLE, 0.6); for (const x of [-4.9, 4.9]) column(p, x, 0.6, 0, 5, 0.3, d, MARBLE, 0.6); p.ink(MARBLE, M.paint, { glow: 0.7 }).box(-5.3, 5.3, 5.5, 6, -4.2, 4.2, "u"); p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.1, 3.7], [0.6, 4.2], [0.5, 4.8], [0.05, 5.4]], 0, 0, 0, fine ? 8 : 5, true); p.shine(0, 0, 0, 9, 1.2, 1); }
      bow(p, 5.3, 4.2, 5.95, 3.6, d, { over: 1.4, finials: 3, glow: 0.05 });
      if (fine) { p.ink(C.wood, M.plank).box(-3.4, 3.4, 0.6, 1.05, -2.2, 0.2, "d"); p.ink(C.cream, M.cloth).box(-3.3, 3.3, 1.05, 1.4, -2.1, 0.1, "d"); for (const [x, c] of [[-2.6, C.crimson], [-1.2, C.mustard], [1.4, C.teal], [2.7, C.crimson]] as const) p.ink(c, M.cloth).box(x - 0.6, x + 0.6, 1.4, 2.1, -2.1, -1.6, "d"); for (const x of [-4.9, 4.9]) for (const z of [-3.8, 3.8]) p.ink(C.cream, M.cloth, { glow: 0.3 }).lathe([[0.5, 0.65], [0.34, 2.4], [0.2, 3], [0.46, 5.4]], x * 0.93, 0, z * 0.93, 6, true); }
    });
    if (near) for (let i = 0; i < 4; i++) { const x = e * (30 + i * 4.6); lounger(p, d, x - 0.8, 0.07, -58.4, PI, C.cream, C.wood, ROSE); lounger(p, d, x + 0.8, 0.07, -58.4, PI, C.cream, C.wood, ROSE); }
    if (near) for (const [x0, x1] of [[27.2, 47], [47, 66]] as const) p.at(0, 0.07, EDGE + 0.5, PI, () => parapet(p, e > 0 ? -x1 : x0, e > 0 ? -x0 : x1, 0, 0, d, MARBLE, 0.4)); else p.ink(MARBLE, M.paint, { glow: 0.4 }).at(0, 0, EDGE + 0.4, PI, () => p.face(e > 0 ? -66 : 27, e > 0 ? -27 : 66, 0, 1.3, 0));
  }
  /** A round bastion at each corner of the hill, with a belvedere on it. */
  function bastion(e: number) {
    p.at(e * 72.6, 0, -56.8, 0, () => {
      const n = fine ? 16 : near ? 12 : 8;
      p.ink(RED, M.block, { glow: 0.5 }).lathe([[9.4, DEEP - 4], [8.6, DEEP + 3], [7.6, -6]], 0, 0, 0, n, false); p.ink(RED, M.block, { glow: 0.25 }).lathe([[7.6, -6], [7.2, -0.9]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.block, { glow: 0.3 }).lathe([[7.2, -0.9], [7.8, -0.5], [7.8, 0.12], [0.02, 0.13]], 0, 0, 0, n, false);
      if (near) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; if (cos(a) > 0.3 && sin(a) * e < 0) continue; p.at(0, 0.12, 0, a, () => parapet(p, -2.9, 2.9, 0, 6.9, d, MARBLE, 0.4)); }
      if (near) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; column(p, sin(a) * 4, 0.12, cos(a) * 4, 5.2, 0.28, d, MARBLE, 0.6); } else { p.ink(DARK, M.glass, { phase: 136 }).lathe([[3, 0.1], [3, 4.8]], 0, 0, 0, 4, false, PI / 4); p.ink(MARBLE, M.paint, { glow: 0.6 }); for (const x of [-3, 3]) for (const z of [-3, 3]) p.box(x - 0.3, x + 0.3, 0.1, 5.4, z - 0.3, z + 0.3, "ud"); }
      p.ink(MARBLE, M.paint, { glow: 0.6 }).lathe([[3.6, 5.2], [4.4, 5.3], [4.4, 5.8]], 0, 0, 0, 8, false, PI / 8);
      bow(p, 3.6, 3.6, 5.8, 3.6, d, { over: 1.5, droop: 1, finials: 1, glow: 0.05 });
      if (near) { p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.1, 3.4], [0.5, 3.9], [0.4, 4.5], [0.05, 5.1]], 0, 0, 0, 6, true); p.shine(0, 0, 0, 9, 1.1, 1); }
    });
  }

  /** The great wall that holds the garden up: arches with light in them, and the fall in the middle. */
  function rampart() {
    const n = 6, x0 = 13, x1 = 65.6, pitch = (x1 - x0) / n, foot = DEEP + 2.2;
    p.at(0, 0, EDGE, PI, () => {
      for (const e of [-1, 1]) {
        const holes = Array.from({ length: n }, (_, i) => hole("round", e * (x0 + (e > 0 ? i + 0.5 : n - i - 0.5) * pitch), 6, foot, -6.2, 3, fine ? 4 : 1)), [a, b] = e > 0 ? [x0, x1] : [-x1, -x0];
        if (near) {
          p.ink(RED, M.block, { glow: 0.34 }); wall(p, a, b, DEEP - 6, -0.9, holes, 0);
          for (const g of holes) { reveal(p.ink(RED, M.block, { hollow: 0.12, glow: 0.7 }), g, -1.7, 0); p.ink(BRICK, M.brick, { hollow: 0.1, glow: 1 }).face(g.x - 3, g.x + 3, foot, -3, -1.7); hood(p.ink(MARBLE, M.block, { glow: 0.4 }), g, 0.5, 0, 0.22, 0, fine); }
          holes.forEach((g, i) => { if (i % 2) drape(p, g.x, -3.4, -0.7, 5, 6, C.leaf, i * 7 + 3); else { p.ink(IVORY, M.paint, { glow: 0.5 }).lathe([[1, 0], [0.6, 0.6], [1.5, 1.6], [1.6, 2.2], [1.3, 2.2]], g.x, foot, -0.6, fine ? 9 : 5, true); bush(p, g.x, foot + 2, -0.6, 3, C.dark, d); } });
        } else { p.ink(RED, M.block, { glow: 0.34 }).face(a, b, DEEP - 6, -0.9, 0); p.ink(BRICK, M.paint, { hollow: 0.34, glow: 1 }); for (const g of holes) p.quad(g.x - 3, foot, 0.06, g.x + 3, foot, 0.06, g.x + 3, -5.4, 0.06, g.x - 3, -5.4, 0.06).quad(g.x - 3, -5.4, 0.06, g.x + 3, -5.4, 0.06, g.x + 1.4, -3.3, 0.06, g.x - 1.4, -3.3, 0.06); }
        // Buttresses carry the terrace.
        p.ink(RED, M.block, { glow: 0.4 }); for (let i = 0; i <= n; i++) { const x = e * (x0 + i * pitch); if (near) p.box(x - 0.8, x + 0.8, DEEP - 6, -2.2, 0, 1.2, "bdu").quad(x - 0.8, -2.2, 1.2, x + 0.8, -2.2, 1.2, x + 0.8, -1, 0, x - 0.8, -1, 0); else p.face(x - 0.8, x + 0.8, DEEP - 6, -1.4, 0.7); }
        p.ink(MARBLE, M.block, { glow: 0.3 }).box(a, b, -0.9, -0.34, 0, 0.5, "bdlr"); p.box(a, b, -0.34, 0.1, 0, 0.9, near ? "blr" : "bdlr");
      }
      // The fall drops past a dark hollow into a basin.
      p.ink(BRICK, M.block, { hollow: 0.3, glow: 0.3 }).face(-13, 13, DEEP - 6, -0.2, -0.3);
      p.ink(MARBLE, M.block, { glow: 0.4 }); for (const e of [-1, 1]) p.box(e > 0 ? 11.4 : -13, e > 0 ? 13 : -11.4, DEEP - 6, 0.12, -0.3, 1.4, "bd");
      fall(p, -11.2, 11.2, DEEP + 0.6, 0.34, 0.35, d, 0.85);
      p.ink(MARBLE, M.block, { glow: 0.3 }).box(-15, 15, DEEP - 6, DEEP + 0.9, 0.4, 9, "db"); p.ink(WATER, M.water, { line: 1 }).slab(-14, 14, 0.5, 8, DEEP + 0.94);
      if (near) { p.ink(FOAM, M.paint, { glow: 0.6, line: 0 }); for (let i = 0; i < (fine ? 22 : 9); i++) { const m = fine ? 22 : 9, x = -11 + (i * 22) / (m - 1); p.lathe([[0.9 + 0.4 * sin(i * 3), 0], [0.6, 0.5 + 0.3 * sin(i * 5)], [0.02, 0.8]], x, DEEP + 0.94, 1.4 + 0.5 * sin(i * 2.3), 6, false); } }
    });
    // The wall turns the corner and dies away along the sides of the hill.
    for (const e of [-1, 1]) p.at(e * 79.7, 0, -20, e * (PI / 2), () => { p.ink(RED, M.block, { glow: 0.2 }); const a = e > 0 ? -44 : -32, b = e > 0 ? 32 : 44; p.face(a, b, DEEP - 4, -0.9, 0); p.ink(MARBLE, M.block, { glow: 0.2 }).box(a, b, -0.9, 0.1, 0, 0.6, near ? "blr" : "bdlr"); if (near) parapet(p, a, b, 0.1, 0.2, d, MARBLE, 0.2); else p.ink(MARBLE, M.paint).face(a, b, 0.1, 1.3, 0.2); });
  }

  /** The landing pad: a round stone floor with a ring of lamps. */
  function helipad() {
    const [x, z] = HELI;
    p.at(x, 0, z, 0, () => {
      const n = fine ? 28 : near ? 18 : 10, ring = (r0: number, r1: number, y: number) => p.lathe([[r1, y], [r0, y + 0.001]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.block, { glow: 0.2 }).lathe([[8.4, 0], [8.4, 0.3], [0.02, 0.301]], 0, 0, 0, n, false);
      p.ink(seen("#5b5a66"), M.road, { phase: 255 }); ring(0.02, 7.7, 0.32);
      if (!near) { p.ink(MARBLE).slab(-2, 2, -2.6, 2.6, 0.36); return; }
      p.ink(MARBLE, M.paint, { glow: 0.3 }); ring(6, 6.6, 0.34);
      for (const e of [-1, 1]) p.slab(e * 1.7 - 0.45, e * 1.7 + 0.45, -2.7, 2.7, 0.34); p.slab(-1.3, 1.3, -0.45, 0.45, 0.34);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.ink(C.ink).lathe([[0.2, 0.3], [0.2, 0.42]], sin(a) * 8, 0, cos(a) * 8, 5, false); p.ink(i % 3 ? LIT : C.amber, M.lamp, { phase: 8 }).lathe([[0.17, 0.42], [0.14, 0.62], [0.02, 0.68]], sin(a) * 8, 0, cos(a) * 8, 5, false); if (i % 2) p.shine(sin(a) * 8, 0, cos(a) * 8, 4.5, 0.8, 3); }
      // A wind sock by the path.
      p.ink(MARBLE, M.iron).lathe([[0.16, 0], [0.08, 5.4], [0.02, 5.5]], 10.6, 0, -8.6, 6, true); p.ink(C.orange, M.cloth, { phase: 1 }).at(10.6, 5.1, -8.6, 0.6, () => { p.rod(0, 0, 0, 1.9, -0.3, 0, 0.26); });
    });
    p.ink(PATH, M.paving).slab(x + 8.2, x + 14, z - 1.6, z + 1.6, 0.06);
    if (near) for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; if (hypot(sin(a) - 1, cos(a)) < 0.4) continue; p.ink(HEDGE, M.leaf).at(x, 0, z, a, () => p.box(-1.95, 1.95, 0, 0.9, 11.6, 12.5, "dlr")); }
  }
  /** A round garden for quiet evenings: water, white roses and a ring of clipped yew. */
  function moon() {
    const [x, z] = MOON, n = fine ? 24 : near ? 14 : 8;
    p.at(x, 0, z, 0, () => {
      p.ink(PATH, M.paving).lathe([[10, 0.06], [4, 0.061]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.bloom, { phase: 3 }).lathe([[12.6, 0.1], [10.4, 0.101]], 0, 0, 0, n, false);
    });
    fountain(p, x, z, 0.06, 4.6, d, { stone: MARBLE, tile: INDIGO, tiers: 2, jets: 10, bud: ROSE });
    if (!near) return;
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; if (cos(a + PI / 2) > 0.94) continue; p.at(x, 0, z, a, () => { p.ink(CLIPPED, M.leaf).box(-2.6, 2.6, 0, 1, 12.8, 13.8, "dlr"); if (i % 2) p.lathe([[0.7, 1], [1, 1.6], [0.8, 2.3], [0.05, 2.6]], 0, 0, 13.3, fine ? 8 : 5, true); if (i % 3 === 0 && fine) { p.ink(MARBLE, M.block).box(-1.5, 1.5, 0.45, 0.62, 8.3, 9.1, "").box(-1.2, -0.9, 0.06, 0.45, 8.4, 9, "ud").box(0.9, 1.2, 0.06, 0.45, 8.4, 9, "ud"); } }); }
  }

  /** Gardeners, a guard on the terrace and a few guests at the water. */
  function people() {
    const r = rnd(41);
    for (const [x, z, yaw, pose, look, y] of [[-14.8, -45.6, 1.2, 7, "worker", 0], [30, -28.2, 0.4, 7, "worker", 0], [46.8, -41, -1.4, 6, "worker", 0], [-47, -30, 1.8, 0, "worker", 0], [8.2, -43, -2.8, 2, "office", 0], [8.9, -44, 0.4, 2, "dupatta", 0], [-8, -36, 2.8, 5, "elder", 0], [-29, -53.6, 2.6, 3, "youth", 0], [27.8, -52.6, PI, 8, "child", 0], [54, -57, PI, 1, "braid", 0.95], [57.2, -57, PI - 0.3, 1, "youth", 0.95], [-55, -57, PI, 1, "office", 0.95], [70.8, -59.6, PI, 5, "elder", 0.13], [-72, -60, PI + 0.2, 4, "kameez", 0.13], [-73.6, -59.4, PI - 0.4, 2, "dupatta", 0.13], [-53, -31, -1.7, 4, "worker", 0], [57, -31.6, 2, 2, "braid", 0], [57.8, -33, -0.8, 2, "dupatta", 0]] as const) person(p, out, x, y, z, yaw, floor2(r() * 900), pose, look);
    function floor2(v: number) { return v | 0; }
  }
  void box; void ceil; void max; void min; void round; void mix;
}
