import { C, M, PI, ceil, cos, floor, hypot, max, min, rnd, round, seen, sin, type Level, type Press, type V3 } from "../places/kit";

/** Parts of Windcatcher House: walls of rammed earth, the wind towers, ajrak and ralli patterns, agaves and kites. */

export const OCHRE = seen("#cc9150"), SAND = seen("#d9ab69"), TERRA = seen("#c17a4a"), CLAY = seen("#b2683f"), RED = seen("#88392b"), LIME = seen("#eed8ab"), PALE = seen("#e8c890"), TEAK = seen("#7a4a2c"), OLD = seen("#a56a3c");
export const INDIGO = seen("#243a78"), MADDER = seen("#a5302b"), CHALK = seen("#f3e8cf"), GLOW = seen("#b9733f"), HOOD = seen("#ecd3a2"), AGAVE = seen("#6f9476"), DRY = seen("#c9a24c");
/** Layers of earth from the ground up, as thickness and paint, for each level of detail. They start again at the top of the list. */
const BANDS: Record<Level, [number, string][]> = {
  2: [[1.2, TERRA], [1.35, OCHRE], [0.12, RED], [0.8, CLAY], [1.4, OCHRE], [0.15, PALE], [1.1, TERRA], [0.5, SAND], [1.5, OCHRE], [0.13, RED], [1.1, TERRA], [0.9, SAND]],
  1: [[1.9, TERRA], [1.7, OCHRE], [0.2, RED], [1.5, CLAY], [1.9, OCHRE], [1.6, SAND]],
  0: [[2.8, TERRA], [2.6, OCHRE], [2.4, CLAY], [2.4, SAND]],
};
export type Way = (u: number, y: number) => V3;
/** An opening in a wall of earth: its middle along the wall, width, foot, height of the straight part and of the arch above. */
export type Gap = { u: number; w: number; foot: number; h: number; rise?: number };
const crown = (g: Gap, u: number) => g.foot + g.h + (g.rise ?? 0) * Math.sqrt(max(0, 1 - ((u - g.u) / (g.w / 2)) ** 2));
/** Into how many pieces the head of an arch is cut. */
const arcs = (d: Level, g: Gap) => (g.w < 1 ? 2 : d > 1 ? 6 : 4);
/** Which way a wall faces at u. */
export function out(at: Way, u: number): [number, number] { const [a, , b] = at(u - 0.05, 0), [c, , e] = at(u + 0.05, 0), l = hypot(c - a, e - b) || 1; return [-(e - b) / l, (c - a) / l]; }
/** Moves into the wall at u: x along it to the right, z out of it. */
export function into(p: Press, at: Way, u: number, make: () => void) { const [x, , z] = at(u, 0), [a, b] = out(at, u); p.at(x, 0, z, Math.atan2(a, b), make); }
/** A wall of rammed earth along any line. `at` gives a point for a place u along it (left to right as seen from outside) and a height. */
export function earth(p: Press, d: Level, at: Way, u0: number, u1: number, step: number, lo: (u: number) => number, hi: (u: number) => number, gaps: Gap[] = [], seed = 0, wave = 1) {
  const cuts = new Set<number>([u0, u1]), put = (a: number, b: number, s: number) => { const n = max(1, ceil((b - a) / s - 0.01)); for (let i = 0; i <= n; i++) cuts.add(a + ((b - a) * i) / n); };
  let from = u0;
  for (const g of [...gaps].sort((a, b) => a.u - b.u)) { const l = g.u - g.w / 2, r = g.u + g.w / 2; if (l > from) put(from, l, step); put(l, r, g.rise ? g.w / arcs(d, g) : step); from = max(from, r); }
  if (from < u1) put(from, u1, step);
  const U = [...cuts].sort((a, b) => a - b).filter((u, i, l) => !i || u - l[i - 1]! > 1e-3), list = BANDS[d], top = max(...U.map(hi)), ledge = (y: number, k: number, u: number) => y + wave * (0.24 * sin(u * 0.34 + y * 0.45 + seed) + 0.07 * sin(u * 0.97 + k * 2.7));
  for (let i = 0; i < U.length - 1; i++) {
    const a = U[i]!, b = U[i + 1]!, m = (a + b) / 2, here = gaps.filter((g) => Math.abs(m - g.u) < g.w / 2).sort((g, h) => g.foot - h.foot);
    // What stands between the ground, the openings and the top.
    const spans: [V3, V3][] = []; let foot: [number, number] = [lo(a), lo(b)];
    for (const g of here) { spans.push([[foot[0], foot[1], 0], [g.foot, g.foot, 0]]); foot = [crown(g, a), crown(g, b)]; }
    spans.push([[foot[0], foot[1], 0], [hi(a), hi(b), 0]]);
    for (const [f, t] of spans) for (let k = 0, y = -0.7; y < top; k++) {
      const [thick, paint] = list[(k + seed) % list.length]!, y0 = y, y1 = (y += thick);
      if (y1 < min(f[0], f[1]) - 0.4 || y0 > max(t[0], t[1]) + 0.4) continue;
      const cap = (v: number, e: 0 | 1) => max(f[e], min(t[e], v)), A = cap(ledge(y0, k, a), 0), B = cap(ledge(y0, k, b), 1), E = cap(ledge(y1, k + 1, b), 1), D = cap(ledge(y1, k + 1, a), 0);
      if (D - A < 0.005 && E - B < 0.005) continue;
      p.ink(paint, M.plaster, { phase: 122, line: 1 }).quad(...at(a, A), ...at(b, B), ...at(b, E), ...at(a, D));
    }
  }
}
/** The rounded lime edge on top of a wall, `t` wide, and the inner side of the parapet as far down as `down`. */
export function coping(p: Press, d: Level, at: Way, u0: number, u1: number, step: number, hi: (u: number) => number, t: (u: number) => number, down = 0) {
  const n = max(1, ceil((u1 - u0) / step)), on = (u: number, back: number, up: number): V3 => { const [x, , z] = at(u, hi(u)), [a, b] = out(at, u); return [x - a * back, hi(u) + up, z - b * back]; };
  for (let i = 0; i < n; i++) {
    const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, w = t(a), v = t(b);
    p.ink(LIME, M.plaster, { phase: 122, line: 1 });
    if (d) p.quad(...on(a, 0, 0), ...on(b, 0, 0), ...on(b, v * 0.3, 0.16), ...on(a, w * 0.3, 0.16)).quad(...on(a, w * 0.3, 0.16), ...on(b, v * 0.3, 0.16), ...on(b, v, 0.16), ...on(a, w, 0.16));
    else p.quad(...on(a, 0, 0), ...on(b, 0, 0), ...on(b, v, 0.1), ...on(a, w, 0.1));
    if (down && d) p.ink(OCHRE, M.plaster, { phase: 122, line: 1 }).quad(...on(b, v, -down), ...on(a, w, -down), ...on(a, w, 0.16), ...on(b, v, 0.16));
  }
}
/** The thickness of the wall inside an opening. */
export function jambs(p: Press, d: Level, at: Way, g: Gap, deep: number, paint = OCHRE, sill = true) {
  if (!d) return;
  const l = g.u - g.w / 2, r = g.u + g.w / 2, n = g.rise ? arcs(d, g) : 1, line: [number, number][] = [[l, g.foot], ...Array.from({ length: n + 1 }, (_, i): [number, number] => { const u = l + (g.w * i) / n; return [u, crown(g, u)]; }), [r, g.foot]];
  const [na, nb] = out(at, g.u), back = ([u, y]: [number, number]): V3 => { const [x, , z] = at(u, y); return [x - na * deep, y, z - nb * deep]; }, face = ([u, y]: [number, number]) => at(u, y);
  p.ink(paint, M.plaster, { phase: 122, hollow: 0.12, line: 1 });
  for (let i = 0; i < line.length - 1; i++) { const a = line[i]!, b = line[i + 1]!; p.quad(...face(a), ...back(a), ...back(b), ...face(b)); }
  if (sill) { const a = line[0]!, b = line[line.length - 1]!; p.ink(LIME, M.plaster, { phase: 122 }).quad(...face(a), ...face(b), ...back(b), ...back(a)); }
}

