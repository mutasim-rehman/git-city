import { seen } from "../palette";
import { W, ball, cut, cyl, disc, tube, type V3 } from "./fittings";
import { M, Press, type Pt } from "./press";

/**
 * What the ground under the city has kept. A brick town from 2500 BC, and below it
 * the bones of a whale that could still walk. Both were first dug up in Pakistan.
 */
const s = seen, { sin, cos, PI, floor, max, min } = Math;

/** A whale with legs, lying on its belly with its head to the right. About 13 units long. */
export function whale(p: Press, x: number, y: number, z: number, k: number, ground: string) {
  p.at(x, y, z, 0, () => {
    const bone = s("#ecdcb6"), old = s("#c4a883"), v = (a: number, b: number, c = 0): V3 => [a * k, b * k, c * k], o = (list: Pt[]) => list.map(([a, b]): Pt => [a * k, b * k]);
    const limb = (paint: string, a: V3, b: V3, r: number, r1 = r * 0.72) => { p.ink(paint, M.paint, { line: 1 }); tube(p, a, b, r * k, r1 * k, 6, false); ball(p, ...a, r * 1.45 * k, r * 1.3 * k, 6); ball(p, ...b, r1 * 1.6 * k, r1 * 1.4 * k, 6); };
    // Where the backbone runs, from the neck to the tip of the tail.
    const spine = (t: number): Pt => [3.1 - 10.1 * t, 0.62 + 0.42 * sin(t * PI * 1.15) - 1.05 * max(0, t - 0.5) * (t - 0.2) + 0.1 * sin(t * 9)];
    // The far legs first, in older bone.
    const legs = (paint: string, dx: number, c: number, sway: number) => {
      const f = 2.1 + dx, h = -1.9 + dx;
      limb(paint, v(f, 0.05, c), v(f + 0.42, -0.72, c), 0.15); limb(paint, v(f + 0.42, -0.72, c), v(f + 0.02 + sway, -1.32, c), 0.09); limb(paint, v(f + 0.54, -0.72, c), v(f + 0.2 + sway, -1.34, c), 0.07);
      p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < 5; i++) { const a = -0.62 + i * 0.3, q = 0.62 + 0.16 * sin((i / 4) * PI); p.rod(...v(f + 0.1 + sway, -1.4, c), ...v(f + 0.12 + sway + q * sin(a) * 0.6, -1.4 - q * cos(a) * 0.52, c), 0.045 * k).rod(...v(f + 0.12 + sway + q * sin(a) * 0.6, -1.4 - q * cos(a) * 0.52, c), ...v(f + 0.16 + sway + q * sin(a) * 1.1, -1.42 - q * cos(a) * 0.86, c), 0.032 * k); }
      limb(paint, v(h, 0.36, c), v(h + 0.56, -0.44, c), 0.16); limb(paint, v(h + 0.56, -0.44, c), v(h - 0.12 - sway, -1.02, c), 0.1); limb(paint, v(h + 0.64, -0.5, c), v(h + 0.02 - sway, -1.1, c), 0.055);
      p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.3, q = 0.98 + 0.2 * sin((i / 3) * PI), X = h - 0.1 - sway; p.rod(...v(X, -1.1, c), ...v(X + q * sin(a) * 0.62, -1.1 - q * cos(a) * 0.5, c), 0.05 * k).rod(...v(X + q * sin(a) * 0.62, -1.1 - q * cos(a) * 0.5, c), ...v(X + q * sin(a) * 1.16, -1.12 - q * cos(a) * 0.84, c), 0.034 * k); }
    };
    legs(old, -0.62, 0.02, -0.2);
    // Ribs behind, then the backbone.
    for (const far of [true, false]) {
      p.ink(far ? old : bone, M.paint, { line: 1 });
      for (let i = 0; i < 12; i++) {
        const t = 0.09 + i * 0.027, [a, b] = spine(t), l = 1.24 * sin(0.5 + (i / 11) * 2.1), c = far ? 0.03 : 0.13, dx = far ? -0.12 : 0;
        let last = v(a + dx, b, c);
        for (let j = 1; j <= 4; j++) { const f = j / 4, next = v(a + dx - 0.36 * sin(f * 2.3), b - l * f, c + 0.06 * sin(f * PI)); p.rod(...last, ...next, (0.056 - 0.008 * j) * k); last = next; }
      }
    }
    for (let i = 0; i < 34; i++) {
      const t = i / 33.2, [a, b] = spine(t), [c, d] = spine(min(1, t + 0.012)), l = Math.hypot(c - a, d - b) || 1, ux = (c - a) / l, uy = (d - b) / l, big = t < 0.42 ? 0.17 + 0.1 * sin(t * 6) : 0.25 * (1 - (t - 0.42) / 0.6) + 0.035, long = 0.118 * (t < 0.6 ? 1 : 1 - (t - 0.6) * 0.6);
      const at = (m: number, n: number): Pt => [a + ux * m - uy * n, b + uy * m + ux * n];
      p.ink(bone, M.paint, { line: 1 }); cut(p, o([at(-long, -big * 0.62), at(long, -big * 0.62), at(long * 0.72, 0), at(long, big * 0.62), at(-long, big * 0.62), at(-long * 0.72, 0)]), 0.05 * k, 0.17 * k);
      if (t < 0.72) { const up = t < 0.4 ? 0.34 + 0.2 * sin(t * 7) : 0.44 * (1 - (t - 0.4) * 2.2) + 0.06; cut(p, o([at(-0.03, -big * 0.5), at(-0.12, -big * 0.6 - up), at(0.0, -big * 0.6 - up * 1.06), at(0.07, -big * 0.5)].reverse()), 0.07 * k, 0.12 * k); }
    }
    // Shoulder and hip.
    p.ink(bone, M.paint, { line: 1 }); cut(p, o([[1.98, 0.02], [2.2, 0.0], [2.5, 0.72], [2.3, 0.98], [1.86, 0.92], [1.8, 0.62]]), 0.16 * k, 0.22 * k); cut(p, o([[-2.04, 0.3], [-1.72, 0.24], [-1.2, 0.66], [-1.3, 0.84], [-1.72, 0.7], [-2.3, 0.62], [-2.36, 0.44]]), 0.16 * k, 0.22 * k);
    legs(bone, 0, 0.2, 0.16);
    // The skull: long as a crocodile's, with a small eye set high.
    p.ink(bone, M.paint, { line: 2 });
    cut(p, o([[3.06, 0.62], [3.2, 0.4], [3.7, 0.3], [4.3, 0.3], [5.3, 0.36], [6.5, 0.34], [6.66, 0.44], [6.6, 0.56], [6.1, 0.62], [5.3, 0.76], [4.66, 1.0], [4.2, 1.18], [3.7, 1.24], [3.26, 1.12], [3.0, 0.92]]), 0.05 * k, 0.24 * k);
    cut(p, o([[3.34, 0.22], [3.24, 0.02], [3.5, -0.16], [4.1, -0.2], [5.2, -0.04], [6.36, 0.08], [6.5, 0.16], [6.4, 0.24], [5.2, 0.12], [4.2, 0.06], [3.8, 0.2], [3.7, 0.5], [3.52, 0.52]]), 0.02 * k, 0.18 * k);
    p.ink(s("#d3bd92"), M.paint, { line: 1 }).flat(o([[3.4, 0.62], [4.3, 0.56], [4.36, 0.66], [3.44, 0.74]]), 0.25 * k);
    p.ink(ground, M.paint, { line: 1 }).flat(o(Array.from({ length: 10 }, (_, i): Pt => [4.28 + 0.19 * cos((i / 10) * 2 * PI), 0.86 + 0.13 * sin((i / 10) * 2 * PI)])), 0.25 * k).flat(o([[3.42, 0.98], [3.62, 0.82], [3.9, 0.86], [3.98, 1.0], [3.7, 1.1]]), 0.25 * k).flat(o([[5.72, 0.6], [6.0, 0.5], [6.2, 0.52], [5.96, 0.6]]), 0.25 * k);
    p.ink(s("#f6ecd2"), M.paint, { line: 1 });
    for (let i = 0; i < 12; i++) { const X = 4.36 + i * 0.185, big = i > 8 ? 0.17 : 0.11 + 0.03 * (i % 2); p.flat(o([[X, 0.35], [X + 0.05, 0.35 - big], [X + 0.12, 0.35]]), 0.2 * k); if (i < 11) p.flat(o([[X + 0.09, 0.02 + i * 0.013], [X + 0.21, 0.02 + i * 0.013], [X + 0.14, 0.02 + i * 0.013 + big * 0.9]]), 0.21 * k); }
  });
}

