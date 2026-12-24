import { M, PI, around, cos, hole, hood, max, reveal, round, sin, wall, type Draw, type Level, type Press, type Pt } from "../places/kit";
import { BLUSH, DARK, GOLD, HONEY, INDIGO, IVORY, LAMPLIT, MARBLE, RED, ROOF, UP, WARM, arcade, bow, parapet, petal, slope, spire } from "./palaceKit";

/**
 * Genesis Palace, home of mutasim-rehman, on the highest ground of the hill. Water springs up in an open hall under a
 * golden lotus, runs down through the garden and falls from the edge of the hill towards the city. The street side is
 * +z. The garden front, -z, is the one the whole city sees at the end of its main street.
 */
const HALL = { w: 15, z0: -13, z1: 17, eave: 22, rise: 6 }, HUB = 2;

const TEST = typeof location !== "undefined" && location.search.includes("spin=1");
export const palace: Draw = (p, high, d, out) => { if (TEST) p.at(0, 0, 0, PI, () => high.at(0, 0, 0, PI, () => draw(p, high, d, out))); else draw(p, high, d, out); };
const draw: Draw = (p, high, d, out) => {
  podium(p, d);
  hall(p, d);
  for (const e of [-1, 1]) { wings(p, d, e); tower(p, high, d, e); endHouse(p, d, e); }
  drum(high, d);
  lotus(high, d);
  void out;
};

/* ---- the lotus and the open gallery under it ---- */
/** Eight broad petals open outwards, eight stand up, and eight close round the light. */
export function lotus(p: Press, d: Level) {
  p.at(0, 36, HUB, 0, () => {
    const gold = { out: GOLD, into: HONEY, edge: MARBLE }, pale = { out: MARBLE, into: HONEY, edge: GOLD };
    for (let i = 0; i < 8; i++) p.at(0, 0, 0, (i / 8) * 2 * PI, () => petal(p, [[8.5, 0], [17, -0.5], [18.5, 8], [25, 13.6]], 7.2, d, { ...gold, cup: 0.34, glow: [0.85, 0.3] }));
    for (let i = 0; i < 8; i++) p.at(0, 0, 0, ((i + 0.5) / 8) * 2 * PI, () => petal(p, [[7.6, 0.6], [15.5, 3], [14.6, 14], [14.8, 24]], 6.2, d, { ...pale, cup: 0.42, glow: [0.95, 0.4] }));
    for (let i = 0; i < 8; i++) p.at(0, 0, 0, (i / 8) * 2 * PI, () => petal(p, [[6, 3], [12.6, 8], [10.4, 21], [2.6, 30]], 5, d, { ...gold, cup: 0.5, glow: [1, 0.6] }));
    // The light inside, and a gilded spire.
    p.ink(HONEY, M.jali, { phase: 90, glow: 0.8 }).lathe([[5, 0], [8.6, 8], [7.6, 17], [2.4, 27], [0.6, 30]], 0, 0, 0, d > 1 ? 16 : 8, true);
    spire(p, 0, 29, 0, 3.4, d);
  });
}
function drum(p: Press, d: Level) {
  const R = 12, k = 1 / cos(PI / 8), w = R * Math.tan(PI / 8), at = PI / 8;
  p.at(0, 0, HUB, 0, () => {
    // A solid ring, an open gallery with lit glass behind it, and a cornice that opens like a calyx.
    p.ink(IVORY, M.block, { glow: 0.2 }).lathe([[(R + 0.6) * k, 23], [(R + 0.6) * k, 26.6]], 0, 0, 0, 8, false, at);
    p.ink(MARBLE, M.paint, { glow: 0.2 }).lathe([[(R + 0.6) * k, 26.6], [(R + 1.4) * k, 27], [(R + 1.4) * k, 27.5], [(R - 3) * k, 27.5]], 0, 0, 0, 8, false, at);
    p.ink(DARK, M.glass, { phase: 101 }).lathe([[8.6, 27.5], [8.6, 34.6]], 0, 0, 0, d ? 16 : 8, false);
    for (let i = 0; i < 8; i++) p.at(0, 27.5, 0, (i / 8) * 2 * PI, () => {
      if (!d) { p.ink(MARBLE, M.paint, { glow: 0.4 }); for (const e of [-1, 1]) p.face(e < 0 ? -w : w - 1.1, e < 0 ? -w + 1.1 : w, 0, 7, R); return void p.face(-w, w, 5.4, 7, R); }
      const g = hole(d > 1 ? "cusp" : "point", 0, w * 1.36, 0, 3.4, 2.4, d > 1 ? undefined : 2);
      p.ink(MARBLE, M.block, { glow: 0.35 }); wall(p, -w, w, 0, 7, [g], R); p.ink(MARBLE, M.paint, { hollow: 0.08, glow: 0.5 }); reveal(p, g, R - 0.8, R, false);
      if (d > 1) { hood(p.ink(GOLD), g, 0.2, R, R + 0.1, 0, false); parapet(p, -w - 0.4, w + 0.4, 0, R + 0.9, d, MARBLE, 0.3); }
    });
    p.ink(MARBLE, M.paint, { glow: 0.5 }).lathe([[R * k, 34.5], [(R + 0.8) * k, 34.8], [(R + 3.6) * k, 36.4], [(R + 3.6) * k, 36.9], [6, 37.2]], 0, 0, 0, 8, false, at);
    if (d) { p.ink(INDIGO).lathe([[(R + 0.05) * k, 33.6], [(R + 0.05) * k, 34.3]], 0, 0, 0, 8, false, at); p.ink(MARBLE, M.paint, { glow: 0.4, hollow: 0.06 }).lathe([[8.6, 34.4], [R * k, 34.4]].reverse() as Pt[], 0, 0, 0, 8, false, at); }
  });
}

