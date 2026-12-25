import type { TreeKind } from "./scenery";

/**
 * Crown Park: four gardens round two crossing roads. North-west a great stepped
 * tank with a pavilion in the water, north-east a garden of channels, south-east
 * a cricket ground and south-west the minar. The drawing, the trees and the
 * terrain all read these shapes.
 */
const { abs, cos, PI, sin } = Math;

/** Open ground in each quarter: from the promenade beside the avenue to the pavement of the outer roads. */
export const QUARTER = { walk: 15.6, in: 21.2, out: 130.9, near: 13.1, far: 301.9 };
export const TANK = { x: -68, z: -181, w: 38, d: 91, cut: 13, water: -1.75, isle: 13 };
export const CHANNEL = { x: 76, z: -188, half: 2.1, pool: 10.5 };
export const OVAL = { x: 62, z: 207, w: 38, d: 84 };
export const MINAR = { x: -74, z: 158, r: 42 };
/** Openings in the railings: side of the avenue, where, and how wide. */
export const GATES: [number, number, number][] = [
  [-1, TANK.z, 5], [-1, -56, 5], [1, CHANNEL.z, 8], [1, -44, 5], [-1, MINAR.z, 9], [1, 104, 6], [-1, 40, 5], [1, 40, 5],
];

/**
 * The three places worth finding, measured from the middle of the park: the
 * observatory, the museum and the vault. The buildings, the walls that stop a car,
 * the name tags and the doors all read this list. `air` is the space a camera has
 * to go round: middle, half width, half depth and height.
 */
export const FINDS = [
  { x: -76, z: -56, tag: 21.5, air: [-76, -56, 9, 9, 18] },
  { x: 72, z: -44, tag: 13.6, air: [71, -44, 8.6, 10.4, 11.5] },
  { x: 56, z: 62, tag: 9.4, air: [62, 62, 3, 5.8, 7.5] },
] as const;
/** The hole in the ground for the stepwell in front of the vault. */
export const PIT = { x0: 46.5, x1: 62, z0: 54.8, z1: 69.2 };

export function parkTrees() {
  const out: [number, number, number, TreeKind][] = [];
  const put = (x: number, z: number, h: number, kind: TreeKind) => out.push([x, z, h + 2.2 * sin(x * 3.1 + z * 1.7), kind]);
  // Old shade trees arch over the avenue.
  for (const side of [-1, 1])
    for (let z = -290; z <= 290; z += 23.2) {
      if (abs(z) < 24 || (side > 0 && (abs(z + 200) < 17 || abs(z + 281) < 17))) continue;
      if (GATES.some(([s, at, w]) => s === side && abs(z - at) < w + 3)) continue;
      put(side * 19.2, z, 15.5, Math.round(z) % 3 ? "shade" : "gold");
    }
  // Date palms stand round the tank.
  const { x, z, w, d } = TANK;
  for (let v = -84; v <= 84; v += 14) {
    if (abs(v) > 8) put(x + w + 4.4, z + v, 14, "palm");
    if (abs(v + 3) > 16) put(x - w - 4.4, z + v, 14.5, "palm");
  }
  for (let u = -28; u <= 28; u += 14) { put(x + u, z - d - 4.4, 14, "palm"); put(x + u, z + d + 4.4, 14, "palm"); }
  for (let u = -118; u <= -30; u += 17.5) put(u, -293, 14, "flame");
  for (const v of [-262, -236, -210, -152, -126, -100]) put(-123.5, v, 15, "shade");
  put(-110, -36, 18, "banyan"); put(-34, -30, 14, "flame"); put(-118, -74, 14, "gold");
  // Cypresses in pairs along the channels, shade in the middle of each lawn.
  for (let v = -292; v <= -84; v += 10.4) if (abs(v - CHANNEL.z) > 17) for (const e of [-1, 1]) put(CHANNEL.x + e * 8.4, v, 10.5, "cypress");
  for (let u = 28; u <= 126; u += 10.4) if (abs(u - CHANNEL.x) > 17) for (const e of [-1, 1]) put(u, CHANNEL.z + e * 8.4, 10.5, "cypress");
  for (const [a, b, k] of [[34, -286, "flame"], [118, -286, "gold"], [34, -94, "gold"], [118, -94, "flame"], [34, -206, "shade"], [118, -206, "shade"], [34, -170, "shade"], [118, -170, "shade"], [112, -34, "shade"], [34, -30, "flame"]] as const) put(a, b, 14.5, k);
  // A ring of big trees watches the cricket.
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 2 * PI + 0.1, X = OVAL.x + cos(a) * (OVAL.w + 5.6), Z = OVAL.z + sin(a) * (OVAL.d + 7);
    // The cricket club stands on the east side and wants to see the game.
    if (X < 26 || X > 128 || Z > 299 || (Z < 126 && abs(X - OVAL.x) < 34) || (X > 95 && abs(Z - OVAL.z) < 50)) continue;
    put(X, Z, 13.5, (["shade", "shade", "gold", "flame"] as const)[i % 4]!);
  }
  for (const [a, b, k] of [[32, 74, "flame"], [104, 34, "banyan"], [120, 60, "gold"], [92, 74, "shade"], [36, 26, "shade"]] as const) put(a, b, 14, k);
  // Two lines of cypress lead to the minar, with flame trees round the square.
  for (let v = 24; v <= 108; v += 10.5) for (const e of [-1, 1]) put(MINAR.x + e * 10, v, 11, "cypress");
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * 2 * PI, X = MINAR.x + cos(a) * (MINAR.r + 5), Z = MINAR.z + sin(a) * (MINAR.r + 5);
    if (abs(X - MINAR.x) > 13 && X < -28) put(X, Z, 13, i % 2 ? "flame" : "gold");
  }
  for (const [a, b, k] of [[-108, 34, "shade"], [-112, 66, "flame"], [-42, 66, "gold"], [-34, 26, "shade"], [-112, 226, "banyan"], [-116, 252, "gold"], [-112, 284, "shade"], [-34, 226, "shade"], [-32, 256, "flame"], [-36, 286, "shade"], [-74, 290, "shade"]] as const) put(a, b, 14.5, k);
  return out;
}
