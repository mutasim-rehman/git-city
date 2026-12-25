/**
 * The cast. Every person is cut and sewn here: long-legged figures about eight
 * heads tall, dressed for a Pakistani street. A figure stands 2.05 units high at
 * the origin and faces +z, so its left hand is on +x. Each point remembers which
 * bone moves it and what it is made of; the shader in `People.tsx` does the rest.
 */
export const BONE = { body: 0, head: 1, leg: 2, arm: 3, skirt: 4, drape: 5, umbrella: 6, phone: 7, load: 8, bat: 9, ball: 10 } as const;
export const DYE = { top: 0, bottom: 1, skin: 2, hair: 3, accent: 4, shoe: 5, white: 6, dark: 7, trim: 8, ball: 9 } as const;
export const KIND = {
  cloth: 0, skirt: 1, sleeve: 2, baggy: 3, trouser: 4, skin: 5, face: 6, hair: 7, drape: 8, wrap: 9, felt: 10, vest: 11, leather: 12, plain: 13, canopy: 14, hivis: 15,
} as const;
export const LOOKS = ["kameez", "sadri", "elder", "dupatta", "braid", "youth", "office", "worker", "child", "courier", "courierCap"] as const;
export type Look = (typeof LOOKS)[number];
/** The cricket match in Crown Park. These never turn up on a street. */
export type Player = "cricketer" | "batter" | "umpire";

const { PI, sin, cos, abs, sign, max, min, round, hypot } = Math;
type V3 = [number, number, number];
/** Height, half width, half depth, then the middle of the ring and how far it stays open at the front. */
type Ring = [y: number, rx: number, rz: number, z?: number, x?: number, gap?: number];
type Tube = { arc?: [number, number]; square?: number; flute?: [count: number, depth: number, below: number]; lie?: boolean; closed?: boolean };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Head: height, half width, front, back. Row 6 is the line of the eyes. */
const SKULL: [number, number, number, number][] = [
  [1.786, 0.02, 0.056, 0.022], [1.793, 0.037, 0.079, 0.012], [1.813, 0.06, 0.089, -0.02], [1.84, 0.076, 0.09, -0.06], [1.868, 0.085, 0.089, -0.087],
  [1.9, 0.0915, 0.0885, -0.1], [1.922, 0.0935, 0.0885, -0.105], [1.95, 0.0945, 0.094, -0.107], [1.98, 0.092, 0.092, -0.105], [2.012, 0.081, 0.077, -0.093], [2.037, 0.056, 0.05, -0.066], [2.05, 0.008, 0, -0.012],
];
/** The surface of the head at an angle from the front, pushed out by `off`. `jaw` narrows the lower face. */
function skull(a: number, y: number, off = 0, jaw = 1): [number, number] {
  let i = 1;
  while (i < SKULL.length - 1 && SKULL[i]![0] < y) i++;
  const A = SKULL[i - 1]!, B = SKULL[i]!, t = min(1, max(0, (y - A[0]) / (B[0] - A[0])));
  const w = lerp(A[1], B[1], t) * (y < 1.9 ? lerp(jaw, 1, max(0, (y - 1.79) / 0.11)) : 1) + off, f = lerp(A[2], B[2], t) + off, b = lerp(A[3], B[3], t) - off;
  const s = sin(a), c = cos(a), x = w * sign(s) * abs(s) ** 0.88, mid = -0.012;
  return [x, c > 0 ? mid + (f - mid) * c ** 0.8 : mid + (mid - b) * -(abs(c) ** 0.9)];
}

