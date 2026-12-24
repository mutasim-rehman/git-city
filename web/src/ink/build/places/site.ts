import { MURAL_PAINTS as P, mural, oval, soft } from "../murals";
import { C, CLOTH, M, PI, abs, board, box, circle, cos, cut, festoon, floor, framed, hole, max, min, paved, person, poster, reveal, rnd, ropeBed, round, seen, sin, spread, swan, tube, wall, type Draw, type Press, type Pt, type V3 } from "./kit";

/**
 * Margalla Heights, phase two. A concrete frame climbs in steps out of a cage of bamboo
 * lashed with rope. Bricklayers follow it up, pan carriers feed them, and along the
 * street a painter has already finished the whole tower on the hoarding.
 */
const CONC = seen("#d3c3a8"), WET = seen("#b3a288"), BAMBOO = seen("#dcab52"), ROPE = seen("#6b4632"), NET = seen("#3f7f5c"), YELLOW = seen("#ecb238"), STEEL = seen("#b0552f"), DUST = seen("#cfa577"), MUD = seen("#a9805a"), SAND = seen("#d9ae72"), GRAVEL = seen("#a99c8e"), SOIL = seen("#8a5f45"), TIN = seen("#8fa9a4");
/** Column lines, and how many slabs each bay has so far. */
const X = [-36, -28, -20, -12, -4, 4, 12, 20], Z = [-34, -26, -18, -10], FLOORS = [4, 4, 5, 5, 6, 7, 7], FRONT = -9.1;
/** Top of slab k. */
const up = (k: number) => (k ? 6.2 + (k - 1) * 4.5 : 0.08);
/** What fills each bay of the front, floor by floor: w windows, d a door, h half built, p props under fresh concrete, s the stair, o open. */
const FILL = ["wdwsoww", "wwwswwo", "wwhswwh", "hwwshwo", "..hspwh", "....php", ".....pp"];
/** Where the tower crane stands and how high its jib turns. */
export const MAST = { x: 31, y: 44.6, z: -20 };

