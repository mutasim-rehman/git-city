import { seen } from "../../palette";
import { sow } from "../../nature/garden";
import { kite, type P2 } from "../backdrop";
import { extras, look, rnd } from "../facade";
import { MIXED, W, ball, bottle, box, cat, cut, disc, jar, tube, type V3 } from "../fittings";
import { dhow, skiff } from "../boats";
import { house } from "../house";
import { M, Press, type Pt } from "../press";
import { lamppost, tables } from "../props";
import { LOFT } from "../workshop";
import { CUT, FAR_X, LOW, billow, blob, fish, flock, ground, stroll, swim, type Place } from "./common";
import { lifeRing, meshwork } from "./docknine";

/** Corniche House: a white boat vault on the beach at noon. */
const s = seen, { sin, cos, PI, floor, abs, max } = Math;
const SEA = s("#2f8fa8"), SAND = s("#ecd09a"), BLUE = s("#2f62a8"), CORAL = s("#e8694a"), ROPE = s("#d9b98a");

/** A camel in its best clothes. Faces +x, about 4.6 tall. */
function camel(p: Press, x: number, y: number, z: number, yaw: number, k: number) {
  p.at(x, y, z, yaw, () => {
    const v = (a: number, b: number, c: number): V3 => [a * k, b * k, c * k], coat = s("#c9945a"), dark = s("#9a6a3c");
    for (const [a, c, bend] of [[1.0, 0.34, 0.1], [0.78, -0.34, -0.12], [-1.0, 0.36, 0.14], [-1.22, -0.36, -0.06]] as const) { p.ink(coat); tube(p, v(a, 1.9, c), v(a + bend, 1.0, c), 0.2 * k, 0.12 * k, 8, false); tube(p, v(a + bend, 1.0, c), v(a - bend * 0.4, 0.14, c), 0.12 * k, 0.09 * k, 8, false); ball(p, (a + bend) * k, 1.0 * k, c * k, 0.145 * k, 0.14 * k, 8); p.ink(dark); ball(p, (a - bend * 0.4 + 0.05) * k, 0.1 * k, c * k, 0.2 * k, 0.1 * k, 9); }
    p.ink(coat); ball(p, -0.1 * k, 2.16 * k, 0, 1.5 * k, 0.58 * k, 16); ball(p, -0.16 * k, 2.86 * k, 0, 0.62 * k, 0.56 * k, 13);
    let last = v(1.2, 2.1, 0); [[1.66, 1.98], [2.06, 2.28], [2.2, 2.84], [2.24, 3.36]].forEach(([a, b], i) => { const q = v(a!, b!, 0); tube(p, last, q, (0.4 - i * 0.055) * k, (0.345 - i * 0.055) * k, 10, false); last = q; });
    ball(p, 2.36 * k, 3.52 * k, 0, 0.27 * k, 0.24 * k, 11); tube(p, v(2.42, 3.5, 0), v(2.86, 3.36, 0), 0.2 * k, 0.14 * k, 9); p.ink(dark); ball(p, 2.88 * k, 3.34 * k, 0, 0.12 * k, 0.1 * k, 8); for (const e of [-1, 1]) { ball(p, 2.2 * k, 3.72 * k, e * 0.2 * k, 0.07 * k, 0.12 * k, 7); p.ink(W.iron); ball(p, 2.52 * k, 3.6 * k, e * 0.2 * k, 0.045 * k, 0.04 * k, 7); p.ink(dark); } tube(p, v(-1.5, 2.3, 0), v(-1.72, 1.4, 0.05), 0.07 * k, 0.05 * k, 6);
    // Saddle cloth, mirrors, tassels, and a red pompom on every corner.
    for (const e of [-1, 1]) { const o = (l: number[][], c: string, d: number) => { p.ink(c, M.paint, { line: 1 }); const q = l.map(([a, b]): Pt => [a! * k, b! * k]); cut(p, q, e > 0 ? (0.6 + d) * k : (-0.64 - d) * k, e > 0 ? (0.64 + d) * k : (-0.6 - d) * k); }; o([[-1.05, 1.5], [0.72, 1.5], [0.62, 2.8], [-0.95, 2.8]], CORAL, 0); o([[-0.9, 1.66], [0.58, 1.66], [0.5, 2.66], [-0.82, 2.66]], W.navy, 0.03); for (let i = 0; i < 4; i++) { p.ink([W.mustard, W.cream, W.rose, W.teal][i]!, M.paint, { line: 1 }); const c = (-0.68 + i * 0.36) * k; cut(p, [[c, 1.82 * k], [c + 0.15 * k, 2.15 * k], [c, 2.48 * k], [c - 0.15 * k, 2.15 * k]], e > 0 ? 0.68 * k : -0.72 * k, e > 0 ? 0.72 * k : -0.68 * k); } p.ink(W.mustard); for (let i = 0; i < 8; i++) tube(p, v(-1.0 + i * 0.24, 1.52, e * 0.64), v(-1.0 + i * 0.24, 1.26, e * 0.66), 0.03 * k, 0.055 * k, 6); }
    p.ink(CORAL); box(p, -0.16 * k, 3.2 * k, 0, 1.3 * k, 0.2 * k, 0.9 * k); p.ink(W.mustard); box(p, -0.16 * k, 3.4 * k, 0, 1.1 * k, 0.14 * k, 0.76 * k); p.ink(W.wood); for (const a of [-0.78, 0.46]) { tube(p, v(a, 3.2, -0.3), v(a, 3.9, 0), 0.05 * k, 0.05 * k, 6); tube(p, v(a, 3.2, 0.3), v(a, 3.9, 0), 0.05 * k, 0.05 * k, 6); }
    for (const [a, b, c, q] of [[-0.78, 3.98, 0, CORAL], [0.46, 3.98, 0, CORAL], [2.02, 2.4, 0.36, W.crimson], [2.2, 2.9, 0.3, W.mustard], [1.72, 2.02, 0.42, W.teal], [2.34, 3.8, 0, W.crimson], [2.6, 3.3, 0.24, W.mustard]] as const) { p.ink(q); ball(p, a * k, b * k, c * k, 0.13 * k, 0.13 * k, 9); } p.ink(W.crimson, M.iron).rod(...v(2.86, 3.36, 0.12), ...v(2.2, 2.6, 0.5), 0.03 * k).rod(...v(2.2, 2.6, 0.5), ...v(0.4, 3.2, 0.4), 0.03 * k);
  });
}
/** The shell and head of a green turtle, seen from the side and a little above. */
function turtle(k: number) {
  const p = new Press(), skin = s("#8f9f4a"), shell = s("#6b5a2c"), o = (l: number[][]) => l.map(([a, b]): Pt => [a! * k, b! * k]);
  p.ink(s("#e6d08f"), M.paint, { line: 1 }); ball(p, 0, -0.08 * k, 0, 1.12 * k, 0.26 * k, 16); p.ink(shell, M.paint, { line: 2 }); p.lathe(o([[1.22, -0.06], [1.2, 0.08], [0.98, 0.36], [0.56, 0.56], [0.02, 0.62]]), 0, 0, 0, 18, true);
  p.ink(s("#b8963f"), M.paint, { line: 1 }); for (let j = 0; j < 2; j++) for (let i = 0; i < (j ? 5 : 9); i++) { const a = (i / (j ? 5 : 9)) * 2 * PI + 0.2, r = (j ? 0.42 : 0.88) * k, y = (j ? 0.575 : 0.4) * k; ball(p, r * cos(a), y, r * sin(a), (j ? 0.2 : 0.17) * k, 0.07 * k, 6); }
  p.ink(skin); tube(p, [1.0 * k, 0.04 * k, 0], [1.44 * k, 0.16 * k, 0], 0.22 * k, 0.17 * k, 9, false); ball(p, 1.6 * k, 0.2 * k, 0, 0.27 * k, 0.2 * k, 11); p.ink(s("#e6d08f"), M.paint, { line: 1 }); ball(p, 1.8 * k, 0.12 * k, 0, 0.1 * k, 0.08 * k, 7); p.ink(W.iron); ball(p, 1.68 * k, 0.27 * k, 0.2 * k, 0.045 * k, 0.045 * k, 6); p.ink(skin); tube(p, [-1.1 * k, 0, 0], [-1.42 * k, -0.05 * k, 0], 0.09 * k, 0.02 * k, 6);
  return p;
}
function flipper(k: number, back: boolean, e: number) { const p = new Press(), l = back ? 0.62 : 1.35; p.ink(s("#8f9f4a"), M.paint, { line: 1 }).plate(([[-0.2, 0], [-0.34, -0.4 * l], [-0.52, -0.96 * l], [-0.3, -l], [0.1, -0.5 * l], [0.16, 0]] as Pt[]).map(([a, b]): Pt => [a * k, b * k]), -0.05 * k, 0.05 * k, true); p.ink(s("#6b7a34"), M.paint, { line: 0 }); for (let i = 0; i < 4; i++) disc(p, (-0.08 - i * 0.07) * k, (-0.28 - i * 0.2) * l * k, 0.05 * k * 1.02, 0.055 * k, 0.004, 6); void e; return p; }
/** A branch of coral that forks four times. */
function coral(p: Press, x: number, y: number, z: number, k: number, paint: string, seed: number) { const r = rnd(seed), grow = (a: V3, d: number, l: number, t: number, n: number) => { const b: V3 = [a[0] + l * sin(d), a[1] + l * cos(d), a[2] + 0.06]; p.ink(paint, M.paint, { line: 1 }); tube(p, a, b, t, t * 0.78, 7, false); if (!n) { ball(p, ...b, t * 0.95, t * 0.95, 7); return; } for (const e of [-1, 1]) grow(b, d + e * (0.34 + 0.24 * r()), l * (0.68 + 0.16 * r()), t * 0.76, n - 1); }; grow([x, y, z], 0, 0.62 * k, 0.15 * k, 3); }

