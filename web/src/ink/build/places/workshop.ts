import { awning } from "../facade";
import { mural } from "../murals";
import { C, M, PI, ball, board, box, circle, cos, cut, festoon, framed, hole, hood, longTable, paved, person, postLamp, poster, reveal, rnd, ropeBed, round, seen, sin, spread, stall, swan, wall, type Draw, type Press, type Pt, type V3 } from "./kit";

/**
 * Al-Noor Auto Works, the old coach works by the quay. Four saw-tooth roofs roll over
 * it like waves, and on each one flies the sign of the house: a wheel with a wing.
 * Three bays are always open. Next door the lorries come to be painted.
 */
const X0 = -34, BAY = 13, FRONT = 8, BACK = -34, INNER = -9, EAVE = 9.4, RISE = 5.4, FL = 0.09;
const TIN = seen("#3f7f86"), GIRDER = seen("#2f6a70"), TILE = seen("#2b7a78"), LIT = [31, 66, 101, 136, 171, 206, 241];
/** The feathers of the wing: height at the wheel, how far each reaches, height at the tip, paint. */
const WING: [number, number, number, string][] = [[1.3, 8.3, -1.5, C.cream], [0.66, 7.1, -1.62, C.mustard], [0.02, 5.9, -1.72, C.cream], [-0.62, 4.8, -1.8, C.crimson], [-1.24, 3.7, -1.86, C.cream]];
const plume = (y0: number, l: number, y1: number, t: number): [Pt, Pt] => { const u = 1.2 + (l - 1.2) * t, v = y0 + (y1 - y0) * t ** 1.6, w = 0.3 * Math.sqrt(1 - t ** 5); return [[u, v - w], [u + 0.12, v + w]]; };
/** Walls that stand in lamplight all day long. */
const STAGE = [seen("#d8953f"), seen("#c9793a"), seen("#dba04e")], DADO = [seen("#7a4a30"), seen("#5f4636"), seen("#8a5232")];
const mid = (i: number) => X0 + BAY * (i + 0.5), fin = (t: number) => EAVE + RISE * (1 - t ** 1.7);

/* ---- parts that the petrol station borrows ---- */
export const RUBBER = seen("#2d2d33");
/** A tyre lying flat. Only the top one of a stack needs its hole. */
export function tyre(p: Press, x: number, y: number, z: number, r: number, paint = RUBBER, n = 10, top = true) {
  p.ink(paint).lathe(top ? [[r * 0.84, 0], [r, r * 0.12], [r, r * 0.42], [r * 0.84, r * 0.54], [r * 0.5, r * 0.54], [r * 0.47, r * 0.3]] : [[r * 0.84, 0], [r, r * 0.12], [r, r * 0.42], [r * 0.84, r * 0.54]], x, y, z, n, true);
  if (top) p.ink(C.ink, M.paint, { hollow: 0.7 }).lathe([[r * 0.47, r * 0.3], [0.02, r * 0.28]], x, y, z, n, false);
}
/** A stack of tyres, each a little off centre. */
export function tyreStack(p: Press, x: number, y: number, z: number, r: number, count: number, seed: number, n = 10, paints = [RUBBER]) {
  const k = rnd(seed);
  for (let i = 0; i < count; i++) tyre(p, x + (k() - 0.5) * 0.2 * r, y + i * r * 0.54, z + (k() - 0.5) * 0.2 * r, r, paints[i % paints.length]!, n, i === count - 1);
}
/** A wheel standing on its rim and facing +z. */
export function upright(p: Press, x: number, y: number, z: number, yaw: number, r: number, rim: string, n = 14, back = true) {
  p.at(x, y + r, z, yaw, () => {
    p.ink(RUBBER).plate(circle(0, 0, r, n), -r * 0.28, r * 0.28, back);
    p.ink(rim).plate(circle(0, 0, r * 0.62, n - 4), r * 0.2, r * 0.34);
    p.ink(C.ink, M.paint, { line: 1 }).flat(circle(0, 0, r * 0.44, 8), r * 0.35);
    p.ink(rim).plate(circle(0, 0, r * 0.2, 6), r * 0.3, r * 0.42);
  });
}
/** An open tin of paint. */
export function pot(p: Press, x: number, y: number, z: number, paint: string, k = 1) {
  p.ink(C.steel).lathe([[0.24 * k, 0], [0.24 * k, 0.44 * k]], x, y, z, 6, true).ink(paint).lathe([[0.25 * k, 0.1 * k], [0.25 * k, 0.32 * k]], x, y, z, 6, true).lathe([[0.24 * k, 0.42 * k], [0.02, 0.43 * k]], x, y, z, 6, false);
}
/** A drum for oil or water. */
export function drum(p: Press, x: number, y: number, z: number, paint: string, d = 2) {
  p.ink(paint).lathe(d > 1 ? [[0.54, 0], [0.52, 0.55], [0.57, 0.6], [0.52, 0.65], [0.54, 1.72], [0.02, 1.7]] : [[0.54, 0], [0.54, 1.72], [0.02, 1.7]], x, y, z, d > 1 ? 9 : 7, true);
}
/** A ladder with two feet. Its rungs run along x, and it stands at z = 0 leaning both ways. */
export function trestle(p: Press, x: number, z: number, yaw: number, h: number, w = 1.1, paint = C.pale, rungs = true) {
  p.at(x, 0, z, yaw, () => {
    p.ink(paint, M.paint, { line: 1 });
    for (const e of [-1, 1]) { for (const q of [-1, 1]) p.rod(q * w * 0.62, 0, e * h * 0.3, q * w * 0.4, h, e * 0.06, 0.06); if (rungs) for (let i = 1; i < round(h / 0.62); i++) { const t = (i * 0.62) / h; p.rod(-w * (0.62 - 0.22 * t), t * h, e * h * 0.3 * (1 - t), w * (0.62 - 0.22 * t), t * h, e * h * 0.3 * (1 - t), 0.045); } }
  });
}
/** An enamel lamp on a cord. y is the height of its rim. */
export function enamel(p: Press, x: number, y: number, z: number, paint: string, cord = 1.6, k = 1) {
  p.ink(C.ink, M.iron, { line: 0 }).rod(x, y + 0.4 * k, z, x, y + cord, z, 0.03);
  p.ink(paint).lathe([[0.74 * k, 0], [0.56 * k, 0.2 * k], [0.06, 0.6 * k]], x, y, z, 8, true);
  p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, -0.14 * k], [0.5 * k, 0.04 * k]], x, y, z, 7, true);
}
/** A star with n points. */
export const star = (x: number, y: number, r: number, n = 8, k = 0.5, turn = 0): Pt[] => Array.from({ length: n * 2 }, (_, i) => { const a = turn + (i / n) * PI, q = i % 2 ? r * k : r; return [x + sin(a) * q, y + cos(a) * q]; }).reverse() as Pt[];
/** The side of an old saloon, about 8 long, with its wheels gone: the body, then the cabin. */
const BODY: Pt[] = [[-4.1, 1], [-3.3, 0.74], [-3.2, 1.2], [-2.66, 1.6], [-2.12, 1.2], [-2, 0.7], [2, 0.7], [2.12, 1.2], [2.66, 1.6], [3.2, 1.2], [3.3, 0.74], [4.05, 0.95], [4.2, 1.5], [3.85, 1.95], [2.2, 2.12], [-1.9, 2.14], [-3.4, 2.02], [-4.05, 1.8], [-4.25, 1.4]], CABIN: Pt[] = [[-1.9, 2.1], [2.2, 2.1], [1.4, 2.95], [0.3, 3.16], [-0.8, 3.04]];
export function carShell(p: Press, x: number, y: number, z: number, yaw: number, paint: string, door: string, k = 1) {
  const o = (l: Pt[], f = 1) => l.map(([a, b]): Pt => [a * k * f, b * k]);
  p.at(x, y, z, yaw, () => {
    p.ink(paint); cut(p, o(BODY), -1.5 * k, 1.5 * k); cut(p, o(CABIN), -1.2 * k, 1.2 * k);
    p.ink(C.ink, M.paint, { hollow: 0.4, line: 1 }).quad(-1.86 * k, 2.2 * k, -1.05 * k, -1.86 * k, 2.2 * k, 1.05 * k, -0.9 * k, 3 * k, 0.95 * k, -0.9 * k, 3 * k, -0.95 * k).quad(2.16 * k, 2.2 * k, 1.05 * k, 2.16 * k, 2.2 * k, -1.05 * k, 1.48 * k, 2.9 * k, -0.95 * k, 1.48 * k, 2.9 * k, 0.95 * k);
    p.ink(C.steel); for (const e of [-1, 1]) p.box(e * 4.2 * k - 0.16, e * 4.2 * k + 0.16, 1.02 * k, 1.24 * k, -1.56 * k, 1.56 * k, "");
    for (const e of [0, PI]) p.at(0, 0, 0, e, () => {
      const f = e ? -1 : 1, m = (l: Pt[]) => o(l, f);
      p.ink(C.ink, M.paint, { hollow: 0.5, line: 1 }).flat(m([[-1.5, 2.2], [-0.05, 2.2], [-0.05, 2.96], [-0.72, 2.9]]), 1.22 * k).flat(m([[0.12, 2.2], [1.85, 2.2], [1.24, 2.82], [0.3, 3], [0.12, 2.98]]), 1.22 * k);
      p.ink(door, M.paint, { line: 1 }).flat(m([[-1.6, 0.86], [-0.1, 0.86], [-0.1, 2.04], [-1.72, 2.04]]), 1.52 * k);
    });
  });
}

