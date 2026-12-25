import { seen } from "../palette";
import { PAINTS, awning, iron, lantern, lime } from "./facade";
import { chhatri, dome } from "./house";
import { M, Press, hole, hood, reveal, wall, type Pt } from "./press";
import { bench, tables } from "./props";

/** The seven parcel stops along the avenue, and the lantern posts that mark a job. */
const s = seen;
const stone = s("#c7a583"), marble = s("#f1e0be"), brick = s("#c87358"), copper = s("#4f9a8a"), wood = s("#8a5636"), gold = s("#e6b04f"), glow = s("#ffcf7a"), red = s("#c93c3e"), teal = s("#2e7a78"), green = s("#2f6b5c"), deep = s("#5a3a2c"), kraft = s("#d2a572"), leaf = s("#5f7a35");

/** A brick post with a lantern under a little dome. It burns once the job is done. */
export function drawBeacon(p: Press, x: number, z: number, color: string, lit: boolean) {
  const c = s(color);
  p.at(x, 0.08, z, 0, () => {
    p.ink(stone, M.block).box(-0.95, 0.95, 0, 0.5, -0.95, 0.95, "d");
    p.ink(brick, M.brick).box(-0.72, 0.72, 0.5, 3.6, -0.72, 0.72, "ud");
    for (let i = 0; i < 4; i++) p.at(0, 0, 0, (i * Math.PI) / 2, () => {
      p.ink(marble).face(-0.46, 0.46, 1.0, 3.0, 0.745);
      p.ink(c, M.jali, { phase: lit ? 90 : 60 }).face(-0.36, 0.36, 1.1, 2.9, 0.76);
    });
    p.ink(lime).course(0.72, 0.72, 3.45, 3.72, 0.24);
    chhatri(p, 0, 3.72, 0, 0.8, { wall: lime, trim: lime }, c, 2);
    if (lit) p.ink(c, M.lamp, { glow: 1 }).lathe([[0.12, 0.35], [0.3, 0.6], [0.26, 1.0], [0.06, 1.2]], 0, 3.72, 0, 8, true);
    else p.ink(iron, M.iron).lathe([[0.12, 0.35], [0.26, 0.6], [0.22, 1.0], [0.06, 1.2]], 0, 3.72, 0, 8, true);
  });
}

const cup = (p: Press, x: number, y: number, z: number) => p.ink(marble).lathe([[0.06, 0], [0.1, 0.06], [0.11, 0.2]], x, y, z, 7, true);
const parcel = (p: Press, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number) => p.at(x, y, z, yaw, () => {
  p.ink(kraft).box(-w, w, 0, h, -d, d, "d");
  p.ink(red).box(-w - 0.01, w + 0.01, 0, h + 0.012, -0.03, 0.03, "d").box(-0.03, 0.03, 0, h + 0.012, -d - 0.01, d + 0.01, "d");
});
const flowers = (p: Press, x: number, y: number, z: number, r: number, paint: string, seed: number) => {
  p.ink(leaf, M.leaf).lathe([[r * 0.5, 0], [r, r * 0.6], [r * 0.7, r * 1.2], [0.02, r * 1.4]], x, y, z, 7, false, seed);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, q = r * (0.3 + 0.6 * ((i * 0.37) % 1)); p.ink(paint).lathe([[0.02, 0], [0.13, 0.05], [0.11, 0.15], [0.01, 0.19]], x + Math.sin(a) * q, y + r * (1.35 - 0.5 * (q / r)), z + Math.cos(a) * q, 6, false); }
};

