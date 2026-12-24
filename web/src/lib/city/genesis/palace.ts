import type { Place } from "../placeLayout";

/** Where a helicopter lands: x and z in the palace's own coordinates. */
export const helipad: [number, number] = [-62, -40.5];
export const palace: Place & { helipad: [number, number] } = { helipad, solids: [], strolls: [], trees: [], props: [], cars: [] };
