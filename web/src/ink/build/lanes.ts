import { LANES } from "@/lib/city/mohalla";
import { shores } from "@/lib/city/sound";
import { seen } from "../palette";
import type { BoardName } from "./boards";
import { lantern, lime, type Extras } from "./facade";
import { chhatri } from "./house";
import type { Landmark } from "./landmarks";
import { M, Press, hole, hood, reveal, wall, type Pt } from "./press";
import { board, swan } from "./places/kit";

/**
 * The gates of the old quarter. Each of its four lanes begins on both sides of
 * the avenue with a brick gate: a wide arch for carts and cars, a small one on
 * each side for people, and the name of the lane painted over it.
 */
const { PI, cos, sin } = Math, s = seen;
const brick = s("#b5563f"), inner = s("#9c4a38"), stone = s("#ecc79a"), glow = s("#ffcf7a"), cream = s("#f5e3bf"), brass = s("#d9a441"), wood = s("#8a5636"), dove = s("#8b97a3");
type Dress = { name: BoardName; dome: string; tile: string; star: string };
const DRESS: Dress[] = [
  { name: "poets", dome: s("#2f7f7c"), tile: s("#2c4f7c"), star: s("#e6b04a") },
  { name: "pigeon", dome: s("#35558c"), tile: s("#2e7a78"), star: s("#e9ae3c") },
  { name: "jasmine", dome: s("#5f8a4a"), tile: s("#a8362f"), star: s("#f0d8ae") },
  { name: "kites", dome: s("#a8362f"), tile: s("#2c4f7c"), star: s("#e0803a") },
];
/** From the middle of the avenue to the gate, then half its width and half its thickness. */
const OUT = 15.35, HALF = 17.7, T = 0.75;
/** Where the middle block and the lower wings end. */
const MID = 10.1, HIGH = 12.7, LOW = 8.3;
/** Piers as middle and half width: the outer ones lean on the corner houses. */
const PIERS: [number, number][] = [[-16.7, 1], [-9, 1.3], [9, 1.3], [16.7, 1]];

const starOf = (x: number, y: number, r: number, k = 0.46, n = 8): Pt[] => Array.from({ length: n * 2 }, (_, i): Pt => { const a = (i / n) * PI, q = i % 2 ? r * k : r; return [x + sin(a) * q, y + cos(a) * q]; }).reverse();

function pigeon(p: Press, x: number, y: number, z: number, turn: number) {
  p.at(x, y, z, turn, () => p.ink(dove).rod(-0.16, 0.13, 0, 0.12, 0.2, 0, 0.09).rod(0.1, 0.2, 0, 0.17, 0.36, 0, 0.055).rod(-0.14, 0.14, 0, -0.36, 0.09, 0, 0.045));
}

