import { spot, streets } from "@/lib/city/junctions";
import { drawnLand, hash, surface } from "@/lib/city/relief";
import { nearestNetworkRoad, settlementPadAt } from "@/lib/city/roadNetwork";
import { sow, type Garden } from "../nature/garden";
import type { Species } from "../nature/trees";
import type { Stone } from "./hills";
import { cedars } from "./zones";

/**
 * The old cedar forest below the pass. Stems as wide as a cart stand far apart,
 * their needles begin high overhead, and everything small lives in the light that
 * gets through: fern, moss, red maples in the glades, trees that fell long ago.
 */
const { abs, cos, floor, max, sin, sqrt } = Math;
/** Loose shapes on the forest floor, by their number in boulders(). */
export const LOG = 3, STUMP = 4, CAPS = 5, SNAG = 6;
/** Above 0.6 the giants leave a clearing. */
const glade = (x: number, z: number) => sin(x * 0.029 + 1.1 * sin(z * 0.019)) * cos(z * 0.033 - 0.9 * sin(x * 0.015));

type Spot = { a: number; b: number; x: number; z: number; r: number; s: number; road: number; slope: number; stones: Stone[]; ground: (x: number, z: number) => number; put: (kind: Species, x: number, z: number, h: number, wide?: number, tint?: number) => void };
/** Plants one 12 by 12 square of it. */
export function forestFloor({ a, b, x, z, r, s, road, slope, stones, ground, put }: Spot) {
  const [h1, h2, h3, h4, h5] = [3, 11, 23, 37, 53].map((k) => hash(a * 3 + k, b * 5 - k)) as [number, number, number, number, number], open = glade(a, b), gx = a + 12 * (0.2 + 0.6 * h1), gz = b + 12 * (0.2 + 0.6 * h2);
  const ring = (n: number, reach: number, make: (u: number, v: number, m: number) => void) => { for (let m = 0; m < n; m++) { const q = m * 2.4 + r * 13, d = reach * sqrt((m + 0.6) / n); make(x + d * cos(q), z + d * sin(q), m); } };
  const drop = (kind: number, u: number, v: number, w: number, h: number, d: number, turn: number, sink: number) => stones.push([u, ground(u, v) - sink, v, w, h, d, turn, kind]);
  const giant = open < 0.6 && road > 23 && slope < 0.75 && h3 < 0.86;
  if (giant) {
    const old = h4 < 0.07;
    put(old ? "elder" : "cedar", gx, gz, old ? 42 + 9 * s : 41 + 21 * s * (1.2 - 0.4 * h5), 0.92 + 0.3 * h5);
    // Things that like the foot of a tree.
    if (h5 < 0.22) drop(CAPS, gx + 2.6 * cos(r * 40), gz + 2.6 * sin(r * 40), 0.9 + 0.6 * h1, 0.8 + 0.5 * h2, 0.9 + 0.6 * h1, r * 60, 0.05);
  }
  if (open > 0.6) {
    // A clearing: grass and flowers, and now and then a maple that caught the sun.
    ring(5, 5.5, (u, v, m) => put(m % 2 ? "flower" : "grass", u, v, m % 2 ? 0.8 + 0.5 * h1 : 1.2 + h2, 1, m % 2 ? 0.55 + 0.4 * h3 : undefined));
    if (h4 < 0.16 && road > 17) put("flame", gx, gz, 9 + 5 * s, 1.1);
    else if (h4 < 0.22) drop(STUMP, gx, gz, 1 + 0.6 * h1, 0.9 + 0.6 * h2, 1 + 0.6 * h1, r * 50, 0.2);
    return;
  }
  // Fern grows in drifts.
  const drift = sin(x * 0.061 + 1.7 * sin(z * 0.023)) * cos(z * 0.053 + sin(x * 0.031)), n = drift > 0.1 ? 6 : drift > -0.35 ? 3 : 1;
  ring(n, 6, (u, v, m) => put("fern", u, v, 1.25 + 1.5 * hash(m * 7 + a, b) * (drift > 0.1 ? 1 : 0.7), 1, h5 > 0.9 ? 0.95 : 0.8 * hash(m, a + b)));
  if (!giant && road > 15 && h4 < 0.13) put(h4 < 0.035 ? "flame" : "deodar", x, z, h4 < 0.035 ? 8 + 4 * s : 4.5 + 8 * s);
  if (h5 > 0.955 && road > 21 && slope < 0.4) drop(LOG, x, z, 1.2 + 1.1 * h1, 0.9 + 0.6 * h2, 0.9 + 0.6 * h2, r * 50, -0.35);
  else if (h5 > 0.935) drop(STUMP, x, z, 0.9 + 0.7 * h1, 0.8 + 0.8 * h2, 0.9 + 0.7 * h1, r * 50, 0.2);
  else if (h5 > 0.915 && road > 20) drop(SNAG, x, z, 0.8 + 0.4 * h1, 0.8 + 0.6 * h2, 0.8 + 0.4 * h1, r * 50, 0.3);
  else if (h5 > 0.80) { const w = 2.2 + 6.5 * h1 * h1; drop(floor(h2 * 3), x, z, w, w * (0.5 + 0.3 * h3), w * (0.7 + 0.3 * h4), r * 70, w * 0.12); }
}

/** Trees that line the road through the forest, close enough for their crowns to meet above it. */
export function drawForest(garden: Garden, stones: Stone[]) {
  const pass = streets().streets.find((r) => r.id === "calder")!;
  for (const side of [-1, 1]) {
    let last = -99;
    for (let s = 4315, i = 0; s < 5215; s += 3.5, i++) {
      const h = hash(i * 7 + side, 811), k = hash(i, 97 + side), o = side * (14.4 + 3.4 * k * k), [x, y, z] = spot(pass, s, o, 0), deep = cedars(x, z);
      const net = nearestNetworkRoad(x, z);
      if (deep < 0.3 || settlementPadAt(x, z).blend > 0.22 || net.distance - net.width / 2 < 4.5) continue;
      const g = drawnLand(x, z), level = max(g, y - 0.35 - 0.45 * max(0, abs(o) - 13));
      if (level < surface(x, z) + 1) continue;
      // Ferns and stones on the verge.
      if (h < 0.55) sow(garden, "fern", x + 1.1 * (h - 0.3), level - 0.12, z + 1.1 * (k - 0.5), 1.1 + 1.1 * h, 1, 0.8 * k);
      else if (h > 0.9) stones.push([x, level - 0.4, z, 1.6 + 2.6 * k, 1.1 + 1.4 * k, 1.5 + 2 * k, h * 90, i % 3]);
      if (s - last < 13.5 + 9 * k || h > 0.72) continue;
      last = s;
      const tall = 42 + 17 * hash(i, 5 - side), old = hash(i * 3, 41 + side) < 0.1;
      sow(garden, old ? "elder" : "cedar", x, g - 0.35, z, old ? 45 : tall, 1.05);
    }
  }
}
