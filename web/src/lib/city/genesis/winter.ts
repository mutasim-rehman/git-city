import { V, type Place } from "../placeLayout";

const { PI, sin, cos } = Math;
/** The curved wings, three turned blocks each: see BEND in the drawing. */
const wings: Place["solids"] = [-1, 1].flatMap((e) => [19.4, 26.4, 33.5].map((deg): Place["solids"][number] => { const a = (deg * PI) / 180; return [-9 + e * 37 * sin(a), 38 - 37 * cos(a), 2.6, 5.2, 13, -e * a]; }));

export const winter: Place = {
  solids: [
    // The palm house with its round end, then the wings, the stair and the garages.
    [-9, -5.8, 9, 13.9, 14], [-9, -5.8, 5, 5, 24], [-9, -22.6, 7.4, 3.2, 13], [-9, -26.6, 4.6, 1.8, 12], ...wings, [-33.1, 9.8, 2.2, 2.2, 13], [27.2, -5.5, 8.7, 6.5, 8],
    // Pond wall, pool, tables and the edge of the terrace.
    [-9, -29.6, 15, 1, 0.8], [22.6, -21.6, 10, 5.6, 0.5], [14, -8, 3, 2, 1], [5, -8.2, 2.4, 1.6, 1.3], [19.8, -29.6, 15.2, 0.3, 1.2], [-29.6, -29.6, 6.2, 0.3, 1.2],
    // Hedges, the front wall and the piers of the gate.
    [25.4, 19.9, 0.6, 6.8, 1.2], [14.2, 23.4, 0.6, 3.5, 1.2], [-11, 28.7, 25, 0.5, 1.5], [31, 28.7, 5, 0.5, 1.5], [14.9, 28.7, 1.1, 1.1, 6], [25.1, 28.7, 1.1, 1.1, 6],
  ],
  strolls: [[[15, 17.4], [8.4, 17.4], [1.4, 13.6], [-6, 11.6]], [[-27, 25.6], [-26.6, 17], [-22, 14.4]], [[9.2, -2.4], [9.2, -12.6], [16.6, -11.4]], [[-27, -3.4], [-25, -13.4], [-27.6, -17.6]]],
  trees: [
    // Palms under the glass: a tall one in the dome, lower ones on both sides.
    ["palm", -9, -5.8, 21.4, 0.6], ["palm", -14.4, -1.6, 10.6, 0.66], ["palm", -3.6, -13, 10.2, 0.66], ["palm", -14.2, -14.4, 10.8, 0.66], ["palm", -3.8, 0.8, 10.8, 0.66], ["palm", -9, -23.4, 10.4, 0.7],
    ["shade", -14.6, -18, 7], ["shade", -3.4, -17.2, 7.4], ["shade", -14.8, -9.8, 6.4], ["shade", -3.2, -9.4, 6.6], ["shade", -15, 2.6, 6], ["shade", -3, 3.4, 6], ["bougain", -13, -12, 4.6, 0.7], ["bougain", -5, -14.6, 4.4, 0.7],
    // Street side: palms along the drive and a shady corner by the wall.
    ["palm", 11.4, 25.4, 13.6], ["palm", 11.2, 20.4, 12.4], ["palm", 29.6, 25, 14.4], ["palm", 32.6, 19.6, 13.2], ["palm", 29.4, 15.4, 12.4], ["flame", -33, 24.4, 9.4, 0.9], ["bush", -30.4, 26.4, 2.2], ["bush", -29.6, 13.4, 1.9], ["bougain", 33.6, 13.8, 4.8], ["bush", 27.6, 26.4, 2], ["bush", 33.8, 24.6, 2.2], ["bush", 27.4, 20.4, 1.9], ["bush", -35, 21.6, 2.2], ["flower", 31, 22.4, 1], ["flower", 28.2, 23, 1], ["flower", 12.8, 23, 1], ["flower", 9.8, 27, 1],
    // City side.
    ["elder", -32.8, -8, 16, 0.9], ["shade", -30.6, -18.4, 11.5], ["palm", -27.6, -27.6, 13], ["palm", 33.4, -15.6, 13.4], ["palm", 34, -27, 14.2], ["palm", 11, -26.4, 12.6], ["blossom", -21, -7.6, 7.4], ["bush", -33.8, -25, 2.2], ["bush", 12.4, -14.6, 1.8], ["bush", 33, -20.4, 2], ["bougain", 9.4, -16.2, 4.2], ["fern", -26, -10.6, 1.8], ["fern", -34, -13, 2],
  ],
  props: [["bench", -27.4, 15.4, 0.9], ["pots", 12.6, -1.6, 0.4], ["pots", -20.6, -12.8, 1.8], ["bench", -24.6, -17.4, 2.1]],
  cars: [[V.coupe, 21.5, -4.8, PI], [V.saloon, 32.2, 7.2, 0.2], [V.racer + 1, 25.6, 8.2, -0.2]],
};
