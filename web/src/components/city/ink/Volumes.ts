import type { Kind } from "@/game/physics/Footprints";
import type { InkClockSpec, InkSiteRecord, InkStreetManifest } from "./Sites";
import { buildGardenVolumes } from "./Garden";
import { buildMarketVolumes } from "./Market";
import { buildQuayVolumes } from "./Quay";
import { buildCutBankVolumes } from "./CutBank";

export interface InkVolumeDescriptor {
  readonly id: string;
  readonly ownerId: string;
  readonly kind: Kind;
  /** Center X, Z in world metres. */
  readonly x: number;
  readonly z: number;
  /** Half-width along local X and half-depth along local Z (matching Footprints.Box). */
  readonly w: number;
  readonly d: number;
  /** Vertical interval [y0, y1] in world metres (Y up). */
  readonly y0: number;
  readonly y1: number;
  readonly yaw: number;
  /** If true, also registers in GroundIndex (cars/F8 collision overlay). */
  readonly registerGround: boolean;
}

export interface InkSpaceOverride {
  readonly manifestDigest: string;
  readonly skipBuildingIds: ReadonlySet<string>;
  readonly volumes: readonly InkVolumeDescriptor[];
}

export interface InkArcadeBayLayout {
  readonly bayCount: number;
  readonly bayWidth: number;
  readonly pierWidth: number;
  readonly openingWidth: number;
  readonly archSpringY: number;
  readonly archRise: number;
  readonly lintelBottomY: number;
  readonly recessDepth: number;
  /** Local X centers of piers (bayCount + 1 piers along [-width/2, +width/2]). */
  readonly pierXs: readonly number[];
  /** Local X centers of each arched bay opening. */
  readonly bayXs: readonly number[];
}

export interface InkJharokhaSpec {
  /** Index of the ground bay this Jharokha aligns above. */
  readonly bayIndex: number;
  /** Local X center along the facade. */
  readonly localX: number;
  /** Which upper band it starts on (0 = first upper band at y=5.0, 1 = second upper band at y=8.5). */
  readonly startBand: number;
  /** Number of upper bands spanned (1 = standard balcony bay, 2 = tall double-height corner/feature oriel). */
  readonly spanBands: 1 | 2;
  /** Total width along facade in metres. */
  readonly width: number;
  /** Total height in metres. */
  readonly height: number;
  /** Forward projection in metres beyond frontZ. */
  readonly projection: number;
  /** World Y interval [y0, y1] (always >= 5.2 m so walkers pass cleanly underneath!). */
  readonly y0: number;
  readonly y1: number;
  /** Visual style variant for facade diversity. */
  readonly style: "wide-triple" | "tall-oriel" | "paired-bay";
}

/**
 * Shared bay-enumeration algorithm (05-ASSET-GRAMMAR.md) used identically by BOTH
 * INK-08 physical collision descriptors and INK-10 visual arcade mesh construction.
 *
 * - Varies target shop pitch deterministically across lots within [3.6, 4.8] m so
 *   adjacent buildings have distinct bay rhythms rather than identical stamp spacing.
 * - Uses 0.48–0.70 m side piers, arch spring at 2.65 m, rise 1.3–1.65 m
 * - Guarantees true hollow walk-in opening (width >= 2.2 m, clear crown >= 3.95 m)
 */
