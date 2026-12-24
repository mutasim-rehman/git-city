import { BEDS, DIAL, KIOSK, LAMPS, LOT, OFFICE, POLES, TABLES, priceAt } from "@/lib/city/yards/midtown";
import {
  C, LIT, M, PI, box, bunting, cafeTable, circle, cos, cut, doors, festoon, framed, neon, paint, parasol, person, round, sin, tube, board,
  type Press, type Pt, type Street, type V3,
} from "../street/common";

/**
 * Meridian Square. The hour stands in the paving: the sun of the game turns 9.8 degrees an hour,
 * so the shadow of the pointer lies on the right line, and its tip on the right stud, all day long.
 */
const NAVY = paint("#26346a"), CREAM = paint("#f3dfb4"), SHADE = paint("#d9b985"), BRASS = paint("#dba23a"), RED = paint("#a8282f"), INK = paint("#18224a"), STONE = paint("#d8b58f"), CLAY = paint("#b9755a"), SLATE = paint("#5f6a8c"), BULB = paint("#ffd98a"), DEEP = paint("#303f6b"), PALE = paint("#ecd2a4"), LAWN = paint("#48632f");
const { x: X, z: Z, high: TALL, r: R } = DIAL, BASE = 0.1;
/** One hour of the game's sun, as an angle. See sunAt in ink/chapters: 1.06 in 6.2 hours. */
const HOUR = 1.06 / 6.2;
/** Where the tip of the shadow falls for a pointer one unit high, hour by hour. Worked out with sunAt. */
const TIPS: [number, number, number][] = [[9, -1.135, 0.638], [10, -0.863, 0.307], [11, -0.628, 0.108], [12, -0.532, 0], [13, -0.553, -0.095], [14, -0.576, -0.205], [15, -0.558, -0.314], [16, -0.571, -0.465], [17, -0.668, -0.768]];
/** From the foot towards an hour. Noon lies due north, which is to the left as you come from the road. */
const way = (h: number): Pt => { const a = (h - 12) * HOUR; return [-cos(a), -sin(a)]; };
const at = (h: number, r: number): Pt => { const [x, z] = way(h); return [X + x * r, Z + z * r]; };

