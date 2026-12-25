import { rnd } from "../build/facade";
import { tube, type V3 } from "../build/fittings";
import { M, type Press } from "../build/press";
import { seen } from "../palette";

/** What old trees leave behind: fallen stems, stumps, dead standing wood and the mushrooms on it. */
const { cos, PI, sin } = Math;
const BARK = seen("#86594a"), DARK = seen("#5d3d34"), WOOD = seen("#d9a56e"), HEART = seen("#8d5636"), GREY = seen("#a08672"), MOSS = seen("#7f8c35"), DEEP = seen("#5f7032"), CREAM = seen("#efdcb8"), CAP = seen("#cf5a2c"), GOLD = seen("#dd9a35");

type Ring = { at: V3; r: (j: number) => number };
/** Bark between rings. \`up\` is the way the stem runs: x for a fallen one, y for one that stands. */
function bark(p: Press, rings: Ring[], sides: number, up: "x" | "y", paint: string, id: number, lift = 0, from = 0, to = sides) {
  const point = (g: Ring, j: number): V3 => { const a = (j / sides) * 2 * PI, r = g.r(((j % sides) + sides) % sides) + lift; return up === "x" ? [g.at[0], g.at[1] + sin(a) * r, g.at[2] + cos(a) * r] : [g.at[0] + sin(a) * r, g.at[1], g.at[2] + cos(a) * r]; };
  p.ink(paint, M.crag, { phase: id });
  for (let i = 1; i < rings.length; i++) for (let j = from; j < to; j++) {
    const a = rings[i - 1]!, b = rings[i]!, run = up === "x" ? a.at[0] : a.at[1], end = up === "x" ? b.at[0] : b.at[1];
    if (up === "x") p.quad(...point(a, j), ...point(b, j), ...point(b, j + 1), ...point(a, j + 1), [j * 0.75, run * 0.6, j * 0.75, end * 0.6, j * 0.75 + 0.75, end * 0.6, j * 0.75 + 0.75, run * 0.6]);
    else p.quad(...point(a, j), ...point(a, j + 1), ...point(b, j + 1), ...point(b, j), [j * 0.75, run * 0.6, j * 0.75 + 0.75, run * 0.6, j * 0.75 + 0.75, end * 0.6, j * 0.75, end * 0.6]);
  }
  return point;
}

