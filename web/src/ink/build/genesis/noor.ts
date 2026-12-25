import { jharoka } from "../facade";
import { chhatri as roomyChhatri, dome } from "../house";
import { C, M, PI, abs, archWindow, canopy, circle, cos, doors, hole, hood, hypot, max, min, paved, person, reveal, round, seen, sin, slabOf, spread, wall, type Draw, type Pt, type V3 } from "../places/kit";
import type { Hole } from "../press";
import { FOAM, LIT_PANES, VEIL, WATER, climber, garage, gateway, glassWall, hedge, pool, skirt, sofas } from "./kit";

/**
 * Noor Court, a house built round water. A still canal runs from the front door through an arcaded
 * court and under a great scalloped arch to a pool on the edge of the hill, so whoever comes in sees
 * the city framed in marble. Beside the door stands a tower with a lantern of pierced stone on top.
 * Everything of the house is mirrored about the canal, which lies at AX.
 */
const MARBLE = seen("#f3e5ca"), WARM = seen("#e2c79c"), TILE = seen("#2b8788"), DEEP = seen("#1d5563"), GOLD = seen("#dcaa45"), WOOD = seen("#2f7f7c"), DOOR = seen("#6b4028"), PAVE = seen("#e6d2ae"), ROSE = seen("#c23b52"), CEIL = seen("#d9b98c");
const AX = 8, H = 10.6, FLOOR = 5.5;

