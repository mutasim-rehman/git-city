import { GARAGES } from "../garages";
import type { Place } from "../placeLayout";
import { corniche } from "./corniche";
import { docknine } from "./docknine";
import { midtown } from "./midtown";
import { prism } from "./prism";

/**
 * The open squares beside the garages, three in town and one by the sea: what is solid there, the trees, the street things and the
 * parked cars. Own coordinates of the garage: x runs across its front, z runs out towards its road.
 * The drawings are in ink/build/garages/yards and must hold the same names.
 */
export const YARDS = { midtown, prism, docknine, corniche } satisfies Record<string, Place>;
export type YardId = keyof typeof YARDS;
export const isYard = (id: string): id is YardId => id in YARDS;
/**
 * The squares as places in the world. In town they stand on the paving of their block, so they never own it.
 * Outside the city they stand at the height of the garage and belong to no quarter.
 */
export const yards = () => GARAGES.flatMap((g) => (isYard(g.id) ? [{ spot: { id: "yard-" + g.id, x: g.x, y: g.y ?? 0, z: g.z, yaw: g.yaw, sectorId: g.y === undefined ? 0 : -1 }, place: YARDS[g.id] as Place }] : []));
/** Is this the name of a square beside a garage? */
export const isYardSpot = (id: string) => id.startsWith("yard-");