/* ---- the wind towers ---- */
export type Tower = { x: number; z: number; /** Width of the shaft. */ w: number; foot: number; top: number; /** Height of the mouth. */ mouth: number; seed: number; tile?: boolean; bell?: boolean };
/** A wind tower. Its mouth looks along +z, its back is round, and its hood leans into the wind like a sail. */
export function catcher(p: Press, d: Level, o: Tower) {
  const { w, foot, top, mouth, seed } = o, sill = top - mouth, fine = d > 1, back = fine ? 5 : d ? 3 : 2, last = back + 3;
  /** The outline at a height: front left, front right, then round the back to the left again. */
  const ring = (y: number, thin = 0): [number, number][] => {
    const s = min(1, (y - foot) / (sill - foot)), t = max(0, (y - sill) / mouth), W = (w / 2) * (1.15 - 0.15 * s) * (1 - 0.1 * t ** 2) - thin, H = (w / 2) * (1.15 - 0.15 * s), f1 = H + w * 0.24 * t, f0 = -H * 1.12 + (f1 + H * 1.12 - 0.28) * max(0, (t - 0.2) / 0.8) ** 1.16 + thin, e = min(W, (f1 - f0) * 0.55), m = f0 + e;
    return [[-W, f1], [W, f1], [W, m], ...Array.from({ length: back - 1 }, (_, i): [number, number] => { const a = ((i + 1) / back) * PI; return [W * cos(a), m - e * sin(a)]; }), [-W, m], [-W, f1]];
  };
  const at: Way = (u, y) => { const r = ring(y), i = min(r.length - 2, max(0, floor(u + 1e-6))), t = u - i, a = r[i]!, b = r[i + 1]!; return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t]; };
  if (d) earth(p, d, at, 0, last, 1, () => foot, () => sill, [], seed, 0.4);
  else for (const [paint, y0, y1] of [[seed % 2 ? TERRA : OCHRE, foot, foot + (sill - foot) * 0.6], [seed % 2 ? OCHRE : TERRA, foot + (sill - foot) * 0.6, sill]] as const) { p.ink(paint); for (let k = 0; k < last; k++) p.quad(...at(k, y0), ...at(k + 1, y0), ...at(k + 1, y1), ...at(k, y1)); }
  // The hollow of the hood. It keeps a warm tone by day and burns like a lantern at night.
  const rows = fine ? 5 : d ? 3 : 2, tall = (i: number) => sill + mouth * (i / rows) ** 0.95, T = Array.from({ length: rows + 1 }, (_, i) => tall(i) - (i === rows ? 0.03 : 0)), thin = 0.15;
  // The hood itself is limewashed: a pale sail on a shaft of earth.
  p.ink(HOOD, M.plaster, { phase: 122, line: 1 });
  for (let i = 0; i < rows; i++) for (let k = 1; k < last; k++) p.quad(...at(k, tall(i)), ...at(k + 1, tall(i)), ...at(k + 1, tall(i + 1)), ...at(k, tall(i + 1)));
  p.ink(GLOW, M.lamp, { phase: 5, line: 1 });
  for (let i = 0; i < rows; i++) { const a = ring(T[i]!, thin), b = ring(T[i + 1]!, thin); for (let k = 1; k < last; k++) p.quad(a[k + 1]![0], T[i]!, a[k + 1]![1], a[k]![0], T[i]!, a[k]![1], b[k]![0], T[i + 1]!, b[k]![1], b[k + 1]![0], T[i + 1]!, b[k + 1]![1]); }
  if (!d) return;
  const base = ring(sill, thin), F = base[1]![1], B = min(...base.map((q) => q[1])), W = base[1]![0];
  p.ink(CLAY).slab(-W, W, B, F, sill + 0.02);
  // The pale lip round the mouth.
  p.ink(LIME, M.plaster, { phase: 122, line: 1 });
  const S = Array.from({ length: 3 }, (_, i) => sill + (mouth * i) / 2);
  for (let i = 0; i < S.length - 1; i++) { const a = ring(S[i]!), b = ring(S[i + 1]!), y0 = S[i]!, y1 = S[i + 1]!, k = 0.2; for (const e of [-1, 1]) { const o0: V3 = [e * (a[1]![0] + 0.03), y0, a[1]![1] + 0.03], o1: V3 = [e * (b[1]![0] + 0.03), y1, b[1]![1] + 0.03], i0: V3 = [e * (a[1]![0] - k), y0, a[1]![1] + 0.03], i1: V3 = [e * max(0.02, b[1]![0] - k), y1, b[1]![1] + 0.03]; if (e > 0) p.quad(...i0, ...o0, ...o1, ...i1); else p.quad(...o0, ...i0, ...i1, ...o1); } }
  p.box(-W - 0.3, W + 0.3, sill - 0.16, sill + 0.06, F - 0.2, F + 0.34, "b");
  // A thin eave along the tip of the hood.
  { const e = ring(top)[1]!; p.box(-e[0] - 0.1, e[0] + 0.1, top - 0.1, top + 0.08, e[1] - 0.45, e[1] + 0.22, ""); }
  // Louvres of teak, tilted to the wind.
  p.ink(TEAK, M.plank);
  const n = fine ? 4 : 2;
  for (let i = 0; i < n; i++) { const y = sill + 0.6 + i * (fine ? 0.58 : 1.1), q = ring(y, 0.1), z = q[1]![1] - 0.12; p.quad(-q[1]![0], y - 0.12, z, q[1]![0], y - 0.12, z, q[1]![0], y + 0.1, z - 0.34, -q[1]![0], y + 0.1, z - 0.34); if (fine) p.quad(q[1]![0], y - 0.17, z, -q[1]![0], y - 0.17, z, -q[1]![0], y + 0.05, z - 0.34, q[1]![0], y + 0.05, z - 0.34); }
  const f = (y: number) => ring(y)[1]!;
  // A tall pierced screen lets the light out below the mouth.
  const y1 = sill - (o.tile ? 1.75 : 0.9), y0 = max(foot + 1.4, y1 - 3.6), a = f(y0), b = f(y1), q = a[0] * 0.46;
  if (y1 - y0 > 1) { p.ink(TEAK, M.plank).quad(-q - 0.12, y0 - 0.12, a[1] + 0.03, q + 0.12, y0 - 0.12, a[1] + 0.03, q + 0.12, y1 + 0.12, b[1] + 0.03, -q - 0.12, y1 + 0.12, b[1] + 0.03); p.ink(OLD, M.jali, { phase: 30 }).quad(-q, y0, a[1] + 0.06, q, y0, a[1] + 0.06, q, y1, b[1] + 0.06, -q, y1, b[1] + 0.06); }
  if (o.tile) { const s0 = sill - 1.35, s1 = sill - 0.3, A = f(s0), E = f(s1); ajrak(p, d, (s, t, up) => { const k = A[0] + (E[0] - A[0]) * t; return [-k + 2 * k * s, s0 + (s1 - s0) * t, A[1] + (E[1] - A[1]) * t + 0.04 + up]; }, 2 * A[0], s1 - s0); }
  if (o.bell && fine) { const y = top - mouth * 0.34, z = f(y)[1] - 0.55; p.ink(C.ink, M.iron, { line: 1 }).rod(0, y, z, 0, y + 0.5, z, 0.03); p.ink(C.brass, M.iron).lathe([[0.34, -0.5], [0.24, -0.36], [0.2, 0], [0.02, 0.14]], 0, y, z, 8, true); }
}

