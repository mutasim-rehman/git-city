import * as T from "three";
import { sheetCell, SPRITE, type Sprite } from "./leaves";

/**
 * Trees as an illustrator builds them: a dark trunk that twists, limbs you can
 * follow with your eye, and a handful of drawn leaf clumps with sky between them.
 *
 * Every plant fills a box one unit high standing on the ground, so one row of
 * position and size places the whole thing. A clump always turns to face the
 * reader. Trunks and palm fronds are solid.
 */
export type Species = "shade" | "banyan" | "flame" | "gold" | "blossom" | "cypress" | "poplar" | "palm" | "bougain" | "chir" | "deodar" | "cedar" | "elder" | "bush" | "fern" | "flower" | "grass" | "reed" | "crop";
export const SPECIES: Species[] = ["shade", "banyan", "flame", "gold", "blossom", "cypress", "poplar", "palm", "bougain", "chir", "deodar", "cedar", "elder", "bush", "fern", "flower", "grass", "reed", "crop"];
/** How wide each kind grows for its height. */
export const SPREAD: Record<Species, number> = { shade: 1, banyan: 1.25, flame: 1.06, gold: 0.96, blossom: 1, cypress: 0.85, poplar: 0.8, palm: 0.9, bougain: 1.12, chir: 0.88, deodar: 0.95, cedar: 0.5, elder: 0.66, bush: 1.2, fern: 1.5, flower: 1, grass: 1, reed: 1, crop: 1 };
/** Low plants: no trunk, no shadow, drawn only when close. */
export const LOW: ReadonlySet<Species> = new Set<Species>(["bush", "fern", "flower", "grass", "reed", "crop"]);
/** Giants of the old forest. Only their stems throw a shadow: the light between them is drawn by inkCanopy(). */
export const GIANTS: ReadonlySet<Species> = new Set<Species>(["cedar", "elder"]);

const { abs, atan2, cos, floor, hypot, max, min, PI, sin, sqrt } = Math;
/** petal: 0 green leaves of a flowering tree, 1 the colour of its row. dark: pushes a clump into shade. */
type Clump = { x: number; y: number; z: number; r: number; tall?: number; s: Sprite; petal?: 0 | 1; dark?: number };
type V3 = [number, number, number];
const { broad, round, flat, bloom, bough, needle, flame, frond, bush, grass, reed, creeper, crop, weed, solid, plate } = SPRITE;
const rnd = (n: number) => { const v = sin(n * 91.7 + 13.1) * 43758.5453; return v - floor(v); };