export const site: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  frame();
  scaffold();
  mast();
  fence();
  if (!near) return;
  gate();
  yard();
  if (fine) crowd();

  function ground() {
    p.ink(DUST, M.earth); spread(p, -59, 59, -39, 40, 0.04);
    p.ink(WET, M.yard); spread(p, -37.4, 21.4, -35.4, -8.6, 0.07);
    if (!near) return;
    // Where the lorries turn: two ruts, and rain standing in them.
    p.ink(MUD, M.earth, { line: 0 }); track([[0, 40], [0, 30], [2, 20], [8, 12], [18, 8]], 3.6, 0.055); track([[0, 30], [-4, 20], [-14, 14], [-28, 13]], 3.2, 0.058);
    p.ink(seen("#2a7078"), M.water, { line: 1 });
    for (const [x, z, w, h, t] of [[-1.6, 27, 3.4, 1.3, 0.3], [4.6, 17.6, 2.4, 0.9, -0.4], [-9, 18.4, 2.2, 0.8, 0.2], [27, 14, 2, 0.8, 0]] as const) paved(p, Array.from({ length: 11 }, (_, i): Pt => { const a = (i / 11) * 2 * PI, r = 1 + 0.2 * sin(i * 2.6 + x); return [x + (cos(a) * w * cos(t) - sin(a) * h * sin(t)) * r, z + (cos(a) * w * sin(t) + sin(a) * h * cos(t)) * r]; }), 0.075);
  }
  /** A strip of ground that follows a line. */
  function track(line: Pt[], w: number, y: number) {
    const side = (i: number): [Pt, Pt] => { const [ax, az] = line[max(0, i - 1)]!, [bx, bz] = line[min(line.length - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az), nx = ((bz - az) / l) * w, nz = (-(bx - ax) / l) * w, [x, z] = line[i]!; return [[x + nx, z + nz], [x - nx, z - nz]]; };
    for (let i = 0; i < line.length - 1; i++) { const [a, b] = side(i), [c, e] = side(i + 1); p.quad(a[0], y, a[1], c[0], y, c[1], e[0], y, e[1], b[0], y, b[1]); }
  }

  /* ---- the building ---- */
  function frame() {
    for (let k = 1; k <= 7; k++) {
      const x0 = X[FLOORS.findIndex((n) => n >= k)]! - 0.9, y = up(k);
      p.ink(CONC, M.plaster, { phase: 140 }).box(x0, 20.9, y - 0.46, y, -34.9, FRONT, "d");
      p.ink(k === 7 ? C.pale : CONC, k === 7 ? M.plank : M.paint, { hollow: 0.1 }).slab(x0, 20.9, -34.9, FRONT, y - 0.46, true);
      if (near) { p.ink(CONC, M.paint).box(x0 + 0.5, 20.4, y - 0.98, y - 0.46, -10.3, -9.7, "u"); if (fine) p.box(x0 + 0.5, 20.4, y - 0.98, y - 0.46, -18.3, -17.7, "u"); }
    }
    X.forEach((x, i) => {
      const n = max(FLOORS[i - 1] ?? 0, FLOORS[i] ?? 0);
      Z.forEach((z, j) => {
        if (!near && j % 3) return;
        p.ink(CONC, M.paint); box(p, x, 0, z, 0.82, up(n) - 0.2, 0.82, "ud");
        // Bars left standing for the floor nobody has paid for yet.
        if (fine) { const r = rnd(i * 7 + j * 31 + 5), m = j === 3 ? 5 : 3; p.ink(STEEL, M.iron, { line: 1 }); for (let q = 0; q < m; q++) { const a = (q / m) * 2 * PI + 0.7, u = x + cos(a) * 0.28, v = z + sin(a) * 0.28; p.rod(u, up(n), v, u + (r() - 0.5) * 0.3, up(n) + 1.5 + r() * 0.8, v + (r() - 0.5) * 0.3, 0.035); } }
      });
    });
    FILL.forEach((row, f) => [...row].forEach((kind, i) => { if (f < FLOORS[i]!) p.at((X[i]! + X[i + 1]!) / 2, up(f), -9.72, 0, () => fill(kind, f, i * 3 + f * 5, true)); }));
    for (let f = 0; f < 7; f++) for (let i = 0; i < 7; i++) if (f < FLOORS[i]! && FILL[f]![i] !== "s") { const lit = (f * 5 + i * 3) % 7 < 3; p.ink((f + i) % 3 ? CONC : C.brick, (f + i) % 3 ? M.plaster : M.brick, { phase: 140, hollow: lit ? 0.24 : 0.42, glow: lit ? 0.62 : 0 }).face(X[i]!, X[i + 1]!, up(f), up(f + 1) - 0.46, -17.6); }
    // The two ends, and the steps that face the evening sun.
    for (let f = 0; f < 7; f++) for (let j = 0; j < 3; j++) {
      const z = (Z[j]! + Z[j + 1]!) / 2, i0 = FLOORS.findIndex((n) => n > f);
      p.at(X[i0]! - 0.28, up(f), z, -PI / 2, () => fill(f > 3 ? (j === 1 ? "h" : f === 6 ? "p" : "w") : f === 3 && j < 2 ? "h" : "w", f, f * 7 + j));
      if (f < 5) p.at(20.28, up(f), z, PI / 2, () => fill(f === 4 ? (j ? "h" : "w") : f === 0 && j === 2 ? "d" : "w", f, f * 5 + j + 2));
    }
    // The back, towards the water.
    for (let f = 0; f < 5; f++) for (let i = 0; i < 7; i++) if (f < FLOORS[i]! - 1) p.at((X[i]! + X[i + 1]!) / 2, up(f), -34.28, PI, () => fill((f * 3 + i) % 5 ? "w" : "h", f, f + i * 3));
  }

  /** One bay between two columns, 7.2 wide. */
  function fill(kind: string, f: number, seed: number, front = false) {
    const h = (f ? 4.5 : 6.12) - 0.96, W = 3.6, red = seed % 4 === 1 ? C.rust : C.brick, glow = front ? max(0, 0.5 - f * 0.1) : 0;
    if (kind === "o" || kind === "." || kind === "s") return;
    if (!near) { if (kind !== "p") p.ink(red, M.brick, { glow }).face(-W, W, 0, kind === "h" ? h * 0.55 : h, 0); return; }
    if (kind === "p") {
      // Props under a floor that is still wet.
      for (let i = 0; i < (fine ? 6 : 4); i++) { const x = -3 + (i * 6) / (fine ? 5 : 3); p.ink(i % 2 ? C.orange : BAMBOO, M.iron, { line: 1 }).rod(x, 0, -0.6 - (i % 2) * 1.6, x + 0.14, h + 0.5, -0.6 - (i % 2) * 1.6, 0.075); }
      return;
    }
    if (kind === "h") {
      // Half a wall, toothed where the next row will start.
      const r = rnd(seed + 3), o: Pt[] = [[-W, 0], [W, 0]], n = 9;
      for (let i = 0; i <= n; i++) { const x = W - (2 * W * i) / n, y = h * (0.28 + 0.5 * (seed % 2 ? i / n : 1 - i / n)) + (r() - 0.4) * 0.5; if (i) o.push([x, o[o.length - 1]![1]]); if (i < n) o.push([x, max(0.4, min(h - 0.2, y))]); }
      p.ink(red, M.brick, { glow }); if (fine) cut(p, o, -0.34, 0); else p.flat(o, 0);
      return;
    }
    const holes = kind === "d" ? [hole("flat", 0, 3, 0, 3.7, 0)] : f ? [-1, 1].map((e) => hole("flat", e * 1.8, 1.9, 0.95, 3.05, 0)) : [-1, 1].map((e) => hole("flat", e * 1.8, 2.1, 1.2, 4, 0));
    p.ink(red, M.brick, { glow });
    if (!fine) { p.face(-W, W, 0, h, 0); for (const g of holes) p.ink(C.ink, M.paint, { hollow: 0.4 }).face(g.x - g.w / 2, g.x + g.w / 2, g.foot, g.head[0]![1], 0.03); p.ink(CONC).face(-W, W, holes[0]!.head[0]![1], holes[0]!.head[0]![1] + 0.36, 0.05); return; }
    wall(p, -W, W, 0, h, holes, 0);
    p.ink(CONC); for (const g of holes) p.box(g.x - g.w / 2 - 0.35, g.x + g.w / 2 + 0.35, g.head[0]![1], g.head[0]![1] + 0.36, 0, 0.07, "b");
    holes.forEach((g, i) => {
      p.ink(red, M.brick, { hollow: 0.25 }); reveal(p, g, -0.34, 0, kind !== "d");
      if (kind === "d") return;
      // Some windows already have their frames, some only a sheet of plastic.
      const k = (seed * 3 + i) % 7, y = g.foot, q = g.head[0]![1];
      if (k < 2) framed(p, g.x, y, g.w - 0.1, q - y, -0.3, { trim: C.teal, wood: C.teal, cols: 2, rows: 2, phase: 12, sill: false });
      else if (k === 2) p.ink(C.hay, M.cloth, { phase: 1, hollow: 0.1 }).face(g.x - g.w / 2, g.x + g.w / 2, y, q, -0.2);
    });
  }

  /** The stair climbs behind the open bay, so people on it are seen from the street. */
  function stairs() {
    const x0 = X[3]! + 0.9, x1 = X[4]! - 0.9;
    for (let f = 0; f < 5; f++) {
      const a = up(f), b = up(f + 1), e = f % 2 ? -1 : 1, u = e > 0 ? x0 : x1, v = e > 0 ? x1 : x0, n = fine ? 9 : 1;
      p.ink(CONC, M.paint);
      // The underside, then the treads.
      const lo: V3[] = [[u, a - 0.35, -11], [v, b - 0.35, -11], [v, b - 0.35, -13], [u, a - 0.35, -13]];
      if (e > 0) p.quad(...lo[3]!, ...lo[2]!, ...lo[1]!, ...lo[0]!); else p.quad(...lo[0]!, ...lo[1]!, ...lo[2]!, ...lo[3]!);
      if (n === 1) { if (e > 0) p.quad(u, a, -11, v, b, -11, v, b, -13, u, a, -13).quad(u, a - 0.35, -11, v, b - 0.35, -11, v, b, -11, u, a, -11); else p.quad(v, b, -11, u, a, -11, u, a, -13, v, b, -13).quad(v, b - 0.35, -11, u, a - 0.35, -11, u, a, -11, v, b, -11); }
      else for (let i = 0; i < n; i++) { const s = u + ((v - u) * i) / n, t = u + ((v - u) * (i + 1)) / n, y = a + ((b - a) * (i + 1)) / n; p.box(min(s, t), max(s, t), y - 0.8, y, -13, -11, "db" + (e > 0 ? "r" : "l")); }
    }
  }

  /* ---- bamboo ---- */
  function scaffold() {
    const N = 15, at = (i: number) => -38 + i * 4, r = rnd(17), tall = (x: number) => { const i = X.findIndex((v) => v > x) - 1; return up(FLOORS[max(0, min(6, i < -1 ? 6 : i))]!) + 2.4; };
    if (!near) {
      // From far away the cage is a veil of thin lines over the frame.
      for (const [a, b, k] of [[-37, -20, 4], [-20, -4, 5], [-4, 4, 6], [4, 21, 7]] as const) p.ink(BAMBOO, M.iron).box(a, a + 0.24, 0, up(k) + 2, -6.6, -6.4, "ud").box(b - 0.24, b, 0, up(k) + 2, -6.6, -6.4, "ud").box(a, b, up(k) + 1, up(k) + 1.2, -6.6, -6.4, "").box(a, b, up(k - 2), up(k - 2) + 0.2, -6.6, -6.4, "");
      p.ink(NET, M.cloth, { phase: 0 }).face(4, 20, up(4), up(6), -6.3);
      return;
    }
    stairs();
    const levels: number[] = [];
    for (let k = 0; k < 8; k++) levels.push(...(k ? [up(k) - 0.12, up(k) + 1.5] : [2, 4.2]));
    const tops = Array.from({ length: N + 1 }, (_, i) => tall(at(i)) + r() * 1.6);
    p.ink(BAMBOO, M.paint, { line: 1, glow: 0.24 });
    for (let i = 0; i <= N; i++) for (const z of [-8.5, -6.4]) { const x = at(i), t = tops[i]! - (z < -7 ? 0.8 : 0), q = (r() - 0.5) * 0.3; p.rod(x + q, 0, z, x - q * 0.4, t, z + (r() - 0.5) * 0.16, 0.1); }
    // Ledgers in lengths of two bays, never quite level.
    for (const y of levels) for (let i = 0; i < N; i += 2) {
      const j = min(N, i + 2); if (min(tops[i]!, tops[j]!) < y + 0.2) continue;
      const a = at(i) - 0.5 - r() * 0.4, b = at(j) + 0.5 + r() * 0.4;
      p.rod(a, y + (r() - 0.5) * 0.22, -6.28, b, y + (r() - 0.5) * 0.22, -6.28, 0.085);
      if (fine && levels.indexOf(y) % 2 === 0) p.rod(a, y, -8.4, b, y, -8.4, 0.08);
    }
    // Long braces that cross the whole face.
    for (const [a, b, u, v] of [[-38, 0, -26, 11], [-26, 0, -38, 11], [-22, 0, -8, 13], [-10, 4, -22, 17.4], [2, 0, 16, 13], [16, 8, 4, 21], [22, 14, 8, 28.6], [6, 20, 20, 33], [-38, 9, -28, 20]] as const) p.rod(a, b, -6.14, u, v, -6.14, 0.085);
    // Rope round every joint.
    if (fine) { p.ink(ROPE, M.paint, { line: 1 }); for (let i = 0; i <= N; i++) for (const y of levels) if (tops[i]! > y + 0.2) p.box(at(i) - 0.15, at(i) + 0.15, y - 0.16, y + 0.16, -6.3, -6.12, "udb"); }
    // Plank decks where people work.
    for (const [k, a, b] of [[1, -38, -22], [1, -6, 21], [2, -30, -12.5], [2, 2, 21], [3, -37, -20], [3, -3, 9], [4, -29, -12.5], [4, 0, 21], [5, -20, -4], [5, 6, 21], [6, -4, 8], [7, 4, 21]] as const) { p.ink(C.pale, M.plank).box(a, b, up(k) - 0.04, up(k) + 0.08, -8.3, -6.5, ""); if (fine) { p.ink(BAMBOO, M.paint, { line: 1 }); for (let x = at(round((a + 38) / 4)); x <= b; x += 4) p.rod(x, up(k) - 0.14, -9, x, up(k) - 0.14, -5.9, 0.07); } }
    nets();
    hoist();
    if (!fine) return;
    // Ladders, tied on where there is room.
    for (const [x, k, e] of [[-24, 0, 1], [10, 1, -1], [-32, 2, 1], [16, 4, -1]] as const) { const a = up(k), b = up(k + 1) + 0.9, X1 = x + e * 1.5; p.ink(C.wood, M.paint, { line: 1 }); for (const o of [-0.34, 0.34]) p.rod(x + o, a, -6.0, X1 + o, b, -6.5, 0.055); for (let i = 1; i < 10; i++) { const t = i / 10, X0 = x + (X1 - x) * t, y = a + (b - a) * t; p.rod(X0 - 0.36, y, -6 - 0.5 * t, X0 + 0.36, y, -6 - 0.5 * t, 0.035); } }
    // Lamps for the late shift, a line of washing and a flag for the topping out.
    festoon(p, [-38, up(2) + 1.1, -6], [-4, up(2) + 1.1, -6], 0.7, 16, d); festoon(p, [-4, up(4) + 1.1, -6], [21, up(4) + 1.1, -6], 0.7, 12, d);
    for (let i = 0; i < 5; i++) p.ink(CLOTH[(i * 3 + 1) % 8]!, M.cloth).at(-35 + i * 1.7, up(3) + 0.2, -6.08, 0.1 * (i % 2), () => p.box(-0.55, 0.55, 0, 1.15 + (i % 2) * 0.3, 0, 0.06, ""));
  }
  /** Green nets, hung to catch what falls. */
  function nets() {
    const tones = [NET, seen("#36704f"), seen("#4a8b63")];
    for (const [a, b, lo, hi] of [[6, 21.6, up(5) - 0.6, up(7) - 0.4], [-38.2, -28, up(1) - 0.4, up(3) - 0.2], [-12, -4, up(3) - 0.6, up(5) + 0.4]] as const) {
      const n = round((b - a) / (fine ? 1 : 2.6)), X = (i: number) => a + ((b - a) * i) / n, z = (i: number) => -5.94 + (i % 2 ? 0.2 : 0), top = (i: number) => hi - 0.42 * abs(sin(((X(i) + 38) / 4) * PI)), low = (i: number) => lo + 0.5 * abs(sin(X(i) * 1.9 + a)) + (i === n ? 0.7 : 0);
      for (let i = 0; i < n; i++) p.ink(tones[(i * 5 + round(a + 40)) % 3]!, M.jali, { phase: 6 }).quad(X(i), low(i), z(i), X(i + 1), low(i + 1), z(i + 1), X(i + 1), top(i + 1), z(i + 1), X(i), top(i), z(i)).quad(X(i + 1), low(i + 1), z(i + 1) - 0.02, X(i), low(i), z(i) - 0.02, X(i), top(i), z(i) - 0.02, X(i + 1), top(i + 1), z(i + 1) - 0.02);
    }
    const net = (a: V3, b: V3, c: V3, e: V3) => { p.ink(NET, M.jali, { phase: 6 }).quad(...a, ...b, ...c, ...e).quad(...b, ...a, ...e, ...c); };
    // One lies out over the yard like a shelf.
    for (let i = 0; i < 5; i++) { const a = -26 + i * 6, b = a + 6, s = (x: number) => 0.5 * sin(((x + 26) / 30) * PI * 5) ** 2; net([a, up(1) + 0.5 - s(a), -2.9], [b, up(1) + 0.5 - s(b), -2.9], [b, up(1) - 0.3, -6.3], [a, up(1) - 0.3, -6.3]); }
    p.ink(BAMBOO, M.paint, { line: 1 }).rod(-26.6, up(1) + 0.5, -2.9, -10.8, up(1) + 0.5, -2.9, 0.08).rod(-11.2, up(1) + 0.5, -2.9, 4.6, up(1) + 0.5, -2.9, 0.08); for (let i = 0; i <= 5; i++) p.rod(-26 + i * 6, up(1) - 1.8, -6.3, -26 + i * 6, up(1) + 0.7, -2.8, 0.08);
  }
  /** The goods lift: a ladder of steel with a cage full of bricks half way up. */
  function hoist() {
    const x = 23.4, z = -10.6, H = up(7) + 5, q = 1.1;
    p.ink(C.crimson, M.iron); for (const u of [-q, q]) for (const v of [-q, q]) p.box(x + u - 0.08, x + u + 0.08, 0, H, z + v - 0.08, z + v + 0.08, "ud");
    p.ink(C.crimson, M.iron, { line: 1 }); const n = fine ? 16 : 8;
    for (let i = 0; i < n; i++) { const a = (H * i) / n, b = (H * (i + 1)) / n, e = i % 2 ? 1 : -1; p.rod(x - q * e, a, z + q, x + q * e, b, z + q, 0.05); if (fine) p.rod(x + q, a, z - q * e, x + q, b, z + q * e, 0.05).rod(x - q, a, z - q * e, x - q, b, z + q * e, 0.05); p.rod(x - q, b, z + q, x + q, b, z + q, 0.05); }
    p.ink(YELLOW, M.iron).box(x - q - 0.3, x + q + 0.3, H, H + 0.4, z - q - 0.3, z + q + 0.3, "");
    const y = up(3) + 0.4; p.ink(C.orange, M.slat).box(x - 0.95, x + 0.95, y, y + 1.1, z + q + 0.1, z + q + 1.9, "ub"); p.ink(C.orange).box(x - 1, x + 1, y + 2.9, y + 3.05, z + q + 0.1, z + q + 1.9, ""); for (const e of [-0.95, 0.95]) p.rod(x + e, y, z + q + 1.85, x + e, y + 2.9, z + q + 1.85, 0.05); p.ink(C.brick, M.brick).box(x - 0.8, x + 0.1, y, y + 0.8, z + q + 0.3, z + q + 1.6, "db");
    if (fine) { person(p, out, x + 0.5, y + 0.06, z + q + 1.1, 0.2, 77, 4, "worker"); p.ink(C.ink, M.iron, { line: 0 }).rod(x, y + 3, z + q + 1, x, H, z + q + 1, 0.03); }
  }

  /** The lattice mast of the tower crane. The arm on top turns, so it is drawn on its own. */
  function mast() {
    const { x, z, y: H } = MAST, q = 1.15, n = fine ? 20 : 10;
    p.ink(CONC, M.block).box(x - 3.4, x + 3.4, 0, 1.3, z - 3.4, z + 3.4, "d");
    p.ink(YELLOW, M.iron);
    if (!near) return void p.ink(YELLOW, M.slat).box(x - q, x + q, 1.3, H, z - q, z + q, "ud");
    for (const u of [-q, q]) for (const v of [-q, q]) p.box(x + u - 0.13, x + u + 0.13, 1.3, H, z + v - 0.13, z + v + 0.13, "ud");
    p.ink(YELLOW, M.iron, { line: 1 });
    p.at(x, 0, z, 0, () => { for (let k = 0; k < 4; k++) p.at(0, 0, 0, (k * PI) / 2, () => { for (let i = 0; i < n; i++) { const a = 1.3 + ((H - 1.3) * i) / n, b = 1.3 + ((H - 1.3) * (i + 1)) / n, e = (i + k) % 2 ? 1 : -1; p.rod(-q * e, a, q, q * e, b, q, 0.065); if (fine || i % 2) p.rod(-q, b, q, q, b, q, 0.055); } }); });
    // Black and yellow round the foot, and a fence.
    for (let i = 0; i < 6; i++) p.ink(i % 2 ? C.ink : YELLOW).face(x - 3.4 + i * 1.133, x - 3.4 + (i + 1) * 1.133, 0.5, 1.1, z + 3.42);
  }

  /* ---- the street side ---- */
  function fence() {
    const z = 38.4;
    const paints = [TIN, C.teal, TIN, C.rust, seen("#c7a35c"), TIN, C.indigo, TIN];
    if (!near) {
      // From down the street: sheets of different colours, and the paintings in a few big shapes.
      for (const e of [-1, 1]) {
        p.ink(C.wood).box(e < 0 ? -28 : 10.4, e < 0 ? -10.4 : 28, 0, 6.6, z - 0.3, z, "d");
        for (let i = 0; i < 10; i++) { const x = e * (29.6 + i * 3); p.ink(paints[(i * 5 + (e > 0 ? 3 : 0)) % 8]!, M.tin).box(x - 1.5, x + 1.5, 0, 2.9 + ((i * 7) % 5) * 0.12, z - 0.2, z - 0.05, "dlr"); }
      }
      p.ink(P.teal).face(-27.7, -10.7, 0.5, 6.2, z + 0.05).ink(P.cream).flat(circle(-14.3, 3.9, 1.7, 10), z + 0.09).ink(P.rose).face(-27.7, -10.7, 0.5, 3.1, z + 0.13).ink(P.wine).face(-27.7, -10.7, 0.5, 2, z + 0.17);
      for (let i = 0; i < 3; i++) { const x = 13.48 + i * 5.72; p.ink([P.deep, P.teal, P.ochre][i]!).face(x - 2.7, x + 2.7, 0.5, 6.2, z + 0.05); p.ink([P.rose, P.cream, P.crimson][i]!).flat(circle(x, 3.7, 1.7, 8), z + 0.09).ink([P.gold, P.crimson, P.cream][i]!).flat(circle(x, 3.7, 0.8, 6), z + 0.13); }
      p.ink(YELLOW).box(-9, 9, 7, 9.2, z - 0.4, z, "");
      return;
    }
    p.at(-19.2, 0.35, z, 0, () => { panel(8.8, 6.1); dream(17, 5.7); });
    p.at(19.2, 0.35, z, 0, () => { panel(8.8, 6.1); for (const [i, k] of [5, 3, 7].entries()) mural(p, -5.72 + i * 5.72, 0.2, 5.5, 5.7, k, out); });
    // Then whatever was at hand: roofing sheets, old doors, film posters.
    const r = rnd(41);
    for (const e of [-1, 1]) for (let i = 0; i < 10; i++) {
      const x = e * (29.6 + i * 3), h = 2.9 + r() * 0.5, k = (i * 5 + (e > 0 ? 3 : 0)) % 8;
      p.at(x, 0, z - 0.1, (r() - 0.5) * 0.04, () => {
        if (i % 5 === 2) { p.ink([C.teal, C.wine][k % 2]!, M.plank).box(-1.5, 1.5, 0.1, h + 0.3, -0.16, 0, "d"); p.ink([C.deep, C.crimson][k % 2]!); for (const u of [-0.75, 0.75]) for (const v of [0.4, 1.8]) p.box(u - 0.5, u + 0.5, v, v + 1.1, 0, 0.05, "b"); }
        else p.ink(paints[k]!, M.tin, { phase: k }).box(-1.5, 1.5, 0.05, h, -0.08, 0, "d");
        if (fine && (i % 5 === 0 || i % 5 === 4)) for (const u of [-0.72, 0.72]) poster(p, out, 64 + ((i + (e > 0 ? 3 : 0) + (u > 0 ? 1 : 0)) % 8), u, 1.55, 0.02, 1.3, 1.85, C.cream);
      });
      p.ink(BAMBOO, M.paint, { line: 1 }).rod(x - 1.5, 0, z - 0.34, x - 1.5, h + 0.7, z - 0.34, 0.09);
    }
    for (const e of [-1, 1]) p.ink(BAMBOO, M.paint, { line: 1 }).rod(e * 28.2, 2.2, z - 0.3, e * 43, 2.3, z - 0.3, 0.07).rod(e * 43, 2.3, z - 0.3, e * 58, 2.2, z - 0.3, 0.07);
  }
  /** A timber wall for a painting: frame, coping, and props behind it. */
  function panel(w: number, h: number) {
    p.ink(C.wood, M.plank).box(-w, w, -0.35, h, -0.22, 0, "d"); p.ink(C.bark).box(-w - 0.14, w + 0.14, h, h + 0.3, -0.36, 0.3, "").box(-w - 0.14, w + 0.14, -0.35, 0.12, 0, 0.16, "bd");
    for (const e of [-1, 1]) p.box(e * w - 0.16, e * w + 0.16, -0.35, h, -0.3, 0.16, "du");
    if (fine) { p.ink(BAMBOO, M.paint, { line: 1 }); for (let i = 0; i < 5; i++) { const x = -w + 0.8 + (i * (2 * w - 1.6)) / 4; p.rod(x, -0.3, -2.6, x, h - 0.8, -0.3, 0.08).rod(x, -0.3, -0.3, x, h - 0.2, -0.3, 0.08); } }
    if (fine) for (const x of [-w * 0.66, 0, w * 0.66]) swan(p, x, h + 0.3, 0.1, C.deep, d, 1.3);
    for (const x of [-w * 0.5, w * 0.5]) p.shine(x, -0.3, 2.4, 8, 0.85, 1);
  }
  /** The tower as the painter sees it: finished, with a big sun, a red car and somebody flying a kite. */
  function dream(w: number, h: number) {
    const W = w / 2, c = (paint: string, o: Pt[], z: number) => void p.ink(paint, M.plaster, { phase: 118 }).flat(o.map(([u, v]): Pt => [max(-W, min(W, u)), max(0.16, min(h, v))]), 0.05 + z * 0.02);
    c(P.deep, [[-W, 0.16], [W, 0.16], [W, h], [-W, h]], 0);
    c(P.teal, soft([[-W, 0], [W, 0], [W, 4.4], [3, 4.9], [-3, 4.3], [-W, 4.8]], 1), 1); c(P.ochre, soft([[-W, 0], [W, 0], [W, 3.4], [4, 3.9], [-2, 3.3], [-W, 3.8]], 1), 2);
    c(P.cream, oval(4.9, 3.2, 1.75, 1.75, fine ? 22 : 12), 3); c(P.gold, oval(4.9, 3.2, 1.4, 1.4, fine ? 20 : 10), 4);
    c(P.rose, soft([[-W, 0], [W, 0], [W, 2.6], [7, 3.5], [5.6, 2.6], [3.9, 3.7], [1.8, 2.5], [-1, 3.3], [-4, 2.4], [-W, 3.2]], 1), 5);
    c(P.wine, soft([[-W, 0], [W, 0], [W, 2.0], [6.4, 2.5], [4, 1.8], [1, 2.4], [-W, 1.8]], 1), 6);
    c(P.leaf, soft([[-W, 0], [W, 0], [W, 1.2], [5, 1.5], [0, 1.1], [-W, 1.4]], 1), 7);
    // The tower climbs in steps, white as sugar, with an arch at its foot and a dome on top.
    const T: [number, number, number][] = [[-5.6, 1.5, 3.1], [-4.1, 1.6, 4.0], [-2.5, 1.7, 5.0]];
    for (const [x, t, y] of T) { c(P.cream, [[x, 0.7], [x + t, 0.7], [x + t, y], [x, y]], 8); c(P.bone, [[x + t * 0.7, 0.7], [x + t, 0.7], [x + t, y], [x + t * 0.7, y]], 9); c(P.crimson, [[x - 0.1, y], [x + t + 0.1, y], [x + t + 0.1, y + 0.16], [x - 0.1, y + 0.16]], 10); if (!fine) for (let j = 0; j < 3; j++) c(j ? P.deep : P.gold, [[x + 0.2, 1.6 + (j * (y - 1.6)) / 3], [x + t * 0.62, 1.6 + (j * (y - 1.6)) / 3], [x + t * 0.62, 2.0 + (j * (y - 1.6)) / 3], [x + 0.2, 2.0 + (j * (y - 1.6)) / 3]], 11); else for (let j = 0; j < round((y - 1.6) / 0.5); j++) for (let i = 0; i < 3; i++) c((i + j) % 4 ? P.deep : P.gold, [[x + 0.2 + i * 0.44, 1.5 + j * 0.5], [x + 0.46 + i * 0.44, 1.5 + j * 0.5], [x + 0.46 + i * 0.44, 1.78 + j * 0.5], [x + 0.2 + i * 0.44, 1.78 + j * 0.5]], 11); }
    c(P.teal, soft([[-2.3, 5.16], [-1.0, 5.16], [-1.0, 5.4], [-1.65, 5.72], [-2.3, 5.4]], 1), 10); for (const x of [-4.9, -3.3, -1.66]) c(P.wine, [[x - 0.32, 0.7], [x + 0.32, 0.7], [x + 0.32, 1.05], [x, 1.32], [x - 0.32, 1.05]], 12);
    // Trees, a road with a red car, birds, and a kite over all of it.
    for (const [x, s] of [[-7.6, 1], [-6.5, 0.7], [0.2, 0.8], [1.5, 1.1], [7.4, 0.9]] as const) { c(P.tan, [[x - 0.07, 0.5], [x + 0.07, 0.5], [x + 0.07, 1.2], [x - 0.07, 1.2]], 12); c(P.deep, soft([[x - 0.7 * s, 1.0], [x + 0.7 * s, 1.0], [x + 0.8 * s, 1.6 * s + 0.4], [x, 2.1 * s + 0.5], [x - 0.8 * s, 1.6 * s + 0.4]], 1), 13); c(P.leaf, soft([[x - 0.5 * s, 1.3], [x + 0.2 * s, 1.3], [x + 0.2 * s, 1.7 * s + 0.4], [x - 0.3 * s, 1.8 * s + 0.4]], 1), 14); }
    c(P.ink, [[-W, 0], [W, 0], [W, 0.62], [-W, 0.7]], 15); if (fine) for (let i = 0; i < 9; i++) c(P.cream, [[-8 + i * 1.9, 0.36], [-7.1 + i * 1.9, 0.36], [-7.1 + i * 1.9, 0.44], [-8 + i * 1.9, 0.44]], 16);
    c(P.crimson, soft([[2.4, 0.5], [4.9, 0.5], [4.95, 0.9], [4.3, 0.98], [3.95, 1.32], [3.1, 1.32], [2.75, 0.98], [2.3, 0.9]], 1), 17); c(P.sky, [[3.1, 0.98], [3.95, 0.98], [3.8, 1.22], [3.2, 1.22]], 18); for (const x of [2.95, 4.35]) c(P.ink, oval(x, 0.5, 0.24, 0.24, 8), 18);
    c(P.red, [[7.0, 4.5], [7.6, 5.1], [7.0, 5.5], [6.4, 5.1]], 8); c(P.gold, [[7.0, 4.8], [7.3, 5.1], [7.0, 5.3], [6.7, 5.1]], 9); if (fine) c(P.cream, [[7.0, 4.5], [7.05, 4.5], [6.2, 1.4], [6.16, 1.4]], 8);
    board(p, out, "heights", 3.6, 5.02, 0.42, 5.4, C.bark, 0.05);
  }

  function gate() {
    const z = 38.6;
    for (const e of [-1, 1]) {
      const n = 7; for (let i = 0; i < n; i++) p.ink(i % 2 ? C.ink : YELLOW).box(e * 9.6 - 0.34, e * 9.6 + 0.34, (i * 9.6) / n, ((i + 1) * 9.6) / n, z - 0.34, z + 0.34, "ud");
      p.ink(CONC, M.block); box(p, e * 9.6, 0, z, 1.3, 0.9, 1.3);
      // Tin leaves, swung in for the day.
      p.at(e * 9.1, 0, z - 0.4, e * (PI / 2 + 0.14), () => { const s = e > 0 ? 1 : -1, a = s > 0 ? 0 : -8, b = s > 0 ? 8 : 0; p.ink(C.teal, M.tin).box(a, b, 0.3, 4.6, -0.06, 0.06, ""); p.ink(C.deep); p.box(a, b, 0.24, 0.44, -0.12, 0.12, "").box(a, b, 4.5, 4.7, -0.12, 0.12, "").rod(a, 0.4, 0.12, b, 4.5, 0.12, 0.08).rod(a, 0.4, -0.12, b, 4.5, -0.12, 0.08); });
      p.shine(e * 6.4, 0, z + 1.6, 9, 1, 1);
    }
    p.ink(YELLOW, M.iron); for (const y of [6.9, 9.4]) p.box(-9.9, 9.9, y - 0.12, y + 0.12, z - 0.16, z + 0.16, "");
    p.ink(YELLOW, M.iron, { line: 1 }); for (let i = 0; i < 10; i++) p.rod(-9.6 + i * 1.92, i % 2 ? 9.4 : 6.9, z - 0.1, -9.6 + (i + 1) * 1.92, i % 2 ? 6.9 : 9.4, z - 0.1, 0.07);
    board(p, out, "heights", 0, 8.15, z + 0.18, 15.8, C.bark, 0.16); if (fine) for (const x of [-6, -2, 2, 6]) swan(p, x, 9.5, z + 0.2, C.crimson, d, 1.2);
    p.at(0, 0, z - 0.34, PI, () => { p.ink(C.wood, M.plank).face(-8.4, 8.4, 7.1, 9.2, 0); });
    // The barrier and the watchman's box.
    p.at(-8.4, 0, z - 4.6, 0, () => { p.ink(C.ink, M.iron); box(p, 0, 0, 0, 0.5, 1.2, 0.5); for (let i = 0; i < 6; i++) p.ink(i % 2 ? C.white : C.red).rod(0.36 * i, 1.1 + i * 1.02, 0, 0.36 * (i + 1), 1.1 + (i + 1) * 1.02, 0, 0.1); });
    p.at(11.6, 0, z - 4.4, -PI / 2, () => {
      p.ink(C.cream, M.plank).box(-1.2, 1.2, 0, 3.4, -1.1, 1.1, "dfu"); for (const e of [-1, 1]) p.box(e < 0 ? -1.2 : 0.7, e < 0 ? -0.7 : 1.2, 0, 3.4, 0.9, 1.1, "d"); p.ink(C.crimson).box(-1.5, 1.5, 3.4, 3.7, -1.4, 1.5, "").box(-1.26, 1.26, 0.7, 1.05, -1.16, 1.12, "ud");
      p.ink(C.glow, M.room, { phase: 20, hollow: 0.2 }).face(-0.7, 0.7, 0, 3.2, -0.6);
    });
  }

  /* ---- the yard ---- */
  function yard() {
    // Sand and gravel, tipped where the mixer can reach them.
    p.ink(SAND, M.earth, { glow: 0.3 }).lathe([[4.8, 0], [4.1, 0.7], [2.7, 1.9], [1.2, 2.9], [0.02, 3.2]], -15, 0.03, 9, fine ? 14 : 8, true); p.ink(SAND, M.earth).lathe([[3, 0], [2.2, 0.7], [0.9, 1.6], [0.02, 1.8]], -18.8, 0.03, 12.2, fine ? 11 : 7, true);
    p.ink(GRAVEL, M.earth).lathe([[4.2, 0], [3.4, 0.8], [2.2, 1.7], [0.9, 2.5], [0.02, 2.7]], -24.6, 0.03, 7, fine ? 13 : 8, true);
    mixer(-7.6, 7.2);
    for (const [x, z, w, h, t] of [[-34, 5, 5.4, 2.3, 0.05], [-34.4, 9.6, 5, 1.7, -0.04], [-41, 5.4, 4.6, 2.6, 0.02], [-41, 10, 4.8, 1.3, 0.08], [10.6, -1.6, 4.4, 1.7, -0.05], [-1.6, -2.2, 3.8, 1.4, 0.06]] as const) bricks(x, z, w, h, t);
    cement(-33, 17.4);
    steel(19, 3.6);
    hut();
    digger(44, 4, 0.5);
    pipes(29, 25);
    tank(-50, -3);
    floodlight(-12.6, 33.4, 0.4); floodlight(38, -4, -0.6);
    // Bamboo for the next lift, and planks.
    p.at(-50, 0, 17, 0.1, () => { for (let i = 0; i < (fine ? 12 : 5); i++) p.ink(BAMBOO, M.paint, { line: 1 }).rod(-5 + (i % 3) * 0.3, 0.2 + (i % 3) * 0.26, -1 + (i / 12) * 2.2, 5.2 - (i % 4) * 0.5, 0.2 + (i % 3) * 0.26, -1 + (i / 12) * 2.2, 0.12); });
    p.at(9.8, 0, 25, 0.2, () => { p.ink(C.bark); for (const u of [-2.4, 2.4]) box(p, u, 0.03, 0, 0.3, 0.22, 2.2); for (let i = 0; i < (fine ? 13 : 3); i++) { const y = 0.25 + floor(i / 5) * 0.24, v = -0.84 + (i % 5) * 0.42 + floor(i / 5) * 0.2, s = ((i * 7) % 5) * 0.16; p.ink([C.pale, C.wood, seen("#d8a868")][(i * 5) % 3]!, M.paint, { line: 1 }).at(0, y, v, ((i % 3) - 1) * 0.02, () => p.box(-3.4 + s, 3.2 + s, 0, 0.2, -0.19, 0.19, "")); } });
    if (fine) { ropeBed(p, out, 42.6, 27.4, 0.3, d, 4, 2); ropeBed(p, out, 47.6, 24.4, -1.1, d, 9, 2); }
    p.shine(44, 0, 26, 8, 0.8, 0);
  }
  /** A drum mixer that has eaten its share of cement. */
  function mixer(x: number, z: number) {
    p.at(x, 0, z, 0.5, () => {
      const at = (t: number): V3 => [0.95 * t, 1.75 + 0.62 * t, 0], n = fine ? 12 : 7;
      p.ink(C.ink, M.iron); for (const v of [-0.85, 0.85]) p.rod(-1.3, 0.4, v, 0, 1.6, v, 0.09).rod(1.2, 0.2, v, 0, 1.6, v, 0.09).rod(-1.3, 0.4, v, 1.2, 0.2, v, 0.09);
      for (const v of [-0.98, 0.98]) p.at(-1.3, 0, v, 0, () => { p.ink(C.ink, M.iron).plate(circle(0, 0.6, 0.6, fine ? 12 : 7), -0.12, 0.12, true); p.ink(C.crimson).plate(circle(0, 0.6, 0.26, 7), 0.12, 0.15); });
      p.ink(C.orange); tube(p, at(-1.1), at(-0.45), 0.55, 1.18, n, false); tube(p, at(-0.45), at(0.4), 1.18, 1.18, n, false); tube(p, at(0.4), at(1.35), 1.18, 0.62, n, false); p.ink(C.orange); tube(p, at(-1.12), at(-1.1), 0.02, 0.55, n, false);
      p.ink(C.ink, M.iron); tube(p, at(-0.08), at(0.06), 1.26, 1.26, n, false); p.ink(WET, M.paint, { hollow: 0.5 }); tube(p, at(1.33), at(1.1), 0.6, 0.1, n, false);
      p.ink(C.teal, M.iron); box(p, -2, 0.7, 0, 1.1, 0.9, 1.1, ""); p.ink(C.ink, M.iron).rod(-2.2, 1.6, 0.2, -2.2, 2.5, 0.2, 0.08);
      // The puddle of mortar it works beside.
      p.ink(WET, M.yard); paved(p, circle(3, 0.4, 1.9, 11), 0.09); p.ink(WET, M.goods, { phase: 60 }).lathe([[1, 0], [0.7, 0.3], [0.02, 0.46]], 3.1, 0.08, 0.3, 9, true);
    });
  }
  function bricks(x: number, z: number, w: number, h: number, turn: number) {
    p.at(x, 0, z, turn, () => {
      p.ink(C.brick, M.brick).box(-w / 2, w / 2, 0.05, h, -1.3, 1.3, "d"); if (!near) return;
      p.ink(C.rust, M.brick).box(-w / 2, w * 0.12, h, h + 0.44, -1.3, 0.5, "d").box(w * 0.2, w * 0.36, h, h + 0.22, -0.6, 0.8, "d");
      if (fine) for (let i = 0; i < 5; i++) p.ink(i % 2 ? C.brick : C.rust, M.paint, { line: 1 }).at(w / 2 + 0.6 + (i % 3) * 0.55, 0.06, 1.2 - i * 0.55, i * 1.3, () => box(p, 0, 0, 0, 0.52, 0.2, 0.26));
    });
  }
  /** Bags of cement on planks, with a blue sheet half pulled over them. */
  function cement(x: number, z: number) {
    p.at(x, 0, z, 0.12, () => {
      p.ink(C.wood, M.plank).box(-3, 3, 0.05, 0.28, -1.5, 1.5, "d");
      for (let k = 0; k < 4; k++) for (let i = 0; i < (fine ? 5 : 1); i++) { const w = fine ? 1.12 : 5.6, u = fine ? -2.3 + i * 1.15 + (k % 2) * 0.12 : 0; p.ink((i + k) % 3 ? seen("#d9cbb0") : seen("#c4b498"), M.cloth, { line: 1 }).box(u - w / 2, u + w / 2, 0.28 + k * 0.4, 0.28 + k * 0.4 + 0.37, -1.3, 1.35, "db"); }
      p.ink(C.indigo, M.cloth); const f = (u: number) => 2.05 + 0.1 * sin(u * 3); for (let i = 0; i < 4; i++) { const a = -0.4 + i * 0.9, b = a + 0.9; p.quad(a, f(a), 1.5, b, f(b), 1.5, b, f(b) + 0.1, -1.6, a, f(a) + 0.1, -1.6).quad(a, 1.0 + 0.2 * sin(a * 5), 1.66, b, 1.0 + 0.2 * sin(b * 5), 1.66, b, f(b), 1.5, a, f(a), 1.5); }
    });
  }
  /** Bundles of bar on sleepers, and the bench where they are bent into cages. */
  function steel(x: number, z: number) {
    p.at(x, 0, z, 0.06, () => {
      p.ink(C.bark, M.plank); for (const u of [-5, 0, 5]) box(p, u, 0.03, 0, 0.4, 0.3, 4.4);
      for (let i = 0; i < 5; i++) p.ink(i % 2 ? STEEL : seen("#8f4a35"), M.slat).box(-6.4 + (i % 3) * 0.5, 6 + (i % 2) * 0.7, 0.33, 0.7 + (i % 2) * 0.16, -2 + i * 0.86, -1.3 + i * 0.86, "d");
      // A column cage lies ready for the crane.
      if (fine) { p.ink(STEEL, M.iron, { line: 1 }); for (const u of [-0.4, 0.4]) for (const v of [0.4, 1.2]) p.rod(-4.5, 0.4 + v, 3.6 + u, 4.5, 0.4 + v, 3.6 + u, 0.045); for (let i = 0; i < 10; i++) { const a = -4.2 + i * 0.93; p.rod(a, 0.76, 3.16, a, 1.66, 3.16, 0.035).rod(a, 1.64, 3.16, a, 1.64, 4.04, 0.035).rod(a, 0.76, 4.04, a, 1.66, 4.04, 0.035); } }
      p.ink(C.wood, M.plank).box(-3.4, 3.4, 0.98, 1.12, 6.2, 7.3, ""); p.ink(C.bark); for (const u of [-3, 3]) for (const v of [6.4, 7.1]) box(p, u, 0, v, 0.16, 1, 0.16);
      if (fine) { p.ink(STEEL, M.iron, { line: 1 }).rod(-5, 1.2, 6.8, 1.4, 1.2, 6.8, 0.045).rod(1.4, 1.2, 6.8, 1.4, 1.2, 5.6, 0.045).rod(-4.4, 1.2, 7.1, 2.6, 1.2, 7.1, 0.045); }
    });
  }
  /** The engineer's hut: tin walls, a warm window and drawings on a table outside. */
  function hut() {
    p.at(-46, 0, 25.6, 0.16, () => {
      p.ink(CONC, M.block).box(-4.4, 4.4, 0, 0.4, -2.9, 2.9, "d");
      p.ink(C.teal, M.tin).box(-4, 4, 0.4, 3.9, -2.5, 2.5, near ? "udf" : "ud");
      const door = hole("flat", 2.4, 1.6, 0.4, 3.1, 0), win = hole("flat", -1.4, 3, 1.5, 3, 0);
      p.ink(C.teal, M.tin); wall(p, -4, 4, 0.4, 3.9, [win, door], 2.5);
      p.ink(C.glow, M.lamp, { phase: 8 }).face(-2.9, 0.1, 1.5, 3, 2.3); p.ink(C.cream); for (const u of [-2.9, -1.4, 0.1]) p.box(u - 0.07, u + 0.07, 1.5, 3, 2.4, 2.6, "bud"); p.box(-3.1, 0.3, 2.98, 3.12, 2.4, 2.66, "b").box(-3.1, 0.3, 1.38, 1.52, 2.4, 2.7, "b");
      p.ink(C.glow, M.room, { phase: 31, hollow: 0.1 }).face(1.6, 3.2, 0.4, 3.1, 1.6); p.ink(C.cream).box(1.46, 1.6, 0.4, 3.2, 2.4, 2.62, "bu").box(3.2, 3.34, 0.4, 3.2, 2.4, 2.62, "bu").box(1.46, 3.34, 3.1, 3.26, 2.4, 2.62, "b");
      p.ink(C.crimson, M.tin).quad(-4.6, 3.9, 3.4, 4.6, 3.9, 3.4, 4.6, 5, -3, -4.6, 5, -3); p.ink(C.crimson, M.paint, { hollow: 0.3 }).quad(-4.6, 4.9, -3, 4.6, 4.9, -3, 4.6, 3.8, 3.4, -4.6, 3.8, 3.4); p.ink(C.cream).box(-4.64, 4.64, 3.74, 3.96, 3.36, 3.46, "b");
      p.ink(C.teal, M.tin).quad(-4, 3.9, -2.5, -4, 3.9, 2.5, -4, 4.05, 2.5, -4, 4.86, -2.5).quad(4, 3.9, 2.5, 4, 3.9, -2.5, 4, 4.86, -2.5, 4, 4.05, 2.5);
      if (fine) { for (const [u, v] of [[-3, 1], [0.6, -1], [3.2, 1.4]] as const) p.ink(C.rock, M.block).at(u, 4.45 - v * 0.17, v, u, () => box(p, 0, 0, 0, 0.6, 0.34, 0.4)); p.ink(C.ink, M.iron, { line: 1 }).rod(3.6, 4.6, -2, 3.6, 8, -2, 0.05).rod(3, 7.4, -2, 4.2, 7.4, -2, 0.035).rod(3.2, 6.9, -2, 4, 6.9, -2, 0.035); }
      board(p, out, "careful", -1.4, 3.5, 2.52, 3.3, C.bark, 0.08); board(p, out, "notice", 5.6, 1.9, 2.2, 1.7, C.bark, 0.1); p.ink(C.bark).rod(5.6, 0, 2.1, 5.6, 1.1, 2.1, 0.07);
      p.shine(0, 0, 4.4, 10, 1.1, 0);
      // The table, held down with bricks against the wind.
      p.ink(C.wood, M.plank).box(-3, 0.6, 1.08, 1.2, 5.2, 7, ""); p.ink(C.bark); for (const u of [-2.8, 0.4]) for (const v of [5.4, 6.8]) box(p, u, 0, v, 0.13, 1.1, 0.13);
      p.ink(P.sky, M.paint, { line: 1 }).slab(-2.7, -0.3, 5.4, 6.8, 1.215); if (!fine) return;
      p.ink(C.white, M.paint, { line: 0 }); for (let i = 0; i < 4; i++) p.slab(-2.5, -1.1 + i * 0.2, 5.6 + i * 0.3, 5.64 + i * 0.3, 1.225); p.slab(-1.9, -1.86, 5.6, 6.6, 1.225).slab(-0.9, -0.86, 5.6, 6.6, 1.225); p.ink(C.brick, M.brick); box(p, -2.6, 1.22, 5.5, 0.5, 0.2, 0.26); box(p, -0.4, 1.22, 6.7, 0.5, 0.2, 0.26); p.ink(C.white, M.paint, { line: 1 }).rod(0.1, 1.28, 5.4, 0.4, 1.28, 6.8, 0.08);
    });
  }
  function tank(x: number, z: number) {
    p.at(x, 0, z, 0, () => {
      p.ink(C.brick, M.brick); for (const u of [-1.3, 1.3]) box(p, u, 0, 0, 0.7, 2.6, 2.6); p.ink(CONC).box(-2, 2, 2.6, 2.86, -1.7, 1.7, "");
      p.ink(C.indigo, M.iron).lathe([[1.42, 0], [1.5, 0.2], [1.42, 0.5], [1.5, 0.9], [1.42, 1.3], [1.5, 1.7], [1.42, 2.1], [1.1, 2.6], [0.4, 2.8], [0.4, 3.05], [0.02, 3.1]], 0, 2.86, 0, fine ? 14 : 8, true);
      p.ink(C.ink, M.iron, { line: 1 }).rod(1.5, 3.2, 0.4, 2.2, 3.2, 0.4, 0.06).rod(2.2, 3.2, 0.4, 2.2, 0.9, 0.4, 0.06); p.ink(seen("#2a7078"), M.water, { line: 1 }); paved(p, circle(3, 0.8, 1.3, 9), 0.07);
      p.ink(C.steel, M.iron).lathe([[0.4, 0], [0.5, 0.6], [0.46, 0.6], [0.36, 0.1]], 2.3, 0.05, 0.6, 9, true);
    });
  }
  /** An old digger, asleep over its heap. */
  function digger(x: number, z: number, turn: number) {
    p.ink(SOIL, M.earth).lathe([[5.2, 0], [4.4, 1], [2.6, 2.2], [1, 2.9], [0.02, 3.1]], x - 9.4, 0.03, z + 2.4, fine ? 13 : 8, true).lathe([[3.4, 0], [2.4, 1], [0.02, 1.9]], x - 6.6, 0.03, z + 6.4, fine ? 10 : 7, true);
    p.at(x, 0, z, turn, () => {
      const pill: Pt[] = [...circle(1.9, 0.62, 0.62, 6, -PI / 2, PI), ...circle(-1.9, 0.62, 0.62, 6, PI / 2, PI)];
      for (const v of [-1.3, 1.3]) { p.at(0, 0, v, 0, () => { p.ink(C.ink, M.slat).plate(pill, -0.4, 0.4, true); p.ink(C.steel); for (const u of [-1.7, -0.6, 0.6, 1.7]) p.plate(circle(u, 0.6, 0.3, fine ? 8 : 5), 0.4, 0.46); }); }
      p.ink(C.ink, M.iron).lathe([[1.2, 1.1], [1.2, 1.5]], 0, 0, 0, 10, false);
      p.at(0, 1.5, 0, -0.45, () => {
        p.ink(YELLOW); cut(p, [[-1.2, 0], [3, 0], [3, 1.3], [2.5, 1.9], [0.4, 1.9], [0.2, 1.3], [-1.2, 1.1]], -1.5, 1.5);
        p.ink(C.ink, M.slat).face(1, 2.7, 0.4, 1.4, 1.52); p.ink(C.ink, M.iron).lathe([[0.14, 1.9], [0.12, 2.9]], 1.9, 0, -0.7, 7, true);
        p.ink(YELLOW).box(-1.3, 0.3, 0, 0.9, 0.3, 1.6, "d").box(-1.4, 0.4, 2.9, 3.12, 0.2, 1.7, ""); p.ink(C.deep, M.glass, { phase: 12 }); p.at(0, 0, 1.58, 0, () => p.quad(-1.2, 0.9, 0, 0.2, 0.9, 0, 0.2, 2.9, 0, -1.2, 2.9, 0, [0, 0, 1, 0, 1, 1, 0, 1])).at(-1.28, 0, 0.95, -PI / 2, () => p.quad(-0.62, 0.9, 0, 0.62, 0.9, 0, 0.62, 2.9, 0, -0.62, 2.9, 0, [0, 0, 1, 0, 1, 1, 0, 1]));
        p.ink(YELLOW); for (const [u, v] of [[-1.28, 0.33], [-1.28, 1.57], [0.24, 1.57]] as const) p.box(u - 0.06, u + 0.06, 0.9, 2.9, v - 0.06, v + 0.06, "ud");
        // Boom, stick and bucket reach over the heap.
        p.ink(YELLOW); cut(p, [[-0.6, 0.7], [-0.9, 1.4], [-3.6, 5.1], [-6.6, 5.5], [-6.7, 4.9], [-4, 4.4], [-1.5, 0.7]], -0.86, -0.36); cut(p, [[-6.2, 5.9], [-6.9, 5.8], [-8.6, 1.9], [-8.2, 1.7], [-6.4, 4.7]], -0.8, -0.42);
        p.ink(C.ink); cut(p, [[-8.7, 2.1], [-8.1, 1.7], [-7.5, 0.9], [-8.3, 0.3], [-9.4, 0.6], [-9.3, 1.5]], -1.2, 0); p.ink(C.steel, M.iron).rod(-1.8, 1.2, -0.2, -3.7, 4.2, -0.2, 0.1).rod(-4.2, 5.4, -0.6, -6.5, 5.9, -0.6, 0.1);
      });
    });
  }
  /** Drain pipes for the new street, which children have already claimed. */
  function pipes(x: number, z: number) {
    const n = fine ? 16 : 9, r = 1.15, ring = (cx: number, cy: number, R: number) => { const o = circle(cx, cy, R, n); return [...o, o[0]!]; };
    p.at(x, 0, z, 0.5, () => {
      for (const [u, v] of [[-1.2, r], [1.2, r], [3.6, r], [0, r + 2.05], [2.4, r + 2.05]] as const) {
        const outer = ring(u, v, r), inner = ring(u, v, r * 0.78);
        p.ink(CONC, M.paint); p.sleeve(outer, -2.4, 2.4); p.ribbon([...inner].reverse(), [...outer].reverse(), 2.4); p.at(0, 0, 0, PI, () => p.ribbon(inner.map(([a, b]): Pt => [-a, b]), outer.map(([a, b]): Pt => [-a, b]), 2.4));
        p.ink(CONC, M.paint, { hollow: 0.4 }).sleeve([...inner].reverse(), -2.4, 2.4);
      }
      p.ink(C.wood, M.plank); for (const u of [-2.5, 4.9]) box(p, u, 0, 0, 0.4, 0.5, 4);
      if (fine) { person(p, out, -0.2, r * 2 + 1.5, 1.9, 0.2, 91, 1, "child"); person(p, out, 5.8, 0.05, 2.6, -2.4, 92, 8, "child"); }
    });
  }
  /** Four lamps on a mast, aimed at the frame. */
  function floodlight(x: number, z: number, turn: number) {
    p.at(x, 0, z, PI + turn, () => {
      p.ink(CONC, M.block); box(p, 0, 0, 0, 1.4, 0.7, 1.4); p.ink(C.deep, M.iron).lathe([[0.2, 0.7], [0.12, 13]], 0, 0, 0, fine ? 7 : 4, true).box(-1.7, 1.7, 12.6, 12.8, -0.1, 0.1, "").box(-1.7, 1.7, 13.8, 14, -0.1, 0.1, "").box(-0.1, 0.1, 12.6, 14, -0.1, 0.1, "");
      for (const u of [-1.2, 0, 1.2]) for (const y of [12.1, 13.3]) { p.ink(C.ink, M.iron).box(u - 0.5, u + 0.5, y, y + 0.8, 0.05, 0.4, ""); p.ink(C.glow, M.lamp, { phase: 9 }).face(u - 0.42, u + 0.42, y + 0.08, y + 0.72, 0.42); }
      p.shine(0, 0, 14, 17, 1.25, 5); p.shine(0, 0, 3, 9, 0.8, 5);
    });
  }

  /** Everybody has a job, except the children at the peep hole. */
  function crowd() {
    const pan = (x: number, y: number, z: number, load: string) => p.ink(C.ink, M.iron, { line: 1 }).lathe([[0.22, 0], [0.44, 0.16], [0.38, 0.14]], x, y, z, 9, true).ink(load, M.goods, { phase: 20, line: 1 }).lathe([[0.36, 0.12], [0.24, 0.26], [0.02, 0.36]], x, y, z, 8, true);
    // A line of carriers from the mixer to the stair, each with a pan on the head.
    for (const [x, z, yaw, k] of [[-5.4, 3.6, PI + 0.2, 1], [-6.6, 0, PI, 2], [-7.4, -3.8, PI, 3], [-9.6, 5.2, 0.2, 4]] as const) { person(p, out, x, 0.05, z, yaw, k * 37, 0, k % 2 ? "kameez" : "worker"); if (k < 4) pan(x, 2.72, z, WET); }
    for (const [f, t, k] of [[0, 0.55, 1], [1, 0.5, 2], [2, 0.6, 3], [3, 0.35, 4]] as const) { const e = f % 2 ? -1 : 1, x = -8 + e * (t - 0.5) * 6.2, y = up(f) + (up(f + 1) - up(f)) * t; person(p, out, x, y + 0.1, -12, e * PI / 2, k * 51, 0, k % 2 ? "worker" : "kameez"); if (k !== 2) pan(x, y + 2.78, -12, k % 2 ? WET : C.brick); }
    // Round the mixer: one shovels, one minds the drum, one waits.
    person(p, out, -10.8, 0.05, 8.2, 1.4, 11, 7, "worker"); person(p, out, -5.4, 0.05, 9.8, PI + 0.6, 12, 7, "kameez"); person(p, out, -11.6, 0.05, 11.2, 2.2, 13, 4, "sadri");
    // Bricklayers on the bamboo.
    for (const [x, k, yaw, pose, s] of [[-34, 3, PI, 7, 21], [-30.6, 3, PI, 7, 22], [-25, 1, PI, 7, 23], [-17, 4, PI, 7, 24], [-14.6, 4, PI + 0.4, 2, 25], [1.6, 5, PI, 7, 26], [6.4, 1, 0.3, 5, 27], [14, 4, PI, 7, 28], [17.4, 2, 0.2, 8, 29], [15, 5, PI - 0.3, 7, 30]] as const) person(p, out, x, up(k) + 0.1, -7.4, yaw, s * 13, pose, s % 3 ? "worker" : "kameez");
    for (const [x, z, k, yaw, pose, s] of [[8, -13, 7, 0.4, 5, 31], [15, -15, 7, -0.6, 7, 32], [0, -14, 6, 0, 2, 33]] as const) person(p, out, x, up(k) + 0.04, z, yaw, s * 17, pose, "worker");
    // The engineer argues with the foreman over the drawing.
    p.at(-46, 0, 25.6, 0.16, () => { person(p, out, -1.6, 0.04, 7.9, PI, 301, 7, "office"); person(p, out, 0, 0.04, 7.8, PI + 0.4, 302, 2, "sadri"); person(p, out, -3.6, 0.04, 6.2, PI / 2, 303, 4, "worker"); });
    // Bar benders, the watchman, tea.
    person(p, out, 17.4, 0.05, 11.6, PI, 61, 7, "worker"); person(p, out, 20.6, 0.05, 11.7, PI - 0.3, 62, 7, "kameez"); person(p, out, 9.9, 0.05, 36.2, -0.7, 63, 5, "elder");
    person(p, out, 45.4, 0.05, 28.4, PI + 0.4, 64, 2, "worker"); person(p, out, -47.2, 0.05, -1.2, -1.9, 65, 7, "youth");
    // Three noses at a hole in the tin.
    p.ink(C.ink, M.paint, { hollow: 0.6 }).plate(circle(33.8, 1.5, 0.42, 8), 38.32, 38.44); p.ink(C.wood, M.plank); box(p, 33.4, 0.1, 39.5, 1.4, 0.5, 0.7);
    person(p, out, 33.6, 0.6, 39.4, PI, 71, 5, "child"); person(p, out, 34.9, 0.1, 39.8, PI + 0.5, 72, 2, "child"); person(p, out, 32.2, 0.1, 40, PI - 0.6, 73, 8, "child");
  }
};

