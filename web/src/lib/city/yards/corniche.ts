import { PARKED, Q, type Place } from "../placeLayout";

/**
 * The boat garden of Corniche Boathouse. It is a level terrace on land that falls towards the sea, so it
 * brings its own floor. Heights are above the garage's own zero, as in its drawing.
 */
export const TOP = 0.36;
/** The terrace: left, right, back and front edge. The garage slab lies in it, a hand lower, with a sloping apron 3 wide round it. */
export const DECK = { x0: -34, x1: 32, z0: -34, z1: 8.5 } as const, APRON = 3, SLAB = { w: 10.5, d: 8.5, y: 0.1 } as const;
/** Two sandy tracks lead up from the road, through gaps in the wall: how far left and right of the middle, half their width, their lower end. */
export const GATE = { x: 18, w: 3.8, z: 17.1, y: -0.12 } as const;
/** Boats go down to the beach here. Cars may too. */
export const SLIP = { x: 8, w: 3.4, z: -47, y: -2.75 } as const;
/** The wall: half its thickness, how high it stands over the terrace, and how deep it goes. */
export const WALL = { t: 0.25, h: 0.95, foot: -3 } as const;
/** The trading boat under its sail, the fishing boat in crimson, the one that is still all ribs, and a skiff on rollers. */
export const DHOW = { x: -27.4, z: -20.4 } as const, FISHER = { x: 26.6, z: -3.8 } as const, RIBS = { x: 24.4, z: -27.4, l: 12 } as const, ROLLERS = { x: 25, z: -17.6 } as const;
/** Two hulls keel up on trestles: middle, turn. */
export const TURNED: [x: number, z: number, turn: number][] = [[-15.4, -26.4, 0.1], [-5.6, -26, -0.12]];
export const NETS = { x0: -20.4, x1: -6.4, z: -31.6 } as const, TAR = { x: -10.4, z: -23.6 } as const, CAPSTAN = { x: 1.8, z: -30.6 } as const, OARS = { x: 0.6, z: -25.4 } as const;
/** Bathing cabins stand in a row and look at the lane. Tea and corn beside them. */
export const CABINS = { x: -32.4, z: [-2.9, -0.55, 1.8, 4.15, 6.5], w: 1.05 } as const, STALL = { x: -27.2, z: 1.2 } as const, CORN = { x: -23.2, z: -4.4 } as const;
export const TABLES: [number, number][] = [[-23.4, 5.4], [-27.6, 5.9]];
export const POST = { x: 22, z: 5.4 } as const;
/** Boats that stand on their tails and lean together over the left track. */
export const ARCH = { half: 4.4, z: 8.2, l: 9.6 } as const;
const PALMS: Place["trees"] = [["palm", -22.6, -7.6, 16], ["palm", -22, -32.2, 14], ["palm", 14.4, -32.2, 17], ["palm", 30.4, -13.4, 15], ["palm", 30.2, 6.4, 13], ["palm", -29.8, -5.4, 13.5]];

