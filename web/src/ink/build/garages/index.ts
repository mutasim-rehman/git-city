import { Scenery, type Eye } from "../backdrop";
import type { Place } from "./common";
import { northstar } from "./northstar";
import { midtown } from "./midtown";
import { lantern } from "./lantern";
import { fountain } from "./fountain";
import { prism } from "./prism";
import { docknine } from "./docknine";
import { azure } from "./azure";
import { corniche } from "./corniche";

/** Each garage has its own hall, street, ground and sky. */
export const PLACES: Record<string, Place> = { northstar, midtown, lantern, fountain, prism, docknine, azure, corniche };
export function vista(id: string, eye: Eye) {
  const s = new Scenery(eye);
  (PLACES[id] ?? northstar).distance(s, -eye.tilt, eye);
  return s.geometry();
}
