import { seen } from "../palette";
import type { CityId } from "@/lib/types";
import { ammonite, oldTown, whale } from "./deep";
import { extras, jharoka, lantern, look, rnd, type Extras } from "./facade";
import { chhatri, dome, house, tower } from "./house";
import { DEEP, HIGH, MIXED, W, ball, bulbs, cable, cut, cyl, disc, plant, tube, type Room, type Stand, type V3 } from "./fittings";
import { M, Press, hole, hood, reveal, wall, type Printed, type Pt } from "./press";
import { GLOWS, ROOMS, type Glow, type RoomKind } from "./rooms";
import { barrel, bin, bike, lamppost, motorbike } from "./props";

/**
 * A developer's house with its street front taken away, the way an illustrator
 * would cut it for a double page. Every room is a panel. The cut brick between
 * them is the gutter. Below the pavement the cut goes on through the earth.
 */
const s = seen, { sin, cos, PI, max, min, floor, ceil, round } = Math;
export const WALL = 0.44, SLAB = 0.5, RISE = HIGH + SLAB, BAY = 3.3;
const PITCH = 8 + WALL, STAIR = BAY + WALL;

export type Wanted = { kind: RoomKind; tone: string; seed: number; project: number | null };
export type Cell = Wanted & { x: number; y: number; half: number };
export type Plan = { cols: number; rows: number; split: number; width: number; height: number; /** Left edge of the stairwell. */ stair: number; cells: Cell[] };

/** Living room first, then the projects, filling each storey from the left. Whatever is left over is to let. */
export function plan(rooms: Wanted[], seed: number, shared?: Wanted): Plan {
  const n = rooms.length + 1, cols = n <= 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : n === 9 ? 3 : n <= 16 ? 4 : 5, rows = max(2, ceil(n / cols)), split = min(2, cols);
  // Two rooms or more to spare: the neighbours share one of them.
  const extra = shared && cols * rows - n >= 2 ? [...rooms, shared] : rooms;
  const width = cols * 8 + BAY + (cols + 2) * WALL, left = (c: number) => -width / 2 + WALL + c * PITCH + (c >= split ? STAIR : 0);
  const cells: Cell[] = [{ ...rooms[0]!, x: left(0) + PITCH - WALL / 2, y: 0, half: PITCH - WALL / 2 }];
  for (let i = 2; i < cols * rows; i++) cells.push({ ...(extra[i - 1] ?? { kind: "spare" as const, tone: "#a58f7a", seed: seed + i, project: null }), x: left(i % cols) + 4, y: floor(i / cols) * RISE, half: 4 });
  return { cols, rows, split, width, height: rows * RISE, stair: left(split - 1) + PITCH, cells };
}

export type Scene = {
  /** Walls and ceilings: no shadow. Furniture and the roof: shadow. Street and earth. Far away, in ordinary paint. */
  shell: Printed; things: Printed; yard: Printed; near: Printed; far: Printed;
  out: Extras; people: Stand[]; glows: (Glow & { x: number; y: number; from: number; to: number; storey: number })[];
  /** Small captions in the ground. */
  notes: Note[];
};
export type Note = { title: string; note: string; x: number; y: number; z: number };

export const LENS = 34;
/** Where the reader stands to see the whole page. `open` is the free width of the screen over its height. */
export function wholeView(q: Plan, open: number, swing: number, lift: number) {
  const half = Math.tan((LENS / 360) * PI), d = max((q.height + 19) / 2 / half, (q.width + 5) / 2 / (half * open)) + 4, x = d * sin(swing), z = 4 + d * cos(swing);
  // The page ends just under the whale. Whatever room is left goes to the sky.
  const middle = half * (d - 5.4) - 11.3, y = middle + 5.05 + 16 * (lift - LIFT), aim: [number, number, number] = [0, middle, 2], tilt = -(y - aim[1]) / Math.hypot(x, z - 2), roof = (q.height - y) / (z - DEEP) - tilt;
  /** 0 is the line of the roof, 1 the top edge of the page. */
  const rise = (f: number) => roof + f * (half - roof);
  return { x, y, z, aim, turn: -Math.atan2(x, z - 2), tilt, rise };
}
export const SWING = 0.12, LIFT = 0.1;
export type Eye = ReturnType<typeof wholeView>;
/** The point seen at an angle across and up from the middle of the page, so many units away. */
const seenAt = (e: Eye, u: number, v: number, far: number): V3 => [e.x + far * sin(u + e.turn), e.y + far * (v + e.tilt), e.z - far * cos(u + e.turn)];

const CUT = s("#7d4234"), EDGE = s("#f0d9b0"), IRON = W.iron, BRICK = s("#b8604a");

/** The cut faces between the rooms. */
function gutters(p: Press, q: Plan) {
  const { rows, width: w, height: H, stair: S } = q, L = -w / 2, R = w / 2;
  for (let r = 0; r < rows; r++) {
    const y = r * RISE, open = [...q.cells.filter((c) => c.y === y).map((c): Pt => [c.x - c.half, c.x + c.half]), [S, S + BAY] as Pt].sort((a, b) => a[0] - b[0]);
    p.ink(CUT, M.brick);
    let at = L;
    for (const [a, b] of [...open, [R, R] as Pt]) { if (a > at + 0.01) p.face(at, a, y, y + HIGH, DEEP); at = b; }
    // Floors: brick jack arches between small iron joists, seen from the end.
    for (const [a, b] of r ? [[L, S], [S + BAY, R]] : [[L, R]]) {
      p.ink(s("#8d5140"), M.brick).face(a!, b!, y - SLAB, y, DEEP);
      p.ink(IRON, M.paint, { line: 1 });
      const n = max(1, round((b! - a!) / 1.05));
      for (let i = 0; i <= n; i++) { const x = a! + 0.12 + ((b! - a! - 0.24) * i) / n; p.box(x - 0.1, x + 0.1, y - 0.44, y - 0.39, DEEP, DEEP + 0.02, "b").box(x - 0.1, x + 0.1, y - 0.13, y - 0.08, DEEP, DEEP + 0.02, "b").box(x - 0.025, x + 0.025, y - 0.39, y - 0.13, DEEP, DEEP + 0.02, "b"); }
    }
    // A thin plaster edge draws the border of every panel.
    p.ink(EDGE, M.paint, { line: 2 });
    for (const [a, b] of open) {
      const stair = a === S, t = 0.075, z = DEEP + 0.05;
      p.box(a - t, a, y - t, y + HIGH + t, DEEP - 0.02, z, "b").box(b, b + t, y - t, y + HIGH + t, DEEP - 0.02, z, "b");
      if (!stair || r === rows - 1) p.box(a, b, y + HIGH, y + HIGH + t, DEEP - 0.02, z, "blr");
      if (!stair || !r) p.box(a, b, y - t, y, DEEP - 0.02, z, "blr");
      if (stair && r < rows - 1) p.ink(CUT, M.brick).face(a - WALL, a - t, y + HIGH, y + RISE, DEEP).face(b + t, b + WALL, y + HIGH, y + RISE, DEEP).ink(EDGE).box(a - t, a, y + HIGH, y + RISE, DEEP - 0.02, z, "b").box(b, b + t, y + HIGH, y + RISE, DEEP - 0.02, z, "b");
    }
  }
  p.ink(s("#8d5140"), M.brick).face(L, R, H - SLAB, H, DEEP).ink(EDGE).box(L - 0.16, R + 0.16, H, H + 0.16, DEEP - 0.3, DEEP + 0.16, "");
}

