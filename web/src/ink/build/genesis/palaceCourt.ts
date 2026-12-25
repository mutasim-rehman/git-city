import { C, M, PI, board, cos, flag, hole, hood, parasol, person, reveal, seen, sin, steps, wall, type Extras, type Level, type Press, type Pt } from "../places/kit";
import { dining, fountain, garage, pool } from "./kit";
import { BRICK, DARK, GOLD, HONEY, INDIGO, IVORY, MARBLE, PLAIN, ROOF, ROSE, UP, WARM, bow, colonnade, column, kiosk, lotusLamp, mix, palaceLamp, parapet, scallop, spire, star, windows } from "./palaceKit";
import { CLIPPED, HEDGE, LAWN, PATH } from "./palaceGarden";
import { elephant } from "./palaceStatues";
import { vault } from "./palaceVault";

/** The arrival side of Genesis Palace: a turning circle round a fountain, the canopy, the garage and the guest wing. */
export const RING = { z: 45.5, inner: 7.8, outer: 17.6 };
const SETTS = seen("#c9977c"), SETTS_DARK = seen("#a8725e");
/** The garage stands along the west side of the court and looks east. Its doors are given along its own front. */
export const GARAGE = { x: -59, z: 43.5 };
export const DOORS = [-14.9, -8.9, -2.9, 3.1, 9.1, 15.1].map((x, i) => ({ x, open: i === 1 || i === 2 || i === 4 }));

