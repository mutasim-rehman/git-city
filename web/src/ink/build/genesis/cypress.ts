import { C, M, PI, around, box, cafeTable, circle, cos, festoon, fire, framed, hole, hood, lantern, person, reveal, round, seen, sin, spread, steps, tube, wall, type Draw, type V3 } from "../places/kit";
import { balustrade, boxBall, climber, cutWall, dining, drape, fall, garage, gateway, hatChimney, ironBalcony, lounger, pergola, pool, rubble, sofas, tiled, tileSlope } from "./kit";

/**
 * Cypress Hall: a wine estate that grew over the years. A square stone tower with an open
 * loggia stands between an ochre house with an arcade, a kitchen wing of field stone and
 * a coach house. Water runs from the terrace wall into a long stone pool, and vines climb
 * the slope beside it. The house looks over the road to the city.
 */
const OCHRE = seen("#e2a34f"), UMBER = seen("#cf8a48"), ROUGH = seen("#bd9c76"), PALE = seen("#efdab2"), SHUT = seen("#3d7463"), WALNUT = seen("#7b4a2c"), COTTO = seen("#cc8a66"), SETTS = seen("#c39a78"), GRAVEL = seen("#dcc199"), GRASS = seen("#8a9440"), LAVENDER = seen("#7d63a8"), RUST = seen("#b3593a"), SOIL = seen("#b98a5c");
const TILE = seen("#2f7f86"), VINE = [seen("#4c6a2c"), seen("#6f8a38"), seen("#94a548")], LEMON = seen("#e9b93a"), GRAPE = seen("#5b3568");
/** Where the lemon pots stand: x, z and a number that turns the fruits. The layout plants a crown in each. */
const LEMONS = [[-14, 10.4, 1], [5.6, 10.4, 3], [-7.4, 17.3, 5], [-1.8, 17.3, 8]] as const;
/** Height of the terrace and of the main floor above the garden. */
const F = 3.2;

