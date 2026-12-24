import { skiff } from "../../boats";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, abs, bayLamps, bays, block, board, bunting, cable, cat, chest, circle, coil, cos, cut, disc, framed, hook, lifeRing, marked, max, min, motor, onBack, onSide,
  paint, person, rail, shelfOf, sin, swan, tools, tube, tyreStack, wall, hole, type Level, type Press, type Pt, type Street, type V3,
} from "./common";

/**
 * Dock Nine: a boat shed that found itself among trucks when the harbour moved. The roof
 * is bent like an upturned hull. Next to it the bridge of an old trawler keeps watch.
 */
const W0 = WALLS.docknine, TAR = paint("#34444f"), TIN = paint("#6d8890"), RUST = paint("#b2603a"), SEA = paint("#2f8f8c"), PALE = paint("#c39a68"), SAFE = paint("#e0562f"), ROPE = paint("#d9b98a"), WHITE = C.cream, NIGHT = paint("#2a3844");
const CX = 3.2, HW = 6.4, HEAD = 4.8, DECK = 5.75;
/** The roof is two arcs that lean on each other. They start at height S, w out from the middle, and meet r higher. */
const S = 4.6, w = 6.95, r = 9.1, R = (w * w + r * r) / (2 * w), OFF = R - w, A1 = Math.asin(r / R), TOP = S + r;
/** Height of the roof over a point x away from the middle, and the other way round. */
const over = (x: number) => S + Math.sqrt(max(0, R * R - (abs(x) + OFF) ** 2)), wide = (y: number) => Math.sqrt(max(0, R * R - (y - S) ** 2)) - OFF;
/** A place on the roof: t runs from the eave (0) to the ridge (1), e picks the side. */
const shell = (e: number, t: number, z: number, off = 0): V3 => { const a = A1 * t; return [CX + e * ((R + off) * cos(a) - OFF), S + (R + off) * sin(a), z]; };
/** The front edge runs out to a point, like a bow. */
const prow = (t: number) => FRONT + 0.95 + 2.3 * t ** 2.4;
const BACK_EDGE = -8.4;

/** A nine in one stroke, cut for a stencil. Each piece is four corners round a middle of 0, 0, and it is about 3.5 high. */
function nine(n: number): Pt[][] {
  const h = 0.27, out: Pt[][] = [], ring = (a: number, q: number): Pt => [cos(a) * q, sin(a) * q * 1.08 + 0.7];
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + 0.14, b = ((i + 0.98) / n) * 2 * PI + 0.14; if (i === Math.round(n * 0.25) || i === Math.round(n * 0.72)) continue; out.push([ring(a, 1 - h), ring(a, 1 + h), ring(b, 1 + h), ring(b, 1 - h)]); }
  const tail: Pt[] = [[1, 0.66], [0.98, 0.1], [0.84, -0.55], [0.52, -1.15], [0.0, -1.62]];
  const side = (i: number, e: number): Pt => { const [ax, ay] = tail[max(0, i - 1)]!, [bx, by] = tail[min(4, i + 1)]!, l = Math.hypot(bx - ax, by - ay), [x, y] = tail[i]!; return [x + (e * h * (by - ay)) / l, y - (e * h * (bx - ax)) / l]; };
  for (let i = 0; i < 4; i++) out.push([side(i, -1), side(i, 1), side(i + 1, 1), side(i + 1, -1)]);
  return out;
}
const gull = (p: Press, x: number, y: number, z: number, yaw: number) => p.at(x, y, z, yaw, () => {
  p.ink(C.white).lathe([[0.04, 0.12], [0.2, 0.24], [0.17, 0.42], [0.03, 0.56]], 0, 0, 0, 6, true).lathe([[0.03, 0.46], [0.12, 0.58], [0.1, 0.7], [0.02, 0.76]], 0, 0, 0.12, 6, true);
  p.ink(C.steel); tube(p, [0, 0.42, 0.02], [0, 0.26, -0.5], 0.16, 0.02, 5, false); p.ink(C.mustard, M.paint, { line: 1 }); tube(p, [0, 0.62, 0.2], [0, 0.58, 0.38], 0.05, 0.01, 4, false); p.rod(0.06, 0, 0, 0.06, 0.2, 0, 0.02).rod(-0.06, 0, 0, -0.06, 0.2, 0, 0.02);
});
/** A buoy on a rope, hung from y. */
const buoy = (p: Press, x: number, y: number, z: number, k: number, color: string, band: string) => {
  p.ink(color).lathe([[0.03, -1.3], [0.3, -0.95], [0.5, -0.5], [0.46, -0.1], [0.2, 0.2], [0.08, 0.36], [0.02, 0.38]].map(([a, b]): Pt => [a! * k, b! * k]), x, y, z, 8, true).ink(band).lathe([[0.48 * k, -0.66 * k], [0.52 * k, -0.5 * k], [0.51 * k, -0.34 * k]], x, y, z, 8, true).ink(ROPE, M.iron, { line: 0 }).rod(x, y + 0.3 * k, z, x, y + 0.75 * k, z, 0.025);
};
/** An anchor standing on its crown. */
function anchor(p: Press, x: number, y: number, z: number, h: number, color: string, lean: number, d: Level) {
  const at = (u: number, v: number): V3 => [x + (u * cos(lean) - v * sin(lean)) * h, y + (u * sin(lean) + v * cos(lean)) * h, z], n = d > 1 ? 7 : 4, m = d > 1 ? 5 : 3;
  p.ink(color); tube(p, at(0, 0.06), at(0, 0.9), 0.06 * h, 0.045 * h, n); tube(p, at(-0.24, 0.78), at(0.24, 0.78), 0.04 * h, 0.04 * h, n);
  for (const e of [-1, 1]) { let last = at(0, 0.05); for (let i = 1; i <= m; i++) { const t = i / m, q = at(e * 0.42 * sin(t * 1.35), 0.05 + 0.36 * (1 - cos(t * 1.35))); tube(p, last, q, 0.062 * h * (1 - t * 0.3), 0.058 * h * (1 - t * 0.35), n, false); last = q; } cut(p, [at(e * 0.38, 0.54), at(e * 0.54, 0.22), at(e * 0.3, 0.26)].map(([a, b]): Pt => [a, b]), z - 0.06 * h, z + 0.06 * h); }
  p.ink(color, M.iron); const c = at(0, 0.98), k = 0.1 * h; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, b = ((i + 1) / 8) * 2 * PI; p.rod(c[0] + k * cos(a), c[1] + k * sin(a), z, c[0] + k * cos(b), c[1] + k * sin(b), z, 0.026 * h); }
}
const quadOf = (p: Press, a: V3, b: V3, c: V3, e: V3, turn: boolean) => (turn ? p.quad(...b, ...a, ...e, ...c) : p.quad(...a, ...b, ...c, ...e));

