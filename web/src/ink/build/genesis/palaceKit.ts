import { M, PI, cos, hole, hood, max, min, reveal, round, seen, sin, wall, type Arch, type Level, type Matter, type Press, type Pt, type V3 } from "../places/kit";

/** Shapes and paints that belong to Genesis Palace alone: the bow roof, the lotus petal, the colonnade and the window wall. */
export const IVORY = seen("#f5e7ca"), MARBLE = seen("#fff6e0"), WARM = seen("#e9d0a2"), RED = seen("#bb5b3f"), BRICK = seen("#9a4531"), GOLD = seen("#eeb23e"), HONEY = seen("#ffd27a"), ROOF = seen("#1f7a7c"), ROOF_DARK = seen("#155a61"), INDIGO = seen("#2b3f78"), ROSE = seen("#b8383f"), BLUSH = seen("#e2795f"), SHELL = seen("#f4b88f"), DARK = seen("#33303c");
/** Height of the palace floor above the court and the garden. */
export const UP = 4.2;
/** Glass that is always lit after dark. */
export const LAMPLIT = [31, 66, 101, 136, 171, 206, 241];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Pattern position in the middle of a pane, so a far window is one clean patch of light. */
const PLAIN = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];

/* ---- the bow roof ---- */
export type BowLook = {
  over?: number; droop?: number; paint?: string; trim?: string; glow?: number;
  /** How many gilded points stand on the ridge. */ finials?: number;
  /** Ends that run into a wall instead of sloping down: l r. */ into?: string;
  /** Half width and half depth of the storey that stands on it: the roof stops there and becomes a skirt. */ cut?: [number, number];
};
/**
 * The bow roof of Bengal, as on the Naulakha pavilion in Lahore Fort: its eaves bend down to the corners like a drawn bow.
 * It covers walls 2hw wide and 2hd deep that end at y, with the ridge along x. Returns the height of the ridge.
 */
