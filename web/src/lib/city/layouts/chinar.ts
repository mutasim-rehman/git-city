import { V, type Place } from "../placeLayout";

/** A house of the village: its middle, which way it looks, half its width and depth, how high its floor is above the ground, how many floors it has and how deep the terrace at its door is. */
export type Home = { x: number; z: number; yaw: number; w: number; d: number; up: number; floors: number; step: number };
/** The drawing reads these too, so a wall is always where a car meets it. */
export const HOMES = {
  headman: { x: -10.8, z: -13, yaw: 0.2, w: 5, d: 3.5, up: 0.7, floors: 2, step: 0.9 },
  spring: { x: 4.2, z: -13.4, yaw: -0.05, w: 4.7, d: 3.1, up: 2, floors: 1, step: 1.5 },
  corn: { x: 19.6, z: -12.6, yaw: -0.4, w: 4.2, d: 3.3, up: 0.5, floors: 2, step: 0.8 },
  shop: { x: -20.8, z: -2, yaw: 1.05, w: 3.9, d: 3.1, up: 0.35, floors: 2, step: 0.8 },
  weaver: { x: -16.2, z: -26.2, yaw: 0.3, w: 4.3, d: 3.3, up: 3.1, floors: 2, step: 1.8 },
  chilli: { x: 0.3, z: -27.6, yaw: -0.06, w: 4.5, d: 3.2, up: 4, floors: 2, step: 1.9 },
  smith: { x: 15.6, z: -26.8, yaw: -0.2, w: 4, d: 3.2, up: 3.5, floors: 2, step: 1.8 },
  barn: { x: 29, z: -23, yaw: -0.55, w: 4.2, d: 3.2, up: 0.5, floors: 1, step: 0.6 },
  cedar: { x: -12, z: -41, yaw: 0.14, w: 4.6, d: 3.3, up: 6.2, floors: 2, step: 1.6 },
  lime: { x: 16, z: -40.4, yaw: -0.22, w: 4.6, d: 3.3, up: 6.4, floors: 2, step: 1.6 },
} satisfies Record<string, Home>;
/** Dry-stone walls, from bend to bend. */
export const DYKES: [number, number][][] = [[[-22, -7.6], [-23.3, -12], [-23.9, -20.4]], [[24.8, -10.6], [30.4, -12.1], [36.4, -13.1]], [[-25, 33.2], [-19.4, 35.8], [-14.6, 38.8]], [[3.6, 50.4], [9, 53], [14.6, 56.8]]];
const along = (line: [number, number][]) => line.slice(1).map(([x, z], i): Solid => { const [u, v] = line[i]!; return [(x + u) / 2, (z + v) / 2, Math.hypot(x - u, z - v) / 2, 0.42, 1, Math.atan2(v - z, x - u)]; });
/** The lesson under the walnut tree: where the blackboard stands and which way it looks. */
export const LESSON = { x: 21.2, z: 35.7, yaw: -0.76 };
const before = (far: number): [number, number] => [LESSON.x + Math.sin(LESSON.yaw) * far, LESSON.z + Math.cos(LESSON.yaw) * far];
/** A house with its foot, the terrace at the door and the stair in front of it. */
const solid = ({ x, z, yaw, w, d, up, floors, step }: Home): Solid => { const m = (step + (up > 0.6 ? 1.25 : 0) - 0.4) / 2; return [x + Math.sin(yaw) * m, z + Math.cos(yaw) * m, w + 0.4, d + 0.4 + m, up + floors * 3.5 + 2.4, yaw]; };
type Solid = Place["solids"][number];
/** The outer edge of each terrace every 5.4 units from z -43, read from the land. The drawing finds the same lines. */
const EDGE = [
  [39.6, 38.3, 37.4, 37.3, 37.7, 38.1, 38.1, 38.7, 38.5, 40.5, 43.5, 44.7, 47.6, 48.3, 50.9], [47.9, 45.7, 44.7, 44.3, 44.1, 44.7, 44.9, 46.4, 47.1, 49, 50.2, 52, 53.4, 55, 56.5],
  [55.6, 53.4, 52.1, 50.5, 51, 51.3, 51.1, 51.7, 51.2, 53, 53.1, 54.9, 55.8, 57.4, 58.7], [62.6, 60.9, 59.4, 57.9, 57.4, 56, 56.8, 56.9, 57.5, 57.6, 57.5, 58.6, 59, 60.4, 61.4],
];
/** Ripe barley on the terraces. A terrace is flat and the hill is not, so stems are longer towards the wall. */
const crops: Place["trees"] = [0.7, 0.75, 0.95].flatMap((fall, k) => Array.from({ length: 14 }, (_, i) => i).filter((i) => (Math.floor((i + k * 2) / 4) + k * 2 + 2) % 3 === 1).flatMap((i) =>
  (k < 2 ? [0.1, 0.24, 0.4, 0.63, 0.78, 0.9] : [0.12, 0.4, 0.66, 0.88]).flatMap((t, m) => [0.25, 0.75].map((v, j): Place["trees"][number] => {
    const q = v + 0.12 * Math.sin(m * 2.4 + i * 1.7 + j), a = EDGE[k]![i]! * (1 - q) + EDGE[k]![i + 1]! * q, b = EDGE[k + 1]![i]! * (1 - q) + EDGE[k + 1]![i + 1]! * q;
    return ["crop", a - 0.3 + (b - a + 0.3) * t, -43 + 5.4 * (i + q), 1.35 + 0.3 * ((m * 0.37 + i * 0.29) % 1) + 0.15 + fall * t, 1.25];
  }))));

