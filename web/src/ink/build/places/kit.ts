import { seen } from "../../palette";
import { cellFor, ratio, type BoardName } from "../boards";
import { PAINTS, iron, lantern, lime, rnd, type Extras } from "../facade";
import type { Look } from "../figures";
import { ball, cut, cyl, disc, tube, type V3 } from "../fittings";
import { M, hole, hood, reveal, wall, type Arch, type Matter, type Press, type Pt } from "../press";
import { drawnLand } from "@/lib/city/relief";

/**
 * Parts shared by the special places: roofs, carved posts, railings, boards, food
 * stalls. Everything works at three levels of detail. 2 is close by, 1 is across the
 * street and 0 is on the skyline, where only the big shapes are left.
 */
export type Level = 0 | 1 | 2;
export type Draw = (p: Press, high: Press, d: Level, out: Extras) => void;
const { PI, abs, ceil, cos, floor, hypot, max, min, round, sin } = Math;
const s = seen;

/** Height of the true ground above a place's floor, in the place's own coordinates. Country places use it to meet the slope. */
export function footing(at: { x: number; y: number; z: number; yaw: number }) { const c = cos(at.yaw), q = sin(at.yaw); return (x: number, z: number) => drawnLand(at.x + c * x + q * z, at.z - q * x + c * z) - at.y; }

/** Paints the special places share. */
export const C = {
  brick: s("#c0674b"), rust: s("#a9543f"), clay: s("#bb5f3e"), sand: s("#e8cfa0"), stone: s("#cda682"), rock: s("#a98a72"), cream: s("#f5e3bf"), white: s("#f3e9d6"),
  crimson: s("#a92b2f"), red: s("#c9383a"), wine: s("#7a1f2b"), mustard: s("#e0a035"), amber: s("#ff9c42"), glow: s("#ffcf7a"), orange: s("#d9702f"),
  teal: s("#2e7a78"), deep: s("#1f4f55"), copper: s("#4f9a8a"), green: s("#2f6b4a"), olive: s("#7a8038"), leaf: s("#6f8a3a"), dark: s("#3f6436"), indigo: s("#33457f"), navy: s("#24365a"), rose: s("#cc5a72"), plum: s("#6b3560"),
  wood: s("#8a5a36"), bark: s("#5a3a2c"), pale: s("#c9955a"), ink: s("#26282d"), steel: s("#8b979c"), brass: s("#dfa43c"), tar: s("#6d6468"), slate: s("#4c6a72"), roofing: s("#c79a80"), pave: s("#d9a68c"), earth: s("#c39a70"), hay: s("#dfae4c"),
};
export const CLOTH = PAINTS.cloth;

/** Someone who belongs to this place. They face +z unless turned. Poses are listed in People.tsx. */
export function person(p: Press, out: Extras, x: number, y: number, z: number, yaw: number, seed: number, pose?: number, look?: Exclude<Look, "courier" | "courierCap">) {
  const [X, Y, Z] = p.spot(x, y, z);
  out.people.push({ x: X, y: Y, z: Z, yaw: p.yaw + yaw, seed, seated: pose === 1, pose, look });
}

/* ---- plain helpers ---- */
/** A box by its middle and its foot. */
export const box = (p: Press, x: number, y: number, z: number, w: number, h: number, d: number, skip = "d") => p.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, skip);
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** A long sloping sheet from its lower edge a-b to its upper edge d-c, cut so it still follows the bent city. */
export function sheet(p: Press, a: V3, b: V3, c: V3, d: V3) {
  const n = max(1, ceil(hypot(b[0] - a[0], b[2] - a[2]) / 16));
  for (let i = 0; i < n; i++) p.quad(...mix(a, b, i / n), ...mix(a, b, (i + 1) / n), ...mix(d, c, (i + 1) / n), ...mix(d, c, i / n));
}
/** Walks along a line on the ground, from left to right as seen from outside, and turns each stretch to face out. */
export function follow(p: Press, path: Pt[], each: (l: number, i: number, from: number) => void) {
  let run = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [x, z] = path[i]!, [u, v] = path[i + 1]!, l = hypot(u - x, v - z), from = run;
    p.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(-(v - z), u - x), () => each(l, i, from));
    run += l;
  }
}
/** Points on a bend, for walls that turn a corner. */
export const arc = (x: number, z: number, r: number, from: number, to: number, n: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + sin(a) * r, z + cos(a) * r]; });
/** Four walls round the middle: half width, half depth, turn, number. */
export const around = (p: Press, hw: number, hd: number, side: (W: number, D: number, i: number) => void) =>
  ([[hw, hd, 0], [hd, hw, PI / 2], [hw, hd, PI], [hd, hw, -PI / 2]] as const).forEach(([W, D, yaw], i) => p.at(0, 0, 0, yaw, () => side(W, D, i)));
export const circle = (x: number, y: number, r: number, n = 16, from = 0, sweep = 2 * PI): Pt[] => Array.from({ length: sweep >= 6.28 ? n : n + 1 }, (_, i) => [x + cos(from + (sweep * i) / n) * r, y + sin(from + (sweep * i) / n) * r]);
/** An outline on the ground, given as [x, z] and drawn from y0 up to y1. */
export function slabOf(p: Press, o: Pt[], y0: number, y1: number, top: () => void = () => {}, bottom = false) {
  let area = 0;
  o.forEach(([x, z], i) => { const [u, v] = o[(i + 1) % o.length]!; area += x * v - u * z; });
  const a = area > 0 ? [...o].reverse() : o, n = a.length, cx = a.reduce((t, q) => t + q[0], 0) / n, cz = a.reduce((t, q) => t + q[1], 0) / n;
  a.forEach(([x, z], i) => { const [u, v] = a[(i + 1) % n]!; p.quad(x, y0, z, u, y0, v, u, y1, v, x, y1, z); });
  if (bottom) a.forEach(([x, z], i) => { const [u, v] = a[(i + 1) % n]!; p.quad(u, y0, v, x, y0, z, cx, y0, cz, cx, y0, cz); });
  top();
  a.forEach(([x, z], i) => { const [u, v] = a[(i + 1) % n]!; p.quad(x, y1, z, u, y1, v, cx, y1, cz, cx, y1, cz); });
  return p;
}
/** Flat paving cut to any fan-shaped outline, given as [x, z]. */
export function paved(p: Press, o: Pt[], y: number) {
  let area = 0;
  o.forEach(([x, z], i) => { const [u, v] = o[(i + 1) % o.length]!; area += x * v - u * z; });
  const a = area > 0 ? [...o].reverse() : o, n = a.length, cx = a.reduce((t, q) => t + q[0], 0) / n, cz = a.reduce((t, q) => t + q[1], 0) / n;
  a.forEach(([x, z], i) => { const [u, v] = a[(i + 1) % n]!; p.quad(x, y, z, u, y, v, cx, y, cz, cx, y, cz); });
}
/** A wide floor in pieces small enough to follow the bent city. */
export function spread(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, piece = 17) {
  const n = max(1, ceil((x1 - x0) / piece)), m = max(1, ceil((z1 - z0) / piece)), X = (i: number) => x0 + ((x1 - x0) * i) / n, Z = (i: number) => z0 + ((z1 - z0) * i) / m;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.slab(X(i), X(i + 1), Z(j), Z(j + 1), y);
}
/** Steps that go down towards +z from the floor at y1. */
export function steps(p: Press, x0: number, x1: number, z0: number, y0: number, y1: number, paint: string, stuff: Matter = M.block, tread = 0.62) {
  const n = max(1, round((y1 - y0) / 0.3));
  p.ink(paint, stuff);
  for (let i = 0; i < n; i++) p.box(x0, x1, y0, y1 - ((i + 1) * (y1 - y0)) / (n + 1), z0 + i * tread, z0 + (i + 1) * tread, "db");
  return z0 + n * tread;
}

