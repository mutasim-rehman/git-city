import { spot } from "@/lib/city/junctions";
import { drawnLand, hash, nearestPass } from "@/lib/city/relief";
import { Floor } from "../build/floor";
import type { Block } from "../build/rails";
import type { Ground } from "../build/works";
import { sow, type Garden } from "../nature/garden";
import type { Stone } from "./hills";
import { drawBeck } from "./beck";
import { cliffLine, cliffPlaces, FALLS } from "./falls";
import { drawFields } from "./fields";
import { drawForest } from "./forest";
import { drawFounders } from "./founders";
import { drawHarbour } from "./harbour";
import { cliffs, drawPassage } from "./passage";
import { drawCountryRoads } from "./roads";
import { drawSettlements } from "./village";
import { placed } from "@/lib/city/places";

/** Everything people built outside the city: roads, walls, bridges, gates and villages. Plants and loose rocks are added to the lists given. */
export function drawCountry(garden: Garden, stones: Stone[]): Ground {
  const flat = new Floor(), tall = new Floor(), rails = new Floor(), blocks: Block[] = [];
  drawCountryRoads(flat, tall, blocks);
  drawPassage(tall, garden, stones, blocks);
  drawSettlements(tall, garden, blocks);
  drawHarbour(tall, garden, stones, blocks);
  drawForest(garden, stones);
  drawBeck(tall, garden, stones, blocks);
  // The cliff behind Azure Falls, and boulders in its pool.
  const line = cliffLine();
  cliffs(tall, line, cliffPlaces(line, (s, o) => spot(line, s, o, 0)), -1, garden, stones, false);
  for (let i = 0; i < 26; i++) {
    const a = -0.25 + (i / 25) * (Math.PI + 0.5), r = 46 + 30 * hash(i, 73), w = 4 + 8 * hash(i, 29) ** 2;
    stones.push([FALLS.x + Math.cos(a) * r * 1.35, FALLS.pool - 0.9, FALLS.z - 2 + Math.sin(a) * r * 0.62, w, w * (0.5 + 0.3 * hash(i, 37)), w * 0.9, a * 9, i % 3]);
  }
  azure(garden, stones);
  drawFounders(tall, garden, stones, blocks);
  for (const { dest, place, at } of placed())
    if (dest.sectorId < 0) for (const [kind, lx, lz, h, wide] of place.trees) { const [x, z] = at(lx, lz); sow(garden, kind, x, drawnLand(x, z) - 0.15, z, h, wide); }
  // Last, so that nothing on the plain stands in the way of a place or a tree.
  drawFields(tall, garden, blocks);
  return { flat: flat.done(), tall: tall.done(), rails: rails.done(), blocks };
}

/** The lodge at Azure stands on a rock in the lake. Boulders break its edge and pines soften it. */
function azure(garden: Garden, stones: Stone[]) {
  const X = -511, Z = -2197, lake = 58;
  for (let i = 0; i < 74; i++) {
    const outer = i % 2, a = i * 2.39996, s = hash(i, 91), r = outer ? 31 + 7 * s : 24.5 + 4.5 * s, x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r;
    // The drive to the bridge stays open.
    if (nearestPass(x, z).distance < 17) continue;
    const w = outer ? 6 + 7 * hash(i, 13) : 5 + 5 * hash(i, 13), y = drawnLand(x, z);
    stones.push([x, outer ? lake - 2.6 : Math.min(y - 1, 65), z, w, outer ? 4.5 + 4.5 * s : 4 + 3 * s, w * (0.7 + 0.3 * hash(i, 57)), a * 57, i % 3]);
    if (!outer && s > 0.3) sow(garden, "bush", x + 1.5, y - 0.2, z - 1, 1.6 + 2 * s);
  }
  for (const [dx, dz, h, kind] of [[17, -15, 19, "chir"], [22, 6, 23, "chir"], [9, 21, 17, "chir"], [20, -5, 12, "gold"], [-3, 22, 13, "shade"]] as const) sow(garden, kind, X + dx, drawnLand(X + dx, Z + dz) - 0.3, Z + dz, h);
}
