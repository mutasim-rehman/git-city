import { M, PI, around, cos, hole, min, person, sin, type Draw, type Extras, type Level, type Press, type Pt } from "../places/kit";
import { FOAM, LIT, WATER } from "./kit";
import { court } from "./palaceCourt";
import { garden } from "./palaceGarden";
import { vault } from "./palaceVault";
import { rampart } from "./palaceWall";
import { BLUSH, DARK, GILT, GOLD, HONEY, INDIGO, IVORY, JADE, LAMPLIT, MARBLE, PLAIN, RED, ROOF, ROSE, SHELL, UP, WARM, bow, colonnade, column, mix, parapet, petal, scallop, spire, star, windows } from "./palaceKit";

/**
 * Genesis Palace, home of mutasim-rehman, on the highest ground of the hill. Water springs up in an open hall under a
 * great stone lotus, runs down through the garden and falls from the edge of the hill towards the city. The street side
 * is +z. The garden front, -z, is the one the whole city sees at the end of its main street.
 */
const HALL = { w: 15, z0: -13, z1: 17, eave: 22, rise: 6 }, HUB = 2;

export const palace: Draw = (p, high, d, out) => {
  podium(p, d);
  hall(p, d, out);
  for (const e of [-1, 1]) { wings(p, d, e); tower(high, d, e); endHouse(p, d, e); }
  drum(high, d);
  lotus(high, d);
  garden(p, d, out);
  rampart(p, d);
  court(p, d, out);
};

