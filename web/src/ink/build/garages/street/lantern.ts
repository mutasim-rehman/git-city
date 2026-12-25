import { awning, jharoka } from "../../facade";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, abs, archWindow, ball, bayLamps, bays, block, board, cable, cat, chest, circle, cos, cut, disc, disc2, doors, fire, framed, hole, hood, marked, onBack, onSide,
  paint, person, plankBench, poster, rail, reveal, ropeBed, shelfOf, sin, star, tools, topiary, tube, tyreStack, upright, wall, type Level, type Press, type Pt, type Street, type V3,
} from "./common";

/**
 * Lantern Lane Autos: where the taxi men of the old quarter keep their cars and their
 * kettle. A tall old house with three carved bays, and a timber garage leaning on it
 * under a roof where people sleep, dry their washing and fly pigeons.
 */
const W0 = WALLS.lantern, OCHRE = paint("#dc9a4c"), PEACOCK = paint("#22607a"), OXBLOOD = paint("#96392f"), TILE = paint("#a8462f"), TIMBER = paint("#7a4a2e"), YELLOW = paint("#f2b62f"), BLACK = paint("#26262b"), CREAM = C.cream;
const GLASS = ["#ff9c42", "#e8483a", "#ffc94f", "#2fb0a4", "#e85a8a", "#5a86d8"].map(paint);
const DECK = 7.4, HEAD = 4.9, WL = 11.1, EAVE = 14.35, H = 3.2, D = 3.3;

/** Coloured glass in a brass frame, hung from y + 0.7k. 0 is a pear, 1 a drum. */
function lamp(p: Press, x: number, y: number, z: number, k: number, light: string, kind: number, d: Level) {
  const o = (l: Pt[]) => l.map(([r, h]): Pt => [r * k, h * k]), n = d > 1 ? 6 : 5;
  p.ink(light, M.lamp, { phase: 8, line: 1 }).lathe(o(kind ? [[0.22, -0.4], [0.32, -0.28], [0.32, 0.2], [0.2, 0.36]] : d > 1 ? [[0.1, -0.36], [0.31, -0.12], [0.34, 0.12], [0.16, 0.38]] : [[0.1, -0.34], [0.36, 0.04], [0.16, 0.38]]), x, y, z, n, false);
  p.ink(C.brass, M.iron, { line: 1 }).lathe(o(d > 1 ? [[0.26, 0.34], [0.1, 0.52], [0.02, 0.74]] : [[0.24, 0.34], [0.03, 0.66]]), x, y, z, n, false);
  if (d > 1) p.lathe(o([[0.02, -0.62], [0.17, -0.34]]), x, y, z, n, false);
}
/** Lanterns on a slack wire, no two neighbours alike. */
function strung(p: Press, a: V3, b: V3, sag: number, n: number, k: number, seed: number, d: Level) {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  p.ink(C.ink, M.iron, { line: 0 }); cable(p, Array.from({ length: d > 1 ? 9 : 5 }, (_, i) => at(i / (d > 1 ? 8 : 4))), 0.025);
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n), q = k * [1, 0.78, 1.15][(i + seed) % 3]!; lamp(p, x, y - 0.72 * q, z, q, GLASS[(i * 2 + seed) % 6]!, (i + seed) % 2, d); }
}
/** A bangla roof, bent like a bow: its eaves rise in the middle and come down at the corners. */
function swept(p: Press, hw: number, hd: number, y: number, rise: number, over: number, lift: number, ridge: number, d: Level) {
  const X = hw + over, Z = hd + over, n = [2, 4, 6][d]!, m = [2, 3, 4][d]!, low = y - 0.35;
  const at = (A: number, B: number, r: number, u: number, v: number, off = 0): V3 => [u * (A + (r - A) * v), low + (y + rise - low) * (1.42 * v - 0.42 * v * v) - lift * u * u * (1 - v) ** 1.5 + off, B * (1 - v)];
  for (const [yaw, A, B, r, a, b] of [[0, X, Z, ridge, hw, hd], [PI, X, Z, ridge, hw, hd], [PI / 2, Z, X, 0, hd, hw], [-PI / 2, Z, X, 0, hd, hw]] as const) p.at(0, 0, 0, yaw, () => {
    // The short sides meet the ridge at its ends, so they lean less.
    const e = yaw === 0 || yaw === PI, q = (u: number, v: number, off = 0): V3 => { const t = at(A, B, r, u, v, off); return e ? t : [t[0], t[1], B + (ridge - B) * v]; };
    const U = (i: number) => -1 + (2 * i) / n;
    p.ink(TILE, M.roof);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) p.quad(...q(U(i), j / m), ...q(U(i + 1), j / m), ...q(U(i + 1), (j + 1) / m), ...q(U(i), (j + 1) / m));
    if (!d) return;
    p.ink(TIMBER, M.plank, { hollow: 0.35 });
    for (let i = 0; i < n; i++) p.quad(...q(U(i + 1), 0, -0.2), ...q(U(i), 0, -0.2), U(i) * a, y - 0.12 - lift * U(i) ** 2 * 0.6, b, U(i + 1) * a, y - 0.12 - lift * U(i + 1) ** 2 * 0.6, b);
    p.ink(PEACOCK); for (let i = 0; i < n; i++) { const [f, g] = [q(U(i), 0), q(U(i + 1), 0)]; p.quad(f[0], f[1] - 0.26, f[2] + 0.02, g[0], g[1] - 0.26, g[2] + 0.02, g[0], g[1] + 0.05, g[2] + 0.02, f[0], f[1] + 0.05, f[2] + 0.02); }
    if (d < 2) return;
    // A carved edge, and the round tiles that cover the corners.
    p.ink(CREAM, M.paint, { line: 1 }); for (let i = 0; i < n * 2; i++) { const f = q(-1 + i / n, 0, -0.26), g = q(-1 + (i + 1) / n, 0, -0.26); p.quad(...f, (f[0] + g[0]) / 2, (f[1] + g[1]) / 2 - 0.3, f[2], ...g, ...g); }
    p.ink(OXBLOOD); for (let j = 0; j < m; j++) p.rod(...q(1, j / m, 0.06), ...q(1, (j + 1) / m, 0.06), 0.14);
    const tip = q(1, 0, 0); lamp(p, tip[0] - 0.12, tip[1] - 1.0, tip[2] - 0.12, 0.8, GLASS[yaw === 0 ? 1 : 3]!, 0, d);
  });
  return y + rise;
}