export class Tailor {
  position: number[] = [];
  normal: number[] = [];
  tag: number[] = [];
  uv: number[] = [];
  index: number[] = [];
  private bone = 0;
  private dye = 0;
  private kind = 0;
  private side = 0;
  /** `small` figures are for the far end of the street: a few cuts that keep the outline and the colours. */
  constructor(readonly fine: boolean, readonly small = false) {}
  cut(bone: number, dye: number, kind: number, side = 0) {
    this.bone = bone; this.dye = dye; this.kind = kind; this.side = side;
    return this;
  }
  private add(x: number, y: number, z: number, u: number, v: number) {
    this.position.push(x, y, z);
    this.normal.push(0, 0, 0);
    this.tag.push(this.bone, this.dye, this.side, this.kind);
    this.uv.push(u, v);
    return this.position.length / 3 - 1;
  }
  private tri(a: number, b: number, c: number) {
    this.index.push(a, b, c);
    const p = this.position, n = this.normal;
    const ux = p[b * 3]! - p[a * 3]!, uy = p[b * 3 + 1]! - p[a * 3 + 1]!, uz = p[b * 3 + 2]! - p[a * 3 + 2]!;
    const vx = p[c * 3]! - p[a * 3]!, vy = p[c * 3 + 1]! - p[a * 3 + 1]!, vz = p[c * 3 + 2]! - p[a * 3 + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i * 3]! += nx; n[i * 3 + 1]! += ny; n[i * 3 + 2]! += nz; }
  }
  /** Join a grid of points. Both edges of a closed one share their normals, so no seam shows. */
  private weave(k: number, rows: number, cols: number, closed: boolean, flip = false) {
    for (let j = 0; j < rows - 1; j++)
      for (let i = 0; i < cols - 1; i++) {
        const a = k + j * cols + i, b = a + 1, c = a + cols, d = c + 1;
        if (flip) { this.tri(a, c, b); this.tri(b, c, d); } else { this.tri(a, b, c); this.tri(b, d, c); }
      }
    if (!closed) return;
    const n = this.normal;
    for (let j = 0; j < rows; j++)
      for (let x = 0; x < 3; x++) {
        const p = (k + j * cols) * 3 + x, q = p + (cols - 1) * 3, s = n[p]! + n[q]!;
        n[p] = n[q] = s;
      }
  }
  /** Skin a stack of ellipses. Angle 0 is the front; u runs from -0.5 to 0.5 round the body. */
  tube(rings: Ring[], segs = 10, o: Tube = {}) {
    let rows = rings[0]![0] > rings[rings.length - 1]![0] ? [...rings].reverse() : rings;
    if (!this.fine) {
      segs = max(4, round(segs * (this.small ? 0.34 : 0.5)));
      if (this.small && rows.length > 4) { const n = rows.length - 1; rows = [rows[0]!, rows[round(n * 0.36)]!, rows[round(n * 0.72)]!, rows[n]!]; }
      else if (rows.length > 4) rows = rows.filter((_, i) => i === 0 || i === rows.length - 1 || i % 2 === (rows.length > 6 ? 0 : 1));
    }
    const k = this.position.length / 3, cols = segs + 1, power = 2 / (o.square ?? 2), [from, to] = o.arc ?? [-PI, PI];
    for (const [y, rx, rz, z = 0, x = 0, gap = 0] of rows)
      for (let i = 0; i < cols; i++) {
        const t = i / segs, a = gap ? lerp(gap, 2 * PI - gap, t) : lerp(from, to, t), s = sin(a), c = cos(a);
        let r = 1;
        if (o.flute && this.fine) r += o.flute[1] * max(0, min(1, (o.flute[2] - y) / 0.3)) * cos(a * o.flute[0] + 0.6);
        const X = x + rx * r * sign(s) * abs(s) ** power, Z = z + rz * r * sign(c) * abs(c) ** power, u = a / (2 * PI);
        if (o.lie) this.add(X, Z, y, u, y);
        else this.add(X, y, Z, gap && u > 0.5 ? u - 1 : u, y);
      }
    this.weave(k, rows.length, cols, !o.arc && !rows.some((r) => r[5]) , o.lie);
    return this;
  }
  ball(x: number, y: number, z: number, w: number, h: number, d: number, segs = 8) {
    const rows: Ring[] = [], n = this.fine ? 5 : 3;
    for (let i = 0; i <= n; i++) {
      const a = -PI / 2 + (PI * i) / n;
      rows.push([y + h * sin(a), max(0.002, w * cos(a)), max(0.002, d * cos(a)), z, x]);
    }
    const fine = this.fine;
    this.tube(fine ? rows : rows.slice(0, 4), segs);
    return this;
  }
  /** Cloth hung along a path. Each stop is its middle and half its width sideways. u runs across, v along. */
  hang(stops: { at: V3; half: V3; puff?: V3 }[], cols = 4, pleat = 0.012) {
    if (!this.fine) { cols = this.small ? 1 : 2; if (stops.length > 4) stops = stops.filter((_, i) => i === 0 || i === stops.length - 1 || i % 2 === 0); }
    const k = this.position.length / 3;
    stops.forEach(({ at, half, puff = [0, 0, 0] }, j) => {
      const v = j / (stops.length - 1);
      for (let i = 0; i <= cols; i++) {
        const t = (i / cols) * 2 - 1, b = (1 - t * t) + (i % 2 ? pleat / 0.02 : 0) * 0.35;
        this.add(at[0] + half[0] * t + puff[0] * b, at[1] + half[1] * t + puff[1] * b, at[2] + half[2] * t + puff[2] * b, t, v);
      }
    });
    this.weave(k, stops.length, cols + 1, false);
    return this;
  }
  /** Flat facets, for noses, fringes and folds. Points anticlockwise from outside. */
  facet(points: V3[], faces: [number, number, number][], u = -9, v = 0) {
    for (const f of faces) {
      const k = f.map((i) => this.add(...points[i]!, u, v));
      this.tri(k[0]!, k[1]!, k[2]!);
    }
    return this;
  }
  /** A rounded block: bags, soles, trays. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, segs = 10, square = 4) {
    const e = 0.86;
    return this.tube([[y - h, 0.005, 0.005, z, x], [y - h, w * e, d * e, z, x], [y - h * 0.8, w, d, z, x], [y + h * 0.8, w, d, z, x], [y + h, w * e, d * e, z, x], [y + h, 0.005, 0.005, z, x]], segs, { square });
  }
  /** A thin bar between two points. */
  bar(a: V3, b: V3, r: number) {
    const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(x, y, z) || 1;
    let ux = z / l, uz = -x / l;
    const m = hypot(ux, uz);
    if (m < 0.05) { ux = 1; uz = 0; } else { ux /= m; uz /= m; }
    const vx = (y / l) * uz, vy = (z / l) * ux - (x / l) * uz, vz = -(y / l) * ux, k = this.position.length / 3;
    for (const p of [a, b]) for (let i = 0; i <= 3; i++) {
      const t = (i / 3) * 2 * PI, c = cos(t) * r, s = sin(t) * r;
      this.add(p[0] + ux * c + vx * s, p[1] + vy * s, p[2] + uz * c + vz * s, -9, 0);
    }
    this.weave(k, 2, 4, true);
    return this;
  }
  /** A cap of hair or cloth that hugs the head from a lower edge up to the crown. */
  cap(lower: (a: number) => number, o: { vol: number; cols?: number; jag?: number; arc?: [number, number]; edge?: number; peak?: number; steps?: number[] }) {
    const cols = this.fine ? o.cols ?? 16 : this.small ? 5 : 8, [from, to] = o.arc ?? [-PI, PI], steps = o.steps ?? (this.fine ? [0, 0.22, 0.48, 0.74, 0.93, 1] : [0, 0.5, 1]), k = this.position.length / 3;
    for (const s of steps)
      for (let i = 0; i <= cols; i++) {
        const a = lerp(from, to, i / cols), spike = i % 2 && this.fine ? o.jag ?? 0 : 0, lo = lower(a) - spike, top = 2.05;
        const y = lerp(lo, top, s), off = o.vol * lerp(o.edge ?? 0.55, 1, min(1, s * 3)) + spike * 0.35 * (1 - s);
        const [x, z] = s >= 1 ? [0, -0.012] : skull(a, min(2.046, max(1.79, y)), off);
        this.add(x, y + s * s * (o.vol + (o.peak ?? 0)), z, a / (2 * PI), y);
      }
    this.weave(k, steps.length, cols + 1, !o.arc);
    return this;
  }
  /** One blade of hair: from the scalp at one angle to a tip at another. */
  lock(a0: number, y0: number, a1: number, y1: number, wide: number, out = 0.02) {
    if (!this.fine) return this;
    const at = (a: number, y: number, off: number): V3 => { const [x, z] = skull(a, min(2.045, y), off); return [x, y, z]; };
    const p = [at(a0 - wide, y0, out * 0.4), at(a0, y0 + 0.006, out * 1.3), at(a0 + wide, y0, out * 0.4), at(lerp(a0, a1, 0.55) - wide * 0.7, lerp(y0, y1, 0.5), out * 0.9), at(lerp(a0, a1, 0.55), lerp(y0, y1, 0.5), out * 1.7), at(lerp(a0, a1, 0.55) + wide * 0.7, lerp(y0, y1, 0.5), out * 0.9), at(a1, y1, out * 0.7)];
    return this.facet(p, [[3, 1, 0], [3, 4, 1], [4, 2, 1], [4, 5, 2], [6, 4, 3], [6, 5, 4]], 0.1, 2);
  }
  done() {
    const n = this.normal;
    for (let i = 0; i < n.length; i += 3) {
      const l = hypot(n[i]!, n[i + 1]!, n[i + 2]!) || 1;
      n[i]! /= l; n[i + 1]! /= l; n[i + 2]! /= l;
    }
    return { position: Float32Array.from(this.position), normal: Float32Array.from(n), tag: Float32Array.from(this.tag), uv: Float32Array.from(this.uv), index: Uint16Array.from(this.index), triangles: this.index.length / 3 };
  }
}

