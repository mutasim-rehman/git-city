import type { CityLayoutResult } from "@/lib/city/layout";
import type { CityId, PositionedBuilding } from "@/lib/types";
import type { Pad } from "@/game/airspace";

export type InkSiteRow = "north" | "south";

export interface InkBandRange {
  readonly band: number;
  readonly minFloor: number;
  readonly maxFloor: number;
  readonly centerY: number;
  readonly bottomY: number;
  readonly topY: number;
}

export interface InkSiteRecord {
  /** Exact index in layout.buildings (preserved immutable, never reordered). */
  readonly slotIndex: number;
  /** Exact source building ID from current revision. */
  readonly id: string;
  readonly city: CityId;
  readonly sectorId: number;
  readonly row: InkSiteRow;
  /** Row-ordered index west-to-east within north or south frontage. */
  readonly rowIndex: number;
  /** 144 m streaming detail cell key matching blocks.ts `cell(x,z)`. */
  readonly cellKey: string;
  /** Original immutable source coordinates and footprint dimensions. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly originalHeight: number;
  readonly logicalFloors: number;
  readonly workspaceCount: number;
  readonly seed: number;
  /** Outward street-facing normal sign along Z: +1 (+Z) for north row, -1 (-Z) for south row. */
  readonly frontSign: 1 | -1;
  /** Facade plane Z matching Fabric/blocks 0.85 depth factor (frontSign * depth * 0.425). */
  readonly frontZ: number;
  /** Rear wall Z matching 0.85 depth factor. */
  readonly backZ: number;
  /** Physical footprint bounds within original lot extents. */
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  /** Physical upper band count from 07-VERTICAL-SLICE.md ([3,2,4,3,2] north; [2,3,3,4,2,3] south). */
  readonly upperBands: number;
  /** Physical main body height: 5 + 3.5 * upperBands. */
  readonly bodyHeight: number;
  /** Parapet height capped <= 1.1 m per 07-VERTICAL-SLICE.md. */
  readonly parapetHeight: number;
  /** Inset stair head height above parapet (<= 2.7 m, inset from street). */
  readonly stairHeadExtra: number;
  /** Primary roof top elevation (bodyHeight + parapetHeight). */
  readonly roofTopY: number;
  /** Highest physical roof point including inset stair head. */
  readonly maxPhysicalY: number;
  /** Physical band breakdown & logical-floor mapping ranges. */
  readonly bands: readonly InkBandRange[];
  /** Trade theme index for Gate C commercial frontage variety (tea, books, hardware, fabric, bakery, repair). */
  readonly tradeIndex: number;
  /** True when this lot hosts a projecting teal Jharokha bay window (>= 2 per side). */
  readonly hasJharokha: boolean;
  /** True when this lot hosts a shaded ground-floor courtyard portal (>= 1 per side). */
  readonly hasShadedPortal: boolean;
  /** Deterministic reference to the immutable source building. */
  readonly source: PositionedBuilding;
}

export interface InkClockSpec {
  readonly id: "ink-quay-clock";
  readonly x: number;
  readonly z: number;
  readonly baseWidth: number;
  readonly baseDepth: number;
  readonly plinthHeight: number;
  readonly shaftHeight: number;
  readonly clockBandHeight: number;
  readonly lanternHeight: number;
  readonly canopyHeight: number;
  readonly totalHeight: number;
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  /** Clear exclusion radius around clock center for conflicting scenery trees. */
  readonly treeClearanceHalfExtent: number;
}

export interface InkCinemaReserve {
  readonly id: "dest-kohsar-cinema";
  readonly x: number;
  readonly z: number;
  readonly plazaBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly approachMinX: number;
  readonly approachMaxX: number;
}

export interface InkGardenSpec {
  readonly id: "ink-pocket-garden";
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly pathCenterX: number;
  readonly pathHalfWidth: number;
  readonly forecourtBranchZ: number;
  readonly forecourtBranchHalfWidth: number;
}

export interface InkQuaySpec {
  readonly id: "ink-working-quay";
  readonly deckY: number;
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly entryZ: number;
  readonly entryHalfWidth: number;
  readonly railX: number;
}