/** Strokes of the numbers and the few letters this square needs, in a box 0.6 wide and 1 high. */
const GLYPH: Record<string, Pt[][]> = {
  0: [[[0.08, 0.2], [0.08, 0.8], [0.22, 1], [0.38, 1], [0.52, 0.8], [0.52, 0.2], [0.38, 0], [0.22, 0], [0.08, 0.2]]], 1: [[[0.12, 0.8], [0.32, 1], [0.32, 0]]],
  2: [[[0.08, 0.82], [0.22, 1], [0.4, 1], [0.52, 0.84], [0.5, 0.62], [0.08, 0], [0.54, 0]]], 3: [[[0.1, 1], [0.52, 1], [0.28, 0.6], [0.46, 0.54], [0.52, 0.3], [0.42, 0.04], [0.24, 0], [0.08, 0.12]]],
  4: [[[0.42, 0], [0.42, 1], [0.06, 0.3], [0.56, 0.3]]], 5: [[[0.5, 1], [0.14, 1], [0.1, 0.58], [0.36, 0.62], [0.52, 0.42], [0.5, 0.14], [0.34, 0], [0.08, 0.06]]],
  6: [[[0.48, 0.96], [0.26, 0.86], [0.1, 0.5], [0.1, 0.16], [0.24, 0], [0.4, 0], [0.52, 0.18], [0.5, 0.42], [0.36, 0.54], [0.12, 0.44]]], 7: [[[0.08, 1], [0.54, 1], [0.22, 0]]],
  8: [[[0.3, 0.54], [0.12, 0.7], [0.14, 0.92], [0.3, 1], [0.46, 0.92], [0.48, 0.7], [0.3, 0.54], [0.08, 0.32], [0.1, 0.08], [0.3, 0], [0.5, 0.08], [0.52, 0.32], [0.3, 0.54]]], 9: [[[0.12, 0.04], [0.34, 0.14], [0.5, 0.5], [0.5, 0.84], [0.36, 1], [0.2, 1], [0.08, 0.82], [0.1, 0.58], [0.24, 0.46], [0.48, 0.56]]],
  ".": [[[0.26, 0], [0.34, 0.1]]], R: [[[0.1, 0], [0.1, 1], [0.4, 1], [0.52, 0.84], [0.5, 0.62], [0.38, 0.5], [0.1, 0.5]], [[0.3, 0.5], [0.54, 0]]], s: [[[0.46, 0.56], [0.2, 0.62], [0.12, 0.46], [0.44, 0.2], [0.36, 0.02], [0.1, 0.06]]],
  L: [[[0.12, 1], [0.12, 0], [0.5, 0]]], A: [[[0.04, 0], [0.3, 1], [0.56, 0]], [[0.14, 0.34], [0.46, 0.34]]], C: [[[0.52, 0.84], [0.4, 1], [0.2, 1], [0.08, 0.8], [0.08, 0.2], [0.2, 0], [0.4, 0], [0.52, 0.16]]], N: [[[0.1, 0], [0.1, 1], [0.5, 0], [0.5, 1]]],
};
/** Every stroke of a word as four corners in a flat plane, its middle at 0 and its foot at v. */
function letters(word: string, k: number, wide: number, each: (o: [Pt, Pt, Pt, Pt]) => void, v = 0) {
  const step = (c: string) => (c === " " ? 0.36 : c === "." ? 0.34 : 0.74) * k, all = [...word].reduce((s, c) => s + step(c), 0) - 0.14 * k;
  let u = -all / 2;
  for (const c of word) {
    for (const line of GLYPH[c] ?? []) for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1]!, [e, f] = line[i]!, dx = (e - a) * k, dy = (f - b) * k, l = Math.hypot(dx, dy) || 1, ux = (dx / l) * wide * 0.4, uy = (dy / l) * wide * 0.4, nx = (-dy / l) * wide * 0.5, ny = (dx / l) * wide * 0.5, A: Pt = [u + (c === "." ? a - 0.2 : a) * k - ux, v + b * k - uy], B: Pt = [u + (c === "." ? e - 0.2 : e) * k + ux, v + f * k + uy];
      each([[A[0] - nx, A[1] - ny], [B[0] - nx, B[1] - ny], [B[0] + nx, B[1] + ny], [A[0] + nx, A[1] + ny]]);
    }
    u += step(c);
  }
}
/** Four corners on the ground, whichever way round they come. */
function tile(p: Press, o: Pt[], y: number) {
  let s = 0; o.forEach(([x, z], i) => { const [u, v] = o[(i + 1) % o.length]!; s += x * v - u * z; });
  const [a, b, c, d] = (s > 0 ? [...o].reverse() : o) as [Pt, Pt, Pt, Pt];
  p.quad(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], d[0], y, d[1]);
}
/** A strip on the ground from one point to another, cut short enough to follow the bent city. */
function stripe(p: Press, a: Pt, b: Pt, w: number, y: number, w1 = w) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = p.cuts(l), nx = -(b[1] - a[1]) / l / 2, nz = (b[0] - a[0]) / l / 2, q = (t: number, e: number): Pt => { const k = (w + (w1 - w) * t) * e; return [a[0] + (b[0] - a[0]) * t + nx * k, a[1] + (b[1] - a[1]) * t + nz * k]; };
  for (let i = 0; i < n; i++) tile(p, [q(i / n, -1), q((i + 1) / n, -1), q((i + 1) / n, 1), q(i / n, 1)], y);
}
/** A piece of a ring on the ground, round the foot of the dial. */
const slice = (p: Press, r0: number, r1: number, a: number, b: number, y: number) => { const q = (r: number, t: number): Pt => [X - r * cos(t), Z - r * sin(t)]; tile(p, r0 < 0.01 ? [[X, Z], [X, Z], q(r1, a), q(r1, b)] : [q(r0, a), q(r1, a), q(r1, b), q(r0, b)], y); };