/** Eight painted things a driver never gets tired of. The picture is about 1 wide. */
function motif(p: Press, kind: number, x: number, y: number, z: number, k: number) {
  const at = (l: Pt[]) => l.map(([a, b]): Pt => [x + a * k, y + b * k]), f = (c: string, l: Pt[], e = 0) => p.ink(c, M.paint, { line: 1 }).flat(at(l), z + e * 0.02), dot = (c: string, a: number, b: number, r: number, e: number, n = 8) => f(c, circle(a, b, r, n), e);
  if (kind % 5 === 0) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, q = (r: number, t: number): Pt => [cos(a + t) * r, sin(a + t) * r]; f(i % 2 ? YELLOW : CREAM, [q(0.1, 0), q(0.36, -0.36), q(0.52, 0), q(0.36, 0.36)], i % 2); } dot(C.red, 0, 0, 0.17, 2); }
  else if (kind % 5 === 1) { f(CREAM, [[-0.62, 0], [-0.3, -0.26], [0, -0.34], [0.3, -0.26], [0.62, 0], [0.3, 0.26], [0, 0.34], [-0.3, 0.26]]); dot(C.teal, 0, 0, 0.28, 1, 10); dot(BLACK, 0, 0, 0.14, 2); dot(CREAM, 0.08, 0.1, 0.05, 3, 5); }
  else if (kind % 5 === 2) {
    for (let i = 0; i < 7; i++) { const a = 0.35 + i * 0.4, q = (r: number, t: number): Pt => [0.08 + cos(a + t) * r, -0.2 + sin(a + t) * r]; f(i % 2 ? C.teal : C.leaf, [q(0.1, 0), q(0.6, -0.17), q(0.72, 0), q(0.6, 0.17)], i % 2); dot(YELLOW, ...q(0.58, 0), 0.07, 2, 6); }
    p.ink(PEACOCK, M.paint, { line: 1 }); cut(p, at([[-0.26, -0.44], [0.2, -0.44], [0.26, -0.16], [0.04, 0.02], [-0.02, 0.36], [-0.14, 0.44], [-0.3, 0.32], [-0.17, 0.28], [-0.2, -0.02], [-0.34, -0.2]]), z, z + 0.07);
  }
  else if (kind % 5 === 3) { f(paint("#7fb7c4"), [[-0.6, -0.4], [0.6, -0.4], [0.6, 0.42], [-0.6, 0.42]]); dot(C.orange, 0.3, 0.2, 0.15, 1); f(C.indigo, [[-0.6, -0.12], [0.2, -0.12], [-0.2, 0.34]], 2); f(CREAM, [[-0.3, 0.2], [-0.2, 0.18], [-0.1, 0.2], [-0.2, 0.34]], 3); f(C.green, [[-0.1, -0.12], [0.6, -0.12], [0.34, 0.14]], 3); f(C.teal, [[-0.6, -0.4], [0.6, -0.4], [0.6, -0.12], [-0.6, -0.12]], 4); }
  else { f(C.red, [[0, -0.42], [0.44, 0.04], [0.42, 0.26], [0.22, 0.36], [0, 0.2], [-0.22, 0.36], [-0.42, 0.26], [-0.44, 0.04]]); f(CREAM, star(0, 0.02, 0.2, 5, 0.45), 1); for (const e of [-1, 1]) f(C.leaf, e > 0 ? [[0.3, -0.4], [0.62, -0.3], [0.5, -0.1]] : [[-0.3, -0.4], [-0.5, -0.1], [-0.62, -0.3]]); }
}

