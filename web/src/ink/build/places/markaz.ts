import { mural } from "../murals";
import { C, CLOTH, M, PI, bed, board, box, bunting, cafeTable, canopy, circle, clockFace, cos, cut, doors, festoon, framed, hole, hood, lantern, parasol, person, poster, postLamp, reveal, rnd, round, seen, sin, spread, stall, wall, type Draw, type Pt } from "./kit";

/**
 * Jinnah Markaz, 1966: the shopping court of a young capital. White shell vaults ride
 * over brick lattice, two concrete fins hold up a clock, and in the middle stands the
 * tree that was here first.
 */
const SHELL = seen("#f3e6cc"), G = 5.4, TOP = 9.5, B = 6.75, WALK = 3.6, RISE = 1.6;
const CEILING = seen("#fff0d2"), ACCENT = C.teal, MOONS = [C.teal, C.mustard, C.rust, C.indigo], GLOWS = [seen("#d9973f"), seen("#b7b98c"), seen("#d07a52"), seen("#6f9f9a"), seen("#e0b45a"), seen("#c98a42"), seen("#b0606a")], ROOMS = [seen("#e9c48f"), seen("#9fc0ae"), seen("#e3a07c"), seen("#ead9ae")];
/** The court: its left and right edge, its back and its front. */
const L = -22, R = 18.5, BACK = -36, FRONT = 18, MID = (L + R) / 2;