/** Zigzag flights in the stairwell, a bulb on each landing. */
function stairs(c: Room, q: Plan, seed: number) {
  const { p, shell: w } = c, n = 7, rise = RISE / 2 / n, run = 1.95 / n, H = q.height;
  w.ink(s("#5f8f8a"), M.plaster, { phase: 40 });
  for (let r = 0; r < q.rows; r++) {
    const y = r * RISE, top = r === q.rows - 1 ? HIGH : RISE;
    w.ink(s("#e2c48e"), M.plaster, { phase: 40 });
    const h = hole("point", 1.65, 0.9, y + 2.95, y + 3.7, 0.6);
    wall(w, 0, BAY, y, y + top, [h]);
    w.ink(W.cream); hood(w, h, 0.12, 0, 0.06, 0.75); reveal(w, h, -0.4, 0); w.ink(W.teal, M.jali, { phase: 60 }).face(1.2, 2.1, y + 2.95, y + 3.6, -0.16);
    w.ink(s("#d3b27c"), M.plaster, { phase: 40 }).at(0, 0, DEEP, PI / 2, () => w.face(0, DEEP, y, y + top, 0)).at(BAY, 0, 0, -PI / 2, () => w.face(0, DEEP, y, y + top, 0));
    // The painted lower half climbs with the steps.
    const dado = (x0: number, x1: number, y0: number, y1: number) => w.quad(x0, y0, 0.03, x1, y1, 0.03, x1, y1 + 1.25, 0.03, x0, y0 + 1.25, 0.03);
    w.ink(W.teal, M.paint); dado(BAY - 0.35, 0.35, y + RISE / 2, y + RISE); w.ink(EDGE).quad(0.35, y + RISE + 1.25, 0.04, BAY - 0.35, y + RISE / 2 + 1.25, 0.04, BAY - 0.35, y + RISE / 2 + 1.33, 0.04, 0.35, y + RISE + 1.33, 0.04);
    const flight = (x0: number, dir: 1 | -1, y0: number, z0: number, z1: number, paint: string) => {
      const o: Pt[] = [[x0, y0]];
      for (let i = 0; i < n; i++) o.push([x0 + dir * i * run, y0 + (i + 1) * rise], [x0 + dir * (i + 1) * run, y0 + (i + 1) * rise]);
      o.push([x0 + dir * n * run, y0 + n * rise - 0.42], [x0 + dir * 0.34, y0]);
      cut(p.ink(paint), o, z0, z1);
      // Nosing on every step and a rail.
      p.ink(W.crimson, M.paint, { line: 1 });
      for (let i = 0; i < n; i++) { const x = x0 + dir * i * run, Y = y0 + (i + 1) * rise; p.box(min(x - dir * 0.03, x + dir * 0.09), max(x - dir * 0.03, x + dir * 0.09), Y - 0.05, Y + 0.012, z0, z1 + 0.02, "bd"); }
      p.ink(IRON, M.iron);
      for (let i = 0; i <= n; i++) { const x = x0 + dir * (i + 0.5 > n ? n : i + 0.5) * run, Y = y0 + min(n, i + 1) * rise; p.rod(x, Y, z1 - 0.08, x, Y + 1.05, z1 - 0.08, 0.022); }
      p.ink(W.wood).rod(x0 + dir * 0.1, y0 + rise + 1.05, z1 - 0.08, x0 + dir * n * run, y0 + n * rise + 1.08, z1 - 0.08, 0.055);
    };
    const last = r === q.rows - 1;
    flight(0.35, 1, y, 3.35, 5.35, s("#c98f5e"));
    p.ink(s("#c98f5e")).box(2.3, BAY, y + RISE / 2 - 0.34, y + RISE / 2, 0.4, 5.35, "b"); p.ink(IRON, M.iron); for (let i = 0; i < 4; i++) p.rod(2.36 + i * 0.3, y + RISE / 2, 5.27, 2.36 + i * 0.3, y + RISE / 2 + 1.05, 5.27, 0.022); p.ink(W.wood).rod(2.3, y + RISE / 2 + 1.08, 5.27, BAY, y + RISE / 2 + 1.08, 5.27, 0.055);
    if (!last) { flight(2.3, -1, y + RISE / 2, 0.5, 2.6, s("#b67a4d")); p.ink(s("#c98f5e")).box(0, 0.35, y + RISE - 0.36, y + RISE, 0.4, 5.35, ""); }
    else flight(2.3, -1, y + RISE / 2, 0.5, 2.6, s("#b67a4d"));
    p.ink(IRON, M.iron, { line: 1 }).rod(1.65, y + 3.95, 3.0, 1.65, y + top, 3.0, 0.016); p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, 1.65, y + 3.8, 3.0, 0.17, 0.21, 10);
    p.ink(IRON); tube(p, [1.65, y + 4.0, 3.0], [1.65, y + 4.16, 3.0], 0.09, 0.07, 7);
  }
  w.ink(s("#a86a45"), M.paving).slab(0, BAY, 0, DEEP, 0).ink(s("#7a4a2c")).slab(0, BAY, 0, DEEP, H - SLAB, true);
  // Bicycles and letter boxes by the door.
  p.at(1.5, 0, 0.7, PI / 2 + 0.1, () => bike(p, W.crimson));
  for (let i = 0; i < 6; i++) { p.ink(MIXED[(i + seed) % 8]!).box(0.5 + (i % 3) * 0.44, 0.88 + (i % 3) * 0.44, 1.75 + floor(i / 3) * 0.42, 2.1 + floor(i / 3) * 0.42, 0.04, 0.22, "b"); p.ink(IRON, M.paint, { line: 0 }).face(0.58 + (i % 3) * 0.44, 0.8 + (i % 3) * 0.44, 1.98 + floor(i / 3) * 0.42, 2.02 + floor(i / 3) * 0.42, 0.225); }
}