export const lantern: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  p.ink(paint("#b98d78"), M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
  p.at(W0.left[0], 0, W0.left[1], 0, house);
  behind();
  shed();
  terrace();
  bays(p, d, { floor: [paint("#b08a6c"), M.paving], wall: [paint("#d9a45c"), M.plaster], low: [PEACOCK, M.plank], ceil: [C.wood, M.plank], h: 6.8, dado: 1.6 });
  p.shine(-6.6, FL, 5.6, 8.5, 1, 0).shine(-0.6, FL, 5.4, 8, 0.8, 1).shine(5.6, FL, 5.6, 8.5, 0.9, 0).shine(-9.4, FL, 6.4, 6.5, 0.9, 0);
  if (!near) return;
  inside();
  tea();

  /* ---- the old house ---- */
  function house() {
    const arch = hole("segment", -0.6, 4.3, 0, 2.95, 0.65, fine ? 8 : 4);
    p.ink(OCHRE, M.plaster, { glow: 0.1 }); wall(p, -H, H, 0, EAVE, near ? [arch] : [], D);
    onSide(p, 1, H, 0, () => p.face(-D, D, 0, EAVE, 0)); onSide(p, -1, -H, 0, () => p.face(-D, D, 0, EAVE, 0)); onBack(p, -D, () => p.face(-H, H, 0, EAVE, 0));
    // Three carved rooms hung one over the other.
    for (const [i, w] of [3.9, 3.7, 3.5].entries()) p.at(0, 0, D, 0, () => { const y = 5.6 + i * 2.88; if (near) jharoka(p, 0, y, w, 2.82, 1.5 - i * 0.1, PEACOCK, CREAM, 7 + i * 4, fine); else p.ink(PEACOCK, M.slat).box(-w / 2, w / 2, y, y + 2.3, 0, 1.4, "b"); p.ink(PEACOCK, M.glass, { phase: LIT[i * 2]! }).quad(-0.9, y + 0.88, near ? 1.56 - i * 0.1 : 1.42, 0.9, y + 0.88, near ? 1.56 - i * 0.1 : 1.42, 0.9, y + 2.2, near ? 1.56 - i * 0.1 : 1.42, -0.9, y + 2.2, near ? 1.56 - i * 0.1 : 1.42, [0, 0, 3, 0, 3, 3, 0, 3]); });
    const top = swept(p, H, D, EAVE + 0.35, 3.9, 1.05, 1.15, 0.8, d);
    // A lamp room on the ridge. It was the first lantern in the lane.
    p.ink(PEACOCK).box(-1.0, 1.0, top - 0.5, top + 0.12, -0.62, 0.62, "d");
    p.ink(C.glow, M.lamp, { phase: 8 }).lathe([[0.62, top + 0.1], [0.7, top + 0.7], [0.62, top + 1.25]], 0, 0, 0, near ? 6 : 4, false);
    p.ink(OXBLOOD, M.tin).lathe(near ? [[0.98, top + 1.2], [0.6, top + 1.6], [0.2, top + 2.1], [0.04, top + 2.7]] : [[0.95, top + 1.2], [0.04, top + 2.5]], 0, 0, 0, near ? 6 : 4, false);
    big();
    if (!near) { p.ink(PEACOCK).face(-2.75, 1.55, 1.3, 3.4, D + 0.03).ink(C.crimson, M.cloth).quad(-3.1, 3.6, D + 1.9, 1.9, 3.6, D + 1.9, 1.9, 4.55, D, -3.1, 4.55, D).ink(OXBLOOD).box(-2.7, 1.7, 0, 1.3, D, D + 0.9, "bd"); return; }
    p.ink(C.brass); ball(p, 0, top + 2.5, 0, 0.16, 0.16, 6);
    // Bands of painted flowers mark the storeys, and brick shows at the corners.
    p.ink(CREAM); for (const y of [4.72, 13.75]) p.box(-H - 0.08, H + 0.08, y, y + 0.34, -D, D + 0.12, "b");
    p.ink(C.brick, M.brick); for (const e of [-1, 1]) p.box(e < 0 ? -H - 0.05 : H - 0.42, e < 0 ? -H + 0.42 : H + 0.05, 0, 13.7, D - 0.4, D + 0.07, "bud");
    if (fine) { p.ink(OXBLOOD, M.paint, { line: 1 }); for (let i = 0; i < 15; i++) p.flat(star(-H + 0.22 + i * 0.426, 4.89, 0.13, 4, 0.45), D + 0.14).flat(star(-H + 0.22 + i * 0.426, 13.92, 0.13, 4, 0.45), D + 0.14); }
    onSide(p, 1, H, 0, picture);
    onSide(p, -1, -H, 0, () => { for (const [i, y] of (fine ? [2.0, 6.4, 10.2] : [6.4, 10.2]).entries()) for (const x of fine ? [-1.4, 1.4] : [1.4]) framed(p, x, y, 1.3, 2.1, 0, { trim: CREAM, wood: PEACOCK, phase: x > 0 ? LIT[i]! : 5 + i, shut: PEACOCK }); });
    onBack(p, -D, () => { for (const x of [-1.4, 1.4]) framed(p, x, 11, 1.2, 1.9, 0, { trim: CREAM, wood: PEACOCK, phase: x > 0 ? 66 : 9 }); });
    // The tea room: a deep arch with a light on in it.
    const zb = D - 2.7, l = -0.6 - 2.15, r = -0.6 + 2.15;
    p.ink(OCHRE, M.plaster, { hollow: 0.2, glow: 0.2 }); reveal(p, arch, D - 0.5, D, false); p.ink(CREAM, M.ring); hood(p, arch, 0.36, D, D + 0.1, 0);
    p.ink(paint("#2f8078"), M.plaster, { glow: 0.55, hollow: 0.1 }).face(l - 0.2, r + 0.2, 0, 4, zb); p.at(l - 0.2, 0, D - 1.4, PI / 2, () => p.face(-1.3, 1.3, 0, 4, 0)); p.at(r + 0.2, 0, D - 1.4, -PI / 2, () => p.face(-1.3, 1.3, 0, 4, 0));
    p.ink(C.wood, M.plank, { glow: 0.4, hollow: 0.3 }).slab(l - 0.2, r + 0.2, zb, D, 3.7, true).ink(C.clay, M.paving).slab(l - 0.2, r + 0.2, zb, D, FL);
    doors(p, 2.42, FL, 0.95, 3.3, D, OXBLOOD, CREAM, d, true);
  }

  /** The great lantern at the corner. You can see it from the mosque gate. */
  function big() {
    const x = -2.75, z = D + 2.35, y = 8.3, k = 2.05, n = near ? 8 : 5, side: Pt[] = near ? [[0.24, -0.62], [0.46, -0.36], [0.5, 0.04], [0.42, 0.4], [0.26, 0.6]] : [[0.24, -0.62], [0.5, 0], [0.26, 0.6]], o = (l: Pt[]) => l.map(([r, h]): Pt => [r * k, h * k]);
    p.ink(C.ink, M.iron).rod(x, 11.05, D, x, 11.05, z + 0.5, 0.1).rod(x, y + 1.15 * k, z, x, 11.05, z, 0.05);
    for (let j = 1; j < side.length; j++) p.ink(j % 2 ? GLASS[0]! : GLASS[1]!, M.lamp, { phase: 8 }).lathe(o([side[j - 1]!, side[j]!]), x, y, z, n, false);
    p.ink(C.brass, M.iron).lathe(o(near ? [[0.36, 0.56], [0.38, 0.64], [0.2, 0.78], [0.14, 0.92], [0.18, 1.0], [0.03, 1.16]] : [[0.36, 0.56], [0.03, 1.14]]), x, y, z, n, false).lathe(o([[0.02, -1.0], [0.12, -0.82], [0.05, -0.74], [0.3, -0.6]]), x, y, z, n, false);
    if (!near) return;
    p.ink(C.brass, M.iron, { line: 1 });
    if (fine) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; for (let j = 1; j < side.length; j++) p.rod(x + side[j - 1]![0] * k * 1.02 * sin(a), y + side[j - 1]![1] * k, z + side[j - 1]![0] * k * 1.02 * cos(a), x + side[j]![0] * k * 1.02 * sin(a), y + side[j]![1] * k, z + side[j]![0] * k * 1.02 * cos(a), 0.05); }
    p.lathe(o([[0.5, -0.02], [0.55, 0.04], [0.5, 0.1]]), x, y, z, n, false);
    // Wrought iron in one long curl.
    p.ink(C.ink, M.iron); cable(p, Array.from({ length: fine ? 9 : 4 }, (_, i): V3 => { const t = (i / (fine ? 8 : 3)) * (PI / 2); return [x, 9.0 + 2.0 * sin(t), D + 2.1 * (1 - cos(t))]; }), 0.08);
    if (fine) { cable(p, Array.from({ length: 13 }, (_, i): V3 => { const t = i * 0.62, r = 0.56 - i * 0.036; return [x, 10.35 + r * sin(t), D + 0.72 + r * cos(t)]; }), 0.045); p.ink(C.crimson, M.cloth); p.lathe(o([[0.03, -1.0], [0.09, -1.1], [0.11, -1.42], [0.02, -1.42]]), x, y, z, 6, false); }
  }

  /** Painted on the wall by the man who letters the trucks: a taxi and the rising sun. */
  function picture() {
    const x0 = -2.85, x1 = 2.7, y0 = 8.15, y1 = 12.9, cx = -0.1, cy = 9.5, z = 0.06;
    p.ink(OXBLOOD).box(x0 - 0.14, x1 + 0.14, y0 - 0.14, y1 + 0.14, 0, 0.05, "b").ink(paint("#f0c263"), M.paint, { glow: 0.12 }).face(x0, x1, y0, y1, z);
    const n = fine ? 9 : 5, edge = (a: number): Pt => { const c = cos(a), q = sin(a), t = Math.min(abs(c) < 1e-3 ? 99 : (c > 0 ? x1 - cx : cx - x0) / abs(c), abs(q) < 1e-3 ? 99 : (y1 - cy) / q); return [cx + c * t, cy + q * t]; };
    p.ink(paint("#d9632f"), M.paint, { line: 1, glow: 0.12 });
    for (let i = 0; i < n; i++) { const a = ((i * 2 + 0.5) / (n * 2)) * PI + 0.001, b = ((i * 2 + 1.5) / (n * 2)) * PI; const u = edge(a), v = edge(b), corner: Pt[] = abs(u[1] - v[1]) > 0.01 && abs(u[0] - v[0]) > 0.01 ? [[u[0] > cx ? x1 : x0, y1]] : []; p.flat([[cx, cy], u, ...corner, v], z + 0.02); }
    p.ink(C.crimson, M.paint, { line: 1 }).flat(circle(cx, cy + 0.5, 1.75, fine ? 20 : 10), z + 0.04); p.ink(PEACOCK, M.paint, { line: 1 }).face(x0, x1, y0, 8.95, z + 0.07);
    if (fine) { p.ink(CREAM, M.paint, { line: 1 }); for (let i = 0; i < 5; i++) p.face(x0 + 0.3 + i * 1.1, x0 + 0.95 + i * 1.1, 8.42, 8.54, z + 0.09); }
    // Bonnet to the street, as if it were about to leave.
    const k = 0.56, at = (l: Pt[]) => l.map(([a, b]): Pt => [cx + a * k, 8.62 + b * k]);
    p.ink(YELLOW, M.paint); cut(p, at([[-1.6, 2.1], [2.9, 2.1], [2.4, 3.0], [1.3, 3.5], [-0.5, 3.5], [-1.1, 3.1]]), z + 0.06, z + 0.11);
    p.ink(BLACK, M.paint); cut(p, at([[-4.2, 0.6], [4.1, 0.6], [4.2, 1.5], [3.4, 2.2], [-1.7, 2.24], [-3.6, 1.9], [-4.2, 1.4]]), z + 0.06, z + 0.13);
    p.ink(paint("#9fc7c4"), M.paint, { line: 1 }); p.flat(at([[-1.15, 2.26], [0.5, 2.26], [0.5, 3.24], [-0.4, 3.24], [-0.8, 3.0]]), z + 0.13).flat(at([[0.75, 2.26], [2.35, 2.26], [2.05, 2.88], [1.25, 3.24], [0.75, 3.24]]), z + 0.13);
    for (const a of [-2.6, 2.5]) { const [q] = at([[a, 0.55]]); p.ink(paint("#3a3a42")); disc(p, q![0], q![1], z + 0.13, 0.95 * k, 0.03, fine ? 14 : 8); p.ink(CREAM); disc(p, q![0], q![1], z + 0.16, 0.5 * k, 0.02, 8); }
    if (!fine) return;
    p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); const [q] = at([[-3.85, 1.5]]); disc(p, q![0], q![1], z + 0.13, 0.17, 0.03, 8); p.ink(CREAM, M.paint, { line: 1 }).flat(at([[-3.9, 0.95], [3.9, 0.95], [3.9, 1.12], [-3.9, 1.12]]), z + 0.15); p.ink(C.red); cut(p, at([[0, 3.5], [1.1, 3.5], [1.0, 4.0], [0.1, 4.0]]), z + 0.06, z + 0.13);
  }

  /** The lower rooms at the back, with the water tank and a second roof to sit on. */
  function behind() {
    const [x, z, hw, hd, h] = W0.rear;
    p.ink(paint("#c98350"), M.brick); block(p, W0.rear);
    if (!near) return;
    p.ink(CREAM, M.block).box(x - hw - 0.1, x + hw + 0.1, h - 0.3, h, z - hd - 0.1, z + hd, "f");
    rail(p, x - hw, z + hd, x - hw, z - hd, h, 0.9, PEACOCK, 1, "jali"); rail(p, x + hw, z - hd, x + hw, z + hd, h, 0.9, PEACOCK, 1, "jali"); rail(p, x - hw, z - hd, x + hw, z - hd, h, 0.9, PEACOCK, 1, "jali");
    p.ink(paint("#3a6f8c")).lathe([[0.95, h + 0.5], [1.0, h + 1.3], [0.95, h + 2.1], [0.4, h + 2.4], [0.36, h + 2.55], [0.02, h + 2.6]], x - 1.5, 0, z - 0.6, fine ? 12 : 7, fine); p.ink(C.stone, M.block).box(x - 2.5, x - 0.5, h, h + 0.5, z - 1.5, z + 0.3, "d");
    onBack(p, -8, () => { for (const u of [4.9, 7.9]) for (const y of [1.6, 5.7]) framed(p, u, y, 1.3, 2.1, 0, { trim: CREAM, wood: PEACOCK, phase: y > 3 ? 101 : 6, shut: PEACOCK }); for (const u of [-6.4, -2.2]) archWindow(p, "segment", u, 2, 2.2, 1.8, 0.5, 0, PEACOCK, CREAM, M.ring, d, 136); });
    onSide(p, 1, x + hw, z, () => doors(p, 0.2, DECK, 1.5, 2.7, 0, PEACOCK, CREAM, 1, true));
    onSide(p, -1, x - hw, z, () => framed(p, 0, 5.4, 1.4, 2.2, 0, { trim: CREAM, wood: PEACOCK, phase: 171, shut: PEACOCK }));
  }

  /* ---- the timber garage ---- */
  function shed() {
    onSide(p, 1, 9.6, -2.4, () => p.ink(C.brick, M.brick).face(-5.6, 5.6, 0, DECK - 0.6, 0)); onBack(p, -8, () => p.ink(C.brick, M.brick).face(-9.6, 3.2, 0, DECK - 0.6, 0));
    p.ink(OXBLOOD, M.plank); wall(p, -3.2, 9.6, 0, DECK - 0.6, [hole("flat", 0.2, 6.1, 0, HEAD, 0), hole("flat", 6.475, 5.15, 0, HEAD, 0)], FRONT);
    // A black and yellow beam, as on the side of every cab in the city.
    const y0 = DECK - 0.62, z1 = FRONT + 0.85;
    p.ink(BLACK).box(-3.2, 9.9, y0, DECK, FRONT - 0.2, z1, "bd"); p.ink(TIMBER, M.plank, { hollow: 0.4 }).slab(-3.2, 9.9, FRONT, z1, y0, true);
    const n = fine ? 42 : near ? 21 : 7, s = 13.1 / n, h = near ? 2 : 1;
    p.ink(YELLOW, M.paint, { line: 1 }); for (let j = 0; j < h; j++) for (let i = j % 2; i < n; i += 2) p.face(-3.2 + i * s, -3.2 + (i + 1) * s, y0 + (j * 0.62) / h, y0 + ((j + 1) * 0.62) / h, z1 + 0.015);
    if (!near) return void p.ink(C.crimson).box(-1.9, 8.8, 5.2, 6.5, FRONT, FRONT + 0.1, "b");
    onSide(p, 1, 9.9, 3.6, () => { p.ink(YELLOW, M.paint, { line: 1 }); for (const [a, b] of [[-0.45, 0], [0, 1], [0.15, 0]] as const) p.face(a, a + 0.3, y0 + b * 0.31, y0 + (b + 1) * 0.31, 0.015); });
    p.ink(TIMBER, M.plank, { hollow: 0.2 }); if (fine) for (let i = 0; i < 15; i++) p.box(-3.02 + i * 0.89, -2.8 + i * 0.89, y0 - 0.2, y0, FRONT, z1 - 0.12, "bu");
    p.ink(TIMBER, M.plank, { hollow: 0.3 }).slab(-2.85, 3.25, FRONT - 0.68, FRONT, HEAD, true).slab(3.9, 9.05, FRONT - 0.68, FRONT, HEAD, true); p.ink(YELLOW).box(-3.2, 9.65, HEAD - 0.02, HEAD + 0.2, FRONT, FRONT + 0.12, "b");
    // Turned posts with wings under the lintel.
    for (const [i, [a, b]] of ([[-3.2, -2.83], [3.23, 3.92], [9.03, 9.66]] as const).entries()) {
      const m = (a + b) / 2; p.ink(OXBLOOD, M.plank).box(a, b, 0.9, HEAD, FRONT - 0.7, FRONT + 0.1, "bdu"); p.ink(C.stone, M.block).box(a - 0.03, b + 0.03, 0, 0.9, FRONT - 0.74, FRONT + 0.16, "bd");
      p.ink(YELLOW); for (const y of [1.0, 2.55, 3.55]) p.box(a - 0.04, b + 0.04, y, y + 0.14, FRONT - 0.72, FRONT + 0.15, "b");
      for (const [e, X] of [[-1, a], [1, b]] as const) { if ((i === 0 && e < 0) || (i === 2 && e > 0)) continue; p.ink(PEACOCK); const o: Pt[] = [[0, HEAD - 1.35], [0.16, HEAD - 1.1], [0.2, HEAD - 0.7], [0.5, HEAD - 0.52], [0.62, HEAD - 0.26], [1.0, HEAD - 0.2], [1.05, HEAD], [0, HEAD]]; cut(p, o.map(([u, v]): Pt => [X + e * u, v]), FRONT - 0.34, FRONT - 0.1); }
      if (fine) { p.ink(CREAM, M.paint, { line: 1 }); for (const y of [1.45, 1.95, 3.12, 4.1]) p.flat(star(m, y + 0.1, min3(b - a), 4, 0.5), FRONT + 0.115); }
      lamp(p, m, 4.0, FRONT + 0.75, 0.95, GLASS[[2, 1, 0][i]!]!, i % 2, d); p.ink(C.ink, M.iron).rod(m, 4.72, FRONT + 0.1, m, 4.72, FRONT + 0.8, 0.045);
    }
    board(p, out, "lantern", 3.45, 5.88, FRONT + 0.03, 10.6, YELLOW, 0.14);
    onSide(p, 1, 9.6, -2.4, () => { for (const x of [-3.4, 0.2]) archWindow(p, "segment", x, 1.9, 2.0, 2.0, 0.5, 0, PEACOCK, CREAM, M.ring, d, 206); });
  }
  function min3(w: number) { return Math.min(0.2, w * 0.4); }

  /* ---- the roof ---- */
  function terrace() {
    p.ink(paint("#c98f62"), M.yard).slab(-3.2, 9.8, -8.05, FRONT + 0.8, DECK - 0.02);
    p.ink(C.brick, near ? M.jali : M.brick).box(9.5, 9.75, DECK, DECK + 1.1, -8, FRONT - 0.2, "d").box(-3.2, 9.75, DECK, DECK + 1.1, -8.05, -7.8, "d");
    cab();
    loft();
    // Panels from the crowns of old trucks make the front rail.
    const tint = [C.crimson, PEACOCK, C.green, C.indigo, OXBLOOD], z = FRONT + 0.5;
    for (let i = 0; i < 6; i++) {
      const w = 1.42, x = i < 5 ? -2.45 + i * w : 9.12, l = x - w / 2 + 0.03, r = x + w / 2 - 0.03, y = DECK + 0.02;
      const o: Pt[] = near ? [[l, y], [r, y], [r, y + 1.25], [x + 0.42, y + 1.36], [x + 0.2, y + 1.58], [x, y + 1.86], [x - 0.2, y + 1.58], [x - 0.42, y + 1.36], [l, y + 1.25]] : [[l, y], [r, y], [r, y + 1.25], [x, y + 1.8], [l, y + 1.25]];
      p.ink(near ? YELLOW : tint[i % 5]!).plate(o, z - 0.12, z, near, x, y + 0.7);
      if (!near) continue;
      p.ink(tint[i % 5]!).plate(o.map(([a, b]): Pt => [x + (a - x) * 0.87, y + 0.72 + (b - y - 0.72) * 0.87]), z, z + 0.05, false, x, y + 0.7);
      if (fine) motif(p, i, x, y + 0.72, z + 0.06, 0.88);
      if (fine) p.ink(C.brass).lathe([[0.1, y + 1.84], [0.02, y + 2.16]], x, 0, z - 0.06, 5, false);
    }
    if (!near) return;
    // Washing between the house and the mast, and lanterns over all of it.
    const mast: V3 = [9.62, 11.9, FRONT + 0.35];
    p.ink(PEACOCK, M.iron).rod(mast[0], DECK, mast[2], mast[0], mast[1] + 0.2, mast[2], 0.1); p.ink(C.brass); ball(p, mast[0], mast[1] + 0.35, mast[2], 0.18, 0.24, 6);
    strung(p, [-3.15, 13.3, FRONT + 0.3], [mast[0], mast[1], mast[2]], 1.4, fine ? 10 : 6, 1.05, 0, d);
    p.ink(PEACOCK, M.iron).rod(4.5, DECK, FRONT, 4.5, 10.9, FRONT, 0.07); strung(p, [-3.15, 11.3, FRONT + 0.2], [4.5, 10.8, FRONT], 0.7, fine ? 6 : 4, 0.9, 3, d);
    if (!fine) return;
    p.ink(C.pale).rod(3.1, DECK, -1.4, 3.1, WL + 0.2, -1.4, 0.07); p.ink(C.cream, M.iron, { line: 0 }).rod(-3.2, WL, -1.2, 3.1, WL, -1.4, 0.025);
    for (const [i, [a, b, h]] of ([[-2.8, -1.5, 1.9], [-1.4, -0.6, 1.1], [-0.4, 1.0, 2.1], [1.15, 1.75, 0.95], [1.85, 2.85, 1.6]] as const).entries()) { p.ink([C.rose, CREAM, YELLOW, C.teal, C.crimson][i]!, M.cloth, { phase: i % 2 }); const u = i % 2 ? 2 : 0; for (const e of [0, 1]) { const s: V3[] = [[a, WL - h, -1.12 + 0.1 * i % 0.3], [b, WL - h * 0.96, -1.3], [b, WL, -1.3], [a, WL, -1.3]]; if (e) p.quad(...s[1]!, ...s[0]!, ...s[3]!, ...s[2]!, [u, 0, 0, 0, 0, 1, u, 1]); else p.quad(...s[0]!, ...s[1]!, ...s[2]!, ...s[3]!, [0, 0, u, 0, u, 1, 0, 1]); } }
    p.at(0, DECK, 0, 0, () => ropeBed(p, out, -0.8, 1.2, 0.12, d, 5, 1));
    person(p, out, 2.3, DECK, 2.7, 0.35, 91, 8, "kameez"); topiary(p, -2.6, 2.6, 1.0, C.clay, d, false, C.leaf, DECK); topiary(p, 3.5, 2.9, 1.1, C.clay, d, false, C.leaf, DECK);
  }

  /** The first taxi of the house. It ran for forty years and now it has the best view in the lane. */
  function cab() {
    const X = 6.35, k = 0.86;
    p.ink(TIMBER, M.plank).box(X - 1.5, X + 1.5, DECK, DECK + 0.4, -2.6, FRONT + 0.5, "d");
    p.at(X, DECK + 0.1, 0.6, -PI / 2, () => {
      const o = (l: Pt[]) => l.map(([a, b]): Pt => [a * k, b * k]), g = 1.72 * k;
      p.ink(BLACK); cut(p, o([[-4.0, 0.7], [3.95, 0.7], [4.05, 1.3], [3.9, 1.8], [3.4, 2.0], [1.5, 2.1], [-2.4, 2.1], [-3.7, 1.8], [-4.1, 1.2]]), -g, g);
      p.ink(YELLOW); cut(p, o([[-2.4, 2.08], [1.6, 2.08], [0.9, 3.0], [0.3, 3.22], [-1.2, 3.22], [-1.9, 2.9]]), -g * 0.84, g * 0.84);
      p.ink(paint("#8fbac0"), M.glass, { phase: 5 }).quad(1.6 * k, 2.16 * k, 1.28 * k, 1.6 * k, 2.16 * k, -1.28 * k, 0.98 * k, 2.98 * k, -1.16 * k, 0.98 * k, 2.98 * k, 1.16 * k, [0, 0, 2, 0, 2, 1, 0, 1]);
      p.ink(C.glow, M.lamp, { phase: 8 }).box(-0.7 * k, -0.1 * k, 3.22 * k, 3.72 * k, -0.62 * k, 0.62 * k, "d");
      if (!near) return;
      for (const e of [0, PI]) p.at(0, 0, 0, e, () => {
        const f = e ? -1 : 1, m = (l: Pt[]) => o(l.map(([a, b]): Pt => [a * f, b]));
        p.ink(paint("#8fbac0"), M.paint, { line: 1 }).flat(m([[-1.9, 2.2], [-0.5, 2.2], [-0.5, 3.06], [-1.15, 3.06], [-1.66, 2.84]]), g * 0.84 + 0.02).flat(m([[-0.3, 2.2], [1.3, 2.2], [0.74, 2.9], [0.24, 3.06], [-0.3, 3.06]]), g * 0.84 + 0.02);
        p.ink(YELLOW, M.paint, { line: 1 }).flat(m([[-3.9, 1.5], [3.9, 1.5], [3.9, 1.72], [-3.9, 1.72]]), g + 0.015);
        for (const a of [-2.5, 2.5]) if (fine) upright(p, a * k * f, 0.72 * k, g - 0.06, 0, 0.72 * k, CREAM, 10, false); else { p.ink(BLACK); disc(p, a * k * f, 0.72 * k, g, 0.72 * k, 0.05, 7); }
      });
    });
    if (!near) return;
    // Its face looks down at the street.
    p.at(X, DECK + 0.1, 0.6 + 3.98 * k, 0, () => {
      p.ink(C.steel, M.iron).box(-1.62 * k, 1.62 * k, 0.72 * k, 0.98 * k, -0.1, 0.3, ""); p.ink(CREAM, M.slat).box(-0.62 * k, 0.62 * k, 1.12 * k, 1.78 * k, -0.2, 0.1, "b"); p.ink(YELLOW).box(-0.5 * k, 0.5 * k, 0.68 * k, 1.0 * k, 0.3, 0.33, "b");
      for (const e of [-1, 1]) { p.ink(C.steel); disc(p, e * 1.12 * k, 1.42 * k, -0.1, 0.4 * k, 0.2, fine ? 12 : 7); p.ink(C.glow, M.lamp, { phase: 8 }); disc(p, e * 1.12 * k, 1.42 * k, 0.1, 0.3 * k, 0.04, fine ? 12 : 7); }
    });
    if (fine) { p.ink(C.crimson, M.cloth, { line: 1 }); cable(p, Array.from({ length: 7 }, (_, i): V3 => [X - 1.2 + i * 0.4, DECK + 1.72 - 0.34 * sin((i / 6) * PI), 4.14]), 0.11); cat(p, X + 0.7, DECK + 2.9, 0.4, 0.4, paint("#d98a3f")); }
  }

  /** Pigeons live higher than anybody. */
  function loft() {
    const x = 7.6, z = -5.6, y = DECK + 1.5;
    p.ink(paint("#3f8f7e"), near ? M.jali : M.paint, { phase: 20 }).box(x - 1.7, x + 1.7, y, y + 1.9, z - 1.2, z + 1.2, "d"); p.ink(YELLOW, M.tin).box(x - 2.0, x + 2.0, y + 1.9, y + 2.08, z - 1.5, z + 1.5, "");
    p.ink(C.wood); for (const e of [-1, 1]) for (const q of [-1, 1]) p.box(x + e * 1.5 - 0.1, x + e * 1.5 + 0.1, DECK, y + 1.9, z + q * 1.1 - 0.1, z + q * 1.1 + 0.1, "ud");
    if (!fine) return;
    p.rod(x - 2.6, y + 3.6, z, x + 2.6, y + 3.6, z, 0.05).rod(x - 1.4, y + 2, z, x - 1.4, y + 4.4, z, 0.06).rod(x + 1.4, y + 2, z, x + 1.4, y + 3.8, z, 0.05);
    for (const [i, u] of [-2.2, -0.8, -0.2, 0.7, 2.1].entries()) { p.ink([C.white, C.steel, C.white, C.stone, C.steel][i]!); p.at(x + u, y + 3.66, z, i % 2 ? 1.3 : -1.5, () => { p.lathe([[0.03, 0], [0.17, 0.14], [0.14, 0.3], [0.03, 0.4]], 0, 0, 0, 5, true).lathe([[0.03, 0.34], [0.1, 0.46], [0.02, 0.56]], 0, 0, 0.08, 5, true); }); }
  }

  /* ---- the bays ---- */
  function inside() {
    p.ink(TIMBER); for (const z of [-5.6, -2.8, 0]) p.box(-2.87, 9.1, 6.36, 6.75, z - 0.14, z + 0.14, "ulr");
    bayLamps(p, d, 6.6, OXBLOOD, 5.1, [[0.2, -4.6], [6.45, -1.2]]);
    for (const [i, [x, z]] of ([[-1.4, 1.2], [1.8, 1.4], [0.2, -0.6], [5.0, 1.3], [7.9, 1.2]] as const).entries()) { if (!fine && i !== 2 && i !== 4) continue; lamp(p, x, 5.35 + 0.25 * (i % 3), z, 0.95, GLASS[(i * 2 + 1) % 6]!, i % 2, d); if (fine) p.ink(C.ink, M.iron, { line: 0 }).rod(x, 6.0 + 0.25 * (i % 3), z, x, 6.8, z, 0.02); }
    if (!fine) return;
    marked(p, d, YELLOW);
    tools(p, -2.3, 1.2, 2.0, 4.0, -7.58, OXBLOOD, 8); shelfOf(p, -2.5, 2.9, 5.0, -7.58, 21); shelfOf(p, 4.4, 6.9, 4.1, -7.58, 25);
    tyreStack(p, 8.62, FL, -7.05, 0.46, 5, 3); chest(p, 4.3, -6.7, 0.05, PEACOCK, d);
    // Film posters, the oldest at the back, and a shelf of brass horns by the door.
    p.at(-2.86, 0, -2.4, PI / 2, () => {
      for (const [i, x] of [3.6, 1.55].entries()) poster(p, out, i ? 64 : 68, -x, 3.4, 0.03, 1.75, 2.6, OXBLOOD);
      p.ink(TIMBER, M.plank, { glow: 0.4 }).box(-0.2, 4.9, 3.1, 3.2, 0, 0.5, "b").ink(C.brass, M.paint, { glow: 0.4 }); for (let i = 0; i < 5; i++) { const x = 0.25 + i, r = 0.24 + 0.05 * (i % 3); tube(p, [x, 3.2 + r, 0.12], [x, 3.2 + r, 0.62], 0.05, r, 8); }
      p.ink(OXBLOOD, M.cloth, { line: 1, glow: 0.4 }); for (const i of [0, 2, 4]) disc(p, 0.25 + i, 3.44 + 0.05 * (i % 3), 0.06, 0.17, 0.1, 6);
    });
    person(p, out, 4.25, FL, 1.5, 0.25, 41, 4, "worker"); person(p, out, 3.6, FL, -4.4, 0.9, 43, 7, "worker");
  }

  /* ---- the tea stall ---- */
  function tea() {
    const [x, z, hw, hd, h] = W0.counter, zf = z + hd, L = x - hw, R = x + hw;
    p.ink(OXBLOOD, M.plank).box(L, R, 0, h - 0.12, z - hd, zf, "d"); p.ink(C.brass, M.iron).box(L - 0.08, R + 0.08, h - 0.12, h, z - hd - 0.1, zf + 0.08, "");
    p.at(W0.left[0], 0, FRONT, 0, () => awning(p, -0.6, 4.55, 5.0, 1.9, C.crimson, true, fine, 0));
    p.ink(C.glow, M.lamp, { phase: 8 }); for (const e of [-1, 1]) disc2(p, x + e * 1.2, 3.35, 2.4, 0.3, 0.12, 6);
    if (!fine) return;
    for (let i = 0; i < 5; i++) { const X = L + 0.46 + i * 0.92; p.ink(i % 2 ? YELLOW : PEACOCK, M.paint, { line: 1 }).box(X - 0.4, X + 0.4, 0.14, h - 0.24, zf, zf + 0.03, "b"); motif(p, i % 2 ? 4 : 0, X, 0.64, zf + 0.05, 0.62); }
    // Brass from Peshawar, and the kettle that gives the place its name for tea.
    samovar(L + 0.75, h, z, 1.0); kettle(x + 0.1, h, z - 0.05); fire(p, x + 0.1, h + 0.02, z - 0.05, 0.6, 0.3, 4);
    p.ink(CREAM); for (let i = 0; i < 7; i++) p.lathe([[0.07, 0], [0.11, 0.2], [0.02, 0.17]], R - 0.4 - (i % 4) * 0.27, h + (i > 3 ? 0.2 : 0), z + 0.1 + (i > 3 ? 0.02 : 0), 6, true);
    const zb = FRONT - 2.7; shelfOf(p, -8.95, -5.0, 2.0, zb, 31); shelfOf(p, -7.6, -5.0, 2.95, zb, 37);
    person(p, out, -6.1, FL, 2.6, 0.05, 81, 7, "elder"); person(p, out, -9.6, FL, 4.15, 1.3, 83, 2, "sadri"); person(p, out, -3.55, FL + 0.02, 4.1, -0.5, 84, 1, "kameez"); plankBench(p, -3.78, 3.98, 1.1, -0.5, TIMBER);
    cage(-3.75, 3.05, FRONT + 1.0);
  }
  function samovar(x: number, y: number, z: number, k: number) {
    const o = (l: Pt[]) => l.map(([a, b]): Pt => [a * k, b * k]);
    p.ink(C.brass).lathe(o([[0.28, 0], [0.32, 0.08], [0.18, 0.2], [0.36, 0.42], [0.46, 0.84], [0.36, 1.16], [0.2, 1.24], [0.14, 1.42], [0.14, 1.66], [0.22, 1.7], [0.03, 1.8]]), x, y, z, 11, true);
    p.ink(BLACK, M.iron); for (const e of [-1, 1]) cable(p, [[x + e * 0.42 * k, y + 0.98 * k, z], [x + e * 0.64 * k, y + 0.94 * k, z], [x + e * 0.62 * k, y + 0.66 * k, z], [x + e * 0.44 * k, y + 0.62 * k, z]], 0.04);
    p.ink(C.brass, M.iron).rod(x, y + 0.4 * k, z + 0.36 * k, x, y + 0.36 * k, z + 0.64 * k, 0.05).rod(x, y + 0.36 * k, z + 0.62 * k, x, y + 0.2 * k, z + 0.62 * k, 0.04);
  }
  function kettle(x: number, y: number, z: number) {
    p.ink(paint("#d9853f")).lathe([[0.3, 0.3], [0.44, 0.36], [0.5, 0.56], [0.42, 0.8], [0.2, 0.94], [0.06, 1.0], [0.08, 1.08], [0.02, 1.12]], x, y, z, 10, true); tube(p, [x + 0.42, y + 0.52, z], [x + 0.78, y + 0.9, z], 0.1, 0.05, 6);
    p.ink(BLACK, M.iron); cable(p, [0, 1, 2, 3, 4].map((i): V3 => [x + 0.36 * cos((i / 4) * PI), y + 0.84 + 0.46 * sin((i / 4) * PI), z]), 0.035);
  }
  /** The parrot knows every fare in the city. */
  function cage(x: number, y: number, z: number) {
    p.ink(C.ink, M.iron).rod(x, y + 1.55, FRONT, x, y + 1.55, z + 0.1, 0.04); p.ink(C.brass, M.iron, { line: 1 }).rod(x, y + 1.0, z, x, y + 1.55, z, 0.02);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI, u = x + 0.4 * cos(a), v = z + 0.4 * sin(a); p.rod(u, y, v, u, y + 0.7, v, 0.016).rod(u, y + 0.7, v, x, y + 1.05, z, 0.016); }
    p.ink(C.brass).lathe([[0.42, -0.08], [0.42, 0], [0.02, 0.01]], x, y, z, 9, false).lathe([[0.41, 0.66], [0.43, 0.7], [0.41, 0.74]], x, y, z, 9, false);
    p.ink(paint("#4f9a35")); ball(p, x, y + 0.38, z, 0.14, 0.22, 7); ball(p, x + 0.05, y + 0.62, z + 0.03, 0.11, 0.11, 6); p.ink(C.red); tube(p, [x + 0.13, y + 0.63, z + 0.06], [x + 0.22, y + 0.56, z + 0.08], 0.05, 0.01, 5);
  }
};