/* ---- roofs ---- */
export type RoofLook = {
  stuff?: Matter; trim?: string; /** Paint and material of the wall under the gable. */ gable?: [string, Matter];
  /** How far the ends lean in. 0 is a plain gable. */ hip?: number;
  /** Pointed edging along the gable, as on a hill station. */ lace?: boolean; phase?: number;
};
/** A pitched roof with its ridge along x. The eaves are at y, over walls 2hw wide and 2hd deep. */
export function pitched(p: Press, hw: number, hd: number, y: number, rise: number, over: number, paint: string, d: Level, o: RoofLook = {}) {
  const { stuff = M.tin, trim = C.cream, gable, hip = 0, lace = false } = o, k = rise / hd, X = hw + over, Z = hd + over, low = y - over * k, top = y + rise, r = hip ? max(0.05, X - hip) : X;
  p.ink(paint, stuff, { phase: o.phase ?? 0 });
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => sheet(p, [-X, low, Z], [X, low, Z], [r, top, 0], [-r, top, 0]));
  if (hip) for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => p.quad(-Z, low, X, Z, low, X, 0, top, r, 0, top, r));
  if (gable) { p.ink(...gable); for (const yaw of [PI / 2, -PI / 2]) if (!hip) p.at(0, 0, 0, yaw, () => p.quad(-hd, y, hw, hd, y, hw, 0, top - 0.05, hw, 0, top - 0.05, hw)); }
  if (!d) return top;
  const t = 0.2;
  p.ink(C.bark, M.paint, { hollow: 0.5 });
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => sheet(p, [X, low - t, Z], [-X, low - t, Z], [-r, top - t, 0], [r, top - t, 0]));
  p.ink(trim);
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => p.box(-X, X, low - t, low + 0.04, Z - 0.1, Z + 0.05, "b"));
  if (hip) { for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => p.box(-Z, Z, low - t, low + 0.04, X - 0.1, X + 0.05, "b")); }
  else for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => {
    // Boards that follow the slope of the gable.
    p.ink(trim).ribbon([[-Z - 0.05, low - 0.42], [0, top - 0.48], [Z + 0.05, low - 0.42]], [[-Z - 0.05, low + 0.1], [0, top + 0.1], [Z + 0.05, low + 0.1]], X + 0.06);
    if (!lace || d < 2) return;
    const n = max(3, round(Z / 0.62));
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = (i + 0.1) / n, b = (i + 0.9) / n, at = (q: number): Pt => [e * Z * (1 - q), low - 0.42 + (top - low - 0.06) * q], u = at(a), v = at(b), m = at((a + b) / 2);
      p.flat([u, v, [m[0], m[1] - 0.5]], X + 0.05);
    }
    // A turned drop and a spike at the peak.
    p.lathe([[0.02, top - 1.5], [0.12, top - 1.3], [0.05, top - 1.0], [0.1, top - 0.5], [0.06, top + 0.2], [0.13, top + 0.5], [0.02, top + 1.5]], 0, 0, X + 0.06, 6, true);
  });
  p.ink(trim).box(-r, r, top - 0.06, top + 0.14, -0.16, 0.16, "d");
  return top;
}
/** A window in a small gabled box, standing out of a roof that slopes down towards +z. */
export function dormer(p: Press, x: number, y: number, z: number, w: number, h: number, back: number, roof: string, side: string, trim: string, d: Level, phase = 31) {
  p.at(x, y, z, 0, () => {
    p.ink(side, M.plank).box(-w / 2, w / 2, 0, h, -back, 0, "bdu");
    p.ink(side, M.plank).flat([[-w / 2, h], [w / 2, h], [0, h + w * 0.55]], 0);
    if (d) framed(p, 0, h * 0.22, w * 0.62, h * 0.66, 0, { trim, cols: 2, rows: 2, phase, sill: d > 1 });
    const e = 0.34, k = 1.1, H = h + w * 0.55, X = w / 2 + e, low = H - X * k;
    p.ink(roof, M.tin);
    for (const q of [-1, 1]) { const a: V3 = [q * X, low, e], b: V3 = [q * X, low, -back], c: V3 = [0, H + 0.02, -back], f: V3 = [0, H + 0.02, e]; if (q > 0) p.quad(...a, ...b, ...c, ...f); else p.quad(...b, ...a, ...f, ...c); }
    if (d) p.ink(trim).ribbon([[-X, low - 0.26], [0, H - 0.3], [X, low - 0.26]], [[-X, low + 0.06], [0, H + 0.08], [X, low + 0.06]], e + 0.03);
  });
}
/** A stone or brick chimney with a cap and two pots. */
export function chimney(p: Press, x: number, z: number, w: number, y0: number, y1: number, paint: string, stuff: Matter, d: Level, taper = 0) {
  p.ink(paint, stuff);
  if (taper) p.at(x, 0, z, 0, () => p.lathe([[w * 0.72 + taper, y0], [w * 0.72 + taper, y0 + (y1 - y0) * 0.35], [w * 0.72, y0 + (y1 - y0) * 0.5], [w * 0.72, y1]], 0, 0, 0, 4, false, PI / 4));
  else box(p, x, y0, z, w, y1 - y0, w);
  if (!d) return;
  p.ink(C.cream, M.block); box(p, x, y1 - 0.5, z, w + 0.5, 0.3, w + 0.5, ""); box(p, x, y1, z, w + 0.3, 0.24, w + 0.3, "");
  p.ink(C.clay); for (const e of [-1, 1]) p.lathe([[0.26, 0.2], [0.2, 0.9], [0.26, 1.0], [0.16, 1.02]], x + e * w * 0.24, y1, z, 7, true);
}