/** The terrace: stair head, water tank, pavilions, washing, pigeons and somewhere to sleep in June. */
function terrace(p: Press, walls: Press, q: Plan, seed: number, people: Stand[], eye: Eye) {
  const { width: w, height: H, stair: S } = q, L = -w / 2, R = w / 2, r = rnd(seed + 5), k = { wall: W.cream, trim: W.cream };
  const stand = (x: number, y: number, z: number, yaw: number, pose: Stand["pose"], who: number, look?: Stand["look"]) => people.push({ x, y: H + y, z, yaw, pose, who, look });
  walls.ink(s("#b9785a"), M.paving).slab(L, R, -0.3, DEEP, H + 0.01);
  p.at(0, H, 0, 0, () => {
    // Pierced parapet on three sides.
    const run = (len: number, make: () => void) => { const n = max(1, round(len / 2.3)); p.ink(BRICK, M.brick).box(-len / 2, len / 2, 0, 0.34, -0.14, 0.14, ""); p.ink(W.cream, M.jali, { phase: 60 }).face(-len / 2, len / 2, 0.34, 1.06, 0); p.at(0, 0, 0, PI, () => p.face(-len / 2, len / 2, 0.34, 1.06, 0)); p.ink(W.cream).box(-len / 2 - 0.05, len / 2 + 0.05, 1.06, 1.22, -0.2, 0.2, ""); p.ink(BRICK, M.brick); for (let i = 0; i <= n; i++) { const x = -len / 2 + (len * i) / n; p.box(x - 0.2, x + 0.2, 0, 1.4, -0.2, 0.2, "d"); } make(); };
    p.at(0, 0, -0.16, 0, () => run(w - 0.3, () => 0));
    for (const e of [-1, 1]) p.at(e * (w / 2 - 0.16), 0, DEEP / 2, PI / 2, () => run(DEEP, () => 0));
    // The stair head and its tank.
    const a = S - WALL, b = S + BAY + WALL, m = (a + b) / 2, hh = 3.15, door = hole("round", m - 0.35, 1.3, 0, 1.9, 0.6);
    walls.at(0, H, 0, 0, () => { walls.ink(s("#d9a05a"), M.plaster, { phase: 60 }); wall(walls, a, b, 0, hh, [door], 3.3); walls.at(a, 0, 1.5, -PI / 2, () => walls.face(-1.8, 1.8, 0, hh, 0)).at(b, 0, 1.5, PI / 2, () => walls.face(-1.8, 1.8, 0, hh, 0)); });
    p.ink(W.cream); reveal(p, door, 2.9, 3.3); hood(p, door, 0.16, 3.3, 3.38, 1.9); p.ink(s("#ffb35a"), M.lamp, { phase: 8, line: 0 }).plate([[door.x - 0.65, 0], [door.x + 0.65, 0], ...[...door.head].reverse()], 2.86, 2.9);
    p.ink(W.teal, M.slat).at(door.x + 0.66, 0, 3.32, 0.9, () => p.box(0, 0.62, 0.05, 2.0, 0, 0.07, ""));
    p.ink(W.cream).box(a - 0.35, b + 0.35, hh, hh + 0.2, -0.5, 3.7, ""); lantern(p, m + 0.95, 1.95, 3.62, 1.1, W.glow, 0.2); p.ink(IRON, M.iron).rod(m + 0.95, 2.9, 3.3, m + 0.95, 2.86, 3.62, 0.03);
    p.ink(BRICK, M.brick); for (const e of [-0.9, 0.9]) p.box(m + e - 0.22, m + e + 0.22, hh + 0.2, hh + 0.85, 0.6, 2.4, "d");
    p.ink(s("#2f6f96")).lathe([[1.0, 0], [1.05, 0.12], [1.0, 0.5], [1.06, 0.56], [1.0, 0.62], [1.0, 1.1], [1.06, 1.16], [1.0, 1.22], [0.98, 1.6], [0.4, 1.95], [0.4, 2.1], [0.02, 2.12]], m, hh + 0.85, 1.5, 16, true); p.ink(W.steel, M.iron); cable(p, [[m + 1.0, hh + 1.0, 1.7], [b + 0.2, hh + 0.9, 2.2], [b + 0.2, 0.1, 2.2]], 0.05);
    p.ink(IRON, M.iron); for (const e of [-0.22, 0.22]) p.rod(b + 0.12, 0, 0.7 + e, b + 0.12, hh + 0.9, 0.7 + e, 0.03); for (let i = 1; i < 9; i++) p.rod(b + 0.12, i * 0.42, 0.48, b + 0.12, i * 0.42, 0.92, 0.022);
    // Pavilions on the corners.
    for (const x of [L + 1.75, R - 1.75]) chhatri(p, x, 0.02, 1.5, 1.32, k, x < 0 ? W.teal : W.crimson, 2, 4);
    // Washing on the line.
    const x0 = L + 3.3, x1 = a - 0.3, zz = 2.5;
    if (x1 - x0 > 3.5) {
      p.ink(W.wood).rod(x0, 0, zz, x0, 2.7, zz, 0.06); p.ink(IRON, M.iron, { line: 1 }); const sag = (x: number) => 2.62 - 0.34 * sin((PI * (x - x0)) / (x1 - x0)); for (let i = 0; i < 10; i++) { const u = x0 + ((x1 - x0) * i) / 10, v = x0 + ((x1 - x0) * (i + 1)) / 10; p.rod(u, sag(u), zz, v, sag(v), zz, 0.014); }
      let x = x0 + 0.5; for (let i = 0; x < x1 - 1.3; i++) { const kind = floor(r() * 3), wd = kind === 0 ? 1.1 : kind === 1 ? 0.9 : 0.8, drop = kind === 0 ? 1.5 : kind === 1 ? 1.15 : 0.85, y = sag(x + wd / 2), c = [W.cream, W.crimson, W.mustard, W.teal, W.rose, W.indigo, W.white][(i * 3 + seed) % 7]!, sway = 0.16 * sin(i * 1.9);
        p.ink(c, M.cloth, { phase: kind === 1 ? 1 : 0 });
        for (const e of [1, -1]) { const A = e > 0 ? x : x + wd, B = e > 0 ? x + wd : x; p.quad(A, y - drop, zz + 0.03 * e + sway, B, y - drop + 0.06, zz + 0.03 * e + sway, B, y, zz + 0.01 * e, A, y, zz + 0.01 * e, [0, 0, 2, 0, 2, 1, 0, 1]); if (kind === 2) p.quad(e > 0 ? x - 0.34 : x + 0.04, y - 0.52, zz + 0.02 * e + sway * 0.4, e > 0 ? x + 0.04 : x - 0.34, y - 0.34, zz + 0.02 * e + sway * 0.4, e > 0 ? x + 0.04 : x, y, zz + 0.01 * e, e > 0 ? x : x + 0.04, y, zz + 0.01 * e); }
        x += wd + 0.2 + r() * 0.3; }
    }
    // A string bed and an old man who has seen it all.
    p.at(L + 5.4, 0, 4.7, 0.08, () => { p.ink(W.wood); for (const e of [-1, 1]) for (const f of [-1, 1]) p.lathe([[0.09, 0], [0.12, 0.3], [0.08, 0.5], [0.12, 0.82]], e * 1.5, 0, f * 0.62, 8, true); p.rod(-1.5, 0.6, 0.62, 1.5, 0.6, 0.62, 0.07).rod(-1.5, 0.6, -0.62, 1.5, 0.6, -0.62, 0.07).rod(-1.5, 0.6, -0.62, -1.5, 0.6, 0.62, 0.07).rod(1.5, 0.6, -0.62, 1.5, 0.6, 0.62, 0.07); p.ink(s("#e0b878"), M.cloth, { phase: 1 }).slab(-1.46, 1.46, -0.58, 0.58, 0.62); p.ink(W.teal, M.cloth, { phase: 1 }); tube(p, [-1.12, 0.84, -0.5], [-1.12, 0.84, 0.5], 0.2, 0.2, 9); }); stand(L + 5.7, 0, 5.0, 0.25, 1, 3, "elder");
    // His hookah.
    const hx = L + 7.5; p.ink(W.brass).lathe([[0.3, 0], [0.34, 0.12], [0.16, 0.42], [0.06, 0.52], [0.05, 1.1], [0.14, 1.2], [0.2, 1.36], [0.02, 1.34]], hx, 0, 5.1, 10, true); p.ink(W.crimson, M.iron); cable(p, [[hx - 0.06, 0.62, 5.1], [hx - 0.5, 0.9, 5.2], [hx - 0.9, 0.5, 5.25], [hx - 1.3, 1.1, 5.2]], 0.03);
    // Pigeon loft, right of the stairs.
    if (R - b > 5) {
      const px = b + 2.6; p.ink(W.teal, M.plank).box(px - 1.2, px + 1.2, 0.5, 2.3, 0.5, 1.5, "f"); p.ink(IRON, M.paint, { hollow: 0.5 }).face(px - 1.14, px + 1.14, 0.56, 2.24, 0.62); p.ink(W.teal); for (let i = 0; i <= 3; i++) p.box(px - 1.2, px + 1.2, 0.5 + i * 0.6, 0.58 + i * 0.6, 0.6, 1.54, ""); for (let i = 0; i <= 4; i++) p.box(px - 1.2 + i * 0.58, px - 1.12 + i * 0.58, 0.5, 2.3, 0.6, 1.52, ""); for (const e of [-1, 1]) p.rod(px + e, 0, 1.0, px + e, 0.5, 1.0, 0.07);
      p.ink(W.crimson, M.tin).quad(px - 1.45, 2.32, 1.8, px + 1.45, 2.32, 1.8, px + 1.45, 2.7, 0.3, px - 1.45, 2.7, 0.3); p.ink(W.wood, M.iron).rod(px - 1.7, 3.4, 1.0, px + 1.7, 3.4, 1.0, 0.04).rod(px, 2.4, 1.0, px, 3.4, 1.0, 0.05);
      const bird = (x: number, y: number, z: number, yaw: number, c: string) => p.at(x, y, z, yaw, () => { p.ink(c); ball(p, 0, 0.15, 0, 0.11, 0.1, 7); ball(p, 0, 0.29, 0.1, 0.065, 0.07, 6); tube(p, [0, 0.15, -0.06], [0, 0.12, -0.3], 0.07, 0.02, 5); });
      ([[-1.5, 3.44, 1.0, 0.3], [-1.0, 3.44, 1.0, -0.5], [-0.55, 3.44, 1.0, 2.6], [0.5, 3.44, 1.0, 0.2], [1.3, 3.44, 1.0, -0.3], [-0.85, 1.18, 1.3, 0.2], [0.3, 0.58, 1.3, -0.4], [0.9, 1.78, 1.3, 0.1], [-1.9, 0, 3.4, 1.2], [-1.3, 0, 3.8, -2], [0.4, 0, 3.1, 0.5]] as const).forEach(([x, y, z, yaw], i) => bird(px + x, y, z, yaw, [W.white, W.steel, s("#7a6a72"), W.cream][i % 4]!)); stand(px - 2.4, 0, 4.7, 1.3, 7, 4, "kameez");
      // Somebody on the edge with a kite far above the roofs.
      stand(R - 2.6, 0, 5.0, 2.5, 8, 5, "youth");
    } else stand(R - b > 2 ? b + 1.2 : a - 1.3, 0, 4.8, 2.4, 8, 5, "youth");
    {
      // The kite hangs right in front of the moon.
      const hand: V3 = R - b > 5 ? [R - 2.9, 2.5, 5.0] : [(R - b > 2 ? b + 1.2 : a - 1.3) - 0.3, 2.5, 4.8], [kx, ky, kz] = seenAt(eye, 0.2, max(eye.rise(0) + 0.0825, eye.rise(1) - 0.078), eye.z - 2.4), y = ky - H, t = -0.42, o = (list: Pt[]) => list.map(([m, n]): Pt => [kx + 1.12 * (m * cos(t) - n * sin(t)), y + 1.12 * (m * sin(t) + n * cos(t))]);
      p.ink(s("#d8432f"), M.lamp, { phase: 8, line: 2 }).flat(o([[0, 1], [-0.9, 0.12], [0, -0.74], [0.9, 0.12]]), kz).ink(s("#ffe3ae"), M.lamp, { phase: 8, line: 1 }).flat(o([[0, 1], [-0.9, 0.12], [0, 0.12]]), kz + 0.02).ink(s("#2f7f86"), M.lamp, { phase: 8, line: 1 }).flat(o([[0, -0.62], [-0.26, -1.04], [0.26, -1.04]]), kz + 0.02);
      const [tx, ty] = o([[0, 0]])[0]!; p.ink(W.cream, M.iron, { line: 0 }); let last = hand; for (let i = 1; i <= 14; i++) { const f = i / 14, next: V3 = [hand[0] + (tx - hand[0]) * f, hand[1] + (ty - hand[1]) * f - 0.7 * sin(f * PI), hand[2] + (kz - hand[2]) * f]; p.rod(...last, ...next, 0.012); last = next; }
    }
    // Oil tins with flowers along the front.
    for (let i = 0; i < round(w / 5.2); i++) { const x = L + 2.4 + i * 5.2 + r() * 1.2; if (x > a - 0.6 && x < b + 0.6) continue; plant(p, x, 0.16, DEEP - 0.42, 0.7 + r() * 0.4, i % 2 ? "bloom" : "broad", [W.crimson, W.mustard, W.teal, W.clay][(i + seed) % 4]!, seed + i); }
    // Dish, aerial and a pole of wires.
    p.at(R - 4.6, 0, 1.0, 0.5, () => { p.ink(W.steel, M.iron).rod(0, 0, 0, 0, 1.1, 0, 0.05); p.ink(s("#d8cfbc")).at(0, 1.35, 0.1, 0, () => { const o = Array.from({ length: 14 }, (_, i): Pt => [0.72 * cos((i / 14) * 2 * PI), 0.72 * sin((i / 14) * 2 * PI)]); p.plate(o, -0.06, 0.04, true); }); p.ink(IRON, M.iron).rod(0, 1.0, 0.1, 0, 1.4, 0.7, 0.025); });
    p.ink(IRON, M.iron).rod(L + 0.4, 0, 0.3, L + 0.4, 6.2, 0.3, 0.05); for (let i = 0; i < 5; i++) p.rod(L + 0.4, 5.0 + i * 0.26, 0.3 - 0.5 + i * 0.05, L + 0.4, 5.0 + i * 0.26, 0.3 + 0.5 - i * 0.05, 0.02);
    bulbs(p, [L + 1.75, 3.6, 2.6], [a, 3.3, 3.8], 0.7, 14); bulbs(p, [b, 3.3, 3.8], [R - 1.75, 3.6, 2.6], 0.7, max(5, round((R - b) * 1.1)));
  });
}