/** Collects corners for one level of detail. */
class Cut {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; card: number[] = []; index: number[] = [];
  /** card: corner across, corner up, kind (0 turns to you, 1 wood, 2 solid leaf), petal + 2 when mirrored. */
  point(p: V3, n: V3, u: number, v: number, card: [number, number, number, number]) {
    this.pos.push(...p); this.nor.push(...n); this.uv.push(u, v); this.card.push(...card);
    return this.pos.length / 3 - 1;
  }
  clump(c: Clump, k: number, middle: V3, spread: V3) {
    const [U, V, S] = sheetCell(c.s), flip = rnd(k * 3.7 + c.x * 9) < 0.5, e = 0.5 / 1024, rx = c.r, ry = c.r * (c.tall ?? 1);
    // Which side of the crown it sits on decides how much sun it gets.
    const n: V3 = [(c.x - middle[0]) / spread[0], (c.y - middle[1]) / spread[1], (c.z - middle[2]) / spread[2]], l = max(1, hypot(...n));
    n[0] /= l; n[1] = n[1] / l - (c.dark ?? 0); n[2] /= l;
    const at = this.pos.length / 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const)
      this.point([c.x, c.y, c.z], n, U + (((flip ? -i : i) + 1) / 2) * (S - 2 * e) + e, V + ((j + 1) / 2) * (S - 2 * e) + e, [i * rx, j * ry, 0, (c.petal ?? 1) + (flip ? 2 : 0)]);
    this.index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  /** A round limb along a bent path. */
  limb(path: V3[], radii: number[], sides: number, roots = 0) {
    const [U, V, S] = sheetCell(solid), first = this.pos.length / 3;
    path.forEach((p, i) => {
      const a = path[max(0, i - 1)]!, b = path[min(path.length - 1, i + 1)]!, d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d) || 1;
      d[0] /= l; d[1] /= l; d[2] /= l;
      const u: V3 = [1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2]], m = hypot(...u) || 1;
      u[0] /= m; u[1] /= m; u[2] /= m;
      const w: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      for (let s = 0; s <= sides; s++) {
        const t = (s / sides) * PI * 2, c = cos(t), q = sin(t), R = radii[i]! * (1 + (i === 0 ? roots * (0.5 + 0.5 * cos(t * 3 + 0.6)) : 0) + 0.1 * sin(t * 2 + i * 1.9));
        const n: V3 = [u[0] * c + w[0] * q, u[1] * c + w[1] * q, u[2] * c + w[2] * q];
        // The sheet square is plain here, so the two numbers can carry the way round and along the limb.
        const k = this.point([p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R], n, U + S * (0.2 + 0.6 * (s / sides)), V + S * (0.2 + 0.6 * (i / path.length)), [s / sides, i / (path.length - 1), 1, 1]);
        if (i && s) this.index.push(k - sides - 2, k - 1, k, k - sides - 2, k, k - sides - 1);
      }
    });
    return first;
  }
  /** The stem of an old giant. Buttresses swell out at its foot. Its bark is drawn plate by plate (see foliage.ts). */
  stem(path: V3[], radii: number[], sides: number, foot: number[], lobes = 5, spin = 0) {
    const [U, V, S] = sheetCell(solid);
    path.forEach((p, i) => {
      const a = path[max(0, i - 1)]!, b = path[min(path.length - 1, i + 1)]!, slope = (radii[max(0, i - 1)]! - radii[min(path.length - 1, i + 1)]!) / (b[1] - a[1] || 1);
      for (let s = 0; s <= sides; s++) {
        const t = (s / sides) * PI * 2, c = cos(t), q = -sin(t), swell = foot[i] ?? 0, k = 0.5 + 0.5 * cos(lobes * t + spin + 0.5 * sin(t * 2)), R = radii[i]! * (1 + swell * k * k + 0.05 * sin(t * 3 + i));
        const lean = swell * lobes * k * sin(lobes * t + spin) * 0.35, nx = c + q * lean, nz = q - c * lean, n = this.point([p[0] + c * R, p[1], p[2] + q * R], [nx, slope * 0.6, nz], U + S * 0.5, V + S * 0.5, [s / sides, i / (path.length - 1), 1, 0]);
        if (i && s) this.index.push(n - sides - 2, n - 1, n, n - sides - 2, n, n - sides - 1);
      }
    });
  }
  /** A palm frond: a drooping strip folded along its stem. */
  frond(from: V3, yaw: number, rise: number, long: number, wide: number, pieces: number, droop: number, folded: boolean) {
    const [U, V, S] = sheetCell(frond), c = cos(yaw), s = sin(yaw), e = 0.02;
    const rows: number[][] = [];
    for (let i = 0; i <= pieces; i++) {
      const t = i / pieces, out = long * t * (1 - 0.16 * droop * t), y = long * (rise * t - droop * t * t), slope = atan2(rise - 2 * droop * t, 1), W = wide * (0.7 + 0.3 * sin(PI * min(1, t + 0.2)));
      const mid: V3 = [from[0] + c * out, from[1] + y, from[2] + s * out], up: V3 = [-c * sin(slope), cos(slope), -s * sin(slope)], row: number[] = [];
      for (const k of folded ? [-1, 0, 1] : [-1, 1]) {
        const hang = folded ? abs(k) * W * 0.42 : W * 0.1, n: V3 = [up[0] - s * k * 0.45, up[1], up[2] + c * k * 0.45], l = hypot(...n);
        row.push(this.point([mid[0] - s * k * W, mid[1] - hang, mid[2] + c * k * W], [n[0] / l, n[1] / l, n[2] / l], U + S * (e + (1 - 2 * e) * t), V + S * (0.5 + 0.48 * k), [0, 0, 2, 1]));
      }
      rows.push(row);
      if (i) for (let k = 1; k < row.length; k++) { const a = rows[i - 1]!, b = rows[i]!; this.index.push(a[k - 1]!, b[k - 1]!, b[k]!, a[k - 1]!, b[k]!, a[k]!); }
    }
  }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("card", new T.Float32BufferAttribute(this.card, 4));
    g.setIndex(this.index);
    // Clumps turn, so the box that holds a plant is a little wider than its points.
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.5, 0), 0.95);
    return g;
  }
}

