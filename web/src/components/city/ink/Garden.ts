import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import { buildInkBroadleafTree } from "./Canopy";
import { INK_GARDEN_SPEC, type InkGardenSpec } from "./Sites";
import type { InkVolumeDescriptor } from "./Volumes";

export interface InkGardenMeshSet {
  /** Salmon walking path, sandstone jali walls, limestone coping posts, timber pergola & benches (/ink/trim.png). */
  readonly masonry: T.BufferGeometry;
  /** Lush Kite Press shaded garden lawn turf beds. */
  readonly turf: T.BufferGeometry;
  /** Magenta bougainvillea vine clusters draping the garden trellis & south market café corner (P2!). */
  readonly blooms: T.BufferGeometry;
  /** Dark wrought-iron rail inserts & garden lamp posts. */
  readonly iron: T.BufferGeometry;
  /** Warm lantern bulbs inside the pocket garden. */
  readonly lanternGlow: T.BufferGeometry;
  /** Stylized Kite Press canopy tree trunks (from Canopy.ts). */
  readonly treeTrunks: T.BufferGeometry;
  /** Stylized Kite Press canopy tree leaf lobes (from Canopy.ts). */
  readonly treeCrowns: T.BufferGeometry;
  dispose(): void;
}

function normalizeGeo(raw: T.BufferGeometry): T.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const c = g.getAttribute("position").count;
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(c * 2), 2));
  }
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      g.deleteAttribute(name);
    }
  }
  return g;
}

function mergeSafe(parts: T.BufferGeometry[]): T.BufferGeometry {
  if (!parts.length) {
    const empty = new T.BufferGeometry();
    empty.setAttribute("position", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("uv", new T.BufferAttribute(new Float32Array(0), 2));
    return empty;
  }
  const norm = parts.map(normalizeGeo);
  const merged = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("[INK-13] mergeGeometries failed in Garden.ts");
  return merged;
}

function tiledAtlasBox(
  w: number,
  h: number,
  d: number,
  region: AtlasRegion,
  x: number,
  y: number,
  z: number,
): T.BufferGeometry {
  const rw = region.physicalWidthM || 4.0;
  const rh = region.physicalHeightM || 4.0;
  const segX = Math.max(1, Math.min(20, Math.ceil(w / rw)));
  const segY = Math.max(1, Math.min(8, Math.ceil(h / rh)));
  const segZ = Math.max(1, Math.min(24, Math.ceil(d / rh)));
  const g = new T.BoxGeometry(w, h, d, segX, segY, segZ).toNonIndexed();
  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const pad = 2.5 / 2048;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);
  for (let i = 0; i < pos.count; i += 6) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
    for (let k = 0; k < 6; k++) {
      const idx = i + k;
      const a = ny > 0.5 ? pos.getX(idx) : nx > 0.5 ? pos.getZ(idx) : pos.getX(idx);
      const b = ny > 0.5 ? pos.getZ(idx) : pos.getY(idx);
      if (a < minA) minA = a;
      if (a > maxA) maxA = a;
      if (b < minB) minB = b;
      if (b > maxB) maxB = b;
    }
    const spanA = Math.max(1e-4, maxA - minA);
    const spanB = Math.max(1e-4, maxB - minB);
    const fracA = Math.min(1, spanA / rw);
    const fracB = Math.min(1, spanB / rh);
    for (let k = 0; k < 6; k++) {
      const idx = i + k;
      const a = ny > 0.5 ? pos.getX(idx) : nx > 0.5 ? pos.getZ(idx) : pos.getX(idx);
      const b = ny > 0.5 ? pos.getZ(idx) : pos.getY(idx);
      uv.setXY(
        idx,
        u0 + ((a - minA) / spanA) * fracA * du,
        v0 + ((b - minB) / spanB) * fracB * dv,
      );
    }
  }
  uv.needsUpdate = true;
  g.translate(x, y, z);
  return g;
}

