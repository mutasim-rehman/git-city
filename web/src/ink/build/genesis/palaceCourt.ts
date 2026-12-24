import { C, M, PI, box, cos, hole, hood, person, reveal, round, seen, sin, steps, tube, wall, cut, type Extras, type Level, type Press, type Pt, type V3, board } from "../places/kit";
import { LIT, balustrade, fountain, garage, pool } from "./kit";
import { BRICK, DARK, GOLD, HONEY, INDIGO, IVORY, MARBLE, RED, ROOF, ROSE, UP, WARM, bow, colonnade, column, mix, palaceLamp, parapet, windows } from "./palaceKit";
import { CLIPPED, HEDGE, LAWN, PATH } from "./palaceGarden";

/** The arrival side of Genesis Palace: a turning circle round a fountain, the canopy, the garage and the guest wing. */
export const RING = { z: 45.5, inner: 7.8, outer: 17.6 };
const SETTS = seen("#c9977c"), SETTS_DARK = seen("#a8725e");
/** The six garage doors, as x along the front of the wing. Open ones show a car. */
export const DOORS = [-14.9, -8.9, -2.9, 3.1, 9.1, 15.1].map((x, i) => ({ x, open: i === 1 || i === 2 || i === 4 }));
export const GARAGE = { x: -59, z: 43.5 };

