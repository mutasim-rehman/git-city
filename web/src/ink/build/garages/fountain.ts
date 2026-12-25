import { seen } from "../../palette";
import { sow } from "../../nature/garden";
import { ridge } from "../backdrop";
import { extras, look, rnd } from "../facade";
import { W, ball, cat, cut, disc, plant, rug, tube, vase, type V3 } from "../fittings";
import { chhatri, dome, house } from "../house";
import { M, Press, archLine, hole, hood, reveal, wall, type Pt } from "../press";
import { bench, pots } from "../props";
import { CUT, FAR_X, LOW, billow, flock, ground, pigeon, roots, stroll, swim, type Place } from "./common";

/** Fountain Court: cars kept in an old garden house, early on a clear morning. */
const s = seen, { sin, cos, PI, floor, abs } = Math;
const SAND = s("#d9875a"), PALE = s("#f0dcb4"), TEAL = s("#2f7d84"), DEEP_WATER = s("#1f6f80");

/** Glazed panel: a cypress in a pointed arch, with a border of small squares. */
function tilePanel(p: Press, x: number, y: number, z: number, w: number, h: number, kind: number) {
  const paints = [s("#2c6b4a"), W.mustard, s("#b4573c"), s("#2f62a8")];
  p.ink(PALE, M.paint, { line: 1 }).face(x - w / 2, x + w / 2, y, y + h, z).ink([s("#2f62a8"), TEAL][kind % 2]!, M.paint, { line: 1 }).face(x - w / 2 + 0.16, x + w / 2 - 0.16, y + 0.16, y + h - 0.16, z + 0.01);
  p.ink(W.mustard, M.paint, { line: 0 }); const n = Math.round(w / 0.24), m = Math.round(h / 0.24); for (let i = 0; i < n; i++) for (const Y of [y + 0.08, y + h - 0.08]) p.flat(diamond(x - w / 2 + ((i + 0.5) * w) / n, Y, 0.055), z + 0.012); for (let j = 1; j < m - 1; j++) for (const X of [x - w / 2 + 0.08, x + w / 2 - 0.08]) p.flat(diamond(X, y + ((j + 0.5) * h) / m, 0.055), z + 0.012);
  const t = h - 0.62, arch = archLine("ogee", x, y + h * 0.62, w - 0.56, h * 0.24, 6); p.ink(s("#f6e6c2"), M.paint, { line: 1 }); const o: Pt[] = [...arch, [x + w / 2 - 0.28, y + 0.3], [x - w / 2 + 0.28, y + 0.3]]; let a = 0; o.forEach(([u, v], i) => { const [U, V] = o[(i + 1) % o.length]!; a += u * V - U * v; }); p.flat(a < 0 ? [...o].reverse() : o, z + 0.02);
  // The tree, with a flower on each side.
  p.ink(paints[0]!, M.paint, { line: 1 }).flat([[x - 0.05, y + 0.36], [x + 0.05, y + 0.36], [x + 0.06, y + 0.62], [x + w * 0.15, y + 0.9], [x + w * 0.12, y + t * 0.62], [x, y + t], [x - w * 0.12, y + t * 0.62], [x - w * 0.15, y + 0.9], [x - 0.06, y + 0.62]], z + 0.03);
  for (const e of [-1, 1]) { p.ink(paints[0]!, M.iron, { line: 0 }).rod(x + e * w * 0.24, y + 0.36, z + 0.03, x + e * w * 0.24, y + 0.92, z + 0.03, 0.018); p.ink(paints[2]!, M.paint, { line: 1 }); disc(p, x + e * w * 0.24, y + 1.0, z + 0.03, 0.13, 0.01, 8); p.ink(W.mustard, M.paint, { line: 0 }); disc(p, x + e * w * 0.24, y + 1.0, z + 0.042, 0.045, 0.004, 6); }
}
const diamond = (x: number, y: number, r: number): Pt[] => [[x, y - r], [x + r, y], [x, y + r], [x - r, y]];

