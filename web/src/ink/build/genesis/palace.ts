import { M, PI, around, cos, hole, max, round, sin, type Draw, type Level, type Press, type Pt } from "../places/kit";
import { court } from "./palaceCourt";
import { garden } from "./palaceGarden";
import { BLUSH, DARK, GOLD, HONEY, INDIGO, IVORY, LAMPLIT, MARBLE, RED, ROOF, ROSE, SHELL, UP, WARM, bow, colonnade, column, mix, parapet, petal, slope, spire, windows } from "./palaceKit";

/**
 * Genesis Palace, home of mutasim-rehman, on the highest ground of the hill. Water springs up in an open hall under a
 * great stone lotus, runs down through the garden and falls from the edge of the hill towards the city. The street side
 * is +z. The garden front, -z, is the one the whole city sees at the end of its main street.
 */
const HALL = { w: 15, z0: -13, z1: 17, eave: 22, rise: 6 }, HUB = 2;

const part = (name: string, make: () => void) => { const t = (globalThis as { TALLY?: (n: string, m: () => void) => void }).TALLY; if (t) t(name, make); else make(); };
const TEST = typeof location !== "undefined" && location.search.includes("spin=1");
export const palace: Draw = (p, high, d, out) => { if (TEST) p.at(0, 0, 0, PI, () => high.at(0, 0, 0, PI, () => draw(p, high, d, out))); else draw(p, high, d, out); };
const draw: Draw = (p, high, d, out) => {
  part("podium", () => podium(p, d));
  part("hall", () => hall(p, d));
  for (const e of [-1, 1]) { part("wings", () => wings(p, d, e)); part("towers", () => tower(p, high, d, e)); part("ends", () => endHouse(p, d, e)); }
  part("drum", () => drum(high, d));
  part("lotus", () => lotus(high, d));
  part("garden", () => garden(p, d, out));
  part("court", () => court(p, d, out));
};

/* ---- the lotus and the open gallery under it ---- */
/** Three rings of eight petals open round a golden bud. */
export function lotus(p: Press, d: Level) {
  p.at(0, 36.6, HUB, 0, () => {
    const ring = (turn: number, path: readonly [Pt, Pt, Pt, Pt], w: number, cup: number, glow: [number, number], shut = false, gold = false) => { for (let i = 0; i < 8; i++) p.at(0, 0, 0, ((i + turn) / 8) * 2 * PI, () => petal(p, path, w, d, { low: gold ? GOLD : BLUSH, high: gold ? GOLD : ROSE, rim: gold ? HONEY : MARBLE, into: gold ? GOLD : SHELL, cup, glow, shut })); };
    ring(0, [[8.6, 0.6], [16, -0.8], [23, 1], [26.6, 9]], 8.4, 0.24, [0.9, 0.35]);
    ring(0.5, [[7.8, 1.4], [16.6, 1.8], [19, 9], [20, 18.6]], 7.6, 0.3, [0.95, 0.4]);
    ring(0, [[7, 2.6], [14.2, 5.6], [13.6, 17], [11, 26.6]], 6.3, 0.4, [1, 0.45], true);
    ring(0.5, [[5, 4], [9.8, 9], [8.4, 23], [1.5, 31.5]], 4.3, 0.5, [1, 0.7], true, true);
    spire(p, 0, 31, 0, 3.2, d);
  });
}
function drum(p: Press, d: Level) {
  const R = 12, k = 1 / cos(PI / 8), w = R * Math.tan(PI / 8), at = PI / 8;
  p.at(0, 0, HUB, 0, () => {
    // A solid ring, an open gallery with lit glass behind it, and a cornice that opens like a calyx.
    p.ink(IVORY, M.block, { glow: 0.2 }).lathe([[(R + 0.6) * k, 23], [(R + 0.6) * k, 26.4]], 0, 0, 0, 8, false, at);
    p.ink(MARBLE, M.paint, { glow: 0.3 }).lathe([[(R + 0.6) * k, 26.4], [(R + 1.6) * k, 27], [(R + 1.6) * k, 27.5], [(R - 3) * k, 27.5]], 0, 0, 0, 8, false, at);
    p.ink(DARK, M.glass, { phase: 101 }).lathe([[8.6, 27.5], [8.6, 34.2]], 0, 0, 0, d ? 16 : 8, false);
    for (let i = 0; i < 8; i++) p.at(0, 27.5, 0, (i / 8) * 2 * PI, () => {
      if (!d) { p.ink(MARBLE, M.paint, { glow: 0.6 }); for (const e of [-1, 1]) p.face(e < 0 ? -w : w - 0.9, e < 0 ? -w + 0.9 : w, 0, 6.6, R); return void p.face(-w, w, 5.2, 6.6, R); }
      const g = hole(d > 1 ? "cusp" : "point", 0, w * 1.6, 3.4, 3.4, 2.1, d > 1 ? undefined : 2);
      p.ink(MARBLE, M.block, { glow: 0.5 }).ribbon(g.head, g.head.map(([x]): Pt => [x, 6.6]), R); for (const e of [-1, 1]) p.face(e < 0 ? -w : w * 0.8, e < 0 ? -w * 0.8 : w, 3.4, 6.6, R);
      p.ink(MARBLE, M.paint, { hollow: 0.06, glow: 0.7 }).sleeve(g.head, R - 0.7, R);
      for (const e of [-1, 1]) column(p, e * w * 0.9, 0, R - 0.36, 3.45, 0.42, d, MARBLE, 0.6);
      if (d > 1) parapet(p, -w - 0.4, w + 0.4, 0, R + 1, d, MARBLE, 0.4);
    });
    p.ink(MARBLE, M.paint, { glow: 0.6 }).lathe([[R * k, 34.1], [(R + 0.8) * k, 34.4], [(R + 3.2) * k, 36], [(R + 3.2) * k, 36.5], [6, 36.8]], 0, 0, 0, 8, false, at);
    if (d) { p.ink(INDIGO).lathe([[(R + 0.05) * k, 33.1], [(R + 0.05) * k, 33.8]], 0, 0, 0, 8, false, at); p.ink(MARBLE, M.paint, { glow: 0.8, hollow: 0.04 }).lathe([[R * k, 34], [8.6, 34]], 0, 0, 0, 8, false, at); }
  });
}