export const cypress: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  grounds();
  terrace();
  p.at(-4, F, -18, 0, house);
  p.at(-4, F, -5, 0, arcade);
  p.at(11, 0, -14, 0, tower);
  p.at(-22.6, 0.06, -12, 0, kitchen);
  p.at(25.3, 0, -18, 0, coachHouse);
  vineyard();
  hillWall();
  gateway(p, out, d, { x: 20, z: 28.7, name: "home_cypress", left: -36, right: 36, wall: near ? ROUGH : PALE, trim: PALE, cap: "tiles", roof: RUST, h: 5, low: 1.2 });
  if (!near) return;
  garden();
  court();
  if (fine) people();

  function grounds() {
    p.ink(GRASS, M.lawn); spread(p, -36, 36, -30, 30, 0.02);
    p.ink(SETTS, M.yard).slab(16, 24, 12, 30, 0.05); spread(p, 8.4, 35.4, -12, 12, 0.05);
    p.ink(COTTO, M.paving).slab(-17, 8.4, 2, 15.2, 0.05).slab(-32, -15, -3, 7.2, 0.055);
    if (!near) return;
    p.ink(GRAVEL, M.earth).slab(-6.2, -3, 15.2, 27.6, 0.045).slab(-17, 15.5, 20.2, 22.6, 0.05);
    p.ink(PALE, M.block).box(15.5, 16, 0, 0.18, 12.4, 27.6, "db").box(24, 24.5, 0, 0.18, 12.4, 27.6, "db").box(8.4, 16, 0, 0.18, 12, 12.4, "db").box(24, 35.4, 0, 0.18, 12, 12.4, "db").box(-17, 8.4, 0, 0.14, 15.2, 15.6, "db");
  }

  /** The terrace on its wall of field stone. Water falls from three tiled niches into the pool, and a stair climbs on either side. */
  function terrace() {
    const xs = [-9.4, -4.3, 0.8];
    p.ink(ROUGH, near ? M.crag : M.block, { phase: 0 });
    if (near) {
      const niches = xs.map((x) => hole("round", x, 2.6, 0.5, 1.45, 1.25, fine ? 6 : 3));
      rubble(p, -15.6, 7, 0, F, niches, 2); p.at(7, 0, -4.5, PI / 2, () => rubble(p, -6.5, 6.5, 0, F)); p.at(-15.6, 0, -0.5, -PI / 2, () => rubble(p, -2.5, 2.5, 0, F));
      for (const g of niches) { hood(p.ink(PALE, M.block), g, 0.32, 2, 2.14, 0.95, fine); reveal(p.ink(PALE, M.block, { hollow: 0.05 }), g, 1.2, 2, true); p.ink(TILE, M.block).face(g.x - 1.3, g.x + 1.3, 0.5, 2.75, 1.2); }
    } else p.box(-15.6, 7, 0, F, -11, 2, "dbu");
    p.ink(COTTO, M.paving).slab(-15.6, 7, -11, 2, F + 0.02);
    const level = pool(p, -11.7, 3.1, 2.9, 10.4, 0.05, d, { rim: PALE, tile: TILE, lip: 0.42, steps: "f" });
    if (!near) { for (const x of xs) p.ink(TILE).face(x - 1.2, x + 1.2, 0.5, 2.5, 2.03); return void p.ink(PALE, M.block).box(-12.4, 3.8, F, F + 1.1, 1.6, 2, "d"); }
    p.ink(PALE, M.block).box(-12.5, 3.9, F - 0.14, F + 0.12, 1.4, 2.3, "d");
    for (const e of [-15.5, 4]) { steps(p, e, e + 3, 2, 0, F, PALE, M.block, 0.6); p.ink(ROUGH, M.block).box(e + (e < 0 ? 3 : -0.4), e + (e < 0 ? 3.4 : 0), 0, 0.9, 2.2, 8.7, "db"); }
    balustrade(p, [-12.3, F + 0.1, 1.86], [3.7, F + 0.1, 1.86], d, { paint: PALE, h: 1.05, every: 5.3, top: "ball" });
    for (const x of xs) {
      // A bearded face that spits into the pool.
      if (fine) p.ink(PALE).lathe([[0.02, 1.5], [0.4, 1.66], [0.46, 2], [0.3, 2.3], [0.02, 2.36]], x, 0, 1.24, 7, true, -PI / 2, PI); p.ink(PALE, M.block).box(x - 0.24, x + 0.24, 1.44, 1.6, 1.2, 2.5, "b");
      fall(p, x - 0.2, x + 0.2, level, 1.46, 2.5, d, 0.35); p.shine(x, 0.4, 2.9, 4.2, 0.9, 0);
    }
  }

  /** The main house: two floors under a wide hipped roof, with a painted frieze below the eaves. */
  function house() {
    around(p, 11, 7, (W, D, i) => {
      if (!near) return void p.ink(OCHRE, M.panesPlaster, { phase: 2 + (3 << 3) }).quad(-W, 0, D, W, 0, D, W, 10.6, D, -W, 10.6, D, [0, 0, 5, 0, 5, 2, 0, 2]);
      if (i === 0) {
        cutWall(p, -W, W, 0, 6.3, D, d, [-8.8, 0, 8.8].map((x, k) => ({ x, w: 2.6, foot: 0.06, h: 2.7, rise: 1.3, wood: WALNUT, phase: 31 + k * 35, cols: 2, rows: 4 })), { paint: UMBER, trim: PALE, band: 0.3, deep: 0.45 });
        cutWall(p, -W, W, 6.3, 10.6, D, d, [-8.8, -4.4, 0, 4.4, 8.8].map((x, k) => ({ x, w: 1.5, foot: 7.3, h: 2.1, wood: WALNUT, phase: [66, 12, 101, 136, 7][k]!, cols: 2, rows: 3, shut: SHUT })), { paint: OCHRE, trim: PALE, deep: 0.35 });
      } else {
        p.ink(OCHRE, M.plaster, { phase: 122 }).face(-W, W, 0, 10.6, D);
        for (const x of i === 2 ? [-6.4, 0, 6.4] : i === 1 ? [4.6] : [-3.4, 3]) framed(p, x, 7.3, 1.5, 2.1, D, { trim: PALE, wood: WALNUT, cols: 2, rows: 3, phase: 31 + i * 35, shut: SHUT });
      }
      p.ink(PALE, M.block).box(-W - 0.1, W + 0.1, 6.2, 6.5, D, D + 0.14, "b").box(-W - 0.25, W + 0.25, 10.2, 10.5, D, D + 0.28, "b"); p.ink(RUST).box(-W, W, 9.72, 10.2, D, D + 0.07, "bu");
      if (fine && i !== 2) { p.ink(PALE, M.paint, { line: 1 }); const n = round(W / 0.75); for (let k = 0; k < n; k++) { const x = -W + ((k + 0.5) * 2 * W) / n; p.flat([[x - 0.34, 9.96], [x, 9.82], [x + 0.34, 9.96], [x, 10.1]], D + 0.09); } }
    });
    tiled(p, 11, 7, 10.6, 2.8, 1.25, d, { hip: 8.25, rafters: true, seed: 3 });
    if (near) hatChimney(p, -6.4, -3, 1.5, 10.6, 14.6, d, OCHRE); else box(p, -6.4, 10.6, -3, 1.5, 4, 1.5);
  }

  /** Five round arches on stone columns, a lean-to roof and lanterns in every bay. */
  function arcade() {
    const xs = [-8.8, -4.4, 0, 4.4, 8.8], S = 2.75, top = 5;
    tileSlope(p, [-11.5, top - 0.24, 0.95], [11.6, top - 0.24, 0.95], [11.6, 6.5, -6], [-11.5, 6.5, -6], d, 8);
    if (!near) {
      p.ink(OCHRE).face(-11, 11, S + 1, top, 0); p.ink(C.bark, M.glass, { phase: 31 }).quad(-11, 0, -1.2, 11, 0, -1.2, 11, S + 1, -1.2, -11, S + 1, -1.2, [0, 0, 5, 0, 5, 2, 0, 2]);
      p.ink(PALE); for (let i = 0; i < 6; i++) p.box(-11 + i * 4.3, -10.5 + i * 4.3, 0, S + 1, -0.5, 0, "udb");
      for (const x of [-6.6, 2.2]) p.shine(x, 0.4, 0, 9, 1, 1); return;
    }
    const holes = xs.map((x) => hole("round", x, 3.5, S, S, 1.6, fine ? 6 : 3));
    p.ink(OCHRE, M.plaster, { phase: 122 }); wall(p, -11, 11, S, top, holes, 0);
    for (const g of holes) { hood(p.ink(PALE, M.block), g, 0.3, 0, 0.12, 0, fine); reveal(p.ink(PALE, M.paint, { hollow: 0.05 }), g, -0.7, 0, false); }
    p.ink(PALE, M.block).box(-11.2, 11.3, top - 0.3, top - 0.02, 0, 0.2, "b");
    // Columns with a belly, a collar and a block on top.
    for (let i = 0; i <= 5; i++) { const x = -11 + i * 4.4 + (i === 0 ? 0.4 : i === 5 ? -0.4 : 0); p.ink(PALE, M.block); box(p, x, 0, -0.35, 0.95, 0.34, 0.95); p.ink(PALE).lathe(fine ? [[0.42, 0.34], [0.36, 0.54], [0.28, 2.16], [0.36, 2.24], [0.46, 2.5]] : [[0.36, 0.34], [0.28, 2.4]], x, 0, -0.35, fine ? 8 : 5, fine); box(p, x, S - 0.26, -0.35, 1, 0.26, 0.9, ""); }
    // The open end towards the front door, and the boards overhead.
    p.at(11, 0, -3, PI / 2, () => { const g = hole("round", 0.3, 3.8, 0.02, S, 1.7, fine ? 6 : 3); p.ink(OCHRE, M.plaster, { phase: 122 }); wall(p, -3, 3, 0.02, top, [g], 0); p.quad(-3, top, 0, 3, top, 0, 3, 6.4, 0, -2.6, top + 0.02, 0); hood(p.ink(PALE, M.block), g, 0.3, 0, 0.1, S, false); reveal(p.ink(PALE), g, -0.6, 0, false); });
    p.ink(C.pale, M.plank, { glow: 0.2 }).slab(-11, 11, -6, -0.7, 4.85, true);
    if (fine) { p.ink(WALNUT); for (let i = 0; i < 10; i++) p.box(-9.9 + i * 2.2 - 0.1, -9.9 + i * 2.2 + 0.1, 4.56, 4.85, -6, -0.7, "ufb"); }
    p.at(-11, 0, -3, -PI / 2, () => p.ink(OCHRE, M.plaster, { phase: 122 }).face(-3, 3, 0, top, 0).quad(-3, top, 0, 3, top, 0, 3, top + 0.02, 0, -3, 6.4, 0));
    if (fine) for (const x of xs) glow(x, 3.4, -2.6, 0.26, 4.8);
    for (const x of [-9.4, -4.4, 0, 4.4]) { p.shine(x, 0.2, -2, 7, 1.1, 1); p.shine(x, 5.6, 1.6, 6, 0.9, 0); }
    if (fine) { p.ink(C.wood, M.plank).box(-5.9, -2.9, 0.5, 0.66, -5.9, -5.2, "b"); for (const x of [-5.6, -3.2]) p.box(x - 0.1, x + 0.1, 0, 0.5, -5.8, -5.3, "ud"); for (const [x, c] of [[4.4, C.teal], [-4.4, C.rust]] as const) { p.ink(PALE).plate(circle(x, 2.7, 0.8, 14), -5.98, -5.9); p.ink(c).flat(circle(x, 2.7, 0.62, 12), -5.88); p.ink(C.mustard).flat(circle(x, 2.7, 0.26, 8), -5.86); } }
    climber(p, 6.4, 11.5, 2, 5.5, 0.16, d, { hue: "magenta", seed: 5, deep: 0.8, over: 1.6, stems: [10.5], hang: 0.9 });
  }

  /** The tower. The front door is at its foot, the loggia at the top sees every road into the city. */
  function tower() {
    const T = 3.8, S = 18.2, L = 23, bow = S + 3, twin = [-0.85, 0.85];
    if (!near) {
      around(p, T, T, (W, D) => { p.ink(ROUGH, M.panesBlock, { phase: 1 + (6 << 3) }).quad(-W, 0, D, W, 0, D, W, S, D, -W, S, D, [0, 0, 1, 0, 1, 3, 0, 3]); p.ink(OCHRE).face(-W, W, S, L, D).ink(C.amber, M.glass, { phase: 31 }).face(-W + 0.8, W - 0.8, S + 1.3, L - 0.7, D + 0.04); });
      tiled(p, T, T, L, 2.3, 1.2, d, { hip: 5 });
      p.ink(PALE, M.block).box(-2.8, 2.8, 0, F, 3.8, 8, "db").quad(-2.8, 0, 13, 2.8, 0, 13, 2.8, F, 8, -2.8, F, 8);
      for (const [y, z, r] of [[F, 6, 9], [S, 0, 7]] as const) p.shine(0, y, z, r, 1.2, 1);
      return p.shine(12, 0, 15, 9, 0.8, 1);
    }
    around(p, T, T, (W, D, i) => {
      const stone = (k: number) => p.ink(ROUGH, M.crag, { phase: [0, 75, 56, 19][(i + k) % 4]! });
      const opened = (g: ReturnType<typeof hole>, phase: number, cols: number, rows: number) => {
        const top = g.head[g.head.length >> 1]![1], l = g.x - g.w / 2, r = g.x + g.w / 2;
        hood(p.ink(PALE, M.block), g, 0.24, D, D + 0.12, fine ? g.head[0]![1] - g.foot : 0, fine); reveal(p.ink(PALE, M.paint, { hollow: 0.06 }), g, D - 0.5, D);
        p.ink(WALNUT, M.glass, { phase }).quad(l, g.foot, D - 0.5, r, g.foot, D - 0.5, r, top, D - 0.5, l, top, D - 0.5, [0, 0, cols, 0, cols, rows, 0, rows]);
      };
      const door = hole("round", 0, 3, F, F + 3, 1.5, fine ? 7 : 3), room = hole("round", 0, i ? 1.3 : 1.9, i ? 10.9 : 10.3, 12.4, i ? 0.65 : 0.95, fine ? 5 : 2), slits = twin.map((x) => hole("round", x, 0.95, 15, 16.2, 0.48, fine ? 4 : 2));
      stone(0); rubble(p, -W, W, 0, 9.6, i ? [] : [door], D); stone(1); rubble(p, -W, W, 9.6, 14.2, i === 2 ? [] : [room], D); stone(0); rubble(p, -W, W, 14.2, S, slits, D);
      if (i !== 2) opened(room, [31, 66, 7, 101][i]!, 2, i ? 3 : 4);
      slits.forEach((g, k) => opened(g, k ? 12 : 136 + i * 35, 1, 2));
      p.ink(PALE, M.block).box(-W - 0.16, W + 0.16, 9.4, 9.72, D, D + 0.18, "b").box(-W - 0.12, W + 0.12, 14.1, 14.34, D, D + 0.14, "b");
      if (fine) for (const e of [-1, 1]) for (let k = 0; k < 12; k++) { const a = k % 2 ? 1.15 : 0.7, y = 0.2 + k * 1.47; if (y < 8.6 || y > 9.8) p.ink(PALE, M.block).face(e < 0 ? -W : W - a, e < 0 ? -W + a : W, y, y + 0.72, D + 0.035); }
      // The loggia: a parapet, three arches on slim columns and a crown of brackets.
      p.ink(PALE, M.block).box(-W - 0.5, W + 0.5, S - 0.1, S + 0.22, D, D + 0.5, "b"); if (fine) for (let k = 0; k < 7; k++) { const x = -W + 0.3 + (k * (2 * W - 0.6)) / 6; p.box(x - 0.16, x + 0.16, S - 0.62, S - 0.1, D, D + 0.36, "bu"); }
      p.ink(OCHRE, M.plaster, { phase: 122 }).box(-W, W, S + 0.22, S + 1.2, D - 0.4, D, "d"); p.ink(PALE, M.block).box(-W - 0.12, W + 0.12, S + 1.2, S + 1.42, D - 0.5, D + 0.14, "");
      const bows = [-2.05, 0, 2.05].map((x) => hole("round", x, 1.7, bow, bow, 0.85, fine ? 6 : 3)), slim: [number, number][] = fine ? [[0.2, S + 1.42], [0.16, S + 1.6], [0.13, bow - 0.3], [0.24, bow]] : [[0.17, S + 1.42], [0.17, bow]];
      p.ink(OCHRE, M.plaster, { phase: 122 }); wall(p, -W, W, bow, L, bows, D); for (const g of bows) { reveal(p.ink(PALE), g, D - 0.4, D, false); if (fine) hood(p.ink(PALE, M.block), g, 0.2, D, D + 0.08, 0, false); }
      if (fine) p.at(0, 0, D - 0.4, PI, () => { p.ink(PALE, M.paint, { glow: 0.5 }); wall(p, -W + 0.4, W - 0.4, bow, L, bows, 0); });
      p.ink(OCHRE, M.plaster, { phase: 122 }).box(W - 0.9, W, S + 1.42, bow, D - 0.9, D, "ud"); p.ink(PALE); for (const x of [-1.02, 1.02]) p.lathe(slim, x, 0, D - 0.2, fine ? 7 : 4, false);
    });
    p.ink(COTTO).slab(-T, T, -T, T, S + 0.24); p.ink(C.pale, M.plank, { glow: 0.6 }).slab(-T, T, -T, T, L - 0.12, true); p.shine(0, S, 0, 7, 1.2, 1); glow(0, L - 1.9, 0, 0.42, L - 0.2);
    tiled(p, T, T, L, 2.3, 1.2, d, { hip: 5, rafters: true, seed: 9 });
    // A weather vane in the shape of the tree the house is named after.
    p.ink(C.ink, M.iron).rod(0, L + 2.2, 0, 0, L + 5, 0, 0.06).rod(-0.9, L + 3.4, 0, 0.9, L + 3.4, 0, 0.04); for (const e of [0, PI]) p.at(0, 0, 0, e, () => p.ink(C.brass, M.iron).flat([[-0.12, L + 3.7], [0.12, L + 3.7], [0.42, L + 4.3], [0.3, L + 5.1], [0, L + 5.9], [-0.3, L + 5.1], [-0.42, L + 4.3]], 0.05));
    // Portal: walnut leaves with studs under a fan of lit glass, and the arms of the house above.
    const g = hole("round", 0, 3, F, F + 3, 1.5, fine ? 7 : 3), z = T - 0.9;
    hood(p.ink(PALE, M.block), g, 0.55, T, T + 0.26, 3, true); reveal(p.ink(PALE, M.block, { hollow: 0.08 }), g, z, T, false);
    p.ink(WALNUT, M.plank).face(-1.5, 1.5, F, F + 3, z); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).flat([...g.head].reverse(), z);
    p.ink(WALNUT).box(-1.5, 1.5, F + 2.9, F + 3.14, z, z + 0.14, "blr").box(-0.07, 0.07, F, F + 2.9, z, z + 0.12, "bud");
    if (fine) {
      for (const a of [0.55, 1.05, 1.57, 2.09, 2.6]) p.rod(0, F + 3.1, z + 0.05, cos(a) * 1.46, F + 3.1 + sin(a) * 1.4, z + 0.05, 0.05);
      p.ink(C.brass, M.iron, { line: 1 }); for (const e of [-1, 1]) { for (let k = 0; k < 4; k++) p.box(e * 0.78 - 0.5, e * 0.78 + 0.5, F + 0.3 + k * 0.7, F + 0.42 + k * 0.7, z, z + 0.08, "bud"); p.lathe([[0.02, -0.18], [0.17, -0.08], [0.17, 0.08], [0.02, 0.18]], e * 0.3, F + 1.5, z + 0.16, 6, false); }
    }
    p.at(0, 1.2, 0, 0, () => { p.ink(PALE, M.block).plate([[-0.8, 7.1], [0, 6.7], [0.8, 7.1], [0.9, 7.8], [0.6, 8], [-0.6, 8], [-0.9, 7.8]], T, T + 0.34); if (fine) p.ink(SHUT).flat([[-0.08, 7], [0.08, 7], [0.28, 7.3], [0, 7.92], [-0.28, 7.3]], T + 0.37); });
    ironBalcony(p, 0, 10.2, T, 3.4, 1.3, d, PALE);
    for (const e of [-1, 1]) { glow(e * 2.5, F + 2.6, T + 0.55, 0.28, F + 3.3); p.ink(C.ink, M.iron).box(e * 2.5 - 0.05, e * 2.5 + 0.05, F + 3.3, F + 3.4, T, T + 0.6, "b"); p.shine(e * 4.6, 0, T - 1, 7, 1, 0); }
    p.shine(0, F, T + 1.4, 9, 1.2, 1);
    // The landing and its steps down to the court.
    p.ink(ROUGH, M.crag, { phase: 0 }); for (const e of [-1, 1]) p.at(e * T, 0, T + 1.3, (e * PI) / 2, () => rubble(p, -1.3, 1.3, 0, F)); rubble(p, -T, T, 0, F, [], T + 2.6);
    p.ink(COTTO, M.paving).slab(-T, T, T, T + 2.6, F + 0.02); p.ink(PALE, M.block).box(-T - 0.1, T + 0.1, F - 0.14, F + 0.05, T + 2.3, T + 2.76, "bd"); steps(p, -2.7, 2.7, T + 2.6, 0, F, PALE, M.block, 0.6);
    for (const e of [-1, 1]) { p.ink(ROUGH, M.block).box(e * 3.2 - 0.5, e * 3.2 + 0.5, 0, F + 0.3, T + 2.6, T + 4.4, "db"); p.ink(PALE, M.block).box(e * 3.2 - 0.6, e * 3.2 + 0.6, F + 0.3, F + 0.5, T + 2.5, T + 4.5, ""); pot(e * 3.2, F + 0.5, T + 3.5, 0.72); boxBall(p, e * 3.2, F + 1.85, T + 3.5, 0.78, d, C.dark); }
  }

  /** A square lamp that hangs from `top`. */
  function glow(x: number, y: number, z: number, r: number, top: number) { p.ink(C.ink, M.iron, { line: 1 }).rod(x, y + r * 3, z, x, top, z, 0.03).lathe([[r * 1.7, y + r * 2.3], [0.03, y + r * 3.3]], x, 0, z, 4, false, PI / 4); p.ink(C.glow, M.lamp, { phase: 9 }); box(p, x, y, z, r * 2, r * 2.3, r * 2, ""); }

  /** The kitchen wing: field stone, its gable open to the pergola through one great arch of glass. */
  function kitchen() {
    const W = 6.5, D = 9, H = 5.4, R = 2.7, cap = [-19.5, 16.2, 19.5, 16.2, 0, 24, 0, 24];
    if (!near) {
      p.ink(ROUGH, M.block).face(-W, W, 0, H, D).quad(-W, H, D, W, H, D, 0, H + R, D, 0, H + R, D); p.ink(C.bark, M.glass, { phase: 66 }).quad(-2.3, 0, D + 0.03, 2.3, 0, D + 0.03, 2.3, 4.4, D + 0.03, -2.3, 4.4, D + 0.03, [0, 0, 3, 0, 3, 4, 0, 4]);
      p.ink(UMBER); p.at(-W, 0, 0, -PI / 2, () => p.face(-D, D, 0, H, 0)); p.at(0, 0, 0, PI / 2, () => tiled(p, D, W, H, R, 0.9, d)); p.ink(ROUGH, M.block); return void box(p, -W - 0.5, 0, -1, 1.8, 10.6, 2.6);
    }
    const g = hole("round", 0, 4.8, 0, 2.6, 2.4, fine ? 9 : 4), z = D - 0.7;
    p.ink(ROUGH, M.crag, { phase: 19 }); rubble(p, -W, W, 0, H, [g], D); p.quad(-W, H, D, W, H, D, 0, H + R - 0.1, D, 0, H + R - 0.1, D, cap);
    hood(p.ink(PALE, M.block), g, 0.5, D, D + 0.2, 2.6, true); reveal(p.ink(PALE, M.block, { hollow: 0.1 }), g, z, D, false);
    // A lit kitchen behind iron glazing, with copper pans over the range.
    p.ink(C.amber, M.room, { phase: 22, hollow: 0.05 }).face(-3.2, 3.2, 0, H, z - 3.4); p.ink(C.cream, M.plaster, { phase: 124, glow: 0.3 }).quad(-3.2, 0, z, -3.2, 0, z - 3.4, -3.2, H, z - 3.4, -3.2, H, z).quad(3.2, 0, z - 3.4, 3.2, 0, z, 3.2, H, z, 3.2, H, z - 3.4); p.ink(COTTO, M.paving).slab(-3.2, 3.2, z - 3.4, z, 0.03); p.shine(0, 0, z - 1.6, 7, 1.2, 0); p.shine(0, 0, D + 2, 8, 0.9, 0);
    p.ink(C.ink, M.iron); for (const x of [-1.2, 0, 1.2]) p.box(x - 0.05, x + 0.05, 0, x ? 4.6 : 5, z, z + 0.1, "bud"); for (const y of [1.3, 2.6, 3.8]) p.box(y > 3 ? -2.05 : -2.4, y > 3 ? 2.05 : 2.4, y - 0.05, y + 0.05, z, z + 0.1, "blr");
    if (fine) { p.ink(WALNUT, M.plank).box(-2.2, 2.2, 0, 1.1, z - 2.4, z - 1.5, "bd"); p.ink(PALE).box(-2.3, 2.3, 1.1, 1.22, z - 2.5, z - 1.4, ""); for (let k = 0; k < 5; k++) p.ink(k % 2 ? C.brass : C.orange, M.iron, { line: 1 }).lathe([[0.02, 3], [0.26, 3.04], [0.3, 3.3]], -1.6 + k * 0.8, 0, z - 1.9, 7, true); person(p, out, 0.7, 0.05, z - 2.8, 0.1, 411, 7, "dupatta"); }
    // An oculus with a stone rim.
    p.ink(PALE, M.block).plate(circle(0, 6.5, 0.72, fine ? 16 : 8), D, D + 0.16); p.ink(C.deep, M.glass, { phase: 171 }).flat(circle(0, 6.5, 0.5, fine ? 14 : 7), D + 0.18);
    p.at(-W, 0, 0, -PI / 2, () => cutWall(p, -D, D, 0, H, 0, d, [-6, 0.6, 6].map((x, k) => ({ x, w: 1.6, foot: 1.3, h: 1.7, rise: 0.6, wood: WALNUT, phase: 101 + k * 35, shut: k === 1 ? undefined : SHUT })), { paint: UMBER, trim: PALE }));
    p.at(0, 0, -D, PI, () => { p.ink(ROUGH, M.crag, { phase: 56 }); rubble(p, -W, W, 0, H); p.quad(-W, H, 0, W, H, 0, 0, H + R - 0.1, 0, 0, H + R - 0.1, 0, cap); });
    p.at(0, 0, 0, PI / 2, () => tiled(p, D, W, H, R, 0.95, d, { rafters: true, seed: 14 }));
    p.ink(ROUGH, M.crag, { phase: 0 }); p.at(-W - 0.7, 0, -1.2, -PI / 2, () => { rubble(p, -1.5, 1.5, 0, 4.6, [], 0.6); p.quad(-1.5, 4.6, 0.6, 1.5, 4.6, 0.6, 0.8, 6, 0, -0.8, 6, 0); }); p.ink(ROUGH, M.block).box(-W - 1.3, -W, 0, 4.6, -2.7, 0.3, "dlr"); hatChimney(p, -W - 0.2, -1.2, 1.5, 4.6, 10, d, ROUGH);
    climber(p, 2.8, 6.8, 2.4, 6.2, D + 0.1, d, { hue: ["crimson", "orange"], seed: 3, deep: 0.7, stems: [5.9], hang: 1 });
  }

  /** The coach house: three pairs of tall doors, a hay loft above, now rooms for guests. */
  function coachHouse() {
    const W = 10, D = 6.2, H = 6.5, X = 1.7;
    const holes = garage(p, d, 0, 0, D, [{ style: "carriage", open: true }, { style: "carriage" }, { style: "carriage" }], { arch: "segment", rise: 0.8, h: 4.8, gap: 1.1, paint: SHUT, trim: PALE, inside: C.sand, deep: 11.8, seed: 2 });
    p.ink(ROUGH, near ? M.crag : M.block, { phase: 75 }); if (near) rubble(p, -W, W, 0, H, holes, D); else p.face(-W, W, 0, H, D - 0.02);
    for (const [i, e] of [-1, 1].entries()) p.at(e * W, 0, 0, (e * PI) / 2, () => { p.ink(UMBER, M.plaster, { phase: 122 }).face(-D, D, 0, H, 0); if (near) for (const x of [-3, 2.6]) framed(p, x, 2, 1.4, 1.9, 0, { trim: PALE, wood: WALNUT, phase: i ? 31 : 7, shut: SHUT }); });
    p.at(0, 0, -D, PI, () => p.ink(UMBER, M.plaster, { phase: 122 }).face(-W, W, 0, H, 0));
    p.at((X - W) / 2, 0, 0, 0, () => tiled(p, (W + X) / 2, D, H, 2.2, 0.9, d, { gable: [UMBER, M.plaster], rafters: true, seed: 21 }));
    // The loft under its own roof, turned across the first.
    p.at((X + W) / 2, 0, 0, 0, () => {
      const w = (W - X) / 2;
      for (const e of [-1, 1]) p.at(e * w, 0, 0, (e * PI) / 2, () => p.ink(OCHRE, M.plaster, { phase: 122 }).face(-D, D, H, 10, 0));
      if (near) cutWall(p, -w, w, H, 10, D, d, [{ x: -1.9, w: 1.3, foot: 7.4, h: 1.7, wood: WALNUT, phase: 66, shut: SHUT }, { x: 1.9, w: 1.3, foot: 7.4, h: 1.7, wood: WALNUT, phase: 206, shut: SHUT }], { paint: OCHRE, trim: PALE }); else p.ink(OCHRE, M.panesPlaster, { phase: 10 }).quad(-w, H, D, w, H, D, w, 10, D, -w, 10, D, [0, 0, 2, 0, 2, 1, 0, 1]);
      p.at(0, 0, -D, PI, () => p.ink(OCHRE, M.plaster, { phase: 122 }).face(-w, w, H, 10, 0));
      p.at(0, 0, 0, PI / 2, () => tiled(p, D, w, 10, 1.9, 0.95, d, { gable: [OCHRE, M.plaster], rafters: true, seed: 27 }));
      if (near) { p.ink(PALE, M.block).box(-w - 0.15, w + 0.15, H - 0.12, H + 0.14, D, D + 0.2, "b"); p.ink(PALE, M.block).plate(circle(0, 10.75, 0.5, 10), D, D + 0.12); p.ink(C.deep, M.glass, { phase: 241 }).flat(circle(0, 10.75, 0.34, 9), D + 0.14); }
    });
    if (near) climber(p, -10.2, -7.4, 1.6, 6.9, D + 0.12, d, { hue: "white", seed: 11, deep: 0.6, stems: [-9.6], hang: 1 });
  }

  /** Three low terraces of vines behind dry walls. The rows run towards the city; their leaves are plants of the layout. */
  function vineyard() {
    const Z0 = 11.6, Z1 = 27.6, mid = (Z0 + Z1) / 2;
    for (const [x, l, y] of [[-26.4, -31.4, 0.55], [-31.4, -36, 1.1]] as const) {
      p.ink(ROUGH, near ? M.crag : M.block, { phase: 19 });
      p.at(x, 0, mid, PI / 2, () => (near ? rubble(p, -8, 8, y - 0.55, y) : p.face(-8, 8, y - 0.55, y, 0)));
      for (const [z, yaw] of [[Z1, 0], [Z0, PI]] as const) p.at((l + x) / 2, 0, z, yaw, () => (near ? rubble(p, (l - x) / 2, (x - l) / 2, 0, y) : p.face((l - x) / 2, (x - l) / 2, 0, y, 0)));
      p.ink(SOIL, M.earth).slab(l, x, Z0, Z1, y); if (near) p.ink(PALE, M.block).box(x - 0.36, x + 0.08, y - 0.1, y + 0.1, Z0, Z1, "d");
    }
    p.ink(SOIL, M.earth).slab(-26.4, -18.4, Z0, Z1, 0.04);
    ([[-19.8, 0.04], [-22.4, 0.04], [-25, 0.04], [-28, 0.55], [-30.3, 0.55], [-32.8, 1.1], [-35, 1.1]] as const).forEach(([x, y], i) => p.at(x, y, mid, PI / 2, () => row(7.4, i)));
  }
  /** One row of vines: posts, two wires and the grapes. */
  function row(L: number, seed: number) {
    if (!near) return void p.ink(VINE[1]!, M.leaf).box(-L, L, 0.3, 1.8, -0.4, 0.4, "d");
    p.ink(C.wood); for (let i = 0, n = fine ? 5 : 2; i <= n; i++) box(p, -L + (i * 2 * L) / n, 0, 0, 0.16, 2.15, 0.16, "d");
    if (!fine) return;
    p.ink(C.ink, M.iron, { line: 0 }); for (const y of [0.8, 2]) p.rod(-L, y, 0, L, y, 0, 0.025);
    for (let i = 0; i < 5; i++) { const e = i % 2 ? 1 : -1, x = -L + 1.2 + i * 2.9, q = 0.62 + 0.14 * sin(i * 2.7 + seed); p.ink(GRAPE, M.goods, { phase: i * 9, line: 1 }).lathe([[0.02, 0], [0.09, 0.14], [0.13, 0.34], [0.02, 0.42]], x, 0.5 + 0.3 * ((i * 0.618) % 1), e * q, 5, true); }
  }

  /** Where the hill was cut away for the house: a long wall with green that falls over it. */
  function hillWall() {
    p.ink(ROUGH, near ? M.crag : M.block, { phase: 56 });
    if (near) rubble(p, -36, 36, 0, 3.2, [], -28.7, 2.4); else p.face(-36, 36, 0, 3.2, -28.7);
    p.ink(PALE, M.block).box(-36, 36, 3.2, 3.45, -29.7, -28.5, near ? "db" : "dblr");
    if (!near) return;
    p.ink(ROUGH, M.block).box(35.2, 35.9, 0, 1.3, -28.7, 27.8, "db"); p.ink(PALE, M.block).box(35.1, 36, 1.3, 1.48, -28.7, 27.8, "db");
    if (fine) for (let i = 0; i < 9; i++) drape(p, -32 + i * 8.1, 3.46, -28.45, 3 + (i % 3), 1.6 + (i % 2) * 0.9, VINE[i % 2]!, i + 3);
  }

  /** The long table in the shade, the oven, chairs by the pool and the walled garden of olives and lemons. */
  function garden() {
    pergola(p, -30.6, -17.2, -2.4, 6.4, 0.06, 4.7, d, { wood: WALNUT, post: "plaster", pillar: PALE, vine: ["wisteria", "green"], full: 0.86, seed: 4 });
    dining(p, d, out, -23.8, 0.06, 2.2, 0, { n: 5, top: C.wood, chairs: WALNUT, cushion: PALE, full: 0.5, seed: 6 });
    if (fine) festoon(p, [-30.2, 4, 6], [-17.6, 4, 6], 0.5, 9, d);
    // A bread oven like a beehive, with a fire that never quite goes out.
    p.at(-34, 0, 1.6, 0.5, () => {
      p.ink(ROUGH, M.block); box(p, 0, 0, 0, 3.4, 1.3, 3); p.ink(PALE); box(p, 0, 1.3, 0, 3.6, 0.18, 3.2, ""); p.ink(OCHRE, M.plaster, { phase: 122 }).lathe([[1.5, 1.48], [1.5, 1.8], [1.15, 2.6], [0.5, 3.1], [0.02, 3.2]], 0, 0, -0.1, fine ? 12 : 7, true);
      p.ink(C.ink, M.paint, { hollow: 0.7 }).flat([[-0.55, 1.5], [0.55, 1.5], [0.55, 1.95], [0.3, 2.3], [-0.3, 2.3], [-0.55, 1.95]], 1.42); if (fine) fire(p, 0, 1.5, 1.44, 0.8, 0.5, 4); p.ink(ROUGH, M.block); box(p, 0, 2.7, -0.9, 0.7, 1.9, 0.7); p.shine(0, 0, 2.4, 6, 1, 2);
    });
    for (const [x, c] of [[-14.4, C.cream], [-11.9, C.rust], [0.6, C.cream], [3.1, C.rust]] as const) lounger(p, d, x, 0.05, 13.2, 0, c, C.wood, SHUT);
    shade(-13.1, 14, C.crimson); shade(1.9, 14, C.crimson);
    sofas(p, d, out, -9.4, F + 0.02, -1.2, 0, { w: 5, sides: "left", cloth: PALE, base: WALNUT, pillows: [C.rust, C.teal, C.mustard], people: 1, seed: 5 });
    cafeTable(p, out, 2.2, -1.2, F + 0.02, d, 4, PALE, 3, 0.7);
    for (const [x, z, k] of LEMONS) lemon(x, z, k);
    // Lavender along the walks.
    p.ink(LAVENDER, M.bloom); for (const [a, b, z] of [[-16.8, -6.7, 19.6], [-2.5, 13.2, 19.6], [-16.8, -6.7, 23.2], [-2.5, 13.2, 23.2]] as const) p.box(a, b, 0, 0.62, z - 0.55, z + 0.55, "d"); for (const x of [-6.9, -2.3]) p.box(x - 0.45, x + 0.45, 0, 0.6, 24, 27.4, "d");
    for (const x of [-16, 7.4]) p.shine(x, 0, 14, 8, 0.8, 0); for (const z of [17.5, 25]) p.shine(-4.6, 0, z, 7, 0.6, 1);
  }
  /** A cloth roof on a pole between two loungers. */
  function shade(x: number, z: number, paint: string) {
    p.ink(C.pale).rod(x, 0, z, x, 4.2, z, 0.07);
    const n = fine ? 8 : 6, r = 1.9, at = (i: number, y: number): V3 => [x + sin((i / n) * 2 * PI) * r, y, z + cos((i / n) * 2 * PI) * r];
    for (let i = 0; i < n; i++) { const c = i % 2 ? PALE : paint; p.ink(c, M.cloth).quad(...at(i, 3.3), ...at(i + 1, 3.3), x, 4.1, z, x, 4.1, z).quad(...at(i, 3), ...at(i + 1, 3), ...at(i + 1, 3.3), ...at(i, 3.3)).ink(c, M.cloth, { hollow: 0.3 }).quad(...at(i + 1, 3.3), ...at(i, 3.3), x, 4.04, z, x, 4.04, z); }
  }
  /** A clay pot. The lemon tree in it is a plant of the layout; here hang its fruits. */
  function lemon(x: number, z: number, seed: number) {
    pot(x, 0.05, z, 1.15);
    if (!fine) return;
    p.ink(LEMON, M.paint, { line: 1 }); for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, v = (i * 0.618) % 1, r = 0.5 + 0.34 * sin(PI * (0.2 + v * 0.7)); p.lathe([[0.02, -0.15], [0.12, 0], [0.02, 0.15]], x + sin(a) * r, 1.8 + v * 1.05, z + cos(a) * r, 5, true); }
  }
  function pot(x: number, y: number, z: number, k: number) {
    p.ink(C.clay, M.plaster, { phase: 124 }).lathe(fine ? [[0.42 * k, 0], [0.7 * k, 0.86 * k], [0.82 * k, 0.88 * k], [0.8 * k, 1.12 * k], [0.62 * k, 1.12 * k], [0.02, k]] : [[0.42 * k, 0], [0.8 * k, 1.12 * k], [0.02, k]], x, y, z, fine ? 9 : 5, false);
  }
  /** An old olive in a ring of stone, where cars turn, low lamps along the drive, and a lane for bocce on the lawn. */
  function court() {
    const n = fine ? 14 : 8;
    p.ink(ROUGH, M.block).lathe([[2.9, 0], [2.9, 0.62]], 23, 0, 1, n, false); p.ink(PALE, M.block).lathe([[2.9, 0.62], [3.05, 0.62], [3.05, 0.8], [2.36, 0.8], [2.36, 0.5]], 23, 0, 1, n, false); p.ink(LAVENDER, M.bloom).lathe([[2.4, 0.6], [1.6, 1], [0.02, 1.1]], 23, 0, 1, n, false);
    for (const e of [-1, 1]) for (const z of [26, 21.5, 17, 12.6]) { const x = 20 + e * 5; p.ink(C.ink, M.iron).box(x - 0.14, x + 0.14, 0, 0.9, z - 0.14, z + 0.14, "d"); p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.17, x + 0.17, 0.9, 1.16, z - 0.17, z + 0.17, "d"); p.shine(x - e, 0, z, 5.5, 0.8, 1); }
    p.shine(23, 0, 1, 8, 0.9, 1);
    p.ink(GRAVEL, M.earth).slab(29, 32.6, 13.6, 26.6, 0.06); p.ink(WALNUT, M.plank).box(28.8, 29, 0, 0.42, 13.4, 26.8, "db").box(32.6, 32.8, 0, 0.42, 13.4, 26.8, "db").box(28.8, 32.8, 0, 0.42, 26.6, 26.8, "d").box(28.8, 32.8, 0, 0.42, 13.4, 13.6, "d");
    if (fine) for (const [x, z, c] of [[30.2, 23.6, C.crimson], [31.1, 24.2, C.crimson], [30.7, 24.6, C.teal], [30, 22.6, C.teal], [30.6, 23.9, PALE]] as const) p.ink(c, M.paint, { line: 1 }).lathe([[0.02, 0], [0.18, 0.1], [0.18, 0.24], [0.02, 0.34]], x, 0.06, z, 6, true);
  }

  function people() {
    person(p, out, 13.6, 0.06, 1.2, 0.4, 21, 8, "office");
    person(p, out, -12, 0.05, 11.7, -1.9, 77, 3, "youth");
    person(p, out, -21.1, 0.06, 18, 1.5, 133, 6, "dupatta");
    person(p, out, -33.6, 0.05, 4.5, PI + 0.3, 160, 7, "kameez");
    person(p, out, 11.4, 10.22, -9.4, 0.1, 205, 4, "elder"); person(p, out, 30.6, 0.06, 15.2, 0.1, 266, 7, "elder"); person(p, out, 33.4, 0.05, 17.4, -1.2, 278, 5, "youth");
    person(p, out, 1.4, 0.05, 21.4, -1.5, 240, 2, "braid"); person(p, out, 0.1, 0.05, 21.6, 1.6, 251, 2, "sadri");
  }
};
