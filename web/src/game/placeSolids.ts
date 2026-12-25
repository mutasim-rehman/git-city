import { placed } from "@/lib/city/places";
import type { Space } from "./airspace";
import { box as footprint } from "./physics/Footprints";

/**
 * What is solid about the special places and the homes, for cars, for people on foot and for aircraft.
 * Something that begins higher than a person stands is a roof or an arch: everyone can pass under it.
 */
export function placeSolids(space: Space): (() => void)[] {
  const off: (() => void)[] = [];
  for (const { dest, place, at } of placed())
    place.solids.forEach(([lx, lz, w, d, h, turn = 0, foot = 0], i) => {
      const [x, z] = at(lx, lz), yaw = dest.yaw + turn, base = dest.y + foot, quarter = Math.abs(yaw / (Math.PI / 2) - Math.round(yaw / (Math.PI / 2))) < 1e-3, across = quarter && Math.round(yaw / (Math.PI / 2)) % 2 !== 0;
      const over = foot > 2.2 ? base : 0, put = (u: number, v: number, a: number, b: number) => void off.push(space.add(u, v, a, b, base + h, undefined, undefined, over));
      off.push(space.physical.add(footprint("building", dest.id + " " + i, x, z, w, d, h, base, yaw)));
      if (quarter) return put(x, z, across ? d : w, across ? w : d);
      // A turned block becomes a row of columns for aircraft and for people on foot.
      const r = Math.min(w, d), long = Math.max(w, d) - r, n = Math.max(1, Math.ceil(long / Math.max(r, 0.8)) + 1), a = w > d ? yaw : yaw - Math.PI / 2;
      for (let k = 0; k < n; k++) { const s = n > 1 ? long * ((2 * k) / (n - 1) - 1) : 0; put(x + Math.cos(a) * s, z - Math.sin(a) * s, r, r); }
    });
  return off;
}
