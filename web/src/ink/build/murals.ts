import { seen } from "../palette";
import { M, type Press, type Pt } from "./press";
import type { Extras } from "./facade";

/**
 * Adverts and film faces painted straight onto the bare side of a house, the way
 * they are all over Lahore and Karachi. Every shape is cut like paper, so the paint
 * stays sharp from across the street and from a helicopter.
 *
 * A painting is drawn on a board 10 wide and 12 high with x = 0 in the middle.
 */
const s = seen;
const C = {
  cream: s("#f5e3bf"), bone: s("#e4cfa4"), crimson: s("#b8342f"), wine: s("#7d2428"), teal: s("#2f7c79"), deep: s("#1f4f55"), ochre: s("#e3a02f"), gold: s("#f2c25a"),
  amber: s("#dd9a60"), clay: s("#a5533a"), ink: s("#26201d"), indigo: s("#2c3563"), leaf: s("#66803a"), rose: s("#cf5f73"), sky: s("#8fbfb2"), tan: s("#8a4a2c"), red: s("#d5432f"),
};
/** Rounds the corners of a rough outline. */
function soft(points: Pt[], rounds = 2, closed = true): Pt[] {
  let o = points;
  for (let k = 0; k < rounds; k++) {
    const next: Pt[] = closed ? [] : [o[0]!];
    for (let i = 0; i < (closed ? o.length : o.length - 1); i++) {
      const [a, b] = o[i]!, [c, d] = o[(i + 1) % o.length]!;
      next.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75]);
    }
    if (!closed) next.push(o[o.length - 1]!);
    o = next;
  }
  return o;
}
const flip = (o: Pt[]): Pt[] => o.map(([x, y]) => [-x, y]);
const ring = (x: number, y: number, rx: number, ry = rx, n = 20, from = 0, sweep = Math.PI * 2): Pt[] =>
  Array.from({ length: sweep >= 6.28 ? n : n + 1 }, (_, i) => [x + Math.cos(from + (sweep * i) / n) * rx, y + Math.sin(from + (sweep * i) / n) * ry]);

type Brush = {
  /** A filled outline on layer z (0 to 5). */
  cut: (color: string, o: Pt[], z: number) => void;
  /** A line with a width, tapering at both ends if asked. */
  line: (color: string, o: Pt[], wide: number, z: number, taper?: boolean) => void;
  /** Rays from a point. */
  rays: (color: string, x: number, y: number, r: number, n: number, z: number, turn?: number) => void;
  sign: (cell: number, y?: number) => void;
};
type Painting = { ground: string; edge: string; draw: (b: Brush, n: number) => void };

