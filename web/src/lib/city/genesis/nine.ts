import { V, type Place } from "../placeLayout";

const PI = Math.PI;
/** Middle of the garage, as in ink/build/genesis/nine.ts. */
const G = [-14.2, -9.6] as const;
/** A piece of the round garage wall at angle a, measured from the street side. */
const shell = (a: number): Place["solids"][number] => [G[0] + Math.sin(a) * 7.8, G[1] + Math.cos(a) * 7.8, 2.2, 0.8, 5.9, a];

export const nine: Place = {
  solids: [
    // The nine floors, as two boxes that cross, and the core beside them.
    [6, -4, 6.6, 6.6, 35], [6, -4, 6.6, 6.6, 35, PI / 4], [14.6, -0.4, 2.3, 2.3, 41, PI / 8],
    // The second floor overhangs the ground floor all round.
    [5.4, -3.2, 8.2, 8.2, 5.8, 0, 4.4], [5.4, -3.2, 8.2, 8.2, 5.8, PI / 4, 4.4],
    // The ramp, from where it is high enough to bump into.
    [1.4, 12.3, 2.4, 1.7, 2.6, 0.06, 0], [6.3, 11.6, 2.8, 1.7, 4, 0.24, 1.4], [11.4, 9, 2.8, 1.7, 5.4, 0.62, 2.9],
    // The garage: a round wall that is open towards the drive.
    ...[1.1, 1.65, 2.2, 2.75, -2.98, -2.43, -1.88, -1.33].map(shell),
    // Gate, low walls, planters.
    [-19.1, 19, 0.95, 0.95, 5], [-8.9, 19, 0.95, 0.95, 5], [7.7, 19, 15.7, 0.36, 1.3], [-21.7, 19, 1.7, 0.36, 1.3],
    [3.2, 16.4, 1.5, 1.5, 1], [8.8, 15.7, 1.9, 1.9, 1.2], [-2.6, 16.5, 1.1, 1.1, 0.8],
    [0, -19.4, 23.6, 0.7, 2],
  ],
  strolls: [[[-9.4, 15.6], [-6.6, 11], [-7, 4], [-7.6, -1]], [[14, 15.6], [20, 15.4], [22.4, 8], [21.6, -6]]],
  trees: [["palm", 21.4, 15.8, 15], ["palm", 21.8, -9.4, 17], ["palm", -22.4, 4.4, 13], ["bougain", 20.8, -15.4, 6], ["palm", -4.4, -17.4, 14], ["grass", 0.4, 17, 1.2], ["grass", 12, 17.2, 1.3], ["flower", 6, 17.4, 0.9], ["grass", 23, 1, 1.4]],
  props: [],
  cars: [[V.racer, G[0], G[1] + 0.6, 0, 0.86], [V.coupe + 1, -20.6, 10, 0.06]],
};
