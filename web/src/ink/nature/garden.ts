import { seen } from "../palette";
import { SPREAD, type Species } from "./trees";

/** Numbers kept for one plant: x, y, z of its foot, width, height, depth, turn, colour. */
export const STRIDE = 8;
/** Every plant of a place, one long list for each kind. Lists move between threads without copying. */
export type Garden = Partial<Record<Species, number[] | Float32Array>>;

/** The colour each species has in the late sun. */
export const LEAF: Record<Species, string[]> = {
  shade: ["#7f7c30", "#74742c", "#8c8338", "#6b7031"],
  banyan: ["#6c6f2c", "#787630"],
  flame: ["#c2482b", "#b53c27", "#cd5a2f"],
  gold: ["#d99f2b", "#d1922a", "#e2ae38"],
  blossom: ["#d9766a", "#cf655f", "#e39277"],
  cypress: ["#4c6634", "#435c33"],
  poplar: ["#848636", "#a5852f", "#747f35"],
  palm: ["#7d8b3a", "#8b9440"],
  bougain: ["#ad2a5e", "#a02556", "#bd3f63"],
  chir: ["#66733a", "#5b6b39"],
  deodar: ["#48683f", "#54703f", "#3d5f42"],
  cedar: ["#46694a", "#3c5e49", "#557347", "#4b6a3e"],
  elder: ["#4d6c43", "#40624a"],
  fern: ["#6f8436", "#5f7a38", "#84903a", "#4f7040", "#a56c33"],
  bush: ["#7c7c32", "#6c7030", "#8d8438"],
  flower: ["#e6ae34", "#d9562f", "#eadcc0", "#c22d72"],
  grass: ["#a39a3e", "#8f9038", "#b5a548"],
  reed: ["#a8a04a", "#97953f", "#7d963b"],
  crop: ["#cfa945", "#b9a640", "#8c9a3a"],
};
const paints = new Map<string, number>();
/** A colour for this kind of plant, picked by a number from 0 to 1. */
export const leafOf = (kind: Species, r: number) => seen(LEAF[kind][Math.min(LEAF[kind].length - 1, Math.floor(r * LEAF[kind].length))]!);
const inkOf = (c: string) => {
  let v = paints.get(c);
  if (v === undefined) paints.set(c, (v = parseInt(c.slice(1), 16)));
  return v;
};

/** Plants one more. Size, turn and colour vary a little from place to place. */
export function sow(garden: Garden, kind: Species, x: number, y: number, z: number, h: number, wide = 1, tint?: number) {
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, r = v - Math.floor(v), w = h * SPREAD[kind] * wide * (0.9 + 0.2 * r);
  ((garden[kind] ??= []) as number[]).push(x, y, z, w, h, w, r * 41, inkOf(leafOf(kind, tint ?? (r * 7.31) % 1)));
}
/** Along the box, across it, what grows there and how high. */
const BOX: [number, number, Species, number][] = [
  [-1.02, 0.1, "bush", 0.95], [-0.32, -0.1, "bush", 1.25], [0.4, 0.04, "bush", 1.05], [1.02, -0.08, "bush", 0.95], [-0.66, 0.36, "bush", 0.7], [0.78, 0.38, "bush", 0.72], [-0.9, -0.38, "bush", 0.7], [0.3, -0.4, "bush", 0.72],
  [-0.62, 0.2, "flower", 1.05], [0.06, 0.32, "flower", 1.15], [0.72, 0.18, "flower", 1], [-0.5, -0.32, "flower", 1.05], [0.72, -0.32, "flower", 1.1],
];
/** What grows in a street flower box that stands at (x, y, z) and is turned by yaw. One box, one colour of flower. */
export function fillBox(garden: Garden, x: number, y: number, z: number, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), v = Math.sin(x * 3.1 + z * 7.7) * 91.7, tint = v - Math.floor(v);
  for (const [u, w, kind, h] of BOX) sow(garden, kind, x + u * c + w * s, y + 0.84, z - u * s + w * c, h, 0.9, kind === "flower" ? tint : undefined);
}
/** Moves everything from one garden into another. */
export function gather(into: Garden, from: Garden) {
  for (const k of Object.keys(from) as Species[]) { const list = (into[k] ??= []) as number[]; for (const v of from[k]!) list.push(v); }
}
/** Finished lists, ready to hand to another thread. */
export function bundle(garden: Garden, buffers?: Transferable[]): Garden {
  const out: Garden = {};
  for (const k of Object.keys(garden) as Species[]) { const a = Float32Array.from(garden[k]!); out[k] = a; buffers?.push(a.buffer); }
  return out;
}
