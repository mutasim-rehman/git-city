import { seen } from "../palette";
import { extras, rnd, type Extras } from "./facade";
import type { Look } from "./figures";
import { M, Press, hole, hood, reveal, wall, type Arch, type Pt } from "./press";

/**
 * Furniture and fittings for the rooms of a house that stands open to the reader.
 * One unit is about 65 cm. A room has its back wall at z = 0 and its open side at
 * z = DEEP. Everything faces +z unless it is turned.
 */
export const HIGH = 4.6, DEEP = 6.2;
const s = seen, { sin, cos, PI, min, max, floor, round, hypot } = Math;
export type V3 = [number, number, number];

export const W = {
  wood: s("#9a6038"), dark: s("#54321f"), pale: s("#c9955a"), cream: s("#f0dcb4"), white: s("#ece4d2"), iron: s("#2f3238"), steel: s("#8b979c"), brass: s("#e0a53c"), red: s("#c2363a"),
  crimson: s("#9c2b33"), teal: s("#2e7a78"), deep: s("#1f5358"), indigo: s("#33407f"), navy: s("#232d55"), mustard: s("#dd9d2c"), orange: s("#dd6a2a"), olive: s("#7a8038"), leaf: s("#5f8438"), leafDark: s("#3f6436"),
  clay: s("#bb5f3e"), rose: s("#cc5a72"), plum: s("#6b3560"), sky: s("#6fa9ad"), paper: s("#f3e6c8"), glow: s("#ffc274"), amber: s("#ff9c42"), pink: s("#ff8fa8"), mint: s("#a8f0cc"), ice: s("#c4ecff"),
};
export const MIXED = [W.red, W.teal, W.mustard, W.indigo, W.cream, W.orange, W.olive, W.plum];

/** One room while it is being furnished. */
export type Room = {
  p: Press;
  /** Walls, floor, ceiling and windows. They throw no shadow into the room. */
  shell: Press;
  /** Half its width. */
  half: number;
  tone: string;
  n: number;
  r: () => number;
  out: Extras;
  people: Stand[];
  /** Old plaster with the brick showing through. */
  worn?: boolean;
};
/** Someone in a room. `who` 0 is the owner of the house, anything else is a guest. */
export type Stand = { x: number; y: number; z: number; yaw: number; pose: 0 | 1 | 2 | 3 | 4 | 5 | 7 | 8 | 10; who: number; look?: Look; size?: number; umbrella?: boolean };
export const room = (half: number, tone: string, n: number): Room => ({ p: new Press(), shell: new Press(), half, tone, n, r: rnd(n + 11), out: extras(), people: [] });

export function someone(c: Room, x: number, y: number, z: number, yaw: number, pose: Stand["pose"], who = 0, look?: Look, size?: number) {
  const [X, Y, Z] = c.p.spot(x, y, z);
  c.people.push({ x: X, y: Y, z: Z, yaw: c.p.yaw + yaw, pose, who, look, size });
}

/* ---- plain shapes ---- */
/** A box by its middle and its foot. */
export const box = (p: Press, x: number, y: number, z: number, w: number, h: number, d: number, skip = "") => p.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, skip);
export const cyl = (p: Press, x: number, y: number, z: number, r: number, h: number, sides = 9) => p.lathe([[r, 0], [r, h], [0.02, h]], x, y, z, sides, false);
export const ball = (p: Press, x: number, y: number, z: number, r: number, h = r, sides = 9) => p.lathe([[r * 0.04, -h], [r * 0.6, -h * 0.82], [r * 0.95, -h * 0.32], [r * 0.95, h * 0.32], [r * 0.6, h * 0.82], [r * 0.04, h]], x, y, z, sides, true);
/** A disc on the wall. */
export const disc = (p: Press, x: number, y: number, z: number, r: number, t = 0.04, sides = 12) => p.plate(Array.from({ length: sides }, (_, i): Pt => [x + r * cos((i / sides) * 2 * PI), y + r * sin((i / sides) * 2 * PI)]), z, z + t);
/** A round bar between any two points, thinner at the far end if you like. */
export function tube(p: Press, a: V3, b: V3, r0: number, r1 = r0, sides = 7, caps = true) {
  let d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = hypot(...d) || 1;
  d = [d[0] / l, d[1] / l, d[2] / l];
  let u: V3 = [d[2], 0, -d[0]];
  const k = hypot(u[0], u[2]);
  u = k < 0.05 ? [1, 0, 0] : [u[0] / k, 0, u[2] / k];
  const v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const at = (o: V3, r: number, t: number): V3 => [o[0] + (u[0] * cos(t) + v[0] * sin(t)) * r, o[1] + (u[1] * cos(t) + v[1] * sin(t)) * r, o[2] + (u[2] * cos(t) + v[2] * sin(t)) * r];
  for (let i = 0; i < sides; i++) {
    const t = (i / sides) * 2 * PI, q = ((i + 1) / sides) * 2 * PI, A = at(a, r0, t), B = at(a, r0, q), C = at(b, r1, q), E = at(b, r1, t);
    p.quad(...A, ...B, ...C, ...E);
    if (caps) { p.quad(...B, ...A, ...a, ...a); p.quad(...E, ...C, ...b, ...b); }
  }
  return p;
}
/** Any outline, even one that turns inwards, cut from a board between z0 and z1. */
export function cut(p: Press, o: Pt[], z0: number, z1: number) {
  let area = 0;
  o.forEach(([x, y], i) => { const [u, v] = o[(i + 1) % o.length]!; area += x * v - u * y; });
  const a = area < 0 ? [...o].reverse() : o;
  p.flat(a, z1);
  p.at(0, 0, z0, PI, () => p.flat(a.map(([x, y]): Pt => [-x, y]), 0));
  a.forEach(([x, y], i) => { const [u, v] = a[(i + 1) % a.length]!; p.quad(x, y, z0, u, v, z0, u, v, z1, x, y, z1); });
  return p;
}
/** A line of bars through several points, for cables and pipes. */
export const cable = (p: Press, points: V3[], r = 0.03) => { for (let i = 1; i < points.length; i++) p.rod(...points[i - 1]!, ...points[i]!, r); return p; };
/** A hoop: x and y half sizes, tilted by `lean` round the x axis. */
export function hoop(p: Press, x: number, y: number, z: number, r: number, lean: number, yaw: number, t = 0.03, n = 18) {
  p.at(x, y, z, yaw, () => {
    const at = (i: number): V3 => { const a = (i / n) * 2 * PI; return [r * cos(a), r * sin(a) * sin(lean), r * sin(a) * cos(lean)]; };
    for (let i = 0; i < n; i++) p.rod(...at(i), ...at(i + 1), t);
  });
}

