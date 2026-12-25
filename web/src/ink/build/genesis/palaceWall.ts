import { C, M, PI, hole, hood, reveal, seen, sin, wall, type Level, type Press } from "../places/kit";
import { FOAM, LIT, WATER, boulder, climber, fall } from "./kit";
import { BRICK, GOLD, HONEY, INDIGO, MARBLE, RED, WARM, parapet } from "./palaceKit";
import { CLIPPED, EDGE, HEDGE, LAWN, PATH, bell } from "./palaceGarden";

/**
 * The great wall that holds up the garden of Genesis Palace. It goes down the hill in two storeys of red sandstone with a
 * hanging garden between them. The water of the long pool falls over the first in one sheet and over the second in three.
 */
const LOW = -11.4, FOOT = -87, DEEP = -36, HALF = 52;

/** The falls are lit from below at night, so they are a clearer blue than the small ones in the gardens. */
const TURQUOISE = seen("#83cdd3");

export function rampart(p: Press, d: Level) {
  const near = d > 0, fine = d > 1;
  p.at(0, 0, EDGE, PI, upper);
  middle();
  p.at(0, 0, FOOT, PI, lower);
  for (const e of [-1, 1]) turret(e);
  // Parapets along the sides of the garden.
  for (const e of [-1, 1]) p.at(e * 79.7, 0, 0, e * (PI / 2), () => { const a = e > 0 ? -62 : -60, b = e > 0 ? 60 : 62; p.ink(MARBLE, M.block, { glow: 0.2 }).box(a, b, -0.6, 0.1, -0.3, 0.3, "bdlr"); parapet(p, a, b, 0.1, 0, d, MARBLE, 0.2); });

  /** A stone band that runs along a wall. */
  function band(x0: number, x1: number, y: number, t: number, out: number, paint = MARBLE) { p.ink(paint, M.block, { glow: 0.34 }).box(x0, x1, y, y + t, 0, out, near ? "blr" : "bdlr"); }

  /** Ten arches open on the hanging garden, with the fall of the long pool between them. */
  function upper() {
    const n = 5, x0 = 13, x1 = 66, pitch = (x1 - x0) / n;
    for (const e of [-1, 1]) {
      const holes = Array.from({ length: n }, (_, i) => hole("round", e * (x0 + (e > 0 ? i + 0.5 : n - i - 0.5) * pitch), 6.6, LOW, -6.4, 3.1, fine ? 4 : 1)), [a, b] = e > 0 ? [x0, x1] : [-x1, -x0];
      if (near) {
        p.ink(RED, M.block, { glow: 0.2 }); wall(p, a, b, LOW - 7, -0.9, holes, 0);
        for (const g of holes) { reveal(p.ink(RED, M.block, { hollow: 0.12, glow: 0.8 }), g, -2, 0); p.ink(BRICK, M.brick, { hollow: 0.1, glow: 1 }).face(g.x - 3.3, g.x + 3.3, LOW, -3.2, -2); hood(p.ink(MARBLE, M.block, { glow: 0.45 }), g, 0.5, 0, 0.24, 0, fine); if (fine) p.ink(GOLD, M.paint, { glow: 0.5 }).quad(g.x, -3.1, 0.26, g.x + 0.42, -2.62, 0.26, g.x, -2.1, 0.26, g.x - 0.42, -2.62, 0.26); }
        // A lamp hangs in every arch.
        for (const g of holes) p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.06, -7.4], [0.5, -6.8], [0.42, -6], [0.05, -5.2]], g.x, 0, -0.9, fine ? 6 : 4, true);
      } else {
        p.ink(RED, M.block, { glow: 0.2 }).face(a, b, LOW - 7, -0.9, 0);
        for (const g of holes) p.ink(HONEY, M.glass, { phase: 171, line: 1 }).quad(g.x - 3.3, LOW, 0.1, g.x + 3.3, LOW, 0.1, g.x + 3.3, -5.4, 0.1, g.x - 3.3, -5.4, 0.1, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]).quad(g.x - 3.3, -5.4, 0.1, g.x + 3.3, -5.4, 0.1, g.x + 1.6, -3.4, 0.1, g.x - 1.6, -3.4, 0.1, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
      }
      // Buttresses, a band of inlay and the coping.
      for (let i = 0; i <= n; i++) { const x = e * (x0 + i * pitch); p.ink(RED, M.block, { glow: 0.34 }); if (near) p.box(x - 0.8, x + 0.8, LOW - 7, -3, 0, 1.2, "bdu").quad(x - 0.8, -3, 1.2, x + 0.8, -3, 1.2, x + 0.8, -1.9, 0, x - 0.8, -1.9, 0); else p.face(x - 0.8, x + 0.8, LOW - 7, -2.4, 0.7); }
      p.ink(INDIGO, M.paint, { glow: 0.3 }).face(a, b, -1.7, -0.95, 0.04); if (near) band(a, b, -1.95, 0.22, 0.3);
      band(a, b, -0.95, 0.5, 0.5); band(a, b, -0.45, 0.55, 0.95);
      if (fine) { p.ink(GOLD, M.paint, { line: 0, glow: 0.4 }); for (let i = 0; i < 24; i++) { const x = a + ((i + 0.5) * (b - a)) / 24; p.quad(x, -1.64, 0.07, x + 0.5, -1.32, 0.07, x, -1, 0.07, x - 0.5, -1.32, 0.07); } }
    }
    // Bougainvillea pours over the edge.
    for (const [x, w, h, hue, seed] of [[-60, 10, 7.4, "magenta", 3], [-40.5, 11, 8.6, "crimson", 5], [-22, 8, 6, "magenta", 8], [23, 9, 6.6, "crimson", 2], [43, 12, 8.8, "magenta", 7], [61, 8, 6.4, "crimson", 4]] as const) climber(p, x - w / 2, x + w / 2, 0.35 - h, 0.35, 0.95, d, { hue: [hue, hue === "magenta" ? "rose" : "orange"], seed, deep: 0.9, over: 0.8, hang: 0.8, rich: fine ? 0.62 : 0.5 });
    // The fall drops past a dark hollow into a basin.
    p.ink(BRICK, M.block, { hollow: 0.3, glow: 0.3 }).face(-13, 13, LOW - 7, -0.2, -0.3);
    p.ink(MARBLE, M.block, { glow: 0.45 }); for (const e of [-1, 1]) p.box(e > 0 ? 11.4 : -13.4, e > 0 ? 13.4 : -11.4, LOW - 1, 0.12, -0.3, 1.5, "bd");
    fall(p, -11.3, 11.3, LOW + 0.5, 0.34, 0.35, d, 0.84, TURQUOISE);
  }

  /** The hanging garden: water in the middle, lawns, cypresses and benches of clipped box either side. */
  function middle() {
    p.ink(LAWN, M.lawn, { phase: 1 }); for (const e of [-1, 1]) p.slab(e > 0 ? 14 : -HALF, e > 0 ? HALF : -14, FOOT, EDGE, LOW + 0.02);
    p.ink(PATH, M.paving); for (const e of [-1, 1]) p.slab(e > 0 ? 14 : -HALF, e > 0 ? HALF : -14, -79.4, EDGE, LOW + 0.05);
    p.ink(MARBLE, M.block, { glow: 0.3 }); for (const e of [-1, 1]) p.box(e > 0 ? 13.2 : -14.2, e > 0 ? 14.2 : -13.2, LOW - 0.6, LOW + 0.9, FOOT - 0.4, EDGE - 0.4, "db");
    p.ink(WATER, M.water, { line: 1 }).slab(-13.2, 13.2, FOOT - 0.2, EDGE + 0.2, LOW + 0.5);
    if (near) {
      p.ink(FOAM, M.paint, { glow: 0.6, line: 0 }); const m = fine ? 15 : 7; for (let i = 0; i < m; i++) p.lathe([[1 + 0.4 * sin(i * 3), 0], [0.02, 0.8]], -10.8 + (i * 21.6) / (m - 1), LOW + 0.5, EDGE - 1.6 - 0.5 * sin(i * 2.3), 5, false);
      p.ink(HEDGE, M.leaf); for (const e of [-1, 1]) for (const [a, b] of [[16, 33], [33, HALF - 1]] as const) p.box(e > 0 ? a : -b, e > 0 ? b : -a, LOW, LOW + 1, -84.8, -83.9, "d");
      for (const e of [-1, 1]) for (const x of [24, 42]) { p.ink(MARBLE, M.block, { glow: 0.3 }).lathe([[1.5, 0], [1.2, 0.3], [1.6, 0.9], [1.3, 0.9]], e * x, LOW, -81.4, fine ? 8 : 5, false); p.ink(C.orange, M.bloom, { phase: 7 }).lathe([[1.35, 0.8], [0.8, 1.5], [0.02, 1.7]], e * x, LOW, -81.4, fine ? 8 : 5, true); }
    }
    // Cypresses mark the line of the upper buttresses.
    p.ink(CLIPPED, M.leaf); for (const e of [-1, 1]) for (const x of [18.5, 29.5, 36, 47]) p.lathe(near ? [[0.3, 0.2], [1.15, 1.6], [1.2, 4], [0.86, 7], [0.36, 9.6], [0.02, 11.2]] : [[0.3, 0.2], [1.3, 2.6], [0.8, 7.4], [0.02, 11.4]], e * x, LOW, -81.6, fine ? 7 : near ? 5 : 3, true);
  }

  /** The lower storey stands on the rock. Its three spouts feed a basin on the hillside. */
  function lower() {
    const n = 4, x0 = 14, x1 = HALF, pitch = (x1 - x0) / n, foot = -27, y1 = LOW - 0.9;
    for (const e of [-1, 1]) {
      const holes = Array.from({ length: n }, (_, i) => hole("round", e * (x0 + (e > 0 ? i + 0.5 : n - i - 0.5) * pitch), 5.6, foot, -19, 2.7, fine ? 4 : 1)), [a, b] = e > 0 ? [x0, x1] : [-x1, -x0];
      if (near) {
        p.ink(RED, M.block, { glow: 0.12 }); wall(p, a, b, DEEP, y1, holes, 0);
        for (const g of holes) { reveal(p.ink(RED, M.block, { hollow: 0.2, glow: 0.5 }), g, -1.6, 0); p.ink(BRICK, M.brick, { hollow: 0.24, glow: 0.8 }).face(g.x - 2.8, g.x + 2.8, foot, -16.2, -1.6); hood(p.ink(MARBLE, M.block, { glow: 0.4 }), g, 0.46, 0, 0.22, 0, false); }
      } else { p.ink(RED, M.block, { glow: 0.12 }).face(a, b, DEEP, y1, 0); p.ink(BRICK, M.paint, { hollow: 0.3, glow: 0.9, line: 1 }); for (const g of holes) p.quad(g.x - 2.8, foot, 0.1, g.x + 2.8, foot, 0.1, g.x + 2.8, -18.4, 0.1, g.x - 2.8, -18.4, 0.1).quad(g.x - 2.8, -18.4, 0.1, g.x + 2.8, -18.4, 0.1, g.x + 1.4, -16.5, 0.1, g.x - 1.4, -16.5, 0.1); }
      p.ink(RED, M.block, { glow: 0.22 }); for (let i = 0; i < n + 1; i++) { const x = e * (x0 + i * pitch); if (near) p.box(x - 0.8, x + 0.8, DEEP, -15, 0, 1.4, "bdu").quad(x - 0.8, -15, 1.4, x + 0.8, -15, 1.4, x + 0.8, -13.6, 0, x - 0.8, -13.6, 0); else p.face(x - 0.8, x + 0.8, DEEP, -14.4, 0.8); }
      band(a, b, y1, 0.92, 0.6);
      p.at(0, LOW, 0, 0, () => parapet(p, a, b, 0.02, 0.2, d, MARBLE, 0.4, true));
      // The wall turns back into the hill.
      p.at(e * HALF, 0, 0, e * (PI / 2), () => { p.ink(RED, M.block, { glow: 0.2 }); if (e > 0) p.face(0, 12, DEEP, LOW, 0); else p.face(-12, 0, DEEP, LOW, 0); });
    }
    for (const [x, w, hue, seed] of [[-37.5, 9, "crimson", 6], [28, 9, "magenta", 9]] as const) climber(p, x - w / 2, x + w / 2, LOW - 7, LOW + 0.2, 0.6, d, { hue: [hue, "rose"], seed, deep: 0.8, over: 0.6, hang: 0.8, rich: fine ? 0.55 : 0.5 });
    // Stone piers part the water into three.
    p.ink(BRICK, M.block, { hollow: 0.3, glow: 0.3 }).face(-14, 14, DEEP, LOW + 0.3, -0.2);
    p.ink(MARBLE, M.block, { glow: 0.45 }); for (const x of [-13.7, -4.9, 4.9, 13.7]) p.box(x - 0.9, x + 0.9, DEEP + 6, LOW + 1.2, -0.3, 1.7, "bd");
    for (const [a, b] of [[-12.8, -5.8], [-4, 4], [5.8, 12.8]] as const) { p.ink(MARBLE, M.block, { glow: 0.4 }).box(a, b, LOW - 0.4, LOW + 0.44, -0.2, 0.7, "blrd"); fall(p, a + 0.3, b - 0.3, -26.2, LOW + 0.48, 0.72, near && !fine ? 1 : d, 0.78, TURQUOISE); }
    // The basin, half hewn from the rock.
    p.ink(RED, M.block, { glow: 0.06 }).box(-17, 17, DEEP - 3, -26.4, 0, 8.4, "db"); p.ink(MARBLE, M.block, { glow: 0.24 }).box(-17.4, 17.4, -26.4, -25.8, 7.6, 8.8, "b").box(-17.4, -16.2, -26.4, -25.8, 0, 7.6, "bf").box(16.2, 17.4, -26.4, -25.8, 0, 7.6, "bf"); p.ink(WATER, M.water, { line: 1 }).slab(-16.2, 16.2, 0.4, 7.6, -25.84);
    if (!near) return;
    p.ink(LIT, M.lamp, { phase: 8, line: 0 }).face(-16.2, 16.2, -25.88, -25.7, 0.76); p.ink(FOAM, M.paint, { glow: 0.6, line: 0 }); for (let i = 0; i < (fine ? 13 : 6); i++) { const m = fine ? 13 : 6; p.lathe([[1.1 + 0.4 * sin(i * 3), 0], [0.02, 0.9]], -12 + (i * 24) / (m - 1), -25.84, 2 + 0.4 * sin(i * 2.3), 5, false); }
    for (const [x, z, r, h, k] of [[-18, 5, 3.4, 4.2, 1], [18.4, 4.4, 3.6, 4.6, 2], [-15, 9, 2.6, 2.6, 3], [15.6, 9, 2.4, 2.2, 4], [-22, 3, 2.6, 3, 5], [22.6, 2.6, 2.8, 2.8, 6], [4, 9.6, 1.8, 1.4, 7]] as const) boulder(p, x, -28 - z * 0.5, z, r, h + 2, d, k, 0.5, C.leaf, WARM);
  }
  /** A round turret closes each end of the hanging garden. */
  function turret(e: number) {
    p.at(e * (HALF + 1.4), 0, -82.4, 0, () => {
      const n = fine ? 14 : near ? 9 : 6, R = 5;
      p.ink(RED, M.block, { glow: 0.2 }).lathe([[R + 1.4, DEEP - 6], [R + 0.5, -20], [R, LOW + 0.3]], 0, 0, 0, n, false);
      p.ink(MARBLE, M.block, { glow: 0.35 }).lathe([[R, LOW + 0.3], [R + 0.5, LOW + 0.6], [R + 0.5, LOW + 1.4], [0.02, LOW + 1.41]], 0, 0, 0, n, false);
      p.at(0, LOW + 1.4, 0, 0, () => bell(p, 3.6, 4.6, near ? 1 : 0, 0));
      if (near) p.ink(MARBLE, M.block, { glow: 0.35 }).lathe([[R + 0.42, -17], [R + 0.8, -16.7], [R + 0.4, -16.3]], 0, 0, 0, n, false);
    });
  }
}
