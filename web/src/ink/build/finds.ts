import { FINDS } from "@/lib/city/park";
import { seen } from "../palette";
import { iron, jharoka, lantern, lime } from "./facade";
import { ball, cut, hoop, tube, type V3 } from "./fittings";
import { STONE, floorInk, type Floor } from "./floor";
import { chhatri } from "./house";
import { bench, charpai, matkas, pots } from "./props";
import { M, Press, hole, hood, reveal, wall, type Pt } from "./press";
import { lampPier, type Block } from "./rails";

/**
 * Three places in Crown Park worth walking to, seen from outside: an observatory
 * with its dome open, a village house full of old computers, and a stepwell that
 * leads down to a vault. What is inside them is drawn in discoveries.ts.
 */
const { abs, asin, atan2, ceil, cos, hypot, max, PI, round, sin, sqrt, tan } = Math;
const s = seen;
const walk = floorInk("#cd9a7c", M.yard), paving = floorInk("#dcb294", M.paving), stone = floorInk(STONE, M.kerb), pale = floorInk("#ecd3a6", M.paving), blue = floorInk("#2c6772", M.paving), brass = floorInk("#e6b04f", M.mark, 0, 1);
const marble = s("#f1e0be"), rock = s("#c7a583"), copper = s("#4f9a8a"), patina = s("#3d8476"), fresh = s("#7fbba6"), glaze = s("#1f6573"), sky = s("#3c93a0"), gold = s("#e6b04f"), deep = s("#5a3a2c"), teal = s("#2e7a78"), crimson = s("#c93c3e"), rim = s("#e39c78"), glow = s("#ffcf7a"), steel = s("#8b979c"), dark = s("#2b3238");
const brick = s("#c8745a"), brick2 = s("#b5614b");

/** A star with eight points, the pattern on every old tile here. */
export const star8 = (x: number, y: number, r: number, k = 0.62): Pt[] => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, q = i % 2 ? r * k : r; return [x + q * sin(a), y + q * cos(a)]; });
/** A low wall with a pale coping. Cars and walkers stop at it. */
function lowWall(g: Floor, blocks: Block[], ax: number, az: number, bx: number, bz: number, h: number, paint: string, stuff: (typeof M)[keyof typeof M]) {
  const l = hypot(bx - ax, bz - az), n = max(1, ceil(l / 14)), yaw = atan2(-(bz - az), bx - ax), w = l / n;
  for (let i = 0; i < n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, p = g.at(x, z);
    p.at(x, 0, z, yaw, () => { p.ink(paint, stuff).box(0, w, 0, h, -0.3, 0.3, "lrud"); p.ink(marble).box(0, w, h, h + 0.18, -0.42, 0.42, "lr"); });
  }
  for (const [x, z] of [[ax, az], [bx, bz]] as const) { const p = g.at(x, z); p.ink(paint, stuff).box(x - 0.52, x + 0.52, 0, h + 0.34, z - 0.52, z + 0.52, "d"); p.ink(marble).box(x - 0.66, x + 0.66, h + 0.34, h + 0.56, z - 0.66, z + 0.66, ""); }
  blocks.push([(ax + bx) / 2, (az + bz) / 2, 0.45, l / 2 + 0.4, h + 0.4, "rail", atan2(bx - ax, bz - az)]);
}