/** Outside walls with their wooden balconies, seen from the side. */
function flanks(p: Press, q: Plan, seed: number) {
  const { width: w, height: H, rows } = q, k = look("haveli", seed);
  for (const e of [-1, 1]) {
    p.at((e * w) / 2, 0, DEEP / 2 - 0.15, (e * PI) / 2, () => {
      p.ink(BRICK, M.brick).face(-DEEP / 2 - 0.15, DEEP / 2 + 0.15, -SLAB, H, 0); p.ink(W.cream); for (let r = 1; r <= rows; r++) p.box(-DEEP / 2 - 0.15, DEEP / 2 + 0.15, r * RISE - 0.5, r * RISE - 0.2, 0, 0.16, "blr");
      for (let r = 1; r < rows; r++) jharoka(p, e * 0.2, r * RISE + 0.1, 3.3, 4.2, 1.3, e < 0 ? W.teal : k.wood, W.cream, seed + r * 3, true);
    });
    const x = e * (w / 2 + 0.2); p.ink(s("#5c6a66")); tube(p, [x, -0.3, DEEP - 0.35], [x, H + 0.2, DEEP - 0.35], 0.11, 0.11, 8); for (let r = 0; r < rows * 2; r++) tube(p, [x, r * 2.55 + 1.0, DEEP - 0.35], [x, r * 2.55 + 1.2, DEEP - 0.35], 0.16, 0.16, 8);
  }
}

