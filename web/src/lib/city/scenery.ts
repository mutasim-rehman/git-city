import { onGaragePlot } from "./garages";
import { mohalla, shades } from "./mohalla";
import { parkTrees } from "./park";
import { ownsBlock, placed } from "./places";
import { onPier } from "./relief";
import { ROUNDABOUTS } from "./roadNetwork";
import { shores } from "./sound";
import type { CityLayoutResult } from "./layout";
import type { Species } from "@/ink/nature/trees";

/** A plant on the city floor: x, z, height, kind and how far it spreads. */
export type Trunk = [number, number, number, Species, number?];
export type TreeKind = Exclude<Species, "bush" | "flower" | "grass" | "reed" | "crop">;

const { abs, cos, floor, max, min, PI, sin } = Math;
const rand = (x: number, z: number, k = 0) => {
  const v = sin(x * 12.99 + z * 78.23 + k * 37.7) * 43758.55;
  return v - floor(v);
};
// Every quarter keeps its own mix, so you can tell where you are by the trees.
const MIX: TreeKind[][] = [
  ["shade", "shade", "gold", "flame", "shade"],
  ["shade", "shade", "gold", "shade", "bougain"],
  ["flame", "shade", "flame", "bougain", "shade"],
  ["shade", "gold", "shade", "gold", "flame"],
  ["palm", "shade", "palm", "bougain", "palm"],
  ["palm", "palm", "bougain", "palm", "flame"],
  ["gold", "shade", "flame", "shade", "shade"],
];

/** Street and garden trees, placed clear of every road, pier and garage. */
export function scenery(layout: CityLayoutResult) {
  const trunks: Trunk[] = [];
  const tree = (x: number, z: number, i: number, k: number, kind?: TreeKind) => {
    if (onPier(x, z) || onGaragePlot(x, z, 3)) return;
    const r = rand(x, z, k), mix = MIX[i]!;
    kind ??= mix[floor(r * mix.length)]!;
    trunks.push([x, z, (kind === "palm" ? 15 : kind === "bougain" ? 6 : 11.5) + 6 * rand(z, x, k), kind]);
  };
  const clear = (x: number, z: number) => layout.roads.every((r) =>
    r.id.startsWith("pier") || r.id.startsWith("calder") ||
    abs(x - max(min(r.x1, r.x2), min(x, max(r.x1, r.x2)))) > r.width / 2 + 1.2 ||
    abs(z - max(min(r.z1, r.z2), min(z, max(r.z1, r.z2)))) > r.width / 2 + 1.2);

  layout.sectors.forEach(({ rect, centerX: x, centerZ: z }, i) => {
    const s = shores[i]!, w = rect.maxX - rect.minX, d = rect.maxZ - rect.minZ;
    // Public gardens on the blocks without houses.
    if (i === 4 || i === 1)
      for (let row = -s.m; row < s.m; row++)
        for (let col = -s.n; col < s.n; col++) {
          const u = abs(col + 0.5);
          if (!((i === 4 && row >= 2 && u > 4 - row) || (i === 1 && row === -4 && u > 2))) continue;
          if (ownsBlock(x + col * s.w, x + (col + 1) * s.w, z + row * s.d, z + (row + 1) * s.d)) continue;
          for (let k = 0; k < 30; k++) {
            const dx = sin(k * 45.6) * 51, dz = sin(k * 13.2) * 34;
            if (abs(dx) > 7 && abs(dz) > 6) tree(x + (col + 0.5) * s.w + dx, z + (row + 0.5) * s.d + dz, i, k);
          }
        }
    // Along the two quays.
    for (const side of [-1, 1])
      for (let t = -d / 2 + 22; t < d / 2 - 15; t += 30) {
        const a = x + side * (w / 2 - 6);
        if (abs(t) > 24 && clear(a, z + t)) tree(a, z + t, i, t, i > 3 ? "palm" : undefined);
      }
  });
  // One tree at the corner of most plots, on the pavement.
  layout.buildings.forEach(({ x, z, width: w, depth: d, sectorId: i }, k) => {
    if (k % 3 !== 1 && !mohalla(x + w * 0.52, z + d * 0.49) && clear(x + w * 0.52, z + d * 0.49)) tree(x + w * 0.52, z + d * 0.49, i, k);
  });
  for (const { x, z, islandRadius: R, districtId } of ROUNDABOUTS)
    for (let t = 0; t < 4; t++) tree(x + cos((t + 0.5) * PI * 0.5) * R * 0.9, z + sin((t + 0.5) * PI * 0.5) * R * 0.9, districtId, t, "cypress");
  // The old quarter has fewer trees, but each is old and has a seat about its trunk.
  trunks.push(...shades().map((t): Trunk => [t.x, t.z, t.h, t.kind, t.wide]));
  trunks.push(...parkTrees());
  // The special places choose their own.
  for (const { dest, place, at } of placed())
    if (dest.sectorId >= 0) for (const [kind, lx, lz, h, wide] of place.trees) trunks.push([...at(lx, lz), h, kind, wide]);
  return { trunks };
}