/* ---- openings ---- */
export type Light = { kind: Arch; x: number; w: number; foot: number; spring: number; rise: number; style?: "wood" | "steel" | "jali" | "fan"; paint?: string };
/** The back wall with its windows. The night outside shows through them. */
export function backWall(c: Room, paint: string, stuff: (typeof M)[keyof typeof M], lights: Light[], trim = W.cream, from = 0) {
  const { shell: p, half } = c, holes = lights.map((l) => hole(l.kind, l.x, l.w, l.foot, l.spring, l.rise));
  p.ink(paint, stuff, { phase: c.worn ? 40 : 120 });
  // The top of a wall is out of reach of the lamp.
  wall(p, -half, half, from, HIGH, holes, 0);
  lights.forEach((l, i) => {
    const h = holes[i]!, a = l.x - l.w / 2, b = l.x + l.w / 2, wood = l.paint ?? W.teal, top = l.spring + l.rise;
    p.ink(trim, M.paint, { hollow: 0.06 });
    reveal(p, h, -0.42, 0);
    p.ink(trim, M.paint);
    hood(p, h, 0.15, 0, 0.07, l.spring - l.foot);
    p.ink(trim).box(a - 0.24, b + 0.24, l.foot - 0.14, l.foot, 0, 0.26, "b");
    if (l.style === "steel") {
      p.ink(W.iron, M.iron);
      const n = max(2, round(l.w / 0.85)), m = max(2, round((l.spring - l.foot) / 0.75));
      for (let k = 0; k <= n; k++) box(p, a + (l.w * k) / n, l.foot, -0.26, 0.06, top - l.foot, 0.06, "ud");
      for (let k = 0; k <= m; k++) box(p, l.x, l.foot + ((l.spring - l.foot) * k) / m - 0.03, -0.26, l.w, 0.06, 0.06, "lr");
      return;
    }
    if (l.style === "jali") { p.ink(trim, M.jali, { phase: 60 }).face(a, b, l.foot, l.foot + (l.spring - l.foot) * 0.36, -0.2); }
    p.ink(wood);
    box(p, l.x, l.foot, -0.3, 0.09, l.spring - l.foot, 0.08, "ud");
    box(p, l.x, l.spring - 0.06, -0.3, l.w, 0.12, 0.1, "lr");
    if (l.style === "fan") {
      // Coloured glass in the head of the arch.
      const head = holes[i]!.head, n = head.length - 1, C = [W.red, W.mustard, W.teal, W.mustard];
      for (let k = 0; k < n; k++) p.ink(C[k % 4]!, M.lamp, { phase: 8, line: 1 }).quad(l.x, l.spring, -0.3, l.x, l.spring, -0.3, head[k + 1]![0], head[k + 1]![1], -0.3, head[k]![0], head[k]![1], -0.3);
    }
    // Shutters folded back against the wall.
    if (l.style !== "jali") for (const e of [-1, 1]) p.at(e < 0 ? a - 0.02 : b + 0.02, 0, 0.05, e * 0.5, () => p.ink(wood, M.slat).box(e < 0 ? -l.w * 0.44 : 0, e < 0 ? 0 : l.w * 0.44, l.foot, l.spring, 0, 0.07, ""));
  });
}
/** Floor, side walls and ceiling. */
export function roomShell(c: Room, o: { side: string; stuff: (typeof M)[keyof typeof M]; floor: string; ground: (typeof M)[keyof typeof M]; ceil: string; top: "beams" | "vault" | "steel" | "plain"; dado?: [string, (typeof M)[keyof typeof M], number]; rail?: string }) {
  const { shell: p, half } = c;
  p.ink(o.floor, o.ground, { line: 1 }).slab(-half, half, 0, DEEP, 0);
  p.ink(o.side, o.stuff, { phase: c.worn ? 40 : 120 });
  p.at(-half, 0, DEEP, PI / 2, () => p.face(0, DEEP, 0, HIGH, 0)).at(half, 0, 0, -PI / 2, () => p.face(0, DEEP, 0, HIGH, 0));
  if (o.dado) {
    const [paint, stuff, h] = o.dado, rail = o.rail ?? W.cream;
    p.ink(paint, stuff, { phase: c.worn ? 40 : 120 }).face(-half, half, 0, h, 0.05);
    p.at(-half, 0, DEEP, PI / 2, () => p.face(0, DEEP, 0, h, 0.05)).at(half, 0, 0, -PI / 2, () => p.face(0, DEEP, 0, h, 0.05));
    p.ink(rail).box(-half, half, h, h + 0.1, 0, 0.13, "blr");
    for (const e of [-1, 1]) p.box(e < 0 ? -half : half - 0.13, e < 0 ? -half + 0.13 : half, h, h + 0.1, 0.13, DEEP, "bd");
  }
  p.ink(o.ceil, o.top === "vault" ? M.brick : M.paint, { phase: 120 });
  if (o.top === "vault") {
    // Shallow brick vaults between iron joists, as in every old railway town.
    const n = round(half / 1), w = (2 * half) / n;
    for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) {
      const a = -half + (i + k / 5) * w, b = -half + (i + (k + 1) / 5) * w, y = (t: number) => HIGH - 0.34 + 0.32 * sin(PI * t);
      p.quad(a, y(k / 5), 0, b, y((k + 1) / 5), 0, b, y((k + 1) / 5), DEEP, a, y(k / 5), DEEP);
      // The cut end of the vault.
      p.ink(s("#8d5140"), M.brick, { line: 1 }).quad(a, y(k / 5), DEEP - 0.01, b, y((k + 1) / 5), DEEP - 0.01, b, HIGH, DEEP - 0.01, a, HIGH, DEEP - 0.01).ink(o.ceil, M.brick, { phase: 120 });
    }
    p.ink(W.iron, M.iron);
    for (let i = 1; i < n; i++) p.box(-half + i * w - 0.1, -half + i * w + 0.1, HIGH - 0.4, HIGH - 0.32, 0, DEEP, "").box(-half + i * w - 0.03, -half + i * w + 0.03, HIGH - 0.32, HIGH - 0.1, DEEP - 0.1, DEEP, "u");
    return;
  }
  p.slab(-half, half, 0, DEEP, HIGH, true);
  if (o.top === "plain") return;
  const steel = o.top === "steel", n = round(half * 0.9);
  p.ink(steel ? W.iron : W.dark, steel ? M.iron : M.paint);
  for (let i = 0; i < n; i++) { const x = -half + ((i + 0.5) * 2 * half) / n; p.box(x - 0.13, x + 0.13, HIGH - 0.32, HIGH, 0, DEEP - 0.03, "bu"); }
  if (!steel) p.box(-half, half, HIGH - 0.52, HIGH - 0.3, 0, 0.2, "b");
}

