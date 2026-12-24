import { seen } from "../palette";
import { M, type Press } from "./press";

/**
 * Wooden boats of the Karachi coast: high bows, painted in bands like the trucks
 * on the road above. Each is drawn at the origin with its bow towards +z and the
 * waterline at 0.
 */
const { abs, cos, max, min, PI, pow, sin } = Math;
const s = seen;
const WOOD = s("#9a6238"), DECK = s("#c08a55"), TAR = s("#4a3029"), CREAM = s("#f3e3c4"), RED = s("#b8382f"), BLUE = s("#2d6f9c"), TEAL = s("#2f8583"), GOLD = s("#e2a63a"), GREEN = s("#3f7f5a"), INK = s("#26282f"), GLASS = s("#24404a"), NET = s("#2f8077"), ROPE = s("#d8b67c");
export type Coat = { foot: string; side: string; band: string; rail: string; house: string };
export const COATS: Coat[] = [
  { foot: RED, side: CREAM, band: BLUE, rail: RED, house: CREAM },
  { foot: BLUE, side: RED, band: CREAM, rail: BLUE, house: s("#e9d3a4") },
  { foot: s("#7a2f2a"), side: TEAL, band: GOLD, rail: CREAM, house: CREAM },
  { foot: INK, side: s("#d9763a"), band: CREAM, rail: TEAL, house: s("#8fb7ae") },
];
type Shape = { L: number; B: number; draft: number; bow: number; mid: number; stern: number; rake: number; tail: number; well: number };
type At = { z: number; w: number; top: number; keel: number };

