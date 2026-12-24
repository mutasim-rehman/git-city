import { motorbike } from "../../props";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, bays, board, box, cable, chest, circle, cos, disc, hook, max, motor, neon, onBack, onSide, paint, person, poster, rnd, shelfOf, sin, swan, tools, tubeWord, tyreStack, upright,
  type Pt, type Street, type V3,
} from "./common";
import { speaker } from "../../fittings";

/**
 * Prism Speed Lab: an old brick workshop that something bright grew out of. The crystal
 * is lit all night, and so is everyone who works here.
 */
const STEEL = paint("#474d72"), DARK = paint("#272a42"), PLATE = paint("#565a7e"), BRICK = paint("#ad5540"), SOOT = paint("#7f3f3a"), TIN = paint("#7d8296"), RUST = paint("#a0664c"), FLOOR = paint("#9a8494");
const PINK = paint("#ff4f9e"), CYAN = paint("#3fe0ee"), VIOLET = paint("#b48bff"), GOLD = paint("#ffc24a");
/** Violet glass from the dark side to the light side. */
const FACETS = ["#2b1f57", "#3d2c74", "#533796", "#6f42b4", "#8f52c8", "#ad6bd6", "#cf93e4"].map(paint);
/** The left end of the hall, its right end, and the slope of its roof: low by the corner, high at the crystal. */
const X0 = -4.6, X1 = 9.6, K = 0.3, EAVE = 6.6, HEAD = 4.7;
const top = (x: number) => EAVE + (X1 - x) * K;