/** What each shop puts on its counter and beside it. The counter runs along x, its top is at 1.09. */
const WARES: ((p: Press) => void)[] = [
  // Post: parcels, and a red pillar box.
  (p) => {
    for (const [x, y, w, h, d, a] of [[-1.7, 1.09, 0.34, 0.36, 0.26, 0.1], [-1.62, 1.45, 0.24, 0.24, 0.2, -0.3], [-0.9, 1.09, 0.28, 0.22, 0.24, 0.4], [1.5, 1.09, 0.36, 0.3, 0.26, -0.15], [1.42, 1.39, 0.26, 0.34, 0.2, 0.2]] as const) parcel(p, x, y, 1.72, w, h, d, a);
    p.ink(red).lathe([[0.56, 0], [0.56, 0.22], [0.48, 0.28], [0.48, 1.95], [0.58, 2.02], [0.56, 2.2], [0.34, 2.4], [0.02, 2.46]], -3.4, 0, 0.6, 14, true);
    p.at(-3.4, 0, 0.6, 0, () => { p.ink(iron).box(-0.24, 0.24, 1.66, 1.74, 0.4, 0.5, ""); p.ink(lime).box(-0.2, 0.2, 1.1, 1.46, 0.4, 0.5, ""); });
  },
  // Bread: naan stacked on trays and a tandoor.
  (p) => {
    for (let i = 0; i < 4; i++) {
      const x = -1.8 + i * 1.2;
      p.ink(wood, M.plank).box(x - 0.46, x + 0.46, 1.09, 1.17, 1.4, 2.08, "d");
      for (let k = 0; k < 4 + (i % 2) * 2; k++) p.ink(PAINTS.goods[k % 2 ? 0 : 4]!).lathe([[0.02, 0.02], [0.3, 0], [0.36, 0.05], [0.3, 0.1], [0.02, 0.08]], x + ((k * 7) % 3) * 0.04 - 0.04, 1.17 + k * 0.08, 1.74, 9, true);
    }
    p.ink(s("#b8593f"), M.plaster).lathe([[0.75, 0], [0.86, 0.5], [0.7, 1.1], [0.5, 1.26], [0.44, 1.2]], 3.6, 0, 0.5, 12, true);
    p.ink(s("#ff9a3c"), M.lamp, { glow: 1 }).lathe([[0.02, 1.12], [0.44, 1.12]].reverse() as Pt[], 3.6, 0, 0.5, 10, false);
  },
  // Coffee: a brass samovar, cups and two tables.
  (p) => {
    p.ink(gold, M.iron).lathe([[0.22, 0], [0.14, 0.12], [0.34, 0.3], [0.4, 0.62], [0.3, 0.9], [0.16, 1.0], [0.2, 1.1], [0.05, 1.24]], -1.6, 1.09, 1.74, 11, true);
    for (let i = 0; i < 7; i++) cup(p, -0.8 + i * 0.42, 1.09, 1.62 + (i % 2) * 0.26);
    p.at(4.3, 0, 1.2, 0.5, () => tables(p));
    p.at(-4.4, 0, 1.4, 1.7, () => tables(p));
  },
  // Film: framed portraits and a camera on a tripod.
  (p) => {
    for (let i = 0; i < 4; i++) { const x = -1.7 + i * 1.1; p.ink(gold).box(x - 0.34, x + 0.34, 1.12, 1.98, 1.62, 1.7, "d"); p.ink(s(["#3b5488", "#c98a5a", "#2f8583", "#a8604c"][i]!)).face(x - 0.27, x + 0.27, 1.19, 1.91, 1.705); p.ink(s("#e9c79a")).plate(Array.from({ length: 9 }, (_, j): Pt => [x + Math.cos(j * 0.698) * 0.13, 1.6 + Math.sin(j * 0.698) * 0.17]), 1.7, 1.715); }
    p.ink(wood); for (let i = 0; i < 3; i++) p.rod(3.5, 1.7, 0.9, 3.5 + Math.sin(i * 2.1) * 0.62, 0, 0.9 + Math.cos(i * 2.1) * 0.62, 0.05);
    p.ink(deep).box(3.2, 3.8, 1.7, 2.25, 0.6, 1.1, ""); p.ink(gold, M.iron); p.at(3.5, 0, 1.1, 0, () => p.plate(Array.from({ length: 10 }, (_, j): Pt => [Math.cos(j * 0.628) * 0.17, 1.98 + Math.sin(j * 0.628) * 0.17]), 0, 0.24));
  },
  // Flowers: buckets on the counter and on the ground.
  (p) => {
    ["#c2417a", "#e9ae3c", "#f5e3bf", "#c93c3e", "#7a3b72"].forEach((c, i) => { const x = -1.9 + i * 0.95; p.ink(copper, M.iron).lathe([[0.2, 0], [0.28, 0.4]], x, 1.09, 1.74, 9, true); flowers(p, x, 1.42, 1.74, 0.36, s(c), i); });
    [[3.1, 1.0, "#c93c3e"], [3.7, 0.3, "#e9ae3c"], [-3.1, 0.9, "#c2417a"], [-3.8, 0.2, "#f5e3bf"]].forEach(([x, z, c], i) => { p.ink(copper, M.iron).lathe([[0.34, 0], [0.46, 0.7]], x as number, 0, z as number, 10, true); flowers(p, x as number, 0.6, z as number, 0.6, s(c as string), i + 9); });
  },
  // Records: crates of sleeves and a gramophone.
  (p) => {
    for (const x of [-1.6, -0.4]) { p.ink(wood, M.plank).box(x - 0.5, x + 0.5, 1.09, 1.42, 1.42, 2.06, "u"); for (let i = 0; i < 7; i++) p.ink(PAINTS.cloth[i]!).box(x - 0.4, x + 0.4, 1.2, 1.78, 1.47 + i * 0.08, 1.5 + i * 0.08, "d"); }
    p.ink(deep, M.plank).box(0.9, 1.7, 1.09, 1.42, 1.44, 2.04, ""); p.ink(iron).lathe([[0.02, 0.05], [0.34, 0.05], [0.34, 0.0]].reverse() as Pt[], 1.3, 1.43, 1.74, 12, false);
    p.ink(gold, M.iron).rod(1.5, 1.42, 1.5, 1.45, 1.95, 1.45, 0.05); p.at(1.45, 1.95, 1.45, 0.5, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 1) / 8) * 6.2832, R = 0.42; p.quad(Math.cos(b) * 0.05, Math.sin(b) * 0.05, 0, Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, Math.cos(a) * R, 0.24 + Math.sin(a) * R, 0.62, Math.cos(b) * R, 0.24 + Math.sin(b) * R, 0.62).quad(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0, Math.cos(b) * 0.05, Math.sin(b) * 0.05, 0, Math.cos(b) * R, 0.24 + Math.sin(b) * R, 0.62, Math.cos(a) * R, 0.24 + Math.sin(a) * R, 0.62); } });
  },
  // Pictures: reels of film and a bench for the queue.
  (p) => {
    for (let i = 0; i < 4; i++) p.ink(i % 2 ? iron : s("#8c98a0"), M.iron).lathe([[0.02, 0], [0.4, 0], [0.4, 0.1], [0.02, 0.1]].reverse() as Pt[], -1.5 + (i % 2) * 0.05, 1.09 + i * 0.11, 1.74, 12, false);
    p.ink(gold, M.iron).lathe([[0.3, 0], [0.34, 0.16], [0.1, 0.26], [0.06, 0.7], [0.2, 0.8]], 0.2, 1.09, 1.74, 9, true);
    for (let i = 0; i < 5; i++) p.ink(i % 2 ? lime : red).lathe([[0.1, 0], [0.16, 0.3]], 1.0 + i * 0.3, 1.09, 1.74, 7, true);
    p.at(-4.2, 0, 0.6, 0, () => bench(p));
  },
  // Print: rolled posters and fresh sheets.
  (p) => {
    for (let i = 0; i < 6; i++) p.ink(PAINTS.cloth[i]!).lathe([[0.09, 0], [0.09, 1.1], [0.02, 1.1]], -2.0 + (i % 3) * 0.22, 1.09, 1.55 + Math.floor(i / 3) * 0.24, 8, true);
    for (let i = 0; i < 3; i++) { p.ink(lime).box(-0.9 + i * 1.0, -0.1 + i * 1.0, 1.09, 1.22 + i * 0.07, 1.42, 2.02, "d"); p.ink([red, teal, gold][i]!).slab(-0.82 + i * 1.0, -0.18 + i * 1.0, 1.5, 1.94, 1.225 + i * 0.07); }
    p.at(-3.8, 0, 0.4, 0.3, () => { p.ink(wood, M.plank).box(-0.8, 0.8, 0.2, 2.6, -0.1, 0.1, ""); p.ink(red).face(-0.66, 0.66, 0.5, 2.4, 0.12); p.ink(gold).plate([[-0.4, 0.9], [0.4, 0.9], [0, 2.0]], 0.12, 0.14); });
  },
  // Tickets: rolls, a bell and life rings.
  (p) => {
    for (let i = 0; i < 4; i++) p.ink([red, gold, teal, lime][i]!).lathe([[0.02, 0], [0.18, 0], [0.18, 0.16], [0.02, 0.16]].reverse() as Pt[], -1.8 + i * 0.5, 1.09, 1.74, 10, false);
    p.ink(gold, M.iron).lathe([[0.3, 0], [0.26, 0.1], [0.18, 0.34], [0.05, 0.44], [0.04, 0.54]], 1.5, 1.09, 1.74, 11, true);
    for (const e of [-1, 1]) { p.ink(wood).box(e * 3.6 - 0.08, e * 3.6 + 0.08, 0, 2.4, 0.3, 0.46, "d"); for (let i = 0; i < 12; i++) { const a = (i / 6) * Math.PI, b = ((i + 1) / 6) * Math.PI, q = (t: number, r: number) => [e * 3.6 + Math.cos(t) * r, 1.6 + Math.sin(t) * r] as const, A = q(a, 0.36), B = q(b, 0.36), C = q(b, 0.62), E = q(a, 0.62); p.ink(i % 3 ? lime : red).quad(A[0], A[1], 0.56, E[0], E[1], 0.56, C[0], C[1], 0.56, B[0], B[1], 0.56); } }
  },
];

