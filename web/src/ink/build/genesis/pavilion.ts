import { C, M, PI, board, box, cos, lantern, max, min, person, rail, seen, sin, spread, steps, type Draw, type Pt, type V3 } from "../places/kit";
import { FOAM, WATER, boulder, bush, drape, fall, garage, glassWall, inside, lounger, pool, sofas, timber } from "./kit";
import { CEDAR, CREAM, DARK, DECK, HONEY, LATTICE, MOSS, ORANGE, POST, SHINGLES, STONE, VERDIGRIS, khatamband, koi, lotus, oldTree, pillar, roofAt, screen, shikara, stoneLamp, sweep, type Sweep } from "./pavilionParts";

/**
 * The Long Pavilion: a houseboat that never sails. One low house of dark cedar lies the whole width of the
 * plot under a single deep roof, with its feet in a still pond. The middle stands open. The water runs under
 * its floor and leaves over the edge of the hill on a wooden flume, next to a tea room on stilts.
 */
const GRAVEL = seen("#e2d3b4"), RAKED = seen("#b9a37f"), PAVE = seen("#b8a08e"), GRASS = seen("#76873a"), PALE = seen("#c9bcab"), WALNUT = seen("#6b3d2a");
/** Height of the floor, the front and the back wall, the two ends, and the open middle. */
const F = 1.2, ZF = -1.4, ZB = -11.6, XL = -21, XR = 20.5, ML = -6, MR = 2, HEAD = 5.3;
/** The stream under the floor: left and right side. */
const SL = -3.4, SR = -1.6, LEVEL = 0.2;
const ROOF: Sweep = { x: -0.25, z: -6.5, long: 22.5, prow: 1.5, deep: 9.5, eave: 5.5, rise: 5.6, lift: 1.25 }, GATE: Sweep = { x: 14, z: 18.9, long: 6.6, prow: 0.8, deep: 1.9, eave: 5.35, rise: 1.5, lift: 0.5 };
/** Middle and half width of the tea room. */
const TX = -15, TZ = -28.4, TH = 3.3;
const boards = (x: number, z: number) => roofAt(ROOF, x, z) - 0.3;