/** Deterministic tree & bench placements strictly outside the 3 m path (x=308.35..311.65) and forecourt branch (z=-1175.65..-1172.35). */
export const GARDEN_TREES: ReadonlyArray<{ x: number; z: number; scale: number; rotY: number; seed: number }> = [
  { x: 304.2, z: -1177.5, scale: 1.05, rotY: 0.4, seed: 101 },
  { x: 304.5, z: -1198.0, scale: 1.18, rotY: 1.9, seed: 202 },
  { x: 304.0, z: -1221.0, scale: 1.12, rotY: 3.1, seed: 303 },
  { x: 315.4, z: -1188.5, scale: 1.08, rotY: 2.3, seed: 404 },
  { x: 315.2, z: -1214.0, scale: 1.15, rotY: 0.9, seed: 505 },
  { x: 315.0, z: -1230.0, scale: 0.95, rotY: 4.5, seed: 606 },
];

export const GARDEN_BENCHES: ReadonlyArray<{ x: number; z: number; yaw: number }> = [
  { x: 306.4, z: -1186.5, yaw: Math.PI / 2 },
  { x: 306.4, z: -1208.5, yaw: Math.PI / 2 },
  { x: 313.8, z: -1199.5, yaw: -Math.PI / 2 },
];

/**
 * Physical collision descriptors for the INK-13 pocket garden:
 * - Jali perimeter walls with wide 3.3 m openings at south gate (x=310) and east forecourt branch (z=-1174)
 * - Trellis pergola posts, garden benches, and tree trunks (ALL clear of the 3 m walking route!)
 */
export function buildGardenVolumes(spec: InkGardenSpec = INK_GARDEN_SPEC): InkVolumeDescriptor[] {
  const vols: InkVolumeDescriptor[] = [];
  const ownerId = spec.id;
  const { minX, maxX, minZ, maxZ } = spec.bounds;
  const gateMinX = spec.pathCenterX - spec.pathHalfWidth; // 308.35
  const gateMaxX = spec.pathCenterX + spec.pathHalfWidth; // 311.65
  const branchMinZ = spec.forecourtBranchZ - spec.forecourtBranchHalfWidth; // -1175.65
  const branchMaxZ = spec.forecourtBranchZ + spec.forecourtBranchHalfWidth; // -1172.35

  // South jali garden rail (z = -1168) split cleanly around x=310 opening (3.3 m wide)
  const addWall = (id: string, x0: number, x1: number, z0: number, z1: number, h = 1.25) => {
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    if (w < 0.2 || d < 0.2) return;
    vols.push({
      id: `${ownerId}:${id}`,
      ownerId,
      kind: "rail",
      x: (x0 + x1) * 0.5,
      z: (z0 + z1) * 0.5,
      w: w * 0.5,
      d: d * 0.5,
      y0: 0,
      y1: h,
      yaw: 0,
      registerGround: true,
    });
  };

  addWall("south-west-rail", minX, gateMinX, maxZ - 0.35, maxZ + 0.35);
  addWall("south-east-rail", gateMaxX, maxX, maxZ - 0.35, maxZ + 0.35);
  // West perimeter wall along x=300
  addWall("west-rail", minX - 0.35, minX + 0.35, minZ, maxZ);
  // North perimeter wall along z=-1235
  addWall("north-rail", minX, maxX, minZ - 0.35, minZ + 0.35);
  // East perimeter wall along x=319 split cleanly around forecourt branch at z=-1174
  addWall("east-north-rail", maxX - 0.35, maxX + 0.35, minZ, branchMinZ);
  addWall("east-south-rail", maxX - 0.35, maxX + 0.35, branchMaxZ, maxZ);
  // Decorative low sandstone jali sidewalk border flanking south market café curb (strictly outside 9-11.6 m walk strip!)
  addWall("south-cafe-jali-west", 306.5, 319.5, -1147.05, -1146.75, 1.15);
  addWall("south-cafe-jali-east", 324.5, 339.5, -1147.05, -1146.75, 1.15);

  // Tree trunks
  GARDEN_TREES.forEach((tr, idx) => {
    vols.push({
      id: `${ownerId}:tree:${idx}`,
      ownerId,
      kind: "trunk",
      x: tr.x,
      z: tr.z,
      w: 0.45,
      d: 0.45,
      y0: 0,
      y1: 5.5,
      yaw: 0,
      registerGround: true,
    });
  });

  // Garden benches
  GARDEN_BENCHES.forEach((b, idx) => {
    vols.push({
      id: `${ownerId}:bench:${idx}`,
      ownerId,
      kind: "bench",
      x: b.x,
      z: b.z,
      w: 0.45,
      d: 1.0,
      y0: 0,
      y1: 0.9,
      yaw: 0,
      registerGround: true,
    });
  });

  // Trellis pergola posts flanking the central walkway cleanly OUTSIDE x=308.35..311.65!
  for (const tz of [-1184, -1191, -1198]) {
    for (const tx of [307.95, 312.05]) {
      vols.push({
        id: `${ownerId}:trellis:${tx}:${tz}`,
        ownerId,
        kind: "pole",
        x: tx,
        z: tz,
        w: 0.18,
        d: 0.18,
        y0: 0,
        y1: 3.3,
        yaw: 0,
        registerGround: true,
      });
    }
  }

  return vols;
}