export function bow(p: Press, hw: number, hd: number, y: number, rise: number, d: Level, o: BowLook = {}) {
  const { over = 1.3, droop = rise * 0.24, paint = ROOF, trim = MARBLE, finials = 3, glow = 0, into = "", cut } = o, n = [4, 6, 10][d]!, m = cut ? [1, 2, 2][d]! : [2, 3, 4][d]!;
  const L = into.includes("l"), R = into.includes("r"), X0 = -hw - (L ? 0 : over), X1 = hw + (R ? 0 : over), D = hd + over, inset = max(0.4, hw - hd * 0.62);
  const r0 = cut ? -cut[0] : L ? -hw : -inset, r1 = cut ? cut[0] : R ? hw : inset, q = cut ? cut[1] : 0;
  const lift = (u: number, v: number) => y + rise * (cut ? v ** 1.25 : 1 - (1 - v) ** 1.75) - droop * u * u * (1 - (cut ? 1 : 0.72) * v) - 0.1;
  const side = (yaw: number, a0: number, a1: number, b0: number, b1: number, z0: number, z1: number, wallAt: number) => p.at(0, 0, 0, yaw, () => {
    const at = (u: number, v: number): V3 => [mix(mix(a0, a1, (u + 1) / 2), mix(b0, b1, (u + 1) / 2), v), lift(u, v), mix(z0, z1, v)], ribs = round((a1 - a0) * 0.55);
    p.ink(paint, M.ring, { phase: 1, glow });
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u0 = -1 + (2 * i) / n, u1 = -1 + (2 * (i + 1)) / n, v0 = j / m, v1 = (j + 1) / m, k0 = ((u0 + 1) / 2) * ribs, k1 = ((u1 + 1) / 2) * ribs; p.quad(...at(u0, v0), ...at(u1, v0), ...at(u1, v1), ...at(u0, v1), [k0, 0, k1, 0, k1, 1, k0, 1]); }
    if (!d) return;
    // A pale edge along the bow, and the shaded board under it.
    for (let i = 0; i < n; i++) {
      const A = at(-1 + (2 * i) / n, 0), B = at(-1 + (2 * (i + 1)) / n, 0), t = 0.36, k = wallAt / z0;
      p.ink(trim, M.paint, { glow: glow + 0.1 }).quad(A[0], A[1] - t, A[2] + 0.04, B[0], B[1] - t, B[2] + 0.04, B[0], B[1] + 0.06, B[2] + 0.04, A[0], A[1] + 0.06, A[2] + 0.04);
      p.ink(trim, M.paint, { hollow: 0.14, glow: glow + 0.3 }).quad(A[0] * k, y - 0.12, wallAt, B[0] * k, y - 0.12, wallAt, B[0], B[1] - t, B[2], A[0], A[1] - t, A[2]);
    }
  });
  side(0, X0, X1, r0, r1, D, q, hd); side(PI, -X1, -X0, -r1, -r0, D, q, hd);
  if (!R) side(PI / 2, -D, D, -q, q, X1, r1, hw);
  if (!L) side(-PI / 2, -D, D, -q, q, -X0, -r0, hw);
  if (cut) return y + rise;
  const top = y + rise - 0.1, s = min(1.5, 0.5 + hw * 0.07);
  p.ink(GOLD, M.paint, { glow: 0.25 });
  if (d) p.box(r0, r1, top - 0.14, top + 0.16, -0.18, 0.18, "d");
  for (let i = 0; i < finials; i++) spire(p, finials > 1 ? mix(r0, r1, i / (finials - 1)) : (r0 + r1) / 2, top, 0, s * (finials > 1 && i !== (finials - 1) / 2 ? 0.8 : 1.15), d);
  return top;
}
/** A gilded finial of three beads and a point, 3s high. */
export function spire(p: Press, x: number, y: number, z: number, s: number, d: Level) {
  p.ink(GOLD, M.paint, { glow: 0.3 }).lathe(d > 1 ? [[s * 0.24, 0], [s * 0.1, s * 0.16], [s * 0.4, s * 0.46], [s * 0.4, s * 0.72], [s * 0.1, s * 1], [s * 0.25, s * 1.26], [s * 0.08, s * 1.52], [0.01, s * 3]] : d ? [[s * 0.24, 0], [s * 0.4, s * 0.58], [s * 0.1, s * 1.05], [0.01, s * 3]] : [[s * 0.3, 0], [s * 0.36, s * 0.6], [0.01, s * 3]], x, y, z, d > 1 ? 7 : d ? 5 : 3, true);
}

/* ---- the petal ---- */
export type PetalLook = {
  /** Paint of the heart of the petal low down and high up, of its rim, and of the inside. */ low: string; high: string; rim: string; into: string;
  /** How far the edges bend back towards the middle. */ cup?: number; /** Light after dark at the root and at the tip. */ glow?: [number, number];
  /** Leave out the inside where nothing can see it from afar. */ shut?: boolean;
};
/**
 * One petal of the lotus, standing out along +z: a pale rim round a coloured heart with fine veins, and a gilded tip.
 * `path` holds four points of a curve as [distance from the middle, height] and w is half its greatest width.
 */