/* ---- lamps ---- */
export function hang(p: Press, x: number, y: number, z: number, kind: "enamel" | "bulb" | "globe" | "tube" | "lantern", paint = W.teal, light = W.glow) {
  if (kind === "lantern") {
    // Brass ribs over coloured glass, the kind that hangs in every shrine and hotel lobby.
    const side: Pt[] = [[0.13, -0.24], [0.27, -0.12], [0.33, 0.06], [0.27, 0.26], [0.15, 0.4]], n = 8;
    p.ink(light === W.glow ? W.amber : light, M.lamp, { phase: 9, line: 1 }).lathe(side, x, y, z, n, false);
    p.ink(W.dark, M.iron, { line: 1 });
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; for (let k = 1; k < side.length; k++) p.rod(x + side[k - 1]![0] * 1.03 * sin(a), y + side[k - 1]![1], z + side[k - 1]![0] * 1.03 * cos(a), x + side[k]![0] * 1.03 * sin(a), y + side[k]![1], z + side[k]![0] * 1.03 * cos(a), 0.019); }
    p.ink(W.brass).lathe([[0.02, -0.42], [0.05, -0.36], [0.03, -0.31], [0.16, -0.25], [0.15, -0.21]], x, y, z, n, true).lathe([[0.18, 0.37], [0.19, 0.42], [0.07, 0.56], [0.05, 0.64], [0.02, 0.66]], x, y, z, n, true);
    p.ink(W.iron, M.iron).rod(x, y + 0.62, z, x, HIGH, z, 0.018);
    return;
  }
  p.ink(W.iron, M.iron).rod(x, y + 0.3, z, x, HIGH, z, 0.018);
  if (kind === "tube") {
    p.ink(W.iron).box(x - 1.3, x + 1.3, y + 0.16, y + 0.32, z - 0.12, z + 0.12, "");
    p.ink(light, M.lamp, { phase: 8 }).box(x - 1.2, x + 1.2, y + 0.03, y + 0.15, z - 0.06, z + 0.06, "");
    return;
  }
  p.ink(light, M.lamp, { phase: 9 });
  ball(p, x, y, z, kind === "globe" ? 0.34 : 0.15, kind === "globe" ? 0.34 : 0.19, kind === "globe" ? 18 : 10);
  if (kind === "enamel") p.ink(paint, M.paint).lathe([[0.62, 0.02], [0.56, 0.12], [0.24, 0.4], [0.13, 0.46], [0.11, 0.62], [0.02, 0.64]], x, y, z, 12, true).ink(W.cream).lathe([[0.2, 0.36], [0.6, 0.02]].reverse() as Pt[], x, y - 0.01, z, 12, true);
  else p.ink(W.brass, M.iron).lathe([[0.1, 0.16], [0.09, 0.32], [0.02, 0.34]], x, y, z, 7, true);
}
export function deskLamp(p: Press, x: number, y: number, z: number, yaw: number, paint = W.red) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.iron); cyl(p, 0, 0, 0, 0.2, 0.06, 9);
    p.ink(paint, M.iron).rod(0, 0.05, 0, 0, 0.66, -0.2, 0.03).rod(0, 0.66, -0.2, 0, 0.98, 0.28, 0.03);
    p.ink(paint); tube(p, [0, 1.06, 0.2], [0, 0.82, 0.5], 0.07, 0.24, 9, false);
    p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, 0, 0.84, 0.47, 0.14, 0.12, 9);
  });
}
/** The green reading lamp of every library. */
export function bankLamp(p: Press, x: number, y: number, z: number, yaw = 0) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.brass, M.iron).lathe([[0.22, 0], [0.2, 0.05], [0.05, 0.1], [0.04, 0.62], [0.02, 0.64]], 0, 0, 0, 9, true);
    p.ink(s("#7fd68a"), M.lamp, { phase: 9 });
    tube(p, [-0.42, 0.66, 0.02], [0.42, 0.66, 0.02], 0.15, 0.15, 7);
  });
}
/** Small bulbs on a slack wire. */
export function bulbs(p: Press, a: V3, b: V3, sag: number, n: number, light = W.glow) {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  p.ink(W.iron, M.iron, { line: 1 });
  for (let i = 0; i < n; i++) p.rod(...at(i / n), ...at((i + 1) / n), 0.013);
  p.ink(light, M.lamp, { phase: 9, line: 1 });
  for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); ball(p, x, y - 0.09, z, 0.07, 0.09, 6); }
}
export function fan(p: Press, x: number, z: number, turn = 0.4) {
  p.ink(W.iron, M.iron).rod(x, HIGH - 0.7, z, x, HIGH, z, 0.035);
  p.ink(W.cream).lathe([[0.05, -0.9], [0.2, -0.86], [0.22, -0.74], [0.05, -0.68]], x, HIGH, z, 9, true);
  for (let i = 0; i < 3; i++) p.at(x, HIGH - 0.78, z, turn + (i * 2 * PI) / 3, () => p.ink(W.cream).box(-0.13, 0.13, -0.02, 0.01, 0.16, 1.6, "").ink(W.red).box(-0.13, 0.13, -0.022, 0.012, 1.4, 1.5, ""));
}