export interface InkStreetManifest {
  readonly scope: "gate-c" | "gate-d";
  readonly revision: "ink-manifest-v1";
  readonly city: CityId;
  readonly streetAxisZ: number;
  readonly curbHalfWidth: number;
  readonly walkStripInnerOffset: number;
  readonly walkStripOuterOffset: number;
  readonly sites: readonly InkSiteRecord[];
  readonly byId: ReadonlyMap<string, InkSiteRecord>;
  readonly bySlotIndex: ReadonlyMap<number, InkSiteRecord>;
  readonly ownedIds: ReadonlySet<string>;
  readonly affectedCells: readonly string[];
  readonly clock: InkClockSpec;
  readonly cinemaReserve: InkCinemaReserve;
  readonly garden: InkGardenSpec;
  readonly quay: InkQuaySpec;
  /** Deterministic FNV-1a hex digest of site IDs, slots, bands, coordinates, and workspaces. */
  readonly digest: string;
}

export interface InkJunctionApronSpec {
  readonly x: number;
  readonly halfWidthX: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface InkStreetCutoutSpec {
  readonly axisZ: number;
  readonly halfZ: number;
  readonly minX: number;
  readonly maxX: number;
  readonly junctions: readonly InkJunctionApronSpec[];
}

export const INK_STREET_AXIS_Z = -1155;
export const INK_CURB_HALF_WIDTH = 7.5;
export const INK_WALK_INNER = 9.0;
export const INK_WALK_OUTER = 11.6;

/**
 * Exact shared Gate C roadway & three-junction apron ownership cutout used identically by
 * BOTH scenery.ts/Archipelago.tsx (stock road + paint clipping on both axes) and Street.tsx
 * (Ink asphalt blocks, aprons, curbs & sidewalks).
 * Matches actual perpendicular road widths in Meridian: 1v0 avenue = 20 m (half 10 m),
 * 1v1 residential = 15 m (half 7.5 m), 1v2 residential = 15 m (half 7.5 m).
 */
export const INK_GATE_C_STREET_CUTOUT: InkStreetCutoutSpec = Object.freeze({
  axisZ: INK_STREET_AXIS_Z,
  halfZ: INK_CURB_HALF_WIDTH,
  minX: -10,
  maxX: 295.5,
  junctions: Object.freeze([
    Object.freeze({
      x: 0,
      halfWidthX: 10,
      minX: -10,
      maxX: 10,
      minZ: INK_STREET_AXIS_Z - INK_CURB_HALF_WIDTH,
      maxZ: INK_STREET_AXIS_Z + INK_CURB_HALF_WIDTH,
    }),
    Object.freeze({
      x: 144,
      halfWidthX: 7.5,
      minX: 136.5,
      maxX: 151.5,
      minZ: INK_STREET_AXIS_Z - INK_CURB_HALF_WIDTH,
      maxZ: INK_STREET_AXIS_Z + INK_CURB_HALF_WIDTH,
    }),
    Object.freeze({
      x: 288,
      halfWidthX: 7.5,
      minX: 280.5,
      maxX: 295.5,
      minZ: INK_STREET_AXIS_Z - INK_CURB_HALF_WIDTH,
      maxZ: INK_STREET_AXIS_Z + INK_CURB_HALF_WIDTH,
    }),
  ]),
});

/**
 * Exact Gate D roadway & four-junction apron ownership cutout across x=0, 144, 288, and 432
 * (1v3 waterfront arterial, 15 m wide -> [424.5, 439.5]).
 */
export const INK_GATE_D_STREET_CUTOUT: InkStreetCutoutSpec = Object.freeze({
  axisZ: INK_STREET_AXIS_Z,
  halfZ: INK_CURB_HALF_WIDTH,
  minX: -10,
  maxX: 439.5,
  junctions: Object.freeze([
    ...INK_GATE_C_STREET_CUTOUT.junctions,
    Object.freeze({
      x: 432,
      halfWidthX: 7.5,
      minX: 424.5,
      maxX: 439.5,
      minZ: INK_STREET_AXIS_Z - INK_CURB_HALF_WIDTH,
      maxZ: INK_STREET_AXIS_Z + INK_CURB_HALF_WIDTH,
    }),
  ]),
});

export const INK_GARDEN_SPEC: InkGardenSpec = Object.freeze({
  id: "ink-pocket-garden",
  bounds: Object.freeze({
    minX: 300,
    maxX: 319,
    minZ: -1235,
    maxZ: -1168,
  }),
  pathCenterX: 310,
  pathHalfWidth: 1.65,
  forecourtBranchZ: -1174,
  forecourtBranchHalfWidth: 1.65,
});

export const INK_QUAY_SPEC: InkQuaySpec = Object.freeze({
  id: "ink-working-quay",
  deckY: 0.06,
  bounds: Object.freeze({
    minX: 440,
    maxX: 484,
    minZ: -1150,
    maxZ: -1060,
  }),
  entryZ: -1110,
  entryHalfWidth: 6.0,
  railX: 483.35,
});

/** Upper band counts specified in 07-VERTICAL-SLICE.md (west-to-east). */
const NORTH_UPPER_BANDS = [3, 2, 4, 3, 2] as const;
const SOUTH_UPPER_BANDS = [2, 3, 3, 4, 2, 3] as const;

export const INK_CLOCK_SPEC: InkClockSpec = Object.freeze({
  id: "ink-quay-clock",
  x: 407,
  z: -1179,
  baseWidth: 12,
  baseDepth: 12,
  plinthHeight: 5,
  shaftHeight: 19,
  clockBandHeight: 6,
  lanternHeight: 6,
  canopyHeight: 3,
  totalHeight: 39,
  bounds: Object.freeze({
    minX: 401,
    maxX: 413,
    minZ: -1185,
    maxZ: -1173,
  }),
  treeClearanceHalfExtent: 8.5,
});

export const INK_CINEMA_RESERVE: InkCinemaReserve = Object.freeze({
  id: "dest-kohsar-cinema",
  x: 360,
  z: -1208,
  plazaBounds: Object.freeze({
    minX: 323,
    maxX: 397,
    minZ: -1236,
    maxZ: -1180,
  }),
  approachMinX: 354,
  approachMaxX: 366,
});

/** Deterministic cell key matching web/src/components/city/blocks.ts `cell(x,z)`. */
export function inkCellKey(x: number, z: number): string {
  return `${Math.floor(x / 144)},${Math.floor(z / 144)}`;
}

/**
 * 07-VERTICAL-SLICE.md logical-level to physical-band mapping:
 *   band = min(B - 1, floor((L - 1) * B / max(1, floors)))
 */
export function mapLogicalFloorToBand(
  logicalLevel: number,
  logicalFloors: number,
  upperBands: number,
): number {
  const safeFloors = Math.max(1, logicalFloors);
  const clampedL = Math.max(1, Math.min(safeFloors, Math.round(logicalLevel)));
  return Math.min(
    upperBands - 1,
    Math.floor(((clampedL - 1) * upperBands) / safeFloors),
  );
}

/**
 * Map a logical floor to its physical world Y center on a replaced site facade.
 * Ground arcade occupies [0, 5], upper bands occupy [5 + b * 3.5, 5 + (b + 1) * 3.5].
 */
export function mapLogicalFloorToPhysicalY(
  site: InkSiteRecord,
  logicalLevel: number,
): number {
  const bandIdx = mapLogicalFloorToBand(
    logicalLevel,
    site.logicalFloors,
    site.upperBands,
  );
  return site.bands[bandIdx]?.centerY ?? 5 + bandIdx * 3.5 + 1.75;
}

/** Compute deterministic band floor ranges covering every logical floor 1..floors. */
function buildBandRanges(
  logicalFloors: number,
  upperBands: number,
): readonly InkBandRange[] {
  const safeFloors = Math.max(1, logicalFloors);
  const mins = new Array<number>(upperBands).fill(Infinity);
  const maxs = new Array<number>(upperBands).fill(-Infinity);
  for (let L = 1; L <= safeFloors; L++) {
    const b = mapLogicalFloorToBand(L, safeFloors, upperBands);
    if (L < mins[b]) mins[b] = L;
    if (L > maxs[b]) maxs[b] = L;
  }
  const out: InkBandRange[] = [];
  for (let b = 0; b < upperBands; b++) {
    const bottomY = 5 + b * 3.5;
    const topY = bottomY + 3.5;
    out.push(
      Object.freeze({
        band: b,
        minFloor: Number.isFinite(mins[b]) ? mins[b] : 1,
        maxFloor: Number.isFinite(maxs[b]) ? maxs[b] : safeFloors,
        bottomY,
        topY,
        centerY: bottomY + 1.75,
      }),
    );
  }
  return Object.freeze(out);
}

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Returns true if a scenery trunk at (x, z) intersects the Quay Clock Tower base
 * or its 2.5 m structural clearance apron (used in INK-11 to remove ONLY conflicting clusters).
 */
export function isTrunkBlockedByClock(
  x: number,
  z: number,
  clock: InkClockSpec = INK_CLOCK_SPEC,
): boolean {
  return (
    Math.abs(x - clock.x) <= clock.treeClearanceHalfExtent &&
    Math.abs(z - clock.z) <= clock.treeClearanceHalfExtent
  );
}

/**
 * Returns true if a scenery trunk at (x, z) falls inside a replaced Gate C lot's
 * sidewalk/arcade frontage envelope so old stock building-corner trees don't clip arcades.
 */
export function isTrunkBlockedByInkSite(
  x: number,
  z: number,
  manifest: InkStreetManifest,
): boolean {
  if (isTrunkBlockedByClock(x, z, manifest.clock)) return true;
  if (manifest.scope === "gate-d") {
    const g = manifest.garden.bounds;
    if (x >= g.minX - 1.5 && x <= g.maxX + 1.5 && z >= g.minZ - 1.5 && z <= g.maxZ + 2.5) {
      return true;
    }
    const q = manifest.quay.bounds;
    if (x >= q.minX - 2.0 && x <= q.maxX + 2.0 && z >= q.minZ - 2.0 && z <= q.maxZ + 2.0) {
      return true;
    }
  }
  for (const s of manifest.sites) {
    if (
      x >= s.bounds.minX - 2.2 &&
      x <= s.bounds.maxX + 2.2 &&
      z >= s.bounds.minZ - 2.2 &&
      z <= s.bounds.maxZ + 2.2
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Compile the frozen Project Ink street manifest directly from an immutable CityLayoutResult.
 *
 * Predicate (07-VERTICAL-SLICE.md):
 *   sectorId === 1 && x > 0 && x < maxX && Math.abs(z + 1155) < 35
 *   where maxX = 288 for Gate C (9 lots) and 432 for Gate D (11 lots).
 *
 * Throws loudly if the surveyed count deviates from the specification (9 or 11).
 */
export function compileInkStreetManifest(
  buildings: readonly PositionedBuilding[],
  scope: "gate-c" | "gate-d" = "gate-c",
): InkStreetManifest {
  const maxX = scope === "gate-c" ? 288 : 432;
  const expectedCount = scope === "gate-c" ? 9 : 11;

  const northMatches: Array<{ slotIndex: number; b: PositionedBuilding }> = [];
  const southMatches: Array<{ slotIndex: number; b: PositionedBuilding }> = [];

  for (let slotIndex = 0; slotIndex < buildings.length; slotIndex++) {
    const b = buildings[slotIndex];
    if (
      b.sectorId === 1 &&
      b.x > 0 &&
      b.x < maxX &&
      Math.abs(b.z + 1155) < 35
    ) {
      if (b.z + 1155 < 0) {
        northMatches.push({ slotIndex, b });
      } else {
        southMatches.push({ slotIndex, b });
      }
    }
  }

  northMatches.sort((a, b) => a.b.x - b.b.x);
  southMatches.sort((a, b) => a.b.x - b.b.x);

  const totalFound = northMatches.length + southMatches.length;
  if (totalFound !== expectedCount) {
    throw new Error(
      `[INK-07] Expected exactly ${expectedCount} lots for ${scope} (x < ${maxX}), found ${totalFound} (north=${northMatches.length}, south=${southMatches.length})`,
    );
  }

  const sites: InkSiteRecord[] = [];
  const addRow = (
    row: InkSiteRow,
    list: Array<{ slotIndex: number; b: PositionedBuilding }>,
    bandTable: readonly number[],
  ) => {
    const frontSign: 1 | -1 = row === "north" ? 1 : -1;
    list.forEach(({ slotIndex, b }, rowIndex) => {
      const upperBands = bandTable[rowIndex] ?? 2;
      const bodyHeight = 5 + 3.5 * upperBands;
      const parapetHeight = 1.05; // <= 1.1 m per 07-VERTICAL-SLICE.md
      const seed = hashSeed(`${b.id}:${slotIndex}`);
      const stairHeadExtra = (rowIndex + (row === "north" ? 0 : 1)) % 2 === 0 ? 2.4 : 0; // <= 2.7 m inset
      const halfD = b.depth * 0.425;
      const halfW = b.width * 0.5;
      const frontZ = b.z + frontSign * halfD;
      const backZ = b.z - frontSign * halfD;
      const roofTopY = bodyHeight + parapetHeight;
      const maxPhysicalY = roofTopY + stairHeadExtra;

      // Guarantee >= 2 Jharokha bays per side and >= 1 shaded portal per side (07-VERTICAL-SLICE.md)
      const hasJharokha =
        row === "north"
          ? rowIndex === 0 || rowIndex === 2 || rowIndex === 4
          : rowIndex === 0 || rowIndex === 2 || rowIndex === 3 || rowIndex === 5;
      const hasShadedPortal =
        row === "north" ? rowIndex === 1 || rowIndex === 3 : rowIndex === 1 || rowIndex === 4;

      const tradeIndex = (rowIndex + (row === "north" ? 0 : 3)) % 6;
      const occupiedMaxFloor = b.workspaces?.length
        ? Math.max(...b.workspaces.map((w) => w.end))
        : b.floors;
      const effectiveLogicalFloors = Math.max(1, occupiedMaxFloor);

      sites.push(
        Object.freeze({
          slotIndex,
          id: b.id,
          city: b.city,
          sectorId: b.sectorId,
          row,
          rowIndex,
          cellKey: inkCellKey(b.x, b.z),
          x: b.x,
          z: b.z,
          width: b.width,
          depth: b.depth,
          originalHeight: b.height,
          logicalFloors: effectiveLogicalFloors,
          workspaceCount: b.workspaces?.length ?? 0,
          seed,
          frontSign,
          frontZ,
          backZ,
          bounds: Object.freeze({
            minX: b.x - halfW,
            maxX: b.x + halfW,
            minZ: Math.min(frontZ, backZ),
            maxZ: Math.max(frontZ, backZ),
          }),
          upperBands,
          bodyHeight,
          parapetHeight,
          stairHeadExtra,
          roofTopY,
          maxPhysicalY,
          bands: buildBandRanges(effectiveLogicalFloors, upperBands),
          tradeIndex,
          hasJharokha,
          hasShadedPortal,
          source: b,
        }),
      );
    });
  };

  addRow("north", northMatches, NORTH_UPPER_BANDS);
  addRow("south", southMatches, SOUTH_UPPER_BANDS);

  // Validate unique IDs
  const byId = new Map<string, InkSiteRecord>();
  const bySlotIndex = new Map<number, InkSiteRecord>();
  const ownedIds = new Set<string>();
  const cellSet = new Set<string>();

  for (const s of sites) {
    if (byId.has(s.id)) {
      throw new Error(`[INK-07] Duplicate site ID in manifest: ${s.id}`);
    }
    byId.set(s.id, s);
    bySlotIndex.set(s.slotIndex, s);
    ownedIds.add(s.id);
    cellSet.add(s.cellKey);
  }

  const city: CityId = sites[0]?.city ?? "islamabad";
  const affectedCells = Object.freeze([...cellSet].sort());
  const digestPayload = sites
    .map(
      (s) =>
        `${s.slotIndex}|${s.id}|${s.row}${s.rowIndex}|${s.x.toFixed(2)},${s.z.toFixed(2)}|b=${s.upperBands}|f=${s.logicalFloors}|w=${s.workspaceCount}`,
    )
    .join(";");
  const digest = fnv1aHex(`${scope}:${city}:${digestPayload}`);

  return Object.freeze({
    scope,
    revision: "ink-manifest-v1",
    city,
    streetAxisZ: INK_STREET_AXIS_Z,
    curbHalfWidth: INK_CURB_HALF_WIDTH,
    walkStripInnerOffset: INK_WALK_INNER,
    walkStripOuterOffset: INK_WALK_OUTER,
    sites: Object.freeze(sites),
    byId,
    bySlotIndex,
    ownedIds,
    affectedCells,
    clock: INK_CLOCK_SPEC,
    cinemaReserve: INK_CINEMA_RESERVE,
    garden: INK_GARDEN_SPEC,
    quay: INK_QUAY_SPEC,
    digest,
  });
}

/**
 * Verify that no helipad intrudes into any replaced site footprint or the Quay Clock Tower,
 * and that no replaced site or clock overlaps the Kohsar Cinema plaza reserve.
 */
export function validateManifestClearances(
  manifest: InkStreetManifest,
  pads: readonly Pad[],
): { ok: boolean; violations: string[] } {
  const violations: string[] = [];
  const c = manifest.clock.bounds;
  const pz = manifest.cinemaReserve.plazaBounds;

  // Clock vs cinema plaza (07 requires 4 m separation: 401 - 397 = 4 m)
  const clockCinemaGapX = c.minX - pz.maxX;
  if (clockCinemaGapX < 3.9) {
    violations.push(`Clock too close to cinema plaza (gap=${clockCinemaGapX.toFixed(2)}m < 4m)`);
  }

  // Sites vs cinema plaza
  for (const s of manifest.sites) {
    const overlapX = s.bounds.maxX > pz.minX && s.bounds.minX < pz.maxX;
    const overlapZ = s.bounds.maxZ > pz.minZ && s.bounds.minZ < pz.maxZ;
    if (overlapX && overlapZ) {
      violations.push(`Site ${s.id} (slot ${s.slotIndex}) overlaps cinema plaza`);
    }
    // Site fronts must stay behind curb (±7.5 m) and walking strip (9–11.6 m)
    const distToAxis = Math.abs(s.frontZ - manifest.streetAxisZ);
    if (distToAxis < manifest.walkStripOuterOffset) {
      violations.push(
        `Site ${s.id} frontZ=${s.frontZ.toFixed(2)} encroaches walk strip (dist=${distToAxis.toFixed(2)}m < ${manifest.walkStripOuterOffset}m)`,
      );
    }
  }

  // Helipads vs sites and clock
  for (const pad of pads) {
    const r = 12;
    for (const s of manifest.sites) {
      if (
        pad.x + r > s.bounds.minX &&
        pad.x - r < s.bounds.maxX &&
        pad.z + r > s.bounds.minZ &&
        pad.z - r < s.bounds.maxZ
      ) {
        violations.push(`Helipad ${pad.name} at (${pad.x},${pad.z}) intrudes on site ${s.id}`);
      }
    }
    if (
      pad.x + r > c.minX &&
      pad.x - r < c.maxX &&
      pad.z + r > c.minZ &&
      pad.z - r < c.maxZ
    ) {
      violations.push(`Helipad ${pad.name} at (${pad.x},${pad.z}) intrudes on Quay Clock Tower`);
    }
  }

  return { ok: violations.length === 0, violations };
}

/** Build manifest safely from a CityLayoutResult (cached per layout reference). */
const manifestCache = new WeakMap<
  readonly PositionedBuilding[],
  Map<string, InkStreetManifest>
>();

export function getInkStreetManifest(
  layout: Pick<CityLayoutResult, "buildings">,
  scope: "gate-c" | "gate-d" = "gate-d",
): InkStreetManifest {
  let byScope = manifestCache.get(layout.buildings);
  if (!byScope) {
    byScope = new Map();
    manifestCache.set(layout.buildings, byScope);
  }
  let cached = byScope.get(scope);
  if (!cached) {
    cached = compileInkStreetManifest(layout.buildings, scope);
    byScope.set(scope, cached);
  }
  return cached;
}