const ring = (n: number, reach: number, y: number, r: number, turn: number, s: Sprite | Sprite[], more: Partial<Clump> = {}): Clump[] =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * PI * 2 + 0.24 * sin(i * 4.7 + turn), d = reach * (1 + 0.14 * sin(i * 3.1 + turn * 2));
    return { x: cos(a) * d, y: y + 0.045 * sin(i * 5.3 + turn * 2), z: sin(a) * d, r: r * (1 + 0.16 * sin(i * 2.3 + turn)), s: Array.isArray(s) ? s[i % s.length]! : s, ...more };
  });

type Crown = { clumps: Clump[]; trunk: V3[]; girth: number[]; fork: number; roots?: number; props?: number };
const TRUNK: V3[] = [[0, -0.04, 0], [0.006, 0.04, 0.002], [0.032, 0.14, 0.014], [-0.006, 0.25, 0.024], [-0.024, 0.36, -0.01], [0.01, 0.48, -0.008], [0, 0.62, 0]];

const CROWNS: Partial<Record<Species, Crown>> = {
  // Shisham and neem: open crown, clumps on separate limbs.
  shade: {
    clumps: [
      { x: 0, y: 0.58, z: 0, r: 0.2, s: broad, dark: 0.7 },
      ...ring(6, 0.33, 0.5, 0.165, 0.5, [broad, flat]), ...ring(5, 0.21, 0.68, 0.175, 1.2, [round, broad]), ...ring(3, 0.1, 0.83, 0.155, 0.3, [broad, round]),
      { x: 0.42, y: 0.42, z: 0.12, r: 0.1, s: flat }, { x: -0.4, y: 0.38, z: -0.14, r: 0.105, s: flat },
    ],
    trunk: TRUNK, girth: [0.062, 0.046, 0.038, 0.036, 0.031, 0.021, 0.008], fork: 0.22, roots: 0.8,
  },
  // An old banyan: wide as a house, roots hanging from its arms.
  banyan: {
    clumps: [
      { x: 0, y: 0.6, z: 0, r: 0.26, s: broad, dark: 0.8 }, { x: 0.2, y: 0.52, z: -0.12, r: 0.2, s: broad, dark: 0.8 }, { x: -0.22, y: 0.52, z: 0.1, r: 0.2, s: broad, dark: 0.8 },
      ...ring(9, 0.47, 0.5, 0.15, 0.2, [flat, broad]), ...ring(7, 0.34, 0.66, 0.17, 0.9, [broad, round]), ...ring(5, 0.18, 0.8, 0.17, 0.4, [round, broad]), { x: 0.02, y: 0.88, z: 0.02, r: 0.13, s: broad },
    ],
    trunk: [[0, -0.05, 0], [0.004, 0.012, 0], [0.012, 0.07, 0.004], [0.03, 0.15, 0.02], [0, 0.25, 0.02], [-0.02, 0.36, 0], [0, 0.55, 0]], girth: [0.13, 0.098, 0.078, 0.071, 0.066, 0.048, 0.012], fork: 0.16, roots: 0.75, props: 6,
  },
  // Gulmohar: a flat red umbrella over ferny green.
  flame: {
    clumps: [
      { x: 0, y: 0.58, z: 0, r: 0.2, s: flat, petal: 0, dark: 0.7 },
      ...ring(6, 0.36, 0.55, 0.15, 0.1, flat, { petal: 0 }), ...ring(7, 0.38, 0.65, 0.145, 0.6, bloom), ...ring(5, 0.2, 0.76, 0.17, 0.2, bloom), { x: 0.02, y: 0.86, z: 0, r: 0.15, s: bloom }, ...ring(3, 0.2, 0.62, 0.13, 1.4, broad, { petal: 0 }),
    ],
    trunk: TRUNK, girth: [0.05, 0.038, 0.032, 0.029, 0.024, 0.016, 0.006], fork: 0.2, roots: 0.6,
  },
  // Amaltas: green crown hung with yellow chains.
  gold: {
    clumps: [
      { x: 0, y: 0.6, z: 0, r: 0.2, s: broad, petal: 0, dark: 0.7 },
      ...ring(5, 0.27, 0.62, 0.155, 0.9, broad, { petal: 0 }), ...ring(4, 0.14, 0.8, 0.15, 0.2, [round, broad], { petal: 0 }),
      ...ring(7, 0.33, 0.5, 0.12, 0.3, creeper, { tall: 1.25 }), ...ring(5, 0.2, 0.66, 0.12, 0.7, creeper, { tall: 1.2 }), ...ring(3, 0.1, 0.82, 0.1, 1.9, bloom),
    ],
    trunk: TRUNK, girth: [0.046, 0.034, 0.029, 0.026, 0.021, 0.014, 0.006], fork: 0.24, roots: 0.5,
  },
  // Almond and apricot along the valley roads.
  blossom: {
    clumps: [...ring(6, 0.3, 0.52, 0.16, 0.5, bloom), ...ring(5, 0.18, 0.7, 0.17, 1.2, bloom), { x: 0, y: 0.85, z: 0, r: 0.15, s: bloom }, { x: 0, y: 0.58, z: 0, r: 0.16, s: bloom, dark: 0.7 }],
    trunk: TRUNK, girth: [0.044, 0.034, 0.03, 0.027, 0.022, 0.015, 0.006], fork: 0.17, roots: 0.5,
  },
  bougain: {
    clumps: [
      { x: 0, y: 0.5, z: 0, r: 0.27, s: broad, petal: 0, dark: 0.6 },
      ...ring(5, 0.3, 0.42, 0.24, 0.4, creeper, { tall: 1.15 }), ...ring(4, 0.2, 0.66, 0.23, 1.0, [bloom, creeper]), { x: 0.02, y: 0.82, z: 0, r: 0.2, s: bloom }, ...ring(3, 0.33, 0.6, 0.13, 0.1, broad, { petal: 0 }),
    ],
    trunk: [[0, -0.05, 0], [0.03, 0.12, 0.01], [-0.02, 0.26, 0.02], [0.01, 0.46, 0]], girth: [0.05, 0.036, 0.03, 0.014], fork: 0.14, roots: 0.4,
  },
  // Chir pine: a long bare stem and brushes of needles in the wind.
  chir: {
    clumps: [
      { x: 0.1, y: 0.95, z: 0.01, r: 0.085, s: needle }, ...ring(3, 0.085, 0.87, 0.105, 0.4, needle), ...ring(4, 0.14, 0.76, 0.115, 1.1, needle), ...ring(4, 0.18, 0.64, 0.12, 0.2, needle), ...ring(3, 0.2, 0.52, 0.11, 0.9, needle),
      { x: -0.17, y: 0.4, z: 0.06, r: 0.085, s: needle }, { x: 0.02, y: 0.72, z: 0, r: 0.13, s: needle, dark: 0.7 },
    ],
    trunk: [[0, -0.04, 0], [0.004, 0.06, 0], [0.022, 0.24, 0.008], [0.004, 0.46, 0.016], [0.04, 0.7, 0], [0.09, 0.93, 0]], girth: [0.034, 0.026, 0.022, 0.018, 0.012, 0.004], fork: 0.36, roots: 0.5,
  },
};

