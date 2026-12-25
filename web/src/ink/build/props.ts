import { seen } from "../palette";
import { M, Press, hole, wall, type Pt } from "./press";
import { PAINTS, iron, lantern } from "./facade";
import { goat } from "./places/farm";
import { tuft } from "./genesis/kit";

/** Street furniture, printed once and stamped many times. Each model stands at the origin and faces +z. */
const s = seen;
const green = s("#2f6b5c"), glow = s("#ffcf7a"), wood = s("#8a5636"), cream = s("#f0dcb4"), clay = s("#b8593f"), leaf = [s("#6f8a3a"), s("#4c6e35"), s("#93994a")], red = s("#c93c3e"), mustard = s("#e3a02f"), marigold = s("#e07b28"), earth = s("#5d4636"), teal = s("#2e7a78");

/** Cast-iron street lamp: a fluted post, a scrolled arm on each side and hanging lanterns. */
export const lamppost = (p: Press) => {
  p.ink(green, M.paint, { line: 2 });
  p.lathe([[0.46, 0], [0.46, 0.3], [0.34, 0.42], [0.3, 1.1], [0.4, 1.22], [0.22, 1.45], [0.15, 1.7], [0.12, 6.6], [0.2, 6.8], [0.1, 7.0], [0.08, 8.2], [0.16, 8.35], [0.03, 8.9]], 0, 0, 0, 9, true);
  for (const e of [-1, 1]) {
    let last: Pt = [0, 7.5];
    for (let i = 1; i <= 7; i++) { const a = (i / 7) * Math.PI * 0.62, q: Pt = [e * 2.2 * Math.sin(a) * (0.55 + 0.45 * (i / 7)), 7.5 + 0.95 * Math.sin(a * 1.45)]; p.ink(green).rod(last[0], last[1], 0, q[0], q[1], 0, 0.07); last = q; }
    p.ink(green).rod(0, 6.9, 0, last[0] * 0.55, 7.95, 0, 0.045);
    lantern(p, last[0], last[1] - 1.35, 0, 1.9, glow, 0.3);
  }
};
/** The same post from across the street: the outline and the two lights. */
export const lampFar = (p: Press) => {
  p.ink(green, M.paint, { line: 1 }).lathe([[0.42, 0], [0.32, 1.1], [0.13, 1.7], [0.1, 8.8]], 0, 0, 0, 5, true);
  for (const e of [-1, 1]) {
    p.ink(green, M.paint, { line: 1 }).rod(0, 7.7, 0, e * 1.5, 8.45, 0, 0.07).rod(e * 1.5, 8.45, 0, e * 2.05, 8.1, 0, 0.07);
    p.ink(glow, M.lamp, { glow: 1, phase: 9 }).lathe([[0.16, 6.35], [0.42, 6.8], [0.46, 7.5], [0.12, 8.0]], e * 2.05, 0, 0, 5, true);
  }
};
export const signalFar = (p: Press) => {
  p.ink(green, M.paint, { line: 1 }).lathe([[0.3, 0], [0.13, 0.8], [0.11, 4.5]], 0, 0, 0, 5, true);
  p.ink(s("#26282d")).box(-0.42, 0.42, 4.5, 7.1, -0.34, 0.34, "");
  for (const z of [0.36, -0.36]) p.ink(s("#d8432f"), M.lamp).box(-0.26, 0.26, 6.29, 6.81, Math.min(z, 0), Math.max(z, 0), z > 0 ? "lrudb" : "lrudf");
};
/** Traffic signal on an old iron post. */
export const signal = (p: Press) => {
  p.ink(green).lathe([[0.34, 0], [0.34, 0.24], [0.2, 0.5], [0.12, 0.8], [0.11, 4.4], [0.2, 4.55]], 0, 0, 0, 8, true);
  p.ink(s("#26282d")).box(-0.42, 0.42, 4.5, 7.1, -0.34, 0.34, "");
  p.ink(green).lathe([[0.55, 7.1], [0.2, 7.5], [0.05, 7.9]], 0, 0, 0, 8, true);
  ([["#d8432f", 6.55], ["#5a3c1a", 5.8], ["#1f4a3c", 5.05]] as const).forEach(([c, y]) => {
    for (const yaw of [0, Math.PI]) p.at(0, 0, 0, yaw, () => {
      const disc: Pt[] = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * 6.2832) * 0.27, y + Math.sin((i / 12) * 6.2832) * 0.27]);
      p.ink(s(c), c === "#d8432f" ? M.lamp : M.paint).plate(disc, 0.34, 0.38);
      p.ink(s("#26282d")).box(-0.34, 0.34, y + 0.28, y + 0.36, 0.34, 0.74, "b");
    });
  });
};
/** One pointed leaf, folded along its middle. It starts at (x, y, z), points along (dx, dy, dz) and shows both sides. */
const blade = (p: Press, x: number, y: number, z: number, dx: number, dy: number, dz: number, wide: number, sag: number) => {
  const l = Math.hypot(dx, dz) || 1, u = (-dz / l) * wide, v = (dx / l) * wide, m = 0.45, lift = Math.hypot(dx, dy, dz) * 0.07;
  const a = [x + dx * m + u, y + dy * m + lift, z + dz * m + v] as const, b = [x + dx * m - u, y + dy * m + lift, z + dz * m - v] as const, tip = [x + dx, y + dy - sag, z + dz] as const;
  p.quad(x, y, z, ...a, ...tip, ...b).quad(x, y, z, ...b, ...tip, ...a);
};
/** A plant of single leaves in rings, the low ones wide and hanging, the high ones upright. r is how far it reaches. */
const plant = (p: Press, x: number, y: number, z: number, r: number, k: number, stiff = false) => {
  for (let i = 0; i < (stiff ? 9 : 14); i++) {
    const ring = stiff ? 1 : i < 7 ? 0 : i < 12 ? 1 : 2, a = k * 1.7 + i * 2.39996, reach = r * (stiff ? 0.34 : [0.95, 0.72, 0.36][ring]!), rise = r * (stiff ? 1.75 + 0.5 * Math.sin(i * 5) : [0.42, 1, 1.4][ring]!);
    p.ink(leaf[(i + k) % 3]!, M.paint, { line: 1 });
    blade(p, x + Math.sin(a) * 0.05, y, z + Math.cos(a) * 0.05, Math.sin(a) * reach, rise, Math.cos(a) * reach, r * (stiff ? 0.13 : 0.25), stiff ? 0 : r * [0.3, 0.16, 0][ring]!);
  }
};
/** A flower head of six petals that looks up and outwards. */
const bloom = (p: Press, x: number, y: number, z: number, ax: number, az: number, r: number, k: number, paint: string) => {
  p.ink(paint, M.bloom, { line: 1 });
  tuft(p, x, y, z, [ax, 1.1, az], r, k, 12, 0.7);
};