/** A square stone seal: a one-horned bull, the stand in front of it and five signs nobody can read yet. */
function seal(p: Press, x: number, y: number, z: number, a: number) {
  p.at(x, y, z, 0, () => {
    const face = s("#eadcb8"), carved = s("#9a7f58"), dark = s("#6d5538"), o = (list: Pt[]) => list.map(([u, v]): Pt => [u * a, v * a]);
    p.ink(face, M.paint, { line: 2 }).box(0, a, 0, a, 0, 0.16, "b"); p.ink(carved, M.paint, { line: 1 }).box(0.03 * a, 0.97 * a, 0.03 * a, 0.045 * a, 0.16, 0.175, "b").box(0.03 * a, 0.97 * a, 0.955 * a, 0.97 * a, 0.16, 0.175, "b").box(0.03 * a, 0.045 * a, 0.03 * a, 0.97 * a, 0.16, 0.175, "b").box(0.955 * a, 0.97 * a, 0.03 * a, 0.97 * a, 0.16, 0.175, "b");
    p.ink(carved, M.paint, { line: 1 }).flat(o([[0.11, 0.42], [0.1, 0.52], [0.16, 0.565], [0.36, 0.545], [0.52, 0.575], [0.62, 0.6], [0.68, 0.7], [0.735, 0.735], [0.79, 0.7], [0.86, 0.6], [0.835, 0.565], [0.755, 0.58], [0.72, 0.5], [0.735, 0.4], [0.7, 0.34], [0.7, 0.1], [0.65, 0.1], [0.635, 0.3], [0.6, 0.34], [0.59, 0.1], [0.54, 0.1], [0.53, 0.33], [0.34, 0.32], [0.3, 0.3], [0.31, 0.1], [0.26, 0.1], [0.235, 0.28], [0.2, 0.1], [0.15, 0.1], [0.155, 0.34]]), 0.18);
    const w = (list: Pt[], r = 0.012, paint = dark) => { p.ink(paint, M.iron, { line: 1 }); for (let i = 1; i < list.length; i++) p.rod(list[i - 1]![0] * a, list[i - 1]![1] * a, 0.19, list[i]![0] * a, list[i]![1] * a, 0.19, r * a); };
    // Horn, tail, collar and eye.
    w([[0.73, 0.73], [0.79, 0.79], [0.86, 0.8], [0.93, 0.87]], 0.016, carved); w([[0.11, 0.5], [0.075, 0.38], [0.085, 0.2], [0.07, 0.12]], 0.012, carved); w([[0.6, 0.58], [0.64, 0.5], [0.7, 0.46]]); w([[0.56, 0.56], [0.6, 0.46], [0.68, 0.41]]); w([[0.5, 0.56], [0.53, 0.44], [0.62, 0.36]]); p.ink(dark, M.paint, { line: 0 }); disc(p, 0.765 * a, 0.665 * a, 0.185, 0.014 * a, 0.01, 7);
    w([[0.86, 0.1], [0.86, 0.4]], 0.012, carved); w([[0.8, 0.28], [0.92, 0.28]], 0.02, carved); w([[0.81, 0.4], [0.91, 0.4]], 0.03, carved);
    // The signs: fish, jar, three strokes, a man, a wheel.
    w([[0.1, 0.86], [0.17, 0.92], [0.22, 0.82], [0.17, 0.77], [0.1, 0.86], [0.08, 0.9]]); w([[0.1, 0.86], [0.08, 0.81]]); w([[0.27, 0.92], [0.28, 0.8], [0.33, 0.78], [0.36, 0.81], [0.37, 0.92]]); w([[0.25, 0.92], [0.29, 0.9]]); for (let i = 0; i < 3; i++) w([[0.42 + i * 0.035, 0.79], [0.42 + i * 0.035, 0.91]]); w([[0.55, 0.78], [0.575, 0.84], [0.6, 0.78]]); w([[0.575, 0.84], [0.575, 0.91]]); w([[0.54, 0.88], [0.61, 0.88]]);
  });
}