/**
 * One booth, seen from the counter side. The body is 4.9 wide and 2.9 deep, and
 * customers stand at z = 3. With the shutter down it is closed.
 */
export function drawStop(p: Press, kind: number, color: string, open: boolean) {
  const c = s(color), W = 2.45, D = 1.45, k = { wall: marble, trim: lime };
  p.ink(teal, M.block).box(-W - 0.04, W + 0.04, 0, 0.55, -D - 0.04, D, "ud");
  p.ink(marble, M.plaster).box(-W, W, 0.55, 4.0, -D, -D + 0.2, "udlr").box(-W, -W + 0.2, 0.55, 4.0, -D, D, "udfb").box(W - 0.2, W, 0.55, 4.0, -D, D, "udfb");
  const h = hole("cusp", 0, 3.9, 1.05, 2.15, 1.1, 7);
  wall(p.ink(marble, M.plaster), -W, W, 0.55, 4.0, [h], D);
  reveal(p.ink(marble, M.paint, { hollow: 0.2 }), h, D - 0.3, D, false);
  hood(p.ink(c), h, 0.22, D, D + 0.08, 0.6);
  for (const e of [-1, 1]) p.ink(c, M.jali, { phase: 60 }).face(e * 2.2 - 0.13, e * 2.2 + 0.13, 1.4, 3.2, D + 0.02);
  if (open) p.ink(s("#d9973f"), M.room, { phase: 17 + kind * 29 }).face(-W + 0.2, W - 0.2, 0.9, 3.95, -D + 0.22);
  else p.ink(c, M.slat).face(-1.98, 1.98, 1.0, 3.4, D - 0.28);
  // Counter with a painted front.
  p.ink(c, M.plank).box(-W, W, 0, 0.96, 1.36, 2.12, "ud");
  p.ink(marble).box(-W - 0.08, W + 0.08, 0.96, 1.09, 1.3, 2.21, "");
  for (let i = 0; i < 5; i++) p.ink(lime, M.paint, { line: 1 }).plate([[-1.96 + i * 0.98, 0.2], [-1.66 + i * 0.98, 0.5], [-1.96 + i * 0.98, 0.8], [-2.26 + i * 0.98, 0.5]], 2.12, 2.14);
  p.at(0, 0, D, 0, () => awning(p, 0, 4.0, 5.3, 1.75, c, true, true, kind * 3));
  // A curved board for the name, with a small dome behind it.
  p.ink(c).plate([[-2.5, 4.02], [2.5, 4.02], [2.5, 5.0], [1.5, 5.12], [0.9, 5.5], [0, 5.72], [-0.9, 5.5], [-1.5, 5.12], [-2.5, 5.0]], D - 0.14, D + 0.02, true);
  p.ink(lime).box(-2.62, 2.62, 4.0, 4.14, D - 0.24, D + 0.12, "");
  p.ink(s("#c79a80"), M.roof).slab(-W, W, -D, D - 0.14, 4.02);
  dome(p, 0, 4.02, -0.35, 0.95, copper, lime, 2);
  for (const e of [-1, 1]) chhatri(p, e * 2.0, 4.02, -0.95, 0.34, k, copper, 1);
  if (open) {
    WARES[kind]?.(p);
    for (let i = -2; i <= 2; i++) p.ink(glow, M.lamp, { glow: 1 }).lathe([[0.02, -0.12], [0.1, 0], [0.02, 0.12]], i * 1.05, 2.86 + 0.05 * i * i, 3.1, 6, true);
    for (const e of [-1, 1]) lantern(p, e * 1.5, 2.55, 1.0, 0.8, glow, 0.5);
  }
  if (kind < 4) {
    // The bus stop, on the kerb.
    p.ink(green).lathe([[0.2, 0], [0.2, 0.2], [0.09, 0.36], [0.07, 3.4], [0.12, 3.5], [0.02, 3.7]], 4.85, 0, 3.45, 8, true);
    const ring = (r: number): Pt[] => Array.from({ length: 16 }, (_, i) => [4.85 + Math.cos((i / 8) * Math.PI) * r, 2.85 + Math.sin((i / 8) * Math.PI) * r]);
    p.ink(red).plate(ring(0.52), 3.38, 3.52, true); p.ink(lime).plate(ring(0.36), 3.36, 3.54, true); p.ink(teal).box(4.28, 5.42, 2.74, 2.96, 3.34, 3.56, "");
  }
}