/* ---- the arm of the crane, which turns ---- */
/** The slewing part: cab, tower top, a long jib towards -x and the weights behind. y = 0 is the turntable. */
export function jib(p: Press) {
  const L = 33, B = 11, q = 0.85;
  p.ink(C.ink, M.iron).lathe([[1.5, -0.4], [1.5, 0.3], [0.1, 0.3]], 0, 0, 0, 12, false);
  p.ink(YELLOW).box(-1.2, 1.2, 0.3, 1.5, -1.2, 1.2, "");
  // The cab hangs beside the mast, all glass towards the jib.
  p.ink(C.cream).box(-1.6, 0.8, -1.7, 0.9, 1.25, 3, ""); p.ink(C.deep, M.glass, { phase: 31 }).at(-0.4, -1.3, 3, 0, () => p.quad(-1.05, 0, 0.03, 1.05, 0, 0.03, 1.05, 1.8, 0.03, -1.05, 1.8, 0.03, [0, 0, 2, 0, 2, 1, 0, 1])).at(-1.6, -1.3, 2.12, -PI / 2, () => p.quad(-0.75, 0, 0.03, 0.75, 0, 0.03, 0.75, 1.8, 0.03, -0.75, 1.8, 0.03, [0, 0, 1, 0, 1, 1, 0, 1]));
  p.ink(C.crimson).box(-1.8, 1, 0.9, 1.1, 1.1, 3.2, "");
  // Tower top.
  p.ink(YELLOW, M.iron); for (const u of [-0.9, 0.9]) for (const v of [-0.9, 0.9]) p.rod(u, 1.5, v, 0, 8.6, 0, 0.12);
  for (let i = 1; i < 4; i++) { const k = 1 - i / 4.4, y = 1.5 + (7.1 * i) / 4.4; for (const v of [-0.9 * k, 0.9 * k]) p.rod(-0.9 * k, y, v, 0.9 * k, y, v, 0.07); for (const u of [-0.9 * k, 0.9 * k]) p.rod(u, y, -0.9 * k, u, y, 0.9 * k, 0.07); }
  p.ink(C.red, M.lamp, { phase: 8 }).lathe([[0.02, 0], [0.24, 0.16], [0.2, 0.4], [0.02, 0.5]], 0, 8.6, 0, 7, true);
  // The jib: two rails below, one above, and a zigzag between them.
  p.ink(YELLOW, M.iron);
  for (let k = 0; k < 2; k++) { const a = -1.1 - (k * (L - 1.1)) / 2, b = -1.1 - ((k + 1) * (L - 1.1)) / 2; for (const v of [-q, q]) p.rod(a, 0.7, v, b, 0.7, v, 0.12); p.rod(a, k ? 2.3 : 2.4, 0, b, k ? 1.5 : 2.3, 0, 0.12); }
  p.ink(YELLOW, M.iron, { line: 1 }); const n = 14, w = (L - 1.1) / n;
  for (let i = 0; i < n; i++) { const a = -1.1 - i * w, m = a - w / 2, b = a - w, y = (x: number) => 2.4 - 0.9 * max(0, (-x - L / 2) / (L / 2)); for (const v of [-q, q]) p.rod(a, 0.7, v, m, y(m), 0, 0.055).rod(m, y(m), 0, b, 0.7, v, 0.055); p.rod(b, 0.7, -q, b, 0.7, q, 0.055); }
  // Counter-jib, winch and three blocks of concrete.
  p.ink(YELLOW, M.iron).box(1.2, B, 0.5, 0.8, -0.9, 0.9, ""); p.ink(C.ink, M.iron, { line: 1 }); for (const v of [-0.9, 0.9]) p.rod(1.2, 1.7, v, B, 1.7, v, 0.05);
  p.ink(C.teal, M.iron).box(3.4, 5.6, 0.8, 2, -0.7, 0.7, "d"); for (let i = 0; i < 3; i++) p.ink(i % 2 ? WET : CONC, M.block).box(B - 3.3 + i * 1.1, B - 2.3 + i * 1.1, -1.5, 1.7, -1.1, 1.1, "");
  p.ink(C.ink, M.iron, { line: 1 }); for (const x of [-L * 0.36, -L * 0.8]) p.rod(0, 8.4, 0, x, 2.2 + (x < -L * 0.5 ? -0.45 : 0.1), 0, 0.05); p.rod(0, 8.4, 0, B - 0.6, 0.8, 0, 0.06);
  p.ink(C.crimson).box(-24.6, -23.2, 0.36, 0.72, -1, 1, "");
}
/** What hangs from it: rope, hook and a pallet of bricks. y = 0 is the trolley, so it can swing from there. */
export function load(p: Press) {
  p.ink(C.ink, M.iron, { line: 1 }).rod(-0.2, 0, 0, -0.2, -4, 0, 0.035).rod(0.2, 0, 0, 0.2, -4, 0, 0.035);
  p.ink(YELLOW).box(-0.4, 0.4, -4.7, -4, -0.26, 0.26, ""); p.ink(C.ink, M.iron); for (const u of [-1, 1]) for (const v of [-0.7, 0.7]) p.rod(0, -4.7, 0, u, -6.6, v, 0.04);
  p.ink(C.brick, M.brick).box(-1.05, 1.05, -7.6, -6.6, -0.75, 0.75, ""); p.ink(C.wood, M.plank).box(-1.2, 1.2, -7.8, -7.6, -0.9, 0.9, "");
}
