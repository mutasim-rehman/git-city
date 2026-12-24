import type { Hole } from "../../press";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, abs, bayLamps, bays, board, cat, chest, coil, cos, cut, doors, drive, framed, lantern, marked, max, min, onBack, onSide, paint, person, plankBench, rail, reveal,
  rnd, shelfOf, sin, tools, tube, upright, wall, type Pt, type Street, type V3,
} from "./common";

/**
 * Azure Pass Lodge: stone below, cedar above, and a roof steep enough to throw off the
 * snow. Drivers stop here to put on chains, and stay for the soup.
 */
const W0 = WALLS.azure, CEDAR = paint("#96562f"), DARK = paint("#5c3322"), HONEY = paint("#c0793f"), SLATE = paint("#2f5f6e"), SNOW = paint("#f4ece2"), SHADE = paint("#b9c6d2"), STONE = paint("#9a8878"), MORTAR = paint("#5d5049"), TEAL = paint("#2f7d78");
const ROCKS = [paint("#a5917f"), paint("#8b7a6e"), paint("#b8a28a"), paint("#7d706a"), paint("#a3806a")], FLAGS = [paint("#2f62a8"), C.white, C.red, C.green, C.mustard];
const L = -9.6, R = 9.6, CZ = -2.4, HD = 5.6, EAVE = 6.9, RISE = 7.3, RIDGE = EAVE + RISE, K = RISE / HD, OVER = 1.1, X = R + OVER, LOW = EAVE - OVER * K;
/** The cross gable over the bays: its middle, half width, peak, and where its verge hangs. */
const GX = 3.2, GW = 5.2, PEAK = 13.3, GK = (PEAK - EAVE) / GW, GO = 0.95, VERGE = 5.1;
/** The balcony in the gable. */
const DECK = 6.72, REACH = 4.42;