export function computeArcadeBayLayout(site: InkSiteRecord): InkArcadeBayLayout {
  const usableW = Math.max(8, site.width);
  const targetPitches = [3.7, 4.55, 3.85, 4.75, 3.65];
  const pitchIdx = (site.rowIndex + (site.row === "south" ? 2 : 0)) % targetPitches.length;
  const targetPitch = targetPitches[pitchIdx];
  let bestCount = Math.max(2, Math.round(usableW / targetPitch));
  // Keep each bay pitch inside sensible commercial arcade proportions [3.6, 5.2] m
  while (usableW / bestCount > 5.2 && bestCount < 14) bestCount++;
  while (usableW / bestCount < 3.6 && bestCount > 2) bestCount--;

  const bayWidth = usableW / bestCount;
  const pierWidth = Math.min(0.7, Math.max(0.48, bayWidth * 0.145));
  const openingWidth = Math.max(2.2, bayWidth - pierWidth);
  const archSpringY = 2.65 + ((site.rowIndex + (site.row === "south" ? 1 : 0)) % 2) * 0.18;
  const archRise = Math.min(1.65, Math.max(1.3, openingWidth * 0.42));
  const lintelBottomY = archSpringY + archRise; // ~3.95–4.48 m clear height under arch crown
  const recessDepth = 0.85;

  const pierXs: number[] = [];
  const bayXs: number[] = [];
  const leftEdge = -usableW * 0.5;
  for (let i = 0; i <= bestCount; i++) {
    const px =
      i === 0
        ? leftEdge + pierWidth * 0.5
        : i === bestCount
          ? leftEdge + usableW - pierWidth * 0.5
          : leftEdge + i * bayWidth;
    pierXs.push(px);
  }
  for (let i = 0; i < bestCount; i++) {
    bayXs.push(leftEdge + (i + 0.5) * bayWidth);
  }

  return {
    bayCount: bestCount,
    bayWidth,
    pierWidth,
    openingWidth,
    archSpringY,
    archRise,
    lintelBottomY,
    recessDepth,
    pierXs,
    bayXs,
  };
}

/**
 * Shared Jharokha placement plan used identically by BOTH Volumes.ts (raised physical collision)
 * and Arcade.ts (projecting teal timber bay windows) for 1:1 visual-collision parity.
 * Creates staggered single- and double-band projecting teal bays along both street frontages
 * matching P1 of the approved Kite Press visual reference.
 */
export function computeSiteJharokhaSpecs(
  site: InkSiteRecord,
  layout: InkArcadeBayLayout,
): readonly InkJharokhaSpec[] {
  const specs: InkJharokhaSpec[] = [];
  const bc = layout.bayCount;
  if (bc < 2) return specs;

  const isNorth = site.row === "north";
  const addSpec = (
    bayIndex: number,
    startBand: number,
    spanBands: 1 | 2,
    style: InkJharokhaSpec["style"],
  ) => {
    const idx = Math.max(0, Math.min(bc - 1, bayIndex));
    if (startBand + spanBands > site.upperBands) return;
    if (specs.some((s) => Math.abs(s.bayIndex - idx) <= 0 && s.startBand === startBand)) return;
    const width =
      style === "wide-triple"
        ? Math.min(3.85, Math.max(2.6, layout.bayWidth * 0.92))
        : style === "tall-oriel"
          ? Math.min(3.25, Math.max(2.35, layout.bayWidth * 0.8))
          : Math.min(2.6, Math.max(2.0, layout.bayWidth * 0.68));
    const projection = style === "tall-oriel" ? 1.22 : style === "wide-triple" ? 1.12 : 0.98;
    const y0 = 5.2 + startBand * 3.5;
    const height = spanBands === 2 ? 5.65 : 2.85;
    const y1 = Math.min(site.bodyHeight - 0.15, y0 + height);
    specs.push({
      bayIndex: idx,
      localX: layout.bayXs[idx],
      startBand,
      spanBands,
      width,
      height: y1 - y0,
      projection,
      y0,
      y1,
      style,
    });
  };

  // Place varied projecting teal Jharokhas across all lots so P1 reads with rich staggered rhythm
  if (site.hasJharokha) {
    // Primary hero Jharokha (double-height tall oriel on 3+ band lots, wide triple on 2-band lots)
    const primaryIdx = isNorth
      ? Math.min(bc - 1, Math.max(1, Math.floor(bc * 0.28)))
      : Math.min(bc - 1, Math.max(0, Math.floor(bc * 0.66)));
    if (site.upperBands >= 3) {
      addSpec(primaryIdx, 0, 2, "tall-oriel");
    } else {
      addSpec(primaryIdx, 0, 1, "wide-triple");
    }

    // Secondary staggered Jharokha on wider lots at an alternate band/position
    if (bc >= 5) {
      const secondaryIdx = isNorth
        ? Math.min(bc - 1, Math.floor(bc * 0.74))
        : Math.max(0, Math.floor(bc * 0.22));
      const secondBand = site.upperBands >= 3 ? 1 : 0;
      addSpec(secondaryIdx, secondBand, 1, "wide-triple");
    }
    if (bc >= 8 && site.upperBands >= 3) {
      const tertiaryIdx = Math.floor(bc * 0.5);
      addSpec(tertiaryIdx, site.upperBands >= 4 ? 2 : 1, 1, "paired-bay");
    }
  } else if (bc >= 4) {
    // Even non-primary lots get a modest upper projecting bay so no 35 m frontage looks flat
    const midIdx = isNorth ? Math.floor(bc * 0.56) : Math.floor(bc * 0.38);
    addSpec(midIdx, site.upperBands >= 3 ? 1 : 0, 1, "paired-bay");
  }

  return specs;
}

