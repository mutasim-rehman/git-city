import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { DYKES, HIVES, ORCHARD, SPOTS } from "@/lib/city/layouts/farm";
import { C, CLOTH, M, PI, abs, around, ball, board, ceil, chimney, circle, cos, cut, doors, dormer, fire, floor, footing, framed, hypot, lantern, max, min, person, pitched, rail, ropeBed, round, seen, sheet, sin, tube, type Draw, type Level, type Look, type Matter, type Press, type Pt, type V3 } from "./kit";

/* ---- animals: they face +z and stand on 0 ---- */
/** One ring of a body: how far forward, how high, half its width and half its height. */
type Ring = [z: number, y: number, w: number, h: number];
const INK = "#1c1b1e", HORN = seen("#5b4a3e"), SOOT = seen("#4a403f");
/** Joins rings of points into one round skin. The points share their normals, so no edge shows between them. */
function skin(p: Press, at: V3[][], middle?: V3[]) {
  const m = at.length, n = at[0]!.length, k = p.n;
  p["room"](m * n, (m - 1) * n * 2);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const a = at[max(0, i - 1)]![j]!, b = at[min(m - 1, i + 1)]![j]!, c = at[i]![(j + n - 1) % n]!, e = at[i]![(j + 1) % n]!, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [e[0] - c[0], e[1] - c[1], e[2] - c[2]] as const;
    const o = at[i]![j]!, k = middle?.[i], x = k ? o[0] - k[0] : u[1] * v[2] - u[2] * v[1], y = k ? o[1] - k[1] : u[2] * v[0] - u[0] * v[2], z = k ? o[2] - k[2] : u[0] * v[1] - u[1] * v[0], l = hypot(x, y, z) || 1;
    p.point(...o, x / l, y / l, z / l);
  }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = k + i * n + j, b = k + i * n + ((j + 1) % n); p["tri"](a, a + n, b + n); p["tri"](a, b + n, b); }
}
/** A soft body: rings strung along a line through the middle of the animal. */
export function flesh(p: Press, rings: Ring[], n = 9) {
  const m = rings.length;
  skin(p, rings.map(([z, y, w, h], i) => {
    const [a, b] = rings[max(0, i - 1)]!, [c, d] = rings[min(m - 1, i + 1)]!, l = hypot(c - a, d - b) || 1, tz = (c - a) / l, ty = (d - b) / l;
    return Array.from({ length: n }, (_, k): V3 => { const t = (k / n) * 2 * PI; return [sin(t) * w, y + tz * cos(t) * h, z - ty * cos(t) * h]; });
  }));
}
/** A limb, a horn or a root through several points, thinner from one to the next. */
export function limb(p: Press, line: V3[], r: number[], n = 5) {
  const m = line.length;
  skin(p, line.map((c, i) => {
    const a = line[max(0, i - 1)]!, b = line[min(m - 1, i + 1)]!, l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, d: V3 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], k = hypot(d[0], d[2]);
    const u: V3 = k < 0.05 ? [1, 0, 0] : [d[2] / k, 0, -d[0] / k], v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    return Array.from({ length: n }, (_, j): V3 => { const t = (-j / n) * 2 * PI, x = cos(t) * r[i]!, y = sin(t) * r[i]!; return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y]; });
  }), line);
}
const both = (make: (e: number) => void) => { make(-1); make(1); };

/** A hill goat with a beard. `fore` paints its front half, `rear` the rest. */
export function goat(p: Press, x: number, y: number, z: number, yaw: number, d: Level, fore: string, rear: string, size = 1, graze = false) {
  if (!d) return;
  const n = d > 1 ? 8 : 5, k = size, R = (a: Ring[]) => a.map(([q, h, w, t]): Ring => [q * k, h * k, w * k, t * k]), V = (a: number, b: number, c: number): V3 => [a * k, b * k, c * k];
  p.at(x, y, z, yaw, () => {
    p.ink(rear, M.paint, { line: 1 }); flesh(p, R([[-0.8, 1.02, 0.02, 0.03], [-0.74, 1.01, 0.18, 0.2], [-0.5, 0.99, 0.28, 0.33], [-0.1, 0.94, 0.32, 0.37]]), n);
    p.ink(fore, M.paint, { line: 1 }); flesh(p, R([[-0.1, 0.94, 0.32, 0.37], [0.3, 0.97, 0.28, 0.36], [0.56, 1.04, 0.2, 0.28], [0.62, 1.06, 0.02, 0.03]]), n);
    flesh(p, R(graze ? [[0.4, 1.08, 0.17, 0.22], [0.74, 0.95, 0.13, 0.18], [0.98, 0.62, 0.1, 0.13]] : [[0.42, 1.06, 0.19, 0.25], [0.68, 1.3, 0.13, 0.18], [0.82, 1.6, 0.1, 0.13]]), n);
    const [hy, hz] = graze ? [-1.12, 0.2] : [0, 0], T = (a: number, b: number, c: number) => V(a, b + hy, c + hz);
    flesh(p, R([[0.76 + hz, 1.68 + hy, 0.03, 0.05], [0.84 + hz, 1.7 + hy, 0.115, 0.13], [1.02 + hz, 1.62 + hy, 0.1, 0.115], [1.24 + hz, 1.49 + hy, 0.06, 0.075], [1.29 + hz, 1.46 + hy, 0.02, 0.03]]), d > 1 ? 6 : 4);
    both((e) => {
      p.ink(fore, M.paint, { line: 1 }); limb(p, [V(e * 0.16, 0.86, 0.4), V(e * 0.16, 0.42, 0.36), V(e * 0.16, 0.08, 0.4)], [0.1 * k, 0.055 * k, 0.042 * k], 4);
      p.ink(rear, M.paint, { line: 1 }); limb(p, [V(e * 0.17, 0.98, -0.52), V(e * 0.18, 0.56, -0.44), V(e * 0.17, 0.34, -0.64), V(e * 0.17, 0.08, -0.58)], [0.17 * k, 0.09 * k, 0.05 * k, 0.042 * k], 4);
      p.ink(INK); for (const q of [0.42, -0.56]) tube(p, V(e * 0.165, 0.09, q), V(e * 0.165, 0, q + 0.02), 0.05 * k, 0.06 * k, 4, false);
      p.ink(HORN, M.paint, { line: 1 }); limb(p, [T(e * 0.05, 1.8, 0.85), T(e * 0.08, 2.02, 0.76), T(e * 0.15, 2.1, 0.58), T(e * 0.2, 2, 0.42)], [0.05 * k, 0.04 * k, 0.03 * k, 0.008 * k], d > 1 ? 4 : 3);
      p.ink(rear, M.paint, { line: 1 }); limb(p, [T(e * 0.1, 1.72, 0.84), T(e * 0.24, 1.62, 0.82), T(e * 0.27, 1.44, 0.84)], [0.03 * k, 0.065 * k, 0.012 * k], 4);
      if (d > 1) { p.ink(INK, M.paint, { line: 0 }); ball(p, e * 0.105 * k, (1.7 + hy) * k, (0.94 + hz) * k, 0.028 * k, 0.03 * k, 5); }
    });
    p.ink(rear, M.paint, { line: 1 }); limb(p, [V(0, 1.12, -0.74), V(0, 1.32, -0.88)], [0.06 * k, 0.015 * k], 4);
    if (d > 1) limb(p, [T(0, 1.5, 1.1), T(0, 1.24, 1.06)], [0.05 * k, 0.006 * k], 4);
  });
}
/** A water buffalo or a humped ox, walking, or with its legs folded under it. */
export function cattle(p: Press, x: number, y: number, z: number, yaw: number, d: Level, kind: "buffalo" | "ox", paint: string, lying = false) {
  if (!d) return;
  const fine = d > 1, n = fine ? 12 : 6, ox = kind === "ox", low = lying ? -0.92 : 0, muzzle = ox ? seen("#6b5548") : seen("#5c5052"), b = (ox ? 1 : 1.14) * (lying ? 1.1 : 1);
  p.at(x, y + low, z, yaw, () => {
    p.ink(paint, M.paint, { line: 1 });
    flesh(p, [[-1.4, 1.8, 0.03, 0.05], [-1.34, 1.79, 0.26 * b, 0.28], [-1, 1.7, 0.45 * b, 0.5], [-0.5, 1.58, 0.51 * b, 0.58], [0.05, 1.53, 0.55 * b, 0.61], [0.55, 1.6, 0.5 * b, 0.6], [0.95, 1.7, 0.4 * b, 0.54], [1.25, 1.8, 0.24, 0.36]], n);
    flesh(p, [[0.86, 1.8, 0.3, 0.46], [1.24, 1.92, 0.23, 0.38], [1.62, 2.16, 0.18, 0.26]], fine ? 10 : 6);
    if (ox) { flesh(p, [[0.24, 2.02, 0.03, 0.06], [0.46, 2.2, 0.17, 0.24], [0.74, 2.28, 0.2, 0.28], [0.98, 2.14, 0.16, 0.22], [1.12, 1.98, 0.03, 0.06]], fine ? 9 : 5); p.at(0, 0, 0, PI / 2, () => cut(p, [[-1.68, 1.98], [-1.6, 1.62], [-1.3, 1.26], [-0.98, 1], [-0.7, 1.08], [-0.95, 1.5]], -0.045, 0.045)); }
    flesh(p, [[1.5, 2.36, 0.06, 0.08], [1.61, 2.35, 0.18, 0.18], [1.85, 2.16, 0.165, 0.175], [2.1, 1.9, 0.12, 0.135]], fine ? 9 : 6);
    p.ink(muzzle, M.paint, { line: 1 }); flesh(p, [[2.1, 1.9, 0.12, 0.135], [2.24, 1.77, 0.13, 0.125], [2.33, 1.69, 0.095, 0.09], [2.35, 1.67, 0.015, 0.015]], fine ? 9 : 6);
    both((e) => {
      p.ink(ox ? C.teal : HORN, M.paint, { line: 1 });
      if (ox) limb(p, [[e * 0.1, 2.46, 1.57], [e * 0.28, 2.66, 1.56], [e * 0.34, 2.92, 1.62], [e * 0.24, 3.2, 1.68]], [0.07, 0.055, 0.04, 0.008], fine ? 6 : 4);
      else limb(p, [[e * 0.11, 2.46, 1.58], [e * 0.34, 2.45, 1.48], [e * 0.5, 2.42, 1.26], [e * 0.54, 2.5, 1.04], [e * 0.46, 2.66, 0.94], [e * 0.34, 2.73, 1.02]], [0.085, 0.09, 0.075, 0.058, 0.038, 0.008], fine ? 7 : 4);
      p.ink(paint, M.paint, { line: 1 }); limb(p, [[e * 0.15, 2.34, 1.58], [e * 0.36, 2.24, 1.5], [e * 0.52, 2.08, 1.5]], [0.05, 0.11, 0.015], 5);
      if (lying) { limb(p, [[e * 0.34, 1.3, 0.8], [e * 0.44, 1.08, 1.26], [e * 0.42, 1, 0.72]], [0.2, 0.11, 0.07], 6); limb(p, [[e * 0.44, 1.44, -0.9], [e * 0.64, 1.16, -0.24], [e * 0.68, 1, -0.84]], [0.3, 0.15, 0.08], 6); }
      else {
        // A slow step: the legs of one corner forward, the others behind.
        const s = e * 0.2; limb(p, [[e * 0.26, 1.46, 0.72], [e * 0.27, 0.92, 0.72 + s * 0.6], [e * 0.26, 0.58, 0.74 + s], [e * 0.26, 0.15, 0.7 + s * 1.4]], [0.2, 0.125, 0.095, 0.068], 7); limb(p, [[e * 0.28, 1.6, -0.94], [e * 0.31, 1.02, -0.8 - s * 0.5], [e * 0.29, 0.64, -1.06 - s * 0.9], [e * 0.28, 0.15, -1 - s * 1.4]], [0.3, 0.17, 0.095, 0.07], 7);
        p.ink(INK); for (const q of [0.7 + s * 1.4, -1 - s * 1.4]) tube(p, [e * 0.27, 0.17, q], [e * 0.27, 0, q + 0.04], 0.08, 0.11, 6, false);
      }
      if (fine) p.ink(INK, M.paint, { line: 0 }).lathe([[0.005, -0.05], [0.045, 0], [0.005, 0.05]], e * 0.165, 2.28, 1.76, 6, true);
    });
    p.ink(paint, M.paint, { line: 1 }); limb(p, lying ? [[0, 1.9, -1.36], [0.24, 1.24, -1.5], [0.5, 0.97, -1.34]] : [[0, 1.94, -1.33], [0.03, 1.4, -1.5], [0.05, 0.86, -1.44]], [0.06, 0.035, 0.028], 5);
    p.ink(INK, M.paint, { line: 1 }); limb(p, lying ? [[0.5, 0.97, -1.34], [0.7, 0.96, -1.18]] : [[0.05, 0.88, -1.44], [0.06, 0.5, -1.46]], [0.065, 0.015], 5);
    if (!fine) return;
    // Beads and a bell, as every good animal deserves.
    const beads = ox ? [C.crimson, C.mustard, C.teal] : [C.teal, C.rose, C.mustard];
    for (let i = 0; i < 9; i++) { const t = (i / 8) * PI, q = sin(t); p.ink(beads[i % 3]!, M.paint, { line: 1 }).lathe([[0.01, -0.065], [0.06, 0], [0.01, 0.065]], -cos(t) * 0.27, 2 - q * 0.38, 1.28 + q * 0.13, 5, true); }
    p.ink(C.brass, M.iron).lathe([[0.1, 0], [0.09, 0.1], [0.05, 0.17], [0.01, 0.19]], 0, 1.4, 1.44, 7, true);
    if (!ox) return;
    // His good cloth, for a working day like any other.
    const at = (t: number, z: number, k: number): V3 => [sin(t) * (0.56 * b + k), 1.55 + cos(t) * (0.63 + k), z];
    for (const [a, c, k, ink] of [[-0.62, 0.34, 0.03, C.crimson], [-0.62, -0.5, 0.045, C.mustard], [0.22, 0.34, 0.045, C.mustard]] as const) { p.ink(ink, M.cloth); for (let i = 0; i < 8; i++) { const t = -1.9 + i * 0.475, u = t + 0.475; p.quad(...at(t, c, k), ...at(u, c, k), ...at(u, a, k), ...at(t, a, k)); } }
  });
}
/** A hen, or a cock with his tail up. */
export function hen(p: Press, x: number, y: number, z: number, yaw: number, d: Level, paint: string, cock = false, peck = false) {
  if (d < 2) return;
  p.at(x, y, z, yaw, () => {
    p.ink(paint, M.paint, { line: 1 }); flesh(p, [[-0.36, 0.5, 0.01, 0.02], [-0.26, 0.46, 0.1, 0.12], [-0.02, 0.38, 0.17, 0.19], [0.16, 0.42, 0.14, 0.17], ...(peck ? [[0.3, 0.38, 0.07, 0.09], [0.42, 0.2, 0.05, 0.06], [0.48, 0.12, 0.01, 0.01]] : [[0.24, 0.56, 0.075, 0.09], [0.27, 0.72, 0.06, 0.07], [0.31, 0.78, 0.01, 0.02]]) as Ring[]], 9);
    both((e) => p.at(e * 0.13, 0, -0.02, e * 0.12, () => flesh(p, [[-0.26, 0.4, 0.01, 0.02], [-0.12, 0.42, 0.045, 0.1], [0.06, 0.42, 0.05, 0.11], [0.15, 0.42, 0.01, 0.03]], 6)));
    p.ink(cock ? C.deep : paint, M.paint, { line: 1 }); p.at(0, 0, 0, PI / 2, () => cut(p, cock ? [[0.2, 0.42], [0.34, 0.72], [0.52, 0.86], [0.68, 0.76], [0.62, 0.52], [0.5, 0.42], [0.34, 0.36]] : [[0.18, 0.44], [0.36, 0.74], [0.5, 0.66], [0.36, 0.42]], -0.025, 0.025));
    const [hy, hz] = peck ? [0.13, 0.42] : [0.76, 0.28];
    p.ink(C.red, M.paint, { line: 1 }); p.at(0, 0, 0, PI / 2, () => cut(p, [[-hz + 0.05, hy], [-hz + 0.07, hy + 0.13], [-hz, hy + 0.08], [-hz - 0.06, hy + 0.12], [-hz - 0.07, hy]], -0.02, 0.02));
    p.ink(C.mustard, M.paint, { line: 1 }); tube(p, [0, hy - 0.05, hz + 0.03], [0, hy - (peck ? 0.12 : 0.07), hz + 0.14], 0.035, 0.005, 4, false); for (const e of [-1, 1]) p.rod(e * 0.07, 0, 0.04, e * 0.06, 0.26, 0, 0.018).rod(e * 0.07, 0.015, -0.02, e * 0.07, 0.015, 0.14, 0.014);
  });
}
/** A sheepdog asleep, curled up with its nose on its tail. */
export function dog(p: Press, x: number, y: number, z: number, yaw: number, d: Level, paint: string) {
  if (d < 2) return;
  const at = (a: number, r: number, h: number): V3 => [sin(a) * r, h, cos(a) * r];
  p.at(x, y, z, yaw, () => {
    p.ink(paint, M.paint, { line: 1 }); limb(p, [at(2.9, 0.5, 0.2), at(2.5, 0.5, 0.26), at(1.8, 0.5, 0.3), at(1, 0.5, 0.29), at(0.3, 0.5, 0.29), at(-0.2, 0.5, 0.27), at(-0.55, 0.5, 0.26)], [0.05, 0.24, 0.31, 0.29, 0.25, 0.18, 0.13], 10);
    // The head comes round to the hind legs.
    limb(p, [at(-0.42, 0.52, 0.34), at(-0.66, 0.5, 0.32), at(-0.95, 0.46, 0.25), at(-1.2, 0.42, 0.18), at(-1.62, 0.36, 0.13), at(-1.7, 0.35, 0.12)], [0.03, 0.17, 0.16, 0.09, 0.06, 0.01], 9);
    limb(p, [at(2.7, 0.62, 0.16), at(3.2, 0.6, 0.1), at(3.9, 0.52, 0.09), at(4.5, 0.42, 0.07)], [0.09, 0.1, 0.08, 0.02], 6); limb(p, [at(0.4, 0.2, 0.2), at(-0.5, 0.12, 0.07), at(-1.3, 0.2, 0.05)], [0.1, 0.07, 0.045], 6); limb(p, [at(2.2, 0.5, 0.2), at(2.9, 0.16, 0.08), at(-1.9, 0.18, 0.05)], [0.2, 0.09, 0.045], 6);
    p.ink(SOOT, M.paint, { line: 1 }); for (const q of [0.36, 0.62]) limb(p, [at(-0.62, q, 0.46), at(-0.74, q + (q - 0.49) * 0.8, 0.4), at(-0.8, q + (q - 0.49) * 1.2, 0.24)], [0.035, 0.075, 0.015], 5); p.ink(INK, M.paint, { line: 1 }); ball(p, ...at(-1.72, 0.35, 0.15), 0.035, 0.03, 6);
  });
}

