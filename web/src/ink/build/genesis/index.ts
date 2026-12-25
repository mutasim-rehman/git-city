import { RESIDENCES } from "@/lib/city/genesis";
import type { Landmark } from "../landmarks";
import type { Draw } from "../places/kit";
import { bougainvillea } from "./bougainvillea";
import { cypress } from "./cypress";
import { gates } from "./gates";
import { gulmohar } from "./gulmohar";
import { jharoka } from "./jharoka";
import { liner } from "./liner";
import { nine } from "./nine";
import { noor } from "./noor";
import { observatory } from "./observatory";
import { palace } from "./palace";
import { pavilion } from "./pavilion";
import { pomegranate } from "./pomegranate";
import { roadPieces } from "./road";
import { sixteen } from "./sixteen";
import { skyline } from "./skyline";
import { steps } from "./steps";
import { stopPieces } from "./stops";
import { wind } from "./wind";
import { winter } from "./winter";

/** Who draws which home on Genesis Heights. Each is drawn in its own coordinates, street side towards +z. */
export const HOMES: Record<string, Draw> = { bougainvillea, cypress, gulmohar, jharoka, liner, nine, noor, observatory, palace, pavilion, pomegranate, sixteen, skyline, steps, wind, winter, gates };

/** The homes, the road between them and its stopping places, as landmarks. What is solid about them is listed in lib/city/genesis. */
export function residences(): Landmark[] {
  return [...homes(), ...roadPieces(), ...stopPieces()];
}
/** From the middle of a home to its wings. Whoever stands beside a wing sees the whole house in full detail. */
const REACH = { palace: 62, mansion: 22, villa: 14 };
function homes(): Landmark[] {
  return RESIDENCES.map((r) => ({ name: r.title, x: r.x, z: r.z, reach: REACH[r.tier], blocks: [], draw: (p, high, detail, out) => { p.at(r.x, r.y, r.z, r.yaw, () => high.at(r.x, r.y, r.z, r.yaw, () => HOMES[r.key]!(p, high, detail, out))); } }));
}
