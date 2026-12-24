import { GARAGES } from "../garages";
import type { Place } from "../placeLayout";
import { docknine } from "./docknine";
import { midtown } from "./midtown";
import { prism } from "./prism";

/**
 * The open squares beside the garages in town: what is solid there, the trees, the street things and the
 * parked cars. Own coordinates of the garage: x runs across its front, z runs out towards its road.
 * The drawings are in ink/build/garages/yards and must hold the same names.
 */
export const YARDS = { midtown, prism, docknine } satisfies Record<string, Place>;
export type YardId = keyof typeof YARDS;
export const isYard = (id: string): id is YardId => id in YARDS;
/** The squares as places in the world. They stand on the paving of their block, so they never own it. */
export const yards = () => GARAGES.flatMap((g) => (isYard(g.id) ? [{ spot: { id: "yard-" + g.id, x: g.x, y: 0, z: g.z, yaw: g.yaw, sectorId: 0 }, place: YARDS[g.id] as Place }] : []));
/** Is this the name of a square beside a garage? */
export const isYardSpot = (id: string) => id.startsWith("yard-");
