import { frond } from "../../fittings";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, board, cable, circle, cos, cut, disc, doors, enamel, follow, framed, hole, max, min, neon, onBack, onSide, paint, parasol, paved, person, poster, rail, reveal, sin, swan, topiary, tube, upright, wall,
  type Level, type Press, type Pt, type Street, type V3,
} from "./common";

/**
 * Midtown Motors: a motor house from 1938, built like a cinema. The film is the car
 * behind the round glass corner, and it has been showing since the first night.
 */
const NAVY = paint("#26346a"), INK = paint("#18224a"), VEIN = paint("#6f7fb4"), CREAM = paint("#f3dfb4"), SHADE = paint("#d9b985"), BRASS = paint("#dba23a"), RED = paint("#a8282f"), LAWN = paint("#48632f"), PAVE = paint("#d9b9a2");
const BULB = paint("#ffd98a"), AMBER = paint("#ffb648");
/** Middle and radius of the round corner, the top of the main walls, and the canopy. */
const CX = 6.6, CZ = 0.2, R = 3, TOP = 8.1, LOW = 5.25, LIP = 5.62, X0 = -5.3;

/** The line of the front from the left end, round the corner and along the right side, pushed out by ox and oz. */
const line = (d: Level, ox: number, oz: number, from = X0, back = -8): Pt[] => {
  const n = d > 1 ? 9 : d ? 6 : 3;
  return [[from, CZ + R + oz], ...Array.from({ length: n + 1 }, (_, i): Pt => { const a = ((PI / 2) * i) / n; return [CX + sin(a) * (R + ox), CZ + cos(a) * (R + oz)]; }), [CX + R + ox, back]];
};
/** An upright band along such a line. */
const band = (p: Press, path: Pt[], y0: number, y1: number) => follow(p, path, (l) => p.face(-l / 2, l / 2, y0, y1, 0));
/** A flat strip between two such lines, seen from above or below. */
function strip(p: Press, a: Pt[], b: Pt[], y: number, under = false) {
  for (let i = 0; i < a.length - 1; i++) {
    const [ax, az] = a[i]!, [bx, bz] = a[i + 1]!, [cx, cz] = b[i + 1]!, [dx, dz] = b[i]!;
    if (under) p.quad(ax, y, az, bx, y, bz, cx, y, cz, dx, y, dz); else p.quad(dx, y, dz, cx, y, cz, bx, y, bz, ax, y, az);
  }
}
/** A moulding that runs round the corner. */
const mould = (p: Press, d: Level, y0: number, y1: number, out: number, from = X0) => { const a = line(d, 0, 0, from), b = line(d, out, out, from); band(p, b, y0, y1); strip(p, a, b, y1); strip(p, a, b, y0, true); };