export function court(p: Press, d: Level, out: Extras) {
  const near = d > 0, fine = d > 1;
  floor();
  stair();
  canopy();
  island();
  for (const e of [-1, 1]) { sideGate(e); front(e); }
  machines();
  guests();
  if (fine) people();

  function floor() {
    p.ink(SETTS, M.yard); for (const [x0, x1] of [[-58, -38], [-38, -19], [-19, 0], [0, 19], [19, 30]] as const) p.slab(x0, x1, 19.2, 63.8, 0.04);
    p.ink(LAWN, M.lawn, { phase: 1 }).slab(30, 58, 19.2, 63.8, 0.04);
    p.ink(PATH, M.paving); for (const e of [-1, 1]) p.slab(e > 0 ? 58 : -76, e > 0 ? 76 : -58, 19.4, 25.8, 0.06); p.slab(30, 58, 19.4, 25.8, 0.07);
    // The drive: a dark ring between two pale kerbs, with rays towards the house.
    const n = fine ? 40 : near ? 24 : 12, ring = (r0: number, r1: number, y: number) => p.at(0, 0, RING.z, 0, () => p.lathe([[r1, y], [r0, y + 0.001]], 0, 0, 0, n, false));
    p.ink(SETTS_DARK, M.yard); ring(RING.inner, RING.outer, 0.07); p.slab(-6, 6, 60, 64, 0.075);
    if (!near) return;
    p.ink(MARBLE, M.paving); ring(RING.outer, RING.outer + 0.8, 0.09); ring(RING.inner + 0.05, RING.inner + 0.7, 0.09);
    for (const e of [-1, 1]) p.slab(e * 6.4 - 0.4, e * 6.4 + 0.4, 62, 64, 0.1);
    if (fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; p.at(0, 0, RING.z, a, () => { p.ink(i % 2 ? MARBLE : BRICK, M.paving).quad(-0.5, 0.09, 24, 0.5, 0.09, 24, 0.22, 0.09, 18.6, -0.22, 0.09, 18.6); }); }
  }

  /** Fourteen broad steps up to the hall, with an elephant that carries a lamp on each side. */
  function stair() {
    steps(p, -10, 10, 19, 0, UP, MARBLE, M.block, 0.68);
    for (const e of [-1, 1]) {
      p.ink(IVORY, M.block, { glow: 0.3 }).box(e > 0 ? 10 : -12.6, e > 0 ? 12.6 : -10, 0, UP, 19, 22, "db").box(e > 0 ? 10 : -12.6, e > 0 ? 12.6 : -10, 0, 1.6, 22, 29.4, "db");
      if (near) { p.ink(MARBLE, M.block, { glow: 0.3 }).box(e > 0 ? 9.8 : -12.8, e > 0 ? 12.8 : -9.8, UP, UP + 0.3, 18.8, 22.2, "").box(e > 0 ? 9.8 : -12.8, e > 0 ? 12.8 : -9.8, 1.6, 1.9, 22, 29.6, ""); p.ink(INDIGO).face(e > 0 ? 10.4 : -12.2, e > 0 ? 12.2 : -10.4, 0.5, 1.2, 29.43); }
      p.at(e * 11.3, near ? 1.9 : 1.6, 26.2, 0, () => elephant(p, d));
      p.shine(e * 11.3, 0, 31, 9, 1.1, 1);
      if (near) balustrade(p, [e * 13.4, UP, 19.3], [e * 58, UP, 19.3], d, { kind: "screen", paint: MARBLE, top: "ball", every: 7 }); else p.ink(MARBLE, M.paint, { glow: 0.3 }).face(e > 0 ? 13 : -64, e > 0 ? 64 : -13, UP, UP + 1.2, 19.3);
      // The podium wall on this side is plain, with a clipped hedge and lamps at its foot.
      p.ink(CLIPPED, M.leaf).box(e > 0 ? 14 : -56, e > 0 ? 56 : -14, 0, 1.3, 19.4, 20.8, "db"); for (let i = 0; i < 4; i++) p.shine(e * (19 + i * 11), 0, 21.6, 8, 0.9, 0);
    }
  }

  /** A light bow roof over the foot of the stair, high enough to look through the hall under it. */
  function canopy() {
    const X = 10.6, z0 = 19.6, z1 = 34, y = 12.6, rise = 2.7, n = fine ? 12 : near ? 8 : 4, lift = (x: number) => y + rise * (1 - (x / X) ** 2), xs = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
    p.ink(ROOF, M.ring, { phase: 1, glow: 0.08 }); for (let i = 0; i < n; i++) { const a = xs[i]!, b = xs[i + 1]!; p.quad(a, lift(a), z1, b, lift(b), z1, b, lift(b), z0, a, lift(a), z0, [0, 0, 0, 1, 7, 1, 7, 0]); }
    p.ink(MARBLE, M.paint, { hollow: 0.03, glow: 0.9 }); for (let i = 0; i < n; i++) { const a = xs[i]!, b = xs[i + 1]!; p.quad(a, lift(a) - 0.5, z0, b, lift(b) - 0.5, z0, b, lift(b) - 0.5, z1, a, lift(a) - 0.5, z1); }
    p.ink(MARBLE, M.paint, { glow: 0.5 }).ribbon(xs.map((x): Pt => [x, lift(x) - 0.62]), xs.map((x): Pt => [x, lift(x) + 0.12]), z1 + 0.02);
    for (const e of [-1, 1]) p.at(e * X, 0, 0, e * (PI / 2), () => p.box(e > 0 ? -z1 : z0, e > 0 ? -z0 : z1, y - 0.62, y + 0.12, -0.3, 0.1, "b"));
    if (near) p.ink(GOLD, M.paint, { glow: 0.5, line: 1 }).ribbon(xs.map((x): Pt => [x, lift(x) - 0.4]), xs.map((x): Pt => [x, lift(x) - 0.12]), z1 + 0.05);
    for (const e of [-1, 1]) for (const [z, foot] of [[32.6, 0], [20.6, UP]] as const) { if (!near) { p.ink(MARBLE, M.paint, { glow: 0.6 }); box(p, e * 9.7, foot, z, 0.8, y - foot, 0.8, "ud"); continue; } for (const q of [-0.42, 0.42]) column(p, e * 9.7 + q, foot, z, y - foot - 0.4, 0.34, d, MARBLE, 0.6); p.ink(IVORY, M.block).box(e * 9.7 - 1.1, e * 9.7 + 1.1, foot, foot + 0.5, z - 0.7, z + 0.7, "d"); p.ink(GOLD).box(e * 9.7 - 1.05, e * 9.7 + 1.05, y - 0.62, y - 0.3, z - 0.5, z + 0.5, ""); }
    // The name of the house, lit from below.
    const w = 11; p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-w / 2 - 1, w / 2 + 1, y - 0.5, y + 1.5, z1 - 0.3, z1 + 0.14, near ? "" : "b"); board(p, out, "home_palace", 0, y + 0.5, z1 + 0.14, w, GOLD, 0.1);
    if (fine) for (const x of [-4, 0, 4]) { p.ink(C.ink, M.iron).rod(x, lift(x) - 0.5, 27, x, y - 1.6, 27, 0.04); p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.1, -1.9], [0.55, -1.4], [0.7, -0.7], [0.4, -0.2], [0.1, 0]], x, y - 1.6, 27, 8, true); p.ink(GOLD, M.iron).lathe([[0.74, -0.86], [0.74, -0.7]], x, y - 1.6, 27, 8, false); }
    p.shine(0, 0, 32, 14, 1.3, 1); p.shine(0, 0, 25, 10, 1, 1);
  }

  /** The island: a fountain of three bowls in a ring of flowers. */
  function island() {
    p.at(0, 0, RING.z, 0, () => {
      const n = fine ? 28 : near ? 16 : 10;
      p.ink(MARBLE, M.block, { glow: 0.2 }).lathe([[RING.inner, 0], [RING.inner, 0.4], [RING.inner - 0.5, 0.4]], 0, 0, 0, n, false);
      p.ink(CLIPPED, M.leaf).lathe([[RING.inner - 0.5, 0.1], [RING.inner - 0.5, 1], [RING.inner - 1.3, 1]], 0, 0, 0, n, false);
      p.ink(ROSE, M.bloom, { phase: 8 }).lathe([[RING.inner - 1.3, 0.5], [4.6, 0.66]], 0, 0, 0, n, false);
    });
    fountain(p, 0, RING.z, 0.1, 4.5, d, { stone: MARBLE, tile: INDIGO, tiers: 3, jets: 12, bud: GOLD, hue: 3 });
    if (near) for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * 2 * PI; palaceLamp(p, sin(a) * 21, RING.z + cos(a) * 21 * (cos(a) > 0.5 ? 0.76 : 1), 0.04, d); }
    if (fine) for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.ink(CLIPPED, M.leaf).lathe([[0.1, 0.9], [0.62, 1.2], [0.72, 1.6], [0.5, 2.1], [0.04, 2.3]], sin(a) * (RING.inner - 0.9), 0, RING.z + cos(a) * (RING.inner - 0.9), 7, true); }
  }

  /** An arched gate at each end of the court leads round the house into the garden. */
  function sideGate(e: number) {
    p.at(e * 58, 0, 22.6, -e * (PI / 2), () => {
      const g = hole(fine ? "cusp" : "point", 0, 4.6, 0, 4, 2, fine ? undefined : 2);
      p.ink(IVORY, M.block, { glow: 0.3 }); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { if (near) wall(p, -3.6, 3.6, 0, 7.6, [g], 0.8); else { p.face(-3.6, 3.6, 0, 7.6, 0.8); } });
      if (!near) { p.ink(DARK, M.paint, { hollow: 0.4 }).face(-2.3, 2.3, 0, 5.4, 0.84); }
      else { p.ink(MARBLE, M.block, { hollow: 0.06, glow: 0.6 }); reveal(p, g, -0.8, 0.8, false); hood(p.ink(GOLD), g, 0.24, 0.8, 0.94, 4, fine); p.ink(INDIGO).face(-3.4, 3.4, 6.7, 7.3, 0.83); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.05, 4.2], [0.34, 4.6], [0.3, 5.1], [0.04, 5.4]], 0, 0, 0, 7, true); }
      p.shine(0, 0, 1.6, 8, 1, 0);
      bow(p, 3.6, 0.8, 7.6, 2, d, { over: 1, droop: 0.7, finials: near ? 3 : 1, glow: 0.05 });
    });
  }
  /** The wall towards the drive, pierced above and hedged behind, with a pair of lit piers at the opening. */
  function front(e: number) {
    const z = 63.2, a = e > 0 ? 8.4 : -78, b = e > 0 ? 78 : -8.4;
    p.ink(IVORY, M.block, { glow: 0.2 }).box(a, b, 0, 1.1, z - 0.4, z + 0.4, "du"); p.ink(MARBLE, M.block, { glow: 0.2 }).box(a, b, 1.1, 1.3, z - 0.55, z + 0.55, near ? "lr" : "dlr");
    if (near) { p.ink(MARBLE, M.jali, { phase: 40 }).box(a, b, 1.3, 2.5, z - 0.1, z + 0.1, "udlr"); p.ink(MARBLE, M.block).box(a, b, 2.5, 2.7, z - 0.3, z + 0.3, "lr"); const n = 9; for (let i = 0; i <= n; i++) { const x = mix(a, b, i / n); p.ink(IVORY, M.block, { glow: 0.2 }).box(x - 0.5, x + 0.5, 0, 2.9, z - 0.55, z + 0.55, "d"); p.ink(MARBLE).box(x - 0.62, x + 0.62, 2.9, 3.1, z - 0.66, z + 0.66, "d"); } } else p.ink(MARBLE, M.paint, { glow: 0.2 }).face(a, b, 1.3, 2.7, z);
    p.ink(HEDGE, M.leaf).box(a + 0.6, b - 0.6, 0, 2.1, z - 2, z - 0.7, "db");
    p.at(e * 7.4, 0, z, 0, () => {
      p.ink(IVORY, M.block, { glow: 0.4 }).box(-1.1, 1.1, 0, 5.4, -1.1, 1.1, "d"); p.ink(MARBLE, M.block, { glow: 0.4 }).box(-1.4, 1.4, 5.4, 5.9, -1.4, 1.4, "");
      if (near) { p.box(-1.3, 1.3, 0, 0.6, -1.3, 1.3, "d"); p.ink(INDIGO); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => p.face(-0.6, 0.6, 1.2, 4.6, 1.13)); }
      lotusLamp(p, 0, 5.9, 0, 1.5, d); p.shine(-e * 1, 0, 0, 10, 1.1, 1);
    });
  }

  /** The garage: six doors for the machines, three of them up. */
  function machines() {
    p.at(GARAGE.x, 0, GARAGE.z, PI / 2, () => {
      const W = 18.4, H = 7.6, D = 14;
      if (near) garage(p, d, 0.1, 0.04, 0, DOORS.map((q) => ({ w: 5, open: q.open, style: "carriage" as const })), { gap: 1, h: 5, arch: "segment", rise: 0.9, paint: ROOF, trim: MARBLE, inside: WARM, deep: 11, seed: 4, wall: [-W, W, H - 1, IVORY, M.block] });
      else { p.ink(IVORY, M.block, { glow: 0.3 }).face(-W, W, 0, H - 1, 0); for (const q of DOORS) (q.open ? p.ink(DARK, M.glass, { phase: 31 }) : p.ink(ROOF)).face(q.x - 2.5, q.x + 2.5, 0, 4.8, 0.04); }
      p.ink(IVORY, M.block, { glow: 0.3 }).face(-W, W, H - 1, H, 0); p.at(0, 0, -D, PI, () => p.face(-W, W, 0, H, 0)); for (const e of [-1, 1]) p.at(e * W, 0, -D / 2, e * (PI / 2), () => windows(p, D / 2, H, 0, 2, d, { eave: 0, rail: false, seed: e + 3 }));
      if (near) { p.ink(INDIGO).face(-W, W, H - 1, H - 0.5, 0.04); if (fine) { p.ink(GOLD, M.paint, { line: 0 }); for (let i = 0; i < 30; i++) { const x = -W + ((i + 0.5) * 2 * W) / 30; p.quad(x, H - 0.98, 0.07, x + 0.34, H - 0.75, 0.07, x, H - 0.52, 0.07, x - 0.34, H - 0.75, 0.07); } } }
      p.ink(MARBLE, M.paint, { glow: 0.3 }).box(-W - 0.4, W + 0.4, H - 0.2, H + 0.2, -0.2, 1.1, near ? "b" : "bd");
      p.ink(WARM, M.paving).slab(-W, W, -D, 0, H + 0.02);
      for (const [yaw, w, q] of [[0, W, 0], [PI, W, D], [PI / 2, D / 2, W], [-PI / 2, D / 2, W]] as const) p.at(0, H, yaw === 0 || yaw === PI ? 0 : -D / 2, yaw, () => parapet(p, -w, w, 0, q === 0 ? -0.3 : q - 0.3, d, MARBLE, 0.2));
      // A summer house on the roof, for whoever waits for the car.
      p.at(-11, H, -7.4, 0, () => { for (const x of [-3.6, 0, 3.6]) for (const z of [-2.8, 2.8]) if (near) column(p, x, 0, z, 4.4, 0.26, 1, MARBLE, 0.5); else p.ink(MARBLE, M.paint, { glow: 0.5 }).box(x - 0.25, x + 0.25, 0, 4.4, z - 0.25, z + 0.25, "ud"); p.ink(MARBLE, M.paint, { glow: 0.7 }).box(-4, 4, 4.3, 4.7, -3.2, 3.2, near ? "u" : "ud"); bow(p, 4, 3.2, 4.7, 2.8, d, { over: 1.2, glow: 0.05 }); });
      if (fine) { p.ink(CLIPPED, M.leaf); for (const [x, w] of [[3, 3.4], [10, 3], [15.6, 1.6]] as const) { p.box(x - w, x + w, H, H + 1.2, -12.6, -11.2, "db"); } for (const x of [2, 7, 12]) { p.ink(C.clay).lathe([[0.5, 0], [0.7, 0.9], [0.8, 1], [0.6, 1]], x, H, -2.2, 8, true); p.ink(C.leaf, M.leaf).lathe([[0.4, 0.9], [1.1, 1.6], [0.8, 2.4], [0.05, 2.9]], x, H, -2.2, 7, false); } }
      for (let i = 0; i < 4; i++) p.shine(-15 + i * 10, 0, 6, 9, 0.8, 0);
    });
  }

  /** The guest wing stands behind a long still water with stepping stones. */
  function guests() {
    p.at(59, 0, 43.5, -PI / 2, () => {
      const W = 17.4, D = 13;
      p.ink(MARBLE, M.block, { glow: 0.2 }).box(-W - 0.4, W + 0.4, 0, 0.5, -D, 0.9, "db"); p.ink(WARM, M.paving).slab(-W, W, -4.6, 0.6, 0.52);
      p.at(0, 0.5, 0, 0, () => {
        colonnade(p, W, 6.8, 0, 7, d, { seed: 2, deep: 3.6, eave: 0, rail: false, head: 1.8 });
        for (const e of [-1, 1]) p.at(e * W, 0, -D / 2, e * (PI / 2), () => windows(p, D / 2, 6.8, 0, 2, d, { eave: 0, rail: false, seed: 3 + e }));
        p.at(0, 0, -D, PI, () => windows(p, W, 6.8, 0, 6, d, { eave: 0, rail: false, seed: 1 }));
        p.at(0, 6.8, -D / 2 - 0.8, 0, () => {
          p.ink(MARBLE, M.paint, { glow: 0.3 }).box(-W - 0.5, W + 0.5, -0.2, 0.24, -D / 2 - 0.2, D / 2 + 1.6, near ? "" : "d");
          parapet(p, -W, W, 0.24, D / 2 + 1.2, d, MARBLE, 0.3);
          p.at(0, 0.2, 0, 0, () => { for (const [yaw, w, q, n] of [[0, W, D / 2 - 0.8, 7], [PI, W, D / 2, 6], [PI / 2, D / 2 - 0.8, W, 2], [-PI / 2, D / 2 - 0.8, W, 2]] as const) p.at(0, 0, 0, yaw, () => windows(p, w, 5, q, n, d, { eave: 0, rail: false, head: 1.1, foot: 0.3, inlay: null, seed: n })); bow(p, W, D / 2 - 0.4, 5, 5.2, d, { over: 1.6, droop: 1.6, glow: 0.05 }); });
        });
      });
      const y = pool(p, -15.4, 15.4, 5, 14, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.36, drop: 0.1 });
      if (near) for (let i = 0; i < 6; i++) { p.ink(MARBLE, M.block).box(-1.1, 1.1, y - 0.1, y + 0.12, 5.4 + i * 1.46, 6.4 + i * 1.46, "d"); }
      if (near) for (const x of [-11, 11]) { p.ink(MARBLE, M.block).lathe([[2, y - 0.1], [2, y + 0.3], [1.7, y + 0.3]], x, 0, 9.5, fine ? 12 : 8, false); p.ink(ROSE, M.bloom, { phase: 5 }).lathe([[1.8, y + 0.24], [0.02, y + 0.4]], x, 0, 9.5, fine ? 12 : 8, false); }
      for (let i = 0; i < 4; i++) p.shine(-13 + i * 8.8, 0.5, 1, 7, 0.9, 0);
      if (near) for (const e of [-1, 1]) palaceLamp(p, e * 17.6, 15.4, 0.04, d);
    });
  }

  /** Guards at the canopy, a driver with his cloth, guests who have just arrived. */
  function people() {
    for (const [x, z, yaw, pose, k, look, y] of [[-8, 31.4, 0.1, 5, 1, "worker", 0], [8, 31.4, -0.1, 5, 2, "worker", 0], [-5.2, 60.8, 0.2, 5, 3, "worker", 0], [2.6, 30.6, 2.6, 2, 4, "sadri", 0], [3.6, 29.9, -0.6, 2, 5, "dupatta", 0], [-2.6, 25.2, PI, 0, 6, "office", 1.55], [-49, 47.2, -1.2, 7, 7, "worker", 0], [-46.6, 34.4, 1.9, 4, 8, "office", 0], [-45.4, 35.2, -2.2, 2, 9, "youth", 0], [13.4, 53.6, -2.4, 7, 10, "worker", 0], [44, 24, 1, 0, 11, "braid", 0], [42.6, 24.6, 1, 0, 12, "child", 0], [60.4, 38, -PI / 2, 1, 13, "elder", 0.52], [60.6, 50.4, -PI / 2, 2, 14, "dupatta", 0.52], [60.8, 52, -PI / 2 - 0.6, 2, 15, "braid", 0.52], [-34, 23.6, 0.6, 3, 16, "youth", 0]] as const) person(p, out, x, y, z, yaw, k * 47 + 9, pose, look);
  }
  void cut; void tube; void round; void LIT; void RED;
}

