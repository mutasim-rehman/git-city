/**
 * The film camera. It knows nothing about the player. A shot says where the camera
 * stands, what it looks at, which lens is on and where the focus lies, as keys in
 * time. Everything between the keys follows one smooth curve, so speed never jumps.
 */
export type V3 = readonly [number, number, number];
/** What the operator holds at one moment. */
export type Framing = {
  eye: V3;
  /** The point in the middle of the picture. */
  at: V3;
  /** Focal length on a full-frame camera: 24 is wide, 50 is what the eye sees, 135 is long. */
  mm: number;
  /** Tilt of the horizon in degrees. Stays 0 unless a shot asks. */
  roll?: number;
  /** Distance to the sharp plane, or a point that has to be sharp. The default is what the camera looks at. */
  focus?: number | V3;
  /** Radius of the opening of the lens in world units. 0 keeps everything sharp. */
  iris?: number;
  /** Moves the picture up or down without tilting the camera, as a fraction of its height. Keeps walls upright. */
  shift?: number;
};
export type Key = Partial<Framing> & { t: number };
/** `rest`: the move starts and ends standing still. `flow`: the cut comes while the camera is moving. */
export type Ends = "rest" | "flow";

const SENSOR = 36;
export const WIDE = 2.39;
/** Upright view of a lens in degrees, for a picture of this shape. */
export const lensAngle = (mm: number, aspect = WIDE) => (2 * Math.atan(SENSOR / (2 * mm * aspect)) * 180) / Math.PI;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mix3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const size = (a: V3) => Math.hypot(a[0], a[1], a[2]);
/** From 0 to 1 with a slow start and a slow end. Its speed and its change of speed are both zero at the ends. */
export const ease = (t: number, a = 0, b = 1) => { const k = clamp((t - a) / (b - a)); return k * k * k * (k * (k * 6 - 15) + 10); };
/** Starts slowly and leaves at full speed. */
export const easeIn = (t: number, a = 0, b = 1) => { const k = clamp((t - a) / (b - a)); return k * k * (2 - k); };
/** Arrives slowly. */
export const easeOut = (t: number, a = 0, b = 1) => 1 - easeIn(b + a - t, a, b);

/**
 * A curve through numbers in time whose speed and change of speed never jump
 * (a cubic spline). Beyond the first and the last key it goes on in a straight line.
 */
export function curve(ts: readonly number[], vs: readonly number[], ends: Ends = "flow") {
  const n = ts.length;
  if (n === 1) return () => vs[0]!;
  const h = ts.slice(1).map((t, i) => t - ts[i]!), slope = h.map((d, i) => (vs[i + 1]! - vs[i]!) / d);
  // Solve for the bend at each key.
  const a = new Array(n).fill(0), b = new Array(n).fill(1), c = new Array(n).fill(0), d = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { a[i] = h[i - 1]; b[i] = 2 * (h[i - 1]! + h[i]!); c[i] = h[i]; d[i] = 6 * (slope[i]! - slope[i - 1]!); }
  if (ends === "rest") { b[0] = 2 * h[0]!; c[0] = h[0]; d[0] = 6 * slope[0]!; a[n - 1] = h[n - 2]; b[n - 1] = 2 * h[n - 2]!; d[n - 1] = -6 * slope[n - 2]!; }
  for (let i = 1; i < n; i++) { const m = a[i] / b[i - 1]; b[i] -= m * c[i - 1]; d[i] -= m * d[i - 1]; }
  const bend = new Array(n).fill(0);
  bend[n - 1] = d[n - 1] / b[n - 1];
  for (let i = n - 2; i >= 0; i--) bend[i] = (d[i] - c[i] * bend[i + 1]) / b[i];
  const speed = (i: number, k: number) => slope[i]! - (h[i]! / 6) * (2 * bend[i] + bend[i + 1]) + bend[i] * k + ((bend[i + 1] - bend[i]) / (2 * h[i]!)) * k * k;
  return (t: number) => {
    if (t <= ts[0]!) return vs[0]! + (ends === "rest" ? 0 : speed(0, 0) * (t - ts[0]!));
    if (t >= ts[n - 1]!) return vs[n - 1]! + (ends === "rest" ? 0 : speed(n - 2, h[n - 2]!) * (t - ts[n - 1]!));
    let i = 0;
    while (i < n - 2 && t > ts[i + 1]!) i++;
    const k = t - ts[i]!, H = h[i]!;
    return vs[i]! + k * (slope[i]! - (H / 6) * (2 * bend[i] + bend[i + 1])) + (k * k * bend[i]) / 2 + (k * k * k * (bend[i + 1] - bend[i])) / (6 * H);
  };
}
/** The same for points. */
export function path(ts: readonly number[], ps: readonly V3[], ends: Ends = "flow") {
  const f = [0, 1, 2].map((k) => curve(ts, ps.map((p) => p[k]!), ends));
  return (t: number): V3 => [f[0]!(t), f[1]!(t), f[2]!(t)];
}