const PAINTINGS: Painting[] = [
  { ground: C.crimson, edge: C.cream, draw: (b, n) => {
    // Tea, hot enough to steam.
    b.rays(C.wine, 0, 6.8, 5.6, 9, 1);
    b.cut(C.ochre, ring(0, 7.0, 3.3), 2);
    b.cut(C.deep, ring(0, 3.75, 3.7, 0.72), 2); b.cut(C.teal, ring(0, 3.92, 3.0, 0.5), 3);
    b.line(C.cream, soft([[1.7, 6.7], [3.5, 6.9], [3.7, 5.0], [1.6, 4.8]], 3, false), 0.5, 3);
    b.cut(C.cream, soft([[-2.5, 7.3], [-2.3, 5.2], [-1.3, 3.9], [1.3, 3.9], [2.3, 5.2], [2.5, 7.3], [2.5, 7.3], [-2.5, 7.3]], 1), 4);
    b.cut(C.teal, [[-2.32, 6.15], [-2.26, 5.45], [2.26, 5.45], [2.32, 6.15]], 5);
    for (let i = 0; i < 5; i++) b.cut(C.gold, [[-1.9 + i * 0.95, 5.8], [-1.6 + i * 0.95, 5.5], [-1.3 + i * 0.95, 5.8], [-1.6 + i * 0.95, 6.1]], 6);
    b.cut(C.bone, ring(0, 7.3, 2.5, 0.52), 5); b.cut(C.tan, ring(0, 7.26, 2.15, 0.38), 6);
    for (const e of [-1, 0, 1]) b.line(C.cream, soft([[e * 1.2, 8.1], [e * 1.2 - 0.7, 8.9], [e * 1.2 + 0.6, 9.8], [e * 1.2 - 0.1, 10.9]], 3, false), 0.34, 3, true);
    b.sign([16, 17, 20, 21][n % 4]!);
  } },
  { ground: C.ochre, edge: C.wine, draw: (b) => {
    // The hero of the film: half his face in the light, half in the red.
    b.rays(C.red, 0, 6.4, 6.6, 8, 1, 0.2);
    b.cut(C.deep, soft([[-4.7, 0.5], [-4.4, 2.3], [-1.6, 3.4], [-0.9, 4.4], [0.9, 4.4], [1.6, 3.4], [4.4, 2.3], [4.7, 0.5]], 1), 2);
    b.cut(C.cream, [[-1.5, 3.4], [-0.1, 0.7], [0.1, 0.7], [1.5, 3.4], [0, 2.3]], 3);
    b.cut(C.tan, soft([[-1.05, 4.6], [-1.2, 3.1], [0, 2.3], [1.2, 3.1], [1.05, 4.6]], 1), 4);
    for (const e of [-1, 1]) b.cut(e < 0 ? C.amber : C.clay, soft([[e * 2.0, 7.0], [e * 2.7, 7.1], [e * 2.6, 6.1], [e * 1.9, 5.7]], 1), 3);
    const face: Pt[] = [[-2.1, 8.8], [-2.25, 6.9], [-2.0, 5.3], [-1.15, 3.9], [0, 3.35], [1.15, 3.9], [2.0, 5.3], [2.25, 6.9], [2.1, 8.8]];
    b.cut(C.amber, soft(face, 1), 5);
    b.cut(C.clay, [[0.1, 3.4], [1.05, 3.9], [1.9, 5.3], [2.15, 6.9], [2.0, 8.6], [0.4, 8.6], [0.75, 7.3], [0.25, 6.9], [0.65, 5.85], [0.2, 5.5]], 6);
    b.cut(C.tan, [[-0.42, 5.72], [0, 5.5], [0.62, 5.8], [0.3, 6.1]], 7);
    // Brows, eyes and the great moustache.
    const brow: Pt[] = [[0.38, 7.25], [0.5, 7.62], [1.25, 7.95], [2.0, 7.6], [1.3, 7.55]], eye: Pt[] = [[0.42, 6.85], [1.0, 7.18], [1.7, 6.9], [1.05, 6.62]], tash: Pt[] = [[0, 5.35], [0.6, 5.5], [1.5, 5.2], [2.2, 5.5], [2.75, 6.35], [2.6, 5.2], [1.9, 4.6], [0.9, 4.65], [0, 5.0]];
    for (const o of [(p: Pt[]) => p, flip]) {
      b.cut(C.ink, o(brow), 8); b.cut(C.cream, o(eye), 8);
      b.cut(C.ink, o(ring(1.02, 6.92, 0.24, 0.27, 8)), 9);
      b.cut(C.ink, o(soft(tash, 1)), 8);
    }
    b.cut(C.wine, [[-0.55, 4.55], [0, 4.62], [0.55, 4.55], [0, 4.25]], 8);
    // Turban with its fan.
    b.cut(C.gold, [[0.6, 11.0], [1.3, 11.95], [2.0, 11.95], [2.8, 11.6], [3.3, 11.0], [1.7, 10.3]], 7);
    b.cut(C.crimson, soft([[-2.5, 8.1], [-2.9, 9.4], [-2.1, 10.8], [-0.3, 11.5], [1.6, 11.2], [2.8, 9.9], [2.6, 8.2], [1.2, 8.5], [0, 8.9], [-1.2, 8.5]], 1), 9);
    for (const [a, c, d] of [[-2.6, 8.9, 1.7], [-2.5, 9.7, 1.2], [-1.6, 10.6, 0.6]] as const) b.line(C.wine, soft([[a, c], [-0.4, c + d * 0.9], [2.3, c - 0.4 + d * 0.5]], 2, false), 0.16, 10, true);
  } },
  { ground: C.cream, edge: C.deep, draw: (b) => {
    // Shaheen, the falcon, over blue hills.
    b.cut(C.red, ring(1.6, 7.6, 2.5), 1);
    b.cut(C.sky, [[-4.5, 0.6], [-4.5, 3.4], [-3.2, 4.8], [-1.7, 3.5], [-0.5, 4.5], [1.2, 3.2], [2.7, 4.6], [4.5, 3.0], [4.5, 0.6]], 2);
    b.cut(C.teal, [[-4.5, 0.6], [-4.5, 2.0], [-2.6, 3.3], [-0.6, 2.1], [1.5, 3.0], [3.1, 1.9], [4.5, 2.5], [4.5, 0.6]], 3);
    const wing: Pt[] = [[0.3, 7.6], [1.3, 9.0], [2.7, 10.2], [4.4, 10.7], [4.2, 9.9], [4.5, 9.4], [3.9, 9.0], [4.0, 8.4], [3.3, 8.1], [3.2, 7.5], [2.3, 7.2], [1.9, 6.6], [0.4, 6.1]];
    b.cut(C.tan, wing, 4); b.cut(C.tan, flip(wing), 4);
    const bar: Pt[] = [[0.5, 7.4], [1.5, 8.5], [2.8, 9.5], [4.0, 10.1], [2.9, 8.9], [1.7, 7.8], [0.5, 6.9]];
    b.cut(C.bone, bar, 5); b.cut(C.bone, flip(bar), 5);
    b.cut(C.tan, [[-0.35, 5.6], [-1.1, 3.5], [-0.35, 3.9], [0, 3.4], [0.35, 3.9], [1.1, 3.5], [0.35, 5.6]], 5);
    b.cut(C.ink, soft([[-0.75, 7.9], [-0.85, 6.4], [-0.3, 4.9], [0.3, 4.9], [0.85, 6.4], [0.75, 7.9]], 1), 6);
    b.cut(C.bone, soft([[-0.5, 7.2], [-0.5, 6.0], [0, 5.2], [0.5, 6.0], [0.5, 7.2]], 1), 7);
    b.cut(C.ink, ring(0.05, 8.5, 0.72, 0.8, 12), 7); b.cut(C.gold, [[0.55, 8.75], [1.35, 8.3], [0.95, 7.9], [0.6, 8.1]], 8); b.cut(C.cream, ring(0.28, 8.7, 0.16, 0.16, 6), 8);
  } },
  { ground: C.teal, edge: C.gold, draw: (b, n) => {
    // Basant: kites over the roofs.
    b.cut(C.gold, ring(-2.3, 9.4, 1.35), 1);
    b.cut(C.deep, [[-4.5, 0.6], [-4.5, 3.6], [-3.6, 3.6], [-3.6, 4.3], [-2.7, 4.3], [-2.7, 3.3], [-1.5, 3.3], [-1.5, 3.9], [-0.9, 4.6], [-0.3, 3.9], [-0.3, 3.0], [1.3, 3.0], [1.3, 4.0], [2.4, 4.0], [2.4, 3.4], [3.5, 3.4], [3.5, 4.2], [4.5, 4.2], [4.5, 0.6]], 2);
    for (const [x, y, r, a, c, t] of [[1.6, 7.9, 2.5, C.crimson, C.cream, 0.18], [-2.0, 6.7, 1.7, C.ochre, C.ink, -0.25], [-0.5, 10.1, 1.1, C.cream, C.indigo, 0.35]] as const) {
      const q = (u: number, v: number): Pt => [x + r * (u * Math.cos(t) - v * Math.sin(t)), y + r * (u * Math.sin(t) + v * Math.cos(t))];
      b.line(C.cream, soft([q(0, -1), q(0.2, -1.6), q(-0.5, -2.2), [x * 0.4, 3.4]], 2, false), 0.09, 3);
      b.cut(a, [q(0, 1), q(-0.86, 0.05), q(0, -1)], 4); b.cut(c, [q(0, 1), q(0, -1), q(0.86, 0.05)], 4);
      b.cut(a, [q(0.12, 0.3), q(0.12, -0.3), q(0.5, 0.02)], 5); b.cut(c, [q(-0.12, 0.3), q(-0.5, 0.02), q(-0.12, -0.3)], 5);
      b.cut(a, [q(0, -1), q(-0.3, -1.35), q(0.3, -1.35)], 4);
    }
    b.sign(n % 2 ? 56 : 57);
  } },
  { ground: C.gold, edge: C.crimson, draw: (b) => {
    // A bottle straight out of the ice box.
    b.rays(C.ochre, 0, 6.6, 6.4, 10, 1, 0.3);
    b.cut(C.crimson, ring(0, 6.4, 3.4), 2); b.cut(C.cream, ring(0, 6.4, 2.95), 3);
    const half: Pt[] = [[0.42, 11.0], [0.46, 9.4], [0.7, 8.7], [1.25, 7.8], [1.3, 6.6], [1.08, 5.6], [1.3, 4.6], [1.28, 2.7], [1.05, 2.2]];
    b.cut(C.teal, [...half, ...flip(half).reverse()], 4);
    b.cut(C.sky, [[-0.9, 7.6], [-0.95, 6.7], [-0.75, 5.7], [-0.95, 4.6], [-0.93, 3.0], [-0.6, 3.0], [-0.62, 4.6], [-0.42, 5.7], [-0.62, 6.7], [-0.55, 7.8]], 5);
    b.cut(C.crimson, [[-1.18, 5.05], [-1.2, 3.7], [1.2, 3.7], [1.18, 5.05]], 6); b.cut(C.cream, [[-0.7, 4.7], [0, 4.05], [0.7, 4.7], [0.35, 4.72], [0, 4.45], [-0.35, 4.72]], 7);
    b.cut(C.crimson, [[-0.62, 11.0], [-0.5, 11.45], [0.5, 11.45], [0.62, 11.0]], 5);
    for (const [x, y] of [[-3.2, 9.6], [3.3, 9.2], [-3.4, 3.6], [3.4, 3.9]] as const) b.cut(C.cream, [[x, y + 0.9], [x + 0.2, y + 0.2], [x + 0.8, y], [x + 0.2, y - 0.2], [x, y - 0.9], [x - 0.2, y - 0.2], [x - 0.8, y], [x - 0.2, y + 0.2]], 2);
    b.sign(7, 1.35);
  } },
  { ground: C.indigo, edge: C.ochre, draw: (b) => {
    // Truck art: one big flower, smaller ones in the corners.
    const flower = (x: number, y: number, r: number, z: number, big: boolean) => {
      const petal = (n: number, r0: number, r1: number, wide: number, c: string, layer: number, turn: number) => {
        for (let i = 0; i < n; i++) {
          const a = turn + (i / n) * Math.PI * 2, q = (u: number, v: number): Pt => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
          b.cut(c, [q(r0, 0), q(r0 + (r1 - r0) * 0.55, -wide), q(r1 * 0.96, -wide * 0.4), q(r1, 0), q(r1 * 0.96, wide * 0.4), q(r0 + (r1 - r0) * 0.55, wide)], layer);
        }
      };
      if (big) { petal(8, r * 0.3, r, r * 0.30, C.crimson, z, 0.39); petal(8, r * 0.25, r * 0.84, r * 0.17, C.rose, z + 1, 0.39); petal(8, r * 0.2, r * 0.66, r * 0.2, C.gold, z + 2, 0); }
      else petal(6, r * 0.2, r, r * 0.34, C.rose, z, 0.3);
      b.cut(big ? C.cream : C.gold, ring(x, y, r * 0.30, r * 0.3, 12), z + 3);
      if (big) b.cut(C.crimson, ring(x, y, r * 0.18, r * 0.18, 10), z + 4);
    };
    for (const e of [-1, 1]) for (const f of [-1, 1]) {
      b.cut(C.leaf, soft([[e * 0.6, 6 + f * 2.6], [e * 2.4, 6 + f * 3.0], [e * 3.6, 6 + f * 4.6], [e * 1.6, 6 + f * 4.4]], 1), 1);
      flower(e * 3.2, 6 + f * 3.9, 1.05, 2, false);
    }
    flower(0, 6, 3.7, 2, true);
    b.sign(14, 1.3);
  } },
  { ground: C.sky, edge: C.wine, draw: (b) => {
    // An optician who sees everything.
    b.cut(C.bone, [[-4.5, 0.6], [-4.5, 4.0], [4.5, 4.0], [4.5, 0.6]], 1);
    for (const e of [-1, 1]) {
      const o = (p: Pt[]) => (e < 0 ? flip(p) : p);
      b.line(C.ink, o(soft([[0.7, 9.6], [1.9, 10.7], [3.4, 10.4], [4.2, 9.3]], 2, false)), 0.55, 2, true);
      b.cut(C.ink, o(ring(2.35, 6.9, 2.12, 2.12, 24)), 2); b.cut(C.cream, o(ring(2.35, 6.9, 1.74, 1.74, 24)), 3);
      b.cut(C.amber, o(ring(2.35, 6.9, 1.74, 1.74, 14, 0.55, Math.PI - 1.1)), 4);
      b.cut(C.teal, o(ring(2.2, 6.75, 0.85, 0.85, 16)), 4); b.cut(C.ink, o(ring(2.2, 6.75, 0.44, 0.44, 10)), 5); b.cut(C.cream, o(ring(2.45, 7.05, 0.17, 0.17, 6)), 6);
      b.line(C.ink, o(soft([[0.75, 7.25], [1.7, 8.15], [3.0, 8.15], [3.95, 7.25]], 2, false)), 0.2, 6);
    }
    b.line(C.ink, soft([[-0.5, 7.0], [0, 7.6], [0.5, 7.0]], 2, false), 0.36, 3);
    b.sign(60, 2.3);
  } },
  { ground: C.leaf, edge: C.cream, draw: (b) => {
    // Cricket: the bat, the ball and three stumps.
    b.cut(C.gold, ring(-2.4, 9.2, 1.5), 1);
    b.cut(C.bone, [[-4.5, 0.6], [-4.5, 3.1], [4.5, 3.7], [4.5, 0.6]], 1);
    for (let i = 0; i < 3; i++) b.cut(C.cream, [[-2.9 + i * 0.95, 2.6], [-2.45 + i * 0.95, 2.6], [-2.45 + i * 0.95, 7.0], [-2.9 + i * 0.95, 7.0]], 2);
    b.cut(C.crimson, [[-3.0, 7.0], [-1.0, 7.0], [-1.0, 7.32], [-3.0, 7.32]], 3);
    const q = (u: number, v: number): Pt => [1.5 + u * 0.88 + v * 0.47, 6.2 - u * 0.47 + v * 0.88];
    b.cut(C.tan, [q(-0.95, -4.0), q(0.95, -4.0), q(0.95, 1.2), q(0.42, 2.0), q(-0.42, 2.0), q(-0.95, 1.2)], 4);
    b.cut(C.amber, [q(-0.95, -4.0), q(0.35, -4.0), q(0.2, 1.5), q(-0.42, 2.0), q(-0.95, 1.2)], 5);
    b.cut(C.ink, [q(-0.3, 1.8), q(0.3, 1.8), q(0.3, 4.6), q(-0.3, 4.6)], 5);
    b.cut(C.deep, [q(-0.95, -1.6), q(0.95, -1.6), q(0.95, -0.4), q(-0.95, -0.4)], 6);
    b.cut(C.red, ring(3.3, 9.4, 0.95), 4); b.line(C.cream, ring(3.3, 9.4, 0.8, 0.8, 8, -0.9, 2.2), 0.12, 5);
    for (const [x, y] of [[2.1, 10.3], [1.6, 9.5], [1.9, 8.8]] as const) b.line(C.cream, [[x, y], [x - 1.2, y + 0.35]], 0.16, 3, true);
    b.sign(63);
  } },
];
export const MURALS = PAINTINGS.length;
export { C as MURAL_PAINTS, flip, ring as oval, soft };