/** Half-width, sheer and keel at a place along the boat, from -1 at the stern to 1 at the bow. */
function rib(h: Shape, t: number): At {
  const w = t > -0.1 ? pow(max(0, 1 - pow((t + 0.1) / 1.1, 2.3)), 0.72) : 1 - (1 - h.tail) * pow((-t - 0.1) / 0.9, 1.8);
  return { z: (t * h.L) / 2, w: max(0.035, w) * (h.B / 2), top: h.mid + (h.bow - h.mid) * pow(max(0, t), 2.1) + (h.stern - h.mid) * pow(max(0, -t), 2), keel: -h.draft * (1 - 0.85 * pow(max(0, t), 4)) };
}
/** A point on the planking: `up` runs from 0 at the waterline to 1 at the rail. */
const skin = (h: Shape, a: At, t: number, up: number, side: number, out = 0): [number, number, number] => {
  const y = up < 0 ? a.keel * -up : a.top * up, wide = up < 0 ? 0.80 * (1 + up * 0.86) : 0.80 + 0.20 * pow(up, 0.8);
  return [side * (a.w * wide + out), y, a.z + h.rake * pow(max(0, t), 3) * (y + h.draft)];
};
/** Planking between two heights, on both sides, in one paint. */
function strake(p: Press, h: Shape, from: number, to: number, out = 0, n = 13) {
  for (let i = 0; i < n; i++) {
    const t0 = -1 + (2 * i) / n, t1 = -1 + (2 * (i + 1)) / n, a = rib(h, t0), b = rib(h, t1);
    p.quad(...skin(h, a, t0, from, 1, out), ...skin(h, a, t0, to, 1, out), ...skin(h, b, t1, to, 1, out), ...skin(h, b, t1, from, 1, out));
    p.quad(...skin(h, b, t1, from, -1, out), ...skin(h, b, t1, to, -1, out), ...skin(h, a, t0, to, -1, out), ...skin(h, a, t0, from, -1, out));
  }
}
function hull(p: Press, h: Shape, c: Coat, art = true) {
  p.ink(c.foot, M.paint, { line: 1 }); strake(p, h, -1, 0); strake(p, h, 0, 0.16);
  p.ink(c.side, M.paint, { line: 1 }); strake(p, h, 0.16, 0.62);
  p.ink(c.band, M.paint, { line: 1 }); strake(p, h, 0.62, 0.86);
  p.ink(c.rail); strake(p, h, 0.86, 1, 0.09);
  // The transom, in the same bands.
  const a = rib(h, -1), rows: [number, number, string][] = [[-1, 0.16, c.foot], [0.16, 0.62, c.side], [0.62, 1, c.band]];
  for (const [u, v, paint] of rows) { p.ink(paint); p.quad(...skin(h, a, -1, u, -1), ...skin(h, a, -1, v, -1), ...skin(h, a, -1, v, 1), ...skin(h, a, -1, u, 1)); }
  // Inside: the lining, the deck and the top of the rail.
  const n = 13, deck = h.well;
  for (let i = 0; i < n; i++) {
    const t0 = -1 + (2 * i) / n, t1 = -1 + (2 * (i + 1)) / n, A = rib(h, t0), B = rib(h, t1), q = (r: At, t: number, side: number, y: number, cut: number): [number, number, number] => { const [x, , z] = skin(h, r, t, 1, side); return [side * max(0.01, abs(x) - cut), y, z]; };
    for (const e of [1, -1]) {
      const a0 = q(A, t0, e, A.top, 0.2), b0 = q(B, t1, e, B.top, 0.2), a1 = q(A, t0, e, min(deck, A.top), 0.24), b1 = q(B, t1, e, min(deck, B.top), 0.24), a2 = skin(h, A, t0, 1, e, 0.09), b2 = skin(h, B, t1, 1, e, 0.09);
      p.ink(WOOD, M.paint, { hollow: 0.2 });
      if (e > 0) p.quad(...b1, ...b0, ...a0, ...a1); else p.quad(...a1, ...a0, ...b0, ...b1);
      p.ink(c.rail);
      if (e > 0) p.quad(...a0, ...b0, ...b2, ...a2); else p.quad(...a2, ...b2, ...b0, ...a0);
    }
    const l = q(A, t0, -1, deck, 0.24), r = q(A, t0, 1, deck, 0.24), l1 = q(B, t1, -1, deck, 0.24), r1 = q(B, t1, 1, deck, 0.24);
    p.ink(DECK, M.plank, { hollow: 0.1 }).quad(...l, ...r, ...r1, ...l1);
  }
  // The stem stands proud of the bow.
  const b = rib(h, 1), top = skin(h, b, 1, 1, 0), foot = skin(h, b, 1, 0, 0);
  p.ink(c.band).rod(0, foot[1] - 0.2, foot[2] - 0.05, 0, top[1] + h.B * 0.16, top[2] + h.rake * 0.3, 0.11);
  if (!art) return;
  // Diamonds along the band, and an eye on each bow so the boat can find its way home.
  const count = Math.round(h.L / 1.15);
  for (let i = 1; i < count - 2; i++) {
    const t = -1 + (2 * (i + 0.5)) / count, d = 0.5 / h.L, r = rib(h, t), l = rib(h, t - d * 1.3), m = rib(h, t + d * 1.3);
    p.ink(i % 2 ? c.side : c.rail, M.paint, { line: 1 });
    for (const e of [1, -1]) {
      const A = skin(h, l, t - d * 1.3, 0.74, e, 0.02), B = skin(h, r, t, 0.65, e, 0.02), C = skin(h, m, t + d * 1.3, 0.74, e, 0.02), D = skin(h, r, t, 0.83, e, 0.02);
      if (e > 0) p.quad(...A, ...D, ...C, ...B); else p.quad(...A, ...B, ...C, ...D);
    }
  }
  for (const e of [1, -1]) for (const [k, paint, o] of [[1, INK, 0.03], [0.8, CREAM, 0.045], [0.34, INK, 0.06]] as const) {
    const t = 0.76, w = 0.052 * k * min(1, 15 / h.L), y = 0.13 * k, A = skin(h, rib(h, t - w * 1.5), t - w * 1.5, 0.42, e, o), B = skin(h, rib(h, t), t, 0.42 - y, e, o), C = skin(h, rib(h, t + w * 1.5), t + w * 1.5, 0.44, e, o), D = skin(h, rib(h, t), t, 0.42 + y, e, o);
    p.ink(paint, M.paint, { line: 1 });
    if (e > 0) p.quad(...A, ...D, ...C, ...B); else p.quad(...A, ...B, ...C, ...D);
  }
}
/** A small cloth flag on a line or a pole. */
const flag = (p: Press, x: number, y: number, z: number, c: string, k = 1) => p.ink(c, M.cloth).quad(x, y - 0.8 * k, z, x + 0.12, y - 0.52 * k, z - 1.3 * k, x + 0.1, y - 0.2 * k, z - 1.3 * k, x, y, z, [0, 0, 1, 0, 1, 1, 0, 1]).quad(x, y, z, x + 0.1, y - 0.2 * k, z - 1.3 * k, x + 0.12, y - 0.52 * k, z - 1.3 * k, x, y - 0.8 * k, z, [0, 1, 1, 1, 1, 0, 0, 0]);
/** A heap of net with its floats. */
export function net(p: Press, x: number, y: number, z: number, r: number, h: number, paint = NET, floats = 5) {
  p.at(x, y, z, x * 3.1 + z, () => {
    for (const [u, v, k] of [[0, 0, 1], [r * 0.62, r * 0.22, 0.62], [-r * 0.5, r * 0.42, 0.5]] as const)
      p.ink(paint, M.jali, { phase: 10 }).lathe([[r * k, 0], [r * k * 1.02, h * k * 0.28], [r * k * 0.8, h * k * 0.66], [r * k * 0.42, h * k * 0.95], [0.02, h * k * 1.04]], u, 0, v, 8, true, u);
    p.ink(ROPE).rod(-r * 1.1, 0.06, r * 0.3, r * 0.2, 0.06, r * 1.25, 0.05).rod(r * 0.2, 0.06, r * 1.25, r * 1.2, 0.06, r * 0.7, 0.05);
    for (let i = 0; i < floats; i++) { const a = 0.5 + i * 0.52, q = r * (1.02 + 0.16 * sin(i * 5)); p.ink(i % 3 === 2 ? RED : GOLD).lathe([[0.04, 0], [0.24, 0.1], [0.28, 0.25], [0.2, 0.42], [0.04, 0.5]], sin(a) * q, 0, cos(a) * q, 6, true); }
  });
}
/** The wheelhouse at the stern: painted boards, windows all round and a wide roof. */
function cabin(p: Press, c: Coat, x: number, y: number, z: number, w: number, d: number, h: number) {
  p.at(x, y, z, 0, () => {
    p.ink(c.house).box(-w, w, 0, h, -d, d, "ud").ink(c.band).box(-w - 0.05, w + 0.05, 0, h * 0.3, -d - 0.05, d + 0.05, "d");
    for (const [L, K, yaw] of [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]] as const) p.at(0, 0, 0, yaw, () => {
      const n = max(1, Math.round(L / 0.62));
      for (let i = 0; i < n; i++) { const a = -L + 0.2 + (i * (2 * L - 0.2)) / n, b = a + (2 * L - 0.2) / n - 0.2; p.ink(GLASS, M.glass, { phase: 30 + i * 40 }).face(a, b, h * 0.48, h * 0.84, K + 0.03, [0, 0, 1, 0, 1, 1, 0, 1]); }
      p.ink(c.rail).box(-L, L, h * 0.42, h * 0.47, K, K + 0.1, "b");
    });
    p.ink(c.rail).box(-w - 0.4, w + 0.4, h, h + 0.13, -d - 0.35, d + 0.55, "").ink(c.side).box(-w - 0.3, w + 0.3, h + 0.13, h + 0.22, -d - 0.25, d + 0.45, "d");
    p.ink(TAR, M.iron).rod(w * 0.6, h, -d * 0.4, w * 0.6, h + 1.3, -d * 0.4, 0.09);
  });
}
/** Fishing boat with a wheelhouse, a mast and its nets on deck. */
export const fisher = (p: Press, i = 0) => {
  const c = COATS[i % 4]!, h: Shape = { L: 15.5, B: 4.7, draft: 1, bow: 3.6, mid: 1.35, stern: 1.9, rake: 0.36, tail: 0.74, well: 0.75 };
  hull(p, h, c);
  cabin(p, c, 0, h.well, -4.3, 1.25, 1.35, 2.2);
  const m = 1.9, top = 8.4;
  p.ink(WOOD).rod(0, 0.6, m, 0, top, m - 0.2, 0.13).rod(-2.1, top - 2, m - 0.1, 2.1, top - 1.7, m - 0.1, 0.075).rod(0, top - 1.8, m, 0.3, 4.4, m - 4.6, 0.07);
  p.ink(TAR, M.paint, { line: 0 }).rod(0, top - 0.1, m - 0.2, 0, 3.8, 8.1, 0.022).rod(0, top - 0.1, m - 0.2, 0, 3.1, -4.4, 0.022).rod(0, top - 1, m - 0.2, 1.95, 1.6, m - 0.6, 0.02).rod(0, top - 1, m - 0.2, -1.95, 1.6, m - 0.6, 0.02);
  flag(p, 0, top + 0.1, m - 0.2, i % 2 ? GREEN : RED);
  for (let k = 0; k < 4; k++) flag(p, 0, top - 0.75 - k * 0.98, m + 1.1 + k * 1.34, [RED, GOLD, TEAL, CREAM, BLUE, GREEN][(k + i) % 6]!, 0.46);
  net(p, 0.2, h.well, 4.1, 1.05, 0.9, i % 2 ? NET : s("#3b6f8f"), 4);
  p.ink(WOOD, M.plank).box(-1.5, -0.6, h.well, h.well + 0.6, -1.6, -0.5, "d").box(0.55, 1.45, h.well, h.well + 0.5, -1.3, -0.3, "d").ink(BLUE).lathe([[0.36, 0], [0.4, 0.5], [0.36, 1]], -1, h.well, 0.5, 8, false);
};
/** Open rowing boat with a striped shade. */
export const skiff = (p: Press, i = 0) => {
  const c = COATS[(i + 1) % 4]!, h: Shape = { L: 7.2, B: 2.3, draft: 0.4, bow: 1.5, mid: 0.72, stern: 0.95, rake: 0.4, tail: 0.6, well: 0.16 };
  hull(p, h, c, false);
  p.ink(DECK, M.plank); for (const z of [-1.9, 0, 1.7]) p.box(-0.98, 0.98, 0.5, 0.6, z - 0.2, z + 0.2, "");
  p.ink(WOOD).rod(-1.25, 0.86, -1.6, -2.1, 0.5, 2.1, 0.05).rod(1.25, 0.86, -1.6, 2.1, 0.5, 2.1, 0.05);
  if (i % 2) {
    for (const x of [-0.85, 0.85]) for (const z of [-1.8, 1.1]) p.rod(x, 0.5, z, x, 2.5, z, 0.045);
    p.ink([RED, GOLD][(i >> 1) & 1]!, M.cloth, { phase: 1 }).quad(-1.1, 2.4, 1.4, 1.1, 2.4, 1.4, 1.1, 2.75, -0.35, -1.1, 2.75, -0.35, [0, 0, 4, 0, 4, 1, 0, 1]).quad(-1.1, 2.75, -0.35, 1.1, 2.75, -0.35, 1.1, 2.4, -2.1, -1.1, 2.4, -2.1, [0, 0, 4, 0, 4, 1, 0, 1]);
    p.quad(1.1, 2.37, 1.4, -1.1, 2.37, 1.4, -1.1, 2.37, -2.1, 1.1, 2.37, -2.1, [0, 0, 4, 0, 4, 1, 0, 1]);
  }
};
/** A trading dhow under one great slanted sail. */
export const dhow = (p: Press, i = 0) => {
  const c = COATS[(i * 2 + 3) % 4]!, h: Shape = { L: 23, B: 6.6, draft: 1.5, bow: 4.6, mid: 2, stern: 3.7, rake: 0.55, tail: 0.8, well: 1.1 };
  hull(p, { ...h }, { ...c, side: WOOD, foot: TAR });
  // The raised stern with its little rail, then cargo in the waist.
  p.ink(DECK, M.plank).box(-2.5, 2.5, 2.4, 2.56, -11, -6.2, "").ink(c.band).box(-2.5, 2.5, 1.1, 2.4, -6.35, -6.2, "bud").ink(GLASS, M.glass, { phase: 60 }).face(-1.6, -0.5, 1.5, 2.15, -6.18, [0, 0, 1, 0, 1, 1, 0, 1]).face(0.5, 1.6, 1.5, 2.15, -6.18, [0, 0, 1, 0, 1, 1, 0, 1]);
  p.ink(ROPE, M.cloth); for (const [x, z, k] of [[-1.1, -2, 1], [0.9, -2.6, 0.9], [-0.2, -0.4, 1.1], [1.2, 0.4, 0.8]] as const) p.lathe([[0.9 * k, 0], [1.05 * k, 0.5 * k], [0.7 * k, 1.1 * k], [0.1, 1.3 * k]], x, 1.1, z, 7, true);
  const m = 1.4, top = 13.5, A: [number, number, number] = [0.5, 3.6, 11.6], B: [number, number, number] = [-0.6, 21.5, -6.4], C: [number, number, number] = [-1.9, 4.2, -8.6];
  p.ink(WOOD).rod(0, 0.8, m, 0, top, m + 0.5, 0.2).rod(...A, ...B, 0.14);
  p.ink(TAR, M.paint, { line: 0 }).rod(...C, 0, 2.7, -9.6, 0.03).rod(0, top, m + 0.5, 2.7, 2.4, -0.4, 0.03).rod(0, top, m + 0.5, -2.7, 2.4, -0.4, 0.03);
  // The sail bellies away from the wind. Seams run from top to foot.
  const cloth = [CREAM, s("#d9763a"), s("#e2c07a")][i % 3]!, n = 7, at = (u: number, v: number): [number, number, number] => {
    // u along the yard from the bow end, v from the yard down to the sheet.
    const Y = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u], belly = 2.6 * sin(PI * u) * sin(PI * min(1, v * 1.05)) * (0.4 + 0.6 * u);
    return [Y[0]! + (C[0] - Y[0]!) * v - belly, Y[1]! + (C[1] - Y[1]!) * v, Y[2]! + (C[2] - Y[2]!) * v];
  };
  for (let a = 0; a < n; a++) for (let b = 0; b < 5; b++) {
    const u0 = a / n, u1 = (a + 1) / n, v0 = b / 5, v1 = (b + 1) / 5, P = at(u0, v0), Q = at(u1, v0), R = at(u1, v1), S = at(u0, v1);
    p.ink(a === 3 ? RED : cloth, M.cloth).quad(...P, ...S, ...R, ...Q, [0, 1, 0, 0, 1, 0, 1, 1]).quad(...Q, ...R, ...S, ...P, [1, 1, 1, 0, 0, 0, 0, 1]);
  }
  flag(p, 0, top + 1.1, m + 0.5, GREEN, 1.4);
  p.ink(WOOD).rod(0, 2.5, -10.9, 0, 6, -11.6, 0.09);
  flag(p, 0, 6, -11.6, c.rail, 1.3);
};
/** The harbour ferry: an open upper deck under a long striped shade. */
export const ferry = (p: Press, i = 0) => {
  const c = COATS[i % 2 ? 2 : 0]!, h: Shape = { L: 25, B: 7.4, draft: 1.3, bow: 4.2, mid: 2.1, stern: 2.6, rake: 0.3, tail: 0.86, well: 1.3 };
  hull(p, h, c);
  p.at(0, h.well, -1.8, 0, () => {
    const w = 2.7, d = 7.4, H = 2.7;
    p.ink(c.house).box(-w, w, 0, H, -d, d, "ud").ink(c.band).box(-w - 0.05, w + 0.05, 0, 0.85, -d - 0.05, d + 0.05, "d");
    for (const [L, K, yaw] of [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]] as const) p.at(0, 0, 0, yaw, () => { const n = Math.round(L / 0.85); for (let k = 0; k < n; k++) { const a = -L + 0.3 + (k * (2 * L - 0.4)) / n; p.ink(GLASS, M.glass, { phase: 20 + k * 31 }).face(a, a + (2 * L - 0.4) / n - 0.25, 1.1, 2.2, K + 0.04, [0, 0, 1, 0, 1, 1, 0, 1]); } });
    p.ink(c.rail).box(-w - 0.45, w + 0.45, H, H + 0.16, -d - 0.4, d + 0.8, "");
    // Upper deck: rail, posts, benches and the shade.
    p.ink(CREAM); for (let k = 0; k < 7; k++) for (const e of [-1, 1]) p.rod(e * (w + 0.2), H, -d + 0.2 + (k * (2 * d - 0.2)) / 6, e * (w + 0.2), H + 2.6, -d + 0.2 + (k * (2 * d - 0.2)) / 6, 0.07);
    p.ink(c.band); for (const y of [0.5, 0.95]) { for (const e of [-1, 1]) p.box(e * (w + 0.2) - 0.05, e * (w + 0.2) + 0.05, H + y, H + y + 0.09, -d + 0.1, d, ""); p.box(-w - 0.2, w + 0.2, H + y, H + y + 0.09, -d + 0.05, -d + 0.15, ""); }
    p.ink(DECK, M.plank); for (let k = 0; k < 5; k++) p.box(-w + 0.5, w - 0.5, H + 0.4, H + 0.52, -5.4 + k * 2.4, -4.8 + k * 2.4, "");
    const stripe = [RED, TEAL][i & 1]!;
    p.ink(stripe, M.cloth, { phase: 1 }).quad(0, H + 3.2, d + 0.6, -w - 0.7, H + 2.55, d + 0.6, -w - 0.7, H + 2.55, -d - 0.2, 0, H + 3.2, -d - 0.2, [0, 1, 0, 0, 18, 0, 18, 1]).quad(w + 0.7, H + 2.55, d + 0.6, 0, H + 3.2, d + 0.6, 0, H + 3.2, -d - 0.2, w + 0.7, H + 2.55, -d - 0.2, [0, 0, 0, 1, 18, 1, 18, 0]);
    p.ink(stripe, M.cloth, { phase: 1, hollow: 0.3 }).quad(-w - 0.7, H + 2.5, d + 0.6, w + 0.7, H + 2.5, d + 0.6, w + 0.7, H + 2.5, -d - 0.2, -w - 0.7, H + 2.5, -d - 0.2, [0, 0, 7, 0, 7, 1, 0, 1]);
    p.ink(RED).lathe([[0.62, 0], [0.56, 2.2]], 0, H + 3, -4.6, 9, true).ink(INK).lathe([[0.6, 0], [0.58, 0.6]], 0, H + 5.2, -4.6, 9, true);
  });
  cabin(p, c, 0, h.well + 2.86, 5.4, 1.5, 1.2, 2.2);
  p.ink(WOOD).rod(0, 2, 9.6, 0, 9.4, 9.2, 0.1); flag(p, 0, 9.4, 9.2, GREEN, 1.3);
  // Tyres along the side, as on every working ferry.
  for (const e of [-1, 1]) for (let k = 0; k < 6; k++) { const t = -0.8 + k * 0.28, a = rib(h, t), [x, y, z] = skin(h, a, t, 0.6, e, 0.12); p.at(x, y, z, (e * PI) / 2, () => p.ink(INK).ribbon(Array.from({ length: 9 }, (_, j): [number, number] => [sin((j / 8) * 2 * PI) * 0.28, cos((j / 8) * 2 * PI) * 0.28]), Array.from({ length: 9 }, (_, j): [number, number] => [sin((j / 8) * 2 * PI) * 0.52, cos((j / 8) * 2 * PI) * 0.52]), 0.05)); }
};