/** A fallen stem ten long and about two thick, with a thick blanket of moss. */
export function log(p: Press) {
  const r = rnd(911), n = 11, sides = 11, rough = Array.from({ length: sides }, () => 0.93 + 0.14 * r());
  const rings: Ring[] = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, R = 1.06 - 0.3 * t + 0.05 * sin(i * 2.3); return { at: [-5 + 10 * t, 0.05 * sin(i * 1.7), 0.09 * sin(i * 0.9)], r: (j) => R * rough[j]! * (i ? 1 : 1.09) }; });
  const point = bark(p, rings, sides, "x", BARK, 60);
  // The butt end: pale rings round a rotten heart.
  const first = rings[0]!, x = first.at[0];
  const disc = (k: number, out: number, paint: string, hollow = 0) => { p.ink(paint, M.paint, { hollow }); for (let j = 0; j < sides; j++) { const a = point(first, j), b = point(first, j + 1), s = (v: V3): V3 => [x - out, first.at[1] + (v[1] - first.at[1]) * k, first.at[2] + (v[2] - first.at[2]) * k]; p.quad(...s(b), ...s(a), x - out, first.at[1], first.at[2], x - out, first.at[1], first.at[2]); } };
  disc(1, 0, DARK); disc(0.86, 0.03, WOOD); disc(0.62, 0.05, HEART); disc(0.56, 0.07, WOOD); disc(0.34, 0.09, HEART, 0.9);
  // The far end broke: long splinters.
  const last = rings[n]!, X = last.at[0];
  for (let j = 0; j < sides; j++) { const a = point(last, j), b = point(last, j + 1), long = 0.3 + 1.3 * r() * r(), tip: V3 = [X + long, (a[1] + b[1]) * 0.42, (a[2] + b[2]) * 0.42]; p.ink(j % 3 ? WOOD : HEART).quad(...a, ...tip, ...tip, ...b).quad(X - 0.2, last.at[1], last.at[2], ...b, ...tip, ...tip); }
  // Moss lies over the top and hangs down unevenly on both sides.
  const edge = (i: number, s: number) => 0.25 * PI - s * (0.10 * sin(i * 1.9 + s) + 0.16 * r()) * PI, low = Array.from({ length: n + 1 }, (_, i) => edge(i, 1)), high = Array.from({ length: n + 1 }, (_, i) => PI - edge(i, -1) * 0.9);
  const over = (i: number, a: number, k: number): V3 => { const g = rings[i]!, R = g.r(Math.round((a / (2 * PI)) * sides) % sides) + k; return [g.at[0], g.at[1] + sin(a) * R, g.at[2] + cos(a) * R]; };
  for (let i = 1; i < n; i++) {
    const A = (k: number, t: number) => low[k]! + (high[k]! - low[k]!) * t;
    p.ink(MOSS, M.lawn, { phase: 0 });
    for (let t = 0; t < 4; t++) p.quad(...over(i - 1, A(i - 1, t / 4), 0.13), ...over(i, A(i, t / 4), 0.13), ...over(i, A(i, (t + 1) / 4), 0.13), ...over(i - 1, A(i - 1, (t + 1) / 4), 0.13));
    p.ink(DEEP);
    p.quad(...over(i - 1, low[i - 1]!, -0.02), ...over(i, low[i]!, -0.02), ...over(i, low[i]!, 0.13), ...over(i - 1, low[i - 1]!, 0.13));
    p.quad(...over(i - 1, high[i - 1]!, 0.13), ...over(i, high[i]!, 0.13), ...over(i, high[i]!, -0.02), ...over(i - 1, high[i - 1]!, -0.02));
  }
  // What is left of its arms, and shelves of fungus.
  p.ink(BARK, M.paint);
  for (const [at, a, long] of [[-1.4, 0.9, 1.5], [1.2, 2.3, 2.1], [3.1, 1.3, 1.2]] as const) tube(p, [at, sin(a) * 0.8, cos(a) * 0.8], [at + 0.7, sin(a) * (0.8 + long), cos(a) * (0.8 + long)], 0.2, 0.07, 6);
  for (const [at, y, w] of [[-3.2, 0.1, 0.42], [-2.7, 0.34, 0.34], [-2.95, -0.16, 0.3], [2.2, 0.18, 0.36], [2.6, 0.02, 0.28]] as const) { p.ink(GOLD).lathe([[w * 0.75, -0.03], [w, 0.02], [w * 0.7, 0.09], [0.02, 0.12]], at, y, 0.92, 9, true); p.ink(CREAM).lathe([[0.02, -0.05], [w * 0.75, -0.03]], at, y, 0.92, 9, true); }
}

/** Buttressed foot of a tree: radius at a height, for each side. */
const foot = (R: number, lobes: number, spread: number, sides: number, spin: number) => (j: number) => R * (1 + spread * Math.pow(0.5 + 0.5 * cos((j / sides) * 2 * PI * lobes + spin), 2));
/** A stump three wide and two high that broke rather than being cut. */
export function stump(p: Press) {
  const r = rnd(53), sides = 13, tops = Array.from({ length: sides }, (_, j) => 1.45 + 0.95 * r() * r() + 0.35 * sin(j * 0.9));
  const rings: Ring[] = [[-0.5, 1.34, 0.75], [0.12, 1.12, 0.55], [0.5, 0.98, 0.26], [1.05, 0.93, 0.08]].map(([y, R, k]) => ({ at: [0, y!, 0] as V3, r: foot(R!, 5, k!, sides, 0.4) }));
  const point = bark(p, rings, sides, "y", BARK, 90), brim = rings[3]!;
  for (let j = 0; j < sides; j++) {
    const a = point(brim, j), b = point(brim, j + 1), A: V3 = [a[0] * 0.98, tops[j]!, a[2] * 0.98], B: V3 = [b[0] * 0.98, tops[(j + 1) % sides]!, b[2] * 0.98], k = 0.72;
    p.ink(BARK, M.crag, { phase: 90 }).quad(...a, ...b, ...B, ...A, [j * 0.75, 0.6, j * 0.75 + 0.75, 0.6, j * 0.75 + 0.75, 1.4, j * 0.75, 1.4]);
    p.ink(WOOD).quad(...A, ...B, B[0] * k, B[1] - 0.32, B[2] * k, A[0] * k, A[1] - 0.32, A[2] * k);
    p.ink(HEART).quad(A[0] * k, A[1] - 0.32, A[2] * k, B[0] * k, B[1] - 0.32, B[2] * k, 0, 0.75, 0, 0, 0.75, 0, undefined, [0.1, 0.95]);
  }
  // Moss on the side away from the light.
  p.ink(MOSS, M.lawn);
  for (let j = 5; j < 11; j++) { const lo = rings[1]!, hi = rings[2]!, s = 1.05, q = (g: Ring, k: number, y: number): V3 => { const v = point(g, k); return [v[0] * s, y, v[2] * s]; }, t0 = 0.55 + 0.4 * sin(j * 2.1), t1 = 0.55 + 0.4 * sin((j + 1) * 2.1); p.quad(...q(rings[0]!, j, -0.3), ...q(rings[0]!, j + 1, -0.3), ...q(lo, j + 1, 0.14), ...q(lo, j, 0.14)).quad(...q(lo, j, 0.14), ...q(lo, j + 1, 0.14), ...q(hi, j + 1, t1), ...q(hi, j, t0)); }
}

