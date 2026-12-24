import { C, M, PI, cos, hole, hood, max, min, reveal, round, seen, sin, wall, type Arch, type Level, type Matter, type Press, type Pt, type V3 } from "../places/kit";

/** Shapes and paints that belong to Genesis Palace alone: the bow roof, the lotus petal and the arcade. */
export const IVORY = seen("#f5e7ca"), MARBLE = seen("#fff6e0"), WARM = seen("#e9d0a2"), RED = seen("#bb5b3f"), BRICK = seen("#9a4531"), GOLD = seen("#eeb23e"), HONEY = seen("#ffd27a"), ROOF = seen("#1f7a7c"), ROOF_DARK = seen("#155a61"), INDIGO = seen("#2b3f78"), BLUSH = seen("#e08a5a"), DARK = seen("#33303c");
/** Height of the palace floor above the court and the garden. */
export const UP = 4.2;
/** Glass that is always lit after dark. */
export const LAMPLIT = [31, 66, 101, 136, 171, 206, 241];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---- the bow roof ---- */
export type BowLook = { over?: number; droop?: number; paint?: string; trim?: string; finials?: number; glow?: number };
/**
 * The bow roof of Bengal, as on the Naulakha pavilion in Lahore Fort: its eaves bend down to the corners like a drawn bow.
 * It covers walls 2hw wide and 2hd deep that end at y, with the ridge along x. Returns the height of the ridge.
 */
export function bow(p: Press, hw: number, hd: number, y: number, rise: number, d: Level, o: BowLook = {}) {
  const { over = 1.3, droop = rise * 0.24, paint = ROOF, trim = IVORY, finials = 3, glow = 0 } = o, W = hw + over, D = hd + over, R = max(0.02, hw - hd * 0.62), n = [4, 6, 10][d]!, m = [2, 3, 4][d]!;
  const lift = (u: number, v: number) => y + rise * (1 - (1 - v) ** 1.75) - droop * u * u * (1 - 0.72 * v) - 0.1;
  for (const [yaw, a, r, b, q] of [[0, W, R, D, 0], [PI, W, R, D, 0], [PI / 2, D, 0, W, R], [-PI / 2, D, 0, W, R]] as const) p.at(0, 0, 0, yaw, () => {
    const at = (u: number, v: number): V3 => [u * mix(a, r, v), lift(u, v), mix(b, q, v)], ribs = round(a * 1.1);
    p.ink(paint, M.ring, { phase: 1, glow });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, v0 = j / m, v1 = (j + 1) / m, k0 = ((u0 + 1) / 2) * ribs, k1 = ((u1 + 1) / 2) * ribs; p.quad(...at(u0, v0), ...at(u1, v0), ...at(u1, v1), ...at(u0, v1), [k0, 0, k1, 0, k1, 1, k0, 1]); }
    if (!d) return;
    // A pale edge along the bow, and the shaded board under it.
    for (let i = 0; i < n; i++) { const A = at(-1 + (2 * i) / n, 0), B = at(-1 + (2 * (i + 1)) / n, 0), t = 0.34; p.ink(trim, M.paint, { glow }).quad(A[0], A[1] - t, A[2] + 0.04, B[0], B[1] - t, B[2] + 0.04, B[0], B[1] + 0.05, B[2] + 0.04, A[0], A[1] + 0.05, A[2] + 0.04); p.ink(trim, M.paint, { hollow: 0.16, glow }).quad(A[0] * ((a - over) / a), y - 0.1, b - over, B[0] * ((a - over) / a), y - 0.1, b - over, B[0], B[1] - t, B[2], A[0], A[1] - t, A[2]); }
  });
  const top = y + rise - 0.1, s = min(1.4, 0.5 + hw * 0.07);
  p.ink(GOLD, M.paint, { glow: 0.25 });
  if (d) p.box(-R, R, top - 0.12, top + 0.16, -0.16, 0.16, "d");
  for (let i = 0; i < finials; i++) spire(p, finials > 1 ? mix(-R, R, i / (finials - 1)) : 0, top, 0, s * (finials > 1 && i !== (finials - 1) / 2 ? 0.8 : 1.15), d);
  return top;
}
/** A gilded finial of three beads and a point. s is about a third of its height. */
export function spire(p: Press, x: number, y: number, z: number, s: number, d: Level) {
  p.ink(GOLD, M.paint, { glow: 0.3 }).lathe(d > 1 ? [[s * 0.24, 0], [s * 0.1, s * 0.16], [s * 0.4, s * 0.46], [s * 0.4, s * 0.72], [s * 0.1, s * 1], [s * 0.25, s * 1.26], [s * 0.08, s * 1.52], [s * 0.14, s * 1.74], [0.01, s * 3]] : d ? [[s * 0.24, 0], [s * 0.4, s * 0.58], [s * 0.1, s * 1.05], [s * 0.2, s * 1.3], [0.01, s * 3]] : [[s * 0.3, 0], [s * 0.38, s * 0.6], [0.01, s * 3]], x, y, z, d > 1 ? 9 : d ? 6 : 4, true);
}