/* ---- furniture ---- */
export function table(p: Press, x: number, z: number, w: number, d: number, h = 1.16, top = W.wood, yaw = 0, leg = W.dark) {
  p.at(x, 0, z, yaw, () => {
    p.ink(leg);
    for (const e of [-1, 1]) for (const f of [-1, 1]) box(p, e * (w / 2 - 0.12), 0, f * (d / 2 - 0.12), 0.12, h - 0.1, 0.12, "u");
    p.box(-w / 2 + 0.1, w / 2 - 0.1, h - 0.3, h - 0.1, -d / 2 + 0.1, d / 2 - 0.1, "u");
    p.ink(top, M.plank); box(p, 0, h - 0.1, 0, w, 0.12, d);
  });
}
/** A table with drawers on one side. */
export function desk(p: Press, x: number, z: number, w: number, yaw = 0, top = W.wood) {
  table(p, x, z, w, 1.3, 1.16, top, yaw);
  p.at(x, 0, z, yaw, () => {
    p.ink(top).box(w / 2 - 1.02, w / 2 - 0.14, 0.24, 1.04, -0.55, 0.56, "");
    p.ink(W.brass, M.iron, { line: 1 });
    for (let i = 0; i < 2; i++) p.box(w / 2 - 0.7, w / 2 - 0.46, 0.42 + i * 0.36, 0.48 + i * 0.36, 0.56, 0.62, "b");
    p.ink(W.dark, M.paint, { line: 1 }).box(w / 2 - 0.98, w / 2 - 0.18, 0.63, 0.66, 0.56, 0.575, "b");
  });
}
export function chair(p: Press, x: number, z: number, yaw: number, paint = W.dark) {
  p.at(x, 0, z, yaw, () => {
    p.ink(paint);
    for (const e of [-1, 1]) { box(p, e * 0.38, 0, 0.36, 0.1, 0.64, 0.1, "u"); box(p, e * 0.38, 0, -0.38, 0.1, 1.72, 0.1); }
    for (const y of [1.0, 1.24, 1.48]) box(p, 0, y, -0.38, 0.68, 0.13, 0.05);
    p.ink(W.pale); box(p, 0, 0.58, 0, 0.88, 0.1, 0.88);
  });
}
export function swivel(p: Press, x: number, z: number, yaw: number, paint = W.crimson) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.iron, M.iron);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; p.rod(0, 0.2, 0, 0.5 * sin(a), 0.07, 0.5 * cos(a), 0.05); }
    p.rod(0, 0.15, 0, 0, 0.55, 0, 0.06).rod(0, 0.6, -0.42, 0, 1.2, -0.5, 0.05);
    p.ink(paint); box(p, 0, 0.52, 0, 0.92, 0.15, 0.88);
    p.plate([[-0.42, 0.86], [0.42, 0.86], [0.44, 1.66], [0.3, 1.8], [-0.3, 1.8], [-0.44, 1.66]], -0.58, -0.44, true);
  });
}
export const stool = (p: Press, x: number, z: number, h = 0.64, paint = W.wood) => {
  p.ink(W.dark);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; p.rod(x + 0.34 * sin(a), 0, z + 0.34 * cos(a), x + 0.22 * sin(a), h, z + 0.22 * cos(a), 0.05); }
  p.ink(paint).lathe([[0.4, h - 0.1], [0.42, h - 0.04], [0.4, h + 0.03], [0.02, h + 0.05]], x, 0, z, 11, true);
};
/** A cane stool, wider at both ends. */
export const mora = (p: Press, x: number, z: number, paint = W.mustard) => {
  p.ink(paint, M.cloth, { phase: 1 }).lathe([[0.52, 0.02], [0.36, 0.32], [0.5, 0.6]], x, 0, z, 12, true);
  p.ink(W.crimson).lathe([[0.52, 0.58], [0.5, 0.68], [0.02, 0.7]], x, 0, z, 12, true);
};
export function bookcase(p: Press, x: number, z: number, w: number, rows: number, seed: number, o: { y?: number; yaw?: number; high?: number; paint?: string; deep?: number } = {}) {
  const rh = o.high ?? 0.84, d = o.deep ?? 0.62, h = rows * rh, paint = o.paint ?? W.wood;
  p.at(x, o.y ?? 0, z, o.yaw ?? 0, () => {
    p.ink(paint);
    for (const e of [-1, 1]) box(p, e * (w / 2 + 0.05), 0, d / 2, 0.11, h + 0.12, d, "b");
    for (let r = 0; r <= rows; r++) p.box(-w / 2, w / 2, r * rh, r * rh + 0.09, 0, d, "blr");
    p.box(-w / 2 - 0.16, w / 2 + 0.16, h + 0.1, h + 0.24, 0, d + 0.08, "b");
    for (let r = 0; r < rows; r++) p.ink("#ffffff", M.books, { phase: (seed * 7 + r) & 255, line: 1, hollow: 0 }).quad(-w / 2, r * rh + 0.08, d * 0.62, w / 2, r * rh + 0.08, d * 0.62, w / 2, (r + 1) * rh, d * 0.62, -w / 2, (r + 1) * rh, d * 0.62, [0, r + 0.1, w, r + 0.1, w, r + 1, 0, r + 1]);
  });
}
/** Open shelves with things of your own on them. */
export function shelf(p: Press, x: number, y: number, w: number, d = 0.5, paint = W.wood) {
  p.ink(paint).box(x - w / 2, x + w / 2, y, y + 0.08, 0, d, "b");
  p.ink(W.iron, M.iron);
  for (const e of [-1, 1]) p.rod(x + e * w * 0.38, y - 0.34, 0.02, x + e * w * 0.38, y, d * 0.8, 0.025);
}
export function sofa(p: Press, x: number, z: number, w: number, yaw: number, paint: string) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.dark); for (const e of [-1, 1]) for (const f of [-0.45, 0.45]) cyl(p, e * (w / 2 - 0.2), 0, f, 0.07, 0.2, 6);
    p.ink(paint, M.cloth); box(p, 0, 0.18, 0, w, 0.36, 1.25);
    p.box(-w / 2, w / 2, 0.5, 1.5, -0.64, -0.3, "");
    for (const e of [-1, 1]) { p.box(e * (w / 2) - 0.17, e * (w / 2) + 0.17, 0.18, 0.98, -0.6, 0.62, ""); tube(p, [e * (w / 2), 0.98, -0.6], [e * (w / 2), 0.98, 0.64], 0.2, 0.2, 9); }
    const n = max(1, round(w / 1.3));
    for (let i = 0; i < n; i++) box(p, -w / 2 + 0.17 + ((i + 0.5) * (w - 0.34)) / n, 0.52, 0.14, (w - 0.4) / n, 0.2, 0.96);
  });
}
/** The low divan of a sitting room: white sheet, two bolsters and cushions. */
export function takht(p: Press, x: number, z: number, w: number, d: number, paint: string, yaw = 0) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.wood).box(-w / 2, w / 2, 0.24, 0.5, -d / 2, d / 2, "u");
    for (const e of [-1, 1]) for (const f of [-1, 1]) p.lathe([[0.1, 0], [0.07, 0.1], [0.14, 0.24]], e * (w / 2 - 0.16), 0, f * (d / 2 - 0.16), 8, true);
    p.ink(W.dark, M.paint, { line: 1 });
    for (let i = 0; i < round(w / 0.6); i++) disc(p, -w / 2 + 0.3 + i * 0.6, 0.37, d / 2, 0.09, 0.03, 8);
    p.ink(W.white, M.cloth); box(p, 0, 0.5, 0, w - 0.06, 0.16, d - 0.04, "d");
    for (const e of [-1, 1]) {
      p.ink(paint, M.cloth, { phase: 1 }); tube(p, [e * (w / 2 - 0.85) - 0.55, 0.92, -d / 2 + 0.36], [e * (w / 2 - 0.85) + 0.55, 0.92, -d / 2 + 0.36], 0.27, 0.27, 10);
      p.ink(W.brass); for (const f of [-1, 1]) ball(p, e * (w / 2 - 0.85) + f * 0.57, 0.92, -d / 2 + 0.36, 0.09, 0.09, 6);
    }
    p.ink(W.mustard, M.cloth); p.plate([[-0.42, 0.66], [0.42, 0.66], [0.46, 1.36], [-0.46, 1.36]], -d / 2 + 0.14, -d / 2 + 0.34);
  });
}
export function rug(p: Press, x: number, z: number, hw: number, hd: number, paint: string, y = 0.03) {
  p.ink(paint, M.rug, { phase: round(hw * 4) + 16 * round(hd * 4), line: 1 }).quad(x - hw, y, z + hd, x + hw, y, z + hd, x + hw, y, z - hd, x - hw, y, z - hd, [-hw, hd, hw, hd, hw, -hd, -hw, -hd]);
  p.ink(W.cream, M.tin, { line: 0 });
  for (const e of [-1, 1]) p.slab(e < 0 ? x - hw - 0.14 : x + hw, e < 0 ? x - hw : x + hw + 0.14, z - hd, z + hd, y - 0.01);
}