export const workshop: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, seg = fine ? 7 : near ? 4 : 2;
  yard();
  for (let i = 0; i < 4; i++) tooth(i);
  shell();
  sign();
  p.at(-37.6, 0, -12, 0, forge);
  p.at(30.8, 0, -9.4, 0, studio);
  if (!near) return;
  bays();
  spares();
  p.at(-37.2, 0, 17.6, 0, tyreShop);
  p.at(32.6, 0, 24, 0, wash);
  corner();
  if (fine) crew();

  function yard() {
    p.ink(seen("#c7a690"), M.paving); spread(p, -41, 41, -40, 39.5, 0.08);
    // The sign of the house is painted on the ground too, for the pilots.
    p.at(mid(0) + 1, 0, 27.5, 0, () => {
      const k = 2.6, at = ([u, v]: Pt): V3 => [u * k, 0.1, -v * k], n = fine ? 6 : 3;
      WING.forEach(([y0, l, y1, paint]) => { p.ink(paint, M.mark); for (let i = 0; i < n; i++) { const [a, b] = plume(y0, l, y1, i / n), [c, e] = plume(y0, l, y1, (i + 1) / n); p.quad(...at(a), ...at(c), ...at(e), ...at(b)); } });
      p.ink(seen("#5d4d4c"), M.mark); paved(p, circle(0, 0, 1.86 * k, fine ? 20 : 10), 0.1); p.ink(C.cream, M.mark); paved(p, circle(0, 0, 1.44 * k, fine ? 18 : 10), 0.115); p.ink(C.mustard, M.mark); paved(p, circle(0, 0, 1.08 * k, fine ? 16 : 8), 0.13); p.ink(C.crimson, M.mark); paved(p, circle(0, 0, 0.42 * k, 10), 0.145);
    });
    if (!near) return;
    // Oil has soaked into the slabs for sixty years.
    p.ink(seen("#97796a"), M.paint, { line: 0 });
    for (const [x, z, r] of [[-28, 15, 2.2], [-13, 13, 1.6], [-2, 16, 1.9], [9, 25, 1.7], [22, 31, 1.6], [12, 14, 1.4]] as const) paved(p, circle(0, 0, 1, fine ? 11 : 7).map(([a, b], i): Pt => [x + a * r * (1 + 0.18 * sin(i * 2.4)), z + b * r * 0.7 * (1 + 0.2 * cos(i * 1.9))]), 0.095);
    // The middle lane is marked out for the next customer.
    p.ink(C.cream, M.mark); for (const e of [-1, 1]) p.slab(mid(1) + e * 4 - 0.16, mid(1) + e * 4 + 0.16, FRONT + 1.6, FRONT + 11, 0.12); p.slab(mid(1) - 4.16, mid(1) + 4.16, FRONT + 11, FRONT + 11.32, 0.12);
    p.ink(C.ink, M.slat).slab(X0 + 1, 5, FRONT + 0.9, FRONT + 1.5, 0.12);
    // Old tyres, half buried and painted, mark the edge of the yard.
    if (fine) for (let i = 0; i < 15; i++) hoop(i < 5 ? -40 + i * 1.75 : 14.5 + i * 1.75, 38.7, 0.82, [C.crimson, C.cream, C.teal, C.mustard][i % 4]!);
    for (const x of [-28.6, -4.6, 22.6]) postLamp(p, x, 37.6, 0, 7.4, GIRDER, d, 2, 1);
    for (const [x, z] of [[-20, 21], [-7, 21], [6, 22], [16, 14]] as const) p.shine(x, 0, z, 13, 0.62, 0);
  }
  function hoop(x: number, z: number, r: number, paint: string) {
    const a: Pt[] = [], b: Pt[] = [], n = 5;
    for (let i = 0; i <= n; i++) { const t = PI - (i / n) * PI; a.push([x + cos(t) * r * 0.55, sin(t) * r * 0.55]); b.push([x + cos(t) * r, sin(t) * r]); }
    p.ink(paint, M.paint, { line: 1 }).ribbon(a, b, z + 0.24).sleeve([...b].reverse(), z - 0.24, z + 0.24);
    p.at(0, 0, 0, PI, () => p.ribbon(a.map(([u, v]): Pt => [-u, v]).reverse(), b.map(([u, v]): Pt => [-u, v]).reverse(), -z + 0.24));
  }

  /** One saw tooth: brick front, glass on the tall side, tin on the long one. */
  function tooth(i: number) {
    const a = X0 + i * BAY, b = a + BAY, line = Array.from({ length: seg + 1 }, (_, k): Pt => [a + (BAY * k) / seg, fin(k / seg)]), g = hole("point", mid(i), 10, 0, 5, 3.1, fine ? 7 : 3), open = i < 3;
    p.ink(C.brick, M.brick, { glow: 0.22 });
    if (open) wall(p, a, b, 0, EAVE, [g], FRONT); else p.face(a, b, 0, EAVE, FRONT);
    p.ribbon(line.map(([x]): Pt => [x, EAVE]), line, FRONT);
    // Roof in two lengths, so it follows the bend of the city.
    p.ink(TIN, M.tin, { phase: i * 17 }); for (let k = 0; k < 3; k++) p.sleeve([...line].reverse(), BACK + k * 14, BACK + (k + 1) * 14 - (k > 1 ? 0.2 : 0));
    p.at(0, 0, BACK, PI, () => p.ink(C.brick, M.brick).ribbon(line.map(([x]): Pt => [-x, EAVE]).reverse(), line.map(([x, y]): Pt => [-x, y]).reverse(), 0));
    p.at(a, 0, (BACK + FRONT) / 2, -PI / 2, () => {
      for (const e of [-21, -7, 7]) p.ink(C.deep, M.glass, { phase: LIT[(i * 2 + e + 21) % 7] }).quad(e, EAVE + 0.5, 0, e + 14, EAVE + 0.5, 0, e + 14, EAVE + RISE, 0, e, EAVE + RISE, 0, [0, 0, 7, 0, 7, 3, 0, 3]);
      if (near) p.ink(C.cream).box(-21, 21, EAVE + 0.3, EAVE + 0.55, 0, 0.16, "b").box(-21, 21, EAVE + RISE - 0.12, EAVE + RISE + 0.16, -0.3, 0.22, "b");
    });
    if (!near) { if (open) p.ink(C.amber, M.room, { phase: 9 + i * 11, hollow: 0.2 }).face(mid(i) - 5, mid(i) + 5, 0.1, 7.6, FRONT + 0.02); p.ink(C.cream).plate(circle(a + 2.9, EAVE + 2.3, 1.5, 8), FRONT, FRONT + 0.1); return; }
    p.ink(C.bark, M.paint, { hollow: 0.25 }).sleeve(line.map(([x, y]): Pt => [x, y - 0.24]), INNER, FRONT - 0.9);
    // Coping along the wave and down the tall side.
    const over = line.map(([x, y]): Pt => [x, y + 0.42]);
    p.ink(C.cream, M.block).ribbon(line, over, FRONT + 0.26).sleeve([...over].reverse(), FRONT - 0.5, FRONT + 0.26).sleeve(line, FRONT, FRONT + 0.26).box(a - 0.12, a + 0.4, EAVE - 0.2, EAVE + RISE + 0.42, FRONT - 0.5, FRONT + 0.26, "d");
    emblem(a + 2.95, EAVE + 2.35, FRONT);
    if (!open) return;
    reveal(p.ink(C.rust, M.brick, { hollow: 0.1 }), g, FRONT - 0.9, FRONT, false);
    hood(p.ink(C.cream, M.block), g, 0.5, FRONT, FRONT + 0.2, 5, fine);
    if (fine) p.at(0, 0, FRONT - 0.9, PI, () => wall(p.ink(C.rust, M.brick), -b, -a, 0, EAVE, [hole("point", -mid(i), 10, 0, 5, 3.1, 4)], 0));
    // Two tall doors, folded back.
    p.ink(TILE, M.plank);
    for (const e of [-1, 1]) p.at(mid(i) + e * 4.9, 0.1, FRONT - 0.9, e * 1.32, () => { const o: Pt[] = [[0, 0], [2.4, 0], [2.4, 4.6], [0, 4.6]]; p.ink(TILE, M.plank); cut(p, o.map(([x, y]): Pt => [-e * x, y]), -0.08, 0.08); if (fine) { p.ink(C.cream); for (const y of [0.3, 2.3, 4.3]) p.box(e > 0 ? -2.3 : 0.1, e > 0 ? -0.1 : 2.3, y - 0.12, y + 0.12, -0.13, 0.13, "lr"); } });
    // The number of the bay on its keystone.
    p.ink(C.cream).plate(circle(mid(i), 8.4, 0.98, fine ? 16 : 8), FRONT, FRONT + 0.34); p.ink(C.crimson).plate(circle(mid(i), 8.4, 0.8, fine ? 16 : 8), FRONT + 0.3, FRONT + 0.38);
    if (fine) digit(i + 1, mid(i), 8.4, FRONT + 0.4);
  }
  /** One, two or three as they are written here. */
  function digit(n: number, x: number, y: number, z: number) {
    const arcs: Pt[] = []; for (let k = 0; k < n - 1; k++) for (let j = 0; j <= 3; j++) { const t = PI * (1 + j / 3); arcs.push([-0.2 + k * 0.34 + 0.17 * cos(t) + 0.17, 0.42 + 0.2 * sin(t)]); }
    const l: Pt[] = n === 1 ? [[0.12, -0.5], [0, 0.1], [-0.1, 0.5]] : [[-0.04, -0.5], [-0.12, 0], [-0.2, 0.42], ...arcs.slice(1)];
    p.ink(C.cream, M.paint, { line: 1 });
    for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1]!, [c, e] = l[i]!, r = Math.hypot(c - a, e - b) || 1, u = ((e - b) / r) * 0.08, v = ((c - a) / r) * 0.08; p.quad(x + a - u, y + b + v, z, x + a + u, y + b - v, z, x + c + u, y + e - v, z, x + c - u, y + e + v, z); }
  }
  /** A wheel, and the wing that streams from it down the slope of the roof. */
  function emblem(x: number, y: number, z: number) {
    p.at(x, y, z, 0, () => {
      const n = fine ? 6 : 3;
      WING.forEach(([y0, l, y1, paint], k) => {
        const low: Pt[] = [], high: Pt[] = [], zz = 0.22 - k * 0.025;
        for (let i = 0; i <= n; i++) { const [a, b] = plume(y0, l, y1, i / n); low.push(a); high.push(b); }
        p.ink(paint, M.paint, { glow: 0.6 }).ribbon(low, high, zz); if (fine) p.sleeve([...high].reverse(), 0, zz);
      });
      p.ink(RUBBER).plate(circle(0, 0, 1.86, fine ? 20 : 10), 0, 0.4); p.ink(C.cream, M.paint, { glow: 0.6 }).plate(circle(0, 0, 1.46, fine ? 18 : 10), 0.3, 0.46);
      p.ink(C.amber, M.lamp, { phase: 8 }).flat(circle(0, 0, 1.24, fine ? 16 : 8), 0.48);
      p.ink(C.cream); for (let i = 0; i < (fine ? 8 : 4); i++) { const a = (i / 8) * PI * (fine ? 1 : 2) + 0.2, c = cos(a) * 1.3, s = sin(a) * 1.3, u = -sin(a) * 0.08, v = cos(a) * 0.08; p.quad(-c - u, -s - v, 0.5, c - u, s - v, 0.5, c + u, s + v, 0.5, -c + u, -s + v, 0.5); }
      p.ink(C.crimson).plate(circle(0, 0, 0.42, 10), 0.4, 0.62);
    });
  }

  /** The outer walls and everything that runs along the whole front. */
  function shell() {
    const l = X0, r = X0 + 4 * BAY, z = (BACK + FRONT) / 2, D = (FRONT - BACK) / 2;
    p.at(l, 0, z, -PI / 2, () => { p.ink(C.brick, M.brick).face(-D, D, 0, EAVE + 0.5, 0); if (near) for (const x of fine ? [6, 12, 17.6] : [12]) framed(p, x, 5.6, 3, 2.6, 0, { wood: TILE, cols: 3, rows: 2, phase: LIT[(x | 0) % 7] }); });
    p.at(r, 0, z, PI / 2, () => {
      p.ink(C.brick, M.brick).face(-D, D, 0, EAVE, 0);
      if (!near) return void p.ink(C.crimson).face(-13, 13, 1, 8.4, 0.05);
      // The painters keep this wall for practice.
      for (const [x, k] of [[-12.6, 45], [2, 2]] as const) if (fine) p.at(x, 0.8, 0, 0, () => mural(p, 0, 0, 6.4, 7.7, k, out)); else p.ink(k > 9 ? C.crimson : C.mustard).face(x - 3.2, x + 3.2, 0.8, 8.5, 0.05);
      p.ink(C.cream, M.block).box(-D, D, EAVE - 0.4, EAVE, 0, 0.3, "b");
    });
    p.at(0, 0, BACK, PI, () => { for (let i = 0; i < 4; i++) p.ink(C.brick, M.panes, { phase: 3 + (i << 3) }).quad(-r + i * BAY, 0, 0, -r + (i + 1) * BAY, 0, 0, -r + (i + 1) * BAY, EAVE, 0, -r + i * BAY, EAVE, 0, [0, 0, 4, 0, 4, 2, 0, 2]); });
    if (!near) return void p.ink(TILE).box(l, r, 8.6, 9.2, FRONT, FRONT + 0.1, "b");
    // A band of blue tile between two strings of stone.
    p.ink(TILE).box(l, r, 8.62, 9.2, FRONT, FRONT + 0.08, "b"); p.ink(C.cream, M.block).box(l, r, 9.2, 9.46, FRONT, FRONT + 0.26, "b").box(l, r, 8.42, 8.62, FRONT, FRONT + 0.18, "b");
    if (fine) { const n = 46; for (let i = 0; i < n; i++) { const x = l + ((i + 0.5) * (r - l)) / n; p.ink(i % 2 ? C.mustard : C.cream, M.paint, { line: 1 }).quad(x - 0.3, 8.91, FRONT + 0.1, x, 8.67, FRONT + 0.1, x + 0.3, 8.91, FRONT + 0.1, x, 9.15, FRONT + 0.1); } }
    for (let i = 0; i <= 4; i++) {
      const x = X0 + i * BAY + (i ? (i > 3 ? -0.9 : 0) : 0.9);
      p.ink(C.rust, M.brick).box(x - 0.9, x + 0.9, 1.3, 8.4, FRONT, FRONT + 0.42, "bud"); p.ink(C.stone, M.block).box(x - 1.15, x + 1.15, 0, 1.3, FRONT, FRONT + 0.7, "bd"); p.ink(C.cream, M.block).box(x - 1.1, x + 1.1, 7.9, 8.42, FRONT, FRONT + 0.62, "b");
      // Rain pipe, lamp and a painted roundel.
      if (i && i < 4) { p.ink(GIRDER, M.iron).box(x - 0.42, x + 0.42, EAVE - 0.1, EAVE + 0.8, FRONT + 0.26, FRONT + 0.78, "").rod(x, 1.2, FRONT + 0.56, x, EAVE, FRONT + 0.56, 0.12); }
      swan(p, x, 6.5, FRONT + 0.44, i % 2 ? C.crimson : TILE, d, 1.5); p.shine(x, 0, FRONT + 2.4, 8.5, 0.95, 0);
    }
  }

  /** The name on the roof, in an iron frame, under a lamp shaped like a star. */
  function sign() {
    const x = mid(1) + 2, z = FRONT - 1.6, w = 27, y = 18.1, h = w / 8;
    if (!near) { p.ink(C.mustard).box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - 0.2, z + 0.2, ""); p.ink(C.glow, M.lamp, { phase: 8 }).plate(star(x, y + 4.4, 2.2), z - 0.1, z + 0.2, true); return; }
    p.ink(GIRDER, M.iron);
    for (let i = 0; i < 5; i++) { const X = x - w / 2 + 0.6 + (i * (w - 1.2)) / 4; p.box(X - 0.13, X + 0.13, EAVE + 0.4, y + h / 2 + 0.5, z - 0.5, z - 0.24, "d"); p.rod(X, y, z - 0.4, X, EAVE + 1.4, z - 4.4, 0.09); }
    for (const Y of [y - h / 2 - 0.5, y + h / 2 + 0.36]) p.box(x - w / 2 - 0.2, x + w / 2 + 0.2, Y - 0.12, Y + 0.12, z - 0.46, z - 0.2, "");
    if (fine) for (let i = 0; i < 8; i++) { const a = x - w / 2 + 0.6 + (i * (w - 1.2)) / 8, b = a + (w - 1.2) / 8; p.rod(a, i % 2 ? y - h / 2 - 0.5 : EAVE + 3.4, z - 0.36, b, i % 2 ? EAVE + 3.4 : y - h / 2 - 0.5, z - 0.36, 0.06); }
    board(p, out, "alnoor", x, y, z, w, C.crimson, 0.34); p.ink(C.bark, M.plank).at(0, 0, z, PI, () => p.face(-x - w / 2, -x + w / 2, y - h / 2, y + h / 2, 0.02));
    // Bulbs all along the frame.
    const n = fine ? 26 : 9; p.ink(C.glow, M.lamp, { phase: 8, line: 1 });
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const X = x - w / 2 + ((i + 0.5) * w) / n; p.flat(circle(X, y + e * (h / 2 + 0.36), 0.16, fine ? 6 : 4), z + 0.2); }
    // The lamp: noor means light.
    const Y = y + 5.4;
    p.ink(GIRDER, M.iron).rod(x, y + h / 2, z - 0.2, x, Y, z - 0.2, 0.16); for (const e of [-1, 1]) p.rod(x + e * 3.4, y + h / 2 + 0.3, z - 0.2, x + e * 1.2, Y - 1.4, z - 0.2, 0.09);
    p.ink(C.crimson, M.paint, { glow: 0.8 }).plate(circle(x, Y, 2.5, fine ? 24 : 12), z - 0.34, z - 0.04, true); p.ink(C.mustard, M.lamp, { phase: 8 }).plate(star(x, Y, 2.36, 8, 0.72, PI / 8), z - 0.4, z + 0.06, true); p.ink(C.glow, M.lamp, { phase: 8 }).plate(star(x, Y, 2, 8, 0.52), z - 0.46, z + 0.16, true); p.ink(C.crimson).plate(circle(x, Y, 0.62, 10), z - 0.5, z + 0.22, true);
    if (fine) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, k = i % 2 ? 3.1 : 3.9; p.ink(C.mustard, M.iron, { line: 1 }).rod(x + sin(a) * 2.5, Y + cos(a) * 2.5, z - 0.2, x + sin(a) * k, Y + cos(a) * k, z - 0.2, 0.05); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).plate(circle(x + sin(a) * k, Y + cos(a) * k, 0.19, 6), z - 0.3, z - 0.08, true); }
  }

  /** The three bays are one hall, seventeen deep. */
  function bays() {
    const l = X0 + 0.5, r = X0 + 3 * BAY - 0.3, z = (INNER + FRONT) / 2, hd = (FRONT - INNER) / 2;
    p.ink(seen("#b59a86"), M.paving); spread(p, l, r, INNER, FRONT, FL);
    p.at(l, 0, z, PI / 2, () => p.ink(seen("#c08a64"), M.plaster, { phase: 120 }).face(-hd, hd, 0, EAVE + 5, 0)); p.at(r, 0, z, -PI / 2, () => p.ink(seen("#8fb3a4"), M.plaster, { phase: 121 }).face(-hd, hd, 0, EAVE + 1, 0));
    for (let i = 0; i < 3; i++) {
      const a = X0 + i * BAY, b = a + BAY, x = mid(i);
      p.ink(DADO[i]!, M.lamp, { phase: 8 }).face(a, b, 0, 2, INNER); p.ink(STAGE[i]!, M.lamp, { phase: 8 }).face(a, b, 2, EAVE, INNER); p.ink(C.bark, M.paint, { hollow: 0.5 }).face(a, b, EAVE, EAVE + RISE, INNER);
      p.ink(C.cream).box(a, b, 1.94, 2.1, INNER, INNER + 0.08, "blr");
      // Beams, webs and lamps under the wave of the roof.
      for (const q of fine ? [FRONT - 5.6, FRONT - 11.6] : [FRONT - 5.6]) {
        p.ink(GIRDER, M.iron).box(a, b, 8.5, 8.92, q - 0.16, q + 0.16, "lr");
        if (fine) for (const [u, v] of [[0.02, 0.96], [0.24, 0.9], [0.5, 0.7]] as const) p.rod(a + u * BAY, 8.9, q, a + u * BAY + 0.6, EAVE + RISE * v - 0.4, q, 0.08).rod(a + u * BAY + 0.6, EAVE + RISE * v - 0.4, q, a + (u + 0.24) * BAY, 8.9, q, 0.06);
      }
      if (fine) for (const [u, q] of [[-2.6, FRONT - 5.6], [2.6, FRONT - 5.6], [0, FRONT - 11.6]] as const) enamel(p, x + u, 7.1, q, [TILE, C.crimson, C.mustard][i]!, 1.5, 1.15);
      p.shine(x, 0, FRONT - 4.5, 10, 1.15, 0); p.shine(x, 0, FRONT - 12.5, 10, 1.15, 1);
      if (i) { p.ink(GIRDER, M.iron).lathe([[0.55, 0], [0.55, 0.7], [0.3, 1], [0.24, 7.3], [0.6, 8.1], [0.6, 8.5]], a, FL, FRONT - 8.6, fine ? 9 : 5, true); p.ink(C.mustard).lathe([[0.57, 0.72], [0.36, 1.02], [0.33, 1.9]], a, FL, FRONT - 8.6, fine ? 9 : 5, true); }
    }
    lift();
    p.at(mid(1), FL, 0, 0, engines);
    p.at(mid(2), FL, 0, 0, bodywork);
  }
  /** Bay one: a car in the air and a wall of tools. */
  function lift() {
    const x = mid(0), z = FRONT - 7, y = 3.3;
    for (const e of [-1, 1]) {
      p.ink(C.crimson).box(x + e * 3.1 - 0.3, x + e * 3.1 + 0.3, FL, 6.2, z - 0.4, z + 0.4, "d"); p.ink(C.ink).box(x + e * 3.1 - 0.62, x + e * 3.1 + 0.62, FL, 0.24, z - 1, z + 1, "d"); p.ink(C.mustard).box(x + e * 3.1 - 0.4, x + e * 3.1 + 0.4, y - 0.5, y + 0.3, z - 0.5, z + 0.5, "");
      p.ink(C.steel, M.iron); for (const q of [-1.9, 1.9]) p.rod(x + e * 2.9, y - 0.1, z, x + e * 1.2, y - 0.1, z + q, 0.11);
    }
    p.ink(C.crimson).box(x - 3.4, x + 3.4, 6.2, 6.55, z - 0.3, z + 0.3, "");
    p.at(x, 0, INNER, 0, () => {
      // Every tool hangs over its own painted shadow.
      p.ink(TILE, M.lamp, { phase: 8 }).box(-5.2, 5.2, 2.9, 6.7, 0, 0.12, "b"); p.ink(C.cream).box(-5.3, 5.3, 6.7, 6.9, 0, 0.2, "b").box(-5.3, 5.3, 2.72, 2.9, 0, 0.3, "b");
      if (fine) tools(-4.8, 4.8, 3.1, 6.5, 0.14);
      bench(-4.6, 4.6, 1.0);
    });
    p.at(X0 + 0.52, 0.9, z + 1, PI / 2, () => { if (fine) mural(p, 0, 0, 6.2, 7, 3, out); else p.ink(C.deep).face(-3.1, 3.1, 0, 7, 0.02); });
    if (fine) { chest(x + 4.4, z - 6.4, 0.5, C.crimson); drum(p, x - 5.6, FL, z - 5.6, C.teal); drum(p, x - 5.4, FL, z - 4.2, C.mustard); p.ink(C.crimson).box(x - 5.4, x - 4.4, FL, 0.5, z + 3.2, z + 4.8, "d"); p.ink(C.steel, M.iron).rod(x - 4.9, 0.5, z + 3.4, x - 4.9, 1.9, z + 2.1, 0.06); }
  }
  function tools(x0: number, x1: number, y0: number, y1: number, z: number) {
    const bar = (paint: string, a: number, b: number, c: number, e: number, t = 0.05) => p.ink(paint, M.lamp, { phase: 8, line: 1 }).box(a, b, c, e, z, z + t, "blrd"), PALE = seen("#cfd6cf"), H = y1 - y0;
    let x = x0 + 0.3;
    for (let i = 0; x < x1 - 0.3; i++) {
      const k = i % 7, top = y1 - 0.2;
      if (k < 3) { const l = H * (0.84 - k * 0.16); bar(PALE, x - 0.09, x + 0.09, top - l, top - 0.2); p.ink(PALE, M.lamp, { phase: 8, line: 1 }); for (const y of [top - 0.2, top - l]) { p.flat(circle(x, y, 0.25 - k * 0.03, 8), z + 0.06); } p.ink(TILE, M.lamp, { phase: 8, line: 1 }).flat(circle(x, top - 0.2, 0.11, 6), z + 0.075).box(x - 0.09, x + 0.09, top - l - 0.3, top - l - 0.02, z, z + 0.075, "blrd"); x += 0.66; }
      else if (k === 3) { bar(C.pale, x - 0.08, x + 0.08, top - H * 0.8, top - 0.3); bar(C.ink, x - 0.42, x + 0.36, top - 0.5, top, 0.1); x += 1.05; }
      else if (k === 4) { p.ink(PALE, M.lamp, { phase: 8, line: 1 }).flat([[x - 0.12, top - H * 0.82], [x + 0.1, top - H * 0.82], [x + 0.5, top - 0.8], [x - 0.12, top - 0.8]], z + 0.03); bar(C.wood, x - 0.2, x + 0.58, top - 0.84, top - 0.1, 0.08); x += 1.15; }
      else if (k === 5) { for (const e of [-1, 1]) p.ink(C.crimson, M.lamp, { phase: 8, line: 1 }).quad(x + e * 0.22 - 0.07, top - H * 0.7, z + 0.04, x + e * 0.22 + 0.07, top - H * 0.7, z + 0.04, x + e * 0.06 + 0.07, top - 0.6, z + 0.04, x + e * 0.06 - 0.07, top - 0.6, z + 0.04); p.ink(PALE, M.lamp, { phase: 8, line: 1 }).flat([[x - 0.14, top - 0.64], [x + 0.14, top - 0.64], [x + 0.2, top], [x + 0.03, top - 0.3], [x - 0.2, top]], z + 0.05); x += 0.85; }
      else { bar(PALE, x - 0.04, x + 0.04, top - H * 0.76, top - 0.8, 0.04); bar(C.mustard, x - 0.13, x + 0.13, top - 0.84, top, 0.1); x += 0.6; }
    }
  }
  function bench(x0: number, x1: number, z: number) {
    p.ink(C.wood, M.plank).box(x0, x1, 1.16, 1.34, z - 0.8, z + 0.8, ""); p.ink(C.bark); for (const x of [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2]) p.box(x - 0.13, x + 0.13, 0, 1.16, z + 0.4, z + 0.7, "ud");
    if (!fine) return;
    for (let i = 0; i < 7; i++) { const x = x0 + 0.6 + i * 1.25, c = [C.crimson, C.teal, C.mustard, C.cream, C.indigo][i % 5]!; if (i % 2) pot(p, x, 1.34, z + 0.1, c, 1.2); else { p.ink(c); box(p, x, 1.34, z, 0.9, 0.5, 0.7); } p.ink([C.pale, C.steel, C.crimson][i % 3]!); box(p, x + 0.2, 0.09, z, 1, 0.7, 0.9); }
    p.ink(GIRDER).box(x1 - 1, x1 - 0.5, 1.34, 1.72, z + 0.2, z + 0.7, "d"); p.ink(C.steel).box(x1 - 1.1, x1 - 0.4, 1.72, 2.02, z + 0.1, z + 0.36, "d").box(x1 - 1.1, x1 - 0.4, 1.72, 2.02, z + 0.46, z + 0.74, "d");
  }
  function chest(x: number, z: number, yaw: number, paint: string) {
    p.at(x, FL, z, yaw, () => { p.ink(paint).box(-0.9, 0.9, 0.24, 1.7, -0.5, 0.5, "d"); p.ink(C.ink); for (const e of [-1, 1]) box(p, e * 0.65, 0, 0, 0.2, 0.26, 0.8); for (let i = 0; i < 4; i++) p.ink(C.cream, M.paint, { line: 1 }).box(-0.78, 0.78, 0.34 + i * 0.34, 0.6 + i * 0.34, 0.5, 0.54, "b"); p.ink(C.ink).box(-0.96, 0.96, 1.7, 1.78, -0.56, 0.56, "d"); });
  }
  /** Bay two is kept clear for the next car. An engine hangs at the back in front of the wheels. */
  function engines() {
    p.at(0, 0, INNER, 0, () => {
      p.ink(GIRDER, M.iron); for (const x of [-5.6, 0, 5.6]) p.box(x - 0.12, x + 0.12, 0, 7.4, 1.2, 1.44, "d"); for (const y of [0.4, 2.7, 5]) p.box(-5.7, 5.7, y - 0.12, y, 0.1, 1.44, "lr");
      const n = fine ? 5 : 4; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const x = -4.7 + (i * 9.4) / (n - 1); if (j === 1 && (i === 1 || i === 2) && fine) { p.ink([C.crimson, C.teal][i - 1]!); box(p, x, 2.7, 0.8, 1.7, 1.3, 1, "db"); continue; } const rim = [C.cream, C.mustard, C.crimson, C.steel, C.teal][(i * 2 + j) % 5]!, y = 0.4 + j * 2.3; if (fine) upright(p, x, y, 0.86, 0, 0.98, rim, 11, false); else { p.ink(RUBBER).flat(circle(x, y + 0.98, 0.98, 8), 1.1); p.ink(rim).flat(circle(x, y + 0.98, 0.56, 6), 1.14); } }
    });
    // The hoist runs on its own rail.
    const z = FRONT - 13.2; p.ink(C.mustard, M.iron).box(-6.4, 6.4, 7.9, 8.3, z - 0.2, z + 0.2, "lr"); p.ink(C.crimson); box(p, 1.4, 7.1, z, 1, 0.8, 0.8, ""); p.ink(C.ink, M.iron, { line: 1 }); for (const e of [-0.12, 0.12]) p.rod(1.4 + e, 3.7, z, 1.4 + e, 7.1, z, 0.045);
    p.ink(C.mustard).box(1.1, 1.7, 3.3, 3.8, z - 0.2, z + 0.2, "");
    p.at(1.4, 1.7, z, 0.5, () => {
      p.ink(C.steel).box(-1, 1, 0.4, 1.2, -0.5, 0.5, "").box(-0.8, 0.8, 0, 0.4, -0.36, 0.36, "u"); p.ink(C.crimson).box(-0.95, 0.95, 1.2, 1.46, -0.42, 0.42, "d"); p.ink(C.ink, M.iron); for (let i = 0; i < 4; i++) p.rod(-0.7 + i * 0.46, 1.1, 0.5, -0.6 + i * 0.42, 0.4, 0.78, 0.08);
      p.ink(C.ink).at(1, 0.6, 0, PI / 2, () => p.plate(circle(0, 0, 0.42, 9), 0, 0.14)); for (const e of [-0.7, 0.7]) p.ink(C.ink, M.iron, { line: 1 }).rod(e, 1.46, 0, 0, 1.75, 0, 0.04);
    });
    // Service bay lines on the floor.
    p.ink(C.mustard, M.paving); for (const e of [-1, 1]) p.slab(e * 3.6 - 0.12, e * 3.6 + 0.12, FRONT - 10.4, FRONT - 0.4, 0.015);
  }
  /** Bay three: an old saloon back from the dead, one spark at a time. */
  function bodywork() {
    p.at(0, 0, INNER, 0, () => {
      // Doors and bonnets of cars that did not make it.
      for (const [x, y, paint, k] of [[-4.4, 3.2, C.teal, 1], [-1.8, 3, C.cream, 0], [0.9, 3.2, C.crimson, 1], [3.7, 3, C.indigo, 0]] as const) { p.ink(paint, M.lamp, { phase: 8 }).flat(k ? [[x - 1, y], [x + 1, y], [x + 1.1, y + 1.6], [x + 0.5, y + 2.8], [x - 0.9, y + 2.7], [x - 1.1, y + 1.5]] : [[x - 0.8, y], [x + 0.8, y], [x + 1.1, y + 2.4], [x + 0.6, y + 3], [x - 0.6, y + 3], [x - 1.1, y + 2.4]], 0.16); if (k) p.ink(DADO[0]!, M.lamp, { phase: 8, line: 1 }).flat([[x - 0.86, y + 1.62], [x + 0.86, y + 1.68], [x + 0.4, y + 2.6], [x - 0.76, y + 2.5]], 0.18); else p.ink(C.ink, M.lamp, { phase: 8, line: 1 }).box(x - 0.04, x + 0.04, y + 0.2, y + 2.9, 0.16, 0.18, "blrd"); }
      if (fine) { poster(p, out, 66, -4.8, 7.6, 0, 1.6, 1.5); poster(p, out, 69, 4.4, 7.6, 0, 1.6, 1.5); }
      for (const [x, paint] of [[5.2, C.crimson], [4.3, GIRDER]] as const) { p.ink(paint).lathe([[0.36, 0], [0.38, 2.4], [0.16, 2.8], [0.16, 3.1], [0.02, 3.12]], x, 0, 1, fine ? 9 : 6, true); }
    });
    const z = FRONT - 8.6; carShell(p, -0.4, 0.95, z, 0.1, seen("#b98f78"), C.teal); p.ink(C.wood, M.plank); for (const x of [-2.6, 1.9]) for (const e of [-1, 1]) box(p, x - 0.3, 0, z + e * 0.9, 0.9, 1.66, 0.7, "du");
    if (!fine) return;
    // The spark: a small white star, a fan of hot drops and a cold light on the floor.
    p.at(3.1, 1.9, z + 1.7, 0.1, () => {
      p.ink(seen("#ff9a3c"), M.lamp, { phase: 8, line: 0 }).flat(star(0, 0, 1.2, 9, 0.3, 0.2), 0); p.ink(seen("#fff6dc"), M.lamp, { phase: 8, line: 0 }).flat(star(0, 0, 0.72, 7, 0.42), 0.03);
      for (let i = 0; i < 16; i++) { const a = -0.4 + i * 0.27, r = 0.9 + ((i * 7) % 5) * 0.3, y = sin(a) * r * 0.9 - r * r * 0.14; p.ink(i % 3 ? C.amber : C.glow, M.lamp, { phase: 8, line: 0 }).rod(cos(a) * r * 0.8, y, 0.1 + (i % 4) * 0.1, cos(a) * r, y - 0.12, 0.14 + (i % 4) * 0.12, 0.035); }
    });
    p.shine(3.1, 0, z + 2.2, 7, 0.9, 5); chest(-4.6, FRONT - 3.6, -0.5, C.teal);
    // A clock, a rule of the house and a row of belts on the green wall.
    p.at(BAY / 2 - 0.34, 0, FRONT - 8, -PI / 2, () => { board(p, out, "careful", 0.6, 6.3, 0, 6, C.mustard); p.ink(C.ink, M.iron, { line: 1 }); for (let i = 0; i < 6; i++) { const x = -3 + i * 1.3, l = 1.2 + (i % 3) * 0.4; for (const e of [-0.2, 0.2]) p.rod(x + e, 4.6, 0.1, x + e * 1.3, 4.6 - l, 0.12, 0.05); p.rod(x - 0.26, 4.6 - l, 0.12, x + 0.26, 4.6 - l, 0.12, 0.05); } p.ink(C.wood, M.plank).box(-3.8, 4.4, 4.6, 4.76, 0, 0.3, "b"); });
  }

  /** The fourth tooth: spare parts downstairs, the accounts upstairs. */
  function spares() {
    const x = mid(3), l = x - 4.6, r = x + 4.6, z = FRONT;
    p.ink(C.cream, M.block).box(l - 0.4, l, 0, 4.7, z, z + 0.24, "bd").box(r, r + 0.4, 0, 4.7, z, z + 0.24, "bd").box(l - 0.4, r + 0.4, 4.7, 5.1, z, z + 0.3, "b");
    p.ink(C.amber, M.room, { phase: 21, hollow: 0.06 }).face(l, r, 0.1, 4.7, z + 0.02);
    p.ink(C.crimson, M.plank).box(l + 0.2, r - 2.4, 0, 1.24, z + 0.3, z + 1.3, "bd"); p.ink(C.cream).box(l + 0.1, r - 2.3, 1.24, 1.36, z + 0.2, z + 1.42, "");
    poster(p, out, 53, x, 5.86, z, 8.2, 1.36, C.wine);
    awning(p, x, 5.05, 9.8, 2.6, C.crimson, true, fine, 3);
    framed(p, x, 6.92, 8.4, 1.34, z, { trim: C.cream, wood: C.teal, cols: 6, rows: 1, phase: 66, sill: false });
    p.shine(x, 0, z + 2.6, 9, 1, 1);
    if (!fine) return;
    // Oil in pyramids, hub caps on strings.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) p.ink([C.mustard, C.teal, C.crimson][j]!, M.paint, { line: 1 }).lathe([[0.2, 0], [0.2, 0.42], [0.02, 0.43]], l + 0.8 + i * 0.44 + j * 0.22, 1.36 + j * 0.43, z + 0.8, 7, true);
    for (let i = 0; i < 6; i++) { p.ink([C.steel, C.brass][i % 2]!, M.paint, { line: 1 }); p.at(l + 0.5 + i * 1.62, 3.5 - (i % 2) * 0.5, z + 0.5, 0, () => { p.plate(circle(0, 0, 0.42, 10), 0, 0.06); p.ink(C.ink, M.paint, { line: 1 }).flat(circle(0, 0, 0.16, 6), 0.07); }); }
    p.at(r - 1.1, 0, z + 0.9, -0.2, () => { tyreStack(p, 0, 0, 0, 0.8, 4, 5, 9); });
    person(p, out, l + 3.4, 0.09, z + 0.12, 0, 905, 4, "sadri"); person(p, out, l + 2.6, 0.09, z + 2.4, PI - 0.2, 911, 2, "office"); person(p, out, l + 4.6, 0.09, z + 2.6, PI + 0.4, 912, 0, "youth");
  }

  /** The smithy leans on the left wall, under a chimney you can steer by. */
  function forge() {
    const H = 22;
    p.ink(C.brick, M.brick).lathe([[1.9, 0], [1.9, 8], [1.35, 9.6], [1.05, H - 1.2]], 0.2, 0, -4.4, near ? 8 : 5, false); p.ink(C.cream, M.block).lathe([[1.05, H - 1.2], [1.5, H - 0.8], [1.5, H - 0.2], [1.15, H], [0.8, H], [0.7, H - 0.5]], 0.2, 0, -4.4, near ? 8 : 5, false);
    p.ink(seen("#9a5a40"), M.tin).quad(-3.9, 5.1, -8.4, -3.9, 5.1, 8.5, 3.6, 8.3, 8.5, 3.6, 8.3, -8.4);
    p.ink(C.brick, M.brick).at(-3.5, 0, 0, -PI / 2, () => p.face(-8, 8, 0, near ? 2 : 5, 0)); p.at(0, 0, -8, PI, () => p.quad(-3.6, 0, 0, 3.5, 0, 0, 3.5, 5.2, 0, -3.6, 8.2, 0));
    if (!near) return void p.ink(C.orange, M.lamp, { phase: 8 }).face(-3, 3, 0.2, 4.6, 7.9);
    p.ink(C.cream, M.block); for (const y of [11.4, 15.6]) p.lathe([[1.42 - y * 0.012, 0], [1.5 - y * 0.014, 0.1], [1.5 - y * 0.014, 0.4], [1.42 - y * 0.012, 0.5]], 0.2, y, -4.4, 8, false);
    p.ink(C.bark, M.paint, { hollow: 0.2 }).quad(-3.9, 4.96, 8.5, -3.9, 4.96, -8.4, 3.6, 8.16, -8.4, 3.6, 8.16, 8.5); p.ink(C.cream).ribbon([[-4, 4.86], [3.6, 8.1]], [[-4, 5.2], [3.6, 8.44]], 8.56);
    p.ink(C.bark, M.plank); for (const z of [-2.6, 2.7, 8]) p.box(-3.7, -3.3, 0, 5.1, z - 0.2, z + 0.2, "du"); p.box(-3.7, 3.6, 4.7, 5, 7.9, 8.2, "");
    p.ink(seen("#c9703a"), M.lamp, { phase: 8 }).quad(-3.4, 0, -7.9, 3.5, 0, -7.9, 3.5, 7.9, -7.9, -3.4, 5, -7.9); p.ink(seen("#8f7c6c"), M.paving).slab(-3.5, 3.6, -8, 8, FL);
    poster(p, out, 54, -0.1, 4.0, 8.2, 5.6, 1.06);
    // The hearth.
    p.ink(C.rust, M.brick).box(-1.8, 2.2, 0, 1.3, -4, -1.2, "d"); p.ink(C.ink, M.iron).lathe([[2.3, 0], [0.9, 2.2], [0.8, 4]], 0.2, 3.2, -2.8, 4, false, PI / 4);
    p.ink(C.orange, M.lamp, { phase: 8 }).slab(-1.4, 1.8, -3.6, -1.5, 1.33).ink(C.glow, M.lamp, { phase: 8 }).slab(-0.7, 1.1, -3, -1.9, 1.35);
    if (fine) { for (const [x, z, h] of [[-0.8, -2.2, 0.9], [0.2, -2, 1.3], [1.1, -2.3, 0.8]] as const) { p.ink(C.orange, M.lamp, { phase: 8, line: 1 }).flat([[x - 0.5, 1.33], [x + 0.5, 1.33], [x + 0.3, 1.33 + h * 0.5], [x + 0.05, 1.33 + h], [x - 0.34, 1.33 + h * 0.45]], z); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).flat([[x - 0.26, 1.33], [x + 0.26, 1.33], [x, 1.33 + h * 0.6]], z + 0.03); } }
    p.shine(0.2, 0, 0.4, 9.5, 1.25, 2); p.shine(0, 0, 9, 8, 0.8, 2);
    // Anvil on a stump, bars against the wall.
    p.ink(C.bark, M.plank).lathe([[0.62, 0], [0.56, 0.8], [0.02, 0.8]], 0.4, 0, 2.6, 8, false); p.ink(C.ink, M.iron); cut2([[-0.9, 1.1], [-0.4, 0.95], [-0.24, 0.8], [0.3, 0.8], [0.44, 0.96], [0.62, 1.32], [-0.5, 1.32]], 0.4, 2.6);
    if (fine) { p.ink(C.steel, M.iron, { line: 1 }); for (let i = 0; i < 6; i++) p.rod(3.2 - i * 0.12, 0, 4 + i * 0.5, 3.45, 4.4 + (i % 3) * 0.5, 3.6 + i * 0.5, 0.05); for (const [x, z] of [[-2.6, 5.4], [-2.7, 3.9]] as const) upright(p, x, 0.05, z, PI / 2 - 0.3, 0.9, C.crimson, 11); }
  }
  function cut2(o: Pt[], x: number, z: number) { p.at(x, 0, z, 0, () => void cut(p, o, -0.3, 0.3)); }

  /** Where lorries become brides. The roof is made of panels from lorries that retired. */
  function studio() {
    const W = 9.8, D = 12.6, hi = 9.6, lo = 7.8, cols = near ? 7 : 3, paints = [C.crimson, C.mustard, C.teal, C.cream, C.indigo, C.orange, C.leaf];
    for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) { const a = -W + (i * 2 * W) / cols, b = a + (2 * W) / cols, z1 = D - j * D, z0 = z1 - D, y1 = hi - (j * (hi - lo)) / 2, y0 = y1 - (hi - lo) / 2; p.ink(paints[(i * 3 + j * 2) % 7]!, M.tin, { phase: i * 9 }).quad(a, y1, z1, b, y1, z1, b, y0, z0, a, y0, z0); if (near) p.ink(C.stone, M.paint, { hollow: 0 }).quad(b, y1 - 0.14, z1, a, y1 - 0.14, z1, a, y0 - 0.14, z0, b, y0 - 0.14, z0); }
    p.ink(GIRDER, M.iron); for (const x of [-9.4, 9.4]) for (const z of [-12, 0, 12]) { const y = lo + ((z + D) / (2 * D)) * (hi - lo) - 0.2; p.box(x - 0.2, x + 0.2, 0, y, z - 0.2, z + 0.2, "ud"); }
    if (!near) return void p.ink(C.crimson).box(-W, W, hi - 0.3, hi + 0.9, D, D + 0.1, "b");
    for (const z of [-12, -6, 0, 6, 12]) { const y = lo + ((z + D) / (2 * D)) * (hi - lo) - 0.2; p.ink(C.cream, M.iron).box(-9.5, 9.5, y - 0.42, y, z - 0.1, z + 0.1, "lr"); }
    // The fascia: painted petals, a board and a row of lamps.
    p.ink(C.crimson).box(-W - 0.1, W + 0.1, hi - 0.3, hi + 0.34, D, D + 0.16, "b"); p.ink(C.mustard).box(-W - 0.1, W + 0.1, hi + 0.34, hi + 0.5, D - 0.04, D + 0.22, "b");
    const n = fine ? 22 : 10; for (let i = 0; i < n; i++) { const a = -W + (i * 2 * W) / n, q = (2 * W) / n; p.ink(paints[(i * 3) % 7]!).flat([[a + 0.02, hi - 0.3], [a + 0.1, hi - 0.78], [a + q / 2, hi - 1.1], [a + q - 0.1, hi - 0.78], [a + q - 0.02, hi - 0.3]], D + 0.12); if (fine) p.ink(C.cream, M.paint, { line: 1 }).flat(circle(a + q / 2, hi - 0.62, 0.15, 6), D + 0.14); }
    poster(p, out, 55, 0, hi + 1.2, D - 0.1, 7.4, 1.28, C.crimson); for (const x of [-2.6, 2.6]) swan(p, x, hi + 2, D, C.teal, d, 1);
    for (const [x, z] of [[-4, 6], [4, 6], [0, -4]] as const) { p.shine(x, 0, z, 10, 1.05, 1); if (fine) enamel(p, x, 6.8, z, C.crimson, 1.6, 1.1); }
    p.shine(0, 0, D + 3, 10, 0.9, 0);
    // Planks on trestles down the side of the lorry, and spilled colour everywhere.
    p.ink(seen("#a98d7b"), M.paving).slab(-W, W, -D, D, 0.1);
    if (fine) for (let i = 0; i < 13; i++) { const x = -8.6 + ((i * 5.3) % 17), z = 9.8 - ((i * 3.7) % 12), r = 0.25 + (i % 4) * 0.13; p.ink(paints[i % 7]!, M.paint, { line: 0 }); paved(p, circle(x, z, r, 7), 0.115); }
    for (const z of [-4.6, 0.6, 5.6]) trestle(p, -4.6, z, 0, 2.9, 1.3, C.pale, fine); p.ink(C.pale, M.plank).box(-5.1, -4.1, 2.86, 2.98, -5.4, 6.4, "");
    if (fine) for (const z of [2.2, 6.2]) trestle(p, 3.7, z, PI / 2, 3.6, 1);
    if (fine) { for (let i = 0; i < 12; i++) pot(p, -8.2 + (i % 6) * 0.62, 0.07, 10.6 + (i > 5 ? 0.6 : 0), paints[(i * 2) % 7]!, 1.1 + (i % 3) * 0.2); for (const z of [-3, 1.8, 4]) pot(p, -4.6, 2.98, z, paints[round(z + 5) % 7]!, 0.9); }
    p.at(6.6, 0, 10.2, -0.35, crest); p.at(-7.2, 0, 7.4, 0.5, peacock); p.at(6.8, 0.9, 3.6, -0.7, () => { board(p, out, "mother", 0, 1.1, 0, 4.4, C.mustard); p.ink(C.pale); for (const x of [-1.6, 1.6]) p.rod(x, -0.9, 0.5, x, 2, -0.2, 0.07).rod(x, -0.9, -1, x, 2, -0.2, 0.07); });
  }
  /** The crown that sits over a driver's cab, half way through its colours. */
  function crest() {
    const tip = (k: number, q = 0): Pt[] => { const o: Pt[] = [[-2.7 * k, 0.1 + q], [2.7 * k, 0.1 + q]]; for (let i = 0; i <= 10; i++) { const t = i / 10, x = 2.7 - 5.4 * t; o.push([x * k, q + k * (1.1 + 1.5 * sin(PI * t) + (i % 2 ? 0.26 : -0.14))]); } return o; };
    p.ink(C.pale); for (const x of [-1.8, 1.8]) p.rod(x, 0, 0.7, x, 3.4, -0.1, 0.08).rod(x, 0, -1.2, x, 3.4, -0.1, 0.08); p.box(-2.8, 2.8, 0.82, 0.98, 0.1, 0.5, "");
    p.at(0, 0.96, 0.2, 0, () => {
      p.ink(C.mustard); cut(p, tip(1), -0.06, 0.06); p.ink(C.crimson).flat(tip(0.88, 0.12), 0.08); p.ink(C.teal).flat(tip(0.7, 0.24), 0.1);
      p.ink(C.cream, M.paint, { line: 1 }).flat(circle(0, 1.3, 0.86, 14), 0.12); p.ink(C.crimson, M.paint, { line: 1 }).flat(star(0, 1.3, 0.74, 8, 0.5), 0.14); p.ink(C.mustard, M.paint, { line: 1 }).flat(circle(0, 1.3, 0.26, 8), 0.16);
      if (fine) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { p.ink([C.cream, C.mustard, C.rose][i]!, M.paint, { line: 1 }).flat(star(e * (1.25 + i * 0.42), 0.86 - i * 0.12, 0.3 - i * 0.05, 6, 0.55), 0.12); }
    });
  }
  /** A peacock. The left half is done; the right half is still a pencil line. */
  function peacock() {
    p.ink(C.pale); for (const x of [-1.9, 1.9]) p.rod(x, 0, 0.9, x, 4.6, -0.1, 0.08).rod(x, 0, -1.4, x, 4.6, -0.1, 0.08); p.box(-2.5, 2.5, 0.8, 0.95, 0.3, 0.72, "");
    p.at(0, 0.95, 0.34, 0, () => {
      p.ink(C.crimson).box(-2.45, 2.45, 0, 3.5, -0.08, 0.08, ""); p.ink(C.cream).face(-2.25, 2.25, 0.2, 3.3, 0.1); p.ink(seen("#e59a3c")).flat([[-2.25, 0.2], [0.7, 0.2], [0.4, 1.2], [0.9, 2.2], [0.5, 3.3], [-2.25, 3.3]], 0.11);
      const n = 11; for (let i = 0; i < n; i++) {
        const a = PI * (0.98 - (i / (n - 1)) * 0.96), c = cos(a), s = sin(a), at = (r: number, w: number): Pt => [c * r - s * w, 0.7 + s * r + c * w], done = i < 7;
        p.ink(done ? (i % 2 ? C.teal : C.green) : C.steel, M.paint, { line: 1 }).flat(done ? [at(0.3, 0.05), at(0.3, -0.05), at(1.7, -0.22), at(2.15, 0), at(1.7, 0.22)] : [at(0.4, 0.02), at(0.4, -0.02), at(2.1, -0.02), at(2.1, 0.02)], 0.125 + (i % 2) * 0.012);
        if (done && fine) { p.ink(C.mustard, M.paint, { line: 1 }).flat(circle(...at(1.76, 0), 0.16, 7), 0.15); p.ink(C.indigo, M.paint, { line: 1 }).flat(circle(...at(1.78, 0), 0.08, 6), 0.16); }
      }
      p.ink(C.indigo, M.paint, { line: 1 }).flat([[-0.5, 0.3], [0.42, 0.3], [0.34, 0.9], [0.14, 1.3], [0.2, 1.66], [0.06, 1.86], [-0.16, 1.78], [-0.44, 1.6], [-0.14, 1.56], [-0.16, 1.2], [-0.46, 0.8]], 0.17);
    });
  }

  /** Punctures mended while you wait. */
  function tyreShop() {
    const W = 3.6, D = 2.7;
    p.ink(seen("#c98a5a"), M.plaster, { phase: 90 }).box(-W, W, 0, 4.4, -D, -D + 0.2, "d"); for (const e of [-1, 1]) p.at(e * W, 0, 0, e * (PI / 2), () => { p.face(-D, D, 0, 4.2, 0); if (fine) poster(p, out, e > 0 ? 65 : 70, 0, 2.4, 0, 2.6, 2.3); }); p.ink(C.amber, M.room, { phase: 40, hollow: 0.08 }).face(-W + 0.1, W - 0.1, 0.1, 4, -D + 0.24);
    p.ink(C.ink, M.paint, { hollow: 0.2 }); for (const e of [-1, 1]) p.at(e * (W - 0.02), 0, 0, -e * (PI / 2), () => p.ink(seen("#b06a44"), M.plaster, { phase: 120 }).face(-D, D, 0, 4.2, 0));
    p.ink(seen("#b4583c"), M.tin).quad(-W - 0.5, 3.9, D + 1.5, W + 0.5, 3.9, D + 1.5, W + 0.5, 5, -D - 0.3, -W - 0.5, 5, -D - 0.3); p.ink(C.stone).quad(W + 0.5, 3.8, D + 1.5, -W - 0.5, 3.8, D + 1.5, -W - 0.5, 4.9, -D - 0.3, W + 0.5, 4.9, -D - 0.3);
    p.ink(C.bark); for (const e of [-1, 1]) p.rod(e * W, 0, D + 1.2, e * W, 4, D + 1.2, 0.1);
    board(p, out, "tyres", 0, 5.1, D + 0.9, 6.8, C.crimson, 0.16); p.shine(0, 0, D + 1.4, 8.5, 1, 0); enamel(p, 0, 3.1, D, C.mustard, 1, 0.9);
    if (!fine) { p.at(5.7, 0, D - 0.4, 0, () => { for (let i = 0; i < 9; i++) p.ink([C.crimson, RUBBER, C.cream, RUBBER, C.teal, RUBBER, C.mustard, RUBBER][i % 8]!).lathe([[1.1, i * 0.637], [1.16, i * 0.637 + 0.56]], 0, 0, 0, 6, true); }); return; }
    // The tower that every driver on the quay knows.
    p.at(5.7, 0.05, D - 0.4, 0, () => { tyreStack(p, 0, 0, 0, 1.18, 9, 3, 10, [C.crimson, RUBBER, C.cream, RUBBER, C.teal, RUBBER, C.mustard, RUBBER]); p.ink(C.pale).rod(0, 5.4, 0, 0, 8.4, 0, 0.06); p.ink(C.crimson, M.cloth); for (const e of [0, PI]) p.at(0, 0, 0, e, () => p.quad(e ? -2 : 0, e ? 7.6 : 7.2, 0.02, e ? 0 : 2, e ? 7.2 : 7.6, 0.02, 0, e ? 8.3 : 7.7, 0.02, 0, e ? 7.7 : 8.3, 0.02)); });
    tyreStack(p, -2.8, 0.05, D + 1.9, 0.92, 4, 11); tyreStack(p, -4.6, 0.05, D + 0.6, 0.98, 3, 12); tyre(p, -3.9, 0.05, D + 3.4, 0.95);
    for (const [x, z, yaw, c] of [[1.2, D + 0.4, 0.2, C.crimson], [2.9, D + 0.3, -0.1, C.cream]] as const) upright(p, x, 0.05, z, yaw, 0.92, c);
    // Compressor, and a bath to find the hole.
    p.ink(C.crimson); p.at(-1.5, 0.5, 0.6, PI / 2, () => p.at(0, 0.7, 0, 0, () => { p.lathe([[0.3, -1], [0.62, -0.7], [0.62, 0.7], [0.3, 1]], 0, 0, 0, 9, true); })); drum(p, 0.7, 0.05, D + 2.4, C.indigo); p.ink(seen("#2a7078"), M.water).lathe([[0.48, 1.72], [0.02, 1.73]], 0.7, 0.05, D + 2.4, 10, false);
    p.ink(C.ink, M.iron, { line: 1 }).rod(-1.5, 1.8, 0.8, -0.4, 0.2, D + 1, 0.04).rod(-0.4, 0.2, D + 1, 0.6, 0.12, D + 3.2, 0.04);
  }

  /** The ramp where taxis are scrubbed. */
  function wash() {
    p.ink(seen("#2a7078"), M.water, { line: 1 }); paved(p, circle(0, 0.6, 1, fine ? 20 : 10).map(([a, b], i): Pt => [a * (6.4 + 0.8 * sin(i * 1.7)), (b - 0.6) * (9 + 0.9 * cos(i * 2.3)) + 1.4]), 0.1);
    for (const e of [-1, 1]) p.at(e * 1.45, 0, 0, 0, () => { p.ink(C.stone, M.block).box(-0.62, 0.62, 0, 1.14, -5.4, 3.8, "df"); p.quad(-0.62, 0, 9, 0.62, 0, 9, 0.62, 1.14, 3.8, -0.62, 1.14, 3.8).quad(0.62, 0, 9, 0.62, 0, 3.8, 0.62, 1.14, 3.8, 0.62, 1.14, 3.8).quad(-0.62, 0, 3.8, -0.62, 0, 9, -0.62, 1.14, 3.8, -0.62, 1.14, 3.8); });
    // A striped gate that rains.
    for (const e of [-1, 1]) for (let i = 0; i < (fine ? 7 : 3); i++) { const n = fine ? 7 : 3, h = 6.2 / n; p.ink(i % 2 ? C.white : seen("#3a7fa6")).box(e * 4.2 - 0.3, e * 4.2 + 0.3, i * h, (i + 1) * h, -1.3, -0.7, "ud"); }
    p.ink(seen("#3a7fa6"), M.iron).box(-4.7, 4.7, 6.2, 6.7, -1.35, -0.65, ""); board(p, out, "wash", 0, 7.5, -0.8, 7.4, C.white, 0.16);
    p.ink(C.steel, M.iron).rod(-3.8, 5.9, -1, 3.8, 5.9, -1, 0.09); p.shine(0, 0, 3, 10, 1, 5); p.shine(0, 0, -4, 8, 0.7, 0);
    if (fine) for (let i = 0; i < 9; i++) { const x = -3.2 + i * 0.8; p.ink(seen("#cfe6e2"), M.lamp, { phase: 8, line: 0 }).rod(x, 5.8, -1, x + 0.12 * (i - 4), 4.1 - (i % 3) * 0.3, -1 + 0.2 * (i % 2), 0.03); }
    if (fine) for (let i = 0; i < 8; i++) { p.ink(C.white, M.paint, { line: 1 }); ball(p, -3.4 + ((i * 2.9) % 7), 0.12 + (i % 3) * 0.06, 5.4 - ((i * 3.1) % 9), 0.24 + (i % 4) * 0.08, 0.2 + (i % 3) * 0.06, 6); }
    // The tank that feeds it.
    p.at(6.4, 0, -7.4, 0, () => {
      p.ink(GIRDER, M.iron); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * 1.7, 0, b * 1.7, a * 1.2, 7.4, b * 1.2, 0.14); if (fine) for (const e of [-1, 1]) p.rod(-1.6, 0.8, e * 1.6, 1.3, 6.6, e * 1.3, 0.06).rod(e * 1.6, 0.8, 1.6, e * 1.3, 6.6, -1.3, 0.06);
      p.ink(C.bark, M.plank); box(p, 0, 7.4, 0, 4.4, 0.24, 4.4, ""); p.ink(C.crimson, M.plank).lathe([[2, 7.6], [2, 9], [2.06, 9.05]], 0, 0, 0, fine ? 14 : 8, true); p.ink(C.cream, M.plank).lathe([[2.03, 9], [2.03, 9.9]], 0, 0, 0, fine ? 14 : 8, true); p.ink(C.crimson, M.plank).lathe([[2, 9.9], [2, 11.2]], 0, 0, 0, fine ? 14 : 8, true); p.ink(TIN, M.tin).lathe([[2.4, 11.1], [0.1, 12.8]], 0, 0, 0, fine ? 12 : 8, false);
      if (fine) { p.ink(C.pale, M.paint, { line: 1 }); for (const x of [-0.3, 0.3]) p.rod(x, 0, 2.2, x, 11, 2.1, 0.05); for (let i = 0; i < 16; i++) p.rod(-0.3, 0.5 + i * 0.66, 2.19, 0.3, 0.5 + i * 0.66, 2.19, 0.035); }
    });
    if (fine) { drum(p, -5.4, 0.05, 2.4, C.teal); p.ink(C.ink, M.iron, { line: 1 }).rod(-5.4, 1.7, 2.6, -4.6, 0.1, 4.2, 0.05).rod(-4.6, 0.1, 4.2, -3.6, 1.5, 4.8, 0.05); }
  }

  /** Tea and rope beds under the big tree, where people wait for their tyres. */
  function corner() {
    stall(p, out, -36.8, 27.4, 0.5, "chai", "chaiBar", 23, d);
    ropeBed(p, out, -31.4, 31.4, 0.35, d, 4, 2); ropeBed(p, out, -34.8, 35.6, 1.4, d, 9, 1);
    if (fine) longTable(p, out, 12.4, 12.8, 4.2, 1, 5, C.teal, 0);
    // Three cars that ran out of luck, waiting for a buyer.
    carShell(p, -37.4, 0.05, 6.4, PI / 2 + 0.08, seen("#7f9a8c"), C.crimson); if (fine) carShell(p, -37.2, 2.55, 6.2, PI / 2 - 0.12, seen("#c98a52"), seen("#c98a52"), 0.92); carShell(p, -37.5, 4.9, 6.7, PI / 2 + 0.1, C.indigo, C.cream, 0.86);
    if (!fine) return;
    drum(p, -33.4, 0.05, 11, C.crimson); drum(p, -34.6, 0.05, 11.8, C.teal); drum(p, -34, 1.75, 11.4, C.mustard);
    festoon(p, [-33, 9, FRONT + 0.6], [-28.6, 7.4, 37.6], 1.6, 9, d); festoon(p, [17.4, 9, FRONT + 0.6], [22.6, 7.4, 37.6], 1.6, 9, d, [C.glow, C.amber]);
  }

  /** Masters, apprentices and the boy with the tea. */
  function crew() {
    const z = FRONT, cast: [number, number, number, number, number, number, NonNullable<Parameters<typeof person>[8]>][] = [
      // Bays.
      [-27.2, FL, z - 7.6, 0.4, 7, 1, "youth"], [-25.4, FL, z - 5.4, -1.9, 4, 2, "sadri"], [-30.6, FL, z - 14.2, PI, 7, 3, "kameez"], [-15.6, FL, z - 12.2, 0.9, 7, 4, "kameez"], [-11, FL, z - 11.4, -1.4, 5, 5, "elder"], [2.9, FL, z - 6, -2.7, 7, 6, "youth"], [-5.6, FL, z - 5.6, 0.9, 4, 7, "kameez"],
      // Forge.
      [-36.4, FL, -8.2, -2.5, 7, 8, "kameez"], [-39.2, FL, -7, 1.2, 0, 9, "youth"],
      // Yard.
      [-19.4, 0.09, z + 5, 2.4, 2, 10, "office"], [-20.6, 0.09, z + 4, -0.7, 2, 11, "sadri"], [-7.6, 0.09, z + 7, -1.9, 6, 12, "child"], [2, 0.09, z + 13, 0.4, 3, 13, "youth"], [5.6, 0.09, z + 2.4, -0.4, 5, 14, "elder"],
      // Painters, on the ground and on the planks.
      [26.2, 3, -10, PI / 2, 7, 15, "youth"], [26.2, 3, -6.2, PI / 2 - 0.2, 7, 16, "kameez"], [24.4, 0.09, 1, 2.7, 7, 17, "sadri"], [37, 0.09, 2.8, 2.9, 7, 18, "youth"], [34.8, 0.09, 5.6, 3.4, 4, 19, "elder"], [29, 0.09, 6.6, PI, 5, 20, "dupatta"],
      // Tyres, water and customers.
      [-36.8, 0.09, 21.4, 0.4, 7, 21, "kameez"], [-33.4, 0.09, 24.4, -2.3, 2, 22, "youth"], [27.6, 0.09, 29, 1.8, 7, 23, "youth"], [37.2, 0.09, 26, -1.4, 7, 24, "kameez"], [24.4, 0.09, 33.6, 1.9, 4, 25, "office"], [-28.6, 0.09, 29.4, -2, 2, 26, "kameez"], [15.4, 0.09, 18, 0.9, 0, 27, "braid"],
    ];
    for (const [x, y, z, yaw, pose, k, look] of cast) person(p, out, x, y, z, yaw, k * 53 + 11, pose, look);
  }
};
