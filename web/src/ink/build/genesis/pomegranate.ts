import { FRUIT } from "@/lib/city/genesis/pomegranate";
import { C, M, PI, box, cos, max, min, person, round, seen, sheet, sin, type Draw, type Pt, type V3 } from "../places/kit";
import { FOAM, GREEN_GLAZE, WATER, balustrade, climber, cutWall, drape, fall, flowerPot, garage, gateway, lounger, pantiles, pool, sofas, tilework, wallLamp, type Opening, type WallLook } from "./kit";

const LIME = seen("#f8e2b6"), WARM = seen("#f2c988"), CRIMSON = seen("#8f2231"), RED = seen("#c23a30"), TILE = seen("#f3ecd8"), BLUE = seen("#2355a2"), SKY = seen("#3f9fb0"), FLOOR = seen("#dba374"), YARD = seen("#c98058"), GRASS = seen("#7f9040"), GOLD = seen("#dfa43c"), DARK = seen("#5a1a26"), HAZE = seen("#a9c4d0");
/** The line you look along: street door, fountain, hall, loggia, pool and city all lie on it. */
const AX = 4;
/** How far the foot of a horseshoe turns in below its middle. */
const TURN = 0.5;
/** Width of a row of roof tiles. */
const PITCH = 1;
type Shoe = { x: number; r: number; foot: number; c: number; j: number; low: Pt[]; head: Pt[]; end: Pt[]; line: Pt[] };

/**
 * A Moorish garden house: blank walls and one horseshoe arch to the street, everything else round a court with a star
 * fountain and pomegranate trees. Water runs from the fountain through the house to a pool on the edge of the hill.
 */