/* ---- machines ---- */
/** `kind`: 0 code, 1 a chart, 2 a game, 3 sound. */
export function glass(p: Press, w: number, h: number, kind: number, paint: string, seed = 1) {
  p.ink(paint, M.screen, { phase: kind + 4 * (seed % 60), line: 0 }).quad(-w / 2, -h / 2, 0.012, w / 2, -h / 2, 0.012, w / 2, h / 2, 0.012, -w / 2, h / 2, 0.012, [0, 0, 1, 0, 1, 1, 0, 1]);
}
export function monitor(p: Press, x: number, y: number, z: number, w: number, h: number, yaw: number, kind: number, paint: string, seed = 1, stand = true) {
  p.at(x, y, z, yaw, () => {
    if (stand) { p.ink(W.iron, M.iron); box(p, 0, 0, 0.02, 0.62, 0.05, 0.36); p.rod(0, 0.04, -0.06, 0, 0.5, -0.06, 0.05); }
    p.at(0, (stand ? 0.34 : 0) + h / 2, 0, 0, () => { p.ink(W.iron).box(-w / 2 - 0.07, w / 2 + 0.07, -h / 2 - 0.07, h / 2 + 0.07, -0.1, 0, ""); glass(p, w, h, kind, paint, seed); });
  });
}
export function keys(p: Press, x: number, y: number, z: number, yaw = 0) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.iron); box(p, 0, 0, 0, 0.94, 0.06, 0.32);
    p.ink(W.cream, M.tin, { line: 0 }).slab(-0.42, 0.42, -0.12, 0.12, 0.064);
    p.ink(W.cream); ball(p, 0.68, 0.05, 0.02, 0.09, 0.05, 7);
  });
}
/** A deep old television. */
export function tv(p: Press, x: number, y: number, z: number, yaw: number, kind: number, paint: string, seed = 1) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.iron).box(-0.86, 0.86, 0, 1.36, -0.34, 0.34, "b");
    p.quad(0.86, 0, -0.34, 0.5, 0.2, -0.7, 0.5, 1.1, -0.7, 0.86, 1.36, -0.34);
    p.ink(W.wood).box(-0.9, 0.9, -0.04, 0.04, -0.36, 0.38, "").box(-0.9, 0.9, 1.34, 1.42, -0.36, 0.38, "");
    p.at(-0.12, 0.7, 0.35, 0, () => glass(p, 1.3, 1.06, kind, paint, seed));
    p.ink(W.steel); for (let i = 0; i < 3; i++) disc(p, 0.72, 1.12 - i * 0.24, 0.34, 0.07, 0.05, 8);
    p.ink(W.steel, M.iron).rod(0, 1.4, 0, -0.5, 2.2, 0, 0.015).rod(0, 1.4, 0, 0.46, 2.24, 0, 0.015);
  });
}
/** Where sound comes out: a box with two cones. */
export function speaker(p: Press, x: number, y: number, z: number, yaw: number, w = 0.9, h = 1.5, paint = W.dark) {
  p.at(x, y, z, yaw, () => {
    p.ink(paint); box(p, 0, 0, 0, w, h, w * 0.75);
    for (const [Y, R] of [[h * 0.34, w * 0.36], [h * 0.76, w * 0.2]] as const) {
      p.ink(W.steel); disc(p, 0, Y, w * 0.375, R, 0.04, 14);
      p.ink(W.iron); disc(p, 0, Y, w * 0.375 + 0.02, R * 0.84, 0.04, 14);
      p.ink(W.mustard); disc(p, 0, Y, w * 0.375 + 0.04, R * 0.3, 0.05, 10);
    }
  });
}
export function laptop(p: Press, x: number, y: number, z: number, yaw: number, kind = 0, paint = W.mint, seed = 1) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.steel); box(p, 0, 0, 0, 0.92, 0.05, 0.62);
    p.quad(-0.46, 0.04, -0.3, -0.46, 0.66, -0.48, 0.46, 0.66, -0.48, 0.46, 0.04, -0.3);
    p.ink(W.iron).quad(-0.46, 0.04, -0.28, 0.46, 0.04, -0.28, 0.46, 0.66, -0.46, -0.46, 0.66, -0.46);
    p.ink(paint, M.screen, { phase: kind + 4 * (seed % 60), line: 0 }).quad(-0.4, 0.09, -0.275, 0.4, 0.09, -0.275, 0.4, 0.61, -0.43, -0.4, 0.61, -0.43, [0, 0, 1, 0, 1, 1, 0, 1]);
  });
}

