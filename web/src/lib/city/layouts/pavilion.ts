import { Q, type Place } from "../placeLayout";

const P = Math.PI, { abs } = Math;
/** The members' stand and the scoreboard are turned a little towards the wicket. */
const turned = (x: number, z: number, yaw: number, u: number, v: number): [number, number] => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v];

export const pavilion: Place = {
  solids: [
    // The house, the scorer's turret, the posts of the verandah, the stairs.
    [0, -11.2, 15.2, 5, 15], [-17.3, -5.4, 3.5, 3.5, 18], ...[-15, -10.7, -6.4, -2.2, 2.2, 6.4, 10.7, 15].map((x): [number, number, number, number, number] => [x, -2.2, 0.3, 0.3, 9]), [10.3, -5.6, 3.8, 0.6, 1.4], [19.6, -4.4, 4.2, 1.3, 4.4],
    // The members' stand, the scoreboard and the nets.
    [...turned(-27.6, -2.6, 0.2, 0, -4.4), 8.3, 4.5, 4.6, 0.2], [...turned(31.4, -4.4, -0.24, 0, -1.4), 5, 1.4, 12, -0.24], [39.2, -8, 0.2, 7.6, 4.2], [44, -8, 0.2, 7.6, 4.2], [41.6, -15.5, 2.4, 0.2, 4.2],
    // Roller, umbrellas, lamps.
    [-14.6, 4, 1.4, 1, 1.8, 0.35], [17.4, 3.1, 0.8, 0.8, 1.1], [22.6, 2.6, 0.8, 0.8, 1.1], [25, -8.6, 0.8, 0.8, 1.1], [-19.6, 3, 0.3, 0.3, 6], [26, 4.8, 0.3, 0.3, 6], [-23, 4.9, 0.2, 0.2, 14], [16.4, 5.2, 0.2, 0.2, 14], [37.4, 3.4, 0.3, 0.3, 6], [19.4, 5.4, 0.2, 0.2, 4.4], [-35.4, 0.6, 0.2, 0.2, 6], ...[2.1, -2.1, 4.6, 14].map((x): [number, number, number, number, number] => [x, abs(x) < 3 ? -18.05 : -19.4, 0.2, 0.2, 4]),
  ],
  strolls: [[[-34, 3.6], [-22, 3.8], [-17.4, 2.6], [-4, 2.4], [0, 2.8]], [[13, -3.6], [4, -3.6], [-4, -3.6], [-13, -3.4]], [[14.4, 0.6], [20, -0.6], [27, 0.8], [36, 1.6]], [[-4.6, 9], [0, 6], [0, 1], [0.6, -3.4]], [[-14, -20.6], [0, -20.8], [13, -20.8], [23.6, -19.4]]],
  trees: [["banyan", -30, -15.6, 17, 1.2], ["flame", 27.4, -15.4, 12.5], ["shade", 35.6, -17, 13.5], ["gold", -40.6, -7, 12], ["bush", 17.2, -8.4, 1.6], ["flower", 18.8, -8, 1.3], ["bush", 20.8, -8.6, 1.5], ["bougain", 16.6, -13.6, 7], ["flower", -22.6, 0.4, 1.2], ["bush", 25.6, -2, 1.3], ["flower", -12, -17.2, 1.2], ["flower", -8, -17.2, 1.3], ["bush", 6, -17.2, 1.4], ["flower", 10, -17.2, 1.2]],
  props: [["bikes", 17.4, -10.8, Q], ["pots", 5.2, -4.9, 0], ["bench", -31, 2.4, 0], ["matkas", 14.4, -4.9, 0], ["bin", 26.2, 0.2, 0], ["bench", 5, -17.4, P]],
  cars: [],
  smoke: [[11, 17.6, -12, 0.6]],
};