/** Fewer, larger clumps that keep the same outline. */
function gather(clumps: Clump[], want: number): Clump[] {
  const live = clumps.filter((c) => !c.dark || clumps.length < 8).sort((a, b) => b.r - a.r), out: Clump[] = [];
  if (live.length <= want) return live;
  // Start from clumps far apart, then let each take in its neighbours.
  const seeds = [live[0]!];
  while (seeds.length < want) seeds.push(live.reduce((best, c) => { const d = min(...seeds.map((s) => hypot(s.x - c.x, (s.y - c.y) * 1.2, s.z - c.z))); return d > best.d ? { c, d } : best; }, { c: live[0]!, d: -1 }).c);
  for (const s of seeds) {
    const mine = live.filter((c) => seeds.reduce((a, b) => (hypot(a.x - c.x, a.y - c.y, a.z - c.z) <= hypot(b.x - c.x, b.y - c.y, b.z - c.z) ? a : b)) === s), n = mine.length || 1;
    const x = mine.reduce((t, c) => t + c.x, 0) / n, y = mine.reduce((t, c) => t + c.y, 0) / n, z = mine.reduce((t, c) => t + c.z, 0) / n;
    const reach = mine.reduce((m, c) => max(m, hypot(c.x - x, c.y - y, c.z - z) * 0.8 + c.r), 0);
    const petals = mine.filter((c) => (c.petal ?? 1) === 1).length;
    out.push({ ...s, x, y, z, r: reach, tall: 0.94, petal: petals * 2 >= n ? 1 : 0, s: s.s === creeper || s.s === bloom ? bloom : s.s === needle ? needle : broad });
  }
  return out;
}