/* ---- the hall ---- */
/** The bow of the hall roof over x. */
const bend = (x: number) => HALL.eave + HALL.rise * (1 - (x / (HALL.w + 1.7)) ** 2);
function hall(p: Press, d: Level) {
  const { w: W, z0, z1, eave } = HALL, near = d > 0, n = d > 1 ? 14 : d ? 10 : 6, zm = (z0 + z1) / 2, D = (z1 - z0) / 2, X = W + 1.7, over = 2.2, top = 19.4;
  p.at(0, 0, zm, 0, () => {
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      // Three arches as high as the house, on clustered columns.
      const bays = [[-10, 7.4], [0, 10.4], [10, 7.4]] as const, foot = 14.6;
      const holes = bays.map(([x, w]) => hole(d > 1 ? "cusp" : "point", x, w, foot, foot, x ? 3.6 : 4.6, d > 1 ? undefined : 3));
      p.ink(IVORY, M.block, { glow: 0.34 });
      if (near) { let at = -W; for (const g of holes) { p.face(at, g.x - g.w / 2, foot, eave, D); p.ribbon(g.head, g.head.map(([x]): Pt => [x, eave]), D); at = g.x + g.w / 2; } p.face(at, W, foot, eave, D); p.ink(MARBLE, M.paint, { hollow: 0.06, glow: 0.6 }); for (const g of holes) p.sleeve(g.head, D - 1.2, D); }
      else {
        p.face(-W, W, top, eave, D); for (const [x, w] of bays) { const q = w / 2, r = x ? 3.6 : 4.6; p.quad(x - q, foot, D, x - q * 0.6, foot + r * 0.66, D, x, foot + r, D, x - q, top, D).quad(x + q * 0.6, foot + r * 0.66, D, x + q, foot, D, x + q, top, D, x, foot + r, D).quad(x - q, top, D, x, foot + r, D, x + q, top, D, x, top + 0.01, D); }
        p.ink(DARK, M.glass, { phase: 31, line: 1 }).quad(-W, UP, D - 0.5, W, UP, D - 0.5, W, top, D - 0.5, -W, top, D - 0.5, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
        p.ink(MARBLE, M.paint, { glow: 0.6 }); for (const x of [-14.3, -5.75, 5.75, 14.3]) p.face(x - 0.72, x + 0.72, UP, top, D);
      }
      if (near) for (const x of [-14.35, -5.75, 5.75, 14.35]) for (const [a, b] of x === -14.35 || x === 14.35 ? [[0, 0.2]] as const : [[-0.42, 0.3], [0.42, 0.3]] as const) column(p, x + a, UP, D - 0.6 + b * 0.4, foot - UP + 0.1, d > 1 ? 0.62 : 0.6, d, MARBLE, 0.6);
      // The gable: a rising sun of gold and indigo in the bow of the roof.
      const xs = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n);
      p.ink(IVORY, M.block, { glow: 0.2 }).ribbon(xs.map((x): Pt => [x, eave]), xs.map((x): Pt => [x, bend(x) - 0.2]), D);
      const rays = d ? 13 : 7, sun = (a: number, r: number): Pt => [cos(a) * r, eave - 1.6 + sin(a) * r * 0.62], reach = 10.4;
      for (let i = 0; i < rays; i++) { const a = PI * (1 - i / rays), b = PI * (1 - (i + 1) / rays); p.ink(i % 2 ? INDIGO : GOLD, M.paint, { glow: i % 2 ? 0.2 : 0.7, line: 1 }).flat([sun(b, 3.2), sun(b, reach), sun(a, reach), sun(a, 3.2)], D + 0.05); }
      p.ink(ROSE, M.paint, { glow: 0.7 }).flat(Array.from({ length: d ? 9 : 5 }, (_, i) => sun((PI * i) / (d ? 8 : 4), 2.9)), D + 0.07);
      const edge = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
      p.ink(MARBLE, M.paint, { glow: 0.4 }).ribbon(edge.map((x): Pt => [x, bend(x) - 1]), edge.map((x): Pt => [x, bend(x) + 0.1]), D + over);
      if (!near) return;
      p.ink(MARBLE, M.paint, { hollow: 0.08, glow: 0.6 }); for (let i = 0; i < n; i++) { const a = edge[i]!, b = edge[i + 1]!; p.quad(a, bend(a) - 1, D, b, bend(b) - 1, D, b, bend(b) - 1, D + over, a, bend(a) - 1, D + over); }
      p.ink(GOLD, M.paint, { glow: 0.4, line: 1 }).ribbon(edge.map((x): Pt => [x, bend(x) - 0.72]), edge.map((x): Pt => [x, bend(x) - 0.44]), D + over + 0.03);
    });
    // The roof itself: a long bow of deep teal tiles.
    const m = 3; p.ink(ROOF, M.ring, { phase: 1, glow: 0.06 });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = -X + (2 * X * i) / n, b = -X + (2 * X * (i + 1)) / n, u = -D - over + ((2 * D + 2 * over) * j) / m, v = -D - over + ((2 * D + 2 * over) * (j + 1)) / m; p.quad(a, bend(a), v, b, bend(b), v, b, bend(b), u, a, bend(a), u, [j * 6, 0, j * 6, 1, j * 6 + 6, 1, j * 6 + 6, 0]); }
    p.ink(IVORY, M.block, { glow: 0.12 }); for (const e of [-1, 1]) p.at(e * W, 0, 0, e * (PI / 2), () => p.face(-D, D, UP, eave + 0.6, 0));
    if (near) inside(p, d, D);
  });
}
/** The room itself stands open at both ends: you look through it from the forecourt to the sky over the city. */
function inside(p: Press, d: Level, D: number) {
  const W = HALL.w - 0.6, top = HALL.eave - 1.4;
  p.ink(MARBLE, M.paving).slab(-W - 0.6, W + 0.6, -D, D, UP + 0.02);
  for (const e of [-1, 1]) p.at(e * W, UP, 0, -e * (PI / 2), () => { windows(p, D - 1.6, 8.6, 0, 4, d ? 1 : 0, { eave: 0, rail: false, glow: 0.8, seed: 2 }); p.ink(WARM, M.jali, { phase: 85, glow: 0.8 }).face(-D + 1.6, D - 1.6, 9, 15.4, 0); });
  p.ink(MARBLE, M.paint, { glow: 0.9 }).slab(-W - 1, W + 1, -D + 0.2, D - 0.2, top, true);
}