/** The old red tractor every valley shares. It faces +z. */
export function tractor(p: Press, x: number, y: number, z: number, yaw: number, d: Level, paint: string) {
  p.at(x, y, z, yaw, () => {
    if (!d) return void p.ink(paint).box(-0.7, 0.7, 0.6, 2.2, -1.6, 2.2, "d");
    const fine = d > 1, hood = (fine ? [[-0.42, 0.95], [0.42, 0.95], [0.46, 1.5], [0.34, 1.72], [0, 1.78], [-0.34, 1.72], [-0.46, 1.5]] : [[-0.44, 0.95], [0.44, 0.95], [0.4, 1.72], [-0.4, 1.72]]) as Pt[];
    p.ink(paint, M.paint).plate(hood, 0.1, 2.1, true);
    p.ink(C.ink, M.slat).plate(hood.map(([a, b]): Pt => [a * 0.7, 1.34 + (b - 1.36) * 0.7]), 2.1, 2.19); if (fine) p.ink(C.cream).plate(hood.map(([a, b]): Pt => [a * 0.86, 1.36 + (b - 1.36) * 0.86]), 2.1, 2.16);
    p.ink(C.tar, M.iron).box(-0.34, 0.34, 0.5, 0.95, -1.3, 1.9, "").box(-0.9, 0.9, 0.42, 0.58, 1.5, 1.72, "").box(-1, 1, 0.92, 1.18, -1.2, -0.86, "");
    both((e) => {
      const tyre = (u: number, h: number, v: number, r: number, wide: number, spokes: number) => p.at(u, h, v, (e * PI) / 2, () => {
        const z = wide / 2; p.ink(INK).plate(circle(0, 0, r, fine ? 16 : 10), -z, z); p.ink(C.mustard).plate(circle(0, 0, r * 0.62, fine ? 12 : 7), z - 0.02, z + 0.04); if (!fine) return;
        p.ink(INK, M.paint, { line: 1 }).plate(circle(0, 0, r * 0.5, 11), z, z + 0.045); p.ink(C.mustard); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI + 0.3, c = cos(a), q = sin(a), t = r * 0.07; p.quad(-q * t, c * t, z + 0.06, q * t, -c * t, z + 0.06, c * r * 0.56 + q * t, q * r * 0.56 - c * t, z + 0.06, c * r * 0.56 - q * t, q * r * 0.56 + c * t, z + 0.06); } p.plate(circle(0, 0, r * 0.16, 7), z, z + 0.1);
      });
      tyre(e * 1.02, 1.12, -1.02, 1.12, 0.5, 6); tyre(e * 0.86, 0.56, 1.62, 0.56, 0.28, 5);
      // Mudguards bent over the big wheels.
      const k = fine ? 6 : 3, arc = (r: number) => circle(e * 1.02, 1.12, r, k, 0.35, PI * 0.72); p.ink(paint); p.at(e * 1.06, 0, 0, (e * PI) / 2, () => { const o = arc(1.32), q = arc(1.22); for (let i = 0; i < k; i++) { const [a, b, c, f] = [q[i]!, o[i]!, o[i + 1]!, q[i + 1]!]; p.flat([a, b, c, f], 0.24); p.quad(b[0], b[1], 0.24, b[0], b[1], -0.3, c[0], c[1], -0.3, c[0], c[1], 0.24); p.quad(f[0], f[1], 0.24, f[0], f[1], -0.3, a[0], a[1], -0.3, a[0], a[1], 0.24); } if (fine) for (let i = 0; i < k; i++) p.rod(...arc(1.32)[i]!, 0.24, ...arc(1.32)[i + 1]!, 0.24, 0.045); });
      if (fine) { p.ink(C.glow, M.lamp, { phase: 9 }); p.at(e * 0.5, 1.5, 2.02, 0, () => p.plate(circle(0, 0, 0.13, 8), 0, 0.1)); }
    });
    p.ink(C.ink, M.iron).rod(0.3, 1.7, 1.5, 0.3, 2.7, 1.5, 0.055); if (!fine) p.box(-0.36, 0.36, 1.32, 1.7, -1.3, -0.72, ""); else { p.rod(0, 1.1, -0.9, 0, 1.5, -1.02, 0.07); p.ink(C.mustard).lathe([[0.04, 0], [0.34, 0.07], [0.44, 0.2], [0.4, 0.2], [0.3, 0.12], [0.02, 0.06]], 0, 1.44, -1.02, 10, true).lathe([[0.42, 0.14], [0.45, 0.56], [0.41, 0.56], [0.38, 0.14]], 0, 1.44, -1.02, 6, true, PI * 0.62, PI * 0.76); p.ink(C.ink, M.iron).box(-0.7, 0.7, 0.72, 0.8, -0.9, 0.3, "").rod(0.24, 0.9, -0.3, 0.34, 1.6, -0.5, 0.03); }
    if (fine) { p.rod(0, 1.5, 0.06, 0, 2, -0.3, 0.04); p.at(0, 2.02, -0.32, 0, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = ((i + 1) / 8) * 2 * PI; p.rod(cos(a) * 0.32, sin(a) * 0.12, sin(a) * -0.3, cos(b) * 0.32, sin(b) * 0.12, sin(b) * -0.3, 0.03); } p.rod(-0.3, 0, 0, 0.3, 0, 0, 0.022); }); }
  });
}