export const noor: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  front();
  p.at(AX, 0, 0, 0, portal);
  for (const e of [-1, 1]) wing(e);
  if (near) court();
  p.at(AX, 0, -23, 0, greatArch);
  tower(-15.7, 9.4);
  stable();
  terrace();
  if (near) { roses(); garden(); }
  if (fine) people();

  /* ---- parts this house repeats ---- */
  /** A scalloped arch: small arcs along a round line. */
  function scallop(x: number, w: number, foot: number, spring: number, rise: number, lobes: number, n: number): Hole {
    if (!fine) return hole("round", x, w, foot, spring, rise, near ? 2 : 1);
    const h = w / 2, node = (j: number): Pt => { const a = PI * (1 - j / lobes); return [cos(a) * h, spring + sin(a) ** 0.82 * rise]; }, head: Pt[] = [];
    for (let j = 0; j < lobes; j++) { const [ax, ay] = node(j), [bx, by] = node(j + 1); for (let k = 0; k < n; k++) { const t = k / n, q = 0.34 * sin(PI * t); head.push([ax + (bx - ax) * t - (by - ay) * q, ay + (by - ay) * t + (bx - ax) * q]); } }
    head.push(node(lobes));
    let far = -h; for (const v of head) { v[0] = min(h, max(far, v[0])); far = v[0]; }
    return { x, w, foot, head: head.map(([a, b]): Pt => [x + a, b]) };
  }
  function crown(g: Hole) { return max(...g.head.map((v) => v[1])); }
  /** A band of dark tile with a row of small diamonds in it. */
  function frieze(x0: number, x1: number, y: number, h: number, z: number) {
    p.ink(DEEP).box(x0, x1, y, y + h, z, z + 0.08, "bdlr"); if (!near) return;
    p.ink(MARBLE, M.block).box(x0, x1, y - 0.2, y, z, z + 0.24, "b").box(x0, x1, y + h, y + h + 0.2, z, z + 0.28, "b");
    if (!fine) return;
    const n = max(1, round((x1 - x0) / 1.25)), s = (x1 - x0) / n, r = h * 0.36;
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * s; p.ink(i % 2 ? GOLD : MARBLE, M.paint, { line: 1 }).quad(x, y + h / 2 - r, z + 0.1, x + r * 1.1, y + h / 2, z + 0.1, x, y + h / 2 + r, z + 0.1, x - r * 1.1, y + h / 2, z + 0.1); }
  }
  /** A sheet of glass with its panes, so it lights up after dark at any distance. */
  function glaze(l: number, r: number, y0: number, y1: number, z: number, phase: number, cols = 2, rows = 3) { p.ink(C.bark, M.glass, { phase }).quad(l, y0, z, r, y0, z, r, y1, z, l, y1, z, [0, 0, cols, 0, cols, rows, 0, rows]); }
  /** An arched window laid on a wall, in a frame of tile. */
  function light(x: number, y: number, w: number, s: number, rise: number, z: number, phase: number) {
    if (fine) return void archWindow(p, "ogee", x, y, w, s, rise, z, C.bark, TILE, M.paint, 1, phase);
    const l = x - w / 2, r = x + w / 2, k = 0.28, t = y + s + rise;
    if (near) p.ink(TILE).flat([[l - k, y - k], [r + k, y - k], [r + k, y + s], [x, t + k], [l - k, y + s]], z + 0.03);
    glaze(l, r, y, y + s, z + 0.05, phase); if (near) p.quad(l, y + s, z + 0.05, r, y + s, z + 0.05, x, t, z + 0.05, x, t, z + 0.05, [0, 3, 2, 3, 1, 4, 1, 4]);
  }
  /** One storey of marble with arched windows set deep into it. */
  function storey(x0: number, x1: number, y0: number, y1: number, z: number, hs: Hole[], k: number, screen = false) {
    p.ink(MARBLE, M.block);
    if (fine) wall(p, x0, x1, y0, y1, hs, z); else p.face(x0, x1, y0, y1, z);
    hs.forEach((g, i) => {
      const l = g.x - g.w / 2, r = g.x + g.w / 2, t = crown(g), s = g.head[0]![1], phase = LIT_PANES[(i * 2 + k) % 7]!;
      if (!fine) return light(g.x, g.foot, g.w, s - g.foot, t - s, z, phase);
      const W = g.w / 2 + 0.5;
      p.ink(TILE); wall(p, g.x - W, g.x + W, s, t + 0.42, [{ ...g, foot: s }], z + 0.06);
      p.ink(MARBLE, M.block).box(g.x - W - 0.14, g.x + W + 0.14, t + 0.42, t + 0.62, z, z + 0.2, "b").box(g.x - W - 0.05, g.x + W + 0.05, g.foot - 0.24, g.foot, z, z + 0.3, "b");
      reveal(p.ink(WARM, M.block, { hollow: 0.16 }), g, z - 0.5, z + 0.06, true);
      p.ink(C.bark, M.glass, { phase }).quad(l, g.foot, z - 0.46, r, g.foot, z - 0.46, r, t, z - 0.46, l, t, z - 0.46, [0, 0, 2, 0, 2, 4, 0, 4]);
      if (screen) { p.ink(MARBLE, M.jali, { phase: 30 }).face(l, r, g.foot, g.foot + (s - g.foot) * 0.45, z - 0.14); p.ink(MARBLE).box(l, r, g.foot + (s - g.foot) * 0.45, g.foot + (s - g.foot) * 0.45 + 0.12, z - 0.2, z - 0.06, "blr"); }
      for (const e of [-1, 1]) p.ink(GOLD, M.paint, { line: 1 }).flat(circle(g.x + e * (W - 0.4), t + 0.02, 0.17, 6), z + 0.08);
    });
  }
  /** Pierced parapet between small posts, along a roof edge at z. */
  function parapet(x0: number, x1: number, y: number, z: number) {
    if (!near) return void p.ink(MARBLE, M.block).box(x0, x1, y, y + 1, z - 0.2, z + 0.1, "bd");
    p.ink(MARBLE, M.block).box(x0, x1, y, y + 0.26, z - 0.3, z + 0.3, "bd"); p.ink(MARBLE, M.jali, { phase: 90 }).box(x0, x1, y + 0.26, y + 1.1, z - 0.06, z + 0.06, "dulr"); p.ink(MARBLE, M.block).box(x0, x1, y + 1.1, y + 1.26, z - 0.16, z + 0.16, "d");
    if (!fine) return;
    const n = max(1, round((x1 - x0) / 5.4));
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; p.box(x - 0.2, x + 0.2, y + 0.26, y + 1.5, z - 0.2, z + 0.2, "d"); p.lathe([[0.24, 0], [0.02, 0.5]], x, y + 1.5, z, 4, false, PI / 4); }
  }
  /** A slim marble column with a foot and a bell under the arch. */
  function column(x: number, y: number, z: number, h: number, r = 0.25) { p.ink(MARBLE).lathe(fine ? [[r * 1.6, 0], [r * 1.5, 0.34], [r, 0.5], [r * 0.86, h - 0.7], [r * 1.9, h]] : [[r * 1.4, 0], [r, 0.6], [r * 1.4, h]], x, y, z, fine ? 6 : 4, fine); }
  /** A slim roof pavilion: posts, a broad eave and a small ribbed dome. */
  function kiosk(x: number, y: number, z: number, r: number, posts = 6) {
    if (!fine) return roomyChhatri(p, x, y, z, r, { wall: MARBLE, trim: MARBLE }, TILE, d, posts);
    const h = r * 1.8, turn = PI / posts;
    p.ink(MARBLE, M.block).lathe([[r * 1.16, 0], [r * 1.16, r * 0.24], [0.02, r * 0.25]], x, y, z, posts, false, turn);
    for (let i = 0; i < posts; i++) { const a = turn + (i / posts) * 2 * PI; p.at(x + sin(a) * r * 0.94, y + r * 0.24, z + cos(a) * r * 0.94, a, () => p.ink(MARBLE).box(-r * 0.09, r * 0.09, 0, h - r * 0.24, -r * 0.09, r * 0.09, "ud").box(-r * 0.2, r * 0.2, h - r * 0.5, h - r * 0.24, -r * 0.12, r * 0.12, "u")); }
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).lathe([[0.1, h + r * 0.1], [r * 1.02, h - 0.02], [r * 1.5, h - r * 0.16]], x, y, z, posts, false, turn);
    p.ink(MARBLE).lathe([[r * 1.5, h - r * 0.16], [r * 1.5, h - r * 0.07], [r * 1.02, h + r * 0.22], [r * 0.94, h + r * 0.4]], x, y, z, posts, false, turn);
    p.ink(TILE, M.ring, { phase: 1 }).lathe([[r * 0.92, h + r * 0.38], [r * 1.02, h + r * 0.68], [r * 0.84, h + r * 1.08], [r * 0.4, h + r * 1.4], [r * 0.07, h + r * 1.56]], x, y, z, 9, true);
    p.ink(GOLD, M.iron).lathe([[r * 0.06, h + r * 1.5], [r * 0.13, h + r * 1.68], [0.01, h + r * 2.1]], x, y, z, 4, true);
  }
  /** A glass lamp on a chain from the ceiling at y. */
  function lamp(x: number, y: number, z: number, drop: number, s = 1) {
    p.ink(GOLD, M.iron, { line: 1 }).box(x - 0.03, x + 0.03, y - drop, y, z - 0.03, z + 0.03, "udb").lathe([[0.2 * s, 0.32 * s], [0.03, 0.56 * s]], x, y - drop, z, 5, false);
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, -0.4 * s], [0.24 * s, 0], [0.18 * s, 0.32 * s]], x, y - drop, z, 5, true);
  }
  /** A square marble post with a foot and a head. */
  function post(x: number, y: number, z: number, h: number, r: number) { p.ink(MARBLE).box(x - r, x + r, y, y + h, z - r, z + r, "ud"); if (fine) p.box(x - r * 1.5, x + r * 1.5, y, y + 0.3, z - r * 1.5, z + r * 1.5, "d").box(x - r * 1.6, x + r * 1.6, y + h - 0.24, y + h, z - r * 1.6, z + r * 1.6, "u"); }
  /** A marble rail along the ground from a to b, with round lamps on some of its posts. */
  function guard(ax: number, az: number, bx: number, bz: number, y = 0, every = 2) {
    const l = hypot(bx - ax, bz - az), n = max(1, round(l / 5.4));
    p.at(ax, 0, az, Math.atan2(-(bz - az), bx - ax), () => {
      parapet(0, l, y, 0); p.at(0, 0, 0, PI, () => p.ink(MARBLE, M.block).box(-l, 0, y, y + 0.26, 0, 0.3, "bdlr"));
      if (every && near) for (let i = 0; i <= n; i += every) { p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0.1], [0.27, 0.32], [0.25, 0.6], [0.02, 0.84]], (l * i) / n, y + 1.6, 0, fine ? 7 : 4, true); p.shine((l * i) / n, 0, 0, 7.5, 0.85, 1); }
    });
  }
  /** A roof with bent eaves, as on the marble pavilions of Lahore Fort: high in the middle, low at the corners. */
  function bangla(hw: number, hd: number, y: number, rise: number, over: number, sag: number, paint: string) {
    const X = hw + over, Z = hd + over, n = fine ? 6 : near ? 4 : 2, m = fine ? 3 : near ? 2 : 1, at = (u: number, v: number): V3 => [u * X, y + rise * (1 - abs(v) ** 1.6) - sag * u * u * (0.55 + 0.45 * v * v), v * Z];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = (2 * i) / n - 1, b = (2 * (i + 1)) / n - 1, c = j / m, e = (j + 1) / m;
      p.ink(paint, M.roof).quad(...at(a, e), ...at(b, e), ...at(b, c), ...at(a, c)).quad(...at(b, -e), ...at(a, -e), ...at(a, -c), ...at(b, -c));
      if (!fine) continue;
      const low = ([x, h, z]: V3): V3 => [x, h - 0.16, z];
      p.ink(CEIL, M.lamp, { phase: 8, line: 0 }).quad(...low(at(b, e)), ...low(at(a, e)), ...low(at(a, c)), ...low(at(b, c))).quad(...low(at(a, -e)), ...low(at(b, -e)), ...low(at(b, -c)), ...low(at(a, -c)));
    }
    if (!near) return;
    p.ink(GOLD);
    for (const e of [0, PI]) p.at(0, 0, 0, e, () => { const line = Array.from({ length: n + 1 }, (_, i): Pt => { const v = at((2 * i) / n - 1, 1); return [v[0], v[1]]; }); p.ribbon(line.map(([x, h]): Pt => [x, h - 0.3]), line.map(([x, h]): Pt => [x, h + 0.08]), Z + 0.03); });
    for (const e of [-1, 1]) p.at(0, 0, 0, (e * PI) / 2, () => { const line = Array.from({ length: m * 2 + 1 }, (_, i): Pt => { const v = at(1, i / m - 1); return [v[2], v[1]]; }); p.ribbon(line.map(([x, h]): Pt => [x, h - 0.3]), line.map(([x, h]): Pt => [x, h + 0.08]), X + 0.03); });
    for (const u of [-0.55, 0, 0.55]) p.ink(GOLD, M.iron).lathe([[0.16, 0], [0.22, 0.24], [0.06, 0.42], [0.12, 0.6], [0.01, 1.2]], u * X, at(u, 0)[1] - 0.04, 0, fine ? 6 : 4, true);
  }
  function rosette(x: number, y: number, r: number): Pt[] { return Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, k = i % 2 ? 0.6 : 1; return [x + cos(a) * r * k, y + sin(a) * r * k]; }); }
  /** A star of coloured stone laid in the floor. */
  function star(x: number, z: number, r: number, y: number, n = 8) { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = a + PI / n, c = a - PI / n, k = 0.62; p.quad(x, y, z, x + sin(c) * r * k, y, z + cos(c) * r * k, x + sin(a) * r, y, z + cos(a) * r, x + sin(b) * r * k, y, z + cos(b) * r * k); } }

  /* ---- the ground, the way in and the edge of the hill ---- */
  function ground() {
    gateway(p, out, d, { x: -20, z: 28.6, name: "home_noor", style: "jali", cap: "dome", roof: TILE, wall: MARBLE, trim: WARM, metal: DEEP, left: -35.7, right: -6.2, hedge: C.dark });
    // Beside the gate the wall turns into a marble screen, so the roses show through it.
    p.ink(DEEP).box(-6.2, 35.8, 0, 0.55, 28.3, 28.9, "dl"); guard(-6.2, 28.6, 35.6, 28.6, 0.55, 3);
    p.ink(PAVE, M.paving); spread(p, -36, 36, -30, 30, 0.03);
    // The garden left of the house ends at a plain wall. The terrace behind the arch stands on arches of its own.
    p.at(-22.6, 0, -15, 0, () => skirt(p, d, { w: 13.2, dep: 15.4, sides: ["back"], stone: WARM, trim: MARBLE, down: 9, every: 13 }));
    for (const [x, w] of [[-6.8, 2.9], [27.6, 8]] as const) p.at(x, 0, -33.4, 0, () => skirt(p, d, { w, dep: 3.3, sides: ["back", x < 0 ? "right" : "left"], stone: WARM, trim: MARBLE, down: 10, every: 9 }));
    if (!near) return;
    // The entrance court: a big star of turquoise and marble where the cars turn.
    for (const [paint, r, y, n] of [[TILE, 6.4, 0.05, 12], [MARBLE, 5, 0.065, 12], [DEEP, 3.7, 0.08, 8], [GOLD, 1.7, 0.095, 8]] as const) { p.ink(paint, M.paving); star(-20.4, 19.4, r, y, n); }
  }

  /* ---- the house ---- */
  function front() {
    for (const e of [-1, 1]) {
      const a = e < 0 ? -14 : AX + 6, b = a + 16, m = a + 8;
      storey(a, b, 0, FLOOR, 11, [-5.2, 0, 5.2].map((u) => hole("ogee", m + u, 2.7, 0.8, 3, 1.4, fine ? 4 : 2)), 3 + e, true);
      storey(a, b, FLOOR, H, 11, [-5.4, 5.4].map((u) => hole("point", m + u, 2, 6.8, 8.5, 1, fine ? 4 : 2)), 5 + e);
      if (near) { p.ink(MARBLE, M.block).box(a, b, 0, 0.6, 11, 11.24, "bd"); frieze(a, b, H - 0.95, 0.6, 11); }
      p.ink(DEEP).box(a, b, FLOOR - 0.12, FLOOR + 0.1, 11, 11.3, "b");
      p.at(m, 0, 11, 0, () => jharoka(p, 0, FLOOR + 0.25, 4.6, 4.9, 1.7, WOOD, GOLD, 4 + e, fine));
      parapet(a, b, H, 11);
      if (near) p.shine(m - 4, 0, 12.6, 8, 0.8, 0).shine(m + 4, 0, 12.6, 8, 0.8, 0);
    }
    p.ink(PAVE, M.paving).slab(-14, 30, 1, 11, H + 0.02);
    if (near) for (const x of [-6, 22]) for (const [paint, r, y] of [[TILE, 3.3, 0.05], [MARBLE, 2.2, 0.07], [GOLD, 1.1, 0.09]] as const) { p.ink(paint, M.paving); star(x, 6, r, H + y); }
    // The side that faces the court.
    p.at(AX, 0, 1, PI, () => { p.ink(MARBLE, M.block); wall(p, -10, 10, 0, H, [scallop(0, 4.6, 0, 4.6, 2, 5, 2)], 0); if (near) { frieze(-10, 10, FLOOR + 1.9, 0.6, 0); parapet(-10, 10, H, 0); for (const x of [-6.6, 6.6]) light(x, 1, 2.6, 2.4, 1.3, 0, 31); } });
  }
  /** A tall frame of tile round a scalloped arch. The passage behind it is open, so the court shows through. */
  function portal() {
    const W = 6, z = 13.2, h = 15.2, g = scallop(0, 6.8, 0, 6, 3.5, 7, 3), q = scallop(0, 4.6, 0, 4.6, 2, 5, 2), t = crown(g);
    p.ink(MARBLE, M.block); wall(p, -W, W, 0, h, [g], z);
    for (const e of [-1, 1]) p.at(e * W, 0, 0, (e * PI) / 2, () => p.face(-z, -11, 0, h, 0).face(-11, 1, H, h, 0));
    p.at(0, 0, -1, PI, () => p.face(-W, W, H, h, 0)); p.ink(PAVE, M.paving).slab(-W, W, -1, z, h - 0.1);
    // The deep porch, then the wall with the smaller door arch, then the passage.
    reveal(p.ink(WARM, M.block, { hollow: 0.1 }), g, 10.4, z, false);
    p.ink(MARBLE, M.block, { hollow: 0.06 }); wall(p, -3.5, 3.5, 0, t + 0.4, [q], 10.4);
    p.ink(CEIL, M.plaster, { phase: 124, hollow: 0.12, glow: 0.12 }).quad(-2.3, 0, 10.4, -2.3, 0, 1, -2.3, 7, 1, -2.3, 7, 10.4).quad(2.3, 0, 1, 2.3, 0, 10.4, 2.3, 7, 10.4, 2.3, 7, 1);
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-2.3, 2.3, 1, 10.4, 6.7, true);
    p.shine(0, 0, 12.6, 10, 1.2, 1).shine(0, 0, 5.4, 7, 1, 1);
    if (!near) { p.ink(TILE); wall(p, -5, 5, 5.4, h - 1.2, [{ ...g, foot: 5.4 }], z + 0.05); return; }
    for (const e of [-1, 1]) for (const v of [3.4, 7.6]) p.at(e * 2.28, 0, v, (-e * PI) / 2, () => { const a = hole("ogee", 0, 1.9, 1.2, 3.2, 1.2, fine ? 4 : 2); p.ink(TILE).flat([[-0.95, 1.2], ...a.head, [0.95, 1.2]], 0.03); hood(p.ink(MARBLE, M.block), a, 0.2, 0, 0.1, 2, false); if (fine) p.ink(GOLD, M.paint, { line: 1 }).flat(rosette(0, 2.7, 0.55), 0.05); });
    p.ink(TILE); wall(p, -4.7, 4.7, 5.4, t + 1.1, [{ ...g, foot: 5.4 }], z + 0.05);
    for (const e of [-1, 1]) { p.ink(DEEP).box(e < 0 ? -W + 0.35 : 4.75, e < 0 ? -4.75 : W - 0.35, 0.7, h - 1.3, z, z + 0.06, "bd"); p.ink(MARBLE, M.block).box(e * 4.72 - 0.14, e * 4.72 + 0.14, 0.7, h - 3.1, z, z + 0.22, "bd"); }
    p.ink(DEEP).box(-4.75, 4.75, t + 1.3, h - 1.3, z, z + 0.06, "blr"); p.ink(MARBLE, M.block).box(-4.86, 4.86, t + 1.1, t + 1.3, z, z + 0.22, "b");
    hood(p.ink(MARBLE, M.block), g, 0.3, z + 0.05, z + 0.2, 6, false);
    if (fine) {
      for (const e of [-1, 1]) { p.ink(GOLD, M.paint, { line: 1 }).flat(rosette(e * 3.5, t + 0.1, 0.66), z + 0.08); p.ink(MARBLE, M.paint, { line: 1 }).flat(circle(e * 3.5, t + 0.1, 0.24, 6), z + 0.1); for (let i = 0; i < 9; i++) p.ink(i % 2 ? GOLD : MARBLE, M.paint, { line: 1 }).flat(rosette(e * 5.2, 1.6 + i * 1.44, 0.34), z + 0.08); }
      for (let i = 0; i < 7; i++) p.ink(i % 2 ? MARBLE : GOLD, M.paint, { line: 1 }).flat(rosette(-3.9 + i * 1.3, (t + h) / 2, 0.42), z + 0.08);
      // Carved leaves stand open in the porch.
      for (const e of [-1, 1]) p.at(e * 2.3, 0, 10.4, e < 0 ? -1.2 : PI + 1.2, () => { p.ink(DOOR, M.plank).box(0, 2, 0.05, 4.5, -0.08, 0.08, "d"); p.ink(GOLD, M.iron, { line: 1 }); for (const y of [0.8, 2.3, 3.8]) p.box(0.1, 1.9, y, y + 0.12, -0.12, 0.12, "lr"); });
      lamp(0, 9, 11.9, 1.6, 1.7); lamp(0, 6.7, 5.6, 1.3, 1.3);
    }
    frieze(-W, W, h - 1.05, 0.6, z); parapet(-W, W, h - 0.1, z - 0.1);
    for (const e of [-1, 1]) { p.ink(MARBLE, M.block).lathe([[0.8, 0], [0.8, h + 0.5], [1.15, h + 0.75], [1.15, h + 1]], e * (W + 0.15), 0, z - 0.2, fine ? 8 : 4, false, PI / 8); kiosk(e * (W + 0.15), h + 1, z - 0.2, 0.95); }
  }
  /** One of the two long wings beside the court. Its arcade looks at the water, its end at the city. */
  function wing(e: number) {
    const outer = AX + e * 22, inner = AX + e * 10, m = AX + e * 16;
    p.ink(PAVE, M.paving).slab(min(outer, inner), max(outer, inner), -21, 1, H + 0.02); if (near) roofGarden(m, e);
    // The outer side. On the left the garage hides its front half.
    p.at(outer, 0, -5, (e * PI) / 2, () => {
      const x0 = -16, x1 = e < 0 ? 16 : 16, up = [-12, -6.5, -1, 4.5, 10], k = e < 0 ? 1 : 3;
      p.ink(MARBLE, M.block).face(x0, x1, 0, H, 0);
      for (const [i, x] of up.entries()) {
        const X = e < 0 ? -x : x, low = e > 0 || X < -1;
        light(X, 6.8, 2, 1.7, 1, 0, LIT_PANES[(i + k) % 7]!); if (low) light(X, 0.8, 2.6, 2.3, 1.4, 0, LIT_PANES[(i + k + 3) % 7]!);
      }
      if (near) { p.ink(DEEP).box(x0, x1, FLOOR - 0.12, FLOOR + 0.1, 0, 0.3, "b"); frieze(x0, x1, H - 0.95, 0.6, 0); }
      parapet(x0, x1, H, 0);
    });
    p.at(m, 0, -21, PI, () => loggia(e));
    kiosk(m, H + 0.1, -17.4, 1.9, 8);
  }
  /** What stands on the roof of a wing: beds of flowers round a square, and on the right a carpet under a striped awning. */
  function roofGarden(x: number, e: number) {
    const y = H + 0.02;
    for (const z of [-11.6, -1.6]) { p.ink(MARBLE, M.block).box(x - 4.2, x + 4.2, y, y + 0.5, z - 0.8, z + 0.8, "d"); p.ink(z < -5 ? ROSE : C.leaf, z < -5 ? M.bloom : M.leaf, { line: 1 }).box(x - 3.9, x + 3.9, y + 0.45, y + 1.05, z - 0.55, z + 0.55, "d"); }
    p.ink(TILE, M.paving); star(x, -6.6, 3.1, y + 0.03); p.ink(DEEP, M.paving); star(x, -6.6, 1.5, y + 0.05);
    if (e < 0) return;
    p.ink(C.crimson, M.cloth, { phase: 1 }).box(x - 2.4, x + 2.4, y + 0.04, y + 0.12, -8.6, -4.6, "d"); p.ink(GOLD, M.iron); for (const u of [-3, 3]) for (const v of [-9.2, -4]) p.box(x + u - 0.08, x + u + 0.08, y, y + 3.4, v - 0.08, v + 0.08, "ud");
    canopy(p, [x - 3.3, y + 3.3, -3.8], [x + 3.3, y + 3.3, -3.8], [x + 3.3, y + 3.3, -9.4], [x - 3.3, y + 3.3, -9.4], C.cream, true, 0.35);
  }
  /** The end of a wing: three open arches with a lit room behind, and a wooden balcony over them. */
  function loggia(e: number) {
    const gs = [-3.9, 0, 3.9].map((x) => scallop(x, 3.1, 0, 3, 1.5, 5, 2)), top = FLOOR;
    if (!near) { p.ink(MARBLE, M.block).face(-6, 6, 0, H, 0); for (const g of gs) glaze(g.x - 1.5, g.x + 1.5, 0.2, 4.3, 0.03, 66); jharoka(p, 0, top + 0.3, 6.4, 4.7, 1.9, WOOD, GOLD, 3, false); return parapet(-6, 6, H, 0); }
    p.ink(MARBLE, M.block); wall(p, -6, 6, 0, top, gs, 0); p.face(-6, 6, top, H, 0);
    for (const g of gs) reveal(p.ink(WARM, M.block, { hollow: 0.1 }), g, -0.6, 0, false);
    if (fine) { p.ink(TILE); wall(p, -5.7, 5.7, 3, 5.1, gs.map((g) => ({ ...g, foot: 3 })), 0.06); }
    for (const x of [-1.95, 1.95]) column(x, 0, 0.1, 3.1, 0.2);
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-6, 6, -2.6, -0.6, 4.9, true);
    const a = e > 0 ? -5.7 : -2.9, b = e > 0 ? 2.9 : 5.7;
    if (!fine) glaze(a, b, 0, 4.9, -2.6, 66, 4, 2); else glassWall(p, out, a, b, 0, 4.9, -2.6, e > 0 ? 2 : 1, { seed: 9, room: "lounge", frame: DEEP, cols: 4, deep: 5, people: 1, walls: CEIL });
    p.ink(CEIL, M.plaster, { phase: 122 }); for (const [x, yaw] of [[-5.95, PI / 2], [5.95, -PI / 2]] as const) if ((x < 0) === (e > 0)) p.at(x, 0, -1.6, yaw, () => p.face(-1.1, 1.1, 0, 4.9, 0));
    p.ink(DEEP).box(-6, 6, top - 0.12, top + 0.1, 0, 0.3, "b"); frieze(-6, 6, H - 0.95, 0.6, 0);
    jharoka(p, 0, top + 0.25, 6.4, 4.8, 1.9, WOOD, GOLD, 3, fine);
    if (fine) for (const x of [-3.9, 0, 3.9]) lamp(x, 4.9, -1.6, 0.9);
    p.shine(0, 0, 1.4, 9, 0.9, 1); parapet(-6, 6, H, 0);
  }
  /** Two arcades that face each other across the canal. */
  function court() {
    for (const e of [-1, 1]) p.at(AX + e * 10, 0, -10, (-e * PI) / 2, () => {
      const L = 11, n = 6, w = (2 * L) / n, s = 3.2, gs = Array.from({ length: n }, (_, i) => scallop(-L + (i + 0.5) * w, w - 0.62, s, s, 1.45, 5, 2));
      p.ink(MARBLE, M.block); wall(p, -L, L, s, FLOOR, gs, 0); p.face(-L, L, FLOOR, H, 0);
      p.ink(WARM, M.block, { hollow: 0.08 }); for (const g of gs) reveal(p, g, -0.5, 0, false);
      if (fine) { p.ink(TILE); for (let i = 1; i < n; i++) { const x = -L + i * w; p.flat([[x, s + 0.62], [x + 0.82, FLOOR - 0.3], [x - 0.82, FLOOR - 0.3]], 0.04); } }
      for (let i = 0; i <= n; i++) column(min(L - 0.2, max(-L + 0.2, -L + i * w)), 0, -0.24, s + 0.04);
      p.ink(CEIL, M.plaster, { phase: 122, hollow: 0.1 }).face(e > 0 ? -8.4 : -L, e > 0 ? L : 8.4, 0, 5, -3); p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-L, L, -3, -0.5, 4.9, true);
      for (let i = 0; i < n; i++) { const x = -L + (i + 0.5) * w; if (i % 2 === 0) doors(p, x, 0, 1.9, 3.7, -3, WOOD, MARBLE, fine ? 1 : 0); else if (fine) { p.ink(DEEP).box(x - 0.8, x + 0.8, 1.6, 3.6, -3, -2.94, "bdlr"); p.ink(GOLD, M.paint, { line: 1 }).flat(rosette(x, 2.6, 0.6), -2.92); } if (fine && i % 2) lamp(x, 4.9, -1.6, 0.9); }
      // Upstairs, stone screens that glow after dark.
      frieze(-L, L, FLOOR + 0.2, 0.55, 0);
      for (let i = 0; i < n; i++) { const x = -L + (i + 0.5) * w, g = hole("ogee", x, 2.3, 6.9, 8.4, 1.1, fine ? 4 : 2); p.ink(DEEP, M.jali, { phase: 40 }).flat([[x - 1.15, 6.9], ...g.head, [x + 1.15, 6.9]], 0.04); hood(p.ink(MARBLE, M.block), g, 0.2, 0, 0.16, 1.5, false); }
      parapet(-L, L, H, 0);
      p.shine(-7.4, 0, -1, 7.5, 0.85, 1).shine(0, 0, -1, 7.5, 0.85, 1).shine(7.4, 0, -1, 7.5, 0.85, 1);
    });
  }
  /** The arch that frames the city, with a pavilion under a bent roof on top of it. */
  function greatArch() {
    const W = 10, T = 2.2, h = 14, g = scallop(0, 12.6, 0, 6.2, 5.2, 9, 3), t = crown(g);
    p.ink(WARM, M.block, { hollow: 0.05 }); reveal(p, g, -T, T, false);
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      p.ink(MARBLE, M.block); wall(p, -W, W, 0, h, [g], T);
      p.ink(TILE); wall(p, -W + 1.5, W - 1.5, 5.6, h - 1.7, [{ ...g, foot: 5.6 }], T + 0.05);
      if (!near) return;
      p.ink(MARBLE, M.block); for (const e of [-1, 1]) p.box(e * (W - 1.5) - 0.16, e * (W - 1.5) + 0.16, 0.7, h - 1.7, T, T + 0.24, "bd"); p.box(-W + 1.34, W - 1.34, h - 1.7, h - 1.45, T, T + 0.26, "b"); for (const e of [-1, 1]) { p.ink(DEEP).face(e * 7.4 - 0.5, e * 7.4 + 0.5, 1.5, 4.7, T + 0.03); if (fine) { p.ink(MARBLE).box(e * 7.4 - 0.62, e * 7.4 + 0.62, 1.34, 1.5, T, T + 0.12, "b").box(e * 7.4 - 0.62, e * 7.4 + 0.62, 4.7, 4.86, T, T + 0.12, "b"); p.ink(GOLD, M.paint, { line: 1 }).flat(rosette(e * 7.4, 3.1, 0.42), T + 0.06); } }
      hood(p.ink(MARBLE, M.block), g, 0.34, T + 0.05, T + 0.2, 6.2, false); frieze(-W, W, h - 1.05, 0.62, T);
      if (fine) for (const e of [-1, 1]) { p.ink(GOLD, M.paint, { line: 1 }).flat(rosette(e * 6.6, t - 0.4, 0.95), T + 0.08); p.ink(MARBLE, M.paint, { line: 1 }).flat(rosette(e * 6.6, t - 0.4, 0.42), T + 0.1); }
      parapet(-W, W, h, T - 0.1);
    });
    p.ink(PAVE, M.paving).slab(-W, W, -T, T, h + 0.02);
    p.at(0, h, 0, 0, () => {
      const L = 7.2, D = 1.5, n = 4, w = (2 * L) / n, y = 4.2;
      if (!near) { p.ink(DEEP).box(-L, L, 0, y, -0.5, 0.5, "dulr"); bangla(L, D, y - 0.2, 2, 0.8, 1.3, TILE); return; }
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { const gs = Array.from({ length: n }, (_, i) => scallop(-L + (i + 0.5) * w, w - 0.5, 2.5, 2.5, 1.2, 5, 2)); p.ink(MARBLE, M.block); wall(p, -L, L, 2.5, y, gs, D); p.ink(WARM, M.block); for (const g of gs) reveal(p, g, D - 0.4, D, false); for (let i = 0; i <= n; i++) post(-L + 0.16 + (i * (2 * L - 0.32)) / n, 0, D - 0.2, 2.55, 0.17); });
      for (const e of [-1, 1]) p.at(e * L, 0, 0, (e * PI) / 2, () => p.ink(MARBLE, M.block).face(-D, D, 2.5, y, 0));
      bangla(L, D, y - 0.1, 2.1, 0.85, 1.3, TILE);
    });
    if (near) p.shine(-7.8, 0, 3.4, 8, 1, 1).shine(7.8, 0, 3.4, 8, 1, 1).shine(-7.8, 0, -3.6, 9, 1.1, 1).shine(7.8, 0, -3.6, 9, 1.1, 1);
    // Slim round towers either side, taller than the roof between them.
    for (const e of [-1, 1]) { const x = e * (W + 0.5); p.ink(MARBLE, M.block).lathe([[1.7, 0], [1.7, 1], [1.4, 1.3], [1.4, h + 2.6], [1.9, h + 3], [1.9, h + 3.3]], x, 0, 0, fine ? 8 : near ? 6 : 4, false, PI / 8); if (near) { p.ink(TILE); for (const y of [5.4, h - 1]) p.lathe([[1.44, y], [1.44, y + 0.8]], x, 0, 0, fine ? 8 : 6, false, PI / 8); } kiosk(x, h + 3.3, 0, 1.45); }
  }
  /** The tower beside the door. Its top is a cage of pierced stone with the lamp inside. */
  function tower(x: number, z: number) {
    const n = fine ? 8 : near ? 6 : 4, a = PI / n, y = 14.6;
    p.ink(MARBLE, M.block).lathe([[3, 0], [3, 1], [2.6, 1.3], [2.6, y - 0.9], [3.3, y - 0.3], [3.3, y]], x, 0, z, n, false, a);
    p.ink(DEEP, M.jali, { phase: 40, glow: 0.4 }).lathe([[2.1, y], [2.1, y + 5.2]], x, 0, z, n, false, a);
    p.ink(MARBLE, M.block).lathe([[2.2, y + 5.1], [3, y + 5.4], [3, y + 5.7], [2.2, y + 6]], x, 0, z, n, false, a);
    dome(p, x, y + 5.9, z, 2.15, TILE, MARBLE, d, true);
    p.shine(x, 0, z + 3, 9, 1, 1);
    if (!near) return;
    p.ink(TILE); for (const h of [4.9, 10.4]) p.lathe([[2.65, h], [2.65, h + 1.1]], x, 0, z, n, false, a); p.ink(GOLD); for (const h of [4.75, 6, 10.25, 11.5]) p.lathe([[2.74, h], [2.74, h + 0.14]], x, 0, z, n, false, a);
    p.ink(MARBLE); for (let i = 0; i < n; i++) { const q = a + (i / n) * 2 * PI; p.box(x + sin(q) * 2.2 - 0.14, x + sin(q) * 2.2 + 0.14, y, y + 5.2, z + cos(q) * 2.2 - 0.14, z + cos(q) * 2.2 + 0.14, "udb"); }
    // Slits of light that climb with the stair.
    for (let i = 0; i < 4; i++) p.at(x, 0, z, (i - 1) * (PI / 4), () => glaze(-0.3, 0.3, 2.3 + i * 2.2 + (i > 1 ? 0.8 : 0), 4 + i * 2.2 + (i > 1 ? 0.8 : 0), 2.6 * cos(a) + 0.04, 66 + 35 * (i % 3), 1, 2));
  }
  /** Three arched garage doors on the left of the court, with a roof garden over them. */
  function stable() {
    const x0 = -36, x1 = -17.6, h = 6.3, z = 8;
    garage(p, d, -26.8, 0, z, [{ w: 4.9, style: "carriage", open: true }, { w: 4.9, style: "carriage" }, { w: 4.9, style: "carriage", open: true }], { h: 4.9, gap: 0.95, arch: "ogee", rise: 1.3, paint: WOOD, trim: MARBLE, inside: CEIL, deep: 11.4, wall: [x0, x1, h, MARBLE, M.block], seed: 4 });
    p.at(x0, 0, 2, -PI / 2, () => p.ink(MARBLE, M.block).face(-6, 6, 0, h, 0)); p.at((x0 + x1) / 2, 0, -4, PI, () => { p.ink(MARBLE, M.block).face(-9.2, 9.2, 0, h, 0); for (const x of [-6, 0, 6]) light(x, 0.9, 2.4, 2, 1.3, 0, 101); });
    p.ink(PAVE, M.paving).slab(x0, x1, -4, z, h + 0.03); if (near) { p.ink(TILE, M.paving); star((x0 + x1) / 2, 2, 3.6, h + 0.05); p.ink(GOLD, M.paving); star((x0 + x1) / 2, 2, 1.8, h + 0.07); }
    if (near) { frieze(x0, x1, h - 0.85, 0.5, z); climber(p, x0 + 0.4, x1 - 4.6, h - 1.5, h + 1.3, z + 0.25, d, { hue: ["rose", "white"], seed: 6, deep: 0.7, over: 0.4, hang: 1 }); }
    parapet(x0, x1, h, z); p.at(x0, 0, 2, -PI / 2, () => parapet(-6, 6, h, 0));
  }

  /* ---- outside ---- */
  function terrace() {
    const E = -36.7;
    for (const [a, b] of [[-9.7, -3.8], [19.8, 35.6]] as const) { p.ink(MARBLE, M.block).box(a, b, 0, 0.5, E, -29.5, "d"); p.ink(PAVE, M.paving).slab(a, b, E, -29.5, 0.51); if (near) { p.ink(DEEP).box(a, b, 0.16, 0.34, -29.5, -29.44, "blr"); p.ink(MARBLE, M.block).box((a + b) / 2 - 1.4, (a + b) / 2 + 1.4, 0, 0.26, -29.5, -28.9, "db"); } }
    // The canal runs the whole length of the house and spills into the pool on the edge.
    const level = pool(p, AX - 2.5, AX + 2.5, -28.6, -0.6, 0, d, { rim: MARBLE, tile: TILE, lip: 0.5, over: "b", hue: 3, edge: 0.6 }), low = pool(p, -3, 19, -37.5, -28.6, 0, d, { rim: MARBLE, tile: TILE, over: "b", steps: "f", hue: 3 });
    p.at(AX, 0, -37.5, PI, () => cascade(low)); if (near) p.at(AX, 0, -28.6, PI, () => p.ink(VEIL, M.cloth, { glow: 0.3, line: 1 }).quad(-2.5, low, 0.1, 2.5, low, 0.1, 2.5, level, 0, -2.5, level, 0));
    kiosk(-6.7, 0.5, -33.3, 2, 8); kiosk(31.6, 0.5, -33.1, 2.6, 8); p.shine(-6.7, 0, -33.2, 8, 1, 1).shine(31.6, 0, -33.1, 9, 1, 1);
    guard(35.4, E + 0.3, 20.4, E + 0.3, 0.5, 1); guard(-4.4, E + 0.3, -9.4, E + 0.3, 0.5, 1);
    if (!near) return;
    guard(35.4, -29.6, 35.4, E + 0.3, 0.5, 0); guard(-9.4, E + 0.3, -9.4, -29.6, 0.5, 0); guard(-9.4, -30.2, -35.6, -30.2, 0, 2);
    sofas(p, d, out, 25, 0.51, -33, 0, { w: 6, sides: "both", cloth: C.cream, base: DOOR, pillows: [ROSE, TILE, GOLD], table: "stone", people: 2, seed: 4 });
  }
  /** The city side of the pool: three sheets of water between rows of small niches that hold lamps, as in the old gardens of Lahore. They fall into a trough. */
  function cascade(top: number) {
    const W = 11.9, low = -3.9, n = 7, w = (2 * W) / n;
    p.ink(DEEP).face(-W, W, low - 0.4, top - 0.06, 0); p.ink(WARM, M.block).face(-W, W, -10, low - 1.1, 0.6); p.at(0, 0, 0, 0, () => p.ink(MARBLE, M.block).box(-W, W, low - 1.1, low + 0.35, 1.7, 2.2, "b").box(-W, W, top - 0.2, top - 0.02, -0.4, 0.16, "bd"));
    p.ink(WATER, M.water, { line: 1 }).slab(-W, W, 0, 1.75, low); for (const e of [-1, 1]) p.at(e * W, 0, 0, (e * PI) / 2, () => { const face = (a: number, b: number, y0: number, y1: number) => p.face(e > 0 ? a : -b, e > 0 ? b : -a, y0, y1, 0); p.ink(MARBLE, M.block); face(-2.2, 4, low - 1.1, low + 0.35); p.ink(DEEP); face(0, 4, low + 0.35, top - 0.02); });
    for (let i = 0; i < n; i++) {
      const x = -W + (i + 0.5) * w, wet = i % 2 === 1;
      if (wet) {
        p.ink(VEIL, M.cloth, { glow: 0.45, line: 1 }).quad(x - 1.2, low, 0.5, x + 1.2, low, 0.5, x + 1.1, top, 0.06, x - 1.1, top, 0.06, [0, 0, 5, 0, 5, 4, 0, 4]);
        if (fine) { p.ink(FOAM, M.paint, { glow: 0.5, line: 0 }); for (let k = 0; k < 5; k++) { const X = x - 0.9 + k * 0.45, a = low + 0.5 + ((k * 7) % 5) * 0.3, b = top - 0.5 - ((k * 3) % 4) * 0.3, z = (y: number) => 0.09 + (0.44 * (top - y)) / (top - low); p.quad(X - 0.04, a, z(a), X + 0.04, a, z(a), X + 0.02, b, z(b), X - 0.02, b, z(b)); } for (let k = 0; k < 4; k++) p.lathe([[0.3, 0], [0.02, 0.22]], x - 0.9 + k * 0.6, low, 0.62, 5, false); }
      } else if (near) for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const X = x + (k - 1) * 0.98, y = low + 0.75 + r * 1.6, a: Pt[] = [[X - 0.31, y], [X + 0.31, y], [X + 0.31, y + 0.7], [X, y + 1.14], [X - 0.31, y + 0.7]]; p.ink(MARBLE, M.paint, { line: 1 }).flat(a.map(([u, v]): Pt => [X + (u - X) * 1.4, y + 0.45 + (v - y - 0.45) * 1.28]), 0.03); p.ink(C.amber, M.lamp, { phase: 8, line: 1 }).flat(a, 0.05); }
      if (fine && i) p.ink(MARBLE, M.block).box(-W + i * w - 0.14, -W + i * w + 0.14, low, top - 0.2, 0, 0.14, "bud");
    }
    p.shine(0, low, 1, 9, 0.8, 3);
  }
  /** Four beds of roses round a fountain, on the line of the canal. */
  function roses() {
    // A star of water with a gold lotus in the middle and one thin jet.
    const ring = (r: number): Pt[] => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, k = i % 2 ? r * 0.72 : r; return [AX + sin(a) * k, 20.6 + cos(a) * k]; });
    slabOf(p.ink(MARBLE, M.block), ring(2.9), 0, 0.56); paved(p.ink(TILE), ring(2.45), 0.575); paved(p.ink(WATER, M.water, { line: 1 }), ring(2.2), 0.59); p.shine(AX, 0, 20.6, 7, 1, 3);
    p.ink(GOLD).lathe([[0.3, 0.5], [0.85, 0.95], [0.5, 0.98], [0.2, 0.9], [0.1, 1.3]], AX, 0, 20.6, fine ? 9 : 5, fine); p.ink(FOAM, M.paint, { glow: 0.35, line: 1 }).lathe([[0.05, 1.2], [0.1, 2.4], [0.2, 3.1], [0.02, 3.6]], AX, 0, 20.6, 5, true);
    if (fine) { p.ink(FOAM, M.paint, { glow: 0.35, line: 0 }); for (let j = 0; j < 8; j++) { const a = (j / 8) * 2 * PI, at = (t: number): V3 => [AX + sin(a) * (2.1 - 1.5 * t), 0.6 + 5.2 * t * (1 - t), 20.6 + cos(a) * (2.1 - 1.5 * t)]; for (let k = 0; k < 4; k++) p.rod(...at(k / 4), ...at((k + 1) / 4), 0.032); } }
    for (const e of [-1, 1]) for (const f of [-1, 1]) {
      const x0 = e < 0 ? -6 : AX + 3.6, x1 = e < 0 ? AX - 3.6 : 34.4, z = 20.6 + f * 3.8, k = (e + 1) + (f + 1) / 2, bloom = [C.crimson, C.cream, C.rose, C.mustard][k]!;
      p.ink(C.dark, M.leaf).box(x0, x1, 0, 0.75, z - 2.2, z + 2.2, "d"); p.ink(bloom, M.bloom, { line: 1 }).box(x0 + 0.6, x1 - 0.6, 0.7, 1.15, z - 1.6, z + 1.6, "d");
    }
  }
  /** The orchard left of the house: grass, a path of slabs and a summer house under a bent roof that looks out over the city. */
  function garden() {
    p.ink(C.leaf, M.lawn).slab(-35.4, -15, -29.4, -4.6, 0.045); hedge(p, [[-35.2, 7.6], [-35.2, 26.6]], 1.1, 1.5, d, { paint: C.dark });
    p.ink(PAVE, M.paving); for (let i = 0; i < 7; i++) p.at(-20 - i * 1.15, 0, -6.6 - i * 2.05, 0.4 + (i % 3) * 0.12, () => p.slab(-0.9, 0.9, -0.7, 0.7, 0.075));
    p.at(-28.4, 0, -24.4, 0, () => {
      const L = 4.4, D = 2.7, y = 0.5, h = 4.1;
      p.ink(MARBLE, M.block).box(-L - 0.9, L + 0.9, 0, y, -D - 0.9, D + 0.9, "d");
      for (const e of [-1, 1]) for (const f of fine ? [-1, -0.33, 0.33, 1] : [-1, 1]) { post(f * L, y, e * D, h - 0.3, 0.19); if (fine && f < 1) { const a = f * L + 0.2, b = a + L * 0.66 - 0.4; p.ink(MARBLE).at(0, 0, e * D, e < 0 ? PI : 0, () => p.flat([[-b * (e < 0 ? 1 : -1), y + h - 0.3], [-a * (e < 0 ? 1 : -1), y + h - 0.3], [-a * (e < 0 ? 1 : -1), y + h - 1.4], [-((a + b) / 2) * (e < 0 ? 1 : -1), y + h - 0.6], [-b * (e < 0 ? 1 : -1), y + h - 1.4]], 0.02)); } }
      p.ink(MARBLE, M.block).box(-L - 0.2, L + 0.2, y + h - 0.4, y + h, -D - 0.2, D + 0.2, "ud"); p.at(0, y + h, 0, 0, () => bangla(L, D, -0.1, 1.9, 0.9, 1, TILE));
      p.shine(0, 0, 0, 8, 1, 1); if (fine) { lamp(0, y + h + 0.6, 0, 1.6, 1.3); p.ink(ROSE, M.cloth).box(-3.2, 3.2, y, y + 0.09, -1.9, 1.5, "d"); for (const x of [-2.2, 0, 2.2]) p.ink([GOLD, TILE, C.cream][round(x / 2.2) + 1]!, M.cloth).rod(x - 0.7, y + 0.34, 1.2, x + 0.7, y + 0.34, 1.2, 0.26); }
    });
  }
  function people() {
    for (const [x, y, z, yaw, k, pose, look] of [[AX - 1.2, 0.03, 15.2, 0.5, 1, 2, "dupatta"], [AX + 0.4, 0.03, 15.8, -2.2, 2, 2, "kameez"], [15, 0.03, 16.1, 0.3, 3, 7, "worker"], [4.4, 0.03, -9, 1.5, 4, 5, "elder"], [-6.7, 1, -33.6, PI, 5, 8, "braid"], [31.4, 1.1, -33.8, 2.7, 6, 3, "youth"], [21.4, 0.03, -27, -1.2, 7, 0, "child"], [-24, 0.03, 13.4, 0.6, 8, 4, "office"], [-29.6, 0.5, -23.4, 2.6, 9, 1, "sadri"], [-27.4, 0.5, -23.2, -2.8, 10, 1, "dupatta"]] as const) person(p, out, x, y, z, yaw, k * 47 + 11, pose, look);
  }
};
