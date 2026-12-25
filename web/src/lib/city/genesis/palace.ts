import { Q, V, type Place } from "../placeLayout";

/** Where a helicopter lands: x and z in the palace's own coordinates. */
export const helipad: [number, number] = [-62, -40.5];
/** The same thing on both sides of the axis. */
const both = (list: Place["solids"]): Place["solids"] => list.flatMap(([x, ...rest]): Place["solids"] => [[x, ...rest], [-x, ...rest]]);
/** Clipped hedges in a ring, with a gap for the path towards the axis. */
const ring = (x: number, z: number, r: number, n: number, half: number, gap: number): Place["solids"] => Array.from({ length: n }, (_, i): Place["solids"][number] | null => { const a = ((i + 0.5) / n) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a); return Math.hypot(s - gap, c) < 0.45 ? null : [x + s * r, z + c * r, half, 0.5, 1.1, a]; }).filter((q) => q !== null);

/** The pavilion by the pool: eight columns, a day bed and a roof. */
const pavilion = (x: number): Place["solids"] => [...[-4.9, -1.63, 1.63, 4.9].flatMap((u): Place["solids"] => [[x + u, -71.8, 0.32, 0.32, 5.6], [x + u, -64.2, 0.32, 0.32, 5.6]]), [x, -69, 3.4, 1.2, 1.6], [x, -68, 6.8, 5.7, 5, 0, 5.6]];
/** The round look-out on its bastion: eight columns, a parapet towards the drop and a bell of tiles. */
const lookout = (x: number): Place["solids"] => [...Array.from({ length: 8 }, (_, i): Place["solids"][number] => { const a = ((i + 0.5) / 8) * 2 * Math.PI; return [x + Math.sin(a) * 3.96, -68 + Math.cos(a) * 3.96, 0.32, 0.32, 5.4]; }), [x, -68, 5.4, 5.4, 6, 0, 5.4]];
/** The grounds of Genesis Palace. The garden with the long pool looks at the city (-z), the forecourt meets the drive (+z). */
export const palace: Place & { helipad: [number, number] } = {
  helipad,
  solids: [
    // The hall is open at both ends: side walls, columns, the spring in the middle, and its roof with the gallery and the lotus on it.
    ...both([[15.4, 2, 0.6, 15.4, 22], [14.2, 16.4, 0.9, 0.8, 15], [14.2, -12.4, 0.9, 0.8, 15], [5.75, 16.4, 1.1, 0.75, 15], [5.75, -12.4, 1.1, 0.75, 15]]), [0, 2, 3.4, 3.4, 4.8], [0, 2, 17, 17.4, 9, 0, 19.2], [0, 2, 13, 13, 16, 0, 22], [0, 2, 21, 21, 32, 0, 36],
    // The rail round the terrace, both wings, the end houses and the towers.
    ...both([[38.8, 19, 26, 0.3, 5.5], [39.5, -20, 25.5, 0.3, 5.5], [65, -0.5, 0.3, 19.5, 5.5]]), ...both([[32.5, 2, 17.5, 12, 14.4], [25.5, 2.5, 10.5, 7.5, 27], [57.5, -6, 7.5, 9, 18], [43, 1, 5.4, 5.4, 46]]),
    // Beside the front stair: the elephants, the columns of the canopy and its roof. Beside the garden stairs: seven sheets of water and the basin that feeds them.
    ...both([[11.3, 20.5, 1.3, 1.6, 4.6], [11.3, 25.7, 1.3, 3.8, 5], [9.7, 32.6, 1.1, 0.7, 12], [9.7, 20.6, 0.8, 0.5, 12], [13.5, -24.7, 0.5, 4.8, 5.4]]), [0, 26.8, 11, 7.4, 3.6, 0, 11.9], [0, -24.7, 5.4, 4.8, 4.7], [0, -17.2, 4.8, 2.7, 4.8],
    // The island in the turning circle, lamps and flags.
    [0, 45.5, 7.4, 3.6, 5], [0, 45.5, 3.6, 7.4, 5], [0, 45.5, 5.8, 5.8, 5], ...both([[14.6, 30.4, 0.3, 0.3, 4.6], [20.4, 45.5, 0.3, 0.3, 4.6], [14.6, 60.4, 0.3, 0.3, 4.6], [24, 61, 0.3, 0.3, 15], [35, 20.1, 21.2, 0.8, 1.3]]),
    // The garage, the guest wing with its water, and the two arched gates between court and garden.
    [-66.4, 43.5, 6.9, 18.6, 7.8], [66.2, 43.5, 7, 17.8, 18], [49.5, 43.5, 5.2, 16.2, 0.5], ...both([[58, 19.6, 0.9, 0.8, 9], [58, 25.6, 0.9, 0.8, 9]]), [-39, 38.6, 1.5, 1.5, 1], [-39, 50.2, 1.5, 1.5, 1], [35.6, 36, 1.7, 1.7, 1.2], [35.2, 52.4, 1.7, 1.7, 1.2],
    // The wall towards the drive with its piers, and the rails along the sides.
    ...both([[43.2, 62.4, 34.8, 1.4, 2.9], [7.4, 63.2, 1.4, 1.4, 6], [79.7, 1.5, 0.4, 62, 1.4], [67.8, 2, 0.7, 20, 1.2], [77, 2, 1.3, 20, 1.2], [78, -40.5, 0.7, 12.5, 1.2]]),
    // The garden: canal, parterres, falcons, the pool, pavilions and look-outs. Beyond them the hill falls away.
    [0, -43.8, 4.4, 11.6, 0.6], ...both([[21.6, -40.5, 7.4, 13.4, 1], [37.4, -40.5, 7.4, 13.4, 1], [10.4, -58, 1.1, 1.1, 5], [6, -32.4, 0.3, 0.3, 4.6], [6, -55.2, 0.3, 0.3, 4.6], ...pavilion(53.4), ...lookout(73), [46.6, -74.9, 19.4, 0.3, 1.6], [73, -75.8, 3.2, 0.3, 1.6], [79.4, -73.4, 2.4, 0.3, 1.6, Math.PI / 4], [80.8, -68, 0.3, 3.2, 1.6]]), [0, -69.4, 27.2, 7.1, 0.7],
    [62, -40.5, 5.1, 5.1, 5], ...ring(62, -40.5, 12.85, 12, 2.7, -1), ...ring(helipad[0], helipad[1], 12.05, 12, 3.1, 1),
    // The great wall, for whoever flies: two storeys with the hanging garden between them.
    [0, -72.6, 66, 2.9, 12, 0, -12], [0, -81, 52, 6, 25, 0, -36.4],
  ],
  floors: [
    // The terrace with the hall, the front stair, the two garden stairs, the pavilions by the pool and the round look-outs.
    [0, -0.5, 65, 19.5, 0, 4.2], [0, 23.76, 10, 4.76, 0, 2.1, -4.2], [9.2, -24.76, 3.8, 4.76, 0, 2.1, 4.2], [-9.2, -24.76, 3.8, 4.76, 0, 2.1, 4.2], [53.4, -68, 6, 4.8, 0, 0.67], [-53.4, -68, 6, 4.8, 0, 0.67],
    ...[-73, 73].flatMap((x): NonNullable<Place["floors"]> => [[x, -68, 7.4, 4, 0, 0.13], [x, -68, 4, 7.4, 0, 0.13], [x, -68, 5.8, 5.8, Math.PI / 4, 0.13]]),
  ],
  strolls: [
    [[-9.4, -31], [-9.4, -56]], [[9.4, -56], [9.4, -31]], [[14.6, -23], [66, -23]], [[-66, -23], [-14.6, -23]], [[47, -28], [47, -54]], [[-47, -54], [-47, -28]], [[15, -57.6], [70, -57.6]], [[-70, -57.6], [-15, -57.6]],
    [[-28, 24], [-54, 22.6], [-72, 22.6], [-72, -20]], [[28, 23], [54, 22.6], [72, 22.6], [72, -20]], [[-26, 34], [-26, 56], [-52, 56]],
  ],
  trees: [
    // Cypresses along the canal and behind the side hedges, palms round the forecourt and at the pool.
    ...[-32, -40.5, -49].flatMap((z): Place["trees"] => [["cypress", 13.8, z, 8.4, 1.5], ["cypress", -13.8, z, 8.4, 1.5]]), ...[-15, -4, 7, 18].flatMap((z): Place["trees"] => [["cypress", 77, z, 9.5, 1.6], ["cypress", -77, z, 9.5, 1.6]]),
    ...[17, 31, 45].flatMap((x): Place["trees"] => [["palm", x, 58.8, 15 + (x % 3)], ["palm", -x, 58.8, 16 - (x % 3)]]), ["palm", -39, 38.6, 13], ["palm", -39, 50.2, 14.4], ["palm", 29.6, -61.4, 14], ["palm", -29.6, -61.4, 14.6], ["palm", 46.4, -61.4, 12.6], ["palm", -46.4, -61.4, 13],
    ["bougain", 66.8, -18.6, 5], ["bougain", -66.8, -18.6, 5], ["blossom", 34, 28.6, 8], ["flame", 40.4, 44.4, 9], ["shade", 77, 30, 10], ["shade", 77, 44, 11], ["shade", 76.6, 57, 9.6], ["cypress", -76.6, 30, 10, 1.7], ["cypress", -76.6, 38, 10.6, 1.7], ["cypress", -76.6, 46, 10, 1.7], ["cypress", -76.6, 54, 10.8, 1.7],
    ["flower", 50, -29, 1.1], ["flower", -50, -29, 1.1], ["flower", 74, -52, 1.2], ["flower", -74, -52, 1.2],
  ],
  props: [["bench", 12.4, -36.2, -Q], ["bench", -12.4, -36.2, Q], ["bench", 12.4, -44.8, -Q], ["bench", -12.4, -44.8, Q], ["bench", 49, -47, -Q], ["bench", 31, 56.4, Math.PI], ["pots", -13.6, 32.2, 0], ["pots", 13.6, 32.2, 0], ["planter", -57, 28, 0], ["planter", -57, 59.4, 0]],
  cars: [
    // Noses out in the three open garages, one car being washed, one at the canopy and two more in the court.
    [V.racer, -64.8, 52.4, -Q], [V.saloon + 1, -64.8, 46.4, -Q], [V.jeep, -64.8, 34.4, -Q], [V.racer + 1, -45, 45.8, 0.5], [V.coupe, -46, 56.4, -1.2], [V.saloon, -2.6, 31.2, Q], [V.jeep + 1, -29.4, 31, 0.3], [V.motorbike, -52.4, 30.6, -0.8],
  ],
  // Lights that warn whoever flies: red on the towers and on the point of the lotus, amber at the landing pad.
  blink: [[43, 47.6, 1, 1], [-43, 47.6, 1, 1], [0, 78, 2, 1], [-70.4, 0.9, -40.5, 2], [-53.6, 0.9, -40.5, 2]],
};