/* ---- the storeys either side ---- */
function wings(p: Press, d: Level, e: number) {
  const inner = e > 0 ? 3 : 1;
  // Lower storey: a colonnade on the garden, tall windows on the court.
  p.at(e * 32.5, UP, 2, 0, () => around(p, 17.5, 12, (W, D, i) => {
    if (i === inner) return;
    if (i === 2) colonnade(p, W, 9, D, 6, d, { seed: e > 0 ? 1 : 4 }); else windows(p, W, 9, D, i % 2 ? 4 : 6, d, { seed: i * 2 + (e > 0 ? 1 : 4) });
  }));
  p.ink(WARM, M.paving); for (const [a, b] of [[15, 32.5], [32.5, 50]] as const) p.slab(e > 0 ? a : -b, e > 0 ? b : -a, -10, 14, UP + 9.02);
  // Upper storey: set back behind a terrace, under one long bow roof.
  p.at(e * 25.5, UP + 9, 2.5, 0, () => {
    around(p, 10.5, 7.5, (W, D, i) => { if (i !== inner) windows(p, W, 7, D, i % 2 ? 2 : 4, d, { seed: i + (e > 0 ? 3 : 5), eave: 0, rail: false, foot: 0.4, head: 1.7, open: 0.62 }); });
    bow(p, 10.5, 7.5, 7, 7.4, d, { over: 2, droop: 2.4, into: e > 0 ? "l" : "r", glow: 0.05 });
  });
}
/** A bow-roofed house at each end of the terrace, one step forward. */
function endHouse(p: Press, d: Level, e: number) {
  p.at(e * 57.5, UP, -6, 0, () => {
    around(p, 7.5, 9, (W, D, i) => (i === 2 ? colonnade : windows)(p, W, 8.4, D, i % 2 ? 3 : i ? 3 : 2, d, { seed: i * 3 + 2, eave: 0, rail: false, deep: 3 }));
    bow(p, 7.5, 9, 8.4, 5.6, d, { over: 1.8, droop: 1.8, glow: 0.05 });
  });
}