function crown(c: Crown, level: 0 | 1 | 2) {
  const cut = new Cut(), clumps = level === 0 ? c.clumps : gather(c.clumps, level === 1 ? 9 : 4);
  const middle: V3 = [0, 0.6, 0], spread: V3 = [0.42, 0.34, 0.42];
  if (level === 2) cut.limb([c.trunk[0]!, [0, 0.55, 0]], [c.girth[1]!, c.girth[3]! * 0.7], 3);
  else {
    const keep = level === 0 ? c.trunk.map((_, i) => i) : c.trunk.map((_, i) => i).filter((i) => i % 2 === 0 || i === c.trunk.length - 1);
    cut.limb(keep.map((i) => c.trunk[i]!), keep.map((i) => c.girth[i]!), level ? 5 : 8, level ? 0.3 : c.roots ?? 0.5);
    clumps.forEach((m, i) => {
      if (m.dark || (level && i > 5)) return;
      // Limbs leave the trunk low and turn up, with an elbow on the way.
      const from = min(0.9 * m.y, c.fork + rnd(i * 3.1) * 0.14 + max(0, m.y - 0.62) * 0.7), k = c.trunk.findIndex((p) => p[1] > from), A = c.trunk[max(0, k - 1)]!, B = c.trunk[max(1, k)]!, t = (from - A[1]) / (B[1] - A[1] || 1);
      const start: V3 = [A[0] + (B[0] - A[0]) * t, from, A[2] + (B[2] - A[2]) * t], end: V3 = [m.x * 0.94, m.y - m.r * 0.25, m.z * 0.94];
      const mid: V3 = [start[0] + (end[0] - start[0]) * 0.46 + 0.02 * sin(i * 5.1), start[1] + (end[1] - start[1]) * 0.36 - 0.012, start[2] + (end[2] - start[2]) * 0.46 + 0.02 * cos(i * 4.3)];
      const thick = c.girth[3]! * (0.34 + 0.3 * rnd(i * 1.7));
      if (level) cut.limb([start, mid, end], [thick * 1.2, thick, 0.003], 3);
      else {
        const elbow: V3 = [mid[0] + (end[0] - mid[0]) * 0.52 + 0.014 * cos(i * 3), mid[1] + (end[1] - mid[1]) * 0.56 + 0.014, mid[2] + (end[2] - mid[2]) * 0.52 + 0.014 * sin(i * 3)];
        cut.limb([start, mid, elbow, end], [thick * 1.3, thick, thick * 0.6, 0.003], 5);
      }
    });
    // A banyan props its long arms on roots it has let down.
    for (let i = 0; i < (level ? 0 : c.props ?? 0); i++) { const a = i * 1.27 + 0.4, d = 0.24 + 0.05 * sin(i * 3); cut.limb([[cos(a) * d * 1.06, -0.04, sin(a) * d], [cos(a) * d, 0.24, sin(a) * d * 1.04], [cos(a) * d * 1.02, 0.5, sin(a) * d]], [0.017, 0.009, 0.013], 4, 0.6); }
  }
  clumps.forEach((m, i) => cut.clump(m, i, middle, spread));
  return cut.done();
}

function spire(level: 0 | 1 | 2, wide: number, foot: number) {
  const cut = new Cut(), n = [6, 3, 1][level]!;
  cut.limb([[0, -0.04, 0], [0.004, foot + 0.12, 0]], [0.026, 0.02], level ? 3 : 6, 0.3);
  if (n === 1) cut.clump({ x: 0, y: (foot + 1) / 2, z: 0, r: (1 - foot) * 0.56, tall: 1, s: flame }, 1, [0, 0.4, 0], [0.4, 0.6, 0.4]);
  else
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), w = wide * (1 - 0.62 * t * t), a = i * 2.4, h = (1 - foot) * (n === 3 ? 0.36 : 0.27);
      // Alternate clumps stand a little to the side, so the outline is never a neat cone.
      cut.clump({ x: cos(a) * w * 0.2, y: foot + h * 0.86 + t * (1 - foot - h * 1.72), z: sin(a) * w * 0.2, r: h * 1.02, tall: 1.04, s: flame }, i, [0, 0.4, 0], [0.24, 0.62, 0.24]);
    }
  return cut.done();
}

