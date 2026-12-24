import { seen } from "../../palette";
import { rnd } from "../facade";
import { W, ball, disc, hang, tube, type V3 } from "../fittings";
import { Scenery, type Eye, type P2 } from "../backdrop";
import { M, Press, type Matter, type Pt } from "../press";
import { neon } from "../rooms";
import type { Hall } from "../workshop";

/**
 * What all eight garages share outside their walls: a street, the cut ground under
 * it, and the painted distance. Each garage then adds what belongs to it alone.
 */
const s = seen, { sin, cos, PI, max, min, sqrt, hypot, abs } = Math;
export type Place = {
  /** What stands in the hall and nowhere else. */
  inside: (h: Hall) => void;
  /** The street, whatever is behind it, and what the ground keeps. */
  outside: (h: Hall) => void;
  /** Flat painted scenery. `h` is the height of the horizon. */
  distance: (s: Scenery, h: number, eye: Eye) => void;
};
/** The ground outside, and the plane where the earth is cut, a step in front of the hall. */
export const LOW = -0.42, CUT = 15.2;
export const FAR_X = 58;

/* ---- the ground ---- */
type Bed = [paint: string, y: number, wave: number, size: number];
/** Paving, then beds of earth, each with its own wavy top. */
export function ground(h: Hall, o: { top: [string, Matter]; back: [string, Matter]; beds: Bed[]; kerb?: string; stones?: [string[], number, number][]; keep?: (x: number, y: number) => boolean }) {
  const { yard: p } = h, r = rnd(h.g.id.length * 17 + 5), X = FAR_X, z = CUT, n = 130;
  p.ink(...o.top).slab(-X, X, -7, z, LOW).ink(...o.back).slab(-X, X, -70, -7, LOW - 0.02);
  if (o.kerb) p.ink(o.kerb, M.block).box(-X, X, LOW - 0.34, LOW + 0.06, z - 0.4, z + 0.06, "b");
  const line = (b: Bed, k: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = -X + (2 * X * i) / n; return [x, b[1] + b[2] * sin(x * b[3] + k) + b[2] * 0.6 * sin(x * b[3] * 2.7 + k * 3)]; });
  o.beds.forEach((b, i) => { const under = o.beds[i + 1]; p.ink(s(b[0]), M.paint, { line: 2 }).ribbon(under ? line(under, i + 2) : line(["", -26, 0, 1], 0), line(b, i + 1), z); });
  for (const [paints, y0, y1] of o.stones ?? []) for (let i = 0; i < 44; i++) {
    const x = -34 + r() * 68, d = r(), y = y0 + (y1 - y0) * d, a = 0.08 + 0.3 * d * r();
    if (o.keep?.(x, y)) continue;
    p.ink(s(paints[i % paints.length]!), M.paint, { line: 1 }).flat(Array.from({ length: 7 }, (_, k): Pt => { const t = (k / 7) * 2 * PI, u = a * (0.75 + 0.35 * r()); return [x + u * 1.35 * cos(t), y + u * sin(t)]; }), z + 0.02);
  }
}
/** Roots that fork on their way down. */
export function roots(p: Press, x: number, y: number, z: number, spread: number, down: number, paint: string, seed: number, thick = 0.34) {
  const r = rnd(seed);
  const grow = (a: V3, dir: number, l: number, t: number, left: number) => {
    let at = a, d = dir;
    const n = 4;
    for (let i = 0; i < n; i++) { const b: V3 = [at[0] + (l / n) * sin(d), at[1] - (l / n) * cos(d), at[2]]; p.ink(paint); tube(p, at, b, t * (1 - i * 0.16), t * (1 - (i + 1) * 0.16), 6, false); at = b; d += (r() - 0.5) * 0.7; d *= 0.92; }
    if (left > 0) for (const e of [-1, 1]) grow(at, d + e * (0.35 + 0.3 * r()), l * (0.6 + 0.2 * r()), t * 0.42, left - 1);
  };
  const m = 6;
  for (let i = 0; i < m; i++) { const u = (i / (m - 1)) * 2 - 1; grow([x + u * spread * 0.16, y, z + 0.02 * (i % 2)], u * 1.15, down * (0.42 + 0.2 * r()), thick * (1 - 0.45 * Math.abs(u)), 2); }
}
/** An uneven round hollow. */
export const blob = (x: number, y: number, w: number, high: number, n = 22): Pt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return [x + (w / 2) * cos(a) * (1 + 0.07 * sin(i * 2.3)), y + (high / 2) * sin(a) * (1 + 0.06 * cos(i * 1.7))]; });
/** A pipe across the whole page with its joints. */
export function pipe(p: Press, y: number, paint: string, r = 0.2, every = 6.8, x0 = -FAR_X, x1 = FAR_X, z = CUT + 0.1) {
  p.ink(paint); tube(p, [x0, y, z], [x1, y, z], r, r, 9, false);
  for (let x = x0 + 3; x < x1; x += every) tube(p, [x, y, z], [x + 0.5, y, z], r * 1.45, r * 1.45, 9);
}
/** People in the street: x, z, the way they face, pose, a number for their looks, and an umbrella. */
export const stroll = (h: Hall, list: [number, number, number, number, number, 1?][], y = LOW) => list.forEach(([x, z, yaw, pose, who, wet]) => h.people.push({ x, y, z, yaw, pose: pose as 0, who, umbrella: !!wet }));

