import { V, type Place } from "../placeLayout";

/** The station is drawn in a frame that faces the road. The same turn is used here. */
const TURN = 0.58, c = Math.cos(TURN), s = Math.sin(TURN), P = Math.PI;
const at = (x: number, z: number): [number, number] => [x * c + z * s, z * c - x * s];
const solid = (x: number, z: number, w: number, d: number, h: number, yaw = 0, foot = 0): Place["solids"][number] => [...at(x, z), w, d, h, yaw + TURN, foot];
/** A vehicle whose nose points along `yaw`; 0 is straight at the road. */
const car = (model: number, x: number, z: number, yaw: number): Place["cars"][number] => [model, ...at(x, z), yaw + TURN + P];

export const petrol: Place = {
  solids: [
    // The two islands with their pumps.
    solid(10.5, 25, 6.4, 1.1, 3.4), solid(-5.8, 27, 5.2, 1.1, 3.4),
    // Shop, price board, wall, tower.
    solid(-18, 13, 4.2, 4.2, 5, 0.3), solid(-10.6, 42, 2.5, 0.8, 14, 0.1), solid(1, -3.6, 22.6, 1, 8),
    // Coach, tyre man, tea.
    solid(-35, 33, 2.3, 6.9, 6, 1), solid(32.5, 14, 1.2, 1.2, 5, -0.5), solid(28.8, 14.7, 1, 1, 2.2), solid(35.3, 15.6, 2.2, 1.2, 2, -0.5),
    solid(-43.4, 13.4, 2.4, 1.2, 3.4, 1), solid(-37.6, 9, 2.2, 2.2, 8), solid(-28, 0.4, 3, 2.3, 2, 0.64),
    // Lamps, air and water, garden.
    solid(-27.6, 38.4, 0.3, 0.3, 8), solid(29.4, 38.6, 0.3, 0.3, 8), solid(-24.6, 20.6, 0.3, 0.3, 8), solid(24.4, 34, 0.5, 0.5, 3.6), solid(-12.5, 8.8, 1.2, 1, 1.8),
  ],
  strolls: [[at(-22, 21), at(-13, 20), at(-2, 21.6), at(4, 21)], [at(-31, 20), at(-24, 25), at(-20, 34), at(-14, 36)], [at(20, 24), at(22, 14), at(12, 8), at(-4, 6.6)], [at(-8, 36.4), at(4, 37), at(18, 35)], [at(26, 23), at(28, 30), at(22, 37)]],
  trees: [
    ["banyan", ...at(-37.6, 9), 17, 1.3], ["palm", ...at(-30.4, 42), 15], ["palm", ...at(33, 41), 16.5], ["palm", ...at(-25, 8), 14.5], ["palm", ...at(27, 3.4), 16],
    ["bougain", ...at(22.6, -3.4), 10], ["bougain", ...at(-21, -4.4), 9.4], ["bougain", ...at(8.4, -7.4), 9.6],
    ["bush", ...at(-6, -1), 1.8], ["flower", ...at(-3.4, -1.2), 1.4], ["bush", ...at(4.8, -1.2), 1.6], ["flower", ...at(9.4, -1), 1.5], ["bush", ...at(13, -0.8), 1.8], ["flower", ...at(18, -0.4), 1.4], ["cypress", ...at(-3, -9.5), 17], ["cypress", ...at(4, -10.4), 19], ["cypress", ...at(17, -10), 18],
    ["flame", ...at(39, 20), 12], ["chir", ...at(-46, 0), 17], ["chir", ...at(-40.6, -4), 14],
    ["flower", ...at(-4, 42.4), 1.3], ["flower", ...at(0, 42.8), 1.2], ["flower", ...at(4, 41.4), 1.4], ["bush", ...at(6.6, 42), 1.6], ["bush", ...at(-2, 41), 1.4], ["grass", ...at(2, 42.6), 1.4],
  ],
  props: [
    ["matkas", ...at(-41.6, 9.2), TURN + 0.6], ["crates", ...at(-23.4, 15.8), TURN + 0.4], ["crates", ...at(-12.2, 14.6), TURN], ["bench", ...at(-12.4, 11.8), TURN + 1.2], ["pots", ...at(-11.8, 17.4), TURN],
    ["pots", ...at(-24.6, 18.2), TURN], ["tyres", ...at(28, 11.4), TURN], ["barrels", ...at(36.8, 12), TURN], ["cones", ...at(20.6, 25), TURN], ["sign", ...at(12.6, 41), TURN], ["bin", ...at(3.2, 24.4), TURN], ["chai", ...at(-31, 6.4), TURN + 0.9],
  ],
  cars: [
    car(V.lorry, 35, 29.5, -0.35), car(V.taxi, 12, 20.2, -P / 2), car(V.rickshaw, -9.4, 9.6, 0.7), car(V.motorbike, -7, 22.6, P / 2 - 0.1), car(V.jeep, -26.6, 13, 0.3), car(V.motorbike2, 24.2, 13, -0.4), car(V.motorbike, 25.6, 12.4, -0.5),
  ],
  smoke: [[at(-43.4, 13.4)[0], 4, at(-43.4, 13.4)[1], 0.6]],
  blink: [[at(-15.4, -9.6)[0], 19.9, at(-15.4, -9.6)[1], 1]],
  clear: 46,
};