/** The brick town: walls, a well as deep as a tower, storage jars, a toy cart and a seal. Runs right from x for about 13 k. */
export function oldTown(p: Press, x: number, floorY: number, z: number, k: number, seed: number) {
  p.at(x, floorY, z, 0, () => {
    const brick = s("#d9542c"), worn = s("#b54524"), dark = s("#2b2029"), night = s("#1b1720");
    // Courses of a wall, broken off at the top.
    const wall = (a: number, b: number, h: number, lean: number, paint: string, deep: number) => {
      const n = max(2, floor((b - a) / 0.42)), o: Pt[] = [[a, 0], [b, 0]];
      for (let i = n; i > 0; i--) { const y = h * (0.72 + 0.28 * sin(i * 1.7 + seed + lean) * cos(i * 0.8 + lean)) - (i % 2) * 0.16, u = a + ((b - a) * i) / n, v = a + ((b - a) * (i - 1)) / n; o.push([u, floor(y / 0.16) * 0.16], [v, floor(y / 0.16) * 0.16]); }
      p.ink(paint, M.brick, { line: 2 }); cut(p, o.map(([u, v]): Pt => [u * k, v * k]), 0, deep);
    };
    p.ink(s("#d49a5c"), M.brick, { line: 2 }).box(-0.4 * k, 13.2 * k, -0.26 * k, 0, 0, 0.2, "b");
    wall(0, 3.1, 2.1, 0.4, worn, 0.06); wall(-0.3, 1.0, 1.5, 2.1, brick, 0.16); wall(2.4, 3.4, 1.86, 1.2, brick, 0.16);
    // A doorway someone last used four thousand years ago.
    p.ink(dark, M.paint, { hollow: 0.6 }).face(1.36 * k, 2.06 * k, 0, 1.24 * k, 0.075); p.ink(s("#6b4a34")).box(1.26 * k, 2.16 * k, 1.24 * k, 1.36 * k, 0.06, 0.14, "b");
    // The well. The street rose round it, century after century, so it stands like a chimney.
    const a = 4.1 * k, b = 5.5 * k, top = 2.56 * k; p.ink(night, M.paint, { hollow: 0.75 }).face(a, b, -1.5 * k, top - 0.1, 0.03); p.ink(brick, M.ring, { line: 2 });
    for (const [u, v] of [[a - 0.34 * k, a], [b, b + 0.34 * k]] as const) p.ink(brick, M.brick, { line: 2 }).box(u, v, -1.5 * k, top, 0, 0.18, "b");
    p.ink(s("#d08a55"), M.brick, { line: 2 }).box(a - 0.42 * k, b + 0.42 * k, top, top + 0.14, 0, 0.24, "b"); p.ink(s("#2f7f86")).face(a, b, -1.5 * k, -1.06 * k, 0.05); p.ink(W.sky, M.tin, { line: 0 }).face(a + 0.2 * k, a + 0.7 * k, -1.12 * k, -1.08 * k, 0.06).face(a + 0.8 * k, a + 1.1 * k, -1.24 * k, -1.2 * k, 0.06);
    p.ink(s("#c9a878"), M.iron, { line: 1 }).rod((a + b) / 2, top + 0.1, 0.1, (a + b) / 2, 0.3 * k, 0.1, 0.018); p.ink(W.clay).lathe([[0.04, 0], [0.18, 0.1], [0.2, 0.22], [0.09, 0.34], [0.13, 0.4]].map(([r, h]): Pt => [r! * k, h! * k]), (a + b) / 2, -0.1 * k, 0.1, 9, true);
    wall(6.2, 8.2, 1.7, 3.3, worn, 0.06); wall(7.6, 8.7, 2.2, 0.9, brick, 0.16);
    // Jars with black bands, one of them tipped over.
    const jar = (u: number, h: number, paint: string) => { const q = h * k; p.ink(paint).lathe([[0.1 * q, 0], [0.3 * q, 0.2 * q], [0.4 * q, 0.5 * q], [0.3 * q, 0.82 * q], [0.17 * q, 0.92 * q], [0.24 * q, q]], u * k, 0, 0.08, 11, true); p.ink(dark, M.paint, { line: 0 }); for (const [r, m, n] of [[0.386, 0.4, 0.44], [0.408, 0.5, 0.53], [0.392, 0.6, 0.64]] as const) p.lathe([[r * q, m * q], [r * q, n * q]], u * k, 0, 0.08, 11, true); };
    jar(3.72, 0.84, W.clay); jar(6.62, 1.5, s("#c9774a")); jar(7.42, 1.05, s("#b8653c")); jar(9.1, 0.72, s("#cf8a5a"));
    p.ink(W.clay); tube(p, [5.96 * k, 0.17 * k, 0.12], [6.2 * k, 0.17 * k, 0.12], 0.08 * k, 0.17 * k, 9); tube(p, [6.2 * k, 0.17 * k, 0.12], [6.34 * k, 0.17 * k, 0.12], 0.17 * k, 0.07 * k, 9);
    seal(p, 9.72 * k, 0.24 * k, 0.03, 1.72 * k);
    // A child's cart, and beads off their string.
    p.at(12.1 * k, 0, 0.1, 0, () => { p.ink(W.clay); for (const u of [-0.3, 0.12]) disc(p, u * k, 0.17 * k, 0.06, 0.17 * k, 0.05, 11); p.ink(s("#d08a55"), M.iron).rod(-0.5 * k, 0.24 * k, 0.05, 0.86 * k, 0.26 * k, 0.05, 0.03).rod(-0.46 * k, 0.24 * k, 0.05, -0.46 * k, 0.56 * k, 0.05, 0.025).rod(0.3 * k, 0.24 * k, 0.05, 0.3 * k, 0.56 * k, 0.05, 0.025).rod(-0.46 * k, 0.54 * k, 0.05, 0.3 * k, 0.54 * k, 0.05, 0.02); p.ink(s("#c9774a")); cut(p, ([[0.5, 0], [0.56, 0.3], [0.5, 0.42], [0.62, 0.52], [0.98, 0.46], [1.1, 0.56], [1.2, 0.5], [1.12, 0.36], [1.04, 0], [0.96, 0], [0.92, 0.24], [0.66, 0.24], [0.6, 0]] as Pt[]).map(([u, v]): Pt => [u * k, v * k]), 0.02, 0.1); });
    p.ink(s("#c8412c")); for (let i = 0; i < 11; i++) ball(p, (8.9 + i * 0.1) * k, (1.02 + 0.16 * sin(i * 0.7 + 1)) * k, 0.12, 0.052 * k, 0.045 * k, 6);
    void cyl;
  });
}

/** Coiled shells, as they lie in every bed of old sea floor. */
export function ammonite(p: Press, x: number, y: number, z: number, k: number, turn = 0) {
  p.ink(s("#d8bf95"), M.paint, { line: 1 });
  for (let i = 0; i < 30; i++) { const t = i * 0.4, a = 0.04 + t * 0.05, b = 0.04 + (t + 0.4) * 0.05; p.rod(x + a * k * cos(t + turn), y + a * k * sin(t + turn), z, x + b * k * cos(t + 0.4 + turn), y + b * k * sin(t + 0.4 + turn), z, (0.036 + t * 0.0072) * k); }
}