export function court(p: Press, d: Level, out: Extras) {
  if (!d) return far(p, out);
  const fine = d > 1, side = 1 as Level;
  floor();
  stair();
  canopy();
  island();
  for (const e of [-1, 1]) { sideGate(e); front(e); }
  machines();
  guests();
  lawn();
  if (fine) people();

  function floor() {
    p.ink(SETTS, M.yard); for (const [x0, x1] of [[-58, -38], [-38, -19], [-19, 0], [0, 19], [19, 30]] as const) p.slab(x0, x1, 19.2, 63.8, 0.04);
    p.ink(LAWN, M.lawn, { phase: 1 }).slab(30, 58, 19.2, 63.8, 0.04);
    p.ink(PATH, M.paving); for (const e of [-1, 1]) p.slab(e > 0 ? 58 : -76, e > 0 ? 76 : -58, 19.4, 25.8, 0.06); p.slab(30, 58, 19.4, 25.8, 0.07);
    // The drive: a dark ring between two pale kerbs, with rays towards the house.
    const n = fine ? 36 : 20, ring = (r0: number, r1: number, y: number) => p.at(0, 0, RING.z, 0, () => p.lathe([[r1, y], [r0, y + 0.001]], 0, 0, 0, n, false));
    p.ink(SETTS_DARK, M.yard); ring(RING.inner, RING.outer, 0.07); p.slab(-6, 6, 60, 64, 0.075);
    p.ink(MARBLE, M.paving); ring(RING.outer, RING.outer + 0.8, 0.09); ring(RING.inner + 0.05, RING.inner + 0.7, 0.09);
    for (const e of [-1, 1]) p.slab(e * 6.4 - 0.4, e * 6.4 + 0.4, 62, 64, 0.1);
    for (const z of [38.6, 50.2]) { p.ink(MARBLE, M.block, { glow: 0.2 }).lathe([[1.9, 0], [1.9, 0.6], [1.5, 0.6]], -39, 0, z, fine ? 12 : 8, false); p.ink(ROSE, M.bloom, { phase: 6 }).lathe([[1.55, 0.5], [0.02, 0.8]], -39, 0, z, fine ? 12 : 8, false); p.shine(-39, 0, z, 7, 0.8, 0); }
    // The court in front of the garage is laid in large squares with a star in each.
    for (const x of [-55.6, -39, -22.4]) p.slab(x - 0.3, x + 0.3, 27, 62, 0.085); for (const z of [27, 38.6, 50.2, 61.8]) p.slab(-55.6, -22.4, z - 0.3, z + 0.3, 0.09);
    if (!fine) return;
    for (const x of [-47.3, -30.7]) for (const z of [32.8, 44.4, 56]) { p.ink(BRICK, M.paving); star(p, x, z, 3.4, 0.09); p.ink(MARBLE, M.paving); star(p, x, z, 1.5, 0.11); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; if (Math.abs(sin(a)) < 0.3) continue; p.at(0, 0, RING.z, a, () => { p.ink(i % 2 ? MARBLE : BRICK, M.paving).quad(-0.5, 0.1, 22.4, 0.5, 0.1, 22.4, 0.22, 0.1, 18.6, -0.22, 0.1, 18.6); }); }
  }

  /** Fourteen broad steps up to the hall, with an elephant that carries a lamp on each side. */
  function stair() {
    steps(p, -10, 10, 19, 0, UP, MARBLE, M.block, 0.68);
    for (const e of [-1, 1]) {
      const a = e > 0 ? 10 : -12.6, b = a + 2.6;
      p.ink(IVORY, M.block, { glow: 0.3 }).box(a, b, 0, UP, 19, 22, "db").box(a, b, 0, 1.6, 22, 29.4, "db");
      p.ink(MARBLE, M.block, { glow: 0.3 }).box(a - 0.2, b + 0.2, UP, UP + 0.3, 18.8, 22.2, "d").box(a - 0.2, b + 0.2, 1.6, 1.9, 22, 29.6, "d"); p.ink(INDIGO).face(a + 0.4, b - 0.4, 0.5, 1.2, 29.43);
      p.at(e * 11.3, 1.9, 26.2, 0, () => elephant(p, d));
      p.shine(e * 11.3, 0, 31, 9, 1.1, 1);
      p.at(0, UP, 19, 0, () => parapet(p, e > 0 ? 12.8 : -64.6, e > 0 ? 64.6 : -12.8, 0, 0, d, MARBLE, 0.3, true));
      // A clipped hedge and lamps stand at the foot of the terrace.
      p.ink(CLIPPED, M.leaf).box(e > 0 ? 14 : -56, e > 0 ? 56 : -14, 0, 1.3, 19.4, 20.8, "db"); for (let i = 0; i < 4; i++) p.shine(e * (19 + i * 11), 0, 21.6, 8, 0.9, 0);
    }
  }

  /** A light bow roof over the foot of the stair, high enough to look through the hall under it. */
  function canopy() {
    const X = 10.6, z0 = 19.6, z1 = 34, y = 12.6, rise = 2.7, n = fine ? 10 : 6, lift = (x: number) => y + rise * (1 - (x / X) ** 2), xs = Array.from({ length: n + 1 }, (_, i) => -X + (2 * X * i) / n);
    p.ink(ROOF, M.ring, { phase: 1, glow: 0.08 }); for (let i = 0; i < n; i++) { const a = xs[i]!, b = xs[i + 1]!; p.quad(a, lift(a), z1, b, lift(b), z1, b, lift(b), z0, a, lift(a), z0, [0, 0, 0, 1, 7, 1, 7, 0]); }
    vault(p, X - 0.1, z0, z1 - 0.1, (x) => lift(x) - 0.5, 5, 3, d, 1.25);
    p.ink(MARBLE, M.paint, { glow: 0.5 }).ribbon(xs.map((x): Pt => [x, lift(x) - 0.72]), xs.map((x): Pt => [x, lift(x) + 0.12]), z1 + 0.02);
    for (const e of [-1, 1]) p.at(e * X, 0, 0, e * (PI / 2), () => p.box(e > 0 ? -z1 : z0, e > 0 ? -z0 : z1, y - 0.72, y + 0.12, -0.3, 0.1, "b"));
    p.ink(GOLD, M.paint, { glow: 0.5, line: 1 }).ribbon(xs.map((x): Pt => [x, lift(x) - 0.42]), xs.map((x): Pt => [x, lift(x) - 0.14]), z1 + 0.05);
    for (const e of [-1, 1]) for (const [z, foot] of [[32.6, 0], [20.6, UP]] as const) { if (fine) for (const q of [-0.44, 0.44]) column(p, e * 9.7 + q, foot, z, y - foot - 0.5, 0.36, d, MARBLE, 0.6); else column(p, e * 9.7, foot, z, y - foot - 0.5, 0.6, 1, MARBLE, 0.6); p.ink(IVORY, M.block).box(e * 9.7 - 1.1, e * 9.7 + 1.1, foot, foot + 0.5, z - 0.7, z + 0.7, "d"); p.ink(GOLD).box(e * 9.7 - 1.05, e * 9.7 + 1.05, y - 0.86, y - 0.5, z - 0.5, z + 0.5, "u"); }
    // The name of the house, lit from below, between two lotus lamps.
    const w = 11.4; p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-w / 2 - 1, w / 2 + 1, y - 0.5, y + 1.5, z1 - 0.3, z1 + 0.14, ""); board(p, out, "home_palace", 0, y + 0.5, z1 + 0.14, w, GOLD, 0.1);
    for (const e of [-1, 1]) lotusLamp(p, e * (X - 0.4), y + 0.2, z1 - 0.4, 0.9, d); spire(p, 0, lift(0), z1 - 0.3, 0.8, d);
    if (fine) for (const x of [-4.2, 0, 4.2]) { p.ink(C.ink, M.iron).rod(x, lift(x) - 0.5, 27, x, y - 1.6, 27, 0.04); p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.1, -1.9], [0.55, -1.4], [0.7, -0.7], [0.4, -0.2], [0.1, 0]], x, y - 1.6, 27, 8, true); p.ink(GOLD, M.iron).lathe([[0.56, -1.44], [0.62, -1.38], [0.58, -1.3]], x, y - 1.6, 27, 8, false).lathe([[0.05, -2.3], [0.14, -2.05], [0.05, -1.86]], x, y - 1.6, 27, 5, true); p.ink(GOLD, M.iron).lathe([[0.74, -0.86], [0.74, -0.7]], x, y - 1.6, 27, 8, false); }
    p.shine(0, 0, 32, 14, 1.3, 1); p.shine(0, 0, 25, 10, 1, 1);
  }

  /** The island: a fountain of three bowls in a ring of flowers. */
  function island() {
    p.at(0, 0, RING.z, 0, () => {
      const n = fine ? 24 : 14, R = RING.inner, k = fine ? 8 : 4;
      p.ink(MARBLE, M.block, { glow: 0.2 }).lathe([[R, 0], [R, 0.4], [R - 0.5, 0.4]], 0, 0, 0, n, false);
      p.ink(CLIPPED, M.leaf).lathe([[R - 0.5, 0.1], [R - 0.5, 1], [R - 1.3, 1]], 0, 0, 0, n, false);
      p.ink(ROSE, M.bloom, { phase: 8 }).lathe([[R - 1.3, 0.5], [4.6, 0.66]], 0, 0, 0, n, false);
      p.ink(CLIPPED, M.leaf); for (let i = 0; i < k; i++) { const a = (i / k) * 2 * PI; p.lathe(fine ? [[0.38, 0.9], [0.72, 1.24], [0.74, 1.66], [0.48, 2.12], [0.04, 2.32]] : [[0.3, 0.9], [0.74, 1.45], [0.62, 2], [0.04, 2.3]], sin(a) * (R - 0.9), 0, cos(a) * (R - 0.9), fine ? 10 : 4, true); }
    });
    fountain(p, 0, RING.z, 0.1, 4.5, d, { stone: MARBLE, tile: INDIGO, tiers: 3, jets: 8, bud: GOLD, hue: 3 });
    for (const [x, z] of [[-14.6, 30.4], [14.6, 30.4], [-20.4, 45.5], [20.4, 45.5], [-14.6, 60.4], [14.6, 60.4]] as const) palaceLamp(p, x, z, 0.04, d);
    // Two standards of the house: crimson with a gold edge.
    for (const e of [-1, 1]) flag(p, e * 24, 61, 0, 15, ROSE, d, GOLD);
  }

  /** An arched gate at each end of the court leads round the house into the garden. */
  function sideGate(e: number) {
    p.at(e * 58, 0, 22.6, -e * (PI / 2), () => {
      const g = fine ? scallop(0, 4.6, 4, 2, 0) : hole("point", 0, 4.6, 0, 4, 2, 2);
      p.ink(IVORY, M.block, { glow: 0.3 }); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => wall(p, -3.6, 3.6, 0, 7.6, [g], 0.8));
      p.ink(MARBLE, M.block, { hollow: 0.06, glow: 0.6 }); reveal(p, g, -0.8, 0.8, false);
      if (fine) hood(p.ink(GOLD), g, 0.24, 0.8, 0.94, 4, false); p.ink(INDIGO).face(-3.4, 3.4, 6.7, 7.3, 0.83); p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.05, 4.2], [0.36, 4.7], [0.04, 5.4]], 0, 0, 0, fine ? 6 : 4, true);
      p.shine(0, 0, 1.6, 8, 1, 0);
      bow(p, 3.6, 0.8, 7.6, 2, d, { over: 1, droop: 0.7, finials: fine ? 3 : 1, glow: 0.05 });
    });
  }
  /** The wall towards the drive, pierced above and hedged behind, with a pair of lit piers at the opening. */
  function front(e: number) {
    const z = 63.2, a = e > 0 ? 8.4 : -78, b = e > 0 ? 78 : -8.4, n = fine ? 8 : 4;
    p.ink(IVORY, M.block, { glow: 0.2 }).box(a, b, 0, 1.1, z - 0.4, z + 0.4, "dulr"); p.ink(MARBLE, M.block, { glow: 0.2 }).box(a, b, 1.1, 1.3, z - 0.55, z + 0.55, "dlr");
    p.ink(MARBLE, M.jali, { phase: 40 }).box(a, b, 1.3, 2.5, z - 0.1, z + 0.1, "udlr"); p.ink(MARBLE, M.block).box(a, b, 2.5, 2.7, z - 0.3, z + 0.3, "lr");
    for (let i = 0; i <= n; i++) { const x = mix(a + 0.5, b - 0.5, i / n); p.ink(IVORY, M.block, { glow: 0.2 }).box(x - 0.5, x + 0.5, 0, 2.9, z - 0.55, z + 0.55, "ud"); p.ink(MARBLE).box(x - 0.62, x + 0.62, 2.9, 3.1, z - 0.66, z + 0.66, "d"); }
    p.ink(HEDGE, M.leaf).box(a + 0.6, b - 0.6, 0, 2.1, z - 2, z - 0.7, "df");
    p.at(e * 7.4, 0, z, 0, () => {
      p.ink(IVORY, M.block, { glow: 0.4 }).box(-1.1, 1.1, 0, 5.4, -1.1, 1.1, "ud"); p.ink(MARBLE, M.block, { glow: 0.4 }).box(-1.4, 1.4, 5.4, 5.9, -1.4, 1.4, "").box(-1.3, 1.3, 0, 0.6, -1.3, 1.3, "d");
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { p.ink(INDIGO, M.paint, { glow: 0.2 }).face(-0.6, 0.6, 1.2, 4.6, 1.13); if (fine) { p.ink(GOLD, M.paint, { glow: 0.5, line: 0 }); for (const y of [2, 2.9, 3.8]) p.quad(0, y - 0.4, 1.16, 0.4, y, 1.16, 0, y + 0.4, 1.16, -0.4, y, 1.16); } });
      lotusLamp(p, 0, 5.9, 0, 1.5, d); p.shine(-e * 1, 0, 0, 10, 1.1, 1);
    });
  }

  /** The garage: six doors for the machines, three of them up. */
  function machines() {
    p.at(GARAGE.x, 0, GARAGE.z, PI / 2, () => {
      const W = 18.4, H = 7.6, D = 14;
      garage(p, d, 0.1, 0.04, 0, DOORS.map((q) => ({ w: 5, open: q.open, style: "carriage" as const })), { gap: 1, h: 5, arch: "segment", rise: 0.9, paint: ROOF, trim: MARBLE, inside: WARM, deep: 11, seed: 4, wall: [-W, W, H - 1, IVORY, M.block] });
      p.ink(IVORY, M.block, { glow: 0.3 }).face(-W, W, H - 1, H, 0); p.at(0, 0, -D, PI, () => p.face(-W, W, 0, H, 0)); for (const e of [-1, 1]) p.at(e * W, 0, -D / 2, e * (PI / 2), () => windows(p, D / 2, H, 0, 2, side, { eave: 0, rail: false, seed: e + 3 }));
      p.ink(INDIGO).face(-W, W, H - 1, H - 0.5, 0.04); if (fine) { p.ink(GOLD, M.paint, { line: 0 }); for (let i = 0; i < 26; i++) { const x = -W + ((i + 0.5) * 2 * W) / 26; p.quad(x, H - 0.98, 0.07, x + 0.4, H - 0.75, 0.07, x, H - 0.52, 0.07, x - 0.4, H - 0.75, 0.07); } }
      p.ink(MARBLE, M.paint, { glow: 0.3 }).box(-W - 0.4, W + 0.4, H - 0.2, H + 0.2, -0.2, 1.1, "blr");
      p.ink(WARM, M.paving).slab(-W, W, -D, 0, H + 0.02);
      p.at(0, H, 0, 0, () => parapet(p, -W, W, 0, -0.3, d, MARBLE, 0.2, true)); for (const [yaw, w, q] of [[PI, W, D], [PI / 2, D / 2, W], [-PI / 2, D / 2, W]] as const) p.at(0, H, yaw === PI ? 0 : -D / 2, yaw, () => parapet(p, -w, w, 0, q - 0.3, side, MARBLE, 0.2));
      // Lamps and clipped trees between the doors.
      for (let i = 0; i < 7; i++) { const x = -17.9 + i * 6; if (i % 2) lotusLamp(p, x, 5.4, 0.5, 0.42, side); else { p.ink(IVORY, M.block, { glow: 0.2 }).lathe([[0.5, 0], [0.66, 0.9], [0.5, 0.9]], x, 0, 1.1, fine ? 7 : 4, true); p.ink(CLIPPED, M.leaf).lathe(fine ? [[0.42, 0.9], [0.8, 1.4], [0.6, 2.4], [0.3, 3.2], [0.03, 3.7]] : [[0.4, 0.9], [0.8, 1.5], [0.5, 2.6], [0.03, 3.7]], x, 0, 1.1, fine ? 9 : 4, true); } }
      // A summer house on the roof, for whoever waits for the car, and a small roof garden.
      p.at(-11, H, -7.4, 0, () => kiosk(p, 3.6, 2.8, 4.4, side, { rise: 2.8, over: 1.2, r: 0.3 }));
      p.ink(CLIPPED, M.leaf); for (const [x, w] of [[3, 3.4], [12, 4.6]] as const) p.box(x - w, x + w, H, H + 1.2, -12.6, -11.2, "db");
      if (fine) for (const x of [2, 7, 12]) { p.ink(C.clay).lathe([[0.5, 0], [0.8, 1], [0.6, 1]], x, H, -2.2, 6, true); p.ink(C.leaf, M.leaf).lathe([[0.4, 0.9], [1.05, 1.4], [0.95, 2.2], [0.05, 2.9]], x, H, -2.2, 8, true); }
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
        for (const e of [-1, 1]) p.at(e * W, 0, -D / 2, e * (PI / 2), () => windows(p, D / 2, 6.8, 0, 2, side, { eave: 0, rail: false, seed: 3 + e }));
        p.at(0, 0, -D, PI, () => windows(p, W, 6.8, 0, 5, side, { eave: 0, rail: false, seed: 1 }));
        p.at(0, 6.8, -D / 2 - 0.8, 0, () => {
          p.ink(MARBLE, M.paint, { glow: 0.3 }).box(-W - 0.5, W + 0.5, -0.2, 0.24, -D / 2 - 0.2, D / 2 + 1.6, "");
          parapet(p, -W, W, 0.24, D / 2 + 1.2, d, MARBLE, 0.3, true);
          p.at(0, 0.2, 0, 0, () => { for (const [yaw, w, q, n] of [[0, W, D / 2 - 0.8, 7], [PI, W, D / 2, 5], [PI / 2, D / 2 - 0.8, W, 2], [-PI / 2, D / 2 - 0.8, W, 2]] as const) p.at(0, 0, 0, yaw, () => windows(p, w, 5, q, n, yaw ? side : d, { eave: 0, rail: false, head: 1.1, foot: 0.3, inlay: null, seed: n })); bow(p, W, D / 2 - 0.4, 5, 5.2, d, { over: 1.6, droop: 1.6, glow: 0.05 }); });
        });
      });
      const y = pool(p, -15.4, 15.4, 5, 14, 0.05, d, { rim: MARBLE, tile: INDIGO, lip: 0.36, drop: 0.1 });
      p.ink(MARBLE, M.block); for (let i = 0; i < 6; i++) p.box(-1.1, 1.1, y - 0.1, y + 0.12, 5.4 + i * 1.46, 6.4 + i * 1.46, "d");
      for (const x of [-11, 11]) { p.ink(MARBLE, M.block).lathe([[2, y - 0.1], [2, y + 0.3], [1.7, y + 0.3]], x, 0, 9.5, fine ? 12 : 8, false); p.ink(ROSE, M.bloom, { phase: 5 }).lathe([[1.8, y + 0.24], [0.02, y + 0.4]], x, 0, 9.5, fine ? 12 : 8, false); }
      for (let i = 0; i < 4; i++) p.shine(-13 + i * 8.8, 0.5, 1, 7, 0.9, 0);
      for (const e of [-1, 1]) palaceLamp(p, e * 17.6, 15.4, 0.04, d);
    });
  }
  /** Tea is laid under parasols on the lawn of the guest wing. */
  function lawn() {
    for (const [x, z, k] of [[35.6, 36, 1], [35.2, 52.4, 2]] as const) { parasol(p, x, z, 0.04, 2.5, 3.5, C.cream, ROSE, side); dining(p, d, out, x, 0.05, z, 0.4, { n: 2, round: true, top: C.white, chairs: C.wood, cushion: C.crimson, full: 0.7, seed: k }); }
  }

  /** Guards at the canopy, a driver with his cloth, guests who have just arrived. */
  function people() {
    for (const [x, z, yaw, pose, k, look, y] of [[-8, 31.4, 0.1, 5, 1, "office", 0], [8, 31.4, -0.1, 5, 2, "office", 0], [-5.2, 60.8, 0.2, 5, 3, "sadri", 0], [2.6, 30.6, 2.6, 2, 4, "sadri", 0], [3.6, 29.9, -0.6, 2, 5, "dupatta", 0], [-2.6, 25.2, PI, 0, 6, "office", 1.55], [-49, 47.2, -1.2, 7, 7, "kameez", 0], [-46.6, 34.4, 1.9, 4, 8, "office", 0], [-45.4, 35.2, -2.2, 2, 9, "youth", 0], [12.2, 53.6, -2.4, 7, 10, "kameez", 0], [44, 24, 1, 0, 11, "braid", 0], [42.6, 24.6, 1, 0, 12, "child", 0], [60.4, 38, -PI / 2, 1, 13, "elder", 0.52], [60.6, 50.4, -PI / 2, 2, 14, "dupatta", 0.52], [60.8, 52, -PI / 2 - 0.6, 2, 15, "braid", 0.52], [-34, 23.6, 0.6, 3, 16, "youth", 0]] as const) person(p, out, x, y, z, yaw, k * 47 + 9, pose, look);
  }
}