/** Pavement, then the ground cut open: paving, rubble, clay, sand and rock, with what people put there. */
function earth(p: Press, q: Plan, seed: number): Note[] {
  const { width: w, stair: S } = q, X = w / 2 + 40, z = 9.4, top = -0.42, r = rnd(seed + 77), k = max(0.6, min(1, w / 38)), town: Pt = [w * 0.085, -6.3], bones: Pt = [-w * 0.262, -8.35], slate = s("#6a4d5e");
  p.ink(s("#b08a70"), M.paving).slab(-X, X, -7, z, top); p.ink(s("#8a7a78"), M.paint).slab(-X, X, -60, -7, top - 0.02);
  p.ink(s("#9a7b6a"), M.block).face(-w / 2 - 0.2, w / 2 + 0.2, top, -SLAB, DEEP + 0.24).ink(W.cream).box(-w / 2 - 0.3, w / 2 + 0.3, -0.12, 0, DEEP, DEEP + 0.34, "b").ink(s("#9a7b6a"), M.block).box(-w / 2 - 0.2, w / 2 + 0.2, top, -0.12, DEEP, DEEP + 0.24, "bu");
  p.ink(W.cream, M.block).box(-X, X, top - 0.32, top + 0.06, z - 0.36, z + 0.06, "b");
  const n = round(X * 1.2), line = (y: number, a: number, f: number, k: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = -X + (2 * X * i) / n; return [x, y + a * sin(x * f + k) + a * 0.6 * sin(x * f * 2.7 + k * 3)]; });
  const lay: [string, number, number, number][] = [["#6e4030", top - 0.3, 0, 1], ["#9c4a26", -1.5, 0.1, 0.5], ["#d4662a", -2.6, 0.15, 0.33], ["#ffb544", -3.4, 0.14, 0.22], ["#7a5a6c", -6.7, 0.2, 0.17], ["#363248", -10.4, 0.35, 0.13]];
  lay.forEach(([c, y, a, f], i) => { const under = lay[i + 1]; p.ink(s(c), M.paint, { line: 2 }).ribbon(under ? line(under[1], under[2], under[3], i + 1 + seed) : line(-24, 0, 1, 0), line(y, a, f, i + seed), z); });
  // Beds of old sea floor show as thin pale lines.
  p.ink(s("#94718a"), M.paint, { line: 0 }); for (const [y, i] of [[-7.35, 0], [-8.1, 1], [-8.75, 2], [-9.5, 3]] as const) for (let x = -X; x < X; ) { const l = 2 + r() * 7, m = max(2, round(l * 1.2)), run = Array.from({ length: m + 1 }, (_, j): Pt => { const u = x + (l * j) / m; return [u, y + 0.2 * sin(u * 0.17 + 4 + seed) + 0.06 * sin(u * 0.9 + i)]; }); p.ribbon(run, run.map(([u, v], j): Pt => [u, v + 0.05 * sin((j / m) * PI) + 0.004]), z + 0.012); x += l + 0.6 + r() * 2.4; }
  // Stones, bigger and fewer further down.
  for (let i = 0; i < 90; i++) { const x = -X + r() * 2 * X, d = r(), y = -1.2 - d * 5.4; if ((x > town[0] - 1 && x < town[0] + 13.6 * k && y < town[1] + 3 * k) || (x > bones[0] - 7.4 * k && x < bones[0] + 7 * k && y < bones[1] + 1.8 * k)) continue; const a = 0.08 + d * d * 0.42 * r() + 0.05, m = 7, o = Array.from({ length: m }, (_, k): Pt => { const t = (k / m) * 2 * PI, u = a * (0.75 + 0.35 * r()); return [x + u * 1.35 * cos(t), y + u * sin(t)]; }); p.ink(s(["#8b6a55", "#a88465", "#6e5a5c", "#c29a6c"][i % 4]!), M.paint, { line: 1 }).flat(o, z + 0.02 + d * 0.02); }
  // The water main, its joints and a valve.
  const y = -1.95; p.ink(s("#2f7f86")); tube(p, [-X, y, z + 0.1], [X, y, z + 0.1], 0.2, 0.2, 9, false); for (let i = 0; i < X / 3.4; i++) tube(p, [-X + 3 + i * 6.8, y, z + 0.1], [-X + 3.5 + i * 6.8, y, z + 0.1], 0.29, 0.29, 9); tube(p, [S + 2.8, y, z + 0.1], [S + 2.8, top - 0.3, z + 0.1], 0.13, 0.13, 8);
  p.ink(W.red); disc(p, S + 2.8, y, z + 0.32, 0.34, 0.06, 12); p.ink(IRON, M.iron).rod(S + 2.8, y, z + 0.2, S + 2.8, y, z + 0.42, 0.07);
  // The brick drain with dark water in it.
  const dx = -w / 2 + 5.2, dy = -4.1; p.ink(s("#8d5140"), M.ring); hood(p, hole("round", dx, 1.7, dy - 0.7, dy, 0.85, 8), 0.34, z + 0.02, z + 0.14, 0.7); p.ink(s("#15161f"), M.paint, { hollow: 0.7 }).plate([[dx - 0.85, dy - 0.7], [dx + 0.85, dy - 0.7], ...hole("round", dx, 1.7, dy - 0.7, dy, 0.85, 8).head.slice().reverse()], z + 0.01, z + 0.03); p.ink(s("#27646b")).face(dx - 0.85, dx + 0.85, dy - 0.7, dy - 0.3, z + 0.05); p.ink(W.sky, M.tin, { line: 0 }).face(dx - 0.6, dx - 0.1, dy - 0.38, dy - 0.33, z + 0.06).face(dx + 0.15, dx + 0.6, dy - 0.45, dy - 0.41, z + 0.06);
  // One lit line of light: every house here is wired to every other.
  const wire: V3[] = Array.from({ length: 60 }, (_, i) => { const x = -X + (2 * X * i) / 59; return [x, -2.98 + 0.12 * sin(x * 0.4) + 0.06 * sin(x * 1.3), z + 0.08]; });
  p.ink(IRON); for (let i = 1; i < wire.length; i++) p.rod(wire[i - 1]![0], wire[i - 1]![1], z + 0.05, wire[i]![0], wire[i]![1], z + 0.05, 0.1); p.ink(s("#4fae92"), M.lamp, { phase: 8, line: 0 }); for (let i = 1; i < wire.length; i++) if (i % 3) p.rod(...wire[i - 1]!, ...wire[i]!, 0.035); const up = S + 1.0; p.ink(IRON).rod(up, -3.0, z + 0.05, up, top - 0.35, z + 0.05, 0.09).box(up - 0.3, up + 0.3, -3.2, -2.76, z, z + 0.2, "b").ink(s("#4fae92"), M.lamp, { phase: 8, line: 0 }).box(up - 0.16, up - 0.06, -3.02, -2.94, z + 0.2, z + 0.22, "b").box(up + 0.05, up + 0.15, -3.02, -2.94, z + 0.2, z + 0.22, "b");
  // Things the clay has kept.
  const pot = -w * 0.035; p.ink(W.clay).lathe([[0.1, 0], [0.42, 0.26], [0.46, 0.55], [0.2, 0.84], [0.27, 0.98]], pot, -4.95, z + 0.05, 11, true); p.ink(W.cream, M.paint, { line: 1 }).lathe([[0.455, 0.42], [0.462, 0.5]], pot, -4.95, z + 0.05, 11, true); p.ink(W.brass, M.paint, { line: 1 }); for (let i = 0; i < 6; i++) disc(p, pot + 0.6 + i * 0.16, -4.92 + 0.09 * (i % 3), z + 0.06, 0.08, 0.02, 8);
  oldTown(p, town[0], town[1], z + 0.03, k, seed);
  whale(p, bones[0], bones[1], z + 0.03, k, slate);
  for (const [x, y, a, t] of [[w * 0.2, -8.35, 1, 0], [w * 0.31, -9.1, 0.6, 2], [w * 0.43, -8.0, 0.72, 4], [-w * 0.52, -7.7, 0.62, 1], [w * 0.05, -9.2, 0.5, 3], [-w * 0.6, -9.0, 0.9, 5], [w * 0.58, -9.0, 0.95, 2.4]] as const) ammonite(p, x, y, z + 0.06, a * k, t + seed);
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const x = e * (w / 2 + 2.4) + (i - 3) * 0.3, l = 1.4 + r() * 1.8, b = (i - 3) * 0.24; p.ink(s("#7a4a30")); tube(p, [x, top - 0.4, z + 0.05], [x + b, top - 0.4 - l * 0.55, z + 0.07], 0.09, 0.055, 5); tube(p, [x + b, top - 0.4 - l * 0.55, z + 0.07], [x + b * 2.1 + 0.1 * sin(i * 3), top - 0.4 - l, z + 0.06], 0.055, 0.015, 5); }
  return [
    { title: "The old city", note: "2500 BC", x: town[0] + 9.6 * k, y: town[1] + 2.9 * k, z: z + 0.5 },
    { title: "Walking whale", note: "48 million years", x: bones[0] - 6.4 * k, y: bones[1] + 1.95 * k, z: z + 0.5 },
  ];
}

