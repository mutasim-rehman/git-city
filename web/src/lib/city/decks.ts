import { terraceAt } from "./genesis/hill";
import { BRIDGES, BRIDGE_HALF, FLIGHT, JETTIES, JETTY_HALF, LANES, LIGHT, PATH, PIER, QUAY, STAIRS, TERRACE } from "./harbour";
import { placed } from "./places";
/**
 * Built places outside the city that you can walk and drive on. The drawing and
 * the physics read the same list: x, z, half width, half depth, turn, height, and
 * how much the deck climbs from one end of its depth to the other.
 */
export type Deck = readonly [x: number, z: number, w: number, d: number, yaw: number, y: number, rise?: number];
/** The white shrine that stands in Lake Azure, and the causeway to its shore. */
export const SHRINE = { x: -745, z: -2036, y: 59.5, w: 13, d: 12, shore: -1923, half: 3.6 } as const;
const mid = (QUAY.x0 + QUAY.x1) / 2;
export const DECKS: Deck[] = [
  [SHRINE.x, SHRINE.z, SHRINE.w, SHRINE.d, 0, SHRINE.y],
  [SHRINE.x, (SHRINE.z + SHRINE.d + SHRINE.shore) / 2, SHRINE.half, (SHRINE.shore - SHRINE.z - SHRINE.d) / 2 + 0.5, 0, SHRINE.y],
  // Saffron harbour: the quay, two ramps down to it from the pier, the terrace, its stairs and the lighthouse rock.
  [mid, (QUAY.z0 + QUAY.z1) / 2, (QUAY.x1 - QUAY.x0) / 2, (QUAY.z1 - QUAY.z0) / 2, 0, QUAY.y],
  ...BRIDGES.map((z): Deck => [(PIER + QUAY.x0) / 2, z, BRIDGE_HALF, (QUAY.x0 - PIER) / 2, Math.PI / 2, (0.18 + QUAY.y) / 2, QUAY.y - 0.18]),
  [(TERRACE.x0 + TERRACE.x1) / 2, (QUAY.z0 + QUAY.z1) / 2, (TERRACE.x1 - TERRACE.x0) / 2, (QUAY.z1 - QUAY.z0) / 2 - 4, 0, TERRACE.y],
  ...STAIRS.map((z): Deck => [(TERRACE.x0 + QUAY.front) / 2, z, 2.4, (TERRACE.x0 - QUAY.front) / 2, Math.PI / 2, (TERRACE.y + QUAY.y) / 2, TERRACE.y - QUAY.y]),
  // Jetties over the water, and stepped lanes up into the village.
  ...JETTIES.map(([z, l]): Deck => [QUAY.x0 - l / 2 + 0.5, z, l / 2 + 0.5, JETTY_HALF, 0, QUAY.y]),
  ...LANES.map(([z, x, y]): Deck => [(TERRACE.x1 + x) / 2, z, 2, (x - TERRACE.x1) / 2, Math.PI / 2, (TERRACE.y + y) / 2, y - TERRACE.y]),
  [FLIGHT.x, (FLIGHT.z0 + FLIGHT.z1) / 2, FLIGHT.half, (FLIGHT.z0 - FLIGHT.z1) / 2, 0, (QUAY.y + LIGHT.low) / 2, QUAY.y - LIGHT.low],
  // The landing at the top of the flight, the path along the ridge and the yard of the lighthouse.
  [FLIGHT.x - 1.5, FLIGHT.z1 - 4, 4.6, 4.4, 0, LIGHT.low],
  [(PATH.x0 + PATH.x1) / 2, PATH.z, PATH.half, (PATH.x1 - PATH.x0) / 2, Math.PI / 2, (LIGHT.y + LIGHT.low) / 2, LIGHT.low - LIGHT.y],
  [PATH.x0 - 3, PATH.z, 3.2, PATH.half, 0, LIGHT.y],
  [LIGHT.x, LIGHT.z, LIGHT.yard, LIGHT.yard, 0, LIGHT.y],
];
/** Every floor there is: the list above, then the stairs, halls and terraces of the special places and the homes. */
let known: { deck: Deck; reach: number; c: number; s: number }[] | null = null;
const floors = () => (known ??= [...DECKS, ...placed().flatMap(({ dest, place, at }) => (place.floors ?? []).map(([lx, lz, w, d, turn, y, rise]): Deck => [...at(lx, lz), w, d, dest.yaw + turn, dest.y + y, rise]))].map((deck) => ({ deck, reach: Math.hypot(deck[2], deck[3]), c: Math.cos(deck[4]), s: Math.sin(deck[4]) })));
/** Height of the deck here, or null where there is none. Where two overlap, the higher one counts. */
export function deckAt(x: number, z: number) {
  let best: number | null = null;
  for (const { deck: [X, Z, w, d, , y, rise = 0], reach, c, s } of floors()) {
    const u = x - X, v = z - Z;
    if (Math.abs(u) > reach || Math.abs(v) > reach) continue;
    const across = u * c - v * s, along = u * s + v * c;
    if (Math.abs(across) > w || Math.abs(along) > d) continue;
    const h = y + (rise * along) / (2 * d);
    if (best === null || h > best) best = h;
  }
  // The plots and stopping places of Genesis Heights are level too.
  return best ?? terraceAt(x, z);
}