/**
 * Construct the INK-13 shaded pocket garden west of Grand Kohsar Cinema (x=300..319, z=-1235..-1168):
 * - Matches P2 & P5 of docs/project-ink/approved.png (pierced sandstone jali wall, salmon brick path,
 *   lush shaded turf, timber pergola with magenta bougainvillea vines, warm garden lanterns, and
 *   6 Kite Press stylized Canopy.ts trees).
 */
export function buildInkPocketGarden(spec: InkGardenSpec = INK_GARDEN_SPEC): InkGardenMeshSet {
  const masonryParts: T.BufferGeometry[] = [];
  const turfParts: T.BufferGeometry[] = [];
  const bloomParts: T.BufferGeometry[] = [];
  const ironParts: T.BufferGeometry[] = [];
  const glowParts: T.BufferGeometry[] = [];
  const trunkParts: T.BufferGeometry[] = [];
  const crownParts: T.BufferGeometry[] = [];

  const { minX, maxX, minZ, maxZ } = spec.bounds;
  const gateMinX = spec.pathCenterX - spec.pathHalfWidth;
  const gateMaxX = spec.pathCenterX + spec.pathHalfWidth;
  const branchMinZ = spec.forecourtBranchZ - spec.forecourtBranchHalfWidth;
  const branchMaxZ = spec.forecourtBranchZ + spec.forecourtBranchHalfWidth;

  // 1. Shaded lush garden lawn beds east & west of the 3.3 m salmon path
  const gardenD = maxZ - minZ;
  const gardenCZ = (minZ + maxZ) * 0.5;
  const westBedW = gateMinX - minX;
  const eastBedW = maxX - gateMaxX;
  turfParts.push(
    new T.BoxGeometry(westBedW, 0.16, gardenD).toNonIndexed().translate(minX + westBedW * 0.5, 0.02, gardenCZ),
    // Split east lawn around the east forecourt branch path at z=-1174
    new T.BoxGeometry(eastBedW, 0.16, branchMinZ - minZ)
      .toNonIndexed()
      .translate(gateMaxX + eastBedW * 0.5, 0.02, (minZ + branchMinZ) * 0.5),
    new T.BoxGeometry(eastBedW, 0.16, maxZ - branchMaxZ)
      .toNonIndexed()
      .translate(gateMaxX + eastBedW * 0.5, 0.02, (branchMaxZ + maxZ) * 0.5),
  );

  // 2. Continuous warm salmon-paved 3.3 m north-south walkway (connects south to north sidewalk at z=-1163!)
  //    plus east branch path connecting cleanly into Kohsar Cinema forecourt (x=311.65..324, z=-1174)
  masonryParts.push(
    tiledAtlasBox(
      spec.pathHalfWidth * 2,
      0.18,
      gardenD + 6.0,
      TRIM_REGIONS.salmonPaving,
      spec.pathCenterX,
      0.04,
      (minZ + maxZ + 6.0) * 0.5,
    ),
    tiledAtlasBox(
      12.5,
      0.18,
      spec.forecourtBranchHalfWidth * 2,
      TRIM_REGIONS.salmonPaving,
      gateMaxX + 6.25,
      0.04,
      spec.forecourtBranchZ,
    ),
  );

  // 3. Pierced sandstone jali perimeter walls + stone piers & coping (iconic P2 left-hand wall!)
  const addJaliWall = (x0: number, x1: number, z0: number, z1: number) => {
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    if (w < 0.2 || d < 0.2) return;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    // Lower stone plinth, pierced jali middle band, cream limestone coping cap
    masonryParts.push(
      tiledAtlasBox(w, 0.28, d, TRIM_REGIONS.stone, cx, 0.14, cz),
      tiledAtlasBox(w, 0.78, Math.min(w, d) * 0.65 === 0 ? d : w > d ? d * 0.65 : w * 0.65, TRIM_REGIONS.jaliRail, cx, 0.67, cz),
      tiledAtlasBox(w + 0.14, 0.14, d + 0.14, TRIM_REGIONS.stone, cx, 1.13, cz),
    );
    // Stone piers at both ends of wall segment
    masonryParts.push(
      tiledAtlasBox(0.56, 1.36, 0.56, TRIM_REGIONS.stone, x0, 0.68, z0),
      tiledAtlasBox(0.56, 1.36, 0.56, TRIM_REGIONS.stone, x1, 0.68, z1),
    );
  };

  addJaliWall(minX, gateMinX, maxZ - 0.18, maxZ + 0.18);
  addJaliWall(gateMaxX, maxX, maxZ - 0.18, maxZ + 0.18);
  addJaliWall(minX - 0.18, minX + 0.18, minZ, maxZ);
  addJaliWall(minX, maxX, minZ - 0.18, minZ + 0.18);
  addJaliWall(maxX - 0.18, maxX + 0.18, minZ, branchMinZ);
  addJaliWall(maxX - 0.18, maxX + 0.18, branchMaxZ, maxZ);

  // 4. Timber pergola / trellis archway over central path (clear overhead height 3.2 m!) with magenta bougainvillea blooms
  for (const tz of [-1184, -1191, -1198]) {
    for (const tx of [307.95, 312.05]) {
      masonryParts.push(tiledAtlasBox(0.24, 3.3, 0.24, TRIM_REGIONS.timber, tx, 1.65, tz));
    }
    masonryParts.push(tiledAtlasBox(4.7, 0.22, 0.24, TRIM_REGIONS.timber, spec.pathCenterX, 3.32, tz));
  }
  for (const tx of [308.15, 309.4, 310.6, 311.85]) {
    masonryParts.push(tiledAtlasBox(0.14, 0.14, 15.4, TRIM_REGIONS.timber, tx, 3.48, -1191));
  }
  // Bougainvillea clusters draping pergola top & sides + cascading lush south café trellis canopy (P2 signature!)
  const bloomSpots: Array<[number, number, number, number]> = [
    [308.4, 3.68, -1185.5, 1.15],
    [311.2, 3.72, -1188.0, 1.35],
    [309.6, 3.66, -1192.5, 1.4],
    [311.8, 3.58, -1196.2, 1.2],
    [307.8, 2.75, -1184.2, 0.85],
    [312.2, 2.85, -1190.8, 0.9],
    // Cascading vibrant magenta bougainvillea canopy along south market café edge (x=314..348, z=-1140..-1142.2)
    [316.0, 3.85, -1140.8, 1.35],
    [319.5, 4.05, -1141.0, 1.45],
    [323.0, 3.92, -1141.3, 1.5],
    [326.5, 4.1, -1140.9, 1.4],
    [330.0, 3.95, -1141.4, 1.55],
    [333.8, 4.15, -1141.0, 1.45],
    [337.5, 3.98, -1141.3, 1.4],
    [341.2, 4.08, -1140.9, 1.35],
    [345.0, 3.9, -1141.2, 1.25],
    [376.0, 4.05, -1139.2, 1.35],
    [381.0, 4.15, -1139.0, 1.4],
    [386.0, 4.0, -1139.3, 1.35],
  ];
  // Timber trellis rafters supporting the cascading south café bougainvillea canopy (clear overhead height >= 3.25 m!)
  for (let tx = 315; tx <= 345; tx += 6) {
    masonryParts.push(tiledAtlasBox(0.2, 0.16, 2.6, TRIM_REGIONS.timber, tx, 3.45, -1140.9));
  }
  masonryParts.push(tiledAtlasBox(31.5, 0.16, 0.2, TRIM_REGIONS.timber, 330.0, 3.55, -1142.1));
  // Decorative low sandstone jali sidewalk border flanking the south market café curb (P2 left-hand rail cue!)
  // Placed strictly outside the 9-11.6 m walk strip (at z=-1146.9, h=0.88 m, with wide 4 m crossing gaps!)
  addJaliWall(306.5, 319.5, -1147.05, -1146.75);
  addJaliWall(324.5, 339.5, -1147.05, -1146.75);
  for (const [bx, by, bz, r] of bloomSpots) {
    const cluster = new T.IcosahedronGeometry(r, 1).toNonIndexed();
    cluster.scale(1.3, 0.65, 1.15);
    cluster.translate(bx, by, bz);
    bloomParts.push(cluster);
  }

  // 5. Shaded timber & iron park benches outside walking strip
  for (const b of GARDEN_BENCHES) {
    const seat = tiledAtlasBox(0.54, 0.1, 1.85, TRIM_REGIONS.timber, b.x, 0.48, b.z);
    const back = tiledAtlasBox(0.1, 0.46, 1.85, TRIM_REGIONS.timber, b.x + (b.yaw > 0 ? -0.24 : 0.24), 0.76, b.z);
    masonryParts.push(seat, back);
    for (const dz of [-0.72, 0.72]) {
      ironParts.push(new T.BoxGeometry(0.46, 0.46, 0.08).toNonIndexed().translate(b.x, 0.23, b.z + dz));
    }
  }

  // 6. Warm wrought-iron garden lantern posts at south gateway & trellis approach
  for (const [lx, lz] of [
    [307.9, -1167.2],
    [312.1, -1167.2],
    [312.3, -1177.2],
    [307.8, -1203.0],
  ]) {
    ironParts.push(
      new T.CylinderGeometry(0.06, 0.09, 3.6, 6).toNonIndexed().translate(lx, 1.8, lz),
      new T.BoxGeometry(0.36, 0.1, 0.36).toNonIndexed().translate(lx, 3.92, lz),
    );
    glowParts.push(new T.BoxGeometry(0.28, 0.44, 0.28).toNonIndexed().translate(lx, 3.66, lz));
  }

  // 7. 6 Kite Press stylized Canopy.ts trees inside the garden beds (zero edge-on billboards!)
  for (const tr of GARDEN_TREES) {
    const proto = buildInkBroadleafTree(tr.seed, "near");
    const tGeo = proto.trunk.clone();
    tGeo.rotateY(tr.rotY);
    tGeo.scale(tr.scale, tr.scale, tr.scale);
    tGeo.translate(tr.x, 0, tr.z);
    trunkParts.push(tGeo);

    const cGeo = proto.lobes.clone();
    cGeo.rotateY(tr.rotY);
    cGeo.scale(tr.scale, tr.scale, tr.scale);
    cGeo.translate(tr.x, 0, tr.z);
    crownParts.push(cGeo);
    proto.dispose();
  }

  const masonry = mergeSafe(masonryParts);
  const turf = mergeSafe(turfParts);
  const blooms = mergeSafe(bloomParts);
  const iron = mergeSafe(ironParts);
  const lanternGlow = mergeSafe(glowParts);
  const treeTrunks = mergeSafe(trunkParts);
  const treeCrowns = mergeSafe(crownParts);

  return {
    masonry,
    turf,
    blooms,
    iron,
    lanternGlow,
    treeTrunks,
    treeCrowns,
    dispose() {
      masonry.dispose();
      turf.dispose();
      blooms.dispose();
      iron.dispose();
      lanternGlow.dispose();
      treeTrunks.dispose();
      treeCrowns.dispose();
    },
  };
}