/* ---- the body ---- */
function head(t: Tailor, woman: boolean, big = 1) {
  const jaw = woman ? 0.86 : 1.02;
  // Neck, a little forward of the spine.
  t.cut(BONE.head, DYE.skin, KIND.skin).tube([[1.63, 0.06, 0.062, -0.014], [1.71, woman ? 0.043 : 0.053, woman ? 0.047 : 0.057, -0.012], [1.81, woman ? 0.045 : 0.056, 0.058, -0.006]], 8);
  t.cut(BONE.head, DYE.skin, KIND.face);
  const from = t.position.length;
  const rows = t.fine ? SKULL.map((r) => r[0]) : t.small ? [1.786, 1.85, 1.97, 2.05] : [1.786, 1.813, 1.868, 1.95, 2.012, 2.05], cols = t.fine ? 16 : t.small ? 5 : 8, k = t.position.length / 3;
  for (const y of rows)
    for (let i = 0; i <= cols; i++) {
      const a = -PI + (2 * PI * i) / cols, [x, z] = skull(a, y, 0, jaw), side = abs(a) > PI / 2 ? 0.45 + (abs(a) - PI / 2) * 0.4 : abs(x) / 0.21;
      (t as unknown as { add: (x: number, y: number, z: number, u: number, v: number) => number }).add(x, y, z, 0.5 + sign(x || 1) * side, (y - 1.788) / 0.262);
    }
  (t as unknown as { weave: (k: number, r: number, c: number, closed: boolean) => void }).weave(k, rows.length, cols + 1, true);
  if (t.fine) {
    // The nose is a few cut planes: that is what gives a face its shadow.
    const w = woman ? 0.0135 : 0.018, out = woman ? 0.111 : 0.12;
    t.cut(BONE.head, DYE.skin, KIND.skin).facet(
      [[0, 1.93, 0.088], [0, 1.873, out], [-w, 1.862, 0.09], [w, 1.862, 0.09], [0, 1.857, 0.094], [-w * 0.62, 1.918, 0.084], [w * 0.62, 1.918, 0.084]],
      [[0, 5, 1], [5, 2, 1], [0, 1, 6], [6, 1, 3], [2, 4, 1], [4, 3, 1]],
    );
    for (const s of [-1, 1]) t.ball(s * 0.095, 1.9, -0.014, 0.012, 0.034, 0.02, 6);
  }
  if (big !== 1) for (let i = from; i < t.position.length; i += 3) grow(t, i, big);
}
function grow(t: Tailor, i: number, big: number) {
  t.position[i]! *= big;
  t.position[i + 1] = 1.765 + (t.position[i + 1]! - 1.765) * big;
  t.position[i + 2]! *= big;
}
function hands(t: Tailor, x: number) {
  if (t.small) return;
  for (const s of [-1, 1]) {
    t.cut(BONE.arm, DYE.skin, KIND.skin, s).tube([[1.07, 0.027, 0.03, 0, s * x], [1.02, 0.024, 0.031, 0.002, s * x], [0.975, 0.024, 0.043, 0.008, s * x], [0.915, 0.019, 0.04, 0.014, s * (x - 0.004)], [0.868, 0.012, 0.026, 0.022, s * (x - 0.012)], [0.85, 0.003, 0.006, 0.026, s * (x - 0.016)]], 7);
    if (t.fine) t.bar([s * (x - 0.006), 0.995, 0.036], [s * (x - 0.014), 0.932, 0.066], 0.0125);
  }
}
type SleeveCut = { dye?: number; to?: number; loose?: number; x?: number; kind?: number };
/** Sleeves, cut long and a little loose. The elbow bends in the shader. */
function sleeves(t: Tailor, { dye = DYE.top, to = 1.045, loose = 1, x = 0.218, kind = KIND.sleeve }: SleeveCut = {}) {
  const top = x - 0.03;
  for (const s of [-1, 1]) {
    const rings: Ring[] = [[1.668, 0.008, 0.02, -0.01, s * (top - 0.058)], [1.657, 0.038, 0.05, -0.008, s * (top - 0.04)], [1.622, 0.057, 0.066, -0.005, s * (top - 0.014)], [1.56, 0.062 * loose, 0.071 * loose, -0.001, s * (top - 0.002)], [1.46, 0.059 * loose, 0.066 * loose, 0.001, s * (top + 0.009)], [1.36, 0.054 * loose, 0.06 * loose, 0.001, s * (x - 0.01)]];
    if (to < 1.3) rings.push([1.29, 0.054 * loose, 0.06 * loose, -0.003, s * (x - 0.006)], [1.21, 0.051 * loose, 0.056 * loose, 0, s * (x - 0.003)], [lerp(1.21, to, 0.6), 0.047 * loose, 0.052 * loose, 0.001, s * x]);
    rings.push([to, 0.046 * loose, 0.052 * loose, 0.002, s * x], [to + 0.004, 0.032, 0.036, 0.002, s * x]);
    t.cut(BONE.arm, dye, kind, s).tube(rings, 8);
    if (to > 1.3) t.cut(BONE.arm, DYE.skin, KIND.skin, s).tube([[1.42, 0.04, 0.045, 0, s * (x - 0.01)], [1.3, 0.037, 0.041, 0, s * (x - 0.006)], [1.22, 0.036, 0.041, 0.002, s * (x - 0.002)], [1.06, 0.026, 0.03, 0.001, s * x]], 7);
  }
  hands(t, x);
}
/** Trunk rings for a shirt. `wide` is the shoulder half width. */
function trunk(woman: boolean, off = 0, low = 1.0): Ring[] {
  const w = woman ? [0.178, 0.156, 0.136, 0.168, 0.188] : [0.202, 0.187, 0.168, 0.173, 0.182], g = (v: number) => v + off;
  return [
    [low, g(w[4]!) + (low < 1 ? 0.016 : 0), g(0.128) + (low < 1 ? 0.02 : 0), -0.002], [1.12, g(w[3]!), g(0.121), 0], [1.24, g(w[2]!), g(0.11), 0.002], [1.36, g(w[1]! * 0.98), g(0.117), 0.008],
    [1.47, g(w[1]!), g(woman ? 0.132 : 0.128), woman ? 0.016 : 0.01], [1.56, g(w[0]! * 0.96), g(0.12), 0.003], [1.622, g(w[0]! * 0.88), g(0.102), -0.006], [1.662, g(w[0]! * 0.62), g(0.08), -0.013], [1.69, g(w[0]! * 0.4), g(0.068), -0.014], [1.704, g(0.062), g(0.06), -0.013],
  ];
}
/** The lower half of a kameez: a front and a back panel, slit at the sides so each follows a leg. */
function skirt(t: Tailor, hem: number, flare: number, woman: boolean, dye: number = DYE.top, whole = false) {
  const hip = woman ? 0.1735 : 0.1765, row = (y: number): Ring => {
    const k = (1.09 - y) / (1.09 - hem);
    return [y, lerp(hip, flare, min(1, k * 1.5) ** 0.75 * 0.72 + k * 0.28), lerp(0.1235, flare * 0.76, min(1, k * 1.5) ** 0.75 * 0.72 + k * 0.28), -0.002];
  };
  const steps = [1.09, 1.0, lerp(1.0, hem, 0.3), lerp(1.0, hem, 0.66), hem], rows = steps.map(row), lip = row(hem);
  rows.push([hem + 0.012, lip[1] - 0.02, lip[2] - 0.02, lip[3]]);
  t.cut(BONE.skirt, dye, KIND.skirt);
  const first = t.uv.length, flute: Tube["flute"] = [whole ? 9 : 5, whole ? 0.07 : 0.045, 0.95];
  if (whole) t.tube(rows, 18, { flute });
  else for (const [a, b] of [[-PI * 0.485, PI * 0.485], [PI * 0.515, PI * 1.485]] as const) t.tube(rows, 9, { arc: [a, b], flute, square: 2.25 });
  // Height above the hem, for the border.
  for (let i = first + 1; i < t.uv.length; i += 2) t.uv[i]! -= hem;
}
/** Shalwar: full in the leg and gathered at the ankle. */
function shalwar(t: Tailor, full = 1) {
  for (const s of [-1, 1]) {
    const x = s * 0.098;
    t.cut(BONE.leg, DYE.bottom, KIND.baggy, s).tube([[1.04, 0.07, 0.085, 0, x * 0.9], [0.88, 0.082, 0.1, -0.002, x * 0.95], [0.72, 0.09 * full, 0.106 * full, -0.002, x], [0.56, 0.1 * full, 0.112 * full, 0, x], [0.42, 0.106 * full, 0.119 * full, -0.008, x], [0.28, 0.102 * full, 0.114 * full, -0.008, x], [0.175, 0.088 * full, 0.098 * full, -0.004, x], [0.125, 0.056, 0.064, 0, x], [0.108, 0.058, 0.068, 0, x], [0.106, 0.03, 0.03, 0, x]], 9, { flute: [6, 0.05, 0.4] });
  }
}
function trousers(t: Tailor, slim = 1, dye: number = DYE.bottom) {
  t.cut(BONE.body, dye, KIND.trouser).tube([[0.93, 0.06, 0.08], [0.95, 0.17, 0.122, -0.004], [1.08, 0.176, 0.12, 0], [1.1, 0.12, 0.09]], 10);
  for (const s of [-1, 1]) {
    const x = s * 0.096;
    t.cut(BONE.leg, dye, KIND.trouser, s).tube([[1.03, 0.09, 0.115, -0.004, x], [0.86, 0.09 * slim, 0.108 * slim, 0, x], [0.68, 0.077 * slim, 0.092 * slim, 0.003, x], [0.56, 0.069 * slim, 0.08 * slim, 0.004, x], [0.44, 0.068 * slim, 0.08 * slim, -0.01, x], [0.28, 0.062 * slim, 0.072 * slim, -0.008, x], [0.12, 0.062 * slim, 0.074 * slim, 0, x], [0.075, 0.066 * slim, 0.082 * slim, 0.006, x], [0.078, 0.03, 0.03, 0, x]], 8);
  }
}
/** Shoes are lofted along their length: heel, instep, ball and toe. */
function shoes(t: Tailor, kind: "sandal" | "shoe" | "trainer" | "slipper" | "boot") {
  for (const s of [-1, 1]) {
    const x = s * 0.1, dye = kind === "trainer" ? DYE.accent : kind === "slipper" ? DYE.trim : kind === "boot" ? DYE.white : DYE.shoe;
    if (t.small) { t.cut(BONE.leg, dye, KIND.leather, s).tube([[-0.075, 0.03, 0.03, 0.04, x], [0.05, 0.05, 0.05, 0.05, x], [0.21, 0.03, 0.02, 0.03, x]], 8, { lie: true }); continue; }
    if (kind === "sandal" || kind === "slipper") {
      t.cut(BONE.leg, DYE.skin, KIND.skin, s).tube([[-0.065, 0.005, 0.005, 0.05, x], [-0.055, 0.036, 0.034, 0.055, x], [0.02, 0.04, 0.04, 0.066, x], [0.1, 0.048, 0.024, 0.045, x], [0.165, 0.042, 0.016, 0.036, x], [0.185, 0.006, 0.004, 0.032, x]], 8, { lie: true });
      t.tube([[0.03, 0.036, 0.042, 0, x], [0.13, 0.038, 0.044, -0.004, x]], 7);
      t.cut(BONE.leg, dye, KIND.leather, s).tube([[-0.08, 0.02, 0.012, 0.014, x], [-0.07, 0.043, 0.014, 0.014, x], [0.02, 0.045, 0.014, 0.014, x], [0.12, 0.057, 0.014, 0.014, x], [0.19, 0.045, 0.014, 0.014, x], [0.212, 0.012, 0.01, 0.015, x]], 8, { lie: true, square: 3 });
      if (kind === "sandal") t.tube([[0.04, 0.05, 0.044, 0.05, x], [0.075, 0.056, 0.045, 0.036, x], [0.125, 0.055, 0.035, 0.03, x]], 8, { lie: true, arc: [-1.7, 1.7] });
      else t.tube([[0.06, 0.053, 0.045, 0.036, x], [0.14, 0.054, 0.034, 0.028, x], [0.205, 0.02, 0.016, 0.022, x]], 8, { lie: true, arc: [-1.8, 1.8] });
      continue;
    }
    t.cut(BONE.leg, dye, KIND.leather, s).tube([[-0.075, 0.006, 0.01, 0.055, x], [-0.068, 0.04, 0.042, 0.06, x], [0.0, 0.045, 0.055, 0.07, x], [0.06, 0.048, 0.04, 0.056, x], [0.13, 0.053, 0.026, 0.044, x], [0.19, 0.043, 0.02, 0.038, x], [0.215, 0.008, 0.006, 0.032, x]], 8, { lie: true });
    t.cut(BONE.leg, kind === "trainer" ? DYE.white : DYE.dark, KIND.plain, s).tube([[-0.08, 0.018, 0.013, 0.014, x], [-0.07, 0.046, 0.015, 0.015, x], [0.12, 0.059, 0.015, 0.015, x], [0.2, 0.044, 0.015, 0.015, x], [0.223, 0.012, 0.011, 0.016, x]], 8, { lie: true, square: 3 });
  }
}