/* ---- posts and railings ---- */
/** A carved cedar post from Swat: a belly, a collar and a capital that opens like two wings. */
export function cedarPost(p: Press, x: number, z: number, y: number, h: number, paint: string, d: Level, yaw = 0, wing = 1.3) {
  p.at(x, y, z, yaw, () => {
    if (!d) return void p.ink(paint).box(-0.2, 0.2, 0, h, -0.2, 0.2, "ud");
    p.ink(C.rock, M.block).box(-0.38, 0.38, 0, 0.3, -0.38, 0.38, "d");
    p.ink(paint, M.plank).lathe(d > 1 ? [[0.22, 0.3], [0.31, 0.46], [0.3, 0.8], [0.19, 1.02], [0.26, 1.1], [0.26, 1.2], [0.2, 1.3], [0.16, h - 1.1], [0.24, h - 1.02], [0.24, h - 0.9]] : [[0.29, 0.3], [0.2, 1.1], [0.17, h - 0.9]], 0, 0, 0, d > 1 ? 8 : 5, d > 1);
    const o: Pt[] = [[0.2, h - 0.95], [0.34, h - 0.62], [wing * 0.62, h - 0.52], [wing * 0.8, h - 0.34], [wing, h - 0.42], [wing + 0.06, h - 0.1], [wing, h]];
    p.ink(paint);
    if (d > 1) cut(p, [...o, ...o.map(([a, b]): Pt => [-a, b]).reverse()], -0.15, 0.15);
    else p.box(-wing * 0.8, wing * 0.8, h - 0.4, h, -0.14, 0.14, "u");
  });
}
/** A cast-iron column with a ring half way and two curled brackets. */
export function ironPost(p: Press, x: number, z: number, y: number, h: number, paint: string, d: Level, yaw = 0, arm = 1.5) {
  p.at(x, y, z, yaw, () => {
    if (!d) return void p.ink(paint).box(-0.14, 0.14, 0, h, -0.14, 0.14, "ud");
    p.ink(paint, M.iron).lathe(d > 1 ? [[0.34, 0], [0.34, 0.5], [0.2, 0.7], [0.15, 0.9], [0.14, h * 0.45], [0.2, h * 0.47], [0.13, h * 0.5], [0.12, h - 0.7], [0.26, h - 0.45], [0.26, h]] : [[0.3, 0], [0.16, 0.7], [0.13, h]], 0, 0, 0, d > 1 ? 8 : 5, d > 1);
    for (const e of [-1, 1]) for (let i = 0; i < (d > 1 ? 4 : 1); i++) {
      const m = d > 1 ? 4 : 1, at = (t: number): V3 => [e * arm * (1 - cos((t * PI) / 2)), h - arm + arm * sin((t * PI) / 2), 0];
      p.rod(...at(i / m), ...at((i + 1) / m), 0.06);
    }
  });
}
/** A railing between two points on the same level. */
export function rail(p: Press, ax: number, az: number, bx: number, bz: number, y: number, h: number, paint: string, d: Level, kind: "bars" | "cross" | "jali" | "log" = "bars") {
  const l = hypot(bx - ax, bz - az);
  p.at(ax, y, az, Math.atan2(-(bz - az), bx - ax), () => {
    if (!d || kind === "jali") { p.ink(paint, kind === "jali" ? M.jali : M.slat, { phase: 30 }).box(0, l, d ? 0.1 : 0, h, -0.06, 0.06, "d"); if (d) p.ink(paint).box(-0.05, l + 0.05, h, h + 0.13, -0.12, 0.12, "d"); return; }
    p.ink(paint).box(-0.04, l + 0.04, h - 0.1, h + 0.04, -0.1, 0.1, "").box(0, l, 0.16, 0.28, -0.06, 0.06, "");
    const n = max(1, round(l / 2.4));
    for (let i = 0; i <= n; i++) { const x = (l * i) / n; p.box(x - 0.09, x + 0.09, 0, h + 0.16, -0.09, 0.09, "d"); }
    p.ink(paint, M.paint, { line: 1 });
    if (kind === "log") { p.box(0, l, h * 0.52, h * 0.52 + 0.12, -0.05, 0.05, "lr"); return; }
    if (kind === "cross") { for (let i = 0; i < n; i++) { const a = (l * i) / n, b = (l * (i + 1)) / n; p.rod(a, 0.24, 0, b, h - 0.08, 0, 0.045).rod(a, h - 0.08, 0, b, 0.24, 0, 0.045); } return; }
    const m = d > 1 ? max(2, round(l / 0.34)) : max(1, round(l / 0.9));
    for (let i = 1; i < m; i++) { const x = (l * i) / m; p.box(x - 0.035, x + 0.035, 0.28, h - 0.1, -0.035, 0.035, "udb"); if (d > 1) p.quad(x + 0.035, 0.28, -0.035, x - 0.035, 0.28, -0.035, x - 0.035, h - 0.1, -0.035, x + 0.035, h - 0.1, -0.035); }
  });
}

/* ---- windows and doors ---- */
type Pane = { trim?: string; wood?: string; cols?: number; rows?: number; phase?: number; sill?: boolean; deep?: number; shut?: string };
/** A window: frame, glass and a sill. The middle of its foot is at x, y. */
export function framed(p: Press, x: number, y: number, w: number, h: number, z: number, o: Pane = {}) {
  const { trim = C.cream, wood = C.teal, cols = 2, rows = 3, phase = 7, sill = true } = o, l = x - w / 2, r = x + w / 2, t = 0.13;
  p.ink(wood, M.glass, { phase }).quad(l, y, z + 0.03, r, y, z + 0.03, r, y + h, z + 0.03, l, y + h, z + 0.03, [0, 0, cols, 0, cols, rows, 0, rows]);
  p.ink(trim).box(l - t, l, y, y + h, z, z + 0.14, "bud").box(r, r + t, y, y + h, z, z + 0.14, "bud").box(l - t, r + t, y + h, y + h + t * 1.3, z, z + 0.2, "b");
  if (sill) p.box(l - t * 1.8, r + t * 1.8, y - 0.16, y, z, z + 0.3, "b");
  if (o.shut) { p.ink(o.shut, M.slat); for (const e of [-1, 1]) p.box(e < 0 ? l - t - w * 0.48 : r + t, e < 0 ? l - t : r + t + w * 0.48, y, y + h, z + 0.02, z + 0.1, "bud"); }
}
/** An arched window cut into nothing: a frame, glass and a hood laid on a wall. */
export function archWindow(p: Press, kind: Arch, x: number, y: number, w: number, spring: number, rise: number, z: number, wood: string, trim: string, stuff: Matter, d: Level, phase: number) {
  const h = hole(kind, x, w, y, y + spring, rise, d > 1 ? 5 : 2), top = y + spring + rise;
  p.ink(wood, M.glass, { phase });
  // The glass is cut to the arch.
  const n = h.head.length;
  for (let i = 0; i < n - 1; i++) { const [a, b] = h.head[i]!, [c, e] = h.head[i + 1]!, u = (a - x + w / 2) / w, v = (c - x + w / 2) / w; p.quad(a, y, z + 0.03, c, y, z + 0.03, c, e, z + 0.03, a, b, z + 0.03, [u * 2, 0, v * 2, 0, v * 2, ((e - y) / (top - y)) * 4, u * 2, ((b - y) / (top - y)) * 4]); }
  hood(p.ink(trim, stuff), h, 0.26, z, z + 0.14, spring, d > 1);
  p.ink(trim).box(x - w / 2 - 0.3, x + w / 2 + 0.3, y - 0.18, y, z, z + 0.32, "b");
}
/** Double doors with panels, a frame and lit glass above. */
export function doors(p: Press, x: number, y: number, w: number, h: number, z: number, paint: string, trim: string, d: Level, light = true) {
  const l = x - w / 2, r = x + w / 2, top = y + h * 0.78;
  p.ink(paint, M.plank).face(l, r, y, top, z + 0.03);
  if (light) p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).face(l, r, top, y + h, z + 0.03); else p.ink(paint, M.glass, { phase: 5 }).quad(l, top, z + 0.03, r, top, z + 0.03, r, y + h, z + 0.03, l, y + h, z + 0.03, [0, 0, 4, 0, 4, 1, 0, 1]);
  p.ink(trim).box(l - 0.18, l, y, y + h, z, z + 0.2, "bud").box(r, r + 0.18, y, y + h, z, z + 0.2, "bud").box(l - 0.18, r + 0.18, y + h, y + h + 0.24, z, z + 0.28, "b");
  if (!d) return;
  p.box(l, r, top - 0.07, top + 0.07, z, z + 0.14, "blr");
  p.ink(paint).box(x - 0.05, x + 0.05, y, top, z + 0.03, z + 0.1, "bud");
  if (d < 2) return;
  for (const e of [-1, 1]) for (const [a, b] of [[0.08, 0.42], [0.5, 0.92]] as const) p.box(x + e * w * 0.25 - w * 0.17, x + e * w * 0.25 + w * 0.17, y + (top - y) * a, y + (top - y) * b, z + 0.03, z + 0.09, "b");
  p.ink(C.brass, M.iron); for (const e of [-1, 1]) box(p, x + e * 0.2, y + (top - y) * 0.42, z + 0.12, 0.07, 0.5, 0.08);
}

