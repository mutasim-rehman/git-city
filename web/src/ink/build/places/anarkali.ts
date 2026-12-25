import { jharoka } from "../facade";
import { chhatri } from "../house";
import { C, CLOTH, M, PI, abs, archWindow, board, circle, cos, flag, floor, hole, hood, lantern, max, min, person, poster, rail, reveal, rnd, round, seen, sin, stall, wall, type Draw, type Pt, type V3 } from "./kit";

/**
 * The gate of Anarkali: brick the colour of pomegranate, blue tile from Multan and an arch
 * tall enough to hold a hill. Whoever drives in from the west sees the palace under its
 * crown and the bazaar at its feet. So nothing hangs above the middle of the road.
 */
const BRICK = seen("#b9563f"), DARK = seen("#8f3f33"), PALE = seen("#f1ddb4"), SAND = seen("#f7bd6c"), TILE = seen("#2a6696"), DEEP = seen("#213f70"), SEA = seen("#3a97a0"), GOLD = seen("#e6ab3e"), MARIGOLD = seen("#ee8f2c"), MAGENTA = seen("#b8336f"), BAMBOO = seen("#c08a4c");
/** The gate stands across the western street. W and D are half its width and half its depth, H is the wall under the merlons. */
const AT = -46, W = 17.4, D = 4, H = 29, TOWER = 21.4, R = 5.2;
const STRONG = [C.crimson, GOLD, C.teal, MAGENTA, C.indigo, C.orange, seen("#3f8a5a"), C.plum];
/** The same cloth with the sun behind it, seen from below. */
const LIT = ["#a8303a", "#c98a2a", "#25797a", "#a53069", "#345494", "#c5652c", "#397a50", "#6a3d6c"].map(seen);