/* ---- fittings ---- */
/** Hangs a lamp from a ceiling of any height. */
export const lampOn = (p: Press, x: number, y: number, z: number, top: number, kind: Parameters<typeof hang>[4], paint = W.teal, light = W.glow) => p.at(0, top - 4.6, 0, 0, () => hang(p, x, y - top + 4.6, z, kind, paint, light));
/** A clock on the wall. */
export function clock(p: Press, x: number, y: number, z: number, r: number, hour: number, rim = W.teal) {
  p.ink(rim); disc(p, x, y, z, r, 0.16, 28);
  p.ink(W.cream); disc(p, x, y, z + 0.17, r * 0.86, 0.01, 28);
  p.ink(W.iron, M.paint, { line: 0 });
  const mark = (a: number, r0: number, r1: number, t: number, o = 0.19) => { const c = sin(a), q = cos(a), u = q * t, v = -c * t; p.quad(x + c * r0 - u, y + q * r0 - v, z + o, x + c * r1 - u, y + q * r1 - v, z + o, x + c * r1 + u, y + q * r1 + v, z + o, x + c * r0 + u, y + q * r0 + v, z + o).quad(x + c * r0 + u, y + q * r0 + v, z + o, x + c * r1 + u, y + q * r1 + v, z + o, x + c * r1 - u, y + q * r1 - v, z + o, x + c * r0 - u, y + q * r0 - v, z + o); };
  for (let i = 0; i < 12; i++) mark((i / 12) * 2 * PI, r * (i % 3 ? 0.7 : 0.6), r * 0.78, r * (i % 3 ? 0.022 : 0.045));
  mark(((hour % 12) / 12) * 2 * PI, -r * 0.1, r * 0.46, r * 0.05, 0.2); mark((hour % 1) * 2 * PI, -r * 0.14, r * 0.7, r * 0.032, 0.21);
  p.ink(W.red); disc(p, x, y, z + 0.21, r * 0.07, 0.03, 8);
}
export const pigeon = (p: Press, x: number, y: number, z: number, yaw: number, c: string) => p.at(x, y, z, yaw, () => { p.ink(c); ball(p, 0, 0.15, 0, 0.12, 0.11, 7); ball(p, 0, 0.3, 0.1, 0.07, 0.075, 6); tube(p, [0, 0.15, -0.06], [0, 0.12, -0.32], 0.075, 0.02, 5); });
/** A lit tube round a shape. */
export const tubeLight = neon;
/** Curls of steam that rise, grow and thin out. */
export function steaming(h: Hall, x: number, y: number, z: number, size: number, tall: number, paint: string, indoors = false, n = 4) {
  for (let i = 0; i < n; i++) h.movers.push({
    p: curl(new Press(), size, paint, i), at: [x, y, z], indoors,
    go: (t) => { const f = (t * 0.13 + i / n) % 1; return { x: 0.35 * tall * f * f + 0.12 * size * sin(t * 0.9 + i * 2), y: tall * f, k: max(0.001, sin(PI * min(1, f * 1.04)) * (0.55 + 0.75 * f)), roll: f * 1.4 + i }; },
  });
}
function curl(p: Press, k: number, paint: string, n: number) {
  const o: Pt[] = [];
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * PI, r = k * (0.62 + 0.2 * sin(a * 3 + n) + 0.12 * sin(a * 5 + n * 2)); o.push([r * cos(a), r * sin(a)]); }
  p.ink(paint, M.paint, { line: 1 }).flat(o, 0);
  return p;
}

