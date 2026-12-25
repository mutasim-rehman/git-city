import { seen } from "../../palette";
import { ridge, type P2 } from "../backdrop";
import { rnd } from "../facade";
import { MIXED, W, ball, box, cable, cat, cut, disc, hoop, tube, type V3 } from "../fittings";
import { dhow, fisher, net, skiff } from "../boats";
import { M, Press, type Pt } from "../press";
import { barrel, bollard, crate, lamppost } from "../props";
import { ladder } from "../rooms";
import { LOFT } from "../workshop";
import { CUT, FAR_X, LOW, billow, fish, flock, ground, steaming, stroll, swim, type Place } from "./common";

/** Dock Nine: a boat shed on the freight quay, as the sun goes down. */
const s = seen, { sin, cos, PI, floor, abs } = Math;
const RUST = s("#a8492f"), TAR = s("#2b3038"), ROPE = s("#d9b98a"), SAFE = s("#e0562f");

/** An anchor, standing on its crown. h is its height. */
export function anchor(p: Press, x: number, y: number, z: number, h: number, paint: string, lean = 0) {
  const at = (u: number, v: number): V3 => [x + (u * cos(lean) - v * sin(lean)) * h, y + (u * sin(lean) + v * cos(lean)) * h, z];
  p.ink(paint); tube(p, at(0, 0.06), at(0, 0.9), 0.06 * h, 0.045 * h, 8); tube(p, at(-0.24, 0.78), at(0.24, 0.78), 0.035 * h, 0.035 * h, 8); for (const e of [-1, 1]) ball(p, ...at(e * 0.25, 0.78), 0.055 * h, 0.055 * h, 8);
  for (const e of [-1, 1]) { let last = at(0, 0.05); for (let i = 1; i <= 6; i++) { const t = i / 6, q = at(e * 0.42 * sin(t * 1.35), 0.05 + 0.36 * (1 - cos(t * 1.35))); tube(p, last, q, 0.062 * h * (1 - t * 0.35), 0.06 * h * (1 - t * 0.4), 8, false); last = q; } const o = [at(e * 0.4, 0.5), at(e * 0.5, 0.24), at(e * 0.32, 0.28)].map(([a, b]): Pt => [a, b]); cut(p, o, z - 0.05 * h, z + 0.05 * h); }
  p.ink(paint, M.iron); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI, c = at(0, 0.98), r = 0.09 * h; p.rod(c[0] + r * cos(a), c[1] + r * sin(a), z, c[0] + r * cos(b), c[1] + r * sin(b), z, 0.022 * h); }
}
/** Chain, link by link. */
export function chain(p: Press, a: V3, b: V3, sag: number, k: number, paint: string) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(l / (k * 1.7)));
  p.ink(paint, M.iron, { line: 1 });
  for (let i = 0; i < n; i++) { const q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], c = q(i / n), d = q((i + 1.12) / n), ux = d[0] - c[0], uy = d[1] - c[1], m = Math.hypot(ux, uy) || 1, w = i % 2 ? 0.06 * k : 0.36 * k, nx = (-uy / m) * w, ny = (ux / m) * w, z = i % 2 ? 0.04 : 0; p.rod(c[0] + nx, c[1] + ny, c[2] + z, d[0] + nx, d[1] + ny, d[2] + z, 0.12 * k).rod(c[0] - nx, c[1] - ny, c[2] + z, d[0] - nx, d[1] - ny, d[2] + z, 0.12 * k).rod(c[0] + nx, c[1] + ny, c[2] + z, c[0] - nx, c[1] - ny, c[2] + z, 0.12 * k); }
}
/** A life ring in four colours, facing the reader. */
export function lifeRing(p: Press, x: number, y: number, z: number, r: number, a: string, b: string, t = 0.24) {
  const n = 20; for (let i = 0; i < n; i++) { const u = (i / n) * 2 * PI, v = ((i + 1) / n) * 2 * PI; p.ink(floor((i + 1) / 2.5) % 2 ? a : b); tube(p, [x + r * cos(u), y + r * sin(u), z], [x + r * cos(v), y + r * sin(v), z], r * t, r * t, 8, false); }
  p.ink(ROPE, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) { const u = (i / 4) * 2 * PI + PI / 4, q = (e: number): V3 => [x + r * 1.3 * cos(u + e), y + r * 1.3 * sin(u + e), z + 0.02]; p.rod(...q(-0.5), ...q(0), 0.02).rod(...q(0), ...q(0.5), 0.02); }
}
/** Net hung on a wall in diamonds, with cork along the top. */
export function meshwork(p: Press, x0: number, x1: number, top: number, high: number, z: number, step: number, paint: string, seed: number) {
  const n = Math.round((x1 - x0) / step), m = Math.round(high / step), at = (i: number, j: number): V3 => { const t = i / n; return [x0 + (x1 - x0) * t + 0.12 * sin(j * 0.9 + seed) * (j / m), top - high * (j / m) * (0.72 + 0.28 * sin(PI * t)) - 0.36 * sin(PI * ((t * 2) % 1)), z + 0.05 * sin(i * 1.3 + j)]; };
  p.ink(paint, M.iron, { line: 0 }); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i + j) % 2) p.rod(...at(i, j), ...at(i + 1, j + 1), 0.018); else p.rod(...at(i + 1, j), ...at(i, j + 1), 0.018);
  p.ink(ROPE, M.iron, { line: 1 }); for (let i = 0; i < n; i++) p.rod(...at(i, 0), ...at(i + 1, 0), 0.035); for (let i = 0; i <= n; i += 2) { const q = at(i, 0); p.ink([SAFE, W.mustard, W.cream][(i / 2 + seed) % 3]!); ball(p, q[0], q[1], q[2] + 0.06, 0.13, 0.1, 7); }
}
/** The wheel from the bridge of a ship. */
export function helm(p: Press, x: number, y: number, z: number, r: number) {
  p.ink(W.wood); for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI; tube(p, [x + r * cos(a), y + r * sin(a), z], [x + r * cos(b), y + r * sin(b), z], 0.075 * r, 0.075 * r, 6, false); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = (t: number): V3 => [x + r * t * cos(a), y + r * t * sin(a), z]; p.ink(W.wood); tube(p, q(0.1), q(0.94), 0.045 * r, 0.045 * r, 6, false); tube(p, q(1.05), q(1.34), 0.05 * r, 0.075 * r, 6); }
  p.ink(W.brass); disc(p, x, y, z + 0.03, r * 0.2, 0.08, 12); hoopFlat(p, x, y, z + 0.08 * r, r, 0.03 * r);
}
const hoopFlat = (p: Press, x: number, y: number, z: number, r: number, t: number) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI; p.rod(x + r * cos(a), y + r * sin(a), z, x + r * cos(b), y + r * sin(b), z, t); } };

