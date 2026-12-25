import { seen } from "../palette";
import { PAINTS, iron, rnd, type Extras, type Look } from "./facade";
import { M, type Matter, type Press } from "./press";

/**
 * The flat roofs. Here the roof is one more room: people sleep on it, dry chillies and
 * washing, keep pigeons and fly kites. Each roof has its own floor and its own things.
 * The same things stand in the same corners at every distance.
 */
const s = seen, { floor, max, PI, cos, sin } = Math;

const SCREED: [string, Matter] = [s("#c79a80"), M.roof], LIME: [string, Matter] = [s("#dcc199"), M.paving], TILE: [string, Matter] = [s("#b5684a"), M.brick], OXIDE: [string, Matter] = [s("#a8523e"), M.roof],
  MOSS: [string, Matter] = [s("#8b8c60"), M.roof], WASH: [string, Matter] = [s("#5d8790"), M.roof], SAND: [string, Matter] = [s("#cda576"), M.roof], ASH: [string, Matter] = [s("#a2948a"), M.paving];
const FLOORS: Partial<Record<Matter, [string, Matter][]>> = {
  [M.brick]: [SCREED, TILE, LIME, SCREED, OXIDE, MOSS, TILE, SAND, ASH],
  [M.plaster]: [LIME, WASH, SAND, SCREED, OXIDE, LIME, TILE, MOSS, ASH],
  [M.block]: [LIME, ASH, SAND, MOSS, SCREED, WASH, TILE],
};
/** What a flat roof is laid with. Neighbours rarely agree. */
export const flatRoof = (k: Look, seed: number): [string, Matter] => { const list = FLOORS[k.stuff] ?? FLOORS[M.brick]!; return list[floor(rnd(seed * 7 + 5)() * list.length)]!; };

const NAVY = s("#2d4468"), PALE = s("#e6dcc4"), CLAY = s("#b8593f"), LEAF = [s("#6f8a3a"), s("#4c6e35"), s("#93994a")], TANKS = [s("#3d6f8c"), s("#2f3438"), s("#3d6f8c"), s("#d3a23a")], CAGES = [s("#2f8583"), s("#3b5488"), s("#b8433a")];
const DRY: [string, string][] = [[s("#b8322a"), s("#d9702f")], [s("#e0a52f"), s("#b8322a")], [s("#c8433a"), s("#8a9a3a")]];

type Thing = "tank" | "line" | "canopy" | "beds" | "garden" | "sun" | "dry" | "loft" | "rug" | "dish";
const CHANCE: [Thing, number][] = [["canopy", 0.46], ["tank", 0.8], ["garden", 0.55], ["line", 0.62], ["sun", 0.42], ["beds", 0.5], ["dry", 0.36], ["loft", 0.24], ["rug", 0.4], ["dish", 0.45]];

/** A plastic water tank on an iron stand. */
function waterTank(p: Press, x: number, y: number, z: number, c: string, level: 0 | 1 | 2) {
  if (level < 2) { p.ink(c).lathe([[0.76, 1.1], [0.76, 2.3], [0.3, 2.6]], x, y, z, level ? 6 : 4, true); return; }
  p.ink(iron, M.iron);
  for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) p.box(x + a - 0.05, x + a + 0.05, y, y + 1.1, z + b - 0.05, z + b + 0.05, "du");
  p.box(x - 0.8, x + 0.8, y + 1.1, y + 1.2, z - 0.8, z + 0.8, "");
  p.ink(c).lathe([[0.72, 1.2], [0.76, 1.4], [0.72, 1.6], [0.76, 1.8], [0.72, 2.2], [0.4, 2.5], [0.2, 2.6]], x, y, z, 10);
}