/* ---- the distance ---- */
/** A cloud with round heads on a flat foot, and its shaded belly. */
export function billow(s: Scenery, u: number, v: number, w: number, h: number, far: number, lit: string, shade: string, seed: number) {
  const r = rnd(seed), n = 7, heads = Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1, y = h * (1 - t * t) * (0.55 + 0.45 * r()); return { c: u + (t * w) / 2, y: y * 0.55, r: max(w / n, y * 0.62) * (0.8 + 0.4 * r()) }; });
  const top = (grow: number, dx: number, low: number) => Array.from({ length: 90 }, (_, k): P2 => { const x = u - w * 0.72 + (w * 1.44 * k) / 89; let y = 0; for (const q of heads) { const d = x - q.c - dx, R = q.r * grow; if (Math.abs(d) < R) y = max(y, sqrt(R * R - d * d) + q.y * low); } return [x, v + y]; });
  s.strip(top(1, 0, 1), () => v, far, lit);
  s.strip(top(0.84, w * 0.035, 0.42).map(([x, y]): P2 => [x, min(y, v + h * 0.62)]), () => v, far - 0.6, shade);
}
/** A few birds, two strokes each. */
export function flock(s: Scenery, u: number, v: number, n: number, k: number, paint: string, seed: number) {
  const r = rnd(seed);
  for (let i = 0; i < n; i++) { const x = u + (r() - 0.5) * 0.11, y = v + (r() - 0.5) * 0.04, a = k * (0.7 + 0.6 * r()), d = 0.25 + 0.5 * r(); s.shape([[x - a, y + a * d], [x - a * 0.4, y + a * d * 1.15], [x, y], [x - a * 0.4, y + a * d * 0.7]], 120, paint).shape([[x + a, y + a * d], [x, y], [x + a * 0.4, y + a * d * 0.7], [x + a * 0.9, y + a * d * 0.9]], 120, paint); }
}
/** Tall buildings against the sky, with steps, masts and a scatter of lit windows. */
export function towers(s: Scenery, o: { seed: number; at: number; tall: number; far: number; paint: string; glow?: string; lights?: number; wide?: number }) {
  const r = rnd(o.seed), top: P2[] = [], lit: P2[] = [], wide = o.wide ?? 0.04;
  for (let u = -1.25; u < 1.25; ) {
    const w = wide * (0.5 + r()), h = o.at + o.tall * (0.16 + 0.84 * r() * r()), kind = r(), m = u + w / 2;
    if (kind < 0.3) top.push([u, h * 1], [u, h], [u + w * 0.2, h], [u + w * 0.2, h + w * 0.3], [u + w * 0.38, h + w * 0.3], [u + w * 0.38, h + w * 0.55], [m - 0.0006, h + w * 0.55], [m, h + w * 1.3], [m + 0.0006, h + w * 0.55], [u + w * 0.62, h + w * 0.55], [u + w * 0.62, h + w * 0.3], [u + w * 0.8, h + w * 0.3], [u + w * 0.8, h], [u + w, h]);
    else if (kind < 0.46) { const q = w * 0.44; top.push([u, h], [m - q, h]); for (let i = 0; i <= 8; i++) { const a = PI * (1 - i / 8); top.push([m + q * cos(a), h + q * 1.1 * sin(a)]); if (i === 4) top.push([m, h + q * 1.1 + 0.008]); } top.push([u + w, h]); }
    else if (kind < 0.62) top.push([u, h], [u + w, h + w * 0.42]);
    else top.push([u, h], [u + w * 0.7, h], [u + w * 0.7, h + 0.006], [u + w * 0.88, h + 0.006], [u + w * 0.88, h], [u + w, h]);
    if (o.lights) for (let y = h - 0.008; y > o.at - 0.12; y -= 0.0062) for (let x = u + 0.004; x < u + w - 0.003; x += 0.0056) if (r() < o.lights) lit.push([x, y]);
    u += w + (r() < 0.3 ? 0.004 : 0);
  }
  s.strip(top, () => -0.4, o.far, o.paint);
  for (const [u, v] of lit) s.shape([[u - 0.0014, v - 0.0021], [u + 0.0014, v - 0.0021], [u + 0.0014, v + 0.0021], [u - 0.0014, v + 0.0021]], o.far - 1, o.glow ?? "#ffcf86");
}
/** A thin moon lying on its back, as it does this far south. */
export function crescent(s: Scenery, u: number, v: number, r: number, paint: string) {
  const o: P2[] = [];
  for (let i = 0; i <= 26; i++) { const a = PI * 1.12 + (i / 26) * PI * 1.0; o.push([u + r * cos(a), v + r * sin(a)]); }
  for (let i = 26; i >= 0; i--) { const a = PI * 1.12 + (i / 26) * PI * 1.0, k = 0.7 + 0.3 * Math.abs(i / 13 - 1) ** 1.7; o.push([u + r * k * cos(a) + r * 0.03, v + r * k * sin(a) + r * 0.1 * (1 - Math.abs(i / 13 - 1))]); }
  s.shape(o, 420, paint);
}
/** Distance from a point to the middle of a line, for keeping stones clear of things. */
export const near = (x: number, y: number, a: Pt, r: number) => hypot(x - a[0], y - a[1]) < r;

