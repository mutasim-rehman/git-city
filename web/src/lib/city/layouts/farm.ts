import { V, type Place } from "../placeLayout";

/** The buildings of the farm: where each one stands and which way it looks. The drawing reads these too. */
export const SPOTS = {
  house: { x: -13, z: -9, yaw: 0.16 },
  barn: { x: 18.5, z: -10.4, yaw: -0.3 },
  /** The ox, the well and the tank. */
  wheel: { x: 7, z: 10.2, yaw: 0 },
  pump: { x: 36, z: -12.4, yaw: -0.7 },
  gate: { x: -4, z: 27.2, yaw: 0 },
  stand: { x: 15.4, z: 25, yaw: 0.06 },
};
/** Apple trees: x, z and height. */
export const ORCHARD: [number, number, number][] = [
  [-19.6, 9.4, 7.2], [-27.4, 8.4, 6.8], [-35, 9.2, 7.4], [-17.4, 17.6, 7], [-24.6, 18.4, 7.5], [-31.8, 17.8, 6.7], [-38.4, 18.6, 7.2], [-13.6, 9.9, 6.4], [-28.4, 23.6, 6.6], [-35.4, 24, 7],
];
/** Beehives: x, z, turn and how many boxes high. */
export const HIVES: [number, number, number, number][] = [[-34.4, -5.2, 1.3, 2], [-33.6, -7.6, 1, 3], [-32.2, -9.8, 0.8, 2], [-30.2, -11.4, 0.5, 2], [-27.8, -12.4, 0.3, 3], [-25.6, -12.8, 0.1, 2], [-36.2, -3, 1.5, 3]];

/** Dry-stone walls, from bend to bend. */
export const DYKES: [number, number][][] = [[[-8.6, 27.2], [-15, 27.6], [-24, 26.8], [-32, 27.4], [-38, 26.4]], [[0.6, 27.1], [4.2, 26.4], [9.4, 24.6]]];
const along = (line: [number, number][]) => line.slice(1).map(([x, z], i): Place["solids"][number] => { const [u, v] = line[i]!; return [(x + u) / 2, (z + v) / 2, Math.hypot(x - u, z - v) / 2, 0.42, 1, Math.atan2(v - z, x - u)]; });
/** A point given in a building's own frame. */
const from = ({ x, z, yaw }: { x: number; z: number; yaw: number }, a: number, b: number): [number, number] => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b];
const { house, barn, wheel, pump, gate, stand } = SPOTS;