export const azure: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  yard();
  body();
  roofs();
  gable();
  stack();
  bays(p, d, { floor: [paint("#b89878"), M.plank], wall: [HONEY, M.plank], low: [STONE, M.block], ceil: [C.wood, M.plank], h: 6.0, dado: 1.7 });
  p.shine(-6.4, FL, 4.6, 8, 0.95, 1).shine(0.4, FL, 5.2, 8.5, 0.9, 1).shine(6.6, FL, 5, 8, 0.8, 1);
  if (!near) return;
  porch();
  inside();
  forecourt();

  /** Stones of every size, laid flat on dark mortar. */
  function rubble(x0: number, x1: number, y0: number, y1: number, z: number, seed: number, size = 0.62) {
    p.ink(fine ? MORTAR : STONE, fine ? M.paint : M.block).face(x0, x1, y0, y1, z);
    if (!fine) return;
    const r = rnd(seed);
    for (let y = y0 + 0.04; y < y1 - 0.14; ) {
      const h = min(y1 - y - 0.03, size * (0.55 + 0.5 * r()));
      for (let x = x0 + 0.04; x < x1 - 0.14; ) {
        const w = min(x1 - x - 0.03, size * (0.8 + 1.2 * r())), c = min(0.12, w * 0.3, h * 0.3), j = () => (r() - 0.5) * 0.07;
        p.ink(ROCKS[Math.floor(r() * 5)]!, M.paint, { line: 1 }).flat([[x + c, y + j() * 0.5], [x + w - c, y + j() * 0.5], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h + j() * 0.4], [x, y + h - c], [x, y + c]], z + 0.02 + 0.03 * r());
        x += w + 0.05;
      }
      y += h + 0.05;
    }
  }
  function yard() {
    p.ink(paint("#a78d76"), M.paving).slab(-10.5, 10.5, -8.5, 8.5, FL - 0.02);
    p.ink(STONE, M.block); p.face(-10.5, 10.5, -2.4, FL - 0.02, 8.5); onSide(p, 1, 10.5, 0, () => p.face(-8.5, 8.5, -2.4, FL - 0.02, 0)); onSide(p, -1, -10.5, 0, () => p.face(-8.5, 8.5, -2.4, FL - 0.02, 0)); onBack(p, -8.5, () => p.face(-10.5, 10.5, -2.4, FL - 0.02, 0));
    drive(p, d, -0.1, paint("#b89c80"), M.yard, [ROCKS[0]!, ROCKS[2]!, ROCKS[1]!], 0.095);
  }

  /* ---- walls ---- */
  function body() {
    // Square timber doorways with braces across their corners.
    const door = (l: number, r: number): Hole => ({ x: (l + r) / 2, w: r - l, foot: 0, head: near ? [[l, 4.0], [l + 0.95, 4.92], [r - 0.95, 4.92], [r, 4.0]] : [[l, 4.9], [r, 4.9]] }), mine = door(-2.83, 3.23), show = door(3.9, 9.05);
    p.ink(CEDAR, M.plank); wall(p, -3.02, R, 0, EAVE, [mine, show], FRONT); p.face(L, -3.02, 4.6, EAVE, FRONT);
    if (fine) rubble(L, -3.02, 0, 4.6, FRONT, 21, 0.7); else p.ink(STONE, M.block).face(L, -3.02, 0, 4.6, FRONT);
    for (const e of [-1, 1]) onSide(p, e, e * R, CZ, () => { p.ink(STONE, M.block).face(-HD, HD, 0, 2.4, 0); p.ink(CEDAR, M.plank).face(-HD, HD, 2.4, EAVE, 0).quad(-HD, EAVE, 0, HD, EAVE, 0, 0, RIDGE, 0, 0, RIDGE, 0); });
    onBack(p, -8, () => { p.ink(STONE, M.block).face(-R, R, 0, 2.4, 0); p.ink(CEDAR, M.plank).face(-R, R, 2.4, EAVE, 0); });
    if (!near) return;
    p.ink(DARK, M.plank, { hollow: 0.15 }); reveal(p, mine, FRONT - 0.68, FRONT, false); reveal(p, show, FRONT - 0.68, FRONT, false);
    // Frames of whole trunks, on stone feet.
    p.ink(DARK, M.plank); for (const [a, b] of [[-3.3, -2.87], [3.27, 3.86], [9.09, 9.66]] as const) p.box(a, b, 1.0, 5.3, FRONT, FRONT + 0.22, "bd");
    p.box(-3.3, 9.66, 4.96, 5.3, FRONT, FRONT + 0.3, "b"); p.ink(HONEY); for (const h of [mine, show]) for (const e of [-1, 1]) { const x = h.x + e * (h.w / 2), o: Pt[] = [[x, 3.7], [x - e * 1.24, 4.95], [x - e * 0.86, 4.95], [x, 4.08]]; cut(p, o, FRONT + 0.02, FRONT + 0.18); }
    for (const [a, b] of [[-3.38, -2.79], [3.19, 3.94], [9.01, 9.74]] as const) { p.ink(ROCKS[1]!, M.block).box(a, b, 0, 1.0, FRONT - 0.72, FRONT + 0.34, "bd"); p.ink(ROCKS[2]!).box(a - 0.04, b + 0.04, 0.94, 1.08, FRONT - 0.72, FRONT + 0.4, "b"); }
    for (const e of [-1, 1]) onSide(p, e, e * R, CZ, () => {
      p.ink(ROCKS[2]!, M.block).box(-HD, HD, 2.36, 2.56, 0, 0.16, "b"); p.ink(DARK); p.box(-HD, HD, EAVE - 0.16, EAVE + 0.16, 0, 0.18, "b"); for (const x of [-HD + 0.2, -1.95, 1.95, HD - 0.2]) p.box(x - 0.17, x + 0.17, 2.5, x * x > 9 ? EAVE : EAVE + (HD - 1.95) * K - 0.4, 0, 0.14, "bud"); p.box(-2.7, 2.7, 10.3, 10.54, 0, 0.18, "b");
      framed(p, 0, 7.6, 1.6, 2.2, 0, { trim: C.cream, wood: TEAL, phase: 66, shut: TEAL }); for (const x of [-3.7, 3.7]) framed(p, x, 3.1, 1.7, 2.2, 0, { trim: C.cream, wood: TEAL, phase: LIT[(x > 0 ? 2 : 4) + (e > 0 ? 1 : 0)]!, shut: TEAL });
    });
    onBack(p, -8, () => { p.ink(ROCKS[2]!, M.block).box(-R, R, 2.36, 2.56, 0, 0.16, "b"); for (const [i, x] of [-7.3, -2.4, 2.4, 7.3].entries()) framed(p, x, 3.1, 1.9, 2.0, 0, { trim: C.cream, wood: TEAL, phase: LIT[i + 1]!, shut: TEAL }); p.ink(DARK); for (const x of [-9.4, -4.85, 0, 4.85, 9.4]) p.box(x - 0.17, x + 0.17, 2.5, EAVE - 0.3, 0, 0.14, "bud"); });
  }

  /* ---- roofs ---- */
  /** Four corners that must face the sky, whatever way round they were given. */
  function sky(a: V3, b: V3, c: V3, e: V3, under = false) {
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    if (up !== under) p.quad(...a, ...b, ...c, ...e); else p.quad(...e, ...c, ...b, ...a);
  }
  /** A point on the main roof. e = 1 is the side to the road. */
  function on(x: number, y: number, e = 1, lift = 0): V3 { return [x, y + lift, CZ + (e * (RIDGE - y)) / K]; }
  /** A point on the cross gable. q runs from the peak (0) outwards. */
  function off(e: number, q: number, z: number, lift = 0): V3 { return [GX + e * q, PEAK - q * GK + lift, z]; }
  function roofs() {
    const sheetOf = (list: [V3, V3, V3, V3][], drop = 0.2) => { p.ink(SLATE, M.roof); for (const q of list) sky(...q); if (!near) return; p.ink(paint("#8d5636"), M.plank, { hollow: 0.34 }); for (const q of list) sky(...(q.map(([x, y, z]): V3 => [x, y - drop, z]) as [V3, V3, V3, V3]), true); };
    const a = GX - GW, b = GX + GW, mid = GX;
    sheetOf([[on(-X, LOW), on(a, LOW), on(a, RIDGE), on(-X, RIDGE)], [on(b, LOW), on(X, LOW), on(X, RIDGE), on(b, RIDGE)], [on(-X, LOW, -1), on(0, LOW, -1), on(0, RIDGE, -1), on(-X, RIDGE, -1)], [on(0, LOW, -1), on(X, LOW, -1), on(X, RIDGE, -1), on(0, RIDGE, -1)]]);
    p.ink(SLATE, M.roof); sky(on(a, EAVE), on(mid, PEAK), on(mid, RIDGE), on(a, RIDGE)); sky(on(mid, PEAK), on(b, EAVE), on(b, RIDGE), on(mid, RIDGE));
    const back = CZ + (RIDGE - PEAK) / K - 0.1, q1 = GW + GO, foot = CZ + (RIDGE - EAVE) / K - 0.4;
    sheetOf([-1, 1].map((e) => [off(e, 0, back), off(e, 0, VERGE), off(e, q1, VERGE), off(e, q1, foot)] as [V3, V3, V3, V3]));
    p.ink(HONEY).box(-X, X, RIDGE - 0.08, RIDGE + 0.16, CZ - 0.18, CZ + 0.18, "d").box(GX - 0.18, GX + 0.18, PEAK - 0.08, PEAK + 0.16, back, VERGE + 0.06, "d");
    snow();
    if (!near) { p.ink(DARK, M.plank); for (const e of [-1, 1]) sky(off(e, 0, FRONT, -0.1), off(e, 0, VERGE, -0.1), off(e, q1, VERGE, -0.1), off(e, q1, FRONT, -0.1), true); return; }
    // Boards along the eaves, then the carved boards of all three gables.
    p.ink(HONEY); const zf = CZ + (RIDGE - LOW) / K; p.box(-X, a, LOW - 0.24, LOW + 0.02, zf - 0.1, zf + 0.05, "b").box(b, X, LOW - 0.24, LOW + 0.02, zf - 0.1, zf + 0.05, "b"); p.at(0, 0, 2 * CZ, PI, () => p.box(-X, X, LOW - 0.24, LOW + 0.02, zf - 2 * CZ + CZ * 1 + CZ - 0.1, zf - 2 * CZ + CZ + CZ + 0.05, "b"));
    for (const e of [-1, 1]) p.box(GX + e * q1 - 0.08, GX + e * q1 + 0.08, PEAK - q1 * GK - 0.24, PEAK - q1 * GK + 0.02, foot, VERGE, "");
    p.at(GX, 0, VERGE, 0, () => carved(q1, PEAK, GK, true));
    for (const e of [-1, 1]) onSide(p, e, e * X, CZ, () => carved((RIDGE - LOW) / K, RIDGE, K, e < 0));
    // Rafter ends in a row under the eave.
    if (fine) { p.ink(DARK); for (let x = -10.2; x < a - 0.6; x += 0.85) p.at(x, 0, 0, -PI / 2, () => p.box(3.1, zf - 0.14, LOW - 0.02, LOW + 0.14, -0.08, 0.08, "ul")); }
  }
  /** Boards that follow a gable down on both sides, cut into leaves along their lower edge. */
  function carved(half: number, top: number, k: number, rich: boolean) {
    p.ink(HONEY).ribbon([[-half - 0.06, top - (half + 0.06) * k - 0.5], [0, top - 0.56], [half + 0.06, top - (half + 0.06) * k - 0.5]], [[-half - 0.06, top - (half + 0.06) * k + 0.1], [0, top + 0.12], [half + 0.06, top - (half + 0.06) * k + 0.1]], 0.06);
    const long = half * Math.hypot(1, k), n = Math.round(long / (fine ? 0.62 : 1.24));
    if (fine || rich) for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      // Each leaf hangs straight down from the board.
      const u = ((i + 0.5) / n) * half, w = (half / n) * 0.47, y = (q: number) => top - 0.54 - q * k, x = (q: number) => e * q, o: Pt[] = [[x(u - w), y(u - w)], [x(u - w), y(u - w) - 0.12], [x(u - w * 0.5), y(u) - 0.42], [x(u), y(u) - 0.62], [x(u + w * 0.5), y(u) - 0.46], [x(u + w), y(u + w) - 0.12], [x(u + w), y(u + w)]];
      p.ink(i % 2 ? HONEY : TEAL).flat(e > 0 ? o : [...o].reverse(), 0.03);
    }

    if (!fine) return;
    p.ink(TEAL, M.paint, { line: 1 }); const m = Math.round(long / 1.1); for (const e of [-1, 1]) for (let i = 0; i < m; i++) { const u = ((i + 0.7) / m) * half, y = top - u * k - 0.2, r = 0.14; p.flat([[e * u - r, y], [e * u, y - r], [e * u + r, y], [e * u, y + r]], 0.08); }
    if (rich) p.ink(HONEY).lathe([[0.02, top - 1.9], [0.15, top - 1.6], [0.06, top - 1.3], [0.14, top - 0.7], [0.08, top + 0.2], [0.2, top + 0.5], [0.06, top + 0.75], [0.12, top + 1.0], [0.02, top + 1.8]], 0, 0, 0.1, 7, true);
  }
  /** Old snow: a ragged strip that hangs on below a ridge or behind an edge, a hand thick. */
  function strip(from: V3, along: V3, down: V3, depth: (t: number) => number, n: number) {
    const at = (i: number, q: number, lift: number): V3 => { const t = i / n; return [from[0] + along[0] * t + down[0] * q, from[1] + along[1] * t + down[1] * q + lift, from[2] + along[2] * t + down[2] * q]; };
    for (let i = 0; i < n; i++) {
      const a = depth(i / n), b = depth((i + 1) / n); if (a < 0.02 && b < 0.02) continue;
      p.ink(SNOW); sky(at(i, 0, 0.12), at(i, a, 0.12), at(i + 1, b, 0.12), at(i + 1, 0, 0.12));
      if (!near) continue;
      p.ink(SHADE); const A = at(i, a, 0.02), B = at(i + 1, b, 0.02), D = at(i + 1, b, 0.13), E = at(i, a, 0.13); p.quad(...A, ...B, ...D, ...E).quad(...B, ...A, ...E, ...D);
    }
  }
  function snow() {
    const rag = (seed: number, base: number, wild: number) => (t: number) => max(0, base + wild * (sin(t * 17 + seed) * 0.5 + sin(t * 41 + seed * 2) * 0.32 + sin(t * 9 + seed * 3) * 0.4)), n = fine ? 26 : near ? 12 : 5;
    const D: V3 = [0, -K, 1], U: V3 = [0, -K, -1];
    strip([-X, RIDGE, CZ + 0.02], [X * 2, 0, 0], D, rag(1, 0.75, 0.7), n); strip([-X, RIDGE, CZ - 0.02], [X * 2, 0, 0], U, rag(4, 1.1, 0.8), n);
    if (!near) return;
    // It slid down and stopped at the edge over the porch.
    const e = (RIDGE - LOW) / K; strip([-X, LOW, CZ + e], [X + GX - GW - 1.2, 0, 0], [0, K, -1], rag(7, 0.5, 0.55), fine ? 14 : 6); strip([GX + GW + 1, LOW, CZ + e], [X - GX - GW - 1, 0, 0], [0, K, -1], rag(9, 0.4, 0.4), 4);
    for (const s of [-1, 1]) { strip([GX, PEAK, VERGE], [0, 0, -5.4], [s, -GK, 0], rag(s + 3, 0.8, 0.6), fine ? 10 : 5); strip([GX + s * (GW + GO), PEAK - (GW + GO) * GK, VERGE], [0, 0, -4.4], [-s, GK, 0], rag(s + 12, 0.35, 0.4), fine ? 8 : 4); }
    if (!fine) return;
    p.ink(paint("#dbe9ec"), M.paint, { line: 1 }); for (let i = 0; i < 17; i++) { const x = -10.4 + i * 0.47 + 0.12 * sin(i * 5), l = 0.22 + 0.42 * abs(sin(i * 2.9)); p.lathe([[0.01, -l], [0.055, -0.04], [0.02, 0.02]], x, LOW - 0.22, CZ + e, 4, false); }
  }

  /* ---- the gable with its balcony ---- */
  function gable() {
    const half = (y: number) => (PEAK - y) / GK;
    p.ink(HONEY, M.plank).flat([[GX - half(DECK), DECK], [GX + half(DECK), DECK], [GX, PEAK - 0.1]], FRONT + 0.03);
    p.ink(DARK, M.plank).box(GX - GW, GX + GW, DECK - 0.2, DECK, FRONT, REACH, "b");
    board(p, out, "azure", GX, 6.0, REACH - 0.14, 9.6, DARK, 0.14);
    if (!near) { p.ink(DARK).box(GX - GW, GX + GW, 5.3, 6.55, REACH - 0.2, REACH, "bud").box(GX - GW, GX + GW, DECK, DECK + 0.95, REACH - 0.1, REACH, "bd"); p.ink(TEAL, M.glass, { phase: 101 }).quad(GX - 2, 7.2, FRONT + 0.06, GX + 2, 7.2, FRONT + 0.06, GX + 2, 9.4, FRONT + 0.06, GX - 2, 9.4, FRONT + 0.06, [0, 0, 6, 0, 6, 4, 0, 4]); return; }
    // The great beam on carved posts. It carries the balcony and the eave of the porch.
    p.ink(CEDAR, M.plank).box(-9.9, 9.9, 5.02, 5.3, 4.06, 4.36, "").ink(paint("#8d5636"), M.plank, { hollow: 0.3 }).slab(-2.0, 8.4, FRONT, REACH - 0.1, DECK - 0.22, true);
    p.ink(DARK); for (let i = 0; i < 9; i++) { const x = -1.8 + i * 1.25; p.box(x - 0.12, x + 0.12, 5.3, 5.5, FRONT, REACH + 0.14, "ub"); }
    p.ink(DARK, M.plank).box(GX - GW, GX + GW, 5.36, DECK - 0.06, REACH - 0.24, REACH - 0.14, "ud");
    // Windows of the guest room, all of them lit. Doors in the middle.
    const Z = FRONT + 0.03;
    framed(p, GX, DECK + 0.05, 1.9, 2.75, Z, { trim: C.cream, wood: TEAL, cols: 2, rows: 4, phase: 101, sill: false, shut: TEAL }); for (const e of [-1, 1]) framed(p, GX + e * 2.75, DECK + 0.7, 1.15, 1.5, Z, { trim: C.cream, wood: TEAL, phase: e < 0 ? 171 : 206 });
    // The truss in front of it: a collar, a king post and two braces, with the horns on it.
    const T = VERGE - 0.3; p.ink(DARK, M.plank).box(GX - half(10.5) + 0.1, GX + half(10.5) - 0.1, 10.3, 10.58, T - 0.12, T + 0.12, "").box(GX - 0.16, GX + 0.16, 10.5, PEAK - 0.2, T - 0.12, T + 0.12, "ud"); for (const e of [-1, 1]) p.rod(GX, 10.6, T, GX + e * 1.15, 11.9, T, 0.1);
    markhor(GX, 11.0, T + 0.14, 0.62);
    // A rail of carved boards, with two rugs hung out to air.
    p.at(0, 0, 0, 0, () => { const X0 = GX - GW + 0.1, X1 = GX + GW - 0.1; if (fine) { p.ink(CEDAR); const n = 26; for (let i = 0; i < n; i++) { const x = X0 + ((i + 0.5) * (X1 - X0)) / n, w = ((X1 - X0) / n) * 0.42; cut(p, [[x - w, DECK], [x + w, DECK], [x + w * 0.5, DECK + 0.26], [x + w, DECK + 0.48], [x + w * 0.45, DECK + 0.72], [x + w, DECK + 0.9], [x - w, DECK + 0.9], [x - w * 0.45, DECK + 0.72], [x - w, DECK + 0.48], [x - w * 0.5, DECK + 0.26]], REACH - 0.09, REACH - 0.03); } } else p.ink(CEDAR, M.slat).box(X0, X1, DECK, DECK + 0.9, REACH - 0.09, REACH - 0.03, "d"); p.ink(DARK).box(X0 - 0.1, X1 + 0.1, DECK + 0.9, DECK + 1.04, REACH - 0.18, REACH + 0.06, ""); });
    for (const e of [-1, 1]) rail(p, GX + e * (GW - 0.1), FRONT, GX + e * (GW - 0.1), REACH - 0.06, DECK, 1.0, CEDAR, 1);
    rug(0.1, 1.7, [C.crimson, C.navy, C.mustard]); rug(5.3, 1.35, [TEAL, C.cream, C.red]);
    if (fine) { person(p, out, 3.9, DECK, 3.95, 0.25, 411, 5, "sadri"); person(p, out, 7.1, DECK, 3.9, -0.5, 412, 3, "dupatta"); }
  }
  /** A flat-woven rug over the rail. */
  function rug(x: number, w: number, [a, b, c]: [string, string, string] | string[]) {
    const y1 = DECK + 1.08, y0 = DECK - 0.35, z = REACH + 0.1;
    p.ink(a!, M.cloth).box(x, x + w, y0, y1, REACH - 0.2, z, "db"); if (!fine) return;
    p.ink(b!, M.paint, { line: 1 }).face(x + 0.1, x + w - 0.1, y0 + 0.14, y1 - 0.12, z + 0.01); p.ink(c!, M.paint, { line: 1 }); const n = 3, h = (y1 - y0 - 0.3) / n; for (let i = 0; i < n; i++) { const Y = y0 + 0.16 + (i + 0.5) * h, X0 = x + w / 2; p.flat([[X0 - w * 0.36, Y], [X0, Y - h * 0.46], [X0 + w * 0.36, Y], [X0, Y + h * 0.46]], z + 0.025); p.ink(i % 2 ? c! : a!, M.paint, { line: 1 }).flat([[X0 - w * 0.17, Y], [X0, Y - h * 0.22], [X0 + w * 0.17, Y], [X0, Y + h * 0.22]], z + 0.04); p.ink(c!, M.paint, { line: 1 }); }
    p.ink(C.cream, M.paint, { line: 0 }); for (let i = 0; i < 8; i++) p.face(x + 0.06 + (i * (w - 0.16)) / 7, x + 0.1 + (i * (w - 0.16)) / 7, y0 - 0.16, y0, z - 0.02);
  }
  /** Horns that turn like a corkscrew, on a shield. */
  function markhor(x: number, y: number, z: number, k: number) {
    p.ink(C.cream); cut(p, ([[-0.42, 0.16], [-0.3, -0.5], [0, -0.8], [0.3, -0.5], [0.42, 0.16], [0, 0.36]] as Pt[]).map(([a, b]): Pt => [x + a * k, y + b * k]), z, z + 0.08);
    const n = fine ? 13 : 5; for (const e of [-1, 1]) for (const o of [0, PI]) { const at = (t: number): V3 => { const a = t * 9 * e + o, r = 0.15 * k * (1 - t * 0.8); return [x + e * (0.14 + 1.25 * t ** 0.9) * k + e * r * cos(a), y + (0.1 + 2.0 * t) * k, z + 0.2 + r * sin(a)]; }; p.ink(o ? paint("#d9b98a") : paint("#8f6a42")); for (let i = 0; i < n; i++) tube(p, at(i / n), at((i + 1) / n), 0.13 * k * (1 - i / (n + 3)), 0.13 * k * (1 - (i + 1) / (n + 3)), 4, false); }
  }

  /** The chimney of the soup kitchen, built from the river. */
  function stack() {
    const x = -10.0, z = -1.6, w = 0.95, top = 16.4;
    const side = (a: number, b: number, y0: number, y1: number, e: number, s: number) => { if (fine) rubble(a, b, y0, y1, e, s, 0.8); else p.ink(STONE, M.block).face(a, b, y0, y1, e); };
    for (const [i, yaw] of [0, PI / 2, PI, -PI / 2].entries()) p.at(x, 0, z, yaw, () => { if (i !== 1) side(-w * 1.5, w * 1.5, -0.5, 5.2, w * 1.5, 31 + i); p.ink(ROCKS[1]!, M.block).quad(-w * 1.5, 5.2, w * 1.5, w * 1.5, 5.2, w * 1.5, w, 6.6, w, -w, 6.6, w); if (i === 1) p.ink(STONE, M.block).face(-w, w, 9, top, w); else side(-w, w, 6.6, top, w, 41 + i); });
    p.ink(ROCKS[2]!, M.block).box(x - w - 0.25, x + w + 0.25, top - 0.1, top + 0.25, z - w - 0.25, z + w + 0.25, "");
    p.ink(SNOW).box(x - w - 0.2, x + w + 0.2, top + 0.25, top + 0.42, z - w - 0.2, z + w + 0.2, "d");
    if (!near) return;
    // Two slabs keep the rain out of the flue. The fire below lights it from inside.
    p.ink(ROCKS[0]!, M.block); for (const [a, b] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]] as const) p.box(x + a - 0.14, x + a + 0.14, top + 0.25, top + 1.0, z + b - 0.14, z + b + 0.14, "ud"); p.box(x - 1.05, x + 1.05, top + 1.0, top + 1.2, z - 0.95, z + 0.95, ""); p.ink(SNOW).box(x - 0.95, x + 0.95, top + 1.2, top + 1.36, z - 0.85, z + 0.85, "d"); p.ink(C.amber, M.lamp, { phase: 5 }).box(x - 0.55, x + 0.55, top + 0.3, top + 0.95, z - 0.45, z + 0.45, "ud");
  }

  /* ---- the porch ---- */
  function porch() {
    for (const x of [-9.55, -6.4, -3.42, 3.575, 9.5]) post(x, 4.21, 5.02);
    doors(p, -4.65, FL, 1.8, 3.6, FRONT + 0.06, TEAL, C.cream, d, false); p.ink(TEAL, M.glass, { phase: 206 }).quad(-5.55, 2.93, FRONT + 0.1, -3.75, 2.93, FRONT + 0.1, -3.75, 3.7, FRONT + 0.1, -5.55, 3.7, FRONT + 0.1, [0, 0, 3, 0, 3, 1, 0, 1]);
    framed(p, -7.8, 1.95, 2.3, 2.1, FRONT + 0.06, { trim: C.cream, wood: TEAL, cols: 3, rows: 3, phase: 31, shut: TEAL });
    const [lx, lz, lw] = W0.logs; logs(lx - lw, lx + lw, FL, lz, 1.5);
    // Skeins of wool, dyed this morning, drip from a line under the eave.
    p.ink(C.bark, M.iron, { line: 0 }).rod(-9.5, 4.72, 4.62, -3.5, 4.72, 4.62, 0.025);
    const dye = [C.crimson, C.mustard, C.indigo, C.cream, C.orange, TEAL, C.plum, C.red, C.olive]; for (const [i, c] of dye.entries()) { const x = -9.1 + i * 0.6 + (i > 4 ? 0.25 : 0), l = 0.85 + 0.2 * abs(sin(i * 2.1)); p.ink(c, M.cloth); if (fine) cut(p, [[x - 0.09, 4.76], [x - 0.17, 4.5], [x - 0.2, 4.72 - l], [x - 0.1, 4.6 - l], [x + 0.1, 4.6 - l], [x + 0.2, 4.72 - l], [x + 0.17, 4.5], [x + 0.09, 4.76]], 4.56, 4.68); else p.box(x - 0.17, x + 0.17, 4.7 - l, 4.75, 4.58, 4.66, ""); }
    // Lanterns: one by the door, two on the great beam.
    for (const [x, z, y] of [[-6.4, 4.75, 3.7], [3.575, 4.75, 3.9], [9.5, 4.75, 3.9]] as const) { p.ink(C.ink, M.iron).rod(x, y + 1.02, 4.3, x, y + 1.02, z + 0.04, 0.04); lantern(p, x, y, z, fine ? 1.0 : 1.1, C.amber, 0.3); }
    prayer([GX - 0.2, PEAK - 0.9, VERGE + 0.3], [-9.55, 6.0, 4.7], 1.2, 17); prayer([GX + 0.2, PEAK - 0.9, VERGE + 0.3], [10.4, 5.9, 4.7], 0.8, 11); prayer([-9.4, 15.6, -0.6], [GX - 0.3, PEAK + 0.5, VERGE - 0.2], 1.3, 18);
  }
  /** A post from Swat: a carved belly, a slim neck, and a head like two wings. */
  function post(x: number, z: number, h: number) {
    p.at(x, 0, z, 0, () => {
      p.ink(ROCKS[1]!, M.block).box(-0.32, 0.32, 0, 0.42, -0.3, 0.3, "d"); p.ink(CEDAR, M.plank).lathe(fine ? [[0.2, 0.42], [0.29, 0.62], [0.28, 0.98], [0.18, 1.2], [0.25, 1.28], [0.25, 1.4], [0.18, 1.5], [0.15, h - 1.0], [0.23, h - 0.9], [0.23, h - 0.78]] : [[0.27, 0.42], [0.18, 1.3], [0.16, h - 0.8]], 0, 0, 0, fine ? 8 : 5, fine);
      const w = 0.95, o: Pt[] = [[0.18, h - 0.82], [0.34, h - 0.52], [w * 0.62, h - 0.46], [w * 0.8, h - 0.28], [w, h - 0.36], [w + 0.04, h - 0.08], [w, h]]; p.ink(HONEY); if (fine) cut(p, [...o, ...o.map(([a, b]): Pt => [-a, b]).reverse()], -0.13, 0.13); else p.box(-w * 0.8, w * 0.8, h - 0.36, h, -0.12, 0.12, "u");
    });
  }
  /** Split logs with their ends to the road. */
  function logs(x0: number, x1: number, y: number, z: number, h: number) {
    p.ink(fine ? DARK : HONEY, fine ? M.paint : M.goods, { phase: 20, hollow: fine ? 0.5 : 0 }).box(x0, x1, y, y + h, FRONT, z + 0.36, "bd"); if (!fine) return;
    const r = rnd(5), q = 0.2; for (let j = 0; j * q * 1.76 < h - 0.2; j++) for (let i = 0; i < Math.floor((x1 - x0) / (q * 2)) - (j & 1); i++) { const X0 = x0 + q + i * q * 2 + (j & 1 ? q : 0), Y = y + q + j * q * 1.76, k = q * (0.88 + 0.14 * r()), t = r() * 2, n = r() < 0.4 ? 3 : 6; p.ink([paint("#d8a868"), HONEY, C.pale, paint("#b5713c")][Math.floor(r() * 4)]!, M.paint, { line: 1 }).flat(Array.from({ length: n }, (_, a): Pt => [X0 + k * (n < 4 ? 1.12 : 1) * cos(t + (a / n) * 2 * PI), Y + k * (n < 4 ? 1.12 : 1) * sin(t + (a / n) * 2 * PI)]), z + 0.39 + 0.05 * r()); }
    // A little of last night's snow on top, and an axe left in the block.
    p.ink(SNOW).box(x0 + 0.1, x1 - 0.5, y + h, y + h + 0.1, FRONT + 0.1, z + 0.34, "d");
  }
  /** Squares of thin cloth on a string, in the five colours of the pass. */
  function prayer(a: V3, b: V3, sag: number, n: number) {
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; p.ink(C.cream, M.iron, { line: 0 }); const m = fine ? 9 : 4; for (let i = 0; i < m; i++) p.rod(...at(i / m), ...at((i + 1) / m), 0.018);
    for (let i = 0; i < n; i += 1) { const u = at((i + 0.12) / n), v = at((i + 0.88) / n), g = 0.62, w = 0.14 * sin(i * 1.7); p.ink(FLAGS[i % 5]!, M.cloth, { line: 1 }); const q = [u[0], u[1] - g, u[2] + w, v[0], v[1] - g, v[2] + w] as const; p.quad(q[0], q[1], q[2], q[3], q[4], q[5], ...v, ...u).quad(q[3], q[4], q[5], q[0], q[1], q[2], ...u, ...v); }
  }

  /* ---- inside, and in front ---- */
  function inside() {
    p.ink(DARK); for (const z of [-5.6, -2.8, 0]) p.box(-2.87, 9.1, 5.6, 5.98, z - 0.15, z + 0.15, "ulr");
    bayLamps(p, d, 5.6, TEAL, 4.7);
    if (!fine) return;
    marked(p, d, C.cream);
    tools(p, -2.4, 0.4, 2.1, 4.1, -7.58, paint("#e0c48e"), 9); shelfOf(p, -2.5, 2.9, 4.75, -7.58, 14); shelfOf(p, 3.8, 9.0, 4.2, -7.58, 25);
    // Snow chains and a coil of rope for each kind of trouble.
    for (const [i, x] of [1.0, 1.8, 2.6].entries()) { p.ink([C.steel, C.brass, C.steel][i]!, M.iron, { line: 1 }); for (const e of [-0.2, 0.2]) for (let j = 0; j < 7; j++) p.rod(x + e, 4.1 - j * 0.24, -7.46, x + e * (j === 5 ? 0.4 : 1), 3.86 - j * 0.24, -7.46, 0.045); }
    coil(p, 8.5, FL, -6.7, 0.5, 3); chest(p, 4.4, -6.7, 0.1, C.crimson, d); for (const [i, x] of [5.6, 7.0].entries()) upright(p, x, 3.0, -7.3, 0, 0.62, [C.cream, C.steel][i]!, 12, false);
    p.at(-2.86, 0, -2.4, PI / 2, () => pass()); person(p, out, 4.2, FL, 1.6, 0.35, 413, 4, "worker"); person(p, out, 3.6, FL, -5.0, 0.9, 414, 7, "worker");
  }
  /** The road over the pass, painted on boards. */
  function pass() {
    p.ink(DARK).box(-2.2, 2.2, 2.1, 4.5, 0, 0.08, "b"); p.ink(paint("#e9b98a"), M.paint, { glow: 0.5 }).face(-2.08, 2.08, 2.22, 4.38, 0.1); p.ink(paint("#5b8f9a"), M.paint, { glow: 0.5, line: 1 }).flat([[-2.08, 2.8], [2.08, 2.8], [2.08, 3.3], [1.3, 3.9], [0.7, 3.4], [-0.3, 4.24], [-1.1, 3.5], [-1.5, 3.7], [-2.08, 3.2]], 0.12); p.ink(SNOW, M.paint, { glow: 0.5, line: 1 }).flat([[-0.3, 4.24], [-0.7, 3.87], [-0.4, 3.92], [-0.24, 3.76], [-0.02, 3.95], [0.12, 3.88]], 0.135); p.ink(paint("#6f8a3a"), M.paint, { glow: 0.5, line: 1 }).flat([[-2.08, 2.22], [2.08, 2.22], [2.08, 2.7], [0.8, 2.95], [-0.6, 2.75], [-2.08, 3.0]], 0.13); p.ink(C.cream, M.iron, { line: 0, glow: 0.5 }); const r: Pt[] = [[-1.9, 2.35], [-0.6, 2.5], [0.9, 2.42], [0.3, 2.66], [-0.5, 2.9], [0.5, 3.1], [0.2, 3.36], [-0.2, 3.5]]; for (let i = 1; i < r.length; i++) p.rod(...r[i - 1]!, 0.15, ...r[i]!, 0.15, 0.03);
  }
  function forecourt() {
    if (!fine) return;
    plankBench(p, -4.9, 4.55, 1.5, 0, CEDAR); cat(p, -5.3, FL + 0.64, 4.55, 0.4, paint("#e8dcc4"), true);
    person(p, out, -4.45, FL, 4.5, 0.1, 415, 1, "elder"); person(p, out, 8.6, FL, 4.5, -0.5, 416, 2, "kameez");
    // The block for splitting wood, and what was split.
    p.at(9.7, FL, 6.2, 0.4, () => { p.ink(CEDAR, M.ring).lathe([[0.46, 0], [0.42, 0.66]], 0, 0, 0, 9, false).ink(paint("#d8a868")).lathe([[0.42, 0.66], [0.02, 0.67]], 0, 0, 0, 9, false); p.ink(HONEY, M.plank).rod(0.1, 0.72, 0, 0.75, 1.5, 0.1, 0.05).ink(C.steel, M.iron); cut(p, [[-0.16, 0.6], [0.1, 0.62], [0.16, 0.86], [-0.02, 0.92], [-0.2, 0.84]], -0.05, 0.05); p.ink(C.pale); tube(p, [-0.9, 0.14, 0.5], [-0.2, 0.14, 0.7], 0.15, 0.15, 5); tube(p, [0.5, 0.12, 0.6], [0.9, 0.12, 0.1], 0.13, 0.13, 5); });
    for (const [x, z, k] of [[-10.0, 7.6, 1], [-9.0, 8.0, 0.7], [9.9, 7.9, 0.9]] as const) { p.ink(ROCKS[2]!).lathe([[0.62 * k, -0.1], [0.66 * k, 0.24 * k], [0.4 * k, 0.5 * k], [0.02, 0.54 * k]], x, FL, z, 7, false); p.ink(SNOW).lathe([[0.5 * k, 0.46 * k], [0.28 * k, 0.6 * k], [0.02, 0.64 * k]], x, FL, z, 7, false); }
  }
};