export function petal(p: Press, path: readonly [Pt, Pt, Pt, Pt], w: number, d: Level, o: PetalLook) {
  const { cup = 0.42, glow = [0.6, 0.3] } = o, [A, B, K, E] = path, rows = [[0, 0.36, 0.72, 1], [0, 0.3, 0.55, 0.8, 1], [0, 0.18, 0.36, 0.54, 0.7, 0.85, 0.94, 1]][d]!, n = rows.length - 1;
  const line = (t: number): Pt => { const q = 1 - t, a = q * q * q, b = 3 * q * q * t, c = 3 * q * t * t, e = t * t * t; return [a * A[0] + b * B[0] + c * K[0] + e * E[0], a * A[1] + b * B[1] + c * K[1] + e * E[1]]; };
  // Broad shoulders and a short point, as a lotus has.
  const wide = (t: number) => w * (t < 0.58 ? 0.42 + 0.58 * sin((t / 0.58) * (PI / 2)) : max(0, cos(((t - 0.58) / 0.42) * (PI / 2))) ** 0.62);
  const k = 0.74, cuts = [-1, -k, 0, k, 1], back = d > 1 ? [-1, 0, 1] : [-1, 1];
  // Rows bend upwards in the middle, so every change of colour follows the shape of the petal.
  const at = (s: number, t0: number): V3 => { const t = min(1, t0 + 0.13 * (1 - s * s) * sin(PI * t0)), [r, y] = line(t), q = wide(t); return [s * q, y, r - cup * q * s * s]; };
  for (let i = 0; i < n; i++) {
    const a = rows[i]!, b = rows[i + 1]!, m = (a + b) / 2, g = mix(glow[0], glow[1], m), tip = i === n - 1;
    for (let j = 0; j < 4; j++) {
      const s = cuts[j]!, q = cuts[j + 1]!, rim = j === 0 || j === 3;
      if (tip) p.ink(d > 1 ? GOLD : o.rim, M.paint, { glow: g }); else if (rim || (i === 0 && d)) p.ink(o.rim, M.paint, { glow: g }); else p.ink(m < 0.5 ? o.low : o.high, M.ring, { phase: 1, glow: g });
      p.quad(...at(s, a), ...at(q, a), ...at(q, b), ...at(s, b), [(s + 1) * 4, 0, (q + 1) * 4, 0, (q + 1) * 4, 1, (s + 1) * 4, 1]);
    }
    if (d || !o.shut) for (let j = 0; j + 1 < back.length; j++) { const s = back[j]!, q = back[j + 1]!; p.ink(o.into, M.paint, { glow: min(1, g * 1.4) }).quad(...at(q, a), ...at(s, a), ...at(s, b), ...at(q, b)); }
    // A thread of gold between the rim and the heart.
    if (d > 1 && i && !tip) for (const s of [-k, k]) { const [x0, y0, z0] = at(s, a), [x1, y1, z1] = at(s, b), t = 0.13; p.ink(GOLD, M.paint, { glow: g, line: 1 }).quad(x0 - t, y0, z0 + 0.07, x0 + t, y0, z0 + 0.07, x1 + t, y1, z1 + 0.07, x1 - t, y1, z1 + 0.07); }
  }
}

/* ---- colonnades and window walls ---- */
export type SideLook = {
  stone?: string; stuff?: Matter; trim?: string; kind?: Arch; back?: string; inlay?: string | null;
  /** Width of an opening as a part of the bay. */ open?: number; /** Foot of the windows. */ foot?: number; /** Room above the arches. */ head?: number;
  /** How deep the room behind a colonnade lies. */ deep?: number;
  eave?: number; rail?: boolean; glow?: number; seed?: number; thick?: number;
};
/** The edge of a roof: a sloping stone eave on brackets, a band of inlay under it and a pierced parapet above. */
function crown(p: Press, W: number, h: number, z: number, d: Level, o: Required<Pick<SideLook, "stone" | "trim" | "eave" | "rail" | "glow">> & { inlay: string | null }) {
  const { stone, trim, eave: e, rail: rails, glow, inlay } = o;
  if (d && inlay) {
    p.ink(inlay, M.paint, { glow: glow * 0.5 }).face(-W, W, h - 1.36, h - 0.8, z + 0.03);
    if (d > 1) { p.ink(GOLD, M.paint, { line: 0, glow: 0.1 }); const m = round(W / 0.8); for (let i = 0; i < m; i++) { const x = -W + ((i + 0.5) * 2 * W) / m; p.quad(x, h - 1.3, z + 0.05, x + 0.36, h - 1.08, z + 0.05, x, h - 0.86, z + 0.05, x - 0.36, h - 1.08, z + 0.05); } }
    p.ink(trim, M.paint, { glow }).box(-W, W, h - 1.52, h - 1.36, z, z + 0.16, "bdlr");
  }
  if (e) {
    p.ink(trim, M.paint, { glow: glow * 0.7 }); slope(p, -W, W, h - 0.46, z + e, h + 0.18, z);
    if (d) { p.box(-W, W, h - 0.62, h - 0.44, z + e - 0.12, z + e + 0.03, "bu"); p.ink(stone, M.paint, { hollow: 0.16, glow: glow * 1.5 }).quad(-W, h - 0.1, z, W, h - 0.1, z, W, h - 0.6, z + e, -W, h - 0.6, z + e); }
    if (d > 1) { p.ink(trim, M.paint, { glow }); const m = max(1, round((2 * W) / 2)); for (let i = 0; i <= m; i++) { const x = mix(-W + 0.13, W - 0.13, i / m); p.quad(x - 0.13, h - 1.5, z + 0.1, x + 0.13, h - 1.5, z + 0.1, x + 0.13, h - 0.5, z + e * 0.8, x - 0.13, h - 0.5, z + e * 0.8).quad(x + 0.13, h - 1.5, z + 0.1, x + 0.13, h - 1.5, z, x + 0.13, h - 0.3, z, x + 0.13, h - 0.5, z + e * 0.8).quad(x - 0.13, h - 1.5, z, x - 0.13, h - 1.5, z + 0.1, x - 0.13, h - 0.5, z + e * 0.8, x - 0.13, h - 0.3, z); } }
  }
  if (rails) parapet(p, -W, W, h, z - 0.2, d, trim, glow);
}
/**
 * One open side of a storey, from -W to W and h high, facing +z at z: n wide arches on slender columns with a shaded room
 * behind them. Far away it is a dark band with pale columns in front, and the band lights up at night.
 */