/** Which way the telescope looks: a little east of south. */
export const AIM = 0.46;
/** A round brick tower under a copper dome. The dome stands open and a brass telescope leans out of it. */
export function observatory(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z } = FINDS[0], n = 24, P = (i: number, r: number, y = 0.075): V3 => [x + sin((i / n) * 2 * PI) * r, y, z + cos((i / n) * 2 * PI) * r];
  // The ground is a sun with twenty-four points. A brass line marks true north.
  for (let i = 0; i < n; i++) {
    f.quad(paving, P(i, 7), P(i + 1, 7), P(i + 1, 10.6), P(i, 10.6));
    f.quad(stone, P(i, 10.6), P(i + 1, 10.6), P(i + 1, 11.1), P(i, 11.1));
    f.tri(pale, P(i, 11.1), P(i + 1, 11.1), P(i + 0.5, 14.3));
    f.tri(blue, P(i + 1, 11.1), P(i + 0.5, 14.3), P(i + 1.5, 14.3));
    f.quad(stone, P(i - 0.5, 14.3, 0.09), P(i + 0.5, 14.3, 0.09), P(i + 0.5, 15, 0.09), P(i - 0.5, 15, 0.09));
  }
  for (const e of [-1, 1]) {
    f.rect(brass, x - 0.13, x + 0.13, Math.min(z + e * 9.2, z + e * 15), max(z + e * 9.2, z + e * 15), 0.11);
    for (let i = 0; i < 6; i++) f.rect(brass, x - 0.42, x + 0.42, z + e * (9.7 + i) - 0.06, z + e * (9.7 + i) + 0.06, 0.11);
  }
  const p = g.at(x, z), R = 7.2, half = R * tan(PI / 16), foot = 1.05, top = 7.9;
  p.at(x, 0, z, 0, () => {
    p.ink(rock, M.block).lathe([[9.1, 0], [9.1, 0.5], [8.6, 0.51], [8.6, foot], [6, foot + 0.01]], 0, 0, 0, n, false);
    p.ink(marble).lathe([[7.72, foot], [7.72, foot + 0.34], [7.36, foot + 0.5]], 0, 0, 0, 16, false, PI / 16);
    for (let i = 0; i < 16; i++) {
      p.at(0, 0, 0, (i * PI) / 8, () => {
        if (i === 4) return void p.ink(brick, M.brick).face(-half, half, 6.4, top, R);
        if (i % 2) {
          // A tile with a star between every two windows.
          p.ink(brick, M.brick).face(-half, half, foot, top, R);
          p.ink(marble).box(-0.92, 0.92, 2.9, 5.7, R, R + 0.07, "b"); p.ink(glaze).face(-0.76, 0.76, 3.06, 5.54, R + 0.09);
          p.ink(gold).flat(star8(0, 4.3, 0.7), R + 0.12); p.ink(glaze).flat(star8(0, 4.3, 0.34), R + 0.15);
          return;
        }
        const o = i ? hole("ogee", 0, 1.5, 2.7, 4.7, 1.1, 4) : hole("ogee", 0, 1.5, 3.2, 5.0, 0.95, 4);
        wall(p.ink(brick, M.brick), -half, half, foot, top, [o], R);
        reveal(p.ink(marble, M.paint, { hollow: 0.18 }), o, R - 0.6, R);
        hood(p.ink(rim, M.ring), o, 0.27, R, R + 0.1, 0.4);
        if (i) p.ink(teal, M.glass, { phase: (i * 43) & 255 }).quad(-0.75, 2.7, R - 0.6, 0.75, 2.7, R - 0.6, 0.75, 6.0, R - 0.6, -0.75, 6.0, R - 0.6, [0, 0, 2, 0, 2, 4, 0, 4]);
        else p.ink(teal, M.plank).face(-0.75, 0.75, 3.2, 6.1, R - 0.6);
      });
      p.at(0, 0, 0, ((i + 0.5) * PI) / 8, () => p.ink(brick2, M.brick).box(-0.26, 0.26, foot, 6.5, 7.0, 7.56, "bud"));
    }
    // A band of glazed tiles, then brackets that carry the balcony.
    p.ink(marble).lathe([[7.36, 6.2], [7.78, 6.36], [7.78, 6.5]], 0, 0, 0, 16, false, PI / 16);
    p.ink(glaze).lathe([[7.7, 6.5], [7.7, 7.6]], 0, 0, 0, 16, false, PI / 16);
    p.ink(marble).lathe([[7.78, 7.6], [7.78, 7.74], [7.3, 7.76]], 0, 0, 0, 16, false, PI / 16);
    for (let i = 0; i < 32; i++) p.at(0, 0, 0, ((i + 0.5) * PI) / 16, () => {
      p.ink(i % 2 ? marble : gold).flat(star8((i % 2 ? 1 : -1) * 0.03, 7.05, 0.42), 7.62);
      p.ink(marble).box(-0.17, 0.17, 7.74, 8.06, 7.2, 7.95, "bu").box(-0.17, 0.17, 8.06, 8.42, 7.2, 8.45, "bu");
    });
    p.ink(marble, M.paint, { hollow: 0.35 }).lathe([[7.2, 8.42], [8.95, 8.42]], 0, 0, 0, n, false);
    p.ink(marble).lathe([[8.95, 8.42], [9.0, 8.72], [8.7, 8.74], [6.2, 8.75]], 0, 0, 0, n, false);
    p.ink(marble, M.jali, { phase: 90 }).lathe([[8.72, 8.74], [8.72, 9.62]], 0, 0, 0, n, false).lathe([[8.6, 9.62], [8.6, 8.74]], 0, 0, 0, n, false);
    p.ink(lime).lathe([[8.52, 9.62], [8.84, 9.62], [8.84, 9.8], [8.5, 9.8]], 0, 0, 0, n, false);
    // The room under the dome, and the ring it turns on.
    p.ink(brick2, M.brick).lathe([[6.3, 8.74], [6.3, 10.0]], 0, 0, 0, n, false);
    p.ink(marble).lathe([[6.3, 9.86], [6.72, 9.94], [6.72, 10.16], [6.2, 10.18]], 0, 0, 0, n, false);
    for (let i = 0; i < 16; i++) p.at(0, 0, 0, ((i + 0.5) * PI) / 8, () => tube(p.ink(iron, M.iron), [-0.16, 10.34, 6.34], [0.16, 10.34, 6.34], 0.2, 0.2, 7));
    p.at(0, 10.55, 0, AIM, () => openDome(p));
    // The door looks at the avenue.
    p.at(0, 0, 0, PI / 2, () => {
      const o = hole("ogee", 0, 2.5, foot, 3.5, 1.75, 7), F = 8.75;
      wall(p.ink(brick, M.brick), -2.4, 2.4, 0, 6.6, [o], F);
      p.box(-2.4, 2.4, 0, 6.6, 6.7, F, "fbud"); p.ink(marble).box(-2.62, 2.62, 6.6, 6.86, 6.6, F + 0.24, "b");
      for (let i = 0; i < 5; i++) p.ink(brick2, M.brick).plate([[-2.5 + i, 6.86], [-1.5 + i, 6.86], [-1.62 + i, 7.36], [-2 + i, 7.72], [-2.38 + i, 7.36]], F - 0.36, F + 0.06, true);
      reveal(p.ink(marble, M.paint, { hollow: 0.2 }), o, 7.4, F);
      hood(p.ink(rim, M.ring), o, 0.4, F, F + 0.14, 0.9);
      p.ink(teal, M.plank).face(-1.25, 1.25, foot, 3.62, 7.42);
      p.ink(glow, M.lamp, { glow: 1 }).face(-1.25, 1.25, 3.62, 5.7, 7.42);
      p.ink(deep).box(-1.25, 1.25, 3.5, 3.66, 7.42, 7.6, "b").box(-0.07, 0.07, foot, 5.6, 7.42, 7.58, "b");
      for (const a of [-1, -0.5, 0.5, 1]) p.rod(0, 3.6, 7.5, a * 1.25, 3.6 + 1.9 * (1.25 - abs(a) * 0.5), 7.5, 0.045);
      for (const e of [-1, 1]) {
        for (let i = 0; i < 2; i++) p.ink(sky).box(e * 0.66 - 0.42, e * 0.66 + 0.42, foot + 0.22 + i * 1.16, foot + 1.16 + i * 1.16, 7.42, 7.5, "b");
        p.ink(gold, M.iron).lathe([[0.02, 0], [0.13, 0.05], [0.02, 0.12]], e * 0.2, 2.3, 7.56, 7, true);
        p.ink(glaze).face(e * 2.0 - 0.27, e * 2.0 + 0.27, 1.5, 5.4, F + 0.02);
        for (let i = 0; i < 4; i++) p.ink(i % 2 ? gold : marble).flat(star8(e * 2.0, 2 + i * 0.96, 0.24), F + 0.04);
        p.ink(iron, M.iron).rod(e * 1.72, 5.86, F, e * 1.72, 5.86, F + 0.62, 0.05); lantern(p, e * 1.72, 4.35, F + 0.56, 1.7, glow, 0.45);
      }
      p.ink(glaze).face(-2.1, 2.1, 5.66, 6.44, F + 0.02);
      for (let i = -2; i <= 2; i++) p.ink(i % 2 ? marble : gold).flat(star8(i * 0.82, 6.05, 0.32), F + 0.05);
      p.ink(rock, M.block).box(-2.2, 2.2, 0, 0.7, F - 0.1, 9.65, "bd").box(-2.5, 2.5, 0, 0.35, 9.65, 10.5, "bd");
      p.shine(0, 0, 11.5, 11, 1, 1);
    });
    // Stone treads climb the wall to a small door on the south side.
    for (let i = 0; i < 5; i++) p.at(0, 0, 0, 1.04 - i * 0.165, () => { p.ink(marble, M.block).box(-0.66, 0.66, foot + i * 0.43 - 0.02, foot + (i + 1) * 0.43, 7.0, 8.55, "b"); p.ink(iron, M.iron).rod(0, foot + (i + 1) * 0.43, 8.45, 0, foot + (i + 1) * 0.43 + 1.15, 8.45, 0.04); });
    p.ink(marble, M.block).box(-1.15, 1.35, 2.86, 3.2, 6.9, 8.55, "b"); for (const e of [-0.9, 1.05]) p.box(e - 0.16, e + 0.16, foot, 2.86, 7.6, 8.3, "udb");
    const rail = Array.from({ length: 6 }, (_, i): V3 => { const a = 1.04 - i * 0.165; return i < 5 ? [sin(a) * 8.45, foot + (i + 1) * 0.43 + 1.15, cos(a) * 8.45] : [-1.05, 4.35, 8.45]; });
    p.ink(iron, M.iron); for (let i = 1; i < 6; i++) p.rod(...rail[i - 1]!, ...rail[i]!, 0.05);
    p.rod(-1.05, 3.2, 8.45, -1.05, 4.35, 8.45, 0.04).rod(-1.05, 4.35, 8.45, -1.05, 4.35, 7.2, 0.05).rod(0.4, 3.2, 8.45, 0.4, 4.35, 8.45, 0.04);
    // An armillary sphere, the old model of the sky.
    p.at(sin(2.25) * 12.6, 0, cos(2.25) * 12.6, 0.5, () => {
      p.ink(marble, M.block).lathe([[0.95, 0], [0.95, 0.28], [0.62, 0.42], [0.55, 1.15], [0.8, 1.34], [0.8, 1.5], [0.02, 1.52]], 0, 0, 0, 8, false, PI / 8);
      p.ink(gold, M.iron).lathe([[0.3, 1.5], [0.12, 1.7], [0.1, 1.95]], 0, 0, 0, 7, true);
      hoop(p, 0, 3.2, 0, 1.25, PI / 2, 0, 0.06, 16); hoop(p, 0, 3.2, 0, 1.25, PI / 2, PI / 2, 0.05, 16); hoop(p, 0, 3.2, 0, 1.3, 0.02, 0, 0.09, 16); hoop(p, 0, 3.2, 0, 1.14, 0.42, 0.3, 0.07, 16); hoop(p, 0, 3.2, 0, 0.8, 0.95, 1.4, 0.05, 14);
      p.rod(-0.5, 2.05, 0, 0.5, 4.35, 0, 0.045); ball(p.ink(teal), 0, 3.2, 0, 0.3);
    });
    for (const a of [-0.75, -2.35]) p.at(sin(a) * 12.7, 0.08, cos(a) * 12.7, a + PI, () => bench(p));
  });
  for (const a of [0.82, 2.72, -1.55]) lampPier(p, x + sin(a) * 13.2, z + cos(a) * 13.2, true);
  blocks.push([x, z, 9.0, 3.8, 10, "building"], [x, z, 3.8, 9.0, 10, "building"], [x, z, 6.6, 6.6, 10, "building"], [x + 9.6, z, 1, 2.5, 1, "building"]);
  for (const a of [2.25, 0.82, 2.72, -1.55, -0.75, -2.35]) blocks.push([x + sin(a) * (a === 2.25 ? 12.6 : 13), z + cos(a) * (a === 2.25 ? 12.6 : 13), 0.95, 0.95, 2.4, "planter"]);
}
/** Half a globe of copper plates, cut open from the rim to just past the top. Local z is the way the telescope looks. */
function openDome(p: Press) {
  const R = 6.3, w = 1.4, end = 2.02;
  const on = (u: number, t: number, r = R): V3 => { const q = sqrt(max(0, r * r - u * u)); return [u, q * sin(t), q * cos(t)]; };
  const plates = (u0: number, u1: number, t0: number, t1: number, m: number, r = R, inside = false) => {
    for (let j = 0; j < m; j++) { const a = t0 + ((t1 - t0) * j) / m, b = t0 + ((t1 - t0) * (j + 1)) / m; if (inside) p.quad(...on(u1, a, r), ...on(u0, a, r), ...on(u0, b, r), ...on(u1, b, r)); else p.quad(...on(u0, a, r), ...on(u1, a, r), ...on(u1, b, r), ...on(u0, b, r)); }
  };
  const from = asin(w / R), cuts = Array.from({ length: 7 }, (_, i) => R * sin(from + ((PI / 2 - from) * i) / 6));
  for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const a = cuts[i]!, b = cuts[i + 1]!; p.ink(i % 2 ? patina : copper); plates(e > 0 ? a : -b, e > 0 ? b : -a, 0, PI, 14); }
  p.ink(copper); plates(-w, 0, end, PI, 7); plates(0, w, end, PI, 7);
  // The dark inside of the shell, warm where the reading lamp reaches it.
  p.ink(s("#4a5570"), M.paint, { hollow: 0.25, glow: 0.45 });
  for (const e of [-1, 1]) for (let i = 0; i < 6; i += 2) { const a = i ? cuts[i]! : w, b = cuts[i + 2]! * 0.999; plates(e > 0 ? a : -b, e > 0 ? b : -a, 0, PI, 8, R - 0.3, true); }
  plates(-w, w, end, PI, 4, R - 0.3, true);
  p.ink(s("#8a5636"), M.plank, { glow: 0.5 }).lathe([[R - 0.2, 0.02], [0.01, 0.03]], 0, 0, 0, 20, false);
  p.ink(marble).lathe([[R + 0.1, -0.22], [R + 0.22, -0.12], [R + 0.22, 0.14], [R - 0.05, 0.2]], 0, 0, 0, 24, false);
  // Iron rails on both sides of the opening. The two shutters have been rolled back.
  const q = sqrt(R * R - w * w), arc = (u: number, r: number, t: number): V3 => [u, r * sin(t), r * cos(t)];
  for (const e of [-1, 1]) {
    const a = e > 0 ? w - 0.05 : -w - 0.24, b = a + 0.29;
    p.ink(marble);
    for (let j = 0; j < 13; j++) {
      const t = (end * j) / 13, v = (end * (j + 1)) / 13;
      p.quad(...arc(a, q + 0.34, t), ...arc(b, q + 0.34, t), ...arc(b, q + 0.34, v), ...arc(a, q + 0.34, v));
      p.quad(...arc(a, q - 0.3, t), ...arc(a, q + 0.34, t), ...arc(a, q + 0.34, v), ...arc(a, q - 0.3, v)).quad(...arc(b, q + 0.34, t), ...arc(b, q - 0.3, t), ...arc(b, q - 0.3, v), ...arc(b, q + 0.34, v));
    }
    p.ink(fresh, M.tin); plates(e > 0 ? w + 0.3 : -w - 1.75, e > 0 ? w + 1.75 : -w - 0.3, 0.12, end - 0.08, 9, R + 0.24);
    p.ink(patina); const u0 = e * (w + 1.75), qo = sqrt((R + 0.24) ** 2 - u0 * u0), qi = sqrt(R * R - u0 * u0);
    for (let j = 0; j < 9; j++) { const t = 0.12 + ((end - 0.2) * j) / 9, v = 0.12 + ((end - 0.2) * (j + 1)) / 9; if (e > 0) p.quad(...arc(u0, qo, t), ...arc(u0, qi, t), ...arc(u0, qi, v), ...arc(u0, qo, v)); else p.quad(...arc(u0, qi, t), ...arc(u0, qo, t), ...arc(u0, qo, v), ...arc(u0, qi, v)); }
  }
  const [, y1, z1] = arc(0, q, end); p.ink(marble).box(-w - 0.2, w + 0.2, y1 - 0.12, y1 + 0.4, z1 - 0.25, z1 + 0.2, "");
  telescope(p, 0.66);
}
/** A long brass telescope on an iron pier. `up` is how high it looks. */
export function telescope(p: Press, up: number, k = 1) {
  const y0 = 2.45, z0 = -0.3, on = (t: number, side = 0, over = 0): V3 => [side * k, (y0 + t * sin(up) + over * cos(up)) * k, (z0 + t * cos(up) - over * sin(up)) * k];
  const part = (paint: string, a: number, b: number, r0: number, r1 = r0, mat: (typeof M)[keyof typeof M] = M.iron, n = 14) => tube(p.ink(paint, mat), on(a), on(b), r0 * k, r1 * k, n);
  p.ink(teal, M.iron).lathe([[1.0 * k, 0], [1.0 * k, 0.2 * k], [0.56 * k, 0.5 * k], [0.4 * k, 1.5 * k]], 0, 0, z0 * k, 10, true);
  for (const e of [-1, 1]) p.box((e * 0.96 - 0.14) * k, (e * 0.96 + 0.14) * k, 1.3 * k, 2.85 * k, (z0 - 0.4) * k, (z0 + 0.4) * k, "");
  p.box(-1.1 * k, 1.1 * k, 1.2 * k, 1.5 * k, (z0 - 0.42) * k, (z0 + 0.42) * k, "");
  tube(p.ink(gold, M.iron), [-1.24 * k, y0 * k, z0 * k], [1.24 * k, y0 * k, z0 * k], 0.26 * k, 0.26 * k, 10);
  part(gold, -2.7, 6.1, 0.76); part(gold, 6.1, 9.1, 0.6); part(deep, 9.1, 10.3, 0.72, 0.8); part(s("#bfe3ea"), 10.3, 10.31, 0.7, 0.7, M.paint);
  for (const t of [-2.7, -1.0, 1.0, 3.6, 5.9]) part(deep, t - 0.13, t + 0.13, 0.86);
  part(deep, -3.2, -2.7, 0.34, 0.6); part(gold, -3.8, -3.2, 0.2); part(iron, -4.0, -3.8, 0.27, 0.2);
  // The little finder that rides on top, and the weight that balances it.
  tube(p.ink(gold, M.iron), on(-2.2, 0.42, 1.06), on(2.2, 0.42, 1.06), 0.17 * k, 0.17 * k, 8); tube(p.ink(deep), on(2.2, 0.42, 1.06), on(2.7, 0.42, 1.06), 0.2 * k, 0.25 * k, 8);
  for (const t of [-1.3, 1.3]) p.ink(iron, M.iron).rod(...on(t, 0.4, 0.6), ...on(t, 0.42, 1.0), 0.06 * k);
  tube(p.ink(iron, M.iron), on(-2.2, -0.62, -0.7), on(-1.2, -0.62, -0.7), 0.3 * k, 0.3 * k, 9);
}