/* ---- cloth and tile ---- */
/** A place on a strip of pattern: s runs along it and t across it, both from 0 to 1, `up` lifts off the surface. */
export type Plane = (s: number, t: number, up: number) => V3;
/** Ajrak, the block print of Sindh: a field of white and madder stars on indigo between striped borders. `at` lays it on any surface, L long and W wide. */
export function ajrak(p: Press, d: Level, on: Plane, L: number, W: number, stuff: typeof M.paint | typeof M.cloth = M.paint, bend = 1) {
  const size = W * 0.6, n = max(1, d > 1 || stuff === M.cloth ? bend : ceil(bend / 2));
  // On cloth each fold carries one star, so that no star is bent over a crease.
  const m = stuff === M.cloth && n > 1 ? n : max(1, round(L / (size * (d > 1 ? 1.06 : 2.1))));
  // The print lies flat on each fold of the cloth, or parts of it would sink in.
  const at: Plane = (s, t, up) => { if (n === 1) return on(s, t, up); const i = max(0, min(n - 1, floor(s * n + 1e-6))), f = s * n - i, a = on(i / n, t, up), b = on((i + 1) / n, t, up); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const strip = (paint: string, t0: number, t1: number, up: number) => { p.ink(paint, stuff, { line: 1 }); for (let i = 0; i < n; i++) p.quad(...at(i / n, t0, up), ...at((i + 1) / n, t0, up), ...at((i + 1) / n, t1, up), ...at(i / n, t1, up)); };
  strip(INDIGO, 0, 1, 0);
  if (!d) return;
  for (const e of [0, 1]) { const f = (t: number) => (e ? 1 - t : t), pair = (paint: string, a: number, b: number, up: number) => strip(paint, min(f(a), f(b)), max(f(a), f(b)), up); pair(MADDER, 0.05, 0.19, 0.02); if (d > 1) pair(CHALK, 0.21, 0.24, 0.02); }
  const h = 0.21, k = (h * W) / L;
  for (let i = 0; i < m; i++) {
    const s = (i + 0.5) / m, dot = (r: number, up: number) => p.quad(...at(s - k * r, 0.5, up), ...at(s, 0.5 - h * r, up), ...at(s + k * r, 0.5, up), ...at(s, 0.5 + h * r, up)), flat = (r: number, up: number) => p.quad(...at(s - k * r, 0.5 - h * r, up), ...at(s + k * r, 0.5 - h * r, up), ...at(s + k * r, 0.5 + h * r, up), ...at(s - k * r, 0.5 + h * r, up));
    p.ink(CHALK, stuff, { line: 0 }); dot(1.06, 0.02);
    if (d < 2) continue;
    flat(0.72, 0.022); p.ink(MADDER, stuff, { line: 0 }); dot(0.68, 0.04); p.ink(CHALK, stuff, { line: 0 }); dot(0.26, 0.055);
  }
}
const PATCH = [MADDER, C.mustard, INDIGO, seen("#2f6b4a"), seen("#c65a2e"), C.wine];
/** A cushion with a patchwork cover, as the women of Sindh sew them. It leans back a little and faces +z. */
export function ralli(p: Press, d: Level, x: number, y: number, z: number, yaw: number, size: number, seed: number) {
  p.at(x, y, z, yaw, () => {
    const h = size / 2, a = PATCH[seed % 6]!, b = PATCH[(seed * 5 + 2) % 6]!, lean = 0.2 * size;
    const v = (s: number, t: number, up: number): V3 => [s * h, h + t * h, up - lean * (t + 1) * 0.5 + 0.12];
    p.ink(a, M.cloth); p.quad(...v(-1, -1, 0), ...v(1, -1, 0), ...v(1, 1, 0), ...v(-1, 1, 0)); p.box(-h, h, 0, size * 0.94, -0.12 - lean * 0.5, 0.02, "f");
    if (d < 2) return;
    p.ink(CHALK, M.cloth, { line: 0 }).quad(...v(-0.84, 0, 0.02), ...v(0, -0.84, 0.02), ...v(0.84, 0, 0.02), ...v(0, 0.84, 0.02)); p.ink(b, M.cloth, { line: 0 }).quad(...v(-0.44, -0.44, 0.035), ...v(0.44, -0.44, 0.035), ...v(0.44, 0.44, 0.035), ...v(-0.44, 0.44, 0.035)); p.ink(CHALK, M.cloth, { line: 0 }).quad(...v(-0.24, 0, 0.05), ...v(0, -0.24, 0.05), ...v(0.24, 0, 0.05), ...v(0, 0.24, 0.05));
  });
}

/* ---- plants and kites ---- */
/** An agave: a rosette of stiff blue leaves with pale edges. */
export function agave(p: Press, d: Level, x: number, y: number, z: number, r: number, seed: number) {
  if (!d) return;
  const n = d > 1 ? 9 : 4, q = rnd(seed * 7 + 1);
  for (let i = 0; i < n; i++) p.at(x, y, z, seed + i * 2.4, () => {
    const k = i / n, long = r * (1.05 - 0.45 * k) * (0.9 + 0.2 * q()), rise = 0.35 + 1.1 * k, w = r * 0.15, A: [number, number] = [r * 0.06, 0.02], B: [number, number] = [long * 0.5 * cos(rise * 0.8), long * 0.55 * sin(rise * 0.8) + 0.08], E: [number, number] = [long * cos(rise), long * sin(rise) * 0.96 + 0.06];
    p.ink(i % 3 ? AGAVE : seen("#8aab84"), M.paint, { line: 1 }).quad(-w * 0.7, A[1], A[0], w * 0.7, A[1], A[0], w, B[1], B[0], -w, B[1], B[0]).quad(-w, B[1], B[0], w, B[1], B[0], 0, E[1], E[0], 0, E[1], E[0]);
    p.quad(w * 0.7, A[1] - 0.02, A[0], -w * 0.7, A[1] - 0.02, A[0], -w, B[1] - 0.03, B[0], w, B[1] - 0.03, B[0]).quad(w, B[1] - 0.03, B[0], -w, B[1] - 0.03, B[0], 0, E[1], E[0], 0, E[1], E[0]);
  });
}
/** A kite of Lahore and Hyderabad: a paper diamond on two sticks. It faces +z and shows its back as well. `bare` leaves out the paper. */
export function kite(p: Press, d: Level, x: number, y: number, z: number, yaw: number, r: number, a: string, b: string, tilt = 0, bare = false) {
  p.at(x, y, z, yaw, () => {
    const v = (s: number, t: number, up: number): V3 => [s * r, t * r * cos(tilt) + up * sin(tilt), up * cos(tilt) - t * r * sin(tilt)], w = 0.94;
    if (!bare) for (const e of [1, -1]) {
      const q = (A: V3, B: V3, D: V3, E: V3) => (e > 0 ? p.quad(...A, ...B, ...D, ...E) : p.quad(...E, ...D, ...B, ...A)), u = 0.02 * e;
      p.ink(a, M.cloth); q(v(-w, 0, u), v(0, -1, u), v(w, 0, u), v(0, 1, u));
      if (d) { p.ink(b, M.cloth, { line: 1 }); q(v(-w, 0, u * 2), v(0, 0, u * 2), v(0, 1, u * 2), v(0, 1, u * 2)); q(v(0, -1, u * 2), v(w, 0, u * 2), v(0, 0, u * 2), v(0, 0, u * 2)); q(v(-0.24, -1.14, u), v(0.24, -1.14, u), v(0, -0.8, u), v(0, -0.8, u)); }
    }
    if (d < 2) return;
    p.ink(OLD, M.paint, { line: 1 }).rod(...v(0, -1, 0.05), ...v(0, 1.02, 0.05), 0.035 * r ** 0.5);
    for (let i = 0; i < 4; i++) { const s = -w + (2 * w * i) / 4, e = -w + (2 * w * (i + 1)) / 4, bow = (g: number) => 0.34 * (1 - (g / w) ** 2); p.rod(...v(s, bow(s), 0.05), ...v(e, bow(e), 0.05), 0.03 * r ** 0.5); }
    if (bare) for (const [s, t] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.rod(...v(s * w, 0, 0.05), ...v(0, t, 0.05), 0.02 * r ** 0.5);
  });
}
/** A turned post of teak. Choose the paint first. */
export const post = (p: Press, x: number, z: number, y0: number, y1: number, r: number, d: Level) => p.lathe(d > 1 ? [[r * 1.4, y0], [r * 1.05, y0 + 0.5], [r * 0.9, y1 - 0.5], [r * 1.5, y1]] : [[r, y0], [r, y1]], x, 0, z, d > 1 ? 6 : 4, d > 1);