/** The lanes either side: next door's fronts, a lamp, a parked motorbike. */
function lanes(p: Press, q: Plan, seed: number, out: Extras, people: Stand[]) {
  const { width: w, rows } = q, names = ["brick", "haveli", "saddar", "mall"] as const;
  for (const e of [-1, 1]) {
    let x = e * (w / 2 + 4.6);
    for (let i = 0; i < 3; i++) {
      const wide = 11 + ((seed + i * 5 + (e > 0 ? 3 : 0)) % 4) * 1.4, st = max(0, rows - 1 - ((seed + i + (e > 0 ? 1 : 0)) % 2) - (i === 0 && e > 0 ? 1 : 0));
      p.at(x + (e * wide) / 2, -0.42, -1.2, 0, () => house(p, { w: wide, d: 12, storeys: st, look: look(names[(seed + i * 3 + (e > 0 ? 1 : 0)) % 4]!, seed + i * 11 + e), seed: seed + i * 7 + e * 3 + 20, sides: { front: "street", back: "none", left: e > 0 && !i ? "lane" : "none", right: e < 0 && !i ? "lane" : "none" }, detail: i ? 1 : 2 }, out));
      x += e * (wide + 0.2);
    }
    p.at(e * (w / 2 + 2.3), -0.42, 8.1, 0, () => lamppost(p));
    p.at(e * (w / 2 + 2.9), -0.42, 5.4, e * 0.5, () => (e > 0 ? motorbike(p) : bin(p)));
  }
  p.at(-w / 2 - 1.4, -0.42, 6.8, 0, () => barrel(p));
  people.push({ x: w / 2 + 1.7, y: -0.42, z: 7.0, yaw: -0.9, pose: 3, who: 6 }, { x: -w / 2 - 2.8, y: -0.42, z: 6.4, yaw: 0.6, pose: 2, who: 7 }, { x: -w / 2 - 1.7, y: -0.42, z: 7.3, yaw: -2.2, pose: 4, who: 8 });
}

