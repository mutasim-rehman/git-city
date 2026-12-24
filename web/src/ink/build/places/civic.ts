import { chhatri, dome } from "../house";
import { C, M, PI, archWindow, around, bed, board, box, circle, cos, doors, festoon, flag, framed, hole, hood, min, person, pitched, postLamp, rail, reveal, round, seen, sin, spread, steps, wall, type Draw, type Pt } from "./kit";

/**
 * The civic square at Exchange Point: a sandstone library with blue tiles and a ribbed
 * copper dome, seen down a long mirror of water, between a police bungalow and a fire house.
 */
const STONE = seen("#e6c08a"), PALE = seen("#f1dcb0"), TILE = seen("#2c5f8a"), DARK = seen("#24406b"), FOOT = 2.1, H = 12.4;

export const civic: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  square();
  p.at(0, 0, -20, 0, library);
  p.at(-43.5, 0, -13, 0, police);
  p.at(43.5, 0, -14, 0, fire);
  if (near) crowd();

  function square() {
    p.ink(C.pave, M.paving); spread(p, -59, 59, -39.5, 42, 0.05);
    // The mirror pool, with a dark rim so the building stands on its own reflection.
    p.ink(PALE, M.block).box(-3.9, 3.9, 0, 0.42, 8, 31, "d"); p.ink(DARK).box(-3.3, 3.3, 0.3, 0.425, 8.6, 30.4, "dlrf");
    p.ink(seen("#2a7078"), M.water, { line: 1 }).slab(-3.1, 3.1, 8.8, 30.2, 0.44);
    if (!near) return;
    // Stars laid in the paving either side.
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const x = e * 11.4, z = 10 + i * 6.6; for (const [paint, r, y] of [[PALE, 2.5, 0.07], [TILE, 1.6, 0.085], [C.mustard, 0.7, 0.1]] as const) { p.ink(paint, M.paving); star(x, z, r, y); } }
    for (const e of [-1, 1]) {
      for (const z of [11, 28.4]) postLamp(p, e * 7, z, 0, 5.4, C.deep, d, 2);
      bed(p, e * 19 - 3, e * 19 + 3, 9.5, 29.5, 0.04, 0.7, C.leaf, d, PALE);
    }
  }
  function star(x: number, z: number, r: number, y: number) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = a + PI / 8, c = a - PI / 8; p.quad(x, y, z, x + sin(c) * r * 0.62, y, z + cos(c) * r * 0.62, x + sin(a) * r, y, z + cos(a) * r, x + sin(b) * r * 0.62, y, z + cos(b) * r * 0.62); } }

  /** One arched bay: a tall window in a panel of blue tile. */
  function bay(x: number, z: number, w: number, k: number) {
    const g = hole("point", x, w, 1, 6.6, 2.3, fine ? 6 : 3), W = w / 2 + 0.7;
    if (!near) return void p.ink(TILE).face(x - W, x + W, 0.8, 10, z + 0.02).ink(C.deep, M.glass, { phase: 31 + k * 35 }).face(x - w / 2, x + w / 2, 1, 8, z + 0.06);
    p.ink(TILE); wall(p, x - W, x + W, 0.8, 10, [{ ...g }], z + 0.16);
    p.ink(PALE, M.block).box(x - W - 0.2, x - W, 0.6, 10.2, z, z + 0.3, "bd").box(x + W, x + W + 0.2, 0.6, 10.2, z, z + 0.3, "bd").box(x - W - 0.2, x + W + 0.2, 10, 10.3, z, z + 0.3, "b").box(x - W - 0.2, x + W + 0.2, 0.6, 1, z, z + 0.36, "b");
    hood(p.ink(PALE, M.block), g, 0.2, z + 0.16, z + 0.3, 5.6, fine); reveal(p.ink(STONE, M.block, { hollow: 0.2 }), g, z - 0.5, z + 0.16, true);
    p.ink(C.bark, M.glass, { phase: [31, 66, 101, 136, 171, 206][k % 6]! }).quad(x - w / 2, 1, z - 0.42, x + w / 2, 1, z - 0.42, x + w / 2, 8.9, z - 0.42, x - w / 2, 8.9, z - 0.42, [0, 0, 3, 0, 3, 6, 0, 6]);
    if (!fine) return;
    // Two rosettes and a row of small tiles.
    for (const e of [-1, 1]) { p.ink(PALE, M.paint, { line: 1 }).flat(rosette(x + e * (W - 0.72), 9.24, 0.44), z + 0.18); p.ink(C.mustard, M.paint, { line: 1 }).flat(circle(x + e * (W - 0.72), 9.24, 0.15, 6), z + 0.2); }
  }
  function rosette(x: number, y: number, r: number): Pt[] { return Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, k = i % 2 ? 0.62 : 1; return [x + cos(a) * r * k, y + sin(a) * r * k]; }); }

  function library() {
    const W = 21, D = 13.5;
    // Plinth and broad steps where half the square sits down.
    p.ink(STONE, M.block).box(-W - 3, W + 3, -0.2, FOOT, -D - 2, D + 4, "d"); p.ink(PALE, M.paving); spread(p, -W - 3, W + 3, -D - 2, D + 4, FOOT + 0.01); p.ink(PALE, M.block).box(-W - 3.2, -13, FOOT - 0.3, FOOT + 0.06, D + 3.8, D + 4.2, "b").box(13, W + 3.2, FOOT - 0.3, FOOT + 0.06, D + 3.8, D + 4.2, "b");
    steps(p, -13, 13, D + 4, 0, FOOT, PALE, M.block, 0.66);
    for (const e of [-1, 1]) { p.ink(STONE, M.block); box(p, e * 13.9, 0, D + 6.4, 1.8, 2.3, 4.8); p.ink(PALE, M.block); box(p, e * 13.9, 2.3, D + 6.4, 2.1, 0.26, 5.1, ""); if (near) { p.ink(C.copper, M.iron).lathe([[0.7, 0], [0.5, 0.3], [0.2, 0.6], [0.16, 2.4], [0.4, 2.7]], e * 13.9, 2.5, D + 7.2, 9, true); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 2.6], [0.62, 3], [0.62, 3.5], [0.02, 4]], e * 13.9, 2.5, D + 7.2, 10, true); p.shine(e * 13.9, 0, D + 9, 11, 1, 1); } }
    p.at(0, FOOT, 0, 0, () => {
      around(p, W, D, (w, z, i) => {
        const bays = i % 2 ? [-7.6, 0, 7.6] : [-17.6, -12.2, 12.2, 17.6];
        p.ink(STONE, M.block);
        if (near) wall(p, -w, w, 0, H, bays.map((x) => hole("point", x, 3.2, 1, 6.6, 2.3, fine ? 6 : 3)), z); else p.face(-w, w, 0, H, z);
        bays.forEach((x, k) => bay(x, z, 3.2, k + i * 2));
        if (!near) return;
        for (const [a, b] of (i ? [[-w - 0.4, w + 0.4]] : [[-w - 0.4, -6], [6, w + 0.4]]) as Pt[]) p.ink(PALE, M.block).box(a, b, H - 0.9, H - 0.5, z, z + 0.5, "b").box(a, b, 0, 0.5, z, z + 0.34, "bd");
        // Merlons along the top, cut like leaves.
        const n = round(w / 0.8); p.ink(STONE, M.block).box(-w, w, H - 0.5, H + 0.5, z - 0.4, z + 0.06, "d");
        if (fine) { p.ink(PALE); for (let k = 0; k < n; k++) { const x = -w + ((k + 0.5) * 2 * w) / n; p.flat([[x - 0.56, H + 0.5], [x + 0.56, H + 0.5], [x + 0.5, H + 1], [x, H + 1.55], [x - 0.5, H + 1]], z + 0.02); } } else p.ink(PALE, M.jali, { phase: 40 }).box(-w, w, H + 0.5, H + 1.3, z - 0.1, z + 0.04, "bd");
        if (i === 2) doors(p, 0, 0, 3, 4.6, z, C.wood, PALE, d);
      });
      p.ink(C.roofing, M.roof).slab(-W, W, -D, D, H + 0.02);
      gatehouse(D);
      // The dome: a drum of windows, then sixteen ribs of green copper.
      const n = fine ? 16 : 10;
      p.ink(STONE, M.block).lathe([[9.6, H], [9.6, H + 1.4], [8.7, H + 1.4], [8.7, H + 5]], 0, 0, -1.5, n, false); p.ink(TILE).lathe([[8.74, H + 4], [8.74, H + 4.7]], 0, 0, -1.5, n, false); p.ink(PALE, M.block).lathe([[8.7, H + 4.9], [9.3, H + 5.1], [9.3, H + 5.5], [8.6, H + 5.6]], 0, 0, -1.5, n, false);
      if (near) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI; p.at(0, 0, -1.5, a, () => archWindow(p, "round", 0, H + 1.7, 1.2, 1.3, 0.6, 8.52, C.deep, PALE, M.block, fine ? 1 : 0, 31 + ((i * 35) % 210))); }
      dome(p, 0, H + 1.4, -1.5, 8.5, C.copper, PALE, d, true);
      for (const x of [-17.6, 17.6]) for (const z of [-10, 10]) chhatri(p, x, H + 0.4, z, 1.9, { wall: PALE, trim: PALE }, C.copper, d, 8);
      if (near) for (let i = 0; i < 6; i++) p.shine(-20 + i * 8, 0, D + 3, 8.5, 0.8, 0);
    });
  }
  /** The great door: a frame of tile twice as tall as it needs to be. */
  function gatehouse(D: number) {
    const w = 6.6, z = D + 2.4, h = 17.4, g = hole("ogee", 0, 7.6, 0, 7.4, 4.6, fine ? 8 : 4);
    p.ink(STONE, M.block); wall(p, -w, w, 0, h, [g], z); for (const e of [-1, 1]) p.at(e * w, 0, z - 2.2, e * (PI / 2), () => p.face(-2.2, 2.2, 0, h, 0)); p.at(0, 0, z - 4.4, PI, () => p.face(-w, w, H, h, 0)); p.ink(C.roofing, M.roof).slab(-w, w, z - 4.4, z, h - 0.1);
    reveal(p.ink(PALE, M.block, { hollow: 0.12 }), g, D, z, false);
    portal(D + 0.02);
    p.shine(0, 0, z - 0.6, 12, 1.2, 1);
    // Bands of tile round the opening, with a run of stars. From across the city only the blue is left.
    if (!near) { p.ink(TILE).face(-w + 1.9, w - 1.9, h - 3.3, h - 0.7, z + 0.05).ink(DARK); for (const e of [-1, 1]) p.face(e * (w - 1.1) - 0.8, e * (w - 1.1) + 0.8, 0.6, h - 0.7, z + 0.05); return; }
    p.ink(DARK).box(-w + 0.3, -w + 1.9, 0.6, h - 0.7, z, z + 0.08, "bd").box(w - 1.9, w - 0.3, 0.6, h - 0.7, z, z + 0.08, "bd"); p.ink(TILE).box(-w + 1.9, w - 1.9, h - 3.3, h - 0.7, z, z + 0.07, "blr");
    for (const e of [-1, 1]) { p.ink(TILE).flat(([[4.6, 8.6], [4.6, 13.9], [0.2, 13.9], [0.2, 13], [1.4, 11.6], [2.9, 10.3]] as Pt[]).map(([x, y]): Pt => [e * x, y]), z + 0.05); if (fine) p.ink(C.mustard, M.paint, { line: 1 }).flat(rosette(e * 3.5, 12.4, 0.7), z + 0.09); }
    if (fine) for (const e of [-1, 1]) for (let i = 0; i < 10; i++) { const x = e * (w - 1.1), y = 1.6 + i * 1.62; p.ink(i % 2 ? C.mustard : PALE, M.paint, { line: 1 }).flat(rosette(x, y, 0.56), z + 0.1); p.ink(i % 2 ? PALE : TILE, M.paint, { line: 1 }).flat(circle(x, y, 0.2, 6), z + 0.12); }
    hood(p.ink(PALE, M.block), g, 0.34, z, z + 0.24, 7.4, fine);
    p.ink(PALE, M.block).box(-w - 0.3, w + 0.3, h - 0.7, h - 0.3, z - 0.2, z + 0.36, "b").box(-w - 0.1, w + 0.1, h - 0.3, h + 0.5, z - 0.4, z + 0.12, "d");
    board(p, out, "library", 0, h - 2, z + 0.08, 8.8, C.brass, 0.1);
    for (const e of [-1, 1]) { p.ink(STONE, M.block).lathe([[1.1, 0], [1.1, h + 0.6], [1.35, h + 0.8], [1.35, h + 1.1]], e * (w + 0.5), 0, z - 0.5, fine ? 8 : 5, false); chhatri(p, e * (w + 0.5), h + 1.1, z - 0.5, 1.15, { wall: PALE, trim: PALE }, C.copper, d, 6); }
    if (fine) for (let k = 0; k < 9; k++) { const x = -w + 0.7 + (k * (2 * w - 1.4)) / 8; p.ink(PALE).flat([[x - 0.6, h + 0.5], [x + 0.6, h + 0.5], [x + 0.5, h + 1.1], [x, h + 1.7], [x - 0.5, h + 1.1]], z + 0.1); }
  }

  /** The back of the recess: a carved door between two cypresses in tile, and a lattice that lets the reading room glow. */
  function portal(z: number) {
    const w = hole("point", 0, 4.2, 6.7, 8.7, 2.1, fine ? 6 : 3), leaf: Pt[] = [[-2.1, 6.7], [2.1, 6.7], ...[...w.head].reverse()];
    p.ink(PALE, M.block).face(-4, 4, 0, 13.3, z);
    p.ink(seen("#f0b45c"), M.jali, { phase: 120 }).flat(leaf, z + 0.06);
    doors(p, 0, 0, 3.6, 5.5, z + 0.04, C.wood, PALE, d);
    if (!near) return;
    p.ink(seen("#f0b45c"), M.jali, { phase: 100 }).face(-1.8, 1.8, 4.4, 5.46, z + 0.13);
    // Blue tile round the lattice, cut to the great arch by the wall in front.
    p.ink(TILE); wall(p, -3.7, 3.7, 6.3, 13.2, [{ ...w }], z + 0.08); hood(p.ink(PALE, M.block), w, 0.24, z + 0.08, z + 0.24, 2, fine);
    p.ink(DARK).box(-3.7, 3.7, 5.86, 6.62, z, z + 0.16, "b"); p.ink(PALE, M.block).box(-3.8, 3.8, 5.72, 5.88, z, z + 0.24, "b").box(-3.8, 3.8, 6.6, 6.76, z, z + 0.24, "b");
    for (const e of [-1, 1]) {
      // A cypress on yellow, as on the walls of Wazir Khan's mosque.
      const x = e * 2.9;
      p.ink(DARK).face(x - 0.72, x + 0.72, 0.5, 5.6, z + 0.04); p.ink(seen("#e2ab4a")).face(x - 0.58, x + 0.58, 0.66, 5.44, z + 0.06);
      p.ink(C.deep).flat([[x, 0.9], [x + 0.2, 1.3], [x + 0.42, 2], [x + 0.38, 3], [x + 0.2, 4.2], [x, 5.1], [x - 0.2, 4.2], [x - 0.38, 3], [x - 0.42, 2], [x - 0.2, 1.3]], z + 0.08);
      if (!fine) continue;
      p.ink(C.red, M.paint, { line: 1 }); for (const y of [1.9, 2.8, 3.7]) p.flat(rosette(x, y, 0.2), z + 0.1);
      p.ink(C.mustard, M.paint, { line: 1 }).flat(rosette(e * 2.75, 10.2, 0.42), z + 0.12);
    }
    if (!fine) return;
    for (let i = 0; i < 7; i++) p.ink(i % 2 ? PALE : C.mustard, M.paint, { line: 1 }).flat(rosette(-3.18 + i * 1.06, 6.24, 0.26), z + 0.18);
    // Brass studs across both leaves, and a ring on each.
    p.ink(C.brass, M.iron, { line: 1 }); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) p.plate(circle(e * (0.36 + i * 0.56), 0.24 + j * 1.28, 0.07, 6), z + 0.06, z + 0.16);
  }

  /** A brick bungalow with a deep verandah, a blue lamp and a mast that listens. */
  function police() {
    const W = 12, D = 7.5, h = 5.8, z = D + 3.4;
    p.ink(C.stone, M.block).box(-W - 0.6, W + 0.6, 0, 0.34, -D - 0.4, z + 0.5, "d");
    p.at(0, 0.3, 0, 0, () => {
      around(p, W, D, (w, q, i) => { p.ink(C.brick, M.brick).face(-w, w, 0, h, q); if (!near) return; for (const x of i % 2 ? [-3.6, 3.6] : i ? [-8, -3, 3, 8] : [-8.6, -4.6, 4.6, 8.6]) framed(p, x, 1.4, 1.7, 2.5, q, { wood: DARK, trim: C.white, cols: 2, rows: 3, phase: 31 + ((x + 9) | 0) * 7 }); });
      doors(p, 0, 0, 2.8, 4.3, D, DARK, C.white, d);
      // Verandah: five lime-washed arches under a tiled slope.
      const holes = [-9.4, -4.7, 0, 4.7, 9.4].map((x) => hole("round", x, 3.5, 0, 2.5, 1.4, fine ? 6 : 3));
      p.ink(C.white, M.plaster, { phase: 121 }); wall(p, -W, W, 0, 4.7, holes, z); if (near) { p.ink(C.white, M.paint, { hollow: 0.12 }); holes.forEach((g) => reveal(p, g, z - 0.4, z, false)); for (const e of [-1, 1]) p.ink(C.white, M.plaster, { phase: 121 }).at(e * W, 0, (D + z) / 2, e * (PI / 2), () => p.face(-1.7, 1.7, 0, 4.7, 0)); }
      p.ink(C.clay, M.tin).quad(-W - 0.5, 4.6, z + 0.6, W + 0.5, 4.6, z + 0.6, W + 0.5, 6.1, D, -W - 0.5, 6.1, D); if (near) p.ink(C.white).box(-W - 0.5, W + 0.5, 4.42, 4.66, z + 0.5, z + 0.66, "b");
      p.ink(DARK).box(-W, W, 6.1, 7.6, D - 0.3, D + 0.02, "bd"); p.ink(C.crimson).box(-W, W, 7.6, 7.9, D - 0.34, D + 0.08, "bd"); p.ink(C.white).box(-W, W, 7.9, 8.1, D - 0.4, D + 0.14, "bd");
      board(p, out, "police", 0, 6.86, D + 0.02, 9.4, C.white, 0.12);
      p.ink(C.roofing, M.roof).slab(-W, W, -D, D, h + 0.02);
      // An upper room for the control desk.
      p.at(-5.5, h, -2, 0, () => { around(p, 5, 4.4, (w, q, i) => { p.ink(C.brick, M.brick).face(-w, w, 0, 4.4, q); if (near) framed(p, 0, 1.2, w * 1.3, 1.9, q, { wood: DARK, trim: C.white, cols: 4, rows: 2, phase: 101 + i * 35 }); }); pitched(p, 5, 4.4, 4.4, 2.2, 0.8, C.clay, d, { hip: 4 }); });
      if (near) { p.ink(C.ink, M.iron).rod(0, 4.2, z + 0.1, 0, 4.2, z + 1, 0.05); p.ink(seen("#4f7fd0"), M.lamp, { phase: 8 }).box(-0.34, 0.34, 3.3, 4.1, z + 0.66, z + 1.3, ""); p.ink(C.ink, M.iron).box(-0.42, 0.42, 4.1, 4.24, z + 0.58, z + 1.38, ""); }
      p.shine(0, 0, z + 1.4, 8, 0.9, 5); p.shine(-8, 0, z - 1, 7, 0.7, 0); p.shine(8, 0, z - 1, 7, 0.7, 0);
    });
    mast(9, -3.4, 17);
    flag(p, -13.4, 12.6, 0, 11, C.green, d, C.white);
    if (near) for (const e of [-1, 1]) bed(p, e * 7 - 4, e * 7 + 4, z + 1, z + 2, 0.04, 0.5, C.leaf, d);
  }
  /** A lattice mast with floodlights and an aerial. */
  function mast(x: number, z: number, h: number) {
    p.at(x, 5.8, z, 0, () => {
      p.ink(C.crimson, M.iron); const w = (y: number) => 1.3 - (y / h) * 0.95, n = fine ? 7 : 3;
      for (const a of [-1, 1]) for (const c of [-1, 1]) p.rod(a * w(0), 0, c * w(0), a * w(h), h, c * w(h), 0.1);
      if (near) for (let i = 0; i < n; i++) { const y0 = (i * h) / n, y1 = ((i + 1) * h) / n, a = w(y0), b = w(y1); p.ink(i % 2 ? C.white : C.crimson, M.iron, { line: 1 }); for (const e of [-1, 1]) p.rod(-a, y0, e * a, b, y1, e * b, 0.05).rod(e * a, y0, -a, e * b, y1, b, 0.05).rod(-b, y1, e * b, b, y1, e * b, 0.05).rod(e * b, y1, -b, e * b, y1, b, 0.05); }
      p.ink(C.ink, M.iron).rod(0, h, 0, 0, h + 5, 0, 0.06); if (fine) for (const y of [1.6, 2.6, 3.6]) p.rod(-0.9 + y * 0.12, h + y, 0, 0.9 - y * 0.12, h + y, 0, 0.035);
      if (near) for (const e of [-1, 1]) { p.ink(C.ink, M.iron).box(e * 0.9 - 0.34, e * 0.9 + 0.34, h - 0.3, h + 0.34, 0.3, 0.7, ""); p.ink(C.glow, M.lamp, { phase: 9 }).face(e * 0.9 - 0.28, e * 0.9 + 0.28, h - 0.22, h + 0.26, 0.72); }
    });
  }

  /** Red doors, a polished engine and a tower for drying hoses. */
  function fire() {
    const W = 12, D = 9, h = 11.4;
    around(p, W, D, (w, z, i) => {
      if (i) p.ink(C.brick, M.brick).face(-w, w, 0, h, z);
      if (!near) return;
      p.ink(C.white, M.block).box(-w - 0.2, w + 0.2, 7.3, 7.7, z, z + 0.24, "b").box(-w - 0.5, w + 0.5, h - 0.2, h + 0.3, z - 0.3, z + 0.5, "b"); p.ink(C.brick, M.brick).box(-w, w, h + 0.3, h + 1.2, z - 0.4, z, "d");
      if (i) for (const x of i % 2 ? [-5.4, 0, 5.4] : [-8, -2.7, 2.7, 8]) { framed(p, x, 8.2, 1.7, 2.2, z, { wood: C.red, trim: C.white, phase: 31 + i * 35 }); framed(p, x, 2, 1.7, 2.8, z, { wood: C.red, trim: C.white, phase: 7 }); }
    });
    const gates = [-6, 6].map((x) => hole("segment", x, 7.8, 0, 5.4, 1.1, fine ? 6 : 3));
    p.ink(C.brick, M.brick); wall(p, -W, W, 0, h, gates, D);
    p.ink(C.roofing, M.roof).slab(-W, W, -D, D, h);
    for (const g of gates) { if (near) hood(p.ink(C.white, M.block), g, 0.5, D, D + 0.24, 5.4, fine); reveal(p.ink(C.rust, M.brick, { hollow: 0.2 }), g, D - 0.8, D, false); }
    // The right-hand door is shut, the left one is folded back to show the engine.
    p.ink(C.red, M.plank).face(2.1, 9.9, 0, 6.5, D - 0.6); p.ink("#1b1a1f", M.paint, { hollow: 0.86 }).face(-9.9, -2.1, 0, 6.5, D - 7.6);
    if (near) {
      p.ink(C.stone, M.block).slab(-10, -2, D - 7.6, D, 0.08); p.ink(C.rust, M.brick, { hollow: 0.4 }); for (const e of [-1, 1]) p.at(-6 + e * 3.95, 0, D - 4, -e * (PI / 2), () => p.face(-3.6, 3.6, 0, 6.6, 0));
      for (let i = 0; i < 4; i++) { const x = 3.08 + i * 1.95; p.ink(C.crimson).box(x - 0.86, x + 0.86, 0.3, 2.7, D - 0.6, D - 0.5, "b"); p.ink(C.deep, M.glass, { phase: 66 }).quad(x - 0.76, 3.2, D - 0.56, x + 0.76, 3.2, D - 0.56, x + 0.76, 5, D - 0.56, x - 0.76, 5, D - 0.56, [0, 0, 2, 0, 2, 2, 0, 2]); }
      for (const [x, yaw] of [[-9.9, 1.25], [-2.1, -1.25]] as const) p.at(x, 0, D, yaw, () => { p.ink(C.red, M.plank).box(x < -5 ? 0 : -1.9, x < -5 ? 1.9 : 0, 0.1, 5.3, -0.08, 0.08, ""); });
      p.at(-6, 0.05, D - 2.2, 0, engine);
      for (const x of [-9.4, -6, -2.6, 2.6, 6, 9.4]) framed(p, x, 8.2, 1.7, 2.2, D, { wood: C.red, trim: C.white, cols: 2, rows: 2, phase: [31, 66, 7, 101, 136, 12][round((x + 9.4) / 3.7)]! });
      p.shine(-6, 0, D - 2, 9, 1.1, 1); p.shine(-6, 0, D + 3, 9, 0.9, 2); p.shine(6, 0, D + 2, 8, 0.8, 0);
    }
    // A stepped front with the name on it.
    p.ink(C.brick, M.brick).plate([[-7.6, h + 1.2], [7.6, h + 1.2], [7.6, h + 2.6], [4.4, h + 2.6], [4.4, h + 4], [1.8, h + 4], [1.8, h + 5.2], [-1.8, h + 5.2], [-1.8, h + 4], [-4.4, h + 4], [-4.4, h + 2.6], [-7.6, h + 2.6]], D - 0.5, D, true);
    if (near) { p.ink(C.white, M.block); for (const [a, b, y] of [[-7.8, -4.3, 2.6], [4.3, 7.8, 2.6], [-4.6, -1.7, 4], [1.7, 4.6, 4], [-2, 2, 5.2]] as const) p.box(a, b, h + y, h + y + 0.26, D - 0.6, D + 0.14, "b"); }
    board(p, out, "fire", 0, h + 1.9, D, 10.6, C.white, 0.14);
    if (near) { p.ink(C.brass).lathe([[0.62, 0], [0.5, 0.3], [0.36, 0.8], [0.1, 1], [0.02, 1.02]], 0, h + 3, D + 0.2, 10, true); p.ink(C.ink, M.iron).rod(0, h + 4, D, 0, h + 4, D + 0.7, 0.05); }
    // Hose tower.
    p.at(8.6, 0, -12.6, 0, () => {
      const t = 2.6, H2 = 23;
      around(p, t, t, (w, z, i) => {
        p.ink(C.brick, M.brick).face(-w, w, 0, H2, z); if (!near) return;
        p.ink(C.white, M.block); for (const y of [7.4, 14, 18.6]) p.box(-w - 0.2, w + 0.2, y, y + 0.36, z, z + 0.24, "b"); p.box(-w - 0.4, w + 0.4, H2 - 0.3, H2 + 0.2, z - 0.2, z + 0.4, "b");
        archWindow(p, "round", 0, 19.6, 2.2, 1.4, 1.1, z, C.bark, C.white, M.block, d, 101); if (fine) { p.ink(C.bark, M.slat).face(-1, 1, 19.7, 21.2, z + 0.06); framed(p, 0, 9, 1.2, 2, z, { wood: C.red, trim: C.white, phase: i ? 7 : 31 }); framed(p, 0, 15.2, 1.2, 1.8, z, { wood: C.red, trim: C.white, phase: 66 }); }
      });
      p.ink(C.slate, M.tin).lathe([[(t + 0.7) * 1.414, H2 + 0.1], [0.05, H2 + 5]], 0, 0, 0, 4, false, PI / 4); p.ink(C.brass, M.iron).lathe([[0.2, 0], [0.06, 0.6], [0.05, 2.4]], 0, H2 + 4.8, 0, 6, true);
      if (fine) for (const [i, x] of [-1.6, -0.5, 0.6, 1.7].entries()) p.ink([C.sand, C.crimson, C.sand, C.mustard][i]!, M.cloth).box(x - 0.16, x + 0.16, 5 + i * 0.5, 18.4, t + 0.3, t + 0.42, "");
    });
  }
  /** A Bedford of about 1968, red and brass, nose to the street. */
  function engine() {
    const W = 1.45, wheel = (x: number, z: number) => p.at(x, 0.62, z, x > 0 ? PI / 2 : -PI / 2, () => { p.ink(C.ink).plate(circle(0, 0, 0.62, fine ? 14 : 8), -0.2, 0.2, true); p.ink(C.red).plate(circle(0, 0, 0.36, 10), 0.18, 0.24); p.ink(C.brass).plate(circle(0, 0, 0.12, 6), 0.22, 0.3); });
    for (const z of [1.6, -4]) for (const e of [-1, 1]) wheel(e * (W + 0.02), z);
    p.ink(C.red).box(-W, W, 0.6, 1.75, -5.4, 2.6, ""); p.ink(C.crimson).box(-W + 0.05, W - 0.05, 1.75, 2.5, -5.4, -0.2, "d");
    // Cab, windscreen in two panes, a round nose and big lamps.
    p.ink(C.red).box(-W, W, 1.75, 3.1, 0, 2, "d"); p.ink(C.white).box(-W - 0.04, W + 0.04, 3.1, 3.34, -0.1, 2.14, "d"); p.ink(C.deep, M.glass, { phase: 5 }).quad(-W + 0.14, 2, 2.03, W - 0.14, 2, 2.03, W - 0.14, 2.96, 2.03, -W + 0.14, 2.96, 2.03, [0, 0, 2, 0, 2, 1, 0, 1]);
    p.ink(C.red).lathe([[0.86, 0.75], [0.92, 1.2], [0.7, 1.74], [0.02, 1.9]], 0, 0, 2.35, 12, true); p.ink(C.steel, M.slat).box(-0.6, 0.6, 0.8, 1.5, 3.1, 3.22, "b");
    for (const e of [-1, 1]) { p.ink(C.brass).at(e * 1.02, 1.25, 2.6, 0, () => p.plate(circle(0, 0, 0.27, 10), 0, 0.2)); p.ink(C.glow, M.lamp, { phase: 9 }).at(e * 1.02, 1.25, 2.6, 0, () => p.plate(circle(0, 0, 0.2, 10), 0.18, 0.24)); }
    p.ink(C.steel, M.iron).box(-W - 0.1, W + 0.1, 0.5, 0.78, 2.6, 2.86, "");
    p.ink(seen("#4f7fd0"), M.lamp, { phase: 8 }).lathe([[0.22, 3.34], [0.2, 3.6], [0.02, 3.7]], 0, 0, 1, 8, true);
    // The ladder over everything.
    p.ink(C.pale, M.plank); for (const e of [-0.4, 0.4]) p.rod(e, 3.0, -5.8, e, 3.62, 1.8, 0.07); for (let i = 0; i < (fine ? 13 : 5); i++) { const t = (i + 0.5) / (fine ? 13 : 5); p.rod(-0.4, 3 + 0.62 * t, -5.8 + 7.6 * t, 0.4, 3 + 0.62 * t, -5.8 + 7.6 * t, 0.045); }
    p.ink(C.brass, M.iron).lathe([[0.02, 0], [0.24, 0.05], [0.16, 0.34], [0.02, 0.44]], -1.05, 2.5, 2.2, 8, true);
  }

  /** Readers on the steps, officers at the gate, firemen with a cloth in hand. */
  function crowd() {
    if (!fine) return;
    // On the steps: seat heights follow the tread they sit on.
    const step = (z: number) => max0(FOOT - ((z + 2.5) / 4.62) * FOOT);
    for (const [x, z, k, pose, look] of [[-10.6, -1.5, 1, 1, "youth"], [-9.4, -1.5, 2, 1, "braid"], [-6.2, -0.2, 3, 1, "office"], [-11.4, 0.5, 4, 1, "dupatta"], [6.4, -1.5, 5, 1, "youth"], [9.8, -0.2, 6, 1, "kameez"], [10.8, -0.2, 7, 1, "elder"], [7.4, 1.1, 8, 1, "braid"], [11.6, 1.1, 9, 1, "child"]] as const) person(p, out, x, step(z) - 0.3, z, 0.2 * sin(k * 5), k * 37 + 3, pose, look);
    for (const [x, z, yaw, pose, k, look] of [[-3, -4.4, 0.4, 2, 1, "office"], [-2, -4, -2.4, 2, 2, "dupatta"], [3.4, -5, 0, 3, 3, "youth"], [17, -5, 0.2, 5, 4, "elder"], [-18, -4.4, 0.8, 7, 5, "braid"]] as const) person(p, out, x, FOOT, z, yaw, k * 61 + 9, pose, look);
    for (const [x, z, yaw, pose, k, look] of [[-6, 7, 0.3, 0, 1, "kameez"], [5.4, 33, PI, 5, 2, "elder"], [6.6, 33.4, PI + 0.2, 2, 3, "sadri"], [-4.9, 24, PI / 2, 0, 4, "child"], [-5.4, 20, 1.9, 8, 5, "child"], [4.9, 14, -PI / 2, 3, 6, "braid"], [-15, 34, 0.6, 6, 7, "kameez"], [24.6, 18, -1.4, 2, 8, "office"], [25.6, 17.2, 1.2, 2, 9, "dupatta"], [-46.4, 2.6, 0.2, 5, 10, "worker"], [-40, 4.4, 0.1, 4, 11, "office"], [-52, 5.4, 0.7, 3, 12, "sadri"], [35, 0.6, 0.6, 7, 13, "worker"], [40.6, 1.4, -0.7, 7, 14, "worker"], [47.6, 3, 0.2, 5, 15, "worker"], [51, 8, -0.6, 2, 16, "youth"], [50, 9, 2.4, 2, 17, "worker"]] as const) person(p, out, x, 0.05, z, yaw, k * 43 + 6, pose, look);
    for (const [e, z, k] of [[-1, 16, 1], [-1, 23, 2], [1, 20, 3], [1, 27, 4]] as const) { bench(e * 14.8, z, e > 0 ? -PI / 2 : PI / 2); person(p, out, e * 14.7, 0.05, z + 0.5, e > 0 ? -PI / 2 : PI / 2, k * 71, 1); }
    festoon(p, [-31, 6.6, -2], [-24, 9, -4], 0.9, 12, d); festoon(p, [31.4, 9, -5], [24, 9, -4], 0.9, 12, d);
    rail(p, -30, 6.4, -30, 24, 0, 1, C.deep, d, "bars"); rail(p, 30, 24, 30, 6.4, 0, 1, C.deep, d, "bars");
  }
  function max0(v: number) { return v > 0 ? min(v, FOOT) : 0; }
  function bench(x: number, z: number, yaw: number) { p.at(x, 0.05, z, yaw, () => { p.ink(PALE, M.block); box(p, 0, 0.5, 0, 2.6, 0.16, 0.8, ""); for (const e of [-1, 1]) box(p, e, 0, 0, 0.3, 0.5, 0.6); }); }
};