/** A dead stem still standing, three wide at the foot and fourteen high. */
export function snag(p: Press) {
  const r = rnd(17), sides = 11;
  const rings: Ring[] = [[-0.6, 1.2, 0.7], [0.5, 0.98, 0.5], [1.6, 0.84, 0.2], [4, 0.76, 0.05], [7.5, 0.66, 0], [11, 0.55, 0]].map(([y, R, k], i) => ({ at: [0.16 * sin(i * 1.3), y!, 0.14 * cos(i * 1.9)] as V3, r: foot(R!, 5, k!, sides, 1.1) }));
  const point = bark(p, rings, sides, "y", GREY, 130), top = rings[5]!;
  for (let j = 0; j < sides; j++) {
    const a = point(top, j), b = point(top, j + 1), tall = 0.5 + 3 * r() * r() + (j < 4 ? 1.3 : 0), m: V3 = [(a[0] + b[0]) / 2 - top.at[0], 0, (a[2] + b[2]) / 2 - top.at[2]], tip: V3 = [top.at[0] + m[0] * 0.92, 11 + tall, top.at[2] + m[2] * 0.92];
    p.ink(GREY, M.crag, { phase: 130 }).quad(...a, ...b, ...tip, ...tip, [0, 0, 0.75, 0, 0.4, tall, 0.4, tall]);
    p.ink(HEART).quad(...b, ...a, ...tip, ...tip, undefined, [0.5, 0.1]);
  }
  p.ink(GREY, M.paint);
  for (const [y, a, long, up] of [[5.2, 0.6, 2.6, 0.9], [6.9, 2.9, 1.9, 0.5], [8.6, 4.6, 2.9, 1.5], [9.7, 1.5, 1.4, 0.7]] as const) { const m: V3 = [sin(a) * long * 0.7, y + up * 0.3, cos(a) * long * 0.7]; tube(p, [sin(a) * 0.3, y, cos(a) * 0.3], m, 0.19, 0.12, 6, false); tube(p, m, [sin(a + 0.25) * long, y + up, cos(a + 0.25) * long], 0.12, 0.03, 6); }
  p.ink(GOLD); for (const [y, a, w] of [[2.4, 0.2, 0.4], [2.9, 0.5, 0.32], [3.5, 0.1, 0.36], [2.1, 3.4, 0.38], [2.7, 3.7, 0.3]] as const) p.lathe([[w * 0.75, -0.03], [w, 0.02], [w * 0.7, 0.09], [0.02, 0.12]], sin(a) * 0.84, y, cos(a) * 0.84, 9, true);
}

/** Mushrooms in a ring one and a half wide. */
export function caps(p: Press) {
  const r = rnd(31);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, d = i ? 0.22 + 0.36 * r() : 0, h = 0.34 + 0.5 * r(), w = 0.15 + 0.2 * r(), x = cos(a) * d, z = sin(a) * d;
    p.ink(CREAM).lathe([[w * 0.3, 0], [w * 0.22, h]], x, 0, z, 7, true);
    p.ink(CREAM).lathe([[w * 0.2, h * 0.98], [w * 0.94, h * 0.9]], x, 0, z, 9, true);
    p.ink(i % 3 === 2 ? GOLD : CAP).lathe([[w * 0.94, h * 0.9], [w, h * 0.96], [w * 0.8, h * 0.96 + w * 0.42], [w * 0.4, h * 0.96 + w * 0.62], [0.01, h * 0.96 + w * 0.68]], x, 0, z, 9, true);
  }
}