/** Things for one corner of the roof, in the corner's own coordinates. `q` holds its random numbers. */
const DRAW: Record<Thing, (p: Press, w: number, d: number, k: Look, q: number[], level: 0 | 1 | 2, out: Extras) => void> = {
  tank: (p, _w, _d, _k, q, level) => { waterTank(p, 0, 0, 0, TANKS[floor(q[0]! * 4)]!, level); if (q[1]! < 0.4) waterTank(p, 1.8, 0, 0.2, TANKS[floor(q[2]! * 4)]!, level); },
  line: (p, w, _d, _k, q, level) => {
    const l = -w / 2 + 0.2, r = w / 2 - 0.2, n = level > 1 ? 5 : level ? 4 : 2;
    if (level) p.ink(iron, M.iron).rod(l, 0, 0, l, 2.2, 0, 0.05).rod(r, 0, 0, r, 2.2, 0, 0.05);
    if (level > 1) p.rod(l, 2.1, 0, r, 2.1, 0, 0.015);
    for (let i = 0; i < n; i++) {
      const a = l + ((r - l) * (i + 0.12)) / n, b = a + ((r - l) / n) * (0.6 + 0.24 * q[i]!), h = 1.0 + 0.6 * q[i + 5]!, c = i % 2 ? PALE : PAINTS.cloth[floor(q[i]! * 8)]!, uv = [0, 0, 2, 0, 2, 1, 0, 1];
      p.ink(c, M.cloth).quad(a, 2.1 - h, 0.12, b, 2.1 - h, -0.05, b, 2.1, 0, a, 2.1, 0, uv).quad(b, 2.1 - h, -0.05, a, 2.1 - h, 0.12, a, 2.1, 0, b, 2.1, 0, uv);
    }
  },
  canopy: (p, w, d, _k, q, level) => {
    // A striped cloth on four poles, lit from below after dark. A carpet lies under it.
    const a = max(1.6, w / 2 - 0.3), b = max(1.4, d / 2 - 0.5), c = PAINTS.cloth[floor(q[0]! * 8)]!, t = 2.45, m = 2.95, n = 5;
    p.ink(c, M.cloth, { phase: 1, glow: 0.62 }).quad(-a, t, b, a, t, b, a, m, 0, -a, m, 0, [0, 0, n, 0, n, 1, 0, 1]).quad(-a, m, 0, a, m, 0, a, t, -b, -a, t, -b, [0, 1, n, 1, n, 2, 0, 2]);
    if (!level) return;
    p.ink(iron, M.iron); for (const e of [-1, 1]) for (const f of [-1, 1]) p.rod(e * a, 0, f * b, e * a, t, f * b, 0.05);
    p.ink(PAINTS.cloth[floor(q[1]! * 8)]!, M.cloth).slab(-a * 0.72, a * 0.72, -b * 0.7, b * 0.7, 0.05);
    if (level < 2) return;
    p.ink(c, M.cloth, { glow: 0.8, hollow: 0.2 }).quad(-a, m - 0.03, 0, a, m - 0.03, 0, a, t - 0.03, b, -a, t - 0.03, b).quad(-a, t - 0.03, -b, a, t - 0.03, -b, a, m - 0.03, 0, -a, m - 0.03, 0);
    // Points along both edges.
    const teeth = 7, u = (2 * a) / teeth;
    for (const f of [-1, 1]) p.at(0, 0, f * b, f > 0 ? 0 : PI, () => { p.ink(PALE, M.cloth); for (let i = 0; i < teeth; i++) p.quad(-a + i * u, t, 0.01, -a + (i + 0.5) * u, t - 0.4, 0.01, -a + (i + 1) * u, t, 0.01, -a + (i + 0.5) * u, t + 0.01, 0.01); });
    p.ink(s("#c93c3e"), M.cloth).lathe([[0.2, 0.1], [0.22, 0.3], [0.02, 0.34]], -a * 0.4, 0, 0, 7).ink(s("#e9ae3c"), M.cloth).lathe([[0.2, 0.1], [0.22, 0.3], [0.02, 0.34]], a * 0.36, 0, 0.3, 7);
  },
  beds: (p, _w, _d, _k, q, level, out) => {
    const n = q[0]! < 0.55 ? 2 : 1;
    for (let i = 0; i < n; i++) p.at((i - (n - 1) / 2) * 1.9, 0, 0, 0.16 * (q[i + 1]! - 0.5), () => {
      const quilt = PAINTS.cloth[floor(q[i + 3]! * 8)]!;
      if (level < 2) { p.ink(quilt, M.cloth).box(-0.62, 0.62, 0.15, 0.55, -1.2, 1.2, "dfb"); return; }
      p.ink(s("#7b4a30")); for (const e of [-1, 1]) { for (const f of [-1, 1]) p.box(e * 0.62 - 0.06, e * 0.62 + 0.06, 0, 0.62, f * 1.18 - 0.06, f * 1.18 + 0.06, "d"); p.box(e * 0.62 - 0.05, e * 0.62 + 0.05, 0.44, 0.54, -1.18, 1.18, ""); }
      p.ink(s("#d9b98a"), M.jali, { phase: 10 }).slab(-0.6, 0.6, -1.15, 1.15, 0.53); p.ink(quilt, M.cloth, { phase: 1 }).slab(-0.58, 0.58, -1.1, 0.5, 0.57); p.ink(PALE, M.cloth).box(-0.42, 0.42, 0.56, 0.72, 0.62, 1.04, "d");
    });
    if (level > 1 && q[5]! < 0.22) { const [x, y, z] = p.spot((n - 1) * 0.95 - 0.35, -0.08, 0.1); out.people.push({ x, y, z, yaw: p.yaw - PI / 2, seed: floor(q[6]! * 9000), seated: true, pose: 1, look: "elder" }); }
  },
  garden: (p, w, _d, _k, q, level) => {
    const l = max(1.4, w / 2 - 0.5);
    if (level < 2) { p.ink(LEAF[floor(q[0]! * 3)]!, M.leaf).box(-l, l, 0.05, 0.8 + 0.4 * q[1]!, -0.55, 0.55, "d"); if (level) p.ink(CLAY).box(-l - 0.1, l + 0.1, 0, 0.42, -0.65, 0.65, "du"); return; }
    p.ink(CLAY, M.brick).box(-l - 0.1, l + 0.1, 0, 0.42, -0.65, 0.65, "d").ink(s("#5c3f30"), M.earth).slab(-l, l, -0.55, 0.55, 0.43);
    // Many small cushions of leaves in two rows, never one hard ball.
    const n = floor(l * 6);
    for (let i = 0; i < n; i++) { const h = 0.22 + 0.2 * q[i % 12]!, x = -l + 0.3 + ((2 * l - 0.6) * i) / max(1, n - 1), z = (i % 2 ? 0.26 : -0.24) + 0.1 * sin(i * 2.4 + q[2]! * 6); p.ink(LEAF[(i + floor(q[0]! * 3)) % 3]!, M.leaf, { hollow: 0.08 }).lathe([[0.02, -0.4 * h], [0.76 * h, -0.2 * h], [h, 0.25 * h], [0.62 * h, 0.8 * h], [0.05, 1.15 * h]], x, 0.5 + 0.1 * (i % 3), z, 6, false, i); }
    for (let i = 0; i < 6; i++) p.ink(PAINTS.cloth[floor(q[i + 4]! * 8)]!).lathe([[0.02, 0], [0.12, 0.07], [0.02, 0.15]], -l + 0.5 + q[i]! * (2 * l - 1), 0.84 + 0.12 * q[i + 1]!, i % 2 ? 0.3 : -0.2, 5);
  },
  sun: (p, w, _d, _k, q, level) => {
    // Solar panels on frames. They face south, whichever way the house looks.
    const n = max(2, floor(w / 1.75)), f = cos(p.yaw) > 0 ? 1 : -1, rows = q[0]! < 0.5 ? 2 : 1;
    for (let j = 0; j < rows; j++) {
      const z = (j - (rows - 1) / 2) * 2.3, l = n * 0.85, put = (e: number, up: number) => { const a = l + e, b = 0.95 + e; if (f > 0) p.quad(-a, 0.45 + up, z + b, a, 0.45 + up, z + b, a, 1.35 + up, z - b, -a, 1.35 + up, z - b); else p.quad(-a, 1.35 + up, z + b, a, 1.35 + up, z + b, a, 0.45 + up, z - b, -a, 0.45 + up, z - b); };
      p.ink(NAVY, M.plank); put(0, 0.04);
      if (!level) continue;
      p.ink(PALE); put(0.09, 0);
      if (level < 2) continue;
      p.ink(PALE); for (let i = 1; i < n; i++) { const x = -l + i * 1.7; if (f > 0) p.quad(x - 0.04, 0.5, z + 0.95, x + 0.04, 0.5, z + 0.95, x + 0.04, 1.4, z - 0.95, x - 0.04, 1.4, z - 0.95); else p.quad(x - 0.04, 1.4, z + 0.95, x + 0.04, 1.4, z + 0.95, x + 0.04, 0.5, z - 0.95, x - 0.04, 0.5, z - 0.95); }
      p.ink(iron, M.iron); for (const e of [-1, 1]) p.rod(e * (l - 0.2), 0, z - f * 0.85, e * (l - 0.2), 1.3, z - f * 0.85, 0.05).rod(e * (l - 0.2), 0, z + f * 0.85, e * (l - 0.2), 0.48, z + f * 0.85, 0.05);
    }
  },
  dry: (p, w, _d, _k, q, level) => {
    // Chillies, turmeric and mint, spread on sheets.
    const pair = DRY[floor(q[0]! * 3)]!, l = max(1.2, w / 4 - 0.15);
    for (const i of [0, 1]) p.at((i ? 1 : -1) * (l + 0.15), 0, 0.3 * (q[i + 1]! - 0.5), 0.1 * (q[i + 3]! - 0.5), () => { if (level) p.ink(PALE, M.cloth).slab(-l, l, -1.25, 1.25, 0.04); p.ink(pair[i]!, M.goods, { phase: i * 7 + 3 }).slab(-l + 0.22, l - 0.22, -1.03, 1.03, 0.08); });
  },
  loft: (p, _w, _d, _k, q, level) => {
    const c = CAGES[floor(q[0]! * 3)]!;
    p.ink(c, M.jali, { phase: 60 }).box(-1.4, 1.4, 0.5, 2.1, -0.8, 0.8, "du"); p.ink(PALE, M.tin); p.quad(-1.7, 2.05, 1.1, 1.7, 2.05, 1.1, 1.7, 2.5, -1.1, -1.7, 2.5, -1.1);
    if (level < 2) return;
    p.ink(s("#7b4a30")); for (const e of [-1, 1]) for (const f of [-1, 1]) p.box(e * 1.34 - 0.07, e * 1.34 + 0.07, 0, 2.2, f * 0.74 - 0.07, f * 0.74 + 0.07, "du"); p.box(-1.5, 1.5, 0.42, 0.52, -0.9, 0.9, ""); p.box(-1.42, 1.42, 1.28, 1.36, 0.78, 0.86, "b");
    // Pigeons along the edge of the tin.
    for (let i = 0; i < 5; i++) { const x = -1.4 + 2.7 * q[i + 1]!; p.ink(i % 2 ? PALE : s("#8c93a0")).lathe([[0.02, 0], [0.1, 0.06], [0.11, 0.14], [0.05, 0.22], [0.06, 0.28], [0.01, 0.33]], x, 2.06, 1.02, 6); }
  },
  rug: (p, w, d, _k, q, level) => {
    const a = max(1.2, w / 2 - 0.7), b = max(1, d / 2 - 0.9), c = floor(q[0]! * 8);
    p.ink(PAINTS.cloth[c]!, M.cloth).slab(-a, a, -b, b, 0.05); p.ink(PAINTS.cloth[(c + 3) % 8]!, M.cloth).slab(-a * 0.76, a * 0.76, -b * 0.7, b * 0.7, 0.09);
    if (level > 1) p.ink(PALE).slab(-a * 0.3, a * 0.3, -b * 0.26, b * 0.26, 0.12);
  },
  dish: (p, _w, _d, _k, q, level) => { if (level > 1) p.at(0, 0, 0, q[0]! * 6, () => p.ink(PALE).lathe([[0.05, 0], [0.45, 0.12], [0.72, 0.36]], 0, 1.0, 0, 9).ink(iron, M.iron).rod(0, 0, 0, 0, 1, 0, 0.05)); },
};

