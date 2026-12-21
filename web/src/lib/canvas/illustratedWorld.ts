import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PositionedBuilding } from "@/lib/types";
import {
  addCharpai,
  type ArchBuildContext,
  type BuildingConfig,
  composeVillageBuilding,
} from "./architectureFamily";
import {
  CANVAS_LOOP,
  CANVAS_STREAM,
  canvasGround,
  canvasVisualTerrainGround,
  FOOTBRIDGE,
  nearestCanvasRoad,
  nearestCanvasStream,
  smooth,
  vnoise,
} from "./canvasTerrain";
import {
  placeGrandChinar,
  placeHimalayanDeodar,
  placeOrchardTree,
  placeStreamsideWillow,
  type TreeBuildContext,
} from "./foliageFamily";
import {
  type ColliderItem,
  GeoBatch,
  type InstPart,
  seeded,
  SignBatch,
  WindowBatch,
} from "./geoBatch";

/**
 * NORTHSTAR — Project Canvas Playable Vertical Slice (~200 × 200 m)
 * "Kohsar Chinar Valley"
 *
 * Composes every structure, path, tree, boulder, stone wall, stream bank,
 * bridge, garden, villager, and mountain ridge into one coherent animated-film
 * world with intentional foreground, middle-ground, and background layers.
 */

export interface ShowcaseAnchor {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  z: number;
  yaw: number;
  hour: number;
  rain: number;
}

export const CANVAS_PROTO_STOPS: ShowcaseAnchor[] = [
  {
    id: "bazaar",
    label: "1. Qissa Bazaar",
    subtitle: "Chai Khana, Guild Turret & Shops · Afternoon",
    x: 42,
    z: 66,
    yaw: Math.PI * 0.48,
    hour: 14.6,
    rain: 0,
  },
  {
    id: "bridge",
    label: "2. Nullah Stone Bridge",
    subtitle: "3-Arch Bridge, Watermill & Stream · Morning",
    x: 69,
    z: -4,
    yaw: Math.PI - 0.16,
    hour: 8.7,
    rain: 0,
  },
  {
    id: "village",
    label: "3. Chinar Terraces",
    subtitle: "Hillside Cottages & Stone Gardens · Morning",
    x: -74,
    z: 38,
    yaw: -0.45,
    hour: 9.2,
    rain: 0,
  },
  {
    id: "forest",
    label: "4. Deodar Forest Pass",
    subtitle: "Himalayan Cedars & Cascade Culvert · Sunset",
    x: -58,
    z: -74,
    yaw: -1.25,
    hour: 17.55,
    rain: 0,
  },
  {
    id: "night",
    label: "5. Lantern Bazaar Night",
    subtitle: "Warm Chai Veranda & Glowing Windows · Night",
    x: 28,
    z: 69,
    yaw: Math.PI * 0.52,
    hour: 21.2,
    rain: 0,
  },
];

export interface IllustratedWorldData {
  plasterGeo: T.BufferGeometry;
  timberGeo: T.BufferGeometry;
  shingleGeo: T.BufferGeometry;
  stoneGeo: T.BufferGeometry;
  cobbleGeo: T.BufferGeometry;
  barkGeo: T.BufferGeometry;
  accentGeo: T.BufferGeometry;
  windowGeo: T.BufferGeometry;
  signGeo: T.BufferGeometry;
  terrainGeo: T.BufferGeometry;
  mountainGeo: T.BufferGeometry;
  waterGeo: T.BufferGeometry;
  /** Botanical & prop GPU instancing batches */
  chinarLeafs: InstPart[];
  willowLeafs: InstPart[];
  deodarShelves: InstPart[];
  shrubClusters: InstPart[];
  grassTufts: InstPart[];
  fernTufts: InstPart[];
  reedTufts: InstPart[];
  lanternOrbs: InstPart[];
  villagerParts: InstPart[];
  /** Animated & lighting anchors */
  waterwheelAnchor: [number, number, number, number];
  warmLightPos: Array<[number, number, number, string, number]>;
  helipad: { name: string; x: number; z: number; y: number; base: number };
  colliders: ColliderItem[];
  developerBuildings: PositionedBuilding[];
}

// Footpath polylines for terrain soil-path blending & stepping stones
const FOOTPATHS: Array<Array<[number, number]>> = [
  // Bazaar West -> Village Chinar Chowk -> Pedestrian Footbridge -> Forest Shrine Trail
  [
    [-16, 65],
    [-14, 48],
    [-12, 36],
    [-12, 16],
    [-11, -3.2],
    [-13, -18],
    [-22, -34],
  ],
  // Village Chinar Chowk -> Old Watermill & Stream Tea Terrace -> East Bazaar
  [
    [-12, 36],
    [4, 29],
    [22, 23],
    [40, 38],
    [46, 58],
  ],
  // West Cottage Garden Lanes
  [
    [-60, 50],
    [-68, 46],
    [-76, 44],
  ],
  [
    [-81, 24],
    [-91, 20],
  ],
];

function distToPolyline(x: number, z: number, poly: Array<[number, number]>): number {
  let best = Infinity;
  for (let i = 0; i < poly.length - 1; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[i + 1];
    const dx = bx - ax;
    const dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - (ax + t * dx), z - (az + t * dz));
    if (d < best) best = d;
  }
  return best;
}

