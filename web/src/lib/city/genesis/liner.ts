import { V, type Place } from "../placeLayout";

/** The ship lies at an angle. This turns its own x and z into those of the ground, as in ink/build/genesis/liner.ts. */
const YAW = 0.3, c = Math.cos(YAW), s = Math.sin(YAW), ship = (x: number, z: number): [number, number] => [c * x + s * z + 1.5, c * z - s * x - 3];

export const liner: Place = {
  solids: [
    // Hull, bow, stern and the basin round the bow.
    [...ship(4.8, 0), 10.8, 6.5, 13.6, YAW], [...ship(-9.6, 0), 3.8, 5.6, 7, YAW], [...ship(-15.4, 0), 2.6, 3, 7, YAW], [...ship(18, 0), 3, 5, 7, YAW], [...ship(-15, 0.6), 9, 8.2, 0.6, YAW],
    // The gangway.
    [...ship(-4, 9.4), 1, 2.8, 4, YAW], [...ship(-4, 14.6), 1, 2.4, 1.6, YAW],
    // The way in from the road, with the wall on both sides of it.
    [9.9, 19, 0.95, 0.95, 5], [20.1, 19, 0.95, 0.95, 5], [-7.2, 19, 16.2, 0.36, 1.3], [22.3, 19, 1.2, 0.36, 1.3], [0, -19.8, 23.6, 0.6, 2.1],
    // Hedges of the sea garden.
    [-12, 17.3, 11, 0.9, 0.8], [-12, 15.3, 11, 0.9, 1.2], [-14, 13.2, 8.8, 0.9, 1.6], [0, -17.6, 22, 0.6, 1.3],
  ],
  strolls: [[[14.6, 17], [12, 12], [6, 9.4], [4, 6.6]], [[15, 16], [8, 16.6], [3.4, 15]]],
  trees: [["palm", 22.6, 14.8, 15.5], ["palm", -21.4, -9.6, 16], ["palm", -14.6, -15.4, 14], ["palm", -4, -16, 16.5], ["palm", 6.4, -16.6, 14.5], ["bougain", 21.6, -15.4, 6], ["grass", -21, 11.6, 1.4], ["flower", 3, 12.4, 1], ["flower", 1.6, 18.2, 1]],
  props: [["pots", 22.4, 10.6, 1.6]],
  cars: [[V.racer + 1, ...ship(7, 0.9), YAW + Math.PI], [V.coupe, 19.2, 7.6, 2.6]],
  smoke: [[...smoke(), 0.8]],
};
/** The mouth of the funnel. */
function smoke(): [number, number, number] { const [x, z] = ship(11.5, 0); return [x, 20.4, z]; }
