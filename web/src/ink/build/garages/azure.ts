import { seen } from "../../palette";
import { sow } from "../../nature/garden";
import { ridge } from "../backdrop";
import { rnd } from "../facade";
import { W, ball, box, cable, cut, disc, rug, sofa, teapot, tube, type V3 } from "../fittings";
import { house } from "../house";
import { look, extras } from "../facade";
import { M, Press, type Pt } from "../press";
import { bench, dryWall, lamppost } from "../props";
import { LOFT, under } from "../workshop";
import { CUT, FAR_X, LOW, billow, blob, flock, ground, roots, snowy, steaming, stroll, type Place } from "./common";

/** Azure Lodge: timber and stone below the pass, an hour after sunrise. */
const s = seen, { sin, cos, PI, floor, abs, max } = Math;
const STONE = s("#9a8b7f"), PALE = s("#b8a899"), SNOW = s("#f4ece2"), HORN = s("#c9a878");

/** Horns that turn like a corkscrew, on a wooden shield. */
function markhor(p: Press, x: number, y: number, z: number, k: number) {
  p.ink(W.dark); cut(p, ([[-0.34, 0.1], [-0.24, -0.5], [0, -0.7], [0.24, -0.5], [0.34, 0.1], [0, 0.26]] as Pt[]).map(([a, b]): Pt => [x + a * k, y + b * k]), z, z + 0.08);
  for (const e of [-1, 1]) { const at = (t: number, o: number): V3 => { const a = t * 9 + (o ? PI : 0), r = 0.13 * k * (1 - t * 0.75); return [x + e * (0.12 + 0.95 * t ** 0.9) * k + e * r * cos(a), y + (0.05 + 1.9 * t) * k, z + 0.18 + r * sin(a)]; }; for (const o of [0, 1]) for (let i = 0; i < 26; i++) { p.ink(o ? HORN : s("#a07c50")); tube(p, at(i / 26, o), at((i + 1) / 26, o), 0.105 * k * (1 - i / 30), 0.105 * k * (1 - (i + 1) / 30), 6, false); } }
}
/** Stones of every size in a wall, drawn one by one. */
function rubble(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, seed: number, size = 0.62) {
  const r = rnd(seed), paints = [STONE, PALE, s("#8a7a72"), s("#a89584"), s("#7f7470")];
  p.ink(s("#5f544e"), M.paint, { line: 1 }).face(x0, x1, y0, y1, z);
  for (let y = y0 + 0.05; y < y1 - 0.12; ) { const h = Math.min(y1 - y - 0.04, size * (0.5 + 0.45 * r())); for (let x = x0 + 0.05; x < x1 - 0.12; ) { const w = Math.min(x1 - x - 0.04, size * (0.75 + 1.1 * r())), c = 0.09, j = () => (r() - 0.5) * 0.06; p.ink(paints[floor(r() * 5)]!, M.paint, { line: 1 }).plate([[x + c, y + j()], [x + w - c, y + j()], [x + w + j() * 0.5, y + c], [x + w + j() * 0.5, y + h - c], [x + w - c, y + h + j() * 0.5], [x + c, y + h + j() * 0.5], [x, y + h - c], [x, y + c]], z, z + 0.07 + 0.07 * r()); x += w + 0.055; } y += h + 0.055; }
}
/** A brown bear, asleep on its side with its nose in its paws. About 5 k wide. */
function bear(k: number, coat: string, dark: string, pale: string) {
  const p = new Press(), e = (x: number, y: number, z: number, r: number, h: number, c = coat, n = 16) => { p.ink(c, M.paint, { line: 2 }); ball(p, x * k, y * k, z * k, r * k, h * k, n); };
  e(-0.7, 0.98, 0, 1.55, 1.0); e(0.62, 0.88, 0.1, 1.25, 0.86); e(-1.75, 0.6, 0.2, 0.86, 0.6); p.ink(coat, M.paint, { line: 1 }); tube(p, [-1.9 * k, 0.42 * k, 0.5 * k], [-1.0 * k, 0.18 * k, 0.95 * k], 0.36 * k, 0.26 * k, 9); e(-0.86, 0.18, 0.98, 0.3, 0.19, dark, 9);
  e(1.86, 0.62, 0.4, 0.68, 0.56); e(2.42, 0.42, 0.66, 0.36, 0.28, pale, 12); p.ink(W.iron); ball(p, 2.72 * k, 0.5 * k, 0.78 * k, 0.11 * k, 0.08 * k, 8);
  for (const [x, z] of [[1.56, 0.62], [1.8, 0.02]] as const) { e(x, 1.12, z, 0.23, 0.22, coat, 9); e(x + 0.04, 1.12, z + 0.09, 0.13, 0.13, pale, 7); }
  p.ink(W.iron, M.iron, { line: 1 }); cable(p, [[2.0 * k, 0.7 * k, 1.0 * k], [2.1 * k, 0.64 * k, 1.03 * k], [2.22 * k, 0.68 * k, 1.0 * k]], 0.026 * k); cable(p, [[2.5 * k, 0.32 * k, 0.99 * k], [2.62 * k, 0.3 * k, 0.98 * k], [2.7 * k, 0.34 * k, 0.94 * k]], 0.018 * k);
  p.ink(coat, M.paint, { line: 1 }); tube(p, [0.9 * k, 0.5 * k, 0.86 * k], [1.7 * k, 0.16 * k, 1.12 * k], 0.32 * k, 0.24 * k, 9); e(1.92, 0.15, 1.14, 0.3, 0.17, dark, 10); p.ink(W.cream, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) p.rod((2.1 + 0.04 * i) * k, 0.1 * k, (1.0 + i * 0.09) * k, (2.26 + 0.04 * i) * k, 0.04 * k, (1.02 + i * 0.09) * k, 0.024 * k);
  // Strokes of fur along the back.
  p.ink(dark, M.iron, { line: 0 }); for (let i = 0; i < 15; i++) { const x = -1.9 + i * 0.24, y = 1.72 - 0.22 * abs(x + 0.4) ** 1.5; p.rod(x * k, y * k, 0.6 * k, (x - 0.14) * k, (y - 0.2) * k, 0.78 * k, 0.018 * k); }
  return p;
}
/** Quartz grown out of one point. */
function crystals(p: Press, x: number, y: number, z: number, k: number, from: number, to: number, paints: string[], n: number) {
  for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / (n - 1), l = k * (0.7 + 0.6 * abs(sin(i * 2.3))), r = 0.14 * k * (0.8 + 0.4 * sin(i * 1.3)), b: V3 = [x + 0.5 * l * cos(a) * 1.4, y + 0.5 * l * sin(a) * 1.4, z + 0.12 * (i % 3)], c: V3 = [x + l * cos(a), y + l * sin(a), z + 0.12 * (i % 3) + 0.05]; p.ink(paints[i % paints.length]!, M.paint, { line: 1, glow: 0.3 }); tube(p, [x, y, z], b, r * 0.7, r, 6, false); tube(p, b, c, r, 0.01, 6, false); }
}

