import { seen } from "../palette";
import { mural } from "./murals";
import {
  DEEP, HIGH, MIXED, W, backWall, ball, bankLamp, bookcase, bottle, box, bucket, bulbs, cable, carton, cat, chair, curtain, cup, cut, cyl, desk, deskLamp, disc, door, fan, glass, hang, hoop, jar, keys,
  laptop, monitor, mora, picture, pile, pinned, plant, poster, roomShell, rug, sack, shelf, sofa, someone, speaker, steam, stool, swivel, table, takht, teapot, tube, tv, vase, type Room, type V3,
} from "./fittings";
import { rnd } from "./facade";
import { M, Press } from "./press";

/**
 * One room for every kind of project. Each has its own light, one shape you would
 * know from across the street, and somebody busy in it.
 */
const s = seen, { sin, cos, PI, floor, round, min } = Math;
type RGB = [number, number, number];
/** The first lamp, how far it reaches and its colour; the colour of the shade; a second lamp. */
export type Glow = { at: V3; reach: number; hue: RGB; shade: RGB; at2: V3; reach2: number; hue2: RGB };
export type RoomKind = "game" | "robot" | "data" | "web" | "phone" | "server" | "study" | "studio" | "shop" | "tea" | "garden" | "art" | "living" | "spare";

export const GLOWS: Record<RoomKind, Glow> = {
  living: { at: [-1.2, 3.1, 3.1], reach: 9.6, hue: [1.24, 0.84, 0.42], shade: [0.17, 0.095, 0.15], at2: [6.1, 2.7, 2.9], reach2: 5.6, hue2: [1.1, 0.6, 0.26] },
  game: { at: [1.6, 2.7, 3.5], reach: 5.4, hue: [1.22, 0.82, 0.42], shade: [0.08, 0.06, 0.2], at2: [-2.3, 3.1, 1.2], reach2: 6.6, hue2: [1.15, 0.2, 0.72] },
  robot: { at: [-0.4, 3.5, 3.1], reach: 7.2, hue: [1.16, 0.88, 0.54], shade: [0.1, 0.095, 0.16], at2: [1.75, 1.75, 2.6], reach2: 3.4, hue2: [0.42, 0.85, 1.5] },
  data: { at: [2.4, 2.5, 3.1], reach: 5.6, hue: [1.24, 0.8, 0.38], shade: [0.05, 0.08, 0.2], at2: [-1.7, 3.4, 1.5], reach2: 6, hue2: [0.34, 0.58, 1.02] },
  web: { at: [0.3, 3.4, 3.0], reach: 8, hue: [1.12, 0.96, 0.7], shade: [0.21, 0.13, 0.12], at2: [2.0, 2.4, 2.7], reach2: 3.4, hue2: [1.0, 0.66, 0.34] },
  phone: { at: [-0.6, 3.6, 3.1], reach: 7, hue: [0.86, 1.0, 0.98], shade: [0.15, 0.055, 0.13], at2: [2.5, 3.0, 0.9], reach2: 5, hue2: [1.25, 0.24, 0.42] },
  server: { at: [-1.7, 2.2, 2.0], reach: 6.2, hue: [0.2, 0.92, 0.74], shade: [0.03, 0.1, 0.13], at2: [2.5, 2.4, 3.6], reach2: 4.4, hue2: [1.26, 0.7, 0.28] },
  study: { at: [1.9, 2.6, 2.7], reach: 5.8, hue: [1.24, 0.82, 0.42], shade: [0.15, 0.06, 0.075], at2: [-2.7, 1.9, 3.1], reach2: 3.8, hue2: [0.55, 1.0, 0.5] },
  studio: { at: [-1.5, 3.0, 3.1], reach: 6, hue: [1.24, 0.6, 0.25], shade: [0.115, 0.05, 0.15], at2: [2.5, 3.5, 0.9], reach2: 4.8, hue2: [1.25, 0.16, 0.16] },
  shop: { at: [-0.4, 3.1, 3.2], reach: 7.2, hue: [1.24, 0.92, 0.5], shade: [0.05, 0.13, 0.16], at2: [3.1, 1.9, 2.3], reach2: 3.6, hue2: [0.62, 1.0, 1.15] },
  tea: { at: [-1.75, 1.7, 3.2], reach: 5.6, hue: [1.35, 0.62, 0.2], shade: [0.17, 0.075, 0.09], at2: [1.8, 2.9, 3.0], reach2: 5.2, hue2: [1.12, 0.78, 0.38] },
  garden: { at: [-0.4, 3.5, 3.3], reach: 7, hue: [1.12, 0.96, 0.5], shade: [0.045, 0.13, 0.115], at2: [0.8, 3.7, 0.8], reach2: 5, hue2: [0.34, 0.62, 0.8] },
  art: { at: [0.4, 3.9, 3.6], reach: 8, hue: [1.1, 1.0, 0.84], shade: [0.16, 0.13, 0.21], at2: [-3.2, 3.0, 1.4], reach2: 4, hue2: [0.9, 0.5, 0.24] },
  spare: { at: [0.3, 3.0, 3.0], reach: 5.2, hue: [1.1, 0.8, 0.46], shade: [0.1, 0.085, 0.14], at2: [0, 0, 0], reach2: 1, hue2: [0, 0, 0] },
};