/* ---- heads of hair and hats ---- */
const temple = (front: number, ear: number, nape: number) => (a: number) => {
  const d = abs(a);
  return d < 0.75 ? front - 0.008 * cos(d * 4) : d < 1.35 ? lerp(front, ear, ((d - 0.75) / 0.6) ** 1.5) : d < 1.75 ? ear : lerp(ear, nape, min(1, (d - 1.75) / 0.7));
};
function hairShort(t: Tailor) {
  t.cut(BONE.head, DYE.hair, KIND.hair).cap(temple(2.004, 1.9, 1.815), { vol: 0.02, jag: 0.006 });
  // Combed across from a side parting.
  for (const [a, y, b, z, w] of [[-0.35, 2.03, -0.78, 1.985, 0.2], [0.0, 2.034, -0.42, 1.986, 0.2], [0.35, 2.03, 0.02, 1.99, 0.2], [0.62, 2.02, 0.72, 1.975, 0.16]] as const) t.lock(a, y, b, z, w, 0.02);
}
function hairWild(t: Tailor) {
  t.cut(BONE.head, DYE.hair, KIND.hair).cap(temple(2.0, 1.885, 1.79), { vol: 0.034, jag: 0.018, peak: 0.004 });
  for (const [a, y, b, z, w, o] of [[-0.7, 2.035, -1.0, 1.935, 0.22, 0.03], [-0.38, 2.045, -0.5, 1.945, 0.2, 0.034], [-0.05, 2.045, -0.2, 1.955, 0.18, 0.036], [0.25, 2.045, 0.12, 1.94, 0.2, 0.034], [0.6, 2.04, 0.68, 1.95, 0.22, 0.03], [1.3, 2.02, 1.45, 1.89, 0.2, 0.03], [-1.35, 2.02, -1.5, 1.88, 0.2, 0.03], [2.2, 1.95, 2.35, 1.79, 0.22, 0.03], [-2.2, 1.95, -2.4, 1.785, 0.22, 0.03], [3.0, 1.95, 3.05, 1.775, 0.2, 0.034]] as const) t.lock(a, y, b, z, w, o);
}
function beard(t: Tailor, long: number) {
  const cols = t.fine ? 10 : 5, k = t.position.length / 3, raw = t as unknown as { add: (x: number, y: number, z: number, u: number, v: number) => number; weave: (k: number, r: number, c: number, closed: boolean) => void };
  t.cut(BONE.head, DYE.hair, KIND.hair);
  for (const s of [0, 0.4, 0.75, 1])
    for (let i = 0; i <= cols; i++) {
      const a = lerp(-1.5, 1.5, i / cols), d = abs(a) / 1.5, top = lerp(1.834, 1.9, d ** 1.6), low = 1.79 - long * (1 - d * d), y = lerp(low, top, s);
      const [x, z] = skull(a, max(1.8, y), lerp(0.02, 0.006, s)), draw = y < 1.8 ? 1 - (1.8 - y) * 3.2 : 1;
      raw.add(x * draw, y, z * lerp(1, draw, 0.25) + (y < 1.8 ? 0.004 : 0), a / 6.28, y);
    }
  raw.weave(k, 4, cols + 1, false);
}
function pakol(t: Tailor, dye: number) {
  t.cut(BONE.head, dye, KIND.felt).tube([[1.985, 0.1, 0.106, -0.008], [1.982, 0.118, 0.126, -0.01], [2.0, 0.127, 0.135, -0.01], [2.02, 0.124, 0.132, -0.01], [2.03, 0.112, 0.12, -0.01], [2.036, 0.119, 0.127, -0.01], [2.054, 0.118, 0.126, -0.012], [2.066, 0.1, 0.108, -0.012], [2.07, 0.01, 0.01, -0.012]], 14);
}
function skullcap(t: Tailor) {
  t.cut(BONE.head, DYE.white, KIND.felt).tube([[1.99, 0.09, 0.1, -0.012], [1.99, 0.099, 0.108, -0.012], [2.03, 0.096, 0.105, -0.013], [2.062, 0.072, 0.08, -0.014], [2.075, 0.01, 0.01, -0.014]], 12);
}
function turban(t: Tailor, dye: number) {
  t.cut(BONE.head, dye, KIND.wrap).tube([[1.975, 0.092, 0.1, -0.01], [1.972, 0.114, 0.124, -0.012], [1.995, 0.13, 0.142, -0.014], [2.025, 0.139, 0.151, -0.018], [2.055, 0.135, 0.147, -0.02], [2.082, 0.114, 0.125, -0.02], [2.1, 0.075, 0.084, -0.02], [2.106, 0.01, 0.01, -0.02]], 14, { flute: [3, 0.035, 2.4] });
  // The starched crest, and a tail that hangs down the back.
  t.cut(BONE.head, dye, KIND.drape).hang([{ at: [0.045, 2.07, -0.02], half: [0.03, 0.006, 0.012] }, { at: [0.062, 2.15, -0.03], half: [0.066, 0.012, 0.02] }, { at: [0.078, 2.2, -0.045], half: [0.09, 0.012, 0.024] }], 6, 0.02);
  t.cut(BONE.drape, dye, KIND.drape).hang([{ at: [-0.03, 1.99, -0.15], half: [0.05, 0, 0] }, { at: [-0.042, 1.87, -0.178], half: [0.054, 0, 0] }, { at: [-0.06, 1.74, -0.196], half: [0.062, 0, 0] }], 4);
}
/** A long scarf worn over the hair, round the shoulders and down the back. */
function headscarf(t: Tailor) {
  t.cut(BONE.head, DYE.hair, KIND.hair).cap((a) => (abs(a) < 0.12 ? 2.022 : lerp(2.018, 1.9, min(1, (abs(a) - 0.12) / 1.2) ** 1.3)), { vol: 0.012, arc: [-1.55, 1.55], cols: 12, steps: [0, 0.4, 0.8, 1] });
  t.cut(BONE.head, DYE.accent, KIND.drape).tube([[1.755, 0.118, 0.112, -0.022, 0, 0.5], [1.82, 0.121, 0.128, -0.028, 0, 0.74], [1.9, 0.12, 0.13, -0.028, 0, 0.84], [1.97, 0.115, 0.126, -0.026, 0, 0.78], [2.025, 0.098, 0.108, -0.02, 0, 0.62], [2.062, 0.062, 0.072, -0.018, 0, 0.4], [2.078, 0.01, 0.01, -0.018, 0, 0.2]], 14);
  t.cut(BONE.body, DYE.accent, KIND.drape).tube([[1.43, 0.226, 0.166, 0.006], [1.44, 0.234, 0.174, 0.006], [1.55, 0.237, 0.158, 0.002], [1.64, 0.215, 0.132, -0.006], [1.7, 0.15, 0.112, -0.012], [1.775, 0.112, 0.106, -0.016]], 14, { flute: [7, 0.05, 1.75] });
  t.cut(BONE.drape, DYE.accent, KIND.drape).hang([{ at: [0.12, 1.66, -0.1], half: [0.09, -0.01, -0.01] }, { at: [0.12, 1.45, -0.175], half: [0.105, 0, 0] }, { at: [0.11, 1.2, -0.18], half: [0.11, 0, 0] }, { at: [0.105, 0.98, -0.19], half: [0.116, 0, 0] }, { at: [0.1, 0.78, -0.2], half: [0.12, 0, 0] }], 6);
  t.hang([{ at: [-0.13, 1.5, 0.15], half: [-0.06, 0, 0] }, { at: [-0.13, 1.3, 0.165], half: [-0.068, 0, 0] }, { at: [-0.125, 1.1, 0.17], half: [-0.074, 0, 0] }, { at: [-0.12, 0.93, 0.18], half: [-0.078, 0, 0] }].map((s) => ({ ...s, half: [-s.half[0], s.half[1], s.half[2]] as V3, at: s.at as V3 })), 4);
}
function plait(t: Tailor) {
  t.cut(BONE.head, DYE.hair, KIND.hair).cap((a) => (abs(a) < 0.15 ? 2.018 : abs(a) < 1.45 ? lerp(2.012, 1.89, ((abs(a) - 0.15) / 1.3) ** 1.2) : lerp(1.89, 1.81, min(1, (abs(a) - 1.45) / 0.8))), { vol: 0.02 });
  for (const s of [-1, 1]) t.lock(s * 0.25, 2.035, s * 1.12, 1.885, 0.16, 0.022);
  // A knot at the nape turns with the head. The plait below it lies on the back, however the head is held.
  t.tube([[1.69, 0.032, 0.026, -0.1], [1.735, 0.05, 0.038, -0.106], [1.8, 0.056, 0.042, -0.106], [1.86, 0.05, 0.034, -0.098]], 8);
  const rope: Ring[] = [];
  for (let i = 0; i <= (t.fine ? 12 : 5); i++) {
    const k = i / (t.fine ? 12 : 5), y = lerp(1.725, 1.3, k), r = lerp(0.044, 0.026, k) * (i % 2 ? 1 : 0.72);
    rope.push([y, r, r * 0.8, lerp(-0.102, -0.158, min(1, k * 3)), 0.014 * (i % 2 ? 1 : -1)]);
  }
  rope.push([1.265, 0.027, 0.022, -0.158], [1.235, 0.006, 0.006, -0.158]);
  t.cut(BONE.drape, DYE.hair, KIND.hair).tube(rope, 6);
  // Dupatta worn loose: a low curve across the chest and both ends down the back.
  t.cut(BONE.body, DYE.accent, KIND.drape).tube([[1.5, 0.15, 0.148, 0.012], [1.56, 0.175, 0.15, 0.006], [1.62, 0.18, 0.13, -0.002], [1.68, 0.15, 0.105, -0.012], [1.7, 0.12, 0.085, -0.014]], 14, { flute: [6, 0.045, 1.8] });
  for (const s of [-1, 1]) t.cut(BONE.drape, DYE.accent, KIND.drape).hang([{ at: [s * 0.13, 1.67, -0.085], half: [0.055, -s * 0.01, 0] }, { at: [s * 0.132, 1.48, -0.155], half: [0.062, 0, 0] }, { at: [s * 0.13, 1.25, -0.16], half: [0.068, 0, 0] }, { at: [s * 0.128, 1.02 + s * 0.05, -0.172], half: [0.074, 0, 0] }], 4);
}