/** The gatehouse on the private drive, in its own coordinates (see GATES in drive.ts). The drive passes along z, 12 wide. */
export const gatehouse: Place = {
  solids: [
    // Two piers and the storey over the drive, high enough for a lorry.
    [0, 0, 6.4, 3.4, 8, 0, 11.6], ...both([[7.9, 0, 1.7, 3.5, 19], [12.3, 0, 2.8, 2.8, 22], [6.1, -6, 0.3, 3, 7.6], [12.3, 5.8, 0.7, 0.7, 2.4]]),
    // The guard room and the look-out stand on the bastion, which goes down to the slope. On the other side the wall climbs.
    [19.5, 0, 4.7, 4.2, 28, 0, -19], [26.4, 0, 5, 5, 20.3, 0, -19], [27.4, 0, 1.2, 1.2, 7], [-22.4, 0, 7.8, 0.9, 17], [-32, 0, 1.9, 1.9, 20],
  ],
  strolls: [[[8.4, 8], [8.4, 14]], [[-8.4, 14], [-8.4, 8]]],
  trees: [["cypress", -13.4, -6.4, 9, 1.5], ["bougain", 14, -5.4, 4.6]],
  props: [["bollards", 8.6, 11.6, 0]],
  cars: [],
  blink: [[12.3, 25.4, 0, 1], [-12.3, 25.4, 0, 1]],
};