/** A camera move through keys. Each value may skip keys: it then follows only the keys that name it. */
export function move(keys: readonly Key[], ends: Ends = "flow"): (t: number) => Framing {
  const points = (name: "eye" | "at" | "focus") => { const k = keys.filter((q) => Array.isArray(q[name])); return k.length ? path(k.map((q) => q.t), k.map((q) => q[name] as V3), ends) : null; };
  const numbers = (name: "mm" | "roll" | "iris" | "focus" | "shift") => { const k = keys.filter((q) => typeof q[name] === "number"); return k.length ? curve(k.map((q) => q.t), k.map((q) => (name === "mm" ? Math.log(q.mm!) : (q[name] as number))), ends) : null; };
  const eye = points("eye")!, at = points("at")!, mm = numbers("mm"), roll = numbers("roll"), iris = numbers("iris"), shift = numbers("shift"), far = numbers("focus"), spot = points("focus");
  return (t) => ({ eye: eye(t), at: at(t), mm: mm ? Math.exp(mm(t)) : 35, roll: roll ? roll(t) : 0, iris: iris ? Math.max(0, iris(t)) : 0, shift: shift ? shift(t) : 0, focus: spot ? spot(t) : far ? far(t) : undefined });
}

/** Spots on a disc, spread evenly, for the opening of the lens. */
export function disc(i: number, n: number, turn = 0): [number, number] {
  const r = Math.sqrt((i + 0.5) / n), a = i * 2.399963229728653 + turn;
  return [r * Math.cos(a), r * Math.sin(a)];
}
/** Numbers from 0 to 1 that fill the gaps between the earlier ones. */
export function halton(i: number, base: number) {
  let f = 1, r = 0;
  for (let k = i + 1; k > 0; k = Math.floor(k / base)) { f /= base; r += f * (k % base); }
  return r;
}
/** The order in which 0 to n-1 are taken, mixed so that no two lists march in step. */
export function shuffled(n: number, seed: number) {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed | 1;
  for (let i = n - 1; i > 0; i--) { s = (Math.imul(s, 48271) >>> 0) % 2147483647; const j = s % (i + 1); [order[i], order[j]] = [order[j]!, order[i]!]; }
  return order;
}

/**
 * Something that drives or walks along a line. `points` are places on the ground,
 * `where(t)` says how far along it is, in units. Turning, leaning and nodding follow
 * from the line and the speed, so nothing has to be animated by hand.
 */
export type Ride = { x: number; z: number; yaw: number; speed: number; steer: number; pitch: number; roll: number };
export function drive(points: readonly (readonly [number, number])[], where: (t: number) => number, body = 1) {
  // Measure the line first, so equal times give equal distances.
  const ids = points.map((_, i) => i), cx = curve(ids, points.map((p) => p[0])), cz = curve(ids, points.map((p) => p[1])), steps = (points.length - 1) * 48;
  const far = [0], px = [cx(0)], pz = [cz(0)];
  for (let i = 1; i <= steps; i++) { const u = i / 48; px.push(cx(u)); pz.push(cz(u)); far.push(far[i - 1]! + Math.hypot(px[i]! - px[i - 1]!, pz[i]! - pz[i - 1]!)); }
  const long = far[steps]!;
  const at = (s: number): [number, number] => {
    if (s <= 0 || s >= long) { const e = s <= 0 ? 0 : steps, o = s <= 0 ? 1 : steps - 1, over = s <= 0 ? -s : s - long, d = Math.hypot(px[e]! - px[o]!, pz[e]! - pz[o]!) || 1; return [px[e]! + ((px[e]! - px[o]!) / d) * over, pz[e]! + ((pz[e]! - pz[o]!) / d) * over]; }
    let lo = 0, hi = steps;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (far[m]! <= s) lo = m; else hi = m; }
    const k = (s - far[lo]!) / (far[hi]! - far[lo]! || 1);
    return [px[lo]! + (px[hi]! - px[lo]!) * k, pz[lo]! + (pz[hi]! - pz[lo]!) * k];
  };
  const heading = (s: number, r: number) => { const a = at(s - r), b = at(s + r); return Math.atan2(a[0] - b[0], a[1] - b[1]); };
  const turn = (s: number) => { const d = heading(s + 3, 3) - heading(s - 3, 3); return Math.atan2(Math.sin(d), Math.cos(d)) / 6; };
  const e = 1 / 60, wide = 0.18;
  const v = (t: number) => (where(t + e) - where(t - e)) / (2 * e);
  const ride = (t: number): Ride => {
    const s = where(t), [x, z] = at(s), speed = v(t);
    // The springs answer a moment late, so the body leans and nods after the wheels.
    const push = (v(t - 0.12 + wide) - v(t - 0.12 - wide)) / (2 * wide), bend = turn(where(t - 0.1));
    return { x, z, yaw: heading(s, 2.4), speed, steer: clamp(turn(s + 2) * 6.2, -0.6, 0.6), pitch: clamp(push * 0.0032, -0.045, 0.045) * body, roll: clamp(-bend * speed * speed * 0.0021, -0.075, 0.075) * body };
  };
  return Object.assign(ride, { long, at });
}