/* ---- the museum ---- */
const mud = s("#dba56c"), mud2 = s("#c98f5a"), river = s("#a99c88"), cedar = s("#7b4a2c"), cedar2 = s("#94603a"), cedar3 = s("#5c3621"), clay = s("#c4835a"), mustard = s("#e3a02f"), indigo = s("#3b5488"), room = s("#d9973f");
/** The figure each rod of the great abacus shows. */
export const SHOWN = [0, 0, 1, 9, 4, 7, 0];
/** An abacus of any size, standing on its foot and facing +z. One bead above the bar counts five, four below count one each. */
export function abacus(p: Press, w: number, h: number, shown: number[], wood = cedar, sides = 9) {
  const n = shown.length, t = h * 0.045, bar = h * 0.7, step = (w - t * 4) / n, r = Math.min(step * 0.44, h * 0.085), d = r * 1.5;
  p.ink(wood, M.plank);
  for (const e of [-1, 1]) p.box(e * (w / 2) - t, e * (w / 2) + t, 0, h, -d, d, "");
  p.box(-w / 2, w / 2, h - t * 2, h, -d * 0.9, d * 0.9, "").box(-w / 2, w / 2, 0, t * 2, -d * 0.9, d * 0.9, "").box(-w / 2, w / 2, bar - t * 0.6, bar + t * 0.6, -d * 0.6, d * 0.6, "");
  const paints = [crimson, teal, mustard, marble, crimson, teal, mustard, marble, crimson, teal, mustard], th = r * 0.92;
  shown.forEach((v, i) => {
    const x = -w / 2 + t * 2 + (i + 0.5) * step, bead = (y: number) => p.ink(paints[i]!, M.paint).lathe([[r * 0.3, -th], [r, -th * 0.18], [r, th * 0.18], [r * 0.3, th]], x, y, 0, sides, false);
    p.ink(iron, M.iron).rod(x, t * 2, 0, x, h - t * 2, 0, r * 0.13);
    bead(v >= 5 ? bar + t * 0.6 + th : h - t * 2 - th);
    // Beads that count are pushed up against the bar.
    for (let k = 0; k < 4; k++) bead(k < v % 5 ? bar - t * 0.6 - th * (2 * k + 1) : t * 2 + th * (2 * (3 - k) + 1));
  });
}
/** A carved cedar post with a scrolled bracket on top. */
function post(p: Press, x: number, z: number, y0: number, y1: number) {
  p.ink(river, M.block).box(x - 0.34, x + 0.34, y0, y0 + 0.5, z - 0.34, z + 0.34, "d");
  p.ink(cedar, M.paint).lathe([[0.3, y0 + 0.5], [0.33, y0 + 0.72], [0.2, y0 + 0.92], [0.27, y0 + 1.3], [0.2, y0 + 1.6], [0.18, y1 - 1.15], [0.3, y1 - 0.95], [0.2, y1 - 0.8], [0.26, y1 - 0.62]], x, 0, z, 8, true);
  cut(p.ink(cedar2, M.paint), [[-0.24, y1 - 0.7], [0.24, y1 - 0.7], [0.34, y1 - 0.5], [0.62, y1 - 0.52], [0.7, y1 - 0.34], [1.04, y1 - 0.32], [1.16, y1], [-1.16, y1], [-1.04, y1 - 0.32], [-0.7, y1 - 0.34], [-0.62, y1 - 0.52], [-0.34, y1 - 0.5]].map(([a, b]): Pt => [x + a!, b!]), z - 0.16, z + 0.16);
}
/** A house from the hill villages: river stone, mud plaster and carved cedar. A giant abacus stands in the yard. */
export function museum(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z } = FINDS[1], W = 9.6, F = 5.2, B = -6.4, V = F + 3, G = 0.95, U = 5.5, T = 9.9;
  // The yard, walled in river stone, with a way in from the avenue and from the garden behind.
  const X0 = x - 21, X1 = x - V - 2.2, Z0 = z - 11.6, Z1 = z + 11.6;
  f.rect(paving, X0, X1 + 4, Z0, Z1, 0.075);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 11; j++) if ((i + j) % 2) f.rect(walk, X0 + 1.4 + i * 2, X0 + 3.4 + i * 2, z - 11 + j * 2, z - 9 + j * 2, 0.095);
  lowWall(g, blocks, X0, Z0, X0, z - 3.6, 0.95, river, M.block); lowWall(g, blocks, X0, z + 3.6, X0, Z1, 0.95, river, M.block);
  lowWall(g, blocks, X0 + 1, Z1, X1 + 1.6, Z1, 0.95, river, M.block); lowWall(g, blocks, X0 + 1, Z0, X0 + 2.4, Z0, 0.95, river, M.block); lowWall(g, blocks, X0 + 8.6, Z0, X1 + 1.6, Z0, 0.95, river, M.block);
  const p = g.at(x, z);
  p.at(x, 0, z, -PI / 2, () => {
    p.ink(river, M.block).box(-W - 0.5, W + 0.5, 0, G, B - 0.4, V + 0.3, "ud"); p.ink(s("#d8b48c"), M.paving).slab(-W - 0.5, W + 0.5, F - 0.2, V + 0.3, G);
    p.ink(marble, M.block).box(-2.3, 2.3, 0, 0.63, V + 0.3, V + 1.05, "bd").box(-2.6, 2.6, 0, 0.32, V + 1.05, V + 1.8, "bd");
    // The ground floor front: a carved door and four windows with their shutters open.
    const door = hole("segment", 0, 2.5, G, 3.5, 0.6), windows = [-7.4, -4.1, 4.1, 7.4].map((u) => hole("segment", u, 1.4, 1.95, 3.6, 0.35, 3));
    wall(p.ink(mud, M.plaster, { phase: 120 }), -W, W, G, U, [windows[0]!, windows[1]!, door, windows[2]!, windows[3]!], F);
    reveal(p.ink(cedar3, M.paint), door, F - 0.6, F); hood(p.ink(cedar2), door, 0.36, F, F + 0.2, 2.4);
    p.ink(cedar, M.plank).face(-1.25, 1.25, G, 4.2, F - 0.55); p.ink(cedar3).box(-0.06, 0.06, G, 4.1, F - 0.55, F - 0.4, "b");
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { p.ink(cedar2).box(e * 0.64 - 0.44, e * 0.64 + 0.44, G + 0.16 + i * 0.98, G + 0.98 + i * 0.98, F - 0.55, F - 0.46, "b"); p.ink(i === 1 ? mustard : teal).flat(star8(e * 0.64, G + 0.57 + i * 0.98, 0.3), F - 0.44); }
    for (const o of windows) {
      reveal(p.ink(cedar3), o, F - 0.5, F); p.ink(cedar2).box(o.x - 0.95, o.x + 0.95, 1.78, 1.96, F, F + 0.2, "b");
      p.ink(teal, M.glass, { phase: (round(o.x * 9) + 90) & 255 }).quad(o.x - 0.7, 1.95, F - 0.45, o.x + 0.7, 1.95, F - 0.45, o.x + 0.7, 4, F - 0.45, o.x - 0.7, 4, F - 0.45, [0, 0, 2, 0, 2, 3, 0, 3]);
      for (const e of [-1, 1]) p.at(o.x + e * 0.74, 0, F + 0.03, e * 0.42, () => p.ink(teal, M.slat).box(e < 0 ? -0.72 : 0, e < 0 ? 0 : 0.72, 1.98, 3.72, 0, 0.09, "b"));
    }
    // Cedar beams run through the walls to hold them in an earthquake.
    const band = (a: number, b: number, y: number, d: number) => p.ink(cedar, M.plank).box(a, b, y, y + 0.26, d, d + 0.09, "b");
    band(-W, W, 4.55, F);
    const sides = (turn: number, off: number, a: number, b: number, lights: number[], up: number[]) => p.at(turn === PI ? 0 : off, 0, turn === PI ? off : 0, turn, () => {
      const lo = lights.map((u) => hole("segment", u, 1.1, 2.1, 3.5, 0.3, 3)), hi = up.map((u) => hole("cusp", u, 1.3, 6.5, 8.0, 0.8, 3));
      wall(p.ink(mud, M.plaster, { phase: 60 }), a, b, G - 0.1, U, lo, 0); wall(p.ink(mud, M.plaster, { phase: 60 }), a, b, U, T, hi, 0);
      for (const o of [...lo, ...hi]) { reveal(p.ink(cedar3), o, -0.4, 0); hood(p.ink(cedar2), o, 0.18, 0, 0.09, 1.1); p.ink(teal, M.glass, { phase: (round(o.x * 21) + 40) & 255 }).quad(o.x - o.w / 2, o.foot, -0.35, o.x + o.w / 2, o.foot, -0.35, o.x + o.w / 2, o.foot + 2.3, -0.35, o.x - o.w / 2, o.foot + 2.3, -0.35, [0, 0, 2, 0, 2, 3, 0, 3]); }
      for (const y of [1.8, 3.86, U - 0.1, 6.24, 9.0]) band(a, b, y, 0);
    });
    sides(PI / 2, W, -F, -B, [-2.4], [-2.6, 2.4]); sides(-PI / 2, -W, B, F, [-3.2, 1.6], [-3.2, 1.6]); sides(PI, B, -W, W, [-6.6, -2.2, 2.2, 6.6], [-6.6, -2.2, 2.2, 6.6]);
    wall(p.ink(mud2, M.plaster, { phase: 120 }), -W, W, U, T, [], F);
    // The verandah and the gallery it carries.
    for (const u of [-9.3, -5.85, -2.35, 2.35, 5.85, 9.3]) post(p, u, V - 0.2, G, 4.8);
    const L = W + 0.4;
    p.ink(cedar3, M.plank, { hollow: 0.35 }).slab(-L, L, F, V + 0.1, 4.98, true);
    p.ink(cedar, M.plank).box(-L, L, 4.8, 5.14, V - 0.45, V + 0.08, ""); p.ink(cedar2, M.jali, { phase: 40 }).face(-L, L, 4.84, 5.1, V + 0.1);
    p.ink(cedar3); for (let i = 0; i < 24; i++) p.box(-L + 0.12 + i * 0.85, -L + 0.36 + i * 0.85, 5.14, 5.4, V - 0.2, V + 0.42, "b");
    p.ink(cedar, M.plank).box(-L, L, 5.4, 5.6, F, V + 0.3, ""); p.box(-L, L, 5.6, 6.75, V - 0.02, V + 0.12, "b");
    const n = 9, b = (2 * L) / n, rooms = Array.from({ length: n }, (_, i) => i).filter((i) => i < 3 || i > 5);
    for (const i of rooms) {
      const u = -L + (i + 0.5) * b, o = hole("cusp", u, b - 0.42, 6.9, 8.1, 0.95, 3);
      p.ink([teal, indigo, crimson][i % 3]!).box(u - b / 2 + 0.2, u + b / 2 - 0.2, 5.76, 6.6, V + 0.12, V + 0.18, "b"); p.ink(i % 2 ? marble : mustard).flat(star8(u, 6.18, 0.36), V + 0.2);
      wall(p.ink(cedar2, M.paint), u - b / 2, u + b / 2, 6.9, 9.35, [o], V + 0.04); reveal(p.ink(cedar3), o, V - 0.16, V + 0.04, false);
      if (i % 3 === 1) p.ink(cedar2, M.jali, { phase: 90 }).face(u - b / 2 + 0.2, u + b / 2 - 0.2, 6.9, 9.0, V - 0.1);
      p.ink(cedar); p.box(u - b / 2 - 0.12, u - b / 2 + 0.12, 5.6, 9.35, V - 0.1, V + 0.16, "bdu");
    }
    p.ink(cedar).box(L - 0.12, L + 0.12, 5.6, 9.35, V - 0.1, V + 0.16, "bdu").box(-L, L, 6.75, 6.92, V - 0.14, V + 0.22, "");
    p.ink(room, M.room, { phase: 20 }).face(-L + 0.5, L - 0.5, 5.6, 9.2, F + 0.05);
    for (const e of [-1, 1]) p.at(e * L, 0, 0, (e * PI) / 2, () => { const a = e > 0 ? -V - 0.04 : F, c = e > 0 ? -F : V + 0.04; p.ink(cedar, M.plank).box(a, c, 5.4, 6.8, -0.1, 0.06, "b"); p.ink(cedar2, M.jali, { phase: 90 }).face(a, c, 6.8, 9.35, 0.02); });
    // A wide eave, and a carved balcony that hangs out over the door.
    for (const [a, c, o, q] of [[-L - 0.9, -2.7, 0.7, 0], [2.7, L + 0.9, 0, -0.7]] as const) {
      p.ink(cedar3, M.plank, { hollow: 0.4 }).quad(a, 9.0, F, c, 9.0, F, c, 8.95, V + 1.5, a, 8.95, V + 1.5);
      p.ink(clay, M.roof).quad(a, 8.97, V + 1.5, c, 8.97, V + 1.5, c + q, 9.95, F - 0.1, a + o, 9.95, F - 0.1); p.ink(cedar).box(a, c, 8.86, 9.02, V + 1.42, V + 1.54, "");
    }
    p.ink(cedar2).box(-1.5 * b, 1.5 * b, 5.6, 9.4, V - 0.1, V + 0.04, "b");
    p.at(0, 0, V + 0.05, 0, () => jharoka(p, 0, 5.35, 5.2, 5.4, 1.25, cedar2, marble, 6, true));
    // The flat roof, its mud parapet, and the ends of the beams that hold it up.
    p.ink(clay, M.roof).slab(-W, W, B, F, T); for (const [a, c, d, e] of [[-W - 0.2, W + 0.2, B - 0.2, B + 0.3], [-W - 0.2, -W + 0.3, B + 0.3, F], [W - 0.3, W + 0.2, B + 0.3, F], [-W - 0.2, W + 0.2, F - 0.3, F + 0.2]] as const) { p.ink(mud, M.plaster, { phase: 120 }).box(a, c, T - 0.35, T + 0.75, d, e, "ud"); p.ink(clay).box(a - 0.1, c + 0.1, T + 0.75, T + 0.93, d - 0.1, e + 0.1, ""); }
    p.ink(cedar3); for (let i = 0; i < 9; i++) for (const e of [-1, 1]) p.box(e > 0 ? W : -W - 0.55, e > 0 ? W + 0.55 : -W, T - 0.72, T - 0.46, B + 0.7 + i * 1.3, B + 0.98 + i * 1.3, "d");
    // Life on the roof: a rope bed, water pots, chillies drying in the sun and a small upper room.
    p.at(-5.6, T, 1.6, 0.35, () => charpai(p)); p.at(-7.4, T, -3.2, 0.9, () => matkas(p)); p.at(-1.6, T, 2.2, 0.2, () => { p.ink(s("#d8b48c"), M.cloth).slab(-1.7, 1.7, -1.1, 1.1, 0.04); p.ink(crimson, M.bloom).slab(-1.45, 1.45, -0.9, 0.9, 0.12); });
    p.at(4.8, T, -2.2, 0, () => {
      const o = hole("cusp", 0, 1.3, 0, 1.5, 0.75, 3); wall(p.ink(mud, M.plaster, { phase: 120 }), -2.6, 2.6, 0, 2.9, [o], 2.2); p.box(-2.6, 2.6, 0, 2.9, -2.2, 2.2, "fdu");
      reveal(p.ink(cedar3), o, 1.8, 2.2, false); p.ink(teal, M.plank).face(-0.65, 0.65, 0, 2.3, 1.82); p.ink(clay, M.roof).box(-2.95, 2.95, 2.9, 3.14, -2.5, 2.6, "");
      for (const e of [-1.7, 1.7]) p.ink(cedar2, M.jali, { phase: 90 }).box(e - 0.5, e + 0.5, 0.9, 2.1, 2.2, 2.26, "b");
    });
    // Stone steps climb the south wall to the upper floor.
    for (let i = 0; i < 12; i++) p.ink(river, M.block).box(W, W + 1.7, 0, G + (i + 1) * 0.38, 3.9 - (i + 1) * 0.62, 3.9 - i * 0.62, i < 11 ? "ld" : "ldb");
    p.box(W, W + 1.7, 0, U, B - 0.1, -3.54, "ld"); p.at(W, 0, -4.9, PI / 2, () => { p.ink(cedar2).box(-0.75, 0.75, U, U + 2.5, 0, 0.12, "bd"); p.ink(teal, M.plank).face(-0.58, 0.58, U, U + 2.3, 0.14); });
    for (const u of [-6.2, 6.2]) p.at(u, G, F + 0.75, 0, () => pots(p)); lantern(p, 0, 3.5, V - 0.6, 1.7, glow, 0.5); for (const u of [-5.8, 5.8]) lantern(p, u, 3.6, V - 1.2, 1.4, glow, 0.5); p.shine(0, 0, V + 1.5, 13, 1, 1);
    // The sign everyone knows it by.
    p.at(7.5, 0, V + 7.2, -0.3, () => { p.ink(river, M.block).box(-3.7, 3.7, 0, 0.5, -0.9, 0.9, "d"); p.ink(marble).box(-3.85, 3.85, 0.5, 0.66, -1.05, 1.05, ""); p.at(0, 0.66, 0, 0, () => abacus(p, 6.6, 4.7, SHOWN)); });
    p.at(-9.7, 0, V + 4, 0, () => charpai(p)); p.at(-10.4, 0, V + 11.4, PI / 2, () => bench(p));
  });
  for (const e of [-1, 1]) lampPier(g.at(X0 - 5, z + e * 7.4), X0 - 5, z + e * 7.4, true);
  blocks.push([x - 0.9, z, 7.6, W + 0.7, 11, "building"], [x + 1.4, z + W + 0.9, 5.3, 0.9, 6, "building"], [x - V - 7.2, z + 7.5, 1.8, 3.8, 5, "rail"], [x - V - 4, z - 9.7, 0.8, 1.5, 0.9, "bench"], [x - V - 11.4, z - 10.4, 1.5, 0.6, 1.2, "bench"]);
}