/* ---- the lotus and the open gallery under it ---- */
/** Three rings of eight petals open round a golden bud, and eight green sepals bend back under them. */
export function lotus(p: Press, d: Level) {
  const rose: [string, string, string] = [SHELL, BLUSH, ROSE], deep: [string, string, string] = [BLUSH, ROSE, ROSE], gold: [string, string, string] = [GILT, GOLD, GOLD], leaf: [string, string, string] = [JADE, JADE, ROOF];
  p.at(0, 36.6, HUB, 0, () => {
    const ring = (turn: number, path: readonly [Pt, Pt, Pt, Pt], w: number, cup: number, glow: [number, number], heart: [string, string, string], o: { shut?: boolean; rim?: string; into?: string; at?: Level } = {}) => { for (let i = 0; i < 8; i++) p.at(0, 0, 0, ((i + turn) / 8) * 2 * PI, () => petal(p, path, w, o.at ?? d, { heart, rim: o.rim ?? MARBLE, into: o.into ?? SHELL, cup, glow, shut: o.shut })); };
    if (d) ring(0.5, [[10.5, -0.4], [17, -1], [20.4, -2.4], [25, -0.6]], 4.6, 0.2, [0.5, 0.3], leaf, { rim: GOLD, into: JADE, at: 1, shut: true });
    ring(0, [[8.6, 0.6], [16, -0.8], [23, 1], [26.6, 9]], 8.4, 0.24, [0.95, 0.4], rose, { shut: !d });
    ring(0.5, [[7.8, 1.4], [16.6, 1.8], [19, 9], [20, 18.6]], 7.6, 0.3, [1, 0.45], rose);
    ring(0, [[7, 2.6], [14.2, 5.6], [13.6, 17], [11, 26.6]], 6.3, 0.4, [1, 0.5], deep, { shut: true });
    ring(0.5, [[5, 4], [9.8, 9], [8.4, 23], [1.5, 31.5]], 4.3, 0.5, [1, 0.8], gold, { shut: true, rim: HONEY, into: GOLD, at: min(d, 1) as Level });
    spire(p, 0, 31, 0, 3.2, d);
  });
}
/** An eight-sided gallery, open all round, carries the flower. Its cornice is cut into leaves like a calyx. */
function drum(p: Press, d: Level) {
  const R = 12, k = 1 / cos(PI / 8), w = R * Math.tan(PI / 8), at = PI / 8;
  p.at(0, 0, HUB, 0, () => {
    p.ink(IVORY, M.block, { glow: 0.2 }).lathe([[(R + 0.6) * k, 23], [(R + 0.6) * k, 26.4]], 0, 0, 0, 8, false, at);
    p.ink(MARBLE, M.paint, { glow: 0.3 }).lathe([[(R + 0.6) * k, 26.4], [(R + 1.6) * k, 27], [(R + 1.6) * k, 27.5], [(R - 3) * k, 27.5]], 0, 0, 0, 8, false, at);
    p.ink(DARK, M.glass, { phase: 101 }).lathe([[8.8, 27.5], [8.8, 34.2]], 0, 0, 0, 8, false, at);
    for (let i = 0; i < 8; i++) p.at(0, 27.5, 0, (i / 8) * 2 * PI, () => {
      if (!d) { p.ink(MARBLE, M.paint, { glow: 0.6 }); p.quad(-w, 0, R, -w + 0.8, 0, R, -w + 0.8, 5.2, R, -w, 5.2, R).quad(w - 0.8, 0, R, w, 0, R, w, 5.2, R, w - 0.8, 5.2, R); return void p.face(-w, w, 5.2, 6.6, R); }
      const g = d > 1 ? scallop(0, w * 1.7, 3.3, 2.3) : hole("point", 0, w * 1.7, 3.3, 3.3, 2.3, 2);
      p.ink(MARBLE, M.block, { glow: 0.5 }).ribbon(g.head, g.head.map(([x]): Pt => [x, 6.6]), R); for (const e of [-1, 1]) p.face(e < 0 ? -w : w * 0.85, e < 0 ? -w * 0.85 : w, 3.3, 6.6, R);
      p.ink(MARBLE, M.paint, { hollow: 0.06, glow: 0.7 }).sleeve(g.head, R - 0.7, R);
      p.at(0, 0, 0, at, () => column(p, 0, 0, R * k - 0.5, 3.4, 0.62, d, MARBLE, 0.6));
      if (d > 1) parapet(p, -w - 0.4, w + 0.4, 0, R + 1, 1, MARBLE, 0.4);
      // Leaves of teal and gold along the cornice, seen from below.
      p.ink(INDIGO).face(-w, w, 5.7, 6.2, R + 0.04);
      const edge = (t: number, s: number): [number, number, number] => [mix(-w - 0.8, w + 0.8, s) * mix(1, 1.18, t), mix(6.92, 8.46, t), mix(R + 0.8, R + 3.2, t) + 0.05], m = d > 1 ? 4 : 2;
      for (let j = 0; j < m; j++) { const s = (j + 0.5) / m, q = 0.42 / m; for (const [paint, a, b, z] of [[ROOF, 1, 0.98, 0], [GOLD, 0.5, 0.72, 0.03]] as const) { if (d < 2 && paint === GOLD) continue; const [x0, y0, z0] = edge(0.04, s), [x1, y1, z1] = edge(0.45, s - q * a), [x2, y2, z2] = edge(b, s), [x3, y3, z3] = edge(0.45, s + q * a); p.ink(paint, M.paint, { glow: 0.6, line: 1 }).quad(x0, y0, z0 + z, x3, y3 - z, z3 + z, x2, y2 - z, z2 + z, x1, y1 - z, z1 + z); } }
    });
    p.ink(MARBLE, M.paint, { glow: 0.6 }).lathe([[R * k, 34.1], [(R + 0.8) * k, 34.4], [(R + 3.2) * k, 36], [(R + 3.2) * k, 36.5], [6, 36.8]], 0, 0, 0, 8, false, at);
    if (d) p.ink(SHELL, M.paint, { glow: 0.8, hollow: 0.02 }).lathe([[R * k, 34], [8.6, 34]], 0, 0, 0, 8, false, at);
  });
}