/** Side view of the car that was parked too close, after thirty years under water. */
function wreck(p: Press, x: number, y: number, z: number) {
  p.at(x, y, z, 0, () => {
    const lean = -0.11, t = (l: number[][]): Pt[] => l.map(([a, b]) => [a! * cos(lean) - b! * sin(lean), a! * sin(lean) + b! * cos(lean)]), ink = s("#1f2a38");
    p.ink(s("#b8673a"), M.paint, { line: 2 }); cut(p, t([[-4.3, 0.62], [-4.36, 1.1], [-4.1, 1.5], [-2.7, 1.62], [-1.7, 2.46], [1.1, 2.54], [2.5, 1.76], [4.0, 1.62], [4.36, 1.3], [4.4, 0.66], [3.9, 0.46], [-3.9, 0.44]]), 0, 1.1);
    p.ink(s("#8a4630"), M.paint, { line: 1 }); cut(p, t([[-4.32, 0.7], [4.38, 0.72], [3.9, 0.46], [-3.9, 0.44]]), 1.1, 1.13); cut(p, t([[-3.4, 1.2], [-2.6, 1.34], [-1.8, 1.14], [-1.4, 0.9], [-2.5, 0.8], [-3.3, 0.94]]), 1.1, 1.12); cut(p, t([[0.9, 1.4], [1.7, 1.52], [2.2, 1.3], [1.6, 1.02], [1.0, 1.1]]), 1.1, 1.12);
    p.ink(ink, M.paint, { hollow: 0.4, line: 2 }); cut(p, t([[-2.2, 1.68], [-1.52, 2.32], [-0.36, 2.36], [-0.36, 1.7]]), 1.1, 1.13); cut(p, t([[-0.2, 1.7], [-0.2, 2.36], [1.0, 2.4], [2.0, 1.78]]), 1.1, 1.13);
    for (const a of [-2.8, 2.86]) { const [u, v] = t([[a, 0.52]])[0]!; p.ink(ink, M.paint, { line: 1 }); disc(p, u, v, 1.06, 0.86, 0.06, 18); p.ink(TAR); disc(p, u, v - 0.12, 1.1, 0.72, 0.16, 16); p.ink(s("#8a7a6a")); disc(p, u, v - 0.12, 1.26, 0.42, 0.04, 12); p.ink(TAR); for (let i = 0; i < 5; i++) { const q = (i / 5) * 2 * PI; disc(p, u + 0.24 * cos(q), v - 0.12 + 0.24 * sin(q), 1.3, 0.09, 0.01, 7); } }
    p.ink(W.iron, M.iron, { line: 1 }); const [a, b] = t([[-0.28, 1.68], [-0.28, 0.56]]); p.rod(a![0], a![1], 1.13, b![0], b![1], 1.13, 0.016); p.ink(W.cream); const [l] = t([[-4.12, 1.2]]); disc(p, l![0], l![1], 1.1, 0.17, 0.05, 9);
    // It has company now.
    for (const [u, v, c, k] of [[1.4, 2.48, "#e8694a", 0.44], [1.9, 2.24, "#f0b02e", 0.3], [-3.4, 1.58, "#c2417a", 0.36], [-3.0, 1.62, "#e8694a", 0.24], [3.3, 1.7, "#f0b02e", 0.4]] as const) { const [q, w] = t([[u, v]])[0]!; p.ink(s(c)); for (let i = 0; i < 5; i++) { const e = -0.8 + i * 0.4; tube(p, [q, w - 0.05, 0.6], [q + k * sin(e), w + k * cos(e), 0.6 + 0.1 * (i % 2)], 0.075, 0.05, 6); ball(p, q + k * sin(e), w + k * cos(e), 0.6 + 0.1 * (i % 2), 0.085, 0.085, 6); } }
  });
}
/** The crab: shell, eyes on stalks and eight legs. Its claws move. */
function crab(k: number, paint: string, pale: string) {
  const p = new Press(); p.ink(paint, M.paint, { line: 2 }); ball(p, 0, 0.62 * k, 0, 1.0 * k, 0.44 * k, 16); p.ink(pale, M.paint, { line: 1 }); ball(p, 0, 0.44 * k, 0.12 * k, 0.8 * k, 0.24 * k, 14);
  for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) { const a: V3 = [e * (0.7 - i * 0.08) * k, 0.52 * k, (0.24 - i * 0.2) * k], b: V3 = [e * (1.32 + i * 0.06) * k, (0.92 + 0.08 * i) * k, (0.4 - i * 0.26) * k], c: V3 = [e * (1.62 + i * 0.12) * k, 0, (0.5 - i * 0.3) * k]; p.ink(paint, M.paint, { line: 1 }); tube(p, a, b, 0.11 * k, 0.085 * k, 7); tube(p, b, c, 0.085 * k, 0.02 * k, 7); }
    p.ink(paint); tube(p, [e * 0.26 * k, 0.98 * k, 0.42 * k], [e * 0.32 * k, 1.28 * k, 0.5 * k], 0.05 * k, 0.05 * k, 6); p.ink(W.cream); ball(p, e * 0.33 * k, 1.34 * k, 0.52 * k, 0.13 * k, 0.13 * k, 9); p.ink(W.iron); ball(p, e * 0.32 * k, 1.35 * k, 0.62 * k, 0.065 * k, 0.07 * k, 7); }
  p.ink(W.iron, M.iron, { line: 1 }).rod(-0.2 * k, 0.62 * k, 0.94 * k, 0, 0.56 * k, 0.97 * k, 0.022 * k).rod(0, 0.56 * k, 0.97 * k, 0.2 * k, 0.62 * k, 0.94 * k, 0.022 * k);
  // A watchman needs his cap.
  p.ink(W.navy); tube(p, [0, 1.02 * k, 0], [0, 1.2 * k, -0.02 * k], 0.36 * k, 0.42 * k, 14); p.ink(W.iron); box(p, 0, 1.0 * k, 0.4 * k, 0.6 * k, 0.05 * k, 0.24 * k); p.ink(W.brass); disc(p, 0, 1.12 * k, 0.4 * k, 0.07 * k, 0.02, 7);
  return p;
}
function claw(k: number, e: number, paint: string, lamp: boolean) {
  const p = new Press(); p.ink(paint, M.paint, { line: 1 }); tube(p, [0, 0, 0], [e * 0.56 * k, 0.34 * k, 0.12 * k], 0.13 * k, 0.12 * k, 8); ball(p, e * 0.7 * k, 0.56 * k, 0.14 * k, 0.32 * k, 0.28 * k, 10); for (const o of [[[0.5, 0.66], [0.62, 1.12], [0.84, 1.2], [0.76, 0.84]], [[0.86, 0.66], [1.1, 0.98], [0.98, 1.2], [0.8, 0.86]]] as Pt[][]) cut(p, o.map(([a, b]): Pt => [e * a * k, b * k]), 0.02 * k, 0.26 * k);
  if (lamp) { p.ink(W.iron, M.iron).rod(e * 0.9 * k, 1.0 * k, 0.14 * k, e * 0.9 * k, 0.62 * k, 0.44 * k, 0.025 * k); p.ink(W.brass).lathe([[0.16 * k, 0], [0.17 * k, 0.05 * k], [0.13 * k, 0.07 * k]], e * 0.9 * k, 0.1 * k, 0.46 * k, 9, true).lathe([[0.15 * k, 0.42 * k], [0.06 * k, 0.52 * k], [0.02, 0.56 * k]], e * 0.9 * k, 0.1 * k, 0.46 * k, 9, true).ink(W.glow, M.lamp, { phase: 9 }).lathe([[0.13 * k, 0.07 * k], [0.15 * k, 0.24 * k], [0.12 * k, 0.42 * k]], e * 0.9 * k, 0.1 * k, 0.46 * k, 9, true); }
  return p;
}
/** A shipping box with its ribs and doors. */
function container(p: Press, x: number, y: number, z: number, l: number, paint: string, dark: string) {
  p.ink(paint).box(x - l / 2, x + l / 2, y, y + 2.9, z - 1.4, z + 1.4, "").ink(dark, M.paint, { line: 1 }); const n = Math.round(l / 0.46); for (let i = 1; i < n; i += 2) p.box(x - l / 2 + (i * l) / n, x - l / 2 + ((i + 1) * l) / n, y + 0.24, y + 2.66, z + 1.4, z + 1.43, "b"); p.ink(W.cream, M.paint, { line: 0 }).box(x - l * 0.34, x - l * 0.04, y + 1.7, y + 2.2, z + 1.44, z + 1.45, "b");
}
/** An old harbour crane on four legs. Its jib leans over the quay. */
function crane(p: Press, out: Press, x: number, z: number, paint: string) {
  const beam = (a: V3, b: V3, r = 0.14, q = p) => tube(q, a, b, r, r, 4, false);
  p.ink(paint); for (const e of [-1, 1]) for (const f of [-1, 1]) { beam([x + e * 2.4, LOW, z + f * 1.9], [x + e * 1.3, 6.2, z + f * 1.3], 0.2); beam([x + e * 2.2, 1.6, z + f * 1.8], [x - e * 1.5, 5.2, z + f * 1.4], 0.08); } for (const y of [1.6, 6.2]) for (const f of [-1, 1]) beam([x - (y < 3 ? 2.2 : 1.6), y, z + f * (y < 3 ? 1.8 : 1.4)], [x + (y < 3 ? 2.2 : 1.6), y, z + f * (y < 3 ? 1.8 : 1.4)], 0.13);
  p.ink(W.steel).lathe([[1.5, 6.2], [1.5, 6.5], [1.2, 6.6], [1.2, 6.8]], x, 0, z, 16, false).ink(W.mustard).box(x - 1.3, x + 2.1, 6.8, 9.4, z - 1.2, z + 1.2, "").ink(W.dark).box(x - 1.5, x + 2.3, 9.4, 9.6, z - 1.4, z + 1.4, "").ink(s("#8fb7c4"), M.glass, { phase: 40 }).face(x - 1.1, x + 0.3, 7.7, 9.1, z + 1.22, [0, 0, 1, 0, 1, 1, 0, 1]).ink(paint).box(x + 0.6, x + 1.8, 6.9, 9.0, z + 1.2, z + 1.24, "b");
  // The jib: two long beams laced together.
  const a: V3 = [x - 0.9, 8.9, z], b: V3 = [x - 4.4, 19.5, z], at = (t: number, e: number, f: number): V3 => [a[0] + (b[0] - a[0]) * t + e * 0.62 * (1 - 0.8 * t), a[1] + (b[1] - a[1]) * t + e * 0.2, a[2] + f * 0.5 * (1 - 0.7 * t)];
  out.ink(paint); for (const e of [-1, 1]) for (const f of [-1, 1]) beam(at(0, e, f), at(1, e, f), 0.1, out); for (let i = 0; i < 11; i++) for (const f of [-1, 1]) { beam(at(i / 11, i % 2 ? 1 : -1, f), at((i + 1) / 11, i % 2 ? -1 : 1, f), 0.055, out); if (f > 0) beam(at(i / 11, -1, -1), at(i / 11, -1, 1), 0.05, out); }
  out.ink(W.iron, M.iron, { line: 1 }).rod(x + 1.6, 9.6, z, x + 1.2, 13, z, 0.07).rod(x + 1.2, 13, z, ...at(0.72, 1, 0), 0.03).rod(x + 1.2, 13, z, x + 2.0, 9.6, z, 0.05);
}

