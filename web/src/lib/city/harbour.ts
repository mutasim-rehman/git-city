/**
 * Saffron harbour, the fishing village across the bay. The land, the drawing, the
 * physics and the people all read their positions from here. The quay runs north to
 * south with water on its west side, and the village climbs the hill behind it.
 */
const { abs, hypot, max, min, sin } = Math;
export const QUAY = { x0: 1812, x1: 1850, z0: -975, z1: -705, y: -4.7, front: 1834 } as const;
/** Where the two bridges from the pier come ashore. Stairs climb the hill in line with them. */
export const BRIDGES = [-905, -775] as const;
export const BRIDGE_HALF = 5;
/** Where a bridge leaves the pier. */
export const PIER = 1768;
export const STAIRS = [-905, -840, -775] as const;
/** The terrace behind the first row of houses. */
export const TERRACE = { x0: 1850, x1: 1857.5, y: 2.4 } as const;
/** Stepped lanes from the terrace up through the village: z, the x where each one ends, and its height there. */
export const LANES: readonly (readonly [number, number, number])[] = [[-905, 1900, 25], [-840, 1915, 33], [-775, 1900, 25]];
/** Timber jetties: z and length. */
export const JETTIES: readonly (readonly [number, number])[] = [[-945, 24], [-840, 17], [-735, 24]];
export const JETTY_HALF = 1.7;
/**
 * The headland that carries the light. It runs west from the mountain to a tip in the sea:
 * the middle and height of the yard at the tip, the radius of the yard, the distance from
 * the ridge to the foot of the rock, where it joins the mountain, and its height there.
 */
export const LIGHT = { x: 1803, z: -1028, y: 32, yard: 13, foot: 34, back: 1858, low: 27 } as const;
/** A long flight up to the headland from the north end of the quay, and the path from there to the light. */
export const FLIGHT = { x: 1844, z0: -975, z1: -1012, half: 2.3 } as const;
export const PATH = { x0: 1816, x1: 1838, z: -1018, half: 2.3 } as const;
/** Height of the ridge at a place along the headland. */
export const ridgeY = (x: number) => LIGHT.y + (LIGHT.low - LIGHT.y) * max(0, min(1, (x - PATH.x0) / (PATH.x1 - PATH.x0)));
/** Height of a lane at a place along it. */
export const laneY = ([, x1, y1]: readonly [number, number, number], x: number) => TERRACE.y + ((y1 - TERRACE.y) * (x - TERRACE.x1)) / (x1 - TERRACE.x1);
export const flightY = (z: number) => QUAY.y + ((LIGHT.low - QUAY.y) * (z - FLIGHT.z0)) / (FLIGHT.z1 - FLIGHT.z0);

/** Distance from the ridge of the headland. */
const headland = (x: number, z: number) => hypot(x - max(LIGHT.x, min(LIGHT.back, x)), z - LIGHT.z);
const smooth = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Cuts a bowl into the mountain for the village, raises the rock for the light, and keeps the soil below everything built. */
export function cove(x: number, z: number, h: number) {
  const u = x - QUAY.x1, v = abs(z + 840), side = smooth(176, 122, v);
  if (u > -2 && side > 0) {
    const slope = (u < 98 ? u * 0.62 - 9 : 51.8 + (u - 98) * 2.4) + (3.4 * sin(z * 0.047) + 2.2 * sin(z * 0.019 + x * 0.03)) * smooth(10, 50, u) + max(0, v - 104) * 0.45;
    h += ((u < 34 ? slope : min(h, slope)) - h) * side;
  }
  const r = headland(x, z), top = ridgeY(x) - 0.5;
  if (r < 62) h = min(top + max(0, r - 19) * 1.15, max(h, top - max(0, r - LIGHT.yard) * 3));
  const out = hypot(max(0, QUAY.x0 - 4 - x, x - TERRACE.x1 - 0.5), max(0, v - 135));
  h = min(h, (x < QUAY.x1 ? QUAY.y : TERRACE.y) - 0.7 + max(0, out - 12) * 1.3 + max(0, out - 40) * 4);
  for (const lane of LANES) { const d = abs(z - lane[0]); if (d < 40 && u > -6 && x < lane[1] + 14) h = min(h, laneY(lane, x) - 1 + max(0, d - 13) * 1.2); }
  if (z < FLIGHT.z0 && z > FLIGHT.z1 - 3) h = min(h, flightY(z) - 1 + max(0, abs(x - FLIGHT.x) - 13) * 1.2 + max(0, abs(x - FLIGHT.x) - 34) * 4);
  return h;
}
/** Distance to the nearest built edge here, for the foam that gathers along walls. */
export const harbourEdge = (x: number, z: number) =>
  x < 1700 ? Infinity : min(max(abs(x - (QUAY.x0 + QUAY.x1) / 2) - (QUAY.x1 - QUAY.x0) / 2, abs(z + 840) - 135), headland(x, z) - LIGHT.foot - 1);