export const docknine: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  p.ink(paint("#b98d78"), M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
  roof();
  front();
  store();
  bridge();
  bays(p, d, { floor: [paint("#9a8f86"), M.paving], wall: [PALE, M.plank], low: [SEA, M.plank], ceil: [C.wood, M.plank], h: 6.7, dado: 1.7 });
  p.shine(0.2, FL, 5.2, 8.5, 0.9, 1).shine(6.5, FL, 5.2, 8, 0.8, 1).shine(-7.4, FL, 5.4, 7.5, 0.8, 1).shine(3.2, FL, 7.4, 6, 0.6, 5);
  if (!near) return;
  crane();
  inside();
  quay();

  /* ---- the shed ---- */
  function roof() {
    const n = [3, 5, 8][d]!, m = [1, 2, 5][d]!, tint = [TIN, TIN, paint("#7f979b"), TIN, RUST, TIN, paint("#5d777f"), TIN, paint("#c98a4a"), TIN, TIN];
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, za = prow(a), zb = prow(b);
      for (let j = 0; j < m; j++) { const u = j / m, v = (j + 1) / m, z = (q: number, t: number) => BACK_EDGE + (q - BACK_EDGE) * t; p.ink(fine ? tint[(i * 3 + j * 5 + (e > 0 ? 4 : 0) + i * j) % 11]! : TIN, M.tin); quadOf(p, shell(e, a, z(za, u)), shell(e, a, z(za, v)), shell(e, b, z(zb, v)), shell(e, b, z(zb, u)), e > 0); }
      if (!near) continue;
      // Below: pale boards on ribs, as in the inside of a boat.
      p.ink(PALE, M.plank, { hollow: 0.35 }); quadOf(p, shell(e, a, FRONT - 0.1, -0.16), shell(e, a, za, -0.16), shell(e, b, zb, -0.16), shell(e, b, FRONT - 0.1, -0.16), e < 0);
      p.ink(WHITE); quadOf(p, shell(e, a, za + 0.03, -0.62), shell(e, b, zb + 0.03, -0.62), shell(e, b, zb + 0.03, 0.08), shell(e, a, za + 0.03, 0.08), e > 0); quadOf(p, shell(e, a, za + 0.03, 0.08), shell(e, a, za - 0.2, 0.08), shell(e, b, zb - 0.2, 0.08), shell(e, b, zb + 0.03, 0.08), e < 0);
      quadOf(p, shell(e, a, za + 0.02, -0.62), shell(e, a, za - 0.16, -0.62), shell(e, b, zb - 0.16, -0.62), shell(e, b, zb + 0.02, -0.62), e > 0);
      p.ink(SEA, M.paint, { line: 1 }); quadOf(p, shell(e, a, za + 0.05, -0.4), shell(e, b, zb + 0.05, -0.4), shell(e, b, zb + 0.05, -0.16), shell(e, a, za + 0.05, -0.16), e > 0);
      p.ink(WHITE); quadOf(p, shell(e, b, BACK_EDGE - 0.03, -0.5), shell(e, a, BACK_EDGE - 0.03, -0.5), shell(e, a, BACK_EDGE - 0.03, 0.06), shell(e, b, BACK_EDGE - 0.03, 0.06), e > 0);
      if (fine) { p.ink(C.wood); for (const z of [FRONT + 0.55, FRONT + 1.5, FRONT + 2.4]) if (z < za - 0.2) p.rod(...shell(e, a, z, -0.24), ...shell(e, b, z, -0.24), 0.1); }
    }
    if (!near) return;
    for (const e of [-1, 1]) { const x = CX + e * (w - 0.27), z = prow(0); p.ink(NIGHT, M.iron).box(x - 0.4, x + 0.4, S - 0.2, S + 0.06, FRONT, z + 0.1, ""); p.box(x - 0.4, x + 0.4, S - 0.2, S + 0.06, BACK_EDGE - 0.1, BACK_EDGE + 0.5, ""); if (fine) { p.ink(C.brass, M.iron, { line: 1 }); for (const u of [-0.22, 0.22]) disc(p, x + u, S - 0.07, z + 0.1, 0.07, 0.04, 6); onSide(p, 1, x + 0.4, FRONT + 0.5, () => { for (const u of [-0.3, 0.3]) disc(p, u, S - 0.07, 0, 0.07, 0.04, 6); }); } p.ink(PALE, M.plank); p.rod(x, S - 0.2, z - 0.2, x - e * 0.25, S - 1.2, FRONT + 0.05, 0.12); }
    p.ink(RUST, M.tin).box(CX - 0.3, CX + 0.3, TOP - 0.05, TOP + 0.18, BACK_EDGE, prow(1) - 0.1, "d");
    // The number of the berth, for ships that no longer come. It is painted across the bent tin.
    p.ink(WHITE, M.paint, { line: 1 }); for (const q of nine(fine ? 12 : 8)) { const [a, b, c, f] = q.map(([x, y]) => shell(-1, 0.52 + y * 0.115, -2.3 + x * 1.45, 0.05)); quadOf(p, a!, b!, c!, f!, false); }
    // Two swan-necked vents and the gulls that own them.
    for (const z of [-5.4, -1.2]) { p.ink(SEA, M.iron).lathe([[0.42, TOP - 0.3], [0.42, TOP + 0.7], [0.62, TOP + 0.8], [0.62, TOP + 1.2], [0.08, TOP + 1.5]], CX, 0, z, fine ? 9 : 6, false); if (fine) gull(p, CX, TOP + 1.48, z, z > -3 ? 0.7 : 2.4); }
    if (fine) { gull(p, CX, TOP + 0.18, 4.6, -0.8); person(p, out, CX - 0.72, 7.3, FRONT - 0.45, -0.3, 161, 3, "youth"); gull(p, CX - 1.2, over(1.2) + 0.08, 1.8, 0.4); }
  }
  /** Boards with tar on them, tin where a board gave up, and the hatch the crane works through. */
  function front() {
    const y0 = 5.1, y1 = 7.3, y2 = 10.1, hw = 1.25, X = (y: number) => min(HW, wide(y) - 0.12), z = FRONT, line = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), n = fine ? 5 : near ? 3 : 2;
    onSide(p, 1, 9.6, -2.4, () => p.ink(TAR, M.plank).face(-5.6, 5.6, 0, y0, 0)); onSide(p, -1, -3.2, -2.4, () => p.ink(TAR, M.plank).face(-5.6, 5.6, 0, y1, 0));
    const rise = (x: number) => over(x) - 0.12;
    p.ink(TAR, M.plank); p.at(CX, 0, 0, 0, () => {
      wall(p, -HW, HW, 0, y0, [hole("flat", 0.2 - CX, 6.1, 0, HEAD, 0), hole("flat", 6.475 - CX, 5.15, 0, HEAD, 0)], z); p.face(-HW, HW, y0, y1, z);
      for (const e of [-1, 1]) { const o = [...line(-HW, -X(y2), n), ...line(-X(y2), -hw, 1).slice(1)].map((x): [Pt, Pt] => [[x, y1], [x, min(y2, rise(x))]]), l = e < 0 ? o : o.map(([a, b]): [Pt, Pt] => [[-a[0], a[1]], [-b[0], b[1]]]).reverse(); p.ribbon(l.map((q) => q[0]), l.map((q) => q[1]), z); }
      const t = line(-X(y2), X(y2), n * 2); p.ribbon(t.map((x): Pt => [x, y2]), t.map((x): Pt => [x, max(y2, rise(x))]), z);
    });
    onBack(p, -8, () => { const t = line(-HW, HW, n * 2); p.ink(TAR, M.plank).ribbon(t.map((x): Pt => [x - CX, 0]), t.map((x): Pt => [x - CX, rise(x)]), 0); });
    // The loft: light, sails and a man who is never in a hurry.
    p.ink(paint("#d99a52"), M.plank, { glow: 0.6, hollow: 0.1 }).face(CX - hw - 0.3, CX + hw + 0.3, y1, y2, z - 1.6); p.at(CX - hw, 0, z - 0.8, PI / 2, () => p.face(-0.8, 0.8, y1, y2, 0)); p.at(CX + hw, 0, z - 0.8, -PI / 2, () => p.face(-0.8, 0.8, y1, y2, 0)); p.ink(C.wood, M.plank, { glow: 0.3 }).slab(CX - hw, CX + hw, z - 1.6, z, y1).slab(CX - hw, CX + hw, z - 1.6, z, y2, true);
    if (!near) { p.ink(NIGHT).box(-1.9, 8.8, 5.2, 6.5, FRONT, FRONT + 0.1, "b"); p.ink(WHITE); for (const q of nine(8)) p.at(-0.35, 8.35, FRONT + 0.03, 0, () => { const [a, b, c, f] = q; p.quad(...a!, 0, ...b!, 0, ...c!, 0, ...f!, 0); }); return; }
    // Two leaves folded back against the wall.
    for (const e of [-1, 1]) p.at(CX + e * hw, 0, z, e * -0.5, () => { const a = e < 0 ? -1.25 : 0, b = e < 0 ? 0 : 1.25; p.ink(SEA, M.plank).box(a, b, y1 + 0.05, y2 - 0.05, 0.02, 0.12, ""); p.ink(WHITE); p.box(a + 0.04, b - 0.04, y1 + 0.2, y1 + 0.38, 0.12, 0.18, "b").box(a + 0.04, b - 0.04, y2 - 0.4, y2 - 0.22, 0.12, 0.18, "b"); if (fine) p.rod(a + 0.1, y1 + 0.36, 0.14, b - 0.1, y2 - 0.38, 0.14, 0.07); });
    p.ink(WHITE).box(CX - hw - 0.16, CX + hw + 0.16, y1 - 0.2, y1, z, z + 0.5, "b").box(CX - hw - 0.16, CX + hw + 0.16, y2, y2 + 0.2, z, z + 0.2, "b");
    // The nine. It is as high as a house door and can be read from the ferry.
    p.ink(paint("#fbe6b8"), M.paint, { line: 1, glow: 0.45 }); p.at(-0.35, 8.55, z + 0.03, 0, () => { for (const q of nine(fine ? 16 : 10)) { const [a, b, c, f] = q.map(([x, y]): Pt => [x * 1.04, y * 0.98]); p.quad(...a!, 0, ...b!, 0, ...c!, 0, ...f!, 0); } });
    // A round window, out of a ship that carried tea.
    const px = 6.75, py = 8.55; p.ink(C.brass, M.iron).plate(circle(px, py, 1.08, fine ? 16 : 9), z, z + 0.14); p.ink(SEA, M.glass, { phase: 101 }).plate(circle(px, py, 0.84, fine ? 16 : 9), z + 0.1, z + 0.16); p.ink(C.brass); p.box(px - 0.05, px + 0.05, py - 0.84, py + 0.84, z + 0.16, z + 0.2, "bud").box(px - 0.84, px + 0.84, py - 0.05, py + 0.05, z + 0.16, z + 0.2, "blr");
    if (fine) for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.2; p.ink(NIGHT, M.paint, { line: 0 }); disc(p, px + cos(a) * 0.96, py + sin(a) * 0.96, z + 0.14, 0.05, 0.02, 5); }
    // Honest repairs: tin, new boards, one door off a truck.
    const patch = (x0: number, x1: number, a: number, b: number, c: string, k: 10 | 12) => { p.ink(c, k).box(x0, x1, a, b, z, z + 0.05, "b"); if (!fine) return; p.ink(NIGHT, M.paint, { line: 0 }); for (const u of [x0 + 0.08, x1 - 0.08]) for (const v of [a + 0.1, b - 0.1]) p.face(u - 0.03, u + 0.03, v - 0.03, v + 0.03, z + 0.065); };
    patch(-2.95, -1.75, 6.75, 7.9, RUST, M.tin); patch(8.35, 9.45, 6.72, 7.85, TIN, M.tin); patch(4.75, 5.35, 7.3, 9.9, PALE, M.plank); patch(1.05, 1.6, 10.25, 11.7, PALE, M.plank); patch(4.3, 5.7, 10.35, 11.2, RUST, M.tin); patch(8.0, 8.9, 8.2, 8.95, C.mustard, M.tin);
    // At night the lamps inside find every gap.
    p.ink(paint("#c98a3c"), M.lamp, { phase: 7, line: 0 }); for (const [x, a, b] of fine ? [[-2.35, 8.0, 8.7], [-1.62, 9.7, 10.4], [1.32, 7.4, 8.9], [0.75, 11.8, 12.3], [2.6, 10.6, 12.4], [3.9, 11.0, 12.9], [5.65, 7.2, 8.3], [5.5, 9.4, 10.1], [7.95, 7.2, 8.0], [6.1, 10.4, 11.0]] as const : [[1.32, 7.4, 8.9], [3.9, 11, 12.9]] as const) p.face(x, x + 0.06, a, b, z + 0.02);
    // The frame of the doors: squared timber with iron straps.
    p.ink(PALE, M.plank, { hollow: 0.3 }).slab(-2.85, 3.25, z - 0.68, z, HEAD, true).slab(3.9, 9.05, z - 0.68, z, HEAD, true);
    for (const [a, b] of [[-3.24, -2.81], [3.21, 3.94], [9.01, 9.7]] as const) { p.ink(TAR, M.plank).box(a, b, 1.9, HEAD + 0.3, z - 0.7, z + 0.16, "bd"); p.ink(RUST, M.plank).box(a, b, 0.3, 1.78, z - 0.7, z + 0.16, "bd"); p.ink(WHITE).box(a - 0.02, b + 0.02, 1.76, 1.92, z - 0.72, z + 0.18, "b"); p.ink(C.stone, M.block).box(a - 0.05, b + 0.05, 0, 0.36, z - 0.75, z + 0.21, "bd");
      if (!fine) continue;
      p.ink(WHITE, M.paint, { line: 0 }); for (let i = 0; i < 9; i++) { const y = 2.1 + i * 0.26, l = i % 3 ? 0.13 : 0.24; p.face(a + 0.06, a + 0.06 + l, y, y + 0.07, z + 0.18); onSide(p, 1, b + 0.02, z - 0.27, () => p.face(-0.36, -0.36 + l * 1.3, y, y + 0.07, 0)); }
      p.ink(NIGHT, M.iron).box(a - 0.03, b + 0.03, 4.3, 4.44, z - 0.72, z + 0.19, "b"); }
    p.ink(WHITE).box(-3.24, 9.7, HEAD, HEAD + 0.3, z, z + 0.18, "b");
    for (const [x, e] of [[-2.81, 1], [3.21, -1], [3.94, 1], [9.01, -1]] as const) { p.ink(WHITE); cut(p, [[x, HEAD - 1.1], [x + e * 1.1, HEAD], [x + e * 0.75, HEAD], [x, HEAD - 0.75]], z - 0.4, z - 0.1); }
    board(p, out, "docknine", CX + 0.25, 5.95, z + 0.03, 10.6, C.mustard, 0.14);
    if (fine) for (const x of [-0.8, 7.4]) swan(p, x, 6.6, z + 0.12, SAFE, d, 1.15);
    onSide(p, 1, 9.6, -2.4, () => { for (const x of fine ? [-3.4, 0, 3.4] : [0]) framed(p, x, 1.9, 1.9, 1.9, 0, { trim: WHITE, wood: SEA, cols: 3, phase: LIT[(x + 4) & 3]! }); });
    onBack(p, -8, () => { for (const x of [-6.9, -3.2, 0.5]) framed(p, x, 2, 2, 2, 0, { trim: WHITE, wood: SEA, cols: 3, phase: 136 }); p.ink(RUST, M.tin).box(-CX - 5.6, -CX - 3.9, 5.4, 7.2, 0, 0.05, "b").box(-CX + 2.6, -CX + 3.7, 5.2, 8.1, 0, 0.05, "b").ink(PALE, M.plank).box(-CX - 3.1, -CX - 2.5, 0.2, 4.6, 0, 0.05, "b").ink(TIN, M.tin).box(-CX - 1.9, -CX + 0.4, 10.7, 11.8, 0, 0.05, "b"); if (fine) lifeRing(p, -CX + 5.2, 5.6, 0.16, 0.7, SAFE); p.ink(WHITE).box(-CX - 1.6, -CX + 1.6, 6.8, 10, 0, 0.1, "b").ink(SEA, M.plank).box(-CX - 1.45, -CX + 1.45, 6.95, 9.85, 0.1, 0.16, "b"); });
  }
  /** A rail out of the loft and over the pavement, with somebody's engine on the hook. */
  function crane() {
    const y = 10.55, z1 = 6.9, zh = 5.2;
    p.ink(C.mustard, M.iron).box(CX - 0.17, CX + 0.17, y, y + 0.42, FRONT - 1.4, z1, ""); p.box(CX - 0.26, CX + 0.26, y - 0.06, y + 0.04, FRONT - 1.4, z1, "").box(CX - 0.26, CX + 0.26, y + 0.38, y + 0.48, FRONT - 1.4, z1, "");
    p.ink(NIGHT); for (let i = 0; i < 3; i++) p.box(CX - 0.28, CX + 0.28, y - 0.08, y + 0.5, z1 - 0.3 - i * 0.5, z1 - 0.06 - i * 0.5, "");
    p.ink(SEA, M.iron); for (const e of [-1, 1]) p.rod(CX + e * 1.6, y + 1.3, FRONT, CX + e * 0.1, y + 0.45, z1 - 1.8, 0.08); p.rod(CX, TOP - 0.5, prow(1) - 0.4, CX, y + 0.45, prow(1) - 0.4, 0.09);
    hook(p, CX, zh, y, 9.25, SAFE);
    p.ink(NIGHT, M.iron, { line: 1 }); for (const [a, b] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]] as const) p.rod(CX + a, 8.15, zh + b, CX + 0.04, 9.15, zh, 0.035);
    motor(p, CX, 7.1, zh, 0.5, C.teal, 1.15, d);
    // Dressed for a holiday that nobody took down.
    bunting(p, [-8.0, 16.0, -2.6], [CX, TOP + 0.1, prow(1) - 0.1], 0.9, fine ? 13 : 7, d, [C.red, WHITE, C.navy, C.mustard, SEA, SAFE]); p.ink(NIGHT, M.iron, { line: 0 }); const wire = (t: number): V3 => [-8.0 + (CX + 8.0) * t, 16.0 + (TOP - 15.9) * t - 3.6 * t * (1 - t), -2.6 + (prow(1) + 2.5) * t]; cable(p, [0, 1, 2, 3, 4, 5, 6].map((i) => wire(i / 6)), 0.025);
  }

  /* ---- the store on the left, and what stands on it ---- */
  function store() {
    const [x, z, hw, hd] = W0.left, L = x - hw, F = z + hd;
    p.ink(TAR, M.plank); block(p, W0.left, 0, DECK - 0.15); p.ink(near ? PALE : TIN, M.plank).slab(L - 0.3, x + hw, z - hd - 0.2, F + 0.45, DECK);
    p.ink(WHITE).box(L - 0.32, x + hw - 0.1, DECK - 0.32, DECK - 0.01, z - hd - 0.22, F + 0.47, "ur"); p.ink(PALE, M.plank, { hollow: 0.35 }).slab(L - 0.3, x + hw, F, F + 0.45, DECK - 0.33, true);
    if (!near) { p.ink(C.red); cut(p, [[-9.7, 6.7], [-3.8, 6.7], [-3.4, 7.9], [-6.5, 7.6], [-10.4, 8.5]], 0.6, 2.6); p.ink(WHITE).box(-9.6, -3.9, DECK, DECK + 0.7, F + 0.3, F + 0.42, "b"); framed(p, -7.85, 2.35, 1.7, 1.7, F, { trim: WHITE, wood: SEA, cols: 3, rows: 3, phase: 66 }); p.ink(SEA, M.plank).box(-6.25, -3.3, 0.2, HEAD, F, F + 0.2, "b"); return; }
    // A boat on trestles waits for its second coat.
    p.at(-6.95, 7.05, 1.55, -PI / 2, () => skiff(p, 0));
    p.ink(PALE, M.plank); for (const u of [-8.9, -5.0]) { p.box(u - 0.12, u + 0.12, 6.52, 6.72, 0.5, 2.6, ""); for (const e of [-1, 1]) for (const q of fine ? [-0.45, 0.45] : [0]) p.rod(u + q, DECK, 1.55 + e * 0.95, u, 6.56, 1.55 + e * 0.75, 0.07); }
    rail(p, L - 0.2, F + 0.35, x + hw - 0.5, F + 0.35, DECK, 0.72, WHITE, 1); rail(p, L - 0.2, z - hd, L - 0.2, F + 0.35, DECK, 0.72, WHITE, 1);
    if (fine) { for (const [u, c] of [[-4.2, C.mustard], [-8.0, SAFE], [-7.6, SEA]] as const) p.ink(c).lathe([[0.17, 0], [0.17, 0.34], [0.02, 0.33]], u, DECK, 2.95, 7, true); person(p, out, -6.3, DECK, 3.05, PI + 0.2, 131, 7, "worker"); gull(p, -9.75, 8.55, 1.55, -1.2); }
    // The front: one leaf of the great door slid aside, and the net store.
    p.ink(NIGHT, M.iron).box(-6.6, -3.24, HEAD + 0.06, HEAD + 0.2, F, F + 0.28, "b");
    p.ink(SEA, M.plank).box(-6.25, -3.3, 0.2, HEAD, F + 0.08, F + 0.22, "b"); p.ink(WHITE); for (const [a, b] of [[0.2, 0.5], [2.4, 2.66], [HEAD - 0.32, HEAD]] as const) p.box(-6.25, -3.3, a, b, F + 0.22, F + 0.3, "b"); for (const a of [-6.25, -3.56]) p.box(a, a + 0.26, 0.2, HEAD, F + 0.22, F + 0.3, "bud");
    for (const [a, b] of [[0.5, 2.4], [2.66, HEAD - 0.32]] as const) p.rod(-5.96, a, F + 0.24, -3.6, b, F + 0.24, 0.09);
    framed(p, -7.85, 2.35, 1.7, 1.7, F, { trim: WHITE, wood: SEA, cols: 3, rows: 3, phase: 66 });
    onSide(p, -1, L, z, () => { for (const u of [-3.2, 0.6]) framed(p, u, 2, 1.7, 1.8, 0, { trim: WHITE, wood: SEA, cols: 3, phase: u > 0 ? 171 : 8 }); if (fine) { p.ink(RUST, M.tin).box(2.2, 3.6, 0.6, 2.4, 0, 0.05, "b"); lifeRing(p, 4.4, 3.4, 0.15, 0.62, SAFE); } });
    onBack(p, z - hd, () => framed(p, 6.4, 2, 2, 1.8, 0, { trim: WHITE, wood: SEA, phase: 9 }));
    if (!fine) return;
    p.ink(RUST, M.tin).box(-9.5, -8.85, 0.7, 2.0, F, F + 0.05, "b").ink(PALE, M.plank).box(-9.05, -8.9, 2.3, 5.1, F, F + 0.05, "b");
    // Net, cork and colour along the eave.
    const at = (i: number, j: number): V3 => [-9.55 + i * 0.46, 5.3 - 0.3 * sin(PI * ((i / 3) % 1)) - j * 0.34 * (i < 3 ? 1 + 0.25 * (2 - i) : 0.8), F + 0.3 + 0.07 * sin(i * 2.1 + j)];
    p.ink(paint("#c9b277"), M.iron, { line: 0 }); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { if (i > 2 && j > 1) continue; p.rod(...at(i, j), ...at(i + 1, j + 1), 0.022).rod(...at(i + 1, j), ...at(i, j + 1), 0.022); }
    p.ink(ROPE, M.iron); cable(p, [0, 1, 2, 3, 4, 5, 6].map((i) => at(i, 0)), 0.045); for (let i = 0; i <= 6; i += 2) { const q = at(i, 0); disc(p, q[0], q[1], q[2], 0.12, 0.12, 6); }
    for (const [i, [u, y, k]] of ([[-9.4, 3.5, 0.75], [-8.98, 2.9, 0.6], [-6.72, 4.0, 0.7], [-6.5, 3.2, 0.55]] as const).entries()) buoy(p, u, y, F + 0.38, k, [SAFE, C.mustard, SEA, C.crimson][i]!, WHITE);
    lifeRing(p, -4.78, 3.55, F + 0.36, 0.72, SAFE, WHITE);
  }

  /** The bridge of the trawler Sitara. Green light to starboard, red to port, as it should be. */
  function bridge() {
    const [x, z] = W0.bridge, y0 = DECK, y1 = 8.0, y2 = 10.4;
    p.at(x, 0, z, 0, () => {
      p.ink(WHITE).box(-2.0, 2.0, y0, y1, -1.7, 1.5, "d"); p.ink(near ? C.crimson : WHITE).box(-2.5, 2.5, y1, y1 + 0.95, -1.8, 1.9, near ? "" : "d");
      // Glass that leans out, so rain runs off it.
      const o = 0.22, ya = y1 + 0.95, yb = y2 - 0.12;
      for (const [yaw, a, b] of [[0, 2.5, 1.9], [PI / 2, 1.85, 2.5], [PI, 2.5, 1.8], [-PI / 2, 1.85, 2.5]] as const) p.at(0, 0, 0, yaw, () => {
        p.ink(SEA, M.glass, { phase: LIT[yaw ? 2 : 0]! }).quad(-a, ya, b, a, ya, b, a, yb, b + o, -a, yb, b + o, [0, 0, 5, 0, 5, 1, 0, 1]); if (!near) return;
        p.ink(WHITE); const n = yaw === 0 ? 5 : 3; for (let i = 0; i <= n; i++) { const u = -a + (2 * a * i) / n; p.rod(u, ya, b + 0.03, u, yb, b + o + 0.03, 0.08); } p.box(-a - 0.06, a + 0.06, ya - 0.08, ya + 0.08, b, b + 0.14, "b");
      });
      p.ink(WHITE, M.paint, { hollow: 0.2 }).box(-3.0, 3.0, y2 - 0.12, y2 + 0.14, -2.3, 2.6, "");
      // Funnel and mast.
      p.ink(C.red).lathe([[0.8, y0], [0.72, 11.2]], 0.1, 0, -3.3, near ? 10 : 6, near).ink(WHITE).lathe([[0.79, 9.6], [0.77, 10.4]], 0.1, 0, -3.3, near ? 10 : 6, near).ink(NIGHT).lathe([[0.74, 11.2], [0.7, 12.2], [0.5, 12.2], [0.5, 11.8], [0.02, 11.7]], 0.1, 0, -3.3, near ? 10 : 6, near);
      p.ink(PALE).rod(-1.2, y2, 0.2, -1.2, 16.4, 0.2, near ? 0.12 : 0.18); p.ink(PALE).rod(-3.0, 13.9, 0.2, 0.6, 13.9, 0.2, 0.08);
      // Lamps on the wings: they are the first thing you see from the water.
      for (const [u, c] of [[-2.86, "#2fd08a"], [2.86, "#ff4a3c"]] as const) { p.ink(NIGHT).box(u - 0.26, u + 0.26, y1 + 1.05, y1 + 1.72, 1.7, 1.86, ""); p.ink(paint(c), M.lamp, { phase: 8, line: 1 }).lathe([[0.2, y1 + 1.1], [0.24, y1 + 1.36], [0.18, y1 + 1.62]], u, 0, 2.08, near ? 7 : 4, false); }
      if (!near) return;
      p.ink(NIGHT, M.iron, { line: 0 }); p.rod(-1.2, 16.2, 0.2, 0.1, 12.2, -3.2, 0.025).rod(-1.2, 16.2, 0.2, -2.9, y2 + 0.1, 2.4, 0.025);
      p.ink(WHITE, M.lamp, { phase: 9 }).lathe([[0.2, 16.4], [0.24, 16.62], [0.02, 16.9]], -1.2, 0, 0.2, 6, true);
      // Code flags on a hoist: two strings that spell welcome.
      const tint = [C.red, C.mustard, C.navy, WHITE, SEA, SAFE];
      for (const [q, u] of [-2.85, 0.45].entries()) for (let i = 0; i < (fine ? 4 : 2); i++) { const y = 13.1 - i * 0.86, a = tint[(i * 2 + q) % 6]!, b = tint[(i * 2 + q + 3) % 6]!, e = 0.9; for (const back of [0, 1]) p.at(u, 0, 0.2, back ? PI : 0, () => { p.ink(a, M.cloth, { line: 1 }); const s = back ? -1 : 1; p.quad(min(0, s * e), y, 0.01, max(0, s * e), y, 0.01, max(0, s * e), y + 0.66, 0.01, min(0, s * e), y + 0.66, 0.01); if (fine) p.ink(b, M.cloth, { line: 1 }).face(min(s * 0.24, s * 0.62), max(s * 0.24, s * 0.62), y + 0.2, y + 0.46, 0.035); }); }
      for (const u of [-1.0, 0, 1.0]) { p.ink(C.brass); disc(p, u, 6.95, 1.5, 0.36, 0.08, fine ? 10 : 6); p.ink(SEA, M.glass, { phase: 206 }).plate(circle(u, 6.95, 0.25, fine ? 10 : 6), 1.56, 1.6); }
      if (!fine) return;
      p.ink(C.brass); p.lathe([[0.03, y2 + 0.8], [0.16, y2 + 0.72], [0.22, y2 + 0.4], [0.32, y2 + 0.28]], 1.4, 0, 1.7, 8, true); p.ink(C.ink, M.iron).rod(1.4, y2 + 0.1, 1.7, 1.4, y2 + 0.9, 1.7, 0.04);
      onSide(p, 1, 2.0, 0, () => { p.ink(C.crimson, M.plank).box(-0.5, 0.5, y0, y1 - 0.15, 0, 0.06, "b"); }); lifeRing(p, 0, y1 + 0.46, 1.98, 0.36, SAFE, WHITE, 10);
      gull(p, 2.5, y2 + 0.14, 2.2, 0.9); gull(p, 0.4, 14.0, 0.2, 0.2);
    });
  }

  /* ---- the bays ---- */
  function inside() {
    p.ink(WHITE); for (const z of [-5.6, -2.8, 0]) p.box(-2.87, 9.1, 6.3, 6.65, z - 0.14, z + 0.14, "ulr");
    bayLamps(p, d, 6.5, SAFE, 5.0);
    if (!fine) return;
    marked(p, d, C.mustard);
    tools(p, -2.3, 2.7, 2.1, 4.1, -7.58, TAR, 5); shelfOf(p, -2.5, 2.9, 4.95, -7.58, 13); shelfOf(p, 3.8, 9.0, 4.0, -7.58, 17); chest(p, 4.3, -6.7, 0.1, C.mustard, d); tyreStack(p, 8.62, FL, -7.05, 0.46, 4, 6);
    // Charts, oars and a coat on the wall you pass on the way out.
    p.at(-2.86, 0, -2.4, PI / 2, () => {
      p.ink(C.bark).box(-4.4, -1.5, 2.2, 4.5, 0, 0.07, "b").ink(paint("#8fc0bd"), M.paint, { glow: 0.5 }).face(-4.28, -1.62, 2.32, 4.38, 0.08); p.ink(paint("#ecd7a0"), M.paint, { line: 1, glow: 0.5 }); cut(p, [[-4.28, 4.38], [-4.28, 3.1], [-3.8, 3.3], [-3.5, 3.0], [-3.1, 3.5], [-2.7, 3.4], [-2.5, 3.9], [-2.0, 4.0], [-1.9, 4.38]], 0.08, 0.1); p.flat([[-2.5, 2.5], [-2.1, 2.45], [-1.95, 2.7], [-2.3, 2.85]], 0.1);
      p.ink(C.red, M.paint, { line: 0, glow: 0.5 }); for (let i = 0; i < 5; i++) p.face(-3.5 + i * 0.26, -3.38 + i * 0.26, 2.95 - i * 0.06, 3.0 - i * 0.06, 0.12); disc(p, -3.6, 3.0, 0.1, 0.09, 0.03, 7);
      for (const [i, y] of [2.2, 2.75].entries()) { p.ink(i ? SAFE : SEA, M.plank, { glow: 0.4 }).box(-0.8, 0.5, y - 0.18, y + 0.18, 0.1, 0.16, "b"); p.ink(PALE, M.plank, { glow: 0.4 }).box(0.5, 4.2, y - 0.06, y + 0.06, 0.08, 0.2, "b"); }
      lifeRing(p, 1.4, 4.0, 0.16, 0.6, C.crimson); buoy(p, 2.9, 4.4, 0.4, 0.8, C.mustard, C.navy); buoy(p, 3.8, 4.2, 0.4, 0.66, SAFE, WHITE);
    });
    person(p, out, 4.25, FL, 1.5, 0.25, 141, 4, "worker"); person(p, out, 3.6, FL, -4.5, 0.9, 143, 7, "worker");
  }
  /** Things that came off boats. None of it is for sale, all of it can be talked about. */
  function quay() {
    const [ax, az] = W0.anchor;
    anchor(p, ax, FL, az, 2.7, RUST, 0.1, d);
    p.ink(NIGHT, M.iron); cable(p, [[ax - 0.3, 2.75, az], [ax - 0.9, 1.4, az + 0.1], [ax - 1.2, 0.3, az + 0.2], [ax + 0.2, 0.2, az + 0.45], [ax + 1.0, 0.2, az + 0.3]], 0.07);
    if (!fine) return;
    coil(p, -9.3, FL, 4.1, 0.44, 3); for (const [x, y, c] of [[-5.75, 0, PALE], [-5.7, 0.62, SEA]] as const) { p.ink(c, M.plank).box(x - 0.45, x + 0.45, FL + y, FL + y + 0.6, 3.6, 4.4, "d"); }
    p.ink(C.steel, M.goods, { phase: 8 }).box(-6.1, -5.3, FL + 1.2, FL + 1.32, 3.68, 4.32, "d"); cat(p, -4.95, FL, 4.05, -0.8, C.steel);
    person(p, out, -3.9, FL, 4.15, 0.4, 151, 1, "elder"); p.ink(C.mustard).lathe([[0.4, 0], [0.4, 0.6], [0.02, 0.6]], -3.9, FL, 4.0, 9, false); p.ink(SEA, M.goods, { phase: 30 }).lathe([[0.46, 0], [0.36, 0.22], [0.02, 0.3]], -3.3, FL, 4.1, 8, true);
    p.ink(SAFE).lathe([[0.5, 0], [0.48, 0.55], [0.53, 0.6], [0.48, 0.65], [0.5, 1.6], [0.02, 1.58]], 9.95, FL, 3.95, 10, true); coil(p, 9.95, FL + 1.6, 3.95, 0.36, 2);
  }
};