/** Paint one on the wall in front of you: centre x, foot y, and the room there is for it. */
export function mural(p: Press, x: number, y: number, w: number, h: number, seed: number, out: Extras) {
  const art = PAINTINGS[seed % PAINTINGS.length]!, k = Math.min(w / 10, h / 12), tall = h / k, wide = w / k;
  // Sun and dust have been at the paint, but never down to the brick.
  const paint = (c: string) => p.ink(c, M.plaster, { phase: 110 + (seed & 63) });
  const lift = (z: number) => 0.05 + z * 0.022;
  p.at(x, y, 0, 0, () => {
    const at = ([u, v]: Pt): Pt => [u * k, (v + (tall - 12) / 2) * k];
    paint(art.ground).face(-w / 2, w / 2, 0, h, lift(0));
    paint(art.edge);
    const e = 0.3 * k, t = 0.16 * k;
    p.face(-w / 2 + e, w / 2 - e, e, e + t, lift(1)).face(-w / 2 + e, w / 2 - e, h - e - t, h - e, lift(1)).face(-w / 2 + e, -w / 2 + e + t, e + t, h - e - t, lift(1)).face(w / 2 - e - t, w / 2 - e, e + t, h - e - t, lift(1));
    art.draw({
      cut: (c, o, z) => void paint(c).flat(o.map(at), lift(z)),
      line: (c, o, width, z, taper) => {
        const a: Pt[] = [], b: Pt[] = [], n = o.length - 1;
        o.forEach(([u, v], i) => {
          const [u0, v0] = o[Math.max(0, i - 1)]!, [u1, v1] = o[Math.min(n, i + 1)]!, l = Math.hypot(u1 - u0, v1 - v0) || 1, r = (width / 2) * (taper ? 0.15 + 0.85 * Math.sin((Math.PI * (i + 0.15)) / (n + 0.3)) : 1);
          a.push(at([u + ((v1 - v0) / l) * r, v - ((u1 - u0) / l) * r])); b.push(at([u - ((v1 - v0) / l) * r, v + ((u1 - u0) / l) * r]));
        });
        paint(c).ribbon(a, b, lift(z));
      },
      rays: (c, u, v, r, n, z, turn = 0) => {
        // Rays stop at the frame.
        const lim = (a: number) => Math.min(r * 2, (Math.min(wide, 10) / 2 - 0.62) / Math.max(1e-3, Math.abs(Math.cos(a))), ((Math.sin(a) > 0 ? 11.3 - v : v - 0.7)) / Math.max(1e-3, Math.abs(Math.sin(a))));
        paint(c);
        for (let i = 0; i < n; i++) {
          const a = turn + (i / n) * Math.PI * 2, d = a + Math.PI / n;
          p.flat([at([u, v]), at([u + Math.cos(a) * lim(a), v + Math.sin(a) * lim(a)]), at([u + Math.cos(d) * lim(d), v + Math.sin(d) * lim(d)])], lift(z));
        }
      },
      sign: (cell, up = 1.6) => {
        const [X, Y, Z] = p.spot(0, at([0, up])[1], lift(8));
        out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 8.2 * k, h: 1.62 * k, cell });
      },
    }, seed >> 3);
  });
}