export const azure: Place = {
  inside(h) {
    const { p, w, roof } = h, FX = 10.5;
    // The map of the pass is painted straight onto the gable.
    const tri = under(roof, -7.2, 9.4, 7.35), clip = (o: Pt[]): Pt[] => o.map(([x, y]) => [x, Math.min(y, roof.under(x) - 0.18)]); w.ink(s("#8fb8c4"), M.plank, { line: 1 }); { let a = 0; tri.forEach(([x, y], i) => { const [u, v] = tri[(i + 1) % tri.length]!; a += x * v - u * y; }); w.flat(a < 0 ? [...tri].reverse() : tri, 0.03); }
    const peaks = (l: Pt[], c: string, z: number) => { w.ink(s(c), M.plank, { line: 1 }).flat(clip([[l[0]![0], 7.35], [l[l.length - 1]![0], 7.35], ...[...l].reverse()]), z); };
    w.ink(s("#f0c878"), M.plank, { line: 1 }); disc(w, 3.7, 9.9, 0.035, 0.85, 0.01, 22);
    peaks([[-6.6, 8.2], [-4.9, 9.5], [-3.6, 8.9], [-1.1, 12.4], [0.6, 10.6], [1.7, 11.5], [4.2, 9.1], [5.4, 9.7], [7.6, 8.1]], "#4f7f94", 0.05); w.ink(SNOW, M.plank, { line: 1 }).flat([[-1.1, 12.4], [-1.95, 11.2], [-1.45, 11.32], [-1.2, 10.9], [-0.8, 11.3], [-0.3, 10.95], [-0.02, 11.25]].map(([a, b]): Pt => [a!, b! - 0.02]), 0.056).flat([[1.7, 11.5], [1.15, 11.02], [1.5, 10.95], [1.8, 10.6], [2.05, 10.95], [2.45, 10.77]], 0.056).flat([[-4.9, 9.5], [-5.5, 9.0], [-5.0, 9.04], [-4.7, 8.8], [-4.32, 9.22]], 0.056);
    peaks([[-7.2, 7.9], [-5.8, 8.5], [-3.0, 7.9], [0.4, 9.0], [3.0, 8.0], [6.2, 8.8], [9.4, 7.6]], "#2f6f66", 0.062);
    p.ink(W.cream, M.iron, { line: 1 }); cable(p, [[-6.4, 7.6, 0.1], [-4.6, 7.95, 0.1], [-5.4, 8.2, 0.1], [-2.9, 7.75, 0.1], [-0.6, 8.05, 0.1], [-1.6, 8.35, 0.1], [0.7, 8.5, 0.1], [1.9, 8.1, 0.1], [4.1, 8.0, 0.1], [3.5, 8.25, 0.1], [6.0, 8.4, 0.1], [7.8, 7.8, 0.1]], 0.055); p.ink(W.crimson); for (const [x, y] of [[-4.6, 7.95], [0.7, 8.5], [6.0, 8.4]] as const) { ball(p, x, y + 0.24, 0.16, 0.13, 0.13, 8); p.rod(x, y, 0.12, x, y + 0.2, 0.14, 0.02); }
    // The hearth. A fire has burned in it since October.
    rubble(p, FX - 2.1, FX + 2.1, 1.2, 4.9, 0.72, 5); rubble(p, FX - 2.3, FX + 2.3, 0, 1.08, 1.6, 6); rubble(p, FX - 1.45, FX + 1.45, 5.2, 9.1, 0.5, 8, 0.7); p.ink(STONE, M.block).box(FX - 2.1, FX + 2.1, 1.2, 4.9, 0, 0.72, "bf").box(FX - 2.3, FX + 2.3, 0, 1.08, 0, 1.6, "bf").box(FX - 1.45, FX + 1.45, 5.2, 9.1, 0, 0.5, "bf").ink(PALE).box(FX - 2.4, FX + 2.4, 1.08, 1.22, 0, 1.72, "b").ink(W.wood).box(FX - 2.4, FX + 2.4, 4.9, 5.2, 0, 1.24, "");
    p.ink(W.iron, M.paint, { hollow: 0.7, line: 2 }).plate([[FX - 1.3, 1.22], [FX + 1.3, 1.22], [FX + 1.3, 3.3], [FX + 1.0, 3.9], [FX, 4.18], [FX - 1.0, 3.9], [FX - 1.3, 3.3]], 0.86, 0.9);
    p.ink(W.dark); for (const [a, b] of [[-0.8, 1.44], [0.75, 1.38], [0.1, 1.64]] as const) tube(p, [FX + a - 0.62, b, 1.0], [FX + a + 0.5, b + 0.12, 1.1], 0.16, 0.15, 8);
    [["#ff7a2e", 1.0, 2.3, 0], ["#ffb03a", 0.7, 1.75, 1], ["#ffe08a", 0.4, 1.1, 2]].forEach(([c, a, b, i]) => { const f = new Press(), W0 = a as number, H = b as number; f.ink(s(c as string), M.lamp, { phase: 8, line: 1 }).flat([[-W0, 0], [W0, 0], [W0 * 0.94, H * 0.36], [W0 * 0.6, H * 0.3], [W0 * 0.5, H * 0.74], [W0 * 0.2, H * 0.52], [-W0 * 0.06, H], [-W0 * 0.34, H * 0.5], [-W0 * 0.6, H * 0.66], [-W0 * 0.82, H * 0.3]], 0); h.movers.push({ p: f, at: [FX, 1.5, 0.95 + 0.05 * (i as number)], indoors: true, go: (t) => ({ k: 0.94 + 0.08 * sin(t * 7 + (i as number) * 2) + 0.04 * sin(t * 13), roll: 0.05 * sin(t * 5 + (i as number)) }) }); });
    markhor(p, FX, 5.86, 0.62, 0.62); p.ink(W.brass, M.iron).rod(FX - 1.9, 5.2, 0.8, FX - 1.9, 5.78, 0.8, 0.05); teapot(p, FX - 1.5, 5.2, 0.75, 0.3, W.teal, 1.2); for (let i = 0; i < 4; i++) { p.ink([W.crimson, W.mustard, W.cream, W.teal][i]!); box(p, FX + 0.95 + i * 0.32, 5.2, 0.7, 0.24, 0.5 + 0.1 * (i % 2), 0.4); }
    // Wood for a week, a sofa nobody leaves, and the dog.
    p.ink(W.wood); for (let j = 0; j < 4; j++) for (let i = 0; i < 8 - (j % 2); i++) { const x = 4.55 + i * 0.4 + (j % 2) * 0.2, y = 0.22 + j * 0.36; p.ink(i % 3 ? W.wood : s("#7a4a2c")); tube(p, [x, y, 0.2], [x, y, 1.1], 0.2, 0.2, 8, false); p.ink(W.pale, M.paint, { line: 1 }); disc(p, x, y, 1.1, 0.19, 0.02, 9); p.ink(W.wood, M.iron, { line: 0 }); disc(p, x, y, 1.122, 0.07, 0.004, 7); }
    rug(p, -11.1, 10.1, 1.8, 1.4, W.crimson); p.at(-11.3, 0, 10.1, 0.45, () => { const coat = s("#c07f3c"), tan = s("#f2dfba"); p.ink(coat); ball(p, -0.2, 0.42, 0, 0.8, 0.38, 13); ball(p, 0.5, 0.42, 0.06, 0.46, 0.34, 11); ball(p, 0.98, 0.42, 0.32, 0.31, 0.27, 11); p.ink(tan); ball(p, 1.24, 0.33, 0.44, 0.17, 0.13, 9); for (const [x, z] of [[0.7, 0.62], [0.96, 0.72]] as const) tube(p, [x - 0.4, 0.13, z - 0.06], [x + 0.32, 0.11, z], 0.12, 0.1, 8); p.ink(W.iron); ball(p, 1.39, 0.37, 0.5, 0.05, 0.045, 6); p.ink(coat); for (const e of [0.12, 0.5]) p.plate([[0.8, 0.62], [0.98, 0.64], [0.82, 0.32]], e, e + 0.07, true); tube(p, [-0.9, 0.4, 0], [-1.4, 0.18, 0.42], 0.2, 0.07, 8); });
    // Skis, ropes and an axe by the door.
    for (const [x, c] of [[-12.55, W.crimson], [-12.2, W.mustard]] as const) { p.ink(c); p.plate([[x - 0.13, 0], [x + 0.13, 0], [x + 0.13, 4.0], [x, 4.4], [x - 0.13, 4.0]], 0.62, 0.68, true); } p.at(12.93, 0, 0, -PI / 2, () => { for (const [x, c] of [[3.2, W.crimson], [4.5, W.mustard], [5.8, W.teal]] as const) { p.ink(W.dark); box(p, x, 5.5, 0.12, 0.12, 0.12, 0.24); p.ink(c, M.iron); for (let k = 0; k < 4; k++) { const n = 12; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, q = (t: number): V3 => [x + (0.36 + k * 0.045) * cos(t), 4.75 + (0.8 + k * 0.04) * sin(t), 0.1 + k * 0.05]; p.rod(...q(a), ...q(b), 0.04); } } } p.ink(W.wood); tube(p, [7.6, 2.6, 0.12], [7.6, 5.4, 0.12], 0.07, 0.07, 7); p.ink(W.steel); cut(p, [[6.9, 5.2], [7.6, 5.34], [8.3, 5.1], [8.2, 5.36], [7.6, 5.56], [6.94, 5.36]], 0.08, 0.18); });
    // Carved stars on the posts of the drawing office, and a sheepskin over the rail.
    p.ink(SNOW, M.cloth).plate([[-11.9, 3.9], [-11.4, 3.6], [-10.7, 3.7], [-10.2, 3.95], [-10.3, 5.2], [-10.1, 6.12], [-12.0, 6.12], [-11.8, 5.2]], LOFT.z + 0.16, LOFT.z + 0.24).ink(W.crimson, M.cloth, { phase: 1 }).box(-9.3, -7.2, 4.0, 6.14, LOFT.z + 0.15, LOFT.z + 0.22, "b");
    h.people.push({ x: 7.7, y: 0, z: 2.6, yaw: 0.7, pose: 5, who: 101, look: "elder" }, { x: -2.6, y: 0, z: 2.3, yaw: 2.8, pose: 7, who: 102, look: "sadri" }); void sofa;
  },
  outside(h) {
    const { near, far, yard: p, garden: g } = h, z = CUT, r = rnd(15);
    ground(h, {
      top: [s("#a9977f"), M.paving], back: [s("#7f8a4a"), M.lawn], kerb: PALE,
      beds: [["#5a4032", LOW - 0.3, 0, 1], ["#7a6a60", -1.5, 0.24, 0.42], ["#8f7f74", -3.1, 0.34, 0.26], ["#6a6470", -5.6, 0.4, 0.2], ["#4f5266", -8.4, 0.4, 0.16]],
      stones: [[["#a8988a", "#6a5f5c", "#c0b0a0"], -1.5, -9]], keep: (x, y) => (x > -13 && x < -4 && y < -2) || (x > 2 && x < 16 && y < -2.4),
    });
    // Snow that has not noticed it is spring.
    for (const [x, d, a] of [[-19, 12.6, 1.9], [-27, 10, 2.4], [16.2, 13.6, 1.3], [22, 11, 2.2], [-15.3, 9.6, 1.2], [31, 13, 2]] as const) near.ink(SNOW, M.paint, { line: 1 }).lathe([[a, 0], [a * 0.86, 0.12], [a * 0.5, 0.2], [0.02, 0.24]], x, LOW, d, 13, true, x);
    for (const e of [-1, 1]) { p.ink(SNOW, M.paint, { line: 1 }); const o: Pt[] = []; for (let i = 0; i <= 14; i++) { const x = e * (15.6 - i * 0.62); o.push([x, 6.24 + (15.5 - abs(x)) * 0.577 + 0.02]); } const top = o.map(([x, y], i): Pt => [x, y + 0.24 + 0.13 * sin(i * 1.9)]); near.ink(SNOW, M.paint, { line: 1 }); for (let i = 1; i < o.length; i++) { const a = o[i - 1]!, b = o[i]!, c = top[i]!, d = top[i - 1]!; near.quad(...(e < 0 ? [a[0], a[1], 11.9, b[0], b[1], 11.9, c[0], c[1], 11.9, d[0], d[1], 11.9] : [b[0], b[1], 11.9, a[0], a[1], 11.9, d[0], d[1], 11.9, c[0], c[1], 11.9]) as [number, number, number, number, number, number, number, number, number, number, number, number]).quad(...(e < 0 ? [d[0], d[1], 11.9, c[0], c[1], 11.9, c[0], c[1], 0, d[0], d[1], 0] : [c[0], c[1], 11.9, d[0], d[1], 11.9, d[0], d[1], 0, c[0], c[1], 0]) as [number, number, number, number, number, number, number, number, number, number, number, number]); } }
    // The outside chimney, and its smoke.
    near.at(14.7, 0, 6.6, 0, () => { rubble(near, -1.05, 1.05, LOW, 10.4, 1.0, 31, 0.66); near.ink(STONE, M.block).box(-1.05, 1.05, LOW, 10.4, -1.0, 1.0, "f").ink(PALE).box(-1.25, 1.25, 10.4, 10.72, -1.2, 1.24, "").ink(W.clay).lathe([[0.34, 0], [0.42, 0.7], [0.36, 0.74]], -0.4, 10.72, 0, 10, true).lathe([[0.3, 0], [0.38, 0.6], [0.32, 0.64]], 0.5, 10.72, 0, 10, true); }); steaming(h, 14.4, 11.6, 6.6, 0.5, 4.2, "#e6d8cf", false, 6);
    // Deodars close by, chir on the slope, a thread of water between them.
    sow(g, "deodar", -20, LOW, 3.5, 16, 1.05); sow(g, "deodar", -26.8, LOW, -2, 19); sow(g, "deodar", 19.6, LOW, -1, 17.5, 1); sow(g, "chir", -16.6, LOW, -7, 17); sow(g, "chir", 26.5, LOW, 3, 15); sow(g, "deodar", 33, LOW, -5, 20);
    for (let i = 0; i < 34; i++) { const x = -52 + i * 3.2 + 2 * sin(i * 5), d = -17 - 9 * r(); sow(g, i % 3 ? "deodar" : "chir", x, LOW + 0.8, d, 13 + 7 * r(), 0.95); } for (let i = 0; i < 20; i++) { const x = -42 + i * 4.3; if (abs(x) < 15.5) continue; sow(g, i % 2 ? "grass" : "flower", x, LOW, 10.6 - (i % 3), 0.9 + 0.4 * (i % 2)); }
    near.at(-18.6, LOW, 12.7, 0, () => dryWall(near)); near.at(-22.9, LOW, 12.7, 0, () => dryWall(near)); near.at(-27.2, LOW, 12.7, 0, () => dryWall(near)); near.at(18.2, LOW, 11.6, 0, () => bench(near)); near.at(-16.6, LOW, 13.4, 0, () => lamppost(near));
    for (const [x, d, n] of [[-36, -9, 3], [40, -10, 5]] as const) far.at(x, LOW, d, 0, () => house(far, { w: 12, d: 10, storeys: 2, look: look("brick", n), seed: n, sides: { front: "lane", back: "none", left: "wall", right: "wall" }, detail: 1 }, extras()));
    // Rock, split by frost. In one crack, crystals.
    p.ink(s("#3a3444"), M.paint, { hollow: 0.25, line: 2 }).flat(blob(-8.6, -5.2, 7.0, 4.3, 17), z + 0.03); const lilac = [s("#b9a4d8"), s("#8f7fc4"), s("#d8c8ec"), s("#7fb0c8")]; for (const [x, y, a, b, k, n] of [[-8.6, -7.0, 0.5, 2.7, 2.1, 9], [-11.4, -5.6, -0.7, 0.9, 1.4, 6], [-5.7, -5.4, 2.2, 3.9, 1.5, 6], [-8.2, -3.3, -2.5, -0.7, 1.2, 6]] as const) crystals(p, x, y, z + 0.1, k, a, b, lilac, n); p.shine(-8.6, -5.2, z + 1, 5, 0.8, 5);
    // A stream nobody has ever seen, falling from ledge to ledge.
    const water = s("#5fb4c4"), foam = s("#e6f2ee"); p.ink(s("#2f4a5c"), M.paint, { hollow: 0.2, line: 2 }).flat([[-3.4, LOW - 0.34], [-2.3, LOW - 0.34], [-2.0, -2.4], [-0.6, -3.3], [-0.5, -5.2], [1.3, -6.2], [1.5, -9.5], [-1.2, -9.5], [-1.5, -6.6], [-2.6, -5.4], [-2.7, -3.6], [-3.6, -2.4]].reverse() as Pt[], z + 0.03);
    for (const [x0, y0, x1, y1] of [[-2.9, LOW - 0.4, -2.8, -2.7], [-1.6, -3.4, -1.5, -5.7], [0.2, -6.4, 0.2, -9.4]] as const) { p.ink(water, M.paint, { line: 1 }).quad(x1 - 0.42, y1, z + 0.12, x1 + 0.42, y1, z + 0.12, x0 + 0.34, y0, z + 0.12, x0 - 0.34, y0, z + 0.12).ink(foam, M.paint, { line: 0 }); for (const e of [-0.2, 0.05, 0.24]) p.quad(x1 + e - 0.03, y1, z + 0.13, x1 + e + 0.03, y1, z + 0.13, x0 + e * 0.8 + 0.03, y0, z + 0.13, x0 + e * 0.8 - 0.03, y0, z + 0.13); p.ink(foam); for (let i = 0; i < 5; i++) ball(p, x1 - 0.5 + i * 0.25, y1 + 0.02 * (i % 2), z + 0.2, 0.2, 0.13, 7); } p.ink(water, M.paint, { line: 1 }).box(-2.9, -1.2, -3.1, -2.76, z + 0.05, z + 0.3, "").box(-1.6, 0.6, -6.05, -5.75, z + 0.05, z + 0.3, "");
    // Under the warm side of the house, somebody big.
    p.ink(s("#3a2c30"), M.paint, { hollow: 0.35, line: 2 }).flat(blob(8.9, -5.5, 11.4, 5.4, 26), z + 0.03); p.ink(s("#8a6a4a")).flat([[3.6, -6.6], [14.2, -6.6], [13.6, -7.4], [11.4, -8.0], [6.6, -8.1], [4.4, -7.5]].reverse() as Pt[], z + 0.06).ink(s("#c9a05a"), M.paint, { line: 1 }); for (let i = 0; i < 46; i++) { const x = 4.4 + 9.2 * r(), a = -0.7 + 1.4 * r(); p.rod(x, -6.75 + 0.2 * r(), z + 0.4 + 0.5 * r(), x + 0.62 * cos(a), -6.7 + 0.42 * sin(a), z + 0.5 + 0.5 * r(), 0.035); }
    h.movers.push({ p: bear(1.42, s("#8a5a34"), s("#5a3a24"), s("#c99a64")), at: [8.4, -6.75, z + 0.9], go: (t) => ({ k: 1 + 0.02 * sin(t * 1.1), y: 0 }) });
    for (let i = 0; i < 3; i++) { const q = new Press(), u = 0.24 + i * 0.1; q.ink(W.cream, M.paint, { line: 1 }).flat([[-u, u * 0.8], [-u, u * 1.1], [u, u * 1.1], [u, u * 0.8], [-u * 0.35, -u * 0.8], [u, -u * 0.8], [u, -u * 1.1], [-u, -u * 1.1], [-u, -u * 0.8], [u * 0.35, u * 0.8]].reverse() as Pt[], 0); h.movers.push({ p: q, at: [12.6, -5.7, z + 1.9], go: (t) => { const f = (t * 0.2 + i / 3) % 1; return { x: 0.9 * f + 0.14 * sin(f * 9), y: 2.0 * f, k: max(0.001, sin(PI * f) * 1.1), roll: 0.2 * sin(f * 7) }; } }); }
    roots(p, -13.4, LOW - 0.3, z + 0.1, 7, 3.0, s("#7a5238"), 21, 0.24); roots(p, 14.4, LOW - 0.3, z + 0.1, 5, 2.6, s("#7a5238"), 5, 0.2);
    h.notes.push({ title: "Brown bear", note: "do not honk", x: 8.6, y: -2.35, z: z + 0.5 }, { title: "Amethyst", note: "nobody has told the owner", x: -8.6, y: -8.15, z: z + 0.6 });
    stroll(h, [[-15.4, 11.0, 0.7, 5, 105], [17.0, 12.2, -1.9, 0, 106]]); void FAR_X;
  },
  distance(s, h) {
    const a = ridge(s, { seed: 71, at: h + 0.172, tall: 0.078, wide: 0.27, far: 415, lit: "#9aa4bf", dark: "#7f8bae", moon: -1 }); snowy(s, a, h + 0.168, 415, "#ffeadb", "#c2c4d8");
    const b = ridge(s, { seed: 29, at: h + 0.13, tall: 0.07, wide: 0.2, far: 360, lit: "#7f94a8", dark: "#667f98", moon: -1 }); snowy(s, b, h + 0.166, 360, "#fff0e2", "#b9c2d6");
    ridge(s, { seed: 43, at: h + 0.06, tall: 0.034, wide: 0.15, far: 300, lit: "#5f8a80", dark: "#4a746f", moon: -1, pines: 0.006 });
    billow(s, 0.3, h + 0.16, 0.26, 0.03, 330, "#fff4e8", "#f4cdb4", 5); billow(s, -0.22, h + 0.14, 0.3, 0.026, 330, "#fff4e8", "#f4cdb4", 12); flock(s, 0.12, h + 0.27, 3, 0.011, "#3a3444", 9);
  },
};
