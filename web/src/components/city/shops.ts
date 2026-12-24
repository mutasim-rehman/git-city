import { shores } from "../../lib/city/sound";

/** Free-standing shop rows in the civic blocks and beside the park. They face the avenue. */
export function shops() {
  const sites: { x: number; z: number; angle: number; venue: number; seed: number }[] = [];
  const shop = (x: number, z: number, angle: number, venue: number, seed: number) => sites.push({ x, z, angle, venue, seed });
  shop(18, -238, -Math.PI / 2, 1, 1);
  shop(18, -269, -Math.PI / 2, 3, 2);
  shop(-18, -294, Math.PI / 2, 2, 3);
  for (const id of [1, 2, 3, 4, 5, 6]) {
    const h = shores[id]!, palette = [0, 4, 20, 8, 12, 16, 24][id]!;
    for (const side of [-1, 1]) for (const row of [-1, 1]) {
      const v = palette + (side > 0 ? 1 : 0) + (row > 0 ? 2 : 0);
      shop(h.x + side * 18, h.z + row * 36, (-side * Math.PI) / 2, v, v + 1);
      if (id === 3 || id === 2) shop(h.x + side * 18, h.z + row * 80, (-side * Math.PI) / 2, palette + ((v + 2) % 4), v + 2);
    }
  }
  return sites;
}
