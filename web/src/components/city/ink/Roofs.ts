import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PositionedBuilding } from "@/lib/types";
import type { InkStreetManifest } from "./Sites";

export interface InkRoofMerge {
  geometry: T.BufferGeometry;
  color: string;
}

const DISTRICT_COLORS = ["#C46A48", "#B85A42", "#D08962", "#8A6A58", "#A97858"] as const;

/**
 * Distant roof merges for aerial P8. Pilot lots keep physical roof heights.
 * Untreated territory stays marked by omitting it from this merge.
 */
export function buildInkDistantRoofMerges(
  buildings: readonly PositionedBuilding[],
  manifest: InkStreetManifest,
): { owned: T.BufferGeometry; distant: T.BufferGeometry; dispose: () => void } {
  const ownedParts: T.BufferGeometry[] = [];
  const distantParts: T.BufferGeometry[] = [];

  for (const site of manifest.sites) {
    const g = new T.BoxGeometry(site.width * 0.92, 0.55, site.depth * 0.78);
    g.translate(site.x, site.roofTopY + 0.2, site.z);
    ownedParts.push(g);
  }
  const clock = new T.BoxGeometry(8.4, 0.7, 8.4);
  clock.translate(manifest.clock.x, manifest.clock.totalHeight - 1.2, manifest.clock.z);
  ownedParts.push(clock);

  for (const b of buildings) {
    if (manifest.ownedIds.has(b.id)) continue;
    if (b.x < -80 || b.x > 520 || b.z > -980 || b.z < -1320) continue;
    const h = Math.min(b.height, 48);
    const g = new T.BoxGeometry(Math.max(8, b.width * 0.7), 0.8, Math.max(8, b.depth * 0.7));
    g.translate(b.x, h + 0.4, b.z);
    distantParts.push(g);
  }

  const owned = ownedParts.length
    ? mergeGeometries(ownedParts, false)!
    : new T.BufferGeometry();
  const distant = distantParts.length
    ? mergeGeometries(distantParts, false)!
    : new T.BufferGeometry();
  ownedParts.forEach((g) => g.dispose());
  distantParts.forEach((g) => g.dispose());
  return {
    owned,
    distant,
    dispose() {
      owned.dispose();
      distant.dispose();
    },
  };
}

export function inkRoofDistrictColor(index: number): string {
  return DISTRICT_COLORS[index % DISTRICT_COLORS.length];
}