/* ---- the hall ---- */
/** The bow of the hall roof over x. */
const bend = (x: number) => HALL.eave + HALL.rise * (1 - (x / (HALL.w + 1.7)) ** 2);
function hall(p: Press, d: Level) {
  const { w: W, z0, z1, eave } = HALL, near = d > 0, n = d > 1 ? 14 : d ? 10 : 6, zm = (z0 + z1) / 2, D = (z1 - z0) / 2, X = W + 1.7, over = 1.9;
  p.at(0, 0, zm, 0, () => {
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      const g = hole(d > 1 ? "cusp" : "point", 0, 13, UP, UP + 10, 7.2, d > 1 ? undefined : 3);
      p.ink(IVORY, M.block, { glow: 0.24 });
      if (near) wall(p, -W, W, UP, eave, [g], D); else p.face(-W, W, UP, eave, D);
      if (!near) p.ink(DARK, M.glass, { phase: 31, line: 1 }).flat([[-6.5, UP], [6.5, UP], [6.5, UP + 10], [4.4, UP + 14], [0, UP + 17.2], [-4.4, UP + 14], [-6.5, UP + 10]], D + 0.04);
      // The wall runs up into the bow of the roof.
      const xs = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n);
      p.ink(IVORY, M.block, { glow: 0.14 }).ribbon(xs.map((x): Pt => [x, eave]), xs.map((x): Pt => [x, bend(x) - 0.2]), D);
      const edge = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
      p.ink(MARBLE, M.paint, { glow: 0.3 }).ribbon(edge.map((x): Pt => [x, bend(x) - 1]), edge.map((x): Pt => [x, bend(x) + 0.1]), D + over);
      if (!near) return;
      p.ink(MARBLE, M.paint, { hollow: 0.12, glow: 0.4 }); for (let i = 0; i < n; i++) { const a = edge[i]!, b = edge[i + 1]!; p.quad(a, bend(a) - 1, D, b, bend(b) - 1, D, b, bend(b) - 1, D + over, a, bend(a) - 1, D + over); }
      p.ink(GOLD, M.paint, { glow: 0.3, line: 1 }).ribbon(edge.map((x): Pt => [x, bend(x) - 0.72]), edge.map((x): Pt => [x, bend(x) - 0.5]), D + over + 0.03);
      reveal(p.ink(MARBLE, M.block, { hollow: 0.06, glow: 0.5 }), g, D - 1.6, D, false);
      hood(p.ink(GOLD, M.paint, { glow: 0.2 }), g, 0.34, D, D + 0.16, 9.6, d > 1);
    });
    // The roof itself: a long bow of deep teal tiles.
    const m = 3; p.ink(ROOF, M.ring, { phase: 1, glow: 0.06 });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = -X + (2 * X * i) / n, b = -X + (2 * X * (i + 1)) / n, u = -D - over + ((2 * D + 2 * over) * j) / m, v = -D - over + ((2 * D + 2 * over) * (j + 1)) / m; p.quad(a, bend(a), v, b, bend(b), v, b, bend(b), u, a, bend(a), u, [j * 9, 0, j * 9, 1, j * 9 + 9, 1, j * 9 + 9, 0]); }
    // Side walls above the wings.
    p.ink(IVORY, M.block, { glow: 0.12 }); for (const e of [-1, 1]) p.at(e * W, 0, 0, e * (PI / 2), () => p.face(-D, D, UP, eave + 0.6, 0));
    if (!near) return;
    inside(p, d, D);
  });
}
/** The room itself stands open at both ends: you look through it from the forecourt to the sky over the city. */
function inside(p: Press, d: Level, D: number) {
  const W = HALL.w - 1, top = HALL.eave - 0.6;
  p.ink(MARBLE, M.paving).slab(-W - 1, W + 1, -D, D, UP + 0.02);
  for (const e of [-1, 1]) p.at(e * W, UP, 0, -e * (PI / 2), () => arcade(p, D - 1.6, 9, 0, 4, d, { deep: 0, eave: 0, rail: false, glow: 0.7, seed: 2, kind: "point", columns: false }));
  for (const e of [-1, 1]) p.at(e * W, UP + 9, 0, -e * (PI / 2), () => p.ink(WARM, M.jali, { phase: 85, glow: 0.7 }).face(-D + 1.6, D - 1.6, 0.6, 7.6, 0));
  p.ink(MARBLE, M.paint, { glow: 0.8 }).slab(-W - 1, W + 1, -D + 0.2, D - 0.2, top, true);
}