/** One gate. Its front, +z, looks at the avenue. */
function laneGate(p: Press, d: 0 | 1 | 2, out: Extras, k: Dress) {
  const fine = d > 1, near = d > 0;
  const main = hole("cusp", 0, 15.4, 0, 5.0, 4.3, fine ? 26 : near ? 12 : 6), side = [-1, 1].map((e) => hole("cusp", e * 13, 5.4, 0, 3.5, 2.3, fine ? 18 : near ? 9 : 4));
  for (const turn of [0, PI]) p.at(0, 0, 0, turn, () => {
    p.ink(brick, M.brick);
    wall(p, -MID, MID, 0, HIGH, [main], T); wall(p, -HALF, -MID, 0, LOW, [side[0]!], T); wall(p, MID, HALF, 0, LOW, [side[1]!], T);
    if (!near) return;
    p.ink(stone, M.ring); hood(p, main, 0.66, T, T + 0.18, 1.1); for (const h of side) hood(p, h, 0.44, T, T + 0.16, 0.7);
    // Glazed panels on the two middle piers, a star in each corner over the arch.
    for (const e of [-1, 1]) {
      p.ink(lime).box(e * 9 - 0.92, e * 9 + 0.92, 5.7, 9.3, T, T + 0.1, "b"); p.ink(k.tile, M.paint, { line: 1 }).face(e * 9 - 0.74, e * 9 + 0.74, 5.88, 9.12, T + 0.12);
      p.ink(k.star, M.paint, { line: 1 }).plate(starOf(e * 6.3, 9.5, 0.86), T, T + 0.1); p.ink(k.tile, M.paint, { line: 1 }).plate(starOf(e * 6.3, 9.5, 0.4), T + 0.1, T + 0.13);
      if (!fine) continue;
      for (const y of [6.7, 8.3]) { p.ink(cream, M.paint, { line: 1 }).plate(starOf(e * 9, y, 0.62, 0.55), T + 0.12, T + 0.15); p.ink(k.star, M.paint, { line: 1 }).plate(starOf(e * 9, y, 0.27, 0.6), T + 0.15, T + 0.18); }
      p.ink(k.star, M.paint, { line: 1 }).plate([[e * 9 - 0.26, 7.5], [e * 9, 7.2], [e * 9 + 0.26, 7.5], [e * 9, 7.8]], T + 0.12, T + 0.15);
      // A shallow niche below, with a lamp that is never let go out.
      const niche = hole("cusp", e * 9, 0.9, 2.4, 3.6, 0.7, 8);
      p.ink(stone, M.ring); hood(p, niche, 0.2, T, T + 0.1, 1.2); p.ink(s("#5a3a2c"), M.paint, { hollow: 0.5 }).plate([[e * 9 - 0.45, 2.4], [e * 9 + 0.45, 2.4], ...niche.head.slice().reverse()], T, T + 0.02);
      p.ink(glow, M.lamp, { phase: 9 }).lathe([[0.02, 0], [0.12, 0.04], [0.05, 0.26], [0.01, 0.34]], e * 9, 2.5, T + 0.14, 6, true); p.ink(lime).box(e * 9 - 0.6, e * 9 + 0.6, 2.24, 2.42, T, T + 0.34, "b");
    }
    // Bands that tie the piers together.
    p.ink(stone).box(-MID, -7.7, 4.72, 5.0, T, T + 0.2, "b").box(7.7, MID, 4.72, 5.0, T, T + 0.2, "b");
    board(p, out, k.name, 0, 11.1, T, 10.6);
    for (const x of [-3.6, 0, 3.6]) swan(p, x, 11.95, T + 0.1, k.dome, d, 1.15);
  });
  // The thickness of the wall, the ends of the middle block, the feet.
  p.ink(inner, M.brick, { hollow: 0.22 }); reveal(p, main, -T, T, false); for (const h of side) reveal(p, h, -T, T, false);
  p.ink(brick, M.brick).box(-MID, MID, LOW, HIGH, -T, T, "fbud");
  p.ink(lime); for (const [x, w] of PIERS) p.box(x - w - 0.12, x + w + 0.12, 0, 0.95, -T - 0.14, T + 0.14, "d");
  // Cornices.
  p.box(-HALF, -MID, LOW, LOW + 0.34, -T - 0.28, T + 0.28, "r").box(MID, HALF, LOW, LOW + 0.34, -T - 0.28, T + 0.28, "l").box(-MID - 0.32, MID + 0.32, HIGH, HIGH + 0.4, -T - 0.34, T + 0.34, "");
  if (near) p.box(-MID - 0.16, MID + 0.16, 10.02, 10.22, -T - 0.14, T + 0.14, "");
  // Battlements shaped like flames, lower on the wings.
  if (near) {
    p.ink(brick, M.brick);
    const merlon = (x: number, y: number, w: number, h: number) => p.plate(fine ? [[x - w, y], [x + w, y], [x + w, y + h * 0.42], [x + w * 0.5, y + h * 0.72], [x, y + h], [x - w * 0.5, y + h * 0.72], [x - w, y + h * 0.42]] : [[x - w, y], [x + w, y], [x, y + h]], -0.2, 0.2, true);
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) merlon(e * (MID + 1 + i * 1.22), LOW + 0.34, 0.5, 1.05);
    for (let i = 0; i < 11; i++) if (Math.abs(i - 5) > 0) merlon((i - 5) * 1.3, HIGH + 0.4, 0.54, 1.15);
  }
  for (const e of [-1, 1]) chhatri(p, e * 9, HIGH + 0.4, 0, 1.12, { wall: lime, trim: lime }, k.dome, d, 4);
  if (near) { p.ink(brass).rod(0, HIGH + 0.4, 0, 0, HIGH + 1.8, 0, 0.09); p.ink(k.star).plate(starOf(0, HIGH + 2.4, 0.92), -0.09, 0.09, true); }
  // Lanterns in every arch. They light the ground at each level of detail.
  p.shine(0, 0, 4, 12, 0.95); p.shine(0, 0, -4, 12, 0.85); for (const e of [-1, 1]) p.shine(e * 13, 0, 0, 7.5, 1);
  if (!near) return;
  lantern(p, 0, 6.5, 0, 2.1, glow, 1.5); for (const e of [-1, 1]) lantern(p, e * 13, 3.7, 0, 1.25, glow, 1.3);
  if (!fine) return;
  for (const [x, y, t] of [[-15.2, LOW + 1.4, 0.4], [-12.9, LOW + 1.4, 2.6], [3.9, HIGH + 1.55, 1.2], [5.3, HIGH + 1.55, 4.2], [14, LOW + 1.4, 3.4], [16.4, LOW + 1.4, 5.6]] as const) pigeon(p, x, y, 0, t);
  // The watchman has sat here since the gate was built, or so he says.
  p.ink(wood, M.plank).lathe([[0.3, 0.1], [0.26, 0.6], [0.34, 0.66], [0.34, 0.72], [0.02, 0.72]], -16.5, 0, T + 0.75, 8, true);
  const [X, Y, Z] = p.spot(-16.5, 0.1, T + 0.78), [U, V, Q] = p.spot(-14.9, 0.1, T + 1.6);
  out.people.push({ x: X, y: Y, z: Z, yaw: p.yaw, seed: 411 + k.name.length, seated: true, pose: 1, look: "elder" }, { x: U, y: V, z: Q, yaw: p.yaw - 1.9, seed: 733 + k.name.length, seated: false, pose: 2, look: "sadri" });
}

/** The eight gates, each standing between the two corner houses at the mouth of its lane. */
export function laneGates(): Landmark[] {
  const row = shores[2]!;
  return LANES.flatMap((z, i) => [-1, 1].map((e): Landmark => {
    const x = row.x + e * OUT;
    return { name: "Lane gate", x, z, blocks: PIERS.map(([at, w]) => [x, z + at, T + 0.14, w + 0.12, HIGH]), draw: (p, _high, d, out) => p.at(x, 0, z, (-e * PI) / 2, () => laneGate(p, d, out, DRESS[i]!)) };
  }));
}