/** Glazed box for flowers. Plant it with fillBox from ink/nature/garden.ts, so that what grows in it moves in the wind. */
export const planter = (p: Press) => {
  p.ink(s("#c98d6c"), M.block).box(-1.3, 1.3, 0, 0.72, -0.6, 0.6, "u");
  p.ink(cream).box(-1.42, 1.42, 0.72, 0.88, -0.72, 0.72, "d");
  // Three glazed panels on each long side.
  for (const x of [-0.84, 0, 0.84]) for (const yaw of [0, Math.PI]) p.at(x, 0, 0, yaw, () => {
    p.ink(teal).box(-0.34, 0.34, 0.14, 0.6, 0.6, 0.635, "b");
    p.ink(mustard, M.paint, { line: 1 }).plate([[0, 0.2], [0.2, 0.37], [0, 0.54], [-0.2, 0.37]], 0.635, 0.655);
  });
  p.ink(earth).box(-1.26, 1.26, 0.87, 0.92, -0.56, 0.56, "d");
};
/** One pot plant, in terracotta or glazed. */
export const pot = (p: Press, i = 0, x = 0, z = 0, k = 0.7) => {
  p.ink(i % 2 ? teal : clay).lathe([[0.2 * k, 0], [0.42 * k, 0.5 * k], [0.36 * k, 0.8 * k], [0.46 * k, 0.88 * k], [0.44 * k, 0.98 * k]], x, 0, z, 9, true);
  p.ink(earth).lathe([[0.4 * k, 0.9 * k], [0.02, 0.93 * k]], x, 0, z, 9, false);
  plant(p, x, 0.9 * k, z, 0.66 * k, i + 1, i % 3 === 2);
  if (i % 3 === 1) for (let j = 0; j < 6; j++) {
    const a = j * 2.1 + i, o = j ? 0.4 : 0.02;
    bloom(p, x + Math.sin(a) * o * k, (1.72 + (j % 3) * 0.13) * k, z + Math.cos(a) * o * k, Math.sin(a), Math.cos(a), 0.2 * k, j + i * 5, j % 3 ? marigold : mustard);
  }
};
export const pots = (p: Press) => ([[-0.55, 0.1, 0.62], [0.3, -0.2, 0.78], [0.72, 0.36, 0.5]] as const).forEach(([x, z, k], i) => pot(p, i, x, z, k));
export const bench = (p: Press) => {
  p.ink(green, M.iron);
  for (const e of [-1, 1]) { p.box(e * 1.25 - 0.06, e * 1.25 + 0.06, 0, 0.62, -0.45, 0.5, "d").box(e * 1.25 - 0.06, e * 1.25 + 0.06, 0.62, 1.32, -0.5, -0.36, "d").box(e * 1.25 - 0.06, e * 1.25 + 0.06, 0.9, 1.0, -0.4, 0.48, ""); }
  p.ink(wood, M.plank);
  for (let i = 0; i < 4; i++) p.box(-1.45, 1.45, 0.62, 0.7, -0.34 + i * 0.22, -0.18 + i * 0.22, "");
  for (let i = 0; i < 3; i++) p.box(-1.45, 1.45, 0.82 + i * 0.2, 0.96 + i * 0.2, -0.46, -0.38, "");
};
export const bin = (p: Press) => {
  p.ink(green, M.slat).lathe([[0.3, 0.1], [0.4, 1.05]], 0, 0, 0, 10, true);
  p.ink(iron).lathe([[0.44, 1.02], [0.46, 1.14], [0.36, 1.18]], 0, 0, 0, 10, true);
};
export const bollard = (p: Press) => {
  for (const x of [0]) p.ink(green).lathe([[0.17, 0], [0.17, 0.14], [0.1, 0.24], [0.09, 0.86], [0.16, 0.94], [0.14, 1.12], [0.03, 1.24]], x, 0, 0, 8, true);
  p.ink(cream).lathe([[0.125, 0.62], [0.125, 0.8]], 0, 0, 0, 8, true);
};
/** Paan and cold drinks stall with a striped canopy. */
export const kiosk = (p: Press, teal = s("#2e7a78"), red = s("#c93c3e")) => {
  p.ink(teal, M.plank).box(-1.9, 1.9, 0, 1.15, -1.2, 1.1, "d");
  p.ink(cream).box(-2.0, 2.0, 1.15, 1.28, -1.3, 1.35, "");
  p.ink(s("#d9973f"), M.room, { phase: 17 }).face(-1.9, 1.9, 1.28, 3.1, -1.1);
  p.ink(teal, M.plank).box(-2, -1.86, 1.28, 3.3, -1.2, 1.0, "du").box(1.86, 2, 1.28, 3.3, -1.2, 1.0, "du").box(-2, 2, 1.28, 3.3, -1.26, -1.14, "du");
  const c = [red, cream];
  for (let i = 0; i < 8; i++) { const a = -2.3 + i * 0.575; p.ink(c[i % 2]!, M.cloth).quad(a, 3.0, 1.9, a + 0.575, 3.0, 1.9, a + 0.575, 3.75, -0.2, a, 3.75, -0.2).quad(a + 0.575, 3.0, 1.9, a, 3.0, 1.9, a, 3.74, -0.2, a + 0.575, 3.74, -0.2).quad(a, 2.72, 1.92, a + 0.575, 2.72, 1.92, a + 0.575, 3.0, 1.9, a, 3.0, 1.9).quad(a, 3.75, -0.2, a + 0.575, 3.75, -0.2, a + 0.575, 3.3, -1.5, a, 3.3, -1.5); }
  for (let i = 0; i < 9; i++) p.ink([s("#d9702f"), s("#8a9a3a"), red, mustard][i % 4]!).lathe([[0.08, 0], [0.09, 0.3], [0.04, 0.42], [0.04, 0.5]], -1.6 + i * 0.4, 1.28, 0.9, 6, true);
  lantern(p, 0, 2.2, 0.6, 0.9, glow, 0.6);
};
export const crate = (p: Press, i = 0) => {
  p.ink(wood, M.plank).box(-0.48, 0.48, 0, 0.6, -0.36, 0.36, "ud");
  p.ink(PAINTS.goods[(i * 2) % 7]!, M.goods, { phase: i * 9 }).quad(-0.46, 0.56, 0.34, 0.46, 0.56, 0.34, 0.4, 0.72, 0, -0.4, 0.72, 0).quad(0.46, 0.56, -0.34, -0.46, 0.56, -0.34, -0.4, 0.72, 0, 0.4, 0.72, 0);
};
export const cabinet = (p: Press) => {
  p.ink(s("#5f7f74"), M.plank).box(-0.75, 0.75, 0.12, 1.75, -0.4, 0.4, "d");
  p.ink(s("#44584f")).box(-0.82, 0.82, 1.75, 1.86, -0.48, 0.48, "").box(-0.8, 0.8, 0, 0.12, -0.44, 0.44, "d");
  p.ink(mustard).plate([[-0.18, 1.1], [0.18, 1.1], [0, 1.42]], 0.4, 0.43);
};
/** A chalk board outside a cafe. */
export const sign = (p: Press) => {
  for (const e of [-1, 1]) p.at(0, 0, 0, e > 0 ? 0 : Math.PI, () => {
    p.ink(wood).quad(-0.42, 0, 0.32, 0.42, 0, 0.32, 0.42, 1.25, 0.04, -0.42, 1.25, 0.04);
    p.ink(s("#26333a")).quad(-0.34, 0.2, 0.3, 0.34, 0.2, 0.3, 0.34, 1.15, 0.09, -0.34, 1.15, 0.09);
    p.ink(cream, M.paint, { line: 0 }); for (let i = 0; i < 3; i++) p.quad(-0.24, 0.42 + i * 0.22, 0.275 - i * 0.05, 0.16 + (i % 2) * 0.08, 0.42 + i * 0.22, 0.275 - i * 0.05, 0.16 + (i % 2) * 0.08, 0.49 + i * 0.22, 0.26 - i * 0.05, -0.24, 0.49 + i * 0.22, 0.26 - i * 0.05);
  });
};
export const cone = (p: Press) => {
  ([[0, 0]] as const).forEach(([x, z]) => {
    p.ink(s("#26282d")).box(x - 0.26, x + 0.26, 0, 0.06, z - 0.26, z + 0.26, "d");
    p.ink(s("#e0602c")).lathe([[0.2, 0.06], [0.14, 0.34]], x, 0, z, 9, true).ink(cream).lathe([[0.14, 0.34], [0.1, 0.52]], x, 0, z, 9, true).ink(s("#e0602c")).lathe([[0.1, 0.52], [0.04, 0.82], [0.01, 0.84]], x, 0, z, 9, true);
  });
};
const wheel = (p: Press, x: number, y: number, z: number, r: number, w: number, spokes: number) => {
  p.ink(s("#22242a"));
  const n = 14;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; p.rod(x, y + Math.sin(a) * r, z + Math.cos(a) * r, x, y + Math.sin(b) * r, z + Math.cos(b) * r, w); }
  p.ink(iron, M.iron);
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 3.1416; p.rod(x, y + Math.sin(a) * r, z + Math.cos(a) * r, x, y - Math.sin(a) * r, z - Math.cos(a) * r, 0.018); }
};
export const bike = (p: Press, c = teal) => {
  ([[0, 0]] as const).forEach(([x, a]) => p.at(x, 0, 0, a, () => {
    wheel(p, 0, 0.5, 0.75, 0.48, 0.04, 5); wheel(p, 0, 0.5, -0.75, 0.48, 0.04, 5);
    p.ink(c, M.iron).rod(0, 0.5, -0.75, 0, 1.1, -0.35, 0.04).rod(0, 1.1, -0.35, 0, 1.15, 0.5, 0.04).rod(0, 0.42, 0.02, 0, 1.15, 0.5, 0.04).rod(0, 0.42, 0.02, 0, 1.2, -0.38, 0.04).rod(0, 0.5, 0.75, 0, 1.42, 0.48, 0.04).rod(0, 0.5, -0.75, 0, 0.42, 0.02, 0.035);
    p.ink(wood).box(-0.1, 0.1, 1.2, 1.28, -0.58, -0.28, ""); p.ink(iron, M.iron).rod(-0.32, 1.42, 0.4, 0.32, 1.42, 0.4, 0.035);
  }));
};
/** Bus stop: a small tiled pavilion with a bench. */
export const shelter = (p: Press) => {
  p.ink(cream);
  for (const x of [-2.7, 2.7]) for (const z of [-0.75, 0.75]) p.lathe([[0.2, 0], [0.2, 0.3], [0.12, 0.45], [0.11, 2.6], [0.2, 2.8]], x, 0, z, 8, true);
  const holes = [-1, 0, 1].map((i) => hole("cusp", i * 1.8, 1.4, 1.0, 1.9, 0.7, 4));
  p.ink(teal, M.block).box(-2.7, 2.7, 0, 1.0, -0.92, -0.78, "ud");
  p.ink(cream); wall(p, -2.7, 2.7, 1.0, 2.9, holes, -0.78);
  p.at(0, 0, 0, Math.PI, () => wall(p.ink(cream), -2.7, 2.7, 1.0, 2.9, holes, 0.92));
  p.ink(wood, M.plank).box(-2.3, 2.3, 0.55, 0.68, -0.7, -0.1, "");
  p.ink(cream).box(-3.0, 3.0, 2.8, 3.05, -1.1, 1.1, "");
  p.ink(s("#c05a48"), M.tin).quad(-3.3, 3.0, 1.4, 3.3, 3.0, 1.4, 2.3, 3.8, 0, -2.3, 3.8, 0).quad(3.3, 3.0, -1.4, -3.3, 3.0, -1.4, -2.3, 3.8, 0, 2.3, 3.8, 0).quad(3.3, 3.0, 1.4, 3.3, 3.0, -1.4, 2.3, 3.8, 0, 2.3, 3.8, 0).quad(-3.3, 3.0, -1.4, -3.3, 3.0, 1.4, -2.3, 3.8, 0, -2.3, 3.8, 0);
};
export const barrel = (p: Press, c = s("#3d6f8c")) => {
  ([[0, 0]] as const).forEach(([x, z]) => p.ink(c).lathe([[0.38, 0], [0.4, 0.05], [0.38, 0.4], [0.41, 0.44], [0.38, 0.48], [0.38, 0.88], [0.41, 0.92], [0.38, 0.96], [0.38, 1.25], [0.34, 1.27], [0.01, 1.24]], x, 0, z, 11, true));
};
/** Hand cart with fruit under a patched awning. The awning hangs above the umbrellas of the people who stop at it: they reach up to 3.1. */
export const cart = (p: Press, c = [mustard, red, teal], shift = 0) => {
  wheel(p, -0.85, 0.5, 0.75, 0.5, 0.06, 4); wheel(p, 0.85, 0.5, 0.75, 0.5, 0.06, 4); wheel(p, -0.85, 0.5, -0.75, 0.5, 0.06, 4); wheel(p, 0.85, 0.5, -0.75, 0.5, 0.06, 4);
  p.ink(teal, M.plank).box(-1.0, 1.0, 0.92, 1.18, -1.4, 1.4, "");
  p.ink(red).box(-1.04, 1.04, 1.18, 1.3, -1.44, 1.44, "ud");
  for (let i = 0; i < 6; i++) p.ink(PAINTS.goods[(i * (1 + (shift % 2)) + shift) % 7]!, M.goods, { phase: i * 13 }).lathe([[0.42, 0], [0.36, 0.2], [0.18, 0.38], [0.02, 0.44]], (i % 2) * 0.9 - 0.45, 1.2, -0.95 + Math.floor(i / 2) * 0.95, 9, true);
  p.ink(wood); for (const x of [-0.95, 0.95]) for (const z of [-1.35, 1.35]) p.rod(x, 1.2, z, x, 3.38, z, 0.045);
  for (let i = 0; i < 6; i++) { const z = -1.7 + i * 0.567, e = 3.24, t = 3.72; p.ink(c[i % 3]!, M.cloth).quad(1.35, e, z + 0.567, 1.35, e, z, 0, t, z, 0, t, z + 0.567).quad(-1.35, e, z, -1.35, e, z + 0.567, 0, t, z + 0.567, 0, t, z).quad(1.35, e, z, 1.35, e, z + 0.567, 0, t - 0.01, z + 0.567, 0, t - 0.01, z).quad(-1.35, e, z + 0.567, -1.35, e, z, 0, t - 0.01, z, 0, t - 0.01, z + 0.567); }
  lantern(p, 0, 2.62, 1.2, 0.8, glow, 0.5);
};
/** Cafe table with three stools and glasses of tea. */
export const tables = (p: Press) => {
  p.ink(cream).lathe([[0.02, 0.98], [0.62, 0.98], [0.62, 1.04], [0.02, 1.04]], 0, 0, 0, 12, false);
  p.ink(iron, M.iron).lathe([[0.34, 0], [0.06, 0.1], [0.05, 0.98]], 0, 0, 0, 8, true);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4, x = Math.sin(a) * 1.05, z = Math.cos(a) * 1.05;
    p.ink([red, teal, mustard][i]!).lathe([[0.02, 0.62], [0.28, 0.62], [0.28, 0.72], [0.02, 0.74]], x, 0, z, 9, true);
    p.ink(wood); for (let k = 0; k < 3; k++) p.rod(x + Math.sin(k * 2.1) * 0.22, 0, z + Math.cos(k * 2.1) * 0.22, x + Math.sin(k * 2.1) * 0.12, 0.64, z + Math.cos(k * 2.1) * 0.12, 0.03);
    p.ink(s("#c9803f")).lathe([[0.05, 1.04], [0.07, 1.22]], x * 0.35, 0, z * 0.35, 6, true);
  }
};
/** Wooden pole that carries the overhead lines. */
export const pole = (p: Press) => {
  p.ink(s("#7d5a48"), M.plank).lathe([[0.19, 0], [0.13, 10.8]], 0, 0, 0, 8, true);
  p.ink(s("#6a4a3c")).box(-1.3, 1.3, 9.5, 9.7, -0.1, 0.1, "").box(-0.95, 0.95, 8.6, 8.78, -0.1, 0.1, "");
  p.ink(cream); for (const x of [-1.15, -0.55, 0.55, 1.15]) p.lathe([[0.06, 9.7], [0.1, 9.8], [0.05, 9.95]], x, 0, 0, 6, true);
  p.ink(s("#55645f")).lathe([[0.36, 7.0], [0.38, 7.1], [0.38, 8.1], [0.3, 8.2], [0.02, 8.24]], 0.52, 0, 0, 9, true);
};
/** Dry stone wall with whitewashed caps, as on the mountain road. */
export const dryWall = (p: Press) => {
  p.ink(s("#b07a5e"), M.block).box(-2.1, 2.1, 0, 0.95, -0.36, 0.36, "ud");
  p.ink(s("#f3e6c8")); for (let i = 0; i < 4; i++) p.box(-2.06 + i * 1.04, -2.06 + i * 1.04 + 0.94, 0.95, 1.22, -0.42, 0.42, "d");
};