/** The court from the other side of the valley: only its walls, roofs and lights. */
function far(p: Press, out: Extras) {
  p.ink(SETTS, M.yard).slab(-58, 30, 19.2, 63.8, 0.04); p.ink(LAWN, M.lawn).slab(30, 58, 19.2, 63.8, 0.04);
  p.ink(MARBLE, M.block, { glow: 0.3 }).quad(-10, 0, 28.6, 10, 0, 28.6, 10, UP, 19, -10, UP, 19);
  p.at(0, 0, RING.z, 0, () => { p.ink(CLIPPED, M.leaf).lathe([[7.6, 0], [7.4, 1], [0.02, 1.2]], 0, 0, 0, 7, false); p.ink(MARBLE, M.paint, { glow: 0.5 }).lathe([[4.6, 0.8], [1, 3], [2, 4.4], [0.02, 7]], 0, 0, 0, 5, false); });
  // The canopy.
  p.ink(ROOF, M.paint, { glow: 0.08 }).quad(-10.6, 12.6, 34, 0, 15.3, 34, 0, 15.3, 19.6, -10.6, 12.6, 19.6).quad(0, 15.3, 34, 10.6, 12.6, 34, 10.6, 12.6, 19.6, 0, 15.3, 19.6);
  p.ink(MARBLE, M.paint, { glow: 0.6 }).quad(-10.6, 11.9, 34, 10.6, 11.9, 34, 6, 14.6, 34, -6, 14.6, 34); for (const x of [-9.7, 9.7]) p.box(x - 0.6, x + 0.6, 0, 12, 32, 33.2, "udb");
  board(p, out, "home_palace", 0, 13.1, 34.14, 11.4, GOLD, 0.1);
  for (const e of [-1, 1]) {
    p.ink(IVORY, M.block, { glow: 0.2 }).face(e > 0 ? 8.4 : -78, e > 0 ? 78 : -8.4, 0, 2.8, 63.2); p.box(e * 7.4 - 1.1, e * 7.4 + 1.1, 0, 5.8, 62, 64.4, "db"); p.ink(HONEY, M.lamp, { phase: 8 }).box(e * 7.4 - 0.7, e * 7.4 + 0.7, 5.8, 8, 62.5, 63.9, "db");
    p.at(e * 58, 0, 22.6, -e * (PI / 2), () => { p.ink(IVORY, M.block, { glow: 0.3 }).box(-3.6, 3.6, 0, 7.6, -0.8, 0.8, "ud"); p.ink(HONEY, M.glass, { phase: 206 }).quad(-2.2, 0, 0.84, 2.2, 0, 0.84, 2.2, 5.4, 0.84, -2.2, 5.4, 0.84, PLAIN); bow(p, 3.6, 0.8, 7.6, 2, 0, { over: 1, droop: 0.7, finials: 0, glow: 0.05 }); });
  }
  p.at(GARAGE.x, 0, GARAGE.z, PI / 2, () => {
    p.ink(IVORY, M.block, { glow: 0.3 }).box(-18.4, 18.4, 0, 8.6, -14, 0, "ud"); p.ink(WARM, M.paving).slab(-18.4, 18.4, -14, 0, 7.6);
    for (const q of DOORS) if (q.open) p.ink(DARK, M.glass, { phase: 31 }).quad(q.x - 2.5, 0, 0.06, q.x + 2.5, 0, 0.06, q.x + 2.5, 4.8, 0.06, q.x - 2.5, 4.8, 0.06, PLAIN); else p.ink(ROOF).face(q.x - 2.5, q.x + 2.5, 0, 4.8, 0.06);
    p.at(-11, 7.6, -7.4, 0, () => kiosk(p, 3.6, 2.8, 4.4, 0, { rise: 2.8, over: 1.2, finials: 1 }));
  });
  p.at(59, 0, 43.5, -PI / 2, () => {
    p.at(0, 0.5, 0, 0, () => { colonnade(p, 17.4, 6.8, 0, 7, 0, { seed: 2, eave: 0, rail: false }); p.ink(IVORY, M.block, { glow: 0.2 }).box(-17.4, 17.4, 0, 6.8, -13, -0.3, "udf"); });
    p.at(0, 7.3, -7.3, 0, () => { p.ink(IVORY, M.block, { glow: 0.3 }).box(-17.4, 17.4, 0, 5.4, -6.4, 5.7, "ud"); p.at(0, 0.2, 0, 0, () => windows(p, 17.4, 5, 5.72, 7, 0, { eave: 0, rail: false, head: 1.1, foot: 0.3, inlay: null })); p.ink(WARM, M.paving).slab(-17.4, 17.4, 5.7, 7.3, 0); bow(p, 17.4, 6.1, 5.2, 5.2, 0, { over: 1.6, droop: 1.6, glow: 0.05 }); });
    pool(p, -15.4, 15.4, 5, 14, 0.05, 0, { rim: MARBLE });
  });
}
