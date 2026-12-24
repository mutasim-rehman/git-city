import { C, M, PI, abs, archWindow, ball, board, box, cos, cut, disc2, doors, festoon, flag, framed, heap, hole, hood, max, min, parasol, person, pitched, postLamp, reveal, rnd, seen, sin, slabOf, spread, swan, wall, type Draw, type Press, type Pt, type V3 } from "./kit";

/**
 * Crown Park Cricket Club. The members built it in 1896 and have changed nothing since:
 * a long brick house with its best room outdoors, a teal balcony whose rail is made of
 * cricket bats. A clock over the middle, a turret for the scorer's telescope, a tea
 * hatch on the right and the cups in the window on the left. Everything looks at the
 * wicket, which lies straight in front.
 *
 * x runs along the house, +z points at the pitch. The rope lies about 7 in front.
 */
const BRICK = seen("#b25c44"), TILE = seen("#a8452f"), RIDGE = seen("#d98a5a"), TRIM = seen("#f3e2bd"), TIMBER = seen("#2a7a74"), DEEP = seen("#1f5552"), CEIL = seen("#f2e3c2"), WILLOW = seen("#e6c488"), CANE = seen("#d9a55c"), SCORE = seen("#1f3b34"), PAD = seen("#f6efe0"), LAWN = seen("#6f8f3c");
/** Half the length of the house, its front and back wall, the line of the posts, the balcony floor and the eaves. */
const HW = 15.2, F = -6, B = -16, P = -2.2, DECK = 5.2, EAVE = 9.4;
const POSTS = [-15, -10.7, -6.4, -2.2, 2.2, 6.4, 10.7, 15];

/* ---- lettering, in strokes of a flat brush on a field 4 wide and 6 high ---- */
const STROKES: Record<string, number[][]> = {
  0: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]], 1: [[0.8, 4.8, 2.2, 6, 2.2, 0], [0.9, 0, 3.5, 0]], 2: [[0, 4.8, 1, 6, 3, 6, 4, 5, 4, 3.8, 0, 0, 4, 0]], 3: [[0, 5.2, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3.2, 1.6, 3.2], [3, 3.2, 4, 2.2, 4, 1, 3, 0, 1, 0, 0, 0.8]],
  4: [[3, 0, 3, 6, 0, 2, 4, 2]], 5: [[3.8, 6, 0.4, 6, 0.2, 3.4, 2.8, 3.6, 4, 2.6, 4, 1, 3, 0, 1, 0, 0, 0.8]], 6: [[3.6, 5.6, 2.6, 6, 1.2, 6, 0, 4.6, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.4, 3, 3.4, 1, 3.4, 0, 2.4]], 7: [[0, 6, 4, 6, 1.6, 0]],
  8: [[1, 3.2, 0, 4.2, 0, 5.2, 1, 6, 3, 6, 4, 5.2, 4, 4.2, 3, 3.2, 1, 3.2, 0, 2.2, 0, 0.9, 1, 0, 3, 0, 4, 0.9, 4, 2.2, 3, 3.2]], 9: [[0.4, 0.4, 1.4, 0, 2.8, 0, 4, 1.4, 4, 5, 3, 6, 1, 6, 0, 5, 0, 3.6, 1, 2.6, 3, 2.6, 4, 3.6]],
  A: [[0, 0, 2, 6, 4, 0], [0.7, 2, 3.3, 2]], B: [[0, 0, 0, 6, 3, 6, 4, 5, 3, 3.2, 0, 3.2], [3, 3.2, 4, 1.6, 3, 0, 0, 0]], C: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5]], E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3.1, 3, 3.1]], I: [[2, 0, 2, 6]], K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.4, 3.8, 4, 0]], L: [[0, 6, 0, 0, 4, 0]],
  M: [[0, 0, 0, 6, 2, 2.4, 4, 6, 4, 0]], N: [[0, 0, 0, 6, 4, 0, 4, 6]], O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]], P: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 2.9, 0, 2.9]], R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 2.9, 0, 2.9], [2, 2.9, 4, 0]], S: [[0, 0.8, 1, 0, 3, 0, 4, 1, 4, 2.2, 0, 3.8, 0, 5, 1, 6, 3, 6, 4, 5.2]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1, 0, 2, 4, 3, 0, 4, 6]], X: [[0, 0, 4, 6], [0, 6, 4, 0]], Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]],
};
/** Words painted by hand, their middle at x and their foot at y, on the plane z. */
function letters(p: Press, words: string, x: number, y: number, h: number, z: number, thick = 0.13) {
  const k = h / 6, step = 5.7 * k, x0 = x - (words.length * step - 1.7 * k) / 2, t = h * thick * 0.5;
  [...words].forEach((l, i) => STROKES[l]?.forEach((o) => {
    for (let j = 0; j + 3 < o.length; j += 2) {
      const ax = x0 + i * step + o[j]! * k, ay = y + o[j + 1]! * k, bx = x0 + i * step + o[j + 2]! * k, by = y + o[j + 3]! * k, n = Math.hypot(bx - ax, by - ay), u = ((bx - ax) / n) * t, v = ((by - ay) / n) * t;
      p.quad(ax - u + v, ay - v - u, z, bx + u + v, by + v - u, z, bx + u - v, by + v + u, z, ax - u - v, ay - v + u, z);
    }
  }));
}

/* ---- things of the game ---- */
/** A bat standing on its toe, the blade facing +z. */
function bat(p: Press, x: number, y: number, z: number, lean = 0, yaw = 0) {
  p.at(x, y, z, yaw, () => {
    const q = (h: number): V3 => [0, h * cos(lean), -h * sin(lean)], a = q(0.04), b = q(1.05), c = q(1.62);
    p.ink(WILLOW, M.plank); for (const [e, w] of [[1, 0.13], [-1, 0.13]] as const) p.quad(-w * e, a[1], a[2] + 0.05 * e, w * e, a[1], a[2] + 0.05 * e, w * e, b[1], b[2] + 0.05 * e, -w * e, b[1], b[2] + 0.05 * e);
    for (const e of [-1, 1]) p.quad(e * 0.13, a[1], a[2] + 0.05 * e, e * 0.13, a[1], a[2] - 0.05 * e, e * 0.13, b[1], b[2] - 0.05 * e, e * 0.13, b[1], b[2] + 0.05 * e);
    p.ink(C.crimson, M.paint, { line: 1 }).rod(...b, ...c, 0.05);
  });
}
/** A pair of pads propped against something. */
const pads = (p: Press, x: number, y: number, z: number, yaw = 0) => p.at(x, y, z, yaw, () => { for (const e of [-1, 1]) { p.ink(PAD, M.cloth).box(e * 0.2 - 0.15, e * 0.2 + 0.15, 0, 1, -0.08, 0.1, "d"); p.ink(C.wood, M.paint, { line: 1 }); for (const h of [0.26, 0.58]) p.box(e * 0.2 - 0.17, e * 0.2 + 0.17, h, h + 0.07, -0.1, 0.12, ""); } });
const stumps = (p: Press, x: number, z: number) => { p.ink(WILLOW); for (const o of [-0.22, 0, 0.22]) p.lathe([[0.05, 0.1], [0.05, 1.42], [0.01, 1.48]], x + o, 0, z, 5, true); p.rod(x - 0.24, 1.5, z, x + 0.24, 1.5, z, 0.035); };

