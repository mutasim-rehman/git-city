import { WORLD_DESTINATIONS, type WorldDestination } from "./landUse";
import { GROUNDS, RESIDENCES } from "./genesis/index";
import { stops } from "./genesis/stops";
import type { Place } from "./placeLayout";
import { anarkali } from "./layouts/anarkali";
import { chinar } from "./layouts/chinar";
import { cinema } from "./layouts/cinema";
import { civic } from "./layouts/civic";
import { diner } from "./layouts/diner";
import { farm } from "./layouts/farm";
import { food } from "./layouts/food";
import { hospital } from "./layouts/hospital";
import { markaz } from "./layouts/markaz";
import { pavilion } from "./layouts/pavilion";
import { petrol } from "./layouts/petrol";
import { site } from "./layouts/site";
import { station } from "./layouts/station";
import { workshop } from "./layouts/workshop";
import { isYardSpot, yards } from "./yards";

export { PARKED, type Place } from "./placeLayout";

/** The special places, one file each in lib/city/layouts. */
export const PLACES: Record<WorldDestination["archetype"], Place> = {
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

/** Where a place stands. Special places, the homes on Genesis Heights and the stopping places on its road all have this much. */
export type Spot = Pick<WorldDestination, "id" | "x" | "y" | "z" | "yaw" | "sectorId">;
/** One special place or home in the world, with a way to turn its own coordinates into the world's. */
export type Placed = { dest: Spot; place: Place; at: (x: number, z: number) => [number, number] };
let known: Placed[] | null = null;
export function placed(): Placed[] {
  const all: [Spot, Place][] = [...WORLD_DESTINATIONS.map((d): [Spot, Place] => [d, PLACES[d.archetype]]), ...RESIDENCES.map((r): [Spot, Place] => [{ id: "home-" + r.key, x: r.x, y: r.y, z: r.z, yaw: r.yaw, sectorId: -1 }, GROUNDS[r.key]!]), ...stops().map((s): [Spot, Place] => [{ ...s, sectorId: -1 }, s.place]), ...yards().map((y): [Spot, Place] => [y.spot, y.place])];
  return (known ??= all.map(([dest, place]) => {
    const c = Math.cos(dest.yaw), s = Math.sin(dest.yaw);
    return { dest, place, at: (x: number, z: number): [number, number] => [dest.x + c * x + s * z, dest.z - s * x + c * z] };
  }));
}
/** Is this point on the ground a place keeps for itself? */
export const onPlace = (x: number, z: number, room = 0) => placed().some(({ dest, place }) => place.clear !== undefined && Math.hypot(x - dest.x, z - dest.z) < place.clear + room);
/** Does this city block belong to a place that lays its own paving? */
export const ownsBlock = (x0: number, x1: number, z0: number, z1: number) => placed().some(({ dest }) => dest.sectorId >= 0 && !isYardSpot(dest.id) && dest.x > x0 && dest.x < x1 && dest.z > z0 && dest.z < z1);
