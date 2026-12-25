import { placed } from "@/lib/city/places";
import { LEVEL } from "@/lib/city/genesis/inside/suites";
import { opened } from "@/lib/city/genesis/inside";
import type { Space } from "./airspace";
import { box as footprint } from "./physics/Footprints";

/**
 * What is solid about the special places and the homes, for cars, for people on foot and for aircraft.
 * Something that begins higher than a person stands is a roof or an arch: everyone can pass under it.
 */
export function placeSolids(space: Space): (() => void)[] {
  const off: (() => void)[] = [];
  for (const { dest, place, at } of placed()) {
    // A home you can walk into brings its walls, stairs and furniture as well. Cars only ever meet the walls.
    const home = opened().find((o) => o.inside.rooms[0]?.y !== LEVEL && "home-" + o.r.key === dest.id), walls = home ? [...place.solids, ...home.made.walls] : place.solids;
    [...walls, ...(home?.made.things ?? [])].forEach(([lx, lz, w, d, h, turn = 0, foot = 0], i) => {
      const [x, z] = at(lx, lz), yaw = dest.yaw + turn, base = dest.y + foot, quarter = Math.abs(yaw / (Math.PI / 2) - Math.round(yaw / (Math.PI / 2))) < 1e-3, across = quarter && Math.round(yaw / (Math.PI / 2)) % 2 !== 0;
      // Whatever stands near the ground reaches down to it, so nothing slips in underneath. Rooms upstairs do not.
      const over = foot > 2.2 ? base : home && foot > 0.02 && i >= place.solids.length ? base : 0;
      if (i < walls.length && foot < 2.2) off.push(space.physical.add(footprint("building", dest.id + " " + i, x, z, w, d, h, base, yaw)));
      off.push(space.add(x, z, across ? d : w, across ? w : d, base + h, undefined, undefined, over, quarter ? 0 : yaw));
    });
  }
  return off;
}