/* ---- behind the house ---- */
function faisal(p: Press, x: number, z: number, k: number) {
  p.at(x, 0, z, 0.5, () => {
    p.ink(s("#efe3cb")); const A = 11 * k, h = 15 * k;
    for (let i = 0; i < 4; i++) p.at(0, 0, 0, (i * PI) / 2, () => { p.quad(-A, 0, A, 0, 0, A * 0.72, 0, h, 0, 0, h, 0).quad(0, 0, A * 0.72, A, 0, A, 0, h, 0, 0, h, 0); });
    for (const a of [-1, 1]) for (const b of [-1, 1]) { p.lathe([[0.95 * k, 0], [0.8 * k, 24 * k]], a * A * 1.12, 0, b * A * 1.12, 4, false, PI / 4); p.lathe([[1.1 * k, 24 * k], [1.1 * k, 24.8 * k], [0.7 * k, 25 * k], [0.02, 34 * k]], a * A * 1.12, 0, b * A * 1.12, 4, false, PI / 4); }
    p.ink(W.brass).lathe([[0.4 * k, h], [0.1, h + 3 * k]], 0, 0, 0, 5, true);
  });
}
function badshahi(p: Press, x: number, z: number, k: number) {
  const red = s("#a9523f"), white = s("#f0e2c8"), t = { wall: white, trim: white };
  p.at(x, 0, z, 0.12, () => {
    p.ink(red, M.brick).box(-15 * k, 15 * k, 0, 8 * k, -5 * k, 5 * k, "bd").box(-4.4 * k, 4.4 * k, 0, 12 * k, 4 * k, 6 * k, "bd");
    p.ink(IRON, M.paint, { hollow: 0.6 }); for (let i = -3; i <= 3; i++) if (i) p.plate([[i * 3.9 * k + (i > 0 ? 1 : -1) * 1.6 * k - 1.2 * k, 0], [i * 3.9 * k + (i > 0 ? 1 : -1) * 1.6 * k + 1.2 * k, 0], [i * 3.9 * k + (i > 0 ? 1 : -1) * 1.6 * k + 1.2 * k, 3.6 * k], [i * 3.9 * k + (i > 0 ? 1 : -1) * 1.6 * k, 5.6 * k], [i * 3.9 * k + (i > 0 ? 1 : -1) * 1.6 * k - 1.2 * k, 3.6 * k]], 5 * k, 5.1 * k);
    p.ink(s("#ffb45c"), M.lamp, { phase: 8, line: 1 }).plate([[-2.7 * k, 0], [2.7 * k, 0], [2.7 * k, 6 * k], [0, 9.6 * k], [-2.7 * k, 6 * k]], 6 * k, 6.1 * k);
    dome(p, 0, 9 * k, 0, 5 * k, white, white, 1); for (const e of [-1, 1]) dome(p, e * 10.4 * k, 8 * k, 0, 3.7 * k, white, white, 1);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { p.ink(red, M.brick).lathe([[1.7 * k, 0], [1.3 * k, 25 * k]], a * 21 * k, 0, b * 11 * k, 8, false); chhatri(p, a * 21 * k, 25 * k, b * 11 * k, 1.7 * k, t, white, 1); }
  });
}
function quaid(p: Press, x: number, z: number, k: number) {
  p.at(x, 0, z, 0.3, () => {
    p.ink(s("#d9c3a0")).box(-15 * k, 15 * k, 0, 4 * k, -15 * k, 15 * k, "d"); p.ink(s("#f0e4cf"));
    for (let i = 0; i < 4; i++) p.at(0, 4 * k, 0, (i * PI) / 2, () => { p.ink(s("#f0e4cf")).quad(-7 * k, 0, 7 * k, 7 * k, 0, 7 * k, 5.8 * k, 12 * k, 5.8 * k, -5.8 * k, 12 * k, 5.8 * k); p.ink(s("#ffbf6e"), M.lamp, { phase: 8, line: 1 }).plate([[-2 * k, 0], [2 * k, 0], [2 * k, 5 * k], [0, 8.4 * k], [-2 * k, 5 * k]], 6.5 * k, 7.1 * k); });
    p.ink(s("#f0e4cf")).lathe([[5.7 * k, 16 * k], [6 * k, 18 * k], [5 * k, 21 * k], [2.8 * k, 23 * k], [0.02, 23.8 * k]], 0, 0, 0, 14, true);
  });
}
function minar(p: Press, x: number, z: number, k: number) {
  p.at(x, 0, z, 0, () => { const c = s("#e6d3b2"); p.ink(c).lathe([[9 * k, 0], [8.4 * k, 1.4 * k], [4.6 * k, 1.8 * k], [4 * k, 5 * k], [2.2 * k, 7 * k]], 0, 0, 0, 10, false).lathe([[2.1 * k, 6 * k], [1.35 * k, 30 * k]], 0, 0, 0, 8, false); for (const h of [12, 21, 30]) p.lathe([[1.5 * k, h * k], [2.4 * k, (h + 0.8) * k], [2.4 * k, (h + 1.5) * k], [1.4 * k, (h + 1.6) * k]], 0, 0, 0, 8, false); p.ink(W.brass).lathe([[1.2 * k, 31.5 * k], [1.4 * k, 33 * k], [0.7 * k, 35 * k], [0.02, 40 * k]], 0, 0, 0, 8, true); });
}
function crane(p: Press, x: number, z: number, k: number, yaw: number) {
  p.at(x, 0, z, yaw, () => { p.ink(s("#c2443c")); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * 3 * k, 0, b * 3 * k, a * 2.2 * k, 19 * k, b * 1.6 * k, 0.34 * k); p.rod(-3 * k, 7 * k, 3 * k, 3 * k, 7 * k, 3 * k, 0.26 * k).rod(-15 * k, 20 * k, 0, 22 * k, 20 * k, 0, 0.6 * k).rod(0, 19 * k, 0, 0, 29 * k, 0, 0.4 * k).rod(0, 29 * k, 0, 21 * k, 20.4 * k, 0, 0.16 * k).rod(0, 29 * k, 0, -14 * k, 20.4 * k, 0, 0.16 * k); p.ink(W.cream).box(-2.4 * k, 1.4 * k, 17.4 * k, 19.6 * k, -1.4 * k, 1.4 * k, ""); p.ink(IRON, M.iron).rod(14 * k, 20 * k, 0, 14 * k, 11 * k, 0, 0.1 * k); p.ink(W.teal).box(11.6 * k, 16.4 * k, 9 * k, 11 * k, -1 * k, 1 * k, ""); });
}
/** What stands behind the roofs says which city this is. */
function skyline(p: Press, far: Press, city: CityId, q: Plan, seed: number, out: Extras, eye: Eye) {
  const r = rnd(seed + 41), names = ["haveli", "brick", "saddar", "mall", "deco"] as const, X = q.width / 2 + 30;
  // The backs of the next street, close enough to see who is still up.
  for (let x = -X; x < X;) { const w = 10 + r() * 6, st = max(0, floor((q.height - 8.4) / 4.5) - (r() < 0.4 ? 1 : 0)); p.at(x + w / 2, -0.42, -14, 0, () => house(p, { w, d: 11, storeys: st, look: look(names[floor(r() * 5)]!, floor(r() * 90)), seed: floor(r() * 999), sides: { front: "lane", back: "none", left: "wall", right: "wall" }, detail: 1 }, out)); x += w + 0.3 + (r() < 0.25 ? 2.4 : 0); }
  for (let x = -X - 60; x < X + 60;) { const w = 13 + r() * 9, z = -42 - r() * 16; far.at(x + w / 2, -1, z, 0, () => house(far, { w, d: 12, storeys: city === "karachi" ? floor(r() * 2) : floor(r() * min(3, q.rows)) + (q.rows > 2 ? 1 : 0), look: look(names[floor(r() * 5)]!, floor(r() * 90)), seed: floor(r() * 999), sides: { front: "lane", back: "none", left: "none", right: "none" }, detail: 0 }, extras())); x += w + 1 + r() * (city === "karachi" ? 16 : 4); }
  // Landmarks are set by the angle they are seen at, so none of them hides behind the roof.
  const put = (u: number, v: number | null, d: number, draw: () => void) => { const [x, y, z] = seenAt(eye, u, eye.rise(0) + (v ?? 0), d); far.at(x, v === null ? -1 : y, z, -(u + eye.turn), draw); };
  const T = (u: number, d: number, kind: string, w: number, st: number, k: number) => put(u, null, d, () => far.at(0, 0, 0, 0.2 - r() * 0.4, () => tower(far, kind, w, w * 0.9, 0, st, k, 0)));
  if (city === "islamabad") {
    put(-0.205, -0.04, 225, () => faisal(far, 0, 0, 1.02));
    T(0.318, 200, "prism", 12, 10, 3); T(0.375, 214, "gothic", 15, 8, 8); T(-0.352, 205, "deco", 12, 9, 5); T(-0.44, 214, "loft", 15, 7, 9);
  } else if (city === "lahore") {
    put(-0.21, -0.03, 225, () => badshahi(far, 0, 0, 1.08)); put(0.322, -0.07, 225, () => minar(far, 0, 0, 1.0));
    T(-0.38, 205, "gothic", 15, 8, 4); T(0.41, 205, "loft", 14, 8, 6);
  } else {
    put(-0.21, -0.035, 225, () => quaid(far, 0, 0, 1.26));
    put(0.325, null, 210, () => { far.ink(s("#d8c6a8"), M.panes, { phase: 3 + 8 * 5 }); const m = 14, R = 7, h = 50; for (let i = 0; i < m; i++) { const a = -PI / 2 + (i / m) * PI, b = -PI / 2 + ((i + 1) / m) * PI; far.quad(R * sin(a), 0, R * cos(a), R * sin(b), 0, R * cos(b), R * sin(b), h, R * cos(b), R * sin(a), h, R * cos(a), [i, 0, i + 1, 0, i + 1, h / 4.5, i, h / 4.5]); } far.ink(W.cream).lathe([[7.6, 49], [7.6, 51], [0.02, 51.2]], 0, 0, 0, 14, false); });
    put(0.15, -0.055, 245, () => crane(far, 0, 0, 1.1, 0.4)); put(0.395, -0.07, 250, () => crane(far, 0, 0, 1.2, 0.2)); put(-0.37, -0.06, 245, () => crane(far, 0, 0, 1.1, -0.4)); T(-0.42, 215, "deco", 12, 11, 7);
  }
}