/* ---- boards, lamps and cloth ---- */
/** A named board in its frame. The height follows from the width, so letters are never stretched. Returns the height. */
export function board(p: Press, out: Extras, name: BoardName, x: number, y: number, z: number, w: number, frame = C.bark, deep = 0.18) {
  const h = w / ratio(name), t = min(0.2, h * 0.08);
  p.ink(frame).box(x - w / 2 - t, x + w / 2 + t, y - h / 2 - t, y + h / 2 + t, z, z + deep, "b");
  const [X, Y, Z] = p.spot(x, y, z + deep + 0.012);
  out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w, h, cell: cellFor(name), cut: p.cuts(w + 2 * t) });
  return h;
}
/** Any other cell of the sign sheet: common shop boards and film posters. */
export function poster(p: Press, out: Extras, cell: number, x: number, y: number, z: number, w: number, h: number, frame = C.bark) {
  p.ink(frame).box(x - w / 2 - 0.12, x + w / 2 + 0.12, y - h / 2 - 0.12, y + h / 2 + 0.12, z, z + 0.12, "b");
  const [X, Y, Z] = p.spot(x, y, z + 0.135);
  out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w, h, cell, cut: p.cuts(w + 0.24) });
}
/** A lamp on a bent arm over a board. */
export function swan(p: Press, x: number, y: number, z: number, paint: string, d: Level, reach = 1.1) {
  if (d < 1) return;
  p.ink(C.ink, M.iron, { line: 1 }).rod(x, y, z, x, y + 0.5, z + reach * 0.5, 0.035).rod(x, y + 0.5, z + reach * 0.5, x, y + 0.34, z + reach, 0.035);
  p.ink(paint).lathe([[0.36, 0], [0.3, 0.1], [0.1, 0.24], [0.02, 0.3]], x, y + 0.12, z + reach, d > 1 ? 9 : 5, true);
  p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, -0.08], [0.18, -0.02], [0.2, 0.04]], x, y + 0.12, z + reach, 6, true);
}
/** Small bulbs on a slack wire. */
export function festoon(p: Press, a: V3, b: V3, sag: number, n: number, d: Level, colors: string[] = [C.glow], size = 0.13) {
  if (!d) return;
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], m = d > 1 ? min(n, 12) : 4;
  p.ink(iron, M.iron, { line: 0 });
  for (let i = 0; i < m; i++) p.rod(...at(i / m), ...at((i + 1) / m), 0.022);
  for (let i = 0; i < n; i += d > 1 ? 1 : 2) { const [x, y, z] = at((i + 0.5) / n); p.ink(colors[i % colors.length]!, M.lamp, { phase: 8, line: 1 }).lathe([[0.02, -size * 2.2], [size, -size * 1.1], [0.03, 0]], x, y, z, 4, false); }
}
/** Triangles of cloth on a string. */
export function bunting(p: Press, a: V3, b: V3, sag: number, n: number, d: Level, colors = CLOTH) {
  if (!d) return;
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) {
    const u = at(i / n), v = at((i + 1) / n), m: V3 = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.95, (u[2] + v[2]) / 2];
    p.ink(colors[i % colors.length]!, M.cloth, { line: 1 }).quad(...u, ...m, ...v, ...v).quad(...v, ...m, ...u, ...u);
  }
}
/** A cafe parasol with a scalloped edge. */
export function parasol(p: Press, x: number, z: number, y: number, r: number, h: number, a: string, b: string, d: Level) {
  const n = d > 1 ? 10 : 8, low = y + h, top = low + r * 0.42;
  p.ink(C.pale).rod(x, y, z, x, top + 0.3, z, 0.06);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * PI, q = ((i + 1) / n) * 2 * PI, A: V3 = [x + sin(t) * r, low, z + cos(t) * r], B: V3 = [x + sin(q) * r, low, z + cos(q) * r];
    p.ink(i % 2 ? a : b, M.cloth).quad(...A, ...B, x, top, z, x, top, z);
    if (!d) continue;
    p.quad(A[0], low - 0.34, A[2], B[0], low - 0.34, B[2], ...B, ...A);
    p.ink(i % 2 ? a : b, M.cloth, { hollow: 0.4 }).quad(...B, ...A, x, top - 0.06, z, x, top - 0.06, z).quad(B[0], low - 0.34, B[2], A[0], low - 0.34, A[2], ...A, ...B);
  }
}
/** Cloth stretched between four corners, lit from above and dark below. */
export function canopy(p: Press, a: V3, b: V3, c: V3, d: V3, paint: string, striped = false, sag = 0) {
  const u = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / 0.9)), n = sag ? 4 : 1;
  const at = (i: number, e: 0 | 1): V3 => { const q = e ? mix(d, c, i / n) : mix(a, b, i / n); return [q[0], q[1] - sag * 4 * (i / n) * (1 - i / n), q[2]]; };
  for (let i = 0; i < n; i++) {
    const A = at(i, 0), B = at(i + 1, 0), D = at(i, 1), E = at(i + 1, 1), v = (u * i) / n, w = (u * (i + 1)) / n;
    p.ink(paint, M.cloth, { phase: striped ? 1 : 0 }).quad(...A, ...B, ...E, ...D, [v, 0, w, 0, w, 1, v, 1]);
    p.ink(paint, M.cloth, { phase: striped ? 1 : 0, hollow: 0.34 }).quad(B[0], B[1] - 0.03, B[2], A[0], A[1] - 0.03, A[2], D[0], D[1] - 0.03, D[2], E[0], E[1] - 0.03, E[2], [w, 0, v, 0, v, 1, w, 1]);
  }
}
/** A tall flag on a pole. */
export function flag(p: Press, x: number, z: number, y: number, h: number, paint: string, d: Level, mark?: string) {
  p.ink(C.white, M.iron).lathe([[0.16, 0], [0.09, h * 0.5], [0.06, h], [0.14, h + 0.1], [0.02, h + 0.34]], x, y, z, d > 1 ? 7 : 4, true);
  const n = d > 1 ? 5 : 2, L = h * 0.26, H = h * 0.17, at = (t: number): [number, number] => [x + 0.08 + L * t, z + 0.34 * sin(t * 5.2) * t];
  for (const e of [1, -1]) for (let i = 0; i < n; i++) {
    const [a, u] = at(i / n), [b, v] = at((i + 1) / n), lift = y + h - H - 0.1, c = mark && i === 0 ? mark : paint;
    p.ink(c, M.cloth);
    if (e > 0) p.quad(a, lift, u, b, lift, v, b, lift + H, v, a, lift + H, u); else p.quad(b, lift, v, a, lift, u, a, lift + H, u, b, lift + H, v);
  }
}