const { x0, x1, z0, z1 } = DECK, high = WALL.h + TOP - WALL.foot, slabs = (a: number, b: number, c: number, d: number): Place["solids"][number] => [(a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, high, 0, WALL.foot];
const mid = (TOP + SLAB.y) / 2, fall = TOP - SLAB.y, in0 = SLAB.w + APRON, back = -SLAB.d - APRON;
/** The low walls beside the slip, in three steps. */
export const CURBS = [0, 1, 2].map((i) => { const l = (z0 - SLIP.z) / 3, b = z0 - i * l, y = TOP + ((SLIP.y - TOP) * i) / 3; return { z0: b - l, z1: b, top: y + 0.5 }; });

export const corniche: Place = {
  solids: [
    // The wall round the terrace, with gaps for two tracks, the garage and the slip.
    slabs(x0, -GATE.x - ARCH.half - 0.7, z1 - 2 * WALL.t, z1), slabs(GATE.x + GATE.w + 0.3, x1, z1 - 2 * WALL.t, z1),
    slabs(x0, x0 + 2 * WALL.t, z0 + 2 * WALL.t, z1 - 2 * WALL.t), slabs(x1 - 2 * WALL.t, x1, z0 + 2 * WALL.t, z1 - 2 * WALL.t),
    slabs(x0, SLIP.x - SLIP.w, z0, z0 + 2 * WALL.t), slabs(SLIP.x + SLIP.w, x1, z0, z0 + 2 * WALL.t),
    ...CURBS.flatMap((c) => [-1, 1].map((e): Place["solids"][number] => [SLIP.x + e * (SLIP.w + 0.22), (c.z0 + c.z1) / 2, 0.22, (c.z1 - c.z0) / 2, c.top + 5, 0, -5])),
    ...[-1, 1].map((e): Place["solids"][number] => [-GATE.x + e * ARCH.half, ARCH.z, 0.6, 0.75, 3.4]), [GATE.x - GATE.w - 0.3, z1 - 0.3, 0.3, 0.3, 3.6],
    [DHOW.x, DHOW.z + 0.9, 3, 12.6, 6], [FISHER.x, FISHER.z + 0.5, 2.1, 8.2, 5], [RIBS.x, RIBS.z, RIBS.l / 2 + 0.3, 1.9, 3.2], [ROLLERS.x, ROLLERS.z, 3.7, 1.2, 1.9],
    ...TURNED.map(([x, z, turn]): Place["solids"][number] => [x, z, 3.7, 1.25, 2, turn]),
    [(NETS.x0 + NETS.x1) / 2, NETS.z, (NETS.x1 - NETS.x0) / 2, 0.24, 4.4], [TAR.x, TAR.z, 0.65, 0.65, 1.6], [CAPSTAN.x, CAPSTAN.z, 0.8, 0.8, 1.8], [OARS.x, OARS.z, 1.5, 0.6, 3.4],
    ...CABINS.z.map((z): Place["solids"][number] => [CABINS.x, z, 1.15, CABINS.w, 3.4]), [STALL.x, STALL.z, 1.3, 2.3, 3.6], [CORN.x, CORN.z, 0.6, 1, 1.5],
    ...TABLES.map(([x, z]): Place["solids"][number] => [x, z, 0.7, 0.7, 1.4]), [POST.x, POST.z, 0.2, 0.2, 4.4],
    ...PALMS.map(([, x, z]): Place["solids"][number] => [x, z, 0.36, 0.36, 6]),
  ],
  floors: [
    [(x0 - in0) / 2, (z0 + z1) / 2, (-in0 - x0) / 2, (z1 - z0) / 2, 0, TOP], [(x1 + in0) / 2, (z0 + z1) / 2, (x1 - in0) / 2, (z1 - z0) / 2, 0, TOP], [0, (z0 + back) / 2, in0, (back - z0) / 2, 0, TOP],
    [-SLAB.w - APRON / 2, (back + z1) / 2, (z1 - back) / 2, APRON / 2, Q, mid, -fall], [SLAB.w + APRON / 2, (back + z1) / 2, (z1 - back) / 2, APRON / 2, Q, mid, fall], [0, back + APRON / 2, in0, APRON / 2, 0, mid, -fall],
    ...[-1, 1].map((e): NonNullable<Place["floors"]>[number] => [e * GATE.x, (z1 + GATE.z) / 2, GATE.w, (GATE.z - z1) / 2, 0, (TOP + GATE.y) / 2, GATE.y - TOP]),
    [SLIP.x, (z0 + SLIP.z) / 2, SLIP.w, (z0 - SLIP.z) / 2, 0, (TOP + SLIP.y) / 2, TOP - SLIP.y],
  ],
  strolls: [],
  trees: PALMS,
  props: [["bench", -22.8, -13, Q], ["barrels", -1.8, -31.6, 0.4], ["crates", 18.6, -31.6, 0.3], ["motorbike", -22.8, -17.4, 0.9], ["matkas", -29.6, -3.2, 0.6], ["barrels", 30, -20.6, 0.2]],
  cars: [[PARKED.jeep, 14.8, -28.4, 0.12]],
  smoke: [[TAR.x, 1.6, TAR.z, 0.26], [CORN.x, 1.6, CORN.z, 0.14]],
};