export const docknine: Place = {
  inside(h) {
    const { p } = h;
    // A boat waits for a new bottom. It hangs over the queue.
    p.at(9.7, 4.35, 5.4, 1.02, () => { skiff(p, 2); chain(p, [0, 0.9, 2.3], [0, 2.2, 2.3], 0, 0.13, W.steel); chain(p, [0, 0.9, -2.1], [0, 2.2, -2.1], 0, 0.13, W.steel); p.ink(ROPE, M.cloth); for (const z of [2.3, -2.1]) { tube(p, [-1.0, 1.0, z], [0, 1.5, z], 0.05, 0.05, 6, false); tube(p, [1.0, 1.0, z], [0, 1.5, z], 0.05, 0.05, 6, false); } });
    // Buoys and life rings along the edge of the drawing office.
    const z = LOFT.z + 0.36; [[-12.3, 0], [-9.5, 1], [-6.7, 2]].forEach(([x, i]) => lifeRing(p, x!, LOFT.y + 0.1, z, 0.6, [SAFE, W.navy, SAFE][i!]!, W.cream));
    ([[-11.3, 4.0, W.mustard, 0.36], [-10.6, 3.7, SAFE, 0.3], [-8.5, 4.05, W.teal, 0.34], [-7.8, 3.72, W.mustard, 0.28], [-5.9, 3.9, SAFE, 0.34]] as const).forEach(([x, y, c, r]) => { p.ink(ROPE, M.iron).rod(x, y, z, x, LOFT.y - 0.4, z, 0.03).ink(c).lathe([[0.03, -1.35], [0.62, -0.9], [1, -0.2], [0.94, 0.4], [0.5, 0.86], [0.16, 1.02], [0.14, 1.3], [0.02, 1.34]].map(([a, b]): Pt => [a! * r, b! * r]), x, y, z, 12, true).ink(W.cream).lathe([[0.99 * r, -0.12 * r], [1.02 * r, 0.02 * r], [0.98 * r, 0.16 * r]], x, y, z, 12, true); });
    // The anchor nobody came back for, with its chain.
    anchor(p, -11.7, 0.02, 10.6, 2.7, RUST, 0.09); chain(p, [-11.9, 2.7, 10.62], [-9.6, 0.12, 11.2], 0.5, 0.17, W.steel); net(p, -9.4, 0, 11.0, 0.7, 0.62, s("#3b6f8f"), 4);
    p.at(12.94, 0, 0, -PI / 2, () => { meshwork(p, 0.8, 7.4, 6.0, 2.9, 0.08, 0.44, s("#d9c08f"), 2); helm(p, 9.7, 4.3, 0.22, 0.86); });
    // Fish on ice, going nowhere until the taxi is fixed.
    for (const [x, d, c] of [[11.7, 10.8, s("#3d6f8c")], [12.1, 9.7, W.teal]] as const) { p.ink(c); box(p, x, 0, d, 1.5, 0.62, 0.95); p.ink(W.white, M.goods, { phase: 8 }).box(x - 0.68, x + 0.68, 0.6, 0.7, d - 0.4, d + 0.4, "d"); for (let i = 0; i < 5; i++) { p.ink(i % 2 ? s("#9fb3b8") : s("#c98a7a")); tube(p, [x - 0.5 + i * 0.25, 0.74, d + 0.34], [x - 0.46 + i * 0.25, 0.74, d - 0.3], 0.1, 0.04, 7); } }
    cat(p, 10.5, 0, 11.2, 1.1, W.steel, false); p.at(-5.0, 0, 10.7, 0, () => barrel(p, SAFE));
    ladder(p, [-4.0, 0, 1.0], [-3.7, 5.4, 0.25], 0.62, W.pale);
    // Somebody is welding.
    const spark = new Press(); spark.ink(s("#e8f6ff"), M.lamp, { phase: 8, line: 0 }); spark.flat(Array.from({ length: 20 }, (_, i): Pt => { const a = (i / 20) * 2 * PI, r = i % 2 ? 0.16 : i % 4 ? 0.62 : 0.94; return [r * cos(a), r * sin(a)]; }), 0); spark.ink(W.amber, M.lamp, { phase: 8, line: 0 }); for (let i = 0; i < 11; i++) { const a = -0.6 + i * 0.44, r = 0.9 + 0.5 * ((i * 7) % 5) * 0.2; ball(spark, r * cos(a), r * sin(a) - 0.12 * i * 0.2, 0.02, 0.035, 0.035, 5); }
    h.movers.push({ p: spark, at: [-1.9, 2.15, 1.5], indoors: true, go: (t) => { const on = sin(t * 0.8) > -0.2, k = on ? 0.45 + 0.55 * abs(sin(t * 31) * sin(t * 17.3)) : 0.001; return { k, roll: floor(t * 18) * 0.7 }; } });
    h.people.push({ x: 5.4, y: 0, z: 1.9, yaw: 0.6, pose: 3, who: 91, look: "kameez" });
  },
  outside(h) {
    const { near, far, yard: p } = h, z = CUT, r = rnd(19);
    ground(h, {
      top: [s("#b98a6c"), M.paving], back: [s("#3f7f8a"), M.paint], kerb: s("#d8b48c"),
      beds: [["#7a4f42", LOW - 0.3, 0, 1], ["#4a8f98", -1.62, 0.05, 0.9], ["#357588", -3.5, 0.15, 0.3], ["#285a74", -5.7, 0.2, 0.2], ["#b98458", -8.3, 0.14, 0.34]],
      stones: [[["#8a5a42", "#d8a878", "#a87050"], -8.9, -10]],
    });
    // The quay ends behind the shed. From there it is all water.
    const f = far; f.ink(s("#a87a60"), M.paving).slab(-FAR_X, FAR_X, -9, -7, LOW + 0.02); f.ink(s("#c9e0dc"), M.tin, { line: 0 }); for (let i = 0; i < 60; i++) { const x = -70 + r() * 140, d = -11 - r() * 50; f.slab(x, x + 1 + 3 * r(), d, d + 0.14, LOW + 0.01); }
    f.at(-27, LOW - 1.2, -17, PI / 2, () => fisher(f, 1)); f.at(27, LOW - 1.2, -20, -PI / 2, () => dhow(f, 1)); f.at(-46, LOW - 1.2, -30, PI / 2 + 0.2, () => dhow(f, 0));
    // Boxes from everywhere.
    const paints = [s("#b8443a"), s("#2f6f8c"), s("#d08a2e"), s("#3f7f5c"), s("#7a4a62")], darks = [s("#96342e"), s("#255a74"), s("#b0701f"), s("#33684b"), s("#633a50")];
    for (const [x, d, n, k] of [[-22, 0.5, 3, 7.4], [-30.4, 0.5, 2, 7.4], [-38.4, 0.5, 4, 7.4], [30, -1, 4, 7.4], [38.4, -1, 3, 7.4], [-24, -4, 4, 9]] as const) for (let j = 0; j < n; j++) { const c = floor(r() * 5); container(near, x + 0.3 * (r() - 0.5), LOW + j * 2.95, d, k, paints[c]!, darks[c]!); }
    crane(near, near, 18.4, 3.2, SAFE);
    // The hook holds the last crate of the day.
    const hook = new Press(); hook.ink(W.iron, M.iron, { line: 1 }).rod(0, 0, 0, 0, 13, 0, 0.035); hook.ink(W.mustard); box(hook, 0, -0.5, 0, 0.5, 0.56, 0.3); hook.ink(W.iron, M.iron); for (const e of [-1, 1]) hook.rod(0, -0.5, 0, e * 0.9, -1.5, 0.6, 0.03).rod(0, -0.5, 0, e * 0.9, -1.5, -0.6, 0.03); hook.at(0, -2.9, 0, 0, () => { hook.ink(W.pale, M.plank); box(hook, 0, 0, 0, 2.0, 1.4, 1.3); hook.ink(W.wood); for (const e of [-0.9, 0.9]) box(hook, e, -0.02, 0, 0.16, 1.46, 1.36); hook.ink(W.crimson, M.paint, { line: 1 }).flat([[0.0, 0.3], [0.3, 0.7], [0.12, 0.7], [0.12, 1.1], [-0.12, 1.1], [-0.12, 0.7], [-0.3, 0.7]].map(([a, b]): Pt => [a!, 1.4 - b!]).reverse(), 0.69); });
    h.movers.push({ p: hook, at: [14.9, 7.6, 8.4], go: (t) => ({ roll: 0.035 * sin(t * 1.1), y: 0.8 * sin(t * 0.24), yaw: 0.3 * sin(t * 0.4) }) });
    near.at(-17.4, LOW, 12.7, 0, () => lamppost(near)); for (const x of [-27.3, -20, 16.6, 23.9]) near.at(x, LOW, 14.4, 0, () => bollard(near)); near.at(16.0, LOW, 11.0, 0.2, () => crate(near, 1)); near.at(-15.4, LOW, 11.6, 0, () => barrel(near, W.teal)); near.at(15.0, LOW, 12.4, 0, () => barrel(near, W.crimson));
    // Old tyres keep the ships off the stone.
    for (const x of [-12.6, -6.8, 0.4, 7.2, 13.4]) { p.ink(ROPE, M.iron).rod(x, LOW, z + 0.24, x, -0.86, z + 0.24, 0.035); ringTyre(p, x, -1.36, z + 0.26, 0.52); }
    // Piles, with weed where the tide comes to.
    for (const x of [-14.6, -9.9, -4.2, 1.8, 14.9]) { p.ink(s("#6b4636"), M.plank).lathe([[0.42, -8.5], [0.38, -0.78]], x, 0, z + 0.5, 12, true).ink(s("#5f7a3a")).lathe([[0.41, -2.5], [0.46, -2.1], [0.43, -1.5]], x, 0, z + 0.5, 12, true); p.ink(W.iron, M.iron).lathe([[0.42, -1.1], [0.42, -0.96]], x, 0, z + 0.5, 12, true); p.ink(W.cream, M.paint, { line: 0 }); for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; ball(p, x + 0.4 * sin(a), -2.7 - 0.28 * ((i * 5) % 4), z + 0.5 + 0.4 * cos(a), 0.05, 0.05, 5); } }
    p.ink(W.cream, M.paint, { line: 1 }); for (let i = 0; i < 40; i++) { const x = -30 + i * 1.2 + 0.5 * r(); p.face(x, x + 0.4 + 0.6 * r(), -1.64 - 0.05 * r(), -1.57, z + 0.03); }
    p.ink(s("#7fbfc0"), M.tin, { line: 0 }); for (let i = 0; i < 34; i++) { const x = -30 + r() * 52, y = -2.1 - 3.2 * r(); p.face(x, x + 0.6 + 1.4 * r(), y, y + 0.055, z + 0.03); }
    chain(p, [-6.8, -1.9, z + 0.4], [-7.6, -7.4, z + 0.6], 0, 0.26, s("#8a5a42")); anchor(p, -7.7, -8.9, z + 0.6, 2.0, s("#8a4630"), 0.3);
    wreck(p, 7.6, -8.2, z + 0.3);
    // Weed that leans with the current.
    for (const [x, l, c] of [[-12.4, 2.4, "#5f7a3a"], [-11.8, 1.7, "#7f8f3a"], [-1.8, 2.9, "#5f7a3a"], [-1.2, 2.0, "#4a6b46"], [0.4, 1.5, "#7f8f3a"], [13.2, 2.6, "#5f7a3a"], [13.8, 1.8, "#4a6b46"]] as const) { const w = new Press(); w.ink(s(c), M.paint, { line: 1 }); const o: Pt[] = [], q: Pt[] = []; for (let i = 0; i <= 9; i++) { const t = i / 9, m = 0.16 * sin(t * 7 + x), g = 0.17 * (1 - t * 0.85); o.push([m + g, l * t]); q.push([m - g, l * t]); } w.flat([...o, ...q.reverse()], 0); h.movers.push({ p: w, at: [x, -8.4, z + 0.8], go: (t) => ({ roll: 0.13 * sin(t * 0.9 + x) }) }); }
    // The watchman does his round with a lamp.
    const k = 1.15, at: V3 = [-3.0, -8.42, z + 1.3], red = s("#d8492f"), pale = s("#f0b98a"), walk = (t: number) => 1.0 * sin(t * 0.5); h.movers.push({ p: crab(k, red, pale), at, go: (t) => ({ x: walk(t), y: 0.05 * abs(sin(t * 5)) }) });
    for (const e of [-1, 1]) h.movers.push({ p: claw(k, e, red, e > 0), at: [at[0] + e * 0.72 * k, at[1] + 0.6 * k, at[2] + 0.36 * k], go: (t) => ({ x: walk(t), y: 0.05 * abs(sin(t * 5)), roll: e * (0.12 + 0.16 * sin(t * 1.4 + e)) }) });
    // A school that never breaks up, and one fish that lives in the car.
    for (let i = 0; i < 9; i++) swim(h, fish(s("#b8ccd0"), s("#6f8f9f"), 0.34 + 0.05 * (i % 3), 0.24), [1.4 + 0.75 * (i % 4) - 0.4 * floor(i / 4), -4.1 - 0.5 * floor(i / 4) - 0.2 * (i % 2), z + 0.9 + 0.1 * (i % 3)], 7.4, 0.17, 0.4 + 0.02 * i, 0.12);
    swim(h, fish(s("#f0b02e"), s("#e8694a"), 0.44, 0.36), [6.9, -6.2, z + 2.0], 2.6, 0.32, 2, 0.1);
    h.notes.push({ title: "Crab", note: "night watchman", x: -3.4, y: -5.0, z: z + 1.7 }, { title: "Comet GT", note: "parked too close", x: 8.9, y: -3.9, z: z + 1.7 });
    steaming(h, -26, 6.4, -17, 0.6, 5, "#e0a890", false, 4);
    stroll(h, [[-16.8, 11.0, 0.6, 2, 95], [-18.2, 11.4, -1.1, 2, 96], [16.9, 12.9, -0.8, 5, 97], [-22, 12.4, 1.3, 0, 98]]); void hoop; void cable; void MIXED;
  },
  distance(s, h) {
    const line: P2[] = Array.from({ length: 80 }, (_, i): P2 => [-1.25 + (2.5 * i) / 79, h + 0.006]); s.strip(line, () => -0.4, 405, "#c98a72");
    ridge(s, { seed: 51, at: h + 0.03, tall: 0.02, wide: 0.3, far: 400, lit: "#c98276", dark: "#b8726c", moon: -1 });
    billow(s, -0.2, h + 0.15, 0.34, 0.1, 430, "#ffd9a0", "#e88a6a", 6); billow(s, 0.24, h + 0.2, 0.3, 0.07, 430, "#ffd9a0", "#e88a6a", 14); billow(s, 0.05, h + 0.262, 0.2, 0.03, 430, "#ffe0ac", "#f09a78", 9);
    flock(s, 0.2, h + 0.17, 9, 0.0085, "#fff0dc", 3); flock(s, -0.02, h + 0.24, 6, 0.006, "#fff0dc", 8);
  },
};
/** A tyre facing the reader. */
function ringTyre(p: Press, x: number, y: number, z: number, r: number) { p.ink(TAR); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, b = ((i + 1) / 16) * 2 * PI; tube(p, [x + r * cos(a), y + r * sin(a), z], [x + r * cos(b), y + r * sin(b), z], r * 0.34, r * 0.34, 7, false); } }
