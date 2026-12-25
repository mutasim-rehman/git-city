import { C, M, PI, arc, box, circle, cos, follow, hole, hypot, max, min, paved, person, rail, seen, sin, spread, type Draw, type Press, type Pt, type V3 } from "../places/kit";
import type { Hole } from "../press";
import { LIT, SHALLOW, WATER, cutWall, garage, gateway, hedge, lounger, sofas, dining, tuft, type Opening } from "./kit";

/**
 * The Winter Garden: a house built round a palm house of iron and glass. Its street front
 * is one great peacock's tail of stained glass, curved wings of honey stone with copper
 * roofs reach out on both sides, and on the city side a glass apse stands in a lily pond
 * that hangs over the hill on arches. Most panes are left clear, so the palms show inside.
 */
const STONE = seen("#ddb07a"), BASE = seen("#b98a62"), CREAM = seen("#f0dfb4"), COPPER = seen("#4e9a88"), PATINA = seen("#37776c"), IRON = seen("#1f5048"), IVORY = seen("#efe3c0"), MINT = seen("#cbe6cf"), SEA = seen("#8cc7ad");
const AMBER = seen("#ebb54a"), HONEY = seen("#d98a3c"), EMERALD = seen("#2f8a5c"), TEAL = seen("#1f7c84"), INDIGO = seen("#2b3f7c"), GOLD = seen("#e6b04f"), GRAVEL = seen("#e0c59a"), GRASS = seen("#86963f"), SETTS = seen("#bfa084"), FLAG = seen("#d9bd94"), SOIL = seen("#6f4a33"), LEAF = [seen("#5f8a3a"), seen("#7fa347"), seen("#477534"), seen("#9ab655")], IRIS = seen("#5d63ad"), PINK = seen("#e0819a"), FERN = seen("#5c9f6c"), MOSS = seen("#397e59"), REED = seen("#9cc58b"), JET = seen("#e3f0e4"), VIOLET = seen("#8f6fb8");
/** Middle of the palm house, its street gable, the start of the round end, and its floor. */
const X0 = -9, ZF = 8, ZB = -19.6, FL = 0.5;
/** Half of the section of the glass vault, from the plinth to the ridge: distance from the middle, height. */
const CURVE: Pt[] = [[8.4, 1.3], [8.4, 4.7], [8.02, 7.1], [6.95, 9.5], [5.2, 11.5], [2.8, 13], [0, 13.9]];
const PLAIN: Pt[] = [[8.4, 1.3], [8.4, 4.7], [6.95, 9.5], [2.8, 13], [0, 13.9]];
/** The dome over the middle: radius, height. */
const DOME: Pt[] = [[5.8, 15.3], [6.15, 17.2], [5.7, 19.3], [4.3, 21.2], [2.2, 22.6], [0.9, 23.1]];
const DISH: Pt[] = [[5.8, 15.3], [6.1, 17.6], [4.3, 21.2], [0.9, 23.1]];
/** The wings follow two bends round a point in front of the house. */
const BEND = { z: 38, front: 32, back: 42, from: Math.asin(8.75 / 32), to: (37 * PI) / 180, bays: 3 };
const turn = (a: number) => (a * PI) / 180;

/** A square bar along a bent path. s points across it; the outer face looks along (way of the path) x s. Faces: 0 outer, 1 and 3 the sides, 2 inner. */
function beam(p: Press, path: V3[], s: V3, w: number, h: number, faces: readonly number[] = [0, 1, 2, 3]) {
  const n = path.length, ring = path.map((q, i) => {
    const a = path[max(0, i - 1)]!, b = path[min(n - 1, i + 1)]!, t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const N = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]] as const, l = hypot(...N) || 1;
    return ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).map(([e, f]): V3 => [q[0] + s[0] * w * e + (N[0] / l) * h * f, q[1] + s[1] * w * e + (N[1] / l) * h * f, q[2] + s[2] * w * e + (N[2] / l) * h * f]);
  });
  for (let i = 1; i < n; i++) for (const k of faces) p.quad(...ring[i - 1]![k]!, ...ring[i - 1]![(k + 1) % 4]!, ...ring[i]![(k + 1) % 4]!, ...ring[i]![k]!);
}
/** A pane that shows from both sides. */
const pane = (p: Press, a: V3, b: V3, c: V3, e: V3) => p.quad(...a, ...b, ...c, ...e).quad(...b, ...a, ...e, ...c);
/** Pushes a line on the ground outwards by k. Its corners stay mitred. */
function push(L: Pt[], k: number): Pt[] {
  const N = L.slice(1).map(([u, v], i): Pt => { const [x, z] = L[i]!, l = hypot(u - x, v - z); return [-(v - z) / l, (u - x) / l]; });
  return L.map(([x, z], i) => { const a = N[max(0, i - 1)]!, b = N[min(N.length - 1, i)]!, q = 1 + a[0] * b[0] + a[1] * b[1]; return [x + ((a[0] + b[0]) * k) / q, z + ((a[1] + b[1]) * k) / q]; });
}
/** Runs a moulding along a line on the ground. The profile is given as [distance out, height], from its foot up. */
function run(p: Press, L: Pt[], profile: Pt[]) {
  const lines = profile.map(([o]) => push(L, o));
  for (let j = 1; j < profile.length; j++) for (let i = 1; i < L.length; i++) { const a = lines[j - 1]!, b = lines[j]!, y = profile[j - 1]![1], Y = profile[j]![1]; p.quad(a[i - 1]![0], y, a[i - 1]![1], a[i]![0], y, a[i]![1], b[i]![0], Y, b[i]![1], b[i - 1]![0], Y, b[i - 1]![1]); }
}
/** A band round an opening that swells and thins like a stem, with a bud at the top. */
function flowing(p: Press, g: Hole, z: number, t = 0.3, deep = true) {
  const l = g.head[0]!, r = g.head.at(-1)!, line: Pt[] = [[l[0], g.foot], [l[0], (g.foot + l[1]) / 2], ...g.head, [r[0], (g.foot + r[1]) / 2], [r[0], g.foot]], n = line.length;
  const over = line.map(([x, y], i): Pt => {
    const u = i / (n - 1), a = line[max(0, i - 1)]!, b = line[min(n - 1, i + 1)]!, q = hypot(b[0] - a[0], b[1] - a[1]) || 1, k = t * (0.75 + 0.75 * sin(u * 3 * PI) ** 2) + (i === (n - 1) / 2 ? t * 1.1 : 0) + (i === 0 || i === n - 1 ? t * 0.9 : 0);
    return i === 0 ? [x - k, y] : i === n - 1 ? [x + k, y] : [x - ((b[1] - a[1]) / q) * k, y + ((b[0] - a[0]) / q) * k];
  });
  p.ribbon(line, over, z + (deep ? 0.14 : 0.06)); if (deep) p.sleeve([...over].reverse(), z, z + 0.14);
}

/** A wall with windows that are only painted on: a frame and a pane each. */
function flatWindows(p: Press, x0: number, x1: number, y0: number, y1: number, list: Opening[]) {
  p.ink(STONE, M.block).face(x0, x1, y0, y1, 0);
  for (const q of list) {
    const w = q.w / 2, a = q.x - w, b = q.x + w, v = q.foot + q.h, t = v + q.rise! * 0.75, cols = q.cols ?? 2;
    p.ink(CREAM, M.block).flat([[a - 0.3, q.foot - 0.2], [b + 0.3, q.foot - 0.2], [b + 0.3, v], [q.x, v + q.rise! + 0.4], [a - 0.3, v]], 0.05);
    p.ink(q.wood ?? IRON, M.glass, { phase: q.phase }).quad(a, q.foot, 0.09, b, q.foot, 0.09, b, v, 0.09, a, v, 0.09, [0, 0, cols, 0, cols, 3, 0, 3]).quad(a, v, 0.09, b, v, 0.09, q.x, t, 0.09, q.x, t, 0.09, [0, 3, cols, 3, cols / 2, 4, cols / 2, 4]);
  }
}