/** Where the front of the trunk is at a given height and distance from the middle. */
function chest(x: number, y: number, off: number) {
  const r = trunk(false);
  let i = 1;
  while (i < r.length - 1 && r[i]![0] < y) i++;
  const A = r[i - 1]!, B = r[i]!, k = min(1, max(0, (y - A[0]) / (B[0] - A[0]))), rx = lerp(A[1], B[1], k), rz = lerp(A[2], B[2], k), z = lerp(A[3]!, B[3]!, k);
  return z + rz * Math.sqrt(max(0.05, 1 - (x / rx) ** 2)) + off;
}
/** Flat cloth on the chest: rows of height, left edge and right edge. */
function panel(t: Tailor, rows: [y: number, from: number, to: number][], off: number) {
  const pts: V3[] = [], faces: [number, number, number][] = [];
  rows.forEach(([y, a, b]) => { for (const x of [a, (a + b) / 2, b]) pts.push([x, y, chest(x, y, off)]); });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 2; i++) { const k = j * 3 + i; faces.push([k, k + 1, k + 3], [k + 1, k + 4, k + 3]); }
  t.facet(pts, faces);
}

/* ---- whole outfits ---- */
function sadri(t: Tailor, dye: number, low = 1.0) {
  const rings = trunk(false, 0.019, low).slice(0, 8), open = [0.1, 0.09, 0.08, 0.08, 0.16, 0.36, 0.6, 0.95];
  t.cut(BONE.body, dye, KIND.vest).tube(rings.map(([y, x, z, m], i) => [y, y > 1.6 ? x * 0.95 : x, z, m, 0, open[i]!] as Ring), 18, { square: 2.25 });
}
function bag(t: Tailor, side: number, dye: number) {
  t.cut(BONE.body, dye, KIND.leather).block(side * 0.235, 1.0, -0.06, 0.045, 0.1, 0.13, 8);
  t.bar([side * 0.23, 1.1, 0.02], [side * 0.12, 1.42, 0.142], 0.011).bar([side * 0.12, 1.42, 0.142], [-side * 0.13, 1.685, 0.03], 0.011);
  t.bar([side * 0.23, 1.1, -0.13], [side * 0.06, 1.42, -0.145], 0.011).bar([side * 0.06, 1.42, -0.145], [-side * 0.13, 1.685, -0.03], 0.011);
}
function props(t: Tailor) {
  // Umbrella: folded to nothing unless it rains.
  t.cut(BONE.umbrella, DYE.accent, KIND.canopy);
  const at = [0.1, 0.1] as const, canopy: Ring[] = [[2.27, 0.6, 0.6, at[1], at[0]], [2.36, 0.52, 0.52, at[1], at[0]], [2.45, 0.34, 0.34, at[1], at[0]], [2.51, 0.14, 0.14, at[1], at[0]], [2.525, 0.01, 0.01, at[1], at[0]]];
  t.tube(canopy, 16, { flute: [8, 0.05, 2.7] });
  t.cut(BONE.umbrella, DYE.dark, KIND.plain).bar([0.135, 1.36, 0.33], [0.1, 2.56, 0.1], 0.009);
  if (!t.fine) return;
  t.cut(BONE.phone, DYE.dark, KIND.plain, -1).block(-0.218, 0.885, 0.05, 0.034, 0.068, 0.006, 8);
}
function load(t: Tailor) {
  // A flat basket of oranges, carried on a cloth ring.
  t.cut(BONE.load, DYE.accent, KIND.wrap).tube([[2.05, 0.07, 0.07, -0.01], [2.075, 0.09, 0.09, -0.01], [2.1, 0.07, 0.07, -0.01]], 10);
  t.cut(BONE.load, DYE.shoe, KIND.wrap).tube([[2.1, 0.01, 0.01, -0.01], [2.1, 0.22, 0.22, -0.01], [2.2, 0.29, 0.29, -0.01], [2.21, 0.27, 0.27, -0.01], [2.15, 0.02, 0.02, -0.01]], 14);
  t.cut(BONE.load, DYE.trim, KIND.plain);
  for (const [x, z, y] of [[0, 0, 2.25], [0.13, 0.05, 2.2], [-0.12, 0.08, 2.2], [0.04, -0.14, 2.2], [-0.09, -0.1, 2.2], [0.06, 0.14, 2.2]] as const) t.ball(x, y, z - 0.01, 0.062, 0.058, 0.062, 7);
}