export function colonnade(p: Press, W: number, h: number, z: number, n: number, d: Level, o: SideLook = {}) {
  const { stone = IVORY, stuff = M.block, trim = MARBLE, kind = "cusp", back = WARM, inlay = INDIGO, open = 0.88, head = 1.9, deep = 4.4, eave = 1.6, rail = true, glow = 0.3, seed = 0, thick = 0.62 } = o;
  const pitch = (2 * W) / n, w = pitch * open, rise = min(w * 0.44, (h - head) * 0.4), top = h - head, foot = top - rise, X = (i: number) => -W + (i + 0.5) * pitch;
  if (!d) {
    p.ink(DARK, M.glass, { phase: LAMPLIT[seed % 7], line: 1 }).quad(-W, 0, z - 0.3, W, 0, z - 0.3, W, h - 1, z - 0.3, -W, h - 1, z - 0.3, PLAIN);
    p.ink(stone, stuff, { glow }).face(-W, W, top, h, z);
    for (let i = 0; i < n; i++) { const x = X(i), q = w / 2; p.quad(x - q, foot, z, x - q * 0.62, top - rise * 0.34, z, x, top, z, x - q, top, z).quad(x + q * 0.62, top - rise * 0.34, z, x + q, foot, z, x + q, top, z, x, top, z); }
    p.ink(trim, M.paint, { glow: glow * 1.5 }); for (let i = 0; i <= n; i++) { const x = mix(-W, W, i / n), t = (pitch - w) / 2; p.face(max(-W, x - t), min(W, x + t), 0, top, z); }
    crown(p, W, h, z, d, { stone, trim, eave, rail, glow, inlay });
    return;
  }
  const holes = Array.from({ length: n }, (_, i) => hole(d > 1 ? kind : "point", X(i), w, foot, foot, rise, d > 1 ? (kind === "cusp" ? undefined : 4) : 2));
  p.ink(stone, stuff, { glow }); wall(p, -W, W, foot, h, holes, z);
  p.ink(stone, M.paint, { hollow: 0.08, glow: glow * 1.4 }); for (const g of holes) p.sleeve(g.head, z - thick, z);
  // Columns stand in pairs, one behind the other.
  for (let i = 0; i <= n; i++) { const x = mix(-W, W, i / n); column(p, x + (i ? (i < n ? 0 : -0.34) : 0.34), 0, z - 0.32, foot + 0.05, 0.34, d, trim, glow * 1.6); }
  if (d > 1) for (const g of holes) hood(p.ink(trim, M.paint, { glow }), g, 0.2, z, z + 0.1, 0, false);
  // The room behind: a floor, a light ceiling and tall lit doors.
  const q = z - deep;
  p.ink(back, M.plaster, { phase: 120, glow: glow * 2 }).face(-W, W, 0, h - 0.6, q);
  p.ink(stone, M.paint, { hollow: 0.06, glow: glow * 2 }).slab(-W, W, q, z - thick, h - 0.6, true);
  for (let i = 0; i < n; i++) { const x = X(i), v = w * 0.29, y = foot + rise * 0.3; p.ink(DARK, M.glass, { phase: LAMPLIT[(i * 3 + seed) % 7] }).quad(x - v, 0.1, q + 0.05, x + v, 0.1, q + 0.05, x + v, y, q + 0.05, x - v, y, q + 0.05, [0, 0, 2, 0, 2, 4, 0, 4]); if (d > 1) p.ink(trim, M.paint, { glow: glow * 1.6 }).box(x - v - 0.24, x - v, 0, y + 0.24, q, q + 0.16, "bdu").box(x + v, x + v + 0.24, 0, y + 0.24, q, q + 0.16, "bdu").box(x - v - 0.34, x + v + 0.34, y, y + 0.3, q, q + 0.24, "b"); }
  crown(p, W, h, z, d, { stone, trim, eave, rail, glow, inlay });
}
/** One closed side of a storey: a wall with n tall arched windows. */
export function windows(p: Press, W: number, h: number, z: number, n: number, d: Level, o: SideLook = {}) {
  const { stone = IVORY, stuff = M.block, trim = MARBLE, kind = "round", inlay = INDIGO, open = 0.5, foot = 0.6, head = 2, eave = 1.4, rail = true, glow = 0.22, seed = 0 } = o;
  const pitch = (2 * W) / max(1, n), w = min(3.4, pitch * open), rise = kind === "flat" ? 0 : min(w * 0.55, (h - head - foot) * 0.4), top = h - head, X = (i: number) => -W + (i + 0.5) * pitch, lit = (i: number) => LAMPLIT[(i * 3 + seed) % 7]!;
  if (!d) {
    p.ink(stone, stuff, { glow }).face(-W, W, 0, h, z);
    p.ink(DARK, M.glass, { line: 1, phase: 31 }); for (let i = 0; i < n; i++) { const x = X(i), q = w / 2; p.ink(DARK, M.glass, { phase: lit(i), line: 1 }).quad(x - q, foot, z + 0.04, x + q, foot, z + 0.04, x + q, top - rise * 0.6, z + 0.04, x - q, top - rise * 0.6, z + 0.04, PLAIN).quad(x - q, top - rise * 0.6, z + 0.04, x + q, top - rise * 0.6, z + 0.04, x + q * 0.4, top, z + 0.04, x - q * 0.4, top, z + 0.04, PLAIN); }
  } else {
    const holes = Array.from({ length: n }, (_, i) => hole(d > 1 ? kind : "point", X(i), w, foot, top - rise, rise, d > 1 ? 3 : 2));
    p.ink(stone, stuff, { glow }); wall(p, -W, W, 0, h, holes, z);
    p.ink(trim, M.paint, { hollow: 0.08, glow }); for (const g of holes) reveal(p, g, z - 0.6, z, true);
    for (let i = 0; i < n; i++) { const x = X(i), q = w / 2, m = max(2, round(w / 0.9)), r = max(2, round((top - foot) / 1.2)); p.ink(DARK, M.glass, { phase: lit(i) }).quad(x - q, foot, z - 0.55, x + q, foot, z - 0.55, x + q, top, z - 0.55, x - q, top, z - 0.55, [0, 0, m, 0, m, r, 0, r]); }
    if (d > 1) for (const g of holes) { hood(p.ink(trim, M.paint, { glow }), g, 0.26, z, z + 0.14, top - rise - foot, true); p.box(g.x - w / 2 - 0.4, g.x + w / 2 + 0.4, foot - 0.22, foot, z, z + 0.36, "b"); }
  }
  crown(p, W, h, z, d, { stone, trim, eave, rail, glow, inlay });
}
/** A long sloping strip, low at z1 and high at z0, cut to follow the bent world. */
export function slope(p: Press, x0: number, x1: number, y1: number, z1: number, y0: number, z0: number) { const n = max(1, Math.ceil((x1 - x0) / 17)); for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), b = mix(x0, x1, (i + 1) / n); p.quad(a, y1, z1, b, y1, z1, b, y0, z0, a, y0, z0); } }
/** A low pierced wall along the edge of a terrace, facing +z. */
export function parapet(p: Press, x0: number, x1: number, y: number, z: number, d: Level, paint = MARBLE, glow = 0.1) {
  const h = 1.25;
  if (!d) return void p.ink(paint, M.paint, { glow }).face(x0, x1, y, y + h, z);
  p.ink(paint, M.jali, { phase: 40, line: 1, glow }).box(x0, x1, y + 0.18, y + h - 0.14, z - 0.06, z + 0.06, "lrud"); p.ink(paint, M.paint, { glow }).box(x0, x1, y, y + 0.18, z - 0.16, z + 0.16, "lrd").box(x0, x1, y + h - 0.14, y + h, z - 0.2, z + 0.2, "lr");
  const n = max(1, round((x1 - x0) / (d > 1 ? 3.6 : 7.2)));
  for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); p.box(x - 0.24, x + 0.24, y, y + h + 0.1, z - 0.24, z + 0.24, "d"); if (d > 1) p.lathe([[0.2, 0], [0.22, 0.3], [0.02, 0.7]], x, y + h + 0.1, z, 5, true); }
}
/** The lamp of the palace grounds: a dark slim post with two glass tulips under gilded caps. */
export function palaceLamp(p: Press, x: number, z: number, y: number, d: Level, h = 4.6, yaw = 0, hue = 1) {
  p.shine(x, y, z, 11, 1, hue);
  p.at(x, y, z, yaw, () => {
    if (!d) return void p.ink(DARK).box(-0.08, 0.08, 0, h, -0.08, 0.08, "ud");
    p.ink(DARK, M.iron).lathe([[0.32, 0], [0.32, 0.24], [0.16, 0.5], [0.075, 0.9], [0.06, h - 0.5], [0.1, h - 0.3], [0.03, h + 0.3]], 0, 0, 0, d > 1 ? 7 : 4, true);
    for (const e of [-1, 1]) {
      p.ink(DARK, M.iron, { line: 1 }).rod(0, h - 0.5, 0, e * 0.52, h - 0.62, 0, 0.04).rod(e * 0.52, h - 0.62, 0, e * 0.7, h - 0.3, 0, 0.04);
      p.ink(HONEY, M.lamp, { phase: 9 }).lathe([[0.08, 0], [0.22, 0.16], [0.24, 0.42], [0.15, 0.66]], e * 0.7, h - 0.3, 0, d > 1 ? 7 : 4, true);
      p.ink(GOLD, M.iron).lathe([[0.2, 0.66], [0.06, 0.82], [0.02, 1.04]], e * 0.7, h - 0.3, 0, d > 1 ? 6 : 4, true);
    }
  });
}
/** A slender column that grows out of a lotus and opens into one. */
export function column(p: Press, x: number, y: number, z: number, h: number, r: number, d: Level, paint = MARBLE, glow = 0.2) {
  p.ink(paint, M.paint, { glow }).lathe(d > 1 ? [[r * 1.7, 0], [r * 1.7, r * 0.8], [r * 0.95, r * 1.1], [r * 1.35, r * 1.9], [r * 0.82, r * 3.2], [r * 0.7, h - r * 2.7], [r * 0.95, h - r * 2.4], [r * 0.78, h - r * 2], [r * 1.6, h - r * 0.5], [r * 1.6, h]] : [[r * 1.6, 0], [r * 0.85, r * 2], [r * 0.75, h - r * 2.2], [r * 1.6, h]], x, y, z, d > 1 ? 7 : 4, d > 1);
}