export const winter: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, LINE = fine ? CURVE : PLAIN, RIB = fine ? [0, 1, 3] : [0, 2];
  /** A coloured pane. Only close by does its inside show too. */
  const tint = (a: V3, b: V3, c: V3, e: V3) => (fine ? pane(p, a, b, c, e) : p.quad(...a, ...b, ...c, ...e));
  /** Height of the glass at this distance from the ridge, and the way back. */
  const roofAt = (w: number) => { for (let i = 1; i < CURVE.length; i++) { const [a, b] = CURVE[i - 1]!, [c, e] = CURVE[i]!; if (w >= c && a > c) return b + ((e - b) * (a - w)) / (a - c); } return 4.7; };
  lamps();
  grounds();
  p.at(X0, 0, 0, 0, () => { palmHouse(); for (const e of [-1, 1] as const) wing(e); pond(); });
  if (near) p.at(-33.1, 0, 9.8, 0, cage); else p.at(-33.1, 0, 9.8, 0, () => { p.ink(IRON, M.jali, { phase: 30 }).lathe([[2.05, 0], [2.05, 12]], 0, 0, 0, 6, false); p.ink(COPPER).lathe([[2.5, 12], [1.2, 13.6], [0.1, 16.4]], 0, 0, 0, 6, false); });
  p.at(27.2, 0, 0, 0, coaches);
  gateway(p, out, d, { x: 20, z: 28.7, name: "home_winter", left: -36, right: 36, wall: STONE, trim: CREAM, metal: IRON, cap: "dome", roof: COPPER, h: 5.4, low: 1.1, hedge: LEAF[2], hue: 1 });
  p.at(20, 0, 28.7, 0, tail);
  basin();
  if (!near) return;
  parterre();
  garden();
  if (fine) people();

  /** Every lamp of the house, so that all three distances share the same light. */
  function lamps() {
    const mid = (ZF + ZB) / 2;
    for (const [x, y, z, r, k, h] of [
      // Under the glass, in the dome, before the door and on the stair.
      [X0, FL, ZB - 3, 11, 1.25, 3], [X0, FL, mid - 8, 11, 1.25, 1], [X0, FL, mid, 11, 1.25, 3], [X0, FL, mid + 7, 11, 1.25, 1], [X0, 14, mid, 11, 1.2, 1], [X0, 0, ZF + 4, 11, 1.2, 1], [X0 - 6, 0, ZF + 2, 9, 1, 3], [X0 + 6, 0, ZF + 2, 9, 1, 3], [-33.1, 9.6, 9.8, 8, 1.1, 1], [-32.1, 0, 11.4, 6, 0.8, 0],
      // The pond, its look-out, the pool and the pool house.
      ...[2, 2.7, 3.6, 4.3].map((a) => [X0 + sin(a) * 13, 0.3, ZB + cos(a) * 13, 9, 0.85, 3]), [X0, 0.66, ZB - 17.2, 9, 1.1, 1], [16.5, 0, -21.6, 8, 0.8, 3], [22.6, 0, -21.6, 8, 0.8, 3], [28.6, 0, -21.6, 8, 0.8, 3], [21.5, 0, -13.6, 7, 0.9, 1], [32.9, 0, -13.6, 7, 0.9, 1],
      // Flower beds and the drive.
      ...[-66, 0, 66].map((a) => [X0 + sin(turn(a)) * 13.4, 0, 10.4 + cos(turn(a)) * 13.4, 6, 0.7, 1]), ...[-1, 1].flatMap((e) => [15, 20.4, 25.8].map((v) => [20 + e * 3.75, 0, v, 6, 0.8, 1])),
    ] as [number, number, number, number, number, 0 | 1 | 2 | 3][]) p.shine(x, y, z, r, k, h);
    // From far off the garages and the fire are not drawn, so their light is set here.
    if (!near) for (const [x, z, r, k, h] of [[21.5, 3.6, 7.5, 0.8, 1], [21.5, -3.5, 7.5, 1, 1], [27.2, 3.6, 7.5, 0.8, 1], [32.9, 3.6, 7.5, 0.8, 1], [14, -8.9, 7, 1, 2]] as const) p.shine(x, 0, z, r, k, h);
  }
  /** A pointed pane, like the tip of a feather, set in a bay of the frame. Corners run left foot, right foot, right head, left head. */
  function feather(a: V3, b: V3, c: V3, e: V3) {
    const at = (u: number, v: number): V3 => { const q = (i: 0 | 1 | 2) => (a[i] + (b[i] - a[i]) * u) * (1 - v) + (e[i] + (c[i] - e[i]) * u) * v; return [q(0), q(1), q(2)]; };
    const [l, r, t] = [at(0.12, 0.5), at(0.88, 0.5), at(0.5, 0.95)]; tint(at(0.12, 0.03), at(0.88, 0.03), r, l); p.quad(...l, ...r, ...t, ...t); if (fine) p.quad(...r, ...l, ...t, ...t);
  }
  /** Which pane of the frame is filled: a frieze of feathers above the plants, clear glass over it, and green towards the ridge. Row 0 is the lowest. */
  function glaze(i: number, row: number, a: V3, b: V3, c: V3, e: V3) {
    const top = LINE.length - 2, set = (c: string) => p.ink(c, M.lamp, { phase: 8, line: 1 });
    if (row === 1) { set(i % 2 ? MOSS : AMBER); feather(a, b, c, e); }
    else if (row === top) { if (i % 2) { set(MOSS); p.quad(...a, ...b, ...c, ...e); } }
    else if (row === top - 1) { if (i % 2 === 0) { set(FERN); tint(a, b, c, e); } }
    else if (fine && row === 2 && i % 4 === 1) { set(REED); tint(a, b, c, e); }
  }

  function grounds() {
    p.ink(GRASS, M.lawn); spread(p, -36, 36, -30, 30, 0.02);
    p.ink(SETTS, M.yard).slab(16, 24, 12, 30, 0.05); spread(p, 10.6, 35.6, 1, 12, 0.05);
    p.ink(FLAG, M.paving); spread(p, -26, 34.5, -29.9, -2, 0.045);
    p.ink(GRAVEL, M.earth); paved(p, arc(X0, 10.4, 17.4, -PI / 2, PI / 2, near ? 16 : 6), 0.05); p.slab(5, 16.2, 15.4, 19.4, 0.045);
    if (near) p.ink(CREAM, M.block).box(15.5, 16, 0, 0.18, 19.4, 27.6, "db").box(24, 24.5, 0, 0.18, 12.2, 27.6, "db").box(24.5, 35.6, 0, 0.18, 12, 12.4, "db").box(15.5, 16, 0, 0.18, 12.4, 15.4, "db");
  }

  /* ---- the palm house ---- */
  function palmHouse() {
    const mid = (ZF + ZB) / 2, L = (ZF - ZB) / 2, n = fine ? 9 : 7, step = (2 * L) / n, R = 6.05;
    if (!near) return faraway(mid, L);
    // Floor, plinth and beds.
    p.ink(FLAG, M.paving); spread(p, -8.3, 8.3, ZB, ZF, FL); paved(p, arc(0, ZB, 8.4, PI / 2, (3 * PI) / 2, 8), FL);
    p.ink(BASE, M.block); for (const e of [-1, 1]) p.at(0, 0, mid, e > 0 ? PI / 2 : -PI / 2, () => p.box(-L, L, 0, 1.1, 8.1, 8.7, "udlr")); p.ink(CREAM, M.block); for (const e of [-1, 1]) p.at(0, 0, mid, e > 0 ? PI / 2 : -PI / 2, () => p.box(-L, L, 1.1, 1.34, 7.95, 8.85, "lr"));
    const sides = fine ? 9 : 5;
    for (let k = 0; k < sides; k++) {
      const a = PI / 2 + (k * PI) / sides, b = PI / sides; if (k === (sides - 1) / 2) continue;
      p.ink(BASE, M.block).lathe([[8.7, 0], [8.7, 1.1]], 0, 0, ZB, 1, false, a, b).ink(CREAM, M.block).lathe([[8.85, 1.1], [8.85, 1.34], [7.95, 1.34]], 0, 0, ZB, 1, false, a, b);
    }
    for (const e of [-1, 1]) for (const [a, b] of [[ZB + 0.6, mid - 3], [mid + 3, ZF - 3]] as const) { const [x0, x1] = e < 0 ? [-7.9, -3] : [3, 7.9]; p.ink(CREAM, M.block).box(x0, x1, FL, 0.95, a, b, "bdu"); if (a < -9) p.ink(LEAF[2]!, M.leaf); else p.ink(PINK, M.bloom); p.slab(x0, x1, a, b, 0.95); }
    p.ink(CREAM, M.block).lathe([[2.5, FL], [2.5, 1], [2.05, 1]], 0, 0, mid, fine ? 12 : 7, false).ink(SOIL, M.earth).lathe([[2.1, 0.96], [0.02, 0.98]], 0, 0, mid, fine ? 12 : 7, false);

    // The vault: ribs, rails between them, and here and there a pane that catches the sky.
    for (const e of [0, 1]) p.at(0, 0, mid, e * PI, () => {
      const cutAt = (z: number) => (Math.abs(z) < R ? Math.sqrt(R * R - z * z) : 0);
      p.ink(IVORY);
      for (let i = 0; i <= n; i++) {
        const z = -L + i * step, stop = cutAt(z), path = LINE.filter(([w]) => w > stop + 0.2).map(([w, y]): V3 => [w, y, z]);
        path.push([stop, stop ? roofAt(stop) : LINE.at(-1)![1], z]);
        beam(p, path, [0, 0, 1], i % n ? 0.11 : 0.2, i % n ? 0.14 : 0.24, RIB);
      }
      LINE.slice(1).forEach(([w, y], j) => {
        // Rails stop at the drum of the dome.
        const free = cutAt(0) > w ? Math.sqrt(R * R - w * w) : 0, last = j === LINE.length - 2;
        if (last && e) return;
        for (const [a, b] of free ? [[-L, -free], [free, L]] : [[-L, 0], [0, L]]) p.box(w - 0.06, w + 0.06, y - 0.06, y + 0.06, a!, b!, fine ? "fb" : "fbd");
      });
      for (let i = 0; i < n; i++) for (let j = 1; j < LINE.length; j++) {
        const z0 = -L + i * step + 0.12, z1 = z0 + step - 0.24, z = (z0 + z1) / 2, [w, y] = LINE[j - 1]!, [u, v] = LINE[j]!;
        if (cutAt(z) > u + 0.1) continue;
        // Behind the wings nobody can see the glass.
        if (mid + (e ? -z : z) > -2.4 && j < 3) continue;
        glaze(i, j - 1, [w, y, z1], [w, y, z0], [u, v, z0], [u, v, z1]);
      }
    });
    // The round end.
    const ends = fine ? 9 : 5; p.ink(IVORY);
    for (let k = 0; k <= ends; k++) { const a = PI / 2 + (k * PI) / ends; if (k % ends) beam(p, LINE.map(([r, y]): V3 => [sin(a) * r, y, ZB + cos(a) * r]), [-cos(a), 0, sin(a)], 0.11, 0.14, RIB); }
    for (const [r, y] of LINE.slice(1, -1)) p.lathe([[r + 0.06, y - 0.07], [r + 0.06, y + 0.07]], 0, 0, ZB, ends, false, PI / 2, PI);
    for (let k = 0; k < ends; k++) for (let j = 1; j < LINE.length; j++) {
      const a = PI / 2 + (k * PI) / ends + 0.02, b = a + PI / ends - 0.04, [r, y] = LINE[j - 1]!, [R1, Y] = LINE[j]!, at = (t: number, m: number, h: number): V3 => [sin(t) * m, h, ZB + cos(t) * m];
      glaze(k + 1, j - 1, at(a, r, y), at(b, r, y), at(b, R1, Y), at(a, R1, Y));
    }
    dome(mid, R);
    gable();
    inside(mid);
  }
  /** The dome on its copper drum, with a crown of copper and a gilded spear. */
  function dome(mid: number, R: number) {
    const n = fine ? 12 : 8, line = fine ? DOME : DISH, top = line.length - 1;
    p.at(0, 0, mid, 0, () => {
      p.ink(COPPER).lathe([[R, 10.2], [R, 14.5], [R + 0.35, 14.62], [R + 0.35, 15.05], [R - 0.2, 15.3]], 0, 0, 0, n, false);
      const flat = R * cos(PI / n);
      for (let k = 0; k < n; k++) { const a = ((k + 0.5) * 2 * PI) / n, low = roofAt(Math.abs(sin(a)) * R) + 0.55; if (low < 13.5) p.at(0, 0, 0, a, () => { const h = min(0.5, 14.1 - low); p.ink([AMBER, SEA, HONEY, TEAL][k % 4]!, M.lamp, { phase: 8, line: 1 }).flat([[-0.62, low], [0.62, low], [0.62, 14.1 - h * 0.6], [0, 14.1], [-0.62, 14.1 - h * 0.6]], flat + 0.05); }); }
      p.ink(IVORY); for (let k = 0; k < n; k++) { const a = (k * 2 * PI) / n; beam(p, line.map(([r, y]): V3 => [sin(a) * r, y, cos(a) * r]), [-cos(a), 0, sin(a)], 0.1, 0.13, RIB); }
      for (const [r, y] of line.slice(1, -1)) p.lathe([[r + 0.05, y - 0.06], [r + 0.05, y + 0.06]], 0, 0, 0, n, false);
      for (let k = 0; k < n; k++) for (let j = 1; j < line.length; j++) {
        if (fine && j > 1 && j < top && (k + j) % 2) continue;
        const a = (k * 2 * PI) / n + 0.02, b = a + (2 * PI) / n - 0.04, [r, y] = line[j - 1]!, [R1, Y] = line[j]!, at = (t: number, m: number, h: number): V3 => [sin(t) * m, h, cos(t) * m];
        const [A, B, D, E] = [at(a, r, y), at(b, r, y), at(b, R1, Y), at(a, R1, Y)];
        p.ink(j === 1 ? (k % 2 ? AMBER : MOSS) : j === top ? TEAL : (j + k) % 4 < 2 ? FERN : REED, M.lamp, { phase: 8, line: 1 }); if (j === 1) feather(A, B, D, E); else tint(A, B, D, E);
      }
      p.ink(COPPER).lathe(fine ? [[1.05, 22.9], [1.3, 23.1], [1.15, 23.4], [0.7, 23.6], [0.62, 24.5], [0.95, 24.7], [0.5, 25.4], [0.14, 26]] : [[1.2, 23], [0.65, 24.5], [0.14, 26]], 0, 0, 0, fine ? 10 : 6, false);
      p.ink(GOLD, M.iron).lathe([[0.14, 25.9], [0.3, 26.3], [0.08, 26.6], [0.05, 28.2], [0.02, 28.8]], 0, 0, 0, 5, false);
    });
  }
  /** The street front: a peacock's tail in stained glass over tall doors. */
  function gable() {
    const cy = 4.9, n = 9, half = CURVE, Z = ZF;
    /** Distance from the hub to the edge of the vault along this angle. */
    const reach = (t: number) => {
      const c = Math.abs(cos(t)), s = sin(t); let best = 8.36;
      for (let i = 2; i < half.length; i++) { const [a, b] = half[i - 1]!, [u, v] = half[i]!, r = (a * (v - b) + (cy - b) * (u - a)) / (c * (v - b) - s * (u - a)), x = r * c; if (r > 0 && x <= a + 1e-6 && x >= u - 1e-6) best = r; }
      return best - 0.12;
    };
    const at = (t: number, f: number): Pt => [cos(t) * reach(t) * f, cy + sin(t) * reach(t) * f];
    // The outer band of stone, thick at the shoulders and drawn to a bud at the top.
    const edge: Pt[] = [...half].map(([w, y]): Pt => [w, y]), whole: Pt[] = [...edge.slice(0, -1).map(([w, y]): Pt => [-w, y]), [0, 13.9], ...edge.slice(0, -1).reverse()];
    const over = whole.map(([x, y], i): Pt => { const m = (whole.length - 1) / 2, t = 1 - Math.abs(i - m) / m, k = 0.85 + 0.5 * sin(t * PI) ** 2, a = whole[max(0, i - 1)]!, b = whole[min(whole.length - 1, i + 1)]!, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return i === m ? [0, y + 1.9] : [x - ((b[1] - a[1]) / l) * k, y + ((b[0] - a[0]) / l) * k]; });
    p.ink(CREAM, M.block).ribbon(whole, over, Z + 0.55).sleeve([...over].reverse(), Z - 0.5, Z + 0.55).sleeve(whole, Z, Z + 0.55);
    p.at(0, 0, 0, PI, () => p.ribbon(whole, over, -Z + 0.5));
    p.ink(BASE, M.block); for (const e of [-1, 1]) p.box(e < 0 ? -9.5 : 8.1, e < 0 ? -8.1 : 9.5, 0, 1.7, Z - 0.5, Z + 0.9, "db");
    p.ink(GOLD, M.iron).lathe([[0.3, 15.6], [0.42, 16], [0.12, 16.5], [0.03, 18]], 0, 0, Z, 6, false);
    // Cells of the fan.
    for (let i = 0; i < n; i++) {
      const a = (i * PI) / n, b = ((i + 1) * PI) / n, m = (a + b) / 2;
      p.ink(i % 2 ? EMERALD : TEAL, M.lamp, { phase: 8, line: 1 }).flat([at(a, 0.2), at(b, 0.2), at(b, 0.5), at(m, 0.53), at(a, 0.5)].reverse(), Z);
      p.ink(i % 2 ? AMBER : HONEY, M.lamp, { phase: 8, line: 1 }).flat([at(a, 0.5), at(m, 0.53), at(b, 0.5), at(b, 0.68), at(a, 0.68)].reverse(), Z);
      p.ink(i % 2 ? MINT : SEA, M.lamp, { phase: 8, line: 1 }).flat([at(a, 0.68), at(b, 0.68), at(b, 1), at(m, 1), at(a, 1)].reverse(), Z);
      const [x, y] = at(m, 0.84), eye = (r: number, z: number) => p.flat(circle(x, y, r, fine ? 10 : 6, m), z);
      p.ink(GOLD, M.lamp, { phase: 8, line: 1 }); eye(1.12, Z + 0.03); p.ink(TEAL, M.lamp, { phase: 8, line: 1 }); eye(0.76, Z + 0.06); p.ink(INDIGO, M.lamp, { phase: 8, line: 1 }); eye(0.4, Z + 0.09);
    }
    p.ink(IRON); for (let i = 0; i <= n; i++) { const t = (i * PI) / n, [x, y] = at(t, 0.2), [u, v] = at(t, 1); p.rod(x, y, Z + 0.1, u, v, Z + 0.1, 0.1); }
    if (fine) for (const f of [0.68]) for (let i = 0; i < n; i++) p.rod(...at((i * PI) / n, f), Z + 0.1, ...at(((i + 1) * PI) / n, f), Z + 0.1, 0.06);
    // The bird itself stands in the middle of its tail.
    p.ink(GOLD, M.lamp, { phase: 8 }).flat(circle(0, cy, 1.75, fine ? 10 : 6, 0, PI), Z + 0.02);
    if (fine) {
      p.ink(INDIGO).plate([[-0.55, cy + 0.1], [0.55, cy + 0.1], [0.8, cy + 0.9], [0.5, cy + 1.7], [0.24, cy + 2.3], [0.2, cy + 2.9], [-0.2, cy + 2.9], [-0.24, cy + 2.3], [-0.5, cy + 1.7], [-0.8, cy + 0.9]], Z + 0.1, Z + 0.34); p.lathe([[0.02, -0.3], [0.3, -0.1], [0.3, 0.12], [0.02, 0.34]], 0, cy + 3.1, Z + 0.22, 6, true);
      p.ink(GOLD, M.iron, { line: 1 }); for (const a of [-0.5, 0, 0.5]) p.rod(0, cy + 3.3, Z + 0.22, sin(a) * 0.8, cy + 3.3 + cos(a) * 0.8, Z + 0.22, 0.05); p.lathe([[0.1, 0], [0.01, 0.34]], 0, cy + 3, Z + 0.5, 4, false);
    }
    // The beam under the tail, posts that bend into it like stems, and doors that stand open.
    p.ink(IRON).box(-8.4, 8.4, cy - 0.34, cy, Z - 0.16, Z + 0.24, "lr");
    p.ink(BASE, M.block).box(-8.4, -2.3, 0, 1.1, Z - 0.3, Z + 0.1, "dlu").box(2.3, 8.4, 0, 1.1, Z - 0.3, Z + 0.1, "dru"); p.ink(CREAM, M.block).box(-8.4, -2.2, 1.1, 1.32, Z - 0.42, Z + 0.22, "l").box(2.2, 8.4, 1.1, 1.32, Z - 0.42, Z + 0.22, "r");
    p.ink(IRON); for (const e of [-1, 1]) for (const [x, foot, lean] of [[2.1, FL, 1.5], [4.3, 1.3, 1.1], [6.4, 1.3, 0.7]] as const) beam(p, [[e * x, foot, Z], [e * x, 2.9, Z], [e * (x + lean * 0.25), 3.8, Z], [e * (x + lean), cy - 0.3, Z]], [0, 0, 1], 0.1, 0.1, [0, 1, 2, 3]);
    p.box(-2.1, 2.1, 3.7, 3.86, Z - 0.08, Z + 0.08, "lr"); for (const e of [-1, 1]) p.box(e < 0 ? -8.3 : 2.1, e < 0 ? -2.1 : 8.3, 2.7, 2.82, Z - 0.06, Z + 0.06, "lr");
    for (const e of [-1, 1]) p.at(e * 2, FL, Z - 0.1, e < 0 ? 1.9 : PI - 1.9, () => { p.ink(IRON).box(0, 0.16, 0, 3.2, -0.06, 0.06, "d").box(1.7, 1.86, 0, 3.2, -0.06, 0.06, "d").box(0.16, 1.7, 0, 0.5, -0.05, 0.05, "dlr").box(0.16, 1.7, 3.04, 3.2, -0.05, 0.05, "lr"); p.ink(e < 0 ? SEA : REED, M.lamp, { phase: 8 }); pane(p, [0.16, 1.7, 0], [1.7, 1.7, 0], [1.7, 3.04, 0], [0.16, 3.04, 0]); });
    for (const [a, b, y, v, k] of [[-8.3, -6.5, 1.34, 2.7, 0], [6.5, 8.3, 1.34, 2.7, 0], [-6.3, -4.4, 2.82, 4.5, 1], [4.4, 6.3, 2.82, 4.5, 1]] as const) { p.ink(k ? AMBER : FERN, M.lamp, { phase: 8, line: 1 }); pane(p, [a, y, Z - 0.02], [b, y, Z - 0.02], [b, v, Z - 0.02], [a, v, Z - 0.02]); }
    // A canopy like an open shell, and round steps.
    const m = fine ? 9 : 5; for (let i = 0; i < m; i++) { const a = -PI / 2 + (i * PI) / m, b = a + PI / m, q = (t: number, r: number, y: number): V3 => [sin(t) * r, y, Z + 0.3 + cos(t) * r * 0.8]; p.ink(i % 2 ? REED : SEA, M.lamp, { phase: 8 }); pane(p, q(a, 3.5, 4.1), q(b, 3.5, 4.1), q(b, 0.7, 4.75), q(a, 0.7, 4.75)); if (fine) p.ink(IRON).rod(...q(a, 0.6, 4.8), ...q(a, 3.6, 4.14), 0.05); }
    p.ink(CREAM, M.block).lathe([[4.4, 0], [4.4, 0.17], [3.7, 0.17], [3.7, 0.34], [3, 0.34], [3, FL], [0.02, FL + 0.01]], 0, 0, Z, fine ? 12 : 6, false, -PI / 2, PI);
  }
  /** Palms, bananas and benches under the glass. The palms themselves are trees of the layout. */
  function inside(mid: number) {
    const wide = fine ? 5 : 4;
    ([[-5.4, -17.2, 4.6], [5.6, -14, 5.2], [-5.8, -11, 4.4], [5.2, -9.6, 4], [-5.2, 0.6, 5], [5.6, 2.6, 4.4], [1.2, mid + 0.8, 3.4], [-1.1, mid - 0.9, 3.2]] as const).forEach(([x, z, h], i) => {
      if (!fine && i > 5) return;
      for (let k = 0; k < wide; k++) frond(x, 0.95, z, (k * 2 * PI) / wide + i, h * (0.75 + 0.25 * sin(k * 2.1 + i)), LEAF[(i + k) % 4]!);
    });
    if (!fine) return;
    for (const e of [-1, 1]) p.at(e * 2.75, FL, mid + 4.6, -e * PI / 2, () => { p.ink(IRON).box(-1.1, 1.1, 0.5, 0.62, -0.3, 0.3, "").box(-1.1, 1.1, 0.62, 1.3, -0.36, -0.28, "d"); for (const x of [-0.9, 0.9]) p.box(x - 0.06, x + 0.06, 0, 0.5, -0.25, 0.25, "du"); });
  }
  /** One long arching leaf, folded along its stem and seen from both sides. */
  function frond(x: number, y: number, z: number, way: number, l: number, green: string) {
    p.at(x, y, z, way, () => {
      const n = fine ? 3 : 2, at = (t: number): { m: V3; w: number } => ({ m: [0, l * (0.12 + 1.15 * t - 0.5 * t * t), l * 0.62 * t * t + 0.1 * t], w: l * 0.17 * sin(PI * min(0.97, 0.16 + 0.82 * t)) });
      p.ink(green, M.paint, { line: 1 });
      for (let i = 0; i < n; i++) { const a = at((i + 0.35) / (n + 0.35)), b = at((i + 1.35) / (n + 0.35)); for (const e of [-1, 1]) { const A: V3 = [e * a.w, a.m[1] + a.w * 0.35, a.m[2] - a.w * 0.1], B: V3 = [e * b.w, b.m[1] + b.w * 0.35, b.m[2] - b.w * 0.1]; pane(p, a.m, A, B, b.m); } }
      if (fine) p.ink(LEAF[2]!, M.paint, { line: 1 }).rod(0, 0, 0, ...at(0.26).m, 0.07);
    });
  }

  /* ---- the wings ---- */
  /** Outline of a wing from the left as you stand outside it: its street side, its end, its garden side. */
  function outline(e: -1 | 1): Pt[] {
    const { z, front, back, from, to, bays } = BEND, at = (r: number, a: number): Pt => [e * sin(a) * r, z - cos(a) * r], n = bays;
    const f = Array.from({ length: n + 1 }, (_, i) => at(front, from + ((to - from) * i) / n)), b = Array.from({ length: n + 1 }, (_, i): Pt => (i ? at(back, from + ((to - from) * i) / n) : [e * 8.75, -3.08]));
    return e > 0 ? [...f, ...b.reverse()] : [...b, ...f.reverse()];
  }
  function wing(e: -1 | 1) {
    const L = outline(e), n = BEND.bays, street = (i: number) => (e > 0 ? i < n : i > n), side = (i: number) => i === n;
    follow(p, L, (l, i) => {
      const h = l / 2, lit = [31, 66, 101, 136, 171, 206, 241];
      if (!near) return void p.ink(STONE, M.panesBlock, { phase: 1 + (((i + (e > 0 ? 0 : 3)) % 7) << 3) }).quad(-h, 0, 0, h, 0, 0, h, 9.5, 0, -h, 9.5, 0, [0, 0, side(i) ? 2 : 1, 0, side(i) ? 2 : 1, 2, 0, 2]);
      p.ink(BASE, M.block).box(-h, h, 0, 0.7, 0, 0.2, "dblr");
      const low: Opening[] = side(i) ? [{ x: 0, w: 4.6, foot: 0.12, h: 2.5, rise: 1.7, phase: 31, cols: 5, rows: 4 }] : street(i) ? [{ x: 0, w: 2.4, foot: 0.95, h: 2, rise: 1.2, phase: lit[i % 7], cols: 2, rows: 3 }] : [{ x: 0, w: 2.9, foot: 0.12, h: 2.7, rise: 1.45, phase: lit[(i + 3) % 7], cols: 3, rows: 4 }];
      const high: Opening[] = (side(i) ? [-2.9, 0, 2.9] : [0]).map((x, k) => ({ x, w: side(i) ? 1.5 : street(i) ? 1.6 : 1.9, foot: 6.1, h: 1.8, rise: 0.6, phase: (i + k) % 3 ? lit[(i * 2 + k + (e > 0 ? 1 : 0)) % 7] : 12, cols: 2, rows: 3 }));
      for (const q of [...low, ...high]) { q.wood = IRON; q.plain = true; }
      // Openings are cut where people see them from close by. The rest are flat panes in a frame.
      const back = !street(i) && !side(i);
      if (fine || !back) cutWall(p, -h, h, 0, 5.3, 0, d, low, { paint: STONE, stuff: M.block, trim: CREAM, deep: 0.5, inner: CREAM }); else flatWindows(p, -h, h, 0, 5.3, low);
      if (!fine || back) return void (flatWindows(p, -h, h, 5.3, 9.4, high), fine && (p.ink(CREAM), low.forEach((q) => flowing(p, hole("round", q.x, q.w, q.foot, q.foot + q.h, q.rise!, 4), 0, 0.28)), ribs(i, h)));
      cutWall(p, -h, h, 5.3, 9.4, 0, d, high, { paint: STONE, stuff: M.block, trim: CREAM, deep: 0.4, inner: CREAM });
      p.ink(CREAM); for (const q of [...low, ...(street(i) || side(i) ? high : [])]) flowing(p, hole("round", q.x, q.w, q.foot, q.foot + q.h, q.rise!, 4), 0, q.foot > 5 ? 0.2 : 0.28, q.foot < 5);
      ribs(i, h);
    });
    /** Painted irises under the cornice, and long stems of them between the bays. */
    function ribs(i: number, h: number) {
      p.ink(IRIS, M.bloom).face(-h + 0.3, h - 0.3, 8.75, 9.36, 0.04);
      if (i < L.length - 2) beam(p, [[h, 0.7, 0.05], [h, 4.6, 0.05], [h, 5.4, 0.22], [h, 8.4, 0.1], [h, 9.3, 0.42]], [-1, 0, 0], 0.2, 0.16, RIB);
    }
    // Cornice, copper roof with a roll at the top, and the flat behind it.
    if (near) { p.ink(CREAM, M.block); if (fine) run(p, L, [[0, 5.16], [0.26, 5.24], [0.26, 5.46], [0, 5.56]]); run(p, L, [[0, 9.3], [0.5, 9.52], [0.5, 9.9], [0, 9.98]]); }
    p.ink(COPPER, M.tin); run(p, L, near ? [[0.1, 9.96], [-0.2, 11.2], [-0.75, 12.3], [-1.7, 13]] : [[0.3, 9.5], [-1.6, 13]]);
    if (near) { p.ink(PATINA); run(p, L, [[-1.6, 12.94], [-1.52, 13.12], [-1.7, 13.24], [-1.95, 13.24]]); }
    p.ink(PATINA, M.paint); paved(p, push(L, -1.8), 13.1);
    follow(p, L, (l, i) => {
      if (street(i) || side(i)) p.shine(0, 0, 1.8, 8, 0.95, 1); else if (i % 2) p.shine(0, 0, 2, 9, 0.9, 0);
      if (!near) return;
      // Round dormers like the eyes on a feather.
      const at = side(i) ? [-2.6, 2.6] : [0], n2 = fine ? 8 : 6; if (!fine && !street(i) && !side(i)) return;
      for (const x of at) { p.ink(PATINA).plate(circle(x, 11.35, 0.98, n2), -1.5, 0.12); p.ink(GOLD, M.iron, { line: 1 }).flat(circle(x, 11.35, 0.72, n2), 0.14); p.ink(C.deep, M.glass, { phase: [31, 66, 7, 101, 136][(i + (x > 0 ? 1 : 0)) % 5]! }).flat(circle(x, 11.35, 0.56, n2), 0.16); }
    });
    // A tall chimney that bends like a stalk.
    if (near) p.at(e * 17, 0, 6.2, -e * 0.45, () => { p.ink(STONE, M.block).box(-0.9, 0.9, 12.6, 15.6, -0.5, 0.5, "d"); p.ink(CREAM, M.block).box(-1.15, 1.15, 15.6, 15.95, -0.75, 0.75, ""); p.ink(C.clay); for (const x of [-0.5, 0.5]) p.lathe([[0.26, 15.95], [0.2, 16.7], [0.32, 16.9]], x, 0, 0, fine ? 7 : 4, false); });
  }

  /* ---- the city side ---- */
  /** A ring of water round the glass apse, held by a wall on arches that stands out from the hill. */
  function pond() {
    const n = fine ? 14 : near ? 9 : 6, r0 = 9.5, r1 = 16.7, Q = PI / 2, y = 0.36, half = (profile: Pt[], sides = n) => p.lathe(profile, 0, 0, ZB, sides, false, Q, PI);
    p.ink(WATER, M.water, { line: 1 }); half([[r1, y], [r0, y + 0.002]]);
    p.ink(CREAM, M.block); half([[r1 + 0.75, 0.1], [r1 + 0.75, 0.62], [r1, 0.62], [r1, y - 0.05]]);
    if (near) { half([[r0, y - 0.05], [r0, 0.6], [8.8, 0.6]]); p.ink(LIT, M.lamp, { phase: 8, line: 0 }); half([[r1 - 0.02, y + 0.06], [r1 - 0.02, y + 0.01]]); for (const e of [-1, 1]) p.ink(CREAM, M.block).box(e > 0 ? 8.8 : -r1 - 0.7, e > 0 ? r1 + 0.7 : -8.8, 0, 0.62, ZB - 0.05, ZB + 0.6, "db"); }
    // The bastion: a round wall out of the hill with a band of tile.
    const R = r1 + 0.75, wall = (profile: Pt[]) => p.lathe(profile, 0, 0, ZB, near ? 8 : 5, false, Q + 0.55, PI - 1.1); p.ink(BASE, M.block); wall([[R, -7], [R, 0.1]]);
    if (near) { p.ink(TEAL); wall([[R + 0.04, -1.2], [R + 0.04, -0.5]]); p.ink(CREAM, M.block); wall([[R, -1.4], [R + 0.16, -1.36], [R + 0.16, -1.2], [R, -1.16]]); wall([[R, -0.54], [R + 0.16, -0.5], [R + 0.16, -0.34], [R, -0.3]]); }
    if (!near) return;
    // A walk through the water to a round look-out at the edge of the hill.
    const tip = ZB - 17.2, deck = 0.66;
    p.ink(CREAM, M.block).box(-1.5, 1.5, 0.1, deck, tip, ZB - 8.4, "dfb"); p.ink(FLAG, M.paving).slab(-1.3, 1.3, tip, ZB - 8.4, deck + 0.02);
    p.ink(CREAM, M.block).lathe([[0.4, -6.4], [0.9, -5.2], [1.6, -3.4], [2.9, -1], [3.3, -0.4], [3.3, deck]], 0, 0, tip, fine ? 14 : 8, false); p.ink(FLAG, M.paving).lathe([[3.3, deck], [0.02, deck + 0.02]], 0, 0, tip, fine ? 14 : 8, false);
    const ring = arc(0, tip, 3.05, PI * 0.16, PI * 1.84, fine ? 8 : 5);
    for (let i = 1; i < ring.length; i++) rail(p, ...ring[i - 1]!, ...ring[i]!, deck, 1.15, IRON, d, fine ? "bars" : "jali");
    for (const e of [-1, 1]) { rail(p, e * 1.35, ZB - 9.2, e * 1.35, tip + 2.8, deck, 1.05, IRON, d, fine ? "cross" : "jali"); p.ink(IRON); box(p, e * 1.4, deck, ZB - 8.9, 0.24, 2.5, 0.24); box(p, e * 1.4, deck, tip + 3, 0.24, 2.5, 0.24); p.ink(C.glow, M.lamp, { phase: 9 }); for (const z of [ZB - 8.9, tip + 3]) p.lathe([[0.1, 2.5], [0.32, 2.8], [0.3, 3.1], [0.05, 3.4]], e * 1.4, deck, z, fine ? 8 : 5, true); }
    // Eight thin jets arch over the water and land among the lilies.
    for (let i = 0; i < 8; i += fine ? 1 : 2) {
      if (fine && (i === 1 || i === 6)) continue;
      const a = Q + 0.3 + (i * (PI - 0.6)) / 7, m = fine ? 5 : 2, at = (t: number): V3 => { const r = 16.4 - 3.2 * t; return [sin(a) * r, y + 0.1 + 7 * t * (1 - t), ZB + cos(a) * r]; };
      p.ink(JET, M.lamp, { phase: 8, line: 0 }); for (let k = 0; k < m; k++) p.rod(...at(k / m), ...at((k + 1) / m), 0.035);
      const [x, , z] = at(1); if (fine) { p.lathe([[0.26, 0.02], [0.12, 0.2], [0.02, 0.42]], x, y, z, 5, false); p.ink(SHALLOW, M.water, { line: 0 }); paved(p, arc(x, z, 0.8, 0, 2 * PI, 9).slice(0, 9), y + 0.03); }
    }
    // Lily pads, each with a slice cut out, and a few flowers.
    for (let i = 0; i < (fine ? 17 : 7); i++) {
      const a = Q + 0.14 + ((i * 0.618) % 1) * (PI - 0.28), r = 10.7 + ((i * 0.37) % 1) * 5, x = sin(a) * r, z = ZB + cos(a) * r, s = 0.55 + 0.5 * ((i * 0.71) % 1); if (Math.abs(x) < 2.4) continue;
      p.ink(LEAF[i % 3]!, M.paint, { line: 1 }); const o: Pt[] = [[x, z], ...arc(x, z, s, i, i + 5.7, 7)]; paved(p, o, y + 0.05);
      if (fine && i % 3 === 0) p.ink(i % 2 ? PINK : CREAM, M.paint, { line: 1 }).lathe([[0.12, 0.05], [0.4, 0.2], [0.34, 0.42]], x + 0.2, y, z, 6, false).ink(GOLD).lathe([[0.18, 0.22], [0.02, 0.3]], x + 0.2, y, z, 5, false);
    }
  }
  /** A pool with a bent outline on the terrace. Its far edge looks over the city. */
  function basin() {
    const at = (k: number, t: number): Pt => { const s = sin(t), c = cos(t); return [22.6 + c * (9.6 + k) + s * 1.2, -21.6 - s * (5 + k + (c > 0 ? 0.9 : -0.6) * c * c)]; }, n = near ? (fine ? 26 : 14) : 8, line = (k: number) => Array.from({ length: n }, (_, i) => at(k, (i * 2 * PI) / n)), a = line(0), b = line(0.75), y = 0.26;
    p.ink(WATER, M.water, { line: 1 }); paved(p, a, y);
    p.ink(CREAM, M.block); for (let i = 0; i < n; i++) { const j = (i + 1) % n, [x, z] = a[i]!, [u, v] = a[j]!, [X, Z] = b[i]!, [U, W] = b[j]!; p.quad(X, 0, Z, U, 0, W, U, 0.42, W, X, 0.42, Z).quad(X, 0.42, Z, U, 0.42, W, u, 0.42, v, x, 0.42, z).quad(u, y - 0.04, v, x, y - 0.04, z, x, 0.42, z, u, 0.42, v); if (near) p.ink(LIT, M.lamp, { phase: 8, line: 0 }).quad(u, y + 0.01, v, x, y + 0.01, z, x, y + 0.07, z, u, y + 0.07, v).ink(CREAM, M.block); }
    if (near) { p.ink(SHALLOW, M.water, { line: 0 }); paved(p, arc(29.6, -21, 1.9, 0, 2 * PI, 10).slice(0, 10), y + 0.015); }
  }

  /* ---- the garden ---- */
  /** Seven beds in the shape of a peacock's tail, spread before the door. */
  function parterre() {
    const n = fine ? 10 : 6;
    for (let i = 0; i < 7; i++) p.at(X0, 0, 10.4, turn(-66 + i * 22), () => {
      const shape = (k: number): Pt[] => [...Array.from({ length: n / 2 + 1 }, (_, j): Pt => { const t = (j * 2) / n; return [k * 2.15 * sin(PI * t ** 1.7) ** 0.75, 5.6 + t * (11 + (k - 1) * 0.3)]; }), ...Array.from({ length: n / 2 - 1 }, (_, j): Pt => { const t = 1 - ((j + 1) * 2) / n; return [-k * 2.15 * sin(PI * t ** 1.7) ** 0.75, 5.6 + t * (11 + (k - 1) * 0.3)]; })];
      const o = shape(1), q = shape(0.8);
      p.ink(LEAF[2]!, M.leaf); for (let j = 0; j < o.length; j++) { const [x, z] = o[j]!, [u, v] = o[(j + 1) % o.length]!; p.quad(u, 0, v, x, 0, z, x, 0.55, z, u, 0.55, v); }
      paved(p, o, 0.55); p.ink(i % 2 ? IRIS : seen("#3f8f8a"), M.bloom); paved(p, q, 0.6);
      p.ink(AMBER, M.bloom).lathe([[1.35, 0.55], [1.35, 0.8], [0.02, 0.84]], 0, 0, 13.4, fine ? 10 : 5, false); if (fine) p.ink(TEAL, M.leaf).lathe([[0.92, 0.84], [0.86, 1.05], [0.02, 1.1]], 0, 0, 13.4, 8, false);
      p.ink(LEAF[2]!, M.leaf).lathe(i % 2 ? [[0.3, 0.8], [0.72, 1.3], [0.5, 1.85], [0.02, 2]] : [[0.66, 0.8], [0.32, 1.9], [0.02, 2.8]], 0, 0, 13.4, fine ? 7 : 5, false);
    });
  }
  function garden() {
    // Along the drive and round the court.
    p.ink(LEAF[2]!, M.leaf); hedge(p, [[14.4, 13.4], [14.4, 15]], 0.9, 1, d, { paint: LEAF[2] }); hedge(p, [[25.4, 13.2], [25.4, 26.6]], 0.9, 1.1, d, { paint: LEAF[2], balls: 0.85 }); hedge(p, [[14.2, 20], [14.2, 26.8]], 0.9, 1.1, d, { paint: LEAF[2] });
    for (const e of [-1, 1]) for (const z of [15, 20.4, 25.8]) { const x = 20 + e * 4.75; if (fine) p.ink(IRON).box(x - 0.1, x + 0.1, 0, 0.9, z - 0.1, z + 0.1, "d"); p.ink(C.glow, M.lamp, { phase: 9 }).lathe(fine ? [[0.08, 0.9], [0.24, 1.1], [0.2, 1.36], [0.03, 1.5]] : [[0.12, 0.7], [0.22, 1.4]], x, 0, z, fine ? 7 : 4, fine); }
    // The pool terrace: chairs in the sun, a sofa round a fire and a long table by the wing.
    for (const [x, c] of [[15.4, C.cream], [18.4, seen("#3f8f8a")], [21.4, C.cream], [24.4, seen("#3f8f8a")]] as const) lounger(p, d, x, 0.05, -14.4, PI, c, C.wood, GOLD);
    sofas(p, d, out, 14, 0.05, -8, PI, { w: 5.2, sides: "both", cloth: seen("#2f7f86"), base: C.wood, pillows: [GOLD, CREAM, C.crimson], table: "fire", people: 1, seed: 8 });
    if (fine) dining(p, d, out, 5, 0.05, -8.2, 0.3, { n: 2, top: CREAM, chairs: IRON, cushion: MINT, full: 0.17, seed: 12 });
    rail(p, 34.4, -29.4, 4.6, -29.4, 0.12, 1.05, IRON, d, fine ? "cross" : "jali"); rail(p, -22.8, -29.4, -35.6, -29.4, 0.12, 1.05, IRON, d, fine ? "cross" : "jali");
    if (fine) { peacock(-28.6, 21.4, 0.5, true); peacock(-28.4, -14, -1.9, false); }
  }
  /** A peacock. With `show` it spreads its tail. */
  function peacock(x: number, z: number, yaw: number, show: boolean) {
    p.at(x, 0.03, z, yaw, () => {
      const n = fine ? 7 : 5;
      p.ink(TEAL).lathe([[0.02, -0.62], [0.3, -0.36], [0.38, 0], [0.26, 0.42], [0.1, 0.62]], 0, 1, 0, n, true); p.ink(INDIGO).rod(0, 1.3, 0.2, 0, 2.05, 0.5, 0.11).lathe([[0.02, -0.16], [0.16, 0], [0.02, 0.2]], 0, 2.15, 0.54, 5, true); p.ink(GOLD, M.iron, { line: 1 }).rod(0, 2.12, 0.66, 0, 2.06, 0.9, 0.04); for (const a of [-0.3, 0, 0.3]) p.rod(0, 2.3, 0.52, a * 0.7, 2.66, 0.44, 0.025);
      p.ink(C.bark, M.paint, { line: 1 }); for (const e of [-1, 1]) p.rod(e * 0.14, 0.6, 0, e * 0.16, 0, 0.06, 0.035);
      if (!show) { const o: V3[] = [[0, 1.1, -0.2], [0.5, 0.5, -1.4], [0.62, 0.16, -2.6], [0, 0.1, -3.2], [-0.62, 0.16, -2.6], [-0.5, 0.5, -1.4]]; p.ink(EMERALD, M.paint, { line: 1 }).quad(...o[0]!, ...o[5]!, ...o[4]!, ...o[3]!).quad(...o[0]!, ...o[3]!, ...o[2]!, ...o[1]!); if (fine) for (const [a, b, c] of [[0.2, 0.52, -1.5], [-0.24, 0.42, -1.8], [0.3, 0.3, -2.3], [-0.2, 0.22, -2.6]] as const) p.ink(GOLD, M.paint, { line: 1 }).quad(a - 0.12, b + 0.06, c + 0.12, a + 0.12, b + 0.06, c + 0.12, a + 0.12, b, c - 0.12, a - 0.12, b, c - 0.12); return; }
      for (const back of [0, 1]) p.at(0, 0, -0.35, back * PI, () => {
        const f = fine ? 9 : 5; for (let i = 0; i < f; i++) { const a = PI * (0.04 + (0.92 * i) / f), b = PI * (0.04 + (0.92 * (i + 1)) / f), m = (a + b) / 2, q = (t: number, r: number): Pt => [cos(t) * r, 0.75 + sin(t) * r]; p.ink(back ? C.bark : i % 2 ? EMERALD : TEAL, M.paint, { line: 1 }).flat([q(a, 0.3), q(a, 2.1), q(m, 2.5), q(b, 2.1), q(b, 0.3)], 0.02); if (!back && fine) { const [X, Y] = q(m, 2); p.ink(GOLD, M.paint, { line: 1 }).flat(circle(X, Y, 0.27, 6), 0.045); p.ink(INDIGO, M.paint, { line: 0 }).flat(circle(X, Y, 0.13, 5), 0.07); } }
      });
    });
  }

  /** An open stair of iron that winds up to a look-out under a copper cap. */
  function cage() {
    const n = fine ? 21 : 9, r = 1.75, top = 9.6, turns = 1.75 * 2 * PI, at = (i: number, k = r): Pt => [sin((i / n) * turns + 2) * k, cos((i / n) * turns + 2) * k];
    p.ink(BASE, M.block).lathe([[2.5, 0], [2.5, 0.3], [0.02, 0.32]], 0, 0, 0, fine ? 14 : 8, false);
    p.ink(IRON).lathe([[0.15, 0.3], [0.15, 13]], 0, 0, 0, 5, false);
    for (let i = 0; i < n; i++) {
      const y = 0.3 + ((i + 1) * (top - 0.3)) / n, [x, z] = at(i), [u, v] = at(i + 1);
      p.ink(IRON).quad(0, y, 0, x, y, z, u, y, v, 0, y, 0).quad(0, y - 0.08, 0, u, y - 0.08, v, x, y - 0.08, z, 0, y - 0.08, 0).quad(x, y - 0.24, z, u, y - 0.24, v, u, y, v, x, y, z);
      const Y = y + 1.1, s = (top - 0.3) / n; p.quad(x, Y - s, z, u, Y, v, u, Y + 0.1, v, x, Y - s + 0.1, z).quad(u, Y, v, x, Y - s, z, x, Y - s + 0.1, z, u, Y + 0.1, v); if (fine) p.rod(x, y, z, x, Y - s, z, 0.03);
    }
    p.lathe([[2.1, top - 0.2], [2.1, top], [0.02, top + 0.01]], 0, 0, 0, fine ? 14 : 8, false).lathe([[0.1, top - 0.21], [2.1, top - 0.2]], 0, 0, 0, fine ? 14 : 8, false);
    p.lathe([[2.06, top + 1.02], [2.06, top + 1.14]], 0, 0, 0, fine ? 14 : 8, false);
    // Eight stems carry the cap and open like a flower under it.
    const m = fine ? 8 : 5; for (let i = 0; i < m; i++) { const a = (i * 2 * PI) / m; beam(p, [[2.06, 0.3], [2.06, 9.6], [2.02, 11.2], [2.6, 12.3]].map(([q, y]): V3 => [sin(a) * q!, y!, cos(a) * q!]), [-cos(a), 0, sin(a)], 0.07, 0.07, RIB); }
    // Three flowering vines climb its stems, the same ones as on the wings.
    ([[0.05, 10.6, 9], [0.95, 7.6, 6], [-0.8, 5.6, 5]] as const).forEach(([way, high, n], j) => {
      const at = (t: number, r = 2.12): V3 => { const a = way + 0.34 * sin(t * 8 + j * 2); return [sin(a) * r, 0.3 + t * high, cos(a) * r]; }, m = fine ? n : 3;
      p.ink(j === 1 ? VIOLET : IRIS, M.bloom); beam(p, Array.from({ length: m + 1 }, (_, i) => at(i / m)), [cos(way), 0, -sin(way)], 0.27 - j * 0.03, 0.12, fine ? [0, 1, 2, 3] : [0]);
      if (fine) for (let i = 0; i < n; i++) { p.ink(LEAF[(i + j) % 3]!, M.leaf, { line: 1 }); tuft(p, ...at((i + 0.6) / n, 2.28), [sin(way) + (i % 2 ? 0.7 : -0.7), 0.4, cos(way)], 0.5 + 0.12 * (i % 3), 71 + i * 3 + j, 8, 0.55); }
    });
    p.ink(COPPER).lathe(fine ? [[2.85, 12.1], [2.6, 12.5], [1.9, 13], [1.25, 13.9], [0.7, 15.1], [0.24, 16.2], [0.1, 16.8]] : [[2.85, 12.1], [1.6, 13.4], [0.1, 16.8]], 0, 0, 0, fine ? 12 : 7, false); p.ink(MINT, M.paint, { glow: 0.8 }).lathe([[0.02, 12.6], [2.8, 12.08]], 0, 0, 0, fine ? 12 : 7, false);
    p.ink(GOLD, M.iron).lathe([[0.1, 16.7], [0.3, 17], [0.05, 17.4], [0.02, 18.6]], 0, 0, 0, 5, false);
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.1, 11.3], [0.34, 11.6], [0.28, 12], [0.05, 12.3]], 0, 0, 0, 7, true);
  }

  /** Three low vaults of copper for the cars, each with a fan of glass over its doors. */
  function coaches() {
    const D = 1, B = -12, H = 5.2, R = 2.72, xs = [-5.7, 0, 5.7];
    const rimOf = (x: number): [Pt[], Pt[]] => { const g = hole("round", x, 2 * R, H + 0.1, H + 0.1, R, fine ? 8 : 4).head, k = (m: number, w: number): Pt[] => g.map(([a, b]) => [x + (a - x) * m, H + 0.1 + (b - H - 0.1) * w]); return [k(0.92, 0.92), k(1.06, 1.08)]; };
    /** The fan of glass in the end of a vault, with the same feathers as the great front. */
    const fan = (x: number, z: number) => {
      const f = 5, q = (t: number, r: number): Pt => [x + cos(t) * r, H + 0.12 + sin(t) * r];
      for (let i = 0; i < f; i++) { const a = (i * PI) / f, b = ((i + 1) * PI) / f, m = (a + b) / 2; p.ink(i % 2 ? SEA : REED, M.lamp, { phase: 8, line: 1 }).flat([q(a, 0.6), q(a, 2.5), q(m, 2.55), q(b, 2.5), q(b, 0.6)].reverse(), z + 0.02); if (fine) { if (z) p.ink(IRON).rod(...q(a, 0.5), z + 0.06, ...q(a, 2.5), z + 0.06, 0.05); p.ink(GOLD, M.lamp, { phase: 8, line: 1 }).flat(circle(...q(m, 1.9), 0.42, 7), z + 0.05); p.ink(TEAL, M.lamp, { phase: 8, line: 1 }).flat(circle(...q(m, 1.9), 0.22, 6), z + 0.08); } }
      p.ink(TEAL, M.lamp, { phase: 8 }).flat(circle(x, H + 0.12, 0.62, 6, 0, PI), z + 0.04);
    };
    const holes = garage(p, d, 0, 0, D, [{ w: 4.7, style: "glass", open: true }, { w: 4.7, style: "glass" }, { w: 4.7, style: "glass" }], { h: 4.5, gap: 1, arch: "segment", rise: 0.7, paint: IRON, trim: CREAM, inside: C.sand, seed: 3 });
    p.ink(STONE, M.block); if (near) { let x = -8.6; for (const g of holes) { p.face(x, g.x - g.w / 2, 0, H, D); p.ribbon(g.head, g.head.map(([q]): Pt => [q, H]), D); x = g.x + g.w / 2; } p.face(x, 8.6, 0, H, D); } else p.face(-8.6, 8.6, 0, H, D - 0.02);
    for (const e of [-1, 1]) p.at(e * 8.6, 0, (D + B) / 2, (e * PI) / 2, () => { p.ink(STONE, M.block).face(-6.5, 6.5, 0, H, 0); if (near) { for (const x of [-3.2, 3.2]) { p.ink(IRON, M.glass, { phase: x > 0 ? 66 : 12 }).flat(hole("round", x, 1.7, 1.3, 2.8, 0.85, 4).head.concat([[x + 0.85, 1.3], [x - 0.85, 1.3]]), 0.04); } p.ink(CREAM, M.block).box(-6.6, 6.6, H - 0.2, H + 0.12, 0, 0.22, "blr"); } });
    p.ink(CREAM, M.paint).slab(-8.6, 8.6, B, D, H);
    p.at(0, 0, B, PI, () => {
      if (!near) { p.ink(STONE, M.block).face(-8.6, 8.6, 0, H, 0); p.ink(HONEY, M.lamp, { phase: 8 }); for (const x of xs) p.flat([[x - 1.6, 0], [x + 1.6, 0], [x + 1.6, 2.8], [x, 4.2], [x - 1.6, 2.8]], 0.05); return; }
      const doors: Opening[] = xs.map((x, i) => ({ x, w: 3.4, foot: 0.1, h: 2.7, rise: 1.5, phase: [31, 66, 101][i], cols: 3, rows: 4, wood: IRON, plain: true }));
      if (fine) { cutWall(p, -8.6, 8.6, 0, H, 0, d, doors, { paint: STONE, stuff: M.block, trim: CREAM, deep: 0.5, inner: CREAM }); p.ink(CREAM); for (const q of doors) flowing(p, hole("round", q.x, q.w, q.foot, q.foot + q.h, q.rise!, 4), 0, 0.26, false); } else flatWindows(p, -8.6, 8.6, 0, H, doors);
      p.ink(CREAM, M.block).box(-8.8, 8.8, H - 0.2, H + 0.12, 0, 0.24, "b");
      for (const x of xs) { fan(x, 0); if (fine) p.ink(CREAM).ribbon(...rimOf(x), 0.4); }
      if (fine) for (const x of [-2.85, 2.85]) { p.ink(IRON, M.iron).box(x - 0.08, x + 0.08, 3.3, 3.46, 0, 0.6, "b"); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.08, 2.5], [0.28, 2.75], [0.24, 3.1], [0.05, 3.3]], x, 0, 0.5, 6, true); }
    });
    p.ink(CREAM, M.block).box(-8.8, 8.8, H - 0.2, H + 0.12, D - 0.1, D + 0.26, "b");
    for (const x of xs) {
      const n = fine ? 10 : near ? 6 : 3, bow = hole("round", x, 2 * R, H, H, R, n - 2).head;
      p.ink(COPPER, M.tin).sleeve([...bow].reverse(), B, D + 0.35);
      if (!near) { p.ink(SEA, M.lamp, { phase: 8 }).flat([...bow].reverse(), D + 0.04); p.at(x, 0, B, PI, () => p.flat(bow.map(([a, b]): Pt => [x - a, b]), 0.04)); continue; }
      fan(x, D); p.ink(CREAM, M.block).ribbon(...rimOf(x), D + 0.36);
      p.ink(GOLD, M.iron).lathe([[0.1, H + R], [0.2, H + R + 0.3], [0.03, H + R + 1.1]], x, 0, D, 5, false);
    }
  }

  /** The same tail once more, small, in iron over the gate. */
  function tail() {
    const y = 6.1, r = 4.05, n = fine ? 9 : 5;
    if (!near) { const ring = (k: number) => circle(0, y, k, 7, 0, PI); p.ink(TEAL, M.lamp, { phase: 8 }).ribbon(ring(2.7), ring(3.5), 0); return void p.ink(IRON).ribbon(ring(3.7), ring(4.15), 0); }
    p.ink(IRON); const bow = circle(0, y, r, fine ? 10 : 6, 0, PI); beam(p, bow.map(([a, b]): V3 => [a, b, 0]), [0, 0, 1], 0.12, 0.14); p.box(-r - 0.2, r + 0.2, y - 0.2, y, -0.12, 0.12, "");
    for (const back of [0, 1]) p.at(0, 0, 0, back * PI, () => {
      for (let i = 0; i < n; i++) { const a = PI * ((i + 0.5) / n), [x, v] = [cos(a) * 3.05, y + sin(a) * 3.05]; if (!back) p.ink(IRON).rod(cos(a) * 0.9, y + sin(a) * 0.9, 0, cos(a) * r, y + sin(a) * r, 0, 0.06); p.ink(GOLD, M.lamp, { phase: 8, line: 1 }).flat(circle(x, v, 0.52, fine ? 9 : 5), 0.1); p.ink(TEAL, M.lamp, { phase: 8, line: 1 }).flat(circle(x, v, 0.34, fine ? 8 : 5), 0.13); if (fine) p.ink(INDIGO, M.lamp, { phase: 8, line: 0 }).flat(circle(x, v, 0.17, 6), 0.16); }
      p.ink(EMERALD, M.lamp, { phase: 8, line: 1 }).flat(circle(0, y, 0.95, 8, 0, PI), 0.1);
    });
  }

  /** The plain version for the skyline: closed glass that still shines at night. */
  function faraway(mid: number, L: number) {
    // Plants show leaf green behind the lowest panes and shine at night. Above them the same bands of colour as close by.
    const set = (row: number, i: number) => p.ink(row === 0 ? (i % 2 ? seen("#77974a") : seen("#90a552")) : row === 1 ? (i % 3 === 1 ? AMBER : i % 3 ? MOSS : FERN) : row === 2 ? (i % 2 ? REED : FERN) : i % 2 ? MOSS : TEAL, M.lamp, { phase: 8 }), m = 5;
    p.at(0, 0, mid, 0, () => { for (const e of [0, 1]) p.at(0, 0, 0, e * PI, () => PLAIN.slice(1).forEach(([u, v], j) => { const [w, y] = PLAIN[j]!; for (let i = 0; i < m; i++) { const a = L - (2 * L * i) / m, b = a - (2 * L) / m; if (j < 2 && mid + (e ? -a : a) > 2) continue; set(j, i).quad(w, y, a, w, y, b, u, v, b, u, v, a); } })); });
    PLAIN.slice(1).forEach(([u, v], j) => { const [w, y] = PLAIN[j]!; for (let k = 0; k < 7; k++) { const a = PI / 2 + (k * PI) / 7, b = a + PI / 7; set(j, k).quad(sin(a) * w, y, ZB + cos(a) * w, sin(b) * w, y, ZB + cos(b) * w, sin(b) * u, v, ZB + cos(b) * u, sin(a) * u, v, ZB + cos(a) * u); } });
    p.ink(IVORY); for (const [r, y] of [[8.55, 4.6], [7.1, 9.4]] as const) { p.lathe([[r, y], [r, y + 0.35]], 0, 0, ZB, 7, false, PI / 2, PI); for (const e of [-1, 1]) p.at(e * r, 0, mid, (e * PI) / 2, () => p.face(-L, L, y, y + 0.35, 0)); }
    p.ink(COPPER).lathe([[6.05, 10.2], [6.4, 15.2]], 0, 0, mid, 8, false).lathe([[1.4, 23], [0.8, 24.6], [0.1, 28.4]], 0, 0, mid, 5, false);
    for (let k = 0; k < 10; k++) DISH.slice(1).forEach(([u, v], j) => { const a = (k * PI) / 5, b = a + PI / 5, [w, y] = DISH[j]!; p.ink(j === 0 ? (k % 2 ? AMBER : MOSS) : j === 1 ? (k % 2 ? REED : FERN) : TEAL, M.lamp, { phase: 8 }).quad(sin(a) * w, y, mid + cos(a) * w, sin(b) * w, y, mid + cos(b) * w, sin(b) * u, v, mid + cos(b) * u, sin(a) * u, v, mid + cos(a) * u); });
    const whole: Pt[] = [...PLAIN.slice(0, -1).map(([w, y]): Pt => [-w, y]), [0, 13.9], ...PLAIN.slice(0, -1).reverse()]; p.ink(CREAM).flat(whole.map(([x, y]): Pt => [x * 1.1, y * 1.06]).reverse(), ZF + 0.3);
    for (let i = 0; i < 7; i++) { const a = (i * PI) / 7, b = ((i + 1) * PI) / 7, q = (t: number, f: number): Pt => [cos(t) * 8 * f, 4.7 + sin(t) * 8.6 * f]; p.ink([TEAL, AMBER, EMERALD, HONEY][i % 4]!, M.lamp, { phase: 8 }).flat([q(a, 0.15), q(a, 0.96), q(b, 0.96), q(b, 0.15)], ZF + 0.36); p.ink(INDIGO, M.lamp, { phase: 8 }).flat(circle(...q((a + b) / 2, 0.78), 1, 5), ZF + 0.42); }
    p.ink(IRON, M.glass, { phase: 206 }).quad(-8, 0.4, ZF + 0.36, 8, 0.4, ZF + 0.36, 8, 4.5, ZF + 0.36, -8, 4.5, ZF + 0.36, [0, 0, 8, 0, 8, 3, 0, 3]);
  }

  function people() {
    // A painter at an easel by the lilies.
    p.at(-27.4, 0.03, -21.8, -1.6, () => { p.ink(C.wood, M.paint, { line: 1 }); for (const [x, z] of [[-0.5, 0], [0.5, 0], [0, -0.7]] as const) p.rod(x, 0, z, 0, 2.6, -0.2, 0.045); p.box(-0.7, 0.7, 1.05, 1.14, -0.1, 0.14, ""); p.ink(CREAM).box(-0.66, 0.66, 1.16, 2.2, -0.04, 0.04, ""); p.ink(SHALLOW).face(-0.56, 0.56, 1.26, 1.7, 0.06); p.ink(PINK).face(-0.3, -0.1, 1.5, 1.66, 0.075); p.ink(LEAF[2]!).face(0.05, 0.4, 1.6, 2.05, 0.075); person(p, out, 0.3, 0, 1.4, PI, 512, 7, "braid"); });
    person(p, out, X0 - 0.7, 0.68, ZB - 17.6, PI + 0.3, 540, 2, "sadri"); person(p, out, X0 + 0.8, 0.68, ZB - 17.9, PI - 0.6, 547, 5, "dupatta");
    person(p, out, X0 + 1.2, FL + 0.02, 5.4, -0.5, 555, 7, "elder");
    person(p, out, -16, 0.05, 15.4, 1.1, 561, 6, "kameez");
    person(p, out, 13.4, 0.05, 8.6, 0.9, 583, 8, "office");
  }
};
