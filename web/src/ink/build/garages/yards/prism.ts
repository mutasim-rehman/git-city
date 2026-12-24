import { COME, CRYSTALS, DESK, FAN, GATE, MASTS, SOUND, TABLES, TYRES, VAN, WINGS } from "@/lib/city/yards/prism";
import { speaker } from "../../fittings";
import { C, M, PI, board, cafeTable, circle, cos, disc, enamel, festoon, max, neon, paint, person, poster, rnd, sin, tubeWord, tyreStack, type Press, type Pt, type Street, type V3 } from "../street/common";

/**
 * The Meet. A white beam runs over the pavement into the crystal of the garage and comes out on the
 * other side in seven colours. On those rays people park their cars, and nobody goes home early.
 */
const STEEL = paint("#474d72"), DARK = paint("#272a42"), PLATE = paint("#565a7e"), TAR = paint("#4d4a60"), SOOT = paint("#26222c"), CREAM = C.cream;
const PINK = paint("#ff4f9e"), CYAN = paint("#3fe0ee"), VIOLET = paint("#b48bff"), GOLD = paint("#ffc24a");
const FACETS = ["#2b1f57", "#3d2c74", "#533796", "#6f42b4", "#8f52c8", "#ad6bd6", "#cf93e4"].map(paint), COLD = ["#123a52", "#17536b", "#1d7186", "#2590a0", "#36b0b8", "#5fcfcf", "#9be6de"].map(paint);
const BASE = 0.1;
/** The colours a prism makes, in their right order. */
const SPECTRUM = ["#a12c55", "#c4502f", "#d2922f", "#58803a", "#1f7a80", "#34509a", "#643c94"].map(paint), SEAMS = [PINK, paint("#ff7a5a"), GOLD, paint("#8fe07a"), CYAN, paint("#7d8cff"), VIOLET];

/** Four corners on the ground, whichever way round they come. */
function tile(p: Press, o: Pt[], y: number) {
  let s = 0; o.forEach(([x, z], i) => { const [u, v] = o[(i + 1) % o.length]!; s += x * v - u * z; });
  const [a, b, c, d] = (s > 0 ? [...o].reverse() : o) as [Pt, Pt, Pt, Pt];
  p.quad(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]);
}
/** A strip on the ground, cut short enough to follow the bent city. */
function stripe(p: Press, a: Pt, b: Pt, w: number, y: number, w1 = w) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = p.cuts(l), nx = -(b[1] - a[1]) / l / 2, nz = (b[0] - a[0]) / l / 2, q = (t: number, e: number): Pt => { const k = (w + (w1 - w) * t) * e; return [a[0] + (b[0] - a[0]) * t + nx * k, a[1] + (b[1] - a[1]) * t + nz * k]; };
  for (let i = 0; i < n; i++) tile(p, [q(i / n, -1), q((i + 1) / n, -1), q((i + 1) / n, 1), q(i / n, 1)], y);
}