/** A peacock with its tail laid down behind it. k = 1 is as tall as a child. */
function peacock(p: Press, x: number, y: number, z: number, yaw: number, k: number) {
  p.at(x, y, z, yaw, () => {
    const v = (a: number, b: number, c: number): V3 => [a * k, b * k, c * k], blue = s("#2456a8"), green = s("#2f8a5a");
    p.ink(blue); ball(p, 0, 0.62 * k, 0, 0.24 * k, 0.22 * k, 10); tube(p, v(0, 0.7, 0.14), v(0, 1.08, 0.24), 0.14 * k, 0.075 * k, 8, false); tube(p, v(0, 1.08, 0.24), v(0, 1.28, 0.28), 0.075 * k, 0.07 * k, 8, false); ball(p, 0, 1.33 * k, 0.3 * k, 0.09 * k, 0.09 * k, 8);
    p.ink(W.brass); tube(p, v(0, 1.33, 0.37), v(0, 1.29, 0.5), 0.035 * k, 0.008, 5); p.ink(blue, M.iron, { line: 1 }); for (let i = -2; i <= 2; i++) { p.rod(...v(0, 1.4, 0.28), ...v(i * 0.045, 1.6, 0.24), 0.008); ball(p, i * 0.045 * k, 1.61 * k, 0.24 * k, 0.022 * k, 0.022 * k, 5); }
    p.ink(W.dark, M.iron).rod(...v(-0.07, 0.44, 0), ...v(-0.07, 0, 0.02), 0.022 * k).rod(...v(0.07, 0.44, 0), ...v(0.07, 0, 0.02), 0.022 * k);
    // The train: long feathers, each with an eye.
    for (let i = -3; i <= 3; i++) { const a = i * 0.085, l = 1.9 + 0.12 * ((i + 5) % 2), end = v(a * 1.6, 0.06 + 0.02 * abs(i), -0.2 - l); p.ink(i % 2 ? green : s("#3f9a5e")); tube(p, v(a * 0.3, 0.64, -0.12), v(a * 1.1, 0.4 - 0.02 * abs(i), -0.2 - l * 0.5), 0.12 * k, 0.1 * k, 6, false); tube(p, v(a * 1.1, 0.4 - 0.02 * abs(i), -0.2 - l * 0.5), end, 0.1 * k, 0.06 * k, 6, false); p.ink(W.brass); ball(p, end[0], end[1] + 0.05 * k, end[2], 0.12 * k, 0.05 * k, 8); p.ink(blue); ball(p, end[0], end[1] + 0.09 * k, end[2], 0.07 * k, 0.04 * k, 7); }
  });
}
/** A carp seen from the side, head to the right, about 2 k long. */
function carp(paint: string, spots: string, k: number, seed: number) {
  const p = new Press(), o = (l: number[][]) => l.map(([a, b]): Pt => [a! * k, b! * k]);
  p.ink(paint, M.paint, { line: 2 }); tube(p, [0.7 * k, 0, 0], [0.1 * k, 0.02 * k, 0], 0.17 * k, 0.29 * k, 10); tube(p, [0.1 * k, 0.02 * k, 0], [-0.75 * k, 0, 0], 0.29 * k, 0.09 * k, 10, false); ball(p, 0.72 * k, 0, 0, 0.18 * k, 0.17 * k, 10);
  p.ink(spots, M.paint, { line: 1 }); cut(p, o([[-0.7, 0], [-1.12, 0.32], [-0.98, 0.02], [-1.14, -0.3]]), -0.03 * k, 0.03 * k); cut(p, o([[0.34, 0.24], [-0.4, 0.2], [-0.3, 0.42], [0.1, 0.5]]), -0.03 * k, 0.03 * k); cut(p, o([[0.24, -0.2], [-0.06, -0.24], [-0.16, -0.48], [0.04, -0.44]]), 0.08 * k, 0.12 * k);
  for (let i = 0; i < 4; i++) ball(p, (0.44 - i * 0.3 + 0.05 * (seed % 3)) * k, (0.08 - 0.1 * (i % 2)) * k, 0.17 * k, 0.12 * k, 0.09 * k, 7);
  p.ink(W.iron); ball(p, 0.76 * k, 0.05 * k, 0.15 * k, 0.03 * k, 0.03 * k, 6); p.ink(paint, M.iron).rod(0.86 * k, -0.06 * k, 0.05 * k, 0.94 * k, -0.18 * k, 0.08 * k, 0.012 * k);
  return p;
}