/* ---- things that live in water ---- */
/** A plain fish seen from the side, head to the right, about 2 k long. */
export function fish(paint: string, trim: string, k: number, deep = 0.3) {
  const p = new Press(), o = (l: number[][]) => l.map(([a, b]): Pt => [a! * k, b! * k]);
  p.ink(paint, M.paint, { line: 1 }); tube(p, [0.62 * k, 0, 0], [0.1 * k, 0, 0], 0.12 * k, deep * k, 9); tube(p, [0.1 * k, 0, 0], [-0.7 * k, 0, 0], deep * k, 0.07 * k, 9, false); ball(p, 0.62 * k, 0, 0, 0.13 * k, 0.12 * k, 8);
  p.ink(trim, M.paint, { line: 1 }).plate(o([[-0.98, 0.36], [-1.06, 0.3], [-0.9, 0], [-1.06, -0.3], [-0.98, -0.36], [-0.64, 0]]), -0.025 * k, 0.025 * k, true).plate(o([[0.26, deep * 0.8], [0.02, deep + 0.22], [-0.32, deep + 0.12], [-0.4, deep * 0.4]]), -0.025 * k, 0.025 * k, true);
  p.ink(W.iron, M.paint, { line: 0 }); disc(p, 0.58 * k, 0.05 * k, 0.11 * k, 0.035 * k, 0.02, 6);
  return p;
}
/** Sends a swimmer to and fro. It turns towards the reader, never through the glass. */
export function swim(h: Hall, p: Press, at: V3, wide: number, speed: number, start: number, bob = 0.14) {
  h.movers.push({ p, at, go: (t) => { const f = t * speed + start, turn = max(-1, min(1, cos(f) * 5)); return { x: wide * sin(f), y: bob * sin(t * 0.7 + start * 3), yaw: -(1 - turn) * PI * 0.5, roll: 0.04 * sin(t * 5 + start) }; } });
}
/** Mountains with snow on them down to a ragged line. */
export function snowy(s: Scenery, line: P2[], down: number, far: number, paint: string, dark: string) {
  // Gullies of several sizes, so no two tongues of snow are alike.
  const tooth = (i: number, f: number, a: number) => a * abs(((i * f) % 2) - 1), zig = (i: number) => tooth(i, 0.29, 0.0042) + tooth(i + 3, 0.117, 0.0085) + tooth(i + 11, 0.047, 0.009) + 0.0024 * sin(i * 1.7) - 0.004;
  s.strip(line, (u) => { const i = max(0, min(line.length - 1, Math.round((u - line[0]![0]) / (line[1]![0] - line[0]![0])))); return min(line[i]![1], down + zig(i)); }, far - 1.6, paint);
  // Blue shade on the side away from the sun, inside the snow.
  for (let i = 12; i < line.length - 12; i++) { const [u, v] = line[i]!; if (v < down + 0.012 || line.slice(i - 10, i + 11).some(([, y]) => y > v)) continue; s.shape([[u, v], [u + 0.012, min(v - 0.008, line[i + 5]![1])], [u + 0.017, max(down + 0.004, v - 0.026)], [u + 0.007, max(down + 0.008, v - 0.019)], [u + 0.004, max(down + 0.002, v - 0.032)]], far - 2, dark); }
}