export const markaz: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  court();
  p.at(MID, 0, BACK, 0, () => range(6, 15.6, 0));
  p.at(L, 0, (BACK + FRONT) / 2, PI / 2, () => range(8, 14.6, 1));
  p.at(R, 0, (BACK + FRONT) / 2, -PI / 2, () => range(8, 14.6, 2));
  for (const e of [-1, 1]) { corner(e); gable(e); }
  tower();
  gate();
  if (!near) return;
  tree();
  fountain();
  cafe();
  crowd();

  /** One side of the court: shops under parabolic arches, offices above, a row of thin vaults on top. */
  function range(n: number, D: number, side: number) {
    const H = (n * B) / 2, m = fine ? 8 : near ? 4 : 3, bay = (i: number) => -H + (i + 0.5) * B;
    // Brick behind, with small windows for the store rooms.
    p.at(0, 0, -D, PI, () => { for (let i = 0; i < n / 2; i++) p.ink(C.brick, M.panes, { phase: 3 + ((side * 5 + i) << 3) }).quad(-H + i * 2 * B, 0, 0, -H + (i + 1) * 2 * B, 0, 0, -H + (i + 1) * 2 * B, TOP + 0.4, 0, -H + i * 2 * B, TOP + 0.4, 0, [0, 0, 5, 0, 5, 2, 0, 2]); });
    for (let i = 0; i < n; i++) {
      const x = bay(i), a = x - B / 2, b = x + B / 2, k = (i * 5 + side * 3) % 8;
      shop(x, B - 0.6, i * 7 + side * 19);
      p.ink(ROOMS[(i + side) % 4]!, M.plaster, { phase: 118 }).face(a, b, 3.8, G, -WALK).face(a, b, G, TOP, -WALK);
      if (!near) { p.ink(C.deep, M.glass, { phase: 31 + i * 35 }).face(a + 1.2, b - 1.2, G + 0.9, TOP - 1, -WALK + 0.03); continue; }
      p.ink(SHELL).box(b - 0.34, b + 0.34, 0, G - 0.4, -WALK - (fine ? 0.4 : 0), -WALK + 0.24, "bud"); if (fine) p.box(a + 0.34, b - 0.34, 3.56, 3.84, -WALK - 0.4, -WALK + 0.06, "ulrb").ink(ACCENT).box(b - 0.42, b + 0.42, 0.1, 0.62, -WALK - 0.4, -WALK + 0.3, "bd").box(b - 0.42, b + 0.42, 3.4, 3.62, -WALK - 0.4, -WALK + 0.32, "b");
      if (k === 3) board(p, out, side ? "books" : "radio", x, 4.36, -WALK, 4.8, C.bark, 0.14);
      else if (k === 6) board(p, out, side > 1 ? "pharmacy" : "bakery", x, 4.36, -WALK, 4.8, C.bark, 0.14);
      else poster(p, out, (i * 9 + side * 23 + 2) % 64, x, 4.36, -WALK, 4.9, 0.9, [C.teal, C.wine, C.navy, C.wood][(i + side) % 4]);
      // Upstairs: a door, a window and a name plate for each office.
      const q = i % 2 ? 1 : -1;
      doors(p, x - q * 1.7, G + 0.08, 1.7, 3.1, -WALK, [C.teal, C.wine, C.wood, C.navy][(i * 3 + side) % 4]!, SHELL, 1, i % 3 === 0);
      framed(p, x + q * 1.2, G + 1.1, 2.5, 1.9, -WALK, { trim: SHELL, wood: C.deep, cols: 3, rows: 2, phase: [31, 7, 66, 101, 12][(i * 3 + side) % 5]! });
      if (fine) poster(p, out, (i * 13 + side * 31 + 7) % 64, x + q * 1.2, G + 3.55, -WALK, 2.7, 0.5, C.bark);
      // What each shop puts out in front.
      if (fine && i % 2 === side % 2) { p.ink(C.wood, M.plank); box(p, x - 1.6, 0.12, -WALK + 0.75, 1.9, 0.8, 0.8); for (let j = 0; j < 3; j++) p.ink([C.orange, C.leaf, C.crimson, C.mustard][(i + j) % 4]!, M.goods, { phase: j * 20 + i, line: 1 }).lathe([[0.3, 0], [0.24, 0.16], [0.02, 0.3]], x - 2.2 + j * 0.6, 0.92, -WALK + 0.75, 7, true); }
    }
    // Ribs under the gallery, with a lamp in every bay.
    if (near) { p.ink(SHELL); for (let i = 0; i <= n; i++) p.box(-H + i * B - 0.16, -H + i * B + 0.16, G - 0.86, G - 0.4, -WALK, 0, "ufb"); }
    if (fine) for (let i = 0; i < n; i++) { lantern(p, bay(i), G - 1.42, -1.5, 0.9, C.glow, 0.46); sky(bay(i), G - 0.42, -WALK / 2 - 0.1, MOONS[(i + side) % 4]!); }
    // Floors of the walk below and the gallery above.
    p.ink(seen("#d8ab8a"), M.paving).slab(-H, H, -WALK, 0.3, 0.12).ink(SHELL).box(-H, H, 0, 0.12, 0.2, 0.32, "db");
    p.ink(CEILING, M.paint, { glow: 0.16 }).slab(-H, H, -WALK, 0, G - 0.4, true);
    p.ink(C.stone, M.paving).slab(-H, H, -WALK, 0, G + 0.08);
    for (let i = 0; i < n; i += near ? 2 : 4) p.shine(bay(i) + (near ? B / 2 : 0), 0, -1.4, 8.4, 0.9, i % 4 ? 0 : 1);
    // The arcade: white concrete, bent over each shop like a bow.
    const holes = Array.from({ length: n }, (_, i) => hole("round", bay(i), B - 1.2, 0, 1.5, 3, fine ? 7 : 3));
    p.ink(SHELL, M.plaster, { phase: 124 }); wall(p, -H, H, 0, G, holes, 0);
    for (const h of holes) { if (near) reveal(p.ink(SHELL, M.paint, { hollow: 0.12 }), h, -0.44, 0, false); if (near) hood(p.ink(ACCENT), h, 0.16, 0, 0.07, 1.5, fine); }
    if (fine) p.at(0, 0, -0.44, PI, () => { p.ink(SHELL); wall(p, -H, H, 0, G - 0.4, holes.map((_, i) => hole("round", bay(i), B - 1.2, 0, 1.5, 3, 7)), 0); });
    p.ink(ACCENT).box(-H, H, G - 0.06, G + 0.26, -0.2, 0.2, "b");
    // The gallery rail is brick laid with gaps, so light falls through in stars.
    p.ink(C.brick, M.jali, { phase: 24 }).box(-H, H, G + 0.26, G + 1.36, -0.18, 0, near ? "d" : "db"); p.ink(SHELL).box(-H, H, G + 1.36, G + 1.5, -0.26, 0.1, "");
    if (near) { p.ink(SHELL); for (let i = 0; i <= n; i++) p.box(-H + i * B - 0.15, -H + i * B + 0.15, G + 1.5, TOP, -0.3, 0, "ud"); }
    // The vaults.
    for (let i = 0; i < n; i++) {
      const a = bay(i) - B / 2, low: Pt[] = [], high: Pt[] = [];
      for (let j = 0; j <= m; j++) { const t = j / m, y = TOP + RISE * sin(PI * t); low.push([a + B * t, y]); high.push([a + B * t, y + 0.3]); }
      const back = -D - 0.5, over = 1.5, sky = [...high].reverse();
      p.ink(SHELL).ribbon(low, high, over);
      p.ink(SHELL, M.plaster, { phase: 122 }).sleeve(sky, back, over);
      if (!near) continue;
      p.ink(SHELL, M.paint, { hollow: 0.2 }).sleeve(low, -WALK, over);
      p.ink(MOONS[(i + side) % 4]!, M.jali, { phase: 96 }).flat([...low].reverse(), -WALK + 0.03);
      p.at(0, 0, back, PI, () => p.ink(SHELL).ribbon(low.map(([x, y]): Pt => [-x, y]).reverse(), high.map(([x, y]): Pt => [-x, y]).reverse(), 0));
    }
  }

  /** A star painted on the ceiling, inside a border of its own colour. */
  function sky(x: number, y: number, z: number, paint: string) {
    const star = (r: number, h: number) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = a + PI / 8, c = a - PI / 8, q = r * 0.6; p.quad(x, h, z, x + sin(b) * q, h, z + cos(b) * q, x + sin(a) * r, h, z + cos(a) * r, x + sin(c) * q, h, z + cos(c) * q); } };
    p.ink(paint, M.paint, { glow: 0.16, line: 1 }); star(1.3, y); p.ink(CEILING, M.paint, { glow: 0.2, line: 1 }); star(0.72, y - 0.02);
    const w = B / 2 - 0.42, e = WALK / 2 - 0.34;
    p.ink(paint, M.paint, { glow: 0.12, line: 1 }).slab(x - w, x + w, z - e, z - e + 0.16, y, true).slab(x - w, x + w, z + e - 0.16, z + e, y, true).slab(x - w, x - w + 0.16, z - e + 0.16, z + e - 0.16, y, true).slab(x + w - 0.16, x + w, z - e + 0.16, z + e - 0.16, y, true);
  }

  /** A shop you can look into: shelves at the back, a counter, somebody behind it and goods on top. */
  function shop(x: number, w: number, k: number) {
    const l = x - w / 2, r = x + w / 2, deep = fine ? 1.9 : 0, paint = GLOWS[k % GLOWS.length]!, z = -WALK;
    p.ink(paint, M.room, { phase: (k + 4) % 62, hollow: 0.06 }).quad(l, 0.1, z - deep - 0.02, r, 0.1, z - deep - 0.02, r, 3.8, z - deep - 0.02, l, 3.8, z - deep - 0.02, undefined, [0.34, 0.04]);
    if (!fine) return;
    p.ink(ROOMS[k % 4]!, M.plaster, { phase: 120, hollow: 0.2 }).quad(l, 0.1, z, l, 0.1, z - deep, l, 3.8, z - deep, l, 3.8, z).quad(r, 0.1, z - deep, r, 0.1, z, r, 3.8, z, r, 3.8, z - deep);
    p.ink(C.sand, M.paving).slab(l, r, z - deep, z, 0.11).ink(SHELL, M.paint, { hollow: 0.2 }).slab(l, r, z - deep, z, 3.8, true);
    const q = k % 2 ? 1 : -1, c = x + q * 1.1, h = 1.14;
    p.ink([C.teal, C.wood, C.crimson, C.navy, C.green][k % 5]!, M.plank).box(c - 1.7, c + 1.7, 0.1, h, z - 0.86, z - 0.1, "db"); p.ink(C.cream).box(c - 1.78, c + 1.78, h, h + 0.1, z - 0.92, z - 0.04, "");
    for (let j = 0; j < 4; j++) p.ink([C.orange, C.leaf, C.crimson, C.mustard, C.rose, C.indigo][(k + j * 2) % 6]!, (k + j) % 3 ? M.goods : M.paint, { phase: j * 23 + k, line: 1 }).lathe((k + j) % 2 ? [[0.26, 0], [0.22, 0.2], [0.02, 0.34]] : [[0.13, 0], [0.15, 0.36], [0.07, 0.46], [0.07, 0.54]], c - 1.3 + j * 0.76, h + 0.1, z - 0.42, 8, true);
    p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.9, x + 0.9, 3.62, 3.72, z - 1, z - 0.86, "");
    if (k % 3 !== 1) person(p, out, c + 0.3, 0.1, z - 1.34, 0.1, k * 31 + 8, k % 2 ? 4 : 7, k % 4 ? "sadri" : "office");
    // Something always hangs by the door.
    if (k % 2) for (let j = 0; j < 3; j++) p.ink(CLOTH[(k + j) % 8]!, M.cloth).box(x - q * (1.5 + j * 0.42) - 0.17, x - q * (1.5 + j * 0.42) + 0.17, 1.7 - j * 0.12, 3.3, z - 0.34, z - 0.26, ""); else { p.ink(C.wood, M.plank); box(p, x - q * 2.1, 0.11, z - 0.6, 1, 2.3, 0.9); for (let j = 0; j < 3; j++) p.ink([C.mustard, C.teal, C.rose][(k + j) % 3]!, M.goods, { phase: j * 31 + k, line: 1 }).box(x - q * 2.1 - 0.42, x - q * 2.1 + 0.42, 0.44 + j * 0.68, 0.84 + j * 0.68, z - 0.16, z - 0.1, "b"); }
  }

  /** The two back corners: stairs inside, tanks and dishes on the roof. */
  function corner(e: number) {
    const x0 = e < 0 ? L - 14.6 : R, h = 12.4;
    p.at(x0 + 7.3, 0, BACK - 7.8, 0, () => {
      for (const [w, D, yaw] of [[7.3, 7.8, 0], [7.8, 7.3, PI / 2], [7.3, 7.8, PI], [7.8, 7.3, -PI / 2]] as const) p.at(0, 0, 0, yaw, () => {
        p.ink(C.brick, M.panes, { phase: 1 + (e > 0 ? 40 : 88) }).quad(-w, 0, D, w, 0, D, w, h, D, -w, h, D, [0, 0, 4, 0, 4, 3, 0, 3]);
        if (near) p.ink(SHELL).box(-w - 0.2, w + 0.2, h, h + 0.7, D - 0.3, D + 0.2, "");
      });
      p.ink(C.roofing, M.roof).slab(-7.3, 7.3, -7.8, 7.8, h + 0.02);
      if (!near) return;
      p.ink(C.brick, M.brick).box(-2, 2.4, h, h + 3, -4, 0, "d"); p.ink(SHELL).box(-2.3, 2.7, h + 3, h + 3.3, -4.3, 0.3, "");
      p.ink(C.steel).lathe([[1.4, 0.5], [1.4, 2.5], [0.4, 3]], -4.4, h, 3, fine ? 11 : 7, true); p.ink(C.indigo).lathe([[1.2, 0.5], [1.2, 2.2], [0.3, 2.7]], 4.4, h, 3.6, fine ? 11 : 7, true);
      if (fine) dish(4.6, h, -4.6, e * 0.7);
    });
  }
  /** A satellite dish that looks up at the south. */
  function dish(x: number, y: number, z: number, turn: number) {
    p.at(x, y, z, turn, () => { p.ink(C.ink, M.iron).rod(0, 0, 0, 0, 1.6, 0, 0.09); p.ink(C.white); const n = 12, at = (i: number, r: number, k: number): [number, number, number] => { const a = (i / n) * 2 * PI; return [cos(a) * r, 2.3 + sin(a) * r * 0.82 + k * 0.5, k + 0.2 * sin(a) * r]; }; for (let i = 0; i < n; i++) p.quad(...at(i, 1.5, 0.5), ...at(i + 1, 1.5, 0.5), ...at(i + 1, 0.1, 0), ...at(i, 0.1, 0)).quad(...at(i + 1, 1.5, 0.5), ...at(i, 1.5, 0.5), ...at(i, 0.1, -0.05), ...at(i + 1, 0.1, -0.05)); p.ink(C.ink, M.iron).rod(0, 2.3, 0, 0, 2.7, 1.2, 0.05); });
  }

  /** The ends of the wings look at the street, so they carry the biggest pictures. */
  function gable(e: number) {
    const x0 = e < 0 ? L - 14.6 : R + WALK, x1 = e < 0 ? L - WALK : R + 14.6, mid = (x0 + x1) / 2, w = (x1 - x0) / 2;
    p.at(mid, 0, FRONT, 0, () => {
      p.ink(C.brick, M.brick).face(-w, w, 0, TOP + 0.2, 0);
      if (!near) return void p.ink(e < 0 ? C.crimson : C.teal).face(-w + 0.8, w - 0.8, 1, TOP - 0.6, 0.05);
      mural(p, 0, 0.9, 2 * w - 1.4, TOP - 1.4, e < 0 ? 4 : 0, out);
      p.ink(SHELL).box(-w - 0.1, w + 0.1, TOP + 0.1, TOP + 0.5, -0.2, 0.3, "b"); for (const x of [-w, w]) p.box(x - 0.2, x + 0.2, 0, TOP + 0.1, 0, 0.24, "bd");
      for (const x of [-3.2, 3.2]) p.shine(x, 0, 2.6, 8, 0.8, 1);
    });
    // The open end of the walk: a short stretch of rail and one more bow.
    p.at(e < 0 ? L - WALK / 2 : R + WALK / 2, 0, FRONT, 0, () => {
      const g = hole("round", 0, WALK - 0.9, 0, 2.4, 1.8, fine ? 5 : 2);
      p.ink(SHELL, M.plaster, { phase: 124 }); wall(p, -WALK / 2, WALK / 2, 0, G, [g], 0.02);
      if (near) { reveal(p, g, -0.3, 0.02, false); p.ink(C.brick, M.jali, { phase: 24 }).box(-WALK / 2, WALK / 2, G + 0.26, G + 1.36, -0.18, 0, "d"); p.ink(SHELL).box(-WALK / 2, WALK / 2, G + 1.36, G + 1.5, -0.26, 0.1, ""); }
    });
  }

  /** Two fins of concrete, discs between them like records on a changer, and a clock for the whole quarter. */
  function tower() {
    p.at(-27, 0, 30, 0, () => {
      const H = 25, fin = (t: number): Pt[] => [[-2.3 * t, 0], [2.3 * t, 0], [1.25 * t, H], [-1.25 * t, H]];
      p.ink(C.stone, M.block).lathe([[4.4, 0], [4.4, 0.5], [3.8, 0.5], [3.8, 0.95], [0.1, 0.95]], 0, 0, 0, fine ? 16 : 8, false);
      for (const z of [-1.5, 1.1]) p.ink(SHELL, M.plaster, { phase: 121 }).plate(fin(1), z, z + 0.44, true, 0, H * 0.45);
      if (near) for (const [i, y] of [4.4, 7.8, 11.2, 14.6].entries()) p.ink(MOONS[i]!).lathe([[2.5 - i * 0.2, 0], [2.7 - i * 0.2, 0.16], [2.5 - i * 0.2, 0.34], [0.1, 0.34]], 0, y, 0, fine ? 18 : 9, false).lathe([[0.1, -0.02], [2.5 - i * 0.2, 0]], 0, y, 0, fine ? 18 : 9, false);
      // Stars cut through the fins and lined with brass.
      if (fine) for (const [i, y] of [6, 9.4, 12.8, 16.2].entries()) { const o = circle(0, y, 0.72 - i * 0.05, 8, PI / 8).map(([a, b], k): Pt => (k % 2 ? [a, b] : [a * 0.5, y + (b - y) * 0.5])); p.ink(C.brass, M.lamp, { phase: 8 }).flat(o, 1.57).at(0, 0, 0, PI, () => p.flat(o, 1.53)); }
      p.at(0, H - 5.6, 0, 0, () => {
        p.ink(ACCENT).box(-2.2, 2.2, 0, 4.4, -2.2, 2.2, ""); p.ink(SHELL).box(-2.6, 2.6, 4.4, 4.8, -2.6, 2.6, "").box(-2.6, 2.6, -0.4, 0, -2.6, 2.6, "");
        for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => clockFace(p, 0, 2.2, 2.2, 1.66, 4.4, d, C.bark));
      });
      p.ink(C.brass, M.iron).lathe([[0.3, 0], [0.12, 0.6], [0.08, 3.6], [0.02, 6]], 0, H - 0.8, 0, 6, true);
      if (near) for (const [y, r] of [[1.6, 0.9], [2.6, 0.6], [3.5, 0.36]] as const) p.ink(C.brass, M.iron).lathe([[r, 0], [r + 0.1, 0.05], [r, 0.1]], 0, H - 0.8 + y, 0, 12, true);
      p.shine(0, 0, 3.4, 12, 1, 1);
    });
  }

  /** A roof folded like paper over the way in, on legs that spread like a V. */
  function gate() {
    const n = 10, x0 = -19, x1 = 15.5, z0 = 23.4, z1 = 30.4, w = (x1 - x0) / n, y = (i: number) => 6 + (i % 2) * 1.25, t = 0.24;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w, b = a + w, u = y(i), v = y(i + 1);
      p.ink(SHELL).quad(a, u + t, z1, b, v + t, z1, b, v + t, z0, a, u + t, z0);
      p.ink(i % 2 ? C.orange : C.mustard, M.paint, { hollow: 0.08 }).quad(a, u, z0, b, v, z0, b, v, z1, a, u, z1);
      p.ink(SHELL).quad(a, u, z1, b, v, z1, b, v + t, z1, a, u + t, z1).quad(b, v, z0, a, u, z0, a, u + t, z0, b, v + t, z0);
    }
    if (near) for (const z of [z0 + 1.1, z1 - 1.1]) for (const k of [0, 2, 4]) { const x = x0 + w * (1 + k * 2); p.ink(SHELL).lathe([[0.5, 0], [0.4, 0.4]], x, 0, z, 8, false); for (const e of [-1, 1]) p.rod(x, 0.3, z, x + e * w * 0.96, 6.1 + 0.05, z, 0.2); }
    p.at(MID, 0, z1, 0, () => { p.ink(C.ink, M.iron); if (near) for (const x of [-6.4, -2.2, 2.2, 6.4]) p.rod(x, 6.9, -0.3, x, 8.2, -0.1, 0.09); board(p, out, "markaz", 0, 9, -0.2, 14.6, C.bark, 0.3); });
    for (const x of [-14, MID, 10.5]) p.shine(x, 0, (z0 + z1) / 2, 10, 1, 1);
  }

  /** Terrazzo in big triangles, the way every ministry floor was laid that decade. */
  function court() {
    p.ink(C.pave, M.paving); spread(p, L - 14.6, R + 14.6, FRONT, 57, 0.05); spread(p, L, R, BACK, FRONT, 0.05);
    if (!near) return;
    const s = 5.0625, paints = [seen("#eed9b0"), seen("#d2855f"), seen("#eed9b0"), seen("#7fa79a"), seen("#e2b45e")];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) {
      const x = L + s * (i + 1), z = BACK + 1.6 + j * 4.4, turn = (i + j) % 2, k = (i * 2 + j * 3) % 5;
      const q: [number, number][] = turn ? [[x, z + 4.4], [x + s, z + 4.4], [x, z]] : [[x + s, z + 4.4], [x + s, z], [x, z]];
      p.ink(paints[k]!, M.paving).quad(q[0]![0], 0.075, q[0]![1], q[1]![0], 0.075, q[1]![1], q[2]![0], 0.075, q[2]![1], q[2]![0], 0.075, q[2]![1]);
    }
  }

  /** Lime-washed seat round the old tree, with the book bazaar in its shade. */
  function tree() {
    const x = -9, z = -8;
    p.ink(C.white, M.plaster, { phase: 122 }).lathe([[4.4, 0], [4.4, 0.82], [4.2, 0.82]], x, 0, z, fine ? 18 : 9, false); p.ink(C.rust, M.paint).lathe([[4.43, 0.2], [4.43, 0.42]], x, 0, z, fine ? 18 : 9, false);
    p.ink(C.earth, M.earth).lathe([[4.2, 0.8], [0.02, 0.84]], x, 0, z, 12, false);
    for (const [a, name] of [[0.5, 1], [1.9, 0], [3.5, 0], [4.7, 1]] as const) books(x + sin(a) * 9.4, z + cos(a) * 9.4, a, round(a * 10), !!name);
    p.shine(x, 0, z + 5, 9, 0.8, 1);
    if (!fine) return;
    for (const [a, k, look] of [[0.2, 1, "elder"], [0.62, 2, "kameez"], [1.5, 3, "elder"], [2.4, 4, "office"], [3.1, 5, "dupatta"], [4.2, 6, "youth"], [5.3, 7, "sadri"]] as const) person(p, out, x + sin(a) * 4.1, 0.2, z + cos(a) * 4.1, a, k * 41, 1, look);
  }
  /** A bookseller's table: spines up, bargains in the middle, a cloth against the sun. */
  function books(x: number, z: number, yaw: number, seed: number, named: boolean) {
    const r = rnd(seed + 11);
    p.at(x, 0, z, yaw, () => {
      p.ink(C.wood, M.plank).box(-2.1, 2.1, 0.86, 0.98, -0.8, 0.8, ""); p.ink(CLOTH[seed % 8]!, M.cloth).box(-2.12, 2.12, 0.3, 0.9, 0.72, 0.82, "db");
      p.ink(C.bark); for (const e of [-1, 1]) { p.rod(e * 2, 0, -1.6, e * 2, 3.4, -1.6, 0.06).rod(e * 2, 0, 0.9, e * 2, 2.9, 0.9, 0.05); }
      canopy(p, [-2.4, 2.8, 1.4], [2.4, 2.8, 1.4], [2.4, 3.5, -1.8], [-2.4, 3.5, -1.8], CLOTH[(seed + 2) % 8]!, seed % 2 === 0, 0.12);
      if (named) board(p, out, "books", 0, 3.4, 0.5, 3.6, C.bark, 0.1);
      p.shine(0, 0, 1.6, 6, 0.7, 0);
      if (!fine) return void p.ink(C.crimson, M.goods, { phase: 30 }).box(-2, 2, 0.98, 1.3, -0.7, 0.6, "db");
      for (const [row, z0, h] of [[0, -0.6, 0.56], [1, -0.1, 0.4], [2, 0.42, 0.26]] as const) { let u = -1.96; while (u < 1.9) { const w = 0.08 + 0.09 * r(); p.ink([C.crimson, C.teal, C.mustard, C.indigo, C.cream, C.green, C.rust, C.plum][(r() * 8) | 0]!, M.paint, { line: 1 }).box(u, u + w, 0.98, 0.98 + h * (0.78 + 0.3 * r()), z0 - 0.14, z0 + 0.16, "db"); u += w + (r() < 0.1 ? 0.12 : 0.006); if (row === 2 && r() < 0.2) u += 0.3; } }
      person(p, out, -0.8, 0, -1.25, 0.1, seed * 7 + 2, r() < 0.5 ? 4 : 7, "sadri");
      person(p, out, 0.5, 0, 1.7, PI + 0.2, seed * 11 + 5, 7, r() < 0.5 ? "office" : "dupatta");
      if (r() < 0.6) person(p, out, -1.3, 0, 1.9, PI - 0.3, seed * 13 + 1, 5, "elder");
    });
  }

  /** Three concrete petals over a round pool. */
  function fountain() {
    p.at(7.4, 0, -22, 0.3, () => {
      p.ink(SHELL, M.plaster, { phase: 121 }).lathe([[5, 0], [5, 0.62], [4.5, 0.62], [4.5, 0.3]], 0, 0, 0, fine ? 20 : 10, false); p.ink(ACCENT).lathe([[5.03, 0.14], [5.03, 0.34]], 0, 0, 0, fine ? 20 : 10, false);
      p.ink(seen("#2a7078"), M.water, { line: 1 }).lathe([[4.5, 0.42], [0.02, 0.421]], 0, 0, 0, 16, false);
      for (let i = 0; i < 3; i++) p.at(0, 0, 0, (i / 3) * 2 * PI, () => { const o: Pt[] = [[-0.4, 0.2], [0.4, 0.2], [1.1, 2.2], [0.86, 3.5], [0, 4.5], [-0.86, 3.5], [-1.1, 2.2]]; p.ink(SHELL); cut(p, o, 0.9, 1.12); p.at(0, 0, 0, PI, () => p.flat(o, -0.9)); });
      p.ink(C.brass).lathe([[0.02, 3.4], [0.5, 3.8], [0.5, 4.2], [0.02, 4.6]], 0, 0, 0, 10, true);
      if (!fine) return;
      p.ink(C.white, M.paint, { line: 1 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, at = (t: number): [number, number, number] => [sin(a) * (1.4 + 2.4 * t), 0.5 + 6.2 * t * (1 - t) * 1.2, cos(a) * (1.4 + 2.4 * t)]; for (let k = 0; k < 4; k++) p.rod(...at(k / 4), ...at((k + 1) / 4), 0.045); }
      for (const [a, k] of [[0.4, 1], [2.2, 2], [2.6, 3], [5, 4]] as const) person(p, out, sin(a) * 4.8, 0, cos(a) * 4.8, a, k * 53, 1, k === 3 ? "child" : k === 2 ? "dupatta" : "youth");
    });
  }

  function cafe() {
    stall(p, out, 14.6, -3, -PI / 2, "chai", "chaiBar", 7, d); stall(p, out, 14.4, 5.2, -PI / 2, "fruit", "fruit", 4, d);
    for (const [x, z, k] of [[8.4, -5.6, 1], [5.6, -1.2, 2], [9.2, 2, 3], [5, 5.4, 4], [9, 9.4, 5]] as const) { cafeTable(p, out, x, z, 0.06, d, k * 5, C.cream, 3, 0.85); if (k % 2) parasol(p, x, z, 0, 2, 2.9, k === 3 ? C.crimson : C.teal, C.cream, d); }
    for (const z of [12.6, -25.4]) { festoon(p, [L, 9.2, z], [R, 9.2, z], 1.4, 30, d); bunting(p, [L, 8.6, z + 1.2], [R, 8.6, z + 1.2], 1.1, 24, d); }
    for (const [x, z] of [[-15, 15], [11.6, 15], [-16, -29], [12.6, -31]] as const) postLamp(p, x, z, 0, 5.2, C.deep, d, 2);
    for (const e of [-1, 1]) bed(p, MID + e * 14 - 4.4, MID + e * 14 + 4.4, 19.4, 21, 0.04, 0.6, C.leaf, d);
  }

  /** Shoppers, idlers and clerks. */
  function crowd() {
    if (!fine) return;
    const wing = (H: number, seed: number, n: number, up: number) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = -H + 1.5 + ((2 * H - 3) * (i + 0.5 * r())) / n; person(p, out, x, 0.14, -2.4 + 1.6 * r(), r() < 0.5 ? PI : r() * 6, seed * 40 + i * 17, [0, 2, 3, 6, 5, 7][(r() * 6) | 0], r() < 0.12 ? "child" : undefined); } for (let i = 0; i < up; i++) person(p, out, -H + 3 + ((2 * H - 6) * (i + r())) / up, G + 0.1, -0.7, (r() - 0.5) * 0.8, seed * 50 + i * 13, [4, 3, 2, 0][i % 4]); };
    p.at(MID, 0, BACK, 0, () => wing(3 * B, 3, 9, 4)); p.at(L, 0, -9, PI / 2, () => wing(4 * B, 5, 10, 5)); p.at(R, 0, -9, -PI / 2, () => wing(4 * B, 8, 10, 5));
    for (const [x, z, yaw, pose, k, look] of [[-4, 33, 0.4, 2, 1, "youth"], [-2.8, 33.6, -2.4, 2, 2, "youth"], [4, 27, PI, 0, 3, "dupatta"], [4.9, 27.4, PI, 0, 4, "child"], [-12, 25, 0.8, 3, 5, "office"], [9.4, 31.6, -0.5, 6, 6, "kameez"], [-1, 12, 2.6, 8, 7, "child"], [0.8, 10.6, 0.4, 0, 8, "child"], [-14, 3.6, 1.2, 5, 9, "elder"], [2, -14, 2.2, 2, 10, "braid"], [2.8, -14.9, -0.8, 2, 11, "dupatta"], [-3, -30, 0.2, 0, 12, "office"], [13, -14, -1.4, 4, 13, "worker"], [-22.4, 27, 0.7, 8, 14, "child"], [-22.6, 34, 1.8, 0, 15, "sadri"]] as const) person(p, out, x, 0.05, z, yaw, k * 29 + 4, pose, look);

  }
};