export const pomegranate: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d === 2, L = 5, L1 = 6, L2 = 10.2, LOOK: WallLook = { paint: LIME, band: 0.2, deep: 0.45, inner: WARM, trim: CRIMSON, trimStuff: M.paint };
  lamps();
  ground();
  street();
  tower();
  cars();
  sides();
  loggia();
  upstairs();
  court();
  water();
  edge();
  orchard();
  life();
  gateway(p, out, d, { x: -14, z: 19.1, name: "home_pomegranate", style: "jali", wall: LIME, stuff: M.plaster, trim: C.sand, metal: CRIMSON, cap: "dome", roof: GREEN_GLAZE[1], h: 4.6, left: -24, right: 0, low: 1.4, side: 1, hue: 0 });

  /** Every pool of light, the same at all three distances. */
  function lamps() {
    // Street door and passage, the foot and the top of the tower, the four sides of the court and its fountain.
    p.shine(AX, 0, 13.4, 10, 1.2, 0).shine(AX, 0, 8, 8, 1.1, 0).shine(-5, 0, 13, 8, 0.9, 0).shine(-5, 11.6, 8.2, 9, 1.2, 0);
    p.shine(-0.6, 0, -1, 8, 0.9, 0).shine(8.6, 0, -1, 8, 0.9, 0).shine(AX, 0, -1, 6.5, 1.2, 3);
    // Loggia, upper terraces, niches under the pool, and a small one under each tree.
    for (const x of [-4.7, -0.5, 8.5, 12.7]) p.shine(x, 0, -12.2, 7, 1, 0);
    p.shine(AX, 0, -12.2, 8, 1.1, 0).shine(-5.4, L1, -10.5, 7, 0.8, 0).shine(13.4, L1, -10.5, 7, 0.8, 0);
    for (const x of [-4.6, 0, 4.6]) p.shine(AX + x, -5.6, -28.5, 7, 1, x ? 0 : 3);
    for (const [x, z] of FRUIT) p.shine(x, 0, z, 4.6, 0.6, 0);
    // The garage brings its own two when it is drawn in full.
    if (!near) p.shine(-14, 0, 12.6, 7.5, 0.85, 1).shine(-14, 0, 5.5, 7.5, 1, 1);
  }

  function ground() {
    p.ink(GRASS, M.lawn).box(-24, 24, -3, 0, -24.5, 19.3, "d");
    p.ink(FLOOR, M.paving).slab(-18.4, -9.6, 10, 20, 0.03).slab(1.2, 6.8, 11.6, 20, 0.03).slab(-9.6, 1.2, 11.6, 14, 0.03).slab(-9, 17, -24.5, -14, 0.03);
    p.ink(YARD, M.yard).slab(-2.5, 10.5, -7, 5, 0.03).ink(FLOOR, M.paving).slab(1.4, 6.6, 5, 11.6, 0.05).slab(-8, 16, -14, -10, 0.1).slab(1.6, 6.4, -10, -7, 0.1);
    // The street wall goes on after the way in.
    p.ink(LIME, M.plaster, { phase: 122 }).box(8, 24, -2.2, 1.4, 18.82, 19.38, "d");
    if (!near) return;
    p.ink(C.sand, M.block).box(7.9, 24, 1.4, 1.58, 18.7, 19.5, "d"); p.ink(LIME, M.plaster, { phase: 122 }); for (const x of [0.5, 7.6]) box(p, x, -1.6, 19.1, 1, 4, 1);
    p.ink(GREEN_GLAZE[1]!); for (const x of [0.5, 7.6]) p.lathe([[0.95, 2.4], [0.04, 3.2]], x, 0, 19.1, 4, false, PI / 4);
    for (const e of [-1, 1]) p.ink(LIME, M.plaster, { phase: 122 }).box(e * 24 - 0.25, e * 24 + 0.25, -2, 1.5, -24.6, 18.6, "d");
  }

  /** The street wing: a blank wall, a line of tiles, small screens under the eaves and the one great arch. */
  function street() {
    const z = 11, big = shoe(0, 2.7, 0, 3.5, 6), small = shoe(0, 2.15, 0, 2.9);
    p.ink(LIME, M.plaster, { phase: 122 }).face(-2, 0.4, 0, L, z).face(7.6, 16, 0, L, z);
    p.at(16, 0, 0, PI / 2, () => cutWall(p, -z, -5, 0, L, 0, d, near ? [{ x: -8, w: 1.4, foot: 1.6, h: 1.6, rise: 0.6, phase: 66, wood: CRIMSON, flat: !fine  }] : [], LOOK));
    p.at(AX, 0, 11.7, 0, () => {
      const W = 3.7, top = 7.9;
      p.ink(LIME, M.plaster, { phase: 122 }); pierce(-W, W, 0, top, 0, [big]);
      for (const e of [-1, 1]) p.at(e * W, 0, 0, (e * PI) / 2, () => p.ink(LIME, M.plaster, { phase: 122 }).face(e > 0 ? 0 : -3.6, e > 0 ? 3.6 : 0, 0, top, 0));
      p.ink(FLOOR, M.paving).slab(-W, W, -3.6, 0, top); p.at(0, 0, -3.6, PI, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-W, W, 5, top, 0));
      if (!near) return void p.ink(BLUE).box(-W, W, 6.6, 7.2, 0, 0.06, "b");
      // A frame of tiles, red and cream stones round the arch, and a deep porch.
      tiles(-W + 0.16, W - 0.16, 6.75, 7.55, 0.05, 0.74); for (const e of [-1, 1]) tiles(e > 0 ? W - 0.76 : -W + 0.16, e > 0 ? W - 0.16 : -W + 0.76, 0.5, 6.75, 0.05, 0.62);
      p.ink(CRIMSON).box(-W - 0.12, W + 0.12, top - 0.26, top, -0.1, 0.24, "b").box(-W + 0.76, W - 0.76, 6.62, 6.75, 0, 0.12, "b");
      p.ink(LIME, M.block).box(-W - 0.1, W + 0.1, 0, 0.5, -0.1, 0.16, "bd");
      stones(big, 0.5, 0.14); merlons(-W, W, top, -0.3, fine ? 6 : 4);
      p.ink(WARM, M.paint, { hollow: 0.06 }).sleeve(big.line, -1.4, 0);
      p.at(0, 0, -1.4, 0, () => { p.ink(WARM, M.plaster, { phase: 122 }); pierce(-2.9, 2.9, 0, 6.3, 0, [small]); stones(small, 0.3, 0.07); });
      if (fine) for (const e of [-1, 1]) pillar(e * 2.62, 0.02, 2.2, 0.22);
      lantern(0, 4.3, -0.7, 6);
    });
    // The way through, and its end in the court.
    if (near) p.at(AX, 0, 0, 0, () => p.ink(WARM, M.paint, { hollow: 0.05 }).sleeve(small.line, 5, 10.3));
    p.at(AX, 0, 5, PI, () => {
      p.ink(LIME, M.plaster, { phase: 122 }); pierce(-6, 6, 0, L, 0, [small]); if (!near) return;
      stones(small, 0.3, 0.08); for (const e of [-1, 1]) lattice(e * 4.4, 0.85, 1.1, 2.7, e > 0 ? 101 : 31); dado(-6, -2.5, 0.9); dado(2.5, 6, 0.9);
    });
    if (near) {
      // Both leaves of the crimson door stand open against the passage.
      for (const e of [-1, 1]) p.at(AX + e * 1.8, 0, 10.2, 0, () => { p.ink(CRIMSON, M.plank).box(-0.07, 0.07, 0.06, 3.6, -1.7, 0, "d"); if (fine) { p.ink(GOLD, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) p.at(-e * 0.08, 0.6 + i * 0.8, -0.45 - j * 0.8, (-e * PI) / 2, () => p.face(-0.09, 0.09, 0, 0.18, 0)); } });
      tiles(7.8, 15.9, 0, 1.2, z + 0.03, 1.2); p.ink(CRIMSON).box(7.7, 16.06, 1.2, 1.34, z, z + 0.12, "b");
      for (const x of [9.6, 11.8, 14]) screen(x, 2.9, z, 1.1, 1.1);
      if (fine) { wallLamp(p, 0.1, 3.7, 11.72, d, 1.3); wallLamp(p, 7.9, 3.7, z + 0.02, d, 1.2); p.ink(LIME).box(8.4, 13.4, 0, 0.62, z + 0.06, z + 1, "bd").ink(BLUE).box(8.3, 13.5, 0.62, 0.74, z + 0.04, z + 1.08, "bd"); }
    }
    roof(7.6, 0, 8, 0, -9.6, 8.4, 3, L, 2.1, "r", 3, [-7.3, 0.1]);
  }

  /** The lantern tower. Its glass is lit from dusk, so the road and the city both know that somebody is at home. */
  function tower() {
    const T = 11.6, h = 3.1;
    p.at(-5, 0, 8.2, 0, () => {
      for (const [i, yaw] of [0, PI / 2, PI, -PI / 2].entries()) p.at(0, 0, 0, yaw, () => {
        const g = shoe(0, 1.15, 8, 9.5), s = shoe(0, 0.8, 5, 6);
        p.ink(LIME, M.plaster, { phase: 122 }); if (!near) { p.face(-h, h, 0, T, h); return void p.ink(DARK, M.glass, { phase: 31 }).face(-0.8, 0.8, 8, 10.4, h + 0.04, [0, 0, 2, 0, 2, 3, 0, 3]); }
        pierce(-h, h, 0, 7.4, h, i ? [] : cut([s])); pierce(-h, h, 7.4, T, h, cut([g]));
        p.at(0, 0, h, 0, () => { stones(g, 0.26, 0.08); pane(g, -0.4, WARM, [136, 31, 171, 206][i]!); if (!i) { pane(s, -0.4, WARM, 66); } if (fine) tiles(-h + 0.14, h - 0.14, 7.2, 7.75, 0.04, 0.56); p.ink(CRIMSON).box(-h, h, 7.06, 7.2, 0, 0.1, "b"); });
        p.ink(CRIMSON).box(-h - 0.24, h + 0.24, T - 0.3, T, h - 0.2, h + 0.24, "b"); merlons(-h, h, T, h - 0.22, fine ? 5 : 3);
      });
      if (near) dado(-3.1, 3.1, 1.2, 3.12);
      p.ink(FLOOR, M.paving).slab(-h, h, -h, h, T);
      // Eight panes of amber, red and blue glass between crimson posts, under a green cap.
      const n = fine ? 8 : 6, r = 2, y0 = T, y1 = T + 3.5, k = r * cos(PI / n), w = r * sin(PI / n);
      p.ink(LIME, M.block).lathe([[r + 0.24, y0], [r + 0.24, y0 + 0.5], [r, y0 + 0.5]], 0, 0, 0, n, false, PI / n);
      for (let i = 0; i < n; i++) p.at(0, 0, 0, (i * 2 * PI) / n, () => {
        p.ink(C.glow, M.lamp, { phase: 5 }).face(-w, w, y0 + 0.5, y1, k); if (!near) return;
        p.ink(CRIMSON).box(-w - 0.09, -w + 0.09, y0 + 0.5, y1, k - 0.12, k + 0.1, "bud").box(-w, w, y0 + 2.5, y0 + 2.62, k, k + 0.07, "blr"); if (!fine) return;
        p.box(-0.04, 0.04, y0 + 0.5, y1, k, k + 0.06, "bud").box(-w, w, y0 + 1.5, y0 + 1.6, k, k + 0.07, "blr");
        for (let a = 0; a < 2; a++) { const l = a ? 0.05 : -w + 0.1; p.ink(i % 2 ? RED : BLUE, M.lamp, { phase: 5, line: 1 }).face(l, l + w - 0.14, y0 + 2.66, y1 - 0.06, k + 0.03); p.ink(i % 2 ? SKY : RED, M.lamp, { phase: 5, line: 1 }).face(l, l + w - 0.14, y0 + 0.56, y0 + 1.46, k + 0.03); }
      });
      p.ink(CRIMSON).lathe([[r + 0.05, y1 - 0.05], [r + 0.5, y1 + 0.12], [r + 0.5, y1 + 0.3]], 0, 0, 0, n, false, PI / n);
      p.ink(GREEN_GLAZE[1]!, M.ring, { phase: 1 }).lathe([[r + 0.5, y1 + 0.3], [r * 0.98, y1 + 0.85], [r * 0.86, y1 + 1.5], [r * 0.5, y1 + 2.2], [0.14, y1 + 2.7]], 0, 0, 0, fine ? 16 : n, false, PI / n);
      p.ink(GOLD, M.iron).lathe([[0.1, y1 + 2.6], [0.36, y1 + 3], [0.32, y1 + 3.3], [0.1, y1 + 3.5], [0.2, y1 + 3.75], [0.02, y1 + 4.1]], 0, 0, 0, fine ? 8 : 4, true);
    });
  }

  /** The garage, with a roof where the printed cloth is hung out to dry. */
  function cars() {
    const x0 = -19, x1 = -8, z0 = -2, z1 = 10, y = 6;
    garage(p, d, -14, 0, z1, [{ w: 6, style: "carriage", open: true }], { h: 4.8, arch: "segment", rise: 0.9, paint: CRIMSON, trim: RED, inside: WARM, deep: 11, wall: [x0, x1, y, LIME, M.plaster], seed: 4 });
    p.at(x0, 0, 0, -PI / 2, () => cutWall(p, z0, z1, 0, y, 0, d, near ? [{ x: 2, w: 1.5, foot: 2, h: 1.6, phase: 12, flat: true, wood: CRIMSON }, { x: 6, w: 1.5, foot: 2, h: 1.6, phase: 31, flat: true, wood: CRIMSON }] : [], LOOK));
    p.at(0, 0, z0, PI, () => cutWall(p, -x1, -x0, 0, y, 0, d, near ? [{ x: 13.6, w: 1.9, foot: 0.04, h: 2.8, rise: 0.6, fill: "door", wood: CRIMSON }] : [], LOOK));
    p.ink(YARD, M.yard).slab(x0, x1, z0, z1, y);
    p.ink(LIME, M.plaster, { phase: 122 }).box(x0, x1, y, y + 0.7, z1 - 0.3, z1, "d").box(x0, x0 + 0.3, y, y + 0.7, z0 + 0.3, z1 - 0.3, "dfb").box(x0, x1, y, y + 0.7, z0, z0 + 0.3, "d");
    if (!near) return;
    p.ink(CRIMSON).box(x0 - 0.1, x1, y - 0.24, y, z1, z1 + 0.14, "b"); tiles(x0 + 0.1, -17.3, 0, 1.2, z1 + 0.03, 1.2); tiles(-10.7, x1, 0, 1.2, z1 + 0.03, 1.2);
    p.ink(C.wood); for (const x of [-18, -9.2]) for (const z of [1, 6.4]) p.rod(x, y, z, x, y + 3, z, 0.08);
    for (const [i, z] of [1, 6.4].entries()) { p.ink(C.bark, M.paint, { line: 1 }).rod(-18, y + 2.9, z, -9.2, y + 2.9, z, 0.03); for (let k = 0; k < 3; k++) cloth(-17.6 + k * 2.8, y + 2.9, z, 2.4, 2, [RED, BLUE, GOLD, CRIMSON, C.olive, SKY][(k + i * 3) % 6]!); }
    if (fine) p.at(0, 0, z0, PI, () => { for (const [i, x] of [9.6, 11.4, 16.6, 18].entries()) drape(p, x, y + 0.74, 0.06, 1.9 + (i % 2), 2 + (i % 3) * 0.9, i % 2 ? C.leaf : C.dark, i * 5 + 3); }); if (fine) p.at(x0, 0, 0, -PI / 2, () => { for (const [i, x] of [-0.8, 4, 8.6].entries()) drape(p, x, y + 0.74, 0.06, 2.2, 1.8 + (i % 2), i % 2 ? C.dark : C.leaf, i * 5 + 9); });
    climber(p, -19, -14.4, 1.7, y + 0.7, z1 + 0.05, d, { hue: ["crimson", "rose"], seed: 5, deep: 0.6, over: 0.4, stems: [-18.4], hang: 0.9, rich: 0.9 });
  }

  /** The rooms left and right of the court. */
  function sides() {
    for (const e of [-1, 1]) {
      const inner = AX + e * 6, outer = AX + e * 12, mid = AX + e * 9;
      p.at(inner, 0, -1, (-e * PI) / 2, () => {
        const list = [-3.9, 0, 3.9].map((x) => shoe(x, 1.35, 0.1, 2.75));
        p.ink(LIME, M.plaster, { phase: 122 }); pierce(-6, 6, 0, L - 0.3, 0, cut(list)); if (!near) return;
        list.forEach((g, i) => { stones(g, 0.28, 0.08); pane(g, -0.45, WARM, [[31, 136, 206], [171, 31, 136]][e > 0 ? 1 : 0]![i]!); });
        dado(-6, -5.2, 0.9); dado(5.2, 6, 0.9); for (const x of [-1.95, 1.95]) dado(x - 0.6, x + 0.6, 0.9);
      });
      if (e > 0 || near) p.at(outer, 0, -1, (e * PI) / 2, () => cutWall(p, -6, 6, 0, L - 0.3, 0, d, near && e > 0 ? [-3.4, 0.4, 4].map((x, i): Opening => ({ x, w: 1.4, foot: 1.5, h: 1.6, rise: 0.6, phase: [31, 9, 171][i], wood: CRIMSON, flat: true })) : [], LOOK));
      roof(mid, -0.25, 0, PI / 2, e > 0 ? -8 : -5.2, 7, 3, L, 2.1, "", 8 + e);
      p.at(mid, 0, -7, PI, () => p.ink(LIME, M.plaster, { phase: 122 }).flat([[-3, 4.7], [3, 4.7], [0, 6.75]], 0));
    }
  }

  /** The city side: five horseshoe arches on slim columns, and behind them a ceiling of stars. */
  function loggia() {
    const spans: [number, number][] = [[-8.7, 1.8], [-4.5, 1.8], [0, 2.2], [4.5, 1.8], [8.7, 1.8]], arches = spans.map(([x, r]) => shoe(x, r, 0.1, r > 2 ? 3.2 : 3.3)), hall = shoe(0, 2.1, 0.1, 3.1), end = shoe(0, 1.25, 0.1, 3.3);
    p.at(AX, 0, -14, PI, () => {
      p.ink(LIME, M.plaster, { phase: 122 }); pierce(-12, 12, 0, L1, 0, arches); if (!near) return;
      for (const g of arches) { stones(g, 0.27, 0.09); p.ink(WARM).sleeve(g.line, -0.5, 0); }
      for (const x of [-10.75, -6.6, -2.45, 2.45, 6.6, 10.75]) pillar(x, 0.2, 2.45, 0.2);
      tiles(-11.9, 11.9, 5.62, 5.98, 0.03, 0.72); p.ink(CRIMSON).box(-12.1, 12.1, L1, L1 + 0.16, -0.1, 0.26, "b"); p.ink(LIME, M.block).box(-12.2, 12.2, 0, 0.1, 0, 0.5, "bd");
      if (fine) p.at(0, 0, -0.5, PI, () => { p.ink(WARM, M.plaster, { phase: 122 }); pierce(-12, 12, 0, 5.8, 0, arches); });
    });
    for (const e of [-1, 1]) p.at(AX + e * 12, 0, -12.2, (e * PI) / 2, () => {
      p.ink(LIME, M.plaster, { phase: 122 }); pierce(-1.8, 1.8, 0, L1, 0, near ? [end] : []); p.face(e > 0 ? -5.2 : 1.8, e > 0 ? -1.8 : 5.2, 0, L1, 0);
      if (near) { stones(end, 0.24, 0.08); p.ink(WARM).sleeve(end.line, -0.4, 0); }
    });
    if (!near) return;
    // The wall behind, with lit rooms and the hall that the water runs through.
    p.at(AX, 0, -10.4, PI, () => {
      const rooms = [-8.7, -4.7, 4.7, 8.7].map((x) => shoe(x, 1.35, 0.1, 2.9));
      p.ink(WARM, M.plaster, { phase: 122 }); pierce(-12, 12, 0, 5.8, 0, [...cut(rooms.slice(0, 2)), hall, ...cut(rooms.slice(2))]);
      stones(hall, 0.3, 0.07); rooms.forEach((g, i) => { pane(g, -0.3, CRIMSON, [171, 136, 31, 206][i]!); });
      for (const [a, b] of [[-12, -10], [-7.4, -6], [-3.4, -2.4], [2.4, 3.4], [6, 7.4], [10, 12]] as const) dado(a, b, 1);
      p.ink(WARM, M.paint, { hollow: 0.05 }).sleeve(hall.line, -3.4, 0);
    });
    // A crimson ceiling with crossed beams and gold stars.
    const Y = 5.78; p.ink(seen("#9c3b36"), M.lamp, { phase: 8, line: 1 }).slab(-8, 16, -13.5, -10.4, Y, true);
    p.ink(CRIMSON); for (let i = 1; i < 12; i++) if (fine || i % 2 === 0) p.box(-8 + i * 2 - 0.1, -8 + i * 2 + 0.1, Y - 0.2, Y, -13.5, -10.4, "ufb");
    p.box(-8, 16, Y - 0.2, Y, -12.05, -11.85, "ulr");
    if (fine) for (let i = 0; i < 12; i++) for (const z of [-12.75, -11.15]) for (const [k, t] of [[0.56, 0], [0.56, PI / 4]] as const) star(-7 + i * 2, Y - 0.04 - t * 0.04, z, k, t, t ? GOLD : LIME);
    for (const x of [-4.7, -0.5, 8.5, 12.7]) p.at(x, 0, -12, 0, () => lantern(0, 3.9, 0, Y));
  }
  function star(x: number, y: number, z: number, r: number, t: number, paint: string) { const at = (i: number): V3 => [x + cos(t + (i * PI) / 2) * r, y, z + sin(t + (i * PI) / 2) * r]; p.ink(paint, M.lamp, { phase: 8, line: 1 }).quad(...at(0), ...at(1), ...at(2), ...at(3)); }

  /** The upper rooms, with a carved bay over the loggia and a terrace on each side. */
  function upstairs() {
    const W = 7;
    p.at(AX, 0, -14, PI, () => {
      const list = [-5.7, -3.7, 3.7, 5.7].map((x) => shoe(x, 0.72, 7.1, 8.7)); p.ink(LIME, M.plaster, { phase: 122 }); pierce(-W, W, L1, L2, 0, cut(list));
      if (near) list.forEach((g, i) => { stones(g, 0.2, 0.07); pane(g, -0.35, WARM, [31, 9, 171, 136][i]!); });
      bay();
    });
    p.at(AX, 0, -7, 0, () => {
      cutWall(p, -W, W, L1, L2, 0, d, near ? [-4.6, 0, 4.6].map((x, i): Opening => ({ x, w: i === 1 ? 2.6 : 1.3, foot: 7, h: 1.5, rise: i === 1 ? 0.9 : 0.6, phase: [66, 136, 206][i], wood: CRIMSON, flat: !fine || i !== 1 })) : [], LOOK);
    });
    for (const e of [-1, 1]) {
      p.at(AX + e * W, 0, -10.5, (e * PI) / 2, () => { const g = shoe(0, 1.1, L1 + 0.06, 8.2); p.ink(LIME, M.plaster, { phase: 122 }); pierce(-3.5, 3.5, L1, L2, 0, cut([g])); if (near) { stones(g, 0.24, 0.07); pane(g, -0.35, WARM, e > 0 ? 206 : 136); } });
      const a = AX + e * W, b = AX + e * 12, o = b - e * 0.2; p.ink(FLOOR, M.paving).slab(min(a, b), max(a, b), -14, -7, L1);
      if (!fine) p.ink(LIME, M.plaster, { phase: 122 }).box(min(a, b), max(a, b), L1, L1 + 1.15, -14, -13.7, "d").box(o - 0.15, o + 0.15, L1, L1 + 1.15, -13.7, -7, "dfb"); else { balustrade(p, e > 0 ? [a, L1, -13.8] : [o, L1, -13.8], e > 0 ? [o, L1, -13.8] : [a, L1, -13.8], d, { paint: LIME, kind: "screen", every: 5, top: "flat", h: 1.15 }); balustrade(p, [o, L1, -13.8], [o, L1, -7], d, { paint: LIME, kind: "screen", every: 7, top: "flat", h: 1.15 }); }
    }
    if (fine) { flowerPot(p, -7, L1, -12.8, 1.2, d, BLUE, "crimson", 3);  }
    roof(AX, 0, -10.5, 0, -W, W, 3.5, L2, 2.7, "lr", 21);
    // A strip of green tiles over the court side keeps one line of eaves on all four sides.
    if (near) p.at(AX, 0, -7, 0, () => { pantiles(p, [-6, 4.9, 1.1], [6, 4.9, 1.1], [6, 5.8, 0.02], [-6, 5.8, 0.02], d, GREEN_GLAZE, 31); p.ink(C.sand); sheet(p, [6, 4.84, 1.1], [-6, 4.84, 1.1], [-6, 5.4, 0], [6, 5.4, 0]); });
  }
  /** A window seat of carved wood that hangs over the terrace, as in old Multan. */
  function bay() {
    const w = 2.3, z = 1.4, y0 = 6.7, y1 = 9.3;
    p.ink(CRIMSON, M.plank).box(-w, w, y0, y1, 0, z, "b"); if (!near) return;
    const row = (l: number, n: number, D: number) => {
      const s = (2 * l) / n;
      for (let i = 0; i < n; i++) {
        const x = -l + (i + 0.5) * s; p.ink(CRIMSON, M.glass, { phase: [31, 171, 136, 206, 31][i % 5] }).quad(x - s * 0.38, y0 + 1, D, x + s * 0.38, y0 + 1, D, x + s * 0.38, y1 - 0.3, D, x - s * 0.38, y1 - 0.3, D, [0, 0, 2, 0, 2, 3, 0, 3]); if (!fine) continue;
        p.ink(GOLD, M.paint, { line: 1 }).flat([[x, y0 + 0.24], [x + s * 0.3, y0 + 0.52], [x, y0 + 0.8], [x - s * 0.3, y0 + 0.52]], D); p.ink(RED).box(x - s * 0.5, x - s * 0.4, y0 + 0.95, y1 - 0.2, D, D + 0.08, "bud");
      }
      p.ink(RED).box(-l - 0.06, l + 0.06, y0 + 0.86, y0 + 1, D - 0.02, D + 0.12, "b").box(-l - 0.06, l + 0.06, y0, y0 + 0.16, D - 0.02, D + 0.12, "b");
    };
    p.at(0, 0, z, 0, () => row(w, 5, 0.03)); for (const e of [-1, 1]) p.at(e * w, 0, z / 2, (e * PI) / 2, () => row(z / 2, 1, 0.03));
    const Z = z + 0.5, X = w + 0.5, b = y1 - 0.1, t = y1 + 0.72, i = w - 0.5; pantiles(p, [-X, b, Z], [X, b, Z], [i, t, 0.02], [-i, t, 0.02], d, GREEN_GLAZE, 41);
    p.at(0, 0, 0, PI / 2, () => pantiles(p, [-Z, b, X], [0, b, X], [0, t, i], [-0.02, t, i], d, GREEN_GLAZE, 43)); p.at(0, 0, 0, -PI / 2, () => pantiles(p, [0, b, X], [Z, b, X], [0.02, t, i], [0, t, i], d, GREEN_GLAZE, 44));
    p.ink(DARK, M.paint, { hollow: 0.2 }).slab(-X, X, 0, Z, y1 - 0.14, true);
    p.ink(RED); for (const x of [-1.9, -0.65, 0.65, 1.9]) p.quad(x - 0.12, 6.16, 0.03, x + 0.12, 6.16, 0.03, x + 0.12, y0, z - 0.1, x - 0.12, y0, z - 0.1).box(x - 0.12, x + 0.12, 6.3, y0, 0, 0.6, "b");
  }

  /** Four beds, a floor of brick on edge, and the star fountain. */
  function court() {
    p.at(AX, 0, -7, 0, () => {
      const hall = shoe(0, 2.1, 0.1, 3.1); p.ink(LIME, M.plaster, { phase: 122 }); pierce(-6, 6, 0, L1, 0, [hall]); if (!near) return;
      stones(hall, 0.34, 0.08); for (const e of [-1, 1]) lattice(e * 4.3, 0.85, 1.1, 2.7, e > 0 ? 136 : 171); dado(-6, -2.5, 0.9); dado(2.5, 6, 0.9);
      if (fine) for (const e of [-1, 1]) pillar(e * 2.28, 0.2, 2, 0.18);
    });
    for (const [x, z] of FRUIT.slice(0, 4)) {
      p.ink(BLUE).box(x - 1.5, x + 1.5, 0, 0.3, z - 1.5, z + 1.5, "ud"); p.ink(GRASS, M.lawn).slab(x - 1.5, x + 1.5, z - 1.5, z + 1.5, 0.28);
      if (near) p.ink(TILE).box(x - 1.6, x + 1.6, 0.3, 0.38, z - 1.6, z - 1.36, "d").box(x - 1.6, x + 1.6, 0.3, 0.38, z + 1.36, z + 1.6, "d").box(x - 1.6, x - 1.36, 0.3, 0.38, z - 1.36, z + 1.36, "dfb").box(x + 1.36, x + 1.6, 0.3, 0.38, z - 1.36, z + 1.36, "dfb");
    }
    p.at(AX, 0, -1, 0, () => {
      const n = near ? 16 : 6, at = (r: number, i: number): Pt => { const a = (i / n) * 2 * PI, k = near && i % 2 ? r * 0.76 : r; return [sin(a) * k, cos(a) * k]; };
      const ring = (r0: number, y0: number, r1: number, y1: number) => { for (let i = 0; i < n; i++) { const [a, b] = at(r0, i), [c, e] = at(r0, i + 1), [f, g] = at(r1, i + 1), [h, j] = at(r1, i); p.quad(a, y0, b, c, y0, e, f, y1, g, h, y1, j); } };
      const flat = (r: number, y: number) => ring(r, y, 0.02, y);
      if (fine) { p.ink(TILE, M.paint, { line: 1 }); flat(3.3, 0.06); p.ink(BLUE, M.paint, { line: 1 }); flat(3, 0.08); }
      p.ink(BLUE); ring(2.1, 0, 2.1, 0.56); p.ink(TILE); ring(2.24, 0.56, 2.24, 0.72); ring(2.24, 0.72, 1.86, 0.72); p.ink(WATER, M.water, { line: 1 }); flat(1.9, 0.6);
      if (near) { p.ink(BLUE); ring(1.86, 0.72, 1.86, 0.58); }
      // A turned stem, a bowl, and a pomegranate that the water springs from.
      p.ink(TILE).lathe([[0.42, 0.5], [0.2, 0.8], [0.26, 1.2], [0.16, 1.5], [0.9, 1.82], [0.98, 1.94], [0.86, 1.9]], 0, 0, 0, fine ? 10 : 5, true); p.ink(WATER, M.water, { line: 1 }).lathe([[0.88, 1.9], [0.02, 1.91]], 0, 0, 0, fine ? 10 : 5, false);
      if (!near) return;
      p.ink(RED).lathe([[0.16, 1.9], [0.44, 2.1], [0.5, 2.36], [0.38, 2.62], [0.16, 2.74], [0.25, 2.94]], 0, 0, 0, 8, true);
      const spring = (a: number, r0: number, y0: number, r1: number, y1: number, up: number, k: number) => { const q = (t: number): V3 => [sin(a) * (r0 + (r1 - r0) * t), y0 + (y1 - y0) * t + 4 * up * t * (1 - t), cos(a) * (r0 + (r1 - r0) * t)]; for (let i = 0; i < k; i++) p.rod(...q(i / k), ...q((i + 1) / k), 0.02); };
      p.ink(seen("#e8f1e2"), M.paint, { glow: 0.3, line: 0 }); const m = fine ? 7 : 0; for (let i = 0; i < m; i++) { spring((i / m) * 2 * PI, 0.05, 2.85, 0.7, 1.95, 0.4, 2); spring(((i + 0.5) / m) * 2 * PI, 1.5, 0.6, 0.9, 1.9, 0.5, 2); }
    });
    if (fine) { flowerPot(p, -1.3, 0.03, 0.2, 1.1, d, BLUE, "crimson", 11); flowerPot(p, 9.4, 0.03, -2.4, 1.1, d, C.clay, "white", 12); }
    if (fine) climber(p, 6.6, 9.8, 2.6, 5.7, -6.95, d, { hue: ["crimson", "rose"], seed: 9, deep: 0.5, over: 0, stems: [9.2], hang: 0.8, rich: 0.8 });
  }

  /** The channel that ties fountain and pool together. */
  function water() {
    const w = 0.42, a = -20.7, b = -3.1;
    p.ink(WATER, M.water, { line: 1 }).slab(AX - w, AX + w, a, b, 0.17);
    pool(p, -2, 10, -27, -21, 0, d, { rim: LIME, edge: 0.5, lip: 0.15, drop: 0.05, tile: BLUE, over: "b", steps: "f" });
    if (!near) return;
    for (const e of [-1, 1]) p.ink(BLUE).box(AX + e * (w + 0.13) - 0.13, AX + e * (w + 0.13) + 0.13, 0, 0.22, a, b, "db");
    if (fine) { p.ink(TILE, M.paint, { line: 0 }); for (let i = 0; i < 24; i++) for (const e of [-1, 1]) { const z = b - 0.4 - i * 0.73, x = AX + e * (w + 0.13); p.quad(x, 0.24, z + 0.2, x + 0.11, 0.24, z, x, 0.24, z - 0.2, x - 0.11, 0.24, z); } }
    // Loungers on one side of it, a low divan on the other.
    for (const [i, x] of [-7.4, -4.6].entries()) lounger(p, d, x, 0.03, -19.4, PI, TILE, C.wood, i ? BLUE : RED);
    if (fine) sofas(p, d, out, 12.6, 0.03, -17.6, -PI / 2, { w: 4.6, sides: "right", cloth: CRIMSON, base: C.wood, pillows: [GOLD, BLUE, TILE], table: "wood", people: 2, seed: 5 });
  }

  /** The wall that holds the hill, and under the pool three blue niches with one veil of water. */
  function edge() {
    const Z = -27.05, x0 = -3.2, x1 = 11.2, down = -6.8;
    p.ink(FLOOR, M.paving).slab(x0, x1, Z, -24.6, 0.02);
    p.at(0, 0, -24.6, PI, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-24.2, -x1, -3, 0.9, 0).face(-x0, 24.2, -3, 0.9, 0));
    p.ink(LIME, M.plaster, { phase: 122 }); for (const e of [-1, 1]) p.at(e > 0 ? x1 : x0, 0, 0, (e * PI) / 2, () => p.face(e > 0 ? 24.6 : Z, e > 0 ? -Z : -24.6, down, 0.02, 0));
    p.at(AX, 0, Z, PI, () => {
      const W = 7.2, list = [-4.6, 0, 4.6].map((x) => shoe(x, 1.75, -5.7, -2.9)); p.ink(LIME, M.plaster, { phase: 122 }); pierce(-W, W, down, 0.08, 0, near ? list : []);
      if (!near) { p.ink(HAZE); for (const g of list) p.face(g.x - 1.6, g.x + 1.6, -5.7, -1.4, 0.04); p.ink(FOAM).face(-1.1, 1.1, -5.1, 0.06, 0.3); return; }
      for (const g of list) { stones(g, 0.36, 0.1); p.ink(WARM).sleeve(g.line, -0.9, 0); }
      for (const x of [-4.6, 0, 4.6]) tiles(x - 1.8, x + 1.8, -5.7, -1.1, -0.9, 0.92);
      p.ink(BLUE).box(-W, W, -0.42, -0.2, 0, 0.08, "b"); p.ink(LIME, M.block); for (const x of [-6.9, -2.3, 2.3, 6.9]) p.box(x - 0.3, x + 0.3, down, -0.9, 0, 0.5, "bd");
      fall(p, -1.15, 1.15, -5.1, 0.06, 0.24, d, 0.45);
      const n = fine ? 9 : 5, bowl = (paint: string, stuff: typeof M.paint | typeof M.block | typeof M.water, line: Pt[]) => p.ink(paint, stuff).lathe(line, 0, 0, 0.1, n, false, -PI / 2, PI);
      bowl(LIME, M.block, [[2.3, -10], [2.2, -5.9]]); bowl(BLUE, M.paint, [[2.26, -5.9], [2.26, -5.3]]); bowl(TILE, M.block, [[2.26, -5.3], [2.5, -5.2], [2.5, -4.95], [2.1, -4.95], [2.1, -5.2]]); bowl(WATER, M.water, [[2.12, -5.1], [0.02, -5.09]]);
    });
    if (!near) return;
    p.ink(CRIMSON); for (const [a, b] of [[-24.2, x0], [x1, 24.2]] as const) p.box(a, b, 0.9, 1.04, -24.8, -24.3, "d"); p.ink(LIME, M.plaster, { phase: 122 }).face(-24.2, x0, 0, 0.9, -24.36).face(x1, 24.2, 0, 0.9, -24.36);
    p.at(0, 0, -24.6, PI, () => { for (const [i, x] of [-22, -17.6, -13.4, 6.4, 10.6, 15.6, 21].entries()) drape(p, x, 1.06, 0.26, 2.4 + (i % 3) * 0.7, 1.6 + (i % 2) * 0.9, i % 2 ? C.leaf : C.dark, i * 7 + 2); });
  }

  /** Red fruit in the trees, and some that have come down. */
  function orchard() {
    if (!near) return;
    for (const [i, [x, z, h]] of FRUIT.entries()) {
      const n = fine ? (i < 6 ? 13 : 8) : 3;
      for (let k = 0; k < n; k++) { const a = k * 2.4 + i, v = 0.4 + ((k * 0.618) % 1) * 0.4, r = h * (0.31 + 0.03 * sin(k * 5 + i)) * (v > 0.65 ? 0.82 : 1); fruit(x + sin(a) * r, h * v, z + cos(a) * r, 0.2 + 0.05 * (k % 2), a); }
    }
    p.ink(FLOOR, M.paving).slab(-15.8, -14, -24, -2, 0.02).slab(-14, -9, -16.4, -14.8, 0.02);
  }
  /** A pomegranate with its little crown, cut from paper and turned to face `a`. */
  function fruit(x: number, y: number, z: number, r: number, a: number) { p.at(x, y, z, a, () => p.ink(RED, M.paint, { line: 1 }).flat([[-r * 0.5, -r * 0.9], [r * 0.5, -r * 0.9], [r, -r * 0.1], [r * 0.55, r * 0.75], [r * 0.34, r * 1.2], [0, r * 0.92], [-r * 0.34, r * 1.2], [-r * 0.55, r * 0.75], [-r, -r * 0.1]], 0)); }

  function life() {
    if (!fine) return;
    // One picks fruit from a ladder, one holds the basket, two talk at the street door, one hangs out cloth, one looks out from the loggia.
    p.ink(C.wood); for (const e of [-0.4, 0.4]) p.rod(8.1 + e, 0.03, 0.7, 8.1 + e * 0.8, 3.4, 2.3, 0.06); for (let i = 1; i < 6; i++) p.rod(7.75, i * 0.56, 0.7 + i * 0.27, 8.45, i * 0.56, 0.7 + i * 0.27, 0.04);
    person(p, out, 8.1, 1.15, 1, 0, 212, 7, "sadri"); person(p, out, 6.6, 0.05, 1.2, 0.9, 87, 4, "dupatta");
    p.ink(C.pale, M.slat).lathe([[0.42, 0], [0.56, 0.5]], 6.9, 0.05, 2.2, 8, false); for (const [a, b] of [[-0.2, 0], [0.2, 0.1], [0, -0.2], [0, 0.24]] as const) fruit(6.9 + a, 0.56, 2.2 + b, 0.2, -0.6);
    person(p, out, 6.4, 0.02, 14.2, 0.9, 145, 2, "elder"); person(p, out, 7.5, 0.02, 14.9, -2.2, 61, 2, "sadri");
    person(p, out, 12.4, 0.12, -13, PI, 318, 3, "youth"); person(p, out, -5.2, L1 + 0.02, -12.6, PI + 0.2, 96, 0, "dupatta"); person(p, out, -13.6, L1 + 0.02, 3.6, PI / 2, 240, 7, "dupatta"); person(p, out, 0.9, 0.05, -0.4, PI / 2, 401, 5, "office");
  }

  // --- parts ---
  /** The outline of a horseshoe arch: r is its radius, c the height of its middle. */
  function shoe(x: number, r: number, foot: number, c: number, more = 0): Shoe {
    const n = (fine ? (r > 1.5 ? 9 : 7) : near ? 5 : 4) + (fine ? more : 0), m = fine && r > 1.5 ? 2 : 1, at = (a: number): Pt => [x + cos(a) * r, c + sin(a) * r], j = r * cos(TURN);
    const low = Array.from({ length: m }, (_, i) => at(PI + TURN * (1 - i / m))), head = Array.from({ length: n + 1 }, (_, i) => at(PI * (1 - i / n))), end = Array.from({ length: m }, (_, i) => at((-TURN * (i + 1)) / m));
    return { x, r, foot, c, j, low, head, end, line: [[x - j, foot], ...low, ...head, ...end, [x + j, foot]] };
  }
  /** A wall with horseshoes cut through it, from left to right. Choose the paint first. From far away they are only dark shapes. */
  function pierce(x0: number, x1: number, y0: number, y1: number, z: number, list: Shoe[]) {
    if (!near) { p.face(x0, x1, y0, y1, z); for (const g of list) p.ink(DARK, M.glass, { phase: 31 }).face(g.x - g.j, g.x + g.j, max(y0, g.foot), g.c + g.r * 0.86, z + 0.04, [0, 0, 2, 0, 2, 3, 0, 3]); return; }
    let at = x0;
    for (const g of list) {
      const l = g.x - g.r, r = g.x + g.r; if (l > at + 1e-3) p.face(at, l, y0, y1, z); if (g.foot > y0 + 1e-3) p.face(l, r, y0, g.foot, z);
      p.flat([[l, g.foot], [g.x - g.j, g.foot], ...g.low, g.head[0]!], z).flat([[g.x + g.j, g.foot], [r, g.foot], g.head.at(-1)!, ...g.end], z); p.ribbon(g.head, g.head.map(([x]): Pt => [x, y1]), z); at = r;
    }
    if (x1 > at + 1e-3) p.face(at, x1, y0, y1, z);
  }
  /** Red and cream stones by turns round the head of an arch. */
  function stones(g: Shoe, t: number, up: number) {
    if (!fine && g.r < 1.3) return;
    const line = [...g.low, ...g.head, ...g.end], k = (g.r + t) / g.r, over = line.map(([x, y]): Pt => [g.x + (x - g.x) * k, g.c + (y - g.c) * k]);
    for (let i = 0; i + 1 < line.length; i++) p.ink(i % 2 ? TILE : RED, M.paint, { line: 1 }).quad(...line[i]!, up, ...line[i + 1]!, up, ...over[i + 1]!, up, ...over[i]!, up);
    if (fine && g.r > 2.05) p.ink(CRIMSON).sleeve([...over].reverse(), 0, up);
  }
  /** Arches that hold glass. Only close by are they cut into the wall. */
  function cut(list: Shoe[]) { return d === 1 ? [] : list; }
  function pane(g: Shoe, z: number, paint: string, phase: number) { if (fine) p.ink(paint).sleeve(g.line, z, 0); glass(g, fine ? z : 0.03, phase); }
  /** Panes behind an arch at z, with crimson bars. */
  function glass(g: Shoe, z: number, phase: number) {
    const cols = max(2, round(g.r * 2.4)), top = g.c + g.r, rows = max(3, round((top - g.foot) / 0.9)), u = (x: number) => ((x - g.x + g.r) / (2 * g.r)) * cols, v = (y: number) => ((y - g.foot) / (top - g.foot)) * rows; p.ink(CRIMSON, M.glass, { phase });
    for (let i = 0; i + 1 < g.head.length; i++) { const [a, b] = g.head[i]!, [c, e] = g.head[i + 1]!; p.quad(a, g.foot, z, c, g.foot, z, c, e, z, a, b, z, [u(a), 0, u(c), 0, u(c), v(e), u(a), v(b)]); }
    if (!fine) return; p.ink(CRIMSON).box(g.x - 0.07, g.x + 0.07, g.foot, top, z, z + 0.12, "bud").box(g.x - g.r, g.x + g.r, g.c - 0.5, g.c - 0.36, z, z + 0.12, "blr");
  }
  /** A small arched window with crimson bars, laid on a wall. */
  function lattice(x: number, r: number, foot: number, c: number, phase: number) { const g = shoe(x, r, foot, c); glass(g, 0.02, phase); stones(g, 0.24, 0.08); p.ink(CRIMSON).box(x - r - 0.2, x + r + 0.2, foot - 0.18, foot, 0, 0.26, "b"); }
  /** A square screen high in a blank wall. */
  function screen(x: number, y: number, z: number, w: number, h: number) { p.ink(C.glow, M.lamp, { phase: 5 }).face(x - w / 2, x + w / 2, y, y + h, z + 0.02); p.ink(CRIMSON, M.jali, { phase: 30 }).face(x - w / 2, x + w / 2, y, y + h, z + 0.05); p.ink(RED).box(x - w / 2 - 0.16, x + w / 2 + 0.16, y - 0.16, y, z, z + 0.16, "b").box(x - w / 2 - 0.16, x + w / 2 + 0.16, y + h, y + h + 0.16, z, z + 0.16, "b"); }
  /** Blue stars on white, as the kilns of Multan make them. */
  function tiles(x0: number, x1: number, y0: number, y1: number, z: number, size: number) { if (near) tilework(p, x0, x1, y0, y1, z, d, { base: fine ? TILE : HAZE, star: BLUE, heart: SKY, size }); }
  function dado(x0: number, x1: number, h: number, z = 0.03) { tiles(x0, x1, 0, h, z, 1); p.ink(BLUE).box(x0, x1, h, h + 0.12, z - 0.02, z + 0.06, "b"); }
  function pillar(x: number, z: number, h: number, r: number) { p.ink(TILE, M.block); if (!fine) return void p.box(x - r, x + r, 0, h, z - r, z + r, "udb"); p.lathe([[r * 1.9, 0], [r * 1.05, 0.34], [r * 0.9, h - 0.6], [r * 1.9, h - 0.12], [r * 1.9, h]], x, 0.05, z, 6, true); }
  /** Stepped battlements along a wall top. */
  function merlons(x0: number, x1: number, y: number, z: number, n: number) { const s = (x1 - x0) / n, t = fine ? 2 : 1; p.ink(LIME, M.plaster, { phase: 122 }); for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * s; for (let k = 0; k < t; k++) { const w = s * (k ? 0.16 : 0.36), h = t > 1 ? 0.42 : 0.7; p.box(x - w, x + w, y + k * h, y + (k + 1) * h, z - 0.18, z + 0.18, "d"); } } }
  function lantern(x: number, y: number, z: number, y1: number) { if (!fine) return void p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.22, x + 0.22, y - 0.1, y + 0.6, z - 0.22, z + 0.22, "u"); p.ink(GOLD, M.iron, { line: 1 }).rod(x, y + 0.7, z, x, y1, z, 0.025).lathe([[0.34, 0.46], [0.05, 0.84]], x, y, z, 6, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.05, -0.14], [0.28, 0.1], [0.28, 0.46]], x, y, z, 6, false); }
  /** A length of printed cloth on a line. Both sides show. */
  function cloth(x: number, y: number, z: number, w: number, h: number, paint: string) { for (const yaw of [0, PI]) p.at(x + w / 2, y, z, yaw, () => { const s = yaw ? -1 : 1; p.ink(paint, M.cloth).quad(-w / 2, -h, 0.12 * s, w / 2, -h, 0.12 * s, w / 2, 0, 0.02 * s, -w / 2, 0, 0.02 * s); if (fine) p.ink(TILE, M.cloth, { line: 1 }).quad(-w / 2, -h + 0.2, 0.12 * s + 0.02, w / 2, -h + 0.2, 0.12 * s + 0.02, w / 2, -h + 0.44, 0.1 * s + 0.02, -w / 2, -h + 0.44, 0.1 * s + 0.02); }); }
  /** A roof of green barrel tiles with its ridge along the local x, from x0 to x1 over walls 2hd deep. Only the ends named in `hips` slope. */
  function roof(x: number, y: number, z: number, yaw: number, x0: number, x1: number, hd: number, top: number, rise: number, hips: string, seed: number, gap?: Pt) {
    p.at(x, y, z, yaw, () => {
      const over = 0.9, Z = hd + over, k = rise / hd, low = top - over * k, up = top + rise, l = hips.includes("l"), r = hips.includes("r"), a = l ? x0 - over : x0, b = r ? x1 + over : x1, e = l ? a + Z : a, c = r ? b - Z : b;
      if (gap) { pantiles(p, [a, low, Z], [gap[0], low, Z], [gap[0], up, 0], [e, up, 0], d, GREEN_GLAZE, seed, PITCH); pantiles(p, [gap[1], low, Z], [b, low, Z], [c, up, 0], [gap[1], up, 0], d, GREEN_GLAZE, seed + 5, PITCH); } else pantiles(p, [a, low, Z], [b, low, Z], [c, up, 0], [e, up, 0], d, GREEN_GLAZE, seed, PITCH);
      p.at(0, 0, 0, PI, () => pantiles(p, [-b, low, Z], [-a, low, Z], [-e, up, 0], [-c, up, 0], d, GREEN_GLAZE, seed + 1, PITCH));
      if (r) p.at(0, 0, 0, PI / 2, () => pantiles(p, [-Z, low, b], [Z, low, b], [0.01, up, c], [-0.01, up, c], d, GREEN_GLAZE, seed + 2, PITCH));
      if (l) p.at(0, 0, 0, -PI / 2, () => pantiles(p, [-Z, low, -a], [Z, low, -a], [0.01, up, -e], [-0.01, up, -e], d, GREEN_GLAZE, seed + 3, PITCH));
      if (!near) return;
      // Pale boards under the overhang, a red moulding, round tiles on ridge and hips.
      const eave = (turn: number, u: number, v: number, m: number, n: number, reach: number, wall: number) => p.at(0, 0, 0, turn, () => { p.ink(C.sand); sheet(p, [v, low - 0.05, reach], [u, low - 0.05, reach], [m, top - 0.05, wall], [n, top - 0.05, wall]); p.ink(RED).box(m, n, low - 0.36, low - 0.04, wall, wall + 0.3, "b"); });
      if (gap) { eave(0, a, gap[0], x0, gap[0], Z, hd); eave(0, gap[1], b, gap[1], x1, Z, hd); } else eave(0, a, b, x0, x1, Z, hd); eave(PI, -b, -a, -x1, -x0, Z, hd); if (r) eave(PI / 2, -Z, Z, -hd, hd, b, x1); if (l) eave(-PI / 2, -Z, Z, -hd, hd, -a, -x0);
      p.ink(GREEN_GLAZE[2]!).box(e, c, up - 0.04, up + 0.2, -0.19, 0.19, "d"); if (fine) for (const f of [-1, 1]) { if (r) p.rod(b, low + 0.06, f * Z, c, up + 0.04, 0, 0.15); if (l) p.rod(a, low + 0.06, f * Z, e, up + 0.04, 0, 0.15); }
    });
  }
};