export const pavilion: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lights(); ground(); water(); roofs(); body(); front(); middle(); back(); garageWing(); gate(); tea(); stream(); garden(); if (near) life();

  /** Every lamp that no other part brings along, the same at each level of detail. */
  function lights() {
    for (const x of [-19.5, -13, -7.2, 3.4, 7.2]) p.shine(x, 0, 2.6, 8, 1, 0);
    p.shine(-2, F, -3.4, 7, 1.3, 0); p.shine(-2, F, -9.4, 7, 1.2, 0); p.shine(5.2, F, -3.6, 6.5, 1.3, 1);
    for (const x of [-18.8, -10.6, 4.4, 12, 18.6]) p.shine(x, F, -16.4, 7.5, 0.9, 0);
    p.shine(TX, F, TZ, 7, 1.5, 0); p.shine(TX, F, -22.2, 4.5, 0.9, 0);
    p.shine(14, 0, 17.4, 8, 1.1, 0); p.shine(14, 0, 21, 8, 0.9, 0); p.shine(4.7, 0, 20.8, 7, 1, 1);
    p.shine(6.6, 0, 15.6, 5.5, 0.8, 0); p.shine(-9.6, 0, 14.4, 5.5, 0.8, 0); p.shine(-21.6, 0, 15.8, 5.5, 0.7, 0); p.shine(-2.5, 0, -24, 5, 0.7, 5);
    if (!near) { p.shine(11.85, 0, 12, 7.5, 0.85, 1); p.shine(11.85, 0, 4.9, 7.5, 1, 1); p.shine(17.95, 0, 12, 7.5, 0.85, 1); }
  }

  /* ---- the ground and the water ---- */
  function ground() {
    p.ink(GRASS, M.lawn); spread(p, -24, 24, -22, 20, 0.03);
    p.ink(GRAVEL, M.earth); spread(p, -23.6, 8.8, 12, 18.6, 0.06);
    p.ink(PAVE, M.paving); spread(p, 8.8, 23.6, 9, 20, 0.07);
    // The front edge is a wall of dry stone: the road lies lower here.
    p.ink(STONE, M.block).box(-24, 1, -3, 0.8, 18.8, 19.4, near ? "db" : "dblr").box(19.6, 24, -3, 0.8, 18.8, 19.4, near ? "db" : "dblr").box(8.8, 19.2, -3, 0.06, 19.2, 20, "db");
    if (!near) return;
    p.ink(PALE, M.block).box(-24.1, 1, 0.8, 0.98, 18.7, 19.55, "d").box(19.6, 24.1, 0.8, 0.98, 18.7, 19.55, "d");
    for (const [x0, x1] of [[-23.6, 0.8], [19.8, 23.8]] as const) rail(p, x0, 19.1, x1, 19.1, 0.98, 0.75, CEDAR, d, "log");
  }
  function water() {
    pool(p, -23.2, 7.8, -1, 11.2, 0, d, { rim: STONE, tile: C.deep, edge: 0.75, hue: 0 });
    // Stones to cross on, from the drive to the door.
    const way: [number, number, number][] = [[7.2, 14.6, 0.9], [5.6, 13.7, 0.8], [4.2, 12.6, 0.85], [3.2, 10.4, 0.95], [2.1, 8.8, 0.85], [1.3, 7.1, 0.95], [0.4, 5.6, 0.85], [0.5, 4, 0.95]];
    p.ink(PALE, M.paving); for (const [i, [x, z, r]] of way.entries()) p.lathe(near ? [[r * 0.8, 0], [r, 0.3], [r * 0.95, i > 2 ? 0.52 : 0.16], [0.02, i > 2 ? 0.52 : 0.16]] : [[r, 0.4], [0.02, 0.4]], x, 0, z, fine ? 8 : 5, false, i);
    if (!near) return;
    // Lotus in the corners, red fish in the clear water between.
    const pink = seen("#d9748a"), white = seen("#f3dcd0");
    const leaves: [number, number, number, number][] = [[-21.6, 9.6, 0.75, 1], [-20.3, 10.2, 0.6, 0], [-21.9, 8.1, 0.55, 0], [-20.6, 8.5, 0.7, 2], [-19, 9.7, 0.55, 1], [-22.3, 6.8, 0.45, 0], [-18, 10.4, 0.5, 0], [-3.6, 9.9, 0.7, 1], [-2.4, 10.3, 0.5, 0], [-4.9, 10.4, 0.6, 2], [-1.6, 9.4, 0.45, 0], [6.4, 4.4, 0.65, 1], [7, 5.6, 0.5, 0], [5.7, 5.3, 0.55, 0], [6.6, 3.2, 0.45, 2], [-6.6, 3.6, 0.6, 1], [-7.6, 3, 0.5, 0]];
    for (const [i, [x, z, r, b]] of leaves.entries()) if (fine || i % 2 === 0) lotus(p, x, LEVEL, z, r, b === 1 ? pink : b ? white : null, d, i + 1);
    for (const [x, z, a, s, hue, spot] of [[-3.2, 6.6, 0.6, 1.3, 0, 1], [-4.6, 5.4, 1.4, 1.1, 1, 2], [-2, 5.2, -0.5, 1.2, 0, 0], [-5.4, 7.4, 2.4, 1.15, 2, 1], [-0.9, 7.8, 2.9, 1, 0, 1], [-7.8, 6.8, -1.1, 1.2, 1, 2], [4.6, 7.6, -2.2, 1.2, 0, 1], [5.2, 9.2, -0.4, 1, 2, 1], [-17.6, 3.6, 1.3, 1.2, 0, 1]] as const) if (fine || s > 1.15) koi(p, x, LEVEL, z, a, s, [seen("#d8432c"), seen("#f3e2c6"), seen("#e88a35")][hue]!, spot ? [seen("#f6ead2"), seen("#d8432c")][spot - 1]! : null);
    // Small lights that drift at night.
    for (const [x, z] of [[-9.4, 8.6], [-1.2, 3.6], [-6.2, 9.2], [3.6, 6.2], [-18.6, 6.6], [6.3, 7.6]] as const) { p.ink(ORANGE).lathe([[0.1, 0], [0.26, 0.12], [0.2, 0.14]], x, LEVEL, z, 6, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.12, 0.12], [0.14, 0.24], [0.02, 0.42]], x, LEVEL, z, 5, true); }
    shikara(p, -12.6, LEVEL, 5.5, 1.36, d);
  }
  /** The stream runs from the pond under the open middle and leaves the hill on a wooden flume. */
  function stream() {
    const end = -29.4;
    p.ink(WATER, M.water, { line: 1 }).slab(SL, SR, -25, -1, LEVEL).slab(SL + 0.25, SR - 0.25, end, -25, LEVEL);
    p.at(-2.5, 0, end, PI, () => fall(p, -0.65, 0.65, -9.5, LEVEL, 0.1, d, 0.45));
    p.ink(CEDAR, M.plank); for (const x of [SL + 0.1, SR - 0.1]) p.box(x - 0.13, x + 0.13, -0.35, 0.55, end, -24.8, ""); p.slab(SL, SR, end, -25, -0.3, true);
    if (!near) return;
    p.ink(STONE, M.block); for (const x of [SL - 0.25, SR + 0.25]) p.box(x - 0.25, x + 0.25, 0, 0.42, -25, -19.4, "db");
    p.ink(DARK, M.plank); for (const x of [SL, SR]) timber(p, [x, -9, end + 1], [x, 0, end + 0.6], [0.17, 0, 0], [0, 0, 0.17], false); timber(p, [SL - 0.4, -0.45, end + 0.6], [SR + 0.4, -0.45, end + 0.6], [0, 0.16, 0], [0, 0, 0.16]);
    for (const [i, [x, y, z, r, h]] of ([[-4.2, 0, -24.4, 1, 0.9], [-0.7, -0.3, -24.9, 1.2, 1.2], [-4, -9.6, -30.9, 1.6, 1.7], [-1, -9.8, -31.2, 1.4, 1.5]] as const).entries()) boulder(p, x, y, z, r, h, d, i + 31, 0.5, MOSS, STONE);
    if (fine) { p.ink(FOAM, M.paint, { glow: 0.3, line: 1 }); for (const x of [-3.2, -2.5, -1.8]) p.lathe([[0.7, 0], [0.4, 0.3], [0.02, 0.45]], x, -9.3, end - 0.6, 6, false, x); }
  }

  /* ---- the house ---- */
  function roofs() {
    sweep(p, ROOF, d, { cuts: fine ? [-1, -0.94, -0.86, -0.74, -0.58, -0.3, 0, 0.3, 0.58, 0.74, 0.86, 0.94, 1] : near ? [-1, -0.86, -0.6, -0.2, 0.2, 0.6, 0.86, 1] : [-1, -0.8, -0.35, 0.35, 0.8, 1], rows: fine ? [0, 0.18, 0.36, 0.54, 0.74, 1] : near ? [0, 0.3, 0.62, 1] : [0, 0.45, 1], soffit: 0.5, ends: 0.8, beams: 1.55, ridge: 0.26 });
    // A slot of lattice along the ridge lets the light of the ceiling out, under a small roof of its own.
    const x0 = -9.4, x1 = 8.9, z = ROOF.z, y = ROOF.eave + ROOF.rise;
    for (const yaw of [0, PI]) p.at(-0.25, 0, z, yaw, () => { p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).face(x0 + 0.25, x1 + 0.25, y - 0.7, y + 0.75, 1); if (fine) { p.ink(CEDAR); for (let i = 0; i <= 8; i++) { const x = x0 + 0.25 + ((x1 - x0) * i) / 8; box(p, x, y - 0.7, 1.02, 0.14, 1.45, 0.12, "bd"); } } });
    if (near) for (const e of [-1, 1]) p.at(e < 0 ? x0 : x1, 0, z, (e * PI) / 2, () => p.ink(CEDAR, M.plank).face(-1, 1, y - 0.4, y + 0.9, 0));
    const cap: Sweep = { x: -0.25, z, long: 10.4, prow: 0.7, deep: 1.9, eave: y + 0.6, rise: 0.95, lift: 0.35 };
    sweep(p, cap, d, { cuts: near ? [-1, -0.75, -0.3, 0.3, 0.75, 1] : [-1, 0, 1], rows: near ? [0, 0.5, 1] : [0, 1], soffit: 0, ridge: 0.17 });
  }
  /** Both ends, the base and the posts in the water. */
  function body() {
    const w = (ZF - ZB) / 2, zm = (ZF + ZB) / 2;
    for (const e of [-1, 1]) p.at(e < 0 ? XL : XR, 0, zm, (e * PI) / 2, () => {
      const top = (t: number) => boards(e < 0 ? XL : XR, zm + t * w) + 0.05, line: Pt[] = [1, 0.7, 0.35, 0, -0.35, -0.7, -1].map((t) => [t * w, top(t)]);
      p.ink(DARK, M.plank).flat([[-w, 0], [w, 0], ...line], 0);
      if (!near) return void p.ink(DARK, M.glass, { phase: 66 }).quad(-2, F + 1, 0.04, 2, F + 1, 0.04, 2, 4.6, 0.04, -2, 4.6, 0.04, [0, 0, 4, 0, 4, 3, 0, 3]);
      // Lattice in the gable, and a wide window with a seat in it.
      p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).flat([[-w + 0.4, HEAD + 0.4], [w - 0.4, HEAD + 0.4], ...line.map(([a, b]): Pt => [a * 0.9, b - 0.35])], 0.05);
      p.ink(CEDAR).box(-w, w, HEAD, HEAD + 0.4, 0, 0.2, "b").box(-0.1, 0.1, HEAD + 0.4, line[3]![1] - 0.1, 0, 0.16, "bud");
      const [l, r] = [-2.6, 2.6]; p.ink(DARK, M.glass, { phase: 241 }).quad(l, F + 0.9, 0.05, r, F + 0.9, 0.05, r, 4.7, 0.05, l, 4.7, 0.05, [0, 0, 4, 0, 4, 3, 0, 3]);
      p.ink(CEDAR).box(l - 0.2, r + 0.2, F + 0.6, F + 0.9, 0, 0.5, "b").box(l - 0.2, r + 0.2, 4.7, 4.95, 0, 0.4, "b").box(l - 0.2, l, F + 0.9, 4.7, 0, 0.3, "bud").box(r, r + 0.2, F + 0.9, 4.7, 0, 0.3, "bud");
      screen(p, l, l + 1.75, F + 0.9, 4.7, 0.12, d); screen(p, r - 1.75, r, F + 0.9, 4.7, 0.12, d);
    });
    // The floor stands out over the water in front and over the grass behind. The stream passes between its two halves.
    p.ink(DECK, M.plank).box(-22, SL, F - 0.3, F, ZF, 1, "db").box(SR, 8.5, F - 0.3, F, ZF, 1, "db").box(-22, SL, F - 0.3, F, -19.4, ZB, "df").box(SR, 20.9, F - 0.3, F, -19.4, ZB, "df").box(-22, XL, F - 0.3, F, ZB, ZF, "dfb");
    if (near) { p.ink(DARK, M.slat, { hollow: 0.25 }); for (const [a, b] of [[-21.6, SL], [SR, 8.5]] as const) p.face(a, b, 0, F - 0.3, 0.3); p.at(0, 0, 0, PI, () => { for (const [a, b] of [[-SL, 21.6], [-20.5, -SR]] as const) p.face(a, b, 0, F - 0.3, 18.9); }); p.at(-21.7, 0, 0, -PI / 2, () => p.face(-18.9, 0.3, 0, F - 0.3, 0)); p.at(20.6, 0, 0, PI / 2, () => p.face(11.6, 18.9, 0, F - 0.3, 0)); }
    const row = (xs: number[], z: number, foot: (x: number) => [number, number]) => {
      const tops = xs.map((x) => boards(x, z) - 0.36);
      for (const [i, x] of xs.entries()) if (near || i % 2 === 0) pillar(p, x, z, ...foot(x), tops[i]!, d, 0.25);
      if (near) { p.ink(CEDAR, M.plank); for (let i = 0; i < xs.length - 1; i++) timber(p, [xs[i]!, tops[i]! + 0.17, z], [xs[i + 1]!, tops[i + 1]! + 0.17, z], [0, 0.18, 0], [0, 0, 0.15], false); }
    };
    row([-21.6, -18, -14.8, -11.6, -8.6, -5.7, 1.7, 5, 8.2, 14.4, 20.7], 1.75, (x) => (x > 8.5 ? [4.8, 5.2] : [0, 0.75]));
    row([-21.6, -17.4, -13.4, -9.5, -5.7, 1.7, 6.3, 11, 15.8, 20.7], -15, () => [F, F + 0.3]);
  }
  /** Lattice from the head of the doors up to the boards of the roof, on the wall at z. */
  function transom(x0: number, x1: number, z: number, y0 = HEAD) {
    const n = max(1, Math.round((x1 - x0) / (fine ? 3.1 : 6.5)));
    p.at(0, 0, 0, z === ZF ? 0 : PI, () => { const s = z === ZF ? 1 : -1, Z = s * z; for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, [l, r] = s > 0 ? [a, b] : [-b, -a], [u, v] = [boards(s * l, z), boards(s * r, z)];
      p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).quad(l, y0, Z, r, y0, Z, r, v, Z, l, u, Z);
      if (near) p.ink(CEDAR).box(l, r, y0 - 0.1, y0 + 0.16, Z, Z + 0.16, "blr").box(l - 0.08, l + 0.08, y0 + 0.16, u - 0.05, Z, Z + 0.13, "bud");
    } });
  }
  function front() {
    glassWall(p, out, -20.9, -12.4, F, HEAD, ZF, d, { room: "lounge", seed: 9, people: 2, walls: seen("#c98f5e"), floor: seen("#8a5636"), frame: DARK, hue: 0, dark: true });
    glassWall(p, out, -12.2, -6.2, F, HEAD, ZF, d, { room: "study", seed: 14, people: 1, walls: seen("#b9794c"), floor: seen("#8a5636"), frame: DARK, hue: 1, dark: true });
    transom(XL, 8.3, ZF); transom(8.3, XR, ZF, 5);
    p.ink(DARK, M.plank).face(8.3, XR, 0, 5, ZF - 0.02);
    workshop();
    if (!near) { screen(p, -20.9, -18.2, F, HEAD, ZF + 0.1, d); screen(p, -12, -9.2, F, HEAD, ZF + 0.1, d); return; }
    // Screens slide on two tracks. Some stand open.
    for (const [x, k] of [[-20.9, 0], [-16.4, 1], [-12.6, 0], [-9.8, 1], [6, 0]] as const) screen(p, x, x + 2.7, F, HEAD - 0.1, ZF + 0.12 + k * 0.16, d);
    p.ink(CEDAR).box(XL, ML, HEAD - 0.12, HEAD - 0.02, ZF, ZF + 0.5, "b").box(MR, 8.3, HEAD - 0.12, HEAD - 0.02, ZF, ZF + 0.5, "b");
  }
  /** Where walnut is carved: a bench under the lamps, boards against the wall, a screen half done. */
  function workshop() {
    const x0 = 2.2, x1 = 8.2, B = ZF - 4.4;
    if (!near) return void p.ink(DARK, M.glass, { phase: 66 }).quad(x0, F, ZF, x1, F, ZF, x1, HEAD, ZF, x0, HEAD, ZF, [0, 0, 4, 0, 4, 3, 0, 3]);
    inside(p, out, x0, x1, F, HEAD, ZF, d, { room: "bare", seed: 4, deep: 4.4, walls: seen("#d8a26a"), floor: seen("#a5744a"), hue: 1 });
    p.ink(WALNUT, M.plank).box(3, 7, F + 1.05, F + 1.25, B + 1.7, B + 2.9, "").box(3.2, 3.5, F, F + 1.05, B + 1.8, B + 2.8, "ud").box(6.5, 6.8, F, F + 1.05, B + 1.8, B + 2.8, "ud");
    if (!fine) return;
    screen(p, 2.6, 4.3, F + 1.5, F + 3.4, B + 0.05, d, HONEY); p.ink(WALNUT).box(4.8, 8, F + 1.9, F + 2.02, B, B + 0.5, "b").box(4.8, 8, F + 2.9, F + 3.02, B, B + 0.5, "b");
    for (let i = 0; i < 6; i++) { p.ink([C.brass, C.teal, ORANGE, CREAM, C.copper, C.crimson][i]!).lathe([[0.1, 0], [0.2, 0.2], [0.07, 0.42], [0.1, 0.5]], 5.1 + (i % 3) * 1.1, F + (i > 2 ? 3.02 : 2.02), B + 0.26, 6, true); }
    p.ink(HONEY, M.plank); for (const [x, h] of [[7.5, 3.4], [7.85, 2.9]] as const) timber(p, [x, F, B + 1.3], [x + 0.1, F + h, B + 0.4], [0.17, 0, 0], [0, 0.02, 0.05]);
    p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).slab(3.6, 5.2, B + 1.85, B + 2.75, F + 1.28); p.ink(C.steel); box(p, 6, F + 1.25, B + 2.2, 0.5, 0.1, 0.14, "d"); p.ink(C.crimson); box(p, 6.4, F + 1.25, B + 2.5, 0.16, 0.16, 0.5, "d");
    p.ink(C.ink, M.iron, { line: 1 }).rod(5, F + 2.9, B + 2.3, 5, HEAD, B + 2.3, 0.03); p.ink(ORANGE).lathe([[0.5, F + 2.6], [0.12, F + 2.95]], 5, 0, B + 2.3, 8, true); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, F + 2.5], [0.4, F + 2.62]], 5, 0, B + 2.3, 8, true);
    person(p, out, 5.4, F + 0.02, B + 1.1, 0, 701, 7, "sadri"); person(p, out, 3.4, F, ZF + 0.9, 0.5, 703, 4, "elder");
  }
  /** The open middle: you look through the house to the sky. A ceiling of fitted stars hangs over it and the stream runs below. */
  function middle() {
    transom(ML, MR, ZB); khatamband(p, ML, MR, ZB, ZF, HEAD + 0.2, d, 1.7);
    p.ink(DECK, M.plank).slab(ML, SL, ZB, ZF, F).slab(SR, MR, ZB, ZF, F);
    p.at(ML, 0, 0, PI / 2, () => p.ink(CEDAR, M.plank).face(-ZF, -ZB, F, HEAD + 0.2, 0)); p.at(MR, 0, 0, -PI / 2, () => p.ink(CEDAR, M.plank).face(ZB, ZF, F, HEAD + 0.2, 0));
    if (!near) return;
    p.ink(DARK, M.slat, { hollow: 0.2 }); for (const [x, yaw, a, b] of [[SL, PI / 2, 1, 19.4], [SR, -PI / 2, -19.4, 1]] as const) p.at(x, 0, 0, yaw, () => (yaw > 0 ? p.face(-a, b, LEVEL - 0.1, F, 0) : p.face(a, b, LEVEL - 0.1, F, 0)));
    // Little bridges with a rounded back, so nobody has to jump.
    for (const z of [0.1, -6.5, -15.4]) { p.ink(HONEY, M.plank).box(SL - 0.2, SR + 0.2, F, F + 0.14, z - 0.7, z + 0.7, "d"); p.ink(DARK).box(SL - 0.2, SR + 0.2, F, F + 0.22, z + 0.7, z + 0.82, "d").box(SL - 0.2, SR + 0.2, F, F + 0.22, z - 0.82, z - 0.7, "d"); }
    // Doors on both sides, a bench, and lattice with a lamp behind it.
    for (const [x, yaw] of [[ML, PI / 2], [MR, -PI / 2]] as const) p.at(x, 0, -6.5, yaw, () => {
      screen(p, -4.8, -2.4, F, HEAD - 0.4, 0.04, d); screen(p, 2.4, 4.8, F, HEAD - 0.4, 0.04, d);
      p.ink(WALNUT, M.plank).box(-1.2, 1.2, F, F + 3.7, 0, 0.12, "bd"); p.ink(LATTICE).box(-1.4, -1.2, F, F + 3.9, 0, 0.22, "bd").box(1.2, 1.4, F, F + 3.9, 0, 0.22, "bd").box(-1.2, 1.2, F + 3.7, F + 3.9, 0, 0.22, "b");
      if (!fine) return;
      p.ink(DARK).box(-0.03, 0.03, F, F + 3.7, 0.12, 0.14, "b"); for (const e of [-0.62, 0.62]) for (const [a, b] of [[0.3, 1.3], [1.6, 3.4]] as const) p.ink(LATTICE).box(e - 0.42, e + 0.42, F + a, F + b, 0.12, 0.19, "bd").ink(WALNUT, M.jali, { phase: 40, line: 1 }).face(e - 0.3, e + 0.3, F + a + 0.12, F + b - 0.12, 0.21);
      p.ink(C.brass, M.iron); for (const e of [-0.14, 0.14]) p.lathe([[0.02, -0.12], [0.1, 0], [0.02, 0.12]], e, F + 1.75, 0.2, 5, true);
    });
    // A curtain in two halves hangs over the way in.
    for (const [a, b] of [[-0.9, 0.25], [0.35, 1.5]] as const) { const n = fine ? 5 : 2; p.ink(ORANGE, M.cloth); for (let i = 0; i < n; i++) { const u = a + ((b - a) * i) / n, v = a + ((b - a) * (i + 1)) / n, k = (j: number) => ZF + 0.05 + (j % 2) * 0.12; for (const f of [1, -1]) { const [l, r, kl, kr] = f > 0 ? [u, v, k(i), k(i + 1)] : [v, u, k(i + 1), k(i)]; p.quad(l, F + 2.75, kl, r, F + 2.75, kr, r, HEAD, ZF + 0.1, l, HEAD, ZF + 0.1); } } }
    if (fine) { p.ink(CREAM, M.paint, { line: 1 }).lathe([[0.42, 0], [0.42, 0.02]], 0.3, F + 3.6, ZF + 0.2, 10, false); for (const [x, z] of [[0.4, -4], [0.4, -9.2], [-4.7, -4], [-4.7, -9.2]] as const) lantern(p, x, F + 2.9, z, 1.1, C.glow, 0.6); }
    p.ink(CEDAR).box(ML, MR, HEAD - 0.06, HEAD + 0.24, ZF - 0.1, ZF + 0.2, "").box(ML, MR, HEAD - 0.06, HEAD + 0.24, ZB - 0.2, ZB + 0.1, "");
    steps(p, -1, 1.7, 1, 0.1, F, PALE, M.block, 0.62);
  }
  /** The city side: bedrooms, a long table, and a deck from end to end. */
  function back() {
    transom(XL, ML, ZB); transom(MR, XR, ZB);
    const wood = seen("#c08a58"), ply = { frame: DARK, walls: wood, floor: seen("#8a5636"), dark: true };
    p.at(0, 0, 0, PI, () => {
      const Z = -ZB;
      glassWall(p, out, -20.4, -14.6, F, HEAD, Z, d, { ...ply, room: "bed", seed: 16, people: 0, hue: 0, curtain: CREAM });
      glassWall(p, out, -14.4, -8.6, F, HEAD, Z, d, { ...ply, room: "bed", seed: 23, people: 1, hue: 1, curtain: CREAM });
      glassWall(p, out, -8.4, -2.2, F, HEAD, Z, d, { ...ply, room: "dining", seed: 11, people: 1, hue: 0 });
      glassWall(p, out, 6.2, 12.4, F, HEAD, Z, d, { ...ply, room: "kitchen", seed: 15, people: 1, hue: 0 });
      glassWall(p, out, 12.6, 20.9, F, HEAD, Z, d, { ...ply, room: "lounge", seed: 29, people: 1, hue: 1 });
      if (near) { for (const [x, k] of [[-20.4, 0], [-14.4, 0], [-10.6, 1], [-5, 0], [6.2, 0], [15.4, 1], [18.2, 0]] as const) screen(p, x, x + 2.1, F, HEAD - 0.1, Z + 0.12 + k * 0.16, d); p.ink(CEDAR).box(-20.5, -2, HEAD - 0.12, HEAD - 0.02, Z, Z + 0.5, "b").box(6, 21, HEAD - 0.12, HEAD - 0.02, Z, Z + 0.5, "b"); }
    });
    if (!near) return;
    // The rail stands open where the bridge to the tea room begins and where the stream leaves.
    for (const [a, b] of [[-21.9, TX - 1.4], [TX + 1.4, SL], [SR, 9.6], [9.6, 20.8]] as const) rail(p, a, -19.25, b, -19.25, F, 1.15, CEDAR, d, "log");
    rail(p, -21.85, -19.2, -21.85, 0.9, F, 1.15, CEDAR, d, "log"); rail(p, 20.75, -19.2, 20.75, -11.8, F, 1.15, CEDAR, d, "log");
    sofas(p, d, out, -9.4, F, -14.4, PI, { w: 5, sides: "right", cloth: CREAM, base: CEDAR, pillows: [ORANGE, C.teal, C.mustard], people: 1, seed: 6 });
    lounger(p, d, 13.4, F, -16.6, PI + 0.12, CREAM, CEDAR, ORANGE); lounger(p, d, 16, F, -16.6, PI - 0.08, CREAM, CEDAR, C.teal);
    // A wide wooden bed with bolsters, to lie on and look at the city.
    p.ink(CEDAR, M.plank); box(p, 4.4, F, -17, 4.2, 0.5, 2.5); p.ink(C.crimson, M.cloth); box(p, 4.4, F + 0.5, -17, 3.9, 0.16, 2.2); p.ink(ORANGE, M.cloth); for (const e of [-1, 1]) p.rod(4.4 + e * 1.7, F + 0.86, -17.9, 4.4 + e * 1.7, F + 0.86, -16.1, 0.26);
  }

  /* ---- the garage under the grass, and the gate ---- */
  function garageWing() {
    const z = 9.4, T = 5, x0 = 8.6, x1 = 20.9;
    garage(p, d, 14.9, 0.05, z, [{ w: 5.2, open: true, style: "slat" }, { w: 5.2, style: "slat" }], { h: 4.1, gap: 0.9, paint: CEDAR, trim: DARK, inside: PALE, deep: 10.4, seed: 3, wall: [x0, x1, T - 0.2, STONE, M.block] });
    p.ink(STONE, M.block).flat([[x1, 0], [24, 0], [x1, T - 0.1]], z); p.at(x0, 0, 0, -PI / 2, () => p.face(ZF, z, 0, T, 0));
    // Grass on top that runs down to the ground on the right.
    p.ink(MOSS, M.lawn).slab(x0 - 0.5, x1, ZF, z + 0.9, T).quad(x1, T, z + 0.1, 24.2, 0, z + 0.1, 24.2, 0, ZF - 2, x1, T, ZF - 2); p.at(0, 0, 0, PI, () => p.flat([[-24.2, 0], [-x1, 0], [-x1, T]], 2 - ZF));
    p.ink(CEDAR, M.plank).box(x0 - 0.5, x1 + 0.1, T - 0.45, T + 0.12, z + 0.9, z + 1.06, "").box(x0 - 0.66, x0 - 0.5, T - 0.45, T + 0.12, ZF, z + 1.06, "");
    if (!near) return;
    p.ink(HONEY, M.plank, { hollow: 0.1 }).slab(x0 - 0.5, x1, z, z + 0.9, T - 0.35, true);
    // A sheet of water slides out of a slot in the stone and into the pond.
    p.at(x0, 0, 5.6, -PI / 2, () => { p.ink(PALE, M.block).box(-1.9, 1.9, 3.5, 3.72, 0, 0.6, "b"); fall(p, -1.6, 1.6, LEVEL, 3.72, 0.55, d, 0.35); });
    if (!fine) return;
    for (const [x, w, l, k] of [[10, 2.2, 1.5, 1], [15.2, 1.8, 1, 2], [19.6, 2.6, 1.9, 3]] as const) drape(p, x, T + 0.1, z + 1.09, w, l, k % 2 ? MOSS : C.leaf, k);
    p.at(x0 - 0.68, 0, 0, -PI / 2, () => { drape(p, 1.6, T + 0.1, 0, 2.6, 2, MOSS, 7); drape(p, 8.6, T + 0.1, 0, 1.8, 1.4, C.leaf, 8); });
    for (const [i, [x, q]] of ([[10, 7.6], [11.2, 5], [13, 8.2], [12.4, 3.6], [15.2, 6], [16.6, 8.4], [17.4, 4.6], [19.2, 7], [19.6, 3.8], [14.4, 4.2], [9.4, 3.4], [18.4, 9]] as const).entries()) p.ink([ORANGE, CREAM, C.mustard, C.rose][i % 4]!, M.paint, { line: 1 }).lathe([[0.02, 0], [0.24, 0.24], [0.02, 0.34]], x, T, q, 5, false);
    for (const [i, [x, q, r]] of ([[21.8, 6, 1.1], [22.6, 1.6, 1.3], [23.3, 8, 0.8]] as const).entries()) boulder(p, x, max(0, T * (1 - (x - x1) / 3.3)) - 0.3, q, r, r * 0.9, d, i + 40, 0.6, MOSS, STONE);
  }
  /** A gate with a roof of its own. Its two lattice leaves stand open. */
  function gate() {
    const z = GATE.z;
    sweep(p, GATE, d, { cuts: near ? [-1, -0.8, -0.4, 0, 0.4, 0.8, 1] : [-1, 0, 1], rows: near ? [0, 0.35, 0.7, 1] : [0, 1], soffit: 0, ridge: 0.18 });
    for (const x of [9.1, 18.9]) pillar(p, x, z, 0, 0.7, 5.5, d, 0.36);
    p.ink(CEDAR, M.plank).box(7.8, 20.2, 4.85, 5.25, z - 0.18, z + 0.18, "");
    // The nameplate on a slab of stone.
    p.ink(STONE, M.block).box(1, 8.4, -2, 2.75, z - 0.3, z + 0.35, near ? "d" : "dlr");
    if (!near) return;
    p.ink(PALE, M.block).box(0.85, 8.55, 2.75, 2.95, z - 0.45, z + 0.5, ""); board(p, out, "home_pavilion", 4.7, 1.72, z + 0.35, 6.3, DARK, 0.12);
    p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).face(9.4, 18.6, 5.25, 5.75, z + 0.06); p.at(0, 0, 0, PI, () => p.face(-18.6, -9.4, 5.25, 5.75, -z + 0.06));
    for (const e of [-1, 1]) { p.at(14 + e * 4.55, 0.1, z - 0.4, e < 0 ? 1.35 : PI - 1.35, () => { screen(p, 0.05, 4.1, 0.1, 3.7, 0, d); p.at(4.15, 0, 0, PI, () => screen(p, 0.05, 4.1, 0.1, 3.7, 0, d)); }); if (fine) lantern(p, 14 + e * 3.7, 3.3, z + 0.2, 1.25, C.glow, 0.7); else p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0], [0.3, 0.3], [0.02, 0.8]], 14 + e * 3.7, 3.4, z + 0.2, 4, true); }
  }

  /* ---- the tea room ---- */
  function tea() {
    const E = 5.35, R = TH + 1.3, rise = 3.7, V = fine ? [0, 0.2, 0.42, 0.68, 1] : near ? [0, 0.4, 1] : [0, 1], U = fine ? [-1, -0.7, 0, 0.7, 1] : [-1, 0, 1];
    const at = (u: number, v: number, o = 0): V3 => [u * R * v, E + rise * max(0, 1 - v) ** 1.45 + 0.75 * Math.abs(u) ** 3 * v * v + o, R * v];
    p.at(TX, 0, TZ, 0, () => {
      for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => {
        for (let i = 0; i < U.length - 1; i++) {
          const [a, b] = [U[i]!, U[i + 1]!];
          for (let k = 0; k < V.length - 1; k++) p.ink(SHINGLES[(k + i) % 3]!, M.roof).quad(...at(a, V[k + 1]!, fine ? 0.12 : 0), ...at(b, V[k + 1]!, fine ? 0.12 : 0), ...at(b, V[k]!), ...at(a, V[k]!));
          if (near) { p.ink(CEDAR).quad(...at(a, 1, -0.3), ...at(b, 1, -0.3), ...at(b, 1, 0.12), ...at(a, 1, 0.12)); p.ink(HONEY, M.plank, { hollow: 0.12 }).quad(...at(b, 1, -0.28), ...at(a, 1, -0.28), ...at(a, 0.6, -0.4), ...at(b, 0.6, -0.4)); }
        }
        if (near) { p.ink(VERDIGRIS, M.iron); for (let k = 0; k < V.length - 1; k++) p.rod(...at(1, max(0.02, V[k]!), 0.12), ...at(1, V[k + 1]!, 0.18), 0.13); }
        // Rail and hanging lattice on every side but the one with the bridge, which is +z.
        const open = yaw === 0;
        p.ink(CEDAR, M.plank).box(-TH, TH, E - 0.55, E - 0.2, TH - 0.14, TH + 0.14, near ? "" : "db"); p.ink(DECK, M.plank).box(-TH - 0.4, TH + 0.4, F - 0.35, F, 0, TH + 0.4, "dbl" + (near ? "r" : "r"));
        if (!near) return;
        p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).face(-TH, TH, E - 1.35, E - 0.55, TH + 0.02); p.at(0, 0, 0, PI, () => p.face(-TH, TH, E - 1.35, E - 0.55, -TH + 0.02));
        if (open) return;
        p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).face(-TH, TH, F + 0.1, F + 1.05, TH + 0.03); p.at(0, 0, 0, PI, () => p.face(-TH, TH, F + 0.1, F + 1.05, -TH + 0.03));
        p.ink(CEDAR).box(-TH, TH, F + 1.05, F + 1.2, TH - 0.12, TH + 0.16, ""); p.ink(CEDAR, M.plank).box(-TH + 0.2, TH - 0.2, F, F + 0.5, TH - 1.1, TH - 0.1, "df"); p.ink([ORANGE, C.crimson, C.teal, ORANGE][Math.round(yaw / (PI / 2)) & 3]!, M.cloth).box(-TH + 0.25, TH - 0.25, F + 0.5, F + 0.64, TH - 1.1, TH - 0.12, "d");
      });
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        pillar(p, a * TH, b * TH, F, F + 0.05, E - 0.2, d, 0.2);
        // Stilts of whole trunks, braced crosswise, far down to the rock.
        p.ink(DARK, M.plank); const deep = b < 0 ? -13 : -3.5; timber(p, [a * (TH - 0.2), deep, b * (TH - 0.4)], [a * (TH - 0.4), F - 0.3, b * (TH - 0.6)], [0.24, 0, 0], [0, 0, 0.24], false);
      }
      if (near) { p.ink(CEDAR, M.plank); for (const a of [-1, 1]) { timber(p, [a * (TH - 0.3), -6.4, -TH + 0.4], [a * (TH - 0.4), F - 0.5, TH - 0.7], [0.12, 0, 0], [0, 0.14, 0], false); timber(p, [a * (TH - 0.2), -6.5, -TH + 0.4], [-a * (TH - 0.4), F - 0.6, -TH + 0.5], [0, 0.14, 0], [0, 0, 0.1], false); } p.box(-TH, TH, -6.8, -6.4, -TH + 0.25, -TH + 0.55, ""); }
      p.ink(DARK).slab(-TH - 0.4, TH + 0.4, -TH - 0.4, TH + 0.4, F - 0.35, true);
      khatamband(p, -TH, TH, -TH, TH, E - 0.22, d, 1.7);
      p.ink(C.brass, M.iron).lathe([[0.3, 0], [0.42, 0.3], [0.14, 0.62], [0.24, 0.95], [0.08, 1.25], [0.13, 1.5], [0.01, 2.5]], 0, E + rise - 0.1, 0, fine ? 8 : 4, true);
      if (!near) return;
      // A low table with a samovar and cups of pink tea.
      p.ink(WALNUT, M.plank); box(p, 0, F + 0.62, -0.4, 2.2, 0.14, 1.5, ""); box(p, 0, F, -0.4, 1.6, 0.62, 0.9);
      p.ink(C.copper).lathe([[0.3, 0], [0.16, 0.14], [0.38, 0.42], [0.42, 0.8], [0.24, 1.1], [0.14, 1.16], [0.18, 1.4]], -0.3, F + 0.76, -0.4, fine ? 9 : 6, true);
      if (!fine) return;
      for (const [x, z] of [[0.4, -0.1], [0.6, -0.7], [-0.8, 0]] as const) { p.ink(CREAM).lathe([[0.08, 0], [0.17, 0.16]], x, F + 0.76, z, 7, true); p.ink(seen("#d98a86"), M.paint, { line: 0 }).lathe([[0.15, 0.14], [0.01, 0.14]], x, F + 0.76, z, 6, false); }
      person(p, out, 1.2, F, -TH + 0.75, 0.1, 711, 1, "kameez"); person(p, out, -TH + 0.75, F, -0.6, PI / 2, 719, 1, "elder"); person(p, out, TH - 0.75, F, 0.4, -PI / 2, 727, 1, "dupatta");
    });
    // The covered bridge.
    const zA = -19.4, zB = TZ + TH + 0.4, zm = (zA + zB) / 2, half = (zA - zB) / 2;
    p.ink(DECK, M.plank).box(TX - 1.35, TX + 1.35, F - 0.3, F, zB, zA, "fb");
    p.at(TX, 0, zm, PI / 2, () => {
      sweep(p, { x: 0, z: 0, long: half + 0.1, prow: 0.35, deep: 2, eave: F + 3.35, rise: 1.15, lift: 0.3 }, d, { cuts: near ? [-1, -0.5, 0, 0.5, 1] : [-1, 1], rows: near ? [0, 0.5, 1] : [0, 1], soffit: 0, ridge: 0.13 });
      if (!near) return;
      for (const e of [-1, 1]) { for (const x of [-half + 0.3, 0, half - 0.3]) { p.ink(POST).box(x - 0.11, x + 0.11, F, F + 3.5, e * 1.25 - 0.11, e * 1.25 + 0.11, "ud"); } p.ink(CEDAR).box(-half, half, F + 3.2, F + 3.42, e * 1.25 - 0.1, e * 1.25 + 0.1, "").box(-half, half, F + 1.05, F + 1.17, e * 1.25 - 0.09, e * 1.25 + 0.09, ""); p.ink(LATTICE, M.jali, { phase: 40, line: 1 }).box(-half, half, F + 0.1, F + 1.05, e * 1.25 - 0.04, e * 1.25 + 0.04, "udlr"); }
      if (fine) lantern(p, 0, F + 2.6, 0, 0.9, C.glow, 0.5);
    });
  }

  /* ---- the garden ---- */
  function garden() {
    oldTree(p, -17.2, 0, 14.6, 0.5, d);
    if (!near) return;
    // Its mound of moss, and stones in the raked gravel.
    p.ink(MOSS, M.lawn).lathe([[2.9, 0.05], [2.3, 0.35], [1.1, 0.6], [0.02, 0.65]], -17.4, 0, 14.6, fine ? 13 : 7, false);
    const rocks: [number, number, number, number][] = [[-8.4, 15.4, 1.1, 1.5], [-7, 14.8, 0.7, 0.7], [0.6, 16.4, 0.9, 0.8], [-13, 17.2, 0.8, 0.6]];
    for (const [i, [x, z, r, h]] of rocks.entries()) boulder(p, x, 0.05, z, r, h, d, i + 11, 0.4, MOSS, STONE);
    for (const [i, [x, z, r, h]] of ([[-22.6, 11.6, 1, 0.9], [-19.4, 11.8, 0.8, 0.7], [-14.2, 11.9, 0.9, 0.6], [7.6, 11.6, 0.9, 1.1], [-22.8, 1.6, 0.8, 0.9], [1.2, 12, 0.6, 0.5]] as const).entries()) if (fine || i % 2 === 0) boulder(p, x, 0.1, z, r, h, d, i + 21, 0.5, MOSS, STONE);
    for (const [x, z, s] of [[6.6, 16.6, 1.15], [-9.8, 13, 1], [-21.8, 16.4, 1.2]] as const) stoneLamp(p, x, 0.05, z, s, d);
    bush(p, -20.8, 0.3, 15.4, 1.3, C.dark, d); bush(p, -14.6, 0.05, 15.8, 1, C.leaf, d); bush(p, 8, 0.05, 17.4, 1.1, C.dark, d); bush(p, 22.4, 0.05, 16.6, 1.5, C.dark, d); bush(p, 22.6, 0.05, 13, 1.2, MOSS, d);
    if (fine) raked(rocks);
  }
  /** Lines drawn with a rake: long waves, and rings round the stones. */
  function raked(rocks: [number, number, number, number][]) {
    p.ink(RAKED, M.paint, { line: 0 });
    const free = (x: number, z: number) => rocks.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 1.15) && Math.hypot(x + 17.4, z - 14.6) > 3.1 && Math.hypot(x - 6.6, z - 15.4) > 2.1 && Math.hypot(x - 5, z - 13.2) > 1.3;
    for (let k = 0; k < 10; k++) { const Z = (x: number) => 12.7 + k * 0.6 + 0.16 * sin(x * 0.55 + k * 0.15); for (let x = -23.2; x < 8; x += 1.3) { const u = min(8.4, x + 1.3); if (!free((x + u) / 2, Z(x))) continue; p.quad(x, 0.08, Z(x) + 0.05, u, 0.08, Z(u) + 0.05, u, 0.08, Z(u) - 0.05, x, 0.08, Z(x) - 0.05); } }
    for (const [x, z, r] of rocks) for (const g of [0.35, 0.72]) for (let i = 0; i < 12; i++) { const q = (j: number, e: number): V3 => [x + cos((j / 12) * 2 * PI) * (r + g + e), 0.085, z - sin((j / 12) * 2 * PI) * (r + g + e)]; if (q(i, 0)[2] > 18.6) continue; p.quad(...q(i, -0.05), ...q(i, 0.05), ...q(i + 1, 0.05), ...q(i + 1, -0.05)); }
  }
  function life() {
    if (!fine) return;
    person(p, out, 0.9, F, 0.2, 0.3, 733, 8, "kameez"); person(p, out, -12.6 + 1.5, LEVEL - 0.02, 5.8, 1.36 + PI, 739, 1, "dupatta");
    person(p, out, -3.4, 0.08, 15.6, 1.2, 743, 7, "youth"); person(p, out, 7.8, F, -18.3, PI + 0.3, 751, 3, "office"); person(p, out, -18.8, F, 0.2, 0.2, 757, 5, "sadri");
    // The rake in their hands.
    p.ink(HONEY); timber(p, [-2.9, 1.5, 15.7], [-1.4, 0.12, 16.2], [0.04, 0, 0], [0, 0.04, 0.02], false); box(p, -1.35, 0.08, 16.2, 0.16, 0.14, 1);
  }
};