/* ---- things that lie on a slope: both country places use them ---- */
/** Paths, walls and fences that follow the ground. `g` gives its height, `piece` is the longest stretch without a bend. */
export function onSlope(p: Press, g: (x: number, z: number) => number, piece: number) {
  /** Four corners on the ground, in either direction. */
  const lay = (a: Pt, b: Pt, c: Pt, e: Pt, lift = 0.07) => {
    const o = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0 ? [a, e, c, b] : [a, b, c, e], q = o.flatMap(([x, z]) => [x, g(x, z) + lift, z]);
    p.quad(q[0]!, q[1]!, q[2]!, q[3]!, q[4]!, q[5]!, q[6]!, q[7]!, q[8]!, q[9]!, q[10]!, q[11]!);
  };
  const cutUp = (line: number[][], long: number) => line.flatMap((a, i) => { const b = line[i + 1]; if (!b) return [a]; const n = max(1, ceil(hypot(b[0]! - a[0]!, b[1]! - a[1]!) / long)); return Array.from({ length: n }, (_, k) => a.map((v, j) => v + ((b[j]! - v) * k) / n)); });
  /** A path through points given as x, z and half its width. Returns the points it bends at. */
  const track = (line: [number, number, number][], paint: string, stuff: Matter, lift = 0.07) => {
    const dots = cutUp(line, piece) as [number, number, number][];
    const side = dots.map(([x, z, h], i) => { const a = dots[max(0, i - 1)]!, b = dots[min(dots.length - 1, i + 1)]!, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = ((b[1] - a[1]) / l) * h, v = (-(b[0] - a[0]) / l) * h; return [[x + u, z + v], [x, z], [x - u, z - v]] as Pt[]; });
    p.ink(paint, stuff);
    for (let i = 1; i < side.length; i++) for (const k of [0, 1]) lay(side[i - 1]![k]!, side[i - 1]![k + 1]!, side[i]![k + 1]!, side[i]![k]!, lift);
    return dots;
  };
  /** A wall of field stone without mortar. */
  const dyke = (line: Pt[], h = 0.85, paint = ROCK) => {
    const dots = cutUp(line, piece * 0.8) as Pt[];
    for (let i = 1; i < dots.length; i++) {
      const [x, z] = dots[i - 1]!, [u, v] = dots[i]!, q = hypot(u - x, v - z) / 2 + 0.02, a = g(x, z), b = g(u, v), w = 0.36, t = h + 0.12 * sin(i * 2.7), s = h + 0.12 * sin((i + 1) * 2.7);
      p.at((x + u) / 2, 0, (z + v) / 2, Math.atan2(-(v - z), u - x), () => {
        p.ink(paint, M.block).quad(-q, a - 0.5, w, q, b - 0.5, w, q, b + s, w - 0.08, -q, a + t, w - 0.08).quad(q, b - 0.5, -w, -q, a - 0.5, -w, -q, a + t, 0.08 - w, q, b + s, 0.08 - w); p.ink(C.stone, M.block).quad(-q, a + t, w - 0.08, q, b + s, w - 0.08, q, b + s, 0.08 - w, -q, a + t, 0.08 - w);
        if (i === 1) p.quad(-q, a - 0.5, -w, -q, a - 0.5, w, -q, a + t, w - 0.08, -q, a + t, 0.08 - w); if (i === dots.length - 1) p.quad(q, b - 0.5, w, q, b - 0.5, -w, q, b + s, 0.08 - w, q, b + s, w - 0.08);
      });
    }
  };
  /** Split rails on posts. */
  const fence = (line: Pt[], h = 1.2, paint = CARVED) => {
    const dots = cutUp(line, 3.4) as Pt[];
    dots.forEach(([x, z], i) => {
      const a = g(x, z); p.ink(paint, M.plank).box(x - 0.1, x + 0.1, a - 0.4, a + h + 0.1 * sin(i * 3.1), z - 0.1, z + 0.1, "d"); if (!i) return;
      const [u, v] = dots[i - 1]!, b = g(u, v); p.ink(paint, M.paint); for (const k of [0.42, 0.82]) p.rod(u, b + h * k + 0.05 * sin(i * 2.3), v, x, a + h * k - 0.05 * sin(i * 1.7), z, 0.065);
    });
  };
  return { lay, track, dyke, fence };
}
/** Corn, chillies and apricots tied in bunches under a beam. */
export function strings(p: Press, x0: number, x1: number, y: number, z: number, n: number, paints: string[]) {
  for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n, l = 0.8 + 0.5 * abs(sin(i * 2.7 + x0)); p.ink(paints[i % paints.length]!, M.goods, { phase: i * 11, line: 1 }).lathe([[0.02, -l], [0.13, -l * 0.8], [0.17, -l * 0.3], [0.04, 0]], x, y, z, 5, true); }
}
/** Clay for water, brass for show. */
export function pot(p: Press, x: number, y: number, z: number, k: number, paint: string) { p.ink(paint, M.paint).lathe([[0.16 * k, 0], [0.42 * k, 0.3 * k], [0.4 * k, 0.58 * k], [0.17 * k, 0.82 * k], [0.26 * k, 0.98 * k], [0.2 * k, 0.98 * k]], x, y, z, 9, true); }

/* ---- Pine Crest farm ---- */
const STONE = seen("#b79c83"), ROCK = seen("#a08672"), LIME = seen("#f2e4cb"), BEAM = seen("#6a412a"), CARVED = seen("#8f5a34"), HONEY = seen("#c98f58"), WALNUT = seen("#9c6b45"), SOIL = seen("#8f6443"), DUST = seen("#c69c74"), TILE = seen("#b9523a"), BLUE = seen("#3f6480"), WATER = "#2a7078";
let known: ((x: number, z: number) => number) | undefined;
/** Height of the ground at a point of the farm. */
const HOME = WORLD_DESTINATIONS.find((w) => w.archetype === "farmstead")!;
const g = (x: number, z: number) => (known ??= footing(HOME))(x, z);
/** The land turns and stretches every tree a little. This gives a point on one of them, in shares of its width and height. */
function onTree(x: number, z: number, h: number) {
  const c = cos(HOME.yaw), s = sin(HOME.yaw), v = sin((HOME.x + c * x + s * z) * 12.9898 + (HOME.z - s * x + c * z) * 78.233) * 43758.5453, r = v - floor(v), w = h * 1.04 * (0.9 + 0.2 * r), t = r * 41 - HOME.yaw, foot = g(x, z) - 0.15;
  return { w, at: (a: number, y: number, b: number): V3 => [x + w * (a * cos(t) + b * sin(t)), foot + h * y, z + w * (b * cos(t) - a * sin(t))] };
}

/**
 * Pine Crest farm: one family, one hillside. A stone house under a deep tiled roof, a
 * barn full of hay, and between them an ox that has turned the same well since morning.
 */