export const midtown: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lights();
  floor();
  dial();
  pointer();
  lot();
  grove();
  if (!near) return;
  news();
  tea();
  if (fine) life();

  /** The same at every distance: the game keeps the first set it is given. */
  function lights() {
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI + 0.4; p.shine(X + 12 * cos(a), BASE, Z + 12 * sin(a), 9, 0.9, 1); if (i % 2) p.shine(X + 3.6 * cos(a), BASE, Z + 3.6 * sin(a), 8, 0.9, 1); }
    for (const [x, z] of LAMPS) p.shine(x, BASE, z, 10, 0.95, 1);
    for (const x of [18, 31.2, 44.4]) p.shine(x + 3, BASE, -36.4, 9.5, 0.95, 1);
    p.shine(OFFICE[0], BASE, OFFICE[1] + 4, 7.5, 0.95, 1).shine(KIOSK[0], BASE, KIOSK[1] + 2.4, 6.5, 0.95, 0);
    for (const [x, z] of [[-23.2, -7.5], [-23.2, -30], [0.6, -29.4]] as const) p.shine(x, BASE, z, 9.5, 0.9, 1);
  }

  /* ---- the paving ---- */
  function floor() {
    // Rings that run out from the dial over the whole square, like water round a stone. The garage stands in them.
    const free = (x: number, z: number) => x > -32 && x < 54 && z > -49.6 && z < 4.6 && !(x > -16 && x < 16 && z > -10);
    for (let j = 0; j < 9; j++) {
      const r = 21.5 + j * 5.4, w = 1.5 - j * 0.09, n = round((2 * PI * r) / (fine ? 3 : near ? 6 : 9));
      p.ink(j % 3 === 0 ? DEEP : j % 3 === 1 ? CLAY : CREAM, M.paint, { line: near ? 1 : 0 });
      for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, ok = (t: number, q: number) => free(X - q * cos(t), Z - q * sin(t)); if (ok(a, r) && ok(b, r) && ok(a, r + w) && ok(b, r + w)) slice(p, r, r + w, a, b, BASE + 0.03); }
    }
    // The meridian. It runs true north and south, from one edge of the square to the other.
    p.ink(INK, M.paint, { line: near ? 1 : 0 }); stripe(p, [X - R, Z], [-32, Z], near ? 0.9 : 1.3, BASE + 0.06); stripe(p, [X + R, Z], [54, Z], 0.9, BASE + 0.06);
    p.ink(BRASS, M.paint, { line: 0, glow: 0.2 }); stripe(p, [X - 2, Z], [-32, Z], near ? 0.26 : 0.5, BASE + 0.15); if (near) stripe(p, [X + 2, Z], [54, Z], 0.26, BASE + 0.15);
    if (!fine) return;
    // Small brass diamonds every few steps, and a star where it ends.
    p.ink(BRASS, M.paint, { line: 1, glow: 0.2 }); for (let x = -28; x < X - R - 1; x += 5.5) tile(p, [[x - 0.7, Z], [x, Z - 0.45], [x + 0.7, Z], [x, Z + 0.45]], BASE + 0.18);
  }

  function dial() {
    // A burst of three stones: long points of light and dark, inside a dark ring for the hours.
    const n = near ? 36 : 18, turn = -HOUR / 2, tones = [CREAM, STONE, CLAY, STONE], cuts = fine ? [2, 6.2, 10.4] : near ? [2, 10.4] : [2, 10.4];
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 2 * PI, b = turn + ((i + 1) / n) * 2 * PI, m = (a + b) / 2, hours = cos(m) > 0.42;
      // Where the shadow falls the stones are pale and plain, so that nothing is darker than the shadow.
      p.ink(hours ? (i % 2 ? PALE : CREAM) : tones[i % 4]!, M.paint, { line: near ? 1 : 0 }); for (let j = 1; j < cuts.length; j++) slice(p, cuts[j - 1]!, cuts[j]!, a, b, BASE + 0.06);
      // A dart of slate on every second seam.
      if (near && !hours && i % 2) { p.ink(SLATE, M.paint, { line: 1 }); const q = (r: number, t: number): Pt => [X - r * cos(t), Z - r * sin(t)]; tile(p, [q(3, m), q(7.4, m - 0.05), q(10.2, m), q(7.4, m + 0.05)], BASE + 0.09); }
    }
    const N = fine ? 48 : near ? 26 : 20;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI;
      p.ink(DEEP, M.paint, { line: near ? 1 : 0 }); slice(p, 10.4, 15.6, a, b, BASE + 0.06); p.ink(CREAM, M.paint, { line: near ? 1 : 0 }); slice(p, 15.6, R, a, b, BASE + 0.06);
      if (near) { p.ink(BRASS, M.paint, { line: 0, glow: 0.2 }); slice(p, 10.35, 10.6, a, b, BASE + 0.12); slice(p, 15.4, 15.65, a, b, BASE + 0.12); }
    }
    // A brass ray for each hour, and the hour at its end.
    for (let h = 7; h <= 18; h++) {
      p.ink(BRASS, M.paint, { line: near ? 1 : 0, glow: 0.25 }); stripe(p, at(h, 3), at(h, 11.4), h % 3 ? 0.1 : 0.16, BASE + 0.12, h % 3 ? 0.2 : 0.36);
      if (near) { stripe(p, at(h, 15.65), at(h, 16.9), 0.3, BASE + 0.12); p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }); stripe(p, at(h, 16.9), at(h, 17.4), 0.5, BASE + 0.12); p.ink(BRASS, M.paint, { line: 1, glow: 0.25 }); } if (fine && h < 18) stripe(p, at(h + 0.5, 15.65), at(h + 0.5, 16.5), 0.14, BASE + 0.12);
      const [x, z] = at(h, 13.1); p.ink(h === 12 ? BRASS : CREAM, M.paint, { line: near ? 1 : 0, glow: 0.35 });
      if (near) letters(String(h > 12 ? h - 12 : h), 1.62, h === 12 ? 0.36 : 0.28, (o) => tile(p, o.map(([u, v]): Pt => [x + u, z + 0.81 - v]), BASE + 0.15));
      else tile(p, [[x - 0.6, z], [x, z - 0.9], [x + 0.6, z], [x, z + 0.9]], BASE + 0.15);
    }
    if (!near) return;
    // The path of the tip on a day, and a stud for each hour.
    const spots = TIPS.map(([, x, z]): Pt => [X + x * TALL, Z + z * TALL]);
    p.ink(RED, M.paint, { line: 0 }); for (let i = 1; i < spots.length; i++) stripe(p, spots[i - 1]!, spots[i]!, 0.12, BASE + 0.18);
    for (const [x, z] of spots) { p.ink(BRASS, M.paint, { line: 1, glow: 0.4 }); if (fine) for (let k = 0; k < 4; k++) { const q = (i: number): Pt => [x + 0.34 * cos((i / 8) * 2 * PI), z + 0.34 * sin((i / 8) * 2 * PI)]; tile(p, [[x, z], q(k * 2), q(k * 2 + 1), q(k * 2 + 2)], BASE + 0.21); } else tile(p, [[x - 0.36, z], [x, z - 0.36], [x + 0.36, z], [x, z + 0.36]], BASE + 0.21); }
    // North, for those who ask.
    if (fine) { const [x, z] = [X - 19.3, Z - 2.0]; p.ink(BRASS, M.paint, { line: 1, glow: 0.3 }); letters("N", 1.5, 0.26, (o) => tile(p, o.map(([u, v]): Pt => [x + u, z + 0.75 - v]), BASE + 0.09)); }
  }

  /* ---- the pointer ---- */
  function pointer() {
    p.at(X, BASE, Z, 0, () => {
      const n = fine ? 20 : near ? 12 : 8;
      p.ink(INK).lathe([[2.75, 0], [2.75, 0.42], [2.2, 0.42]], 0, 0, 0, n, false); p.ink(CREAM, M.block).lathe([[2.2, 0.4], [2.2, 0.82], [1.7, 0.82]], 0, 0, 0, n, false); p.ink(NAVY).lathe([[1.7, 0.8], [1.7, 1.22], [0.2, 1.22]], 0, 0, 0, n, false);
      if (near) p.ink(BRASS).lathe([[1.72, 1.12], [1.78, 1.14], [1.78, 1.24], [1.6, 1.25]], 0, 0, 0, n, false).lathe([[2.76, 0.32], [2.8, 0.34], [2.8, 0.43], [2.6, 0.44]], 0, 0, 0, n, false);
      // Four fins sweep up to a slender shaft of steps.
      const fin: Pt[] = near ? [[0.3, 1.2], [1.62, 1.2], [1.5, 1.9], [1.16, 3.2], [0.92, 4.8], [0.78, 6.6], [0.7, 8.4], [0.3, 8.4]] : [[0.3, 1.2], [1.6, 1.2], [0.95, 4.6], [0.7, 8.4], [0.3, 8.4]];
      for (let i = 0; i < 4; i++) p.at(0, 0, 0, (i * PI) / 2, () => { p.ink(i % 2 ? CREAM : SHADE, M.paint, { glow: 0.12 }); cut(p, fin, -0.17, 0.17); if (near) { p.ink(BRASS, M.paint, { glow: 0.25, line: 1 }); for (let j = 2; j < fin.length - 1; j++) p.rod(fin[j - 1]![0] + 0.03, fin[j - 1]![1], 0, fin[j]![0] + 0.03, fin[j]![1], 0, 0.07); } });
      const tiers: [number, number, number, string][] = [[0.56, 1.2, 9.6, NAVY], [0.42, 9.6, 12.0, CREAM], [0.29, 12.0, 13.7, NAVY]];
      for (const [w, a, b, c] of tiers) { p.ink(c, M.paint, { glow: 0.12 }).box(-w, w, a, b, -w, w, "d"); if (near) p.ink(BRASS, M.paint, { glow: 0.25 }).box(-w - 0.07, w + 0.07, b - 0.14, b + 0.04, -w - 0.07, w + 0.07, ""); }
      p.ink(BRASS, M.paint, { glow: 0.45 }).lathe([[0.27, 13.7], [0.2, 14.4], [0.01, TALL - BASE]], 0, 0, 0, near ? 6 : 4, false);
      // The sun itself, in brass, half way up. It faces the road and the garage.
      p.at(0, 10.8, 0, -0.72, () => { const m = near ? 12 : 8, o: Pt[] = Array.from({ length: m * 2 }, (_, i) => { const a = (i / (m * 2)) * 2 * PI, r = i % 2 ? 1.1 : i % 4 ? 1.6 : 2.15; return [r * cos(a), r * sin(a)]; }); p.ink(BRASS, M.paint, { glow: 0.45 }); cut(p, o, -0.1, 0.1); if (near) for (const e of [0, PI]) p.at(0, 0, 0, e, () => { p.ink(RED, M.paint, { glow: 0.3 }).plate(circle(0, 0, 0.92, fine ? 16 : 9), 0.1, 0.6); p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }).plate(circle(0, 0, 0.7, fine ? 16 : 9), 0.6, 0.66); }); });
      // Lines of light up the four faces.
      for (let i = 0; i < 4; i++) p.at(0, 0, 0, (i * PI) / 2 + PI / 4, () => neon(p, [[0, 1.6, 0.82], [0, 9.2, 0.82]], BULB, near ? 0.05 : 0.09));
      if (fine) p.at(0, 0, 0, 0, () => { p.ink(BRASS, M.paint, { line: 1, glow: 0.4 }); letters("12", 0.36, 0.06, (o) => p.quad(o[0][0], o[0][1], 2.23, o[1][0], o[1][1], 2.23, o[2][0], o[2][1], 2.23, o[3][0], o[3][1], 2.23), 0.44); });
    });
    for (const [x, z] of LAMPS) p.at(x, BASE, z, 0, () => {
      if (!near) return void p.ink(NAVY).rod(0, 0, 0, 0, 5.6, 0, 0.14).ink(C.glow, M.lamp, { phase: 7 }).box(-0.4, 0.4, 5.2, 6.1, -0.4, 0.4, "d");
      p.ink(NAVY).lathe([[0.36, 0], [0.36, 0.5], [0.2, 0.7], [0.12, 0.9], [0.1, 5.0], [0.3, 5.16]], 0, 0, 0, fine ? 8 : 5, false); p.ink(BRASS).lathe([[0.37, 0.4], [0.4, 0.44], [0.37, 0.5]], 0, 0, 0, fine ? 8 : 5, false);
      p.ink(paint("#fff0c0"), M.lamp, { phase: 7 }).lathe([[0.28, 5.16], [0.5, 5.4], [0.5, 5.9], [0.3, 6.1]], 0, 0, 0, fine ? 10 : 6, true); p.ink(BRASS).lathe([[0.54, 6.04], [0.34, 6.2], [0.08, 6.26], [0.02, 6.6]], 0, 0, 0, fine ? 10 : 5, false).lathe([[0.51, 5.6], [0.55, 5.62], [0.55, 5.7], [0.51, 5.72]], 0, 0, 0, fine ? 10 : 5, false);
    });
  }

  /* ---- the used cars ---- */
  function lot() {
    p.ink(SLATE, M.paint, { line: near ? 1 : 0 }); p.slab(14.4, 54.2, -48.6, -37.2, BASE + 0.09);
    p.ink(CREAM, M.paint, { line: 0 }); for (let i = 0; i <= LOT.length; i++) stripe(p, [14.7 + i * 6.6, -48], [14.7 + i * 6.6, -38], 0.16, BASE + 0.12);
    for (const [x, z] of POLES) { p.ink(CREAM).rod(x, 0, z, x, 7.0, z, near ? 0.1 : 0.16); if (near) { p.ink(BRASS).lathe([[0.1, 6.9], [0.22, 7.04], [0.02, 7.3]], x, 0, z, 5, false); p.ink(NAVY).box(x - 0.22, x + 0.22, 0, 0.6, z - 0.22, z + 0.22, "d"); } }
    office();
    if (!near) { p.ink(RED, M.cloth); for (const z of [-37.4, -48.4]) p.box(14.6, 54, 6.2, 6.6, z - 0.03, z + 0.03, "ud"); return; }
    // Pennants from pole to pole, and bulbs above them for the evening.
    const flags = [RED, CREAM, NAVY, BRASS, paint("#2e7a78")], line = (a: readonly [number, number], b: readonly [number, number], n: number) => { const A: V3 = [a[0], 6.8, a[1]], B: V3 = [b[0], 6.8, b[1]]; bunting(p, A, B, 0.9, fine ? n : round(n / 3), d, flags); };
    for (let i = 0; i < 3; i++) { line(POLES[i]!, POLES[i + 1]!, 15); line(POLES[i + 4]!, POLES[i + 5]!, 15); if (i) line(POLES[i]!, POLES[i + 3 + (i % 2)]!, 14); festoon(p, [POLES[i]![0], 7, POLES[i]![1]], [POLES[i + 1]![0], 7, POLES[i + 1]![1]], 0.5, fine ? 13 : 4, d, [BULB], 0.16); }
    // What they ask. It can be talked about.
    const ask = ["18.5", "9.75", "32", "24", "14.5", "61"];
    for (const [i, x] of LOT.entries()) { const [bx, bz] = priceAt(x); p.at(bx, BASE, bz, 0, () => {
      p.ink(BRASS).box(-0.62, 0.62, 0.5, 1.66, -0.06, 0.06, "").ink(C.bark); for (const e of [-0.5, 0.5]) p.rod(e, 0, 0.18, e, 0.6, 0, 0.05).rod(e, 0, -0.18, e, 0.6, 0, 0.05);
      const c = i % 2 ? CREAM : RED; p.ink(c, M.paint, { glow: 0.4 }).face(-0.55, 0.55, 0.57, 1.59, 0.08); if (!fine) return;
      p.ink(i % 2 ? RED : CREAM, M.paint, { line: 0, glow: 0.4 }); const put = (o: [Pt, Pt, Pt, Pt]) => p.quad(...o[0], 0.1, ...o[1], 0.1, ...o[2], 0.1, ...o[3], 0.1); letters("Rs", 0.2, 0.045, put, 1.34); letters(ask[i]!, 0.38, 0.085, put, 0.9); letters("LAC", 0.2, 0.045, put, 0.64);
    }); }
  }
  /** The man who sells them sits in here. It has the same brass as the big house. */
  function office() {
    p.at(OFFICE[0], 0, OFFICE[1], 0, () => {
      p.ink(CREAM, M.paint, { glow: 0.15 }).box(-3, 3, 0, 3.9, -2.2, 2.2, "d"); p.ink(NAVY).box(-3.5, 3.5, 3.9, 4.24, -2.7, 3.0, ""); p.ink(BRASS, M.paint, { glow: 0.2 }).box(-3.56, 3.56, 4.0, 4.12, -2.76, 3.06, "ud");
      if (!near) return;
      p.ink(NAVY).box(-3.08, 3.08, 0, 0.8, -2.28, 2.28, "d"); p.ink(BRASS).box(-3.1, 3.1, 0.8, 0.9, -2.3, 2.3, "d");
      doors(p, 1.7, BASE, 1.5, 3.3, 2.2, RED, BRASS, d, false); framed(p, -1.1, 1.3, 2.8, 1.9, 2.2, { trim: BRASS, wood: NAVY, cols: 4, rows: 2, phase: LIT[1]! });
      for (const e of [1, -1]) p.at(e * 3, 0, 0, (e * PI) / 2, () => framed(p, 0, 1.4, 2.4, 1.7, 0, { trim: BRASS, wood: NAVY, cols: 3, rows: 2, phase: LIT[e > 0 ? 2 : 4]! }));
      board(p, out, "midtown", 0, 4.86, 2.4, 6.2, BRASS, 0.14); p.ink(NAVY).box(-3.1, 3.1, 4.24, 5.24, 2.1, 2.4, "");
      if (fine) festoon(p, [-3.3, 3.86, 2.9], [3.3, 3.86, 2.9], 0.05, 12, d, [BULB], 0.12);
    });
  }

  /* ---- the plane trees ---- */
  function grove() {
    for (const [x, z] of BEDS) p.at(x, BASE, z, 0, () => {
      // A bed of stone with a seat of planks on its rim.
      p.ink(near ? STONE : CREAM, M.block).box(-1.7, 1.7, 0, 0.44, -1.7, 1.7, near ? "du" : "d"); if (!near) return;
      p.ink(C.wood, M.plank); for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => p.box(-1.7, 1.7, 0.44, 0.54, 1.22, 1.72, "b"));
      p.ink(paint("#5b4030"), M.earth).slab(-1.24, 1.24, -1.24, 1.24, 0.4); if (!fine) return;
      p.ink(LAWN, M.leaf); for (const [u, v, r] of [[-0.75, 0.7, 0.42], [0.8, -0.6, 0.46], [0.7, 0.8, 0.34]] as const) p.lathe([[r, 0], [r * 0.9, r * 0.6], [0.03, r]], u, 0.4, v, 7, true);
    });
    if (!near) return;
    // Between them a carpet of diamonds.
    for (let i = 0; i < (fine ? 9 : 5); i++) { const z = fine ? 1.2 - i * 4.9 : -1 - i * 9; if (Math.abs(z - Z) < 2.4) continue; p.ink(i % 2 ? CLAY : DEEP, M.paint, { line: 1 }); tile(p, [[-25, z], [-23.15, z - 1.6], [-21.3, z], [-23.15, z + 1.6]], BASE + 0.06); p.ink(CREAM, M.paint, { line: 1 }); tile(p, [[-24.1, z], [-23.15, z - 0.8], [-22.2, z], [-23.15, z + 0.8]], BASE + 0.09); }
  }

  /** Newspapers in both languages, cigarettes for nobody, and the best gossip in Meridian. */
  function news() {
    p.at(KIOSK[0], BASE, KIOSK[1], 0.2, () => {
      const n = 8, t = PI / 8, r = 1.45;
      p.ink(paint("#1f5f62")).lathe([[r, 0], [r, 1.1]], 0, 0, 0, n, false, t); p.ink(BRASS).lathe([[r, 1.08], [r + 0.14, 1.1], [r + 0.14, 1.2], [r - 0.3, 1.22]], 0, 0, 0, n, false, t);
      p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }).lathe([[r - 0.5, 1.2], [r - 0.5, 2.9]], 0, 0, 0, n, false, t);
      p.ink(paint("#1f5f62")); for (let i = 0; i < n; i++) { const a = t + (i / n) * 2 * PI; p.rod((r - 0.08) * sin(a), 1.2, (r - 0.08) * cos(a), (r - 0.08) * sin(a), 2.95, (r - 0.08) * cos(a), 0.07); }
      for (let i = 0; i < n; i++) p.ink(i % 2 ? CREAM : paint("#1f5f62"), M.cloth).lathe([[r + 0.55, 2.62], [r - 0.1, 3.05]], 0, 0, 0, 1, false, t + (i / n) * 2 * PI, (2 * PI) / n);
      p.ink(paint("#1f5f62")).lathe([[r - 0.06, 2.9], [r - 0.06, 3.2], [r + 0.06, 3.24], [r + 0.06, 3.36], [r * 0.72, 3.72], [r * 0.3, 3.98], [0.1, 4.08], [0.08, 4.3], [0.01, 4.7]], 0, 0, 0, n, false, t);
      if (!fine) return;
      // Racks of papers, headlines out.
      for (let i = 0; i < n; i++) p.at(0, 0, 0, (i / n) * 2 * PI, () => { for (const [u, v] of [[-0.3, 0.2], [0.24, 0.2], [-0.3, 0.64], [0.24, 0.64]] as const) { const z = r * cos(PI / n) + 0.03; p.ink([CREAM, paint("#e8d3a8"), RED, BRASS, paint("#8fbfb2")][(i * 3 + round(u * 9 + v * 11 + 9)) % 5]!, M.paint, { line: 1, glow: 0.2 }).box(u - 0.23, u + 0.23, v, v + 0.38, z, z + 0.04, "b"); p.ink(INK, M.paint, { line: 0 }).face(u - 0.18, u + 0.18, v + 0.28, v + 0.33, z + 0.055); } });
      p.ink(paint("#3a2f4a"), M.paint, { line: 0 }); p.at(0, 0, 0, 0.1, () => p.flat([[-0.26, 1.24], [0.26, 1.24], [0.22, 1.76], [0.1, 1.84], [0.14, 2.06], [0, 2.2], [-0.14, 2.06], [-0.1, 1.84], [-0.22, 1.76]], r - 0.42));
    });
  }

  function tea() {
    for (const [i, [x, z]] of TABLES.entries()) { parasol(p, x, z, BASE, 1.9, 2.75, i % 2 ? RED : NAVY, CREAM, d); if (fine) cafeTable(p, out, x, z, BASE, d, 41 + i * 7, CREAM, 3, 0.75); }
    if (fine) for (const [i, [x, z]] of TABLES.entries()) if (i) { const [a, b] = TABLES[i - 1]!; festoon(p, [a, 3.9, b], [x, 3.9, z], 0.5, 8, d, [BULB], 0.13); }
  }

  /* ---- who is here ---- */
  function pigeon(x: number, y: number, z: number, yaw: number, dark: boolean, peck: boolean) {
    p.at(x, y, z, yaw, () => { p.ink(dark ? SLATE : paint("#a9a6b4"), M.paint, { line: 1 }); tube(p, [0, 0.2, -0.24], [0, 0.24, 0.14], 0.03, 0.15, 5, true); const h: V3 = peck ? [0, 0.1, 0.36] : [0, 0.46, 0.22]; tube(p, [0, 0.26, 0.1], h, 0.12, 0.07, 5, true); p.ink(C.rose, M.paint, { line: 0 }).rod(0, 0, 0.02, 0, 0.16, 0.02, 0.03); });
  }
  function life() {
    // Somebody with a bag of grain, and everybody who has heard about it.
    person(p, out, 26.2, BASE, 0.8, -0.5, 411, 7, "elder"); person(p, out, 24.4, BASE, 1.6, 0.6, 412, 8, "child"); person(p, out, 28.4, BASE, 1.7, -1.6, 413, 0, "dupatta");
    for (let i = 0; i < 17; i++) { const a = i * 2.4, r = 0.75 + 0.34 * Math.sqrt(i) * 1.5; pigeon(26 + r * cos(a) * 1.35, BASE + 0.03, -1.3 + r * sin(a) * 0.8, a * 1.7, i % 3 === 0, i % 2 === 0); }
    for (const [a, r, y] of [[0.4, 2.5, 0.52], [1.0, 2.5, 0.52], [2.6, 1.95, 0.92], [4.4, 2.5, 0.52]] as const) pigeon(X + r * cos(a), BASE + y - 0.1, Z + r * sin(a), a, y > 0.6, false);
    // On the steps of the dial, checking a watch against it.
    person(p, out, X - 3.8, BASE, Z + 3.2, 2.3, 421, 4, "sadri"); person(p, out, X - 5.2, BASE, Z + 1.8, 1.9, 422, 2, "office"); person(p, out, X + 1.3, BASE - 0.12, Z + 2.9, 0.4, 423, 1, "braid");
    // The shoeshine: a high chair, a box with a brass foot, and a customer who reads.
    p.at(20.4, BASE, -4.6, 0.5, () => { p.ink(RED).box(-0.5, 0.5, 0, 0.56, -0.5, 0.5, "d"); p.ink(C.bark).box(-0.26, 0.26, 0, 0.34, 0.8, 1.3, "d"); p.ink(BRASS).box(-0.1, 0.1, 0.34, 0.42, 0.88, 1.22, "d"); p.ink(INK); box(p, 0.5, 0, 1.1, 0.16, 0.22, 0.16); p.ink(RED); box(p, 0.74, 0, 1.0, 0.16, 0.22, 0.16); person(p, out, 0, 0, 0.1, 0, 431, 1, "office"); person(p, out, 0, -0.3, 1.85, PI, 432, 1, "kameez"); });
    // The lot: a salesman, a couple who have not decided, a boy with a cloth.
    person(p, out, 22.0, BASE, -36.3, 0.5, 441, 2, "sadri"); person(p, out, 23.1, BASE, -35.6, -2.0, 442, 4, "kameez"); person(p, out, 23.9, BASE, -36.0, -1.9, 443, 5, "dupatta"); person(p, out, 41.1, BASE, -40.4, -1.4, 444, 7, "youth"); person(p, out, 5.4, BASE, -40.7, 0.2, 445, 5, "office");
    // Under the trees.
    for (const [i, [x, z]] of BEDS.entries()) if (i % 3 !== 2) { person(p, out, x + 1.46, BASE - 0.1, z + (i % 2 ? 0.5 : -0.4), PI / 2, 451 + i * 3, 1, (["elder", "kameez", "braid", "youth"] as const)[i % 4]); if (i % 2) person(p, out, x - 0.5, BASE - 0.1, z + 1.46, 0.2, 452 + i * 5, 1); }
    person(p, out, KIOSK[0] + 0.6, BASE, KIOSK[1] + 2.3, PI, 461, 5, "kameez");
  }
};
