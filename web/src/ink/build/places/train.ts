import { C, M, PI, ball, circle, cos, sin, tube, type Press, type Pt } from "./kit";

/** The Mountain Line's rolling stock. Everything faces +x and stands on rails at y = 0. */
const GREEN = C.green, GOLD = C.brass;
/** A pair of wheels with an axle, seen from both sides. */
function axle(p: Press, x: number, r: number, paint: string, spokes: number) {
  const n = 14, ring = (k: number) => Array.from({ length: n + 1 }, (_, i): Pt => { const a = PI - (2 * PI * i) / n; return [cos(a) * r * k, r + sin(a) * r * k]; });
  for (const yaw of [0, PI]) p.at(x, 0, 0, yaw, () => {
    p.ink(C.steel, M.iron); tube(p, [0, r, 0.66], [0, r, 0.86], r, r, n, false);
    p.ink(C.ink, M.paint, { hollow: 0.4 }).plate(circle(0, r, r * 0.95, n), 0.66, 0.7);
    p.ink(C.steel, M.iron).ribbon(ring(0.88), ring(1), 0.86); p.ink(paint).ribbon(ring(0.74), ring(0.88), 0.86);
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI + 0.2, c = cos(a), q = sin(a), t = r * 0.055; p.quad(q * t, r - c * t, 0.84, c * r * 0.78 + q * t, r + q * r * 0.78 - c * t, 0.84, c * r * 0.78 - q * t, r + q * r * 0.78 + c * t, 0.84, -q * t, r + c * t, 0.84); }
    p.plate(circle(0, r, r * 0.2, 9), 0.8, 0.94);
  });
  p.ink(C.ink, M.iron).rod(x, r, -0.8, x, r, 0.8, 0.09);
}
/** A curved roof along x. */
function hood(p: Press, x0: number, x1: number, w: number, y: number, rise: number, paint: string, trim: string) {
  const n = 7, at = (i: number): Pt => { const a = PI * (1 - i / n); return [cos(a) * w, y + sin(a) * rise]; };
  p.ink(paint, M.paint);
  for (let i = 0; i < n; i++) { const [a, b] = at(i), [u, v] = at(i + 1); p.quad(x0, v, u, x0, b, a, x1, b, a, x1, v, u); }
  for (const [x, yaw] of [[x1, PI / 2], [x0, -PI / 2]] as const) p.at(x, 0, 0, yaw, () => p.ink(trim).flat([...Array.from({ length: n + 1 }, (_, i) => at(i))], 0));
}
export function engine(p: Press) {
  p.ink(C.ink, M.iron).box(-4.6, 4.2, 0.95, 1.4, -1.15, 1.15, "");
  p.ink(C.red).box(4.2, 4.46, 0.7, 1.5, -1.5, 1.5, "").box(-4.86, -4.6, 0.7, 1.5, -1.5, 1.5, "");
  for (const z of [-1, 1]) for (const [a, b] of [[4.46, 4.92], [-4.86, -5.32]] as const) { p.ink(C.ink, M.iron); tube(p, [a, 1.1, z], [b, 1.1, z], 0.11, 0.11, 6); p.ink(C.steel, M.iron); tube(p, [b, 1.1, z], [b + (b > 0 ? 0.08 : -0.08), 1.1, z], 0.3, 0.3, 9); }
  // Bars that sweep goats off the line.
  p.ink(C.red, M.iron); for (let i = -4; i <= 4; i++) p.rod(4.5, 0.9, i * 0.32, 5.25 - Math.abs(i) * 0.12, 0.16, i * 0.32, 0.055); p.rod(4.78, 0.16, -1.3, 5.25, 0.16, 0, 0.06).rod(4.78, 0.16, 1.3, 5.25, 0.16, 0, 0.06);
  // Boiler, smokebox and its door.
  p.ink(GREEN); tube(p, [-1.4, 2.42, 0], [2.85, 2.42, 0], 1, 1, 14, false);
  p.ink(C.ink); tube(p, [2.85, 2.42, 0], [4.1, 2.42, 0], 1.03, 1.03, 14);
  p.ink(GOLD); for (const x of [-0.3, 0.9, 2.1, 2.82]) tube(p, [x, 2.42, 0], [x + 0.1, 2.42, 0], 1.04, 1.04, 14);
  p.at(4.1, 2.42, 0, PI / 2, () => { p.ink(C.ink, M.iron).plate(circle(0, 0, 0.78, 14), 0, 0.12); p.ink(GOLD).plate(circle(0, 0, 0.24, 10), 0.1, 0.2); p.ink(C.steel, M.iron).box(-0.7, 0.7, -0.05, 0.05, 0.12, 0.2, "b"); p.ink(C.crimson).box(-0.62, 0.62, 0.98, 1.3, -0.1, 0.02, "b"); });
  // Lamp, chimney, domes and whistle.
  p.ink(GOLD).box(4.02, 4.42, 3.42, 3.98, -0.28, 0.28, ""); p.at(4.42, 3.7, 0, PI / 2, () => p.ink(C.glow, M.lamp, { phase: 8 }).plate(circle(0, 0, 0.23, 10), 0, 0.06));
  p.ink(C.ink, M.iron).lathe([[0.44, 3.3], [0.32, 3.52], [0.28, 4.6]], 3.45, 0, 0, 11, true); p.ink(GOLD).lathe([[0.3, 4.55], [0.44, 4.82], [0.5, 5.12], [0.4, 5.14], [0.32, 4.9]], 3.45, 0, 0, 11, true);
  p.ink(GOLD).lathe([[0.62, 3.25], [0.52, 3.46], [0.5, 3.9], [0.3, 4.16], [0.02, 4.22]], 1.5, 0, 0, 11, true);
  p.ink(GREEN).lathe([[0.5, 3.3], [0.42, 3.8], [0.24, 3.98], [0.02, 4.02]], -0.1, 0, 0, 9, true); p.ink(GOLD, M.iron).rod(-1.05, 3.3, 0.24, -1.05, 4.2, 0.24, 0.06);
  // Side tanks with gold lining.
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
    const e = yaw ? -1 : 1, a = e > 0 ? -1.45 : -2.3, b = a + 3.75;
    p.ink(GREEN).box(a, b, 1.4, 3.02, 0.72, 1.55, "b"); p.ink(GOLD);
    for (const [u, v, s, t] of [[a + 0.2, b - 0.2, 1.62, 1.68], [a + 0.2, b - 0.2, 2.74, 2.8], [a + 0.2, a + 0.26, 1.62, 2.8], [b - 0.26, b - 0.2, 1.62, 2.8]] as const) p.box(u, v, s, t, 1.55, 1.58, "b");
    p.plate(circle((a + b) / 2, 2.21, 0.36, 12), 1.55, 1.6); p.ink(C.crimson).plate(circle((a + b) / 2, 2.21, 0.24, 10), 1.6, 1.63);
    // Cylinder and rods.
    const x = (k: number) => e * k; p.ink(GREEN); tube(p, [x(2.75), 0.98, 1.36], [x(3.85), 0.98, 1.36], 0.38, 0.38, 10); p.ink(GOLD); tube(p, [x(3.85), 0.98, 1.36], [x(3.93), 0.98, 1.36], 0.4, 0.4, 10);
    p.ink(C.steel, M.iron).box(Math.min(x(-2.3), x(2.1)), Math.max(x(-2.3), x(2.1)), 0.62, 0.78, 1.14, 1.24, "").rod(x(2.8), 0.98, 1.36, x(-0.1), 0.72, 1.3, 0.07);
  });
  for (const x of [-2.3, -0.1, 2.1]) axle(p, x, 0.8, C.red, 8);
  // Cab: open sides, a bent roof and the fire inside.
  p.ink(GREEN).box(-4.5, -1.4, 1.4, 2.55, -1.55, 1.55, "u"); p.ink(C.ink, M.paint, { hollow: 0.5 }).slab(-4.4, -1.5, -1.45, 1.45, 2.5);
  p.ink(GREEN).box(-1.7, -1.4, 2.5, 4.02, -1.55, 1.55, "").box(-4.5, -4.3, 2.5, 4.02, -1.55, 1.55, ""); p.ink(GOLD); for (const z of [-1.57, 1.57]) p.box(-4.5, -1.4, 2.5, 2.58, z - 0.03, z + 0.03, "");
  p.at(-1.4, 0, 0, PI / 2, () => { for (const z of [-0.85, 0.85]) { p.ink(GOLD).plate(circle(z, 3.5, 0.32, 10), 0, 0.05); p.ink(C.deep, M.glass, { phase: 66 }).flat(circle(z, 3.5, 0.24, 10), 0.07); } });
  p.at(-1.7, 0, 0, -PI / 2, () => p.ink(C.amber, M.lamp, { phase: 8 }).flat(circle(0, 2.75, 0.3, 9), 0.02));
  hood(p, -4.95, -1.0, 1.8, 4.0, 0.62, C.cream, GREEN);
  p.ink(C.ink, M.goods, { phase: 40 }).lathe([[1.1, 0], [0.8, 0.45], [0.02, 0.7]], -4.0, 2.5, 0, 9, true);
}
/** A coach with open ends. Two liveries. */
export function coach(p: Press, k: number) {
  const L = 5.6, B = 4.55, W = 1.6, low = k ? C.teal : C.crimson, n = 6;
  p.ink(C.ink, M.iron).box(-L, L, 0.85, 1.12, -1.35, 1.35, ""); p.ink(C.wood, M.plank).slab(-L, L, -1.45, 1.45, 1.14);
  p.ink(low, M.plank).box(-B, B, 1.14, 2.35, -W, W, "ud"); p.ink(C.cream, M.plank).box(-B, B, 2.35, 3.95, -W, W, "ud");
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
    for (let i = 0; i < n; i++) {
      const x = -B + 0.75 + (i + 0.5) * ((2 * B - 1.5) / n), w = 0.5;
      p.ink(C.wood).box(x - w - 0.09, x + w + 0.09, 2.44, 3.66, W, W + 0.06, "b"); p.ink(low, M.glass, { phase: [31, 66, 101, 136, 171, 206][(i + k) % 6]! }).quad(x - w, 2.53, W + 0.07, x + w, 2.53, W + 0.07, x + w, 3.57, W + 0.07, x - w, 3.57, W + 0.07, [0, 0, 1, 0, 1, 2, 0, 2]);
    }
    p.ink(C.brass); for (const y of [1.36, 2.3]) p.box(-B, B, y, y + 0.06, W, W + 0.03, "b"); p.box(-B, B, 3.78, 3.86, W, W + 0.05, "b");
    p.plate(circle(0, 1.84, 0.27, 12), W, W + 0.05);
  });
  for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => {
    // The end balcony, where the porter stands and the children lean out.
    p.ink(low, M.plank).face(-0.5, 0.5, 1.2, 3.4, B + 0.03); p.ink(C.cream, M.glass, { phase: 101 }).face(-0.34, 0.34, 2.4, 3.2, B + 0.06);
    p.ink(C.ink, M.iron); for (const x of [-1.42, 1.42]) p.rod(x, 1.12, L - 0.08, x, 4.0, L - 0.08, 0.05); p.box(-1.45, -0.5, 2.05, 2.13, L - 0.12, L - 0.04, "").box(0.5, 1.45, 2.05, 2.13, L - 0.12, L - 0.04, "");
    for (let i = 0; i < 8; i++) { const x = i < 4 ? -1.4 + i * 0.28 : 0.56 + (i - 4) * 0.28; p.rod(x, 1.14, L - 0.08, x, 2.08, L - 0.08, 0.025); }
    for (const x of [-0.95, 0.95]) { p.ink(C.ink, M.iron).rod(x, 0.98, L, x, 0.98, L + 0.34, 0.08); }
  });
  hood(p, -L - 0.1, L + 0.1, W + 0.22, 3.92, 0.72, C.rock, C.wood);
  p.ink(C.ink, M.iron); for (const x of [-3, 0, 3]) p.lathe([[0.16, 0], [0.16, 0.24], [0.28, 0.28], [0.02, 0.42]], x, 4.6, 0, 7, false);
  for (const e of [-1, 1]) { p.ink(C.ink, M.iron).box(e * 3.3 - 1.1, e * 3.3 + 1.1, 0.42, 0.72, -1.05, 1.05, ""); for (const q of [-0.72, 0.72]) axle(p, e * 3.3 + q, 0.5, C.steel, 5); }
}
/** The guard's van at the end, with luggage on its roof. */
export function van(p: Press) {
  coach(p, 1);
  for (const [x, z, w, h, paint] of [[-2.6, 0, 1.3, 0.55, C.wood], [-1.1, 0.3, 1, 0.7, C.wine], [0.5, -0.2, 1.5, 0.5, C.indigo], [2.2, 0.1, 1.2, 0.8, C.wood], [3.3, -0.2, 0.7, 0.5, C.mustard]] as const) p.ink(paint, M.plank).box(x - w / 2, x + w / 2, 4.55, 4.62 + h, z - 0.45, z + 0.45, "d");
  p.ink(C.hay, M.cloth); ball(p, 1.45, 4.9, 0.3, 0.42, 0.34, 8);
}
/** An open wagon with cedar trunks or sacks. */
export function wagon(p: Press, k: number) {
  p.ink(C.ink, M.iron).box(-3.4, 3.4, 0.75, 1.02, -1.2, 1.2, ""); p.ink(k ? C.rust : C.slate, M.plank).box(-3.4, 3.4, 1.02, 2.1, -1.45, 1.45, "u"); p.ink(C.bark, M.plank, { hollow: 0.4 }).slab(-3.3, 3.3, -1.35, 1.35, 1.7);
  p.ink(C.ink, M.iron); for (const x of [-3.3, -1.1, 1.1, 3.3]) for (const z of [-1.5, 1.5]) p.box(x - 0.07, x + 0.07, 0.9, 2.2, z - 0.05, z + 0.05, "");
  if (k) for (const [y, z] of [[2, -0.95], [2, 0], [2, 0.95], [2.75, -0.48], [2.75, 0.48], [3.4, 0]] as const) { p.ink(C.wood, M.plank); tube(p, [-3.9, y, z], [3.9, y + 0.05, z], 0.44, 0.4, 8); }
  else for (let i = 0; i < 9; i++) { p.ink(i % 3 ? C.hay : C.sand, M.cloth); ball(p, -2.6 + (i % 5) * 1.3, i < 5 ? 2.1 : 2.75, (i % 2 ? 0.5 : -0.5) * sin(i * 2 + 1) , 0.78, 0.44, 8); }
  for (const x of [-2.1, 2.1]) axle(p, x, 0.52, C.steel, 6);
}
