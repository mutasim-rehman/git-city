import { Q, V, row, type Place } from "../placeLayout";

/** Both sides of the street: s is -1 for the north and 1 for the south. */
const sides = <T,>(make: (s: -1 | 1) => T[]): T[] => [...make(-1), ...make(1)];

export const anarkali: Place = {
  solids: [
    // The crown of the great arch. Cars and people pass under it, a helicopter fits through below 21.
    [-46, 0, 4.2, 4.5, 9.5, 0, 21.2],
    ...sides((s): Place["solids"] => [
      // The shoulder of the arch, then what stands over the passage for people on foot.
      [-46, s * 6.25, 4.2, 1.75, 12.4, 0, 18.3], [-46, s * 9.55, 4.2, 1.55, 15.7, 0, 15], [-46, s * 14.65, 4.2, 1.95, 23.6, 0, 7.1],
      // One leg of the gate, its tower and the two small shops in the tower's foot.
      [-46, s * 11.9, 4.2, 0.8, 30.7], [-46, s * 21.4, 4.9, 4.9, 27], [-46, s * 21.4, 5.8, 1.8, 1.2],
      // The flower tent, the traders and the poles of the cloth roof.
      [-32.4, s * 22, 5.6, 1.4, 1.6], ...[42.4, 48.9, 55.4, 61.9, 68.4].map((x): Place["solids"][number] => [x, s * 21.4, 2.45, 1.8, 4]),
      ...[-38.8, -26].flatMap((x) => [17.9, 25.7].map((z): Place["solids"][number] => [x, s * z, 0.14, 0.14, 4.6])),
      ...[0, 1, 2, 3, 4].flatMap((i) => [-2.3, 2.3].map((e): Place["solids"][number] => [42.4 + i * 6.5 + e, s * 17, 0.14, 0.14, 6])),
    ]),
  ],
  // The garage Lantern Lane Autos has the corner by x -31..-8, z -69..-47 to itself.
  strolls: sides((s): Place["strolls"] => [
    [[-74, s * 14.4], [-52, s * 14.6], [-40, s * 14.6], [-30, s * 15.4], [-23, s * 21]],
    [[29, s * 21], [33, s * 15.7], [54, s * 15.5], [77, s * 15.6]],
    [[27.6, s * 24], [28, s * 40], [35, s * 58]],
    [[-29, s * 29], [-33, s * 40], [-38, s * 51], [-46, s * 49]],
  ]),
  trees: [
    ["palm", -57, -27.6, 16], ["palm", -57, 27.6, 15], ["shade", -40, -44, 13, 1.35], ["flame", -39, 45, 12, 1.3], ["gold", 32, -46, 11, 1.15], ["shade", 32.4, 46, 12.5, 1.25],
    ["bougain", 25.4, -26.4, 6], ["bougain", 25.4, 26.6, 5.4], ["bougain", -25.4, 47, 5.6], ["cypress", -35, -62, 9], ["cypress", -35.4, -66, 8], ["flame", 34, -62, 10, 1],
  ],
  props: [
    // Before the gate: tea on one side, rickshaws and fruit on the other.
    ["chai", -66, -24.4, 0], ["tables", -61.6, -22.4, 0.4], ["bench", -70.4, -22.6, 0], ["cart", -57.4, 20.4, -0.5], ["crates", -77.6, 25.4, 0.4], ["matkas", -79, -24.6, 0], ["bin", -53.4, -11.6, Q], ["bin", -53.4, 11.6, Q],
    // The four corners.
    ["bench", -40, -40.6, 0], ["bench", -40, -47.4, Math.PI], ["charpai", -33.6, -52, 0.4], ["charpai", -36.8, -49, 1.7], ["chai", -47, -56, Q], ["cart", -47.6, -35, 1.1], ["kites", -31, -33.6, -0.4], ["pots", -26, -44, -Q],
    ["bench", -39, 41.4, Math.PI], ["bench", -35.4, 45, -Q], ["cart", -48.6, 36.6, 1.9], ["cloth", -31, 33.4, 2.6], ["crates", -47.6, 57.4, 0.3], ["matkas", -28, 56.6, Math.PI], ["tables", -33.4, 52.6, 0.2],
    ["bench", 32, -42.4, 0], ["bikes", 27, -34, Q], ["sign", 28.6, -22.6, 0.4], ["kites", 35.4, -36, -Q], ["cart", 36.4, -53, -1.2], ["planter", 30, -28.6, 0],
    ["bench", 32.4, 42.6, Math.PI], ["charpai", 28.8, 52.4, 0.3], ["chai", 35.8, 56, -Q], ["tables", 30.8, 57.6, 0.4], ["crates", 26.6, 33.6, 0.5], ["planter", 30, 28.8, Math.PI], ["cart", 36.6, 34.6, -1.9],
  ],
  cars: [...row(V.rickshaw, -76, 21, -0.5, 4, 4.4), ...row(V.motorbike, -82, -21.4, 0.45, 6, 1.7), ...row(V.motorbike, 27.4, -60, 1.1, 4, 1.8), [V.rickshaw2, -48.6, 47, 2.5], [V.van, -47.6, -63, 1.5], [V.rickshaw, 35.4, 63, 1.4]],
  smoke: [[-66, 2.6, -24.6, 0.35], [49.6, 2.4, 20.8, 0.3]],
};