/** What people keep on a flat roof of `w` by `d`, `y` above the ground. */
export function rooftop(p: Press, w: number, d: number, y: number, k: Look, seed: number, level: 0 | 1 | 2, out: Extras) {
  const r = rnd(seed + 40), nx = max(1, Math.round((w - 1.4) / 5)), nz = max(2, Math.round((d - 1.4) / 5)), cw = (w - 1.4) / nx, cd = (d - 1.4) / nz;
  const cells: [number, number][] = Array.from({ length: nx * nz }, (_, i) => [-w / 2 + 0.7 + ((i % nx) + 0.5) * cw, -d / 2 + 0.7 + (floor(i / nx) + 0.5) * cd]);
  for (let i = cells.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j]!, cells[i]!]; }
  // The stair comes up at the back.
  const [hx, hz] = cells.splice(cells.findIndex((c) => c[1] < -d / 2 + 0.7 + cd), 1)[0]!, door = r() < 0.5 ? k.wood : PAINTS.cloth[floor(r() * 8)]!;
  p.at(hx, y, hz, 0, () => {
    p.ink(k.wall, k.stuff).box(-1.6, 1.6, 0, 2.9, -1.4, 1.4, "du");
    if (level) p.ink(k.trim).box(-1.85, 1.85, 2.9, 3.12, -1.65, 1.65, ""); else p.ink(k.trim).slab(-1.85, 1.85, -1.65, 1.65, 2.95);
    if (level) p.ink(door, M.plank).face(-0.5, 0.5, 0, 2.1, 1.44);
  });
  for (const [what, chance] of CHANCE) {
    const go = r() < chance, q = Array.from({ length: 12 }, r), cell = go && cells.length > 1 ? cells.pop()! : null;
    if (cell) p.at(cell[0], y, cell[1], 0, () => DRAW[what](p, cw - 0.5, cd - 0.5, k, q, level, out));
  }
  // Now and then somebody flies a kite from the front edge.
  if (level > 1 && r() < 0.14) { const [X, Y, Z] = p.spot((r() - 0.5) * (w - 4), y, d / 2 - 1.3); out.people.push({ x: X, y: Y, z: Z, yaw: p.yaw + 0.5 * (r() - 0.5), seed: floor(r() * 9000), seated: false, pose: 8, look: "child" }); }
}