/* ---- the hall ---- */
/** The bow of the hall roof over x. */
const bend = (x: number) => HALL.eave + HALL.rise * (1 - (x / (HALL.w + 1.7)) ** 2);
function hall(p: Press, d: Level, out: Extras) {
  const { w: W, z0, z1, eave } = HALL, near = d > 0, n = d > 1 ? 14 : d ? 8 : 6, zm = (z0 + z1) / 2, D = (z1 - z0) / 2, X = W + 1.7, over = 2.2, top = 19.4;
  p.at(0, 0, zm, 0, () => {
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      // Three arches as high as the house, on clustered columns.
      const bays = [[-10, 7.4], [0, 10.4], [10, 7.4]] as const, foot = 14.6;
      const holes = bays.map(([x, w]) => hole(d > 1 ? "cusp" : "point", x, w, foot, foot, x ? 3.6 : 4.6, d > 1 ? undefined : 3));
      p.ink(IVORY, M.block, { glow: 0.34 });
      if (near) { let at = -W; for (const g of holes) { p.face(at, g.x - g.w / 2, foot, eave, D); p.ribbon(g.head, g.head.map(([x]): Pt => [x, eave]), D); at = g.x + g.w / 2; } p.face(at, W, foot, eave, D); p.ink(MARBLE, M.paint, { hollow: 0.06, glow: 0.6 }); for (const g of holes) p.sleeve(g.head, D - 1.2, D); }
      else {
        p.face(-W, W, top, eave, D); for (const [x, w] of bays) { const q = w / 2, r = x ? 3.6 : 4.6; p.quad(x - q, foot, D, x - q * 0.6, foot + r * 0.66, D, x, foot + r, D, x - q, top, D).quad(x + q * 0.6, foot + r * 0.66, D, x + q, foot, D, x + q, top, D, x, foot + r, D).quad(x - q, top, D, x, foot + r, D, x + q, top, D, x, top + 0.01, D); }
        p.ink(HONEY, M.glass, { phase: 31, line: 1 }).quad(-W, UP, D - 0.5, W, UP, D - 0.5, W, top, D - 0.5, -W, top, D - 0.5, PLAIN);
        p.ink(MARBLE, M.paint, { glow: 0.6 }); for (const x of [-14.3, -5.75, 5.75, 14.3]) p.face(x - 0.72, x + 0.72, UP, top, D);
      }
      if (near) for (const x of [-14.35, -5.75, 5.75, 14.35]) for (const [a, b] of x === -14.35 || x === 14.35 ? [[0, 0.2]] as const : [[-0.42, 0.3], [0.42, 0.3]] as const) column(p, x + a, UP, D - 0.6 + b * 0.4, foot - UP + 0.1, d > 1 ? 0.62 : 0.6, d, MARBLE, 0.6);
      // The same arches seen from inside: a wall up to the vault, with a painted band and gold lines under it.
      if (near) p.at(0, 0, 0, PI, () => {
        const z = 1.2 - D, lid = 21.4, xs = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n); let at = -W;
        p.ink(IVORY, M.block, { glow: 0.55, hollow: 0.06 });
        for (const g of holes) { p.face(at, g.x - g.w / 2, foot, lid, z); p.ribbon(g.head, g.head.map(([x]): Pt => [x, lid]), z); at = g.x + g.w / 2; }
        p.face(at, W, foot, lid, z).ribbon(xs.map((x): Pt => [x, lid]), xs.map((x): Pt => [x, bend(x) - 1.5]), z);
        p.ink(INDIGO, M.paint, { glow: 0.5 }).face(-W, W, 20.1, 21.1, z + 0.03); p.ink(GOLD, M.paint, { glow: 0.8, line: 1 }).face(-W, W, 19.9, 20.1, z + 0.05).face(-W, W, 21.1, 21.3, z + 0.05);
        if (d > 1) for (let i = 0; i < 12; i++) { const x = -W + ((i + 0.5) * 2 * W) / 12; p.flat([[x - 0.42, 20.6], [x, 20.22], [x + 0.42, 20.6], [x, 20.98]], z + 0.06); }
      });
      // The gable: a rising sun of gold and indigo in the bow of the roof.
      const xs = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n);
      p.ink(IVORY, M.block, { glow: 0.2 }).ribbon(xs.map((x): Pt => [x, eave]), xs.map((x): Pt => [x, bend(x) - 0.2]), D);
      const rays = d ? 13 : 7, sun = (a: number, r: number): Pt => [cos(a) * r, eave - 1.6 + sin(a) * r * 0.62], reach = 10.4;
      for (let i = 0; i < rays; i++) { const a = PI * (1 - i / rays), b = PI * (1 - (i + 1) / rays), [x0, y0] = sun(a, 3.2), [x1, y1] = sun(b, 3.2), [x2, y2] = sun(b, reach), [x3, y3] = sun(a, reach), z = D + 0.05; p.ink(i % 2 ? INDIGO : GOLD, M.paint, { glow: i % 2 ? 0.2 : 0.7, line: 1 }).quad(x0, y0, z, x1, y1, z, x2, y2, z, x3, y3, z); }
      p.ink(ROSE, M.paint, { glow: 0.7 }).flat(Array.from({ length: d ? 9 : 4 }, (_, i) => sun((PI * i) / (d ? 8 : 3), 2.9)), D + 0.07);
      const edge = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
      p.ink(MARBLE, M.paint, { glow: 0.4 }).ribbon(edge.map((x): Pt => [x, bend(x) - 1]), edge.map((x): Pt => [x, bend(x) + 0.1]), D + over);
      if (!near) return;
      p.ink(SHELL, M.paint, { hollow: 0.04, glow: 0.6 }); for (let i = 0; i < n; i++) { const a = edge[i]!, b = edge[i + 1]!; p.quad(a, bend(a) - 1, D, b, bend(b) - 1, D, b, bend(b) - 1, D + over, a, bend(a) - 1, D + over); }
      p.ink(GOLD, M.paint, { glow: 0.4, line: 1 }).ribbon(edge.map((x): Pt => [x, bend(x) - 0.72]), edge.map((x): Pt => [x, bend(x) - 0.44]), D + over + 0.03);
    });
    // The roof itself: a long bow of deep teal tiles.
    const m = 3; p.ink(ROOF, M.ring, { phase: 1, glow: 0.06 });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = -X + (2 * X * i) / n, b = -X + (2 * X * (i + 1)) / n, u = -D - over + ((2 * D + 2 * over) * j) / m, v = -D - over + ((2 * D + 2 * over) * (j + 1)) / m; p.quad(a, bend(a), v, b, bend(b), v, b, bend(b), u, a, bend(a), u, [j * 6, 0, j * 6, 1, j * 6 + 6, 1, j * 6 + 6, 0]); }
    p.ink(IVORY, M.block, { glow: 0.12 }); for (const e of [-1, 1]) p.at(e * W, 0, 0, e * (PI / 2), () => p.face(-D, D, UP + 9, eave + 0.6, 0));
    if (near) inside(p, d, D, out);
  });
}
/** The room itself stands open at both ends: you look through it from the forecourt to the sky over the city. */
function inside(p: Press, d: Level, D: number, out: Extras) {
  const W = HALL.w - 0.6, fine = d > 1;
  p.ink(MARBLE, M.paving).slab(-W - 0.6, W + 0.6, -D, D, UP + 0.02);
  for (const e of [-1, 1]) p.at(e * W, UP, 0, -e * (PI / 2), () => {
    // Side walls: an arcade below, a screen of pierced stone with light behind it above.
    windows(p, D - 1.4, 8.4, 0, 5, d, { eave: 0, rail: false, glow: 0.8, seed: 2, open: 0.62, head: 2.1 });
    p.ink(SHELL, M.jali, { phase: 85, glow: 0.8 }); for (let i = 0; i < 4; i++) { const w = (2 * D - 2.8) / 4, x = -D + 1.4 + (i + 0.5) * w; p.face(x - w / 2 + 0.5, x + w / 2 - 0.5, 9.4, 15.6, 0.02); }
    p.ink(IVORY, M.block, { glow: 0.7 }).face(-D + 0.4, D - 0.4, 8.4, 17.4, -0.05);
    if (fine) p.ink(GOLD, M.paint, { glow: 0.6 }).box(-D + 0.6, D - 0.6, 8.5, 8.8, 0, 0.3, "blr").box(-D + 0.6, D - 0.6, 16.2, 16.6, 0, 0.3, "blr");
  });
  vault(p, W + 0.5, -D + 0.2, D - 0.2, (x) => bend(x) - 1.6, 5, 5, d);
  // The spring of the palace: a basin with one jet, and a channel that carries its water out to the garden.
  const y = UP + 0.02, n = fine ? 16 : 8;
  if (fine) { p.ink(INDIGO, M.paving); star(p, 0, 0, 7.6, y + 0.02); p.ink(GOLD, M.paving); star(p, 0, 0, 5.6, y + 0.04); }
  p.ink(MARBLE, M.block, { glow: 0.5 }).lathe([[3.4, 0], [3.4, 0.5], [2.9, 0.5]], 0, y, 0, n, false); p.ink(WATER, M.water, { line: 1 }).lathe([[2.95, 0.42], [0.02, 0.424]], 0, y, 0, n, false);
  p.ink(LIT, M.lamp, { phase: 8, line: 0 }).lathe([[2.89, 0.5], [2.89, 0.43]], 0, y, 0, n, false);
  p.ink(FOAM, M.paint, { glow: 0.6, line: 1 }).lathe([[0.12, 0.42], [0.09, 2.4], [0.22, 3.2], [0.02, 3.5]], 0, y, 0, 5, true); if (fine) for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, q = (t: number): [number, number, number] => [sin(a) * 1.5 * t, y + 3.3 + 1.5 * t - 4.4 * t * t, cos(a) * 1.5 * t]; for (let j = 0; j < 3; j++) p.rod(...q(j / 3), ...q((j + 1) / 3), 0.03); }
  p.ink(WATER, M.water, { line: 1 }).slab(-0.9, 0.9, -D - 1.7, -3.2, y + 0.1); p.ink(MARBLE, M.block, { glow: 0.5 }); for (const e of [-1, 1]) p.at(e * 1.1, 0, (-D - 4.9) / 2, PI / 2, () => p.box(-(D - 1.5) / 2, (D - 1.5) / 2, y, y + 0.22, -0.2, 0.2, "dlr"));
  p.shine(0, UP, 0, 14, 1.3, 1); p.shine(0, UP, -10, 9, 0.9, 3); p.shine(0, UP, 10, 9, 0.9, 1);
  // Three rings of lamps hang over it.
  p.at(0, UP + 9, 0, 0, () => {
    if (!fine) return void p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.4, 0], [3, 0.8], [2.2, 2.2], [0.2, 4.6]], 0, 0, 0, 6, true);
    p.ink(GOLD, M.iron).lathe([[0.5, -0.8], [0.9, 0.1], [0.3, 0.9], [0.24, 3], [0.6, 3.6], [0.05, 9]], 0, 0, 0, 6, true);
    for (const [r, h, k] of [[3.4, 0, 12], [2.3, 1.5, 8], [1.2, 2.8, 5]] as const) { p.ink(GOLD, M.paint, { glow: 0.5 }).lathe([[r, h], [r + 0.05, h + 0.28], [r - 0.08, h + 0.28], [r - 0.08, h]], 0, 0, 0, k, false); p.ink(HONEY, M.lamp, { phase: 9 }); for (let i = 0; i < k; i++) { const a = (i / k) * 2 * PI; p.lathe([[0.1, 0.28], [0.24, 0.62], [0.02, 1.16]], sin(a) * r, h, cos(a) * r, 4, true); } }
  });
  if (!fine) return;
  for (const [x, z, yaw, pose, k, look] of [[-4.6, 3.4, 1.9, 2, 1, "sadri"], [-3.6, 4.4, -1.6, 2, 2, "dupatta"], [5.2, -5.4, PI, 4, 3, "elder"], [6.6, 1.6, -2, 0, 4, "braid"], [-7.4, -9, PI - 0.3, 3, 5, "youth"]] as const) person(p, out, x, UP + 0.02, z, yaw, k * 61 + 7, pose, look);
}