function cedar(level: 0 | 1 | 2) {
  const cut = new Cut(), n = [10, 6, 3][level]!;
  cut.limb([[0, -0.04, 0], [0.004, 0.3, 0], [0, 0.96, 0]], [0.034, 0.024, 0.003], level ? 3 : 7, 0.5);
  for (let i = 0; i < n; i++) {
    // Tiers crowd together towards the tip.
    const q = i / (n - 1), t = 1 - Math.pow(1 - q, 1.3), y = 0.17 + t * 0.78, r = (0.33 * Math.pow(1 - t, 0.8) + 0.04) * (level === 2 ? 1.25 : 1), a = i * 2.4, grow = 1 + 1.1 * t * t;
    if (level === 0 && i < 7) cut.clump({ x: 0, y: y - 0.02, z: 0, r: r * 0.82, tall: 0.8 * grow, s: bough, dark: 0.8 }, i + 40, [0, 0.45, 0], [0.3, 0.55, 0.3]);
    cut.clump({ x: cos(a) * r * 0.1, y, z: sin(a) * r * 0.1, r, tall: [0.62, 0.8, 1.25][level]! * grow, s: bough }, i, [0, 0.45, 0], [0.3, 0.55, 0.3]);
  }
  cut.clump({ x: 0, y: 0.935, z: 0, r: 0.052, tall: 1.4, s: flame }, 77, [0, 0.45, 0], [0.3, 0.55, 0.3]);
  return cut.done();
}

/**
 * A cedar old enough to have a name: a bare stem as wide as a cart, and far above
 * it level plates of needles. An elder splits in two and keeps its lowest arms.
 */