/* ---- things to sit on ---- */
/** An old round-backed cane chair. */
function caneChair(p: Press, x: number, y: number, z: number, yaw: number, cushion: string, fine: boolean) {
  p.at(x, y, z, yaw, () => {
    p.ink(cushion, M.cloth); disc2(p, 0, 0.5, 0, 0.42, 0.12, fine ? 9 : 6);
    p.ink(CANE, M.slat).lathe([[0.34, 0], [0.44, 0.5]], 0, 0, 0, fine ? 9 : 6, true);
    // The back wraps round the sitter and has two sides.
    const n = fine ? 7 : 4, at = (i: number, top: boolean): V3 => { const a = PI / 2 + (PI * i) / n, u = sin(a), v = cos(a), r = top ? 0.6 : 0.46; return [u * r, top ? 0.94 + 0.62 * max(0, -v) ** 1.4 : 0.46, v * r]; };
    for (let i = 0; i < n; i++) { p.quad(...at(i, false), ...at(i + 1, false), ...at(i + 1, true), ...at(i, true)); p.quad(...at(i + 1, false), ...at(i, false), ...at(i, true), ...at(i + 1, true)); }
  });
}
/** A folding chair with a striped sling. */
function sling(p: Press, x: number, y: number, z: number, paint: string, fine: boolean) {
  p.at(x, y, z, 0, () => {
    if (fine) { p.ink(C.wood, M.paint, { line: 1 }); for (const e of [-0.42, 0.42]) p.rod(e, 0, -0.42, e, 0.62, 0.42, 0.04).rod(e, 0, 0.42, e, 1.62, -0.56, 0.04); }
    const o: [number, number][] = fine ? [[0.62, 0.42], [0.46, 0.04], [0.8, -0.24], [1.62, -0.56]] : [[0.56, 0.42], [0.5, -0.1], [1.62, -0.56]];
    for (let i = 1; i < o.length; i++) { const [a, b] = o[i - 1]!, [c, d] = o[i]!; p.ink(paint, M.cloth, { phase: 1 }).quad(-0.4, a, b, 0.4, a, b, 0.4, c, d, -0.4, c, d, [0, i, 2, i, 2, i + 1, 0, i + 1]); if (i > 1) p.quad(0.4, a, b - 0.03, -0.4, a, b - 0.03, -0.4, c, d - 0.03, 0.4, c, d - 0.03, [0, i, 2, i, 2, i + 1, 0, i + 1]); }
  });
}
/** Tea for two or three: a small round table with a cloth, a pot and cups. */
function teaTable(p: Press, x: number, y: number, z: number, paint: string, fine: boolean) {
  p.ink(paint, M.cloth).lathe([[0.86, 0.5], [0.72, 1.02], [0.02, 1.04]], x, y, z, fine ? 10 : 6, false).ink(C.bark).lathe([[0.3, 0], [0.07, 0.12], [0.07, 0.6]], x, y, z, fine ? 7 : 4, true);
  if (!fine) return;
  p.ink(C.white).lathe([[0.12, 0], [0.2, 0.12], [0.15, 0.3], [0.03, 0.4]], x + 0.1, y + 1.04, z, 7, true).rod(x + 0.26, y + 1.16, z, x + 0.42, y + 1.32, z, 0.03);
  for (const [u, v] of [[-0.36, 0.2], [0.34, 0.36], [-0.2, -0.4]] as const) p.ink(C.white, M.paint, { line: 1 }).lathe([[0.15, 0], [0.05, 0.02], [0.09, 0.13]], x + u, y + 1.04, z + v, 7, true);
}