/* ---- things to sit at ---- */
/** A long table with a bench on each side, along x. */
export function longTable(p: Press, out: Extras, x: number, z: number, l: number, d: Level, seed: number, paint = C.wood, full = 0.7) {
  const r = rnd(seed + 5);
  p.ink(paint, M.plank).box(x - l / 2, x + l / 2, 1.06, 1.18, z - 0.55, z + 0.55, "");
  for (const e of [-1, 1]) p.box(x - l / 2, x + l / 2, 0.56, 0.66, z + e * 1.12 - 0.22, z + e * 1.12 + 0.22, "");
  if (!d) return;
  p.ink(C.bark); const n = max(2, round(l / 3));
  for (let i = 0; i < n; i++) { const X = x - l / 2 + 0.5 + ((l - 1) * i) / (n - 1); box(p, X, 0, z, 0.12, 1.06, 0.7); for (const e of [-1, 1]) box(p, X, 0, z + e * 1.12, 0.1, 0.56, 0.3); }
  if (d < 2) return;
  const m = floor(l / 1.05);
  for (let i = 0; i < m; i++) {
    const X = x - l / 2 + (i + 0.5) * (l / m);
    p.ink(i % 2 ? C.white : C.sand); disc2(p, X, 1.18, z + (i % 3 - 1) * 0.2, 0.24, 0.05);
    p.ink([C.orange, C.crimson, C.mustard, C.leaf][i % 4]!, M.goods, { phase: i * 17, line: 1 }).lathe([[0.18, 0.05], [0.1, 0.13], [0.02, 0.15]], X, 1.18, z + (i % 3 - 1) * 0.2, 7, true);
    for (const e of [-1, 1]) if (r() < full) person(p, out, X + (r() - 0.5) * 0.2, 0.02, z + e * 1.12, e > 0 ? PI : 0, floor(r() * 900), 1);
  }
}
/** A flat round thing lying down: a plate, a drum lid, a table top. */
export const disc2 = (p: Press, x: number, y: number, z: number, r: number, t: number, n = 10) => p.lathe([[r, 0], [r, t], [0.02, t]], x, y, z, n, false);
/** A round cafe table with stools and people. */
export function cafeTable(p: Press, out: Extras, x: number, z: number, y: number, d: Level, seed: number, top = C.cream, seats = 3, full = 0.66) {
  const r = rnd(seed * 3 + 1), turn = r() * 6;
  if (!d) return;
  p.ink(top); disc2(p, x, y + 0.98, z, 0.72, 0.07, 12);
  p.ink(iron, M.iron).lathe([[0.36, 0], [0.06, 0.1], [0.05, 0.98]], x, y, z, 7, true);
  for (let i = 0; i < seats; i++) {
    const a = turn + (i / seats) * 2 * PI, X = x + sin(a) * 1.18, Z = z + cos(a) * 1.18;
    p.ink([C.red, C.teal, C.mustard, C.indigo][(abs(seed) + i) % 4]!); disc2(p, X, y + 0.58, Z, 0.3, 0.1, 8);
    if (d < 2) continue;
    p.ink(C.bark, M.paint, { line: 1 }); for (let k = 0; k < 3; k++) p.rod(X + sin(k * 2.1) * 0.24, y, Z + cos(k * 2.1) * 0.24, X + sin(k * 2.1) * 0.12, y + 0.6, Z + cos(k * 2.1) * 0.12, 0.035);
    p.ink(s("#c9803f"), M.paint, { line: 1 }).lathe([[0.05, 1.05], [0.07, 1.22]], x + sin(a) * 0.4, y, z + cos(a) * 0.4, 6, true);
    if (r() < full) person(p, out, X, y + 0.02, Z, a + PI, floor(r() * 900), 1);
  }
}
/** A rope bed with a quilt, set out for customers. */
export function ropeBed(p: Press, out: Extras, x: number, z: number, yaw: number, d: Level, seed: number, sat = 1) {
  p.at(x, 0, z, yaw, () => {
    p.ink(C.wood, M.plank);
    if (!d) return void p.box(-1.4, 1.4, 0.4, 0.62, -0.66, 0.66, "d");
    for (const u of [-1.38, 1.38]) for (const v of [-0.62, 0.62]) p.lathe(d > 1 ? [[0.08, 0], [0.06, 0.14], [0.11, 0.36], [0.07, 0.6], [0.11, 0.72], [0.03, 0.8]] : [[0.09, 0], [0.09, 0.76]], u, 0, v, d > 1 ? 6 : 4, true);
    p.box(-1.38, 1.38, 0.5, 0.62, -0.68, -0.56, "lr").box(-1.38, 1.38, 0.5, 0.62, 0.56, 0.68, "lr").box(-1.44, -1.32, 0.5, 0.62, -0.56, 0.56, "fb").box(1.32, 1.44, 0.5, 0.62, -0.56, 0.56, "fb");
    p.ink(s("#dcbf8c"), M.slat).slab(-1.32, 1.32, -0.56, 0.56, 0.59);
    p.ink(CLOTH[abs(seed) % 8]!, M.cloth, { phase: 1 }).rod(-1.08, 0.74, -0.46, -1.08, 0.74, 0.46, 0.15);
    p.ink(CLOTH[(abs(seed) + 3) % 8]!, M.cloth).box(0.1, 1.16, 0.6, 0.7, -0.52, 0.52, "d");
    if (d > 1) for (let i = 0; i < sat; i++) person(p, out, -0.3 + i * 0.9, 0.02, 0.3, i ? 0.25 : -0.2, seed * 7 + i, 1, i ? "kameez" : "elder");
  });
}

