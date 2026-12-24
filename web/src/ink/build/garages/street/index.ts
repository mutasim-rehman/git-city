import { GARAGES } from "@/lib/city/garages";
import { isDrawn, type GarageId } from "@/lib/city/garageWalls";
import type { Landmark } from "../../landmarks";
import type { Street } from "./common";
import { corniche } from "./corniche";
import { azure } from "./azure";
import { fountain } from "./fountain";
import { midtown } from "./midtown";
import { lantern } from "./lantern";
import { prism } from "./prism";
import { docknine } from "./docknine";
import { northstar } from "./northstar";

/**
 * The outside of each garage, as it stands in the world. The inside is drawn in the folder above.
 * This list and WALLS in lib/city/garageWalls must hold the same names, which the type check proves.
 */
export const STREET: Record<GarageId, Street> = { northstar, fountain, midtown, lantern, prism, docknine, azure, corniche };

/** The garages as landmarks. Their walls are turned, so the physics takes them from lib/city/garageWalls. */
export function garages(): Landmark[] {
  return GARAGES.flatMap((g) => {
    if (!isDrawn(g.id)) return [];
    const make = STREET[g.id], y = g.y ?? 0;
    return [{ name: g.name, x: g.x, z: g.z, blocks: [], draw: (p, high, detail, out) => { p.at(g.x, y, g.z, g.yaw, () => high.at(g.x, y, g.z, g.yaw, () => make(p, high, detail, out))); } } satisfies Landmark];
  });
}