/* ---- one thing each room is known by ---- */
function arcade(p: Press, x: number, z: number, yaw: number, paint: string, kind: number, light: string, seed: number) {
  p.at(x, 0, z, yaw, () => {
    const body: [number, number][] = [[0, 0], [1.1, 0], [1.1, 0.95], [1.4, 1.1], [1.4, 1.24], [0.98, 1.4], [0.72, 2.34], [1.0, 2.5], [1.0, 2.98], [0, 2.98]];
    p.at(0, 0, 0, -PI / 2, () => {
      cut(p.ink(W.iron), body, -0.56, 0.56);
      const skin = body.map(([a, b]): [number, number] => [a + (a > 0.5 ? 0.1 : 0), b + (b > 2.6 ? 0.08 : 0)]);
      cut(p.ink(paint), skin, 0.56, 0.68);
      cut(p, skin, -0.68, -0.56);
    });
    p.ink(light, M.screen, { phase: kind + 4 * seed, line: 0 }).quad(-0.5, 1.46, 0.99, 0.5, 1.46, 0.99, 0.5, 2.3, 0.76, -0.5, 2.3, 0.76, [0, 0, 1, 0, 1, 1, 0, 1]);
    p.ink(light, M.lamp, { phase: 8, line: 1 }).box(-0.54, 0.54, 2.54, 2.94, 0.99, 1.03, "b");
    p.ink(paint).face(-0.34, 0.34, 2.66, 2.82, 1.04);
    // Stick and buttons on the ledge.
    p.ink(W.iron, M.iron).rod(-0.28, 1.34, 1.16, -0.28, 1.56, 1.2, 0.03);
    p.ink(W.red); ball(p, -0.28, 1.6, 1.21, 0.08, 0.08, 7);
    [W.mustard, W.cream, W.red].forEach((c, i) => { p.ink(c); cyl(p, 0.06 + i * 0.17, 1.29, 1.2 - (i % 2) * 0.08, 0.055, 0.05, 7); });
    p.ink(W.cream).box(-0.2, 0.2, 0.36, 0.78, 1.1, 1.13, "b").ink(W.brass).box(-0.12, -0.04, 0.5, 0.66, 1.13, 1.15, "b").box(0.05, 0.13, 0.5, 0.66, 1.13, 1.15, "b");
  });
}
/** The big orange arm. Points are its joints, from the foot up. */
function arm(p: Press, x: number, z: number, line: V3[], paint = W.orange) {
  p.ink(W.iron); cyl(p, x, 0, z, 0.66, 0.16, 14);
  // Black and yellow warning band.
  for (let i = 0; i < 14; i++) p.ink(i % 2 ? W.mustard : W.iron, M.paint, { line: 1 }).lathe([[0.6, 0.16], [0.56, 0.4]], x, 0, z, 1, false, (i / 14) * 2 * PI, (2 * PI) / 14);
  p.ink(paint).lathe([[0.46, 0.4], [0.42, 0.86], [0.3, 0.98], [0.02, 1]], x, 0, z, 12, true);
  const at = line.map(([a, b, c]): V3 => [x + a, b, z + c]);
  for (let i = 1; i < at.length; i++) {
    const a = at[i - 1]!, b = at[i]!, r = 0.25 - i * 0.035;
    tube(p.ink(paint), a, b, r, r * 0.84, 8);
    p.ink(W.iron); tube(p, [b[0], b[1], b[2] - r * 1.25], [b[0], b[1], b[2] + r * 1.25], r * 1.08, r * 1.08, 12);
    p.ink(W.steel); tube(p, [b[0], b[1], b[2] + r * 1.25], [b[0], b[1], b[2] + r * 1.36], r * 0.6, r * 0.6, 10);
    p.ink(W.iron, M.iron); cable(p, [[a[0], a[1] + r * 1.5, a[2] + 0.1], [(a[0] + b[0]) / 2 - 0.1, (a[1] + b[1]) / 2 + r * 2.1, a[2] + 0.1], [b[0], b[1] + r * 1.5, b[2] + 0.1]], 0.035);
  }
  const e = at[at.length - 1]!;
  p.ink(W.steel, M.iron).rod(e[0], e[1] - 0.1, e[2], e[0], e[1] - 0.5, e[2], 0.09);
  for (const k of [-1, 1]) p.rod(e[0], e[1] - 0.5, e[2], e[0] + k * 0.17, e[1] - 0.66, e[2], 0.05).rod(e[0] + k * 0.17, e[1] - 0.66, e[2], e[0] + k * 0.08, e[1] - 0.92, e[2], 0.045);
}
/** Half a person made of parts, sitting on the bench. */
export function droid(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.cream).plate([[-0.4, 0.3], [0.4, 0.3], [0.52, 1.02], [0.36, 1.2], [-0.36, 1.2], [-0.52, 1.02]], -0.26, 0.2, true);
    p.ink(W.iron).box(-0.26, 0.26, 0.46, 0.98, 0.2, 0.215, "b"); cyl(p, 0, 0.02, -0.03, 0.26, 0.28, 9);
    p.ink(W.red, M.iron).rod(-0.16, 0.9, 0.24, 0.1, 0.56, 0.27, 0.025).ink(W.mustard, M.iron).rod(0.12, 0.92, 0.24, -0.1, 0.52, 0.27, 0.025).ink(W.mint, M.lamp, { phase: 8 }).box(0.06, 0.18, 0.66, 0.72, 0.22, 0.25, "b");
    p.ink(W.steel, M.iron).rod(0, 1.2, 0, 0, 1.38, 0, 0.09);
    p.ink(W.cream).plate([[-0.32, 1.36], [0.32, 1.36], [0.37, 1.58], [0.28, 1.84], [-0.28, 1.84], [-0.37, 1.58]], -0.26, 0.22, true);
    p.ink(W.iron).box(-0.29, 0.29, 1.5, 1.7, 0.22, 0.24, "b");
    p.ink(W.ice, M.lamp, { phase: 8 }); for (const e of [-1, 1]) disc(p, e * 0.14, 1.6, 0.24, 0.065, 0.02, 9);
    p.ink(W.steel, M.iron).rod(0.2, 1.84, -0.04, 0.26, 2.12, -0.04, 0.02).ink(W.red, M.lamp, { phase: 8 }); ball(p, 0.26, 2.15, -0.04, 0.05, 0.05, 6);
    // One arm on, one still on the bench.
    p.ink(W.steel); ball(p, -0.58, 1.02, 0, 0.16, 0.16, 8); tube(p, [-0.6, 0.96, 0], [-0.78, 0.5, 0.12], 0.09, 0.08); ball(p, -0.78, 0.48, 0.12, 0.1, 0.1, 7); tube(p, [-0.78, 0.46, 0.12], [-0.6, 0.08, 0.36], 0.08, 0.06);
    for (const e of [-1, 1]) { p.ink(W.cream); tube(p, [e * 0.2, 0.12, 0.08], [e * 0.24, 0.12, 0.66], 0.13, 0.11, 8); p.ink(W.steel); ball(p, e * 0.24, 0.12, 0.68, 0.13, 0.13, 8); if (e < 0) { p.ink(W.cream); tube(p, [e * 0.24, 0.02, 0.7], [e * 0.24, -0.6, 0.74], 0.11, 0.08, 8); } }
  });
}
function drone(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.iron); ball(p, 0, 0.16, 0, 0.3, 0.13, 10);
    p.ink(W.mint, M.lamp, { phase: 8 }); box(p, 0, 0.14, 0.28, 0.12, 0.05, 0.05);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      p.ink(W.orange, M.iron).rod(0, 0.17, 0, a * 0.62, 0.22, b * 0.54, 0.045);
      p.ink(W.iron); cyl(p, a * 0.62, 0.18, b * 0.54, 0.07, 0.12, 7);
      p.ink(W.steel, M.paint, { line: 1 }); p.at(a * 0.62, 0.31, b * 0.54, a * b * 0.7, () => { p.box(-0.42, 0.42, 0, 0.015, -0.035, 0.035, ""); });
    }
  });
}
function telescope(p: Press, x: number, z: number, eye: V3, far: V3) {
  p.ink(W.wood);
  for (let i = 0; i < 3; i++) { const a = 0.5 + (i * 2 * PI) / 3; p.rod(x, 1.62, z, x + 0.86 * sin(a), 0, z + 0.86 * cos(a), 0.06); }
  p.ink(W.brass, M.iron); ball(p, x, 1.68, z, 0.16, 0.16, 8);
  const at = (t: number): V3 => [eye[0] + (far[0] - eye[0]) * t, eye[1] + (far[1] - eye[1]) * t, eye[2] + (far[2] - eye[2]) * t];
  p.ink(W.brass); tube(p, at(0), at(0.12), 0.07, 0.09, 9); tube(p, at(0.12), at(0.42), 0.15, 0.17, 11);
  p.ink(W.cream); tube(p, at(0.42), at(0.95), 0.23, 0.25, 12);
  p.ink(W.brass); tube(p, at(0.38), at(0.44), 0.27, 0.27, 12); tube(p, at(0.93), at(1), 0.3, 0.3, 12);
  p.ink(W.navy); tube(p, at(1), at(1.005), 0.25, 0.25, 12);
  const f = at(0.3), g = at(0.6);
  p.ink(W.brass); tube(p, [f[0], f[1] + 0.26, f[2]], [g[0], g[1] + 0.32, g[2]], 0.055, 0.055, 7);
}
function orrery(p: Press, x: number, y: number, z: number, k = 1) {
  p.ink(W.brass, M.iron).lathe([[0.42 * k, 0], [0.38 * k, 0.08], [0.1 * k, 0.16], [0.06 * k, 0.5 * k], [0.09 * k, 0.56 * k], [0.04 * k, 1.0 * k]], x, y, z, 10, true);
  const Y = y + 1.08 * k;
  p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, x, Y, z, 0.2 * k, 0.2 * k, 12);
  p.ink(W.brass, M.iron);
  hoop(p, x, Y, z, 0.98 * k, 0.5, 0.3, 0.022); hoop(p, x, Y, z, 0.74 * k, -0.35, -0.4, 0.02);
  ([[0.42, 0.4, W.rose, 0.08], [0.62, 2.3, W.teal, 0.12], [0.86, 4.2, W.mustard, 0.15], [1.14, 5.6, W.sky, 0.11]] as const).forEach(([r, a, c, q]) => {
    const X = x + r * k * cos(a), Z = z + r * k * sin(a);
    p.ink(W.brass, M.iron).rod(x, Y - 0.3 * k, z, X, Y - 0.3 * k, Z, 0.018).rod(X, Y - 0.3 * k, Z, X, Y - 0.02, Z, 0.018);
    p.ink(c); ball(p, X, Y + 0.04, Z, q * k, q * k, 9);
  });
}
export function rackUnit(p: Press, x: number, z: number, seed: number, h = 3.3, paint = s("#31474c")) {
  p.ink(W.iron); box(p, x, 0, z, 1.08, h, 1.06);
  p.ink(paint, M.rack, { phase: seed & 255, line: 1 }).quad(x - 0.48, 0.16, z + 0.535, x + 0.48, 0.16, z + 0.535, x + 0.48, h - 0.1, z + 0.535, x - 0.48, h - 0.1, z + 0.535, [0, 0, 1, 0, 1, 14, 0, 14]);
  p.ink(W.steel, M.iron, { line: 1 }).box(x - 0.52, x - 0.46, 0.1, h - 0.06, z + 0.53, z + 0.57, "b").box(x + 0.46, x + 0.52, 0.1, h - 0.06, z + 0.53, z + 0.57, "b");
}
export function ladder(p: Press, a: V3, b: V3, wide = 0.5, paint = W.pale, yaw = 0) {
  const n = round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.42), X = (cos(yaw) * wide) / 2, Z = (-sin(yaw) * wide) / 2;
  p.ink(paint, M.iron);
  for (const e of [-1, 1]) p.rod(a[0] + e * X, a[1], a[2] + e * Z, b[0] + e * X, b[1], b[2] + e * Z, 0.05);
  for (let i = 1; i < n; i++) { const t = i / n, q = (k: 0 | 1 | 2) => a[k] + (b[k] - a[k]) * t; p.rod(q(0) - X, q(1), q(2) - Z, q(0) + X, q(1), q(2) + Z, 0.034); }
}
export function wingChair(p: Press, x: number, z: number, yaw: number, paint: string) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.dark); for (const e of [-1, 1]) for (const f of [-0.5, 0.46]) p.lathe([[0.04, 0], [0.08, 0.2]], e * 0.56, 0, f, 7, true);
    p.ink(paint, M.cloth); box(p, 0, 0.18, 0, 1.34, 0.32, 1.2);
    p.plate([[-0.62, 0.48], [0.62, 0.48], [0.72, 1.9], [0.44, 2.3], [0, 2.4], [-0.44, 2.3], [-0.72, 1.9]], -0.66, -0.4, true);
    for (const e of [-1, 1]) {
      p.at(e * 0.66, 0, 0, -PI / 2, () => cut(p, [[-0.62, 0.2], [0.56, 0.2], [0.6, 1.04], [0.1, 1.12], [-0.12, 1.96], [-0.5, 2.1], [-0.62, 1.9]], -0.12, 0.12));
      tube(p, [e * 0.66, 1.08, -0.2], [e * 0.66, 1.06, 0.62], 0.16, 0.16, 8);
    }
    p.ink(paint, M.cloth); box(p, 0, 0.5, 0.06, 1.08, 0.18, 1.04);
  });
}
function harmonium(p: Press, x: number, y: number, z: number, yaw: number) {
  p.at(x, y, z, yaw, () => {
    p.ink(W.wood); box(p, 0, 0, 0, 1.1, 0.42, 0.56);
    p.ink(W.dark, M.paint, { line: 1 }).box(-0.48, 0.48, 0.42, 0.5, -0.24, 0.04, "");
    p.ink(W.cream).box(-0.5, 0.5, 0.42, 0.46, 0.06, 0.25, "");
    p.ink(W.iron, M.paint, { line: 0 }); for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) box(p, -0.44 + i * 0.073, 0.46, 0.11, 0.035, 0.035, 0.1);
    p.ink(W.crimson, M.cloth, { phase: 1 }); p.at(0, 0, -0.28, 0, () => p.quad(0.5, 0.05, 0, -0.5, 0.05, 0, -0.5, 0.86, -0.3, 0.5, 0.86, -0.3).quad(-0.5, 0.05, 0, 0.5, 0.05, 0, 0.5, 0.86, -0.28, -0.5, 0.86, -0.28));
    p.ink(W.brass); for (const e of [-1, 0, 1]) disc(p, e * 0.36, 0.2, 0.28, 0.06, 0.03, 8);
  });
}
function tabla(p: Press, x: number, y: number, z: number, k: number, paint: string) {
  p.ink(paint).lathe([[0.2 * k, 0], [0.33 * k, 0.16 * k], [0.34 * k, 0.34 * k], [0.26 * k, 0.52 * k]], x, y, z, 11, true);
  p.ink(W.cream).lathe([[0.28 * k, 0.5 * k], [0.27 * k, 0.56 * k], [0.02, 0.57 * k]], x, y, z, 11, false);
  p.ink(W.iron, M.paint, { line: 0 }).lathe([[0.12 * k, 0.585 * k], [0.01, 0.59 * k]], x, y, z, 9, false);
}
function sitar(p: Press, x: number, y: number, z: number, lean: number) {
  const top: V3 = [x + lean, y + 2.5, z - 0.34];
  p.ink(s("#b5642c")); ball(p, x, y + 0.36, z, 0.38, 0.36, 11);
  tube(p, [x, y + 0.6, z], top, 0.1, 0.065, 6);
  p.ink(W.cream).at(x, y, z, 0, () => disc(p, 0, 0.42, 0.29, 0.24, 0.06, 12));
  p.ink(W.dark); ball(p, x + lean * 0.86, y + 2.16, z - 0.48, 0.18, 0.18, 8);
  p.ink(W.brass, M.iron, { line: 1 }).rod(x + 0.03, y + 0.36, z + 0.36, top[0] + 0.02, top[1], top[2] + 0.1, 0.014);
  for (let i = 0; i < 5; i++) { const t = 0.74 + i * 0.06; p.rod(x + lean * t - 0.16, y + 2.5 * t + 0.1, z - 0.3 * t, x + lean * t + 0.16, y + 2.5 * t + 0.1, z - 0.3 * t, 0.025); }
}
export function mic(p: Press, x: number, z: number, h: number, to: V3) {
  p.ink(W.iron, M.iron); cyl(p, x, 0, z, 0.32, 0.06, 10); p.rod(x, 0, z, x, h, z, 0.03).rod(x, h, z, ...to, 0.024);
  p.ink(W.steel); ball(p, to[0], to[1], to[2], 0.13, 0.17, 9);
  p.ink(W.red, M.lamp, { phase: 8 }); ball(p, to[0], to[1] + 0.2, to[2], 0.035, 0.035, 5);
}
function fridge(p: Press, x: number, z: number, yaw: number, seed: number) {
  p.at(x, 0, z, yaw, () => {
    const r = rnd(seed);
    p.ink(W.red).box(-0.62, 0.62, 0, 3.0, -0.5, 0.42, "f").box(-0.62, 0.62, 0, 0.36, 0.42, 0.5, "b").box(-0.62, 0.62, 2.62, 3.06, 0.42, 0.52, "b").box(-0.62, -0.54, 0.36, 2.62, 0.42, 0.5, "b").box(0.54, 0.62, 0.36, 2.62, 0.42, 0.5, "b");
    p.ink(W.ice, M.lamp, { phase: 8, line: 1 }).face(-0.54, 0.54, 0.36, 2.62, -0.2);
    p.ink(W.cream).face(-0.46, 0.46, 2.72, 2.96, 0.53);
    for (let i = 0; i < 4; i++) {
      p.ink(W.steel).box(-0.54, 0.54, 0.36 + i * 0.57, 0.4 + i * 0.57, -0.2, 0.36, "b");
      for (let j = 0; j < 5; j++) if (r() < 0.9) bottle(p, -0.42 + j * 0.21, 0.4 + i * 0.57, 0.14, [W.orange, W.red, W.olive, W.dark, W.mustard, W.teal][(i * 2 + (j >> 1) + seed) % 6]!, 0.86);
    }
  });
}
function scales(p: Press, x: number, y: number, z: number) {
  p.ink(W.brass, M.iron); cyl(p, x, y, z, 0.24, 0.06, 10); p.rod(x, y, z, x, y + 1.06, z, 0.035).rod(x - 0.62, y + 1.08, z, x + 0.62, y + 0.96, z, 0.03);
  for (const [e, h] of [[-1, 0.42], [1, 0.3]] as const) {
    const X = x + e * 0.62, T_ = y + (e < 0 ? 1.08 : 0.96);
    for (const [a, b] of [[-0.2, 0], [0.2, 0], [0, 0.2]] as const) p.rod(X, T_, z, X + a, y + h, z + b, 0.012);
    p.lathe([[0.02, h - 0.08], [0.2, h - 0.05], [0.27, h + 0.03]], X, y, z, 11, true);
  }
  p.ink(W.orange, M.goods).lathe([[0.2, 0.41], [0.02, 0.54]], x - 0.62, y, z, 9, true);
}
/** A cooking hearth of mud and brick with fire in its mouth. */
export function hearth(p: Press, x: number, z: number, w: number) {
  p.ink(s("#a85a3a"), M.plaster, { phase: 30 }).box(x - w / 2, x + w / 2, 0, 1.08, z - 0.6, z + 0.6, "b");
  p.ink(s("#c98a5a")).box(x - w / 2 - 0.08, x + w / 2 + 0.08, 1.06, 1.2, z - 0.66, z + 0.68, "b");
  for (const e of [-1, 1]) {
    const X = x + e * w * 0.26;
    p.ink(W.iron, M.paint, { hollow: 0.8, line: 1 }).plate([[X - 0.34, 0.1], [X + 0.34, 0.1], [X + 0.34, 0.5], [X + 0.18, 0.76], [X, 0.84], [X - 0.18, 0.76], [X - 0.34, 0.5]], z + 0.6, z + 0.61);
    p.ink(s("#ff9a2e"), M.lamp, { phase: 8, line: 0 }).plate([[X - 0.24, 0.12], [X + 0.24, 0.12], [X + 0.18, 0.4], [X + 0.05, 0.34], [X, 0.68], [X - 0.09, 0.42], [X - 0.19, 0.5]], z + 0.61, z + 0.62, false, X, 0.25);
    p.ink(s("#ffe08a"), M.lamp, { phase: 8, line: 0 }).plate([[X - 0.12, 0.12], [X + 0.13, 0.12], [X + 0.07, 0.3], [X - 0.02, 0.44], [X - 0.08, 0.28]], z + 0.62, z + 0.63);
  }
}
/** The tall brass urn that never runs dry. */
export function samovar(p: Press, x: number, y: number, z: number, k = 1) {
  p.ink(W.brass).lathe([[0.26, 0], [0.3, 0.08], [0.16, 0.2], [0.34, 0.42], [0.42, 0.8], [0.34, 1.12], [0.2, 1.2], [0.24, 1.26], [0.13, 1.4], [0.13, 1.62], [0.2, 1.66], [0.02, 1.7]].map(([a, b]): [number, number] => [a! * k, b! * k]), x, y, z, 12, true);
  p.ink(W.dark, M.iron); for (const e of [-1, 1]) cable(p, [[x + e * 0.38 * k, y + 0.96 * k, z], [x + e * 0.6 * k, y + 0.92 * k, z], [x + e * 0.58 * k, y + 0.66 * k, z], [x + e * 0.42 * k, y + 0.62 * k, z]], 0.035 * k);
  p.ink(W.brass, M.iron).rod(x, y + 0.4 * k, z + 0.36 * k, x, y + 0.36 * k, z + 0.62 * k, 0.045 * k).rod(x, y + 0.36 * k, z + 0.6 * k, x, y + 0.22 * k, z + 0.6 * k, 0.035 * k).rod(x - 0.09 * k, y + 0.5 * k, z + 0.5 * k, x + 0.09 * k, y + 0.5 * k, z + 0.5 * k, 0.025 * k);
}
export function cage(p: Press, x: number, y: number, z: number) {
  p.ink(W.brass, M.iron, { line: 1 }).rod(x, y + 1.16, z, x, HIGH, z, 0.018);
  for (const h of [0, 0.42, 0.82]) hoop(p, x, y + h, z, 0.42, 0, 0, 0.022, 14);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, X = x + 0.42 * cos(a), Z = z + 0.42 * sin(a); p.rod(X, y, Z, X, y + 0.82, Z, 0.012).rod(X, y + 0.82, Z, x, y + 1.14, z, 0.012); }
  p.ink(W.wood).lathe([[0.42, -0.06], [0.42, 0], [0.02, 0.01]], x, y, z, 14, false).ink(W.brass, M.iron).rod(x - 0.3, y + 0.34, z, x + 0.3, y + 0.34, z, 0.02);
  p.ink(s("#5fa03a")); ball(p, x, y + 0.52, z, 0.13, 0.2, 9); ball(p, x + 0.05, y + 0.74, z + 0.03, 0.1, 0.1, 8); tube(p, [x - 0.04, y + 0.4, z], [x - 0.16, y + 0.08, z - 0.06], 0.07, 0.02, 6);
  p.ink(W.red); tube(p, [x + 0.13, y + 0.75, z + 0.05], [x + 0.21, y + 0.68, z + 0.07], 0.045, 0.01, 6);
}
function easel(p: Press, x: number, z: number, yaw: number, w: number, h: number, seed: number) {
  p.at(x, 0, z, yaw, () => {
    p.ink(W.pale, M.iron).rod(-0.62, 0, 0.3, -0.08, 2.9, -0.24, 0.05).rod(0.62, 0, 0.3, 0.08, 2.9, -0.24, 0.05).rod(0, 0, -0.94, 0, 2.5, -0.2, 0.045).rod(-0.7, 0.92, 0.2, 0.7, 0.92, 0.2, 0.05);
    p.ink(W.dark); const lean = (y: number) => 0.24 - y * 0.12;
    p.quad(-w / 2, 0.98, lean(0) + 0.02, w / 2, 0.98, lean(0) + 0.02, w / 2, 0.98 + h, lean(h) + 0.02, -w / 2, 0.98 + h, lean(h) + 0.02);
    p.quad(w / 2, 0.98, lean(0) - 0.05, -w / 2, 0.98, lean(0) - 0.05, -w / 2, 0.98 + h, lean(h) - 0.05, w / 2, 0.98 + h, lean(h) - 0.05);
    p.ink(W.paper, M.paper, { phase: 3 + 5 * (seed % 50), line: 1 }).quad(-w / 2 + 0.05, 1.03, lean(0.05) + 0.04, w / 2 - 0.05, 1.03, lean(0.05) + 0.04, w / 2 - 0.05, 0.93 + h, lean(h - 0.05) + 0.04, -w / 2 + 0.05, 0.93 + h, lean(h - 0.05) + 0.04, [0, 0, 1, 0, 1, 1, 0, 1]);
  });
}
/** A lit tube bent into a shape, on the wall. */
export const neon = (p: Press, points: [number, number][], z: number, light: string, r = 0.035) => { p.ink(light, M.lamp, { phase: 8, line: 1 }); for (let i = 1; i < points.length; i++) p.rod(points[i - 1]![0], points[i - 1]![1], z, points[i]![0], points[i]![1], z, r); };
const star = (x: number, y: number, r: number, n = 5): [number, number][] => Array.from({ length: n * 2 + 1 }, (_, i) => { const a = PI / 2 + (i * PI) / n, q = i % 2 ? r * 0.42 : r; return [x + q * cos(a), y + q * sin(a)]; });

