/**
 * The old residential quarter of Prospect Row: the four lanes north and south of
 * the market halls. Hardly a shop here. People live on the ground floor, the
 * lanes are brick, and the street belongs to children, elders and goats.
 * Everything that changes inside the quarter asks here first. Plain data only.
 */
import { massing } from "./massing";
import { parcels, shores } from "./sound";

const { abs, floor, sin } = Math;
const ROW = shores[2]!;
/** Half the length of the quarter, and how far from the market its lanes begin and end. */
const WIDE = 446, NEAR = 157, DEEP = 368;
/** From the middle of a lane to the house fronts. The fronts differ by a hand's breadth. */
export const TO_WALL = 17.8;

/** Does this point lie in the quarter? House fronts, pavements and roadway all count. */
export const mohalla = (x: number, z: number) => {
  const a = abs(z - ROW.z);
  return abs(x - ROW.x) < WIDE && a > NEAR && a < DEEP;
};
/** The lanes that run through it from west to east. */
export const LANES = [-3, -2, 2, 3].map((k) => ROW.z + k * ROW.d);

const rand = (a: number, b = 0) => { const v = sin(a * 91.7 + b * 37.3 + 4.1) * 43758.5453; return v - floor(v); };

/** Six ways to meet the street. `old`: a carved door with benches. `wall` is the long side of a corner house. */
export type FrontKind = "old" | "shop" | "gate" | "veranda" | "tiled" | "wall";
/** How a house meets the street, and which way round. The seed is the one its front wall is drawn with. */
export function frontOf(seed: number): { kind: FrontKind; flip: 1 | -1 } {
  const r = rand(seed % 9973, 1);
  return { kind: r < 0.3 ? "old" : r < 0.42 ? "shop" : r < 0.6 ? "gate" : r < 0.82 ? "veranda" : "tiled", flip: rand(seed % 9973, 2) < 0.5 ? 1 : -1 };
}
/** What sticks out of a front far enough to walk into: middle, half width, depth and height, on a wall of width `w`. */
export function ledges(kind: FrontKind, flip: 1 | -1, w: number): { x: number; half: number; out: number; high: number }[] {
  if (kind === "old") return [-1, 1].map((e) => ({ x: e * 4.5, half: 2.35, out: 1.3, high: 0.9 }));
  if (kind === "veranda") return [{ x: 0, half: w / 2 - 0.1, out: 2.75, high: 0.55 }];
  if (kind === "tiled") return [{ x: -flip * 2.6, half: 2.6, out: 0.85, high: 1.0 }];
  return [];
}

export type Stoop = { x: number; z: number; w: number; d: number; h: number };
/** Every raised bench and veranda floor in the quarter, in world places. */
export function stoops(): Stoop[] {
  return parcels().flatMap((b): Stoop[] => {
    const m = massing({ ...b, sectorId: b.id, architecture: b.kind as never }), front = b.z + (m.front * m.d) / 2;
    if (!mohalla(b.x, front)) return [];
    const { kind, flip } = frontOf(m.houses[0]!.seed);
    return ledges(kind, flip, m.w).map(({ x, half, out, high }) => ({ x: b.x + m.front * x, z: front + (m.front * out) / 2, w: half, d: out / 2, h: high }));
  });
}

export type Shade = { x: number; z: number; h: number; wide: number; kind: "shade" | "banyan" | "flame"; seat: boolean };
/** Old trees along the lanes. Most have a round seat built about the trunk. */
export function shades(): Shade[] {
  const out: Shade[] = [];
  LANES.forEach((z, i) => {
    for (let a = -ROW.n; a < ROW.n; a++) for (const side of [-1, 1]) {
      const r = rand(a * 13 + i * 5, side), x = ROW.x + (a + 0.5) * ROW.w + (r - 0.5) * 46 + side * 13;
      if (rand(a + i * 7, side * 3) < 0.34) continue;
      const big = rand(a * 3 + i, side * 5) < 0.2;
      out.push({ x, z: z + side * (big ? 11.3 : 10.4), h: big ? 13.5 : 12 + 3.5 * r, wide: big ? 0.9 : 1.05, kind: big ? "banyan" : r > 0.72 ? "flame" : "shade", seat: true });
    }
  });
  return out;
}
