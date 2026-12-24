import { WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import type { Landmark } from "../landmarks";
import { anarkali } from "./anarkali";
import { chinar } from "./chinar";
import { cinema } from "./cinema";
import { civic } from "./civic";
import { diner } from "./diner";
import { farm } from "./farm";
import { food } from "./food";
import { hospital } from "./hospital";
import { markaz } from "./markaz";
import { pavilion } from "./pavilion";
import { petrol } from "./petrol";
import { site } from "./site";
import { station } from "./station";
import { workshop } from "./workshop";
import type { Draw } from "./kit";

/** Who draws which special place. Each one is drawn in its own coordinates, front towards +z. */
export const DRAW: Record<WorldDestination["archetype"], Draw> = {
  cinema,
  night_market: food,
  markaz,
  civic_precinct: civic,
  railway: station,
  diner,
  hospital,
  workshop,
  petrol,
  village: chinar,
  farmstead: farm,
  construction: site,
  park_pavilion: pavilion,
  bazaar: anarkali,
};

/** The special places as landmarks. What is solid about them is listed in lib/city/layouts. */
export function places(): Landmark[] {
  return WORLD_DESTINATIONS.map((d) => ({ name: d.shortName, x: d.x, z: d.z, blocks: [], draw: (p, high, detail, out) => { p.at(d.x, d.y, d.z, d.yaw, () => high.at(d.x, d.y, d.z, d.yaw, () => DRAW[d.archetype](p, high, detail, out))); } }));
}