export const farm: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, { lay, track, dyke, fence } = onSlope(p, g, near ? 4.2 : 14);
  let nth = 0;
  const who = (x: number, y: number, z: number, yaw: number, pose: number, look: Exclude<Look, "courier" | "courierCap">) => { if (fine) person(p, out, x, y, z, yaw, 63 + 19 * nth++, pose, look); };
  /** Draws something at its own spot, `lift` above the ground there. */
  const on = (at: { x: number; z: number; yaw: number }, lift: number, make: () => void) => p.at(at.x, g(at.x, at.z) + lift, at.z, at.yaw, make);
  yard();
  farmhouse();
  barn();
  windpump();
  gate();
  if (near) { rehat(); hives(); beds(); stand(); }
  if (fine) { orchard(); life(); }

  /** Trodden earth between the house and the barn, and the track that leads to it. */
  function yard() {
    track([[-4, 31.4, 2.7], [-4, 26, 2.2], [-3.4, 17, 2], [-4.6, 9, 2.6], [-5, 4, 4]], DUST, M.earth, 0.05);
    const far = (x: number) => 3.4 + 1.2 * sin(x * 0.34 + 1) - max(0, abs(x + 1) - 20) * 0.55, n = near ? 13 : 4, w = 54 / n; p.ink(DUST, M.earth);
    for (let i = 0; i < n; i++) { const a = -26 + i * w, b = a + w; lay([a, -4], [b, -4], [b, far(b)], [a, far(a)], 0.06); if (near) lay([a, -4], [b, -4], [b, -7.6], [a, -7.6], 0.06); }
    if (!near) return;
    track([[-20, 1.6, 1.4], [-25.4, -1.4, 1.1], [-29, -5, 1.1], [-33.6, -7.4, 0.9]], DUST, M.earth, 0.055); track([[-5.4, 13, 1.3], [-12, 14.6, 1.1], [-22, 14.2, 1], [-33, 14.6, 0.9]], DUST, M.earth, 0.055); track([[1.4, 3.6, 1.4], [14.6, 4.4, 1.3], [22, 6.8, 1], [33, 7.4, 0.9]], DUST, M.earth, 0.055);
  }

  /** A post with a belly that opens like two wings under the beam. */
  function post(x: number, z: number, y: number, h: number, wing: number, paint: string) {
    if (!fine) return void p.ink(paint).box(x - 0.15, x + 0.15, y, y + h, z - 0.15, z + 0.15, "ud");
    p.ink(paint, M.plank).lathe([[0.25, 0], [0.25, 0.3], [0.16, 0.42], [0.27, 0.74], [0.2, 1.05], [0.15, 1.2], [0.13, h - 0.9]], x, y, z, 6, true);
    p.ink(paint); p.at(x, y, z, 0, () => cut(p, [[-wing, h], [-wing * 0.92, h - 0.3], [-0.32, h - 0.42], [-0.15, h - 0.95], [0.15, h - 0.95], [0.32, h - 0.42], [wing * 0.92, h - 0.3], [wing, h]], -0.12, 0.12));
  }
  /** Stone below, timber above, and a gallery the whole family lives on. */
  function farmhouse() {
    const W = 8, D = 4.2, F = 3.6, T = 7.5, z0 = D + 2.5;
    on(SPOTS.house, 0.5, () => {
      p.ink(ROCK, M.block).box(-W - 0.5, W + 0.5, -1.7, 0, -D - 0.5, z0 + 0.7, "d");
      if (near) { p.ink(C.stone, M.block).box(-W - 0.62, W + 0.62, -0.15, 0.05, z0 - 0.1, z0 + 0.82, "b"); for (let i = 0; i < 2; i++) p.box(-2 - i * 0.2, 2 + i * 0.2, -1.7, -0.17 - i * 0.17, z0 + 0.8 + i * 0.5, z0 + 1.3 + i * 0.5, "db"); }
      around(p, W, D, (w, q, i) => {
        const c = round(w * 0.8);
        if (!near) { p.ink(STONE, M.panesBlock, { phase: 9 }).quad(-w, 0, q, w, 0, q, w, F, q, -w, F, q, [0, 0.07, c, 0.07, c, 1, 0, 1]); p.ink(LIME, M.panesPlaster, { phase: 17 }).quad(-w, F, q, w, F, q, w, T, q, -w, T, q, [0, 0.07, c, 0.07, c, 1, 0, 1]); return; }
        p.ink(STONE, M.block).face(-w, w, 0, F, q); p.ink(LIME, M.plaster, { phase: 120 + i * 9 }).face(-w, w, F, T, q);
        p.ink(BEAM, M.plank).box(-w - 0.14, w + 0.14, F - 0.14, F + 0.16, q, q + 0.14, "b").box(-w - 0.1, w + 0.1, T - 0.34, T, q, q + 0.12, "b");
        const n = i % 2 ? 3 : 5, B = (2 * w - 0.24) / n, X = (k: number) => -w + 0.12 + k * B;
        for (let k = 0; k <= n; k++) p.box(X(k) - 0.12, X(k) + 0.12, F + 0.16, T - 0.34, q, q + 0.1, "bud");
        // Braces in the end bays, as a carpenter would.
        if (i % 2 && fine) for (const e of [-1, 1]) p.rod(e * (w - 0.2), F + 1.7, q + 0.05, e * (w - B + 0.1), F + 0.2, q + 0.05, 0.07).rod(e * (w - 0.2), T - 1.8, q + 0.05, e * (w - B + 0.1), T - 0.4, q + 0.05, 0.07);
        const look = { trim: C.cream, wood: C.teal, cols: 2, rows: 3 };
        if (i === 0) {
          if (fine) doors(p, 0, 0.04, 1.9, 3, D, C.indigo, CARVED, d); else p.ink(C.indigo, M.plank).face(-0.95, 0.95, 0, 3, D + 0.03);
          for (const x of [-6.1, -3.2, 3.2, 6.1]) framed(p, x, 1.05, 1.3, 1.75, D, { ...look, phase: x < 0 ? 31 : 66, shut: C.teal, sill: fine });
          for (const x of [-6.3, -3.15, 3.15, 6.3]) framed(p, x, F + 1, 1.25, 1.7, D, { ...look, phase: abs(x) > 4 ? 101 : 7, sill: fine }); p.ink(C.crimson, M.plank).face(-0.8, 0.8, F + 0.16, F + 2.9, D + 0.03);
        } else if (i === 2) for (const x of [-5, 0, 5]) { framed(p, x, 1.2, 1.1, 1.4, D, { ...look, phase: 12, sill: false }); if (x) framed(p, x * 0.63, F + 1, 1.1, 1.5, D, { ...look, phase: 136, sill: false }); }
        else { framed(p, i === 1 ? 0.8 : 2.6, 1.1, 1.2, 1.6, W, { ...look, phase: 171, shut: fine ? C.teal : undefined, sill: fine }); if (i === 1) framed(p, 0, F + 1, 1.3, 1.7, W, { ...look, phase: 206, sill: fine }); }
      });
      // The gallery: carved posts below, straight ones above, a crossed rail between.
      p.ink(BEAM, M.plank).box(-W - 0.2, W + 0.2, F - 0.26, F + 0.02, D, z0 + 0.16, near ? "bd" : "b"); if (near) p.ink(HONEY, M.plank, { hollow: 0.1 }).slab(-W - 0.2, W + 0.2, D, z0 + 0.16, F - 0.26, true);
      for (const x of near ? [-7.7, -4.8, -1.9, 1.9, 4.8, 7.7] : [-7.7, 7.7]) post(x, z0 - 0.1, 0, F - 0.26, 0.95, CARVED);
      rail(p, -W, z0 - 0.02, W, z0 - 0.02, F, 1.05, C.cream, fine ? d : 0, "cross"); if (near) rail(p, -W, D, -W, z0 - 0.02, F, 1.05, C.cream, fine ? d : 0, "cross");
      const y1 = T - 1, z1 = z0 + 1.05, X = W + 0.9;
      if (near) for (let i = 0; i < 7; i++) { const x = -W + 0.1 + i * ((2 * W - 0.2) / 6); p.ink(C.teal).box(x - 0.1, x + 0.1, F, y1 + 0.3, z0 - 0.12, z0 + 0.08, "ud"); if (fine) for (const e of [-1, 1]) if ((i || e > 0) && (i < 6 || e < 0)) p.rod(x, y1 - 0.85, z0 - 0.02, x + e * 0.8, y1 + 0.12, z0 - 0.02, 0.07); }
      p.ink(TILE, M.roof); sheet(p, [-X, y1, z1], [X, y1, z1], [X, T + 0.14, D], [-X, T + 0.14, D]);
      if (near) { p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [X, y1 - 0.12, z1], [-X, y1 - 0.12, z1], [-X, T, D], [X, T, D]); p.ink(CARVED).box(-X - 0.05, X + 0.05, y1 - 0.2, y1 + 0.06, z1 - 0.08, z1 + 0.05, "b"); }
      pitched(p, W, D, T, 4.4, 0.95, TILE, d, { stuff: M.roof, trim: CARVED, gable: [WALNUT, M.plank] });
      if (near) for (const x of [-4, 4]) dormer(p, x, T + 1.15, 2.95, 1.9, 1.35, 2.3, TILE, LIME, CARVED, d, x < 0 ? 241 : 31);
      chimney(p, -W - 0.5, -0.7, 1.8, -1.7, T + 6.4, ROCK, M.block, d, 0.5);
      // Outside stairs, with a pot of marigolds on every second step.
      const n = fine ? 11 : 5, k = 5.4 / n, u = (F + 0.5) / (n + 1); p.ink(C.stone, M.block); if (near) for (let i = 0; i < n; i++) p.box(W + 0.2 + i * k, W + 0.2 + (i + 1) * k, -1.7, F - (i + 1) * u, D + 0.5, z0 - 0.3, "dl"); else p.quad(W + 0.2, -1, z0 - 0.3, W + 5.6, -1, z0 - 0.3, W + 5.6, -0.4, z0 - 0.3, W + 0.2, F, z0 - 0.3);
      p.shine(0, 0, z0 + 2, 9.5, 1, 1); p.shine(-5.4, 0, z0 - 0.4, 7, 0.8, 0); p.shine(5.4, 0, z0 - 0.4, 7, 0.8, 0); if (near) p.shine(0, F, D + 1.4, 9, 0.7, 0);
      if (!fine) return;
      for (let i = 1; i < 11; i += 3) { const x = W + 0.2 + (i + 0.5) * k, y = F - (i + 1) * u; p.ink(C.clay).lathe([[0.13, 0], [0.24, 0.3], [0.26, 0.36]], x, y, z0 - 0.62, 7, true); p.ink(C.leaf, M.leaf).lathe([[0.2, 0.34], [0.34, 0.52], [0.05, 0.8]], x, y, z0 - 0.62, 7, true); p.ink(i % 2 ? C.orange : C.mustard, M.paint, { line: 1 }); for (let j = 0; j < 4; j++) p.lathe([[0.02, -0.05], [0.11, 0.02], [0.02, 0.09]], x + 0.2 * sin(j * 1.7), y + 0.7 + 0.06 * (j % 2), z0 - 0.62 + 0.2 * cos(j * 1.7), 5, true); }
      p.ink(BEAM); const top = [W + 0.4, F + 1.05, z0 - 0.4] as const, foot = [W + 5.5, 0.75, z0 - 0.4] as const; p.rod(...top, ...foot, 0.06); for (const t of [0, 0.5, 1]) { const x = top[0] + (foot[0] - top[0]) * t, y = top[1] + (foot[1] - top[1]) * t; p.rod(x, y - 1.15, z0 - 0.4, x, y + 0.06, z0 - 0.4, 0.07); }
      strings(p, -7, -2.4, F - 0.28, z0 - 0.1, 6, [C.hay, C.crimson]); strings(p, 2.6, 7, F - 0.28, z0 - 0.1, 5, [C.crimson, C.orange]); strings(p, 2.4, 7.4, y1 + 0.05, z0 + 0.06, 6, [C.hay]);
      for (const [x, y] of [[-3.3, F - 1.5], [3.3, F - 1.5], [-2.7, y1 - 1.15], [2.7, y1 - 1.15]] as const) lantern(p, x, y, z0 - 0.7, 1.05, C.glow, 0.45);
      for (const [a, i] of [[-6.6, 1], [-5.1, 4], [4.4, 6]] as const) p.ink(CLOTH[i]!, M.cloth, { phase: i % 2 }).quad(a, F - 0.05, z0 + 0.12, a + 1.3, F - 0.05, z0 + 0.12, a + 1.3, F + 1.12, z0 + 0.1, a, F + 1.12, z0 + 0.1, [0, 0, 3, 0, 3, 1, 0, 1]).quad(a, F + 1.12, z0 + 0.1, a + 1.3, F + 1.12, z0 + 0.1, a + 1.3, F + 1.12, z0 - 0.16, a, F + 1.12, z0 - 0.16);
      // Grandfather has the bed, grandmother has the spinning wheel.
      p.at(-5.4, 0.05, D + 1.3, 0.06, () => ropeBed(p, out, 0, 0, 0, d, 5, 1));
      p.at(5, 0.05, D + 1.5, -0.5, () => {
        p.ink(CARVED, M.plank).box(-0.3, 1.5, 0, 0.14, -0.16, 0.16, "d"); for (const e of [-1, 1]) p.rod(0, 0.1, e * 0.16, 0, 0.86, e * 0.16, 0.04); p.ink(C.crimson); const r = circle(0, 0.84, 0.62, 12); r.forEach(([x, y], i) => { const [a, b] = r[(i + 1) % 12]!; p.rod(x, y, 0, a, b, 0, 0.035); }); p.ink(C.mustard, M.paint, { line: 1 }); for (let i = 0; i < 4; i++) p.rod(cos(i * 0.785) * 0.6, 0.84 + sin(i * 0.785) * 0.6, 0, -cos(i * 0.785) * 0.6, 0.84 - sin(i * 0.785) * 0.6, 0, 0.022); p.rod(0.05, 1.45, 0, 1.4, 0.4, 0, 0.012);
        p.ink(C.cream, M.goods, { line: 1 }).lathe([[0.02, 0], [0.24, 0.1], [0.26, 0.3], [0.02, 0.46]], 1.5, 0.1, 0.7, 7, true); p.ink(C.wood, M.plank).box(1, 1.7, 0, 0.6, -1.4, -0.7, "d"); who(1.35, 0.02, -1, -0.5, 1, "dupatta");
      });
      who(-1.6, F + 0.03, D + 1.7, 0.2, 8, "dupatta"); who(5.6, F + 0.03, D + 1.8, 0, 4, "youth"); dog(p, 2.7, 0.05, z0 - 0.3, 1.2, d, seen("#b98a5a")); pot(p, -2.7, 0.05, z0 + 0.3, 1, C.brass); pot(p, -3.4, 0.05, z0 + 0.36, 0.8, C.clay);
    });
  }

  /** One wing of a barn door: planks with a cream frame and a brace. */
  function leaf(x0: number, x1: number, h: number) {
    p.ink(C.crimson, M.plank).box(x0, x1, 0, h, 0, 0.12, ""); if (!fine) return;
    p.ink(C.cream); for (const y of [0, h * 0.48, h - 0.26]) p.box(x0, x1, y, y + 0.26, 0.12, 0.19, "b");
    for (const x of [x0, x1 - 0.22]) p.box(x, x + 0.22, 0.26, h - 0.26, 0.12, 0.18, "bud"); p.ribbon([[x0 + 0.2, 0.26], [x1 - 0.2, h * 0.48 - 0.3]], [[x0 + 0.2, 0.56], [x1 - 0.2, h * 0.48]], 0.17).ribbon([[x0 + 0.2, h - 0.56], [x1 - 0.2, h * 0.48 + 0.26]], [[x0 + 0.2, h - 0.26], [x1 - 0.2, h * 0.48 + 0.56]], 0.17);
  }
  /** Walnut boards on a stone foot, a blue tin roof, and hay to the rafters. */
  function barn() {
    const W = 6.6, D = 6.4, E = 5, R = 6, top = E + R;
    on(SPOTS.barn, 0.3, () => {
      p.ink(ROCK, M.block).box(-W - 0.4, W + 0.4, -1.6, 0, -D - 0.4, D + 0.4, "d").box(W + 0.4, W + 4.9, -1.6, -0.02, -D, D + 0.3, "dl");
      p.ink(DUST, M.earth).quad(-2.8, -0.55, D + 3.4, 2.8, -0.55, D + 3.4, 2.6, 0.02, D + 0.4, -2.6, 0.02, D + 0.4);
      around(p, W, D, (w, q, i) => {
        if (!i) return;
        p.ink(STONE, M.block).face(-w, w, 0, 1.3, q); p.ink(WALNUT, M.plank).face(-w, w, 1.3, E, q); if (!near) return;
        p.ink(BEAM).box(-w - 0.1, w + 0.1, 1.22, 1.44, q, q + 0.1, "b"); for (let k = 0; k < 4; k++) { const x = -w + 0.1 + (k * (2 * w - 0.2)) / 3; p.box(x - 0.13, x + 0.13, 1.44, E, q, q + 0.1, "bud"); }
        if (i === 3) for (const x of [-3, 1.4]) framed(p, x, 2.2, 1.2, 1.3, q, { trim: C.cream, wood: BEAM, cols: 2, rows: 2, phase: 101, sill: fine });
      });
      // The front, with the great doors folded back.
      p.ink(STONE, M.block).face(-W, -2.6, 0, 1.3, D).face(2.6, W, 0, 1.3, D); p.ink(WALNUT, M.plank).face(-W, -2.6, 1.3, E, D).face(2.6, W, 1.3, E, D).face(-2.6, 2.6, 4.4, E, D);
      p.at(0, 0, 0, PI / 2, () => pitched(p, D, W, E, R, 0.95, BLUE, d, { trim: C.cream, gable: [WALNUT, M.plank], phase: 40 }));
      const dark = seen("#5a3d2b"); p.ink(dark, M.plank, { hollow: 0.25 }).quad(-2.6, 0, D, -2.6, 0, D - 5, -2.6, 4.4, D - 5, -2.6, 4.4, D).quad(2.6, 0, D - 5, 2.6, 0, D, 2.6, 4.4, D, 2.6, 4.4, D - 5).face(-2.6, 2.6, 0, 4.4, D - 5);
      p.shine(0, 0, D - 1.6, 8, 1.15, 0); p.shine(-0.6, 0, D + 3.4, 9.5, 0.9, 0);
      if (!near) return void p.ink(BLUE, M.tin).quad(W, 3.95, D + 0.4, W + 5, 2.95, D + 0.4, W + 5, 2.95, -D, W, 3.95, -D);
      p.ink(SOIL, M.earth).slab(-2.6, 2.6, D - 5, D + 0.4, 0.03); p.ink(dark, M.plank, { hollow: 0.1 }).slab(-2.6, 2.6, D - 5, D, 4.4, true);
      p.ink(BEAM, M.plank).box(-2.95, 2.95, 4.36, 4.72, D, D + 0.2, "b"); for (const e of [-1, 1]) { p.box(e * 2.75 - 0.15, e * 2.75 + 0.15, 0, 4.36, D, D + 0.18, "bud").box(e * (W - 0.1) - 0.15, e * (W - 0.1) + 0.15, 0, E, D, D + 0.12, "bud"); p.at(e * 2.9, 0.06, D + 0.2, e * -0.44, () => leaf(e < 0 ? -2.55 : 0, e < 0 ? 0 : 2.55, 4.2)); }
      p.box(-W, W, E - 0.1, E + 0.22, D, D + 0.14, "b");
      // Bales to the ceiling, and the old red tractor in front of them.
      p.ink(C.hay, M.lawn, { glow: 0.22 }); for (const [x, y, z] of fine ? [[-1.75, 0, 0.9], [0, 0, 0.8], [1.75, 0, 0.9], [-1.6, 0.95, 0.8], [0.2, 0.95, 0.7], [1.7, 0.95, 0.8], [-0.9, 1.9, 0.7], [0.9, 1.9, 0.8], [0, 2.85, 0.7], [-1.95, 0, 2.3]] as const : [[0, 0, 0.8]] as const) { const w = fine ? 0.82 : 2.5, h = fine ? 0.92 : 3.4; p.box(x - w, x + w, y + 0.04, y + h, D - 5 + z - 0.6, D - 5 + z + 0.55, "db"); }
      tractor(p, 0.5, 0.04, D - 1.15, 0.05, d, C.red);
      // The loft: a hatch, a beam with a pulley, and one more bundle on its way up.
      p.ink(seen("#3a2a22"), M.plank, { hollow: 0.3 }).face(-1.2, 1.2, 5.95, 8.4, D + 0.03); p.ink(CARVED).box(-1.4, -1.2, 5.9, 8.4, D, D + 0.16, "bd").box(1.2, 1.4, 5.9, 8.4, D, D + 0.16, "bd").box(-1.5, 1.5, 8.4, 8.62, D, D + 0.2, "b").box(-1.7, 1.7, 5.72, 5.92, D, D + 1, "b").box(-0.13, 0.13, 9.3, 9.58, D, D + 2.7, "b");
      p.ink(C.hay, M.lawn).flat([[-1.15, 5.95], [1.15, 5.95], [1, 6.7], [0.3, 7.1], [-0.6, 6.8]], D + 0.08); p.ink(C.ink, M.iron).rod(0, 9.34, D + 2.35, 0, 6.6, D + 2.35, 0.035); p.ink(C.hay, M.lawn).lathe([[0.16, 0], [0.74, 0.22], [0.82, 0.62], [0.42, 1.05], [0.06, 1.16]], 0, 5.5, D + 2.35, fine ? 9 : 6, true);
      if (fine) { p.ink(C.crimson, M.plank); for (const e of [-1, 1]) p.at(e * 1.42, 5.95, D + 0.1, e * -0.5, () => p.box(e < 0 ? -1.1 : 0, e < 0 ? 0 : 1.1, 0, 2.4, 0, 0.09, "")); who(0.35, 5.95, D + 0.62, 0.05, 7, "kameez"); lantern(p, -1.6, 2.9, D - 0.7, 1.3, C.glow, 0.55); }
      // A lantern on the ridge with a brass cock that shows the wind.
      p.ink(C.cream, M.slat).box(-0.75, 0.75, top - 0.7, top + 1.05, 0.45, 1.95, "d"); p.ink(BLUE, M.tin).lathe([[1.42, top + 1.02], [0.04, top + 2.1]], 0, 0, 1.2, 4, false, PI / 4); p.ink(C.ink, M.iron).rod(0, top + 2, 1.2, 0, top + 3.4, 1.2, 0.04);
      p.ink(C.brass); p.at(0, top + 3.3, 1.2, 0.7, () => cut(p, [[-0.95, 0.5], [-0.6, 0.28], [-0.1, 0], [0.34, 0.1], [0.5, 0.42], [0.62, 0.62], [0.82, 0.66], [0.6, 0.8], [0.56, 1.02], [0.38, 0.94], [0.32, 0.66], [0, 0.46], [-0.4, 0.62], [-0.66, 0.98], [-1, 0.9]], -0.04, 0.04));
      // The lean-to, where the buffalo has her supper.
      const X = W + 4.6; p.ink(BLUE, M.tin, { phase: 90 }).quad(W, 3.95, D + 0.4, X + 0.4, 2.95, D + 0.4, X + 0.4, 2.95, -D, W, 3.95, -D); p.ink(HONEY, M.plank, { hollow: 0.1 }).quad(X + 0.4, 2.85, D + 0.4, W, 3.85, D + 0.4, W, 3.85, -D, X + 0.4, 2.85, -D); p.ink(C.cream).ribbon([[W, 3.7], [X + 0.45, 2.7]], [[W, 4], [X + 0.45, 3]], D + 0.44);
      p.ink(BEAM); for (const z of [D, 0, -D + 0.4]) p.box(X - 0.13, X + 0.13, 0, 3, z - 0.13, z + 0.13, "ud"); p.ink(ROCK, M.block).box(X - 0.2, X + 0.2, 0, 1.3, -D + 0.3, D - 2.6, "d"); p.ink(C.hay, M.lawn).slab(W, X, -D + 0.2, D, 0.03);
      cattle(p, W + 2.2, 0.02, D - 3.4, 0.1, d, "buffalo", seen("#474046")); p.ink(C.stone, M.block).box(W + 0.7, W + 3.9, 0, 0.72, D - 0.15, D + 0.85, "d"); p.ink(C.leaf, M.leaf).box(W + 0.85, W + 3.75, 0.6, 0.98, D, D + 0.7, "d"); p.shine(W + 2.2, 0, D + 0.8, 6, 0.7, 0); if (fine) lantern(p, W + 3.6, 2, D - 0.1, 0.95, C.glow, 0.35);
    });
  }

  /** The Persian wheel: round and round goes the ox, up come the pots, out runs the water. */
  function rehat() {
    const P = 1, n = fine ? 20 : 12, S = 0.72, X = 7;
    on(SPOTS.wheel, 0, () => {
      p.ink(ROCK, M.block).lathe([[4.8, -1], [4.7, P - 0.16]], 0, 0, 0, n, false); p.ink(C.stone, M.block).lathe([[4.86, P - 0.16], [4.86, P], [4.4, P]], 0, 0, 0, n, false); p.ink(SOIL, M.earth).lathe([[4.4, P], [2.6, P]], 0, 0, 0, n, false); p.ink(DUST, M.earth).lathe([[2.6, P], [0.02, P + 0.05]], 0, 0, 0, n, false);
      p.ink(C.stone, M.block); p.at(0, 0, 0, -2.7, () => { for (let i = 0; i < 3; i++) p.box(-1.1, 1.1, -0.6, P - (i + 1) * 0.25, 4.6 + i * 0.5, 5.1 + i * 0.5, "db"); });
      // Two forked trunks carry a third, the third holds the post, the post turns the crown wheel.
      const y = P + 1.12, s = fine ? 7 : 4; p.ink(BEAM, M.plank); for (const e of [-1, 1]) { limb(p, [[0.1 * e, P - 0.2, e * 2.15], [-0.06, P + 1.5, e * 2.05], [0.04, P + 3.1, e * 2]], [0.27, 0.2, 0.17], s); if (fine) limb(p, [[-0.04, P + 2.3, e * 2.03], [0.24 * e, P + 2.8, e * 2.1], [0.3 * e, P + 3.45, e * 2.12]], [0.13, 0.12, 0.09], 5); }
      limb(p, [[0.05, P + 3.2, -2.9], [-0.04, P + 3.27, 0], [0.04, P + 3.18, 2.9]], [0.17, 0.2, 0.15], s); limb(p, [[0, P, 0], [0, P + 3.2, 0]], [0.2, 0.15], s);
      p.ink(WALNUT, M.plank).lathe([[1.4, 0], [1.72, 0], [1.72, 0.22], [1.4, 0.22], [1.4, 0]], 0, y, 0, fine ? 14 : 8, false).rod(-1.5, y + 0.11, 0, 1.5, y + 0.11, 0, 0.09).rod(0, y + 0.11, -1.5, 0, y + 0.11, 1.5, 0.09);
      p.ink(C.mustard); if (fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; p.rod(sin(a) * 1.56, y + 0.02, cos(a) * 1.56, sin(a) * 1.56, y - 0.36, cos(a) * 1.56, 0.06); }
      p.ink(INK).slab(1.6, 2.2, -1.1, 1.1, P + 0.03);
      p.at(1.86, S, 0, PI / 2, () => { p.ink(WALNUT, M.plank).plate(circle(0, 0, 1.1, fine ? 14 : 8), -0.08, 0.08, true); p.ink(C.mustard); if (fine) for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI; if (sin(a) > 0.1) p.rod(cos(a) * 1, sin(a) * 1, 0.08, cos(a) * 1, sin(a) * 1, -0.42, 0.055); } });
      p.ink(BEAM, M.plank).rod(1.8, S, 0, X + 1.2, S, 0, 0.12); p.box(X + 1.1, X + 1.36, -0.4, S + 0.2, -0.16, 0.16, "d");
      // The well and its necklace of pots.
      p.ink(ROCK, M.block).lathe([[1.95, -1], [1.95, 0.42], [1.6, 0.42], [1.6, -0.6]], X, 0, 0, fine ? 14 : 8, false); p.ink(WATER, M.water).lathe([[1.6, 0.14], [0.02, 0.14]], X, 0, 0, fine ? 14 : 8, false);
      const m = fine ? 12 : 8, r = 1.72, at = (i: number, q: number, x: number): V3 => { const a = (i / m) * 2 * PI + 0.2; return [X + x, S + 0.2 + cos(a) * q, sin(a) * q]; };
      p.ink(CARVED); for (let i = 0; i < m; i++) { if (at(i, r, 0)[1] < 0 && at(i + 1, r, 0)[1] < 0) continue; for (const x of [-0.32, 0.32]) p.rod(...at(i, r, x), ...at(i + 1, r, x), 0.06); if (fine) p.rod(...at(i, r, -0.32), ...at(i, r, 0.32), 0.045); if (fine && i < m / 2) for (const x of [-0.32, 0.32]) if (i % 2) p.rod(...at(i, r, x), ...at(i + m / 2, r, x), 0.045); }
      if (fine) for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI + 0.2, [x, h, z] = at(i, r + 0.22, 0), c = -cos(a), q = sin(a); if (h < 0.3) continue; p.ink(i % 4 ? C.clay : C.rust, M.paint, { line: 1 }); limb(p, [[x, h - q * 0.32, z + c * -0.32], [x, h - q * 0.1, z - c * 0.1], [x, h + q * 0.14, z + c * 0.14], [x, h + q * 0.3, z + c * 0.3]], [0.08, 0.27, 0.22, 0.13], 7); }
      // A wooden gutter, a stone tank, and the best place to be in June.
      p.ink(CARVED, M.plank).box(X - 0.34, X + 0.34, 1.42, 1.5, 1, 3.5, "").box(X - 0.4, X - 0.32, 1.42, 1.76, 1, 3.5, "").box(X + 0.32, X + 0.4, 1.42, 1.76, 1, 3.5, ""); for (const z of [2.3, 3]) p.box(X - 0.08, X + 0.08, -0.3, 1.42, z - 0.08, z + 0.08, "ud"); p.ink(WATER, M.water).slab(X - 0.32, X + 0.32, 1, 3.5, 1.63);
      const u = X - 0.9, v = X + 2.8, t = 3, b = 6; p.ink(C.stone, M.block).box(u, v, -0.6, 0.86, t, t + 0.3, "d").box(u, v, -0.6, 0.86, b - 0.3, b, "d").box(u, u + 0.3, -0.6, 0.86, t + 0.3, b - 0.3, "dfb").box(v - 0.3, v, -0.6, 0.86, t + 0.3, b - 0.3, "dfb"); p.ink(WATER, M.water).slab(u + 0.3, v - 0.3, t + 0.3, b - 0.3, 0.68);
      p.ink(seen("#cfe6e0"), M.paint, { line: 1 }); for (const [z, y0, w, y1] of [[3.5, 1.63, 3.76, 1.38], [3.76, 1.38, 3.88, 0.7]] as const) p.quad(X - 0.26, y1, w, X + 0.26, y1, w, X + 0.26, y0, z, X - 0.26, y0, z).quad(X + 0.26, y1, w - 0.1, X - 0.26, y1, w - 0.1, X - 0.26, y0, z - 0.1, X + 0.26, y0, z - 0.1);
      p.shine(X + 1, 0, 3, 8, 0.55, 3); p.shine(-1, P, 0.5, 6, 0.5, 0);
      // The ox knows the way. The farmer is only there for company.
      const a = -1.12, k = 3.5, turn = a + PI / 2; p.at(sin(a) * k, P, cos(a) * k, turn, () => { cattle(p, 0, 0, 0, 0, d, "ox", seen("#ead9bd")); p.ink(BEAM); p.rod(-0.6, 2.36, 1.16, 0.6, 2.36, 1.16, 0.075); });
      p.ink(BEAM, M.plank); const yx = sin(a) * k + sin(turn) * 1.16, yz = cos(a) * k + cos(turn) * 1.16; p.rod(-yx * 0.12, P + 1.75, -yz * 0.12, yx, P + 2.3, yz, 0.09);
      const c = a - 1.05; who(sin(c) * k, P, cos(c) * k, c + PI / 2, 7, "kameez"); who(X + 1.1, 0, b + 0.9, PI - 0.3, 7, "dupatta"); who(X + 3.6, 0, 4.6, -1.7, 2, "kameez"); if (fine) pot(p, X - 0.6, 0.06, b + 0.8, 0.95, C.brass);
    });
    // What is left over goes to the vegetables.
    const q = SPOTS.wheel, run = (h: number): [number, number, number][] => [[q.x + 9.8, q.z + 4.2, h], [q.x + 12, q.z + 1.6, h], [q.x + 14.6, q.z - 0.2, h], [38.4, q.z - 0.6, h]]; track(run(0.5), C.stone, M.block, 0.09); track(run(0.26), WATER, M.water, 0.13);
  }

  /** A pump that drinks the evening wind and draws a line on the sky. */
  function windpump() {
    on(SPOTS.pump, 0, () => {
      const H = 12.8, leg = (e: number, f: number, t: number): V3 => { const r = 1.75 - 1.4 * t; return [e * r, -1.2 + (H + 1.2) * t, f * r]; }, steel = seen("#8c5140"), n = fine ? 14 : 10;
      p.ink(steel, M.iron); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) p.rod(...leg(e, f, 0), ...leg(e, f, 1), near ? 0.1 : 0.16);
      const lv = fine ? [0.12, 0.34, 0.56, 0.78] : near ? [0.2, 0.6] : []; for (const [i, t] of lv.entries()) for (const [e, f, u, v] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) { p.rod(...leg(e, f, t), ...leg(u, v, t), 0.055); if (fine) p.rod(...leg(i % 2 ? e : u, i % 2 ? f : v, t), ...leg(i % 2 ? u : e, i % 2 ? v : f, lv[i + 1] ?? 0.98), 0.04); }
      if (near) p.ink(BEAM, M.plank).box(-0.7, 0.7, H - 0.3, H - 0.16, -0.7, 0.7, "");
      p.at(0, H + 0.9, 0, 0, () => {
        p.ink(steel, M.iron).rod(0, -1, 0, 0, 0.1, 0, 0.09).rod(0, 0, 0.8, 0, 0, -2.9, 0.07);
        for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, c = cos(a), q = sin(a), B = (r: number, w: number, z: number): V3 => [c * r - q * w, q * r + c * w, 0.72 + z], o = [B(0.55, -0.12, 0.1), B(2.65, -0.4, 0.2), B(2.65, 0.4, -0.08), B(0.55, 0.12, 0)]; p.ink(i % 2 ? C.cream : C.crimson, M.paint, { line: near ? 2 : 1 }).quad(...o[0]!, ...o[1]!, ...o[2]!, ...o[3]!).quad(...o[1]!, ...o[0]!, ...o[3]!, ...o[2]!); if (fine) { const b = ((i + 1) / n) * 2 * PI; p.ink(steel, M.iron, { line: 1 }).rod(c * 1.9, q * 1.9, 0.62, cos(b) * 1.9, sin(b) * 1.9, 0.62, 0.035); } }
        p.ink(C.brass, M.iron); p.plate(circle(0, 0, 0.3, 8), 0.6, 0.98); p.ink(C.crimson); p.at(0, 0, 0, PI / 2, () => cut(p, [[2.2, 0.12], [4.1, 0.95], [4.3, 0.5], [3.9, 0], [4.3, -0.5], [4.1, -0.95], [2.2, -0.12]], -0.03, 0.03));
      });
      if (!near) return; p.ink(C.stone, M.block).box(-0.5, 0.5, -1, 0.5, -0.5, 0.5, "d"); p.ink(steel, M.iron).rod(0, 0.4, 0, 0, H - 0.2, 0, 0.04); p.ink(C.stone, M.block).box(-1.9, 1.9, -1, 0.62, 2.1, 3.3, "d"); p.ink(WATER, M.water).slab(-1.68, 1.68, 2.32, 3.08, 0.64);
    });
  }

  /** Stone pillars, a carved beam, the name of the farm, and a little roof to keep the paint dry. */
  function gate() {
    on(SPOTS.gate, 0, () => {
      const X = 3.6;
      for (const e of [-1, 1]) { p.ink(ROCK, M.block).box(e * X - 0.62, e * X + 0.62, -1.5, 3.9, -0.62, 0.62, "d"); if (near) p.ink(C.stone, M.block).box(e * X - 0.75, e * X + 0.75, 3.72, 3.96, -0.75, 0.75, "").box(e * X - 0.75, e * X + 0.75, -1.5, 0.3, -0.75, 0.75, "d"); p.ink(BEAM).box(e * X - 0.12, e * X + 0.12, 4.36, 6.3, -0.12, 0.12, "ud"); }
      p.ink(BEAM, M.plank).box(-X - 1.2, X + 1.2, 3.96, 4.36, -0.22, 0.22, "");
      const h = 7 / 8; board(p, out, "farm", 0, 4.52 + h / 2, 0.02, 7, C.teal, 0.16); p.at(0, 0, 0, PI, () => p.ink(C.teal, M.plank).face(-3.6, 3.6, 4.42, 4.62 + h, 0.02));
      pitched(p, X + 0.75, 0.62, 6.28, 0.8, 0.36, TILE, near ? 1 : 0, { stuff: M.roof, trim: CARVED, gable: [WALNUT, M.plank] }); p.shine(0, 0, 1.4, 9, 1, 1);
      if (!fine) return;
      for (const e of [-1, 1]) {
        lantern(p, e * 2.5, 2.85, 0, 1.15, C.glow, 0.42); p.ink(CARVED); p.at(e * X, 0, 0, 0, () => cut(p, [[e * 0.62, 3.1], [e * 0.75, 3.3], [e * 0.8, 3.7], [e * 1.2, 3.96], [e * 0.62, 3.96]].map(([a, b]): Pt => [-a!, b!]), -0.14, 0.14));
        // Five bars and a brace, open since anybody can remember.
        p.at(e * 2.9, 0.12, -0.5, e * 1.2, () => { const l = -e * 2.6; p.ink(C.cream); for (let i = 0; i < 5; i++) p.rod(0, 0.2 + i * 0.34, 0, l, 0.2 + i * 0.34, 0, 0.055); p.rod(0, -0.1, 0, 0, 1.85, 0, 0.09).rod(l, 0, 0, l, 1.7, 0, 0.08).rod(0, 0.2, 0, l, 1.56, 0, 0.05); });
      }
    });
    if (near) for (const w of DYKES) dyke(w);
  }

  /** Seven hives, seven colours: a bee remembers the colour of its door. */
  function hives() {
    HIVES.forEach(([x, z, yaw, floors], i) => p.at(x, g(x, z), z, yaw, () => {
      const paints = [C.teal, C.mustard, C.cream, C.crimson, C.indigo, C.copper, C.orange], a = paints[i % 7]!, b = paints[(i * 3 + 2) % 7]!;
      p.ink(BEAM); if (fine) for (const [u, v] of [[-0.4, -0.35], [0.4, -0.35], [0.4, 0.35], [-0.4, 0.35]] as const) p.box(u - 0.06, u + 0.06, -0.3, 0.4, v - 0.06, v + 0.06, "ud");
      for (let k = 0; k < floors; k++) p.ink(k % 2 ? b : a, M.plank).box(-0.56, 0.56, 0.36 + k * 0.52, 0.86 + k * 0.52, -0.48, 0.48, fine ? "d" : "du"); const top = 0.36 + floors * 0.52; p.ink(C.steel, M.tin).box(-0.66, 0.66, top, top + 0.12, -0.58, 0.58, "");
      if (fine) { p.ink(C.cream).box(-0.4, 0.4, 0.34, 0.4, 0.48, 0.78, "b"); p.ink(INK, M.paint, { line: 0 }).face(-0.3, 0.3, 0.42, 0.52, 0.495); p.ink(C.stone, M.block).box(-0.18, 0.16, top + 0.12, top + 0.3, -0.16, 0.14, "d"); }
    }));
  }

  /** Beds in rows, a fence against the goats, and a scarecrow in a good waistcoat. */
  function beds() {
    const X0 = 22.6, X1 = 38, n = fine ? 4 : 2, rows = [12.2, 14.4, 16.6, 18.8, 21];
    rows.forEach((z, j) => {
      for (let i = 0; i < n; i++) {
        const a = X0 + (i * (X1 - X0)) / n, b = X0 + ((i + 1) * (X1 - X0)) / n, A = g(a, z), B = g(b, z), ridge = (w: number, y0: number, y1: number) => p.quad(a, A + y0, z + w, b, B + y0, z + w, b, B + y1, z, a, A + y1, z).quad(b, B + y0, z - w, a, A + y0, z - w, a, A + y1, z, b, B + y1, z);
        p.ink(SOIL, M.earth); ridge(1, -0.02, 0.3); if (!fine || j === 3) { p.ink(j % 2 ? C.dark : C.leaf, M.leaf); ridge(0.62, 0.14, 0.72); }
      }
      if (!fine) return;
      const N = [7, 8, 7, 0, 8][j]!; for (let i = 0; i < N; i++) {
        const x = X0 + 0.7 + (i * (X1 - X0 - 1.4)) / (N - 1), y = g(x, z) + 0.2, v = z + 0.12 * sin(i * 2.3 + j), s = 0.86 + 0.24 * sin(i * 3.7 + j);
        if (j === 0) { p.ink(BEAM).rod(x, y - 0.2, v, x, y + 1.7, v, 0.04); p.ink(C.dark, M.leaf).lathe([[0.1, 0.1], [0.42, 0.45], [0.36, 1], [0.05, 1.45]], x, y, v, 6, true); p.ink(C.red, M.paint, { line: 1 }); for (let k = 0; k < 3; k++) { const a = i + k * 2.1; p.lathe([[0.02, -0.12], [0.13, 0], [0.02, 0.1]], x + 0.4 * sin(a), y + 0.4 + 0.22 * k, v + 0.4 * cos(a), 5, true); } }
        else if (j === 2) { p.ink(i % 3 ? C.orange : C.mustard).lathe([[0.12 * s, 0], [0.48 * s, 0.12 * s], [0.56 * s, 0.36 * s], [0.36 * s, 0.6 * s], [0.08, 0.56 * s]], x, y, v, 8, false).ink(C.dark).rod(x, y + 0.5 * s, v, x + 0.06, y + 0.74 * s, v + 0.05, 0.05); }
        else cabbage(x, y, v, s, j === 1);
      }
    });
    fence(near && fine ? [[20.9, 8.9], [20.9, 22.6], [39.6, 23], [39.8, 12]] : [[20.9, 22.6], [39.6, 23]]);
    if (!fine) return;
    for (let i = 0; i < 9; i++) { const x = 23 + i * 1.8 + 0.4 * sin(i * 4), z = 9 + 0.4 * sin(i * 2.7), h = 2.5 + 0.5 * sin(i * 1.9); sunflower(x, z, h, 0.25 * sin(i * 3)); }
    p.at(30.6, g(30.6, 15.6), 15.5, 0.2, () => {
      p.ink(BEAM).rod(0, -0.3, 0, 0, 2.9, 0, 0.07).rod(-1.2, 2.06, 0, 1.2, 2.14, 0, 0.05); p.ink(C.crimson, M.cloth, { phase: 1 }).lathe([[0.62, 0.72], [0.4, 1.7], [0.34, 2.2], [0.1, 2.34]], 0, 0, 0, 7, true); p.ink(C.crimson, M.cloth); for (const e of [-1, 1]) limb(p, [[e * 0.25, 2.12, 0], [e * 0.72, 2.12, 0.02], [e * 1.1, 2.02, 0]], [0.17, 0.16, 0.2], 6);
      p.ink(C.teal).lathe([[0.42, 1.36], [0.42, 2.18], [0.2, 2.32]], 0, 0, 0, 7, true, 0.5, PI * 2 - 1); p.ink(C.hay, M.goods, { line: 1 }); ball(p, 0, 2.62, 0, 0.26, 0.3, 8); p.ink(C.mustard, M.cloth).lathe([[0.27, 2.72], [0.36, 2.86], [0.28, 3.04], [0.06, 3.12]], 0, 0, 0, 8, true); p.ink(INK, M.paint, { line: 0 }); for (const e of [-1, 1]) p.plate(circle(e * 0.09, 2.66, 0.035, 5), 0.24, 0.27);
    });
  }
  function cabbage(x: number, y: number, z: number, s: number, green: boolean) {
    p.ink(green ? C.leaf : seen("#6b7f74"), M.leaf);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + x * 3, u = sin(a), v = cos(a), at = (r: number, e: number, h: number): V3 => [x + s * (u * r + v * e), y + s * h, z + s * (v * r - u * e)], A = at(0.1, 0, 0), B = at(0.44, 0.31, 0.2), T = at(0.78, 0, 0.3 + 0.1 * (k % 2)), D = at(0.44, -0.31, 0.2);
      p.quad(...A, ...B, ...T, ...D).quad(...A, ...D, ...T, ...B);
    }
    p.ink(green ? seen("#a9c274") : seen("#85567f"), M.paint).lathe([[0.2 * s, 0.04], [0.37 * s, 0.26 * s], [0.25 * s, 0.5 * s], [0.03, 0.57 * s]], x, y, z, 7, true);
  }
  function sunflower(x: number, z: number, h: number, yaw: number) {
    p.at(x, g(x, z), z, yaw, () => {
      p.ink(C.dark, M.paint, { line: 1 }).rod(0, -0.2, 0, 0, h, -0.06, 0.05); for (const [e, y] of [[-1, 0.42], [1, 0.6]] as const) for (const q of [0, PI]) p.at(0, h * y, 0, q, () => { const s = q ? -e : e; p.flat(s > 0 ? [[0, 0], [0.5, 0.06], [0.72, 0.3], [0.3, 0.3]] : [[0, 0], [-0.3, 0.3], [-0.72, 0.3], [-0.5, 0.06]], 0); });
      p.at(0, h, 0.02, 0, () => { p.ink(C.mustard, M.paint).flat(Array.from({ length: 18 }, (_, i): Pt => { const a = (i / 18) * 2 * PI, r = i % 2 ? 0.34 : 0.64; return [cos(a) * r, sin(a) * r]; }), 0.04); p.ink(C.dark).plate(circle(0, 0, 0.26, 6), -0.1, 0.02, true); p.ink(seen("#5a3822"), M.paint).plate(circle(0, 0, 0.21, 8), 0.04, 0.12); });
    });
  }

  /** Honey, apples and conversation, by the side of the trail. */
  function stand() {
    on(SPOTS.stand, 0.05, () => {
      const W = 2.4, B = -1.5;
      p.ink(WALNUT, M.plank).box(-W, W, -0.6, 1.1, 0, 0.9, "d"); p.ink(C.cream).box(-W - 0.12, W + 0.12, 1.1, 1.22, -0.1, 1.04, ""); p.ink(WALNUT, M.plank).box(-W, W, -0.6, 3.3, B - 0.1, B, "d");
      p.ink(BEAM); for (const e of [-1, 1]) for (const z of [B, 0.92]) p.box(e * W - 0.1, e * W + 0.1, -0.6, 3.5, z - 0.1, z + 0.1, "ud");
      p.at(0, 0, -0.28, 0, () => pitched(p, W + 0.1, 1.35, 3.5, 1.4, 0.62, C.hay, near ? 1 : 0, { stuff: M.lawn, trim: CARVED, gable: [WALNUT, M.plank] }));
      board(p, out, "fruit", 0, 3.5, 1.52, 4.3, CARVED, 0.14); p.shine(0, 0, 2, 8.5, 1, 0); if (!fine) return;
      // The front is a honeycomb.
      for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { p.ink([C.mustard, C.orange, C.amber, C.cream][(i * 3 + j) % 4]!); p.flat(circle(-1.96 + i * 0.53 + j * 0.265, 0.36 + j * 0.46, 0.27, 6, PI / 6), 0.92); }
      p.ink(BEAM, M.plank).box(-W + 0.1, W - 0.1, 1.9, 1.98, B, B + 0.42, "");
      const jar = (x: number, y: number, z: number, k: number, i: number) => { p.ink([seen("#e0902c"), seen("#c96a22"), seen("#efb244")][i % 3]!, M.lamp, { phase: 8, line: 1 }).lathe([[0.15 * k, 0], [0.17 * k, 0.36 * k]], x, y, z, 6, true); p.ink(i % 2 ? C.crimson : C.cream, M.paint, { line: 1 }).lathe([[0.19 * k, 0.35 * k], [0.02, 0.5 * k]], x, y, z, 6, true); };
      for (let i = 0; i < 9; i++) jar(-1.95 + i * 0.49, 1.98, B + 0.2, 1, i); for (let i = 0; i < 5; i++) jar(-2 + i * 0.36, 1.22, 0.62 - 0.16 * (i % 2), 0.9, i + 1);
      p.ink(C.hay, M.slat).lathe([[0.48, 0], [0.54, 0.24], [0.46, 0.56], [0.24, 0.82], [0.04, 0.9]], 0.5, 1.22, 0.42, 10, true); p.ink(INK, M.paint, { line: 0 }).plate(circle(0.5, 1.36, 0.1, 6), 0.9, 0.97);
      p.ink(CARVED, M.slat).lathe([[0.3, 0], [0.42, 0.26]], 1.7, 1.22, 0.46, 9, true); p.ink(C.red, M.goods, { phase: 20, line: 1 }).lathe([[0.4, 0.22], [0.3, 0.42], [0.02, 0.52]], 1.7, 1.22, 0.46, 9, true);
      lantern(p, -1.5, 2.1, 0.5, 1, C.glow, 0.5); lantern(p, 1.5, 2.1, 0.5, 1, C.glow, 0.5); who(-0.4, 0, -0.7, 0.1, 7, "sadri"); who(0.9, 0, 2.3, PI + 0.2, 0, "office");
    });
  }

  /** Twelve apple trees with white stockings, and the harvest under them. */
  function orchard() {
    const apple = (x: number, y: number, z: number, c: string) => p.ink(c, M.paint, { line: 1 }).lathe([[0.03, -0.1], [0.12, -0.045], [0.11, 0.07], [0.03, 0.085]], x, y, z, 6, true);
    const basket = (x: number, z: number, k: number) => p.at(x, g(x, z), z, x, () => { p.ink(CARVED, M.slat).lathe([[0.32 * k, -0.05], [0.5 * k, 0.42 * k]], 0, 0, 0, 9, true); p.ink(C.red, M.goods, { phase: 40, line: 1 }).lathe([[0.48 * k, 0.38 * k], [0.36 * k, 0.6 * k], [0.02, 0.7 * k]], 0, 0, 0, 9, true); });
    ORCHARD.forEach(([x, z, h], i) => {
      const { w, at } = onTree(x, z, h); p.ink(C.white, M.plaster, { phase: 140 }); limb(p, [at(0, -0.04, 0), at(0.006, 0.04, 0.002), at(0.028, 0.125, 0.0125)], [0.074 * w, 0.054 * w, 0.045 * w], 8);
      // The six low clumps of an apple tree: fruit hangs on the outside of each.
      for (let k = 0; k < 7; k++) {
        const c = (k + i) % 6, a = 0.5 + (c / 6) * 2 * PI + 0.24 * sin(c * 4.7 + 0.5), r = 0.33 * (1 + 0.14 * sin(c * 3.1 + 1)), q = 0.132 * (1 + 0.16 * sin(c * 2.3 + 0.5)), b = a + 0.9 * sin(k * 2.7 + i), up = -0.55 + 0.7 * ((k * 0.38 + i * 0.2) % 1);
        apple(...at(cos(a) * r + cos(b) * q * cos(up), 0.5 + 0.045 * sin(c * 5.3 + 1) + q * sin(up), sin(a) * r + sin(b) * q * cos(up)), k % 5 ? C.red : C.orange);
      }
      const a = i * 1.7, u = x + sin(a) * 2, v = z + cos(a) * 2; apple(u, g(u, v) + 0.12, v, C.red);
    });
    for (const [x, z, k] of [[-20.6, 6.2, 1], [-19.4, 7, 0.85], [-26.4, 13.2, 1], [-21.2, 19.4, 1.05], [-13, 13.4, 0.9]] as const) basket(x, z, k);
    // A ladder is only as good as whoever holds it.
    const [x, z] = ORCHARD[0]!, a = 1.25; p.at(x + sin(a) * 1.7, g(x, z), z + cos(a) * 1.7, a + PI, () => { const H = 4.3, back = 1.35; p.ink(HONEY); for (const e of [-0.42, 0.42]) p.rod(e, -0.1, 0, e * 0.7, H, back, 0.06); for (let i = 1; i < 9; i++) { const t = i / 9; p.rod(-0.42 + 0.12 * t, H * t, back * t, 0.42 - 0.12 * t, H * t, back * t, 0.04); } who(0, 1.75, 0.36, 0, 7, "youth"); who(1.1, 0, -0.5, -0.7, 4, "sadri"); });
  }

  /** Animals, washing, bread, and everybody else. */
  function life() {
    const at = (x: number, z: number, yaw: number, make: () => void) => p.at(x, g(x, z), z, yaw, make);
    // Bread for tonight.
    at(4.4, -3.4, 0.3, () => {
      p.ink(C.clay, M.plaster, { phase: 120 }).lathe([[0.95, -0.2], [1, 0.4], [0.8, 0.9], [0.58, 1.02], [0.54, 0.86]], 0, 0, 0, 10, true); p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[0.55, 0.86], [0.02, 0.88]], 0, 0, 0, 8, false); fire(p, 0, 0.84, 0, 0.6, 0.4, 3); p.shine(0, 0, 1, 7, 1, 2);
      p.ink(C.wood, M.plank).box(1.3, 2.7, 0.5, 0.62, -0.5, 0.5, ""); p.ink(BEAM).box(1.5, 1.6, -0.2, 0.5, -0.4, 0.4, "ud").box(2.4, 2.5, -0.2, 0.5, -0.4, 0.4, "ud"); p.ink(C.hay, M.goods, { phase: 90, line: 1 }); for (let i = 0; i < 4; i++) p.lathe([[0.34, 0], [0.34, 0.07], [0.02, 0.07]], 2, 0.62 + i * 0.08, 0.06 * (i % 2), 9, false);
      who(-0.1, 0, -1.25, 0.05, 7, "dupatta"); who(1.5, 0, 1.4, -2.5, 0, "child");
    });
    // Washing between two poles.
    at(-25.6, 1.4, 0.3, () => { p.ink(BEAM); for (const e of [-1, 1]) p.rod(e * 3.6, -0.5, 0, e * 3.7, 3.3, 0, 0.09); p.ink(INK, M.iron).rod(-3.7, 3.2, 0, 0, 2.95, 0, 0.022).rod(0, 2.95, 0, 3.7, 3.2, 0, 0.022); for (let i = 0; i < 5; i++) { const a = -3.1 + i * 1.28, w = 1.05, l = 1.1 + 0.5 * ((i * 3) % 2), y = 3.12 - 0.03 * (4 - (i - 2) ** 2), c = CLOTH[(i * 3 + 1) % 8]!; p.ink(c, M.cloth, { phase: i % 2 }).quad(a, y - l, 0.1, a + w, y - l, 0.14, a + w, y, 0.02, a, y, 0.02, [0, 0, 2, 0, 2, 1, 0, 1]).quad(a + w, y - l, 0.12, a, y - l, 0.08, a, y, 0, a + w, y, 0, [0, 0, 2, 0, 2, 1, 0, 1]); } });
    // A swing for whoever finished their chores.
    at(-17.6, 4, 0.5, () => { p.ink(CARVED, M.plank); for (const e of [-1, 1]) p.rod(e * 1.8, -0.4, 1.1, e * 1.4, 4.1, 0, 0.1).rod(e * 1.8, -0.4, -1.1, e * 1.4, 4.1, 0, 0.1); p.rod(-1.9, 4.05, 0, 1.9, 4.05, 0, 0.12); p.ink(C.crimson, M.paint, { line: 1 }); for (const e of [-1, 1]) p.rod(e * 0.45, 4, 0, e * 0.45, 0.7, 0.75, 0.035); p.ink(C.mustard, M.plank).box(-0.55, 0.55, 0.62, 0.7, 0.5, 0.98, ""); who(0, 0.1, 0.72, 0, 1, "braid"); });
    // Haystacks on poles behind the barn.
    for (const [x, z, k] of [[32.6, -5.4, 1], [35.8, -3.6, 0.78]] as const) at(x, z, 0, () => { p.ink(C.hay, M.lawn).lathe([[1.7 * k, -0.4], [2 * k, 1.4 * k], [1.6 * k, 2.8 * k], [0.7 * k, 4 * k], [0.05, 4.7 * k]], 0, 0, 0, 10, true); p.ink(BEAM).rod(0, 4.4 * k, 0, 0, 5.4 * k, 0, 0.07); });
    const [a, b, c] = [seen("#8a5a36"), seen("#efe3cc"), seen("#4a403f")]; at(-13.6, 22.4, 1.9, () => goat(p, 0, 0, 0, 0, d, a, b, 1, true)); at(-10.6, 24.4, -0.6, () => goat(p, 0, 0, 0, 0, d, b, c, 0.95)); p.at(-19.4, g(-19.4, 27.2) + 0.86, 27.2, 1.5, () => goat(p, 0, 0, 0, 0, d, c, b, 0.66));
    for (const [x, z, yaw, paint, cock, eat] of [[-0.2, 0.4, 0.5, C.rust, false, true], [0.9, 1.4, 2.4, C.white, false, false], [-1.2, 1.7, -1, C.orange, true, false]] as const) at(x, z, yaw, () => hen(p, 0, 0, 0, 0, d, paint, cock, eat));
    for (const [x, z, yaw, pose, look] of [[1.9, 0.2, -1.6, 7, "dupatta"], [-15.4, 14.4, 1.2, 6, "dupatta"], [-28.6, -7.4, -2.3, 7, "elder"], [26.6, 17.7, 0.6, 7, "kameez"], [33.4, 13.4, -2.6, 7, "sadri"]] as const) who(x, g(x, z) + 0.05, z, yaw, pose, look);
  }
};
