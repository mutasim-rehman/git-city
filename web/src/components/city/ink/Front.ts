import * as T from "three";
import type { PositionedBuilding } from "@/lib/types";
import {
  mapLogicalFloorToBand,
  mapLogicalFloorToPhysicalY,
  type InkBandRange,
  type InkSiteRecord,
  type InkStreetManifest,
} from "./Sites";

export interface InkFrontBasis {
  readonly site: InkSiteRecord;
  /** +1 for north row (+Z front), -1 for south row (-Z front). */
  readonly frontSign: 1 | -1;
  /** Local Y rotation so local +Z points outward into the street (0 for north, PI for south). */
  readonly rotY: number;
  /** Positive distance from building center along outward normal to the facade plane. */
  readonly outwardFrontDist: number;
  /** Usable horizontal facade width for suite windows. */
  readonly span: number;
  /** Physical roof top elevation (bodyHeight + parapetHeight). */
  readonly physicalHeight: number;
  /** Physical depth matching arcade footprint (0.85 * source depth). */
  readonly physicalDepth: number;
  /** Map any logical floor (1..floors) to its physical Y center on the facade. */
  levelToY(logicalLevel: number): number;
  /** Map any logical floor (1..floors) to its physical band descriptor. */
  levelToBand(logicalLevel: number): InkBandRange;
  /** Compute outward-facing inspection camera eye & look target on north or south front. */
  cameraPose(
    level: number | null,
    project: number | null,
    projectCount: number,
  ): { eye: T.Vector3; target: T.Vector3 };
}

/**
 * Resolve the physical front basis for a building when Project Ink slice is active.
 * Returns `null` for all unselected lots or when `manifest` is null/undefined, preserving
 * stock inspection, picking, signboards, pulses, and peer links everywhere outside Gate C.
 */
export function resolveInkFront(
  manifest: InkStreetManifest | null | undefined,
  building: PositionedBuilding | null | undefined,
): InkFrontBasis | null {
  if (!manifest || !building) return null;
  const site = manifest.byId.get(building.id);
  if (!site) return null;

  const frontSign = site.frontSign;
  const rotY = frontSign === 1 ? 0 : Math.PI;
  const physicalDepth = building.depth * 0.85;
  const outwardFrontDist = physicalDepth * 0.5 + 0.14;
  const span = building.width * 0.84;
  const physicalHeight = site.roofTopY;

  const levelToY = (logicalLevel: number) =>
    mapLogicalFloorToPhysicalY(site, logicalLevel);

  const levelToBand = (logicalLevel: number): InkBandRange => {
    const idx = mapLogicalFloorToBand(
      logicalLevel,
      site.logicalFloors,
      site.upperBands,
    );
    return site.bands[idx] ?? site.bands[0];
  };

  const cameraPose = (
    level: number | null,
    project: number | null,
    projectCount: number,
  ) => {
    const zFace = building.z + frontSign * outwardFrontDist;
    const y =
      level === null
        ? Math.min(physicalHeight * 0.56, 13.5)
        : levelToY(level);

    if (project !== null && level !== null) {
      const columns = Math.max(1, Math.min(projectCount, 6));
      // Local +X flips when rotY === PI so world X matches rotated facade child
      const localX = span * (((project % columns) + 0.5) / columns - 0.5);
      const worldX = building.x + frontSign * localX;
      return {
        eye: new T.Vector3(
          worldX + frontSign * 2.0,
          y + 2.4,
          zFace + frontSign * 11.5,
        ),
        target: new T.Vector3(
          worldX + frontSign * 1.4,
          y + 0.25,
          zFace + frontSign * 1.6,
        ),
      };
    }

    const distance =
      level === null
        ? Math.max(17, physicalHeight * 1.15)
        : Math.min(20, Math.max(13, building.width * 0.58));

    return {
      eye: new T.Vector3(
        building.x + frontSign * distance * 0.14,
        Math.max(4.5, y + distance * 0.1),
        zFace + frontSign * distance,
      ),
      target: new T.Vector3(
        building.x + frontSign * building.width * 0.04,
        y,
        zFace,
      ),
    };
  };

  return {
    site,
    frontSign,
    rotY,
    outwardFrontDist,
    span,
    physicalHeight,
    physicalDepth,
    levelToY,
    levelToBand,
    cameraPose,
  };
}

/** Resolve rooftop anchor Y for peer similarity arcs without mutating building records. */
export function resolveInkPeerAnchorY(
  manifest: InkStreetManifest | null | undefined,
  building: PositionedBuilding,
): number {
  const site = manifest?.byId.get(building.id);
  return site ? site.roofTopY + 1.2 : building.height;
}