export const prism: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lights();
  light();
  strip();
  for (const [i, [x, z, r, h, seed]] of CRYSTALS.entries()) cluster(x, z, r, h, seed, i % 3 === 1 ? COLD : FACETS, i % 3 === 1 ? CYAN : VIOLET);
  wings();
  van();
  sound();
  gate();
  masts();
  if (!near) return;
  rubber();
  if (fine) crowd();

  /** The same at every distance: the game keeps the first set it is given. Hues: 3 teal, 4 rose, 1 gold. */
  function lights() {
    for (const [i, [x, z, r]] of CRYSTALS.entries()) p.shine(x + (x > 0 ? -1.6 : 1.6), BASE, z + (z < -10 ? 1.8 : -1.5), 6 + r * 4, 1, i % 3 === 1 ? 3 : 4);
    for (const [x, z, h] of [[22, -8, 3], [33, -4, 4], [44, -8, 3], [27, -15, 1], [39, -15, 1], [33, 2.5, 3]] as const) p.shine(x, BASE, z, 9.5, 0.95, h);
    p.shine(VAN[0] + 3.4, BASE, VAN[1], 8, 1, 1).shine(WINGS[0], BASE, WINGS[1] + 3, 8.5, 1, 4).shine(DESK[0] + 1.5, BASE, DESK[1], 10, 1, 3).shine(-14, BASE, GATE.z, 10, 1, 4).shine(-14, BASE, -34, 9, 0.8, 3);
  }

  /* ---- on the ground ---- */
  function light() {
    // Where it goes in, white.
    p.ink(CREAM, M.paint, { line: near ? 1 : 0, glow: 0.3 }); stripe(p, [-31.8, 4.1], [-12.4, 0.9], 1.5, BASE + 0.03, 1.1); p.ink(paint("#fff3d6"), M.lamp, { phase: 8, line: 0 }); stripe(p, [-31.8, 4.1], [-12.4, 0.9], 0.24, BASE + 0.06, 0.2);
    // Where it comes out, in seven rays that open away from each other. The paving shows between them.
    const x0 = 13.4, x1 = 53, n = fine ? 6 : near ? 3 : 1, ray = (k: number, x: number): Pt => { const t = (x - x0) / (x1 - x0), a = 0.4 - k * 1.2, b = 4.5 - k * 3.7; return [x, a + (b - a) * t]; };
    for (let k = 0; k < SPECTRUM.length; k++) {
      const wide = (x: number) => 0.62 + ((x - x0) / (x1 - x0)) * 1.55;
      for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, [, za] = ray(k, a), [, zb] = ray(k, b); p.ink(SPECTRUM[k]!, M.paint, { line: near ? 1 : 0, glow: 0.12 }); tile(p, [[a, za], [b, zb], [b, zb - wide(b)], [a, za - wide(a)]], BASE + 0.03); }
      // One bright edge each, thin at the crystal and wider as it goes.
      p.ink(SEAMS[k]!, M.lamp, { phase: 8, line: 0 }); stripe(p, ray(k, x0), ray(k, x1), near ? 0.12 : 0.24, BASE + 0.06, near ? 0.3 : 0.5);
    }
  }

  /** A short strip for short races: two lanes, a line in black and white, and numbers that nobody writes down. */
  function strip() {
    const l = -18.6, r = -9.2, m = (l + r) / 2, z0 = -57, z1 = -24;
    p.ink(TAR, M.paint, { line: near ? 1 : 0 }); p.slab(l, r, z0, z1, BASE + 0.03);
    p.ink(CREAM, M.paint, { line: 0 }); for (const x of [l + 0.25, r - 0.25]) stripe(p, [x, z0], [x, z1], 0.2, BASE + 0.06); for (let z = GATE.z + 4; z < z1 - 1; z += near ? 4 : 8) stripe(p, [m, z], [m, z + 2], 0.18, BASE + 0.06);
    // The start line.
    if (!near) { p.slab(l, r, GATE.z - 0.8, GATE.z + 0.8, BASE + 0.06); return; }
    const w = (r - l) / 12; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { p.ink((i + j) % 2 ? SOOT : CREAM, M.paint, { line: 0 }); p.slab(l + i * w, l + (i + 1) * w, GATE.z - 0.8 + j * 0.8, GATE.z + j * 0.8, BASE + 0.09); }
    p.ink(PINK, M.lamp, { phase: 8, line: 0 }); stripe(p, [l, GATE.z + 1.1], [r, GATE.z + 1.1], 0.14, BASE + 0.09);
    // Two black stripes where the last ones left in a hurry.
    p.ink(SOOT, M.paint, { line: 0 }); for (const [x, b, k] of [[-16.4, -31, 0.5], [-11.4, -36, -0.4]] as const) for (const e of [-1.2, 1.2]) { stripe(p, [x + e, -47.6], [x + e + k * 0.4, -41], 0.55, BASE + 0.12, 0.42); stripe(p, [x + e + k * 0.4, -41], [x + e + k, b], 0.42, BASE + 0.12, 0.05); }
    // Arrows that bring you back to the road.
    for (let i = 0; i < 4; i++) { p.ink(i % 2 ? CYAN : PINK, M.paint, { line: 1, glow: 0.2 }); const z = -20 + i * 5.4; for (const e of [-1, 1]) tile(p, [[-16.4, z + 0.9], [-16.4, z + 0.35], [-16.4 + e * 1.4, z - 0.55], [-16.4 + e * 1.4, z]], BASE + 0.06); }
  }

  /** Doughnuts. The paint underneath never had a chance. */
  function rubber() {
    p.ink(SOOT, M.paint, { line: 0 });
    const ring = (x: number, z: number, r: number, from: number, sweep: number, w: number, grow = 0) => { const n = Math.ceil(max((Math.abs(sweep) * r) / (fine ? 1.4 : 3), Math.abs(sweep) / (fine ? 0.3 : 0.6))), q = (i: number, e: number): Pt => { const t = i / n, a = from + sweep * t, R = r + grow * t + e * w * (0.35 + 0.65 * sin(PI * Math.min(1, 0.12 + t * 0.86))); return [x + R * cos(a), z + R * sin(a) * 0.86]; }; for (let i = 0; i < n; i++) tile(p, [q(i, -0.5), q(i, 0.5), q(i + 1, 0.5), q(i + 1, -0.5)], BASE + 0.09); };
    ring(32.6, -3.6, 5.0, 0.3, 6.0, 0.55); ring(33.2, -3.2, 3.2, 1.4, 5.6, 0.5, 0.5); ring(32.1, -4.1, 6.2, 2.6, 3.6, 0.4, 1.6); if (fine) { ring(34.0, -3.0, 4.1, 4.0, 5.2, 0.36, 0.5); ring(24.4, -2.6, 2.7, 0, 5.4, 0.42, 0.4); ring(24.9, -2.3, 1.5, 2, 4.8, 0.36, 0.3); }
    ring(41.5, 3.4, 9.2, 2.2, 1.0, 0.45, 1.4); ring(41.5, 3.4, 11.4, 2.25, 0.9, 0.45, 1.6);
  }

  /* ---- crystals ---- */
  function shard(x: number, z: number, r: number, h: number, lx: number, lz: number, seed: number, tones: string[], edge: string, bands: number) {
    const q = rnd(seed), n = near ? 6 : 5, neck = h * 0.68, turn = q() * 2, at = (i: number, y: number): V3 => { const a = turn + (i / n) * 2 * PI, k = r * (0.84 + 0.2 * (y / neck)) * (i % 2 ? 1.07 : 0.93); return [x + lx * (y / h) + k * sin(a), BASE + y, z + lz * (y / h) + k * cos(a)]; };
    const tip: V3 = [x + lx + r * 0.2, BASE + h, z + lz - r * 0.12], top = (i: number) => neck * (0.9 + [0, 0.07, 0.15, 0.18, 0.1, 0.03][i % n]!), face = (a: V3, b: V3, c: V3) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = u[1]! * v[2]! - u[2]! * v[1]!, ny = u[2]! * v[0]! - u[0]! * v[2]!, nz = u[0]! * v[1]! - u[1]! * v[0]!, l = Math.hypot(nx, ny, nz) || 1;
      p.ink(tones[max(0, Math.min(6, Math.round(2.7 + 2.4 * ((nx * 0.62 + ny * 0.5 + nz * 0.6) / l) + (q() - 0.5) * 2.4)))]!, M.lamp, { phase: 8, line: 1 }).quad(...a, ...b, ...c, ...c);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let k = 0; k < bands; k++) { const s = k / bands, e = (k + 1) / bands, a = at(i, top(i) * s), b = at(i + 1, top(j) * s), c = at(i + 1, top(j) * e), f = at(i, top(i) * e); if ((i + k) % 2) { face(a, b, c); face(a, c, f); } else { face(a, b, f); face(b, c, f); } }
      face(at(i, top(i)), at(i + 1, top(j)), tip);
      if (!near && i % 2) continue;
      p.ink(edge, M.lamp, { phase: 8, line: 1 }); p.rod(...at(i, 0), ...at(i, top(i)), near ? 0.045 : 0.09).rod(...at(i, top(i)), ...tip, near ? 0.045 : 0.09);
    }
  }
  /** One great crystal, its children leaning away from it, and the paving that broke when they came up. */
  function cluster(x: number, z: number, r: number, h: number, seed: number, tones: string[], edge: string) {
    const q = rnd(seed + 40), a = q() * 6; shard(x, z, r, h, r * 0.3 * cos(a), r * 0.3 * sin(a), seed, tones, edge, fine && h > 5 ? 3 : 1);
    if (!near) return;
    for (let i = 0; i < (fine && h > 5 ? 3 : 1); i++) { const b = a + 1.6 + i * 1.9, k = 0.62 - i * 0.12; shard(x + r * 0.82 * cos(b), z + r * 0.82 * sin(b), r * k * 0.72, h * k * 0.82, r * 0.5 * cos(b), r * 0.5 * sin(b), seed + 7 + i, tones, edge, 1); }
    if (!fine) return;
    p.ink(PLATE, M.block); for (let i = 0; i < 5; i++) { const b = i * 1.26 + a, e = r * 1.08; p.at(x + e * cos(b), BASE, z + e * sin(b), -b, () => p.quad(-0.1, 0, 0.5, 0.75, 0, 0.36, 0.1, 0.5, 0, -0.1, 0.4, -0.3).quad(0.75, 0, 0.36, 0.6, 0, -0.5, 0.1, 0.5, 0, 0.1, 0.5, 0).quad(0.6, 0, -0.5, -0.1, 0, -0.5, -0.1, 0.4, -0.3, 0.1, 0.5, 0)); }
  }

  /* ---- the wall with the wings ---- */
  function wings() {
    p.at(WINGS[0], BASE, WINGS[1], 0, () => {
      p.ink(paint("#2f2a5e"), M.plaster).box(-5.1, 5.1, 0, 5.3, -0.26, 0.2, "d"); if (!near) { p.ink(PINK, M.paint, { glow: 0.3 }).flat([[-0.8, 1.6], [-4.4, 1.4], [-4.7, 4.7], [-2.4, 4.4]].reverse() as Pt[], 0.24).flat([[0.8, 1.6], [4.4, 1.4], [4.7, 4.7], [2.4, 4.4]], 0.24); return; }
      p.ink(PLATE, M.block).box(-5.2, 5.2, 0, 0.5, -0.3, 0.28, "d").ink(DARK).box(-5.2, 5.2, 5.3, 5.5, -0.3, 0.3, "");
      // Three rows of feathers a side. They open from the shoulders of whoever stands in the middle.
      const rows: [number, number, string[]][] = [[8, 4.0, ["#5a2a86", "#7a35a0", "#45308c"]], [7, 2.9, ["#c93a7c", "#e2568a", "#a92f78"]], [5, 1.75, ["#f0944a", "#ffc24a", "#e8704e"]]];
      for (const e of [-1, 1]) for (const [j, [n, long, tones]] of rows.entries()) for (let i = 0; i < (fine ? n : 4); i++) {
        const t = i / ((fine ? n : 4) - 1), a = -0.62 + t * 1.72, l = long * (0.72 + 0.34 * sin(PI * (0.25 + t * 0.6))), w = (fine ? 0.3 : 0.46) * (1 - j * 0.12), x = 0.62 + t * 0.18, y = 2.35 + t * 0.55, u = cos(a), v = sin(a), q = (f: number, g: number): Pt => [e * Math.min(4.95, x + u * f - v * g), y + v * f + u * g], o = [q(0, -w * 0.5), q(l * 0.6, -w), q(l * 0.92, -w * 0.7), q(l, 0), q(l * 0.88, w * 0.75), q(l * 0.5, w), q(0, w * 0.5)];
        p.ink(paint(tones[i % 3]!), M.paint, { line: 1, glow: 0.35 }).flat(e > 0 ? o : o.reverse(), 0.215 + j * 0.022 + i * 0.0022);
      }
      if (!fine) return;
      // A halo, and two marks for the feet.
      neon(p, circle(0, 3.55, 0.6, 14).concat([[0.6, 3.55]]).map(([x, y]): V3 => [x, y, 0.3]), GOLD, 0.045);
      p.ink(CREAM, M.paint, { line: 0 }); for (const e of [-0.24, 0.24]) p.slab(e - 0.12, e + 0.12, 0.7, 1.1, 0.03);
      for (const e of [-3.4, 0, 3.4]) { p.ink(C.ink, M.iron, { line: 1 }).rod(e, 5.5, 0, e, 6.0, 0.8, 0.04); p.ink(DARK).lathe([[0.34, 0], [0.12, 0.26], [0.02, 0.3]], e, 5.84, 0.9, 7, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, -0.06], [0.24, 0.02]], e, 5.84, 0.9, 6, true); }
    });
  }

  /* ---- the food van ---- */
  function van() {
    p.at(VAN[0], BASE, VAN[1], PI / 2, () => {
      // Its long side, with the hatch, looks at the square.
      const L = 3.05, W = 1.35, body: Pt[] = [[-L, 0.62], [L, 0.62], [L, 2.7], [L - 0.25, 3.3], [L - 0.7, 3.5], [-L + 0.5, 3.5], [-L + 0.1, 3.25], [-L, 2.8]], shell = paint("#1f6f78");
      p.ink(shell).plate(body, -W, W, true); if (!near) return void p.ink(C.glow, M.lamp, { phase: 7 }).face(-1.9, 1.3, 1.6, 2.9, W + 0.03);
      p.ink(CREAM).box(-L - 0.03, L + 0.03, 1.16, 1.34, -W - 0.04, W + 0.04, "ud"); p.ink(PINK, M.paint, { line: 1 }).box(-L - 0.02, L + 0.02, 1.0, 1.1, -W - 0.03, W + 0.03, "ud"); p.ink(DARK).box(-L - 0.12, L + 0.12, 0.42, 0.66, -W + 0.06, W - 0.06, "");
      for (const x of [-1.95, 1.95]) for (const e of [0, PI]) p.at(0, 0, 0, e, () => { p.ink(SOOT); disc(p, e ? -x : x, 0.5, W - 0.16, 0.5, 0.2, fine ? 14 : 8); p.ink(C.steel); disc(p, e ? -x : x, 0.5, W + 0.04, 0.26, 0.04, fine ? 10 : 6); });
      p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }).face(-2.1, 1.2, 1.62, 2.92, W + 0.02); p.ink(CREAM).box(-2.24, 1.34, 1.5, 1.62, W, W + 0.5, "").box(-2.24, -2.1, 1.62, 2.98, W, W + 0.08, "b").box(1.2, 1.34, 1.62, 2.98, W, W + 0.08, "b");
      // The hatch stands open and makes the roof.
      for (let i = 0; i < 6; i++) { const a = -2.24 + i * 0.597, b = a + 0.597; p.ink(i % 2 ? CREAM : paint("#c93a7c"), M.cloth, { glow: 0.25 }).quad(a, 2.98, W + 0.06, b, 2.98, W + 0.06, b, 3.42, W + 1.3, a, 3.42, W + 1.3).quad(a, 3.45, W + 1.3, b, 3.45, W + 1.3, b, 3.01, W + 0.06, a, 3.01, W + 0.06); }
      neon(p, [[-2.24, 3.42, W + 1.33], [1.34, 3.42, W + 1.33]], CYAN, 0.05); neon(p, [[-L, 3.0, W + 0.03], [-L + 0.5, 3.4, W + 0.03], [L - 0.7, 3.4, W + 0.03], [L - 0.05, 2.7, W + 0.03]], PINK, 0.045);
      p.ink(DARK, M.glass, { phase: 10 }).quad(1.62, 1.75, W + 0.03, 2.7, 1.75, W + 0.03, 2.5, 2.8, W + 0.03, 1.62, 2.8, W + 0.03, [0, 0, 1, 0, 1, 1, 0, 1]);
      p.ink(DARK).box(-2.3, 1.5, 3.5, 3.66, -0.1, 0.24, "d"); board(p, out, "chaiBar", -0.4, 4.0, 0.1, 3.6, DARK, 0.12);
      if (!fine) return;
      // A bowl of noodles in light, on the roof where the street can see it.
      const k = 0.62, o = (l: number[][]): V3[] => l.map(([x, y]) => [2.15 + x! * k, 4.35 + y! * k, 0.2]); p.ink(DARK).box(1.4, 2.9, 3.5, 5.1, -0.02, 0.1, "d"); neon(p, o([[-1, 0.1], [-0.8, -0.5], [-0.35, -0.8], [0.35, -0.8], [0.8, -0.5], [1, 0.1], [-1, 0.1]]), GOLD, 0.045); for (const e of [-0.4, 0, 0.4]) neon(p, o([[e, 0.36], [e + 0.14, 0.56], [e - 0.06, 0.78], [e + 0.1, 1]]), PINK, 0.035);
      for (let i = 0; i < 5; i++) p.ink([C.crimson, C.mustard, C.leaf, CREAM, C.orange][i]!, M.paint, { glow: 0.3 }).lathe([[0.09, 0], [0.1, 0.26], [0.04, 0.36], [0.02, 0.4]], -1.9 + i * 0.26, 1.62, W + 0.3, 6, true); p.ink(C.steel).lathe([[0.3, 0], [0.34, 0.3], [0.02, 0.32]], 0.7, 1.62, W + 0.24, 9, false);
      p.ink(paint("#3a2f4a"), M.paint, { line: 0 }).flat([[-0.86, 1.64], [-0.2, 1.64], [-0.24, 2.2], [-0.4, 2.3], [-0.36, 2.52], [-0.53, 2.68], [-0.7, 2.52], [-0.66, 2.3], [-0.82, 2.2]], W + 0.04);
    });
    if (!near) return;
    for (const [i, [x, z]] of TABLES.entries()) { if (fine) cafeTable(p, out, x, z, BASE, d, 61 + i * 9, i ? CYAN : PINK, 4, 0.8); else p.ink(PINK).lathe([[0.7, 0.98], [0.7, 1.05], [0.02, 1.06]], x, BASE, z, 7, false); }
  }

  /* ---- the wall of sound ---- */
  function sound() {
    p.at(SOUND[0], BASE, SOUND[1], PI / 2, () => {
      if (!near) return void p.ink(DARK).box(-5.2, 5.2, 0, 5.3, -0.7, 0.7, "d");
      const cols = 6, w = 10.2 / cols;
      for (let i = 0; i < cols; i++) { const side = i === 0 || i === cols - 1, high = side ? 2 : 3; for (let j = 0; j < high; j++) { const x = -5.1 + (i + 0.5) * w; if (fine) speaker(p, x, j * 1.78, 0, 0, w - 0.08, 1.72, (i + j) % 2 ? STEEL : DARK); else p.ink((i + j) % 2 ? STEEL : DARK).box(x - w / 2 + 0.04, x + w / 2 - 0.04, j * 1.78, j * 1.78 + 1.72, -0.62, 0.62, "d"); } }
      neon(p, [[-5.1, 0.1, 0.72], [-5.1, 3.62, 0.72], [-3.44, 3.62, 0.72], [-3.44, 5.4, 0.72], [3.44, 5.4, 0.72], [3.44, 3.62, 0.72], [5.1, 3.62, 0.72], [5.1, 0.1, 0.72]], CYAN, 0.06);
    });
    p.at(DESK[0], BASE, DESK[1], PI / 2, () => {
      p.ink(DARK).box(-1.45, 1.45, 0, 1.1, -0.5, 0.5, "d"); if (!near) return; p.ink(STEEL).box(-1.55, 1.55, 1.1, 1.2, -0.58, 0.58, "");
      // The front is a row of falling lines, high and low like the music.
      if (fine) { for (let i = 0; i < 11; i++) { const h = 0.2 + 0.62 * Math.abs(sin(i * 1.7 + 0.6)); p.ink(i % 2 ? PINK : CYAN, M.lamp, { phase: 8, line: 1 }).box(-1.3 + i * 0.24, -1.14 + i * 0.24, 0.14, 0.14 + h, 0.5, 0.53, "b"); } for (const e of [-0.85, 0.85]) { p.ink(SOOT).lathe([[0.42, 0], [0.42, 0.06], [0.02, 0.07]], e, 1.2, 0, 14, false); p.ink(PINK).lathe([[0.14, 0.07], [0.02, 0.08]], e, 1.2, 0, 8, false); } p.ink(C.steel).box(-0.3, 0.3, 1.2, 1.34, -0.36, 0.36, "d"); }
      else p.ink(PINK, M.lamp, { phase: 8 }).face(-1.3, 1.3, 0.2, 0.7, 0.52);
    });
  }

  /* ---- the gate over the start line ---- */
  function gate() {
    const { left, right, z } = GATE, m = (left + right) / 2;
    p.ink(STEEL).box(left - 0.3, left + 0.3, 0, 6.5, z - 0.3, z + 0.3, "d").box(right - 0.3, right + 0.3, 0, 6.5, z - 0.3, z + 0.3, "d"); p.ink(DARK).box(left - 0.5, right + 0.5, 4.9, 6.6, z - 0.24, z + 0.24, "");
    for (const e of [0, PI]) p.at(m, 0, z, e, () => { if (near) tubeWord(p, "START", -2.05, 5.26, 0.32, 1.0, e ? CYAN : PINK, 0.07); else p.ink(PINK, M.lamp, { phase: 8 }).face(-2.4, 2.4, 5.4, 6.1, 0.26); });
    if (!near) return;
    for (const e of [0, PI]) p.at(m, 0, z, e, () => { neon(p, [[-5.7, 4.98, 0.27], [5.7, 4.98, 0.27]], VIOLET, 0.045); if (fine) for (const [i, c] of ["#ff4a3a", "#ff4a3a", "#ffb03c", "#ffb03c", "#4fe07a"].entries()) for (const s of [-1, 1]) { p.ink(paint(c), M.lamp, { phase: 8, line: 1 }); disc(p, s * 5.3, 4.2 - i * 0.62, 0.32, 0.22, 0.08, 8); } });
    if (fine) { p.ink(CREAM); for (const x of [left, right]) for (let i = 0; i < 3; i++) p.box(x - 0.32, x + 0.32, 0.3 + i * 0.5, 0.55 + i * 0.5, z - 0.32, z + 0.32, "ud"); }
    for (const [i, [x, tz]] of TYRES.entries()) for (const e of fine ? [-0.64, 0.64] : [0]) tyreStack(p, x, BASE, tz + e, 0.62, 3, i * 3 + (e > 0 ? 1 : 2), fine ? 7 : 6, i % 2 ? [CREAM] : [PINK, CREAM]);
  }

  function masts() {
    for (const [x, z] of MASTS) { p.ink(DARK).rod(x, 0, z, x, 7.3, z, near ? 0.12 : 0.18); if (fine) enamel(p, x, 5.6, z + 1.1, PINK, 0.9, 1); if (fine) p.ink(DARK, M.iron).rod(x, 6.5, z, x, 6.5, z + 1.15, 0.05); }
    if (!near) return;
    for (let i = 0; i < 2; i++) { const [a, b] = MASTS[i]!, [u, v] = MASTS[i + 1]!; festoon(p, [a, 7.2, b], [u, 7.2, v], 1.0, fine ? 16 : 7, d, [PINK, CYAN, GOLD], 0.15); }
    if (fine) poster(p, out, 70, 33, 3.4, -22.45, 2.4, 1.2, DARK);
  }

  /* ---- who came ---- */
  function crowd() {
    // One car has its bonnet up, and three people know exactly what is wrong with it.
    const a = COME[3], f = (r: number, s: number): Pt => [FAN.x + r * sin(a) + s * cos(a), FAN.z - r * cos(a) + s * sin(a)], [bx, bz] = f(FAN.r - 1.5, 0);
    p.at(bx, 1.52, bz, -a, () => { p.ink(DARK).quad(-1.35, 0, 0, 1.35, 0, 0, 1.2, 1.75, 0.75, -1.2, 1.75, 0.75).quad(1.35, 0, -0.05, -1.35, 0, -0.05, -1.2, 1.78, 0.7, 1.2, 1.78, 0.7); p.ink(C.steel, M.iron).rod(1.1, 0, 0.6, 1.1, 1.2, 0.5, 0.03); });
    const by = (r: number, s: number, turn: number, seed: number, pose: number, look: "youth" | "braid" | "worker" | "sadri" | "dupatta" | "kameez") => { const [x, z] = f(r, s); person(p, out, x, BASE, z, turn - a, seed, pose, look); };
    by(FAN.r - 5.6, -0.5, PI, 511, 7, "worker"); by(FAN.r - 5.7, 0.8, PI + 0.3, 512, 4, "youth"); by(FAN.r - 5.2, 2.0, -2.2, 513, 2, "braid");
    for (const [i, t] of COME.entries()) if (i !== 3) { const s = 2.7, r = FAN.r - 3.4, x = FAN.x + r * sin(t) + s * cos(t), z = FAN.z - r * cos(t) + s * sin(t); person(p, out, x, BASE, z, -t + (i % 2 ? -0.7 : 0.5), 520 + i, [4, 3, 2, 0, 3][i]!, i % 2 ? "youth" : "kameez"); if (i < 3) person(p, out, x + 0.9 * cos(t), BASE, z + 0.9 * sin(t) + 0.5, -t - 1.5, 530 + i, 2, i ? "braid" : "sadri"); }
    // A picture with wings.
    person(p, out, WINGS[0], BASE, WINGS[1] + 0.95, 0, 541, 8, "braid"); person(p, out, WINGS[0] + 0.5, BASE, WINGS[1] + 5.2, PI, 542, 3, "youth"); person(p, out, WINGS[0] + 1.9, BASE, WINGS[1] + 5.6, PI + 0.3, 543, 0, "dupatta"); person(p, out, WINGS[0] - 1.6, BASE, WINGS[1] + 5.0, PI - 0.4, 544, 4, "youth");
    // The queue at the van, and the ones who dance.
    person(p, out, VAN[0] + 2.9, BASE, VAN[1] + 0.4, -PI / 2, 551, 5, "kameez"); person(p, out, VAN[0] + 3.8, BASE, VAN[1] + 1.1, -PI / 2 - 0.2, 552, 3, "youth");
    person(p, out, DESK[0] - 1.1, BASE, DESK[1], PI / 2, 561, 7, "youth"); for (const [i, [x, z, t]] of ([[-23.6, -37.2, -1.6], [-22.9, -35.4, -1.9], [-23.3, -33.6, -2.2], [-21.6, -36.6, -1.4], [-21.9, -38.6, -1.1]] as const).entries()) person(p, out, x, BASE, z, t, 570 + i, i % 2 ? 8 : 2, (["youth", "braid", "youth", "dupatta", "sadri"] as const)[i]!);
    // Somebody has to say go.
    person(p, out, -14, BASE, GATE.z + 3.2, PI, 581, 8, "dupatta"); person(p, out, -20.4, BASE, GATE.z + 2.2, 1.2, 582, 3, "youth");
  }
};