/** What a house on the quay is used for. */
export type Trade = "home" | "shop" | "tea" | "store";
export type Roof = "lean" | "ridge" | "flat" | "gable";
export type House = {
  /** Middle of the front along the quay, half the width, and how far the front stands back. */
  z: number; W: number; back: number;
  trade: Trade; low: number; high: number; roof: Roof; paint: string; wood: string;
  cloth?: string; striped?: boolean; cell?: number; balcony?: boolean; seed: number;
};
type Row = [trade: Trade, wide: number, low: number, high: number, roof: Roof, paint: string, wood: string, cloth?: string, cell?: number, balcony?: boolean];
const W0 = "#f6e9d4", W1 = "#f1dcc2", W2 = "#f8eedc", PINK = "#e6b49c", OCHRE = "#e6b566", CLAY = "#d9825c", SKY = "#a9c4bb";
const TEAL = "#23807c", DEEP = "#1f6a72", BLUE = "#35668f", WOOD = "#7b4a30", GREEN = "#3e8c72";
/** The four blocks of the front row, from south to north. A star marks striped cloth. */
const ROWS: [from: number, to: number, Row[]][] = [
  [-708, -771.4, [
    ["home", 12, 5.2, 0, "lean", W0, TEAL], ["tea", 15, 4.5, 3.7, "ridge", W2, TEAL, "*#e2a63a", 16], ["store", 11, 5.7, 0, "flat", W1, BLUE],
    ["shop", 13, 4.5, 3.6, "lean", W0, DEEP, "#2f6f9f", 52], ["home", 12, 4.6, 3.7, "gable", OCHRE, TEAL, undefined, undefined, true],
  ]],
  [-778.6, -836.4, [
    ["shop", 13, 4.5, 3.7, "ridge", W2, TEAL, "*#2f8583", 31], ["home", 10, 5.4, 0, "flat", PINK, WOOD], ["tea", 16, 4.7, 3.8, "lean", W0, TEAL, "*#c93c3e", 20, true],
    ["store", 11, 5.9, 0, "gable", W1, DEEP], ["home", 11, 4.5, 3.6, "flat", W0, BLUE],
  ]],
  [-843.6, -901.4, [
    ["shop", 12, 4.5, 0.9, "lean", SKY, WOOD, "#e2a63a", 55], ["home", 12, 4.6, 3.8, "ridge", W0, TEAL, undefined, undefined, true], ["shop", 12, 4.5, 3.6, "flat", CLAY, DEEP, "*#e9d3a4", 58],
    ["store", 12, 6, 0, "lean", W2, TEAL], ["home", 11, 4.5, 3.7, "gable", W1, GREEN],
  ]],
  [-908.6, -972, [
    ["tea", 15, 4.6, 3.7, "ridge", W0, TEAL, "*#2f6f9f", 23], ["home", 11, 5.3, 0, "flat", W1, BLUE], ["shop", 13, 4.5, 3.7, "lean", OCHRE, DEEP, "#c93c3e", 24],
    ["home", 11, 5.2, 0, "lean", W2, TEAL], ["store", 13, 4.8, 3.6, "gable", W0, TEAL],
  ]],
];
export const HOUSES: House[] = ROWS.flatMap(([from, to, row], g) => {
  const k = (from - to) / row.reduce((s, r) => s + r[1], 0);
  let z = from;
  return row.map(([trade, wide, low, high, roof, paint, wood, cloth, cell, balcony], i) => {
    const w = wide * k, seed = g * 17 + i * 5 + 3;
    z -= w;
    return { z: z + w / 2, W: w / 2, back: [0.3, 1.1, 0, 0.8, 0.5][(seed * 3) % 5]!, trade, low, high, roof, paint, wood, cloth: cloth?.replace("*", ""), striped: cloth?.startsWith("*"), cell, balcony, seed };
  });
});