/* ---- the storeys either side ---- */
function wings(p: Press, d: Level, e: number) {
  const inner = e > 0 ? 3 : 1, side = min(d, 1) as Level;
  // Lower storey: a colonnade on the garden, tall windows on the court.
  p.at(e * 32.5, UP, 2, 0, () => around(p, 17.5, 12, (W, D, i) => {
    if (i === inner) return;
    if (i === 2) colonnade(p, W, 9, D, 6, d, { seed: e > 0 ? 1 : 4 }); else windows(p, W, 9, D, i % 2 ? 4 : 6, i ? side : d, { seed: i * 2 + (e > 0 ? 1 : 4) });
  }));
  p.ink(WARM, M.paving); for (const [a, b] of [[15, 32.5], [32.5, 50]] as const) p.slab(e > 0 ? a : -b, e > 0 ? b : -a, -10, 14, UP + 9.02);
  // Upper storey: set back behind a terrace, under one long bow roof.
  p.at(e * 25.5, UP + 9, 2.5, 0, () => {
    around(p, 10.5, 7.5, (W, D, i) => { if (i !== inner) windows(p, W, 7, D, i % 2 ? 2 : 4, i % 2 ? side : d, { seed: i + (e > 0 ? 3 : 5), eave: 0, rail: false, foot: 0.4, head: 1.7, open: 0.62 }); });
    bow(p, 10.5, 7.5, 7, 7.4, d, { over: 2, droop: 2.4, into: e > 0 ? "l" : "r", glow: 0.05 });
  });
}
/** A bow-roofed house at each end of the terrace, one step forward. */
function endHouse(p: Press, d: Level, e: number) {
  p.at(e * 57.5, UP, -6, 0, () => {
    around(p, 7.5, 9, (W, D, i) => { const hidden = i === (e > 0 ? 3 : 1); (i === 2 ? colonnade : windows)(p, W, 8.4, D, i % 2 ? 3 : i ? 3 : 2, hidden ? (min(d, 1) as Level) : d, { seed: i * 3 + 2, eave: 0, rail: false, deep: 3 }); });
    bow(p, 7.5, 9, 8.4, 5.6, d, { over: 1.8, droop: 1.8, glow: 0.05 });
  });
}