/* ---- food ---- */
export type StallKind = "karahi" | "kebab" | "jalebi" | "gol" | "biryani" | "fish" | "kulfi" | "paan" | "chai" | "juice" | "fruit" | "tandoor";
const HEAT: Partial<Record<StallKind, number>> = { karahi: 2, kebab: 2, tandoor: 2, jalebi: 0, kulfi: 4, paan: 3, gol: 1 };
/** Flames under a pan, drawn as flat tongues. */
export function fire(p: Press, x: number, y: number, z: number, w: number, h: number, n = 5) {
  for (const [paint, k] of [[C.orange, 1], [C.glow, 0.6]] as const) {
    p.ink(paint, M.lamp, { phase: 8, line: 1 });
    for (let i = 0; i < n; i++) { const X = x - w / 2 + ((i + 0.5) * w) / n, q = (w / n) * 0.55 * (k + 0.2), H = h * k * (0.7 + 0.45 * abs(sin(i * 2.7 + x))); for (const e of [0, PI]) p.at(X, y, z, e + 0.2 * (i % 3 - 1), () => p.flat([[-q, 0], [q, 0], [q * 0.7, H * 0.4], [0.1 * q, H], [-q * 0.6, H * 0.45]], 0.02 + k * 0.03)); }
  }
}
/** A heap of something good, on a tray or in a pot. */
export const heap = (p: Press, x: number, y: number, z: number, r: number, h: number, paint: string, phase = 0) => p.ink(paint, M.goods, { phase, line: 1 }).lathe([[r, 0], [r * 0.82, h * 0.45], [r * 0.4, h * 0.88], [0.02, h]], x, y, z, 9, true);
const wok = (p: Press, x: number, y: number, z: number, r: number, paint = C.ink) => p.ink(paint, M.iron).lathe([[r * 0.35, 0], [r * 0.8, r * 0.16], [r, r * 0.42], [r * 1.05, r * 0.42], [r * 0.9, r * 0.3], [0.02, r * 0.26]], x, y, z, 12, true);
/** The big copper pot of every wedding. */
export const degh = (p: Press, x: number, y: number, z: number, r: number, paint = C.brass, fill?: string) => {
  p.ink(paint).lathe([[r * 0.7, 0], [r, r * 0.35], [r, r * 0.8], [r * 0.72, r * 1.15], [r * 0.8, r * 1.28], [r * 0.7, r * 1.28]], x, y, z, 12, true);
  if (fill) heap(p, x, y + r * 1.16, z, r * 0.7, r * 0.42, fill, 60); else p.ink(paint).lathe([[r * 0.76, r * 1.28], [r * 0.5, r * 1.44], [r * 0.08, r * 1.5], [r * 0.1, r * 1.62], [0.02, r * 1.66]], x, y, z, 12, true);
};
/** An open food stall, 4.4 wide. Its counter faces +z and the cook stands behind it. */
export function stall(p: Press, out: Extras, x: number, z: number, yaw: number, kind: StallKind, name: BoardName, seed: number, d: Level) {
  const r = rnd(seed * 11 + 3), paints = [C.teal, C.crimson, C.indigo, C.green, C.mustard, C.plum], base = paints[seed % 6]!, cloth = CLOTH[(seed * 3) % 8]!;
  p.at(x, 0, z, yaw, () => {
    p.shine(0, 0, 1.6, 7.5, 0.95, HEAT[kind] ?? (seed % 3 === 0 ? 1 : 0));
    const W2 = 2.2, B = -1.3, H = 3.5;
    if (!d) { p.ink(base).box(-W2, W2, 0, 1.2, B + 0.8, 0.7, "d"); p.ink(cloth, M.cloth).box(-W2 - 0.2, W2 + 0.2, H - 0.2, H + 0.3, B, 1.4, ""); return; }
    // Counter: painted boards or tiles, with a clean top.
    if (kind === "fish" || kind === "jalebi") p.ink(C.white, M.block).box(-W2, W2, 0, 1.12, -0.5, 0.62, "d"); else p.ink(base, M.plank).box(-W2, W2, 0, 1.12, -0.5, 0.62, "d");
    p.ink(kind === "fish" ? C.steel : C.cream).box(-W2 - 0.08, W2 + 0.08, 1.12, 1.24, -0.58, 0.72, "");
    if (d > 1) { p.ink(paints[(seed + 2) % 6]!); for (let i = 0; i < 5; i++) p.flat([[-1.76 + i * 0.88 - 0.3, 0.6], [-1.76 + i * 0.88, 0.28], [-1.76 + i * 0.88 + 0.3, 0.6], [-1.76 + i * 0.88, 0.92]], 0.64); }
    // Four posts, a striped roof and the name board.
    p.ink(C.bark); for (const e of [-1, 1]) { p.rod(e * W2, 0, B, e * W2, H + 0.5, B, 0.07); p.rod(e * W2, 1.2, 0.6, e * W2, H - 0.1, 0.6, 0.06); }
    const tilt = seed % 2;
    if (tilt) { canopy(p, [-W2 - 0.3, H - 0.35, 1.7], [W2 + 0.3, H - 0.35, 1.7], [W2 + 0.3, H + 0.62, B - 0.2], [-W2 - 0.3, H + 0.62, B - 0.2], cloth, seed % 4 === 1); }
    else { canopy(p, [-W2 - 0.3, H - 0.3, 1.5], [W2 + 0.3, H - 0.3, 1.5], [W2 + 0.3, H + 0.72, 0], [-W2 - 0.3, H + 0.72, 0], cloth, seed % 4 === 0); canopy(p, [W2 + 0.3, H + 0.1, B - 0.3], [-W2 - 0.3, H + 0.1, B - 0.3], [-W2 - 0.3, H + 0.72, 0], [W2 + 0.3, H + 0.72, 0], cloth, seed % 4 === 0); }
    if (d > 1) { p.ink(cloth, M.cloth, { line: 1 }); const zz = tilt ? 1.71 : 1.51, yy = H - (tilt ? 0.35 : 0.3); for (let i = 0; i < 10; i++) { const a = -W2 - 0.3 + i * 0.5; p.flat([[a, yy], [a + 0.05, yy - 0.3], [a + 0.25, yy - 0.42], [a + 0.45, yy - 0.3], [a + 0.5, yy]], zz); } }
    board(p, out, name, 0, H + (tilt ? 0.52 : 0.62), tilt ? 0.62 : 0.72, 4.1, C.bark, 0.12);
    if (d > 1) festoon(p, [-W2 - 0.2, H - 0.62, 1.42], [W2 + 0.2, H - 0.62, 1.42], 0.16, 9, d);
    else p.ink(C.glow, M.lamp, { phase: 9 }).box(-1.6, 1.6, H - 0.8, H - 0.7, 1.3, 1.4, "");
    if (d > 1) {
      // Shelf at the back with jars and bottles.
      p.ink(C.wood, M.plank).box(-W2, W2, 2.1, 2.18, B, B + 0.34, "");
      for (let i = 0; i < 9; i++) p.ink([C.red, C.mustard, C.teal, C.cream, C.orange, C.leaf][floor(r() * 6)]!, i % 2 ? M.goods : M.paint, { phase: i * 9, line: 1 }).lathe(i % 3 ? [[0.14, 0], [0.16, 0.3], [0.1, 0.38], [0.02, 0.4]] : [[0.08, 0], [0.09, 0.3], [0.04, 0.42], [0.04, 0.52]], -1.9 + i * 0.47, 2.18, B + 0.17, 7, true);
    }
    const y = 1.24;
    if (kind === "karahi") { for (const [X, q] of [[-1.35, 0.55], [0, 0.72], [1.4, 0.5]] as const) { wok(p, X, y + 0.22, 0.1, q); if (d > 1) { fire(p, X, y, 0.1 + q * 0.5, q * 1.3, 0.42, 4); heap(p, X, y + 0.22 + q * 0.27, 0.1, q * 0.72, 0.16, X ? C.crimson : C.orange, 20); } } }
    else if (kind === "kebab") { p.ink(C.ink, M.iron).lathe([[1.0, 0.1], [1.02, 0.2], [0.6, 0.12], [0.02, 0.08]], -0.7, y, 0.06, 14, true); if (d > 1) { p.ink(s("#8a3f26"), M.goods, { phase: 9, line: 1 }); for (let i = 0; i < 7; i++) disc2(p, -0.7 + cos(i * 0.9) * (i ? 0.62 : 0), y + 0.14, 0.06 + sin(i * 0.9) * (i ? 0.44 : 0), 0.22, 0.07, 9); fire(p, -0.7, y - 0.02, 0.66, 1.2, 0.3, 5); } heap(p, 1.1, y, 0.1, 0.5, 0.66, C.rust, 33); }
    else if (kind === "jalebi") { p.ink(C.ink, M.iron).lathe([[0.95, 0.08], [1.0, 0.3], [0.9, 0.24], [0.02, 0.22]], -0.9, y, 0.06, 14, true); p.ink(C.mustard).lathe([[0.88, 0.25], [0.02, 0.255]], -0.9, y, 0.06, 14, false); if (d > 1) { p.ink(C.orange, M.paint, { line: 1 }); for (let k = 0; k < 4; k++) { const X = -0.9 + 0.42 * cos(k * 1.6), Z = 0.06 + 0.42 * sin(k * 1.6); for (let i = 0; i < 7; i++) { const a = i * 0.9, b = a + 0.9, q = 0.08 + i * 0.022; p.rod(X + cos(a) * q, y + 0.29, Z + sin(a) * q, X + cos(b) * (q + 0.02), y + 0.29, Z + sin(b) * (q + 0.02), 0.032); } } } heap(p, 1.1, y, 0.05, 0.6, 0.72, C.orange, 70); }
    else if (kind === "gol") { p.ink(C.teal, M.glass, { phase: 101 }).box(-1.7, 0.4, y, y + 0.9, -0.3, 0.5, "du"); heap(p, -0.65, y + 0.02, 0.1, 0.72, 0.98, C.hay, 44); for (const X of [0.95, 1.65]) p.ink(X < 1 ? C.clay : C.brass).lathe([[0.16, 0], [0.36, 0.22], [0.34, 0.5], [0.2, 0.66], [0.26, 0.74], [0.2, 0.74]], X, y, 0.08, 10, true); }
    else if (kind === "biryani") { degh(p, -1.05, y, 0, 0.78, C.brass, C.hay); degh(p, 0.95, y, 0, 0.7, C.steel); }
    else if (kind === "fish") { for (let i = 0; i < 5; i++) { const X = -1.7 + i * 0.6; p.ink(i % 2 ? C.steel : s("#7fa8a8")); p.at(X, y + 0.05, 0.1, 0.24, () => p.lathe([[0.02, -0.5], [0.13, -0.2], [0.14, 0.1], [0.05, 0.36], [0.16, 0.5], [0.02, 0.5]], 0, 0.1, 0, 5, true)); } wok(p, 1.45, y + 0.2, 0.05, 0.6); if (d > 1) fire(p, 1.45, y, 0.36, 0.8, 0.4, 4); }
    else if (kind === "kulfi") { p.ink(C.rose).lathe([[0.7, 0], [0.76, 0.1], [0.76, 0.6], [0.7, 0.66], [0.02, 0.68]], -1.0, y, 0.02, 12, true); for (let i = 0; i < (d > 1 ? 7 : 3); i++) p.ink([C.cream, C.rose, s("#b7c983")][i % 3]!).lathe([[0.12, 0], [0.16, 0.3], [0.05, 0.4], [0.02, 0.41]], 0.2 + (i % 4) * 0.46, y, i < 4 ? 0.3 : -0.1, 8, true); }
    else if (kind === "paan") { for (let i = 0; i < 6; i++) p.ink([C.red, C.brass, C.cream, C.leaf, C.crimson, C.steel][i]!).lathe([[0.16, 0], [0.2, 0.1], [0.18, 0.26], [0.02, 0.24]], -1.7 + i * 0.5, y, 0.1, 8, true); p.ink(C.leaf, M.leaf).box(1.2, 2.0, y, y + 0.34, -0.3, 0.4, "d"); if (d > 1) for (let i = 0; i < 8; i++) p.ink([C.green, C.orange, C.red][i % 3]!, M.paint, { line: 1 }).lathe([[0.09, 0], [0.1, 0.36], [0.04, 0.5], [0.04, 0.6]], -1.8 + i * 0.5, 2.18, B + 0.2, 7, true); }
    else if (kind === "chai") { p.ink(C.brass, M.iron).lathe([[0.3, 0], [0.42, 0.14], [0.44, 0.86], [0.26, 1.1], [0.12, 1.2], [0.12, 1.36], [0.02, 1.44]], -1.35, y, 0, 11, true); for (const X of [-0.4, 0.35]) p.ink(X < 0 ? C.brass : C.indigo).lathe([[0.2, 0], [0.32, 0.16], [0.28, 0.4], [0.1, 0.52], [0.12, 0.58], [0.02, 0.66]], X, y, 0.05, 10, true).rod(X + 0.24, y + 0.18, 0.05, X + 0.5, y + 0.44, 0.05, 0.045); if (d > 1) for (let i = 0; i < 8; i++) p.ink(s("#c9803f"), M.paint, { line: 1 }).lathe([[0.05, 0], [0.075, 0.2]], 0.95 + (i % 4) * 0.28, y, i < 4 ? 0.42 : 0.08, 6, true); }
    else if (kind === "tandoor") { p.ink(C.clay, M.plaster, { phase: 120 }).lathe([[0.8, 0], [0.86, 0.3], [0.66, 0.62], [0.52, 0.66], [0.5, 0.5], [0.02, 0.42]], -0.9, y, 0, 12, true); p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[0.48, 0.5], [0.02, 0.52]], -0.9, y, 0, 12, false); if (d > 1) { p.ink(C.hay, M.goods, { phase: 90, line: 1 }); for (let i = 0; i < 6; i++) disc2(p, 0.7 + (i % 3) * 0.55, y + floor(i / 3) * 0.08, 0.1, 0.34, 0.07, 9); } }
    else { const list = kind === "juice" ? [C.orange, C.leaf, C.red, C.hay, C.orange] : [C.red, C.hay, C.leaf, C.orange, C.crimson]; for (let i = 0; i < 5; i++) { p.ink(C.wood, M.plank).box(-2.05 + i * 0.83, -1.3 + i * 0.83, y, y + 0.22, -0.4, 0.5, "d"); heap(p, -1.68 + i * 0.83, y + 0.18, 0.05, 0.38, 0.42, list[i]!, i * 13); } }
    if (d < 2) return;
    person(p, out, (r() - 0.5) * 1.8, 0, -0.98, 0.1, seed * 5 + 1, 7, seed % 3 ? "kameez" : "sadri");
    const guests = 1 + floor(r() * 2.6);
    for (let i = 0; i < guests; i++) person(p, out, -1.4 + i * 1.25 + r() * 0.3, 0, 1.75 + r() * 0.5, PI + (r() - 0.5) * 0.5, seed * 9 + i * 5, r() < 0.4 ? 2 : r() < 0.5 ? 0 : 3);
  });
}