/* ---- the vault ---- */
/** A stepwell without its water. Stairs go down between stepped walls to a round steel door under a brick arch. */
export function vault(f: Floor, g: Floor, blocks: Block[]) {
  const { x, z } = FINDS[2], D = VAULT_DEPTH, tread = D / 12, top = 9.5, foot = 2.1, back = -3.4, w = [7.2, 6.1, 5.0], y = [0, -D / 3, (-2 * D) / 3, -D];
  f.rect(paving, x - 17.5, x - top, z - 7.8, z + 7.8, 0.06);
  const p = g.at(x, z), earth = s("#c0694f");
  p.at(x, 0, z, -PI / 2, () => {
    // The great stair.
    for (let i = 0; i < 12; i++) { const a = top - (i * (top - foot)) / 12, c = top - ((i + 1) * (top - foot)) / 12; p.ink(i % 2 ? marble : s("#e6cfa2"), M.block).box(-w[2]!, w[2]!, -D, -i * tread + 0.02, c, a, i ? "db" : "db"); }
    p.ink(s("#d8b48c"), M.paving).slab(-w[2]!, w[2]!, back - 2.4, foot, -D + 0.01);
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) {
      const X = w[k]!, u0 = e > 0 ? back : -top, u1 = e > 0 ? top : -back;
      // Each wall of the pit steps in by the width of a ledge. Small flights stand against it like cut paper.
      p.at(e * X, 0, 0, (-e * PI) / 2, () => {
        p.ink(earth, M.brick, { hollow: k * 0.07 }).face(u0, u1, y[k + 1]!, y[k]!, 0);
        p.ink(marble).box(u0, u1, y[k]! - 0.2, y[k]! + 0.03, 0, 0.14, "bdlr");
        const long = 3.8, all = k === 1 ? [0.9, 5.3] : k === 2 ? [-0.65] : [-1.2, 2.95, 7.1];
        for (const m of all) for (let j = 0; j < 4; j++) p.ink(j % 2 ? s("#e6cfa2") : marble, M.block, { hollow: k * 0.05 }).box(e * m - long / 2 + j * 0.44, e * m + long / 2 - j * 0.44, y[k + 1]! + j * tread, y[k + 1]! + (j + 1) * tread, 0, 0.95 - j * 0.02, "bd");
        // Little lamps stand in niches between the flights.
        for (const m of k === 1 ? [-2.2, 8.35] : []) {
          const a = hole("ogee", e * m, 0.8, y[2]! + 0.35, y[2]! + 0.8, 0.5, 3), o: Pt[] = [[a.x - 0.4, a.foot], [a.x + 0.4, a.foot], ...[...a.head].reverse()];
          p.ink(deep).flat(o, 0.04); hood(p.ink(rim, M.ring), a, 0.14, 0, 0.09, 0.4); p.ink(glow, M.lamp, { glow: 1 }).lathe([[0.02, 0], [0.13, 0.16], [0.02, 0.42]], a.x, a.foot + 0.06, 0.16, 6, true);
        }
      });
      if (k < 2) p.ink(marble, M.block).slab(Math.min(e * w[k + 1]!, e * X), max(e * w[k + 1]!, e * X), back, top, y[k + 1]!);
      if (k < 2) p.at(0, 0, top, PI, () => p.ink(earth, M.brick).face(Math.min(-e * w[k + 1]!, -e * X), max(-e * w[k + 1]!, -e * X), y[k + 1]!, 0, 0));
    }
    // The gatehouse: below ground a portal, above it a brick crown with two small pavilions.
    const o = hole("ogee", 0, 4.7, -D, -1.7, 3.3, 7), H = 4.5;
    wall(p.ink(earth, M.brick), -5.6, 5.6, -D, H, [o], back); for (const e of [-1, 1]) p.face(Math.min(e * 5.6, e * 7.2), max(e * 5.6, e * 7.2), -D, 0, back);
    p.ink(earth, M.brick).box(-5.6, 5.6, 0, H, back - 5.2, back, "fud"); p.ink(s("#c79a80"), M.roof).slab(-5.6, 5.6, back - 5.2, back, H + 0.02);
    reveal(p.ink(brick2, M.brick, { hollow: 0.12 }), o, back - 2.4, back, false); hood(p.ink(rim, M.ring), o, 0.55, back, back + 0.2, 2.2);
    p.ink(earth, M.brick, { hollow: 0.1 }).face(-2.4, 2.4, -D, 2.2, back - 2.38);
    for (const e of [-1, 1]) {
      // Tiles beside the arch, with a lamp under each panel.
      p.ink(marble).box(e * 4.1 - 0.95, e * 4.1 + 0.95, -1.2, 3.4, back, back + 0.08, "b"); p.ink(glaze).face(e * 4.1 - 0.78, e * 4.1 + 0.78, -1.02, 3.22, back + 0.1);
      for (let i = 0; i < 3; i++) { p.ink(i === 1 ? gold : marble).flat(star8(e * 4.1, -0.25 + i * 1.36, 0.62), back + 0.13); p.ink(glaze).flat(star8(e * 4.1, -0.25 + i * 1.36, 0.28), back + 0.16); }
      p.ink(iron, M.iron).rod(e * 3.1, -1.5, back, e * 3.1, -1.5, back + 0.75, 0.06); lantern(p, e * 3.1, -3.2, back + 0.7, 1.9, glow, 0.5);
      chhatri(p, e * 4.2, H + 0.5, back - 1.25, 1.0, { wall: brick, trim: lime }, copper, 2);
      // Brick piers and a chain close the head of the stair.
      p.ink(earth, M.brick).box(e * 6.1 - 0.8, e * 6.1 + 0.8, 0, 2.7, top + 0.1, top + 1.7, "d"); p.ink(marble).box(e * 6.1 - 1, e * 6.1 + 1, 2.7, 3, top - 0.1, top + 1.9, ""); p.ink(earth, M.brick).lathe([[0.6, 3], [0.7, 3.3], [0.34, 3.75], [0.04, 4.1]], e * 6.1, 0, top + 0.9, 8, true);
    }
    p.ink(iron, M.iron); for (let i = 0; i < 4; i++) { const u = -5.1 + i * 3.4; p.lathe([[0.17, 0], [0.17, 0.12], [0.08, 0.22], [0.08, 0.95], [0.15, 1.05], [0.02, 1.25]], u, 0, top + 0.9, 7, true); if (i < 3) for (let j = 0; j < 6; j++) { const a = j / 6, c = (j + 1) / 6, sag = (t: number) => 0.92 - 1.5 * t * (1 - t); p.rod(u + a * 3.4, sag(a), top + 0.9, u + c * 3.4, sag(c), top + 0.9, 0.05); } }
    p.ink(marble).box(-5.95, 5.95, H - 0.12, H + 0.3, back - 5.5, back + 0.45, "");
    for (let i = 0; i < 9; i++) p.ink(i % 2 ? brick2 : earth, M.brick).plate([[-2.9 + i * 0.65, H + 0.3], [-2.25 + i * 0.65, H + 0.3], [-2.32 + i * 0.65, H + 0.72], [-2.575 + i * 0.65, H + 1.02], [-2.83 + i * 0.65, H + 0.72]], back - 0.1, back + 0.3, true);
    p.ink(glaze).box(-2.6, 2.6, 2.75, 3.9, back, back + 0.08, "b"); for (let i = -2; i <= 2; i++) p.ink(i % 2 ? marble : gold).flat(star8(i * 0.98, 3.32, 0.44), back + 0.11);
    p.at(0, -D + 2.05, back - 2.3, 0, () => steelDoor(p, 1.95, 1.2));
    p.shine(0, -D, back + 1.6, 11, 1.1, 1); p.shine(0, 0, top + 1.5, 12, 0.9, 1);
  });
  lowWall(g, blocks, x - top - 0.2, z - 7.75, x - back - 0.4, z - 7.75, 0.95, earth, M.brick); lowWall(g, blocks, x - top - 0.2, z + 7.75, x - back - 0.4, z + 7.75, 0.95, earth, M.brick);
  for (const e of [-1, 1]) lowWall(g, blocks, x - back + 0.4, z + e * 7.75, x - back + 0.4, z + e * 6.1, 0.95, earth, M.brick);
  for (const e of [-1, 1]) lampPier(g.at(x - 16.6, z + e * 7), x - 16.6, z + e * 7, true);
  blocks.push([x - back + 2.6, z, 2.75, 5.75, 6, "building"], [x - top - 0.9, z, 0.7, 7.4, 1.3, "rail"]);
}
/** How far down the stepwell goes. The sea lies at seven. */
export const VAULT_DEPTH = 5.25;
/** The door of a bank vault, r wide from its middle, standing open by `ajar`. Light falls out of the room behind it. */
export function steelDoor(p: Press, r: number, ajar: number, stocked = true) {
  const ring = (a: number, n = 24): Pt[] => Array.from({ length: n }, (_, i) => [a * cos((i / n) * 2 * PI), a * sin((i / n) * 2 * PI)]);
  p.ink(steel, M.iron).plate(ring(r * 1.16), 0, 0.22); p.ink(dark, M.iron).plate(ring(r * 1.02), 0.1, 0.26);
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; p.ink(gold, M.iron).lathe([[0.02, 0], [0.09, 0.02], [0.02, 0.1]], r * 1.09 * cos(a), r * 1.09 * sin(a) - 0.05, 0.24, 6, true); }
  p.ink(glow, M.lamp, { glow: 1 }).plate(ring(r * 0.93), 0.2, 0.28);
  // Shelves of boxes, seen against the light.
  if (stocked) p.ink(deep); for (let i = -1; i <= 1 && stocked; i++) { const h = i * r * 0.52, q = sqrt((r * 0.93) ** 2 - h * h); p.box(-q, q, h - 0.05, h + 0.05, 0.28, 0.34, "b"); for (let k = 0; k < 7; k++) if ((k * 5 + i + 9) % 4) { const u = -q * 0.86 + (k * q * 1.72) / 6.6; if (hypot(u, h + 0.6) < r * 0.9) p.box(u, u + q * 0.17, h + 0.05, h + 0.36 + ((k * 7) % 3) * 0.12, 0.28, 0.33, "bd"); } }
  p.at(-r * 1.02, 0, 0.3, -ajar, () => p.at(r * 1.02, 0, 0, 0, () => {
    p.ink(steel, M.iron).plate(ring(r), 0, 0.42, true); p.ink(dark, M.iron).plate(ring(r * 0.8), 0.42, 0.5); p.ink(steel, M.iron).plate(ring(r * 0.62), 0.5, 0.56);
    p.ink(gold, M.iron); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + 0.3; p.rod(0, 0, 0.72, cos(a) * r * 0.46, sin(a) * r * 0.46, 0.72, 0.05); }
    hoopFlat(p, r * 0.46, 0.72); p.lathe([[0.02, -0.16], [0.16, -0.1], [0.16, 0.1], [0.02, 0.16]], 0, 0, 0.72, 8, true).rod(0, 0, 0.5, 0, 0, 0.74, 0.1);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.rod(cos(a) * r * 0.98, sin(a) * r * 0.98, 0.21, cos(a) * r * 1.09, sin(a) * r * 1.09, 0.21, 0.08); }
  }));
}
/** The rim of a wheel that faces the reader. */
const hoopFlat = (p: Press, r: number, z: number, n = 14) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.rod(cos(a) * r, sin(a) * r, z, cos(b) * r, sin(b) * r, z, 0.055); } };