export const corniche: Place = {
  inside(h) {
    const { p, w } = h;
    // Sun and three rows of waves, painted in the curve of the vault.
    const cx = 0, cy = 7.72, half = (r: number, n = 30): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [cx + r * cos(a) * 1.75, cy + r * sin(a)]; });
    w.ink(s("#f3dca6"), M.plaster, { phase: 120, line: 1 }).flat(half(2.9), 0.02).ink(s("#e8894a"), M.plaster, { phase: 120, line: 1 }); for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * PI, q = (t: number, r: number): Pt => [cx + r * cos(t) * 1.75, cy + r * sin(t)]; w.flat([q(a - 0.07, 1.42), q(a + 0.07, 1.42), q(a, 2.74)].reverse(), 0.03); } w.ink(CORAL, M.plaster, { phase: 120, line: 1 }).flat(half(1.26), 0.035);
    ([["#7fc0cc", 0.92, 0.04], ["#3f93b0", 0.56, 0.05], ["#2f62a8", 0.22, 0.06]] as const).forEach(([c, y, z], j) => { const top: Pt[] = []; const X = 4.95 - 0.2 * j; for (let i = 0; i <= 60; i++) { const x = X - (2 * X * i) / 60; top.push([x, cy + y + 0.13 * sin(x * 3.6 + j * 2)]); } w.ink(s(c), M.plaster, { phase: 120, line: 1 }).flat([[-X, cy], [X, cy], ...top], z); });
    // Half a boat stood on end holds everything the sea has brought.
    const X = 10.6, line = (e: number, k: number): Pt[] => Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [X + e * k * (1.62 * (1 - t ** 2.6)), 0.0 + 6.1 * t * (0.86 + 0.14 * k)]; }), hull = (k: number): Pt[] => [...line(1, k), ...line(-1, k).reverse()];
    p.ink(BLUE).plate(hull(1), 0, 0.9, false, X, 2).ink(CORAL, M.paint, { line: 1 }).plate(hull(0.96), 0.9, 0.93, false, X, 2).ink(W.pale, M.plank, { line: 2 }).plate(hull(0.84), 0.93, 0.94, false, X, 2);
    for (const [y, hw] of [[1.3, 1.24], [2.55, 1.2], [3.65, 1.06], [4.6, 0.8]] as const) { p.ink(W.cream).box(X - hw, X + hw, y - 0.08, y, 0.9, 1.5, ""); }
    for (let i = 0; i < 4; i++) jar(p, X - 0.8 + i * 0.52, 2.55, 1.2, [W.teal, W.mustard, W.rose, W.sky][i]!, 1.4); p.ink(CORAL); box(p, X - 0.4, 3.65, 1.2, 0.9, 0.56, 0.4); p.ink(W.cream); disc(p, X - 0.62, 3.93, 1.4, 0.18, 0.02, 10); p.ink(W.steel, M.iron).rod(X - 0.1, 4.2, 1.2, X + 0.2, 4.7, 1.2, 0.02); shell(p, X + 0.5, 3.66, 1.25, 0.34, W.rose); for (let i = 0; i < 3; i++) bottle(p, X - 0.4 + i * 0.34, 4.6, 1.2, [W.teal, W.leaf, W.sky][i]!, 1.2);
    // Nets with glass floats, slung from rib to rib.
    p.at(0, 0, 9.0, 0, () => { meshwork(p, -10.6, -3.4, 8.9, 1.6, 0, 0.5, ROPE, 1); meshwork(p, 3.6, 10.8, 8.9, 1.6, 0, 0.5, ROPE, 3); for (const [x, y, c, r] of [[-9.1, 7.2, W.teal, 0.36], [-7.6, 6.9, W.leaf, 0.44], [-5.7, 7.2, W.sky, 0.34], [5.2, 7.2, W.sky, 0.36], [6.7, 6.9, W.teal, 0.46], [8.6, 7.2, W.leaf, 0.34], [9.7, 7.6, W.amber, 0.28]] as const) { p.ink(c); ball(p, x, y, 0.1, r, r, 12); p.ink(ROPE, M.iron, { line: 1 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI, b = ((i + 1) / 10) * 2 * PI; p.rod(x + r * 1.02 * cos(a), y + r * 1.02 * sin(a), 0.1, x + r * 1.02 * cos(b), y + r * 1.02 * sin(b), 0.1, 0.02).rod(x + r * 0.4 * cos(a), y + r * 1.02 * sin(a), 0.1 + r * 0.9 * cos(a), x + r * 0.4 * cos(b), y + r * 1.02 * sin(b), 0.1 + r * 0.9 * cos(b), 0.02); } } });
    // Fans that have turned since the vault was built.
    for (const x of [-6.8, 7.6]) { const top = h.roof.under(x), y = 8.35; p.ink(W.iron, M.iron).rod(x, y, 4.8, x, top, 4.8, 0.05); const f = new Press(); f.ink(BLUE).lathe([[0.06, -0.16], [0.26, -0.1], [0.28, 0.1], [0.06, 0.18]], 0, 0, 0, 12, true); for (let i = 0; i < 4; i++) f.at(0, 0, 0, (i / 4) * 2 * PI, () => f.ink(W.white).box(-0.2, 0.2, -0.02, 0.02, 0.26, 2.0, "").ink(CORAL).box(-0.2, 0.2, -0.024, 0.024, 1.7, 1.86, "")); h.movers.push({ p: f, at: [x, y, 4.8], indoors: true, go: (t) => ({ yaw: t * 1.9 }) }); }
    [[-12.2, 0], [-9.3, 1], [-6.6, 0]].forEach(([x, i]) => lifeRing(p, x!, LOFT.y + 0.12, LOFT.z + 0.34, 0.6, i ? CORAL : BLUE, W.white));
    // The beach comes in on every tyre.
    for (const [x, z, a, b] of [[-10.6, 10.9, 2.0, 0.8], [-5.4, 9.6, 0.8, 0.4], [10.9, 10.9, 1.7, 0.7], [7.3, 11.4, 0.7, 0.3]] as const) sandPatch(p, x, z, a, b);
    shell(p, -9.8, 0.05, 11.2, 0.3, W.rose); shell(p, 10.0, 0.05, 11.4, 0.26, W.cream); star5(p, -11.4, 0.09, 11.3, 0.3, CORAL);
    // Somebody was going to the beach, and somebody brought mangoes.
    p.at(-11.7, 0, 9.9, 0.3, () => { const n = 10; p.ink(W.wood); tube(p, [0, 0, 0], [0.5, 4.2, 0], 0.06, 0.05, 7); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, q = (t: number): V3 => [0.32 + 1.35 * cos(t), 3.0 - 0.18 * cos(t), 1.35 * sin(t)]; p.ink(i % 2 ? W.white : CORAL, M.cloth).quad(...q(b), ...q(a), 0.47, 3.95, 0, 0.47, 3.95, 0).quad(...q(a), ...q(b), 0.47, 3.94, 0, 0.47, 3.94, 0); } }); p.ink(W.mustard); ball(p, -10.3, 0.42, 10.4, 0.42, 0.42, 14); p.ink(CORAL, M.paint, { line: 1 }); ball(p, -10.3, 0.42, 10.4, 0.43, 0.13, 14);
    for (const [x, z, y] of [[11.8, 10.4, 0], [11.9, 9.1, 0], [11.85, 9.6, 0.82]] as const) { p.ink(W.pale, M.plank); box(p, x, y, z, 1.5, 0.62, 1.0, "u"); for (let i = 0; i < 8; i++) { p.ink(i % 3 ? s("#f0b02e") : s("#e07a34")); ball(p, x - 0.5 + (i % 4) * 0.34, y + 0.62, z - 0.24 + floor(i / 4) * 0.46, 0.2, 0.17, 8); } } cat(p, 10.5, 0, 11.0, 0.7, W.orange, true);
    p.at(12.94, 0, 0, -PI / 2, () => { for (const e of [-1, 1]) { p.ink(W.pale); tube(p, [5.2 - e * 2.1, 2.7, 0.16 + 0.06 * e], [5.2 + e * 1.7, 5.7, 0.16 + 0.06 * e], 0.07, 0.07, 7); p.ink(e < 0 ? CORAL : BLUE); const a: V3 = [5.2 + e * 1.7, 5.7, 0.16 + 0.06 * e], b: V3 = [5.2 + e * 2.4, 6.25, 0.16 + 0.06 * e]; tube(p, a, b, 0.1, 0.24, 6); } });
    h.people.push({ x: 7.1, y: 0, z: 2.6, yaw: -0.8, pose: 2, who: 111, look: "kameez" }, { x: -2.6, y: 0, z: 2.3, yaw: 2.9, pose: 7, who: 112, look: "youth" }); void skiff; void MIXED;
  },
  outside(h) {
    const { near, far, yard: p, garden: g } = h, z = CUT, r = rnd(27);
    ground(h, {
      top: [s("#c99a68"), M.plank], back: [SAND, M.paint], kerb: s("#f4ead4"),
      beds: [["#c99a5c", LOW - 0.3, 0, 1], ["#e3bd7a", -1.5, 0.12, 0.36], ["#d6a562", -4.2, 0.2, 0.22], ["#b98450", -7.6, 0.24, 0.17], ["#8f6448", -10.2, 0.2, 0.15]],
      stones: [[["#f0dcb0", "#b8894f", "#e8a98a"], -1.4, -7.4]], keep: (x) => x > 0.6,
    });
    // Beach, surf, sea.
    const f = far; f.ink(SAND).slab(-FAR_X, FAR_X, -16, -7, LOW); f.ink(s("#6fc4c8")).slab(-90, 90, -30, -15, LOW + 0.01).ink(SEA).slab(-120, 120, -130, -30, LOW + 0.012); f.ink(s("#fbf4e4"), M.paint, { line: 1 }); for (const [d, k] of [[-15, 0.7], [-18, 0.5], [-22.5, 0.36]] as const) for (let i = 0; i < 44; i++) { const x = -88 + i * 4, a = 0.5 * sin(i * 1.7 + d), b = 0.5 * sin((i + 1) * 1.7 + d); f.quad(x, LOW + 0.03, d + a + k, x + 4, LOW + 0.03, d + b + k, x + 4, LOW + 0.03, d + b - k * 0.6, x, LOW + 0.03, d + a - k * 0.6); }
    f.ink(s("#cfe9e6"), M.tin, { line: 0 }); for (let i = 0; i < 46; i++) { const x = -80 + r() * 160, d = -26 - r() * 60; f.slab(x, x + 1.5 + 4 * r(), d, d + 0.18, LOW + 0.03); }
    f.at(21, LOW - 1.2, -46, PI / 2 + 0.2, () => dhow(f, 0)); f.at(-34, LOW - 1.2, -60, -PI / 2, () => dhow(f, 1)); f.at(-20, LOW - 0.1, -10.8, 1.1, () => skiff(f, 1)); f.at(34, LOW - 0.1, -11, -0.9, () => skiff(f, 3));
    sow(g, "palm", -18.4, LOW, 3, 13); sow(g, "palm", -22.6, LOW, 5.4, 10.5); sow(g, "palm", 17.2, LOW, -3.4, 14.5); sow(g, "palm", 21.4, LOW, 1, 12); sow(g, "palm", -31, LOW, -4, 13.5); sow(g, "palm", 32, LOW, -3, 13); sow(g, "bougain", 15.5, LOW, 6.6, 6.6, 1.15); sow(g, "bougain", -15.6, LOW, 7, 5.6, 1.1);
    for (const [x, n, st] of [[-34, 3, 2], [-48, 8, 3], [43, 5, 2]] as const) far.at(x, LOW, 0, 0, () => house(far, { w: 13, d: 10, storeys: st, look: look("deco", n), seed: n, sides: { front: "street", back: "none", left: "wall", right: "wall" }, detail: x > 0 ? 1 : 2 }, x > 0 ? extras() : h.out));
    camel(near, 16.0, LOW, 12.9, -PI / 2 - 0.62, 1.12); near.at(-18.4, LOW, 11.6, 0, () => tables(near)); near.at(-23, LOW, 11.8, 0.6, () => tables(near)); near.at(-16.0, LOW, 13.4, 0, () => lamppost(near));
    // West of the wreck of an old jetty the sand is dry. Here the turtles dig.
    const nest: Pt = [-8.4, -4.9]; p.ink(s("#8a5f3a"), M.paint, { hollow: 0.2, line: 2 }).flat([[-9.6, -1.5], [-7.4, -1.5], [-6.9, -3.2], [-5.4, -4.4], [-5.5, -6.4], [-7.2, -7.2], [-9.9, -7.1], [-11.4, -6.2], [-11.3, -4.4], [-9.9, -3.2]].reverse() as Pt[], z + 0.03);
    for (let i = 0; i < 40; i++) { const a = i * 2.4, q = 2.35 * Math.sqrt(i / 40), x = nest[0] + q * 1.05 * cos(a), y = -5.9 + q * 0.42 * sin(a); p.ink(i % 9 === 4 ? s("#e6cfa8") : W.white, M.paint, { line: 1 }); ball(p, x, y, z + 0.4 + 0.28 * sin(a), 0.3, 0.3, 10); if (i % 9 === 4) { p.ink(W.iron, M.iron, { line: 0 }).rod(x - 0.2, y + 0.06, z + 0.72, x - 0.05, y + 0.16, z + 0.74, 0.016).rod(x - 0.05, y + 0.16, z + 0.74, x + 0.06, y + 0.02, z + 0.74, 0.016).rod(x + 0.06, y + 0.02, z + 0.74, x + 0.2, y + 0.1, z + 0.72, 0.016); } }
    // The first ones are on their way up.
    for (let i = 0; i < 6; i++) { const b = new Press(), k = 0.62; b.ink(s("#8f9a5e"), M.paint, { line: 1 }).lathe([[0.5, 0], [0.44, 0.16], [0.02, 0.28]].map(([a, c]): Pt => [a! * k, c! * k]), 0, 0, 0, 10, true); b.ink(s("#c3cc8c")); ball(b, 0.6 * k, 0.08 * k, 0, 0.17 * k, 0.14 * k, 7); for (const e of [-1, 1]) for (const c of [0.26, -0.3]) tube(b, [c * k, 0.04 * k, e * 0.4 * k], [(c - 0.16) * k, 0, e * 0.85 * k], 0.1 * k, 0.04 * k, 5); h.movers.push({ p: b, at: [-8.3, -4.9, z + 0.5], go: (t) => { const q = (t * 0.055 + i / 6) % 1; return { x: -0.3 * sin(q * 9 + i) - 0.4 * q, y: 3.3 * q, z: 0.1 * (i % 3), roll: PI / 2 + 0.16 * sin(t * 8 + i), k: q < 0.06 ? max(0.001, q / 0.06) : q > 0.95 ? max(0.001, (1 - q) / 0.05) : 1 }; } }); }
    // East of it the bank drops into the sea, and the house stands on legs.
    const bank = (y: number) => 2.4 + 5.4 * ((-1.6 - y) / 7.4) ** 1.3, water: Pt[] = []; for (let i = 0; i <= 16; i++) { const y = -1.55 - (8.9 * i) / 16; water.push([bank(y), y]); } p.ink(s("#5fc0c4"), M.paint, { line: 2 }).flat([...water, [FAR_X, -10.45], [FAR_X, -1.55]] as Pt[], z + 0.04);
    ([["#48a8b8", -3.6, 0.07], ["#338aa8", -5.6, 0.1], ["#28708f", -7.6, 0.13]] as const).forEach(([c, y0, d]) => { const o: Pt[] = []; for (let i = 0; i <= 10; i++) { const y = y0 - ((10.45 + y0) * i) / 10; o.push([bank(y), y]); } const top: Pt[] = []; for (let i = 0; i <= 40; i++) { const x = FAR_X - ((FAR_X - bank(y0)) * i) / 40; top.push([x, y0 + 0.14 * sin(x * 0.7 + y0)]); } p.ink(s(c), M.paint, { line: 1 }).flat([...o, [FAR_X, -10.45], ...top], z + d); });
    p.ink(s("#fbf4e4"), M.paint, { line: 1 }); for (let i = 0; i < 24; i++) { const x = 2.6 + i * 1.1; p.face(x, x + 0.5 + 0.5 * r(), -1.62, -1.54, z + 0.16); } p.ink(s("#a8e0dc"), M.tin, { line: 0 }); for (let i = 0; i < 24; i++) { const y = -2 - 4 * r(), x = bank(y) + 0.6 + 14 * r(); p.face(x, x + 0.5 + r(), y, y + 0.05, z + 0.16); }
    for (const x of [4.6, 9.4, 14.4]) { p.ink(s("#8a6a4a"), M.plank).lathe([[0.36, -9.4], [0.33, -0.78]], x, 0, z + 0.44, 11, true).ink(W.white, M.paint, { line: 0 }); for (let i = 0; i < 8; i++) ball(p, x + 0.35 * sin(-1.1 + i * 0.32), -2.2 - 0.2 * ((i * 5) % 4), z + 0.44 + 0.35 * cos(-1.1 + i * 0.32), 0.05, 0.05, 5); }
    p.ink(s("#d6a562"), M.paint, { line: 2 }).flat([[7.2, -8.6], [9.6, -8.35], [12.6, -8.7], [FAR_X, -8.5], [FAR_X, -12], [6.4, -12], [6.6, -9.2]].reverse() as Pt[], z + 0.3); for (const [x, y, k, c, n] of [[8.6, -8.6, 1.5, "#e8694a", 3], [11.6, -8.8, 1.9, "#d8487a", 7], [13.4, -8.8, 1.2, "#f0a83a", 11], [15.6, -8.8, 1.7, "#e8694a", 17], [10.2, -8.7, 0.9, "#a05ab8", 5]] as const) coral(p, x, y, z + 0.7, k, s(c), n);
    // The mother, back for the first time in thirty years.
    const k = 1.35, at: V3 = [9.6, -5.0, z + 2.0], path = (t: number) => { const a = t * 0.2 + 0.5, c = max(-1, Math.min(1, cos(a) * 5)); return { x: 2.7 * sin(a), y: 0.5 * sin(t * 0.33), yaw: -(1 - c) * PI * 0.5 }; };
    h.movers.push({ p: turtle(k), at, go: (t) => ({ ...path(t), roll: 0.08 * sin(t * 0.9) }) });
    for (const e of [-1, 1]) for (const back of [false, true]) h.movers.push({ p: flipper(k, back, e), at, go: (t) => { const q = path(t), dx = (back ? -0.82 : 0.62) * k, dz = e * 0.78 * k, c = cos(q.yaw), n = sin(q.yaw), beat = sin(t * 1.5 + (back ? 1.4 : 0)); return { x: q.x + dx * c + dz * n, y: q.y + 0.02, z: -dx * n + dz * c, yaw: q.yaw, pitch: -e * (0.62 + 0.5 * beat), roll: (back ? -0.7 : -0.3) + 0.3 * beat }; } });
    ([["#f0b02e", "#2f62a8", 0.42, -3.3, 3.4, 0.31, 0], ["#e8694a", "#fbf4e4", 0.36, -7.3, 3.0, 0.26, 2], ["#f0b02e", "#2f62a8", 0.38, -3.7, 3.2, 0.31, 0.16], ["#d8487a", "#f0b02e", 0.3, -7.8, 2.4, 0.36, 4]] as const).forEach(([a, b, q, y, w, v, o], i) => swim(h, fish(s(a), s(b), q, 0.4), [11.2, y, z + 1.4 + 0.1 * i], w, v, o, 0.12));
    h.notes.push({ title: "Nest", note: "104 eggs, all awake", x: -8.4, y: -8.0, z: z + 0.6 }, { title: "Green turtle", note: "born on this beach", x: 3.6, y: -2.45, z: z + 2.4 });
    stroll(h, [[-17.3, 12.4, -1.0, 2, 115], [-19.6, 12.6, 1.3, 2, 116], [14.7, 13.4, 1.2, 7, 117], [-22.0, 10.6, 0.3, 3, 118]]); void blob;
  },
  distance(s, h) {
    const line: P2[] = Array.from({ length: 60 }, (_, i): P2 => [-1.25 + (2.5 * i) / 59, h - 0.004]); s.strip(line, () => -0.4, 420, "#3f93ae");
    billow(s, -0.27, h + 0.09, 0.3, 0.12, 430, "#fff8ea", "#dfe6e4", 3); billow(s, 0.2, h + 0.06, 0.34, 0.1, 430, "#fff8ea", "#dfe6e4", 7); billow(s, 0.02, h + 0.19, 0.18, 0.05, 430, "#fff8ea", "#e6ebe6", 13);
    ([[0.3, 0.27, 0.0125, 0.3, "#d8432f", "#ffe3ae"], [-0.04, 0.262, 0.009, -0.4, "#e8a53a", "#2f7f86"], [0.24, 0.2, 0.007, 0.5, "#2f8f8a", "#ffe3ae"]] as const).forEach(([u, v, k, lean, a, b]) => kite(s, u, h + v, k, lean, a, b)); flock(s, 0.1, h + 0.215, 6, 0.0065, "#4a5a68", 5); void abs;
  },
};
/** A cone of a shell with a few turns on it. */
function shell(p: Press, x: number, y: number, z: number, k: number, paint: string) { p.ink(paint); tube(p, [x - 0.5 * k, y + 0.3 * k, z], [x + 0.2 * k, y + 0.36 * k, z], 0.05 * k, 0.36 * k, 9, false); tube(p, [x + 0.2 * k, y + 0.36 * k, z], [x + 0.62 * k, y + 0.2 * k, z + 0.1 * k], 0.36 * k, 0.1 * k, 9); p.ink(W.cream, M.iron, { line: 0 }); for (let i = 0; i < 3; i++) { const t = 0.25 + i * 0.25, X = x + (-0.5 + 0.7 * t) * k, r = (0.05 + 0.31 * t) * k; for (let j = 0; j < 6; j++) { const a = 0.2 + j * 0.46, b = a + 0.46; p.rod(X, y + 0.33 * k + r * 1.03 * cos(a), z + r * 1.03 * sin(a), X, y + 0.33 * k + r * 1.03 * cos(b), z + r * 1.03 * sin(b), 0.02 * k); } } }
function star5(p: Press, x: number, y: number, z: number, r: number, paint: string) { p.ink(paint); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; tube(p, [x, y, z], [x + r * cos(a), y - 0.03, z + r * sin(a)], 0.09, 0.03, 6); } }
/** Sand blown into a low heap. */
function sandPatch(p: Press, x: number, z: number, a: number, b: number) { const n = 18, ring = (k: number, y: number): V3[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI, q = k * (1 + 0.16 * sin(t * 3 + x)); return [x + a * q * cos(t), y, z + b * q * sin(t)]; }), o = ring(1, 0.008), m = ring(0.6, 0.06); p.ink(SAND, M.paint, { line: 1 }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.quad(...o[j]!, ...o[i]!, ...m[i]!, ...m[j]!).quad(...m[j]!, ...m[i]!, x, 0.085, z, x, 0.085, z); } }
