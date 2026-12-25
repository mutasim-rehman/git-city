import { GARAGES } from "@/lib/city/garages";
import { isYard, type YardId } from "@/lib/city/yards";
import type { Landmark } from "../../landmarks";
import type { Street } from "../street/common";
import { corniche } from "./corniche";
import { docknine } from "./docknine";
import { midtown } from "./midtown";
import { prism } from "./prism";

/** The open squares beside the garages, in the garage's own coordinates. What is solid there is in lib/city/yards. */
export const YARD: Record<YardId, Street> = { midtown, prism, docknine, corniche };

export function squares(): Landmark[] {
  return GARAGES.flatMap((g) => {
    if (!isYard(g.id)) return [];
    const make = YARD[g.id];
    return [{ name: "Square at " + g.name, x: g.x, z: g.z, reach: 62, blocks: [], draw: (p, high, detail, out) => { p.at(g.x, g.y ?? 0, g.z, g.yaw, () => high.at(g.x, g.y ?? 0, g.z, g.yaw, () => make(p, high, detail, out))); } } satisfies Landmark];
  });
}