export function cutaway(q: Plan, city: CityId, seed: number, commits: number, eye: Eye): Scene {
  const shell = new Press(), p = new Press(), yard = new Press(), near = new Press(), far = new Press(), out = extras(), people: Stand[] = [], glows: Scene["glows"] = [];
  const make = (x: number, y: number, half: number, tone: string, n: number, draw: (c: Room) => void, worn = false) => { const c: Room = { p, shell, half, tone, n, r: rnd(n + 11), out, people, worn }; shell.at(x, y, 0, 0, () => p.at(x, y, 0, 0, () => draw(c))); };
  for (const c of q.cells) {
    make(c.x, c.y, c.half, s(c.tone), c.seed & 255, (r) => ROOMS[c.kind](r, { commits }), c.kind === "spare" || c.kind === "shop" || c.kind === "tea");
    glows.push({ ...GLOWS[c.kind], x: c.x, y: c.y, from: c.x - c.half, to: c.x + c.half, storey: round(c.y / RISE) });
  }
  make(q.stair, 0, BAY / 2, W.teal, seed & 255, (r) => stairs(r, q, seed));
  for (let r = 0; r < q.rows; r++) glows.push({ at: [1.65, 3.6, 3.2], reach: 6.4, hue: [1.16, 0.84, 0.46], shade: [0.13, 0.085, 0.14], at2: [0, 0, 0], reach2: 1, hue2: [0, 0, 0], x: q.stair, y: r * RISE, from: q.stair, to: q.stair + BAY, storey: r });
  gutters(shell, q);
  terrace(p, shell, q, seed, people, eye);
  flanks(shell, q, seed);
  const notes = earth(yard, q, seed);
  lanes(near, q, seed, out, people);
  skyline(near, far, city, q, seed, out, eye);
  return { shell: shell.done(), things: p.done(), yard: yard.done(), near: near.done(), far: far.done(), out, people, glows, notes };
}
/** Where somebody climbing the stairs has got to. `t` counts flights from the street door. */
export function climb(q: Plan, t: number): [number, number, number, number] {
  const flight = floor(t), f = t - flight, y = (flight * RISE) / 2, up = flight % 2 === 0, a = min(1, f / 0.78), turn = max(0, (f - 0.78) / 0.22);
  const zA = up ? 4.4 : 1.6, zB = up ? 1.6 : 4.4, x = up ? 0.3 + 2.2 * a : 2.4 - 2.2 * a;
  return [q.stair + x + (up ? 0.3 : -0.1) * (turn > 0 ? 1 : 0), y + (RISE / 2) * a, zA + (zB - zA) * turn, turn > 0.02 ? (up ? PI : 0) : up ? PI / 2 : -PI / 2];
}
