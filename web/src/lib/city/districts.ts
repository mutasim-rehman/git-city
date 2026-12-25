import { HILL, onHill } from "./genesis/homes";
import { shores } from "./sound";

/** The part of the city this point is in, by name. Null out in the country and on the water. */
export function districtAt(x: number, z: number): string | null {
  const s = shores.find((s) => Math.abs(x - s.x) < s.n * s.w + 20 && Math.abs(z - s.z) < s.m * s.d + 20);
  return s ? s.name : onHill(x, z) ? HILL.name : null;
}