export const chinar: Place = {
  solids: [...Object.values(HOMES).map(solid),
    // Watchtower, mosque, the seat round the tree and its trunk.
    [3.4, -41.6, 3.7, 3.7, 28, -0.08], [24.1, 2.45, 6.4, 6.5, 8, -1.51], [1, 6, 5.9, 4.2, 1.5], [1, 6, 4.2, 5.9, 1.5], [1, 6, 1.5, 1.5, 14],
    // Dhaba: kitchen, stove, tea counter. Spring, school, blackboard and its two benches.
    [-24.2, 11.5, 6.5, 2.3, 5, -1], [-30.1, 11.4, 2.8, 0.9, 1.4, -1], [-26.8, 17.2, 2.1, 0.6, 1.4, -1], [6.6, -7.7, 1.9, 0.9, 1.3, -0.05], [27, 25, 7.1, 2.9, 6.6, -1.15], [...before(-0.2), 1.8, 0.4, 3, LESSON.yaw], [...before(3.25), 3.1, 0.4, 0.8, LESSON.yaw], [...before(4.95), 3.1, 0.4, 0.8, LESSON.yaw],
    // Fruit stall, tractor and cart, hay, the buffalo and its trough.
    [-9.4, 36.6, 2.3, 1, 3.6, -0.58], [10.7, 40.8, 1.4, 2.4, 2.4, 2.45], [7.6, 44.6, 1.5, 2, 2.2, 2.45], [35.4, -15.4, 1.7, 1.7, 4.6], [37, -19.4, 1.4, 1.4, 3.8], [24.4, -29.6, 1.5, 1.5, 4.2], [29.2, -15.4, 0.9, 2, 1.8, 1.9],
    ...DYKES.flatMap(along)],
  strolls: [[[0, 46], [-1.2, 38], [1.8, 29], [1.4, 19]], [[1, 17], [-8, 14], [-10.4, 5], [-7, -3], [1, -5], [9, -3], [12, 6], [9, 14]], [[-3, -5], [-3.2, -13], [-5.4, -19.6], [-7.6, -27], [-4.4, -34], [-2.8, -46]], [[11.6, -5], [11.4, -13], [9, -19.6], [7.4, -27], [8.4, -34], [9.4, -46]], [[-32, 27.6], [-24, 24], [-12, 15.6]], [[14, 12], [20, 17.6], [16, 24], [7, 21]]],
  trees: [["flame", 1, 6, 31, 1.12], ["shade", 22.4, 34.6, 15, 1.1], ["gold", -25, -13.4, 12], ["gold", 33.6, 16.4, 10], ["flame", 32.4, 37, 11],
    ["poplar", -17.4, -51, 19], ["poplar", -13, -52.6, 21], ["poplar", -8.6, -51.4, 18], ["poplar", 14.6, -51.6, 20], ["poplar", 19, -50.4, 22], ["poplar", 23.6, -49, 19], ["poplar", 28, -46.6, 21], ["poplar", 36.6, -30.6, 18], ["poplar", 37.6, -26, 20], ["cypress", 33, -3.2, 14], ["cypress", 33.6, 8.6, 15], ["deodar", 2, -55, 24], ["deodar", 33, -40, 20],
    ["bougain", -16.6, 2.4, 4.6], ["bougain", 9.9, -9.6, 4], ["bush", -5.6, -8.6, 1.6], ["bush", -21.6, -17.6, 2.2], ["bush", -20.4, -21.6, 1.8], ["fern", -9.6, -31.4, 1.4], ["bush", 21.4, -34.4, 2], ["bush", 11.4, -31.8, 1.4], ["flower", -15.6, -8.4, 1], ["flower", 14.2, -8.2, 1], ["flower", 17.4, 10.2, 1], ["flower", 18, -4.2, 0.9], ["reed", 39.4, -8.2, 2], ["reed", 39, -11, 1.8], ["grass", 34, -6, 1.2], ["grass", -3.6, 24, 1.1], ["grass", 6.4, 26, 1.2], ["grass", -12, 20.6, 1], ["flower", -20.6, 25.8, 1], ["bush", -21.6, 31.8, 1.7], ["bush", -23, 33, 1.3], ["bush", 31.6, 30.8, 1.8], ["grass", 27, 14, 1.1],
    ...([-23.8, -22.6, -21.4, -20.2] as const).flatMap((x): Place["trees"] => [["crop", x, -34, 1.9], ["crop", x + 0.4, -31.6, 1.8]]), ...crops],
  props: [["matkas", -13.6, -7.4, 0.3], ["crates", -6.4, 38.6, 0.5], ["crates", -12.6, 35.4, -0.4], ["barrels", -21.6, 5.6, 0.4], ["charpai", -11.4, 10.8, 0.6], ["bikes", 20.6, 16.4, 0.4], ["bikes", 21.8, 15.6, 0.6], ["pots", -16.2, 5.2, 1.1], ["cart", 9, 23.4, -1.3], ["sign", -30.6, 25.4, -0.9]],
  cars: [[V.lorry, -31.6, -2.4, Math.PI - 0.24], [V.jeep, 18.4, 47.6, 0.9], [V.motorbike, -34.6, 20.4, 0.5], [V.motorbike2, -33.4, 22, 0.6]],
  smoke: [[-14.1, 17.4, -28.1, 0.9], [17.9, 11.4, -15.3, 0.7], [-16.7, 21.4, -41.6, 1], [-33.4, 1.8, 8.4, 0.55]],
  clear: 58,
};