export const farm: Place = {
  solids: [
    // House with its terrace, steps and outside stairs.
    [...from(house, 0, 1.35), 8.5, 6.05, 13, house.yaw], [...from(house, 0, 8), 2.2, 0.6, 0.4, house.yaw], [...from(house, 10.9, 5.5), 2.8, 0.95, 4, house.yaw],
    // Barn, tractor in the door, the open wings, the lean-to with its trough.
    [barn.x, barn.z, 7, 6.8, 12, barn.yaw], [...from(barn, 0.5, 7), 1, 1.3, 2, barn.yaw], [...from(barn, -4, 7.1), 1.2, 0.7, 4.3, barn.yaw], [...from(barn, 4, 7.1), 1.2, 0.7, 4.3, barn.yaw], [...from(barn, 9.1, 0.4), 2.5, 6.9, 4, barn.yaw],
    // Persian wheel: a round platform, the well and the tank.
    [wheel.x, wheel.z, 4.8, 2, 4.5], [wheel.x, wheel.z, 2, 4.8, 4.5], [wheel.x, wheel.z, 3.4, 3.4, 4.5], [wheel.x, wheel.z, 3.4, 3.4, 4.5, Math.PI / 4], [wheel.x + 7, wheel.z, 1.95, 1.95, 2.7], [wheel.x + 7.9, wheel.z + 4.5, 1.9, 1.5, 1.1],
    // Wind pump, gate, honey stand.
    [pump.x, pump.z, 1.8, 1.8, 14, pump.yaw], [gate.x - 3.6, gate.z, 0.7, 0.7, 5], [gate.x + 3.6, gate.z, 0.7, 0.7, 5], [stand.x, stand.z - 0.3, 2.5, 1.4, 4.6, stand.yaw],
    // Dry walls and fences.
    ...DYKES.flatMap(along), [30.2, 22.8, 9.4, 0.15, 1.3, -0.02], [20.9, 15.7, 0.15, 6.9, 1.3], [39.7, 17.5, 0.15, 5.6, 1.3],
    // Oven, swing, haystacks, scarecrow, washing.
    [4.4, -3.4, 1, 1, 1.2], [6.3, -4, 0.8, 0.6, 0.9, 0.3], [-17.6, 4, 1.9, 1.2, 4.2, 0.5], [32.6, -5.4, 1.8, 1.8, 5], [35.8, -3.6, 1.4, 1.4, 4], [30.6, 15.5, 0.6, 0.5, 3],
    ...HIVES.map(([x, z, yaw]): [number, number, number, number, number, number] => [x, z, 0.65, 0.6, 1.8, yaw]),
  ],
  strolls: [[[-4, 34], [-3.6, 25], [-3.4, 16], [-5, 6]], [[-20, 1.4], [-10, 1.2], [-1, 2.6], [9, 0.6], [19, 1.8]], [[-6, 13], [-12, 14.6], [-22, 14.2], [-32, 14.6]], [[5, 29.4], [12, 28.6], [18, 28.4]]],
  trees: [
    ...ORCHARD.map(([x, z, h]): Place["trees"][number] => ["shade", x, z, h, 1.04]),
    ["gold", 5.4, -13.6, 11], ["gold", -23.8, -17.4, 12], ["shade", -37.6, -12, 13, 1.1], ["poplar", -42, -3.6, 17], ["poplar", -42.6, 2, 19], ["poplar", -43, 7.6, 18], ["poplar", -43.4, 13, 20], ["gold", 41.6, 0.6, 10],
    ["deodar", -30, -20.6, 20], ["deodar", -15.4, -21, 24], ["deodar", -4.6, -20.4, 21], ["deodar", 9.4, -21.6, 25], ["deodar", 30.4, -20.4, 22], ["chir", 1.6, -22, 22], ["chir", 24, -21.6, 20], ["chir", 41.6, -10, 19],
    ["bougain", -21.6, -1.4, 4.4], ["bush", -23.4, -6.4, 1.8], ["bush", 8.6, -6.6, 1.5], ["bush", 28.6, -2.2, 1.7], ["flower", -20.6, -0.2, 1], ["flower", -5.6, 0, 0.9], ["flower", -8.4, 25.6, 1], ["flower", 0.6, 25.4, 1], ["flower", 11.8, 23.2, 1], ["flower", 19.2, 22.6, 0.9], ["flower", -31.4, -3.6, 1.1], ["flower", -28.4, -8.8, 1], ["flower", -24.6, -9.8, 1], ["reed", 17.4, 16.6, 1.6], ["reed", 18.6, 12.4, 1.5], ["grass", -33, 12, 1.1], ["grass", -22.6, 22, 1.2], ["grass", -15.6, 24.4, 1], ["grass", 1.4, 20.6, 1.1], ["grass", 12.6, 18.4, 1], ["fern", 14.6, -20.4, 1.4], ["fern", -9, -19, 1.5],
    ...Array.from({ length: 16 }, (_, i): Place["trees"][number] => ["crop", 25.2 + (i % 8) * 1.75 + 0.5 * Math.sin(i * 2.1), i < 8 ? 2 : 4.4, 2.5 + 0.4 * Math.sin(i * 1.7)]),
  ],
  props: [["crates", 11.4, 26.2, 0.3], ["crates", -16.4, 12.6, 0.8], ["matkas", 6.4, -5.6, 0.4], ["barrels", 9.4, -3.6, 0.5], ["pots", 0.6, -3.6, 0.6], ["cart", 27.4, 0.4, -0.5], ["pots", 19, 26.4, -0.3]],
  cars: [[V.jeep, 5.4, 29.4, Math.PI / 2 + 0.05], [V.motorbike, -8.8, 29.6, 1.2]],
  smoke: [[-21.4, 15.2, -8.2, 1], [4.4, 1.6, -3.4, 0.45], [-29, 1.8, -8.8, 0.35]],
  clear: 46,
};