/* ---- the lantern towers ---- */
/** Three open rooms, one on top of the other, each full of light and each under its own curved eave. */
function tower(_p: Press, high: Press, d: Level, e: number) {
  high.at(e * 43, UP + 9, 1, 0, () => {
    const tiers = [[5.2, 7.4, 2.1], [4.1, 6.8, 1.9], [3.1, 6.4, 4.8]] as const; let y = 0;
    tiers.forEach(([t, h, up], k) => {
      const next = tiers[k + 1], n = 2 - (k >> 1);
      high.at(0, y, 0, 0, () => {
        around(high, t, t, (w, z, i) => {
          if (!d) { high.ink(GOLD, M.glass, { phase: LAMPLIT[(i + k) % 7]!, line: 1 }).quad(-w, 0, z - 0.2, w, 0, z - 0.2, w, h - 1.2, z - 0.2, -w, h - 1.2, z - 0.2, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]); high.ink(MARBLE, M.paint, { glow: 0.7 }).face(-w, w, h - 1.4, h, z); for (let j = 0; j <= n; j++) { const x = mix(-w + 0.3, w - 0.3, j / n); high.face(x - 0.3, x + 0.3, 0, h - 1.4, z); } return; }
          const pitch = (2 * w) / n, holes = Array.from({ length: n }, (_, j) => hole("ogee", -w + (j + 0.5) * pitch, pitch * 0.86, h - 3, h - 3, 1.7, d > 1 ? 2 : 2));
          high.ink(MARBLE, M.paint, { glow: 0.6 }); let at = -w; for (const g of holes) { high.face(at, g.x - g.w / 2, h - 3, h, z).ribbon(g.head, g.head.map(([x]): Pt => [x, h]), z); at = g.x + g.w / 2; } high.face(at, w, h - 3, h, z);
          for (const g of holes) high.sleeve(g.head, z - 0.4, z);
          for (let j = 0; j < n; j++) column(high, -w + 0.3 + (j * (2 * w - 0.6)) / n, 0, z - 0.3, h - 2.95, 0.27, d ? 1 : 0, MARBLE, 0.7);
          if (d > 1) parapet(high, -w, w, 0, z + 0.1, 1, MARBLE, 0.5);
        });
        // A lamp as tall as a person hangs in every room.
        if (d) { high.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.3, 1.4], [t * 0.34, 2.4], [t * 0.4, 3.6], [t * 0.2, 4.8], [0.05, 5.2]], 0, 0, 0, d > 1 ? 10 : 6, true); high.ink(MARBLE, M.paint, { glow: 1 }).slab(-t, t, -t, t, h - 0.3, true); }
        high.ink(WARM, M.paving, { glow: 0.3 }).slab(-t, t, -t, t, 0.02);
        bow(high, t, t, h, up, d, next ? { over: 1.9, droop: 1, cut: [next[0], next[0]], glow: 0.1 } : { over: 1.7, droop: 1.3, finials: 1, glow: 0.1 });
      });
      y += h + up;
    });
  });
}

/* ---- the podium ---- */
function podium(p: Press, d: Level) {
  const X = 65, back = -20, front = 19;
  p.ink(RED, M.block, { glow: 0.3 }); p.at(0, 0, back, PI, () => p.face(-X, X, -0.2, UP - 0.5, 0)); p.at(0, 0, front, 0, () => p.face(-X, X, -0.2, UP - 0.5, 0)); for (const e of [-1, 1]) p.at(e * X, 0, (front + back) / 2, e * (PI / 2), () => p.face((back - front) / 2, (front - back) / 2, -0.2, UP - 0.5, 0));
  p.ink(MARBLE, M.paint, { glow: 0.3 }); p.at(0, 0, (front + back) / 2, 0, () => p.course(X, (front - back) / 2, UP - 0.5, UP, 0.3));
  p.ink(WARM, M.paving); const nx = 8, nz = 3; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) p.slab(-X + (2 * X * i) / nx, -X + (2 * X * (i + 1)) / nx, back + ((front - back) * j) / nz, back + ((front - back) * (j + 1)) / nz, UP);
  if (d === 0) return void slope;
  for (const e of [-1, 1]) p.at(0, UP, back, PI, () => parapet(p, e < 0 ? -X : 5, e < 0 ? -5 : X, 0, 0, d));
  void max; void round;
}
