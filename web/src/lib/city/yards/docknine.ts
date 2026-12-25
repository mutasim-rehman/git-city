import { PARKED, Q, type Place } from "../placeLayout";

/** Every box in the yard has this size: half its length, half its width, its height. */
export const BOX = { l: 5, w: 2.1, h: 4.1 } as const;
/** What is painted on a box: nothing but a number, or one of three scenes in the way of the truck painters. "tea" stands open. */
export type Skin = "plain" | "peacocks" | "fish" | "garden" | "tea";
/** A box: across, out, how many stand below it, its turn, its paint and its picture. Its long side with the picture faces +z before the turn. */
export type Box = [x: number, z: number, level: number, turn: number, paint: string, skin: Skin];
export const BOXES: Box[] = [
  // The gate to the side street: two stacks, and one box laid over the lane between them.
  [-14, -39, 0, 0, "#2f7f7c", "plain"], [-14, -39, 1, 0, "#b8452f", "plain"], [-14, -27, 0, 0, "#33507a", "plain"], [-14, -27, 1, 0, "#d9952f", "plain"], [-14, -33, 2, -Q, "#8f2f35", "peacocks"],
  // The east side, with the tea box in the middle of it. You see it through the gate.
  [10.5, -22.9, 0, -Q, "#c25a2e", "plain"], [10.5, -22.9, 1, -Q, "#2f6b56", "garden"], [10.5, -33, 0, -Q, "#1f6f74", "tea"], [10.5, -33, 1, -Q, "#24477a", "fish"], [10.5, -33.4, 2, -Q, "#d39a35", "plain"],
  [10.5, -43.5, 0, -Q, "#6d7a3a", "plain"], [10.5, -43.5, 1, -Q, "#a2332f", "plain"], [10.5, -43.2, 2, -Q, "#2d8a86", "plain"],
  // The far end, behind the cricket.
  [3, -55.5, 0, 0, "#30466f", "plain"], [3, -55.5, 1, 0, "#c8622d", "plain"], [-7.5, -55.5, 0, 0, "#9a3030", "garden"], [-7.9, -55.5, 1, 0, "#4b8a80", "plain"],
];
/** The derrick: the middle of its four legs, half the space between them, and where its box hangs. */
export const CRANE = { x: 4.6, z: -21, w: 2.5, d: 2.2, hang: [-4.2, 8.6, -30.4] } as const;
/** The fishing boat on blocks, the drying nets, the propeller and the fire. */
export const HULL = { x: -16.4, z: -16.4 } as const, NETS = { x: -15.6, z0: -52, z1: -43 } as const, SCREW = { x: 4.6, z: -48.6 } as const, FIRE = { x: -6.2, z: -21.5 } as const;
/** Two tables stand in front of the tea box. */
export const TABLES: [number, number][] = [[5.7, -30.6], [5.7, -36]];

/** The container yard behind Dock Nine. */
export const docknine: Place = {
  solids: [
    ...BOXES.map(([x, z, level, turn]): Place["solids"][number] => (turn ? [x, z, BOX.w, BOX.l, BOX.h, 0, level * BOX.h] : [x, z, BOX.l, BOX.w, BOX.h, 0, level * BOX.h])),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b): Place["solids"][number] => [CRANE.x + a * CRANE.w, CRANE.z + b * CRANE.d, 0.42, 0.42, 6.6])),
    [CRANE.x, CRANE.z, 2.9, 2.6, 4, 0, 6.6],
    [HULL.x, HULL.z + 0.5, 2.1, 7.6, 3.6],
    [NETS.x, (NETS.z0 + NETS.z1) / 2, 0.24, 4.7, 4],
    [SCREW.x, SCREW.z, 1.3, 1.3, 5],
    [FIRE.x, FIRE.z, 0.5, 0.5, 1.2],
    ...TABLES.map(([x, z]): Place["solids"][number] => [x, z, 0.72, 0.72, 1.06]),
  ],
  strolls: [],
  trees: [["gold", -17, -56, 9.5]],
  props: [["wicket", -7.6, -47.4, 0], ["barrels", 6.9, -26.6, 0.4], ["crates", -7.4, -24, 0.3], ["tyres", 10.5, -51.4, 0], ["motorbike", 3.4, -40.6, 0.7], ["barrels", 10.6, -54.4, 1.1]],
  cars: [[PARKED.rickshaw, 6, -41.6, -0.5]],
  smoke: [[FIRE.x, 1.5, FIRE.z, 0.24]],
  blink: [[CRANE.hang[0], 17.8, CRANE.hang[2], 1]],
};
