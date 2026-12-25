import { V, type Place } from "../placeLayout";

/** Clusters of crystal: x, z, radius of the great one, its height, and a number that shapes it. */
export const CRYSTALS = [[49.8, -20.2, 1.5, 9.4, 3], [15.6, -20.4, 1, 5.6, 8], [-29.6, -54.6, 1.7, 10.6, 5], [-8.2, -54.4, 1.05, 6, 11], [50.8, 2.6, 0.8, 3.9, 14], [-30.6, 2, 0.85, 4.3, 19]] as const;
/** The cars that came tonight stand in a fan. Each entry is an angle in the arc round `FAN`. */
export const FAN = { x: 33, z: 4, r: 19 } as const;
export const COME = [-0.9, -0.45, 0, 0.45, 0.9] as const;
/** The wall with the wings, the food van, the wall of sound and its desk, the gate over the start line, the poles and the tyres. */
export const WINGS = [-26.4, -17.6] as const, VAN = [-27.4, -6] as const, SOUND = [-30, -36] as const, DESK = [-26.2, -36] as const;
export const GATE = { z: -49, left: -19.2, right: -8.6 } as const;
export const MASTS = [[17.6, -22.6], [33, -22.6], [46.4, -22.6]] as const;
export const TYRES = [[-7.4, -46], [-7.4, -42.6], [-7.4, -39.2], [-7.4, -35.8], [-7.4, -32.4], [-7.4, -29]] as const;
export const TABLES = [[-22.4, -3.6], [-21.8, -8.6]] as const;
type Solid = Place["solids"][number];

/** The Meet, beside Prism Speed Lab. */
export const prism: Place = {
  solids: [
    ...CRYSTALS.map(([x, z, r, h]): Solid => [x, z, r * 1.25, r * 1.25, h]),
    [WINGS[0], WINGS[1], 5.2, 0.3, 5.6], [VAN[0], VAN[1], 1.5, 3.2, 3.9], [SOUND[0], SOUND[1], 0.75, 5.3, 5.5], [DESK[0], DESK[1], 0.55, 1.5, 1.5],
    [GATE.left, GATE.z, 0.35, 0.35, 6.6], [GATE.right, GATE.z, 0.35, 0.35, 6.6],
    ...MASTS.map(([x, z]): Solid => [x, z, 0.22, 0.22, 7.4]), ...TYRES.map(([x, z]): Solid => [x, z, 0.66, 1.3, 1.1]), ...TABLES.map(([x, z]): Solid => [x, z, 0.74, 0.74, 1.1]),
  ],
  strolls: [],
  trees: [],
  props: [["motorbike", -23.4, -13.2, 0.7], ["motorbike", -21.6, -13, 0.6], ["bikes", 27, -22.4, 0], ["cones", -20.8, -26, 0], ["crates", -30, -26.4, 1.2]],
  cars: [
    ...COME.map((a, i): Place["cars"][number] => [[V.racer, V.coupe, V.racer + 1, V.hatch, V.coupe + 1][i]!, FAN.x + FAN.r * Math.sin(a), FAN.z - FAN.r * Math.cos(a), Math.PI - a]),
    [V.racer + 1, -16.4, -51.6, Math.PI],
  ],
  smoke: [[VAN[0], 4.4, VAN[1] - 1.6, 0.8]],
};