/**
 * Emit exact physical collision volumes for one replaced Gate C merchant arcade lot.
 * Every descriptor aligns 1:1 with INK-10 Arcade.ts geometry:
 * - Ground piers: y=[0, lintelBottomY] (leaves true hollow arch openings walkable!)
 * - Recessed shop back/counter wall: set back by `recessDepth` behind frontZ
 * - Upper body mass: y=[lintelBottomY, roofTopY] (raised above ground openings, capped at new roof!)
 * - Inset stair head (if present): y=[roofTopY, maxPhysicalY], inset away from street
 * - Projecting Jharokha bay (if present): raised y=[5.2, 8.4], clears ground walkers cleanly
 */
export function buildSiteVolumes(site: InkSiteRecord): InkVolumeDescriptor[] {
  const vols: InkVolumeDescriptor[] = [];
  const ownerId = `ink-site:${site.id}`;
  const layout = computeArcadeBayLayout(site);
  const s = site.frontSign; // +1 for north row (+Z front), -1 for south row (-Z front)
  const frontPierD = 0.46; // half-depth of ground arcade piers (total 0.92 m deep)

  // 1. Ground-floor arcade piers (walkable arch openings between piers!)
  layout.pierXs.forEach((px, i) => {
    const isEnd = i === 0 || i === layout.pierXs.length - 1;
    const pw = isEnd ? layout.pierWidth * 1.05 : layout.pierWidth;
    vols.push({
      id: `${ownerId}:pier:${i}`,
      ownerId,
      kind: "building",
      x: site.x + px,
      z: site.frontZ - s * frontPierD,
      w: pw * 0.5,
      d: frontPierD,
      y0: 0,
      y1: layout.lintelBottomY + 0.25,
      yaw: 0,
      registerGround: true,
    });
  });

  // 2. Main ground-floor core behind the recessed arcade walk-in depth (solid shop interior/back)
  const totalDepth = Math.abs(site.frontZ - site.backZ);
  const recessedFrontZ = site.frontZ - s * (layout.recessDepth + frontPierD * 0.5);
  const coreDepth = Math.max(2.0, totalDepth - (layout.recessDepth + frontPierD * 0.5));
  const coreCenterZ = (recessedFrontZ + site.backZ) * 0.5;
  vols.push({
    id: `${ownerId}:ground-core`,
    ownerId,
    kind: "building",
    x: site.x,
    z: coreCenterZ,
    w: site.width * 0.5,
    d: coreDepth * 0.5,
    y0: 0,
    y1: layout.lintelBottomY + 0.25,
    yaw: 0,
    registerGround: true,
  });

  // 3. Upper building mass above arcade lintel (raised so ground arch openings stay hollow!)
  vols.push({
    id: `${ownerId}:upper-body`,
    ownerId,
    kind: "building",
    x: site.x,
    z: site.z,
    w: site.width * 0.5,
    d: totalDepth * 0.5,
    y0: layout.lintelBottomY,
    y1: site.roofTopY,
    yaw: 0,
    registerGround: false, // raised above ground vehicle/walker height
  });

  // 4. Inset stair head above parapet (if present, <= 2.7 m extra, inset from street)
  if (site.stairHeadExtra > 0) {
    const stairW = Math.min(4.6, site.width * 0.26);
    const stairD = Math.min(4.2, totalDepth * 0.26);
    const stairX = site.x + (site.rowIndex % 2 === 0 ? -1 : 1) * site.width * 0.2;
    const stairZ = site.z - s * (totalDepth * 0.2); // inset away from street edge
    vols.push({
      id: `${ownerId}:stair-head`,
      ownerId,
      kind: "building",
      x: stairX,
      z: stairZ,
      w: stairW * 0.5,
      d: stairD * 0.5,
      y0: site.roofTopY,
      y1: site.maxPhysicalY,
      yaw: 0,
      registerGround: false,
    });
  }

  // 5. Raised projecting teal Jharokha bays (1:1 synchronized with Arcade.ts via computeSiteJharokhaSpecs!)
  const jharokhas = computeSiteJharokhaSpecs(site, layout);
  jharokhas.forEach((jh, idx) => {
    const worldX = site.x + jh.localX * s;
    vols.push({
      id: `${ownerId}:jharokha:${idx}`,
      ownerId,
      kind: "building",
      x: worldX,
      z: site.frontZ + s * (jh.projection * 0.5),
      w: jh.width * 0.5,
      d: jh.projection * 0.5,
      y0: jh.y0,
      y1: jh.y1,
      yaw: 0,
      registerGround: false,
    });
  });

  return vols;
}