export const pavilion: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, r = rnd(1896);
  ground();
  house();
  roof();
  clock();
  scorersTurret();
  p.at(19.6, 0, -4.4, 0, stairs);
  p.at(-27.6, 0, -2.6, 0.2, stand);
  p.at(31.4, 0, -4.4, -0.24, scoreboard);
  p.at(41.6, 0, -5.5, 0, nets);
  colours();
  lamps();
  if (!near) return skyline();
  verandah();
  balcony();
  lawn();
  if (fine) club();

  /** Brick on edge under the arches, a terrace of old stone in front and a path along the rope. */
  function ground() {
    p.ink(seen("#d8b48c"), M.paving); spread(p, -20.5, 27, F, 1.6, 0.13);
    p.ink(C.clay, M.yard); spread(p, -HW, HW, F, P + 0.9, 0.17);
    p.ink(seen("#cf9f78"), M.earth); spread(p, 27, 38.6, 0.4, 3, 0.11); spread(p, -37, -20.5, 0.4, 2.8, 0.11);
    if (!near) return;
    p.ink(TRIM, M.block); for (const [a, b] of [[-20.5, -2.4], [2.4, 27]] as const) p.box(a, b, 0.05, 0.24, 1.6, 1.9, "bd");
  }

  /** The brick body with everything cut into it. */
  function house() {
    const tall = EAVE;
    // Front: the cups on the left, two dressing rooms and the hall in the middle, tea on the right.
    p.at(0, 0, F, 0, () => {
      const holes = [hole("segment", -10.3, 7, 1.05, 3.5, 0.75, fine ? 6 : 2), hole("flat", 10.3, 7, 1.15, 3.9, 0)];
      if (near) { p.ink(BRICK, M.brick); wall(p, -HW, HW, 0.1, DECK, holes); wall(p, -HW, HW, DECK, tall, []); }
      else { p.ink(BRICK, M.brick).face(-HW, HW, 0.1, tall, 0); p.ink(C.glow, M.lamp, { phase: 6 }).face(-13.6, -7, 1.2, 4, 0.05).face(6.9, 13.7, 1.2, 3.9, 0.05); }
      if (near) { p.ink(TRIM, M.block); hood(p, holes[0]!, 0.34, 0, 0.16, 2.4, fine); p.box(-14.2, -6.4, 0.86, 1.05, 0, 0.4, "b"); trophies(holes[0]!); teaRoom(holes[1]!); }
      doors(p, 0, 0.17, 3.2, 4.2, 0, DEEP, TRIM, d);
      if (!near) return;
      for (const e of [-1, 1]) { archWindow(p, "round", e * 4.35, 1.5, 1.7, 1.7, 0.85, 0, TIMBER, TRIM, M.block, d, e > 0 ? 31 : 66); }
      // Upstairs, a row of doors that open on the balcony.
      for (let i = 0; i < 7; i++) archWindow(p, "round", -12.9 + i * 4.3, DECK + 0.1, 1.9, 2.25, 0.95, 0, TIMBER, TRIM, M.block, d, [31, 12, 66, 101, 40, 136, 171][i]!);
      if (fine) { p.ink(TRIM, M.block); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) p.box(e < 0 ? -HW - 0.04 : HW - 0.9 - (i % 2) * 0.3, e < 0 ? -HW + 0.9 + (i % 2) * 0.3 : HW + 0.04, 0.3 + i * 1.02, 0.3 + i * 1.02 + 0.5, 0, 0.09, "b"); }
    });
    // Sides and back. The road behind sees a proper house as well.
    for (const e of [-1, 1]) p.at(e * HW, 0, (F + B) / 2, (e * PI) / 2, () => {
      p.ink(BRICK, M.brick).face(-5, 5, 0, tall, 0);
      if (!near) return;
      for (const u of [-2.6, 2.6]) { archWindow(p, "round", u, 1.4, 1.5, 1.8, 0.75, 0, TIMBER, TRIM, M.block, d, u > 0 ? 171 : 20); if (e < 0 || u > 0) archWindow(p, "round", u, DECK + 0.9, 1.5, 1.5, 0.75, 0, TIMBER, TRIM, M.block, d, u > 0 ? 50 : 206); }
      p.ink(TRIM, M.block).box(-5, 5, DECK - 0.2, DECK + 0.12, 0, 0.14, "b").box(-5, 5, 0, 0.7, 0, 0.12, "bd");
    });
    p.at(0, 0, B, PI, () => {
      p.ink(BRICK, M.brick).face(-HW, HW, 0, tall, 0);
      if (!near) return;
      for (let i = 0; i < 7; i++) { const u = -12.6 + i * 4.2; if (i !== 3) archWindow(p, "round", u, 1.4, 1.7, 1.8, 0.85, 0, TIMBER, TRIM, M.block, d, [31, 14, 101, 0, 66, 25, 136][i]!); archWindow(p, "round", u, DECK + 0.9, 1.5, 1.4, 0.75, 0, TIMBER, TRIM, M.block, d, [9, 66, 31, 171, 44, 206, 18][i]!); }
      doors(p, 0, 0.1, 2.4, 3.9, 0, DEEP, TRIM, d);
      p.ink(TRIM, M.block).box(-HW, HW, DECK - 0.2, DECK + 0.12, 0, 0.14, "b").box(-HW, -1.5, 0, 0.7, 0, 0.12, "bd").box(1.5, HW, 0, 0.7, 0, 0.12, "bd");
      yard();
    });
  }

  /** Behind the house, seen from the road: a tin porch, rain pipes, and the whites of the second eleven on the line. */
  function yard() {
    p.ink(TILE, M.roof).quad(-2.3, 4.5, 2.2, 2.3, 4.5, 2.2, 2.3, 5.4, 0.02, -2.3, 5.4, 0.02); p.ink(CEIL, M.plank, { hollow: 0.2 }).quad(2.3, 4.42, 2.2, -2.3, 4.42, 2.2, -2.3, 5.3, 0.02, 2.3, 5.3, 0.02); p.ink(TRIM).box(-2.4, 2.4, 4.34, 4.56, 2.12, 2.28, "");
    p.ink(TIMBER); for (const e of [-2.1, 2.1]) p.rod(e, 0, 2.05, e, 4.4, 2.05, 0.12).rod(e, 3.3, 2.05, e, 4.1, 0.05, 0.08);
    p.ink(DEEP, M.iron); for (const e of [-6.3, 6.3, 14.6]) p.rod(e, 0, 0.2, e, EAVE - 0.8, 0.2, 0.1);
    p.ink(C.bark, M.plank).rod(-14, 0, 3.4, -14, 3.6, 3.4, 0.08).rod(-4.6, 0, 3.4, -4.6, 3.6, 3.4, 0.08).ink(C.ink, M.iron, { line: 0 }).rod(-14, 3.5, 3.4, -4.6, 3.5, 3.4, 0.02);
    for (let i = 0; i < 7; i++) {
      const x = -13.1 + i * 1.28, shirt = i % 3 !== 2, o: Pt[] = shirt ? [[-0.3, -1.35], [0.32, -1.3], [0.33, -0.45], [0.62, -0.72], [0.74, -0.42], [0.3, 0], [-0.3, 0], [-0.74, -0.42], [-0.62, -0.72], [-0.33, -0.45]] : [[-0.36, -1.7], [-0.08, -1.7], [0, -0.6], [0.1, -1.66], [0.38, -1.66], [0.32, 0], [-0.32, 0]];
      p.ink(i === 3 ? C.navy : PAD, M.cloth); cut(p, o.map(([a, b]): Pt => [x + a, 3.5 + b]), 3.38, 3.42);
    }
  }

  /** The cups, won and lent, behind the big arch. */
  function trophies(h: ReturnType<typeof hole>) {
    const l = h.x - h.w / 2, q = h.x + h.w / 2;
    p.ink(CEIL, M.paint, { hollow: 0.1 }); reveal(p, h, -1.5, 0);
    p.ink(seen("#7c2530"), M.cloth, { glow: 0.85 }).face(l, q, 1.05, 4.4, -1.48);
    p.ink(C.wood, M.plank, { glow: 0.5 }); for (const y of [2, 3.05]) p.box(l, q, y, y + 0.1, -1.46, -0.7, "b");
    const n = fine ? 9 : 4, cup = (x: number, y: number, z: number, k: number, paint: string) => p.ink(paint, M.paint, { glow: 0.8 }).lathe(fine ? [[0.2 * k, 0], [0.2 * k, 0.1 * k], [0.06 * k, 0.24 * k], [0.24 * k, 0.48 * k], [0.3 * k, 0.86 * k], [0.05 * k, 0.8 * k]] : [[0.2 * k, 0], [0.06 * k, 0.24 * k], [0.3 * k, 0.86 * k]], x, y, z, fine ? 8 : 4, true);
    for (const [j, y] of [1.05, 2.1, 3.15].entries()) for (let i = 0; i < n; i++) {
      const x = l + 0.5 + ((q - l - 1) * i) / (n - 1), k = 0.82 + 0.26 * abs(sin(i * 2.3 + j)), paint = (i + j) % 3 ? C.brass : C.steel;
      if (j === 2 && abs(x - h.x) > 2.6) continue;
      if (j === 0 && abs(x - h.x) < 1) continue;
      cup(x, y, -1.05, k, paint);
      if (fine) { p.ink(paint, M.paint, { line: 1, glow: 0.8 }); for (const e of [-1, 1]) p.rod(x + e * 0.28 * k, y + 0.8 * k, -1.05, x + e * 0.38 * k, y + 0.56 * k, -1.05, 0.035); }
    }
    // The big one stands in the middle, on ebony.
    p.ink(C.ink).lathe([[0.5, 0], [0.5, 0.24], [0.38, 0.28]], h.x, 1.05, -0.62, fine ? 10 : 6, false); cup(h.x, 1.3, -0.62, 1.9, C.brass);
    p.ink(TIMBER); for (const x of [-1.75, 1.75]) p.box(h.x + x - 0.05, h.x + x + 0.05, 1.05, 4.1, -0.2, -0.1, "ud"); p.box(l, q, 3.42, 3.52, -0.2, -0.1, "lr");
    p.ink(C.glow, M.lamp, { phase: 8 }).box(l + 0.3, q - 0.3, 4.02, 4.1, -0.5, -0.3, "");
  }

  /** The hatch where the tea comes from. */
  function teaRoom(h: ReturnType<typeof hole>) {
    const l = h.x - h.w / 2, q = h.x + h.w / 2, y = 1.36;
    p.ink(seen("#e9b566"), M.plaster, { glow: 0.85, phase: 120 }).face(l, q, 0.2, 4.2, -2.4);
    p.at(l, 0, 0, PI / 2, () => p.face(0, 2.4, 0.2, 4.2, 0)); p.at(q, 0, -2.4, -PI / 2, () => p.face(0, 2.4, 0.2, 4.2, 0));
    p.ink(CEIL, M.paint, { glow: 0.6 }).slab(l, q, -2.4, 0, 3.9, true); p.ink(C.clay, M.yard).slab(l, q, -2.4, 0, 0.2);
    p.ink(TRIM).box(l - 0.25, l, 1.15, 4.1, 0, 0.18, "bd").box(q, q + 0.25, 1.15, 4.1, 0, 0.18, "bd").box(l - 0.25, q + 0.25, 3.9, 4.15, 0, 0.22, "b");
    // A marble counter on tiles, wide enough to lean on.
    p.ink(TIMBER, M.plank).box(l - 0.1, q + 0.1, 0.17, 1.2, 0, 0.7, "bd"); p.ink(PAD, M.block).box(l - 0.3, q + 0.3, 1.2, y, -0.6, 0.95, "");
    if (fine) { p.ink(C.mustard); for (let i = 0; i < 8; i++) { const x = l + 0.45 + i * 0.87; p.flat([[x - 0.3, 0.68], [x, 0.36], [x + 0.3, 0.68], [x, 1]], 0.72); } }
    // The samovar, as high as a child.
    const s = q - 1.1;
    p.ink(C.brass, M.iron, { glow: 0.6 }).lathe([[0.34, 0], [0.34, 0.12], [0.18, 0.24], [0.46, 0.44], [0.52, 1], [0.34, 1.2], [0.2, 1.26], [0.2, 1.46], [0.3, 1.52], [0.06, 1.66]], s, y, 0.05, fine ? 12 : 7, true);
    if (fine) { p.rod(s - 0.1, y + 0.5, 0.5, s - 0.1, y + 0.5, 0.78, 0.05).rod(s - 0.1, y + 0.36, 0.76, s - 0.1, y + 0.62, 0.76, 0.03); for (const e of [-1, 1]) p.rod(s + e * 0.5, y + 0.9, 0.05, s + e * 0.72, y + 0.74, 0.05, 0.045); p.ink(C.indigo).lathe([[0.14, 0], [0.22, 0.12], [0.18, 0.28], [0.04, 0.36]], s, y + 1.66, 0.05, 8, true); }
    // Cakes on stands, fruit cake, patties under glass.
    const cakes: [number, string, string][] = [[l + 0.8, seen("#7a3f28"), C.rose], [l + 2, C.cream, C.crimson], [l + 3.2, seen("#c9803f"), C.cream]];
    for (const [x, body, top] of cakes) { p.ink(C.white, M.iron).lathe([[0.26, 0], [0.06, 0.08], [0.06, 0.36], [0.5, 0.4], [0.5, 0.45], [0.02, 0.45]], x, y, 0.2, fine ? 10 : 6, false); p.ink(body, M.paint, { glow: 0.5 }).lathe([[0.4, 0.45], [0.4, 0.72]], x, y, 0.2, fine ? 10 : 6, false).ink(top, M.paint, { glow: 0.5 }).lathe([[0.42, 0.7], [0.4, 0.82], [0.02, 0.84]], x, y, 0.2, fine ? 10 : 6, false); }
    if (fine) {
      heap(p, l + 4.3, y, 0.2, 0.42, 0.42, C.hay, 60);
      for (let i = 0; i < 10; i++) p.ink(C.white, M.paint, { line: 1 }).lathe([[0.15, 0], [0.05, 0.02], [0.09, 0.14]], q - 2.9 + (i % 5) * 0.27, y, i < 5 ? 0.6 : 0.2, 6, true);
      p.ink(C.wood, M.plank); for (const v of [2.3, 3.1]) p.box(l + 0.2, q - 0.2, v, v + 0.09, -2.38, -1.9, "b");
      for (const v of [2.39, 3.19]) for (let i = 0; i < 14; i++) p.ink([C.red, C.teal, C.white, C.mustard, C.indigo][(i * 3 + (v > 3 ? 1 : 0)) % 5]!, i % 3 ? M.paint : M.goods, { phase: i * 9, line: 1, glow: 0.5 }).lathe(i % 3 ? [[0.13, 0], [0.14, 0.34], [0.08, 0.4], [0.02, 0.44]] : [[0.16, 0], [0.18, 0.2], [0.02, 0.3]], l + 0.5 + i * 0.46, v, -2.14, 6, true);
    }
    p.ink(C.glow, M.lamp, { phase: 9 }); for (const x of [-2.2, 0, 2.2]) ball(p, h.x + x, 3.4, -0.4, 0.19, 0.22, fine ? 8 : 5);
  }

  /** A deep hipped roof of clay tiles, a gable in the middle and two small dormers. */
  function roof() {
    p.at(0, 0, (F + B) / 2 + 1.6, 0, () => {
      pitched(p, HW, 8.6, EAVE, 6.6, 0.9, TILE, d, { stuff: M.roof, trim: TRIM, hip: 7 });
      if (!near) return;
      // Ridge tiles down the four hips.
      p.ink(RIDGE, M.paint); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * (HW + 0.9), EAVE - 0.55, b * 9.5, a * (HW - 6.1), EAVE + 6.72, 0, 0.17);
    });
    tiles();
    p.at(0, 0, -4.4, PI / 2, () => pitched(p, 3.6, 4.9, EAVE + 0.3, 4.7, 0.5, TILE, d, { stuff: M.roof, trim: TRIM, gable: [seen("#f0dcae"), M.plaster], lace: true }));
    if (near) for (const e of [-1, 1]) p.at(e * 8.9, EAVE + 1.35, -2.8, 0, () => {
      // Eyebrow windows in the tiles.
      p.ink(TRIM, M.plank).box(-1.1, 1.1, 0, 1.5, -2.6, 0, "bdu").flat([[-1.1, 1.5], [1.1, 1.5], [0, 2.5]], 0); framed(p, 0, 0.35, 1.3, 1, 0, { trim: TRIM, cols: 2, rows: 2, phase: e > 0 ? 31 : 206, sill: false });
      p.ink(TILE, M.roof); const X = 1.5, y = 1.2, t = 2.62; p.quad(X, y, 0.35, X, y, -3, 0, t, -3, 0, t, 0.35).quad(-X, y, -3, -X, y, 0.35, 0, t, 0.35, 0, t, -3); p.ink(TRIM).ribbon([[-X, y - 0.24], [0, t - 0.3], [X, y - 0.24]], [[-X, y + 0.04], [0, t + 0.05], [X, y + 0.04]], 0.38);
    });
    // Two chimneys for the club room fires.
    for (const x of [-9.6, 11]) { p.ink(BRICK, M.brick); box(p, x, 12, -12, 1.3, 5, 1.3); if (near) { p.ink(TRIM, M.block); box(p, x, 16.4, -12, 1.7, 0.34, 1.7, ""); p.ink(C.clay); for (const e of [-0.3, 0.3]) p.lathe([[0.22, 0], [0.17, 0.7], [0.22, 0.8], [0.1, 0.8]], x + e, 16.74, -12, 6, true); } }
    if (!near) return;
    // The badge in the gable: two bats, a ball and the crown of the park.
    p.at(0, 12.05, -0.72, 0, () => {
      const n = fine ? 22 : 10, ring = (q: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [cos((i / n) * 2 * PI) * q, sin((i / n) * 2 * PI) * q]);
      p.ink(TRIM).plate(ring(1.3), 0, 0.12).ink(DEEP).plate(ring(1.16), 0.1, 0.16);
      if (!fine) return;
      for (const e of [-1, 1]) { const u = 0.7 * e, at = (a: number, w: number): Pt => [u * a - 0.71 * w * e, 0.72 * a + 0.7 * w]; const o = [at(-1.2, -0.13), at(0.35, -0.13), at(0.35, 0.13), at(-1.2, 0.13)], g = [at(0.35, -0.05), at(1.15, -0.05), at(1.15, 0.05), at(0.35, 0.05)]; p.ink(WILLOW); p.flat(e > 0 ? o : o.reverse(), 0.2 + 0.03 * e); p.ink(C.crimson); p.flat(e > 0 ? g : g.reverse(), 0.2 + 0.03 * e); }
      p.ink(C.red).lathe([[0.02, -0.24], [0.17, -0.17], [0.24, 0], [0.17, 0.17], [0.02, 0.24]], 0, -0.72, 0.2, 9, true); p.ink(C.brass).flat([[-0.34, 0.5], [0.34, 0.5], [0.46, 1], [0.2, 0.74], [0, 1.08], [-0.2, 0.74], [-0.46, 1]], 0.26);
    });
  }

  /** Rows of tiles on the two long slopes, with a band of pale diamonds that the first members were proud of. */
  function tiles() {
    if (!near) return;
    const X = HW + 0.9, low = EAVE - (0.9 * 6.6) / 8.6, rise = EAVE + 6.6 - low, at = (x: number, t: number, lift = 0.05): V3 => [x, low + rise * t + lift, 9.5 * (1 - t)], half = (t: number) => X - 7 * t;
    for (const yaw of [0, PI]) p.at(0, 0, (F + B) / 2 + 1.6, yaw, () => {
      p.ink(seen("#7c2f24"), M.paint, { line: 0 });
      const rows = fine ? 13 : 6; for (let i = 1; i < rows; i++) { const t = i / rows, w = half(t) - 0.15; p.quad(...at(-w, t), ...at(0, t), ...at(0, t + 0.007), ...at(-w, t + 0.007)).quad(...at(0, t), ...at(w, t), ...at(w, t + 0.007), ...at(0, t + 0.007)); }
      p.ink(RIDGE, M.paint, { line: 1 }); const n = fine ? 27 : 13; for (let i = 0; i < n; i++) { const w = half(0.3) - 0.7, x = -w + (2 * w * i) / (n - 1), k = fine ? 0.4 : 0.7; if (yaw === 0 && abs(x) < 4) continue; p.quad(...at(x, 0.255, 0.08), ...at(x + k, 0.308, 0.08), ...at(x, 0.36, 0.08), ...at(x - k, 0.308, 0.08)); }
    });
  }

  /** The clock over the ridge, a copper hood on it, and the batsman who tells the wind. */
  function clock() {
    p.at(0, 0, -9.4, 0, () => {
      const w = 1.95;
      p.ink(BRICK, M.brick).box(-w, w, 13.6, 17.2, -w, w, "ud");
      p.ink(TRIM, M.block); p.at(0, 0, 0, 0, () => p.course(w, w, 17, 17.4, 0.32)); p.ink(TRIM, M.plaster).box(-w, w, 17.4, 21.2, -w, w, "ud"); p.ink(TRIM, M.block).course(w, w, 21, 21.45, 0.5);
      for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => {
        const n = fine ? 20 : near ? 12 : 8, ring = (q: number): Pt[] => Array.from({ length: n }, (_, i): Pt => [cos((i / n) * 2 * PI) * q, 19.2 + sin((i / n) * 2 * PI) * q]);
        p.ink(DEEP).plate(ring(1.62), w, w + 0.14); p.ink(seen("#fbe8b8"), M.lamp, { phase: 5 }).plate(ring(1.42), w + 0.1, w + 0.18);
        if (!near) return;
        p.ink(C.ink, M.iron, { line: 1 });
        const hand = (turn: number, a: number, b: number, t: number, z: number) => { const q = PI / 2 - turn * 2 * PI, c = cos(q), k = sin(q); p.quad(c * a + k * t, 19.2 + k * a - c * t, z, c * b + k * t, 19.2 + k * b - c * t, z, c * b - k * t, 19.2 + k * b + c * t, z, c * a - k * t, 19.2 + k * a + c * t, z); };
        for (let i = 0; i < 12; i += fine ? 1 : 3) hand(i / 12, i % 3 ? 1.18 : 1.04, 1.32, i % 3 ? 0.04 : 0.07, w + 0.21);
        hand(4.4 / 12, -0.16, 0.76, 0.08, w + 0.23); hand(0.4, -0.2, 1.12, 0.05, w + 0.25);
        // Corner posts of the case.
        p.ink(TIMBER); for (const e of [-1, 1]) p.box(e * (w - 0.12) - 0.16, e * (w - 0.12) + 0.16, 17.4, 21, w, w + 0.1, "bud");
      });
      p.ink(C.copper, M.tin).lathe(near ? [[3.1, 21.4], [2.5, 21.8], [2.1, 22.7], [1.5, 23.7], [0.62, 24.5], [0.3, 25.1], [0.1, 25.9]] : [[3.1, 21.4], [2.1, 22.7], [0.1, 25.4]], 0, 0, 0, 4, false, PI / 4);
      p.ink(C.brass, M.iron).rod(0, 25.6, 0, 0, 27, 0, 0.07); if (near) ball(p, 0, 26.1, 0, 0.24, 0.24, 7);
      if (near) { p.ink(C.ink, M.iron).rod(-0.9, 26.5, 0, 0.9, 26.5, 0, 0.04).rod(0, 26.5, -0.9, 0, 26.5, 0.9, 0.04); }
      p.at(0, 27, 0, 0.3, () => p.at(0, 0, 0, 0, batsman));
    });
  }
  /** Driving through the covers, for ever. Cut from sheet iron. */
  function batsman() {
    p.ink(C.ink, M.iron); const t = 0.05;
    p.box(-1.5, 1.5, 0, 0.09, -t, t, "");
    if (!near) return void p.box(-0.35, 0.35, 0.1, 2.5, -t, t, "");
    // Back leg, front leg with its pad, body and cap.
    cut(p, [[-1.15, 0.08], [-0.7, 0.08], [-0.72, 0.2], [-0.9, 0.24], [-0.28, 1.25], [0.2, 1.1], [0.62, 0.62], [0.52, 0.08], [1.0, 0.08], [1.02, 0.2], [0.84, 0.24], [0.94, 0.78], [0.3, 1.6], [0.36, 2.2], [0.1, 2.42], [-0.3, 2.3], [-0.42, 1.7], [-0.52, 1.3], [-1.08, 0.3]], -t, t);
    cut(p, [[0.12, 2.42], [0.34, 2.36], [0.56, 2.44], [0.86, 2.54], [0.6, 2.62], [0.52, 2.86], [0.24, 2.94], [0.04, 2.76]], -t, t);
    // Arms out in front, the bat follows through.
    cut(p, [[0.1, 2.24], [0.34, 2.06], [0.92, 1.72], [1.16, 1.82], [1.1, 1.98], [0.94, 1.94], [0.3, 2.4]], -t - 0.02, t + 0.02);
    p.ink(C.brass, M.iron); cut(p, [[1.02, 1.94], [1.12, 1.76], [1.42, 1.34], [1.98, 0.66], [2.2, 0.82], [1.68, 1.54], [1.52, 1.5], [1.2, 1.96]], -t - 0.04, t + 0.04);
  }

  /** Eight sides, a hat of tiles, and the best view of the wicket. */
  function scorersTurret() {
    p.at(-17.3, 0, -5.4, 0, () => {
      const R = 3.7, a = R * cos(PI / 8), H = EAVE + 1.1;
      p.ink(BRICK, M.brick).lathe([[R, 0], [R, H]], 0, 0, 0, 8, false, -PI / 8);
      p.ink(TILE, M.roof).lathe(near ? [[R + 1, H - 0.5], [R - 0.9, H + 1.9], [1.3, H + 5.4], [0.12, H + 9]] : [[R + 1, H - 0.5], [1.3, H + 5.4], [0.1, H + 9]], 0, 0, 0, 8, false, -PI / 8);
      if (!near) return;
      p.ink(CEIL, M.paint, { hollow: 0.35 }).lathe([[R - 0.1, H - 0.3], [R + 0.98, H - 0.55]].reverse() as Pt[], 0, 0, 0, 8, false, -PI / 8);
      p.ink(TRIM, M.block).lathe([[R, 0], [R + 0.12, 0.02], [R + 0.12, 0.8], [R, 0.9]], 0, 0, 0, 8, false, -PI / 8).lathe([[R, DECK - 0.3], [R + 0.2, DECK - 0.2], [R + 0.2, DECK + 0.12], [R, DECK + 0.2]], 0, 0, 0, 8, false, -PI / 8).lathe([[R, H - 0.8], [R + 0.24, H - 0.6], [R + 0.24, H - 0.36]], 0, 0, 0, 8, false, -PI / 8);
      for (let i = -3; i <= 1; i++) p.at(0, 0, 0, (i * PI) / 4, () => { archWindow(p, "round", 0, 1.6, 1.5, 1.7, 0.75, a, TIMBER, TRIM, M.block, d, i % 2 ? 31 : 22); archWindow(p, "round", 0, DECK + 0.7, 1.7, 2, 0.85, a, TIMBER, TRIM, M.block, d, i % 2 ? 101 : 66); });
      p.ink(seen("#7c2f24"), M.paint, { line: 0 }); for (const [q, y] of [[R - 0.42, H + 1.25], [R - 1.2, H + 2.35], [2.1, H + 3.6], [1.55, H + 4.75], [1.02, H + 6.1], [0.62, H + 7.4]] as const) p.lathe([[q + 0.12, y - 0.05], [q + 0.06, y + 0.05]], 0, 0, 0, 8, false, -PI / 8);
      p.ink(C.brass, M.iron).lathe([[0.3, 0], [0.12, 0.2], [0.34, 0.5], [0.08, 0.8], [0.03, 2]], 0, H + 8.8, 0, 7, true);
    });
  }

  /** From far away the balcony is a pale floor, a teal rail, eight posts and a row of dark doors. */
  function skyline() {
    p.ink(C.navy, M.glass, { phase: 31 }); for (let i = 0; i < 7; i++) { const x = -12.9 + i * 4.3; p.quad(x - 0.95, DECK, F + 0.05, x + 0.95, DECK, F + 0.05, x + 0.95, 8.3, F + 0.05, x - 0.95, 8.3, F + 0.05, [0, 0, 2, 0, 2, 3, 0, 3]); }
    p.ink(TRIM).box(-HW - 0.2, HW + 0.2, DECK - 0.4, DECK, F, P + 0.8, "b"); p.ink(TIMBER, M.slat).box(-HW, HW, DECK, DECK + 1.5, P + 0.4, P + 0.55, "bud");
    p.ink(TIMBER); for (const x of POSTS) p.box(x - 0.2, x + 0.2, 0.1, EAVE - 0.4, P - 0.2, P + 0.2, "udb"); p.box(-HW, HW, EAVE - 0.9, EAVE - 0.3, P - 0.1, P + 0.3, "bu");
    p.ink(DEEP).box(-6.9, 6.9, EAVE - 0.5, EAVE + 1.3, 0.1, 0.4, "b");
  }

  /** Carved posts, brackets like wings, a boarded ceiling. */
  function verandah() {
    const n = fine ? 5 : 2;
    for (const [y, top] of [[0.17, DECK - 0.5], [DECK + 0.02, EAVE - 0.6]] as const) for (const x of POSTS) {
      p.ink(TRIM, M.block).box(x - 0.34, x + 0.34, y, y + 0.36, P - 0.34, P + 0.34, "d");
      p.ink(TIMBER, M.paint, { glow: 0.3 }).lathe(fine ? [[0.24, 0.36], [0.28, 0.6], [0.17, 0.86], [0.24, 1.0], [0.16, 1.16], [0.14, top - y - 1.3], [0.26, top - y - 1.16], [0.26, top - y - 0.96], [0.17, top - y - 0.8], [0.17, top - y]] : [[0.22, 0.36], [0.16, 1.1], [0.15, top - y]], x, y, P, fine ? 8 : 4, true);
      for (const e of [-1, 1]) {
        if (abs(x + e) > 15.4) continue;
        const o: Pt[] = [[0.14, 0], [0.14, -1.5]]; for (let i = 0; i <= n; i++) { const a = (i / n) * (PI / 2); o.push([0.3 + 1.7 * (1 - cos(a)), -1.3 + 1.12 * sin(a)]); } o.push([2.0, 0]);
        p.ink(TIMBER, M.paint, { glow: 0.3 }); cut(p, o.map(([u, v]): Pt => [x + e * u, top + v]), P - 0.07, P + 0.07);
      }
    }
    // Beams, the balcony floor with its cream edge, and the soffits.
    p.ink(seen("#ffeec6"), M.plank, { hollow: 0.05, glow: 0.6 }); for (const y of [DECK - 0.3, EAVE - 0.1]) p.slab(-HW, HW, F, P + 0.7, y, true);
    p.ink(TIMBER).box(-HW, HW, DECK - 0.55, DECK - 0.3, P - 0.14, P + 0.14, "u").box(-HW, HW, EAVE - 0.6, EAVE - 0.1, P - 0.14, P + 0.14, "u");
    p.ink(TRIM).box(-HW - 0.2, HW + 0.2, DECK - 0.3, DECK, F, P + 0.8, "bdu").box(-HW - 0.3, HW + 0.3, DECK - 0.06, DECK + 0.08, P + 0.7, P + 0.92, "");
    p.ink(C.pale, M.plank).slab(-HW - 0.2, HW + 0.2, F, P + 0.8, DECK);
    if (fine) { p.ink(TIMBER, M.paint, { line: 1 }); for (let i = 0; i < 38; i++) { const x = -HW + 0.4 + i * 0.8; p.flat([[x - 0.36, DECK - 0.3], [x, DECK - 0.72], [x + 0.36, DECK - 0.3]], P + 0.82); } }
    board(p, out, "cricket", 0, EAVE + 0.38, 0.16, 13.6, TRIM, 0.16);
    board(p, out, "trophies", -8.5, 4.66, F + 0.17, 3, DEEP, 0.1); board(p, out, "crown", 8.55, 4.6, F + 0.02, 3.4, DEEP, 0.1);
    for (const x of [-4.6, 0, 4.6]) swan(p, x, EAVE + 1.35, 0.2, DEEP, d, 1);
  }

  /** The rail: every baluster is a cricket bat, and every sixth one is painted. */
  function balcony() {
    const y = DECK, z = P + 0.55, n = fine ? 62 : 30, x0 = -HW, w = 2 * HW;
    p.ink(TIMBER, M.paint, { glow: 0.3 }).box(x0, HW, y + 1.42, y + 1.58, z - 0.14, z + 0.14, "").box(x0, HW, y + 0.12, y + 0.24, z - 0.08, z + 0.08, "");
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * w) / n;
      if (!fine) { p.box(x - 0.15, x + 0.15, y + 0.24, y + 1.42, z - 0.04, z + 0.04, "udlr"); continue; }
      p.ink(i % 6 === 2 ? C.mustard : TIMBER, M.paint, { line: 1, glow: 0.3 });
      const o: Pt[] = [[x - 0.15, y + 0.24], [x + 0.15, y + 0.24], [x + 0.15, y + 0.95], [x + 0.05, y + 1.08], [x + 0.05, y + 1.42], [x - 0.05, y + 1.42], [x - 0.05, y + 1.08], [x - 0.15, y + 0.95]];
      p.flat(o, z + 0.04); p.at(0, 0, z - 0.04, PI, () => p.flat(o.map(([a, b]): Pt => [-a, b]), 0));
    }
    for (const x of POSTS) p.ink(TIMBER).box(x - 0.13, x + 0.13, y, y + 1.8, z - 0.13, z + 0.13, "d");
    // The left end is closed, the right end opens on the stairs.
    p.ink(TIMBER).box(-HW - 0.06, -HW + 0.06, y + 0.1, y + 1.5, F + 2.6, z, "d");
    // Team colours hung over the rail for the match.
    for (const [x, a, b] of [[-12.8, C.crimson, C.mustard], [-4.3, C.navy, C.white], [4.3, C.navy, C.white], [12.8, C.crimson, C.mustard]] as const) { p.ink(a, M.cloth); p.quad(x - 1, y + 0.1, z + 0.24, x + 1, y + 0.1, z + 0.24, x + 1, y + 1.6, z + 0.16, x - 1, y + 1.6, z + 0.16); p.ink(b, M.cloth).quad(x - 1, y + 0.62, z + 0.235, x + 1, y + 0.62, z + 0.235, x + 1, y + 1.02, z + 0.215, x - 1, y + 1.02, z + 0.215); }
    for (const [i, x] of [-12.4, -8.4, -4.4, 4.4, 8.4, 12.4].entries()) { caneChair(p, x - 0.9, y, -3.6, 0.25, [C.crimson, C.navy, C.olive][i % 3]!, fine); caneChair(p, x + 0.9, y, -3.6, -0.25, [C.crimson, C.navy, C.olive][i % 3]!, fine); teaTable(p, x, y, -4.3, C.white, false); }
    if (!fine) return;
    for (const [i, x] of [-13.3, -7.5, -5.3, 3.5, 7.5, 13.3].entries()) person(p, out, x, y + 0.02, -3.56, 0, 40 + i * 7, 1, i % 2 ? "elder" : "sadri");
    for (const [x, pose, seed, look] of [[-10.4, 2, 5, "kameez"], [-9.6, 2, 18, "dupatta"], [-1.2, 8, 77, "youth"], [0.2, 0, 23, "office"], [1.4, 4, 61, "elder"], [6.1, 3, 34, "youth"], [10.6, 8, 15, "child"], [11.5, 0, 9, "dupatta"]] as const) person(p, out, x, y + 0.02, z - 0.55, (r() - 0.5) * 0.5, seed, pose, look);
  }

  /** Up from the tea garden to the balcony. */
  function stairs() {
    const n = fine ? 17 : near ? 9 : 4, L = 8.4, x = (i: number) => L / 2 - (L * i) / n;
    p.ink(TRIM, M.block); for (let i = 0; i < n; i++) p.box(x(i + 1), x(i), 0, (DECK * (i + 1)) / n, -1.2, 1.2, "bdl");
    p.at(0, 0, -1.2, PI, () => p.ink(BRICK, M.brick).flat([[-L / 2, 0], [L / 2, 0], [L / 2, DECK]], 0));
    p.ink(BRICK, M.brick).flat([[-L / 2, 0], [L / 2, 0], [-L / 2, DECK]], 1.22);
    if (!near) return;
    for (const e of [-1.2, 1.26]) {
      p.ink(TIMBER); p.rod(L / 2, 1.5, e, -L / 2, DECK + 1.5, e, 0.1);
      const m = fine ? 16 : 6; for (let i = 0; i <= m; i++) { const u = L / 2 - (L * i) / m, y = (DECK * i) / m; p.box(u - (i % 8 ? 0.05 : 0.13), u + (i % 8 ? 0.05 : 0.13), y, y + 1.5, e - 0.05, e + 0.05, "ud"); }
    }
    if (fine) { person(p, out, 1.2, DECK * 0.36 + 0.1, 0, -PI / 2, 88, 0, "kameez"); }
  }

  /** The members' stand: white boards, canvas chairs, five rows. */
  function stand() {
    const W2 = 8.2, rows = 5, D = 1.75, Y = 0.66;
    for (let j = 0; j < rows; j++) {
      const y = 0.4 + j * Y, z = -j * D;
      p.ink(PAD, M.plank).box(-W2, W2, 0, y, z - D, z, j < rows - 1 ? "bd" : "d");
      if (near) p.ink(TIMBER).box(-W2 - 0.05, W2 + 0.05, y - 0.12, y + 0.03, z - 0.08, z + 0.07, "b");
      if (!near) { if (j % 2) p.ink(j > 2 ? C.crimson : C.navy, M.cloth).box(-W2 + 0.6, W2 - 0.6, y, y + 1.1, z - 1.2, z - 0.8, "d"); continue; }
      const n = 9; for (let i = 0; i < n; i++) {
        const x = -W2 + 1.1 + i * 1.75 + (i > 4 ? 0.3 : i < 4 ? -0.3 : 0); if (i === 4) continue;
        sling(p, x, y, z - 0.85, [C.crimson, C.mustard, C.navy, C.teal][(i + j * 2) % 4]!, fine);
        if (fine && r() < 0.42) person(p, out, x, y, z - 0.78, (r() - 0.5) * 0.3, Math.floor(r() * 900), 1, (["kameez", "elder", "youth", "dupatta", "sadri", "office"] as const)[Math.floor(r() * 6)]);
      }
      if (fine) p.ink(TIMBER).box(-0.75, 0.75, y - Y * 0.5, y - Y * 0.5 + 0.06, z, z + 0.5, "b");
    }
    const y = 0.4 + (rows - 1) * Y, z = -rows * D;
    // A white screen of boards at the back with the club's colours along the top, and a striped awning on poles.
    p.ink(PAD, M.plank).box(-W2, W2, 0, y + 1.6, z - 0.16, z, "d");
    if (near) { p.ink(TIMBER).box(-W2 - 0.1, W2 + 0.1, y + 1.6, y + 1.76, z - 0.24, z + 0.08, ""); for (const e of [-1, 1]) p.ink(TIMBER).rod(e * W2, 1.7, 0, e * W2, y + 1.6, z, 0.08).rod(e * W2, 0, -0.1, e * W2, 1.7, -0.1, 0.1); board(p, out, "members", 0, y + 2.4, z + 0.05, 5.4, DEEP, 0.14); }
        if (fine) { person(p, out, 0, 0.4 + Y * 2, -D * 2 - 0.6, 0.2, 71, 8, "youth"); }
  }

  /** The scoreboard: a black green house on brick legs. Somebody is up the ladder, because the hundred has just come up. */
  function scoreboard() {
    const W2 = 5, y0 = 3.3, y1 = 10.4;
    p.ink(BRICK, M.brick).box(-W2 + 0.3, W2 - 0.3, 0, y0, -2.6, -0.2, "du"); p.ink(SCORE, M.plank, { glow: 0.5 }).box(-W2, W2, y0, y1, -2.8, 0, "");
    pitchedCap();
    const plate = (x: number, y: number, n: string, k = 1) => {
      const w = 0.62 * k, h = 0.9 * k;
      p.ink(PAD, M.paint, { glow: 0.95 }).box(x - w - 0.06, x + w + 0.06, y - h - 0.06, y + h + 0.06, 0.04, 0.12, "b"); p.ink(C.ink, M.paint, { line: 1 }).face(x - w, x + w, y - h, y + h, 0.14);
      p.ink(PAD, M.paint, { line: 1, glow: 0.95 }); if (near && n) letters(p, n, x, y - h * 0.68, h * 1.36, 0.17, 0.16);
    };
    [..."287"].forEach((n, i) => plate(-1.55 + i * 1.55, 7.45, n, 1.08));
    [..."64"].forEach((n, i) => plate(-4.05 + i * 1.12, 7.6, n, 0.76)); [..."31"].forEach((n, i) => plate(2.95 + i * 1.12, 7.6, n, 0.76));
    plate(-3.5, 4.75, "6", 0.86); [..."43"].forEach((n, i) => plate(-0.62 + i * 1.24, 4.75, n, 0.86)); [..."12"].forEach((n, i) => plate(2.95 + i * 1.12, 4.75, n, 0.76));
    if (!near) return;
    p.ink(TIMBER); for (const [a, b, u, v] of [[-W2, W2, y0 - 0.08, y0 + 0.14], [-W2, W2, y1 - 0.2, y1], [-W2, W2, 6.02, 6.12]] as const) p.box(a - 0.06, b + 0.06, u, v, 0, 0.16, "b");
    for (const x of [-W2, W2]) p.box(x - 0.14, x + 0.14, y0, y1, 0, 0.18, "bud");
    if (fine) {
      p.ink(C.glow, M.paint, { line: 1, glow: 0.95 }); letters(p, "CROWN PARK V CITY XI", 0, 9.35, 0.5, 0.06, 0.17);
      p.ink(PAD, M.paint, { line: 1, glow: 0.95 }); letters(p, "TOTAL", 0, 8.72, 0.3, 0.06); letters(p, "BATSMAN", -3.5, 8.6, 0.26, 0.06); letters(p, "BATSMAN", 3.5, 8.6, 0.26, 0.06); letters(p, "WICKETS", -3.5, 3.52, 0.26, 0.06); letters(p, "OVERS", 0, 3.52, 0.26, 0.06); letters(p, "LAST MAN", 3.5, 3.52, 0.26, 0.06);
    }
    for (const x of [-3.3, 0, 3.3]) { p.ink(DEEP, M.iron).rod(x, y1 + 0.1, 0.1, x, y1 + 0.02, 1.1, 0.04).lathe([[0.36, -0.2], [0.28, -0.06], [0.08, 0.1]], x, y1, 1.1, fine ? 9 : 5, true); p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, x, y1 - 0.2, 1.1, 0.17, 0.15, 6); }
    doors(p, -2.4, 0.05, 1.5, 2.7, -0.2, DEEP, TRIM, d, false); framed(p, 2.2, 1.2, 2, 1.2, -0.2, { trim: TRIM, cols: 3, rows: 1, phase: 31 });
    // The ladder, the scorer on it, and the plate that comes next.
    p.ink(C.pale, M.plank); for (const e of [-0.34, 0.34]) p.rod(-2.1 + e, 0, 2.5, -2.1 + e, 7.2, 0.3, 0.06); for (let i = 1; i < (fine ? 13 : 6); i++) { const t = i / (fine ? 13 : 6); p.rod(-2.44, 7.2 * t, 2.5 - 2.2 * t, -1.76, 7.2 * t, 2.5 - 2.2 * t, 0.045); }
    if (!fine) return;
    person(p, out, -2.1, 3.75, 1.62, PI, 57, 7, "sadri");
    p.at(-2.95, 4.9, 1.25, 0.2, () => { p.ink(PAD).box(-0.42, 0.42, 0, 1.2, -0.03, 0.03, ""); p.ink(C.ink, M.paint, { line: 1 }).face(-0.36, 0.36, 0.06, 1.14, 0.05); p.ink(PAD, M.paint, { line: 1 }); letters(p, "7", 0, 0.28, 0.66, 0.07, 0.17); });
    // Spare numbers against the wall, and the boy who hands them up.
    for (let i = 0; i < 5; i++) p.at(0.3 + i * 0.16, 0, 0.1 + i * 0.13, 0.1 * i - 0.2, () => { p.ink(i % 2 ? PAD : C.ink).box(-0.55, 0.55, 0.02, 1.5, -0.04, 0.04, "d"); });
    p.at(0.96, 0, 0.7, 0.2, () => { p.ink(C.ink).face(-0.48, 0.48, 0.1, 1.42, 0.06); p.ink(PAD, M.paint, { line: 1 }); letters(p, "9", 0, 0.34, 0.84, 0.08, 0.17); });
    person(p, out, -1.1, 0.1, 2.7, PI + 0.6, 31, 8, "child");

    function pitchedCap() { p.ink(TIMBER).box(-W2, W2, y1, y1 + 0.6, -2.7, -0.1, "ud"); p.at(0, 0, -1.4, 0, () => pitched(p, W2, 1.4, y1 + 0.6, 1.5, 0.7, TILE, d, { stuff: M.roof, trim: TRIM, hip: 2.2 })); if (near) p.ink(C.brass, M.iron).lathe([[0.16, 0], [0.05, 0.3], [0.2, 0.6], [0.02, 1.4]], 0, y1 + 2.1, -1.4, 6, true); }
  }

  /** One lane of nets, 20 long, for those who are in next. */
  function nets() {
    const W2 = 2.4, a = -10, b = 9, H = 4.2;
    p.ink(LAWN, M.lawn); spread(p, -W2 - 0.5, W2 + 0.5, a - 0.6, b + 0.6, 0.1); p.ink(seen("#c99a68"), M.earth); spread(p, -1.4, 1.4, a + 1, b - 1, 0.125);
    p.ink(C.white, M.iron); const N = near ? 5 : 2;
    for (let i = 0; i <= N; i++) { const z = a + ((b - 4 - a) * i) / N; for (const e of [-1, 1]) p.rod(e * W2, 0, z, e * W2, H, z, 0.08); if (near) p.rod(-W2, H, z, W2, H, z, 0.05); }
    for (const e of [-1, 1]) p.rod(e * W2, H, a, e * W2, H, b - 4, 0.05);
    if (!near) return;
    // The mesh: thin cords with a little slack.
    p.ink(seen("#e9e2cc"), M.iron, { line: 0 }); const m = fine ? 15 : 7, v = fine ? 5 : 3, L = b - 4 - a, t = 0.02;
    for (const e of [-1, 1]) { for (let i = 0; i < m; i++) { const z = a + (L * (i + 0.5)) / m; p.rod(e * W2, 0, z - 0.2, e * W2, H, z + 0.2, t); } for (let j = 1; j < v; j++) p.rod(e * W2, (H * j) / v, a, e * W2, (H * j) / v, b - 4, t); }
    for (let i = 1; i < (fine ? 7 : 4); i++) { const x = -W2 + (2 * W2 * i) / (fine ? 7 : 4); p.rod(x, 0, a, x, H, a, t); if (fine) p.rod(x, H, a, x, H - 0.1, b - 4, t); } for (let j = 1; j < v; j++) p.rod(-W2, (H * j) / v, a, W2, (H * j) / v, a, t);
    stumps(p, 0, a + 1.8); if (!fine) return;
    p.ink(C.white, M.mark); p.slab(-1.3, 1.3, a + 3.3, a + 3.42, 0.15);
    person(p, out, -0.5, 0.12, a + 3, 0.5, 140, 7, "kameez"); pads(p, -0.42, 0.12, a + 3.24, 0.4); bat(p, 0.2, 0.12, a + 3.5, 0.5, 0.5);
    person(p, out, 0.5, 0.12, b - 2.4, PI, 212, 8, "kameez"); p.ink(C.red); ball(p, 0.1, 2.5, b - 6.4, 0.13, 0.13, 7);
    person(p, out, -3.6, 0, b - 1.6, 2.2, 95, 5, "elder"); for (let i = 0; i < 5; i++) { p.ink(C.red); ball(p, 1.9 + (i % 2) * 0.3, 0.22, b - 2 + i * 0.24, 0.13, 0.13, 6); }
  }

  /** Every lamp of the club. All of them run at all three distances. */
  function lamps() {
    for (const x of [-12, -6, 0, 6, 12]) p.shine(x, 0.17, -3, 8, 1.1, 0);
    for (const x of [-9, 0, 9]) p.shine(x, 0, 3, 11, 0.9, 1);
    p.shine(-27, 0, 1.5, 12, 0.9, 1); p.shine(30.6, 0, 1.6, 9, 1.1, 1); p.shine(41.6, 0, 0, 9, 0.8, 1); p.shine(0, 0, -18, 9, 0.7, 0);
    for (const [x, z] of [[-19.6, 3], [26, 4.8], [37.4, 3.4]] as const) postLamp(p, x, z, 0, 5.4, DEEP, d, 1);
    // Strings of warm bulbs along the balcony and out over the tea garden.
    const string = (a: V3, b: V3, sag: number, n: number) => near ? festoon(p, a, b, sag, n, d, [C.glow, C.amber], 0.12) : void p.ink(C.glow, M.lamp, { phase: 6 }).rod(...a, ...b, 0.06);
    for (const [i, x] of (near ? POSTS.slice(0, -1) : []).entries()) string([x, EAVE - 0.65, P + 0.9], [POSTS[i + 1]!, EAVE - 0.65, P + 0.9], 0.45, 7);
    for (const [i, x] of (fine ? POSTS.slice(0, -1) : []).entries()) if (i !== 3) string([x, DECK - 0.62, P + 0.95], [POSTS[i + 1]!, DECK - 0.62, P + 0.95], 0.4, 6);
    if (!near) string([-HW, EAVE - 0.65, P + 0.9], [HW, EAVE - 0.65, P + 0.9], 0, 1);
    string([HW, EAVE - 0.6, -1], [26, 5.9, 4.8], 1.3, 16); string([HW, DECK - 0.4, -1], [19.4, 4.4, 5.4], 0.5, 6); string([19.4, 4.4, 5.4], [26, 5.6, 4.8], 0.9, 10); string([-17.3, EAVE, -1.4], [-19.6, 5.7, 3], 0.4, 5); string([-19.6, 5.7, 3], [-35.4, 6, 0.6], 1.2, 16);
    p.ink(DEEP, M.iron).rod(19.4, 0, 5.4, 19.4, 4.5, 5.4, 0.07).rod(-35.4, 0, 0.6, -35.4, 6.1, 0.6, 0.07);
  }

  /** The colours of the two teams, tall enough to be seen from the avenue. */
  function colours() { flag(p, -23, 4.9, 0, 13, C.crimson, d, C.mustard); flag(p, 16.4, 5.2, 0, 13, C.navy, d, C.white); }

  /** What stands on the grass between the terrace and the rope. */
  function lawn() {
    // White pickets in front of the stand and the tea garden, open in the middle for the players.
    p.ink(PAD, M.paint, { line: 1 }); for (const [a, b] of [[-36, -6.6], [6.6, 35.6]] as const) {
      const n = Math.round((b - a) / (fine ? 0.62 : 1.1)), z = (x: number) => 5.6 + max(0, (abs(x) - 20) / 16) ** 2 * 1.6, L = 6;
      for (let i = 0; i < L; i++) { const u = a + ((b - a) * i) / L, v = a + ((b - a) * (i + 1)) / L; for (const y of [0.35, 0.8]) p.rod(u, y, z(u) - 0.05, v, y, z(v) - 0.05, fine ? 0.05 : 0.1); }
      for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n, q = z(x), w = fine ? 0.11 : 0.2; p.quad(x - w, 0.05, q, x + w, 0.05, q, x + w, 1.02, q, x - w, 1.02, q).quad(x - w, 1.02, q, x + w, 1.02, q, x, 1.24, q, x, 1.24, q); if (fine) p.quad(x + w, 0.05, q - 0.03, x - w, 0.05, q - 0.03, x - w, 1.02, q - 0.03, x + w, 1.02, q - 0.03); }
    }
    // Tea under umbrellas.
    for (const [i, [x, z, a]] of ([[17.4, 3.1, C.crimson], [22.6, 2.6, C.teal], [25, -8.6, C.mustard]] as const).entries()) {
      parasol(p, x, z, 0, 2.5, 3.5, a, C.cream, d); teaTable(p, x, 0.02, z, C.white, fine);
      for (let k = 0; k < 3; k++) { const t = i + 0.6 + k * 2.1, X = x + sin(t) * 1.5, Z = z + cos(t) * 1.5; caneChair(p, X, 0.02, Z, t + PI, [C.navy, C.olive, C.crimson][(i + k) % 3]!, fine); if (fine && (i + k) % 4 !== 3) person(p, out, X, 0.04, Z, t + PI, 300 + i * 31 + k * 7, 1, (["dupatta", "elder", "kameez", "sadri", "braid"] as const)[(i * 2 + k) % 5]); }
    }
    // The row of cane chairs that belongs to the oldest members.
    for (const [i, x] of [-13.2, -11.5, -9.8, -8.1, -6.4].entries()) { caneChair(p, x, 0.13, 0.5, (i - 2) * -0.05, [C.crimson, C.navy, C.olive, C.mustard, C.crimson][i]!, fine); if (fine && i !== 3) person(p, out, x, 0.15, 0.54, (i % 2 ? 0.5 : -0.35), 510 + i * 13, 1, i === 2 ? "sadri" : "elder"); }
    // The heavy roller, older than the pitch.
    p.at(-14.6, 0, 3.9, 0.35, () => {
      p.at(0, 0.92, 0, PI / 2, () => { const n = fine ? 16 : 8, o = Array.from({ length: n }, (_, i): Pt => [cos((i / n) * 2 * PI) * 0.9, sin((i / n) * 2 * PI) * 0.9]); p.ink(C.slate, M.iron).plate(o, -1.3, 1.3, true); p.ink(C.crimson).plate(o.map(([a, b]): Pt => [a * 0.4, b * 0.4]), -1.34, 1.34, true); });
      p.ink(DEEP, M.iron); for (const e of [-1.45, 1.45]) p.rod(e, 0.92, 0, e, 1.1, 2, 0.07); p.rod(-1.45, 1.1, 2, 1.45, 1.1, 2, 0.07).rod(0, 1.1, 2, 0, 1.5, 3.2, 0.07).rod(-0.7, 1.5, 3.2, 0.7, 1.5, 3.2, 0.06);
    });
    // Geraniums in tubs beside the way in.
    for (const x of [-3.2, 3.2]) { p.ink(C.clay).lathe([[0.4, 0], [0.56, 0.7], [0.62, 0.72], [0.5, 0.7]], x, 0.13, 0.9, fine ? 9 : 6, true); p.ink(C.dark, M.leaf); ball(p, x, 1.25, 0.9, 0.72, 0.56, fine ? 9 : 6); if (fine) for (let i = 0; i < 8; i++) p.ink(i % 3 ? C.red : C.rose, M.paint, { line: 1 }).lathe([[0.02, -0.1], [0.16, 0.04], [0.02, 0.12]], x + 0.6 * cos(i * 2.4), 1.25 + 0.4 * sin(i * 1.7), 0.9 + 0.6 * sin(i * 2.4), 5, false); }
  }

  /** The people of the club and what they leave lying about. */
  function club() {
    for (const [x, z, lean, yaw] of [[-2.05, -5.72, 0.16, 0], [-2.35, -5.72, 0.14, 0], [2.1, -5.72, 0.15, 0], [2.42, -5.72, 0.2, 0.1], [2.72, -5.72, 0.14, 0]] as const) bat(p, x, 0.17, z + 0.26, lean, yaw);
    pads(p, 3.7, 0.17, -5.6); pads(p, -3.6, 0.17, -5.6, 0.1); pads(p, 3.05, 0.13, 0.1, 0.4); bat(p, 3.0, 0.13, 0.55, 0.3, 0.3);
    // A long kit bag with its handles, and a helmetless cap on top.
    p.at(-5, 0.17, -4.9, 0.12, () => { p.ink(C.navy, M.cloth).box(-1.1, 1.1, 0, 0.55, -0.32, 0.32, "d"); p.ink(C.mustard, M.cloth, { line: 1 }).box(-0.6, -0.46, 0, 0.58, -0.35, 0.35, "d").box(0.46, 0.6, 0, 0.58, -0.35, 0.35, "d"); });
    // Tea: two behind the counter, a queue that talks.
    person(p, out, 8.6, 0.22, F - 1.2, 0.1, 401, 7, "sadri"); person(p, out, 11.6, 0.22, F - 1.3, -0.2, 402, 7, "dupatta");
    for (const [x, z, yaw, seed, pose, look] of [[9.2, -4.4, PI + 0.1, 411, 0, "kameez"], [10.9, -4.2, PI - 0.3, 412, 2, "dupatta"], [12.6, -3.8, PI + 0.6, 413, 4, "youth"], [-9.6, -4.3, PI, 421, 5, "elder"], [-11.2, -4.1, PI - 0.4, 422, 8, "child"], [1, 0.4, 0.2, 431, 7, "youth"], [-0.9, 1.1, 0.9, 432, 2, "youth"], [-5.4, 3.1, 0.4, 441, 5, "office"], [6.2, 3.4, -0.3, 451, 2, "kameez"], [7.4, 3.6, -1.7, 452, 2, "sadri"], [12.6, 4.3, 0.1, 461, 8, "child"], [13.6, 4.2, 0, 462, 0, "dupatta"], [29.2, 4.4, -0.5, 471, 4, "kameez"]] as const) person(p, out, x, z > -2 && z < 1.6 ? 0.14 : z < -2 ? 0.18 : 0.02, z, yaw, seed, pose, look);
    pads(p, 1.1, 0.14, 0.64, 0.2);
    // The spaniel nobody owns lies in the way.
    p.at(-3.6, 0.13, 2.6, 0.7, () => { p.ink(seen("#b9763f"), M.cloth).box(-0.55, 0.45, 0, 0.36, -0.2, 0.2, "d").box(0.4, 0.78, 0.1, 0.5, -0.17, 0.17, "").ink(C.bark, M.cloth).box(0.46, 0.62, 0.08, 0.46, -0.24, 0.24, "").rod(-0.55, 0.2, 0, -0.95, 0.12, 0.2, 0.05); });
  }
};