/** A lamp in the shape of a lotus bud: petals of gilded metal round a flame. */
export function lotusLamp(p: Press, x: number, y: number, z: number, s: number, d: Level) {
  p.at(x, y, z, 0, () => {
    p.ink(GOLD, M.paint, { glow: 0.3 }).lathe([[s * 0.5, 0], [s * 0.22, s * 0.16], [s * 0.2, s * 0.34], [s * 0.42, s * 0.46]], 0, 0, 0, d > 1 ? 8 : 5, true);
    p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[s * 0.34, s * 0.44], [s * 0.6, s * 0.9], [s * 0.5, s * 1.4], [s * 0.04, s * 2]], 0, 0, 0, d > 1 ? 8 : d ? 5 : 4, true);
    if (d > 1) for (let i = 0; i < 6; i++) p.at(0, 0, 0, (i / 6) * 2 * PI, () => { p.ink(GOLD, M.paint, { glow: 0.4, line: 1 }).quad(-s * 0.2, s * 0.44, s * 0.4, s * 0.2, s * 0.44, s * 0.4, s * 0.25, s * 0.86, s * 0.7, -s * 0.25, s * 0.86, s * 0.7).quad(-s * 0.25, s * 0.86, s * 0.7, s * 0.25, s * 0.86, s * 0.7, 0, s * 1.36, s * 0.78, 0, s * 1.36, s * 0.78); });
  });
}
/** A stone elephant about three and a half high with a saddle cloth of inlay and a lamp on its back. It looks along +z. */
export function elephant(p: Press, d: Level) {
  if (!d) { p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-1, 1, 0.8, 3, -1.4, 1.6, "d").box(-1, 1, 0, 0.8, -1.2, 1.2, "ud"); return void p.ink(HONEY, M.lamp, { phase: 8 }).box(-0.4, 0.4, 3, 4.2, -0.6, 0.2, "d"); }
  const n = d > 1 ? 9 : 6, stone = () => p.ink(MARBLE, M.paint, { glow: 0.4 });
  const chain = (list: readonly (readonly [number, number, number, number])[], sides = n) => { for (let i = 0; i + 1 < list.length; i++) { const [x0, y0, z0, r0] = list[i]!, [x1, y1, z1, r1] = list[i + 1]!; tube(p, [x0, y0, z0], [x1, y1, z1], r0, r1, sides, i === 0 || i === list.length - 2); } };
  stone();
  for (const e of [-1, 1]) for (const z of [-0.86, 0.94]) p.lathe([[0.42, 0], [0.36, 0.3], [0.33, 1], [0.44, 1.7]], e * 0.6, 0, z, d > 1 ? 7 : 4, true);
  chain([[0, 1.9, -1.62, 0.3], [0, 2, -1.34, 0.82], [0, 2.12, -0.6, 1.12], [0, 2.14, 0.4, 1.14], [0, 2.3, 1.1, 0.86]]);
  chain([[0, 2.5, 0.9, 0.78], [0, 2.86, 1.5, 0.84], [0, 2.7, 2.02, 0.6], [0, 2.3, 2.3, 0.4]]);
  chain([[0, 2.4, 2.2, 0.4], [0, 1.6, 2.5, 0.29], [0, 1.06, 2.9, 0.22], [0, 1.1, 3.34, 0.18], [0, 1.6, 3.56, 0.14], [0, 2.02, 3.44, 0.11]], d > 1 ? 7 : 4);
  // Ears spread like fans, and tusks.
  const ear: V3[] = [[0, 0.7, 0], [0.62, 0.78, 0], [1.02, 0.36, 0], [0.96, -0.3, 0], [0.56, -0.86, 0], [0.12, -0.5, 0]];
  for (const e of [-1, 1]) p.at(e * 0.66, 2.86, 1.36, e * 0.5, () => { const o = ear.map(([x, y]): Pt => [e * x, y]); stone(); cut(p, o, -0.07, 0.07); if (d > 1) p.ink(ROSE, M.paint, { line: 1 }).flat(o.map(([x, y]): Pt => [x * 0.7 + e * 0.14, y * 0.7]), 0.09); });
  p.ink(GOLD, M.paint, { glow: 0.3 }); for (const e of [-1, 1]) p.rod(e * 0.36, 2.3, 2.1, e * 0.44, 1.9, 2.66, 0.09).rod(e * 0.44, 1.9, 2.66, e * 0.4, 1.98, 3, 0.06);
  // The cloth: crimson with a gold hem, laid over the back.
  const cloth = (z0: number, z1: number, r: number, paint: string) => { p.ink(paint, M.paint, { glow: 0.2, line: 1 }); const m = d > 1 ? 8 : 5; for (let i = 0; i < m; i++) { const a = -1.9 + (3.8 * i) / m, b = -1.9 + (3.8 * (i + 1)) / m, q = (t: number, z: number): V3 => [-sin(t) * -r, 2.13 + cos(t) * r, z]; p.quad(...q(a, z1), ...q(b, z1), ...q(b, z0), ...q(a, z0)); } };
  cloth(-0.72, 0.52, 1.19, ROSE); cloth(0.36, 0.52, 1.22, GOLD); cloth(-0.72, -0.56, 1.22, GOLD);
  p.ink(GOLD, M.paint, { glow: 0.3, line: 1 }).quad(-0.3, 3.36, 2, 0.3, 3.36, 2, 0, 2.72, 2.5, 0, 2.72, 2.5);
  p.at(0, 3.24, -0.1, 0, () => lotusLamp(p, 0, 0, 0, 0.72, d));
}