/* ---- the storeys either side ---- */
function wings(p: Press, d: Level, e: number) {
  // Lower storey: a loggia on the garden, tall windows on the court.
  p.at(e * 32.5, UP, 2, 0, () => around(p, 17.5, 12, (W, D, i) => {
    if (i === (e > 0 ? 3 : 1)) return;
    arcade(p, W, 9, D, i % 2 ? 4 : 6, d, { seed: i * 2 + (e > 0 ? 1 : 4), glow: 0.24 });
  }));
  p.ink(WARM, M.paving); for (const [a, b] of [[15, 32.5], [32.5, 50]] as const) p.slab(e > 0 ? a : -b, e > 0 ? b : -a, -10, 14, UP + 9.02);
  // Upper storey, set back behind a terrace.
  p.at(e * 25, UP + 9, 2.5, 0, () => around(p, 10, 8.5, (W, D, i) => {
    if (i === (e > 0 ? 3 : 1)) return;
    arcade(p, W, 7.5, D, i % 2 ? 3 : 4, d, { seed: i + (e > 0 ? 3 : 5), glow: 0.2, foot: 0.2, open: 0.62 });
  }));
  p.ink(WARM, M.paving).slab(e > 0 ? 15 : -35, e > 0 ? 35 : -15, -6, 11, UP + 16.52);
}
/** A bow-roofed house at each end of the terrace, one step forward. */
function endHouse(p: Press, d: Level, e: number) {
  p.at(e * 57.5, UP, -6, 0, () => {
    around(p, 7.5, 9, (W, D, i) => arcade(p, W, 8.4, D, i % 2 ? 3 : 2, d, { seed: i * 3 + 2, glow: 0.28, eave: 0, rail: false, open: 0.6 }));
    bow(p, 7.5, 9, 8.4, 5.6, d, { over: 1.7, glow: 0.05 });
  });
}

