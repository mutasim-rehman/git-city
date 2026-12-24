import { seen } from "../../palette";
import { sow } from "../../nature/garden";
import { ridge } from "../backdrop";
import { extras, look, rnd } from "../facade";
import { W, ball, cable, cut, disc, tube, type V3 } from "../fittings";
import { house, tower } from "../house";
import { M, type Press, type Pt } from "../press";
import { bench, bin, lamppost } from "../props";
import { DEEP, engine, hoist } from "../workshop";
import { CUT, FAR_X, LOW, billow, blob, clock, flock, ground, pigeon, pipe, roots, stroll, type Place } from "./common";

/** Northstar Works: a railway shed on the edge of Crown Park, late in the afternoon. */
const s = seen, { sin, cos, PI, floor } = Math;

/** An enamel road sign, as hung on the wall of a driving school. */
function enamel(p: Press, x: number, y: number, z: number, r: number, kind: number) {
  const tri = (k: number): Pt[] => [[x - k, y - k * 0.6], [x + k, y - k * 0.6], [x, y + k * 1.1]];
  if (kind % 3 === 0) { p.ink(W.crimson).plate(tri(r), z, z + 0.05).ink(W.cream).plate(tri(r * 0.66), z + 0.05, z + 0.06).ink(W.iron, M.paint, { line: 0 }).box(x - r * 0.06, x + r * 0.06, y - r * 0.12, y + r * 0.4, z + 0.06, z + 0.07, "b").box(x - r * 0.06, x + r * 0.06, y - r * 0.32, y - r * 0.2, z + 0.06, z + 0.07, "b"); }
  else if (kind % 3 === 1) { p.ink(W.crimson); disc(p, x, y, z, r, 0.05, 18); p.ink(W.cream); disc(p, x, y, z + 0.05, r * 0.7, 0.01, 18); p.ink(W.iron, M.paint, { line: 0 }).box(x - r * 0.42, x + r * 0.42, y - r * 0.1, y + r * 0.1, z + 0.06, z + 0.07, "b"); }
  else { p.ink(s("#2f5fa0")); disc(p, x, y, z, r, 0.05, 18); p.ink(W.cream, M.paint, { line: 0 }).box(x - r * 0.09, x + r * 0.09, y - r * 0.5, y + r * 0.2, z + 0.05, z + 0.06, "b").plate([[x - r * 0.36, y + r * 0.1], [x + r * 0.36, y + r * 0.1], [x, y + r * 0.62]], z + 0.05, z + 0.06); }
}
function hedgehog(p: Press, x: number, y: number, z: number, k: number) {
  p.at(x, y, z, 0, () => {
    p.ink(s("#c99a6a")); ball(p, 0, 0.42 * k, 0, 0.56 * k, 0.42 * k, 14); ball(p, 0.52 * k, 0.26 * k, 0.12 * k, 0.24 * k, 0.2 * k, 9); tube(p, [0.66 * k, 0.24 * k, 0.16 * k], [0.88 * k, 0.17 * k, 0.2 * k], 0.12 * k, 0.03 * k, 7);
    p.ink(W.iron); ball(p, 0.89 * k, 0.17 * k, 0.21 * k, 0.045 * k, 0.045 * k, 6); p.rod(0.6 * k, 0.3 * k, 0.34 * k, 0.7 * k, 0.27 * k, 0.34 * k, 0.016 * k); p.ink(s("#a8744a")); ball(p, 0.44 * k, 0.46 * k, 0.18 * k, 0.09 * k, 0.1 * k, 7);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 2 * PI + j * 0.24, e = 0.12 + (j / 8) * 1.35, c = cos(e), q: V3 = [c * cos(a), sin(e), c * sin(a)];
      if (q[2] < -0.3 || q[0] > 0.72) continue;
      const f: V3 = [q[0] * 0.54 * k, 0.42 * k + q[1] * 0.4 * k, q[2] * 0.54 * k];
      p.ink(i % 3 ? s("#5a3d2c") : s("#e6cf9f"), M.iron, { line: 0 }).rod(...f, f[0] + (q[0] * 0.24 - 0.09) * k, f[1] + (q[1] * 0.22 + 0.05) * k, f[2] + q[2] * 0.2 * k, 0.02 * k);
    }
  });
}
/** Somebody's box of treasures with a rope round it. */
function capsule(p: Press, x: number, y: number, z: number, k: number) {
  p.at(x, y, z, 0, () => {
    const b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => p.box(x0 * k, x1 * k, y0 * k, y1 * k, z0, z1, "b");
    p.ink(s("#5a7f86")); b(-1.1, 1.1, 0, 1.05, 0, 0.3); p.ink(s("#3f5f68")); b(-1.18, 1.18, 0.84, 1.1, 0, 0.36); p.ink(W.brass); b(-0.18, 0.18, 0.62, 0.92, 0.3, 0.42);
    p.ink(s("#c9a06a"), M.iron); for (const e of [-0.66, 0.66]) b(e - 0.06, e + 0.06, -0.03, 1.14, 0.3, 0.4);
    p.ink(W.paper, M.paint, { line: 1 }).quad(-0.5 * k, 0.14 * k, 0.31, 0.34 * k, 0.1 * k, 0.31, 0.36 * k, 0.56 * k, 0.31, -0.48 * k, 0.6 * k, 0.31); p.ink(s("#a3342f"), M.paint, { line: 0 }); for (let i = 0; i < 3; i++) p.quad(-0.4 * k, (0.24 + i * 0.1) * k, 0.32, (0.16 - 0.1 * i) * k, (0.215 + i * 0.1) * k, 0.32, (0.16 - 0.1 * i) * k, (0.245 + i * 0.1) * k, 0.32, -0.4 * k, (0.27 + i * 0.1) * k, 0.32);
  });
}

