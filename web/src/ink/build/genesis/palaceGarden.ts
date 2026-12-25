import { C, M, PI, cos, follow, hole, hood, hypot, paved, person, rnd, seen, sin, steps, type Extras, type Level, type Press, type Pt, type V3 } from "../places/kit";
import { FOAM, LIT, VEIL, WATER, balustrade, bush, fountain, lounger, pool } from "./kit";
import { BLUSH, BRICK, GOLD, HONEY, INDIGO, IVORY, MARBLE, RED, ROSE, SHELL, UP, ROOF, column, kiosk, palaceLamp, parapet, petal, star } from "./palaceKit";
import { falcon, telescope } from "./palaceStatues";
import { helipad as HELI } from "@/lib/city/genesis/palace";

/** The garden of Genesis Palace: water runs from the hall down a stair and a canal into a pool that ends in the sky. */
export const HEDGE = seen("#4c7a34"), CLIPPED = seen("#3c6a34"), LAWN = seen("#7f9a3c"), PATH = seen("#e2b98c"), DECK = seen("#edd3a4");
/** Middle of the round garden opposite the landing pad. */
export const MOON: Pt = [62, -40.5];
/** Line of the great wall. The garden ends here and the hill falls away. */
export const EDGE = -75.4;

export function garden(p: Press, d: Level, out: Extras) {
  const near = d > 0, fine = d > 1;
  ground();
  cascade();
  canal();
  for (const e of [-1, 1]) { parterre(e * 21.6, -40.5, 7, 13, e > 0 ? 1 : 2); parterre(e * 37.4, -40.5, 7, 13, e > 0 ? 3 : 4); deck(e); bastion(e); p.at(e * 10.4, 0.05, -58, PI, () => falcon(p, d)); }
  infinity();
  helipad();
  moon();
  if (fine) people();

  function ground() {
    p.ink(LAWN, M.lawn, { phase: 1 }); for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[13, 79.6, EDGE, -20], [65, 79.6, -20, 24]] as const) p.slab(e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, z0, z1, 0.03);
    p.ink(PATH, M.paving);
    p.slab(-13, 13, -62, -20, 0.05);
    for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[13, 79, -26, -20.2], [13, 79, -60, -55.2], [45.6, 48.4, -55.2, -26], [69, 75, -20.2, 24]] as const) p.slab(e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, z0, z1, 0.05);
    if (!near) return;
    // Hedges that lead the eye along the walks.
    p.ink(HEDGE, M.leaf); for (const e of [-1, 1]) for (const [x0, x1, z0, z1] of [[67.2, 68.4, -18, 22], [75.8, 78.2, -18, 22], [77.4, 78.6, -53, -28]] as const) p.at(e * ((x0 + x1) / 2), 0, (z0 + z1) / 2, PI / 2, () => p.box((z0 - z1) / 2, (z1 - z0) / 2, 0, 1.15, (x0 - x1) / 2, (x1 - x0) / 2, "d"));
  }

  /** Seven sheets of water between two broad stairs. */
  function cascade() {
    p.at(0, 0, -20, PI, () => {
      const n = 7, run = 1.34, w = 4.4, Y = (i: number) => UP - 0.1 - (i * (UP - 0.35)) / n;
      if (!near) {
        p.ink(VEIL, M.cloth, { glow: 0.55, line: 1 }).quad(-w, 0.3, n * run, w, 0.3, n * run, w, UP - 0.1, 0, -w, UP - 0.1, 0, [0, 0, 26, 0, 26, 4, 0, 4]);
        p.ink(MARBLE, M.paint, { glow: 0.3 }); for (const e of [-1, 1]) { p.quad(e > 0 ? w : -13, 0, n * run, e > 0 ? 13 : -w, 0, n * run, e > 0 ? 13 : -w, UP, 0, e > 0 ? w : -13, UP, 0); }
      } else {
        for (let i = 0; i < n; i++) {
          const y1 = Y(i), y0 = Y(i + 1), z = i * run;
          p.ink(WATER, M.water, { line: 1 }).slab(-w, w, z, z + run, y0 + 0.02);
          p.ink(VEIL, M.cloth, { glow: 0.55, line: 1 }).quad(-w, y0, z + 0.12, w, y0, z + 0.12, w, y1, z, -w, y1, z, [0, 0, 26, 0, 26, 1, 0, 1]);
          p.ink(LIT, M.lamp, { phase: 8, line: 0 }).face(-w, w, y0 + 0.03, y0 + 0.1, z + 0.16);
          if (fine) { p.ink(FOAM, M.paint, { glow: 0.4, line: 0 }); for (let k = 0; k < 6; k++) { const x = -w + ((k + 0.5 + 0.3 * sin(k * 5 + i * 3)) * 2 * w) / 6, t = 0.07 + 0.05 * sin(k * 3 + i) ** 2; p.quad(x - t, y0 + 0.06, z + 0.17, x + t, y0 + 0.06, z + 0.17, x + t * 0.5, y1, z + 0.05, x - t * 0.5, y1, z + 0.05); p.slab(x - 0.34, x + 0.34, z + 0.2, z + 0.5 + 0.2 * sin(k), y0 + 0.05); } }
        }
        // Walls with a lamp on every second step, then the stairs.
        for (const e of [-1, 1]) {
          const x0 = e > 0 ? w : -w - 1, x1 = x0 + 1;
          p.ink(MARBLE, M.block, { glow: 0.3 }); for (let i = 0; i < n; i++) p.box(x0, x1, 0, Y(i) + 0.45, i * run, (i + 1) * run, "db");
          for (let i = 1; i < n; i += 2) { const y = Y(i) + 0.45, x = (x0 + x1) / 2; p.ink(HONEY, M.lamp, { phase: 9 }).lathe([[0.3, 0], [0.36, 0.4], [0.02, 0.86]], x, y, (i + 0.5) * run, fine ? 6 : 4, true); p.shine(x, 0, (i + 0.5) * run, 8, 0.9, 3); }
          if (fine) steps(p, e > 0 ? 5.4 : -13, e > 0 ? 13 : -5.4, 0, 0, UP, MARBLE, M.block, 0.68); else p.ink(MARBLE, M.block).quad(e > 0 ? 5.4 : -13, 0, 9.5, e > 0 ? 13 : -5.4, 0, 9.5, e > 0 ? 13 : -5.4, UP, 0, e > 0 ? 5.4 : -13, UP, 0, [0, 0, 1, 0, 1, 14, 0, 14]);
          balustrade(p, [e * 13.5, UP - 0.1, 1.2], [e * 13.5, 0, 9.6], d, { kind: "screen", paint: MARBLE, top: "lamp", open: "a" });
        }
      }
      p.ink(RED, M.block, { glow: 0.3 }); for (const e of [-1, 1]) p.box(e > 0 ? 13 : -14, e > 0 ? 14 : -13, 0, UP, 0, 1.6, "db");
      // The basin on the terrace that feeds it.
      pool(p, -4.4, 4.4, -5.4, -0.3, UP, d, { rim: MARBLE, tile: INDIGO, lip: 0.3, drop: 0.12, over: "f" });
      // The podium wall: arched niches with green and warm light in them.
      for (const e of [-1, 1]) {
        const m = 6, x0 = 14.4, pitch = (64.4 - x0) / m;
        for (let i = 0; i < m; i++) {
          const x = e * (x0 + (i + 0.5) * pitch), g = hole("round", x, 5, 0, 1.2, 1.8, fine ? 3 : 1);
          p.shine(x, 0, 1.4, 5.5, 0.9, 0);
          if (!near) { p.ink(BRICK, M.paint, { hollow: 0.3, glow: 0.8 }).face(x - 2.3, x + 2.3, 0, 2.7, 0.04); continue; }
          hood(p.ink(MARBLE, M.paint, { glow: 0.3 }), g, 0.36, 0, 0.2, 1.2, false);
          p.ink(BRICK, M.brick, { hollow: 0.25, glow: 0.9 }).flat([[x - 2.5, 0], [x + 2.5, 0], ...[...g.head].reverse()], 0.03);
          if (i % 2) bush(p, x, 0, 0.8, 2.2, C.leaf, fine ? 2 : 1); else { p.ink(IVORY).lathe([[0.5, 0], [0.3, 0.3], [0.8, 1.2], [0.6, 1.2]], x, 0, 0.7, fine ? 7 : 4, true); p.ink(C.dark, M.leaf).lathe([[0.3, 1.2], [1, 1.8], [0.6, 2.5], [0.02, 2.8]], x, 0, 0.7, fine ? 6 : 4, false); }
        }
      }
    });
  }

  /** A straight water with jets, lamps at its corners, and stars laid in the paving. */
  function canal() {
    const y = pool(p, -3.6, 3.6, -54.6, -33, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.42, drop: 0.12 });
    for (const e of [-1, 1]) for (const z of [-32.4, -55.2]) palaceLamp(p, e * 6, z, 0.05, d);
    if (!near) return;
    p.ink(FOAM, M.paint, { glow: 0.5, line: 0 });
    // Each thread of water grows thinner on its way, and breaks into drops before it lands.
    const m = fine ? 18 : 3; for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -35.4 - i * 3.3, at = (t: number): V3 => [e * (3.3 - 2.9 * t), y + 6.6 * t * (1 - t), z]; for (let k = 0; k < m; k++) { const a = at(k / m), b = at((k + (fine && k > 11 ? 0.34 : 1)) / m), r = fine ? 0.032 - 0.0008 * k : 0.035; if (fine) p.rod(...a, ...b, r); else p.quad(a[0], a[1] - r, a[2] + r, b[0], b[1] - r, b[2] + r, b[0], b[1] + r, b[2] - r, a[0], a[1] + r, a[2] - r); } }
    if (fine) for (const e of [-1, 1]) for (const z of [-37, -43.8, -50.6]) for (const [paint, r, h] of [[MARBLE, 1.6, 0.07], [ROSE, 1, 0.09], [HONEY, 0.42, 0.11]] as const) star(p.ink(paint, M.paving), e * 9.4, z, r, h);
  }

  /** Clipped hedges in a pattern of circles, with flowers between them. */
  function parterre(x: number, z: number, hw: number, hd: number, seed: number) {
    const sets = [[C.crimson, C.mustard], [C.rose, MARBLE], [C.orange, C.crimson], [C.mustard, C.rose]] as const, [one, two] = sets[seed - 1]!;
    p.at(x, 0.05, z, 0, () => {
      p.ink(one, M.bloom, { phase: seed * 9 }).slab(-hw + 0.4, hw - 0.4, -hd + 0.4, hd - 0.4, 0.12);
      if (!near) { p.ink(CLIPPED, M.leaf); for (const e of [-1, 1]) p.face(-hw, hw, 0, 0.8, e * hd); return void p.slab(-3, 3, -3, 3, 0.4); }
      const h = 0.75, t = 0.34, run = (line: Pt[]) => { p.ink(CLIPPED, M.leaf); follow(p, line, (l) => p.box(-l / 2 - 0.06, l / 2 + 0.06, 0, h, -t, t, "dlr")); };
      run([[-hw, hd], [hw, hd]]); run([[hw, hd], [hw, -hd]]); run([[hw, -hd], [-hw, -hd]]); run([[-hw, -hd], [-hw, hd]]);
      const ring = (cx: number, cz: number, r: number, from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [cx + sin(a) * r, cz + cos(a) * r]; }), m = fine ? 12 : 8;
      run(ring(0, 0, 3.8, 0, 2 * PI, m));
      p.ink(two, M.bloom, { phase: seed * 5 }); paved(p, ring(0, 0, 3.5, 0, 2 * PI * (1 - 1 / m), m - 1), 0.2);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const from = a > 0 ? (b > 0 ? PI : 1.5 * PI) : b > 0 ? PI / 2 : 0;
        run(ring(a * hw, b * hd, 4.6, from, from + PI / 2, fine ? 4 : 2));
        p.ink(two, M.bloom, { phase: seed * 7 }); paved(p, [[a * hw, b * hd], ...ring(a * hw, b * hd, 4.3, from, from + PI / 2, 3)], 0.22);
        run([[a * 2.4, b * 3], [a * (hw - 3.1), b * (hd - 3.4)]]);
      }
      // A cone of yew on a ball, clipped with a string.
      p.ink(CLIPPED, M.leaf).lathe([[1.1, 0.2], [1.5, 0.9], [1.1, 1.7], [0.5, 1.9], [1.1, 2.2], [0.7, 3.4], [0.03, 5]], 0, 0, 0, fine ? 9 : 5, true);
      if (fine) for (const a of [-1, 1]) for (const b of [-1, 1]) p.ink(CLIPPED, M.leaf).lathe([[0.3, 0.7], [0.8, 1.2], [0.66, 1.9], [0.05, 2.2]], a * hw, 0, b * hd, 7, true);
    });
  }

  /** The pool has no far edge: its water runs over the wall and falls towards the city. */
  function infinity() {
    const y = pool(p, -26, 26, EDGE - 0.35, -63.4, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.42, drop: 0.12, over: "b", steps: "f", edge: 1 });
    p.at(0, 0, EDGE - 0.35, PI, () => { p.ink(LIT, M.lamp, { phase: 8, line: 1 }).face(-26, 26, y - 0.14, y, 0.01); });
    if (!near) return;
    // Three lotus flowers stand in the water with a light in each.
    for (const [x, s] of [[-17, 1], [0, 1.5], [17, 1]] as const) p.at(x, y, -68.6, 0, () => {
      const open: [Pt, Pt, Pt, Pt] = [[0.5 * s, 0], [1.2 * s, -0.1], [1.9 * s, 0.1 * s], [2.3 * s, 0.7 * s]], shut: [Pt, Pt, Pt, Pt] = [[0.45 * s, 0.1], [1.1 * s, 0.1], [1.4 * s, 0.7 * s], [1.5 * s, 1.4 * s]], k = fine ? 7 : 5;
      for (const [turn, path, w] of fine ? ([[0, open, 0.75 * s], [0.5, shut, 0.66 * s]] as const) : ([[0, shut, 0.9 * s]] as const)) for (let i = 0; i < k; i++) p.at(0, 0, 0, ((i + turn) / k) * 2 * PI, () => petal(p, path, w, 0, { heart: [MARBLE, BLUSH, ROSE], rim: MARBLE, into: MARBLE, cup: 0.3, glow: [0.9, 0.5] }));
      p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.4 * s, 0.1], [0.5 * s, 0.7 * s], [0.02, 1.3 * s]], 0, 0, 0, 5, true);
      p.shine(0, 0, 0, 9, 1.1, 1);
    });
  }
  /** Sun terraces beside the pool, each with a pavilion under a bow roof. */
  function deck(e: number) {
    const L = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
    p.ink(DECK, M.plank).slab(...L(27, 46), EDGE + 0.4, -60, 0.07); p.ink(PATH, M.paving).slab(...L(46, 79.4), EDGE + 0.4, -60, 0.07);
    p.at(e * 53.4, 0.07, -68, 0, () => {
      p.ink(MARBLE, M.block, { glow: 0.3 }).box(-6, 6, 0, 0.6, -4.8, 4.8, "d"); if (near) p.box(-3, 3, 0, 0.3, 4.8, 5.5, "db");
      p.at(0, 0.6, 0, 0, () => kiosk(p, 4.9, 3.8, 5, d, { nx: 3, rise: 3.6, over: 1.4 }));
      if (fine) { p.ink(C.wood, M.plank).box(-3.4, 3.4, 0.6, 1.05, -2.2, 0.2, "d"); p.ink(C.cream, M.cloth).box(-3.3, 3.3, 1.05, 1.4, -2.1, 0.1, "d"); for (const [x, c] of [[-2.6, C.crimson], [-1.2, C.mustard], [1.4, C.teal], [2.7, C.crimson]] as const) p.ink(c, M.cloth).box(x - 0.6, x + 0.6, 1.4, 2.1, -2.1, -1.6, "d"); p.ink(C.cream, M.cloth, { glow: 0.3 }); for (const x of [-4.6, 4.6]) for (const z of [-3.5, 3.5]) p.lathe([[0.48, 0.65], [0.2, 3], [0.46, 5.4]], x, 0, z, 5, true); }
    });
    if (near) for (let i = 0; i < 3; i++) { const x = e * (31 + i * 5); lounger(p, d, x - 0.8, 0.07, -69.6, PI, C.cream, C.wood, ROSE); if (fine) lounger(p, d, x + 0.8, 0.07, -69.6, PI, C.cream, C.wood, ROSE); }
    p.at(0, 0.07, EDGE + 0.5, PI, () => parapet(p, e > 0 ? -66 : 27.2, e > 0 ? -27.2 : 66, 0, 0, d, MARBLE, 0.4, true));
  }
  /** A round bastion at each corner of the hill, with a look-out under a bell of teal tiles. */
  function bastion(e: number) {
    p.at(e * 73, 0, -68, 0, () => {
      const n = fine ? 16 : near ? 10 : 7, R = 8;
      p.ink(RED, M.block, { glow: 0.2 }).lathe([[R + 2, -26], [R + 0.9, -13], [R + 0.1, -0.9]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.block, { glow: 0.3 }).lathe([[R, -0.9], [R + 0.6, -0.5], [R + 0.6, 0.12], [0.02, 0.13]], 0, 0, 0, n, false); if (near) p.lathe([[R + 0.55, -7.2], [R + 0.9, -6.9], [R + 0.52, -6.5]], 0, 0, 0, n, false);
      if (near) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; if (cos(a) > 0.3 && sin(a) * e < 0.6) continue; p.at(0, 0.12, 0, a, () => parapet(p, -3.2, 3.2, 0, R - 0.2, d, MARBLE, 0.4)); }
      bell(p, 4.4, 5.4, d);
      p.shine(0, 0, 0, 10, 1.1, 1);
      if (near) telescope(p, e * 2.4, 0.13, -6, d);
    });
  }

  /** The landing pad: a round stone floor with a ring of lamps. */
  function helipad() {
    const [x, z] = HELI;
    p.at(x, 0, z, 0, () => {
      const n = fine ? 24 : near ? 14 : 8, ring = (r0: number, r1: number, y: number) => p.lathe([[r1, y], [r0, y + 0.001]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.block, { glow: 0.2 }).lathe([[8.4, 0], [8.4, 0.3], [7.4, 0.301]], 0, 0, 0, n, false);
      p.ink(seen("#5b5a66"), M.road, { phase: 255 }); ring(0.02, 7.7, 0.32);
      p.ink(MARBLE, M.paint, { glow: 0.3 }); for (const e of [-1, 1]) p.slab(e * 1.7 - 0.45, e * 1.7 + 0.45, -2.7, 2.7, 0.36); p.slab(-1.3, 1.3, -0.45, 0.45, 0.36);
      if (!near) return;
      ring(6, 6.6, 0.34);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.ink(i % 3 ? LIT : C.amber, M.lamp, { phase: 8 }).lathe([[0.2, 0.3], [0.17, 0.52], [0.02, 0.62]], sin(a) * 8, 0, cos(a) * 8, 4, false); if (i % 2) p.shine(sin(a) * 8, 0, cos(a) * 8, 4.5, 0.8, 3); }
      // A wind sock by the path.
      p.ink(MARBLE, M.iron).lathe([[0.16, 0], [0.08, 5.4], [0.02, 5.5]], 10.4, 0, -8.6, 5, true); p.ink(C.orange, M.cloth, { phase: 1 }).at(10.4, 5.1, -8.6, 0.6, () => { p.rod(0, 0, 0, 1.9, -0.3, 0, 0.26); });
    });
    p.ink(PATH, M.paving).slab(x + 8.2, x + 14, z - 1.6, z + 1.6, 0.06);
    if (near) for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; if (hypot(sin(a) - 1, cos(a)) < 0.4) continue; p.ink(HEDGE, M.leaf).at(x, 0, z, a, () => p.box(-2.15, 2.15, 0, 0.9, 11.6, 12.5, "dlr")); }
  }
  /** A round garden for quiet evenings: water, white roses and a ring of clipped yew. */
  function moon() {
    const [x, z] = MOON, n = fine ? 22 : near ? 14 : 8;
    p.at(x, 0, z, 0, () => {
      p.ink(PATH, M.paving).lathe([[10, 0.06], [4, 0.061]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.bloom, { phase: 3 }).lathe([[12.6, 0.1], [10.4, 0.101]], 0, 0, 0, n, false);
    });
    fountain(p, x, z, 0.06, 4.6, d, { stone: MARBLE, tile: INDIGO, tiers: 2, jets: 8, bud: ROSE });
    if (!near) return;
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; if (cos(a + PI / 2) > 0.94) continue; p.at(x, 0, z, a, () => { p.ink(CLIPPED, M.leaf).box(-2.6, 2.6, 0, 1, 12.4, 13.3, "dlr"); if (i % 2) p.lathe([[0.7, 1], [1, 1.6], [0.8, 2.3], [0.05, 2.6]], 0, 0, 12.9, fine ? 7 : 4, true); if (i % 3 === 0 && fine) p.ink(MARBLE, M.block).box(-1.5, 1.5, 0.45, 0.62, 8.3, 9.1, "").box(-1.2, -0.9, 0.06, 0.45, 8.4, 9, "ud").box(0.9, 1.2, 0.06, 0.45, 8.4, 9, "ud"); }); }
  }

  /** Gardeners, a guard on the terrace and a few guests at the water. */
  function people() {
    const r = rnd(41);
    for (const [x, z, yaw, pose, look, y] of [[-14, -48.6, 1.2, 7, "kameez", 0], [30, -28.8, 0.4, 7, "elder", 0], [47, -44, -1.4, 6, "kameez", 0], [8.2, -47, -2.8, 2, "office", 0], [8.9, -48, 0.4, 2, "dupatta", 0], [-8, -39, 2.8, 5, "elder", 0], [-29, -61.6, 2.6, 3, "youth", 0], [27, -61.6, PI, 8, "child", 0], [52, -67.6, PI, 1, "braid", 0.95], [55.2, -67.6, PI - 0.3, 1, "youth", 0.95], [-53, -67.6, PI, 1, "office", 0.95], [71.4, -73, PI, 5, "elder", 0.13], [-72, -73.4, PI + 0.2, 4, "kameez", 0.13], [-73.8, -72.8, PI - 0.4, 2, "dupatta", 0.13], [-52, -36, -1.7, 4, "sadri", 0], [56.6, -35.8, 2, 2, "braid", 0], [57.4, -37.2, -0.8, 2, "dupatta", 0]] as const) person(p, out, x, y, z, yaw, Math.floor(r() * 900), pose, look);
  }
}
/** A round look-out: eight columns under a bell-shaped roof with a gilded point. */
export function bell(p: Press, r: number, h: number, d: Level, base = 0.12) {
  const n = d > 1 ? 8 : 5, m = d > 1 ? 12 : d ? 8 : 5;
  if (d) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI; column(p, sin(a) * r * 0.9, base, cos(a) * r * 0.9, h - base, 0.28, d, MARBLE, 0.6); }
  else { p.ink(HONEY, M.glass, { phase: 136 }).lathe([[r * 0.66, base], [r * 0.66, h]], 0, 0, 0, 4, false, PI / 4); p.ink(MARBLE, M.paint, { glow: 0.6 }); for (let i = 0; i < 4; i++) p.at(0, 0, 0, (i / 4) * 2 * PI, () => p.face(-0.35, 0.35, base, h, r * 0.8)); }
  p.ink(MARBLE, M.paint, { glow: 0.6 }).lathe([[r * 0.8, h - 0.05], [r * 1.04, h], [r * 1.04, h + 0.5]], 0, 0, 0, m, false);
  p.ink(ROOF, M.ring, { phase: 1, glow: 0.08 }).lathe(d ? [[r * 1.34, h + 0.3], [r * 0.98, h + 0.9], [r * 0.7, h + 2.1], [r * 0.34, h + 3.1], [0.12, h + 4.2]] : [[r * 1.34, h + 0.3], [r * 0.72, h + 2], [0.12, h + 4.2]], 0, 0, 0, m, false);
  if (d) { p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.1, h - 1.9], [0.55, h - 1.3], [0.4, h - 0.6], [0.05, h]], 0, 0, 0, d > 1 ? 7 : 4, true); p.ink(MARBLE, M.paint, { glow: 0.5 }).lathe([[r * 1.3, h + 0.12], [r * 1.36, h + 0.32]], 0, 0, 0, m, false); }
  if (d) {
    // Under the bell: a pale eave, a gold ring, an indigo sky and the chain of the lamp.
    p.ink(SHELL, M.paint, { glow: 1 }).lathe([[r * 0.78, h - 0.07], [r * 1.05, h - 0.03], [r * 1.3, h + 0.1]], 0, 0, 0, m, false);
    p.ink(GOLD, M.paint, { glow: 0.8 }).lathe([[r * 0.76, h + 0.7], [r * 0.77, h + 0.36]], 0, 0, 0, m, false);
    p.ink(INDIGO, M.paint, { glow: 0.7 }).lathe([[0.05, h + 3.7], [r * 0.34, h + 2.8], [r * 0.64, h + 1.7], [r * 0.79, h + 0.5], [r * 0.79, h - 0.06]], 0, 0, 0, m, false);
    p.ink(GOLD, M.iron, { line: 1 }).rod(0, h - 0.2, 0, 0, h + 3.6, 0, 0.035);
    if (d > 1) { p.ink(GOLD, M.paint, { glow: 0.8, line: 1 }); for (let i = 0; i < 8; i++) p.at(0, 0, 0, ((i + 0.5) / 8) * 2 * PI, () => p.quad(-0.24, h + 1.12, -r * 0.7, 0, h + 0.72, -r * 0.742, 0.24, h + 1.12, -r * 0.7, 0, h + 1.52, -r * 0.655)); }
  }
  p.ink(GOLD, M.paint, { glow: 0.3 }).lathe([[0.2, h + 4.1], [0.34, h + 4.6], [0.08, h + 5], [0.01, h + 6.4]], 0, 0, 0, d > 1 ? 6 : 3, true);
}