/* ---- the rooms ---- */
type Draw = (c: Room, o: { commits: number }) => void;
export const ROOMS: Record<RoomKind, Draw> = {
  living(c, { commits }) {
    const { p, half, tone, n } = c;
    backWall(c, s("#d39a4c"), M.plaster, [
      { kind: "cusp", x: -5.55, w: 1.7, foot: 1.55, spring: 2.9, rise: 0.95, style: "fan" },
      { kind: "cusp", x: -0.5, w: 2.7, foot: 1.2, spring: 2.75, rise: 1.3, style: "fan" },
      { kind: "cusp", x: 3.7, w: 1.7, foot: 1.55, spring: 2.9, rise: 0.95, style: "fan" },
    ]);
    roomShell(c, { side: s("#b9773a"), stuff: M.plaster, floor: s("#a8683c"), ground: M.plank, ceil: s("#7a4a2c"), top: "beams", dado: [W.teal, M.tile, 1.16], rail: W.cream });
    // Where the work happens.
    p.at(-5.5, 0, 1.15, 0.16, () => {
      desk(p, 0, 0, 3.5, 0, W.wood);
      monitor(p, -0.78, 1.18, -0.3, 1.36, 0.82, 0.22, 0, W.mint, n + 3);
      monitor(p, 0.72, 1.18, -0.3, 1.2, 0.82, -0.2, 1, W.sky, n + 9);
      keys(p, -0.18, 1.18, 0.34);
      deskLamp(p, -1.5, 1.18, -0.1, 0.6, W.red);
      cup(p, 0.72, 1.18, 0.34, W.red); steam(p, 0.72, 1.42, 0.34, 0.7, 0.6);
      pile(p, 1.42, 1.18, 0.1, 5, n + 4);
      swivel(p, -0.1, 1.5, PI - 0.1, W.crimson);
      someone(c, -0.1, 0, 1.46, PI - 0.1, 10, 0);
    });
    pinned(p, -7.35, 2.6, 0.06, 2, 3, 0.62, 0.5, n + 2);
    // A low divan under the big window, for whoever drops in.
    takht(p, -0.5, 1.0, 4.4, 1.7, W.crimson);
    someone(c, 0.86, 0, 1.52, 0.2, 1, 1);
    rug(p, 0.3, 3.5, 3.0, 1.6, tone);
    p.ink(W.brass).lathe([[0.34, 0], [0.1, 0.12], [0.08, 0.46], [0.66, 0.54], [0.7, 0.6], [0.02, 0.6]], -0.5, 0, 3.1, 16, true);
    teapot(p, -0.62, 0.6, 3.05, 0.5, W.deep, 0.86); cup(p, -0.14, 0.6, 3.24, W.cream); cup(p, -0.44, 0.6, 3.46, W.cream);
    someone(c, -2.5, 0.0, 3.0, 1.2, 1, 2); mora(p, -2.5, 2.96, W.teal);
    // Books for every commit, and a shelf of prizes.
    const rows = 1 + min(4, floor(Math.log10(commits + 1)));
    bookcase(p, 6.35, 0.05, 2.7, 4, n + 1, { paint: s("#6b3f24"), high: 0.82 });
    if (rows < 4) for (let i = rows; i < 4; i++) { p.ink(s("#4a2b1a"), M.paint, { line: 1 }).face(5.02, 7.68, 0.12 + i * 0.82, (i + 1) * 0.82, 0.5); for (let k = 0; k < 3; k++) ([() => vase(p, 5.5 + k * 0.86, 0.1 + i * 0.82, 0.6, MIXED[(i + k) % 8]!, 0.72), () => pile(p, 5.5 + k * 0.86, 0.1 + i * 0.82, 0.6, 3, i * 3 + k), () => jar(p, 5.5 + k * 0.86, 0.1 + i * 0.82, 0.6, W.mustard, 1.1)] as const)[(i + k) % 3]!(); }
    for (let i = 0; i < rows; i++) p.ink(W.brass).lathe([[0.14, 0], [0.05, 0.08], [0.05, 0.2], [0.17, 0.34], [0.19, 0.52], [0.02, 0.5]], 5.36 + i * 0.52, 3.54, 0.3, 9, true);
    // Gramophone on a carved chest.
    p.ink(s("#7c4526")).box(4.5, 6.0, 0, 0.92, 3.4, 4.3, "").ink(W.brass, M.jali, { phase: 60 }).face(4.62, 5.88, 0.14, 0.8, 4.31);
    p.ink(W.wood); box(p, 5.25, 0.92, 3.85, 0.9, 0.24, 0.72); p.ink(W.iron); cyl(p, 5.25, 1.16, 3.85, 0.33, 0.04, 14);
    p.ink(W.brass, M.iron).rod(5.6, 1.16, 3.66, 5.6, 1.62, 3.6, 0.05).ink(W.brass).at(5.6, 1.62, 3.6, 0.5, () => { tube(p, [0, 0, 0], [-0.2, 0.42, 0.24], 0.06, 0.16, 11, false); tube(p, [-0.2, 0.42, 0.24], [-0.42, 0.74, 0.6], 0.16, 0.56, 13, false); p.ink(W.crimson); tube(p, [-0.42, 0.74, 0.6], [-0.22, 0.44, 0.26], 0.55, 0.14, 13, false); });
    plant(p, 7.35, 0, 2.9, 2.5, "broad", W.teal, n);
    plant(p, -7.4, 0, 5.2, 1.7, "palm", W.clay, n + 5);
    cat(p, 1.9, 0.03, 4.3, -0.5, [W.orange, W.cream, W.iron][n % 3]!, n % 2 > 0);
    hang(p, -3.1, 3.0, 2.6, "lantern"); hang(p, 0.9, 2.86, 3.0, "lantern"); hang(p, 2.3, 3.22, 2.4, "lantern"); hang(p, 6.1, 3.0, 3.0, "lantern");
    picture(p, 1.75, 3.35, 0.02, 0.86, 1.1, n + 8); picture(p, 2.05, 2.1, 0.02, 0.6, 0.6, n + 12, W.brass);
    picture(p, 5.0, 4.0, 0.02, 0.6, 0.5, n + 17, W.brass);
    p.ink(W.crimson); box(p, -4.4, 0, 5.3, 0.3, 0.13, 0.66); box(p, -3.96, 0, 5.42, 0.3, 0.13, 0.66);
    for (const e of [-1, 1]) curtain(p, -0.5 + e * 1.72 - 0.3, -0.5 + e * 1.72 + 0.3, 1.2, 4.0, 0.16, tone);
    p.ink(W.brass, M.iron).rod(-2.6, 4.02, 0.24, 1.6, 4.02, 0.24, 0.035);
    fan(p, -2.1, 4.4, n);
    void half;
  },
  game(c) {
    const { p, tone, n } = c;
    backWall(c, s("#4a4f9c"), M.plaster, [{ kind: "round", x: 2.55, w: 1.7, foot: 1.7, spring: 2.8, rise: 0.85, style: "steel" }], W.navy);
    roomShell(c, { side: s("#3b3f80"), stuff: M.plaster, floor: s("#8c3f7e"), ground: M.tile, ceil: s("#2a2d5a"), top: "steel" });
    neon(p, star(0.55, 3.35, 0.52), 0.14, W.pink); neon(p, [[-3.8, 3.86], [-2.9, 3.86], [-2.5, 3.5], [-1.6, 3.5], [-1.2, 3.86], [-0.3, 3.86]], 0.14, W.pink); neon(p, [[-3.8, 3.7], [-3.0, 3.7], [-2.6, 3.34], [-1.5, 3.34], [-1.1, 3.7], [-0.3, 3.7]], 0.14, W.ice, 0.024);
    arcade(p, -3.0, 0.5, 0.24, W.crimson, 2, W.mustard, n + 1);
    arcade(p, -1.35, 0.42, 0.06, W.teal, 2, W.pink, n + 5);
    p.at(-3.0, 0, 0.5, 0.24, () => someone(c, 0.1, 0, 2.05, PI, 7, 0));
    // A carrom board under its own lamp.
    p.ink(W.dark).lathe([[0.5, 0], [0.42, 0.1], [0.34, 0.8]], 1.6, 0, 3.6, 10, true);
    p.at(1.6, 0.82, 3.6, 0.32, () => {
      p.ink(W.dark); box(p, 0, 0, 0, 1.94, 0.16, 1.94); p.ink(W.pale, M.plank, { line: 1 }).slab(-0.82, 0.82, -0.82, 0.82, 0.165);
      p.ink(W.iron, M.tin, { line: 0 }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(p, a * 0.73, 0.16, b * 0.73, 0.1, 0.012, 9);
      for (let i = 0; i < 13; i++) { const a = i * 2.4, q = i ? 0.09 + 0.05 * i : 0; p.ink(i === 0 ? W.red : i % 2 ? W.iron : W.cream); cyl(p, q * cos(a), 0.165, q * sin(a) * 0.92, 0.066, 0.045, 8); }
    });
    hang(p, 1.6, 2.72, 3.5, "enamel", W.crimson);
    mora(p, 0.15, 3.9, W.mustard); someone(c, 0.12, 0, 3.9, PI / 2 + 0.2, 10, 1, "youth"); mora(p, 3.05, 3.5, W.teal); someone(c, 3.08, 0, 3.5, -PI / 2 + 0.1, 1, 2);
    poster(c, 0.55, 1.75, 0.02, 1.5, 1.05, 64 + (n % 8)); shelf(p, 2.6, 1.0, 2.2, 0.55);
    for (let i = 0; i < 9; i++) { p.ink(MIXED[(i * 5 + n) % 8]!); box(p, 1.7 + i * 0.2, 1.08, 0.26, 0.15, 0.44 + 0.08 * ((i * 7) % 3), 0.36); }
    // A sack of a chair with a joypad left on it.
    p.ink(tone, M.cloth).lathe([[0.7, 0], [0.86, 0.26], [0.72, 0.6], [0.4, 0.86], [0.02, 0.92]], -2.6, 0, 4.7, 12, true); p.at(-2.45, 0.9, 4.9, 0.6, () => { p.ink(W.iron); box(p, 0, 0, 0, 0.5, 0.1, 0.26); p.ink(W.red); box(p, 0.14, 0.1, 0, 0.07, 0.03, 0.07); });
    p.ink(W.iron, M.iron); cable(p, [[-2.2, 0.94, 4.9], [-1.7, 0.4, 4.6], [-1.4, 0.03, 3.8], [-1.3, 0.03, 2.2]], 0.02);
  },
  robot(c) {
    const { p, tone, n } = c;
    backWall(c, s("#b8604a"), M.brick, [{ kind: "segment", x: -2.0, w: 2.9, foot: 1.0, spring: 3.1, rise: 0.6, style: "steel" }], W.cream);
    roomShell(c, { side: s("#a4523c"), stuff: M.brick, floor: s("#7d7a74"), ground: M.paving, ceil: s("#8a4a38"), top: "vault" });
    arm(p, -1.9, 2.5, [[0, 0.8, 0], [-0.75, 2.2, 0], [0.55, 3.35, 0.05], [2.0, 2.85, 0.1], [2.15, 2.6, 0.1]]);
    table(p, 1.85, 1.5, 3.7, 1.35, 1.12, W.wood, 0, W.iron);
    droid(p, 1.75, 1.14, 1.5, 0.12);
    // The spark.
    p.ink(W.ice, M.lamp, { phase: 8, line: 0 }); for (let i = 0; i < 9; i++) { const a = i * 0.72, q = 0.12 + 0.24 * ((i * 37) % 10) / 10; p.rod(1.06, 1.72, 1.74, 1.06 + q * cos(a), 1.72 + q * sin(a), 1.8, 0.016); }
    someone(c, 0.72, 0, 2.72, 2.72, 7, 0, "worker");
    monitor(p, 3.2, 1.14, 1.3, 0.92, 0.66, -0.45, 1, W.mustard, n);
    p.at(2.3, 0, 0, 0, () => {
      p.ink(W.teal).box(-1.5, 1.5, 2.5, 4.1, 0, 0.06, "b"); p.ink(W.steel, M.iron);
      for (let i = 0; i < 5; i++) { const x = -1.2 + i * 0.6; p.rod(x, 2.75 + (i % 2) * 0.1, 0.12, x, 3.6, 0.12, 0.045); p.ink([W.red, W.mustard, W.steel, W.cream, W.orange][i]!); box(p, x, i % 2 ? 3.5 : 2.66, 0.13, 0.3, 0.3, 0.1); p.ink(W.steel, M.iron); }
      p.lathe([[0.2, 0], [0.24, 0.04], [0.2, 0.08]], 0.9, 3.8, 0.1, 10, true);
    });
    pinned(p, 0.25, 3.3, 0.04, 1, 2, 0.8, 0.62, n, [W.sky, W.paper]);
    p.ink(W.red); box(p, 3.05, 0, 4.7, 1.5, 0.56, 0.7); p.ink(W.iron, M.iron).rod(2.6, 0.72, 4.7, 3.5, 0.72, 4.7, 0.04).rod(2.6, 0.56, 4.7, 2.6, 0.72, 4.7, 0.04).rod(3.5, 0.56, 4.7, 3.5, 0.72, 4.7, 0.04); p.ink(W.cream, M.paint, { line: 1 }).face(2.4, 3.7, 0.26, 0.3, 5.06);
    carton(p, -3.1, 0, 4.7, 0.9, 0.3, W.pale); drone(p, -3.1, 0.9, 4.7, 0.5);
    p.ink(W.iron).lathe([[0.42, 0], [0.5, 0.08], [0.5, 0.18], [0.42, 0.26], [0.26, 0.24]], 0.4, 0, 5.1, 14, true); p.ink(tone, M.iron); cable(p, [[0.8, 0.05, 5.1], [1.5, 0.04, 4.6], [1.2, 0.04, 3.8], [2.0, 0.04, 3.3]], 0.03);
    p.ink(W.steel, M.iron); for (let i = 0; i < 9; i++) hoop(p, 3.4, 2.5 + i * 0.22, 2.9, 0.085, i % 2 ? 1.5 : 0, i % 2 ? PI / 2 : 0, 0.022, 7); p.ink(W.red); box(p, 3.4, 2.12, 2.9, 0.3, 0.34, 0.22);
    hang(p, -0.4, 3.62, 3.4, "enamel", W.olive);
  },
  data(c) {
    const { p, tone, n, r } = c;
    backWall(c, s("#4c6296"), M.plaster, [{ kind: "round", x: -1.75, w: 3.0, foot: 1.15, spring: 2.55, rise: 1.5, style: "wood", paint: W.brass }], W.brass);
    roomShell(c, { side: s("#3f5386"), stuff: M.plaster, floor: s("#4a4468"), ground: M.plank, ceil: s("#1f2c58"), top: "beams", dado: [s("#23315f"), M.paint, 0.95], rail: W.brass });
    p.ink(W.brass, M.paint, { line: 0 }); for (let i = 0; i < 26; i++) { const x = -3.7 + r() * 7.4, y = 2.3 + r() * 2, q = 0.03 + r() * 0.05; if (x > -3.4 && x < -0.1 && y < 4.3) continue; p.plate([[x, y - q * 2], [x + q * 0.5, y - q * 0.5], [x + q * 2, y], [x + q * 0.5, y + q * 0.5], [x, y + q * 2], [x - q * 0.5, y + q * 0.5], [x - q * 2, y], [x - q * 0.5, y - q * 0.5]], 0.02, 0.03); }
    // What the telescope is pointed at.
    c.shell.ink(s("#33498a"), M.lamp, { phase: 8, line: 0 }); c.shell.face(-3.6, 0.1, 0.9, 4.4, -1.5);
    c.shell.ink(s("#f2dca6"), M.lamp, { phase: 8, line: 1 }); { const o: [number, number][] = []; for (let i = 0; i <= 14; i++) { const a = -PI * 0.42 + (i / 14) * PI * 1.24; o.push([-2.5 + 0.46 * cos(a + 1.7), 3.2 + 0.46 * sin(a + 1.7)]); } for (let i = 13; i > 0; i--) { const a = -PI * 0.42 + (i / 14) * PI * 1.24; o.push([-2.36 + 0.4 * cos(a + 1.7), 3.13 + 0.4 * sin(a + 1.7)]); } c.shell.flat(o, -1.4); }
    for (const [x, y, q] of [[-1.3, 3.55, 0.07], [-0.9, 2.9, 0.045], [-1.7, 2.5, 0.05], [-0.7, 2.1, 0.035], [-2.7, 2.2, 0.04], [-1.05, 1.7, 0.05], [-1.95, 1.75, 0.03]] as const) c.shell.plate([[x, y - q * 2], [x + q * 0.5, y - q * 0.5], [x + q * 2, y], [x + q * 0.5, y + q * 0.5], [x, y + q * 2], [x - q * 0.5, y + q * 0.5], [x - q * 2, y], [x - q * 0.5, y - q * 0.5]], -1.42, -1.4);
    telescope(p, -0.75, 2.9, [0.35, 1.3, 3.55], [-1.75, 2.86, 2.0]);
    someone(c, 0.78, 0, 3.95, -2.15, 7, 0);
    // Working out, still in chalk.
    p.ink(W.wood).box(0.72, 3.78, 1.5, 3.32, 0, 0.08, "b"); p.ink(s("#1f4038"), M.chalk, { phase: n & 255, line: 1 }).quad(0.82, 1.6, 0.09, 3.68, 1.6, 0.09, 3.68, 3.22, 0.09, 0.82, 3.22, 0.09, [0, 0, 1, 0, 1, 1, 0, 1]); p.ink(W.wood).box(0.72, 3.78, 1.42, 1.52, 0, 0.2, "b");
    bookcase(p, 2.25, 0.04, 2.7, 1, n + 3, { paint: W.dark, high: 0.9 });
    table(p, 2.5, 2.9, 1.9, 1.3, 1.1, W.dark, 0.12); orrery(p, 2.5, 1.12, 2.9, 0.92);
    // Charts rolled in a drum, and a globe.
    p.ink(W.dark, M.iron).lathe([[0.32, 0], [0.36, 0.7]], -3.3, 0, 1.0, 9, true); for (let i = 0; i < 5; i++) { p.ink([W.paper, W.cream, W.sky][i % 3]!); tube(p, [-3.3 + 0.1 * cos(i * 1.7), 0.1, 1.0 + 0.1 * sin(i * 1.7)], [-3.3 + 0.32 * cos(i * 1.7), 1.5 + 0.12 * i, 1.0 + 0.26 * sin(i * 1.7)], 0.07, 0.07, 7); }
    p.ink(W.brass, M.iron).rod(-3.1, 0, 4.7, -3.1, 0.7, 4.7, 0.06); cyl(p, -3.1, 0, 4.7, 0.34, 0.08, 10); hoop(p, -3.1, 1.16, 4.7, 0.54, 1.35, 0.4, 0.03); p.ink(W.teal); ball(p, -3.1, 1.16, 4.7, 0.46, 0.46, 13);
    rug(p, -0.3, 4.5, 2.0, 1.1, tone); pile(p, 1.5, 0, 4.9, 5, n + 2);
    cat(p, -1.1, 0.03, 4.6, 2.6, W.iron); laptop(p, 3.0, 1.12, 3.2, -0.5, 1, W.mustard, n);
    hang(p, 2.6, 3.36, 3.6, "globe");
  },
  web(c) {
    const { p, tone, n } = c;
    backWall(c, s("#e2aa40"), M.paint, [{ kind: "flat", x: 2.75, w: 1.9, foot: 1.1, spring: 3.7, rise: 0, style: "steel" }], W.cream);
    roomShell(c, { side: s("#cf9530"), stuff: M.paint, floor: s("#c99b62"), ground: M.plank, ceil: s("#e8d2a0"), top: "beams" });
    // The whole wall is the plan.
    p.ink(s("#8a5a36")).box(-3.7, 1.4, 1.34, 4.0, 0, 0.05, "b"); pinned(p, -1.15, 2.68, 0.06, 6, 3, 0.7, 0.72, n);
    p.ink(W.red, M.iron, { line: 1 }); cable(p, [[-2.9, 3.4, 0.12], [-1.9, 2.7, 0.12], [-0.7, 3.4, 0.12], [0.2, 2.0, 0.12]], 0.014);
    desk(p, -2.0, 1.2, 3.4, 0, W.pale); monitor(p, -2.1, 1.18, 0.95, 1.7, 1.02, 0.06, 1, tone, n); keys(p, -2.1, 1.18, 1.55); bankLamp(p, -3.35, 1.18, 1.1, 0.3); cup(p, -0.9, 1.18, 1.4, W.red); pile(p, -0.72, 1.18, 0.98, 4, n);
    // Somebody at the drawing board, seen from the side.
    p.at(1.75, 0, 2.7, 0.0, () => {
      p.ink(W.dark, M.iron); for (const e of [-0.6, 0.6]) p.rod(-0.5, 0, e, 0.4, 1.3, e, 0.05).rod(0.5, 0, e, -0.3, 1.3, e, 0.05); p.rod(0, 0.66, -0.6, 0, 0.66, 0.6, 0.04);
      cut(p.ink(W.wood), [[-0.76, 1.08], [0.6, 1.86], [0.54, 1.95], [-0.82, 1.17]], -1.05, 1.05);
      p.ink(W.paper, M.paper, { phase: 4 + 5 * (n % 40), line: 1 }).quad(-0.72, 1.24, 0.86, 0.46, 1.915, 0.86, 0.46, 1.915, -0.86, -0.72, 1.24, -0.86, [0, 0, 0, 1, 1, 1, 1, 0]);
      p.ink(W.red, M.iron).rod(0.5, 1.95, -0.9, 0.7, 2.75, -0.9, 0.03).rod(0.7, 2.75, -0.9, -0.1, 3.0, -0.6, 0.03); p.ink(W.red); tube(p, [-0.06, 3.02, -0.62], [-0.32, 2.76, -0.46], 0.08, 0.26, 9, false); p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, -0.28, 2.8, -0.48, 0.14, 0.12, 9);
    });
    someone(c, 0.42, 0, 2.86, PI / 2, 7, 0, undefined, 0.98);
    // Plan chest with a palm on it.
    p.ink(W.teal).box(2.55, 3.95, 0, 1.0, 0.3, 1.5, "bl"); p.ink(W.teal).box(2.5, 3.98, 0, 1.02, 1.5, 1.6, ""); for (let i = 0; i < 4; i++) { p.ink(W.cream, M.paint, { line: 1 }).box(2.6, 3.9, 0.09 + i * 0.23, 0.11 + i * 0.23, 1.6, 1.61, "b"); p.ink(W.brass).box(3.14, 3.36, 0.18 + i * 0.23, 0.22 + i * 0.23, 1.6, 1.66, "b"); }
    plant(p, 3.3, 1.02, 1.0, 1.5, "palm", W.crimson, n);
    // Swatches and a floor full of off-cuts.
    p.ink(W.dark, M.iron).lathe([[0.3, 0], [0.38, 0.72]], -3.3, 0, 4.4, 9, true); for (let i = 0; i < 6; i++) { p.ink([W.paper, W.sky, W.rose, W.mustard][i % 4]!); tube(p, [-3.3 + 0.1 * cos(i), 0.1, 4.4 + 0.1 * sin(i)], [-3.3 + 0.34 * cos(i), 1.4 + 0.14 * i, 4.4 + 0.24 * sin(i)], 0.075, 0.075, 7); }
    for (let i = 0; i < 7; i++) p.at(-0.6 + i * 0.36, 0.02, 4.9 + 0.18 * sin(i * 2.2), 0.5 * sin(i * 3), () => p.ink(MIXED[i]!, M.tin, { line: 1 }).slab(-0.15, 0.15, -0.22, 0.22, 0));
    stool(p, 2.9, 4.5, 0.66, W.red); pile(p, 2.9, 0.7, 4.5, 3, n + 9); hang(p, 0.3, 3.3, 3.1, "enamel", W.teal); hang(p, -2.1, 3.42, 2.6, "enamel", W.red);
  },
  phone(c) {
    const { p, n, r } = c;
    backWall(c, s("#bf4047"), M.plaster, [{ kind: "flat", x: 3.0, w: 1.2, foot: 1.3, spring: 2.5, rise: 0, style: "wood", paint: W.navy }], W.cream);
    roomShell(c, { side: s("#a5353d"), stuff: M.plaster, floor: s("#2f7d80"), ground: M.tile, ceil: s("#7d2b34"), top: "plain" });
    // A wall of covers in every colour.
    p.ink(W.navy).box(-3.85, 0.9, 1.5, 4.05, 0, 0.05, "b");
    for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { const x = -3.62 + i * 0.355, y = 1.78 + j * 0.47; p.ink(MIXED[floor(r() * 8)]!, M.paint, { line: 1 }).box(x - 0.12, x + 0.12, y - 0.19, y + 0.19, 0.05, 0.1, "b"); p.ink(W.iron, M.paint, { line: 0 }).face(x - 0.07, x + 0.02, y + 0.06, y + 0.14, 0.105); }
    neon(p, [[1.75, 2.75], [2.35, 2.75], [2.35, 3.95], [1.75, 3.95], [1.75, 2.75]], 0.14, W.pink, 0.04); neon(p, [[1.9, 3.0], [2.2, 3.0]], 0.14, W.ice, 0.03); neon(p, [[2.6, 3.2], [2.76, 3.42], [2.6, 3.66]], 0.14, W.ice, 0.03); neon(p, [[2.8, 3.02], [3.06, 3.42], [2.8, 3.84]], 0.14, W.ice, 0.03);
    // The counter: glass in front, rows of lit phones inside.
    p.at(-1.1, 0, 3.1, 0, () => {
      p.ink(W.cream).box(-2.5, 2.5, 0, 0.42, -0.4, 0.5, "b").box(-2.5, 2.5, 1.2, 1.34, -0.44, 0.56, "").ink(W.navy).face(-2.5, 2.5, 0.42, 1.2, -0.3); p.ink(W.steel).box(-2.5, -2.42, 0.42, 1.2, 0.4, 0.5, "").box(2.42, 2.5, 0.42, 1.2, 0.4, 0.5, "").box(-0.04, 0.04, 0.42, 1.2, 0.42, 0.5, "").box(-2.42, 2.42, 0.8, 0.84, -0.28, 0.4, "b");
      for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) p.at(-2.15 + i * 0.43, 0.46 + j * 0.38, 0.16, 0, () => { p.ink(W.iron); box(p, 0, 0, 0, 0.22, 0.32, 0.04); p.ink([W.ice, W.mint, W.pink, W.glow][(i * 3 + j) % 4]!, M.lamp, { phase: 8, line: 0 }).face(-0.085, 0.085, 0.04, 0.29, 0.025); });
      // Repairs on the mat.
      p.ink(W.teal, M.tin, { line: 1 }).slab(-1.6, -0.5, -0.3, 0.4, 1.35); for (let i = 0; i < 5; i++) p.at(-1.5 + i * 0.24, 1.36, 0.1 * sin(i * 2), i, () => { p.ink(i % 2 ? W.iron : W.steel); box(p, 0, 0, 0, 0.2, 0.03, 0.34); });
      deskLamp(p, -2.1, 1.34, 0, 0.7, W.mustard); p.ink(W.iron, M.iron).rod(-0.2, 1.34, 0, -0.2, 1.9, 0, 0.03); p.ink(W.steel); tube(p, [-0.5, 1.92, 0.1], [0.05, 1.92, -0.06], 0.13, 0.13, 9);
      laptop(p, 1.5, 1.34, -0.05, 0.14, 0, W.mint, n);
    });
    someone(c, -1.75, 0, 2.05, 0.12, 7, 0); someone(c, 2.35, 0, 4.15, -2.1, 3, 1);
    stool(p, 0.9, 4.7, 0.7, W.mustard); carton(p, 3.1, 0, 1.0, 0.8, 0.2); carton(p, 3.15, 0.8, 1.0, 0.62, -0.2, W.mustard); carton(p, -3.2, 0, 4.9, 0.74, 0.4); p.ink(W.iron, M.iron); for (let i = 0; i < 5; i++) cable(p, [[-3.5 + i * 0.16, 1.46, 0.14], [-3.46 + i * 0.16, 1.1, 0.18], [-3.5 + i * 0.16, 0.84 - 0.06 * i, 0.16]], 0.018);
    hang(p, -1.4, 3.7, 3.3, "tube", W.teal, W.ice); hang(p, 1.9, 3.7, 3.3, "tube", W.teal, W.ice); poster(c, 1.25, 2.1, 0.02, 0.86, 0.6, 64 + ((n + 3) % 8));
  },
  server(c) {
    const { p, n } = c;
    backWall(c, s("#2a5f63"), M.block, [{ kind: "flat", x: 2.75, w: 1.5, foot: 2.1, spring: 3.4, rise: 0, style: "steel" }], W.steel);
    roomShell(c, { side: s("#24555a"), stuff: M.block, floor: s("#55696c"), ground: M.paving, ceil: s("#1d3f44"), top: "steel" });
    for (let i = 0; i < 4; i++) rackUnit(p, -3.3 + i * 1.18, 0.72, n + i * 17, 3.3 - (i === 3 ? 0.62 : 0));
    // Cable tray, and what hangs from it.
    p.ink(W.steel, M.iron).box(-4, 4, 3.72, 3.78, 0.3, 1.2, "").box(-4, 4, 3.78, 3.92, 0.3, 0.34, "").box(-4, 4, 3.78, 3.92, 1.16, 1.2, "");
    ([W.red, W.mustard, W.sky, W.orange, W.mint, W.rose] as const).forEach((k, i) => { const x = -3.6 + i * 0.68; p.ink(k, M.iron); cable(p, [[x, 3.8, 1.0], [x + 0.1, 3.5, 1.36], [x + 0.2 * sin(i), 2.6, 1.42], [x + 0.3, 1.6 - i * 0.12, 1.34]], 0.036); });
    p.ink(W.mustard, M.iron); cable(p, [[0.6, 3.8, 0.9], [1.1, 3.0, 1.5], [1.3, 1.2, 1.8], [1.6, 0.05, 2.3], [2.6, 0.05, 3.1]], 0.045); p.ink(W.red, M.iron); cable(p, [[0.5, 3.8, 1.0], [0.9, 2.9, 1.6], [1.0, 1.1, 2.1], [0.4, 0.05, 2.9], [-1.4, 0.05, 3.4], [-2.4, 0.05, 4.6]], 0.045);
    // The one warm corner.
    carton(p, 2.55, 0, 3.5, 0.66, -0.1, s("#a5723f")); someone(c, 2.5, 0, 3.42, -1.05, 10, 0); p.at(1.55, 0.0, 3.95, -1.05 + PI, () => { p.ink(W.dark); box(p, 0, 0, 0, 1.0, 1.0, 0.7); laptop(p, 0, 1.0, 0, 0, 0, W.mint, n); });
    cup(p, 1.9, 1.0, 4.16, W.red); steam(p, 1.9, 1.24, 4.16, 0.7, 0.6); hang(p, 2.5, 2.7, 3.7, "enamel", W.orange);
    // A pedestal fan keeps it all alive.
    p.at(-2.9, 0, 4.4, 0.7, () => { p.ink(W.iron, M.iron); cyl(p, 0, 0, 0, 0.42, 0.07, 12); p.rod(0, 0, 0, 0, 1.7, 0, 0.05); p.ink(W.steel, M.iron); for (const [q, zz] of [[0.72, 0.16], [0.72, -0.04], [0.42, 0.22]] as const) hoop(p, 0, 1.9, zz, q, PI / 2 - 0.001, 0, 0.022, 18); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; p.rod(0, 1.9, 0.24, 0.72 * cos(a), 1.9 + 0.72 * sin(a), 0.16, 0.012); } p.ink(W.teal); for (let i = 0; i < 3; i++) { const a = i * 2.09, q = 0.6; p.plate([[0, 1.9], [q * cos(a), 1.9 + q * sin(a)], [q * cos(a + 0.8), 1.9 + q * sin(a + 0.8)]], 0.02, 0.06, true); } });
    p.ink(W.steel); for (const y of [4.0, 4.3]) tube(p, [-4, y, 2.4 + (y - 4) * 2], [4, y, 2.4 + (y - 4) * 2], 0.1, 0.1, 8); bucket(p, 3.4, 0, 5.2, W.red); for (let i = 0; i < 10; i++) p.ink(i % 2 ? W.mustard : W.iron, M.tin, { line: 0 }).quad(-4 + i * 0.52, 0.02, 1.72, -3.74 + i * 0.52, 0.02, 1.72, -3.6 + i * 0.52, 0.02, 1.5, -3.86 + i * 0.52, 0.02, 1.5);
    poster(c, 1.45, 2.3, 0.02, 0.9, 0.62, 65 + (n % 6)); p.ink(W.cream); disc(p, 1.45, 3.2, 0.02, 0.3, 0.05, 14); p.ink(W.iron, M.iron, { line: 1 }).rod(1.45, 3.2, 0.09, 1.45, 3.4, 0.09, 0.018).rod(1.45, 3.2, 0.09, 1.58, 3.1, 0.09, 0.018);
  },
  study(c) {
    const { p, tone, n } = c;
    backWall(c, s("#8f3a3a"), M.paint, [{ kind: "point", x: 0.05, w: 1.7, foot: 1.5, spring: 2.8, rise: 1.25, style: "fan" }], W.cream);
    roomShell(c, { side: s("#7d3232"), stuff: M.paint, floor: s("#7a4429"), ground: M.plank, ceil: s("#5a2f22"), top: "beams" });
    bookcase(p, -2.55, 0.04, 2.7, 5, n + 2, { paint: s("#5b3320"), high: 0.83 }); bookcase(p, 2.65, 0.04, 2.5, 5, n + 11, { paint: s("#5b3320"), high: 0.83 }); bookcase(p, 0.05, 0.04, 1.9, 1, n + 21, { paint: s("#5b3320"), high: 0.86 });
    p.ink(W.brass, M.iron).rod(-4, 3.86, 0.86, -1.1, 3.86, 0.86, 0.03); ladder(p, [-2.0, 0, 1.9], [-2.0, 3.9, 0.92], 0.56, W.pale); someone(c, -2.0, 1.3, 1.78, PI, 7, 1, "child");
    wingChair(p, 1.7, 2.7, -0.42, W.teal); someone(c, 1.66, 0, 2.82, -0.42, 1, 0);
    // An open book on the reader's knees.
    p.at(1.4, 1.05, 3.42, -0.42, () => { p.ink(W.crimson); box(p, 0, 0, 0, 0.62, 0.04, 0.42); p.ink(W.paper, M.tin, { line: 1 }).quad(-0.28, 0.05, 0.18, 0, 0.1, 0.18, 0, 0.1, -0.18, -0.28, 0.05, -0.18).quad(0, 0.1, 0.18, 0.28, 0.05, 0.18, 0.28, 0.05, -0.18, 0, 0.1, -0.18); });
    p.ink(W.brass, M.iron); cyl(p, 2.95, 0, 2.2, 0.34, 0.06, 11); p.rod(2.95, 0, 2.2, 2.95, 2.5, 2.2, 0.035).rod(2.95, 2.5, 2.2, 2.4, 2.8, 2.5, 0.03); p.ink(tone, M.cloth).lathe([[0.46, 0], [0.24, 0.5]], 2.35, 2.42, 2.55, 12, true); p.ink(W.glow, M.lamp, { phase: 9 }); ball(p, 2.35, 2.52, 2.55, 0.16, 0.16, 9); p.ink(W.cream).lathe([[0.22, 0.48], [0.44, 0.01]], 2.35, 2.42, 2.55, 12, true);
    desk(p, -2.7, 3.1, 2.0, 0.1, W.wood); bankLamp(p, -3.1, 1.18, 3.0, 0.1); pile(p, -2.0, 1.18, 3.0, 6, n + 5); p.at(-2.7, 1.19, 3.3, 0.2, () => p.ink(W.paper, M.paper, { phase: 1, line: 1 }).quad(-0.3, 0, 0.2, 0.3, 0, 0.2, 0.3, 0, -0.2, -0.3, 0, -0.2, [0, 0, 1, 0, 1, 1, 0, 1]));
    rug(p, 0.5, 4.3, 2.4, 1.2, W.crimson); pile(p, 3.1, 0, 4.2, 9, n + 8); pile(p, 2.5, 0, 4.9, 5, n + 31); pile(p, -0.9, 0, 4.4, 3, n + 14); cat(p, 0.4, 0.04, 4.8, 0.9, W.orange, true);
    stool(p, 0.2, 2.7, 0.8, W.wood); teapot(p, 0.12, 0.85, 2.7, 0.4, W.cream, 0.7); cup(p, 0.46, 0.85, 2.86, W.cream); vase(p, 0.05, 0.98, 0.32, W.teal, 0.72);
  },
  studio(c) {
    const { p, tone, n } = c;
    backWall(c, s("#74437a"), M.paint, [{ kind: "segment", x: -2.55, w: 1.7, foot: 1.7, spring: 3.0, rise: 0.5, style: "jali" }], W.cream);
    roomShell(c, { side: s("#63386a"), stuff: M.paint, floor: s("#8b5432"), ground: M.plank, ceil: s("#472748"), top: "plain" });
    // Wedges of foam in a pattern.
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -1.3 + i * 0.56, y = 1.5 + j * 0.56, up = (i + j) % 2; p.ink((i + j * 2) % 5 === 0 ? W.orange : up ? s("#4a2850") : s("#8a5590"), M.paint, { line: 1 }); if (up) p.quad(x - 0.27, y, 0.02, x + 0.27, y, 0.02, x + 0.27, y + 0.27, 0.2, x - 0.27, y + 0.27, 0.2).quad(x - 0.27, y + 0.27, 0.2, x + 0.27, y + 0.27, 0.2, x + 0.27, y + 0.54, 0.02, x - 0.27, y + 0.54, 0.02); else p.quad(x - 0.27, y, 0.02, x, y, 0.2, x, y + 0.54, 0.2, x - 0.27, y + 0.54, 0.02).quad(x, y, 0.2, x + 0.27, y, 0.02, x + 0.27, y + 0.54, 0.02, x, y + 0.54, 0.2); }
    p.ink(W.iron).box(1.55, 3.45, 3.3, 3.98, 0, 0.16, "b"); p.ink(W.red, M.lamp, { phase: 8, line: 0 }).face(1.62, 3.38, 3.36, 3.92, 0.17); p.ink(W.cream, M.lamp, { phase: 8, line: 0 });
    // ON AIR, cut from light.
    neon(p, [[1.78, 3.5], [1.98, 3.5], [1.98, 3.78], [1.78, 3.78], [1.78, 3.5]], 0.19, W.cream, 0.024); neon(p, [[2.1, 3.5], [2.1, 3.78], [2.3, 3.5], [2.3, 3.78]], 0.19, W.cream, 0.024); neon(p, [[2.56, 3.5], [2.66, 3.78], [2.76, 3.5]], 0.19, W.cream, 0.024); neon(p, [[2.88, 3.5], [2.88, 3.78]], 0.19, W.cream, 0.024); neon(p, [[3.02, 3.5], [3.02, 3.78], [3.2, 3.78], [3.2, 3.64], [3.02, 3.64], [3.22, 3.5]], 0.19, W.cream, 0.024);
    // Two players on a low stage.
    takht(p, -1.7, 2.5, 3.7, 1.9, tone); someone(c, -2.35, 0.02, 2.62, 0.35, 7, 1); harmonium(p, -2.1, 0.66, 3.05, 0.35 + PI); someone(c, -0.95, 0.02, 2.5, -0.1, 7, 2); tabla(p, -1.1, 0.66, 3.1, 0.92, W.wood); tabla(p, -0.56, 0.66, 3.0, 1.12, W.steel);
    mic(p, -3.4, 3.7, 2.3, [-2.1, 2.02, 3.5]); sitar(p, 0.62, 0.02, 0.95, -0.1);
    // The desk that hears everything.
    p.at(2.55, 0, 2.2, -0.12, () => {
      p.ink(W.dark); box(p, 0, 0, 0, 2.5, 1.0, 1.0); cut(p.at(0, 0, 0, 0, () => 0).ink(W.iron), [[-1.3, 0.98], [1.3, 0.98], [1.3, 1.1], [-1.3, 1.1]], -0.5, 0.66);
      p.ink(W.steel, M.paint, { line: 1 }).quad(-1.2, 1.11, 0.6, 1.2, 1.11, 0.6, 1.2, 1.34, -0.2, -1.2, 1.34, -0.2); for (let i = 0; i < 12; i++) { p.ink([W.red, W.mustard, W.cream][i % 3]!, M.paint, { line: 1 }); box(p, -1.1 + i * 0.2, 1.14 + 0.09 * ((i * 5) % 3) / 2, 0.42 - 0.18 * ((i * 5) % 3), 0.09, 0.08, 0.13); }
      p.ink(W.iron).box(-1.26, 1.26, 1.3, 1.86, -0.44, -0.24, ""); p.at(0, 1.58, -0.23, 0, () => glass(p, 2.36, 0.46, 3, W.mint, n));
      for (const e of [-1, 1]) speaker(p, e * 1.0, 1.86, -0.34, -e * 0.2, 0.62, 1.0);
    });
    swivel(p, 2.4, 3.7, PI, W.crimson); someone(c, 2.4, 0, 3.66, PI, 10, 0); p.ink(W.iron, M.iron); hoop(p, 2.4, 2.32, 3.64, 0.33, PI / 2 - 0.01, 0, 0.045, 14);
    rug(p, 0.4, 4.9, 1.9, 0.9, W.crimson); speaker(p, -3.4, 0, 1.0, 0.4, 1.1, 1.9); hang(p, -1.5, 3.1, 3.2, "enamel", W.orange); p.ink(W.iron, M.iron); cable(p, [[-3.4, 0.05, 3.8], [-1.6, 0.04, 4.6], [0.2, 0.04, 4.2], [1.4, 0.04, 3.0], [1.6, 0.6, 2.3]], 0.03);
  },
  shop(c) {
    const { p, tone, n, r } = c;
    backWall(c, s("#36948f"), M.plaster, [], W.cream);
    roomShell(c, { side: s("#2c7f7c"), stuff: M.plaster, floor: s("#b8703c"), ground: M.tile, ceil: s("#1f5a5c"), top: "beams" });
    // Shelves to the ceiling: jars, tins and boxes, every row different.
    for (let j = 0; j < 4; j++) {
      const y = 1.1 + j * 0.78; p.ink(W.wood).box(-3.9, 2.0, y - 0.08, y, 0, 0.56, "b");
      for (let x = -3.66; x < 1.86;) { const k = floor(r() * 4), q = MIXED[floor(r() * 8)]!, run = 2 + floor(r() * 3); for (let i = 0; i < run && x < 1.86; i++) { if (k === 0) { jar(p, x, y, 0.3, q, 1.02); x += 0.44; } else if (k === 1) { p.ink(q); cyl(p, x, y, 0.3, 0.17, 0.46, 9); p.ink(W.cream, M.paint, { line: 1 }).lathe([[0.173, 0.14], [0.173, 0.32]], x, y, 0.3, 9, false); x += 0.38; } else if (k === 2) { p.ink(q); box(p, x, y, 0.3, 0.32, 0.56, 0.3); p.ink(W.cream, M.paint, { line: 0 }).face(x - 0.11, x + 0.11, y + 0.2, y + 0.42, 0.46); x += 0.36; } else { bottle(p, x, y, 0.3, q, 1.15); x += 0.27; } } x += 0.12; }
    }
    for (const x of [-3.92, -1.0, 2.0]) p.ink(W.dark).box(x - 0.06, x + 0.06, 0, HIGH - 0.4, 0, 0.6, "b");
    fridge(p, 3.05, 1.0, -0.22, n);
    // The counter.
    p.at(-0.9, 0, 3.0, 0, () => { p.ink(tone).box(-2.5, 2.5, 0, 1.12, -0.36, 0.4, "b"); p.ink(W.cream, M.jali, { phase: 60 }).face(-2.3, 2.3, 0.2, 0.94, 0.41); p.ink(W.wood, M.plank).box(-2.62, 2.62, 1.1, 1.24, -0.44, 0.52, ""); scales(p, 1.5, 1.24, 0); for (let i = 0; i < 5; i++) jar(p, -2.25 + i * 0.44, 1.24, 0.12, MIXED[(i * 3 + n) % 8]!, 1.26); p.ink(W.red); box(p, 0.35, 1.24, -0.04, 0.62, 0.36, 0.5); p.ink(W.cream).quad(0.06, 1.5, 0.22, 0.64, 1.5, 0.22, 0.64, 1.78, -0.06, 0.06, 1.78, -0.06); });
    someone(c, -0.85, 0, 1.95, 0.1, 2, 0); someone(c, 1.85, 0, 4.4, -2.5, 8, 1, "child"); 
    // Strings of packets from the beam.
    for (let i = 0; i < 6; i++) { const x = -3.2 + i * 0.92; p.ink(W.dark, M.iron, { line: 1 }).rod(x, HIGH - 0.3, 3.4, x, 2.62, 3.4, 0.012); for (let k = 0; k < 6; k++) { p.ink(MIXED[(i * 3 + (k >> 1)) % 8]!, M.paint, { line: 1 }).box(x - 0.17, x + 0.17, 2.56 + k * 0.27, 2.78 + k * 0.27, 3.38 + 0.03 * (k % 2), 3.44 + 0.03 * (k % 2), ""); } }
    sack(p, -3.2, 4.5, W.mustard, 0.96); sack(p, -2.2, 4.8, W.crimson, 0.9); sack(p, -1.25, 4.6, W.cream, 0.94); sack(p, -2.75, 5.4, W.olive, 0.8); poster(c, 3.05, 3.7, 0.02, 1.6, 0.5, 4 + (n % 4)); hang(p, 0.9, 3.0, 4.0, "bulb"); hang(p, -1.7, 3.1, 4.0, "bulb"); cat(p, 0.6, 1.24, 3.0, 0.3, W.cream, true);
  },
  tea(c) {
    const { p, n } = c;
    backWall(c, s("#cf7a42"), M.plaster, [{ kind: "point", x: 2.4, w: 1.6, foot: 1.6, spring: 2.8, rise: 1.0, style: "wood", paint: W.teal }], W.cream);
    roomShell(c, { side: s("#b56534"), stuff: M.plaster, floor: s("#8f4f34"), ground: M.paving, ceil: s("#6b3d26"), top: "beams", dado: [s("#2f7f86"), M.plaster, 1.1], rail: W.cream });
    hearth(p, -1.75, 2.2, 3.4);
    samovar(p, -3.0, 1.2, 2.2, 1.16); steam(p, -3.0, 3.2, 2.2, 1.0, 1.1);
    // The big pan of milk and the kettle over the second fire.
    p.ink(W.iron).lathe([[0.1, 0], [0.42, 0.1], [0.62, 0.34], [0.66, 0.36], [0.6, 0.3]], -1.9, 1.2, 2.25, 14, true); p.ink(s("#dba36a")).lathe([[0.58, 0.28], [0.02, 0.29]], -1.9, 1.2, 2.25, 14, false); teapot(p, -0.72, 1.2, 2.2, 0.4, W.steel, 1.3); steam(p, -1.9, 1.7, 2.25, 1.3, 1.3); steam(p, -0.72, 2.0, 2.2, 0.8, 0.8);
    someone(c, -1.35, 0, 1.12, 0.1, 7, 0);
    // Cups in rows, copper on hooks.
    for (const y of [2.5, 3.3]) { shelf(p, -1.7, y, 3.6, 0.42, W.teal); for (let i = 0; i < 10; i++) (y < 3 ? cup(p, -3.3 + i * 0.36, y + 0.08, 0.24, i % 3 ? W.cream : W.red) : i % 2 ? teapot(p, -3.2 + i * 0.36, y + 0.08, 0.26, 0.3, [W.teal, W.crimson, W.brass, W.indigo][(i >> 1) % 4]!, 0.62) : 0); }
    p.ink(W.iron, M.iron).rod(-3.7, 4.05, 1.1, 0.4, 4.05, 1.1, 0.03); for (let i = 0; i < 5; i++) { const x = -3.4 + i * 0.86, q = 0.24 + 0.05 * (i % 3); p.ink(W.iron, M.iron, { line: 1 }).rod(x, 4.05, 1.1, x, 3.74, 1.12, 0.014); p.ink(s("#d97a3c")); p.at(x, 3.74 - q, 1.12, 0.2, () => disc(p, 0, 0, 0, q, 0.08, 13)); }
    // Guests on a string bed.
    p.at(2.3, 0, 2.7, -0.12, () => { p.ink(W.wood); for (const a of [-1, 1]) for (const b of [-1, 1]) p.lathe([[0.09, 0], [0.12, 0.3], [0.08, 0.5], [0.12, 0.82]], a * 1.5, 0, b * 0.62, 8, true); p.rod(-1.5, 0.6, 0.62, 1.5, 0.6, 0.62, 0.07).rod(-1.5, 0.6, -0.62, 1.5, 0.6, -0.62, 0.07).rod(-1.5, 0.6, -0.62, -1.5, 0.6, 0.62, 0.07).rod(1.5, 0.6, -0.62, 1.5, 0.6, 0.62, 0.07); p.ink(s("#e0b878"), M.cloth, { phase: 1 }).slab(-1.46, 1.46, -0.58, 0.58, 0.62); p.ink(W.crimson, M.cloth, { phase: 1 }); tube(p, [1.12, 0.82, -0.5], [1.12, 0.82, 0.5], 0.2, 0.2, 9); someone(c, -0.62, 0, 0.28, 0.35, 2, 1, "elder"); someone(c, 0.42, 0, 0.3, -0.4, 1, 2); });
    stool(p, 1.7, 4.3, 0.52, W.teal); cup(p, 1.6, 0.57, 4.3, W.cream); cup(p, 1.86, 0.57, 4.4, W.cream); steam(p, 1.6, 0.8, 4.3, 0.6, 0.5); hang(p, 1.8, 2.86, 3.1, "lantern"); hang(p, 0.2, 3.24, 4.0, "bulb");
    p.ink(s("#7a4a2a")); for (let i = 0; i < 9; i++) tube(p, [-3.7, 0.13 + (i > 4 ? 0.24 : 0), 4.2 + (i % 5) * 0.27 + (i > 4 ? 0.13 : 0)], [-2.5, 0.13 + (i > 4 ? 0.24 : 0), 4.25 + (i % 5) * 0.27 + (i > 4 ? 0.13 : 0)], 0.13, 0.13, 7); sack(p, 3.4, 5.0, W.dark, 0.82); poster(c, 0.72, 3.2, 0.02, 1.4, 0.44, 16 + (n % 8)); picture(p, 0.72, 2.3, 0.02, 0.66, 0.8, n + 2);
  },
  garden(c) {
    const { p, n } = c;
    backWall(c, s("#93a86c"), M.brick, [{ kind: "segment", x: 0.35, w: 5.2, foot: 0.95, spring: 3.4, rise: 0.75, style: "steel" }], W.cream);
    roomShell(c, { side: s("#7f9a62"), stuff: M.brick, floor: s("#b5714a"), ground: M.paving, ceil: s("#5e7a56"), top: "steel" });
    plant(p, -3.15, 0, 1.5, 2.9, "broad", W.teal, n); plant(p, 3.2, 0, 1.4, 2.6, "palm", W.crimson, n + 3);
    table(p, 0.45, 1.3, 3.6, 1.1, 1.1, W.pale); for (let i = 0; i < 6; i++) plant(p, -1.05 + i * 0.6, 1.1, 1.2 + 0.12 * (i % 2), 0.55 + 0.2 * ((i * 7 + n) % 3), i % 3 === 1 ? "bloom" : "broad", [W.clay, W.cream, W.teal][i % 3]!, n + i);
    someone(c, -0.7, 0, 2.7, 2.7, 7, 0); p.at(-0.36, 1.5, 2.3, 0.7, () => { p.ink(W.red); cyl(p, 0, 0, 0, 0.17, 0.34, 9); tube(p, [0.1, 0.1, 0], [0.5, 0.36, 0], 0.04, 0.03, 6); disc(p, 0.52, 0.38, -0.02, 0.09, 0.05, 8); p.ink(W.red, M.iron); cable(p, [[-0.14, 0.3, 0], [-0.32, 0.42, 0], [-0.3, 0.1, 0], [-0.15, 0.06, 0]], 0.025); });
    for (const [x, y, z, k] of [[-1.7, 3.5, 2.7, 1.0], [0.55, 3.66, 3.5, 0.9], [3.1, 3.4, 3.6, 1.05]] as const) { p.ink(W.dark, M.iron, { line: 1 }).rod(x - 0.2, y, z, x, HIGH, z, 0.012).rod(x + 0.2, y, z, x, HIGH, z, 0.012); p.ink(W.clay).lathe([[0.12, -0.24], [0.24, 0], [0.25, 0.04], [0.02, 0]], x, y, z, 9, true); plant(p, x, y, z, k * 1.25, "fern", W.clay, n + round(x * 3)); }
    cage(p, 1.95, 2.3, 3.3); bulbs(p, [-4, 4.1, 4.4], [4, 4.2, 4.2], 0.55, 14);
    // Pots, soil and a wheelbarrow of seedlings at the front.
    ([[-3.2, 4.4, 1.5, "bloom"], [-2.3, 5.1, 0.9, "broad"], [2.9, 4.7, 1.3, "bloom"], [2.1, 5.3, 0.8, "broad"], [3.6, 5.5, 0.9, "palm"]] as const).forEach(([x, z, h, k], i) => plant(p, x, 0, z, h, k, [W.clay, W.teal, W.mustard, W.cream, W.crimson][(i + n) % 5]!, n + i * 7));
    p.ink(s("#8b949a"), M.iron).at(0.3, 0, 4.7, 0.5, () => { p.quad(-0.7, 0.36, 0.36, 0.5, 0.36, 0.36, 0.72, 0.84, 0.48, -0.86, 0.84, 0.48).quad(0.5, 0.36, 0.36, 0.5, 0.36, -0.36, 0.72, 0.84, -0.48, 0.72, 0.84, 0.48).quad(-0.7, 0.36, -0.36, -0.7, 0.36, 0.36, -0.86, 0.84, 0.48, -0.86, 0.84, -0.48).rod(0.5, 0.4, 0.3, -1.4, 0.66, 0.4, 0.035).rod(0.5, 0.4, -0.3, -1.4, 0.66, -0.4, 0.035).rod(-0.5, 0.4, 0.3, -0.56, 0, 0.3, 0.035); p.ink(s("#5a3a28"), M.goods).slab(-0.8, 0.68, -0.44, 0.44, 0.78); p.ink(W.iron); p.at(0.84, 0.22, 0, PI / 2, () => p.at(0, 0, -0.05, 0, () => disc(p, 0, 0, 0, 0.22, 0.1, 12))); for (let i = 0; i < 6; i++) { p.ink(W.leaf, M.paint, { line: 1 }).lathe([[0.02, 0], [0.13, 0.16], [0.02, 0.4]], -0.6 + i * 0.23, 0.78, 0.16 * (i % 2 ? 1 : -1), 5, false); } });
    cat(p, 1.35, 0, 4.4, -0.7, W.orange);
  },
  art(c) {
    const { p, n } = c;
    backWall(c, s("#dcc9a0"), M.plaster, [], W.cream);
    roomShell(c, { side: s("#cbb78f"), stuff: M.plaster, floor: s("#a98a66"), ground: M.plank, ceil: s("#c2ad8a"), top: "beams" });
    mural(p, -0.35, 0.5, 5.8, 3.7, n % 8, c.out);
    // The painter's planks, and the painter.
    p.ink(W.pale, M.iron); for (const x of [-2.6, 0.5]) for (const z of [0.7, 1.5]) p.rod(x, 0, z, x, 1.32, z, 0.05); for (const x of [-2.6, 0.5]) p.rod(x, 0.5, 0.7, x, 0.5, 1.5, 0.035).rod(x, 0.2, 0.7, x, 1.2, 1.5, 0.03); p.rod(-2.6, 0.3, 1.5, 0.5, 1.2, 1.5, 0.03); p.ink(W.wood, M.plank).box(-3.0, 0.9, 1.3, 1.4, 0.6, 1.6, "");
    someone(c, -0.85, 1.4, 1.12, PI - 0.5, 7, 0); [W.red, W.teal, W.mustard].forEach((k, i) => bucket(p, -2.5 + i * 0.52, 1.4, 1.2, W.steel, 0.62, k)); ladder(p, [1.45, 0, 1.9], [1.05, 1.9, 1.1], 0.5, W.pale, 0.9);
    easel(p, 2.7, 2.9, -0.42, 1.5, 1.7, n); stool(p, 1.55, 3.7, 0.66, W.crimson); someone(c, 1.5, 0, 3.72, 2.3, 10, 1);
    // A truck panel waiting for its last coat.
    p.at(-3.45, 0, 3.2, 0.95, () => { p.ink(W.crimson).box(-0.95, 0.95, 0.1, 1.9, -0.05, 0.05, ""); p.ink(W.mustard).box(-0.86, 0.86, 0.2, 0.28, 0.05, 0.07, "b").box(-0.86, 0.86, 1.72, 1.8, 0.05, 0.07, "b"); p.ink(W.teal); disc(p, 0, 1.0, 0.05, 0.56, 0.02, 16); p.ink(W.cream); p.plate(star(0, 1.0, 0.5, 8).slice(0, 16), 0.07, 0.09); p.ink(W.orange); disc(p, 0, 1.0, 0.09, 0.2, 0.02, 12); for (const a of [-1, 1]) for (const b of [-1, 1]) { p.ink(W.leaf); p.plate([[a * 0.76, 1 + b * 0.62], [a * 0.5, 1 + b * 0.56], [a * 0.72, 1 + b * 0.36]], 0.05, 0.07, true); } });
    // Paint everywhere, as it should be.
    const splash = [W.red, W.teal, W.mustard, W.indigo, W.orange, W.leaf]; for (let i = 0; i < 16; i++) { const x = -2.6 + ((i * 47) % 60) / 10.5, z = 3.9 + ((i * 29) % 20) / 10; p.ink(splash[i % 6]!, M.tin, { line: 0 }).lathe([[0.06 + ((i * 13) % 9) / 50, 0.012], [0.01, 0.016]], x, 0, z, 9, false); }
    splash.forEach((k, i) => bucket(p, -1.6 + i * 0.5 + 0.12 * (i % 2), 0, 4.9 + 0.3 * sin(i * 2.4), i % 2 ? W.steel : W.cream, 0.74, k)); p.ink(W.pale, M.iron); for (let i = 0; i < 4; i++) p.rod(0.9 + i * 0.05, 0.2, 5.0, 1.0 + i * 0.12, 0.92, 4.9 - 0.05 * i, 0.022);
    hang(p, 0.5, 3.9, 3.7, "tube", W.teal, W.cream); hang(p, -3.2, 3.0, 1.9, "bulb"); shelf(p, 3.3, 2.4, 1.2, 0.5); vase(p, 3.0, 2.48, 0.3, W.teal, 0.8); vase(p, 3.5, 2.48, 0.3, W.crimson, 0.66); picture(p, 3.3, 1.6, 0.02, 0.8, 0.9, n + 8, W.brass);
  },
  spare(c) {
    const { p, n } = c, paint = [s("#b89f86"), s("#8f9a8e"), s("#a88f9a")][n % 3]!;
    backWall(c, paint, M.plaster, [{ kind: "flat", x: n % 2 ? 1.8 : -1.8, w: 1.5, foot: 1.4, spring: 3.3, rise: 0, style: "wood", paint: W.dark }], W.cream);
    roomShell(c, { side: paint, stuff: M.plaster, floor: s("#8a6a4c"), ground: M.plank, ceil: s("#7a6552"), top: "beams" });
    const e = n % 2 ? -1 : 1;
    if (n % 2) {
      // Half painted: somebody has started and gone for tea.
      c.shell.ink(W.teal, M.paint, { line: 1 }).face(-4, 0.2, 1.0, 3.7, 0.03).quad(0.2, 1.0, 0.03, 0.9, 1.4, 0.03, 0.5, 2.3, 0.03, 0.2, 3.7, 0.03).quad(0.2, 2.6, 0.03, 0.62, 2.4, 0.03, 1.1, 3.3, 0.03, 0.2, 3.7, 0.03);
      p.ink(W.teal, M.paint, { line: 1 }).box(0.94, 1.0, 1.3, 1.36, 0.03, 0.05, "b"); p.ink(W.steel, M.iron).rod(-0.4, 0.1, 1.5, -0.7, 2.7, 0.2, 0.03); p.ink(W.white, M.cloth); tube(p, [-1.1, 2.76, 0.2], [-0.3, 2.76, 0.2], 0.13, 0.13, 9);
      ladder(p, [-2.4, 0, 2.2], [-2.1, 2.9, 1.3], 0.6, W.pale); ladder(p, [-2.4, 0, 0.7], [-2.1, 2.9, 1.3], 0.6, W.pale); p.ink(W.wood, M.plank); box(p, -2.1, 2.9, 1.3, 0.8, 0.07, 0.5); bucket(p, -2.1, 2.97, 1.3, W.steel, 0.6, W.teal);
      // Rolled mattress, a trunk with a transistor radio, and the first plant.
      p.ink(W.cream, M.cloth, { phase: 1 }); tube(p, [2.0, 0.44, 1.2], [3.6, 0.44, 1.2], 0.44, 0.44, 13); p.ink(W.crimson); tube(p, [2.36, 0.44, 1.2], [2.46, 0.44, 1.2], 0.46, 0.46, 13); tube(p, [3.1, 0.44, 1.2], [3.2, 0.44, 1.2], 0.46, 0.46, 13);
      p.ink(s("#3f6f8a")).box(1.5, 3.3, 0, 0.8, 3.0, 4.0, ""); p.ink(W.steel, M.iron).box(1.46, 3.34, 0.56, 0.62, 2.96, 4.04, "b").box(1.9, 2.0, 0, 0.82, 4.0, 4.05, "b").box(2.8, 2.9, 0, 0.82, 4.0, 4.05, "b"); p.ink(W.crimson); box(p, 2.2, 0.8, 3.5, 0.8, 0.46, 0.26); p.ink(W.cream, M.paint, { line: 1 }); disc(p, 2.02, 1.03, 3.64, 0.15, 0.02, 11); p.ink(W.iron, M.iron).rod(2.5, 1.26, 3.5, 2.8, 1.9, 3.5, 0.016); plant(p, 2.94, 0.8, 3.5, 0.9, "broad", W.clay, n);
      p.ink(W.paper, M.tin, { line: 1 }).slab(-3.2, 1.0, 2.6, 4.6, 0.02); [W.teal, W.cream].forEach((k, i) => bucket(p, -0.7 + i * 0.6, 0, 3.6 + i * 0.4, W.steel, 0.76, k)); p.ink(W.teal, M.tin, { line: 0 }); for (const [x, z, q] of [[-1.6, 3.4, 0.2], [-1.2, 3.9, 0.1], [0.4, 3.0, 0.14], [-2.4, 4.1, 0.12]] as const) p.lathe([[q, 0.022], [0.01, 0.026]], x, 0, z, 9, false);
      hang(p, 0.5, 3.0, 3.0, "bulb"); cat(p, 3.0, 0, 4.9, -0.4, W.cream, true);
      return;
    }
    door(p, e * 2.4, W.dark, W.cream); ladder(p, [e * -0.2, 0, 2.4], [e * 0.1, 3.0, 1.5], 0.6, W.pale); ladder(p, [e * -0.2, 0, 0.9], [e * 0.1, 3.0, 1.5], 0.6, W.pale);
    // A chair under a sheet keeps its shape and its secret.
    p.ink(W.white, M.cloth).lathe([[0.95, 0], [0.8, 0.3], [0.68, 0.78], [0.5, 0.86], [0.42, 1.6], [0.3, 1.86], [0.02, 1.92]], e * -2.6, 0, 2.6, 13, true); carton(p, e * 2.7, 0, 3.6, 0.92, 0.2); carton(p, e * 2.6, 0.92, 3.6, 0.7, -0.24, s("#a87848")); carton(p, e * 1.6, 0, 4.4, 0.74, 0.6);
    bucket(p, e * 0.7, 0, 3.9, W.steel, 0.8, W.cream); p.ink(W.pale, M.iron).rod(e * 0.7, 0.3, 3.9, e * 1.0, 1.3, 3.7, 0.03); p.ink(W.paper, M.tin, { line: 1 }).slab(e < 0 ? -1.6 : -2.2, e < 0 ? 2.2 : 1.6, 4.2, 5.6, 0.02); hang(p, 0.3, 3.0, 3.0, "bulb"); picture(p, e * -2.7, 3.0, 0.02, 0.9, 0.6, n);
  },
};