function minFootpathDist(x: number, z: number): number {
  let best = Infinity;
  for (const p of FOOTPATHS) {
    const d = distToPolyline(x, z, p);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Builds the 3-layer sculpted Margalla / Karakoram mountain ridge backdrop.
 * Uses asymmetric geological dip-and-scarp ridges with crisp folded crests
 * and progressive atmospheric color perspective (NEVER rounded blobs!).
 */
function buildLayeredMountainBackdrop(): T.BufferGeometry {
  const rings = [
    // Layer 1: Near Wooded Foothill Spurs (tucks seamlessly into valley edge at r=215m)
    { rInner: 210, rOuter: 420, baseH: -2, peakH: 74, segsR: 180, segsW: 12, colBase: "#475c4a", colMid: "#526859", colCrest: "#6c7d68", seed: 1.3 },
    // Layer 2: Mid Craggy Limestone & Slate Arêtes (Margalla escarpments with folded sub-ridges)
    { rInner: 410, rOuter: 860, baseH: 14, peakH: 178, segsR: 200, segsW: 14, colBase: "#4a6070", colMid: "#627687", colCrest: "#8e99a1", seed: 3.7 },
    // Layer 3: Distant High Alpine / Karakoram Horizon Massifs (multi-shouldered serrated peaks)
    { rInner: 850, rOuter: 1780, baseH: 36, peakH: 335, segsR: 220, segsW: 14, colBase: "#688296", colMid: "#859db0", colCrest: "#d5dfe3", seed: 7.1 },
  ];

  const parts: T.BufferGeometry[] = [];
  const cBase = new T.Color();
  const cMid = new T.Color();
  const cCrest = new T.Color();
  const cRock = new T.Color("#737982");
  const cTmp = new T.Color();

  for (const ring of rings) {
    cBase.set(ring.colBase);
    cMid.set(ring.colMid);
    cCrest.set(ring.colCrest);

    const verts: number[] = [];
    const uvs: number[] = [];
    const cols: number[] = [];
    const idxs: number[] = [];

    for (let ia = 0; ia <= ring.segsR; ia++) {
      const a = (ia / ring.segsR) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);

      // River-valley saddle opening to the south-east
      const seAlign = Math.max(0, Math.cos(a - 0.62));
      const valleyNotch = 1 - Math.pow(seAlign, 4) * 0.56;

      // Multi-octave craggy arête silhouette (broad massif + shoulder steps + fine rocky crags -> ZERO simple triangular cones!)
      const massif = 0.52 + 0.48 * Math.sin(a * 3.0 + ring.seed * 1.1 + 0.4 * Math.cos(a * 2.0));
      const ridge1 = 1 - Math.abs(Math.sin(a * 6.0 + ring.seed * 1.7 + 0.45 * Math.sin(a * 4.0)));
      const shoulder = 1 - Math.abs(Math.cos(a * 13.0 - ring.seed * 2.3));
      const crag = 1 - Math.abs(Math.sin(a * 27.0 + ring.seed * 3.4));
      const fine = 1 - Math.abs(Math.cos(a * 43.0 - ring.seed * 1.9));
      const crestProfile =
        (0.24 +
          0.34 * massif * (0.55 + 0.45 * Math.pow(ridge1, 1.25)) +
          0.22 * Math.pow(shoulder, 1.35) +
          0.13 * Math.pow(crag, 1.5) +
          0.07 * fine) *
        valleyNotch;

      for (let iw = 0; iw <= ring.segsW; iw++) {
        const t = iw / ring.segsW;
        const rad = ring.rInner + (ring.rOuter - ring.rInner) * t;
        const px = ca * rad;
        const pz = sa * rad;

        // Wandering 3D ridge spine + lateral geological rock ledges
        const crestPos = 0.44 + 0.10 * Math.sin(a * 5 + ring.seed) + 0.04 * Math.cos(a * 14);
        let env = 0;
        if (t <= crestPos) {
          const u = t / crestPos;
          // Stepped escarpment strata benches on the inner mountain face
          const bench = u + 0.035 * Math.sin(u * Math.PI * 5 + a * 7);
          env = Math.pow(Math.max(0, bench), 1.32);
        } else {
          const u = (t - crestPos) / (1 - crestPos);
          env = 1 - Math.pow(u, 1.12) * 0.84;
        }

        const spur = (1 - Math.abs(vnoise(px * 0.85 + pz * 0.35, pz * 0.85 - px * 0.35, 72) * 2)) * 0.30;
        const gully = vnoise(px * 1.3, pz * 1.3, 38) * 0.12;
        const py =
          ring.baseH +
          env * (ring.peakH * crestProfile + (spur + gully) * ring.peakH * 0.40) -
          (t === 0 ? 10 : 0);

        verts.push(px, py, pz);
        uvs.push(px * 0.012, pz * 0.012);

        const hFrac = T.MathUtils.clamp((py - ring.baseH) / (ring.peakH * 0.92), 0, 1);
        if (hFrac < 0.52) {
          cTmp.copy(cBase).lerp(cMid, hFrac / 0.52);
        } else {
          cTmp.copy(cMid).lerp(cCrest, (hFrac - 0.52) / 0.48);
        }
        // Subtle exposed limestone cliff rib variation along spurs
        if (spur > 0.18 && hFrac > 0.25 && hFrac < 0.82) {
          cTmp.lerp(cRock, (spur - 0.18) * 1.4);
        }
        cols.push(cTmp.r, cTmp.g, cTmp.b);
      }
    }

    const stride = ring.segsW + 1;
    for (let ia = 0; ia < ring.segsR; ia++) {
      for (let iw = 0; iw < ring.segsW; iw++) {
        const i0 = ia * stride + iw;
        const i1 = i0 + 1;
        const i2 = (ia + 1) * stride + iw;
        const i3 = i2 + 1;
        idxs.push(i0, i2, i1, i1, i2, i3);
      }
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    g.setIndex(idxs);
    g.computeVertexNormals();
    parts.push(g);
  }

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** Composes stylized Pakistani villagers strolling/sitting at exact ground elevations */
function placeVillager(
  out: InstPart[],
  x: number,
  z: number,
  yaw: number,
  tunicCol: string,
  shawlCol: string,
  seated = false,
  seatYOffset = 0,
) {
  const y = canvasGround(x, z) + seatYOffset;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pt = (lx: number, ly: number, lz: number): [number, number, number] => [
    x + lx * c + lz * s,
    y + ly,
    z - lx * s + lz * c,
  ];
  const baseLift = seated ? -0.34 : 0;
  if (!seated) {
    out.push([...pt(-0.12, 0.38, 0.02), 0.17, 0.74, 0.18, "#dfd5c3", 0, 0, yaw]);
    out.push([...pt(0.12, 0.38, -0.02), 0.17, 0.74, 0.18, "#dfd5c3", 0, 0, yaw]);
  }
  // Full-proportioned kameez tunic + draped shawl + arms + head & pakol/dupatta
  out.push([...pt(0, 0.92 + baseLift, 0), 0.46, 0.78, 0.30, tunicCol, 0, 0, yaw]);
  out.push([...pt(0, 1.06 + baseLift, 0.01), 0.50, 0.46, 0.33, shawlCol, 0, 0, yaw]);
  out.push([...pt(-0.28, 0.98 + baseLift, 0.02), 0.14, 0.56, 0.15, tunicCol, 0.08, 0, yaw]);
  out.push([...pt(0.28, 0.98 + baseLift, -0.02), 0.14, 0.56, 0.15, tunicCol, -0.08, 0, yaw]);
  out.push([...pt(0, 1.48 + baseLift, 0), 0.27, 0.27, 0.27, "#c98f6b", 0, 0, yaw]);
  out.push([...pt(0, 1.61 + baseLift, -0.01), 0.31, 0.12, 0.31, shawlCol, 0.06, 0, yaw]);
}

export function buildIllustratedWorld(
  sourceDevelopers: PositionedBuilding[] = [],
): IllustratedWorldData {
  const rand = seeded(20261225);
  const plaster = new GeoBatch();
  const timber = new GeoBatch();
  const shingles = new GeoBatch();
  const stone = new GeoBatch();
  const cobble = new GeoBatch();
  const bark = new GeoBatch();
  const accent = new GeoBatch();
  const glow = new GeoBatch();
  const windows = new WindowBatch();
  const signs = new SignBatch();

  const chinarLeafs: InstPart[] = [];
  const willowLeafs: InstPart[] = [];
  const deodarShelves: InstPart[] = [];
  const shrubClusters: InstPart[] = [];
  const grassTufts: InstPart[] = [];
  const fernTufts: InstPart[] = [];
  const reedTufts: InstPart[] = [];
  const lanternOrbs: InstPart[] = [];
  const villagerParts: InstPart[] = [];
  const warmLightPos: Array<[number, number, number, string, number]> = [];
  const colliders: ColliderItem[] = [];
  const developerBuildings: PositionedBuilding[] = [];

  const treeCtx: TreeBuildContext = {
    bark,
    chinarLeafs,
    willowLeafs,
    deodarShelves,
    shrubClusters,
    colliders,
    rand,
  };

  const archCtx: ArchBuildContext = {
    plaster,
    timber,
    shingles,
    stone,
    cobble,
    accent,
    glow,
    windows,
    signs,
    shrubClusters,
    lanternOrbs,
    warmLights: warmLightPos,
    colliders,
    sourceDevelopers,
    developerBuildings,
    rand,
  };

  // =========================================================================
  // 1. WINDING CONNECTED ROAD, BAZAAR SIDEWALKS & VILLAGE COURTYARD PATHS
  // =========================================================================
  {
    const verts: number[] = [];
    const uvs: number[] = [];
    const cols: number[] = [];
    const idxs: number[] = [];
    const n = CANVAS_LOOP.length;
    let runDist = 0;
    const cTmp = new T.Color();

    for (let i = 0; i <= n; i++) {
      const p = CANVAS_LOOP[i % n];
      const prev = CANVAS_LOOP[(i - 1 + n) % n];
      if (i > 0) runDist += Math.hypot(p.x - prev.x, p.z - prev.z);

      const nx = -p.tz;
      const nz = p.tx;
      const hw = p.width * 0.5;
      const onBridge = Math.hypot(p.x - 66.5, p.z - 20) < 11.5;
      const camber = onBridge ? 0.28 * Math.max(0, 1 - (Math.hypot(p.x - 66.5, p.z - 20) / 11.5) ** 2) : 0;

      // Harmonious warm sandstone pavers in bazaar/bridge -> warm ochre macadam in village/forest
      const colHex =
        p.zone === "bazaar" || p.zone === "bridge"
          ? "#ccb899"
          : p.zone === "village"
            ? "#bfa886"
            : p.zone === "meadow"
              ? "#b8a383"
              : "#9c8e78";
      cTmp.set(colHex);

      const baseV = verts.length / 3;
      const shoulder = onBridge ? 0.2 : 1.45;
      const offsets = [-hw - shoulder, -hw, 0, hw, hw + shoulder];
      const lifts = [onBridge ? 0.08 : -0.14, 0.11, 0.15, 0.11, onBridge ? 0.08 : -0.14];

      for (let k = 0; k < offsets.length; k++) {
        const px = p.x + nx * offsets[k];
        const pz = p.z + nz * offsets[k];
        const py = p.y + camber + lifts[k];
        verts.push(px, py, pz);
        uvs.push(offsets[k] * 0.32, runDist * 0.30);
        const shade = k === 0 || k === 4 ? 0.82 : k === 2 ? 1.03 : 0.96;
        cols.push(cTmp.r * shade, cTmp.g * shade, cTmp.b * shade);
      }

      if (i > 0) {
        const prevBase = baseV - 5;
        for (let k = 0; k < 4; k++) {
          idxs.push(prevBase + k, baseV + k, baseV + k + 1);
          idxs.push(prevBase + k, baseV + k + 1, prevBase + k + 1);
        }
      }

      // Cut-stone raised curbs & drainage edge stones along Bazaar & Village segments
      if (!onBridge && (p.zone === "bazaar" || p.zone === "village") && i % 2 === 0 && i < n) {
        const next2 = CANVAS_LOOP[(i + 2) % n];
        const segLen = Math.hypot(next2.x - p.x, next2.z - p.z);
        const mx = (p.x + next2.x) * 0.5;
        const mz = (p.z + next2.z) * 0.5;
        const my = (p.y + next2.y) * 0.5;
        for (const side of [-1, 1]) {
          stone.box(
            mx + nx * side * (hw + 0.28),
            my + 0.14,
            mz + nz * side * (hw + 0.28),
            0.46,
            0.24,
            segLen * 1.02,
            "#a89e8c",
            0,
            p.yaw,
          );
          if (p.zone === "bazaar") {
            // Wide stone-flagged bazaar sidewalk promenade
            cobble.box(
              mx + nx * side * (hw + 1.85),
              my + 0.08,
              mz + nz * side * (hw + 1.85),
              2.8,
              0.22,
              segLen * 1.04,
              "#bfb097",
              0,
              p.yaw,
            );
          }
        }
      }
    }

    const roadGeo = new T.BufferGeometry();
    roadGeo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    roadGeo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    roadGeo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    roadGeo.setIndex(idxs);
    const nonIdxRoad = roadGeo.toNonIndexed();
    nonIdxRoad.computeVertexNormals();
    roadGeo.dispose();
    cobble.parts.push(nonIdxRoad);
  }

  // Central Village Chinar Chowk (Paved Flagstone Courtyard Square, Chabutra Plinth & Stone Fountain)
  {
    const cx = -12;
    const cz = 37;
    const cy = canvasGround(cx, cz);
    cobble.cyl(cx, cy - 0.08, cz, 12.8, 13.4, 0.32, 16, "#bfb199", 0, 0.2, 0, 0.34);
    stone.cyl(cx, cy - 0.04, cz, 13.3, 13.6, 0.28, 16, "#9e9484", 0, 0.2, 0, 0.4);

    // Octagonal carved stone Chabutra tree seat under the ancient Grand Chinar!
    stone.cyl(cx - 2.2, cy + 0.34, cz - 1.2, 3.1, 3.35, 0.72, 8, "#a69b8a");
    stone.cyl(cx - 2.2, cy + 0.72, cz - 1.2, 3.3, 3.25, 0.14, 8, "#bab09e");

    // Carved Pakistani village stone water trough / fountain & brass spout on east side of Chowk
    const wx = cx + 4.8;
    const wz = cz + 1.6;
    stone.cyl(wx, cy + 0.42, wz, 1.45, 1.6, 0.85, 10, "#998f80");
    accent.cyl(wx, cy + 0.78, wz, 1.18, 1.18, 0.16, 10, "#356e73"); // cool spring water basin
    stone.box(wx, cy + 1.25, wz - 1.05, 0.75, 1.75, 0.55, "#a69c8b", 0, 0.3);
    accent.cyl(wx, cy + 1.38, wz - 0.68, 0.05, 0.06, 0.42, 6, "#c9964a", Math.PI * 0.5, 0.3);
    colliders.push({ x: cx - 2.2, z: cz - 1.2, hw: 3.1, hd: 3.1, h: 1.2, y: cy, yaw: 0, kind: "rail", label: "Chinar Chabutra" });
    colliders.push({ x: wx, z: wz, hw: 1.5, hd: 1.5, h: 1.6, y: cy, yaw: 0, kind: "rail", label: "Village Stone Well" });
  }

  // Natural stepping stones laid along every pedestrian garden & stream footpath
  for (const poly of FOOTPATHS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [x0, z0] = poly[i];
      const [x1, z1] = poly[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.floor(len / 1.45);
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      for (let s = 0; s <= steps; s++) {
        const t = s / Math.max(1, steps);
        const sx = x0 + (x1 - x0) * t + (rand() - 0.5) * 0.28;
        const sz = z0 + (z1 - z0) * t + (rand() - 0.5) * 0.28;
        // Skip stepping stones across the open footbridge span
        if (Math.hypot(sx - FOOTBRIDGE.cx, sz - FOOTBRIDGE.cz) < FOOTBRIDGE.halfLen + 0.6) continue;
        if (nearestCanvasRoad(sx, sz).distance < 5.4) continue;
        const sy = canvasVisualTerrainGround(sx, sz);
        cobble.cyl(sx, sy + 0.03, sz, 0.62 + rand() * 0.22, 0.68 + rand() * 0.2, 0.12, 7, "#b8aa92", 0, yaw + rand());
      }
    }
  }

  // =========================================================================
  // 2. CENTERPIECE 3-ARCH STONE BRIDGE, FOREST CULVERT & TIMBER FOOTBRIDGE
  // =========================================================================
  // 2A. Main 3-Arch Carved Stone & Deodar Bridge at (66.5, 20)
  {
    const bx = 66.5;
    const bz = 20.0;
    const rd = nearestCanvasRoad(bx, bz);
    const bridgeYaw = rd.sample.yaw + Math.PI * 0.5; // local X runs along the road span; local Z across bridge width!
    const deckW = rd.width + 0.9;
    const deckY = rd.y + 0.26;
    const waterY = -0.38;
    const c = Math.cos(bridgeYaw);
    const s = Math.sin(bridgeYaw);
    const bPt = (lx: number, ly: number, lz: number): [number, number, number] => [
      bx + lx * c + lz * s,
      ly,
      bz - lx * s + lz * c,
    ];

    // Central main stone arch (span 8.2m) + two flanking side arches (span 4.0m)
    stone.stoneArch(...bPt(0, waterY + 0.15, 0), 8.2, 2.25, 0.56, deckW + 0.5, 13, "#a89d8c", bridgeYaw);
    for (const side of [-1, 1]) {
      stone.stoneArch(...bPt(side * 7.2, waterY + 0.35, 0), 3.8, 1.55, 0.46, deckW + 0.4, 9, "#9e9383", bridgeYaw);
      // Cutwater river masonry piers between main & side arches (sunk deep into riverbed!)
      stone.box(...bPt(side * 4.65, waterY + 0.65, 0), 1.35, 3.4, deckW + 0.85, "#8c8376", 0, bridgeYaw);
      stone.cyl(...bPt(side * 4.65, waterY + 0.5, (deckW * 0.5 + 0.45)), 0.65, 0.78, 3.1, 3, "#877e71", 0, bridgeYaw);
      stone.cyl(...bPt(side * 4.65, waterY + 0.5, -(deckW * 0.5 + 0.45)), 0.65, 0.78, 3.1, 3, "#877e71", 0, bridgeYaw + Math.PI);
      // Outer abutment retaining wing walls anchored into riverbanks
      stone.box(...bPt(side * 10.6, waterY + 1.15, 0), 3.2, 3.5, deckW + 1.3, "#918779", 0, bridgeYaw);
    }

    // Spandrel stone fascia walls + overhanging deodar deck cornice timbers
    for (const zSide of [-1, 1]) {
      const zOff = zSide * (deckW * 0.5 + 0.12);
      // Crown spandrel band under parapet
      stone.box(...bPt(0, deckY - 0.24, zOff), 22.8, 0.58, 0.52, "#9e9484", 0, bridgeYaw);
      // Arched stone bridge parapet walls (0.86m tall above road deck!) + sandstone coping cap
      stone.box(...bPt(0, deckY + 0.46, zOff), 22.4, 0.84, 0.48, "#a89e8e", 0, bridgeYaw);
      stone.box(...bPt(0, deckY + 0.92, zOff), 22.8, 0.16, 0.62, "#bfb5a2", 0, bridgeYaw);

      // 4 Carved stone bridge piers & wrought-iron warm brass lanterns
      for (const lx of [-10.6, -4.65, 4.65, 10.6]) {
        stone.box(...bPt(lx, deckY + 0.62, zOff), 0.74, 1.24, 0.74, "#b5aa97", 0, bridgeYaw);
        if (Math.abs(lx) < 6) {
          timber.cyl(...bPt(lx, deckY + 1.72, zOff), 0.06, 0.08, 1.05, 6, "#2e2a2e");
          lanternOrbs.push([...bPt(lx, deckY + 2.28, zOff), 0.3, 0.38, 0.3, "#f7ca74"]);
        }
      }

      // Physics rail collider along each bridge parapet so driving/walking is safely guarded!
      const [rx, , rz] = bPt(0, deckY, zOff);
      colliders.push({
        x: rx,
        z: rz,
        hw: 11.2,
        hd: 0.35,
        h: 1.05,
        y: deckY - 0.1,
        yaw: bridgeYaw,
        kind: "rail",
        label: "Nullah Stone Bridge Parapet",
      });
    }
    warmLightPos.push([bx, deckY + 2.6, bz, "#ffca75", 26]);
  }

  // 2B. Upper Forest Cascade Mossy Stone Culvert at (-74, -56)
  {
    const cx = -74;
    const cz = -56;
    const rd = nearestCanvasRoad(cx, cz);
    const culYaw = rd.sample.yaw + Math.PI * 0.5;
    const deckW = rd.width + 1.2;
    stone.stoneArch(cx, 3.25, cz, 5.4, 2.55, 0.55, deckW, 11, "#82857b", culYaw);
    const c = Math.cos(culYaw);
    const s = Math.sin(culYaw);
    for (const side of [-1, 1]) {
      stone.box(cx + side * 3.8 * c, 4.4, cz - side * 3.8 * s, 2.6, 3.8, deckW + 0.6, "#7a7d73", 0, culYaw);
      // Low mossy stone parapets on the forest culvert edges
      const zOff = side * (rd.width * 0.5 + 0.45);
      const px = cx + zOff * s;
      const pz = cz + zOff * c;
      stone.box(px, rd.y + 0.45, pz, 10.2, 0.78, 0.5, "#8c8f83", 0, culYaw);
      colliders.push({ x: px, z: pz, hw: 5.1, hd: 0.35, h: 0.9, y: rd.y, yaw: culYaw, kind: "rail", label: "Forest Culvert Wall" });
    }
  }

  // 2C. Pedestrian Arched Deodar Timber & Stone Footbridge at (-11.0, -3.2)
  {
    const { cx, cz, yaw, halfLen, halfWid, deckBaseY } = FOOTBRIDGE;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const fPt = (across: number, ly: number, along: number): [number, number, number] => [
      cx + across * c - along * s,
      ly,
      cz + across * s + along * c,
    ];
    // Stone bank abutments
    for (const end of [-1, 1]) {
      stone.box(...fPt(0, deckBaseY - 0.65, end * (halfLen - 0.35)), halfWid * 2 + 0.7, 1.55, 1.6, "#968e80", 0, yaw);
    }
    // Arched deodar planks & curved timber handrails
    const planks = 18;
    for (let i = 0; i < planks; i++) {
      const u = ((i + 0.5) / planks) * 2 - 1;
      const along = u * halfLen;
      const arch = 0.42 * (1 - u * u);
      const tilt = Math.atan2(-0.84 * u, halfLen);
      timber.box(...fPt(0, deckBaseY + arch - 0.06, along), halfWid * 2, 0.14, (halfLen * 2) / planks - 0.04, "#8a6245", tilt, yaw);
      if (i % 4 === 1) {
        for (const side of [-1, 1]) {
          timber.cyl(...fPt(side * (halfWid - 0.08), deckBaseY + arch + 0.48, along), 0.06, 0.07, 0.98, 6, "#543b2c");
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let seg = 0; seg < 6; seg++) {
        const u0 = (seg / 6) * 2 - 1;
        const u1 = ((seg + 1) / 6) * 2 - 1;
        const um = (u0 + u1) * 0.5;
        const ym = deckBaseY + 0.42 * (1 - um * um) + 0.92;
        const dy = 0.42 * (1 - u1 * u1) - 0.42 * (1 - u0 * u0);
        const segL = (halfLen * 2) / 6;
        timber.box(
          ...fPt(side * (halfWid - 0.08), ym, um * halfLen),
          0.09,
          0.09,
          segL * 1.04,
          "#634533",
          -Math.atan2(dy, segL),
          yaw,
        );
      }
    }
    // Hanging warm brass lantern on a tall post beside the footbridge
    timber.cyl(...fPt(halfWid + 0.25, deckBaseY + 1.35, -halfLen * 0.65), 0.07, 0.09, 2.8, 6, "#4a3326");
    lanternOrbs.push([...fPt(halfWid + 0.25, deckBaseY + 2.82, -halfLen * 0.65), 0.28, 0.34, 0.28, "#f7c976"]);
  }

  // =========================================================================
  // 3. DISTINCT MULTI-MASS VILLAGE & BAZAAR ARCHITECTURE (14 Unique Buildings!)
  // =========================================================================
  let waterwheelAnchor: [number, number, number, number] = [22, 0.35, 15.2, 0.15];

  const buildingsSpec: BuildingConfig[] = [
    // --- Qissa Bazaar (South & North sides of curved bazaar street, facing inward toward street!) ---
    {
      archetype: "chai_dhaba",
      x: 42,
      z: 52,
      yaw: 0.12, // Faces south onto bazaar entrance, stream & millpond behind!
      w: 9.8,
      d: 7.8,
      floors: 2,
      wallCol: "#e6dac4",
      secondaryWallCol: "#d9c49e",
      roofCol: "#4a5663",
      trimCol: "#2b5e63",
      signIdx: 0, // Chinar Chai Khana
      hangingSign: true,
      label: "Chinar Chai Khana",
      devIdx: 0,
    },
    {
      archetype: "bazaar_shop",
      x: 45,
      z: 78,
      yaw: Math.PI - 0.14, // Faces north onto bazaar street
      w: 8.6,
      d: 8.2,
      floors: 2,
      wallCol: "#d9b78f",
      secondaryWallCol: "#e6d8c0",
      roofCol: "#8a4b3d",
      trimCol: "#6e382b",
      awningCol: "#a84636",
      signIdx: 1, // Kohsar Tandoor
      hangingSign: true,
      label: "Kohsar Tandoor & Bakery",
      devIdx: 1,
    },
    {
      archetype: "bazaar_shop",
      x: 24,
      z: 56,
      yaw: 0.08,
      w: 8.2,
      d: 7.6,
      floors: 2,
      wallCol: "#cbd4be",
      secondaryWallCol: "#e3dac7",
      roofCol: "#594840",
      trimCol: "#2e5752",
      awningCol: "#2b6e6b",
      signIdx: 3, // Potohar Spices
      label: "Potohar Spices & Tea",
      devIdx: 2,
    },
    {
      archetype: "courtyard_haveli",
      x: 24,
      z: 84,
      yaw: Math.PI - 0.05,
      w: 9.6,
      d: 8.4,
      floors: 3,
      wallCol: "#cfa38e",
      secondaryWallCol: "#e8dcc6",
      roofCol: "#455261",
      trimCol: "#692e3b",
      awningCol: "#8a3849",
      signIdx: 4, // Shalimar Kites & Silk
      hangingSign: true,
      label: "Shalimar Silk & Kites Haveli",
      devIdx: 3,
    },
    {
      archetype: "arcane_guild",
      x: 3,
      z: 56,
      yaw: -0.06, // Corner between Bazaar & Village Chinar Chowk!
      w: 9.4,
      d: 8.2,
      floors: 2,
      wallCol: "#dfd4c0",
      secondaryWallCol: "#cfc2ab",
      roofCol: "#3e4b5c",
      trimCol: "#2d4c63",
      signIdx: 6, // Northstar Post
      hangingSign: true,
      label: "Northstar Post & Telegraph Guild",
      devIdx: 4,
    },
    {
      archetype: "bazaar_shop",
      x: 4,
      z: 84,
      yaw: Math.PI + 0.04,
      w: 8.4,
      d: 8.0,
      floors: 2,
      wallCol: "#e3d2af",
      secondaryWallCol: "#d4c3a3",
      roofCol: "#7d493c",
      trimCol: "#29545c",
      awningCol: "#2f6178",
      signIdx: 2, // Margalla Books
      label: "Margalla Books & Prints",
      devIdx: 5,
    },
    {
      archetype: "bazaar_shop",
      x: -16,
      z: 81,
      yaw: Math.PI + 0.16,
      w: 8.8,
      d: 7.8,
      floors: 2,
      wallCol: "#d6bfa2",
      secondaryWallCol: "#e8ddc9",
      roofCol: "#57463e",
      trimCol: "#4a3b59",
      awningCol: "#bf743b",
      signIdx: 5, // Hunza Woodcraft
      hangingSign: true,
      label: "Hunza Woodcraft & Rubab",
      devIdx: 6,
    },
    {
      archetype: "bazaar_shop",
      x: -36,
      z: 77,
      yaw: Math.PI + 0.34,
      w: 8.0,
      d: 7.4,
      floors: 2,
      wallCol: "#e6dbc6",
      secondaryWallCol: "#cfb295",
      roofCol: "#874a3d",
      trimCol: "#34594b",
      awningCol: "#386b58",
      signIdx: 13, // Margalla Bakery
      label: "Margalla Bakery & Halwa",
      devIdx: 7,
    },

    // --- Central Village Chinar Chowk & Millpond Stream Edge ---
    {
      archetype: "courtyard_haveli",
      x: -32,
      z: 44,
      yaw: 1.25, // Overlooks Village Chinar Chowk & Grand Chinar tree!
      w: 9.2,
      d: 8.0,
      floors: 2,
      wallCol: "#e3d6be",
      secondaryWallCol: "#d1be9f",
      roofCol: "#634e44",
      trimCol: "#2e5961",
      signIdx: 15, // Chinar Serai
      label: "Chinar Serai Courtyard Inn",
      devIdx: 8,
    },
    {
      archetype: "watermill",
      x: 22,
      z: 21.5,
      yaw: -0.22, // Front door faces streamside path (+Z), turning waterwheel dips into Millpond (-Z)!
      w: 8.8,
      d: 7.4,
      floors: 2,
      wallCol: "#d6cab6",
      secondaryWallCol: "#bfa88a",
      roofCol: "#524943",
      trimCol: "#4a3b32",
      signIdx: 7, // Nullah Watermill
      label: "Nullah Stone Watermill",
      devIdx: 9,
    },

    // --- West Hillside Terraced Cottages & Stone Gardens ---
    {
      archetype: "hillside_cottage",
      x: -69,
      z: 64,
      yaw: 2.35,
      w: 8.2,
      d: 7.2,
      floors: 1,
      wallCol: "#e3d4ba",
      roofCol: "#6b5246",
      trimCol: "#355e6b",
      label: "Orchard Terrace Cottage",
      devIdx: 10,
    },
    {
      archetype: "hillside_cottage",
      x: -56,
      z: 32,
      yaw: -1.15,
      w: 8.6,
      d: 7.4,
      floors: 2,
      wallCol: "#d8c3a0",
      secondaryWallCol: "#e6dbc7",
      roofCol: "#824b3e",
      trimCol: "#2f5e54",
      label: "Walnut Walk House",
      devIdx: 11,
    },
    {
      archetype: "hillside_cottage",
      x: -96,
      z: 34,
      yaw: 1.38,
      w: 8.4,
      d: 7.4,
      floors: 1,
      wallCol: "#e6dcc8",
      roofCol: "#574a44",
      trimCol: "#6e3d34",
      label: "Upper Deodar Cottage",
      devIdx: 12,
    },
    {
      archetype: "hillside_cottage",
      x: -99,
      z: 2,
      yaw: 1.58,
      w: 8.8,
      d: 7.6,
      floors: 2,
      wallCol: "#cfc9b4",
      secondaryWallCol: "#e3d8c3",
      roofCol: "#78493d",
      trimCol: "#36546b",
      label: "Forest Gate Keeper's House",
      devIdx: 13,
    },
  ];

  for (const b of buildingsSpec) {
    const res = composeVillageBuilding(archCtx, b);
    if (res.waterwheelAnchor) waterwheelAnchor = res.waterwheelAnchor;
  }

  // Overhead catenary wires, brass street lanterns & festive Basant pennants across Qissa Bazaar
  for (const bx of [36, 16, -6, -24]) {
    const rd = nearestCanvasRoad(bx, 68);
    const sp = rd.sample;
    const nx = -sp.tz;
    const nz = sp.tx;
    const wireY = sp.y + 8.2;
    for (let k = -4; k < 4; k++) {
      const f0 = k / 4.5;
      const f1 = (k + 1) / 4.5;
      const s0 = 0.85 * (1 - f0 * f0);
      const s1 = 0.85 * (1 - f1 * f1);
      const mx = sp.x + nx * ((k + 0.5) * 1.65);
      const mz = sp.z + nz * ((k + 0.5) * 1.65);
      const my = wireY - (s0 + s1) * 0.5;
      timber.box(mx, my, mz, 1.72, 0.05, 0.05, "#2b2629", 0, sp.yaw + Math.PI * 0.5, (s0 - s1) * 0.45);
      if (k % 2 === 0) {
        lanternOrbs.push([
          mx,
          my - 0.28,
          mz,
          0.32,
          0.38,
          0.32,
          Math.abs(k) === 2 ? "#e88456" : "#f7ca74",
        ]);
      }
    }
    if (bx === 36 || bx === -6) {
      warmLightPos.push([sp.x, sp.y + 5.8, sp.z, "#ffbf6b", 28]);
    }
  }

  // =========================================================================
  // 4. TERRAIN-CONFORMING DRY-STONE WALLS, GARDENS, PROPS & VILLAGE LIFE
  // =========================================================================
  const dryStoneWalls: Array<Array<[number, number]>> = [
    // Village Chowk & Serai garden terrace walls
    [[-24, 52], [-24, 34], [-18, 22], [-4, 18]],
    [[2, 46], [8, 36], [14, 28]],
    // West hillside cottage garden enclosures (hug the slope seamlessly!)
    [[-82, 54], [-72, 48], [-62, 42]],
    [[-88, 24], [-88, 44], [-78, 50]],
    [[-70, 24], [-64, 14], [-50, 12]],
    [[-92, -10], [-92, 14], [-86, 20]],
    // Streamside retaining embankment by Watermill & Chai Terrace
    [[14, 15.5], [26, 17.5], [38, 22]],
    // East Meadow Overlook dry-stone pasture wall
    [[54, -48], [58, -32], [65, -18]],
  ];

  for (const wallPoly of dryStoneWalls) {
    stone.drapedWall(wallPoly, canvasGround, 1.08, 0.62, "#9c9384", 0.45);
    stone.drapedWall(wallPoly, canvasGround, 1.16, 0.74, "#afa696", -0.96); // projecting coping capstones
    // Terminal stone gate piers with warm clay pots or lantern
    for (const [gx, gz] of [wallPoly[0], wallPoly[wallPoly.length - 1]]) {
      const gy = canvasGround(gx, gz);
      stone.box(gx, gy + 0.68, gz, 0.88, 1.45, 0.88, "#a69c8b", 0, 0.2);
      stone.box(gx, gy + 1.45, gz, 1.04, 0.16, 1.04, "#bdb3a0", 0, 0.2);
    }
  }

  // Forest road terrain-conforming timber guardrails along the steep north bend
  {
    const railPts: Array<[number, number]> = [];
    for (let i = 72; i <= 116; i += 2) {
      const sp = CANVAS_LOOP[i % CANVAS_LOOP.length];
      const nx = -sp.tz;
      const nz = sp.tx;
      railPts.push([sp.x + nx * (sp.width * 0.5 + 0.85), sp.z + nz * (sp.width * 0.5 + 0.85)]);
    }
    for (let i = 0; i < railPts.length; i++) {
      const [px, pz] = railPts[i];
      const py = canvasGround(px, pz);
      timber.cyl(px, py + 0.42, pz, 0.11, 0.13, 0.96, 6, "#573f31");
      if (i < railPts.length - 1) {
        const [nxP, nzP] = railPts[i + 1];
        const nyP = canvasGround(nxP, nzP);
        const segL = Math.hypot(nxP - px, nzP - pz);
        const pitch = -Math.atan2(nyP - py, segL);
        const yaw = Math.atan2(nxP - px, nzP - pz);
        timber.box((px + nxP) * 0.5, (py + nyP) * 0.5 + 0.72, (pz + nzP) * 0.5, 0.1, 0.16, segL * 1.02, "#755540", pitch, yaw);
      }
    }
  }

  // Terraced Kitchen Gardens, Clay Matka Water Pots, Wooden Handcart & Streamside Tea Tables
  // 1. Kitchen garden raised soil beds behind hillside cottages
  for (const [gx, gz, gyaw] of [
    [-78, 38, 0.3],
    [-64, 22, -0.2],
    [-22, 30, 0.1],
  ] as const) {
    const gy = canvasGround(gx, gz);
    for (let row = -1; row <= 1; row++) {
      const rx = gx + Math.cos(gyaw) * row * 1.45;
      const rz = gz - Math.sin(gyaw) * row * 1.45;
      const ry = canvasGround(rx, rz);
      timber.box(rx, ry + 0.14, rz, 1.05, 0.32, 3.8, "#5e4333", 0, gyaw);
      accent.box(rx, ry + 0.28, rz, 0.88, 0.12, 3.6, "#544335", 0, gyaw);
      for (let p = -3; p <= 3; p++) {
        const px = rx + Math.sin(gyaw) * p * 0.48;
        const pz = rz + Math.cos(gyaw) * p * 0.48;
        shrubClusters.push([
          px,
          canvasGround(px, pz) + 0.42,
          pz,
          0.52,
          0.38,
          0.52,
          (p + row) % 2 === 0 ? "#5a8248" : "#d99a3d",
          0,
          0,
          rand() * 6,
        ]);
      }
    }
  }

  // 2. Wooden handcart loaded with clay matka pots & burlap grain sacks in Village Chowk
  {
    const hx = -5.5;
    const hz = 45.5;
    const hy = canvasGround(hx, hz);
    const hyaw = 0.48;
    const c = Math.cos(hyaw);
    const s = Math.sin(hyaw);
    const hPt = (lx: number, ly: number, lz: number): [number, number, number] => [
      hx + lx * c + lz * s,
      hy + ly,
      hz - lx * s + lz * c,
    ];
    timber.box(...hPt(0, 0.72, 0), 1.35, 0.44, 2.15, "#7d553b", 0, hyaw);
    for (const side of [-1, 1]) {
      timber.box(...hPt(side * 0.52, 0.62, 1.48), 0.1, 0.1, 1.1, "#5c3e2c", 0.18, hyaw);
      // Spoked wooden cart wheel
      timber.cyl(...hPt(side * 0.76, 0.46, -0.1), 0.46, 0.46, 0.12, 12, "#4d3426", 0, hyaw, Math.PI * 0.5);
    }
    accent.cyl(...hPt(-0.25, 1.08, -0.35), 0.24, 0.3, 0.48, 8, "#b56548");
    accent.cyl(...hPt(0.28, 1.04, 0.25), 0.28, 0.32, 0.42, 8, "#c9a87a");
  }

  // 3. Streamside outdoor Chai Garden tables & charpai overlooking the Millpond & Bridge!
  for (const [tx, tz, tyaw] of [
    [32, 26, 0.4],
    [36, 30, -0.3],
  ] as const) {
    const ty = canvasGround(tx, tz);
    timber.cyl(tx, ty + 0.74, tz, 0.68, 0.68, 0.1, 10, "#7a543b");
    timber.cyl(tx, ty + 0.38, tz, 0.1, 0.14, 0.74, 6, "#4d3427");
    for (const sOff of [-0.88, 0.88]) {
      timber.cyl(tx + Math.cos(tyaw) * sOff, canvasGround(tx + Math.cos(tyaw) * sOff, tz) + 0.24, tz - Math.sin(tyaw) * sOff, 0.24, 0.24, 0.48, 8, "#694732");
    }
  }
  addCharpai({ timber, accent }, 28, canvasGround(28, 29), 29, -0.35, "#dfd0b4", "#2f6b66");

  // 4. Scenic Stone-Ringed Meadow Overlook Helicopter Landing Circle at (68, -44)
  const padX = 68;
  const padZ = -44;
  const padY = canvasGround(padX, padZ);
  cobble.cyl(padX, padY - 0.06, padZ, 6.4, 6.8, 0.22, 16, "#b8a990");
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sx = padX + Math.cos(a) * 6.8;
    const sz = padZ + Math.sin(a) * 6.8;
    stone.rock(sx, canvasGround(sx, sz) + 0.15, sz, 0.55, 0.32, 0.48, "#9c9486", i * 3.1);
  }
  timber.cyl(padX + 7.4, padY + 1.8, padZ - 2.2, 0.08, 0.1, 3.6, 6, "#543b2c");
  accent.box(padX + 8.1, padY + 3.35, padZ - 2.2, 1.35, 0.42, 0.12, "#c95a3c", 0, 0.2, -0.15); // painted windsock vane
  const helipad = { name: "Kohsar Meadow Overlook", x: padX, z: padZ, y: padY + 0.14, base: padY - 2 };

  // 5. Composed Village Life (Villagers in Pakistani attire grounded strictly on aprons, Chowk & Bridge)
  const villagersSpec: Array<[number, number, number, string, string, boolean?, number?]> = [
    [39.6, 55.2, 0.2, "#e8dec8", "#7a3b32", true, 0.48], // Sipping chai on Chai Dhaba veranda charpai
    [44.2, 55.3, -0.3, "#365e63", "#d49b4b", true, 0.48],
    [41.5, 57.8, 2.8, "#bf7051", "#efe4ce", false, 0],
    [25.5, 60.2, 1.4, "#46586e", "#d45d4a", false, 0],
    [22.0, 78.8, -1.5, "#648f5a", "#f5ebd4", false, 0],
    [6.5, 60.4, 1.6, "#8f4e6d", "#e5a63e", false, 0],
    [-4.2, 78.5, 0.2, "#3d6994", "#e8dec8", false, 0],
    [-18.0, 75.5, -1.4, "#e8dec8", "#2d8f85", false, 0],
    [-11.2, 39.2, 0.8, "#347d65", "#efe4ce", false, 0], // Chatting in Village Chinar Chowk
    [-10.0, 38.6, -2.1, "#d9c6a5", "#89658f", false, 0],
    [-14.2, 33.8, 0.4, "#e5a63e", "#364c5c", true, 0.72], // Seated on Chinar Chabutra stone plinth
    [28.0, 29.0, -0.3, "#efe4ce", "#9c4d7a", true, 0.48], // Seated by Watermill tea garden
    [62.2, 18.5, -1.55, "#426a9c", "#d76a5e", false, 0.28], // Looking out over stream from Stone Arch Bridge!
    [-11.0, -2.8, 0.6, "#786254", "#e8dec8", false, 0.38], // Crossing the Pedestrian Timber Footbridge
  ];
  for (const [vx, vz, vyaw, tc, sc, seat, off] of villagersSpec) {
    placeVillager(villagerParts, vx, vz, vyaw, tc, sc, seat, off);
  }

  // =========================================================================
  // 5. STREAM SHORELINES, CASCADE BOULDER CLUSTERS & LAYERED VEGETATION
  // =========================================================================
  // 5A. Upper Forest Cascade Ledges & Clustered River Boulders (grouped in natural triads, never isolated!)
  for (let i = 4; i < CANVAS_STREAM.length - 4; i += 3) {
    const st = CANVAS_STREAM[i];
    // Skip right under the center roadway of the bridge
    if (Math.hypot(st.x - 66.5, st.z - 20) < 4.5) continue;
    const nx = -st.tz;
    const nz = st.tx;
    const isCascade = st.x < -38;

    for (const side of [-1, 1]) {
      if (!isCascade && rand() > 0.62) continue;
      const bankDist = st.halfWidth * (0.78 + rand() * 0.45);
      const rx = st.x + nx * side * bankDist;
      const rz = st.z + nz * side * bankDist;
      const ry = canvasVisualTerrainGround(rx, rz);
      const sBig = (isCascade ? 1.35 : 0.95) + rand() * 0.75;
      // Anchor boulder + companion medium stone + small river cobble (organic 3-rock grouping!)
      stone.rock(rx, ry + sBig * 0.24, rz, sBig * 1.2, sBig * 0.72, sBig, "#7c827b", i * 3.7 + side);
      stone.rock(
        rx + st.tx * sBig * 0.95,
        ry + sBig * 0.14,
        rz + st.tz * sBig * 0.95,
        sBig * 0.68,
        sBig * 0.45,
        sBig * 0.62,
        "#8c9188",
        i * 5.1,
      );
      stone.rock(
        rx - nx * side * sBig * 0.7,
        st.waterY - 0.08,
        rz - nz * side * sBig * 0.7,
        sBig * 0.45,
        sBig * 0.3,
        sBig * 0.42,
        "#6f7875",
        i * 7.9,
      );
    }

    // Streamside reeds & sedges tucked into wet gravel bends
    for (let r = 0; r < 3; r++) {
      const side = r % 2 === 0 ? 1 : -1;
      const off = st.halfWidth * (0.88 + rand() * 0.38);
      const tx = st.x + nx * side * off + (rand() - 0.5) * 1.8;
      const tz = st.z + nz * side * off + (rand() - 0.5) * 1.8;
      if (Math.hypot(tx - 66.5, tz - 20) < 9) continue;
      const ty = canvasVisualTerrainGround(tx, tz);
      reedTufts.push([
        tx,
        ty + 0.02,
        tz,
        0.85 + rand() * 0.45,
        0.9 + rand() * 0.55,
        0.85 + rand() * 0.45,
        r === 0 ? "#5f7a52" : "#788a58",
        0,
        0,
        rand() * 6.28,
      ]);
    }
  }

  // 5B. Landmark Village Grand Chinars, Streamside Willows & Courtyard Orchard Trees
  // Hero 300-year-old Grand Chinar centerpiece in Village Chinar Chowk!
  placeGrandChinar(treeCtx, -14.2, 35.8, 1.48, ["#35594c", "#587d4e", "#9e8b48"]);

  // Framing Chinars around Bazaar entrances, Bridge approaches & Hillside Cottages
  const chinarPalettes: Array<[string, string, string]> = [
    ["#315449", "#52784c", "#7a9655"], // Lush summer olive-sage
    ["#385748", "#65824d", "#ad8c49"], // Sun-warmed autumn-gold Chinar tips
    ["#2d4f47", "#486e4b", "#6e8c54"], // Cool mountain emerald-olive
  ];
  const villageChinars: Array<[number, number, number, number]> = [
    [54, 60, 1.15, 0],
    [-48, 66, 1.22, 1],
    [-44, 20, 1.18, 0],
    [-74, 10, 1.25, 2],
    [52, 36, 1.08, 1],
    [82, 34, 1.20, 0],
    [84, -8, 1.15, 2],
  ];
  for (const [tx, tz, sc, pIdx] of villageChinars) {
    placeGrandChinar(treeCtx, tx, tz, sc, chinarPalettes[pIdx]);
  }

  // Graceful leaning Streamside Willows & Alders overhanging Chinar Nullah & Millpond
  for (const [wx, wz, wyaw, wsc] of [
    [-26, -10, -0.5, 1.05],
    [4, 11, -2.8, 1.12],
    [35, 8, 0.35, 1.08],
    [54, 23, -2.6, 0.96],
    [82, 21, 0.4, 1.05],
  ] as const) {
    placeStreamsideWillow(treeCtx, wx, wz, wyaw, wsc);
  }

  // Intimate crooked Apricot & Blossom Orchard Trees inside cottage gardens
  for (const [ox, oz, osc, bl] of [
    [-64, 52, 0.95, true],
    [-84, 44, 1.0, false],
    [-88, 14, 0.92, true],
    [-24, 26, 0.96, false],
    [12, 32, 0.88, true],
  ] as const) {
    placeOrchardTree(treeCtx, ox, oz, osc, bl);
  }

  // 5C. Dense Layered Himalayan Deodar Cedar & Chinar Forest (North/North-West Ridge & Framing Flanks)
  const deodarPalettes: Array<[string, string, string]> = [
    ["#254240", "#375c4e", "#527858"],
    ["#223b3d", "#31534a", "#496e55"],
    ["#29453e", "#3d614c", "#5c7d56"],
  ];

  const placedTrees: Array<[number, number, number]> = [[-14.2, 35.8, 7]];
  const tryPlaceForestTree = (fx: number, fz: number, minSpacing: number, isNearCore: boolean) => {
    const rd = nearestCanvasRoad(fx, fz);
    // Keep 5.4m clearance from road edge so low cedar boughs frame the road without blocking 3rd-person driving cameras!
    if (rd.distance < rd.width * 0.5 + 5.4) return;
    const st = nearestCanvasStream(fx, fz);
    if (st.distance < st.halfWidth + 2.4) return;
    if (minFootpathDist(fx, fz) < 2.8) return;
    // Preserve intentional East Meadow Overlook & Helipad negative space!
    if (Math.hypot(fx - 64, fz + 36) < 25) return;
    // Preserve Village & Bazaar clearings
    if (fx > -56 && fx < 54 && fz > 14 && fz < 90) return;

    for (const [px, pz, pr] of placedTrees) {
      if (Math.hypot(fx - px, fz - pz) < Math.max(minSpacing, pr)) return;
    }
    placedTrees.push([fx, fz, minSpacing]);

    if (rand() < 0.24) {
      placeGrandChinar(
        treeCtx,
        fx,
        fz,
        0.95 + rand() * 0.45,
        chinarPalettes[Math.floor(rand() * 3)],
        isNearCore,
      );
    } else {
      const h = 14.5 + rand() * 12.5;
      placeHimalayanDeodar(
        treeCtx,
        fx,
        fz,
        h,
        deodarPalettes[Math.floor(rand() * 3)],
        isNearCore,
      );
    }
  };

  // Dense core north-west & north forest stand (x: -130..65, z: -130..-14)
  for (let i = 0; i < 240; i++) {
    const fx = -128 + rand() * 195;
    const fz = -128 + rand() * 116;
    tryPlaceForestTree(fx, fz, 6.2, Math.abs(fx) < 115 && Math.abs(fz) < 115);
  }
  // Framing outer wooded belt wrapping west, south-west & north-east foothill skirts
  for (let i = 0; i < 190; i++) {
    const a = rand() * Math.PI * 2;
    // Leave SE stream valley vista corridor open toward the mid/far craggy mountain peaks!
    if (Math.cos(a - 0.62) > 0.72) continue;
    const rad = 108 + rand() * 128;
    tryPlaceForestTree(Math.cos(a) * rad, Math.sin(a) * rad, 8.8, false);
  }

  // Understory Shrubs, Woodland Ferns & Natural Olive-Sage Meadow Grass Tufts (ZERO neon spikes!)
  for (let i = 0; i < 720; i++) {
    const gx = -122 + rand() * 244;
    const gz = -118 + rand() * 226;
    const rd = nearestCanvasRoad(gx, gz);
    if (rd.distance < rd.width * 0.5 + 1.2) continue;
    const st = nearestCanvasStream(gx, gz);
    if (st.distance < st.halfWidth + 0.6) continue;
    if (minFootpathDist(gx, gz) < 1.3) continue;
    // Keep paved Bazaar & Village Chowk flagstones clean
    if (gx > -38 && gx < 50 && gz > 50 && gz < 84) continue;
    if (Math.hypot(gx + 12, gz - 37) < 13.5) continue;
    if (Math.hypot(gx - padX, gz - padZ) < 6.8) continue;

    const gy = canvasVisualTerrainGround(gx, gz);
    const inForest = gz < -16 && gx < 52;

    if (inForest && i % 9 === 0) {
      shrubClusters.push([
        gx,
        gy + 0.55,
        gz,
        1.35 + rand() * 0.85,
        0.95 + rand() * 0.55,
        1.35 + rand() * 0.85,
        i % 2 === 0 ? "#3f6349" : "#51734d",
        0,
        0,
        rand() * 6.28,
      ]);
    } else if (inForest && i % 2 === 0) {
      fernTufts.push([
        gx,
        gy + 0.04,
        gz,
        0.85 + rand() * 0.55,
        0.75 + rand() * 0.45,
        0.85 + rand() * 0.55,
        i % 4 === 0 ? "#6e7a48" : "#43664b",
        0,
        0,
        rand() * 6.28,
      ]);
    } else {
      const grassCol = inForest
        ? "#486b4f"
        : i % 5 === 0
          ? "#948f5c" // sun-warmed golden fescue tuft
          : i % 2 === 0
            ? "#688250"
            : "#577349";
      grassTufts.push([
        gx,
        gy + 0.03,
        gz,
        0.75 + rand() * 0.55,
        0.55 + rand() * 0.45,
        0.75 + rand() * 0.55,
        grassCol,
        0,
        0,
        rand() * 6.28,
      ]);
    }
  }

  // =========================================================================
  // 6. HIGH-RESOLUTION CORE VALLEY TERRAIN + OUTER FOOTHILL SKIRT
  // =========================================================================
  const terrainGeo = (() => {
    const paintVertex = (px: number, pz: number, py: number, out: T.Color) => {
      const rd = nearestCanvasRoad(px, pz);
      const st = nearestCanvasStream(px, pz);
      const fp = minFootpathDist(px, pz);
      const patch = vnoise(px, pz, 26);
      const fine = vnoise(px * 1.7, pz * 1.7, 11);

      // Base natural Kazuo Oga olive-sage & warm fescue meadow palette (never neon!)
      if (pz < -18 && px < 56) {
        // Shaded damp forest needle-duff & deep moss floor
        out.set(patch > 0.08 ? "#4a5c43" : "#3d4d3b");
      } else {
        out.set(patch > 0.14 ? "#7d8c56" : patch < -0.14 ? "#566e48" : "#687f4f");
      }

      // Subtle dry golden grass warmth on higher open meadow rises
      if (px > 25 && pz < 15) {
        out.lerp(new T.Color("#8f8a5b"), smooth(2.8, 5.5, py) * 0.36);
      }

      // Worn warm ochre earth along footpaths & roadside verges
      const vergeMix =
        Math.max(
          1 - smooth(rd.width * 0.48, rd.width * 0.5 + 3.4, rd.distance),
          (1 - smooth(0.5, 2.3, fp)) * 0.85,
        );
      if (vergeMix > 0.01) {
        out.lerp(new T.Color(fine > 0 ? "#9e886b" : "#8f7a5e"), vergeMix);
      }

      // Riverbank pebble shelf & submerged golden-slate streambed
      if (st.distance < st.halfWidth + 3.6) {
        const bankMix = 1 - smooth(st.halfWidth + 0.4, st.halfWidth + 3.6, st.distance);
        out.lerp(new T.Color("#8c8370"), bankMix * 0.88);
        if (py < st.waterY + 0.08) {
          out.lerp(new T.Color("#736b5b"), smooth(st.waterY + 0.08, st.waterY - 0.7, py));
        }
      }
    };

    const buildPatch = (size: number, segs: number, holeHalf = 0): T.BufferGeometry => {
      const g = new T.PlaneGeometry(size, size, segs, segs);
      g.rotateX(-Math.PI * 0.5);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      const colors = new Float32Array(pos.count * 3);
      const col = new T.Color();

      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const pz = pos.getZ(i);
        let py = canvasVisualTerrainGround(px, pz);

        // Gently depress terrain right under the road deck so the 0.11m road ribbon NEVER z-fights!
        const rd = nearestCanvasRoad(px, pz);
        const mainBr = Math.hypot(px - 66.5, pz - 20) < 11.5;
        const upBr = Math.hypot(px + 74, pz + 56) < 7.5;
        if (!mainBr && !upBr && rd.distance < rd.width * 0.5 + 1.8) {
          const sub = 1 - smooth(rd.width * 0.36, rd.width * 0.5 + 1.8, rd.distance);
          py -= 0.16 * sub;
        }
        if (holeHalf > 0 && Math.abs(px) < holeHalf && Math.abs(pz) < holeHalf) {
          py -= 0.35; // Tuck inner skirt seam cleanly underneath high-res core border!
        }

        pos.setY(i, py);
        uv.setXY(i, px * 0.052, pz * 0.052);
        paintVertex(px, pz, py, col);
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      g.computeVertexNormals();
      return g;
    };

    // 1.43m precision core mesh (310x310m, 216x216 cells) + outer foothill basin skirt
    const core = buildPatch(310, 216, 0);
    const outer = buildPatch(1150, 96, 146);
    const merged = mergeGeometries([core, outer], false)!;
    core.dispose();
    outer.dispose();
    merged.computeBoundingSphere();
    return merged;
  })();

  // =========================================================================
  // 7. FLOWING MEANDERING STREAM & MILLPOND RIBBON MESH
  // =========================================================================
  const waterGeo = (() => {
    const verts: number[] = [];
    const uvs: number[] = [];
    const depths: number[] = [];
    const slopes: number[] = [];
    const idxs: number[] = [];
    const crossSegs = 12;
    let flowDist = 0;

    for (let i = 0; i < CANVAS_STREAM.length; i++) {
      const s = CANVAS_STREAM[i];
      if (i > 0) {
        const prev = CANVAS_STREAM[i - 1];
        flowDist += Math.hypot(s.x - prev.x, s.z - prev.z);
      }
      const next = CANVAS_STREAM[Math.min(CANVAS_STREAM.length - 1, i + 1)];
      const prev = CANVAS_STREAM[Math.max(0, i - 1)];
      const segD = Math.hypot(next.x - prev.x, next.z - prev.z) || 1;
      const dropRate = Math.max(0, (prev.waterY - next.waterY) / segD);

      const nx = -s.tz;
      const nz = s.tx;
      const span = s.halfWidth + 1.15;

      for (let c = 0; c <= crossSegs; c++) {
        const u = c / crossSegs;
        const off = (u * 2 - 1) * span;
        const px = s.x + nx * off;
        const pz = s.z + nz * off;
        const bedY = canvasVisualTerrainGround(px, pz);
        const wDepth = Math.max(0, s.waterY - bedY);

        verts.push(px, s.waterY, pz);
        uvs.push(u, flowDist * 0.14);
        depths.push(wDepth);
        slopes.push(dropRate);
      }

      if (i > 0) {
        const stride = crossSegs + 1;
        const currBase = i * stride;
        const prevBase = (i - 1) * stride;
        for (let c = 0; c < crossSegs; c++) {
          idxs.push(prevBase + c, currBase + c, currBase + c + 1);
          idxs.push(prevBase + c, currBase + c + 1, prevBase + c + 1);
        }
      }
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute("aDepth", new T.Float32BufferAttribute(depths, 1));
    g.setAttribute("aSlope", new T.Float32BufferAttribute(slopes, 1));
    g.setIndex(idxs);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  })();

  const mountainGeo = buildLayeredMountainBackdrop();

  return {
    plasterGeo: plaster.finish(),
    timberGeo: timber.finish(),
    shingleGeo: shingles.finish(),
    stoneGeo: stone.finish(),
    cobbleGeo: cobble.finish(),
    barkGeo: bark.finish(),
    accentGeo: accent.finish(),
    windowGeo: windows.finish(),
    signGeo: signs.finish(),
    terrainGeo,
    mountainGeo,
    waterGeo,
    chinarLeafs,
    willowLeafs,
    deodarShelves,
    shrubClusters,
    grassTufts,
    fernTufts,
    reedTufts,
    lanternOrbs,
    villagerParts,
    waterwheelAnchor,
    warmLightPos,
    helipad,
    colliders,
    developerBuildings,
  };
}