export const anarkali: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  p.at(AT, 0, 0, -PI / 2, gateway);
  streets();
  market();
  if (fine) crowd();

  /* ---- small things used all over ---- */
  /** Lamps on a wire. */
  function lamps(a: V3, b: V3, sag: number, n: number) {
    if (!near) return;
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], m = fine ? max(3, round(n / 2)) : 3, k = fine ? n : max(2, n >> 2), s = fine ? 1 : 1.3;
    p.ink(C.bark, M.iron, { line: 0 });
    for (let i = 0; i < m; i++) { const [x, y, z] = at(i / m), [u, v, w] = at((i + 1) / m); p.quad(x, y - 0.03, z, u, v - 0.03, w, u, v + 0.03, w, x, y + 0.03, z).quad(u, v - 0.03, w, x, y - 0.03, z, x, y + 0.03, z, u, v + 0.03, w); }
    p.ink(C.glow, M.lamp, { phase: 9, line: 1 });
    for (let i = 0; i < k; i++) { const [x, y, z] = at((i + 0.5) / k); p.lathe([[0.02, -0.42 * s], [0.18 * s, -0.24 * s], [0.05, 0]], x, y, z, fine ? 5 : 3, true); }
  }
  /** A paper lantern on a cord. */
  function paper(x: number, y: number, z: number, s: number, paint: string, drop: number) {
    if (fine) p.ink(C.bark, M.iron, { line: 0 }).rod(x, y + s * 0.5, z, x, y + s * 0.5 + drop, z, 0.03);
    p.ink(paint, M.lamp, { phase: 8, line: 1 }).lathe([[s * 0.16, -s * 0.5], [s * 0.42, -s * 0.18], [s * 0.42, s * 0.18], [s * 0.14, s * 0.5]], x, y, z, fine ? 7 : 4, true);
    if (fine) p.ink(C.bark, M.iron, { line: 1 }).lathe([[s * 0.18, s * 0.44], [s * 0.05, s * 0.62]], x, y, z, 5, true).lathe([[s * 0.04, -s * 0.76], [s * 0.18, -s * 0.46]], x, y, z, 4, true);
  }
  /** A pointed window. 0 is glass alone, 1 has a frame, 2 has a deep frame and a sill. */
  function light(x: number, y: number, w: number, spring: number, rise: number, z: number, phase: number, q: 0 | 1 | 2) {
    const h = hole("point", x, w, y, y + spring, rise, q > 1 ? 4 : 2), n = h.head.length, tall = spring + rise;
    p.ink(C.teal, M.glass, { phase });
    for (let i = 0; i < n - 1; i++) { const [a, b] = h.head[i]!, [c, e] = h.head[i + 1]!, u = (a - x) / w + 0.5, v = (c - x) / w + 0.5; p.quad(a, y, z + 0.03, c, y, z + 0.03, c, e, z + 0.03, a, b, z + 0.03, [u * 2, 0, v * 2, 0, v * 2, ((e - y) / tall) * 4, u * 2, ((b - y) / tall) * 4]); }
    if (q) hood(p.ink(PALE, M.block, { glow: 0.2 }), h, 0.26, z, z + 0.14, spring, q > 1);
    if (q > 1) p.ink(PALE, M.paint, { glow: 0.2 }).box(x - w / 2 - 0.3, x + w / 2 + 0.3, y - 0.2, y, z, z + 0.34, "bd");
  }
  /** A flower of tile seen from the front. */
  function bloom(x: number, y: number, r: number, z: number, k: number) {
    const [a, b, c] = [[PALE, C.crimson, GOLD], [GOLD, PALE, C.crimson], [SEA, PALE, GOLD]][k]!, star = (q: number, n: number, dent: number): Pt[] => Array.from({ length: n * 2 }, (_, i) => { const t = (i / (n * 2)) * 2 * PI, s = q * (i % 2 ? dent : 1); return [x + cos(t) * s, y + sin(t) * s]; });
    p.ink(a!, M.paint, { line: 1, glow: 0.45 }).flat(fine || r > 1.5 ? star(r, 8, 0.72) : circle(x, y, r, 6), z);
    if (!fine && r < 1.5) return;
    if (r > 0.9) p.ink(b!, M.paint, { line: 1, glow: 0.45 }).flat(star(r * 0.62, 8, 0.66), z + 0.02);
    p.ink(r > 0.9 ? c! : b!, M.paint, { line: 1, glow: 0.45 }).flat(circle(x, y, r * (r > 0.9 ? 0.24 : 0.36), 6), z + 0.04);
  }
  function gem(x: number, y: number, w: number, h: number, z: number, paint: string) { p.ink(paint, M.paint, { line: 1, glow: 0.38 }).flat([[x - w, y], [x, y - h], [x + w, y], [x, y + h]], z); }

  /* ---- the gate; its front looks west, so x runs along the wall ---- */
  function gateway() {
    const great = hole("point", 0, 22.2, 0, 10.2, 12, fine ? 11 : near ? 6 : 4), pass = [-1, 1].map((e) => hole("point", e * 14.6, 3.9, 0, 4.6, 2.3, fine ? 5 : 2));
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      p.ink(BRICK, M.brick, { glow: 0.3 }); wall(p, -W, W, 0, H, [pass[0]!, great, pass[1]!], D);
      if (near) dress(great, pass); else { p.ink(DARK, M.paint, { hollow: 0.5 }).face(-16.4, 16.4, 26.8, 28.4, D + 0.1); for (const e of [-1, 1]) bloom(e * 9.3, 20.9, 1.95, D + 0.3, 0); p.ink(DEEP).face(-13.4, 13.4, 23.6, 26, D + 0.2); p.ink(TILE, M.paint, { glow: 0.3 }); wall(p, -12.2, 12.2, 10.2, 23.6, [great], D + 0.1); }
      p.ink(PALE, M.jali, { phase: 90 }).face(-W, W, H + 0.4, H + 1.7, D - 0.05);
    });
    p.ink(C.roofing, M.roof).slab(-W, W, -D, D, H);
    if (near) for (const e of [-1, 1]) flag(p, e * 15.6, 0, H, 9.5, e > 0 ? C.green : C.crimson, d, C.white);
    // Inside: walls of brick, a vault of blue tile on ribs of sandstone.
    p.ink(DARK, M.brick, { glow: 0.42 }); for (const e of [-1, 1]) p.at(e * 11.1, 0, 0, (-e * PI) / 2, () => p.face(-D, D, 0, 10.2, 0));
    p.ink(DEEP, M.paint, { glow: 0.5 }).sleeve(great.head, -D, D);
    p.ink(BRICK, M.brick, { hollow: 0.1, glow: 0.6 }); for (const g of pass) reveal(p, g, -D, D, false);
    for (const e of [-1, 1]) tower(e);
    for (const e of [-1, 1]) { p.shine(e * 7.5, 0, 0, 12, 1.1, 0); p.shine(e * 14.6, 0, 0, 7, 1, 1); for (const z of [-1, 1]) p.shine(e * 18, 0, z * 8.4, 9, 1, 0); }
    if (near) inside(great);
  }
  /** Everything laid on one face of the gate. */
  function dress(great: ReturnType<typeof hole>, pass: ReturnType<typeof hole>[]) {
    const z = D;
    // Spandrels of blue tile, with flowers growing up either side of the arch.
    p.ink(TILE, M.paint, { glow: 0.4 }); wall(p, -12.2, 12.2, 10.2, 23.6, [great], z + 0.08);
    hood(p.ink(DEEP, M.paint, { glow: 0.3 }), great, 1.3, z, z + 0.16, 0, false); hood(p.ink(PALE, M.ring, { glow: 0.3 }), great, 0.6, z, z + 0.34, 8.6, fine);
    for (const e of [-1, 1]) {
      vine([[e * 11.6, 11.4], [e * 11.2, 13.6], [e * 11.7, 15.6], [e * 10.4, 17.4], [e * 10.9, 19.4], [e * 9.2, 20.9], [e * 7, 21.4], [e * 5, 22.8]], 0.22, z + 0.12);
      bloom(e * 9.3, 20.9, 1.95, z + 0.13, 0); bloom(e * 11.1, 16.4, 0.95, z + 0.13, 1); bloom(e * 11.4, 12.9, 0.7, z + 0.13, 2); bloom(e * 5.4, 22.7, 0.8, z + 0.13, 1);
      if (fine) for (const [x, y, t] of [[10.4, 18.3, 0.5], [11.7, 14.6, -0.6], [7.2, 22.3, 1.2], [11.0, 22.6, 0.9], [11.9, 18.9, -0.4], [3.5, 23.1, 1.4]] as const) leaf(e * x, y, 0.62, e * t, z + 0.14);
      // The upright of the frame: diamonds of tile between two lines of stone.
      p.ink(DEEP, M.paint, { glow: 0.35 }).face(e * 12.8 - 0.6, e * 12.8 + 0.6, 8.6, 23.6, z + 0.14);
      p.ink(PALE, M.block, { glow: 0.3 }); for (const x of [12.1, 13.5]) p.box(e * x - 0.12, e * x + 0.12, 8.4, 26.2, z, z + 0.32, "bud");
      for (let i = 0; i < 9; i++) { const y = 9.6 + i * 1.62; gem(e * 12.8, y, 0.46, 0.7, z + 0.17, i % 2 ? GOLD : SEA); if (fine) gem(e * 12.8, y, 0.17, 0.26, z + 0.19, PALE); }
      p.ink(PALE, M.block, { glow: 0.3 }).box(e * 12.8 - 0.8, e * 12.8 + 0.8, 8.2, 8.6, z, z + 0.42, "b");
      // Windows over the footway, the lower ones cut like lace.
      const k = e > 0 ? 70 : 0;
      if (fine) archWindow(p, "cusp", e * 15.1, 9.6, 1.8, 2.6, 1.2, z, C.teal, PALE, M.block, d, 31 + k); else light(e * 15.1, 9.6, 1.8, 2.6, 1.2, z, 31 + k, 1);
      light(e * 15.1, 17.4, 1.8, 2.6, 1.3, z, 66 + k, fine ? 2 : 1);
      for (const y of [14.2, 22.2]) { p.ink(TILE, M.paint, { glow: 0.3 }).face(e * 15.1 - 1.2, e * 15.1 + 1.2, y, y + 0.9, z + 0.06); if (fine) for (const u of [-0.7, 0, 0.7]) gem(e * 15.1 + u, y + 0.45, 0.26, 0.32, z + 0.08, u ? SEA : GOLD); }
      // Plinth of stone at the foot of each pier.
      p.ink(PALE, M.block, { glow: 0.3 }).box(e > 0 ? 11.1 : -12.65, e > 0 ? 12.65 : -11.1, 0, 1.5, z, z + 0.26, "bd"); hood(p.ink(PALE, M.ring, { glow: 0.35 }), pass[e > 0 ? 1 : 0]!, 0.42, z, z + 0.22, 4.4, fine);
    }
    // The name, on a band of dark tile across the head of the frame.
    p.ink(DEEP, M.paint, { glow: 0.3 }).face(-13.4, 13.4, 23.6, 26, z + 0.14); p.ink(PALE, M.block, { glow: 0.3 }); for (const y of [23.5, 26]) p.box(-13.9, 13.9, y - 0.14, y + 0.16, z, z + 0.4, "b");
    board(p, out, "anarkali", 0, 24.8, z + 0.14, 15.2, GOLD, 0.16); for (const e of [-1, 1]) for (const x of [9.2, 11.6]) bloom(e * x, 24.8, 0.86, z + 0.18, x > 10 ? 2 : 1);
    // A gallery of small arches under the eave, each with its own lamp.
    const n = fine ? 13 : 9, b = (2 * W - 1) / n;
    for (let i = 0; i < n; i++) light(-W + 0.5 + (i + 0.5) * b, 26.7, b * 0.6, 1.0, 0.7, z, i % 3 === 1 ? 12 : [31, 66, 101, 136][i % 4]!, fine ? 1 : 0);
    p.ink(PALE, M.block, { glow: 0.2 }).box(-W - 0.2, W + 0.2, 28.7, 29.1, z - 0.2, z + 0.6, "b"); p.ink(BRICK, M.brick, { glow: 0.2 }).box(-W, W, 29.1, 29.9, z - 0.7, z + 0.1, "d");
    if (fine) { p.ink(PALE, M.paint, { line: 1 }); for (let i = 0; i < 18; i++) { const x = -W + 0.9 + (i * (2 * W - 1.8)) / 17; p.box(x - 0.2, x + 0.2, 28.24, 28.7, z, z + 0.46, "bu"); } }
    // Merlons cut like leaves.
    const m = fine ? 19 : 11, g = (2 * W) / m;
    for (let i = 0; i < m; i++) { const x = -W + (i + 0.5) * g, o: Pt[] = [[x - g * 0.42, 29.9], [x + g * 0.42, 29.9], [x + g * 0.42, 30.6], [x + g * 0.2, 31.1], [x, 31.9], [x - g * 0.2, 31.1], [x - g * 0.42, 30.6]]; p.ink(PALE, M.paint, { glow: 0.2 }).flat(o, z + 0.02); if (fine) p.ink(TILE, M.paint, { line: 1 }).flat([[x - g * 0.16, 30.3], [x, 30.05], [x + g * 0.16, 30.3], [x, 30.9]], z + 0.05); }
    // Bulbs along the curve, as on a wedding house.
    if (fine) { p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); for (const [x, y] of hole("point", 0, 21.3, 0, 10.2, 11.6, 11).head) p.flat([[x - 0.2, y], [x, y - 0.26], [x + 0.2, y], [x, y + 0.22]], z + 0.2); }
  }
  function leaf(x: number, y: number, r: number, turn: number, z: number) {
    const c = cos(turn), s = sin(turn), o: Pt[] = [[0, -r], [r * 0.42, -r * 0.2], [r * 0.3, r * 0.4], [0, r], [-r * 0.3, r * 0.4], [-r * 0.42, -r * 0.2]];
    p.ink(SEA, M.paint, { line: 1, glow: 0.4 }).flat(o.map(([u, v]): Pt => [x + u * c - v * s, y + u * s + v * c]), z);
  }
  /** A stem laid in tile. */
  function vine(line: Pt[], w: number, z: number) {
    const a: Pt[] = [], b: Pt[] = [];
    line.forEach(([x, y], i) => { const [u, v] = line[max(0, i - 1)]!, [s, t] = line[min(line.length - 1, i + 1)]!, l = Math.hypot(s - u, t - v) || 1, nx = ((t - v) / l) * w * 0.5, ny = (-(s - u) / l) * w * 0.5; a.push([x + nx, y + ny]); b.push([x - nx, y - ny]); });
    p.ink(PALE, M.paint, { line: 1, glow: 0.4 });
    for (let i = 0; i < line.length - 1; i++) p.flat([a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], z);
  }
  /** Under the vault: ribs, stars of tile, a dado, and lamps at the sides. */
  function inside(great: ReturnType<typeof hole>) {
    const small = hole("point", 0, 21.2, 0, 10.2, 11.5, fine ? 11 : 6).head, ribs = fine ? [-2.7, 0, 2.7] : [-2.7, 2.7];
    p.ink(SAND, M.block, { glow: 0.42 });
    for (const z of ribs) {
      p.sleeve(small, z - 0.32, z + 0.32);
      for (const yaw of [0, PI]) p.at(0, 0, z, yaw, () => p.ribbon(small, great.head, 0.32));
      for (const e of [-1, 1]) p.lathe([[0.04, 8.9], [0.4, 9.6], [0.62, 10.1], [0.62, 10.4]], e * 10.95, 0, z, fine ? 6 : 4, true);
    }
    // Lozenges run up the curve of each bay.
    const head = great.head, run = [0]; for (let i = 1; i < head.length; i++) run.push(run[i - 1]! + Math.hypot(head[i]![0] - head[i - 1]![0], head[i]![1] - head[i - 1]![1]));
    const all = run[run.length - 1]!, on = (s: number, lift: number): Pt => { const q = min(all - 1e-4, max(0, s)); let i = 0; while (run[i + 1]! < q) i++; const l = run[i + 1]! - run[i]!, t = (q - run[i]!) / l, [a, b] = head[i]!, [c, e] = head[i + 1]!; return [a + (c - a) * t + ((e - b) / l) * lift, b + (e - b) * t - ((c - a) / l) * lift]; };
    const lozenge = (s: number, z: number, u: number, v: number, lift: number) => { const [a, b] = on(s - u, lift), [c, e] = on(s, lift), [f, g] = on(s + u, lift); p.quad(a, b, z, c, e, z - v, f, g, z, c, e, z + v); };
    if (fine) for (const z of [-1.35, 1.35]) for (let i = 0; i < 13; i++) { const s = (all * (i + 0.5)) / 13; p.ink(i % 2 ? PALE : GOLD, M.paint, { line: 1, glow: 0.5 }); lozenge(s, z, 1.0, 0.72, 0.03); p.ink(i % 2 ? C.crimson : TILE, M.paint, { line: 1, glow: 0.5 }); lozenge(s, z, 0.52, 0.38, 0.12); }
    for (const e of [-1, 1]) p.at(e * 11.1, 0, 0, (-e * PI) / 2, () => {
      p.ink(PALE, M.block, { glow: 0.35 }).box(-D, D, 0, 1.5, 0, 0.24, "bdlr").box(-D, D, 6.7, 7, 0, 0.26, "blr"); p.ink(TILE, M.paint, { glow: 0.45 }).face(-D, D, 1.5, 6.7, 0.05);
      if (fine) for (const u of [-2.6, 0, 2.6]) { p.ink(GOLD, M.paint, { line: 1, glow: 0.45 }).face(u - 1.05, u + 1.05, 2, 6.3, 0.07); p.ink(DEEP, M.paint, { line: 1, glow: 0.45 }).face(u - 0.92, u + 0.92, 2.13, 6.17, 0.09); p.ink(SEA, M.paint, { line: 1, glow: 0.45 }).flat([[u, 2.4], [u + 0.26, 2.9], [u + 0.5, 3.8], [u + 0.36, 4.8], [u, 5.9], [u - 0.36, 4.8], [u - 0.5, 3.8], [u - 0.26, 2.9]], 0.11); bloom(u, 3.4, 0.3, 0.12, 0); }
      for (const u of [-1.35, 1.35]) { p.ink(C.bark, M.iron).box(u - 0.05, u + 0.05, 8.2, 8.3, 0, 0.8, "b"); paper(u, 7.6, 0.72, 0.8, C.glow, 0.24); }
    });
    for (const e of [-1, 1]) lantern(p, e * 8.4, 12.2, 0, 2.3, C.glow, 4);
    if (fine) for (const e of [-1, 1]) for (const z of [-D - 0.3, D + 0.3]) garland([e * 12.8, 5.2, z], [e * 16.4, 5.2, z], 0.9, 6);
  }
  /** A string of marigolds. */
  function garland(a: V3, b: V3, sag: number, n: number) {
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) p.ink([MARIGOLD, C.white, C.crimson][i % 3]!, M.goods, { phase: i, line: 1, glow: 0.3 }).rod(...at(i / n), ...at((i + 1) / n), 0.16);
  }

  /** One of the two eight-sided towers. */
  function tower(e: number) {
    const T = 25.4, side = PI / 8, x = e * TOWER, face = (i: number, make: () => void) => p.at(x, 0, 0, (i * PI) / 4, () => p.at(0, 0, R * cos(side), 0, make));
    p.ink(BRICK, M.brick, { glow: 0.28 }).lathe([[R, 0], [R, T]], x, 0, 0, 8, false, side);
    p.ink(TILE, M.paint, { glow: 0.36 }).lathe([[R + 0.05, 15.4], [R + 0.05, 17.4]], x, 0, 0, 8, false, side);
    p.ink(PALE, M.block, { glow: 0.3 }).lathe([[R + 0.36, 0], [R + 0.36, 1.5], [R, 1.8]], x, 0, 0, 8, false, side);
    if (near) for (const y of [8.4, 15.2, 17.4, 23.6]) p.lathe(fine ? [[R + 0.3, y], [R + 0.3, y + 0.24], [R, y + 0.32]] : [[R + 0.2, y], [R + 0.2, y + 0.26]], x, 0, 0, 8, false, side);
    // The balcony under the dome rides on a flare of brick.
    p.ink(BRICK, M.brick, { glow: 0.3 }).lathe([[R, T - 1.4], [R + 1.1, T - 0.2]], x, 0, 0, 8, false, side); p.ink(PALE, M.block, { glow: 0.2 }).lathe([[R + 1.1, T - 0.2], [R + 1.1, T + 0.3], [0.1, T + 0.3]], x, 0, 0, 8, false, side);
    if (d === 1) lookout(x, T + 0.3); else chhatri(p, x, T + 0.3, 0, 3.5, { wall: PALE, trim: PALE }, TILE, d, 8);
    if (!near) return;
    if (!fine) p.ink(PALE, M.jali, { phase: 90 }).lathe([[R + 0.95, T + 0.3], [R + 0.95, T + 1.5]], x, 0, 0, 8, false, side);
    for (let i = 0; i < 8; i++) {
      const a = side + (i * PI) / 4, b = a + PI / 4, r = R + 0.9; if (fine) rail(p, x + sin(a) * r, cos(a) * r, x + sin(b) * r, cos(b) * r, T + 0.3, 1.1, PALE, d, "jali");
      // Faces 0 and 4 look at the traffic; the one against the wall stays bare.
      if (i === (e > 0 ? 6 : 2)) continue;
      face(i, () => {
        const main = i % 4 === 0, lit = 31 + 35 * ((i * 2 + (e > 0 ? 3 : 0)) % 7);
        if (main) { jharoka(p, 0, 9.4, 2.7, 5, 1.25, C.teal, PALE, i + (e > 0 ? 3 : 1), fine); light(0, 18.7, 1.7, 2.3, 1.2, 0, 101 + i * 3, fine ? 2 : 1); booth(e, i); if (fine) for (const u of [-1, 1]) p.ink(PALE, M.block, { glow: 0.3 }).lathe([[0.04, 8.1], [0.34, 9.3]], u, 0, 0.5, 5, true); }
        else { light(0, 10.4, 1.3, 2.2, 1, 0, lit, fine ? 1 : 0); light(0, 18.9, 1.3, 2.2, 1, 0, 12 + i, fine ? 1 : 0); }
        if (fine) { bloom(0, 16.4, 0.72, 0.1, i % 3); for (const u of [-1.35, 1.35]) gem(u, 16.4, 0.36, 0.6, 0.09, GOLD); }
      });
    }
  }
  /** The domed lookout on a tower, as it looks from down the street. */
  function lookout(x: number, y: number) {
    const r = 3.5, h = r * 1.75, side = PI / 8;
    p.ink(DARK, M.paint, { hollow: 0.6 }).lathe([[r * 0.6, 0], [r * 0.6, h]], x, y, 0, 4, false);
    p.ink(PALE, M.paint, { glow: 0.2 }); for (let i = 0; i < 8; i++) { const a = side + (i * PI) / 4; p.lathe([[0.36, 0], [0.36, h]], x + sin(a) * r * 0.94, y, cos(a) * r * 0.94, 3, false, a); }
    p.lathe([[r * 1.5, h - 0.4], [r * 0.95, h + r * 0.3]], x, y, 0, 8, false, side);
    p.ink(TILE).lathe([[r * 0.92, h + r * 0.28], [r * 1.02, h + r * 0.72], [r * 0.74, h + r * 1.2], [r * 0.1, h + r * 1.58], [0.03, h + r * 2.2]], x, y, 0, 8, true, side);
  }
  /** A shop no wider than a cupboard, cut into the foot of the tower. */
  function booth(e: number, i: number) {
    const g = hole("point", 0, 2.5, 1.0, 3.5, 1.7, fine ? 5 : 2), k = i + (e > 0 ? 9 : 4);
    p.ink(seen("#e2a14c"), M.room, { phase: (k * 7) % 60, hollow: 0.05 }).flat([[-1.25, 1.0], [1.25, 1.0], ...[...g.head].reverse()], 0.04);
    hood(p.ink(PALE, M.ring, { glow: 0.4 }), g, 0.36, 0, 0.24, 2.5, fine); p.ink(C.teal, M.plank).box(-1.7, 1.7, 0, 1.06, 0, 0.9, "bd"); p.ink(PALE).box(-1.8, 1.8, 1.06, 1.2, 0, 1, "bd");
    poster(p, out, [40, 24, 13, 30][(i / 4) * 2 + (e > 0 ? 1 : 0)]!, 0, 6.3, 0.05, 3.1, 0.58, C.bark); p.shine(0, 0, 2, 7, 1, e > 0 ? 1 : 0);
    if (!fine) return;
    for (let j = 0; j < 4; j++) p.ink([C.orange, GOLD, C.crimson, C.leaf][(j + i) % 4]!, M.earth, { line: 1 }).lathe([[0.32, 0], [0.02, 0.5]], -1.2 + j * 0.8, 1.2, 0.5, 6, true);
    person(p, out, 0.3, 0.9, 0.3, 0, k * 41, 1, k % 2 ? "elder" : "sadri");
  }

  /* ---- cloth over the streets ---- */
  /** A length of cloth from a to b, sagging in the middle. The sun comes through it. */
  function strip(a: V3, b: V3, wide: number, sag: number, k: number, striped: boolean) {
    const across = a[2] === b[2], n = fine ? 8 : near ? 4 : 2, long = round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5), dx = across ? 0 : wide / 2, dz = across ? wide / 2 : 0;
    const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], wave = (i: number) => 0.18 * sin(i * 5 + a[2]);
    // Corners are listed anticlockwise as a bird sees them.
    const order = across ? [0, 1, 2, 3] : b[2] > a[2] ? [1, 2, 3, 0] : [0, 3, 2, 1], low = (q: V3): V3 => [q[0], q[1] - 0.04, q[2]];
    for (let i = 0; i < n; i++) {
      const A = at(i / n), B = at((i + 1) / n), v = (long * i) / n, w = (long * (i + 1)) / n, s = wave(i), t = wave(i + 1);
      const c: V3[] = [[A[0] - dx, A[1] + s, A[2] + dz], [B[0] - dx, B[1] + t, B[2] + dz], [B[0] + dx, B[1] - t, B[2] - dz], [A[0] + dx, A[1] - s, A[2] - dz]], uv = across ? [[v, 0], [w, 0], [w, 1], [v, 1]] : [[0, v], [0, w], [3, w], [3, v]];
      const [P, Q, S, T] = order.map((j) => c[j]!) as [V3, V3, V3, V3];
      p.ink(STRONG[k]!, M.cloth, { phase: striped ? 1 : 0 }).quad(...P, ...Q, ...S, ...T, order.flatMap((j) => uv[j]!));
      p.ink(LIT[k]!, M.lamp, { phase: 8, line: 1 }).quad(...low(Q), ...low(P), ...low(T), ...low(S));
    }
  }
  function streets() {
    // North and south: from house to house, high over the lorries.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const z = s * (27.8 + i * 4.1), y = 12.4 + ((i * 7) % 3) * 0.6, k = (i * 3 + (s > 0 ? 1 : 0)) % 8;
      strip([-18, y, z], [18, y + (i % 2 ? 0.6 : -0.4), z], 2.7, 1.7, k, i % 3 === 1);
      if (i % 2 === 0 && i < 4) { lamps([-18, y - 0.4, z + s * 2.05], [18, y - 0.4, z + s * 2.05], 1.5, 12); if (near) for (const x of fine ? [-11, 0, 11] : [0]) paper(x, y - 2.9 - (x ? 0 : 0.6), z + s * 2.05, 1.5, [C.amber, C.rose, SEA][(i / 2 + (x > 0 ? 1 : 0) + (x < 0 ? 2 : 0)) % 3]!, 0.9); }
    }
    // East: over the footways only, so the hill stays in sight down the middle. Sun falls between the lengths.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = 42.4 + i * 6.5, k = (i * 3 + (s > 0 ? 2 : 0)) % 8;
      strip([x, 5.9, s * 17], [x, 8.8, s * 30.4], 4.7, 0.6, k, (i + (s > 0 ? 1 : 0)) % 3 === 0);
      p.ink(BAMBOO, M.plank, { line: 1 }); for (const e of [-1, 1]) if (near || e > 0) p.box(x + e * 2.3 - 0.09, x + e * 2.3 + 0.09, 0, 6.1, s * 17 - 0.09, s * 17 + 0.09, "ud");
      if (fine) for (let j = 0; j < 6; j++) for (const f of [0, PI]) { const a = x - 1.96 + j * 0.78; p.ink(STRONG[(k + 1) % 8]!, M.cloth, { line: 1 }).at(a, 0, s * 17, f, () => p.flat([[-0.39, 5.9], [0, 5.3], [0.39, 5.9]], 0.02)); }
    }
    for (const s of [-1, 1]) lamps([40, 5.4, s * 17], [71, 5.4, s * 17], 0.3, 18);
    // Lamps from the gate to the corner houses, and over the eastern corners.
    for (const s of [-1, 1]) { lamps([-41.4, 15, s * 18], [-24, 13, s * 27], 1.6, 10); lamps([-50.6, 13.4, s * 21], [-54, 11, s * 30.6], 0.8, 5); lamps([24, 12, s * 27], [40, 11.4, s * 30.4], 1.2, 8); }
  }

  /* ---- the bazaar ---- */
  function market() {
    // Two rows of traders under the cloth on the eastern street.
    wares(42.4, -20.4, 0, "spice", 40, 3); wares(48.9, -20.8, 0, "bangle", 13, 5); wares(55.4, -20.2, 0, "cloth", 14, 8); stall(p, out, 61.9, -20.6, 0, "kulfi", "kulfi", 4, d); wares(68.4, -20.4, 0, "lamp", 27, 11);
    wares(42.4, 20.4, PI, "cloth", 12, 14); stall(p, out, 48.9, 20.6, PI, "chai", "chaiBar", 7, d); wares(55.4, 20.4, PI, "brass", 26, 17); wares(61.9, 20.8, PI, "spice", 47, 20); wares(68.4, 20.2, PI, "bangle", 8, 23);
    // Behind the gate the flower sellers have their own two tents.
    for (const s of [-1, 1]) p.at(-32.4, 0, s * 21.8, s > 0 ? PI : 0, () => flowers(s > 0 ? 2 : 1));
  }
  /** A trader's table, 4.6 wide, with the goods on two steps in front of lit shelves. The front looks along +z. */
  function wares(x: number, z: number, yaw: number, kind: "spice" | "bangle" | "cloth" | "lamp" | "brass", cell: number, seed: number) {
    const r = rnd(seed * 13 + 1), skirt = STRONG[(seed * 3) % 8]!;
    p.at(x, 0, z, yaw, () => {
      p.shine(0, 0, 1.8, 7.6, 0.95, kind === "lamp" ? 1 : kind === "bangle" ? 4 : 0);
      p.ink(skirt, M.cloth, { phase: seed % 2, glow: 0.3 }).box(-2.3, 2.3, 0, 1, -0.7, 0.8, "bdu"); p.ink(C.wood, M.plank).box(-2.4, 2.4, 1, 1.12, -0.8, 0.92, near ? "bd" : "bdlr");
      if (!near) return void p.ink(STRONG[seed % 8]!).box(-2.1, 2.1, 1.12, 1.7, -0.6, 0.7, "dblr");
      p.ink(C.wood, M.plank).box(-2.3, 2.3, 1.12, 1.56, -0.7, -0.06, "dblr");
      // Shelves behind the seller, bright as a shop window.
      p.ink(seen("#e2a14c"), M.room, { phase: (seed * 5) % 60, hollow: 0.05 }).face(-2.3, 2.3, 0.6, 3.2, -2.5); p.ink(C.wood, M.plank).box(-2.45, 2.45, 0, 4.1, -2.7, -2.56, "d");
      poster(p, out, cell, 0, 3.66, -2.5, 4.4, 0.83, C.bark);
      const row = (n: number, make: (u: number, y: number, v: number, i: number) => void) => { for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) make(-2 + ((i + 0.5) * 4) / n, k ? 1.56 : 1.12, k ? -0.38 : 0.42, i + k * n); };
      if (kind === "spice") row(fine ? 5 : 3, (u, y, v, i) => { if (fine) p.ink(C.brass).lathe([[0.24, 0], [0.38, 0.15]], u, y, v, 6, true); p.ink([C.red, MARIGOLD, GOLD, C.leaf, seen("#8a4a2c"), seen("#e9d28a"), C.crimson, C.olive][(i * 3 + seed) % 8]!, M.earth, { line: 1 }).lathe([[0.37, 0.12], [0.02, 0.78]], u, y, v, fine ? 7 : 4, true); });
      else if (kind === "bangle") {
        // Glass bangles by the hundred, threaded on rods.
        for (let k = 0; k < (fine ? 4 : 2); k++) { const y = 1.5 + k * (fine ? 0.42 : 0.8), v = 0.5 - k * (fine ? 0.34 : 0.7), m = fine ? 7 : 4; for (let i = 0; i < m; i++) { const a = -2.1 + (i * 4.2) / m; p.ink(STRONG[(i * 3 + k * 5 + seed) % 8]!, M.slat, { line: 1 }).box(a + 0.03, a + 4.2 / m - 0.03, y - 0.17, y + 0.17, v - 0.17, v + 0.17, "bd"); } }
      } else if (kind === "cloth") {
        for (let i = 0; i < (fine ? 8 : 4); i++) { const u = -2 + i * (fine ? 0.52 : 1.04), h = 0.7 + r() * 0.5; p.ink(CLOTH[(i * 3 + seed) % 8]!, M.cloth, { phase: i % 4 === 1 ? 1 : 0, line: 1 }).box(u, u + (fine ? 0.44 : 0.9), 1.56, 1.56 + h, -0.66, -0.2, "db"); }
        if (fine) for (let i = 0; i < 6; i++) p.ink(STRONG[(i * 5 + seed) % 8]!, M.cloth, { line: 1 }).box(-2.1 + i * 0.7, -1.5 + i * 0.7, 1.12, 1.3 + (i % 3) * 0.14, 0.02, 0.8, "db");
        // Lengths hung up to be looked through.
        for (let i = 0; i < 4; i++) { const u = -2.1 + i * 1.12, e = (i % 2) * 0.24; p.ink(LIT[(i * 3 + seed + 1) % 8]!, M.lamp, { phase: 8, line: 1 }); for (const f of [0, PI]) p.at(u + 0.42, 0, 1.02, f, () => p.quad(-0.42, 1.8 + e, 0.02, 0.42, 1.8 + e, 0.12, 0.4, 3.3, 0.01, -0.4, 3.3, 0.01)); }
        p.ink(BAMBOO).box(-2.4, 2.4, 3.28, 3.38, 0.98, 1.08, "bd"); for (const e of [-1, 1]) p.box(e * 2.34 - 0.05, e * 2.34 + 0.05, 1, 3.3, 0.98, 1.08, "bud");
      } else if (kind === "lamp") {
        const m = fine ? 6 : 3; for (let i = 0; i < m; i++) paper(-2 + (i * 4) / (m - 1), 2.7 - (i % 2) * 0.36, 0.7, 0.84, [C.amber, SEA, C.rose, C.glow, C.leaf][i % 5]!, 0.4 + (i % 2) * 0.36);
        p.ink(BAMBOO).box(-2.4, 2.4, 3.5, 3.6, 0.66, 0.76, "bd"); if (fine) for (const e of [-1, 1]) p.box(e * 2.34 - 0.05, e * 2.34 + 0.05, 1, 3.5, 0.66, 0.76, "bud"); row(fine ? 4 : 2, (u, y, v, i) => p.ink(i % 2 ? C.brass : SEA).lathe([[0.18, 0], [0.26, 0.2], [0.1, 0.46], [0.22, 0.66]], u, y, v, 6, true));
      } else row(fine ? 4 : 2, (u, y, v, i) => p.ink([C.brass, C.copper, C.brass, C.steel][i % 4]!, M.iron).lathe(i % 3 ? [[0.18, 0], [0.38, 0.24], [0.34, 0.54], [0.14, 0.72], [0.22, 0.88]] : [[0.12, 0], [0.16, 0.12], [0.48, 0.28], [0.04, 0.24]], u, y, v, fine ? 8 : 5, true));
      if (!fine) return;
      person(p, out, (r() - 0.5) * 1.6, 0, -1.4, 0.1, seed * 7 + 2, seed % 3 ? 7 : 4, seed % 2 ? "sadri" : "kameez");
      person(p, out, -0.9 + r(), 0, 1.75, PI + (r() - 0.5) * 0.4, seed * 11 + 5, 7, kind === "bangle" || kind === "cloth" ? "dupatta" : undefined); if (r() < 0.45) person(p, out, 0.8 + r() * 0.6, 0, 1.9, PI + (r() - 0.5) * 0.5, seed * 17 + 1, [2, 0, 5][floor(r() * 3)], kind === "cloth" ? "braid" : undefined);
    });
  }
  /** The flower market: a striped wedding tent, heaps of petals and garlands by the yard. */
  function flowers(seed: number) {
    const w = 6.6, a = 4, y = 4.5, top = 6.6, m = near ? 6 : 2, pair = seed > 1 ? [0, 1] : [3, 2];
    // The roof is cut in broad stripes, like the tents at every wedding.
    for (let i = 0; i < m; i++) {
      const u = -w + (2 * w * i) / m, v = u + (2 * w) / m, k = pair[i % 2]!; p.ink(STRONG[k]!, M.cloth).quad(u, y, a, v, y, a, v, top, 0, u, top, 0).quad(v, y, -a, u, y, -a, u, top, 0, v, top, 0);
      if (near) p.ink(LIT[k]!, M.lamp, { phase: 8, line: 1 }).quad(v, y - 0.04, a, u, y - 0.04, a, u, top - 0.04, 0, v, top - 0.04, 0).quad(u, y - 0.04, -a, v, y - 0.04, -a, v, top - 0.04, 0, u, top - 0.04, 0);
      if (fine) for (const f of [0, PI]) p.at(0, 0, 0, f, () => { for (let j = 0; j < 2; j++) { const q = (f ? -v : u) + j * 1.1; p.ink(j % 2 ? C.white : STRONG[k]!, M.cloth, { line: 1 }).flat([[q, y], [q + 0.14, y - 0.56], [q + 0.55, y - 0.76], [q + 0.96, y - 0.56], [q + 1.1, y]], a + 0.02); } });
    }
    p.ink(C.white, M.iron); for (const u of [-w + 0.2, w - 0.2]) for (const v of [-a + 0.1, a - 0.1]) p.box(u - 0.07, u + 0.07, 0, y + 0.1, v - 0.07, v + 0.07, "ud");
    p.shine(-2.6, 0, 2, 8, 1, 4); p.shine(2.8, 0, 2, 8, 1, 0);
    if (!near) return;
    lamps([-w, y - 0.1, a - 0.2], [w, y - 0.1, a - 0.2], 0.3, 9);
    for (let i = 0; i < 6; i++) { p.ink([seen("#dc9c44"), LIT[pair[0]!]!][i % 2]!, M.lamp, { phase: 8, line: 1 }).face(-6 + i * 2, -4 + i * 2, 0.2, y - 0.2, -3.5); p.ink(STRONG[pair[i % 2]!]!, M.cloth, { line: 1 }).at(5 - i * 2, 0, -3.54, PI, () => p.face(-1, 1, 0.2, y - 0.2, 0)); }
    // Benches in steps, flat baskets of petals and buckets of long stems.
    p.ink(C.wood, M.plank).box(-5.6, 5.6, 0, 0.8, -0.6, 1.2, "db").box(-5.6, 5.6, 0.8, 1.5, -1.6, -0.6, "d");
    const paints = [MARIGOLD, C.rose, C.white, C.crimson, GOLD, MAGENTA, seen("#8c5a9a"), C.white], n = fine ? 7 : 4, q = fine ? 7 : 5;
    for (let i = 0; i < n; i++) { const u = -4.8 + (i * 9.6) / (n - 1); p.ink(seen("#c9985c"), M.goods, { phase: 7, line: 1 }).lathe([[0.42, 0], [0.64, 0.24]], u, 0.8, 0.3, q, true); p.ink(paints[(i * 3 + seed) % 8]!, M.goods, { phase: i * 5, line: 1, glow: 0.3 }).lathe([[0.62, 0.2], [0.44, 0.52], [0.02, 0.7]], u, 0.8, 0.3, q, true); }
    for (let i = 0; i < n - 1; i++) { const u = -4.5 + (i * 9) / (n - 2); p.ink(i % 2 ? C.steel : C.teal, M.iron).lathe([[0.26, 0], [0.34, 0.6]], u, 1.5, -1.1, 5, true); p.ink(C.dark, M.leaf).lathe([[0.3, 0.5], [0.42, 1.0]], u, 1.5, -1.1, 5, true); p.ink(paints[(i * 5 + seed + 1) % 8]!, M.goods, { phase: i * 7, line: 1, glow: 0.3 }).lathe([[0.42, 0.86], [0.62, 1.1], [0.5, 1.42], [0.02, 1.66]], u, 1.5, -1.1, q, true); }
    if (!fine) return;
    // Garlands hang from a rail in front, orange, white and red.
    p.ink(BAMBOO).box(-5.4, 5.4, 3.5, 3.6, 1.55, 1.65, "bd");
    for (let i = 0; i < 12; i++) { const u = -5.1 + i * 0.92; if (abs(u) < 1.1) continue; const k = [MARIGOLD, C.white, C.crimson, MARIGOLD, GOLD][(i * 2 + seed) % 5]!, l = 1.5 + (i % 3) * 0.2; for (const e of [-0.17, 0.17]) p.ink(k, M.goods, { phase: i * 3, line: 1 }).box(u + e - 0.1, u + e + 0.1, 3.5 - l, 3.5, 1.5, 1.7, "ud"); p.ink(C.crimson, M.goods, { phase: i, line: 1 }).box(u - 0.17, u + 0.17, 3.2 - l, 3.5 - l, 1.46, 1.74, "u"); }
    person(p, out, 0.2, 0, -2.4, 0.1, seed * 31 + 2, 7, seed > 1 ? "elder" : "dupatta"); person(p, out, -0.4, 0, 2.6, PI - 0.2, seed * 41 + 1, 7, "braid"); person(p, out, 0.6, 0, 2.9, PI + 0.3, seed * 43 + 1, 5, "sadri"); person(p, out, 3.4, 0, 2.8, PI, seed * 47 + 1, 0, "dupatta");
  }

  /** People at the gate: somebody with flowers to sell, people passing through and friends who have stopped to talk. */
  function crowd() {
    for (const [x, z, yaw, pose, look, k] of [[-55, 15.2, -PI / 2, 6, "dupatta", 1], [-54, -14.4, -1.2, 8, "child", 2], [-37, 15, 1.2, 2, "sadri", 3], [-35.8, 15.8, -2.2, 2, "elder", 4], [-37.4, -15, 0.8, 3, "youth", 5], [-46, 14.8, PI / 2, 0, "kameez", 7], [-45, -14.4, -PI / 2, 0, "braid", 8], [-44, -15, -PI / 2, 0, "child", 9], [30, -18, 0.3, 2, "kameez", 10], [31.2, -17.4, -1.9, 2, "sadri", 11], [30, 18.4, 2.8, 4, "office", 12]] as const) person(p, out, x, 0.1, z, yaw, k * 59, pose, look);
    // A basket of roses stands by the gate.
    p.at(-55.6, 0, 16.4, 0, () => { p.ink(seen("#c9985c"), M.goods, { phase: 9, line: 1 }).lathe([[0.5, 0], [0.7, 0.4]], 0, 0.1, 0, 8, true); p.ink(C.rose, M.goods, { phase: 3, line: 1 }).lathe([[0.68, 0.38], [0.46, 0.62], [0.02, 0.74]], 0, 0.1, 0, 8, true); });
  }
};