/* ---- the cricket match ---- */
/** Where the bat is held in front of the body, before any swing. The shader knows the same point. */
const GRIP: V3 = [0, 1.06, 0.34];
/** Whites, with a sleeveless jumper in the trim colour. */
function whites(t: Tailor) {
  shoes(t, "boot");
  trousers(t, 1.08);
  t.cut(BONE.body, DYE.top, KIND.cloth).tube(trunk(false), 14, { square: 2.25 });
  t.cut(BONE.body, DYE.trim, KIND.felt).tube(trunk(false, 0.016, 0.96).slice(0, 8).map(([y, x, z, m], i) => [y, y > 1.6 ? x * 0.9 : x, z, m, 0, [0.001, 0.001, 0.001, 0.001, 0.05, 0.22, 0.44, 0.78][i]!] as Ring), 18, { square: 2.25 });
  // The welt at the hip.
  t.cut(BONE.body, DYE.accent, KIND.plain).tube([[0.945, 0.2, 0.148, -0.002], [0.99, 0.207, 0.154, -0.002], [1.0, 0.196, 0.144, -0.002]], 14, { square: 2.25 });
  sleeves(t, { loose: 1.1 });
  t.cut(BONE.body, DYE.top, KIND.plain).tube([[1.685, 0.078, 0.076, -0.013], [1.728, 0.07, 0.07, -0.01], [1.72, 0.05, 0.05, -0.01]], 10);
  head(t, false);
}
/** A soft club cap with a stiff peak. */
function clubCap(t: Tailor) {
  t.cut(BONE.head, DYE.accent, KIND.felt).tube([[1.985, 0.1, 0.106, -0.01], [1.984, 0.114, 0.12, -0.012], [2.02, 0.12, 0.128, -0.016], [2.055, 0.11, 0.118, -0.018], [2.082, 0.076, 0.084, -0.016], [2.094, 0.01, 0.01, -0.014]], 12);
  t.tube([[1.982, 0.05, 0.06, 0.08], [1.977, 0.094, 0.115, 0.09], [1.99, 0.094, 0.115, 0.086], [2.0, 0.05, 0.05, 0.08]], 10, { arc: [-1.6, 1.6] });
  t.ball(0, 2.096, -0.014, 0.014, 0.01, 0.014, 5);
}
function ballInHand(t: Tailor) {
  t.cut(BONE.ball, DYE.ball, KIND.plain, -1).ball(-0.21, 0.9, 0.045, 0.05, 0.05, 0.05, 6);
}
/** Pads, gloves, a helmet with a grille, and the bat. */
function armour(t: Tailor) {
  for (const s of [-1, 1]) {
    const x = s * 0.1;
    t.cut(BONE.leg, DYE.top, KIND.wrap, s).tube([[0.09, 0.07, 0.09, 0.022, x], [0.1, 0.092, 0.112, 0.022, x], [0.3, 0.1, 0.118, 0.018, x], [0.47, 0.104, 0.122, 0.022, x], [0.58, 0.108, 0.13, 0.026, x], [0.72, 0.106, 0.13, 0.024, x], [0.76, 0.09, 0.11, 0.022, x]], 10, { square: 2.8 });
    t.cut(BONE.arm, DYE.top, KIND.wrap, s).tube([[1.1, 0.045, 0.05, 0, s * 0.216], [1.06, 0.056, 0.062, 0, s * 0.218], [0.97, 0.052, 0.068, 0.008, s * 0.216], [0.89, 0.044, 0.064, 0.014, s * 0.212], [0.85, 0.02, 0.03, 0.02, s * 0.206]], 8);
  }
  t.cut(BONE.head, DYE.accent, KIND.leather).tube([[1.875, 0.1, 0.05, -0.075], [1.9, 0.116, 0.11, -0.022], [1.965, 0.122, 0.132, -0.008], [2.02, 0.118, 0.13, -0.01], [2.07, 0.092, 0.104, -0.012], [2.105, 0.045, 0.054, -0.012], [2.114, 0.01, 0.01, -0.012]].map((r, i) => [r[0]!, r[1]!, r[2]!, r[3]!, 0, i < 2 ? (i ? 1.15 : 1.5) : 0.001] as Ring), 14);
  t.tube([[1.972, 0.05, 0.06, 0.08], [1.967, 0.1, 0.12, 0.082], [1.982, 0.1, 0.12, 0.078], [1.992, 0.05, 0.05, 0.07]], 10, { arc: [-1.6, 1.6] });
  t.cut(BONE.head, DYE.dark, KIND.plain);
  for (const y of t.fine ? [1.935, 1.888, 1.842, 1.8] : [1.86]) for (let i = 0; i < 4; i++) { const p = (k: number): V3 => { const a = -1.2 + (k / 4) * 2.4; return [sin(a) * 0.114, y, cos(a) * 0.136 - 0.004]; }; t.bar(p(i), p(i + 1), 0.0065); }
  // The bat hangs from the grip. Its face looks at the bowler, who stands on the batter's left.
  const [x, y, z] = GRIP;
  t.cut(BONE.bat, DYE.dark, KIND.plain).tube([[y + 0.11, 0.006, 0.006, z, x], [y + 0.108, 0.021, 0.021, z, x], [y - 0.17, 0.018, 0.018, z, x]], 6);
  t.cut(BONE.bat, DYE.white, KIND.plain).tube([[y - 0.15, 0.016, 0.018, z, x], [y - 0.21, 0.03, 0.084, z, x], [y - 0.24, 0.032, 0.092, z, x], [y - 0.55, 0.046, 0.095, z, x], [y - 0.8, 0.034, 0.092, z, x], [y - 0.83, 0.014, 0.06, z, x]], 8, { square: 3.6 });
  t.cut(BONE.bat, DYE.accent, KIND.plain).tube([[y - 0.27, 0.0345, 0.0945, z, x], [y - 0.36, 0.039, 0.096, z, x]], 8, { square: 3.6 });
}