/**
 * Emit physical collision volumes for the Quay Clock Tower (07-VERTICAL-SLICE.md):
 * center (407, -1179), base 12×12 m, 5 m plinth + 19 m shaft + 6 m clock band + 6 m lantern + 3 m canopy = 39 m.
 */
export function buildClockVolumes(clock: InkClockSpec): InkVolumeDescriptor[] {
  const ownerId = clock.id;
  const plinthTop = clock.plinthHeight; // 5 m
  const clockBandTop = plinthTop + clock.shaftHeight + clock.clockBandHeight; // 30 m
  const totalTop = clock.totalHeight; // 39 m

  return [
    {
      id: `${ownerId}:plinth`,
      ownerId,
      kind: "building",
      x: clock.x,
      z: clock.z,
      w: clock.baseWidth * 0.5,
      d: clock.baseDepth * 0.5,
      y0: 0,
      y1: plinthTop,
      yaw: 0,
      registerGround: true,
    },
    {
      id: `${ownerId}:shaft-clock`,
      ownerId,
      kind: "building",
      x: clock.x,
      z: clock.z,
      w: clock.baseWidth * 0.4,
      d: clock.baseDepth * 0.4,
      y0: plinthTop,
      y1: clockBandTop,
      yaw: 0,
      registerGround: false,
    },
    {
      id: `${ownerId}:lantern-canopy`,
      ownerId,
      kind: "building",
      x: clock.x,
      z: clock.z,
      w: clock.baseWidth * 0.31,
      d: clock.baseDepth * 0.31,
      y0: clockBandTop,
      y1: totalTop,
      yaw: 0,
      registerGround: false,
    },
  ];
}

/**
 * Build the complete InkSpaceOverride passed into `airspace(buildings, override)`.
 * Skips original GroundIndex + height-bin solids ONLY for replaced site IDs and
 * installs exact interval volumes for the replaced arcades and Quay Clock Tower.
 */
export function buildInkSpaceOverride(manifest: InkStreetManifest): InkSpaceOverride {
  const volumes: InkVolumeDescriptor[] = [];
  for (const site of manifest.sites) {
    volumes.push(...buildSiteVolumes(site));
  }
  volumes.push(...buildClockVolumes(manifest.clock));
  if (manifest.scope === "gate-d") {
    volumes.push(
      ...buildGardenVolumes(manifest.garden),
      ...buildMarketVolumes(),
      ...buildQuayVolumes(manifest.quay),
      ...buildCutBankVolumes(),
    );
  }

  return Object.freeze({
    manifestDigest: manifest.digest,
    skipBuildingIds: manifest.ownedIds,
    volumes: Object.freeze(volumes),
  });
}