export const northstar: Place = {
  inside(h) {
    const { p, w } = h;
    // The painted star the place is named after, faded on the gable, and the station clock.
    const star = (r: number, q: number): Pt[] => Array.from({ length: 16 }, (_, i): Pt => { const a = (i / 16) * 2 * PI + PI / 2, l = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.62 : r * q; return [l * cos(a), 9.85 + l * sin(a)]; });
    w.ink(s("#e0b878"), M.plaster, { phase: 120, line: 1 }).plate(star(1.75, 0.24), 0.02, 0.05).ink(s("#24595c"), M.plaster, { phase: 120, line: 1 }).plate(star(1.05, 0.24), 0.05, 0.07);
    clock(p, 3.95, 8.55, 0.02, 0.92, h.k.air.hour, h.k.iron);
    // Two lines of rail still cross the floor.
    p.ink(W.steel, M.iron); for (const x of [-10.35, -7.95]) p.box(x - 0.07, x + 0.07, 0, 0.045, 0.1, DEEP - 0.06, "d");
    p.ink(W.dark, M.paint, { line: 0 }); for (const x of [-10.35, -7.95]) p.slab(x - 0.2, x + 0.2, 0.1, DEEP - 0.06, 0.008);
    // The driving school in the corner: every sign there is.
    p.at(12.92, 0, 0, -PI / 2, () => { for (let i = 0; i < 6; i++) enamel(p, 6.1 + (i % 3) * 1.35, 5.75 - floor(i / 3) * 1.4, 0.02, 0.55, i); });
    // An engine on its way up.
    hoist(p, 9.6, 6.4, 7.3, 5.75, W.mustard); engine(p, 9.6, 4.5, 6.4, 0.5, W.teal, 0.92); p.ink(W.iron, M.iron).rod(9.6, 5.55, 6.4, 9.0, 5.35, 6.2, 0.03).rod(9.6, 5.55, 6.4, 10.2, 5.35, 6.6, 0.03);
    // The pigeons moved in before the mechanics did.
    ([[-3.3, 7.5, 7.7, 0.4], [-2.9, 7.5, 7.7, -0.6], [-1.9, 7.5, 7.7, 2.4], [6.4, 7.5, 7.7, 0.3], [6.9, 7.5, 7.7, -0.2], [-0.5, 10.72, 4.3, 0.8]] as const).forEach(([x, y, z, yaw], i) => pigeon(p, x, y, z, yaw, [W.steel, W.white, s("#7a6a72")][i % 3]!));
    // Oil drums by the wall, and a rag.
    for (const [x, z, c] of [[11.9, 9.6, W.crimson], [12.1, 8.4, W.teal]] as const) p.ink(c).lathe([[0.52, 0], [0.54, 0.06], [0.5, 0.1], [0.5, 0.56], [0.54, 0.6], [0.5, 0.64], [0.5, 1.2], [0.54, 1.26], [0.02, 1.24]], x, 0, z, 14, true);
    p.ink(W.cream, M.cloth).box(11.5, 12.0, 1.25, 1.32, 9.3, 9.8, "");
  },
  outside(h) {
    const { near, far, garden: g, yard } = h, z = CUT;
    ground(h, {
      top: [s("#c0977a"), M.paving], back: [s("#8f8c42"), M.lawn], kerb: W.cream,
      beds: [["#5c3a2c", LOW - 0.3, 0, 1], ["#8a4a30", -1.9, 0.14, 0.4], ["#c56a34", -3.4, 0.2, 0.27], ["#e3a052", -4.9, 0.22, 0.2], ["#8a5a62", -7.3, 0.26, 0.16], ["#4a3550", -10.2, 0.34, 0.12]],
      stones: [[["#a8765a", "#6e4a3c", "#c9a074"], -1.4, -6.6]], keep: (x, y) => (x < -4 && y > -8.4) || (x > -4.4 && x < 13 && y < -2.2),
    });
    // Lawn on both sides, and the old banyan whose roots hold the corner up.
    yard.ink(s("#8f8c42"), M.lawn); for (const e of [-1, 1]) yard.slab(e < 0 ? -FAR_X : 18.4, e < 0 ? -18.4 : FAR_X, -7, 11.2, LOW + 0.05);
    yard.ink(W.cream, M.block); for (const e of [-1, 1]) yard.box(e < 0 ? -FAR_X : 18.2, e < 0 ? -18.2 : FAR_X, LOW, LOW + 0.14, 11.1, 11.36, "b");
    sow(g, "banyan", -21.5, LOW, 4.2, 15, 1.05); sow(g, "shade", 23.5, LOW, 1.6, 12.5, 1); sow(g, "flame", 18.6, LOW, -7.5, 13.5, 1); sow(g, "gold", 31, LOW, 4, 10);
    sow(g, "flame", -17.5, LOW, -9, 15, 1.05); sow(g, "shade", -31, LOW, -4, 14); sow(g, "cypress", -26.5, LOW, -10, 14.5); sow(g, "cypress", 27.4, LOW, -8.5, 15);
    // What the window behind the car looks out on.
    for (const [k, x, d, t, wide] of [["shade", 2, -17, 10, 1], ["gold", 9.5, -13, 7.6, 1], ["cypress", 14, -21, 11, 1], ["cypress", 16.2, -20, 9.6, 1], ["shade", 24, -30, 15, 1.2], ["blossom", -4, -19, 8, 1], ["shade", -13, -26, 15, 1.1], ["poplar", -23, -34, 17, 1], ["poplar", 36, -36, 17, 1], ["shade", 8, -44, 17, 1.2], ["flame", 26, -48, 15, 1], ["shade", -34, -42, 17, 1.2]] as const) sow(g, k, x, LOW, d, t, wide);
    for (let i = 0; i < 26; i++) { const x = -44 + i * 3.5 + 1.6 * sin(i * 2.3); if (x > -15.5 && x < 15.5) continue; sow(g, i % 3 ? "bush" : "flower", x, LOW, 9.6 - 2.2 * (i % 2), 1.3 + 0.7 * ((i * 7) % 3) * 0.5); }
    for (let i = 0; i < 12; i++) sow(g, i % 4 ? "bush" : "flower", 3.2 + i * 1.1, LOW, -5 - 2.4 * ((i * 5) % 3), 1.5 + 0.5 * (i % 3));
    near.at(-17.6, LOW, 12.6, 0, () => lamppost(near)); near.at(17.4, LOW, 12.6, 0, () => lamppost(near)); near.at(20.6, LOW, 9.4, 0, () => bench(near)); near.at(16.3, LOW, 11.4, 0.3, () => bin(near));
    // The bandstand across the lawn.
    near.at(12.2, LOW, -31, 0, () => { const p = near; p.ink(W.cream).lathe([[4.6, 0], [4.6, 0.8], [4.4, 0.9], [0.02, 0.9]], 0, 0, 0, 16, false); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.lathe([[0.24, 0.9], [0.17, 1.2], [0.17, 5], [0.34, 5.4]], 4 * sin(a), 0, 4 * cos(a), 8, true); } p.ink(s("#a8433a"), M.roof).lathe([[5.1, 5.4], [4.8, 5.9], [2.6, 7.2], [1.2, 8.6], [0.3, 9.4]], 0, 0, 0, 16, false).ink(W.brass).lathe([[0.3, 9.4], [0.42, 9.8], [0.1, 10.3], [0.02, 11.2]], 0, 0, 0, 8, true); });
    // Streets beyond the park wall.
    const r = rnd(12), names = ["haveli", "brick", "saddar", "mall", "deco"] as const;
    for (let x = -70; x < 74; ) { const w = 13 + r() * 8; far.at(x + w / 2, LOW, -66 - r() * 8, 0, () => house(far, { w, d: 12, storeys: 2 + floor(r() * 3), look: look(names[floor(r() * 5)]!, floor(r() * 90)), seed: floor(r() * 999), sides: { front: "lane", back: "none", left: "wall", right: "wall" }, detail: 0 }, extras())); x += w + 0.6 + (r() < 0.3 ? 4 : 0); }
    ([[-46, -120, "gothic", 13, 9], [-62, -140, "loft", 15, 8], [44, -120, "deco", 13, 10], [58, -132, "prism", 12, 11], [27, -150, "gothic", 12, 9]] as const).forEach(([x, d, kind, w, st], i) => far.at(x, LOW, d, 0.1 * (i - 2), () => tower(far, kind, w, w * 0.9, 0, st, 3 + i, 0)));
    // Under the ground: roots, a sleeper and a box somebody buried.
    const p = yard, dark = s("#2a1d22");
    roots(p, -19.5, LOW - 0.3, z + 0.14, 12, 6.4, s("#8a5a3c"), 4, 0.4); roots(p, -12.5, LOW - 0.3, z + 0.1, 8, 4.4, s("#7a4a30"), 9, 0.24);
    pipe(p, -1.62, s("#2f7f86"), 0.2);
    p.ink(dark, M.paint, { hollow: 0.35 }).flat(blob(0, -4.55, 6.4, 3.3), z + 0.03); p.ink(dark, M.paint, { hollow: 0.35, line: 1 }); cut(p, [[1.9, -3.7], [2.7, -3.2], [3.4, -1.2], [3.5, LOW - 0.3], [2.8, LOW - 0.3], [2.6, -1.3], [1.4, -3.2]], z + 0.01, z + 0.02);
    p.ink(s("#c9a05a"), M.paint, { line: 1 }); for (let i = 0; i < 34; i++) { const a = i * 0.77, k = 2.5; p.rod(k * cos(a) * (0.4 + 0.6 * ((i * 7) % 5) / 5), -5.86 + 0.14 * (i % 3), z + 0.1 + 0.02 * (i % 4), k * cos(a + 0.5) * (0.5 + 0.5 * ((i * 3) % 5) / 5), -5.76 + 0.16 * ((i * 5) % 3), z + 0.14, 0.036); }
    hedgehog(p, -0.3, -5.75, z + 0.5, 2.2);
    capsule(p, 9.6, -6.5, z + 0.03, 1.6);
    // A lost cricket ball, a horseshoe and three coins.
    p.ink(W.crimson); ball(p, 15.2, -2.7, z + 0.12, 0.36, 0.36, 12); p.ink(W.cream, M.iron, { line: 0 }); for (let i = 0; i < 9; i++) p.rod(14.94 + i * 0.066, -2.78 + 0.02 * (i % 2), z + 0.47, 14.94 + i * 0.066, -2.65, z + 0.48, 0.014);
    p.ink(s("#8b6a55"), M.iron); cable(p, Array.from({ length: 10 }, (_, i): V3 => { const a = -0.6 + (i / 9) * (PI + 1.2); return [17.2 + 0.62 * cos(a), -4.6 + 0.7 * sin(a), z + 0.08]; }), 0.12); p.ink(W.brass); for (let i = 0; i < 3; i++) disc(p, 14.4 + i * 0.44, -5.9 + 0.13 * i, z + 0.06, 0.2, 0.03, 10);
    h.notes.push({ title: "Hedgehog", note: "asleep until March", x: -4.1, y: -6.55, z: z + 1.2 }, { title: "Time capsule", note: "not before 2050", x: 6.6, y: -6.85, z: z + 0.5 }, { title: "Banyan", note: "older than the city", x: -13.6, y: -3.7, z: z + 0.5 });
    stroll(h, [[17.0, 9.8, -2.4, 0, 6], [18.0, 10.4, -0.9, 2, 7], [-16.6, 11.6, 0.9, 3, 8]]);
  },
  distance(s, h) {
    ridge(s, { seed: 11, at: h + 0.128, tall: 0.05, wide: 0.24, far: 400, lit: "#e2a78f", dark: "#cf9489", moon: -1 });
    ridge(s, { seed: 27, at: h + 0.088, tall: 0.04, wide: 0.17, far: 340, lit: "#c28a86", dark: "#ab777d", moon: -1 });
    billow(s, -0.3, h + 0.176, 0.2, 0.066, 430, "#fdebcf", "#f3b595", 3); billow(s, 0.31, h + 0.16, 0.24, 0.09, 430, "#fdebcf", "#f0ad92", 8); billow(s, -0.13, h + 0.222, 0.1, 0.022, 430, "#fde3c4", "#f5bf9f", 5);
    flock(s, 0.15, h + 0.205, 7, 0.0062, "#4a3438", 4);
  },
};