export const fountain: Place = {
  inside(h) {
    const { p, w, out } = h;
    // A wall fountain in a cusped niche: water has run here for three hundred years.
    const x = 10.55, q = hole("cusp", x, 2.7, 0.9, 3.9, 1.5, 7);
    w.ink(s("#1f5f6c"), M.tile, { phase: 120 }).face(x - 1.4, x + 1.4, 0.9, 5.4, 0.02);
    w.ink(PALE); hood(w, q, 0.24, 0, 0.16, 3.0); p.ink(PALE).box(x - 1.9, x + 1.9, 5.62, 5.8, 0, 0.26, "b").box(x - 1.86, x - 1.66, 0, 5.62, 0, 0.18, "b").box(x + 1.66, x + 1.86, 0, 5.62, 0, 0.18, "b");
    p.ink(SAND, M.block).box(x - 2.0, x + 2.0, 0, 0.82, 0.05, 1.5, "").ink(PALE).box(x - 2.1, x + 2.1, 0.82, 0.96, 0, 1.6, ""); p.ink(DEEP_WATER).slab(x - 1.8, x + 1.8, 0.2, 1.4, 0.975).ink(W.sky, M.tin, { line: 0 }).slab(x - 0.9, x + 0.9, 0.5, 0.62, 0.98).slab(x - 0.3, x + 1.3, 0.92, 1.0, 0.98);
    p.ink(PALE).lathe([[0.1, -0.5], [0.2, -0.3], [0.62, 0], [0.86, 0.22], [0.8, 0.24], [0.02, 0.16]], x, 3.0, 0.36, 18, true).lathe([[0.1, -0.4], [0.24, -0.2], [0.94, 0.1], [1.2, 0.34], [1.14, 0.36], [0.02, 0.26]], x, 1.9, 0.5, 20, true);
    p.ink(W.brass); disc(p, x, 4.36, 0.05, 0.34, 0.12, 14); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.plate([[x + 0.32 * cos(a - 0.12), 4.36 + 0.32 * sin(a - 0.12)], [x + 0.32 * cos(a + 0.12), 4.36 + 0.32 * sin(a + 0.12)], [x + 0.56 * cos(a), 4.36 + 0.56 * sin(a)]], 0.06, 0.12); } tube(p, [x, 4.3, 0.16], [x, 4.2, 0.42], 0.08, 0.06, 7);
    const water = s("#bfe4e6"); p.ink(water, M.paint, { line: 1 }).box(x - 0.05, x + 0.05, 3.18, 4.2, 0.38, 0.46, ""); for (const e of [-0.72, -0.3, 0.26, 0.7]) p.box(x + e - 0.035, x + e + 0.035, 2.2, 3.16, 0.62, 0.68, ""); for (const e of [-1.02, -0.56, -0.1, 0.4, 0.94]) p.box(x + e - 0.035, x + e + 0.035, 0.98, 2.18, 0.82, 0.88, "");
    // Panels of tile on the wall and along the side.
    tilePanel(p, -3.9 + 0.15, 2.1, 0.04, 0.0001 + 1.0, 1.6, 0); p.at(12.95, 0, 0, -PI / 2, () => { for (let i = 0; i < 3; i++) tilePanel(p, 2.7 + i * 3.1, 2.3, 0.02, 2.1, 3.1, i); });
    // Everything in pots, because the floor may not be broken.
    plant(p, -12.1, 0, 10.7, 2.7, "palm", TEAL, 4); plant(p, -10.7, 0, 11.2, 1.6, "bloom", s("#b4573c"), 6); plant(p, 12.0, 0, 10.8, 2.4, "broad", W.clay, 2); plant(p, 12.2, 0, 9.4, 1.5, "bloom", TEAL, 9); plant(p, 3.0, 0, 0.8, 2.6, "fern", W.clay, 3); vase(p, -3.3, 0, 0.7, s("#2f62a8"), 2.0);
    for (const X of [-8.67, 0, 8.67]) { const y = X ? 6.9 : 7.3; p.ink(W.brass, M.iron, { line: 1 }).rod(X, y + 0.5, 6, X, h.roof.under(X), 6, 0.02); p.ink(W.brass).lathe([[0.02, -0.5], [0.34, -0.3], [0.5, 0.1], [0.4, 0.44], [0.12, 0.56]], X, y, 6, 12, true); p.ink(W.glow, M.lamp, { phase: 9, line: 0 }); for (let i = 0; i < 12; i++) for (const [r, e] of [[0.46, -0.08], [0.47, 0.2]] as const) { const a = ((i + (e > 0 ? 0.5 : 0)) / 12) * 2 * PI; ball(p, X + r * sin(a), y + e, 6 + r * cos(a), 0.05, 0.05, 5); } }
    rug(p, -11.3, 10.4, 1.4, 1.2, W.crimson); cat(p, -11.4, 0.04, 10.0, 0.5, W.white, true);
    h.people.push({ x: 7.2, y: 0, z: 2.6, yaw: -0.7, pose: 7, who: 61, look: "elder" }, { x: -2.2, y: 0, z: 2.2, yaw: 0.4, pose: 4, who: 62, look: "sadri" });
    void out; void reveal; void wall;
  },
  outside(h) {
    const { near, far, yard: p, garden: g } = h, z = CUT, r = rnd(8);
    ground(h, {
      top: [s("#d49a72"), M.paving], back: [s("#8f9446"), M.lawn], kerb: PALE,
      beds: [["#6b4432", LOW - 0.3, 0, 1], ["#a35a3c", -1.6, 0.12, 0.4], ["#cf8a4c", -3.6, 0.16, 0.25], ["#b06a4c", -7.4, 0.2, 0.16], ["#6f4658", -10, 0.3, 0.12]],
      stones: [[["#c08a62", "#8f5a44", "#e0b27c"], -1.2, -5.4]], keep: (x, y) => x > -7 && x < 16 && y < -0.8,
    });
    // On top of the vaults: small pavilions and the pigeons that own them.
    const k = { wall: SAND, trim: PALE }; for (const x of [-4.33, 4.33]) chhatri(near, x, 7.9, 8.2, 1.15, k, s("#e9d6ae"), 2); for (const x of [-12.9, 12.9]) chhatri(near, x, 7.3, 10.6, 0.9, k, TEAL, 2);
    ([[-9.2, 9.62, 10.6, 0.4], [-8.5, 9.64, 10.8, -0.5], [0.4, 9.64, 10.7, 1.9], [8.2, 9.64, 10.6, 0.2], [9.0, 9.62, 10.8, 2.6]] as const).forEach(([x, y, d, yaw], i) => near.at(x, y, d, yaw, () => pigeon(near, 0, 0, 0, 0, i % 2 ? W.white : W.steel)));
    // The garden: a long pool with jets, cypress on both sides, a pavilion at the far end.
    const f = far; f.ink(s("#d9a274"), M.paving).slab(-FAR_X, FAR_X, -9.6, -7, LOW + 0.02); for (const X of [-18, 0, 18]) {
      f.ink(PALE, M.block).box(X - 3.2, X + 3.2, LOW, 0.1, -44, -10, "b").ink(s("#4f9fb4")).slab(X - 2.6, X + 2.6, -43.4, -10.6, 0.12).ink(s("#cfeaea"), M.tin, { line: 0 }); for (let i = 0; i < 12; i++) f.slab(X - 2 + 2.4 * r(), X - 1 + 2.4 * r(), -12 - i * 2.6, -11.8 - i * 2.6, 0.125);
      f.ink(s("#e6f4f0"), M.paint, { line: 1 }); for (let i = 0; i < 5; i++) f.lathe([[0.16, 0.1], [0.07, 1.0], [0.05, 1.9], [0.24, 2.2], [0.42, 1.8], [0.5, 1.2]], X, 0, -13.5 - i * 6.2, 7, true);
    }
    for (const X of [-24, -13, -6, 6, 13, 24, 31, -31]) for (let i = 0; i < 6; i++) sow(g, i % 2 ? "cypress" : "bush", X + 0.6 * sin(i * 2), LOW, -11.5 - i * 5.6, i % 2 ? 9 + 1.6 * r() : 1.8, i % 2 ? 0.9 : 1.3);
    // Close by, the trees that flower before their leaves come.
    sow(g, "blossom", -20.5, LOW, 1.5, 12.5, 1.1); sow(g, "blossom", 18.4, LOW, -1.5, 13, 1.05); sow(g, "shade", -34, LOW, -3, 13); sow(g, "flame", 31, LOW, -4, 12); sow(g, "cypress", -15.9, LOW, 1.5, 12.4); sow(g, "cypress", 16.0, LOW, 5.4, 11.4);
    for (let i = 0; i < 22; i++) { const x = -44 + i * 4.1 + sin(i * 3); if (abs(x) < 15.2) continue; sow(g, i % 2 ? "flower" : "bush", x, LOW, 9.8 - 2 * (i % 2), 1.2 + 0.5 * (i % 3)); }
    // Pavilion of red stone.
    f.at(0, LOW, -52, 0, () => {
      const W0 = 21; f.ink(SAND, M.block).box(-W0 - 2, W0 + 2, 0, 2.2, -8, 8, "").ink(PALE).box(-W0 - 2.2, W0 + 2.2, 2.2, 2.6, -8.2, 8.2, "");
      const holes = Array.from({ length: 7 }, (_, i) => hole("cusp", -W0 + 3 + i * 6, i === 3 ? 4.6 : 4.0, 2.6, i === 3 ? 9.4 : 8.0, 2.4, 7)); f.ink(s("#c8694a"), M.block); wall(f, -W0, W0, 2.6, 14, holes, 6); f.ink(s("#3a2430"), M.paint, { hollow: 0.35 }).face(-W0, W0, 2.6, 13, 1); f.ink(PALE); for (const q of holes) hood(f, q, 0.4, 6, 6.2, 5.2); f.ink(s("#b85a40"), M.block).box(-W0, W0, 2.6, 14, -6, 0.9, "f");
      f.ink(PALE).box(-W0 - 1.4, W0 + 1.4, 14, 14.5, -7.4, 7.6, "").ink(s("#d9875a"), M.jali, { phase: 60 }).box(-W0 - 0.4, W0 + 0.4, 14.5, 16, -6.4, 6.4, "b"); for (const X of [-W0, W0]) chhatri(f, X, 14.6, 4.6, 2.3, k, PALE, 2); for (const X of [-7.6, 7.6]) chhatri(f, X, 14.6, 4.6, 1.8, k, PALE, 2); dome(f, 0, 15, 0, 5.4, s("#f4e6c8"), PALE, 2);
    });
    for (let x = -80; x < 80; ) { const w = 12 + r() * 6; if (abs(x + w / 2) > 27) f.at(x + w / 2, LOW, -78, 0, () => house(f, { w, d: 11, storeys: 2 + floor(r() * 2), look: look("haveli", floor(r() * 40)), seed: floor(r() * 99), sides: { front: "lane", back: "none", left: "wall", right: "wall" }, detail: 0 }, extras())); x += w + 0.6; }
    // The gardener's favourite.
    peacock(near, -17.2, LOW, 11.6, 0.9, 1.25); peacock(near, 15.2, LOW, 13.2, -0.75, 1.15); near.at(-20.4, LOW, 9.6, 0, () => bench(near)); near.at(-14.8, LOW, 12.9, 0, () => pots(near));
    // The stepwell: down to the water by crossing stairs.
    const x0 = -6.4, x1 = 15.8, dark = s("#6b3a34"), steps = s("#e0a070"), shade = s("#b06a4a"), T = -1.15, H = 1.8, floorY = T - 3 * H - 0.05;
    p.ink(dark, M.block, { hollow: 0.12 }).face(x0, x1, -12, T, z + 0.03);
    const tiers = [[T, 0, 5], [T - H, 1.25, 4], [T - 2 * H, 2.5, 3]] as const;
    tiers.forEach(([y, inset, n], j) => {
      const a = x0 + inset, b = x1 - inset, w = (b - a) / n, d = 0.1 + j * 0.42;
      p.ink([s("#c87a54"), s("#d48a60"), s("#de9a6c")][j]!, M.block).box(a, b, y - H, y, z + 0.03, z + d, "bd");
      p.ink(PALE).box(a - 0.05, b + 0.05, y - 0.14, y, z + 0.03, z + d + 0.12, "b");
      for (let i = 0; i < n; i++) {
        const c = a + (i + 0.5) * w;
        // Two flights meet at the landing, like the letter V upside down.
        for (const e of [-1, 1]) for (let q = 0; q < 6; q++) { const X = c + e * (0.62 + q * ((w / 2 - 0.72) / 6)), W1 = (w / 2 - 0.72) / 6, Y = y - 0.3 - q * 0.25; p.ink(q % 2 ? steps : s("#ecb584"), M.paint, { line: 1 }).box(e > 0 ? X : X - W1, e > 0 ? X + W1 : X, y - H, Y, z + d, z + d + 0.3, "bd"); }
        p.ink(shade).box(c - 0.62, c + 0.62, y - H, y - 0.3, z + d, z + d + 0.3, "bd"); p.ink(s("#3a2430"), M.paint, { hollow: 0.5, line: 2 }); const o = archLine("ogee", c, y - 1.12, 0.8, 0.56, 5), l: Pt[] = [...o, [c + 0.4, y - H + 0.05], [c - 0.4, y - H + 0.05]]; let ar = 0; l.forEach(([u, v], t) => { const [U, V] = l[(t + 1) % l.length]!; ar += u * V - U * v; }); p.flat(ar < 0 ? [...l].reverse() : l, z + d + 0.31);
        if ((i + j) % 2 === 0) { p.ink(W.glow, M.lamp, { phase: 8, line: 1 }); ball(p, c, y - H + 0.19, z + d + 0.4, 0.1, 0.13, 7); }
      }
    });
    // Green water, and the fish everyone feeds.
    p.ink(s("#1f6a72")).box(x0 + 2.4, x1 - 2.4, -12, floorY, z + 0.03, z + 1.2, "b").ink(s("#5fb0a8"), M.paint, { line: 1 }).box(x0 + 2.4, x1 - 2.4, floorY - 0.12, floorY, z + 1.2, z + 1.24, "b").ink(s("#8fd0c0"), M.tin, { line: 0 }); for (let i = 0; i < 9; i++) p.face(x0 + 3 + i * 1.7, x0 + 3.9 + i * 1.7 + 0.4 * (i % 3), floorY - 0.42 - 0.24 * (i % 4), floorY - 0.37 - 0.24 * (i % 4), z + 1.21);
    ([[W.orange, W.cream, 0.74, -7.65, 5.6, 0], [W.cream, W.red, 0.6, -8.5, 4.4, 2], [W.mustard, W.orange, 0.5, -7.3, 3.6, 4]] as const).forEach(([a, b, q, y, wide, at], i) => swim(h, carp(a, b, q, i), [4.7, y, z + 1.6 + i * 0.1], wide, 0.22 + 0.05 * i, at, 0.16));
    roots(p, -13.6, LOW - 0.3, z + 0.12, 9, 5.4, s("#8a5a3c"), 14, 0.26);
    h.notes.push({ title: "Stepwell", note: "72 steps to the water", x: -13.6, y: -2.1, z: z + 1.1 }, { title: "Old carp", note: "older than the mechanic", x: -11.6, y: -7.6, z: z + 1.6 });
    // People on the stairs with their pots.
    ([[1.5, T - H - 0.02, z + 0.75, 0.4, 6, 63], [9.9, T - H - 0.02, z + 0.75, -0.8, 2, 64], [11.0, T - H - 0.02, z + 0.75, 0.9, 2, 65], [6.4, T - 2 * H - 0.02, z + 1.12, 0.2, 1, 66]] as const).forEach(([x, y, d, yaw, pose, who]) => h.people.push({ x, y, z: d, yaw, pose: pose as 0, who, size: 0.62 }));
    stroll(h, [[-18.8, 10.8, 1.9, 0, 67], [15.9, 11.6, -2.0, 3, 68]]);
  },
  distance(s, h) {
    ridge(s, { seed: 19, at: h + 0.12, tall: 0.046, wide: 0.23, far: 400, lit: "#b8c4c8", dark: "#a3b2bb", moon: -1 });
    ridge(s, { seed: 33, at: h + 0.082, tall: 0.036, wide: 0.16, far: 340, lit: "#9db3b0", dark: "#8aa3a3", moon: -1 });
    billow(s, 0.28, h + 0.17, 0.26, 0.075, 430, "#fff4df", "#f0d3b8", 4); billow(s, -0.26, h + 0.2, 0.2, 0.05, 430, "#fff4df", "#f0d3b8", 11);
    flock(s, -0.02, h + 0.235, 11, 0.006, "#4a4a58", 5);
  },
};