/* ---- the petal ---- */
export type PetalLook = { out: string; into: string; edge: string; /** How far the edges bend back towards the middle. */ cup?: number; /** Light after dark at the root and at the tip. */ glow?: [number, number]; ribs?: boolean };
/**
 * One petal of the lotus, standing out along +z. `path` holds four points of a curve as [distance from the middle, height]
 * and w is half its greatest width. It has an outside and an inside.
 */
export function petal(p: Press, path: readonly [Pt, Pt, Pt, Pt], w: number, d: Level, o: PetalLook) {
  const { cup = 0.42, glow = [0.6, 0.3] } = o, n = [3, 4, 7][d]!, [A, B, K, E] = path;
  const line = (t: number): Pt => { const q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, e = t * t * t; return [a * A[0] + b * B[0] + c * K[0] + e * E[0], a * A[1] + b * B[1] + c * K[1] + e * E[1]]; };
  const wide = (t: number) => w * (t < 0.48 ? 0.46 + 0.54 * sin((t / 0.48) * (PI / 2)) : max(0, cos(((t - 0.48) / 0.52) * (PI / 2))) ** 0.78);
  const cuts = d > 1 ? [-1, -0.82, 0, 0.82, 1] : [-1, 0, 1];
  const at = (s: number, t: number, lift = 0): V3 => { const [r, y] = line(t), k = wide(t); return [s * k, y, r - cup * k * s * s + lift]; };
  // Rows stand closer together near the tip, where the petal turns.
  const row = (i: number) => (i / n) ** 0.9;
  for (let i = 0; i < n; i++) {
    const a = row(i), b = row(i + 1), g = mix(glow[0], glow[1], (i + 0.5) / n);
    for (let j = 0; j + 1 < cuts.length; j++) {
      const s = cuts[j]!, q = cuts[j + 1]!, rim = d > 1 && (j === 0 || j === cuts.length - 2);
      p.ink(rim ? o.edge : o.out, M.paint, { glow: g }).quad(...at(s, a), ...at(q, a), ...at(q, b), ...at(s, b));
      p.ink(rim ? o.edge : o.into, M.paint, { glow: min(1, g * 1.5) }).quad(...at(q, a), ...at(s, a), ...at(s, b), ...at(q, b));
    }
    // A raised rib down the middle.
    if (d > 1 && o.ribs !== false) { const [r0, y0] = line(a), [r1, y1] = line(b); p.ink(o.edge, M.paint, { glow: g, line: 1 }).quad(-0.14, y0, r0 + 0.03, 0.14, y0, r0 + 0.03, 0.1, y1, r1 + 0.03, -0.1, y1, r1 + 0.03); }
  }
}