export const midtown: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  house();
  jewel();
  p.at(-7.3, 0, 1.9, 0, pylon);
  canopy();
  inside();
  if (!near) return;
  entrance();
  roof();
  sides();
  forecourt();

  function ground() {
    p.ink(PAVE, M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
    if (!near) return;
    // Bands of brass and dark stone run out of the house and across the pavement.
    p.ink(NAVY, M.paint, { line: 1 }); for (const x of [-2.98, 3.4]) p.slab(x - 0.22, x + 0.22, FRONT, 9, FL);
    p.ink(BRASS, M.paint, { line: 0 }); for (const x of [-2.98, 3.4]) p.slab(x - 0.05, x + 0.05, FRONT, 9, FL + 0.02);
    p.ink(RED, M.cloth).slab(-5.05, -3.45, FRONT, 9, FL + 0.01); p.ink(BRASS, M.paint, { line: 0 }); for (const x of [-4.95, -3.55]) p.slab(x - 0.04, x + 0.04, FRONT, 9, FL + 0.03);
  }

  /* ---- the house ---- */
  function house() {
    // Dark marble over the doors, bright plaster to the back.
    const mine = hole("flat", 0.2, 6.1, 0, 4.7, 0), way = hole("flat", -4.25, 1.7, 0, 4.5, 0);
    p.ink(NAVY, M.paint, { glow: 0.1 }); wall(p, X0, 3.9, 0, TOP, near ? [way, mine] : [mine], FRONT);
    p.face(3.9, CX, LOW - 0.1, TOP, FRONT);
    const bend = line(d, 0, 0).slice(1);
    band(p, bend, LOW - 0.1, LIP + 0.3); band(p, bend, 7.5, TOP);
    p.ink(CREAM, M.plaster, { phase: 40 }); onSide(p, 1, 9.6, -3.9, () => p.face(-CZ - 3.9, 4.1, 0, TOP, 0.005));
    p.box(-9.6, X0, 0, 7.0, -8, FRONT - 0.2, "db"); p.at(X0, 0, -2.4, PI / -2, () => p.face(-5.6, 5.6, 7, TOP, 0));
    onBack(p, -8, () => p.face(-9.6, 9.6, 0, 7, 0).face(-9.6, 5.3, 7, TOP, 0));
    p.ink(paint("#b98f74"), M.paving).slab(X0, 6.6, -8, FRONT, TOP - 0.3); paved(p, [[6.6, FRONT], ...line(d, 0, 0).slice(2), [6.6, -8]], TOP - 0.3);
    // Three lines of brass, and a stepped edge against the sky.
    p.ink(BRASS, M.paint, { glow: 0.15 }); mould(p, d, TOP - 0.1, TOP + 0.12, 0.14);
    if (!near) return;
    mould(p, d, 6.02, 6.1, 0.05); mould(p, d, 7.7, 7.78, 0.05); mould(p, d, 7.88, 7.96, 0.05);
    p.ink(CREAM).box(-3.4, 6.0, TOP + 0.12, TOP + 0.5, FRONT - 0.5, FRONT + 0.06, "d"); p.ink(NAVY).box(-2.4, 5.0, TOP + 0.5, TOP + 0.86, FRONT - 0.5, FRONT + 0.02, "d"); p.ink(BRASS).box(-2.5, 5.1, TOP + 0.86, TOP + 0.98, FRONT - 0.56, FRONT + 0.1, "");
    // The door of the empty bay: fluted jambs, and two steps in each upper corner.
    p.ink(NAVY, M.paint, { hollow: 0.2 }); reveal(p, mine, FRONT - 0.68, FRONT, false); reveal(p, way, FRONT - 0.5, FRONT, false);
    for (const [x, e] of [[-2.83, 1], [3.23, -1]] as const) {
      p.ink(BRASS); p.box(min(x, x + e * 0.9), max(x, x + e * 0.9), 4.36, 4.72, FRONT - 0.6, FRONT + 0.08, "ub"); p.ink(CREAM); p.box(min(x, x + e * 0.45), max(x, x + e * 0.45), 3.98, 4.36, FRONT - 0.6, FRONT + 0.08, "ub");
    }
    p.ink(CREAM); for (const [a, b] of [[-3.3, -2.87], [3.27, 3.86]] as const) {
      p.box(a, b, 0.6, LOW, FRONT - 0.66, FRONT + 0.12, "db"); const m = fine ? 3 : 1;
      p.ink(SHADE, M.paint, { line: 1 }); for (let i = 0; i < m; i++) { const x = a + ((b - a) * (i + 0.5)) / m; p.box(x - 0.045, x + 0.045, 0.6, LOW, FRONT + 0.12, FRONT + 0.19, "bud"); }
      p.ink(BRASS).box(a - 0.03, b + 0.03, 0.54, 0.7, FRONT - 0.7, FRONT + 0.22, "b"); p.ink(INK).box(a - 0.02, b + 0.02, 0, 0.54, FRONT - 0.7, FRONT + 0.2, "db"); p.ink(CREAM);
    }
    p.ink(BRASS, M.paint, { line: 1 }).box(-2.83, 3.23, 4.7, 4.82, FRONT, FRONT + 0.1, "b");
    board(p, out, "midtown", 1.3, 6.94, FRONT + 0.03, 9.2, BRASS, 0.16);
    if (fine) veins();
  }

  /** Marble is not one colour. Thin pale veins, each drawn by hand. */
  function veins() {
    p.ink(VEIN, M.paint, { line: 0 });
    const vein = (o: Pt[], z: number, w = 0.022) => { for (let i = 0; i < o.length - 1; i++) { const [a, b] = o[i]!, [c, e] = o[i + 1]!, t = w * (1 + (i % 2) * 0.8); p.quad(a, b - t, z, c, e - t, z, c, e + t * 0.4, z, a, b + t * 0.4, z); } };
    for (const [x, y, k] of [[-5.1, 5.75, 1], [5.95, 6.3, 0.5], [-3.35, 4.85, 1.1], [0.1, 4.92, 1.2], [2.0, 5.02, 1]] as const) vein([[x, y], [x + 0.3 * k, y + 0.1], [x + 0.62 * k, y + 0.06], [x + 0.9 * k, y + 0.24], [x + 1.2 * k, y + 0.2]], FRONT + 0.02);
  }

  /* ---- the round corner ---- */
  function jewel() {
    const q = line(d, 0, 0).slice(1, -1), foot: Pt[] = [[3.9, FRONT], ...q, [9.6, -0.2]];
    p.ink(NAVY); band(p, foot, 0, 0.62); p.ink(BRASS, M.paint, { glow: 0.4 }); { const b: Pt[] = [[3.9, FRONT + 0.1], ...line(d, 0.1, 0.1).slice(1, -1), [9.7, -0.2]]; band(p, b, 0.62, 0.76); const c: Pt[] = [[3.9, FRONT - 0.3], ...line(d, -0.3, -0.3).slice(1, -1), [9.3, -0.2]]; strip(p, c, b, 0.76); if (near) { p.ink(INK, M.paint, { hollow: 0.2 }); band(p, [...c].reverse(), 0, 0.76); } }
    // Light over the glass, then the glass itself: bars of brass with nothing between them but the evening.
    p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }); band(p, [[3.9, FRONT - 0.03], ...line(d, -0.03, -0.03).slice(1, -1)], 4.5, LOW - 0.1);
    p.ink(BRASS, M.paint, { glow: 0.4 }); band(p, [[3.9, FRONT + 0.05], ...line(d, 0.05, 0.05).slice(1, -1), [9.65, -0.2]], 4.34, 4.5);
    if (near) for (const [i, [x, z]] of [[4.8, FRONT] as Pt, [5.7, FRONT] as Pt, ...q].entries()) if (i % 2 === 0) p.rod(x, 0.7, z - 0.03, x, LOW, z - 0.03, 0.06);
    // Upstairs the corner is a lantern that stands above the roof.
    const n = fine ? 20 : near ? 12 : 8, r = R - 0.06, y0 = TOP + 0.02, y1 = 10.1;
    follow(p, q, (l, i) => { p.ink(NAVY, M.glass, { phase: LIT[(i * 3) % 7]! }).quad(-l / 2, LIP + 0.3, 0.02, l / 2, LIP + 0.3, 0.02, l / 2, 7.5, 0.02, -l / 2, 7.5, 0.02, [0, 0, 2, 0, 2, 4, 0, 4]); });
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.ink(NAVY, M.glass, { phase: LIT[(i * 2) % 7]! }).quad(CX + sin(a) * r, y0, CZ + cos(a) * r, CX + sin(b) * r, y0, CZ + cos(b) * r, CX + sin(b) * r, y1, CZ + cos(b) * r, CX + sin(a) * r, y1, CZ + cos(a) * r, [0, 0, 2, 0, 2, 3, 0, 3]); }
    const s = fine ? 24 : near ? 12 : 8;
    p.ink(CREAM, M.paint, { hollow: 0.1, glow: 0.3 }).lathe([[R - 0.1, y1 - 0.02], [R + 0.5, y1 + 0.02], [R + 0.5, y1 + 0.34], [R - 0.3, y1 + 0.36]], CX, 0, CZ, s, false);
    p.ink(BRASS).lathe([[R - 0.4, y1 + 0.3], [R - 0.4, y1 + 0.66], [R - 1.0, y1 + 0.68]], CX, 0, CZ, s, false); p.ink(CREAM).lathe([[R - 1.0, y1 + 0.62], [R - 1.0, y1 + 1.0], [R - 1.7, y1 + 1.02]], CX, 0, CZ, s, false);
    p.ink(BRASS).lathe([[0.9, y1 + 1.0], [0.9, y1 + 1.3], [0.3, y1 + 1.36], [0.12, y1 + 1.7], [0.05, y1 + 3.3], [0.01, y1 + 3.5]], CX, 0, CZ, near ? 10 : 5, false);
    if (!near) return;
    p.ink(AMBER, M.lamp, { phase: 8, line: 1 }).lathe([[R + 0.51, y1 + 0.12], [R + 0.55, y1 + 0.18], [R + 0.51, y1 + 0.24]], CX, 0, CZ, s, false);
    if (fine) for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI; p.at(CX, y1 + 0.18, CZ, a, () => p.ink(paint("#fff0c0"), M.lamp, { phase: 7, line: 1 }).plate(circle(0, 0, 0.1, 6), R + 0.5, R + 0.6)); }
    p.ink(BRASS); for (let i = 0; i < n; i += 2) { const a = (i / n) * 2 * PI; p.at(CX, 0, CZ, a, () => p.box(-0.07, 0.07, TOP, y1, r - 0.04, r + 0.12, "bud")); }
    follow(p, q, (l, i) => { if (i % 2 === 0 || !fine) p.box(-l / 2 - 0.06, -l / 2 + 0.06, LIP + 0.3, 7.6, 0, 0.18, "bud"); });
    p.ink(BRASS).lathe([[r + 0.02, 0], [r + 0.08, 0], [r + 0.08, 0.1], [r + 0.02, 0.1]], CX, 9.1, CZ, s, false);
    // Discs on the spire, smaller and smaller.
    for (const [y, k] of [[1.9, 0.42], [2.25, 0.32], [2.6, 0.22]] as const) p.ink(CREAM).lathe([[0.02, -0.03], [k, 0], [k, 0.09], [0.02, 0.12]], CX, y1 + y, CZ, 9, false);
  }

  /* ---- the pylon ---- */
  function pylon() {
    const tiers = [[1.95, 1.35, 8.7, CREAM], [1.5, 1.72, 10.3, SHADE], [1.05, 2.05, 11.9, CREAM]] as const;
    for (const [hx, hz, h, c] of near ? tiers : [tiers[0], tiers[2]]) {
      p.ink(c, M.paint, { glow: 0.08 }).box(-hx, hx, 0, h, -hz, hz, "d");
      if (near) { p.ink(BRASS).box(-hx - 0.07, hx + 0.07, h, h + 0.16, -hz - 0.07, hz + 0.07, "d"); p.ink(NAVY).box(-hx - 0.02, hx + 0.02, h - 0.62, h - 0.42, -hz - 0.02, hz + 0.02, "ud"); }
    }
    // A blade of dark marble in the middle, with arrows of light that fall towards the door.
    const F = 2.4, H = 13.3;
    p.ink(NAVY).box(-0.62, 0.62, 0, H, -1.6, F, "d"); p.ink(BRASS).box(-0.7, 0.7, H, H + 0.2, -1.68, F + 0.08, "").box(-0.4, 0.4, H + 0.2, H + 0.5, -0.4, 0.9, "d");
    if (near) { p.ink(INK, M.block).box(-2.0, 2.0, 0, 0.9, -1.4, 1.4, "db").box(-1.1, 1.1, 0, 0.9, 1.3, 2.1, "db"); p.ink(BRASS).box(-2.02, 2.02, 0.9, 1.0, -1.42, 1.42, "db").box(-1.12, 1.12, 0.9, 1.0, 1.3, 2.12, "db"); }
    const chevrons = (z: number, w: number, m: number) => { for (let i = 0; i < m; i++) { const y = 3.1 + (i * 9.1) / (m - 1); neon(p, [[-w, y + w * 0.9, z], [0, y, z], [w, y + w * 0.9, z]], i % 2 ? paint("#ff6a4e") : BULB, near ? 0.085 : 0.12); } };
    chevrons(F + 0.08, 0.44, near ? 9 : 5);
    // Lines of light up the edges, so the steps can be read at night.
    if (near) for (const [hx, hz, h] of tiers) for (const e of [-1, 1]) neon(p, [[e * (hx + 0.03), 1.2, hz + 0.03], [e * (hx + 0.03), h - 0.8, hz + 0.03]], AMBER, 0.065);
    // Flutes on the broad sides: the one along the street and the one to the left.
    if (near) for (const e of [1, -1]) onSide(p, e, 0, 0, () => {
      p.ink(SHADE, M.paint, { line: 1 }); p.at(0, 0, 1.95, 0, () => { for (let i = 0; i < 5; i++) p.box(-1.0 + i * 0.5 - 0.07, -1.0 + i * 0.5 + 0.07, e > 0 ? 7.2 : 1.1, 7.9, 0, 0.09, "bd"); });
      if (fine) { p.ink(BRASS, M.paint, { line: 1 }); p.at(0, 0, 1.5, 0, () => { for (let i = 0; i < 3; i++) p.box(-0.5 + i * 0.5 - 0.05, -0.5 + i * 0.5 + 0.05, 8.9, 9.6, 0, 0.07, "bd"); }); }
    });
    p.at(0, H + 1.55, 0.25, 0.62, winged);
  }

  /** The badge of the house: a wheel with wings, the same from both sides. */
  function winged() {
    const k = 1.0, wing = (i: number): Pt[] => { const l = 3.1 - i * 0.55, y = 0.62 - i * 0.3; return [[0.5, y - 0.22], [1.2, y - 0.1], [l - 0.4, y + 0.42 - i * 0.06], [l, y + 0.86 - i * 0.1], [l - 0.7, y + 0.72 - i * 0.08], [1.1, y + 0.2], [0.5, y + 0.1]]; };
    p.ink(BRASS, M.iron).rod(0, -1.2, 0, 0, -0.7, 0, 0.16);
    for (const e of [-1, 1]) for (let i = 0; i < (near ? 4 : 1); i++) { p.ink(i % 2 ? paint("#ffe2a6") : BRASS, i % 2 ? M.lamp : M.paint, { glow: 0.5, phase: 8, line: fine ? 2 : 1 }); const o = (near ? wing(i) : [[0.5, -0.5], [2.4, 0.4], [3.1, 1.48], [0.5, 0.72]] as Pt[]).map(([x, y]): Pt => [x * e * k, y * k]), t = 0.05 + i * 0.045; cut(p, o, -t, t); }
    const n = fine ? 16 : near ? 8 : 7, r = 0.82;
    p.ink(BRASS, M.paint, { glow: 0.55 }); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; tube(p, [r * cos(a), r * sin(a), 0], [r * cos(b), r * sin(b), 0], 0.17, 0.17, fine ? 5 : 3, false); }
    if (near) { for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.rod(0, 0, 0, r * cos(a), r * sin(a), 0, 0.045); } p.ink(CREAM); tube(p, [0, 0, -0.24], [0, 0, 0.24], 0.2, 0.2, 8); }
    else p.ink(CREAM).plate(circle(0, 0, 0.7, 7), -0.05, 0.05, true);
  }

  /* ---- the canopy ---- */
  function canopy() {
    // The light is the same from every distance, because the game keeps the first set it is given.
    p.shine(-4.2, FL, 4.8, 6.5, 0.9, 1).shine(0.4, FL, 5.2, 8.5, 1, 1).shine(6.4, FL, 5.2, 8.5, 1, 1).shine(10.2, FL, 1.2, 7, 0.9, 1).shine(-10.4, FL, -3.7, 7.5, 0.9, 1);
    // Deep over the pavement, thin at the edge. It follows the glass and dies in the side wall.
    const inn = line(d, 0, 0, X0, -2.6), edge = line(d, 1.15, 1.85, X0, -2.6), lip = line(d, 1.23, 1.93, X0, -2.6);
    p.ink(paint("#e39a48"), M.paint, { glow: 0.4, hollow: 0.12 }); strip(p, inn, edge, LOW, true);
    p.ink(CREAM); strip(p, inn, edge, LIP); p.ink(RED, M.paint, { glow: 0.55 }); band(p, edge, LOW, LIP);
    const end = (x: number, z: number, yaw: number, l: number) => p.at(x, 0, z, yaw, () => p.face(0, l, LOW, LIP, 0));
    end(X0, FRONT, -PI / 2, 1.85); p.at(9.6, 0, -2.6, PI, () => p.face(-1.15, 0, LOW, LIP, 0));
    if (!near) return;
    for (const [y0, y1] of [[LOW - 0.06, LOW + 0.05], [LIP - 0.05, LIP + 0.07]] as const) { p.ink(BRASS, M.paint, { glow: 0.2 }); band(p, lip, y0, y1); strip(p, edge, lip, y1); strip(p, edge, lip, y0, true); p.box(X0 - 0.08, X0, y0, y1, FRONT, FRONT + 1.93, "bd"); }
    // Bulbs in rows. Walk the line and hang one at every step.
    const row = (ox: number, oz: number, y: number, step: number, r: number, face = false) => {
      const o = line(2, ox, oz, X0 + 0.3, -2.3); let left = step * 0.5;
      for (let i = 0; i < o.length - 1; i++) {
        const [x, z] = o[i]!, [u, v] = o[i + 1]!, l = Math.hypot(u - x, v - z);
        for (; left <= l; left += step) { const t = left / l, X = x + (u - x) * t, Z = z + (v - z) * t; if (face) p.at(X, y, Z, Math.atan2(-(v - z), u - x), () => { if (fine) p.plate(circle(0, 0, r, 6), 0, 0.07); else p.face(-r, r, -r, r, 0.03); }); else p.lathe([[0.02, -r], [r * 0.86, -r * 0.5], [r, 0]], X, y, Z, fine ? 6 : 4, true); }
        left -= l;
      }
    };
    p.ink(paint("#fff0c0"), M.lamp, { phase: 7, line: 1 });
    if (fine) { row(0.22, 0.4, LOW, 0.95, 0.14); row(0.6, 0.98, LOW, 0.95, 0.14); row(0.98, 1.56, LOW, 0.95, 0.14); row(1.15, 1.85, (LOW + LIP) / 2 + 0.01, 0.6, 0.085, true); }
    else { row(0.6, 1.0, LOW, 1.5, 0.2); row(1.15, 1.85, (LOW + LIP) / 2, 1.8, 0.12, true); }
  }

  /* ---- indoors ---- */
  function inside() {
    const lit = 0.55, z0 = -7.6, H = 6.4, warm = paint("#d99a55"), q = line(d, -0.35, -0.35).slice(1, -1);
    p.ink(paint("#e2c79a"), M.paint, { glow: 0.25 }); p.quad(-2.87, FL, FRONT + 0.02, 6.6, FL, FRONT + 0.02, 6.6, FL, z0, -2.87, FL, z0); paved(p, [[6.6, FRONT], ...q, [9.1, z0], [6.6, z0]], FL);
    p.ink(CREAM, M.paint, { glow: 0.5, hollow: 0.2 }).slab(-2.87, 6.6, z0, FRONT - 0.02, H, true).slab(6.6, 9.1, z0, 0.2, H, true);
    for (let i = 0; i < q.length - 1; i++) p.quad(6.6, H, 0.2, 6.6, H, 0.2, q[i + 1]![0], H, q[i + 1]![1], q[i]![0], H, q[i]![1]);
    const side = (x: number, z: number, yaw: number, a: number, b: number) => p.at(x, 0, z, yaw, () => {
      p.ink(warm, M.paint, { glow: lit, hollow: 0.08 }).face(a, b, near ? 1.5 : FL, H, 0); if (!near) return;
      p.ink(NAVY, M.paint, { glow: 0.3 }).face(a, b, FL, 1.5, 0.01); p.ink(BRASS, M.paint, { glow: 0.4 }).box(a, b, 1.5, 1.6, 0, 0.07, "blr").box(a, b, 5.3, 5.38, 0, 0.05, "blr").box(a, b, 5.5, 5.58, 0, 0.05, "blr");
    });
    side(0, z0, 0, -2.87, 9.1); side(-2.87, -2.2, PI / 2, -5.4, 5.4); side(9.1, -3.7, -PI / 2, -3.9, 3.9);
   
    p.shine(0.2, FL, -2.6, 8.5, 1, 1).shine(6.4, FL, -1.6, 7.5, 1.1, 1);
    if (!near) return;
    // Rays of brass on the back wall, with the wheel of the house in the middle.
    const X = 0.2, Y = 1.62, edge = (a: number): Pt => { const c = cos(a), s = max(1e-3, sin(a)), l = min(Math.abs(c) < 1e-3 ? 99 : 2.75 / Math.abs(c), 3.6 / s); return [X + l * c, Y + l * s]; };
    p.ink(BRASS, M.paint, { line: 1, glow: 0.5 }); const m = fine ? 13 : 7; for (let i = 0; i < m; i++) { const a = (i / (m - 1)) * PI, w = fine ? 0.06 : 0.1; p.flat([[X, Y], edge(max(0.01, a - w)), edge(min(PI - 0.01, a + w))], z0 + 0.03); }
    p.ink(RED, M.paint, { glow: 0.5 }).plate(circle(X, Y, 1.25, fine ? 18 : 10, 0, PI), z0 + 0.04, z0 + 0.12); p.ink(CREAM, M.paint, { glow: 0.5 }).plate(circle(X, Y, 0.9, fine ? 16 : 8, 0, PI), z0 + 0.1, z0 + 0.16);
    // Rings of light over the car on show.
    for (const [r, y] of fine ? [[2.3, 5.9], [1.55, 5.62], [0.85, 5.34]] as const : [[2.1, 5.8]] as const) { p.ink(BRASS, M.paint, { glow: 0.4 }).lathe([[r - 0.02, 0], [r + 0.1, 0], [r + 0.1, 0.2], [r - 0.02, 0.2]], 6.35, y, -2.3, fine ? 24 : 12, true); p.ink(BULB, M.lamp, { phase: 8, line: 1 }).lathe([[r - 0.1, -0.05], [r + 0.08, -0.05], [r + 0.1, 0.02]], 6.35, y, -2.3, fine ? 24 : 12, false); }
    enamel(p, 0.2, 5.1, -0.6, NAVY, 1.3, 1); enamel(p, 0.2, 5.1, -4.8, NAVY, 1.3, 1);
    if (!fine) return;
    // A floor of large tiles, light and dark.
    p.ink(paint("#34437c"), M.paint, { line: 1, glow: 0.2 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) p.slab(-2.8 + i * 1.5, -1.3 + i * 1.5, z0 + 0.3 + j * 1.5, z0 + 1.8 + j * 1.5, FL + 0.02);
    p.ink(BRASS, M.paint, { line: 1, glow: 0.3 }).lathe([[3.05, 0.03], [2.9, 0.031]], 6.45, FL, -2.3, 28, false);
    p.ink(RED, M.paint, { line: 1, glow: 0.2 }).lathe([[2.7, 0.03], [2.3, 0.031]], 6.45, FL, -2.3, 28, false);
    // Cups on a lit shelf, prints of races on the wall, wheels that nobody has paid for yet.
    p.ink(NAVY).box(3.9, 8.9, 2.3, 2.42, z0, z0 + 0.6, "b"); for (let i = 0; i < 6; i++) { const x = 4.3 + i * 0.84; if (i % 2) upright(p, x, 2.42, z0 + 0.3, 0, 0.42, i % 4 === 1 ? C.steel : BRASS, 10, false); else p.ink(BRASS, M.paint, { glow: 0.4 }).lathe([[0.2, 0], [0.18, 0.12], [0.05, 0.2], [0.05, 0.4], [0.24, 0.56], [0.28, 0.98], [0.02, 0.9]], x, 2.42, z0 + 0.3, 8, true); }
    p.at(9.1, 0, -3.7, -PI / 2, () => { for (const [i, x] of [-2.4, 0, 2.4].entries()) { p.ink(BRASS).box(x - 0.85, x + 0.85, 2.3, 4.5, 0.01, 0.09, "b"); p.ink([RED, paint("#2e7a78"), paint("#e0a035")][i]!, M.paint, { glow: 0.4 }).face(x - 0.72, x + 0.72, 2.43, 4.37, 0.1); p.ink(CREAM, M.paint, { glow: 0.4 }).plate(circle(x + 0.1, 3.6, 0.46, 12), 0.1, 0.12); p.ink(INK, M.paint, { glow: 0.2, line: 1 }).flat([[x - 0.66, 2.75], [x + 0.66, 2.75], [x + 0.6, 3.05], [x + 0.2, 3.12], [x - 0.05, 3.42], [x - 0.4, 3.4], [x - 0.5, 3.1]], 0.13); } });
    p.at(-2.87, 0, -2.2, PI / 2, () => { for (const x of [-3.2, 0, 3.2]) { p.ink(BRASS, M.paint, { glow: 0.4 }).box(x - 0.16, x + 0.16, 3.0, 4.2, 0, 0.12, "b"); p.ink(BULB, M.lamp, { phase: 8, line: 1 }).lathe([[0.02, 0], [0.34, 0.5], [0.3, 0.52]], x, 3.7, 0.3, 8, false); } });
    person(p, out, 4.2, FL, -4.4, 0.9, 211, 5, "office"); person(p, out, 8.55, FL, -5.6, -0.6, 214, 4, "dupatta");
  }

  /* ---- the way in, the roof, the sides ---- */
  function entrance() {
    doors(p, -4.25, FL, 1.5, 4.3, FRONT - 0.46, RED, BRASS, d, false);
    p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }).face(-4.98, -3.52, 3.55, 4.4, FRONT - 0.4);
    p.ink(BRASS); for (let i = 0; i < 5; i++) { const a = ((i + 0.5) / 5) * PI; p.rod(-4.25, 3.56, FRONT - 0.36, -4.25 + 0.72 * cos(a), 3.56 + 0.8 * sin(a), FRONT - 0.36, 0.03); }
    if (!fine) return;
    // Round windows in the doors, as on a ship.
    for (const e of [-1, 1]) { p.ink(BRASS); disc(p, -4.25 + e * 0.38, 2.35, FRONT - 0.4, 0.27, 0.07, 12); p.ink(NAVY, M.lamp, { phase: 7, line: 1 }); p.ink(paint("#ffcf7a"), M.lamp, { phase: 7, line: 1 }); disc(p, -4.25 + e * 0.38, 2.35, FRONT - 0.34, 0.19, 0.02, 10); }
  }

  function roof() {
    const y = TOP - 0.3;
    // A garden on the roof: clipped plants along the edge, palms behind, and a table for the good customers.
    p.ink(CREAM).box(-4.9, -3.6, y, y + 0.8, -1.4, FRONT - 0.7, "d"); p.ink(LAWN, M.leaf).lathe([[0.55, 0], [0.75, 0.4], [0.6, 1.0], [0.05, 1.2]], -4.25, y + 0.7, 1.6, fine ? 9 : 6, true).lathe([[0.5, 0], [0.7, 0.4], [0.5, 0.9], [0.05, 1.1]], -4.25, y + 0.7, 0.1, fine ? 9 : 6, true);
    for (const [x, z, h, s] of [[-2.6, 0.2, 3.2, 3], [2.3, -1.0, 4.2, 8], [-4.4, -4.4, 3.6, 5]] as const) palm(x, y, z, h, s);
    p.ink(CREAM); for (const x of [-0.4, 3.2]) { p.box(x - 0.9, x + 0.9, y, y + 1.15, 1.7, 2.4, "d"); p.ink(LAWN, M.leaf); for (const e of [-0.45, 0.45]) p.lathe([[0.36, 0], [0.5, 0.3], [0.36, 0.72], [0.04, 0.86]], x + e, y + 1.05, 2.05, fine ? 8 : 5, true); p.ink(CREAM); }
    p.ink(CREAM, M.plaster).box(-9.0, -6.0, 7, 9.2, -7.2, -4.2, "d"); p.ink(BRASS).box(-9.2, -5.8, 9.2, 9.4, -7.4, -4.0, "");
    if (!fine) return;
    parasol(p, 2.4, -4.6, y, 1.7, 2.7, RED, CREAM, d); p.ink(CREAM).lathe([[0.6, 0.95], [0.6, 1.03], [0.02, 1.04]], 2.4, y, -4.6, 10, false);
    person(p, out, 1.4, y, -4.6, PI / 2, 221, 1, "sadri"); person(p, out, 3.4, y, -4.6, -PI / 2, 222, 1, "dupatta");
    rail(p, -5.2, -7.9, 9.4, -7.9, y, 1.2, BRASS, 1);
  }

  /** A date palm in a brass tub. */
  function palm(x: number, y: number, z: number, h: number, s: number) {
    p.ink(BRASS).lathe([[0.5, 0], [0.66, 0.7], [0.6, 0.74], [0.02, 0.7]], x, y, z, fine ? 9 : 5, false);
    const lean = 0.35 * sin(s), at = (q: number): V3 => [x + lean * q * q, y + 0.6 + (h - 0.6) * q, z + 0.2 * q];
    p.ink(paint("#8a5a3c"), M.ring); for (let i = 0; i < 3; i++) tube(p, at(i / 3), at((i + 1) / 3), 0.2 - i * 0.03, 0.17 - i * 0.03, near && fine ? 7 : 4, false);
    const top = at(1), m = fine ? 12 : 6; for (let i = 0; i < m; i++) { p.ink([paint("#6f8a3a"), paint("#4f6e34"), paint("#86994a")][i % 3]!, M.paint, { line: 1 }); frond(p, top[0], top[1], top[2], (i / m) * 2 * PI + s, 2.0 + 0.3 * sin(i * 2.3), 0.2, 1.0 + 0.5 * cos(i * 1.7), 1.7 + 0.3 * sin(i * 3.1), fine ? 5 : 2); }
  }

  function sides() {
    // Left: a lady in a fast car, painted on the plaster in the year the house opened.
    onSide(p, -1, -9.6, -2.6, () => {
      p.ink(INK, M.block).box(-5.4, 5.55, 0, 0.9, 0, 0.1, "bd"); p.ink(BRASS).box(-5.4, 5.6, 6.9, 7.08, -0.1, 0.14, "b");
      p.at(-1.1, 0, 0, 0, mural); if (fine) for (const x of [-3.2, 1.0]) swan(p, x, 6.5, 0.1, NAVY, d, 1.0);
    });
    // Right: tall windows between ribs, and the names of the makers in brass.
    onSide(p, 1, 9.6, -3.9, () => {
      p.ink(INK, M.block).box(-4, 4.1, 0, 0.76, 0, 0.12, "bd"); for (const [i, x] of [-0.6, 1.5, 3.2].entries()) if (x > 0) framed(p, x, 1.6, 1.0, 3.2, 0.01, { trim: BRASS, wood: NAVY, cols: 2, rows: 5, phase: LIT[i * 2]! });
      for (const x of [-2.6, -0.2, 2.35]) framed(p, x, 6.0, 1.3, 1.3, 0.01, { trim: BRASS, wood: NAVY, cols: 2, rows: 2, phase: LIT[(x > 0 ? 1 : 4)]!, sill: false });
      if (fine) poster(p, out, 66, -0.55, 3.0, 0.03, 2.3, 1.15, BRASS);
    });
    onBack(p, -8, () => {
      p.ink(INK, M.block).box(-9.6, 9.6, 0, 0.9, 0, 0.12, "bd"); p.ink(BRASS).box(-9.6, 5.3, TOP - 0.1, TOP + 0.12, -0.1, 0.14, "b").box(5.3, 9.6, 6.9, 7.1, -0.1, 0.14, "b");
      for (const [i, x] of [-7.4, -4.6, -1.8, 1.0, 3.8].entries()) framed(p, x, 2.4, 1.5, 3.4, 0.01, { trim: SHADE, wood: NAVY, cols: 3, rows: 5, phase: LIT[i]! });
      p.ink(RED, M.plank).face(6.2, 8.0, 0, 3.6, 0.03);
    });
  }

  /** Drawn on the wall in flat paint: sun, road and a car at full speed. 7 wide, from y 1.3 to 6.3. */
  function mural() {
    const lay = (c: string, o: Pt[], z: number) => p.ink(c, M.paint, { line: 1 }).flat(o, 0.015 + z * 0.015);
    lay(BRASS, [[-3.7, 1.25], [3.7, 1.25], [3.7, 6.45], [-3.7, 6.45]], 0); lay(paint("#e27a45"), [[-3.55, 1.4], [3.55, 1.4], [3.55, 6.3], [-3.55, 6.3]], 1);
    lay(paint("#f6c667"), circle(-1.0, 3.6, 1.9, fine ? 22 : 10), 2);
    lay(paint("#7f3550"), [[-3.55, 2.5], [-2.6, 3.3], [-1.9, 2.95], [-0.8, 3.9], [0.4, 3.0], [1.5, 3.6], [2.6, 2.9], [3.55, 3.3], [3.55, 1.9], [-3.55, 1.9]], 3);
    lay(INK, [[-3.55, 1.4], [3.55, 1.4], [3.55, 2.3], [-3.55, 2.0]], 4);
    if (fine) { p.ink(CREAM, M.paint, { line: 0 }); for (const x of [-3, -1.2, 0.6, 2.4]) p.quad(x, 1.6, 0.09, x + 1, 1.63, 0.09, x + 1, 1.72, 0.09, x, 1.69, 0.09); for (const [y, a, b] of [[4.7, 0.7, 3.4], [5.0, 1.4, 3.4], [4.4, 1.9, 3.4], [3.9, 2.3, 3.4]] as const) p.quad(a, y, 0.06, b, y - 0.03, 0.06, b, y + 0.05, 0.06, a, y + 0.02, 0.06); }
    // The car: a long bonnet, a small cabin, the tail drawn out by speed. It drives towards the door.
    lay(RED, [[-3.2, 2.1], [3.0, 2.15], [3.35, 2.4], [2.6, 3.15], [1.6, 3.5], [0.4, 3.5], [-0.3, 3.3], [-2.2, 3.15], [-3.1, 2.8], [-3.35, 2.4]], 5); lay(CREAM, [[-3.0, 2.62], [2.6, 2.78], [2.3, 2.9], [-2.9, 2.74]], 6);
    lay(paint("#8fbfb2"), [[-0.35, 3.32], [-0.05, 3.32], [0.35, 4.05], [0.22, 4.1]], 6);
    // Who drives it.
    lay(paint("#2e7a78"), [[0.55, 3.5], [1.35, 3.5], [1.3, 3.95], [0.95, 4.12], [0.6, 3.95]], 6); lay(paint("#c98a58"), circle(0.9, 4.38, 0.29, 10), 6); lay(CREAM, [[0.62, 4.5], [0.85, 4.78], [1.2, 4.7], [1.25, 4.3], [2.0, 4.45], [2.75, 4.2], [2.1, 4.2], [1.3, 4.02], [1.05, 4.12], [1.1, 4.45]], 7);
    for (const x of [-2.1, 1.75]) { lay(INK, circle(x, 2.15, 0.72, fine ? 16 : 9), 7); lay(BRASS, circle(x, 2.15, 0.42, fine ? 12 : 7), 8); if (fine) lay(INK, circle(x, 2.15, 0.15, 7), 9); }
  }

  function forecourt() {
    // The ticket booth. Test drives on the hour.
    p.at(WALLS.midtown.booth[0], FL, WALLS.midtown.booth[1], 0, () => {
      const n = fine ? 14 : 8;
      p.ink(RED).lathe([[0.72, 0], [0.72, 1.15]], 0, 0, 0, n, false); p.ink(BRASS).lathe([[0.74, 0.1], [0.78, 0.1], [0.78, 0.2], [0.74, 0.2]], 0, 0, 0, n, false).lathe([[0.72, 1.12], [0.84, 1.14], [0.84, 1.24], [0.6, 1.25]], 0, 0, 0, n, false);
      p.ink(paint("#ffd48a"), M.lamp, { phase: 7, line: 1 }).lathe([[0.6, 1.24], [0.6, 2.5]], 0, 0, 0, n, false);
      p.ink(BRASS); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.3; p.rod(0.64 * sin(a), 1.2, 0.64 * cos(a), 0.64 * sin(a), 2.55, 0.64 * cos(a), 0.04); }
      for (let i = 0; i < n; i++) p.ink(i % 2 ? CREAM : RED, M.paint, { glow: 0.45 }).lathe([[0.88, 2.5], [0.9, 2.74], [0.5, 2.98], [0.14, 3.12]], 0, 0, 0, 1, false, (i / n) * 2 * PI, (2 * PI) / n); p.ink(BRASS).lathe([[0.16, 3.1], [0.16, 3.2], [0.04, 3.26], [0.09, 3.38], [0.01, 3.5]], 0, 0, 0, near ? 6 : 4, true); p.ink(CREAM, M.paint, { glow: 0.5, hollow: 0.2 }).lathe([[0.62, 2.49], [0.88, 2.48]], 0, 0, 0, n, false); p.ink(BRASS).lathe([[0.91, 2.56], [0.93, 2.6], [0.91, 2.65]], 0, 0, 0, n, false);
      if (fine) { p.ink(paint("#3a2f4a"), M.paint, { line: 0 }); p.at(0, 0, 0, 0.5, () => p.flat([[-0.24, 1.26], [0.24, 1.26], [0.2, 1.7], [0.1, 1.76], [0.13, 1.98], [0, 2.1], [-0.13, 1.98], [-0.1, 1.76], [-0.2, 1.7]], 0.615)); }
    });
    for (const [x, z] of [[-9.95, 3.6], [10.05, -1.2], [10.05, -4.6]] as const) topiary(p, x, z, 1.9, BRASS, d, true, LAWN);
    if (!fine) return;
    // Two posts and a velvet rope, a doorman, and people who only came to look.
    const post = (x: number, z: number) => p.ink(BRASS).lathe([[0.2, 0], [0.18, 0.07], [0.045, 0.14], [0.045, 1.2], [0.1, 1.26], [0.1, 1.38], [0.01, 1.45]], x, FL, z, 8, true);
    post(4.3, 4.3); post(6.2, 4.3); post(8.0, 3.95); p.ink(RED, M.iron); for (const [a, b] of [[[4.3, 4.3], [6.2, 4.3]], [[6.2, 4.3], [8.0, 3.95]]] as const) cable(p, Array.from({ length: 7 }, (_, i): V3 => { const t = i / 6; return [a[0] + (b[0] - a[0]) * t, 1.3 - 1.4 * t * (1 - t), a[1] + (b[1] - a[1]) * t]; }), 0.055);
    person(p, out, -3.35, FL, 3.75, 0.1, 231, 5, "sadri"); person(p, out, 7.3, FL, 4.62, 3.0, 232, 0, "child"); person(p, out, 8.1, FL, 4.6, -2.6, 233, 2, "dupatta"); person(p, out, 5.4, FL, 4.62, 2.9, 234, 5, "kameez");
    person(p, out, -6.0, FL, 4.35, 0.8, 235, 3, "braid");
  }
};