/* ---- odds and ends ---- */
/** A round clock face with hands, on the wall at z. */
export function clockFace(p: Press, x: number, y: number, z: number, r: number, hour: number, d: Level, rim = C.bark) {
  p.ink(rim).plate(circle(x, y, r * 1.14, d > 1 ? 22 : 10), z, z + 0.3);
  p.ink(s("#f7e3b4"), M.paint, { glow: 0.5 }).plate(circle(x, y, r, d > 1 ? 22 : 10), z + 0.2, z + 0.34);
  if (!d) return;
  p.ink(C.ink, M.iron);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, c = cos(a), q = sin(a), t = i % 3 ? 0.035 : 0.065, n = i % 3 ? 0.82 : 0.74; p.quad(x + c * r * n + q * r * t, y + q * r * n - c * r * t, z + 0.36, x + c * r * 0.94 + q * r * t, y + q * r * 0.94 - c * r * t, z + 0.36, x + c * r * 0.94 - q * r * t, y + q * r * 0.94 + c * r * t, z + 0.36, x + c * r * n - q * r * t, y + q * r * n + c * r * t, z + 0.36); }
  for (const [turn, long, thick] of [[hour / 12, 0.55, 0.07], [hour % 1, 0.8, 0.045]] as const) { const a = PI / 2 - turn * 2 * PI, c = cos(a), q = sin(a); p.quad(x + q * r * thick, y - c * r * thick, z + 0.39, x + c * r * long, y + q * r * long, z + 0.39, x - q * r * thick, y + c * r * thick, z + 0.39, x - c * r * 0.14, y - q * r * 0.14, z + 0.39); }
}
/** Split logs stacked under an eave, ends to the front. */
export function woodpile(p: Press, x0: number, x1: number, y: number, z: number, h: number, d: Level, seed = 1) {
  if (d < 2) return void p.ink(C.wood, M.goods, { phase: 20 }).box(x0, x1, y, y + h, z - 0.7, z, "bd");
  const r = rnd(seed + 3), q = 0.21, n = floor((x1 - x0) / (q * 2)), m = floor(h / (q * 1.8));
  p.ink(C.bark, M.paint, { hollow: 0.6 }).face(x0, x1, y, y + h * 0.96, z - 0.3);
  for (let j = 0; j < m; j++) for (let i = 0; i < n - (j & 1); i++) { const X = x0 + q + i * q * 2 + (j & 1 ? q : 0), k = q * (0.86 + 0.16 * r()); p.ink(r() < 0.4 ? C.pale : r() < 0.6 ? C.wood : s("#d8a868"), M.plank, { phase: floor(r() * 200), line: 1 }).plate(circle(X, y + q + j * q * 1.8, k, 6, r()), z - 0.5, z + 0.14 * r()); }
}
/** A box of clipped hedge or a bed of flowers in a stone edge. */
export function bed(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, h: number, paint: string, d: Level, edge = C.stone) {
  p.ink(edge, M.block).box(x0, x1, y, y + 0.45, z0, z1, "d");
  p.ink(paint, M.leaf).box(x0 + 0.24, x1 - 0.24, y + 0.4, y + 0.4 + h, z0 + 0.24, z1 - 0.24, "d");
  if (d > 1 && h < 0.8) { const n = round((x1 - x0) * (z1 - z0) * 0.7); for (let i = 0; i < min(40, n); i++) { const u = (i * 0.618) % 1, v = (i * 0.381 + 0.2) % 1; p.ink(CLOTH[(i * 3) % 8]!, M.paint, { line: 1 }).lathe([[0.02, -0.1], [0.17, 0.06], [0.02, 0.14]], x0 + 0.4 + (x1 - x0 - 0.8) * u, y + 0.46 + h, z0 + 0.4 + (z1 - z0 - 0.8) * v, 5, false); } }
}
/** Lamp on a tall post for forecourts and platforms. */
export function postLamp(p: Press, x: number, z: number, y: number, h: number, paint: string, d: Level, arms = 1, hue = 1) {
  p.shine(x, y, z, 11, 0.95, hue);
  if (!d) return void p.ink(paint).box(x - 0.09, x + 0.09, y, y + h, z - 0.09, z + 0.09, "ud");
  p.ink(paint, M.iron).lathe([[0.3, 0], [0.3, 0.3], [0.13, 0.6], [0.09, h - 0.3], [0.12, h]], x, y, z, d > 1 ? 7 : 4, true);
  for (let i = 0; i < arms; i++) {
    const a = arms > 1 ? (i / arms) * 2 * PI + PI / 2 : 0, X = x + (arms > 1 ? sin(a) * 0.95 : 0), Z = z + (arms > 1 ? cos(a) * 0.95 : 0), Y = y + h;
    if (arms > 1) p.ink(paint, M.iron).rod(x, Y - 0.2, z, X, Y + 0.15, Z, 0.05);
    p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, X, Y + 0.42, Z, 0.32, 0.36, d > 1 ? 9 : 5);
    p.ink(paint, M.iron).lathe([[0.36, 0.62], [0.12, 0.86], [0.02, 1.1]], X, Y, Z, d > 1 ? 8 : 4, true);
  }
}
export { M, PI, abs, ball, ceil, cos, cut, cyl, disc, floor, hole, hood, hypot, iron, lantern, lime, max, min, reveal, rnd, round, seen, sin, tube, wall };
export type { Arch, BoardName, Extras, Look, Matter, Press, Pt, V3 };
