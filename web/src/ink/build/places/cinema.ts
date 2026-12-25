import { mural } from "../murals";
import { hoarding, HOARDING } from "./hoarding";
import { C, M, PI, abs, arc, archWindow, around, bed, board, box, cafeTable, circle, cos, doors, festoon, follow, hole, hood, max, parasol, paved, person, poster, rail, reveal, round, sin, slabOf, swan, wall, type Draw, type Pt } from "./kit";

/**
 * The Grand Kohsar, a picture house of 1964: a teal front that rolls round the corner
 * like a wave, a tower of lit letters and the film of the week painted across the sky.
 */
const TEAL = C.teal, BAND = C.cream, FIN = C.crimson, H = 16.6, FRONT = 13;
/** Where the tower stands and how wide it is. */
const T = { x: -9, w: 3.6, z: 14.8, h: 35 };

export const cinema: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  auditorium();
  foyer();
  tower();
  marquee();
  cafe();
  // The painted board stands on the marquee, taller than the front behind it.
  p.at(0, 0, FRONT + 0.9, 0, () => {
    if (near) hoarding(p, out, 8.8, 9.2, 1.02, fine);
    else p.ink(C.orange).face(-2.4, 20, 9.2, 22, 0.1).ink(C.wine).face(-2.4, 20, 9.2, 14.5, 0.16).ink(C.cream).plate(circle(15.5, 17.6, 2.6, 8), 0.1, 0.2);
    p.ink(C.bark).box(8.8 - 11.4, 8.8 + 11.4, 9.0, 9.2 + HOARDING.h * 1.02 + 0.1, -0.5, 0.02, "f");
    if (near) for (const x of [-2, 5.2, 12.4, 19.6]) p.ink(C.ink, M.iron).rod(x, 20.4, -0.5, x, 15.6, -6, 0.1).rod(x, 9.4, -0.4, x, 7.8, -0.6, 0.14);
    if (near) for (let i = 0; i < 6; i++) swan(p, -1 + i * 3.92, 22.2, 0.1, C.crimson, d, 1.7);
    for (const x of [1, 9, 17]) p.shine(x, 0, 8, 11, 0.8, 1);
  });
  forecourt();

  /** The hall behind: brick bays under a rounded tin roof. */
  function auditorium() {
    const hw = 23, z0 = -38, z1 = 0, h = 21, mid = (z0 + z1) / 2, hd = (z1 - z0) / 2, n = fine ? 10 : near ? 8 : 4;
    p.at(0, 0, mid, 0, () => {
      around(p, hw, hd, (W, D, i) => {
        p.ink(C.brick, M.brick).face(-W, W, 0, h, D);
        if (!near) return;
        const bays = i % 2 ? 6 : 7, B = (2 * W) / bays;
        p.ink(C.rust, M.brick);
        for (let k = 0; k <= bays; k++) { const x = -W + k * B; p.box(max(-W, x - 0.55), Math.min(W, x + 0.55), 0, h - 1.6, D, D + 0.5, "bud"); }
        p.ink(BAND).box(-W - 0.5, W + 0.5, h - 1.6, h - 1.2, D, D + 0.7, "b").box(-W - 0.7, W + 0.7, h - 0.3, h + 0.2, D - 0.4, D + 0.9, "b");
        p.ink(C.rust, M.jali, { phase: 60 }).box(-W, W, h - 1.2, h - 0.3, D, D + 0.12, "bud");
        p.ink(C.rock, M.block).box(-W, W, 0, 1.1, D, D + 0.62, "bd");
        // Old films live on along the side walls.
        if (i % 2) for (const k of [1, 3, 5]) mural(p, -W + (k - 0.5 + (i > 2 ? 0 : 0.0)) * B, 3.4, B - 1.7, 13.6, [1, 5, 2, 3, 0, 4][(k + i) % 6]!, out);
        if (fine && i === 2) { doors(p, -9, 0, 3.4, 4.6, D, C.wine, BAND, d, false); doors(p, 9, 0, 3.4, 4.6, D, C.wine, BAND, d, false); }
      });
      // The roof, a slow curve of tin sheets.
      const at = (i: number, k = 1): [number, number] => { const a = PI * (1 - i / n); return [cos(a) * (hw + 0.4) * k, h + 0.1 + sin(a) * 6.2 * k]; };
      p.ink(C.slate, M.tin);
      for (let i = 0; i < n; i++) { const [a, b] = at(i), [u, v] = at(i + 1); sheetAlong(a, b, u, v, hd + 0.5); }
      p.ink(C.brick, M.brick);
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => p.plate([...Array.from({ length: n + 1 }, (_, i) => at(n - i, 0.985)), [-hw, h - 0.1], [hw, h - 0.1]].reverse() as Pt[], hd - 0.4, hd - 0.1, true, 0, h + 1));
      if (near) { p.ink(C.steel, M.iron); for (const z of [-11, 0, 11]) { p.lathe([[0.9, 0], [0.9, 1.1], [1.3, 1.3], [1.3, 1.6], [0.1, 2.3]], 0, h + 6, z, 9, false); } }
    });
    if (near) stairs();
  }
  function sheetAlong(a: number, b: number, u: number, v: number, hd: number) {
    for (let k = 0; k < 3; k++) { const z0 = hd - (k * 2 * hd) / 3, z1 = hd - ((k + 1) * 2 * hd) / 3; p.quad(a, b, z0, u, v, z0, u, v, z1, a, b, z1); }
  }
  /** Iron stairs down the side, as on every old hall. */
  function stairs() {
    p.at(23.6, 0, -20, PI / 2, () => {
      p.ink(C.ink, M.iron);
      for (const [x, y] of [[-7, 9.6], [7, 4.8]] as const) { p.box(x - 1.6, x + 1.6, y, y + 0.16, 0, 2.6, ""); rail(p, x - 1.6, 2.6, x + 1.6, 2.6, y + 0.1, 1.5, C.ink, d); }
      for (const [x0, y0, x1, y1] of [[-5.4, 9.6, 5.4, 4.8], [5.4, 4.8, -5.4, 0]] as const) {
        const z = y0 > 5 ? 0.9 : 1.9;
        for (const e of [0, 0.9]) p.rod(x0, y0, z + e, x1, y1, z + e, 0.11);
        p.rod(x0, y0 + 1.5, z + 0.95, x1, y1 + 1.5, z + 0.95, 0.05);
        const n = fine ? 13 : 6; for (let i = 1; i < n; i++) { const t = i / n; p.box(x0 + (x1 - x0) * t - 0.3, x0 + (x1 - x0) * t + 0.3, y0 + (y1 - y0) * t, y0 + (y1 - y0) * t + 0.07, z, z + 0.95, ""); }
      }
      for (const x of [-8.4, 8.4]) p.rod(x, 0, 2.5, x, x < 0 ? 9.6 : 4.8, 2.5, 0.1);
      doors(p, -7, 9.7, 2.2, 3.6, 0.02, C.wine, BAND, d, false);
    });
  }

  /** The front: smooth plaster with speed lines and ribbon windows that turn the corner. */
  function foyer() {
    const n = fine ? 7 : near ? 5 : 2, path: Pt[] = [[-27, -2], [-27, FRONT], [19, FRONT], ...arc(19, FRONT - 8, 8, 0, PI / 2, n).slice(1), [27, -2]];
    follow(p, path, (l, i, from) => {
      const L = l / 2, open = i === 1, side = i === 0;
      const plain = (y0: number, y1: number) => p.ink(TEAL, M.plaster, { phase: 122 }).face(-L, L, y0, y1, 0);
      if (open) p.ink(TEAL, M.plaster, { phase: 122 }).face(-L, -L + 5.4, 0, 6, 0).face(L - 1.4, L, 0, 6, 0); else plain(0, 6);
      if (!near) { plain(6, H); p.ink(C.wood, M.glass, { phase: 66 }).quad(-L, 8.4, 0.05, L, 8.4, 0.05, L, 10.6, 0.05, -L, 10.6, 0.05, [0, 0, round(l), 0, round(l), 2, 0, 2]); p.ink(BAND).face(-L, L, H - 1, H, 0.06); return; }
      plain(open ? 6.1 : 6, H);
      p.ink(C.rock, M.block).box(-L, L, 0, 0.9, 0, 0.16, "bdlr");
      if (open) p.ink(TEAL, M.plaster, { phase: 122 });
      // Ribbon windows, lit from inside, broken by thin mullions.
      if (!side) for (const y of [8.3, 12.3]) {
        const a = open ? -L + 0.9 : -L, b = open ? T.x - T.w + 4 - 0.6 : L, c = max(1, round((b - a) / 1.3)), u0 = from / 1.3;
        p.ink(C.wood, M.glass, { phase: y < 10 ? 66 : 101 }).quad(a, y, 0.05, b, y, 0.05, b, y + 2.3, 0.05, a, y + 2.3, 0.05, [u0 % 1, 0, (u0 % 1) + c, 0, (u0 % 1) + c, 2, u0 % 1, 2]);
        p.ink(BAND).box(a, b, y - 0.3, y, 0, 0.42, "blr").box(a, b, y + 2.3, y + 2.62, 0, 0.6, "blr");
      }
      p.ink(BAND);
      for (const [y, t, o] of [[6.9, 0.16, 0.2], [7.3, 0.16, 0.2], [11.45, 0.14, 0.18], [15.4, 0.16, 0.2], [15.75, 0.16, 0.26], [H - 0.35, 0.5, 0.5]] as const) p.box(-L, L, y, y + t, 0, o, "blr");
      if (open && fine) archWindow(p, "flat", -L + 2.7, 1.2, 2.6, 3.4, 0, 0, C.wine, BAND, M.paint, d, 31);
    });
    // Roof and parapet.
    p.ink(C.roofing, M.roof);
    paved(p, [[-27, -2], [-27, FRONT], [19, FRONT], ...arc(19, FRONT - 8, 8, 0, PI / 2, n).slice(1), [27, -2]], H - 0.4);
    if (!near) { p.ink(C.bark, M.room, { hollow: 0.5, phase: 9 }).face(-21, 17.4, 0, 6, 9.4); return; }
    entrance();
  }
  /** Five pairs of brass doors, the ticket window and the posters between them. */
  function entrance() {
    const z = 9, x0 = -21.6, x1 = 17.6;
    p.ink(C.wine, M.plaster, { phase: 124 }).face(x0, x1, 0, 6.1, z);
    p.ink(C.bark, M.paint, { hollow: 0.42 }).slab(x0, x1, z, FRONT, 6.1, true);
    for (const [x, e] of [[x0, 1], [x1, -1]] as const) p.at(x, 0, (z + FRONT) / 2, (e * PI) / 2, () => { p.ink(C.wine, M.plaster, { phase: 124 }).face(-2, 2, 0, 6.1, 0); if (fine) poster(p, out, 68 + (e > 0 ? 0 : 3), 0, 3, 0.02, 3, 1.5, C.brass); });
    p.ink(C.cream, M.paving).slab(x0, x1, z, FRONT, 0.05);
    p.ink(C.brass).box(x0, x1, 5.1, 5.24, z, z + 0.16, "blr").box(x0, x1, 0, 0.5, z, z + 0.12, "blr");
    [-18.4, -12.6, -6.8, -1, 4.8].forEach((x, i) => {
      doors(p, x, 0, 3.2, 4.6, z, C.teal, C.brass, d);
      if (i < 4 && fine) { const X = x + 2.9; if (i % 2) poster(p, out, 64 + i, X, 2.9, z, 1.9, 1.4, C.brass); else board(p, out, i ? "commit" : "hero", X, 2.7, z, 1.8, C.brass); }
    });
    // The ticket window stands forward like the prow of a boat.
    const Z = z + 0.2;
    p.ink(C.cream, M.plaster, { phase: 120 }).lathe([[2.6, 0], [2.6, 1.7]], 12.6, 0, Z, 9, false, -PI / 2, PI);
    p.ink(C.crimson).lathe([[2.7, 1.7], [2.7, 1.95], [2.5, 2.0]], 12.6, 0, Z, 9, false, -PI / 2, PI);
    p.ink(C.wood, M.glass, { phase: 136 }).lathe([[2.5, 2], [2.5, 4.4]], 12.6, 0, Z, 9, false, -PI / 2, PI);
    p.ink(C.crimson).lathe([[2.6, 4.4], [2.8, 4.7], [2.8, 5.3], [2.3, 5.6], [0.1, 5.9]], 12.6, 0, Z, 9, false, -PI / 2, PI);
    if (fine) { board(p, out, "tickets", 12.6, 5.0, Z + 2.74, 2.8, C.brass, 0.06); person(p, out, 12.6, 0.1, z + 0.9, 0, 41, 7, "sadri"); }
    // Bulbs under the canopy.
    p.ink(C.glow, M.lamp, { phase: 9 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) p.box(x0 + 1.6 + i * 4.5 - 0.17, x0 + 1.6 + i * 4.5 + 0.17, 5.82, 5.99, 10 + j * 1.8 - 0.17, 10 + j * 1.8 + 0.17, "u");
  }

  /** The tower of letters. It steps back three times before it lets go of the sky. */
  function tower() {
    const { x, w, z, h } = T, dz = 7;
    p.at(x, 0, z - dz, 0, () => {
      p.ink(FIN, M.plaster, { phase: 126 }); box(p, 0, near ? 6.3 : 0, 0, w * 2, h - (near ? 6.3 : 0), dz * 2, "ud");
      p.ink(FIN, M.plaster, { phase: 126 }); box(p, 0, h, -0.4, w * 1.5, 2.2, dz * 1.5); box(p, 0, h + 2.2, -0.6, w, 2, dz);
      p.ink(BAND); box(p, 0, h - 0.1, 0, w * 2 + 0.5, 0.4, dz * 2 + 0.5, ""); box(p, 0, h + 2.1, -0.4, w * 1.5 + 0.4, 0.3, dz * 1.5 + 0.4, ""); box(p, 0, h + 4.1, -0.6, w + 0.4, 0.3, dz + 0.4, "");
      p.ink(C.brass, M.iron).lathe([[0.7, 0], [0.9, 0.5], [0.3, 1.1], [0.14, 4.6], [0.34, 4.9], [0.1, 5.3], [0.03, 7.6]], 0, h + 4.4, -0.6, near ? 8 : 4, true);
      for (const [yaw, D, W] of [[0, dz, w], [PI / 2, w, dz], [-PI / 2, w, dz]] as const) p.at(0, 0, 0, yaw, () => {
        board(p, out, "blade", yaw ? 1.4 : 0, 22.4, D, 5.6, BAND, 0.3);
        if (!near) return;
        // Ribs either side of the letters, and tubes of light.
        p.ink(BAND); for (const e of [-1, 1]) { p.box(e * (W - 0.32) - 0.3, e * (W - 0.32) + 0.3, 8.8, h, D, D + 0.55, "bd"); if (yaw) for (const q of [4.6, 5.5]) p.box(e < 0 ? -W + 2.2 - (q - 4.6) : 5.2 + (q - 4.6), (e < 0 ? -W + 2.2 - (q - 4.6) : 5.2 + (q - 4.6)) + 0.34, 8.8, h - 2, D, D + 0.34, "bd"); }
        p.ink(s2(yaw ? "teal" : "rose"), M.lamp, { phase: 8, line: 1 });
        const X = yaw ? 1.4 : 0; for (const e of [-1, 1]) p.box(X + e * 3.02 - 0.07, X + e * 3.02 + 0.07, 12, 32.8, D + 0.3, D + 0.46, "b");
        p.box(X - 3.1, X + 3.1, 32.8, 32.95, D + 0.3, D + 0.46, "b");
      });
      if (fine) { p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < 18; i++) for (const e of [-1, 1]) p.box(e * (w - 0.32) - 0.13, e * (w - 0.32) + 0.13, 9.4 + i * 1.42, 9.7 + i * 1.42, dz + 0.5, dz + 0.68, "b"); }
    });
    p.shine(x, 0, z + 6, 15, 1.1, 4);
    p.shine(x + 6, 0, z + 12, 13, 0.7, 1);
  }
  function s2(name: "teal" | "rose") { return name === "teal" ? "#8fe0d0" : "#ff9a8a"; }

  /** The canopy over the steps: a crimson prow edged with light. */
  function marquee() {
    const o: Pt[] = [[-25, FRONT], [-22, 17.4], [-13, 20.2], [11, 20.2], [20, 17.4], [23, FRONT]], y0 = 6.1, y1 = 8.7;
    const grow = (k: number): Pt[] => o.map(([x, z]) => [-1 + (x + 1) * (1 + k / 24), z > FRONT ? z + k : z]);
    p.ink(FIN); slabOf(p, o, y0, y1, () => p.ink(C.wine), near);
    p.ink(C.glow, M.lamp, { phase: 8 }); slabOf(p, grow(0.12), y0 - 0.02, y0 + 0.2); slabOf(p, grow(0.12), y1 - 0.2, y1 + 0.02);
    p.at(-1, 0, 20.2, 0, () => board(p, out, "cinema", 0, 7.4, 0.02, 15.4, C.brass, 0.1));
    if (!near) return;
    for (const e of [-1, 1]) p.at(-1 + e * 16.5, 0, 18.8, e * 0.302, () => board(p, out, e < 0 ? "crown" : "tickets", 0, 7.4, 0.02, 7.2, C.brass, 0.1));
    if (fine) {
      p.ink(C.glow, M.lamp, { phase: 8, line: 1 });
      for (let i = 0; i < 30; i++) { const x = -12.5 + i * 0.81; for (const y of [6.34, 8.3]) p.box(x - 0.1, x + 0.1, y, y + 0.2, 20.2, 20.36, "b"); }
      for (let i = 0; i < 24; i++) { const x = -20 + (i % 8) * 5.4, z = 14.4 + Math.floor(i / 8) * 1.9; if (z < 18 || abs(x + 1) < 13) p.box(x - 0.16, x + 0.16, y0 - 0.16, y0, z - 0.16, z + 0.16, "u"); }
    }
    // Steel ties hold the prow to the wall.
    p.ink(C.ink, M.iron); for (const x of [-20, -14, 18]) p.rod(x, y1, x === -14 ? 19.4 : 17, x, 15.2, FRONT + 0.2, 0.08);
    for (const [x, hue] of [[-18, 1], [-9, 0], [0, 1], [9, 0], [16, 1]] as const) p.shine(x, 0, 16.5, 10, 1.15, hue);
  }

  /** A tea room in a low wing, with tables on its roof. */
  function cafe() {
    const x = -35, w = 8, z0 = -8, z1 = 9, h = 6.8;
    p.at(x, 0, (z0 + z1) / 2, 0, () => {
      const hd = (z1 - z0) / 2;
      around(p, w, hd, (W, D, i) => {
        if (i === 1) return;
        if (!near) return void p.ink(C.mustard).face(-W, W, 0, h, D);
        if (i === 2) return void p.ink(C.mustard, M.plaster, { phase: 30 }).face(-W, W, 0, h, D);
        const n = i ? 3 : 3, B = (2 * W) / n, holes = Array.from({ length: n }, (_, k) => hole("round", -W + (k + 0.5) * B, B * 0.68, k === 1 || i ? 0.05 : 0.05, 2.7, B * 0.34, fine ? 6 : 3));
        p.ink(C.mustard, M.plaster, { phase: 30 }); wall(p, -W, W, 0, h, holes, D);
        p.ink(C.mustard, M.plaster, { phase: 30, hollow: 0.2 }); for (const o of holes) reveal(p, o, D - 0.9, D, false);
        for (const o of holes) hood(p.ink(BAND), o, 0.28, D, D + 0.14, 2.6, fine);
        p.ink(C.amber, M.room, { phase: 21 + i }).quad(-W, 0.05, D - 1, W, 0.05, D - 1, W, 5.2, D - 1, -W, 5.2, D - 1, undefined, [0.3, 0.92]);
        p.ink(BAND).box(-W - 0.3, W + 0.3, h - 0.5, h, D - 0.2, D + 0.45, "b");
        if (!i) board(p, out, "crown", 0, 5.75, D + 0.02, 5.4);
      });
      p.ink(C.roofing, M.paving).slab(-w, w, -hd, hd, h + 0.04);
      if (!near) return;
      rail(p, -w, hd, w, hd, h, 1.4, C.wine, d, "cross"); rail(p, -w, -hd, -w, hd, h, 1.4, C.wine, d, "cross");
      for (const [X, Z, a, k] of [[-4.6, 4.2, C.crimson, 1], [2.2, 4.4, C.teal, 2], [-4.4, -2.4, C.mustard, 3], [2.8, -2.2, C.crimson, 4]] as const) { parasol(p, X, Z, h, 2.3, 2.9, a, BAND, d); cafeTable(p, out, X, Z, h, d, k * 7, C.cream); }
      festoon(p, [-w, h + 3.4, hd], [w, h + 3.4, hd], 0.5, 16, d); festoon(p, [-w, h + 3.4, hd], [-w, h + 3.4, -hd], 0.5, 16, d);
      p.ink(C.bark); for (const [X, Z] of [[-w, hd], [w, hd], [-w, -hd]] as const) p.rod(X, h, Z, X, h + 3.5, Z, 0.07);
      p.shine(-4, 0, hd + 1.4, 8, 0.9, 0); p.shine(3, 0, hd + 1.4, 8, 0.9, 1);
    });
  }

  /** A giant film reel laid in the paving, and everyone who came early. */
  function forecourt() {
    p.ink(C.pave, M.paving).slab(-46, 34, FRONT, 40, 0.05);
    p.ink(C.rust, M.paving).slab(-46, 34, 39, 40, 0.075).slab(-46, 34, 20.6, 21.4, 0.075);
    const X = -1, Z = 30.4, R = 7.6, n = near ? 28 : 12;
    p.ink(C.teal, M.paving); paved(p, circle(X, Z, R + 0.9, n), 0.075);
    p.ink(C.cream, M.paving); paved(p, circle(X, Z, R, n), 0.095);
    p.ink(C.rust, M.paving);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3; paved(p, circle(X + sin(a) * R * 0.6, Z + cos(a) * R * 0.6, R * 0.25, near ? 14 : 7), 0.115); }
    paved(p, circle(X, Z, R * 0.13, 10), 0.115);
    // Two strips of film run off the reel to the street.
    for (const e of [-1, 1]) { p.ink(C.ink, M.paving).slab(X + e * 21 - 13, X + e * 21 + 13, 31.2, 36.2, 0.075); p.ink(C.cream, M.paving); for (let i = 0; i < 6; i++) p.slab(X + e * 21 - 12 + i * 4.2, X + e * 21 - 8.8 + i * 4.2, 32.2, 35.2, 0.095); if (fine) for (let i = 0; i < 16; i++) for (const q of [31.5, 35.55]) p.slab(X + e * 21 - 12.6 + i * 1.62, X + e * 21 - 11.9 + i * 1.62, q, q + 0.42, 0.095); }
    if (!near) return;
    for (const [x0, x1] of [[-44, -36], [24, 33]] as const) bed(p, x0, x1, 24, 26.4, 0, 0.6, C.leaf, d);
    // Brass posts and ropes keep the queue in line.
    p.ink(C.brass, M.iron); const q: Pt[] = [[11, 13.4], [11, 23], [15, 23], [15, 13.4]];
    for (const [a, b] of q) p.lathe([[0.32, 0], [0.3, 0.08], [0.07, 0.2], [0.06, 1.2], [0.14, 1.34], [0.02, 1.46]], a, 0, b, 8, true);
    p.ink(C.crimson, M.cloth); for (const [a, b] of [[0, 1], [2, 3]] as const) { const m = 6; for (let i = 0; i < m; i++) { const t = i / m, u = (i + 1) / m, Y = (k: number) => 1.2 - 1.6 * k * (1 - k); p.rod(q[a]![0], Y(t), q[a]![1] + (q[b]![1] - q[a]![1]) * t, q[a]![0], Y(u), q[a]![1] + (q[b]![1] - q[a]![1]) * u, 0.05); } }
    if (!fine) return;
    ([[0, 3], [1, 2], [0, 4], [0, 0], [1, 2], [0, 3], [1, 0], [0, 5]] as const).forEach(([k, pose], i) => person(p, out, 12.6 + (i % 2) * 0.9 - 0.2 * k, 0, 14.4 + i * 1.35, PI + (i % 3 - 1) * 0.3, 60 + i * 11, pose));
    for (const [x, z, yaw, pose, k] of [[-14, 23.4, 0.4, 2, 1], [-12.7, 23.9, 3.6, 2, 2], [-5, 24.6, 2.9, 3, 3], [4.4, 25.6, PI, 5, 4], [6.2, 25.2, PI - 0.4, 0, 5], [21, 22.6, -1.2, 2, 6], [19.8, 22.9, 1.9, 2, 7], [-19.4, 14.6, 0, 4, 8], [-24, 28, 2.4, 8, 9], [-22, 29.4, -0.9, 0, 10]] as const) person(p, out, x, 0, z, yaw, k * 37 + 4, pose);
  }
};