/* ---- the arcade ---- */
export type ArcadeLook = {
  stone?: string; stuff?: Matter; trim?: string; kind?: Arch;
  /** Width of an opening as a part of the bay. */ open?: number; /** Height of the foot of the openings. */ foot?: number; /** Room above the arches. */ head?: number;
  /** How deep the room behind lies. 0 puts glass in the openings. */ deep?: number; back?: string;
  /** Band of inlay above the arches. */ inlay?: string | null; columns?: boolean; eave?: number; rail?: boolean; glow?: number; seed?: number;
};
/**
 * One side of a storey, from -W to W and up to h, with n arches. It faces +z at z. Far away it is a pale wall with dark
 * openings that light up at night. Close by it is a colonnade with a room behind it.
 */
export function arcade(p: Press, W: number, h: number, z: number, n: number, d: Level, o: ArcadeLook = {}) {
  const { stone = IVORY, stuff = M.block, trim = MARBLE, kind = "cusp", open = 0.68, foot = 0, head = 1.9, deep = 0, back = WARM, inlay = INDIGO, columns = true, eave = 1.5, rail: rails = true, glow = 0.16, seed = 0 } = o;
  const pitch = (2 * W) / max(1, n), w = pitch * open, rise = kind === "flat" ? 0 : min(w * 0.62, (h - head - foot) * 0.42), top = h - head, X = (i: number) => -W + (i + 0.5) * pitch, lit = (i: number) => LAMPLIT[(i * 3 + seed) % 7]!;
  if (!d) {
    p.ink(stone, stuff, { glow }).face(-W, W, 0, h - 0.8, z); p.ink(stone, M.paint, { hollow: 0.3, glow: glow * 0.6 }).face(-W, W, h - 0.8, h, z);
    for (let i = 0; i < n; i++) { const x = X(i), q = w / 2; p.ink(DARK, M.glass, { phase: lit(i), line: 1 }).flat([[x - q, foot + 0.1], [x + q, foot + 0.1], [x + q, top - rise], [x, top], [x - q, top - rise]], z + 0.03); }
  } else {
    const holes = Array.from({ length: n }, (_, i) => hole(d > 1 ? kind : "point", X(i), w, foot, top - rise, rise, d > 1 ? (kind === "cusp" ? undefined : 5) : 2));
    p.ink(stone, stuff, { glow }); wall(p, -W, W, 0, h, holes, z);
    p.ink(stone, M.paint, { hollow: 0.1, glow }); for (const g of holes) reveal(p, g, z - (deep ? 0.7 : 0.9), z, foot > 0);
    if (!deep) for (let i = 0; i < n; i++) { const x = X(i), q = w / 2, m = max(2, round(w / 1.1)), r = max(2, round((top - foot) / 1.3)); p.ink(DARK, M.glass, { phase: lit(i) }).quad(x - q, foot, z - 0.8, x + q, foot, z - 0.8, x + q, top, z - 0.8, x - q, top, z - 0.8, [0, 0, m, 0, m, r, 0, r]); }
    if (d > 1) for (const g of holes) hood(p.ink(trim), g, 0.22, z, z + 0.14, 0, false);
    // Inlay between two thin ledges, over the arches.
    if (inlay) { p.ink(inlay, M.paint, { glow: glow * 0.5 }).face(-W, W, h - 1.36, h - 0.84, z + 0.03); if (d > 1) { p.ink(GOLD, M.paint, { line: 1, glow: 0.1 }); const m = round(W / 0.72); for (let i = 0; i < m; i++) { const x = -W + ((i + 0.5) * 2 * W) / m; p.quad(x - 0.34, h - 1.1, z + 0.05, x, h - 1.3, z + 0.05, x + 0.34, h - 1.1, z + 0.05, x, h - 0.9, z + 0.05); } } p.ink(trim).box(-W, W, h - 1.5, h - 1.36, z, z + 0.16, "bdlr"); }
    if (columns && d > 1) for (let i = 0; i <= n; i++) { const x = -W + i * pitch; if (i && i < n) column(p, x, 0, z + 0.32, top - rise * 0.35, 0.3, d, trim); }
  }
  if (eave) {
    // A sloping stone eave on brackets: it throws the long shadow that every arcade here lives from.
    const e = eave, t = d ? 0.16 : 0;
    p.ink(trim, M.paint, { glow: glow * 0.7 }); slope(p, -W - e * 0.0, W + e * 0.0, h - 0.42, z + e, h + 0.18, z);
    if (d) { p.box(-W, W, h - 0.42 - t, h - 0.4, z + e - 0.12, z + e + 0.03, "bu"); p.ink(stone, M.paint, { hollow: 0.2, glow: glow * 1.4 }); p.quad(-W, h - 0.1, z, W, h - 0.1, z, W, h - 0.56, z + e, -W, h - 0.56, z + e); }
    if (d > 1) { p.ink(trim); const m = max(1, round((2 * W) / 1.7)); for (let i = 0; i <= m; i++) { const x = -W + (2 * W * i) / m; p.quad(x - 0.13, h - 1.3, z + 0.12, x + 0.13, h - 1.3, z + 0.12, x + 0.13, h - 0.5, z + e * 0.8, x - 0.13, h - 0.5, z + e * 0.8); for (const q of [-1, 1]) q > 0 ? p.quad(x + 0.13, h - 1.3, z + 0.12, x + 0.13, h - 1.3, z, x + 0.13, h - 0.3, z, x + 0.13, h - 0.5, z + e * 0.8) : p.quad(x - 0.13, h - 1.3, z, x - 0.13, h - 1.3, z + 0.12, x - 0.13, h - 0.5, z + e * 0.8, x - 0.13, h - 0.3, z); } }
  }
  if (rails) parapet(p, -W, W, h, z - 0.2, d, trim, glow);
}
/** A long sloping strip, low at z1 and high at z0, cut to follow the bent world. */
export function slope(p: Press, x0: number, x1: number, y1: number, z1: number, y0: number, z0: number) { const n = max(1, Math.ceil((x1 - x0) / 17)); for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n); p.quad(a, y1, z1, b, y1, z1, b, y0, z0, a, y0, z0); } }
/** A low pierced wall along the edge of a roof terrace, facing +z. */
export function parapet(p: Press, x0: number, x1: number, y: number, z: number, d: Level, paint = MARBLE, glow = 0.1) {
  const h = 1.25;
  if (!d) return void p.ink(paint, M.paint, { glow }).face(x0, x1, y, y + h, z);
  p.ink(paint, M.jali, { phase: 40, line: 1, glow }).box(x0, x1, y + 0.18, y + h - 0.14, z - 0.06, z + 0.06, "lrud"); p.ink(paint, M.paint, { glow }).box(x0, x1, y, y + 0.18, z - 0.16, z + 0.16, "lrd").box(x0, x1, y + h - 0.14, y + h, z - 0.2, z + 0.2, "lr");
  const n = max(1, round((x1 - x0) / (d > 1 ? 3.4 : 6.8)));
  for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); p.box(x - 0.24, x + 0.24, y, y + h + 0.1, z - 0.24, z + 0.24, "d"); if (d > 1) p.lathe([[0.2, 0], [0.07, 0.1], [0.22, 0.36], [0.02, 0.74]], x, y + h + 0.1, z, 6, true); }
}
/** A slender column that grows out of a lotus and opens into one. */
export function column(p: Press, x: number, y: number, z: number, h: number, r: number, d: Level, paint = MARBLE) {
  p.ink(paint).lathe(d > 1 ? [[r * 1.9, 0], [r * 1.9, r * 0.7], [r * 1.1, r * 0.9], [r * 1.5, r * 1.7], [r * 0.9, r * 2.7], [r * 0.82, h - r * 3.4], [r * 1.25, h - r * 3], [r * 0.95, h - r * 2.5], [r * 1.9, h - r * 0.5], [r * 1.9, h]] : [[r * 1.7, 0], [r * 0.95, r * 2], [r * 0.85, h - r * 2.4], [r * 1.9, h]], x, y, z, d > 1 ? 8 : 4, d > 1);
}