/* ---- the lantern towers ---- */
/** Three open rooms, one on top of the other, each full of light and each under its own curved eave. */
function tower(p: Press, d: Level, e: number) {
  p.at(e * 43, UP + 9, 1, 0, () => {
    const tiers = [[5.2, 7.4, 2.1], [4.1, 6.8, 1.9], [3.1, 6.4, 4.8]] as const; let y = 0;
    tiers.forEach(([t, h, up], k) => {
      const next = tiers[k + 1], n = k < 2 ? 2 : 1;
      p.at(0, y, 0, 0, () => {
        around(p, t, t, (w, z, i) => {
          if (!d) { p.ink(HONEY, M.glass, { phase: LAMPLIT[(i + k) % 7]!, line: 1 }).quad(-w, 0, z - 0.2, w, 0, z - 0.2, w, h - 1.2, z - 0.2, -w, h - 1.2, z - 0.2, PLAIN); p.ink(MARBLE, M.paint, { glow: 0.7 }).face(-w, w, h - 1.6, h, z); for (const x of [-w + 0.4, w - 0.4]) p.face(x - 0.4, x + 0.4, 0, h - 1.6, z); return; }
          const pitch = (2 * w) / n, holes = Array.from({ length: n }, (_, j) => hole(d > 1 ? "ogee" : "point", -w + (j + 0.5) * pitch, pitch * 0.86, h - 3, h - 3, 1.7, 2));
          p.ink(MARBLE, M.paint, { glow: 0.6 }); let at = -w; for (const g of holes) { p.face(at, g.x - g.w / 2, h - 3, h, z).ribbon(g.head, g.head.map(([x]): Pt => [x, h]), z); at = g.x + g.w / 2; } p.face(at, w, h - 3, h, z);
          if (d > 1) for (const g of holes) p.sleeve(g.head, z - 0.4, z);
          for (let j = 0; j < n; j++) column(p, -w + 0.3 + (j * (2 * w - 0.6)) / n, 0, z - 0.3, h - 2.95, 0.3, j || d < 2 ? 1 : d, MARBLE, 0.7);
          if (d > 1) parapet(p, -w, w, 0, z + 0.1, 1, MARBLE, 0.5);
        });
        // A lamp as tall as a person hangs in every room.
        if (d) { p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.3, 1.4], [t * 0.34, 2.4], [t * 0.4, 3.6], [t * 0.2, 4.8], [0.05, 5.2]], 0, 0, 0, d > 1 ? 8 : 5, true); p.ink(SHELL, M.paint, { glow: 1 }).slab(-t, t, -t, t, h - 0.3, true); }
        p.ink(WARM, M.paving, { glow: 0.3 }).slab(-t, t, -t, t, 0.02);
        bow(p, t, t, h, up, d, next ? { over: 1.9, droop: 1, cut: [next[0], next[0]], glow: 0.1 } : { over: 1.7, droop: 1.3, finials: 1, glow: 0.1 });
      });
      y += h + up;
    });
  });
}