/** Cut one figure: 2 for close by, 1 for across the street, 0 for the back of the crowd. */
export function figure(look: Look | Player, level: 0 | 1 | 2 = 2) {
  const fine = level > 1, t = new Tailor(fine, !level);
  const kameez = (woman: boolean) => t.cut(BONE.body, DYE.top, KIND.cloth).tube(trunk(woman), 14, { square: 2.25 });
  const collar = (dye: number) => t.small || t.cut(BONE.body, dye, KIND.plain).tube([[1.688, 0.072, 0.07, -0.013], [1.722, 0.066, 0.066, -0.01], [1.72, 0.05, 0.05, -0.01]], 10);
  switch (look) {
    case "kameez":
    case "sadri":
    case "elder":
      shoes(t, "sandal");
      shalwar(t);
      skirt(t, look === "elder" ? 0.5 : 0.55, 0.226, false);
      kameez(false);
      collar(DYE.top);
      sleeves(t, { loose: 1.06 });
      head(t, false);
      if (look === "elder") {
        turban(t, DYE.accent);
        beard(t, 0.1);
        // A shawl thrown over the left shoulder.
        t.cut(BONE.drape, DYE.trim, KIND.drape).hang([{ at: [0.125, 0.98, 0.17], half: [0.085, 0, 0] }, { at: [0.13, 1.25, 0.158], half: [0.085, 0, 0] }, { at: [0.14, 1.52, 0.15], half: [0.08, 0, 0] }, { at: [0.15, 1.7, 0.03], half: [0.07, -0.022, 0] }, { at: [0.145, 1.62, -0.12], half: [0.08, -0.01, 0] }, { at: [0.12, 1.4, -0.166], half: [0.1, 0, 0] }, { at: [0.105, 1.18, -0.19], half: [0.112, 0, 0] }], 5);
      } else hairShort(t);
      if (look === "sadri") {
        sadri(t, DYE.accent);
        pakol(t, DYE.trim);
      }
      if (look === "kameez" && !t.small) load(t);
      break;
    case "dupatta":
      shoes(t, "slipper");
      shalwar(t, 0.94);
      skirt(t, 0.5, 0.228, true);
      kameez(true);
      sleeves(t, { x: 0.198, loose: 0.92 });
      head(t, true);
      headscarf(t);
      break;
    case "braid":
      shoes(t, "slipper");
      trousers(t, 0.86);
      skirt(t, 0.6, 0.27, true, DYE.top, true);
      kameez(true);
      sleeves(t, { x: 0.196, loose: 0.86, to: 1.12 });
      head(t, true);
      plait(t);
      bag(t, 1, DYE.trim);
      break;
    case "youth":
      shoes(t, "trainer");
      trousers(t, 1.04);
      t.cut(BONE.body, DYE.top, KIND.cloth).tube(trunk(false, 0.01, 0.95), 14, { square: 2.3 });
      t.cut(BONE.body, DYE.top, KIND.plain).tube([[1.64, 0.1, 0.05, -0.085], [1.7, 0.1, 0.062, -0.082], [1.755, 0.078, 0.052, -0.076], [1.77, 0.03, 0.02, -0.07]], 10);
      sleeves(t, { loose: 1.14, x: 0.226 });
      head(t, false);
      hairWild(t);
      t.cut(BONE.body, DYE.accent, KIND.leather).block(0, 1.42, -0.2, 0.135, 0.2, 0.075, 12, 3.4);
      if (fine) {
        t.block(0, 1.34, -0.285, 0.1, 0.09, 0.022, 10);
        for (const s of [-1, 1]) t.hang([{ at: [s * 0.125, 1.25, 0.142], half: [0.018, 0, 0] }, { at: [s * 0.13, 1.48, 0.158], half: [0.02, 0, 0] }, { at: [s * 0.128, 1.67, 0.06], half: [0.02, 0, 0] }, { at: [s * 0.12, 1.69, -0.07], half: [0.02, 0, 0] }], 2, 0);
      }
      break;
    case "office":
      shoes(t, "shoe");
      trousers(t);
      // Jacket, then a wedge of shirt, the tie and two lapels laid on top.
      t.cut(BONE.body, DYE.top, KIND.vest).tube([[0.84, 0.216, 0.168, -0.004], [0.92, 0.204, 0.155, -0.004], ...trunk(false, 0.01, 1.0)], 16, { square: 2.25 });
      t.cut(BONE.body, DYE.white, KIND.plain);
      panel(t, [[1.34, -0.004, 0.004], [1.46, -0.028, 0.028], [1.58, -0.05, 0.05], [1.66, -0.058, 0.058], [1.692, -0.05, 0.05]], 0.012);
      t.cut(BONE.body, DYE.accent, KIND.plain);
      panel(t, [[1.35, -0.004, 0.004], [1.39, -0.019, 0.019], [1.47, -0.017, 0.017], [1.56, -0.013, 0.013], [1.622, -0.01, 0.01], [1.662, -0.017, 0.017], [1.692, -0.013, 0.013]], 0.021);
      t.cut(BONE.body, DYE.top, KIND.plain);
      for (const s of [-1, 1]) panel(t, [[1.33, -0.004, 0.008], [1.45, 0.026, 0.064], [1.55, 0.044, 0.1], [1.575, 0.048, 0.074], [1.65, 0.055, 0.082], [1.692, 0.046, 0.066]].map(([y, a, b]) => (s > 0 ? [y, a, b] : [y, -b!, -a!]) as [number, number, number]), 0.023);
      sleeves(t, { loose: 1.04 });
      collar(DYE.white);
      head(t, false);
      hairShort(t);
      break;
    case "worker":
      shoes(t, "shoe");
      trousers(t, 1.1);
      t.cut(BONE.body, DYE.top, KIND.cloth).tube(trunk(false, -0.004, 1.02), 14, { square: 2.25 });
      t.cut(BONE.body, DYE.accent, KIND.hivis).tube(trunk(false, 0.02, 0.95).slice(0, 8).map((r, i) => [r[0], r[0] > 1.6 ? r[1] * 0.96 : r[1], r[2], r[3], 0, [0.03, 0.03, 0.03, 0.03, 0.1, 0.28, 0.5, 0.8][i]!] as Ring), 18, { square: 2.25 });
      sleeves(t, { to: 1.34, loose: 1.05 });
      collar(DYE.top);
      head(t, false);
      hairShort(t);
      t.cut(BONE.head, DYE.trim, KIND.leather).tube([[1.985, 0.116, 0.13, 0.004], [1.982, 0.134, 0.166, 0.016], [1.992, 0.128, 0.15, 0.01], [2.0, 0.113, 0.125, -0.01], [2.05, 0.106, 0.118, -0.012], [2.09, 0.075, 0.086, -0.012], [2.104, 0.01, 0.01, -0.012]], 14);
      break;
    case "child": {
      shoes(t, "shoe");
      trousers(t, 0.92);
      t.cut(BONE.body, DYE.top, KIND.cloth).tube(trunk(true, 0.006, 0.97), 12);
      sleeves(t, { to: 1.38, x: 0.208, loose: 0.98 });
      collar(DYE.white);
      t.cut(BONE.body, DYE.trim, KIND.plain);
      panel(t, [[1.33, -0.004, 0.004], [1.37, -0.018, 0.018], [1.47, -0.016, 0.016], [1.56, -0.012, 0.012], [1.622, -0.01, 0.01], [1.662, -0.016, 0.016], [1.69, -0.012, 0.012]], 0.021);
      const from = t.position.length;
      head(t, true);
      hairWild(t);
      for (let i = from; i < t.position.length; i += 3) grow(t, i, 1.32);
      t.cut(BONE.body, DYE.accent, KIND.leather).block(0, 1.4, -0.19, 0.15, 0.19, 0.075, 12, 3.4);
      for (const s of [-1, 1]) t.hang([{ at: [s * 0.11, 1.25, 0.136], half: [0.018, 0, 0] }, { at: [s * 0.115, 1.48, 0.152], half: [0.02, 0, 0] }, { at: [s * 0.115, 1.67, 0.05], half: [0.02, 0, 0] }, { at: [s * 0.11, 1.68, -0.08], half: [0.02, 0, 0] }], 2, 0);
      break;
    }
    case "courier":
    case "courierCap": {
      // The player: a flight jacket over a long kurta, a scarf and a post bag.
      shoes(t, "shoe");
      trousers(t, 1.06);
      skirt(t, 0.72, 0.212, false, DYE.white);
      const j = trunk(false, 0.02, 1.02);
      t.cut(BONE.body, DYE.top, KIND.vest).tube([[1.0, 0.18, 0.13, -0.004, 0, 0.06], ...j.slice(0, 8).map(([y, x, z, m], i) => [y + (i ? 0 : 0.04), x, z, m, 0, [0.06, 0.06, 0.06, 0.06, 0.08, 0.2, 0.42, 0.8][i]!] as Ring)], 18);
      t.cut(BONE.body, DYE.white, KIND.cloth).tube(trunk(false, -0.012, 1.02), 12, { square: 2.25 });
      sleeves(t, { loose: 1.18, x: 0.23, to: 1.05 });
      // Scarf: two soft turns and an end that flies behind.
      t.cut(BONE.body, DYE.accent, KIND.wrap).tube([[1.655, 0.11, 0.1, -0.004], [1.68, 0.122, 0.112, -0.002], [1.71, 0.108, 0.1, -0.004], [1.725, 0.112, 0.103, -0.006], [1.755, 0.096, 0.088, -0.006], [1.765, 0.07, 0.065, -0.006]], 12, { flute: [4, 0.05, 2.0] });
      t.cut(BONE.drape, DYE.accent, KIND.drape).hang([{ at: [-0.08, 1.7, -0.1], half: [0.04, 0.012, 0] }, { at: [-0.095, 1.55, -0.168], half: [0.05, 0.006, 0] }, { at: [-0.1, 1.36, -0.185], half: [0.056, 0, 0] }, { at: [-0.105, 1.14, -0.2], half: [0.062, 0, 0] }], 4);
      bag(t, -1, DYE.shoe);
      head(t, false);
      if (look === "courierCap") { hairShort(t); pakol(t, DYE.trim); } else hairWild(t);
      break;
    }
    case "cricketer":
      whites(t);
      hairShort(t);
      clubCap(t);
      ballInHand(t);
      break;
    case "batter":
      whites(t);
      armour(t);
      break;
    case "umpire":
      // A long white coat over dark trousers, a tie and a wide hat.
      shoes(t, "shoe");
      trousers(t);
      skirt(t, 0.62, 0.222, false, DYE.top, true);
      kameez(false);
      collar(DYE.white);
      t.cut(BONE.body, DYE.accent, KIND.plain);
      panel(t, [[1.36, -0.004, 0.004], [1.4, -0.019, 0.019], [1.56, -0.013, 0.013], [1.622, -0.01, 0.01], [1.662, -0.017, 0.017], [1.692, -0.013, 0.013]], 0.014);
      sleeves(t, { loose: 1.1 });
      head(t, false);
      hairShort(t);
      t.cut(BONE.head, DYE.top, KIND.felt).tube([[1.985, 0.1, 0.106, -0.008], [1.978, 0.2, 0.212, -0.008], [1.99, 0.2, 0.212, -0.008], [2.0, 0.112, 0.12, -0.01], [2.07, 0.104, 0.112, -0.012], [2.098, 0.08, 0.086, -0.012], [2.102, 0.01, 0.01, -0.012]], 14);
      t.cut(BONE.head, DYE.accent, KIND.plain).tube([[2.002, 0.114, 0.122, -0.01], [2.034, 0.112, 0.12, -0.01]], 14);
      break;
  }
  if (look === "elder" && fine) skullcap(t);
  if (look === "cricketer" || look === "batter" || look === "umpire") return t.done();
  props(t);
  return t.done();
}