export const prism: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  hall();
  roof();
  oldPart();
  crystals();
  mast();
  frames();
  bays(p, d, { floor: [FLOOR, M.paint], wall: [BRICK, M.brick], low: [STEEL, M.paint], ceil: [PLATE, M.tin], h: 5.9, dado: 1.5 });
  if (!near) return;
  inside();
  sides();
  forecourt();

  function ground() {
    p.ink(paint("#a98f98"), M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
    // Lamplight belongs to every distance: the game keeps the first set it is given.
    p.shine(9.6, FL, 3.4, 6, 0.8, 4).shine(-3.8, FL, 4.2, 5, 0.9, 1).shine(-10.4, FL, -3.3, 7, 0.9, 1);
    if (!near) return;
    // Arrows on the pavement: out, and quickly.
    for (let i = 0; i < 3; i++) { const z = 4.2 + i * 1.5; p.ink(i % 2 ? CYAN : PINK, M.paint, { line: 1 }); for (const e of [-1, 1]) { const a: V3 = [0.2, FL + 0.01, z + 0.9], b: V3 = [0.2, FL + 0.01, z + 0.45], c: V3 = [0.2 + e * 1.5, FL + 0.01, z - 0.45], f: V3 = [0.2 + e * 1.5, FL + 0.01, z]; if (e > 0) p.quad(...a, ...f, ...c, ...b); else p.quad(...f, ...a, ...b, ...c); } }
  }

  /* ---- the hall ---- */
  function hall() {
    // Dark steel over the doors, raw brick beside them.
    const xs = near ? [X0, -1.05, 2.5, 6.05, X1] : [X0, X1];
    p.ink(STEEL, M.paint); p.ribbon(xs.map((x): Pt => [x, HEAD]), xs.map((x): Pt => [x, top(x)]), FRONT);
    p.ink(BRICK, M.brick, { glow: 0.12 }).face(X0, -2.85, 0, HEAD, FRONT).box(X1 - 0.55, X1, 0, HEAD, FRONT - 0.68, FRONT, "bdu"); p.ink(DARK).box(3.25, 3.9, 0, HEAD, FRONT - 0.68, FRONT, "bdu");
    // Wired glass under the slope. Every light behind it is on.
    const m = near ? 8 : 3, a0 = X0 + 0.35, a1 = 7.0, y0 = 6.95;
    for (let i = 0; i < m; i++) {
      const a = a0 + ((a1 - a0) * i) / m, b = a0 + ((a1 - a0) * (i + 1)) / m, u = max(y0 + 0.02, top(a) - 0.42), v = max(y0 + 0.02, top(b) - 0.42), n = 3;
      p.ink(STEEL, M.glass, { phase: LIT[(i * 3) % 7]! }).quad(a, y0, FRONT + 0.03, b, y0, FRONT + 0.03, b, v, FRONT + 0.03, a, u, FRONT + 0.03, [0, 0, n, 0, n, (v - y0) * 1.7, 0, (u - y0) * 1.7]);
      if (near) p.ink(DARK).box(a - 0.07, a + 0.07, y0, u + 0.05, FRONT, FRONT + 0.14, "bud");
    }
    onSide(p, 1, X1, -2.4, () => { p.ink(BRICK, M.brick).face(-5.6, 5.6, 0, 3.6, 0); p.ink(TIN, M.tin).face(-5.6, 5.6, 3.6, EAVE, 0); });
    onSide(p, -1, X0, -2.4, () => p.ink(TIN, M.tin).face(-5.6, 5.6, 0, top(X0), 0));
    onBack(p, -8, () => { p.ink(TIN, M.tin); p.ribbon([[-X1, 0], [-X0, 0]], [[-X1, EAVE], [-X0, top(X0)]], 0); });
    if (!near) return;
    // The late shift, seen against the light.
    if (fine) { p.ink(DARK, M.paint, { line: 0 }); for (const [x, k, e] of [[-3.55, 1.05, 1], [-2.75, 0.95, -1], [0.75, 0.86, 1]] as const) p.flat(([[-0.4, 0], [0.4, 0], [0.36, 0.95], [0.72, 1.35], [0.62, 1.48], [0.2, 1.2], [0.13, 1.28], [0.2, 1.5], [0.12, 1.72], [-0.1, 1.74], [-0.2, 1.54], [-0.13, 1.28], [-0.36, 1.12]] as Pt[]).map(([a, b]): Pt => [x + a * k * e, 6.96 + b * k]), FRONT + 0.05); }
    // Girders, plates and bolts.
    p.ink(DARK).box(X0 - 0.03, X1 + 0.05, HEAD - 0.06, HEAD + 0.22, FRONT, FRONT + 0.2, "b").box(X0, 7.3, 6.75, 6.97, FRONT, FRONT + 0.18, "b");
    p.ink(PLATE, M.block); for (const [a, b] of [[X0, -2.81], [X1 - 0.59, X1 + 0.06]] as const) p.box(a, b, 0, 0.8, FRONT - 0.72, FRONT + 0.08, "bd");
    if (fine) { p.ink(C.steel, M.iron, { line: 1 }); for (let i = 0; i < 15; i++) disc(p, X0 + 0.4 + i * 0.97, HEAD + 0.08, FRONT + 0.2, 0.06, 0.04, 5); p.ink(PLATE, M.paint, { line: 1 }).flat([[8.62, 5.0], [9.5, 5.0], [9.5, 6.36], [8.62, 6.62]], FRONT + 0.02); }
    board(p, out, "prism", 2.9, 5.9, FRONT + 0.03, 10.6, DARK, 0.14);
  }

  /** One sheet of steel, low at the corner and sharp where it meets the crystal. Tubes of light run up its underside. */
  function roof() {
    const T = 0.34, xl = X0 - 0.5, xr = X1 + 0.75, zl = 6.0, zr = FRONT + 0.75, B = -8.5, y = (x: number) => top(x) + 0.06, n = near ? 3 : 1;
    const X = (i: number) => xr + ((xl - xr) * i) / n, Z = (i: number) => zr + ((zl - zr) * i) / n;
    for (let i = 0; i < n; i++) {
      const a = X(i), b = X(i + 1), za = Z(i), zb = Z(i + 1);
      p.ink(TIN, M.tin, { phase: 20 }).quad(b, y(b) + T, zb, a, y(a) + T, za, a, y(a) + T, B, b, y(b) + T, B);
      p.ink(PLATE, M.paint, { hollow: 0.24, glow: 0.2 }).quad(a, y(a), za, b, y(b), zb, b, y(b), B, a, y(a), B);
      p.ink(DARK).quad(b, y(b), zb, a, y(a), za, a, y(a) + T, za, b, y(b) + T, zb).quad(a, y(a), B, b, y(b), B, b, y(b) + T, B, a, y(a) + T, B);
    }
    p.quad(xr, y(xr), zr, xr, y(xr), B, xr, y(xr) + T, B, xr, y(xr) + T, zr).quad(xl, y(xl), B, xl, y(xl), zl, xl, y(xl) + T, zl, xl, y(xl) + T, B);
    // Edge lights: pink along the slope, cyan down the short side.
    const e = (x: number, z: number, h: number): V3 => [x, y(x) + h, z];
    neon(p, [e(xr, zr + 0.06, T / 2), e(xl, zl + 0.06, T / 2)], PINK, near ? 0.075 : 0.14); neon(p, [e(xr + 0.06, zr, T / 2), e(xr + 0.06, B, T / 2)], CYAN, near ? 0.06 : 0.12);
    if (!near) return;
    for (const [i, t] of [0.3, 0.62].entries()) neon(p, [e(xr - 0.5, FRONT + (zr - FRONT) * t, -0.06), e(xl + 0.3, FRONT + (zl - FRONT) * t, -0.06)], i ? VIOLET : CYAN, 0.05);
    // Struts that hold the tip, and what stands on top.
    p.ink(DARK, M.iron).rod(X0 + 0.4, 7.2, FRONT + 0.1, X0 + 0.2, top(X0) - 0.1, 5.3, 0.1).rod(1.2, 7.0, FRONT + 0.1, 1.2, top(1.2), 4.7, 0.08);
    const on = (x: number, z: number, w: number, h: number, l: number, c: string, stuff: (typeof M)[keyof typeof M] = M.paint) => { p.ink(c, stuff); box(p, x, y(x) + T - w * K * 0.5, z, w, h + w * K * 0.5, l, "d"); };
    on(6.6, -5.4, 2.4, 1.3, 1.8, C.cream); on(3.2, -5.6, 1.6, 1.0, 1.6, TIN, M.tin); on(0.4, -3.4, 1.0, 2.2, 1.0, STEEL, M.slat);
    p.ink(DARK).lathe([[0.62, 0], [0.62, 0.06], [0.02, 0.08]], 6.6, y(5.4) + T + 1.3, -5.4, fine ? 12 : 7, false); p.ink(C.steel, M.iron).lathe([[0.34, 0], [0.34, 1.9], [0.6, 2.1], [0.02, 2.5]], -2.4, y(-1.9) + T, -5.2, fine ? 9 : 5, false);
    if (fine) { p.ink(C.ink, M.iron, { line: 1 }).rod(4.6, y(4.6), -1.4, 4.6, y(4.6) + 3.2, -1.4, 0.05); for (let i = 0; i < 4; i++) p.rod(4.6, y(4.6) + 1.7 + i * 0.42, -1.4 - 0.7 + i * 0.12, 4.6, y(4.6) + 1.7 + i * 0.42, -1.4 + 0.7 - i * 0.12, 0.03); }
  }

  /** What was here first: brick, a flat roof, and a wall that gave way when the crystal came. */
  function oldPart() {
    const F = 1.3, H = 5.3;
    p.ink(BRICK, M.brick).box(-9.6, X0, 0, H, -8, F, "dr");
    if (!near) return;
    p.ink(PLATE, M.block).box(-9.68, X0, 0, 0.8, -8.06, F + 0.08, "dr").ink(C.stone, M.block).box(-9.72, X0, H, H + 0.22, -8.1, F + 0.12, "dr");
    // Torn edges of brick round the foot of the great crystal.
    p.ink(SOOT, M.brick); for (const [x, y, w, h] of [[-9.05, H, 0.7, 0.8], [-8.7, H, 0.3, 1.3], [-4.95, H, 0.5, 1.1]] as const) p.box(x - w / 2, x + w / 2, y, y + h, F - 0.5, F + 0.02, "d");
  }

  /* ---- the crystals ---- */
  /** One crystal: a leaning six-sided shaft and a point that sits off its middle. */
  function shard(x: number, z: number, r: number, h: number, lx: number, lz: number, y0: number, turn: number, seed: number, bands: number) {
    const n = 6, neck = h * 0.7, q = rnd(seed), at = (i: number, y: number): V3 => { const a = turn + (i / n) * 2 * PI, k = r * (0.86 + 0.2 * (y / neck)) * (i % 2 ? 1.06 : 0.94); return [x + lx * (y / h) + k * sin(a), y0 + y, z + lz * (y / h) + k * cos(a)]; };
    const tip: V3 = [x + lx * 1.0 + r * 0.24, y0 + h, z + lz + r * 0.1], face = (a: V3, b: V3, c: V3) => {
      // Light falls from the right front. A little chance keeps neighbours apart, and a few facets are dark mirrors of the street.
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1]! * v[2]! - u[2]! * v[1]!, ny = u[2]! * v[0]! - u[0]! * v[2]!, nz = u[0]! * v[1]! - u[1]! * v[0]!, l = Math.hypot(nx, ny, nz) || 1;
      const t = q(), tone = max(0, Math.min(6, Math.round(2.7 + 2.4 * ((nx * 0.62 + ny * 0.5 + nz * 0.6) / l) + (q() - 0.5) * 2.6)));
      if (near && t < 0.13) p.ink(FACETS[3]!, M.glass, { phase: 10 }).quad(...a, ...b, ...c, ...c, [0, 0, 2, 0, 1, 3, 1, 3]);
      else p.ink(FACETS[tone]!, M.lamp, { phase: 8, line: 1 }).quad(...a, ...b, ...c, ...c);
    };
    // The shoulders of the shaft stand at different heights, as they do on a real one.
    const rise = [0, 0.05, 0.13, 0.17, 0.1, 0.02], neckAt = (i: number) => neck * (0.9 + rise[i % n]!);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < bands; j++) {
        const s = j / bands, e = (j + 1) / bands, a = at(i, neckAt(i) * s), b = at(i + 1, neckAt(i + 1) * s), c = at(i + 1, neckAt(i + 1) * e), f = at(i, neckAt(i) * e);
        if ((i + j) % 2) { face(a, b, c); face(a, c, f); } else { face(a, b, f); face(b, c, f); }
      }
      face(at(i, neckAt(i)), at(i + 1, neckAt(i + 1)), tip);
      // Its edges are lit.
      p.ink(paint(i % 2 ? "#d9c4ff" : "#b48bff"), M.lamp, { phase: 8, line: 1 });
      const w = near ? 0.05 + r * 0.012 : 0.1; p.rod(...at(i, 0), ...at(i, neckAt(i)), w).rod(...at(i, neckAt(i)), ...tip, w);
      if (near) p.rod(...at(i, neckAt(i)), ...at(i + 1, neckAt(i + 1)), w * 0.8);
    }
  }
  function crystals() {
    shard(-7.0, 0.9, 2.15, 14.6, 0.5, -0.5, 0, 0.2, 5, near ? 4 : 1);
    shard(-8.4, -2.7, 1.25, 5.6, -1.0, -0.2, 5.2, 0.6, 9, near ? 2 : 1);
    if (near) { shard(-5.7, -2.6, 1.05, 4.6, 0.0, -0.9, 5.2, 0.1, 13, 2); shard(-8.9, 1.6, 0.72, 3.6, -0.55, 0.35, 0, 0.3, 21, 1); shard(-5.15, 2.3, 0.5, 2.5, 0.1, 0.5, 0, 0.7, 25, 1); }
    p.shine(-7, FL, 4.4, 9.5, 1, 4);
    if (near) { p.ink(PLATE, M.rock, { phase: 40 }); for (const [x, z, r] of [[-8.0, 2.7, 0.55], [-6.2, 3.0, 0.45], [-9.2, 2.6, 0.4]] as const) p.lathe([[r, 0], [r * 0.8, r * 0.7], [0.03, r * 1.1]], x, FL, z, 5, false, r * 4); }
  }

  /* ---- the mast ---- */
  /** Three sides, like the thing it is named after. The word reads from both ends of the street. */
  function mast() {
    const [x, z] = WALLS.prism.mast, r = 0.86, y0 = 3.1, y1 = 11.7, at = (i: number, k: number): Pt => { const a = (i / 3) * 2 * PI; return [x + k * sin(a), z + k * cos(a)]; };
    p.ink(DARK, M.iron).lathe([[0.3, 0], [0.22, 0.4], [0.2, y0]], x, 0, z, near ? 7 : 4, false);
    for (let i = 0; i < 3; i++) { const [a, b] = at(i, r), [c, e] = at(i + 1, r); p.ink(DARK).quad(a, y0, b, c, y0, e, c, y1, e, a, y1, b); p.quad(c, y0, e, a, y0, b, x, y0 - 0.5, z, x, y0 - 0.5, z); p.ink(FACETS[2 + i]!, M.lamp, { phase: 8, line: 1 }).quad(a, y1, b, c, y1, e, x, y1 + 1.5, z, x, y1 + 1.5, z); neon(p, [[a, y0, b], [a, y1, b], [x, y1 + 1.5, z]], i ? CYAN : VIOLET, near ? 0.055 : 0.1); }
    for (const e of [1, -1]) p.at(x, 0, z, (e * PI) / 3, () => { if (near) tubeWord(p, "PRISM", 0, 10.25, r * 0.5 + 0.09, 1.14, e > 0 ? PINK : CYAN, fine ? 0.075 : 0.1, true); else { p.ink(PINK, M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < 5; i++) p.face(-0.32, 0.32, 4.05 + i * 1.55, 5.05 + i * 1.55, r * 0.5 + 0.06); } });
    if (fine) { p.ink(C.ink, M.iron, { line: 0 }); cable(p, [[x, 9.6, z], [-7.2, 9.1, 3.3], [-4.7, 10.2, 5.0]], 0.03); cable(p, [[x, 6.2, z], [-7.4, 5.5, 3.2], [X0 + 0.1, 5.9, FRONT + 0.1]], 0.03); }
  }

  /* ---- light round the doors ---- */
  function frames() {
    for (const [a, b, c] of [[-2.85, 3.25, CYAN], [3.9, 9.05, PINK]] as const) {
      const k = 0.85, z = FRONT + 0.12;
      // The upper corners are cut off, so the door is a hexagon you drive through.
      p.ink(STEEL); for (const [x, e] of [[a, 1], [b, -1]] as const) { const o: Pt[] = [[x, HEAD - k], [x + e * k, HEAD], [x, HEAD]]; p.plate(e > 0 ? o : [...o].reverse(), FRONT - 0.5, FRONT + 0.02, true); }
      const way = (g: number, y: number): V3[] => [[a - g, y, z], [a - g, HEAD - k + g * 0.4, z], [a + k - g * 0.4, HEAD + g, z], [b - k + g * 0.4, HEAD + g, z], [b + g, HEAD - k + g * 0.4, z], [b + g, y, z]];
      neon(p, way(0.1, 0.15), c, near ? 0.085 : 0.13);
      if (near) neon(p, way(-0.12, 0.15).map(([x, y]): V3 => [x, y, FRONT - 0.34]), c === CYAN ? VIOLET : GOLD, 0.05);
      p.shine((a + b) / 2, FL, 4.8, 9, 1, c === CYAN ? 3 : 4);
    }
  }

  /* ---- indoors ---- */
  function inside() {
    // Tubes under the ceiling, colder over the empty floor and warmer over the car.
    for (const [x, c] of [[-1.6, CYAN], [2.0, CYAN], [4.9, PINK], [8.0, PINK]] as const) neon(p, [[x, 5.75, 2.4], [x, 5.75, -7.0]], c, 0.07);
    p.ink(DARK); for (const z of [-5.2, -2.2, 0.8]) p.box(-2.87, 9.1, 5.5, 5.68, z - 0.12, z + 0.12, "lr");
    // A wheel of light on the back wall.
    const ring = (x: number, y: number, r: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI), -7.45]), n = fine ? 16 : 8;
    neon(p, ring(0.2, 4.35, 0.95, n), PINK, 0.06); neon(p, ring(0.2, 4.35, 0.36, fine ? 10 : 6), CYAN, 0.05); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3; neon(p, [[0.2 + 0.36 * cos(a), 4.35 + 0.36 * sin(a), -7.45], [0.2 + 0.9 * cos(a), 4.35 + 0.9 * sin(a), -7.45]], CYAN, 0.045); }
    if (!fine) return;
    tools(p, -2.4, 2.8, 1.7, 3.1, -7.58, paint("#8a5fb8"), 7); shelfOf(p, 4.0, 9.0, 3.2, -7.58, 21, STEEL); shelfOf(p, 4.0, 9.0, 4.5, -7.58, 33, STEEL);
    for (const [i, x] of [4.6, 6.0, 7.4, 8.6].entries()) upright(p, x, 1.5, -7.3, 0, 0.66, [PINK, C.steel, CYAN, GOLD][i % 4]!, 12, false);
    for (const e of [-1, 1]) speaker(p, 0.2 + e * 2.3, 3.4, -6.9, -e * 0.35, 1.1, 1.76, DARK);
    motor(p, 3.55, 1.2, -5.2, -PI / 2, PINK, 0.8, d); p.ink(DARK, M.iron); for (const e of [-0.4, 0.4]) p.rod(3.55 + e, FL, -5.8, 3.55, 1.25, -5.4, 0.07).rod(3.55 + e, FL, -4.5, 3.55, 1.25, -5.0, 0.07); hook(p, 3.55, -5.2, 5.6, 2.7, GOLD);
    chest(p, 3.55, -1.4, PI / 2, PINK, d);
    p.ink(CYAN, M.paint, { line: 1, glow: 0.2 }); for (const x of [-2.35, 2.75]) p.slab(x - 0.07, x + 0.07, -7, FRONT, FL + 0.02);
    person(p, out, 3.45, FL, 0.9, -0.9, 311, 7, "worker"); person(p, out, 8.75, FL, 0.6, -1.0, 312, 4, "youth");
  }

  /* ---- the painted sides ---- */
  function sides() {
    // Left: a burning wheel, as high as the wall.
    onSide(p, -1, -9.6, -3.3, () => { wheelOnFire(); if (fine) for (const x of [-2.6, 1.9]) swan(p, x, 5.3, 0.1, GOLD, d, 1.0); });
    // Right: flames that run back from the corner, over brick and tin alike.
    onSide(p, 1, X1, -2.4, () => {
      flames([["#8f2348", 1], ["#e0483c", 0.78], ["#f39a3a", 0.54], ["#ffd76a", 0.3]], -5.5, 5.4, 1.2, 3.6);
      p.ink(DARK).box(-5.6, 5.6, 5.0, 5.18, 0, 0.1, "bd"); for (const x of [-4.2, -1.4]) { p.ink(STEEL, M.glass, { phase: LIT[x < -2 ? 1 : 4]! }).quad(x - 0.9, 5.3, 0.05, x + 0.9, 5.3, 0.05, x + 0.9, 6.3, 0.05, x - 0.9, 6.3, 0.05, [0, 0, 6, 0, 6, 3, 0, 3]); p.ink(DARK).box(x - 1.0, x + 1.0, 6.3, 6.42, 0, 0.12, "b").box(x - 1.0, x + 1.0, 5.18, 5.3, 0, 0.14, "b"); }
      if (fine) { p.ink(RUST, M.iron).rod(2.6, 0, 0.2, 2.6, 6.4, 0.2, 0.11); p.ink(C.cream).box(3.4, 5.0, 5.3, 6.2, 0, 0.6, "b").ink(DARK); disc(p, 4.2, 5.75, 0.6, 0.36, 0.03, 12); }
    });
    onBack(p, -8, () => {
      p.ink(BRICK, M.brick).face(-X1, -X0, 0, 2.6, 0.03); p.ink(DARK).box(-X1, -X0, 2.6, 2.8, 0, 0.12, "b"); p.ink(STEEL, M.slat).box(-7.4, -3.4, 0, 4.2, 0.02, 0.14, "bd").ink(GOLD).box(-7.5, -3.3, 4.2, 4.4, 0, 0.2, "b");
      for (const [i, x] of [-0.8, 2.4].entries()) { p.ink(DARK).box(x - 1.1, x + 1.1, 4.3, 6.6, 0, 0.1, "b"); p.ink(STEEL, M.glass, { phase: LIT[i * 3]! }).quad(x - 1, 4.4, 0.12, x + 1, 4.4, 0.12, x + 1, 6.5, 0.12, x - 1, 6.5, 0.12, [0, 0, 5, 0, 5, 4, 0, 4]); }
      p.ink(STEEL, M.plank).face(6.6, 8.2, 0, 3.6, 0.03);
    });
  }
  /** Tongues of paint, one colour on top of the other. They start at the right and lick to the left. */
  function flames(coats: [string, number][], x0: number, x1: number, y0: number, h: number, z0 = 0.03) {
    coats.forEach(([c, k], j) => {
      const l = (x1 - x0) * (0.55 + 0.45 * k), m = fine ? 5 : 3, low = y0 + h * (1 - k) * 0.5, H = h * k, o: Pt[] = [[x1, low]];
      o.push([x1, low + H]);
      for (let i = 0; i < m; i++) { const u = low + H * (1 - i / m), v = low + H * (1 - (i + 1) / m), t = u - (u - v) * 0.35, len = l * (0.72 + 0.28 * sin(i * 2.4 + j)); o.push([x1 - len * 0.45, u - 0.04 * H], [x1 - len * 0.8, u + 0.02 * H], [x1 - len, u + 0.13 * H], [x1 - len * 0.74, t - 0.03 * H], [x1 - len * 0.4, v + 0.06 * H], [x1 - len * 0.3, v]); }
      p.ink(paint(c), M.paint, { line: 1 }).flat(o.reverse(), z0 + j * 0.022);
    });
  }
  function wheelOnFire() {
    p.ink(paint("#2f2a5e"), M.paint, { line: 1 }).flat([[-4.5, 0.9], [4.4, 0.9], [4.4, 5.1], [-4.5, 5.1]], 0.02);
    flames([["#7d2a6a", 1], ["#d8385a", 0.84], ["#f07a35", 0.66], ["#ffc845", 0.46]], -4.4, 1.6, 0.95, 4.1, 0.045);
    const x = 1.9, y = 3.0, z = 0.15, n = fine ? 20 : 10, a = (r: number, m = n) => circle(x, y, r, m);
    p.ink(DARK).flat(a(1.95), z).ink(PINK, M.paint, { line: 1 }).flat(a(1.42), z + 0.02).ink(C.cream, M.paint, { line: 1 }).flat(a(1.3), z + 0.04).ink(paint("#3b2a86"), M.paint, { line: 1 });
    for (let i = 0; i < 5; i++) { const q = (i / 5) * 2 * PI + 0.3, w = 0.42, at = (r: number, t: number): Pt => [x + r * cos(t), y + r * sin(t)]; p.flat([at(0.42, q - w * 0.6), at(1.2, q - w), at(1.2, q + w), at(0.42, q + w * 0.6)], z + 0.06); }
    p.ink(GOLD).plate(a(0.3, 8), z + 0.04, z + 0.1);
    if (fine) { p.ink(CYAN, M.paint, { line: 0 }); for (const [u, v, l] of [[-4.2, 4.6, 1.6], [-3.9, 1.3, 1.3], [-2.2, 4.85, 1.2]] as const) p.face(u, u + l, v, v + 0.07, 0.14); }
  }

  /* ---- in front ---- */
  function forecourt() {
    // The wall of sound. The neighbours have written about it.
    const [sx, sz] = WALLS.prism.stack; for (const [i, e] of [-0.62, 0.62].entries()) for (let j = 0; j < (i ? 2 : 3); j++) if (fine) speaker(p, sx + e, FL + j * 1.32, sz, 0.08 * (i ? 1 : -1), 1.18, 1.28, j % 2 ? STEEL : DARK); else p.ink(j % 2 ? STEEL : DARK).box(sx + e - 0.58, sx + e + 0.58, FL + j * 1.32, FL + j * 1.32 + 1.28, sz - 0.44, sz + 0.44, "d");
    // The door for people on foot.
    p.ink(DARK).box(-4.32, -3.12, FL, 3.5, FRONT, FRONT + 0.06, "bd"); p.ink(paint("#6b4fc4"), M.plank).face(-4.2, -3.24, FL, 3.38, FRONT + 0.08); p.ink(STEEL, M.glass, { phase: 66 }).quad(-4.02, 2.0, FRONT + 0.1, -3.42, 2.0, FRONT + 0.1, -3.42, 3.1, FRONT + 0.1, -4.02, 3.1, FRONT + 0.1, [0, 0, 3, 0, 3, 5, 0, 5]);
    neon(p, [[-4.4, 0.2, FRONT + 0.1], [-4.4, 3.6, FRONT + 0.1], [-3.05, 3.6, FRONT + 0.1]], GOLD, 0.05);
    const [tx, tz] = WALLS.prism.tyres; tyreStack(p, tx, FL, tz, 0.62, 5, 4, fine ? 11 : 6, [PINK, C.cream, PINK, C.cream, PINK]); if (fine) { tyreStack(p, tx + 0.1, FL, tz - 1.4, 0.6, 3, 8, 10); }
    if (!fine) return;
    p.at(10.05, 0.1, -1.6, 0.5, () => motorbike(p, PINK)); poster(p, out, 68, -3.72, 4.18, FRONT + 0.02, 1.2, 0.6, DARK);
    person(p, out, -5.4, FL, 4.3, 0.6, 321, 3, "youth"); person(p, out, -4.5, FL, 4.45, -0.9, 322, 2, "braid"); person(p, out, -3.5, FL, 4.0, 0.2, 323, 3, "youth");
    person(p, out, 8.9, FL, 4.3, -2.4, 324, 3, "youth"); person(p, out, 7.9, FL, 4.55, 2.2, 325, 8, "braid"); person(p, out, -8.9, FL, 4.6, 0.9, 326, 0, "youth");
    person(p, out, -8.2, 5.35, -5.6, -1.2, 327, 3, "youth"); person(p, out, -7.0, 5.35, -6.2, -0.6, 328, 2, "sadri");
  }
};
