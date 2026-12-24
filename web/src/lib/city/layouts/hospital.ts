import { Q, V, row, type Place } from "../placeLayout";

/** The house is symmetrical about x = 1.75. Everything here is measured from that line and moved over at the end. */
const MID = 1.75;
const from = <T extends [unknown, number, ...unknown[]]>(list: T[]) => list.map((a) => [a[0], a[1] + MID, ...a.slice(2)] as unknown as T);
const solids: Place["solids"] = [
  // The old house, its pediment, the clock and the steps.
  [0, -5.45, 29.4, 9.6, 15.6], [0, -2, 8.8, 6.4, 19], [0, -5, 3.8, 3.8, 36], [0, 4.9, 7.3, 0.9, 0.9],
  // The portico stands on piers, so there is a way through it from side to side.
  ...[-7.95, -3.25, 3.25, 7.95].map((x): Place["solids"][number] => [x, 15.6, 0.75, 1, 6.3]), ...[-8.2, 8.2].flatMap((x): Place["solids"] => [[x, 4.7, 0.5, 0.9, 6.3], [x, 14.5, 0.5, 0.9, 6.3]]), [0, 10.2, 9.3, 6.9, 4.2, 0, 6.3],
  // Wings, their steps, the emergency roof on its posts.
  [-30.1, 16.9, 6.7, 13.3, 14], [30.1, 16.9, 6.7, 13.3, 14], [-22.8, 16.9, 0.7, 1.8, 0.9], [22.8, 16.9, 0.7, 1.8, 0.9], [30.1, 35.6, 6, 5.6, 1.9, 0, 5.2], ...[24.7, 35.5].flatMap((x): Place["solids"] => [[x, 34.65, 0.45, 0.45, 5.4], [x, 40.15, 0.45, 0.45, 5.4]]),
  // The new block, its stair, the landing deck and the glazed bridge.
  [0, -40, 25.3, 10.8, 28.5], [27, -40, 3.2, 4.8, 36], [-10.5, -40, 8, 8, 2.8, 0, 27.6], [0, -22.7, 2.7, 7.8, 4.6, 0, 5.2], [0, -27.1, 2.2, 0.3, 5.2], [0, -19.1, 2.2, 0.3, 5.2],
  // Boiler house, stack, gas bottles, drying sheets.
  [33.2, -25, 4.2, 4.7, 4.6], [35.4, -27.7, 1.7, 1.7, 18], [33.4, -8, 4, 2.1, 5], [-33.6, -6.4, 3.6, 7.2, 3.1],
  // Fence and gates.
  [-29, 49.4, 9.5, 0.6, 2.8], [-6.5, 49.4, 5.2, 0.6, 3], [6.5, 49.4, 5.2, 0.6, 3], [21.6, 49.4, 2, 0.6, 3], [37.5, 49.4, 1.2, 0.6, 3], [-38, 40.2, 0.35, 9.2, 2.3], [38, 40.2, 0.35, 9.2, 2.3], [-38, -12.6, 0.3, 43.6, 2], [38, -12.6, 0.3, 43.6, 2],
  // The garden: the seat round the tree, the beds, two lamps and the flag.
  [-7.7, 33.8, 3.9, 3.9, 0.7], [3.1, 26.2, 0.7, 2.6, 0.8], [3.1, 38.6, 0.7, 2.6, 0.8], [-3.1, 24.8, 0.7, 2.2, 0.8], [-3.1, 39.9, 0.7, 1.7, 0.8], [-14.1, 4.8, 4.9, 0.6, 1], [14.1, 4.8, 4.9, 0.6, 1], [-22, 25.3, 0.8, 3.8, 1], [22, 25.3, 0.8, 3.8, 1], [-7.2, 23.9, 0.3, 0.3, 6], [7.2, 23.9, 0.3, 0.3, 6], [16.1, 4.8, 0.3, 0.3, 17],
  // Tea and flowers by the gate.
  [-30.4, 52.3, 2.4, 1.2, 4], [5.6, 52.5, 2.2, 0.6, 1],
];
/** Flowers for a bed, one after the other. */
const flowers = (x0: number, z0: number, x1: number, z1: number, n: number) => Array.from({ length: n }, (_, i): Place["trees"][number] => ["flower", x0 + ((x1 - x0) * i) / (n - 1), z0 + ((z1 - z0) * i) / (n - 1), 1.35 + 0.16 * (i % 2), 0.95]);
export const hospital: Place = {
  solids: solids.map(([x, ...rest]) => [x + MID, ...rest] as Place["solids"][number]),
  strolls: ([
    [[-15.6, 54], [-15.6, 45], [-17, 32], [-13.4, 20.6], [-6, 18], [6, 18], [13.4, 20.6], [17, 32], [15.6, 45], [15.6, 54]],
    [[0, 54], [0, 46], [0, 33], [0, 19.4], [0, 12.4], [-6, 11], [-10.6, 10.4], [-18, 8]],
    [[-20.3, 46], [-20.2, 30], [-20.2, 8]], [[20.6, 46], [20.4, 30], [20.6, 21], [14, 8], [3, 8.4]],
    [[-36, 56], [0, 56], [36, 56]], [[31.4, 55], [29.7, 44], [29.8, 33.4]], [[-20.9, 42.6], [-28, 41.4], [-30, 32.6]],
  ] as [number, number][][]).map((path) => path.map(([x, z]): [number, number] => [x + MID, z])),
  trees: from<Place["trees"][number]>([["banyan", -7.7, 33.8, 13.5, 0.68], ["cypress", -10.4, 4.8, 9], ["cypress", 10.4, 4.8, 9], ["palm", -21.8, 32.4, 14], ["palm", 21.6, 32.4, 14], ["flame", -23.2, 45.2, 10.5, 0.92], ["gold", -35.4, 33.6, 9.5, 0.9], ["bougain", -22, 27.4, 4.6], ["bougain", 22, 22.6, 4.2], ["shade", -33.4, -22, 14, 1.1], ["shade", -34, -40, 15, 1.1], ["poplar", 34, -40, 17], ["poplar", 35, -48, 18], ["chir", -30, -52, 17], ["bush", 11.4, 42.6, 1.6], ["bush", -11.8, 42, 1.5], ["bush", 9.4, 23.4, 1.4],
    ...flowers(3.1, 24.2, 3.1, 28.2, 5), ...flowers(3.1, 36.6, 3.1, 40.6, 5), ...flowers(-3.1, 23.2, -3.1, 26.4, 4), ...flowers(-3.1, 38.8, -3.1, 41, 3),
    ...[-1, 1].flatMap((e) => [...flowers(e * 22, 22, e * 22, 28.4, 6), ...flowers(e * 11.8, 4.8, e * 18.4, 4.8, 6)])]),
  props: from<Place["props"][number]>([["lamp", -13.2, 44.4, 0.5], ["lamp", 13.2, 44.4, -0.5], ["lamp", -20.9, 13, Q], ["lamp", 20.9, 13, -Q], ["bench", 8.6, 35.8, -Q], ["bench", 1.9, 32.4, -Q], ["bench", -20.9, 35.6, Q], ["bench", -27.2, 38.4, 0], ["bin", 11.6, 47.6, 0], ["bin", -20.6, 47.4, 0], ["cart", -23.4, 53, 0.1], ["pots", -8.9, 17, 0], ["pots", 9.3, 17, 0], ["matkas", -21.2, 20, Q], ["bikes", -27.4, 47.4, 0], ["sign", 22.2, 51.4, 0], ["cones", 23.4, 46.6, 0], ["planter", -23.2, 32, 0], ["crates", 32, -18.6, 0.3], ["barrels", 36, -18.4, 0]]),
  cars: from<Place["cars"][number]>([[V.ambulance, 32.8, 39.4, Math.PI], [V.ambulance, 26.5, 46.3, Math.PI + 0.02], [V.ambulance, -34.9, 43.4, Math.PI - 0.02], [V.rickshaw, -8.9, 53.6, Q + 0.04], [V.rickshaw2, -4.2, 53.8, Q - 0.03], [V.rickshaw, -35.7, 52.8, Math.PI + 0.06], [V.saloon, -20, -21.4, Q + 0.03], [V.hatch, 13.6, -21, -Q], ...row(V.motorbike, -31.6, 46.6, 0.2, 2, 1.1)]),
  smoke: [[35.4 + MID, 18.4, -27.7, 0.9], [-31.8 + MID, 2.9, 52.4, 0.3]],
  blink: [[33.6 + MID, 4.42, 40.45, 1], [32 + MID, 4.42, 40.45, 0], [27.3 + MID, 4.42, 47.35, 1], [25.7 + MID, 4.42, 47.35, 0], [27 + MID, 37.4, -40, 1]],
};
