import { V, type Place } from "../placeLayout";

/** Leaves along the seven rows of vines: x of the row and height of the ground there. */
const vines: Place["trees"] = ([[-19.8, 0], [-22.4, 0], [-25, 0], [-28, 0.5], [-30.3, 0.5], [-32.8, 1], [-35, 1]] as const).flatMap(([x, y]) => Array.from({ length: 8 }, (_, i): Place["trees"][number] => ["bush", x, 12.9 + i * 1.92, 2.9 + y, y ? 0.42 : 0.5]));

export const cypress: Place = {
  solids: [
    // The house, its terrace, the tower with its landing, the kitchen and the coach house.
    [-4.3, -11.5, 11.4, 13.5, 3.2], [-4, -18, 11, 7, 14], [11, -14, 3.8, 3.8, 24], [11, -8.6, 3.8, 1.6, 3.2], [11, -4.2, 3.7, 3.2, 1.8], [-22.6, -12, 6.5, 9, 7.6], [25.3, -18, 10, 6.2, 9],
    // Pool, stairs, the ring round the olive, the oven, the long table.
    [-4.3, 6.4, 8.2, 4.5, 0.6], [23, 1, 3, 3, 0.9], [-34, 1.6, 1.7, 1.5, 3], [-23.8, 2.2, 4, 1.8, 1.3], [-14, 5.3, 1.7, 3.4, 1.8], [5.5, 5.3, 1.7, 3.4, 1.8], [30.8, 20.1, 2, 6.8, 0.4],
    // Vine terraces, the wall to the hill, the side wall, the front wall and the piers of the gate.
    [-28.9, 19.6, 2.5, 8, 2.6], [-33.7, 19.6, 2.3, 8, 3.2], [0, -29.2, 36, 0.7, 3.5], [35.6, -0.5, 0.4, 28.2, 1.5], [-11, 28.7, 25, 0.5, 1.5], [31, 28.7, 5, 0.5, 1.5], [14.9, 28.7, 1.1, 1.1, 5], [25.1, 28.7, 1.1, 1.1, 5],
  ],
  strolls: [[[-4.6, 26.6], [-4.6, 17], [-15, 15], [-15.8, 8]], [[13.4, 21.4], [2, 21.4], [-15.6, 21.4]], [[20, 26], [20, 13], [13, 8], [11.4, 1.6]]],
  trees: [
    // The alley, then dark spires round the house.
    ["cypress", 14, 25, 11, 0.8], ["cypress", 14, 20, 11.6, 0.8], ["cypress", 14, 15, 11.2, 0.8], ["cypress", 26, 25, 11.4, 0.8], ["cypress", 26, 20, 11, 0.8], ["cypress", 26, 15, 11.8, 0.8],
    ["cypress", -32, -8, 13, 0.85], ["cypress", -32.2, -13, 14.5, 0.85], ["cypress", -31.8, -18.4, 13.4, 0.85], ["cypress", -17.6, -26.4, 15, 0.85], ["cypress", 5.8, -27, 14, 0.85], ["cypress", 10.6, -26.6, 15, 0.85], ["cypress", 33.2, -26.8, 12.6, 0.85], ["cypress", 34, 8, 11.4, 0.8], ["cypress", 34, 3.6, 12, 0.8],
    // Olives in the front garden and in the court.
    ["shade", -14, 25.2, 6.4, 1], ["shade", -13.6, 17.8, 5.8, 1], ["shade", 10, 25, 6.6, 1], ["shade", 9.4, 17.6, 6, 1], ["shade", 23, 1, 9, 1.05], ["shade", 27, 25.8, 7, 0.9],
    ["bougain", 34, -9, 4.6], ["bush", 34.4, 25.6, 1.8], ["bush", 34.2, 13.8, 1.7], ["bush", 9.6, 11, 1.6], ["bush", 34.2, 10.6, 1.7], ["bush", 27.2, 13.4, 1.6], ["flower", -9.4, 25.6, 1], ["flower", -9, 17.4, 1], ["flower", 0.6, 25.8, 1], ["flower", 3.4, 17.6, 1], ["flower", 5, 25, 1],
    // Crowns of the potted lemons, and the vines.
    ["shade", -14, 10.4, 3.3, 0.62], ["shade", 5.6, 10.4, 3.4, 0.62], ["shade", -7.4, 17.3, 3.3, 0.62], ["shade", -1.8, 17.3, 3.4, 0.62], ...vines,
  ],
  props: [["barrels", -31, 9, 0.2], ["crates", -18.4, 9.6, 0.4], ["bench", -4.6, 16.4, Math.PI], ["matkas", 33.6, -2, 0]],
  cars: [[V.coupe, 19.2, -17.4, Math.PI], [V.saloon + 1, 31.4, -17.4, 0], [V.racer, 31, 6.4, 0.5], [V.jeep, 13.4, 7.2, -0.5]],
  smoke: [[-29.4, 11.2, -13.2, 0.8], [-34.4, 4.7, 0.8, 0.6]],
};