/* ---- the lantern towers ---- */
function tower(p: Press, high: Press, d: Level, e: number) {
  const t = 3.2, H = 24;
  p.at(e * 42, UP + 9, 2, 0, () => high.at(e * 42, UP + 9, 2, 0, () => {
    around(high, t, t, (w, z, i) => {
      high.ink(IVORY, M.block, { glow: 0.34 }).face(-w, w, 0, H * 0.45, z); high.ink(IVORY, M.block, { glow: 0.18 }).face(-w, w, H * 0.45, H, z);
      high.ink(INDIGO, M.paint, { glow: 0.15 }).face(-w * 0.44, w * 0.44, 1.6, H - 2.4, z + 0.03);
      if (!d) return;
      high.ink(WARM, M.jali, { phase: 85, glow: 0.4 }).face(-w * 0.32, w * 0.32, 2, H - 2.8, z + 0.05);
      high.ink(MARBLE, M.paint, { glow: 0.24 }); for (const q of [-1, 1]) high.box(q < 0 ? -w - 0.1 : w - 0.62, q < 0 ? -w + 0.62 : w + 0.1, 0, H, z, z + 0.16, "bdu");
      for (const y of [8, 16]) high.box(-w - 0.2, w + 0.2, y, y + 0.36, z, z + 0.32, "b");
      void i;
    });
    // A balcony that flares, an open room full of light and a bow roof.
    const k = Math.SQRT2; high.ink(MARBLE, M.paint, { glow: 0.45 }).lathe([[t * k, H - 0.4], [(t + 1.7) * k, H + 1.2], [(t + 1.7) * k, H + 1.7], [(t - 1) * k, H + 1.7]], 0, 0, 0, 4, false, PI / 4);
    high.at(0, H + 1.7, 0, 0, () => {
      around(high, t + 0.1, t + 0.1, (w, z, i) => {
        if (d < 1) { high.ink(GOLD, M.glass, { phase: LAMPLIT[i]! }).face(-w + 0.7, w - 0.7, 0, 5.4, z); high.ink(MARBLE, M.paint, { glow: 0.5 }).face(-w, -w + 0.7, 0, 7, z).face(w - 0.7, w, 0, 7, z).face(-w + 0.7, w - 0.7, 5.4, 7, z); return; }
        const g = hole(d > 1 ? "cusp" : "point", 0, w * 1.42, 0, 3.4, 2.1, d > 1 ? undefined : 2);
        high.ink(MARBLE, M.paint, { glow: 0.5 }); wall(high, -w, w, 0, 7, [g], z); reveal(high, g, z - 0.5, z, false);
        parapet(high, -w - 1.5, w + 1.5, 0, z + 1.5, d, MARBLE, 0.4);
      });
      if (d) high.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.5, 0], [1.6, 1.4], [1.9, 3.2], [1.2, 4.6], [0.1, 5.4]], 0, 0, 0, d > 1 ? 12 : 6, true);
      bow(high, t + 0.1, t + 0.1, 7, 4.4, d, { over: 1.5, droop: 1.2, finials: 1, glow: 0.1 });
    });
  }));
}

/* ---- the podium ---- */
function podium(p: Press, d: Level) {
  const X = 65, back = -20, front = 19;
  p.ink(RED, M.block, { glow: 0.3 }); p.at(0, 0, back, PI, () => p.face(-X, X, -0.2, UP - 0.5, 0)); p.at(0, 0, front, 0, () => p.face(-X, X, -0.2, UP - 0.5, 0)); for (const e of [-1, 1]) p.at(e * X, 0, (front + back) / 2, e * (PI / 2), () => p.face((back - front) / 2, (front - back) / 2, -0.2, UP - 0.5, 0));
  p.ink(MARBLE, M.paint, { glow: 0.3 }); p.at(0, 0, (front + back) / 2, 0, () => p.course(X, (front - back) / 2, UP - 0.5, UP, 0.3));
  p.ink(WARM, M.paving); const nx = 8, nz = 3; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) p.slab(-X + (2 * X * i) / nx, -X + (2 * X * (i + 1)) / nx, back + ((front - back) * j) / nz, back + ((front - back) * (j + 1)) / nz, UP);
  if (d === 0) return void slope;
  for (const e of [-1, 1]) p.at(0, UP, back, PI, () => parapet(p, e < 0 ? -X : 5, e < 0 ? -5 : X, 0, 0, d));
  void max; void round; void sin; void BLUSH;
}