/* ---- small things ---- */
export const cup = (p: Press, x: number, y: number, z: number, paint = W.cream) => p.ink(paint).lathe([[0.05, 0], [0.09, 0.03], [0.11, 0.19], [0.09, 0.17], [0.02, 0.15]], x, y, z, 8, true);
export function teapot(p: Press, x: number, y: number, z: number, yaw = 0, paint = W.teal, k = 1) {
  p.at(x, y, z, yaw, () => {
    p.ink(paint).lathe([[0.16 * k, 0], [0.3 * k, 0.12 * k], [0.3 * k, 0.26 * k], [0.14 * k, 0.42 * k], [0.13 * k, 0.46 * k], [0.04 * k, 0.5 * k], [0.05 * k, 0.56 * k], [0.01, 0.58 * k]], 0, 0, 0, 10, true);
    tube(p, [0.24 * k, 0.16 * k, 0], [0.54 * k, 0.44 * k, 0], 0.07 * k, 0.035 * k, 6);
    p.rod(-0.24 * k, 0.34 * k, 0, -0.46 * k, 0.3 * k, 0, 0.03 * k).rod(-0.46 * k, 0.3 * k, 0, -0.42 * k, 0.12 * k, 0, 0.03 * k).rod(-0.42 * k, 0.12 * k, 0, -0.27 * k, 0.1 * k, 0, 0.03 * k);
  });
}
export const jar = (p: Press, x: number, y: number, z: number, fill: string, k = 1) => { p.ink(fill, M.goods, { line: 1 }).lathe([[0.17 * k, 0], [0.19 * k, 0.04 * k], [0.19 * k, 0.34 * k], [0.12 * k, 0.42 * k]], x, y, z, 9, true); p.ink(W.brass).lathe([[0.13 * k, 0.41 * k], [0.13 * k, 0.5 * k], [0.02, 0.52 * k]], x, y, z, 9, false); };
export const bottle = (p: Press, x: number, y: number, z: number, paint: string, k = 1) => p.ink(paint).lathe([[0.08 * k, 0], [0.09 * k, 0.04 * k], [0.09 * k, 0.3 * k], [0.035 * k, 0.42 * k], [0.035 * k, 0.54 * k], [0.01, 0.55 * k]], x, y, z, 7, true);
export const vase = (p: Press, x: number, y: number, z: number, paint: string, k = 1) => p.ink(paint).lathe([[0.12 * k, 0], [0.15 * k, 0.05 * k], [0.27 * k, 0.32 * k], [0.24 * k, 0.5 * k], [0.09 * k, 0.68 * k], [0.13 * k, 0.8 * k], [0.02, 0.76 * k]], x, y, z, 10, true);
export const bucket = (p: Press, x: number, y: number, z: number, paint: string, k = 1, fill?: string) => { p.ink(paint, M.iron).lathe([[0.2 * k, 0], [0.28 * k, 0.46 * k]], x, y, z, 10, true); p.ink(fill ?? W.iron).lathe([[0.27 * k, 0.4 * k], [0.02, 0.41 * k]], x, y, z, 10, false); };
export const sack = (p: Press, x: number, z: number, fill: string, k = 1) => { p.ink(s("#c7a06a"), M.cloth).lathe([[0.36 * k, 0], [0.5 * k, 0.14 * k], [0.48 * k, 0.6 * k], [0.4 * k, 0.8 * k], [0.5 * k, 0.86 * k], [0.46 * k, 0.94 * k], [0.36 * k, 0.86 * k]], x, 0, z, 11, true); p.ink(fill, M.goods).lathe([[0.4 * k, 0.8 * k], [0.24 * k, 0.94 * k], [0.02, 1.02 * k]], x, 0, z, 11, true); };
export const carton = (p: Press, x: number, y: number, z: number, k: number, yaw = 0, paint = s("#b98a58")) => p.at(x, y, z, yaw, () => { p.ink(paint); box(p, 0, 0, 0, k * 1.3, k, k); p.ink(W.cream, M.paint, { line: 0 }).box(-k * 0.655, k * 0.655, k * 0.98, k * 1.005, -k * 0.09, k * 0.09, "").box(-k * 0.09, k * 0.09, k * 0.5, k, k * 0.5, k * 0.505, "b"); });
export function pile(p: Press, x: number, y: number, z: number, n: number, seed: number) {
  const r = rnd(seed);
  for (let i = 0, h = y; i < n; i++) { const t = 0.08 + r() * 0.08; p.at(x + (r() - 0.5) * 0.1, h, z, r() * 0.9 - 0.45, () => { p.ink(MIXED[floor(r() * 8)]!); box(p, 0, 0, 0, 0.62 + r() * 0.16, t, 0.44 + r() * 0.08); p.ink(W.paper, M.tin, { line: 0 }).face(-0.28, 0.3, 0.015, t - 0.015, 0.265); }); h += t; }
}
export const picture = (p: Press, x: number, y: number, z: number, w: number, h: number, seed: number, frame = W.dark, paper = W.paper) => {
  p.ink(frame).box(x - w / 2 - 0.07, x + w / 2 + 0.07, y - h / 2 - 0.07, y + h / 2 + 0.07, z, z + 0.06, "b");
  p.ink(paper, M.paper, { phase: seed & 255, line: 1 }).quad(x - w / 2, y - h / 2, z + 0.066, x + w / 2, y - h / 2, z + 0.066, x + w / 2, y + h / 2, z + 0.066, x - w / 2, y + h / 2, z + 0.066, [0, 0, 1, 0, 1, 1, 0, 1]);
};
/** Loose sheets pinned to the wall. */
export function pinned(p: Press, x: number, y: number, z: number, cols: number, rows: number, w: number, h: number, seed: number, papers = [W.paper, W.mustard, W.sky, W.rose, W.cream]) {
  const r = rnd(seed + 3);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (r() < 0.08) continue;
    const X = x + (i - (cols - 1) / 2) * w * 1.16 + (r() - 0.5) * 0.08, Y = y + (j - (rows - 1) / 2) * h * 1.18 + (r() - 0.5) * 0.08, a = (r() - 0.5) * 0.12, k = floor(r() * 200), S = sin(a), Q = cos(a);
    const at = (u: number, v: number): V3 => [X + (u * Q - v * S) * w, Y + (u * S + v * Q) * h, z + 0.01 + ((i + j) & 1) * 0.008];
    p.ink(papers[floor(r() * papers.length)]!, M.paper, { phase: k, line: 1 }).quad(...at(-0.5, -0.5), ...at(0.5, -0.5), ...at(0.5, 0.5), ...at(-0.5, 0.5), [0, 0, 1, 0, 1, 1, 0, 1]);
  }
}
/** A sheet of the street's own posters and shop boards. Cells are listed in signs.ts. */
export const poster = (c: Room, x: number, y: number, z: number, w: number, h: number, cell: number) => { const [X, Y, Z] = c.p.spot(x, y, z + 0.03); c.out.signs.push({ x: X, y: Y, z: Z, yaw: c.p.yaw, w, h, cell }); };