/** Cut a side view, given as [z, y] points, and give it thickness across x. */
const cutout = (p: Press, o: Pt[], w: number, x = 0) => p.at(x, 0, 0, Math.PI / 2, () => {
  const q = o.map(([z, y]): Pt => [-z, y]), area = q.reduce((a, [u, v], i) => { const [U, V] = q[(i + 1) % q.length]!; return a + u * V - U * v; }, 0);
  p.plate(area < 0 ? q.reverse() : q, -w, w, true);
});
const cream2 = s("#f5e3bf"), steel = s("#aeb6b2"), dark = s("#26282d"), brass = s("#d9a441"), rope = s("#dcbf8c"), indigo = s("#3b5488"), magenta = s("#c2417a"), orange = s("#d9702f");

/** The little red motorbike that every family owns. */
export const motorbike = (p: Press, c = red) => {
  wheel(p, 0, 0.52, 0.98, 0.5, 0.075, 7); wheel(p, 0, 0.52, -0.86, 0.5, 0.075, 7);
  p.ink(c); cutout(p, [[0.62, 1.12], [0.5, 1.34], [0.05, 1.36], [-0.1, 1.16], [0.1, 1.04]], 0.19);
  cutout(p, [[0.46, 0.66], [0.98, 1.09], [1.5, 0.72], [1.4, 0.68], [0.98, 0.98], [0.54, 0.62]], 0.1); cutout(p, [[-0.3, 0.8], [-0.86, 1.12], [-1.42, 0.7], [-1.34, 0.66], [-0.86, 1.0], [-0.34, 0.7]], 0.1);
  p.ink(dark); cutout(p, [[0.06, 1.2], [0.06, 1.32], [-0.9, 1.36], [-1.08, 1.28], [-0.9, 1.2]], 0.2);
  p.ink(steel, M.iron); cutout(p, [[0.42, 0.42], [0.42, 0.92], [0.02, 0.96], [-0.14, 0.42]], 0.17);
  p.rod(0.17, 0.44, 0.3, 0.2, 0.46, -1.2, 0.06).rod(0, 0.52, 0.98, 0, 1.48, 0.62, 0.05).rod(-0.42, 1.56, 0.5, 0.42, 1.56, 0.5, 0.035).rod(-0.1, 0, -0.1, -0.1, 0.5, 0.05, 0.03);
  p.ink(cream2).lathe([[0.02, 0], [0.16, 0.02], [0.13, 0.2]], 0, 1.3, 0.72, 9, true); p.ink(red).box(-0.08, 0.08, 1.12, 1.22, -1.16, -1.1, "");
};
/** String bed with a rolled quilt, set out for customers. */
export const charpai = (p: Press) => {
  p.ink(wood, M.plank);
  for (const x of [-1.38, 1.38]) for (const z of [-0.62, 0.62]) p.lathe([[0.08, 0], [0.06, 0.14], [0.11, 0.36], [0.07, 0.6], [0.11, 0.72], [0.03, 0.8]], x, 0, z, 6, true);
  p.box(-1.38, 1.38, 0.5, 0.62, -0.68, -0.56, "lr").box(-1.38, 1.38, 0.5, 0.62, 0.56, 0.68, "lr").box(-1.44, -1.32, 0.5, 0.62, -0.56, 0.56, "fb").box(1.32, 1.44, 0.5, 0.62, -0.56, 0.56, "fb");
  p.ink(rope, M.tin).slab(-1.32, 1.32, -0.56, 0.56, 0.59);
  p.ink(magenta, M.cloth, { phase: 1 }).rod(-1.08, 0.74, -0.46, -1.08, 0.74, 0.46, 0.15);
  p.ink(indigo, M.cloth).box(0.2, 1.1, 0.6, 0.72, -0.5, 0.5, "d");
};
/** Tea stall: a brick stove, a kettle, a pan of milk and a patched canopy. */
export const chai = (p: Press) => {
  p.ink(s("#c87358"), M.brick).box(-1.9, 0.2, 0, 1.1, -0.7, 0.7, "d"); p.ink(teal, M.plank).box(0.2, 1.9, 0, 1.1, -0.7, 0.7, "d"); p.ink(cream2).box(-1.98, 1.98, 1.1, 1.2, -0.78, 0.82, "");
  p.ink(s("#ff8f38"), M.lamp, { glow: 0.8 }).face(-1.5, -0.9, 0.2, 0.62, 0.705);
  p.ink(steel, M.iron).lathe([[0.02, 0.02], [0.3, 0], [0.46, 0.26], [0.5, 0.3], [0.44, 0.3], [0.02, 0.24]], -1.2, 1.2, 0.1, 11, true);
  p.ink(cream2).lathe([[0.02, 0], [0.42, 0]].reverse() as Pt[], -1.2, 1.46, 0.1, 11, false);
  p.ink(brass, M.iron).lathe([[0.2, 0], [0.32, 0.16], [0.28, 0.42], [0.1, 0.54], [0.12, 0.6], [0.02, 0.68]], -0.35, 1.2, 0, 10, true).rod(-0.08, 1.4, 0, 0.16, 1.68, 0, 0.05).rod(-0.6, 1.72, 0, -0.1, 1.72, 0, 0.03);
  for (let i = 0; i < 8; i++) p.ink(i % 3 ? s("#c9803f") : cream2).lathe([[0.05, 0], [0.075, 0.2]], 0.5 + (i % 4) * 0.3, 1.2, i < 4 ? 0.4 : 0.05, 6, true);
  p.ink(wood, M.plank).box(-1.9, 1.9, 1.9, 1.98, -0.74, -0.4, ""); for (let i = 0; i < 9; i++) p.ink([red, brass, indigo, cream2][i % 4]!).box(-1.7 + i * 0.4, -1.42 + i * 0.4, 1.98, 2.34, -0.7, -0.46, "d");
  p.ink(wood); for (const x of [-1.9, 1.9]) { p.rod(x, 0, -0.74, x, 3.2, -0.74, 0.06).rod(x, 1.1, 0.7, x, 2.7, 1.3, 0.05); }
  const c = [orange, cream2, teal, cream2];
  for (let i = 0; i < 8; i++) { const a = -2.2 + i * 0.55; p.ink(c[i % 4]!, M.cloth).quad(a, 2.62, 1.6, a + 0.55, 2.62, 1.6, a + 0.55, 3.3, -0.9, a, 3.3, -0.9).quad(a + 0.55, 2.6, 1.6, a, 2.6, 1.6, a, 3.28, -0.9, a + 0.55, 3.28, -0.9).quad(a, 2.36, 1.62, a + 0.55, 2.36, 1.62, a + 0.55, 2.62, 1.6, a, 2.62, 1.6); }
  lantern(p, 0.9, 2.0, 0.7, 0.8, glow, 0.5);
};
/** A rack of paper kites, ready for Basant. */
export const kites = (p: Press) => {
  p.ink(wood, M.plank); for (const x of [-1.5, 1.5]) p.box(x - 0.07, x + 0.07, 0, 2.9, -0.07, 0.07, "d").rod(x, 1.6, 0, x, 0, -0.9, 0.05);
  for (const y of [0.5, 1.6, 2.8]) p.box(-1.6, 1.6, y, y + 0.09, -0.05, 0.05, "");
  const c = [red, mustard, teal, magenta, indigo, orange, cream2, green];
  for (let i = 0; i < 8; i++) {
    const x = -1.15 + (i % 4) * 0.76, y = i < 4 ? 2.2 : 1.08, r = 0.42;
    for (const [e, k] of [[-1, i], [1, i + 3]] as const) p.ink(c[k % 8]!).quad(x + (e < 0 ? -r : 0), y, 0.1, x, y - r, 0.1, x + (e < 0 ? 0 : r), e < 0 ? y - r + r : y, 0.1, x, y + r, 0.1);
    p.ink(c[(i + 5) % 8]!).plate([[x - 0.13, y - r - 0.16], [x + 0.13, y - r - 0.16], [x, y - r + 0.06]], 0.09, 0.11, true);
  }
  for (let i = 0; i < 4; i++) p.ink(c[i]!).lathe([[0.14, 0], [0.14, 0.05], [0.06, 0.08], [0.06, 0.24], [0.14, 0.27], [0.14, 0.32]], -0.9 + i * 0.6, 0, 0.5, 9, true);
};
/** Dupattas hung over a rail to catch the wind. */
export const dupattas = (p: Press) => {
  p.ink(wood); for (const x of [-1.5, 1.5]) p.rod(x, 0, -0.35, x, 2.5, 0, 0.05).rod(x, 0, 0.35, x, 2.5, 0, 0.05);
  p.rod(-1.65, 2.5, 0, 1.65, 2.5, 0, 0.05);
  const c = [magenta, mustard, teal, red, indigo, orange, s("#6f8a3a")];
  for (let i = 0; i < 7; i++) {
    const a = -1.42 + i * 0.41, b = a + 0.36, low = 0.75 + ((i * 5) % 3) * 0.22, out = 0.24 + ((i * 3) % 4) * 0.05;
    p.ink(c[i]!, M.cloth, { phase: i % 3 === 1 ? 1 : 0 });
    for (const e of [1, -1]) { const A = e > 0 ? a : b, B = e > 0 ? b : a; p.quad(A, 1.6, e * out, B, 1.6, e * out, B, 2.56, e * 0.03, A, 2.56, e * 0.03).quad(A, low, e * (out - 0.12), B, low + 0.08, e * (out - 0.06), B, 1.6, e * out, A, 1.6, e * out); }
  }
};
/** Carpets: one hung up to be admired, the rest rolled. */
export const carpets = (p: Press) => {
  p.ink(wood, M.plank); for (const x of [-1.2, 1.2]) p.box(x - 0.07, x + 0.07, 0, 2.7, -0.5, -0.36, "d"); p.box(-1.4, 1.4, 2.62, 2.74, -0.52, -0.34, "");
  p.ink(s("#9c2f34")).face(-1.05, 1.05, 0.35, 2.6, -0.32); p.ink(s("#e3bf8e")).face(-0.92, 0.92, 0.5, 2.45, -0.31); p.ink(s("#7c2530")).face(-0.8, 0.8, 0.62, 2.33, -0.3);
  for (let i = 0; i < 3; i++) { const y = 0.95 + i * 0.52; p.ink(i % 2 ? mustard : teal).plate([[-0.36, y], [0, y - 0.24], [0.36, y], [0, y + 0.24]], -0.3, -0.28); p.ink(cream2).plate([[-0.16, y], [0, y - 0.11], [0.16, y], [0, y + 0.11]], -0.28, -0.265); }
  ([[-0.8, 0.2, red], [-0.25, 0.3, indigo], [0.3, 0.2, s("#a9543f")], [0.85, 0.3, green], [0.02, 0.62, mustard]] as const).forEach(([x, y, c]) => p.ink(c, M.cloth, { phase: 1 }).rod(x, y, -0.2, x, y, 1.1, 0.2));
};
/** Sugar cane press on wheels. The press stands at one end, the cane lies along one side of the counter and the glasses along the other. Nothing sticks out over the edge, and the awning is as high as on the fruit cart. */
export const juice = (p: Press) => {
  wheel(p, -0.95, 0.5, 0, 0.5, 0.06, 5); wheel(p, 0.95, 0.5, 0, 0.5, 0.06, 5);
  p.ink(green, M.plank).box(-0.85, 0.85, 0.55, 1.2, -1.3, 1.3, "d"); p.ink(steel, M.iron).box(-0.9, 0.9, 1.2, 1.27, -1.36, 1.36, "");
  p.ink(dark, M.iron).box(-0.4, 0.4, 1.27, 2.1, -0.9, -0.5, ""); for (const y of [1.6, 1.86]) p.ink(steel, M.iron).rod(-0.5, y, -0.7, 0.62, y, -0.7, 0.12);
  wheel(p, 0.78, 1.74, -0.7, 0.62, 0.05, 4);
  for (let i = 0; i < 9; i++) p.ink(i % 2 ? s("#93994a") : s("#b7a24c"), M.plank).rod(-0.72 + (i % 5) * 0.12 + (i > 4 ? 0.06 : 0), 1.325 + (i > 4 ? 0.1 : 0), -0.36 + (i % 3) * 0.05, -0.72 + (i % 5) * 0.12 + (i > 4 ? 0.06 : 0), 1.325 + (i > 4 ? 0.1 : 0), 1.12 + ((i * 2) % 3) * 0.07, 0.055);
  for (let i = 0; i < 5; i++) p.ink(s("#b9b95a")).lathe([[0.08, 0], [0.11, 0.3]], 0.3 + (i % 3) * 0.24, 1.27, 0.2 + (i > 2 ? 0.3 : 0), 7, true);
  p.ink(wood); for (const x of [-0.8, 0.8]) p.rod(x, 1.2, -1.25, x, 3.38, -1.25, 0.045).rod(x, 1.2, 1.25, x, 3.38, 1.25, 0.045);
  for (let i = 0; i < 6; i++) { const z = -1.6 + i * 0.54, e = 3.22, t = 3.7; p.ink(i % 2 ? cream2 : s("#6f8a3a"), M.cloth).quad(1.2, e, z + 0.54, 1.2, e, z, 0, t, z, 0, t, z + 0.54).quad(-1.2, e, z, -1.2, e, z + 0.54, 0, t, z + 0.54, 0, t, z).quad(1.2, e - 0.02, z, 1.2, e - 0.02, z + 0.54, 0, t - 0.02, z + 0.54, 0, t - 0.02, z).quad(-1.2, e - 0.02, z + 0.54, -1.2, e - 0.02, z, 0, t - 0.02, z, 0, t - 0.02, z + 0.54); }
};
/** Clay water pots on a stand, with a cup for anyone who is thirsty. */
export const matkas = (p: Press) => {
  p.ink(wood, M.plank).box(-1.1, 1.1, 0.5, 0.62, -0.42, 0.42, ""); for (const x of [-1, 1]) for (const z of [-0.34, 0.34]) p.box(x - 0.06, x + 0.06, 0, 0.5, z - 0.06, z + 0.06, "ud");
  for (let i = 0; i < 3; i++) { const x = -0.7 + i * 0.7; p.ink(i === 1 ? s("#a9543f") : clay).lathe([[0.1, 0], [0.32, 0.2], [0.34, 0.42], [0.16, 0.62], [0.2, 0.72], [0.14, 0.72]], x, 0.62, 0, 10, true); p.ink(cream2, M.paint, { line: 1 }).lathe([[0.335, 0.32], [0.342, 0.4]], x, 0.62, 0, 10, true); }
  p.ink(steel, M.iron).lathe([[0.07, 0], [0.1, 0.18]], 0.36, 1.36, 0.0, 7, true);
};
/** Worn tyres outside a workshop. */
export const tyre = (p: Press) => p.ink(dark).lathe([[0.26, 0.04], [0.44, 0], [0.5, 0.1], [0.5, 0.22], [0.44, 0.32], [0.26, 0.28], [0.26, 0.04]], 0, 0, 0, 12, true);
/** The table and one stool of a pavement cafe. */
export const table = (p: Press) => {
  p.ink(cream).lathe([[0.02, 0.98], [0.62, 0.98], [0.62, 1.04], [0.02, 1.04]].reverse() as Pt[], 0, 0, 0, 12, false);
  p.ink(iron, M.iron).lathe([[0.34, 0], [0.06, 0.1], [0.05, 0.98]], 0, 0, 0, 8, true);
  for (let i = 0; i < 3; i++) p.ink(s("#c9803f")).lathe([[0.05, 1.04], [0.07, 1.22]], Math.sin(i * 2.1) * 0.34, 0, Math.cos(i * 2.1) * 0.34, 6, true);
};
export const stool = (p: Press, c = red) => {
  p.ink(c).lathe([[0.28, 0.6], [0.3, 0.68], [0.26, 0.74], [0.02, 0.75]], 0, 0, 0, 9, true);
  p.ink(wood); for (let k = 0; k < 3; k++) p.rod(Math.sin(k * 2.1) * 0.24, 0, Math.cos(k * 2.1) * 0.24, Math.sin(k * 2.1) * 0.12, 0.64, Math.cos(k * 2.1) * 0.12, 0.03);
};
/* ---- the old quarter ---- */
/** A round brick seat built about the trunk of an old tree, with the things people leave on it. */
export const treeSeat = (p: Press, R = 1.7, v = 0) => {
  const n = R > 2 ? 20 : 15, i = R - 0.64;
  p.ink(s("#a9543f"), M.brick).lathe([[R - 0.13, 0], [R - 0.13, 0.45]], 0, 0, 0, n, true);
  p.ink(cream2).lathe([[R - 0.13, 0.42], [R, 0.45], [R, 0.59], [R - 0.04, 0.62], [i, 0.62], [i, 0.54]], 0, 0, 0, n, true);
  p.ink(s("#8a5c40")).lathe([[i, 0.55], [0.2, 0.62]], 0, 0, 0, n, true);
  const m = R - 0.34, at = (a: number, draw: () => void) => p.at(Math.sin(a) * m, 0.62, Math.cos(a) * m, a, draw);
  if (v % 3 === 0) at(2.6, () => {
    // Ludo, and two glasses of tea.
    p.ink(cream2).box(-0.26, 0.26, 0, 0.03, -0.26, 0.26, "d"); [red, teal, mustard, green].forEach((c, k) => p.ink(c, M.paint, { line: 1 }).box(k % 2 ? 0.05 : -0.24, k % 2 ? 0.24 : -0.05, 0.03, 0.045, k > 1 ? 0.05 : -0.24, k > 1 ? 0.24 : -0.05, "d"));
    for (const x of [-0.5, 0.48]) p.ink(s("#c9803f")).lathe([[0.05, 0], [0.075, 0.19]], x, 0, 0.1, 6, true);
  });
  if (v % 3 === 1) at(3.3, () => {
    // The cat of the lane, asleep.
    p.ink(s("#c9803f")).lathe([[0.02, 0], [0.24, 0.03], [0.29, 0.13], [0.18, 0.25], [0.02, 0.28]], 0, 0, 0, 9, true).lathe([[0.02, 0], [0.13, 0.05], [0.13, 0.15], [0.02, 0.22]], 0.24, 0.04, 0.12, 7, true);
    p.plate([[0.13, 0.2], [0.23, 0.2], [0.16, 0.34]], 0.1, 0.14, true).plate([[0.25, 0.2], [0.35, 0.2], [0.33, 0.34]], 0.1, 0.14, true);
    p.rod(-0.24, 0.06, 0.1, 0.1, 0.05, 0.28, 0.04);
  });
  if (v % 3 !== 1) at(-2.4, () => { p.ink(clay).lathe([[0.1, 0], [0.28, 0.16], [0.3, 0.36], [0.14, 0.54], [0.18, 0.62], [0.12, 0.62]], 0, 0, 0, 9, true); p.ink(steel, M.iron).lathe([[0.06, 0], [0.09, 0.15]], 0, 0.62, 0, 6, true); });
  if (v % 3 === 2) at(2.8, () => { p.ink(cream2).box(-0.3, 0.3, 0, 0.03, -0.2, 0.2, "d"); p.ink(dark, M.paint, { line: 0 }); for (let k = 0; k < 4; k++) p.box(-0.24, 0.24 - (k % 2) * 0.12, 0.03, 0.034, -0.14 + k * 0.08, -0.11 + k * 0.08, "d"); });
};
/** The hand pump of the lane on its wet apron, with a bucket under the spout. */
export const handPump = (p: Press) => {
  const blue = s("#35639a");
  p.ink(s("#d8c3a0"), M.block).box(-1.15, 1.15, 0, 0.1, -0.95, 1.4, "d");
  p.ink(cream2).box(-1.15, 1.15, 0.1, 0.2, 1.26, 1.4, "d").box(-1.15, -1.01, 0.1, 0.2, -0.95, 1.26, "dfb").box(1.01, 1.15, 0.1, 0.2, -0.95, 1.26, "dfb");
  p.ink(s("#8b9a94"), M.paint, { line: 0 }).slab(-0.55, 0.62, 0.28, 1.22, 0.118);
  p.ink(blue, M.iron).lathe([[0.3, 0.1], [0.3, 0.19], [0.13, 0.25], [0.12, 0.98], [0.21, 1.04], [0.21, 1.5], [0.15, 1.58], [0.05, 1.68], [0.04, 1.84]], 0, 0, 0, 9, true);
  p.rod(0, 1.24, 0.1, 0, 1.2, 0.68, 0.08).rod(0, 1.24, 0.64, 0, 1.0, 0.72, 0.075).rod(0, 1.8, 0.1, 0, 1.46, -1.25, 0.05).rod(0, 1.5, -0.16, 0, 1.76, -0.08, 0.05);
  p.ink(s("#cfe6df"), M.paint, { line: 0 }).rod(0, 1.0, 0.72, 0, 0.5, 0.74, 0.032);
  p.ink(steel, M.iron).lathe([[0.2, 0.11], [0.31, 0.54], [0.34, 0.57], [0.3, 0.57], [0.29, 0.47], [0.02, 0.47]], 0, 0, 0.74, 10, true);
  p.ink(clay).lathe([[0.1, 0], [0.3, 0.18], [0.32, 0.4], [0.15, 0.6], [0.19, 0.7], [0.13, 0.7]], 0.74, 0.1, 0.3, 10, true);
};
const COAT = ([["#8a5a36", "#efe3cc"], ["#3a3336", "#3a3336"], ["#efe3cc", "#a9683c"], ["#4a403f", "#efe3cc"]] as const).map(([a, b]) => [s(a), s(b)] as const);
/** Two goats at a brick trough and a kid that would rather play. The wall is behind them. */
export const goats = (p: Press, v = 0) => {
  p.ink(s("#a9543f"), M.brick).box(-1.35, 1.35, 0, 0.46, 0.28, 0.98, "ud"); p.ink(cream2).box(-1.42, 1.42, 0.46, 0.56, 0.86, 1.04, "").box(-1.42, 1.42, 0.46, 0.56, 0.22, 0.38, "").box(-1.42, -1.26, 0.46, 0.56, 0.38, 0.86, "fb").box(1.26, 1.42, 0.46, 0.56, 0.38, 0.86, "fb");
  for (let i = 0; i < 5; i++) p.ink(leaf[i % 3]!, M.leaf).lathe([[0.3, 0], [0.24, 0.12], [0.02, 0.2]], -1 + i * 0.5, 0.42, 0.6 + (i % 2) * 0.08, 6, true);
  const [a, b, c] = [COAT[v % 4]!, COAT[(v + 1) % 4]!, COAT[(v + 2) % 4]!];
  goat(p, -0.66, 0, -0.62, 0.1, 2, a[0], a[1], 0.95, true); goat(p, 0.6, 0, -0.8, -0.3, 2, b[0], b[1], 0.92); goat(p, 2.0, 0, 0.35, -2.3, 2, c[0], c[1], 0.52);
  p.ink(rope).rod(0.52, 1.18, -0.2, 0.2, 0.62, 0.24, 0.025); p.ink(wood).rod(-1.7, 0, -0.9, -1.7, 0.6, -0.9, 0.06);
};
/** Two crates for stumps. */
export const stumps = (p: Press) => {
  for (const [y, c, x] of [[0, red, 0], [0.56, teal, 0.03]] as const) { p.ink(c, M.slat).box(x - 0.3, x + 0.3, y, y + 0.5, -0.4, 0.4, "u"); p.ink(c).box(x - 0.34, x + 0.34, y + 0.46, y + 0.56, -0.44, 0.44, ""); }
  p.ink(cream2).lathe([[0.02, 0], [0.1, 0.06], [0.1, 0.1], [0.02, 0.17]], 0.05, 1.12, 0.12, 7, true);
};
/** A bat somebody's uncle carved, held to the ground. */
export const bat = (p: Press) => { p.ink(dark).rod(0, 1.02, 0, 0.1, 0.72, 0.02, 0.035); p.ink(s("#e3c48c"), M.plank).rod(0.1, 0.74, 0.02, 0.33, 0.05, 0.06, 0.09); };
/** Chalk on the ground: the crease at both ends. */
export const crease = (p: Press) => { p.ink(cream2, M.paint, { line: 0 }).slab(-0.03, 0.03, -1.2, 1.2, 0.016).slab(-1.05, 0, -0.75, -0.69, 0.016).slab(-1.05, 0, 0.69, 0.75, 0.016).slab(7.4, 7.46, -1.0, 1.0, 0.016); };
/** Chalk on the ground: eight squares and a home. */
export const hopscotch = (p: Press) => {
  const k = 0.84, t = 0.035, line = (x0: number, x1: number, z0: number, z1: number) => p.slab(x0, x1, z0, z1, 0.016);
  ([[0, 0], [1, 0], [2, -0.5], [2, 0.5], [3, 0], [4, -0.5], [4, 0.5], [5, 0]] as const).forEach(([i, j], n) => {
    const x = (i - 2.6) * k, z = j * k, h = k / 2;
    p.ink(n % 3 === 1 ? s("#f0a9a0") : n % 3 === 2 ? s("#f3d98c") : cream2, M.paint, { line: 0 });
    line(x - h, x + h, z - h - t, z - h + t); line(x - h, x + h, z + h - t, z + h + t); line(x - h - t, x - h + t, z - h, z + h); line(x + h - t, x + h + t, z - h, z + h);
    line(x - 0.03, x + 0.03, z - 0.18, z + 0.18); if (n % 2) line(x - 0.14, x + 0.14, z + 0.12, z + 0.18);
  });
  p.ink(dark).lathe([[0.11, 0.02], [0.1, 0.07], [0.02, 0.08]], 0.4 * k, 0, 0.1, 6, true);
};
/** Round road sign, as at every junction. */
export const roadSign = (p: Press, c = red) => {
  const ring = (r: number): Pt[] => Array.from({ length: 14 }, (_, i) => [Math.cos((i / 7) * Math.PI) * r, 3.3 + Math.sin((i / 7) * Math.PI) * r]);
  p.ink(green).lathe([[0.16, 0], [0.16, 0.2], [0.08, 0.32], [0.07, 3.9], [0.02, 4.0]], 0, 0, 0, 7, true);
  p.ink(c).plate(ring(0.56), 0.08, 0.14, true); p.ink(cream2).plate(ring(0.4), 0.06, 0.16, true); p.ink(dark).plate([[-0.08, 3.05], [0.08, 3.05], [0.08, 3.38], [0.2, 3.38], [0, 3.6], [-0.2, 3.38], [-0.08, 3.38]], 0.16, 0.17);
};
export { cream2, indigo, magenta, mustard, orange, red, teal, clay, green };