function giant(level: 0 | 1 | 2, elder: boolean) {
  const cut = new Cut(), middle: V3 = [0, 0.62, 0], spread: V3 = [0.42, 0.36, 0.42], sides = [15, 8, 5][level]!, wide = elder ? 1.32 : 1;
  const heights = [[-0.05, 0.004, 0.03, 0.075, 0.16, 0.3, 0.5, 0.74, 0.97], [-0.05, 0.02, 0.09, 0.42, 0.95], [-0.05, 0.7]][level]!;
  const girth = (y: number) => 0.0485 * wide * (y < 0.09 ? 1 + 0.42 * Math.pow(1 - max(0, y) / 0.09, 2) : 1) * Math.pow(max(0.02, 1 - y * 0.98), 0.62), foot = heights.map((y) => (y < 0.1 ? 0.85 * Math.pow(1 - max(0, y) / 0.1, 2) : 0));
  const sway = (y: number, k: number): V3 => [0.012 * sin(y * 7 + k) + k * 0.15 * Math.pow(max(0, y - 0.13), 0.72), y, 0.012 * cos(y * 5 + k * 2)];
  const stems = elder ? [0, 1] : [0];
  if (elder) {
    const base = [...heights.filter((y) => y < 0.12), 0.15, 0.2, 0.25];
    cut.stem(base.map((y) => sway(y, 0)), base.map((y, i) => girth(y) * (i === base.length - 1 ? 0.2 : 1)), sides, foot, 5, 1);
    for (const k of [-1, 1]) { const own = [0.13, 0.22, 0.34, 0.5, 0.74, k < 0 ? 0.9 : 0.97]; cut.stem((level === 2 ? [own[0]!, own[4]!] : own).map((y) => { const s = sway(y, k); return [s[0] * 1.15, s[1], s[2]] as V3; }), (level === 2 ? [own[0]!, own[4]!] : own).map((y) => girth(y) * 0.74), level ? 5 : 10, []); }
  } else cut.stem(heights.map((y) => sway(y, 0)), heights.map(girth), sides, foot);
  const n = [elder ? 26 : 23, 10, 6][level]!, low = elder ? 0.27 : 0.36;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), y = low + (0.95 - low) * Math.pow(t, 0.92), k = stems.length > 1 ? (i % 2 ? 1 : -1) : 0, reach = (0.43 * Math.pow(1 - t, 0.62) + 0.045) * (0.74 + 0.36 * rnd(i * 5.3 + +elder)) * (elder ? 0.86 : 1);
    const a = i * 2.39996 + 0.7 * rnd(i * 2.2), c = sway(y, k), out = level === 2 ? 0.34 : 0.56, x = c[0] + cos(a) * reach * out, z = c[2] + sin(a) * reach * out, r = level === 2 ? 0.25 * (1 - t) + 0.11 : level ? reach * 0.74 + 0.04 : reach * 0.68 + 0.022;
    if (level === 0 && i % 3 === 0 && t < 0.8) cut.clump({ x: c[0], y: y + 0.012, z: c[2], r: r * 0.9, tall: 0.5, s: plate, dark: 0.8 }, i + 50, middle, spread);
    cut.clump({ x, y: y + reach * 0.05, z, r, tall: level === 2 ? 0.84 : level ? 0.72 : 0.5 + 0.3 * t, s: plate }, i, middle, spread);
    // Arms leave the stem level, sag under their own weight and lift at the end.
    if (level < 2 && i < [14, 4][level]!) {
      const root: V3 = [c[0], y - 0.016, c[2]], tip: V3 = [c[0] + cos(a) * reach * 0.8, y + 0.004, c[2] + sin(a) * reach * 0.8], b = 0.0115 * wide * (1 - 0.5 * t), sag = 0.012 + 0.012 * rnd(i * 7.7);
      if (level) cut.limb([root, tip], [b, 0.002], 3);
      else cut.limb([root, [c[0] + (x - c[0]) * 0.6, y - sag, c[2] + (z - c[2]) * 0.6], [c[0] + (x - c[0]) * 1.1, y - sag * 0.8, c[2] + (z - c[2]) * 1.1], tip], [b * 1.25, b, b * 0.6, 0.002], 5);
    }
  }
  if (!level) {
    // Broken stubs where the lower arms once were, and grey lichen hanging from the ones that are left.
    for (let i = 0; i < (elder ? 0 : 5); i++) { const y = 0.17 + i * 0.034 + 0.03 * rnd(i * 1.3), a = i * 2.7 + 2 * rnd(i * 5.1), c = sway(y, 0), long = 0.055 + 0.085 * rnd(i * 3.3) * (0.5 + i * 0.12), turn = 0.5 * (rnd(i * 2.9) - 0.5), fall = 0.024 * (rnd(i * 7.1) - 0.6); cut.limb([c, [c[0] + cos(a) * long, y + fall * 0.4, c[2] + sin(a) * long], [c[0] + cos(a + turn) * long * 1.55, y + fall, c[2] + sin(a + turn) * long * 1.55]], [0.0075, 0.0045, 0.001], 4); }
    for (let i = 0; i < 7; i++) { const a = i * 2.39996 + 0.35, d = 0.12 + 0.13 * rnd(i * 4.1), y = low + i * 0.03; cut.clump({ x: cos(a) * d, y: y - 0.028, z: sin(a) * d, r: 0.022 + 0.012 * rnd(i), tall: 1.9, s: creeper, petal: 0, dark: 0.2 }, i + 90, middle, spread); }
  }
  cut.clump({ x: sway(0.95, stems.length > 1 ? 1 : 0)[0], y: 0.955, z: 0, r: 0.05, tall: 1.2, s: plate }, 77, middle, spread);
  return cut.done();
}

/** Fern: a crown of arching fronds, folded along the middle. */
function fern(near: boolean) {
  const cut = new Cut(), n = near ? 10 : 6;
  for (let i = 0; i < n; i++) { const old = i / n; cut.frond([0, -0.02, 0], i * 2.39996 + 0.3, 2.5 - 1.25 * old, 0.44 + 0.1 * sin(i * 2.7), near ? 0.13 : 0.15, near ? 4 : 2, 2.3 + 0.4 * sin(i * 1.9), near); }
  const g = cut.done();
  g.boundingSphere!.radius = 1.3;
  return g;
}