/** One leaf that rises, bends over and hangs. It runs out along its own yaw. */
export function frond(p: Press, x: number, y: number, z: number, yaw: number, len: number, wide: number, rise: number, droop: number, n = 5) {
  p.at(x, y, z, yaw, () => {
    const at = (t: number) => [rise * t - droop * t * t, len * t * (1 - 0.16 * t)] as const, half = (t: number) => wide * sin(PI * min(1, 0.1 + t * 0.9)) ** 0.75;
    for (let i = 0; i < n; i++) {
      const [ay, az] = at(i / n), [by, bz] = at((i + 1) / n), u = half(i / n), v = half((i + 1) / n), k = 0.22;
      // Each half leans a little, so the leaf has a fold down its middle.
      p.quad(u, ay + u * k, az, 0, ay, az, 0, by, bz, v, by + v * k, bz).quad(0, ay, az, -u, ay + u * k, az, -v, by + v * k, bz, 0, by, bz);
      p.quad(0, ay, az, u, ay + u * k, az, v, by + v * k, bz, 0, by, bz).quad(-u, ay + u * k, az, 0, ay, az, 0, by, bz, -v, by + v * k, bz);
    }
  });
}
export function plant(p: Press, x: number, y: number, z: number, h: number, kind: "broad" | "palm" | "fern" | "bloom", pot = W.clay, seed = 1) {
  const r = rnd(seed + 71), k = min(1.3, 0.55 + h * 0.2);
  if (kind !== "fern") p.ink(pot).lathe([[0.24 * k, 0], [0.34 * k, 0.5 * k], [0.4 * k, 0.52 * k], [0.4 * k, 0.62 * k], [0.32 * k, 0.6 * k], [0.02, 0.56 * k]], x, y, z, 10, true);
  const top = y + (kind === "fern" ? 0 : 0.56 * k), n = kind === "broad" ? 8 : kind === "palm" ? 10 : 11;
  if (kind === "palm") p.ink(W.dark, M.ring).lathe([[0.12, 0], [0.09, h * 0.36], [0.05, h * 0.42]], x, top, z, 7, true);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r() * 0.5, dark = i % 3 === 0;
    p.ink(dark ? W.leafDark : W.leaf, M.paint, { line: 1 });
    if (kind === "broad") frond(p, x, top, z, a, h * (0.42 + 0.16 * r()), 0.2 + 0.04 * h, h * (1.25 - i * 0.07), h * (0.5 + 0.1 * i * 0.4), 5);
    else if (kind === "palm") frond(p, x, top + h * 0.4, z, a, h * (0.5 + 0.1 * r()), 0.13, h * 0.62, h * (0.42 + 0.05 * i), 5);
    else if (kind === "fern") frond(p, x, top, z, a, h * 0.62, 0.11, h * 0.3, h * (0.9 + 0.3 * r()), 4);
    else frond(p, x, top, z, a, h * 0.4, 0.12, h * (0.8 - i * 0.04), h * 0.42, 4);
  }
  if (kind === "bloom") for (let i = 0; i < 9; i++) { const a = i * 2.1, q = 0.16 + 0.3 * r(); p.ink([W.rose, W.mustard, W.cream, W.red][seed % 4]!, M.paint, { line: 1 }); ball(p, x + q * sin(a) * h * 0.7, top + h * (0.42 + 0.3 * r()), z + q * cos(a) * h * 0.7, 0.1, 0.08, 6); }
}
export function cat(p: Press, x: number, y: number, z: number, yaw: number, paint: string, down = false) {
  p.at(x, y, z, yaw, () => {
    p.ink(paint);
    if (down) ball(p, 0, 0.17, 0, 0.34, 0.18, 10);
    else p.lathe([[0.17, 0], [0.23, 0.12], [0.19, 0.36], [0.1, 0.54], [0.02, 0.58]], 0, 0, 0, 10, true);
    const hy = down ? 0.3 : 0.66, hz = down ? 0.3 : 0.06;
    ball(p, 0, hy, hz, 0.155, 0.135, 9);
    for (const e of [-1, 1]) p.plate([[e * 0.09 - 0.05, hy + 0.09], [e * 0.09 + 0.05, hy + 0.09], [e * 0.1, hy + 0.23]], hz - 0.02, hz + 0.03, true);
    const t: V3[] = down ? [[0.26, 0.08, -0.12], [0.42, 0.06, 0.1], [0.3, 0.06, 0.34]] : [[0.1, 0.05, -0.16], [0.34, 0.05, -0.2], [0.44, 0.2, -0.12], [0.4, 0.34, -0.1]];
    cable(p, t, 0.045);
  });
}
/** Steam, drawn the way a comic draws it: one pale curl. */
export function steam(p: Press, x: number, y: number, z: number, h = 1, k = 1) {
  const n = 9, line = (o: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = 0.075 * k * sin(PI * min(1, t + 0.08)); return [x + 0.16 * k * sin(t * 6.4) * (0.4 + t) + o * w, y + t * h]; });
  const a = line(-1), b = line(1);
  p.ink(W.white, M.paint, { line: 1 });
  for (let i = 0; i < n; i++) p.quad(a[i]![0], a[i]![1], z, b[i]![0], b[i]![1], z, b[i + 1]![0], b[i + 1]![1], z, a[i + 1]![0], a[i + 1]![1], z);
}
/** Cloth hung in folds from a rail. */
export function curtain(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, paint: string) {
  const n = max(4, round((x1 - x0) / 0.13)) & ~1;
  p.ink(paint, M.cloth);
  for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, u = i % 2 ? 0.12 : 0, v = i % 2 ? 0 : 0.12; p.quad(a, y0, z + u, b, y0, z + v, b, y1, z + v, a, y1, z + u, [i, 0, i + 1, 0, i + 1, 8, i, 8]); }
}
export function door(p: Press, x: number, paint: string, trim = W.cream) {
  p.ink(trim).box(x - 0.92, x - 0.76, 0, 3.3, 0, 0.14, "b").box(x + 0.76, x + 0.92, 0, 3.3, 0, 0.14, "b").box(x - 0.92, x + 0.92, 3.16, 3.34, 0, 0.16, "b");
  p.ink(paint).box(x - 0.76, x + 0.76, 0, 3.16, 0, 0.05, "b");
  for (const e of [-1, 1]) for (const [a, b] of [[0.22, 1.2], [1.36, 2.96]] as const) p.box(x + e * 0.38 - 0.28, x + e * 0.38 + 0.28, a, b, 0.05, 0.1, "b");
  p.ink(W.brass, M.iron); ball(p, x + 0.08, 1.32, 0.14, 0.07, 0.07, 7);
}
