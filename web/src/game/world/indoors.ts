import { roomAt, standing } from "@/lib/city/genesis/inside";
import { ground } from "../airspace";
import { shelter } from "./shelter";

/** The floor under someone whose feet are at this height: a room upstairs, a stair, or the open ground. */
export const floorAt = (x: number, z: number, feet: number) => standing(x, z, feet, ground(x, z));
/** Say where the player stands now. */
export function enter(x: number, y: number, z: number, dt: number) {
  shelter.here = roomAt(x, y, z);
  const k = shelter.here ? 1 : 0;
  shelter.dry += Math.sign(k - shelter.dry) * Math.min(Math.abs(k - shelter.dry), dt * 4);
}
export function leave() { shelter.here = null; shelter.dry = 0; }