/* ---- the podium ---- */
function podium(p: Press, d: Level) {
  const X = 65, back = -20, front = 19;
  p.ink(RED, M.block, { glow: 0.3 }); p.at(0, 0, back, PI, () => p.face(-X, X, -0.2, UP - 0.5, 0)); p.at(0, 0, front, 0, () => p.face(-X, X, -0.2, UP - 0.5, 0)); for (const e of [-1, 1]) p.at(e * X, 0, (front + back) / 2, e * (PI / 2), () => p.face((back - front) / 2, (front - back) / 2, -0.2, UP - 0.5, 0));
  p.ink(MARBLE, M.paint, { glow: 0.3 }); p.at(0, 0, (front + back) / 2, 0, () => p.course(X, (front - back) / 2, UP - 0.5, UP, 0.3, d > 0));
  p.ink(WARM, M.paving); if (!d) { p.slab(-X, X, back, -9, UP); p.slab(-X, X, 3, front, UP); return; }
  for (const [x0, x1, z0, z1] of [[-X, X, back, -13], [-50, -15, -13, -10], [15, 50, -13, -10], [-X, -50, 3, front], [50, X, 3, front], [-50, 50, 14, front]] as const) p.slab(x0, x1, z0, z1, UP);
  for (const e of [-1, 1]) p.at(0, UP, back, PI, () => parapet(p, e < 0 ? -X : 14, e < 0 ? -14 : X, 0, 0, d, MARBLE, 0.4, true));
  for (const e of [-1, 1]) p.at(e * X, UP, -0.5, e * (PI / 2), () => parapet(p, -19.5, 19.5, 0, 0, d, MARBLE, 0.3));
}