function palm(level: 0 | 1 | 2) {
  const cut = new Cut(), top: V3 = [0.035, 0.74, 0.01];
  cut.limb(level === 2 ? [[0, -0.03, 0], top] : [[0, -0.03, 0], [0.004, 0.03, 0], [-0.012, 0.25, 0.004], [0.004, 0.5, 0.01], top], level === 2 ? [0.024, 0.018] : [0.036, 0.024, 0.019, 0.017, 0.021], [7, 4, 3][level]!, level ? 0 : 0.2);
  if (level === 2) {
    cut.clump({ x: top[0], y: 0.79, z: 0, r: 0.25, tall: 0.8, s: needle }, 3, [0, 0.72, 0], [0.3, 0.3, 0.3]);
    return cut.done();
  }
  const n = level ? 13 : 27;
  for (let i = 0; i < n; i++) {
    // The youngest stand up in the middle, the oldest lie out and just start to hang.
    const t = i / (n - 1), rise = 1.25 - 1.3 * t;
    cut.frond([top[0], top[1] + 0.014 * (1 - t), top[2]], i * 2.39996, rise, 0.33 + 0.05 * sin(i * 1.7) - 0.05 * (1 - t), level ? 0.09 : 0.078, level ? 2 : 4, 0.62 + 0.12 * sin(i * 2.3), true);
  }
  // Dead fronds and dates hang under the crown.
  if (!level) for (let i = 0; i < 3; i++) cut.clump({ x: top[0] + cos(i * 2.1) * 0.045, y: top[1] - 0.055, z: top[2] + sin(i * 2.1) * 0.045, r: 0.03, tall: 1.7, s: creeper, petal: 0, dark: 0.8 }, i, [0, 0.72, 0], [0.3, 0.3, 0.3]);
  return cut.done();
}

const low = (list: Clump[]) => { const cut = new Cut(); list.forEach((c, i) => cut.clump(c, i, [0, 0.2, 0], [0.8, 0.9, 0.8])); const g = cut.done(); g.boundingSphere!.radius = 1.3; return g; };
const LOWS: Partial<Record<Species, [Clump[], Clump[]]>> = {
  bush: [[{ x: 0, y: 0.42, z: 0, r: 0.56, tall: 1, s: bush }, { x: 0.42, y: 0.3, z: 0.26, r: 0.38, s: bush }, { x: -0.36, y: 0.3, z: -0.3, r: 0.4, s: bush }], [{ x: 0, y: 0.42, z: 0, r: 0.6, s: bush }]],
  flower: [[{ x: 0, y: 0.45, z: 0, r: 0.5, s: weed, petal: 0 }, { x: 0.12, y: 0.62, z: 0.1, r: 0.36, s: bloom }, { x: -0.3, y: 0.42, z: -0.12, r: 0.28, s: bloom }], [{ x: 0, y: 0.5, z: 0, r: 0.5, s: bloom }]],
  grass: [[{ x: 0, y: 0.5, z: 0, r: 0.54, s: grass }, { x: 0.5, y: 0.36, z: 0.34, r: 0.4, s: grass }], [{ x: 0, y: 0.5, z: 0, r: 0.54, s: grass }]],
  reed: [[{ x: 0, y: 0.5, z: 0, r: 0.55, s: reed }, { x: 0.36, y: 0.4, z: -0.3, r: 0.44, s: reed }], [{ x: 0, y: 0.5, z: 0, r: 0.55, s: reed }]],
  crop: [[{ x: 0, y: 0.5, z: 0, r: 0.55, s: crop }], [{ x: 0, y: 0.5, z: 0, r: 0.55, s: crop }]],
};

const made = new Map<Species, T.BufferGeometry[]>();
/** The plant at close, middle and far detail. */
export function plantShape(kind: Species): T.BufferGeometry[] {
  let g = made.get(kind);
  if (g) return g;
  const levels = [0, 1, 2] as const, c = CROWNS[kind], l = LOWS[kind];
  if (c) g = levels.map((k) => crown(c, k));
  else if (l) { const near = low(l[0]), far = low(l[1]); g = [near, far, far]; }
  else if (kind === "fern") { const far = fern(false); g = [fern(true), far, far]; }
  else if (GIANTS.has(kind)) g = levels.map((k) => giant(k, kind === "elder"));
  else g = levels.map((k) => (kind === "palm" ? palm(k) : kind === "deodar" ? cedar(k) : spire(k, kind === "cypress" ? 0.2 : 0.24, kind === "cypress" ? 0.05 : 0.12)));
  made.set(kind, g);
  return g;
}
export const sizes = () => SPECIES.map((s) => [s, ...plantShape(s).map((g) => g.index!.count / 3)] as const);
void sqrt;
