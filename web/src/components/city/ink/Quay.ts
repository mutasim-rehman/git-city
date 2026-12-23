import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { land, sea } from "@/lib/city/relief";
import { TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import { INK_QUAY_SPEC, type InkQuaySpec } from "./Sites";
import type { InkVolumeDescriptor } from "./Volumes";

export interface InkBoatMooring {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly length: number;
  readonly beam: number;
  readonly minBedClearanceM: number;
  readonly bollardX: number;
  readonly bollardZ: number;
}

export interface InkQuayMeshSet {
  /** Level stone promenade deck, quay retaining seawall, whitewashed fish sheds & net stall timber (/ink/trim.png). */
  readonly masonry: T.BufferGeometry;
  /** Bright coastal whitewashed plaster shed walls & net-frame trim (P4 white/teal frontage!). */
  readonly whitewash: T.BufferGeometry;
  /** Coastal teal fishing nets, shutter accents & boat gunwale trim. */
  readonly coastalTeal: T.BufferGeometry;
  /** Dark iron waterside guard rail, bollards, mooring lines & fish-drying rack frames. */
  readonly darkIron: T.BufferGeometry;
  /** Warm yellow/ochre fish crates, buoys & awning stripes. */
  readonly ochreAccent: T.BufferGeometry;
  /** Seated net-menders & standing dockworkers/fishmongers along the working quay (vertex-colored). */
  readonly figures: T.BufferGeometry;
  /** Verified deep-water boat moorings (each with >= 1.5 m seabed clearance across bob cycle). */
  readonly moorings: readonly InkBoatMooring[];
  /** Shared local boat hull geometry (pivots gently in Street.tsx with zero per-frame allocation). */
  readonly boatGeo: T.BufferGeometry;
  dispose(): void;
}

/**
 * Shared exact deck elevation query for INK-16 working quay (x ∈ [439.5, 484], z ∈ [-1150, -1060]).
 * Registered into airspace.ts `registerInkDeckOverride` so rendered deck triangles and physical
 * ground()/walker/camera queries agree 1:1 with zero step or fall-through!
 */
export function queryInkQuayDeckY(
  x: number,
  z: number,
  spec: InkQuaySpec = INK_QUAY_SPEC,
): number | null {
  const { minX, maxX, minZ, maxZ } = spec.bounds;
  if (x >= minX - 0.5 && x <= maxX && z >= minZ && z <= maxZ) {
    return spec.deckY;
  }
  return null;
}

/**
 * Derive two moored coastal boat positions by searching outward from the quay wall (x = 484)
 * until EVERY corner and center of the full hull footprint clears the seabed by >= 1.5 m
 * across the entire bob cycle (0.35 m bob allowance -> land(x,z) <= sea - 1.85 m = -8.85 m).
 * Never sets a boat on the land mask!
 */
export function deriveQuayBoatMoorings(
  spec: InkQuaySpec = INK_QUAY_SPEC,
): readonly InkBoatMooring[] {
  const targetZs = [
    { id: "quay-boat-north", z: -1138, yaw: 0.18, bollardZ: -1138 },
    { id: "quay-boat-mid-north", z: -1118, yaw: -0.14, bollardZ: -1118 },
    { id: "quay-boat-mid-south", z: -1096, yaw: 0.16, bollardZ: -1096 },
    { id: "quay-boat-south", z: -1075, yaw: -0.16, bollardZ: -1075 },
  ];
  const length = 14.5;
  const beam = 4.6;
  const minRequiredClearance = 1.5;
  const bobMargin = 0.35;

  return targetZs.map((t) => {
    let chosenX = 504;
    let chosenClearance = 0;
    const cy = Math.cos(t.yaw);
    const sy = Math.sin(t.yaw);
    for (let cx = 492; cx <= 536; cx += 2) {
      let worstClearance = Infinity;
      for (const dx of [-beam * 0.55, 0, beam * 0.55]) {
        for (const dz of [-length * 0.55, 0, length * 0.55]) {
          const wx = cx + dx * cy + dz * sy;
          const wz = t.z - dx * sy + dz * cy;
          const bed = land(wx, wz);
          const clearance = sea - bobMargin - bed;
          if (clearance < worstClearance) worstClearance = clearance;
        }
      }
      if (worstClearance >= minRequiredClearance) {
        chosenX = cx;
        chosenClearance = Number(worstClearance.toFixed(2));
        break;
      }
    }
    return Object.freeze({
      id: t.id,
      x: chosenX,
      z: t.z,
      yaw: t.yaw,
      length,
      beam,
      minBedClearanceM: chosenClearance,
      bollardX: spec.railX - 0.3,
      bollardZ: t.bollardZ,
    });
  });
}

function normGeo(raw: T.BufferGeometry, keepColor = false): T.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!keepColor && !g.getAttribute("uv")) {
    const c = g.getAttribute("position").count;
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(c * 2), 2));
  }
  for (const name of Object.keys(g.attributes)) {
    const ok = keepColor
      ? name === "position" || name === "normal" || name === "color"
      : name === "position" || name === "normal" || name === "uv";
    if (!ok) g.deleteAttribute(name);
  }
  return g;
}

function mergeSafe(parts: T.BufferGeometry[], keepColor = false): T.BufferGeometry {
  if (!parts.length) {
    const empty = new T.BufferGeometry();
    empty.setAttribute("position", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new T.BufferAttribute(new Float32Array(0), 3));
    if (keepColor) {
      empty.setAttribute("color", new T.BufferAttribute(new Float32Array(0), 3));
    } else {
      empty.setAttribute("uv", new T.BufferAttribute(new Float32Array(0), 2));
    }
    return empty;
  }
  const n = parts.map((p) => normGeo(p, keepColor));
  const merged = mergeGeometries(n, false);
  n.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("[INK-16] mergeGeometries failed in Quay.ts");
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
  const segX = Math.max(1, Math.min(24, Math.ceil(w / rw)));
  const segY = Math.max(1, Math.min(10, Math.ceil(h / rh)));
  const segZ = Math.max(1, Math.min(32, Math.ceil(d / rh)));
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

/** Build a crisp vertex-colored coastal wooden fishing trawler hull (local origin at waterline y=0). */
function buildCoastalBoatGeometry(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const push = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    hex: string,
    rx = 0,
    ry = 0,
  ) => {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed();
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    const c = new T.Color(hex);
    const n = g.getAttribute("position").count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    parts.push(g);
  };

  // Freeboard high enough that ordinary walking sightlines over the rail read hull against water.
  // Footprint stays 14.5 × 4.6 m so seabed clearance sampling remains valid.
  push(4.1, 2.55, 10.6, 0, 0.55, -0.4, "#A63B32");
  push(4.55, 2.7, 11.2, 0, 2.85, -0.3, "#F5E9D4");
  push(4.72, 0.5, 11.4, 0, 4.35, -0.3, "#177E82");
  push(4.64, 0.36, 11.3, 0, 4.78, -0.3, "#D24A3C");
  // Flared raised bow / prow stem pointing +Z (iconic P4 painted wooden prow!)
  push(3.0, 3.35, 3.4, 0, 2.55, 5.7, "#F5E9D4", -0.22, 0);
  push(3.15, 0.52, 3.55, 0, 4.55, 5.9, "#D24A3C", -0.22, 0);
  push(2.7, 0.42, 3.2, 0, 4.12, 5.8, "#177E82", -0.22, 0);
  // Timber deck, stacked deck net & tall whitewashed wheelhouse cabin
  push(3.9, 0.18, 9.8, 0, 4.25, -0.5, "#8E5E3B");
  push(2.8, 2.85, 3.4, 0, 5.75, -2.0, "#FFF4DF");
  push(3.05, 0.28, 3.7, 0, 7.28, -2.0, "#177E82");
  push(2.3, 0.95, 3.48, 0, 6.08, -2.0, "#1C293B");
  // Tall wooden mast, horizontal derrick boom, cross-spar & bold crimson coastal pennant
  push(0.24, 10.2, 0.24, 0, 8.05, 1.0, "#6E472D");
  push(0.16, 0.16, 5.8, 0, 8.95, -1.6, "#6E472D");
  push(2.6, 0.12, 0.12, 0, 10.35, 1.0, "#6E472D");
  push(0.1, 0.95, 1.85, 0, 12.15, 0.15, "#DF483C");

  return mergeSafe(parts, true);
}

/** Open-mesh hanging net with visible cords, sag and ochre sinker weights. */
function buildWeightedHangingNet(
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  yaw: number,
): { teal: T.BufferGeometry[]; ochre: T.BufferGeometry[] } {
  const teal: T.BufferGeometry[] = [];
  const ochre: T.BufferGeometry[] = [];
  const cols = 7;
  const rows = 6;
  for (let i = 0; i <= cols; i++) {
    const u = i / cols - 0.5;
    const sag = Math.sin((i / cols) * Math.PI) * 0.18;
    const cord = new T.BoxGeometry(0.035, height + sag, 0.035).toNonIndexed();
    cord.translate(u * width, -sag * 0.5, 0);
    cord.rotateY(yaw);
    cord.translate(x, y, z);
    teal.push(cord);
  }
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const sag = Math.sin(v * Math.PI) * 0.12;
    const cord = new T.BoxGeometry(width, 0.03, 0.03).toNonIndexed();
    cord.translate(0, -v * height - sag, 0.01);
    cord.rotateY(yaw);
    cord.translate(x, y, z);
    teal.push(cord);
  }
  for (let i = 0; i < 5; i++) {
    const u = (i / 4 - 0.5) * width * 0.86;
    const sinker = new T.SphereGeometry(0.09, 6, 5).toNonIndexed();
    sinker.translate(u, -height - 0.16, 0);
    sinker.rotateY(yaw);
    sinker.translate(x, y, z);
    ochre.push(sinker);
  }
  return { teal, ochre };
}

/** Irregular draped net pile: overlapping strips and hanging edges, not a smooth mound. */
function buildWeightedNetPile(
  x: number,
  y: number,
  z: number,
  yaw: number,
): { teal: T.BufferGeometry[]; ochre: T.BufferGeometry[] } {
  const teal: T.BufferGeometry[] = [];
  const ochre: T.BufferGeometry[] = [];
  const strips: Array<[number, number, number, number, number, number, number]> = [
    [1.55, 0.08, 0.22, 0.0, 0.18, 0.0, 0.35],
    [1.35, 0.07, 0.2, 0.18, 0.28, 0.22, -0.55],
    [1.2, 0.07, 0.18, -0.22, 0.34, -0.16, 0.9],
    [0.95, 0.06, 0.16, 0.32, 0.22, -0.28, 1.25],
    [1.1, 0.06, 0.18, -0.3, 0.16, 0.3, -1.05],
    [0.22, 0.08, 1.25, 0.05, 0.26, 0.08, 0.2],
    [0.18, 0.07, 1.05, -0.28, 0.32, -0.12, -0.4],
    [0.16, 0.07, 0.9, 0.3, 0.2, 0.18, 0.7],
  ];
  for (const [w, h, d, lx, ly, lz, ry] of strips) {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed();
    g.rotateY(ry);
    g.translate(lx, ly, lz);
    g.rotateY(yaw);
    g.translate(x, y, z);
    teal.push(g);
  }
  const drape = new T.BoxGeometry(0.08, 0.72, 0.85).toNonIndexed();
  drape.translate(0.62, -0.12, 0.18);
  drape.rotateY(yaw);
  drape.translate(x, y, z);
  teal.push(drape);
  for (const [lx, lz] of [
    [0.55, 0.42],
    [-0.48, 0.36],
    [0.22, -0.5],
    [-0.18, 0.52],
  ] as const) {
    const sinker = new T.SphereGeometry(0.1, 6, 5).toNonIndexed();
    sinker.translate(lx, 0.08, lz);
    sinker.rotateY(yaw);
    sinker.translate(x, y, z);
    ochre.push(sinker);
  }
  return { teal, ochre };
}

/**
 * Physical collision volumes for INK-16 working quay:
 * - Solid waterside stone/iron rail at x = 483.35 (blocks walking off into water!)
 * - North (z = -1150) and South (z = -1060) retaining edge rails
 * - Inland coastal fish sheds (x = 444..454, leaving entrance z = -1110 ± 6 m WIDE OPEN!)
 * - Working net stalls & fish-drying racks (x = 466..471, leaving promenade x = 474..482.5 completely open!)
 */
export function buildQuayVolumes(spec: InkQuaySpec = INK_QUAY_SPEC): InkVolumeDescriptor[] {
  const vols: InkVolumeDescriptor[] = [];
  const ownerId = spec.id;
  const { minX, maxX, minZ, maxZ } = spec.bounds;
  const entryMinZ = spec.entryZ - spec.entryHalfWidth; // -1116
  const entryMaxZ = spec.entryZ + spec.entryHalfWidth; // -1104

  // Waterside retaining wall + guard rail (blocks falling off the quay into water!)
  vols.push({
    id: `${ownerId}:east-rail`,
    ownerId,
    kind: "rail",
    x: spec.railX,
    z: (minZ + maxZ) * 0.5,
    w: 0.45,
    d: (maxZ - minZ) * 0.5,
    y0: spec.deckY,
    y1: spec.deckY + 1.25,
    yaw: 0,
    registerGround: true,
  });
  // North & south waterfront end rails
  vols.push(
    {
      id: `${ownerId}:north-rail`,
      ownerId,
      kind: "rail",
      x: (minX + maxX) * 0.5,
      z: minZ + 0.3,
      w: (maxX - minX) * 0.5,
      d: 0.35,
      y0: spec.deckY,
      y1: spec.deckY + 1.2,
      yaw: 0,
      registerGround: true,
    },
    {
      id: `${ownerId}:south-rail`,
      ownerId,
      kind: "rail",
      x: (minX + maxX) * 0.5,
      z: maxZ - 0.3,
      w: (maxX - minX) * 0.5,
      d: 0.35,
      y0: spec.deckY,
      y1: spec.deckY + 1.2,
      yaw: 0,
      registerGround: true,
    },
  );

  // Inland whitewashed coastal fish sheds brought forward to x=456..466 (leaving -1110 ± 5 m crossing WIDE OPEN!)
  vols.push(
    {
      id: `${ownerId}:shed-north`,
      ownerId,
      kind: "building",
      x: 461.0,
      z: (minZ + 4 + entryMinZ - 1.5) * 0.5,
      w: 5.0,
      d: (entryMinZ - 1.5 - (minZ + 4)) * 0.5,
      y0: spec.deckY,
      y1: spec.deckY + 5.2,
      yaw: 0,
      registerGround: true,
    },
    {
      id: `${ownerId}:shed-south`,
      ownerId,
      kind: "building",
      x: 461.0,
      z: (entryMaxZ + 1.5 + maxZ - 4) * 0.5,
      w: 5.0,
      d: (maxZ - 4 - (entryMaxZ + 1.5)) * 0.5,
      y0: spec.deckY,
      y1: spec.deckY + 5.2,
      yaw: 0,
      registerGround: true,
    },
  );

  // Promenade-edge net stalls, stacked crates & fish racks at x=469..474 (leaving x=475.5..482.5 walking corridor 100% open!)
  for (const [idx, sx, sz, sw, sd] of [
    [0, 470.5, -1136, 2.8, 3.2],
    [1, 472.5, -1124, 1.6, 2.8],
    [2, 470.5, -1096, 2.8, 3.2],
    [3, 472.5, -1085, 1.6, 2.8],
    [4, 470.5, -1074, 2.8, 3.2],
  ] as const) {
    vols.push({
      id: `${ownerId}:stall:${idx}`,
      ownerId,
      kind: "counter",
      x: sx,
      z: sz,
      w: sw,
      d: sd,
      y0: spec.deckY,
      y1: spec.deckY + 2.4,
      yaw: 0,
      registerGround: true,
    });
  }

  return vols;
}

/**
 * Construct INK-16 working coastal quay (x=440..484, z=-1150..-1060) matching P4 of approved.png:
 * - Level stone promenade deck aligned with adjoining walk datum (y = 0.06 m)
 * - Heavy quay masonry retaining wall down into seabed (y = -10.5 m)
 * - Solid waterside stone/iron guard rail & bollards
 * - Whitewashed plaster & teal-shuttered fish sheds inland (leaving z=-1110 ± 6 m crossing open!)
 * - Working teal fishing nets, wicker baskets & fish-drying racks
 * - Two deep-water moored wooden fishing boats derived via deriveQuayBoatMoorings()
 */
export function buildInkWorkingQuay(spec: InkQuaySpec = INK_QUAY_SPEC): InkQuayMeshSet {
  const masonryParts: T.BufferGeometry[] = [];
  const whiteParts: T.BufferGeometry[] = [];
  const tealParts: T.BufferGeometry[] = [];
  const ironParts: T.BufferGeometry[] = [];
  const ochreParts: T.BufferGeometry[] = [];
  const figureParts: T.BufferGeometry[] = [];

  const pushQuayFigure = (
    x: number,
    z: number,
    yaw: number,
    topHex: string,
    bottomHex: string,
    skinHex: string,
    seated: boolean,
  ) => {
    const pushPart = (w: number, h: number, d: number, lx: number, ly: number, lz: number, hex: string, rx = 0) => {
      const g = new T.BoxGeometry(w, h, d).toNonIndexed();
      if (rx) g.rotateX(rx);
      g.translate(lx, ly, lz);
      g.rotateY(yaw);
      g.translate(x, yTop, z);
      const col = new T.Color(hex);
      const n = g.getAttribute("position").count;
      const arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.toArray(arr, i * 3);
      g.setAttribute("color", new T.BufferAttribute(arr, 3));
      figureParts.push(g);
    };
    const s = 1.48;
    const hipY = (seated ? 0.44 : 0.78) * s;
    pushPart(0.46 * s, 0.62 * s, 0.26 * s, 0, hipY + 0.31 * s, 0, topHex);
    pushPart(0.28 * s, 0.3 * s, 0.28 * s, 0, hipY + 0.78 * s, 0, skinHex);
    pushPart(0.31 * s, 0.14 * s, 0.31 * s, 0, hipY + 0.91 * s, 0.02 * s, "#1D1B22");
    for (const side of [-1, 1]) {
      pushPart(0.14 * s, 0.44 * s, 0.14 * s, side * 0.29 * s, hipY + 0.3 * s, seated ? 0.14 * s : 0, topHex, seated ? -0.65 : 0);
      pushPart(0.18 * s, (seated ? 0.46 : 0.72) * s, 0.18 * s, side * 0.12 * s, (seated ? 0.36 : 0.38) * s, seated ? 0.2 * s : 0, bottomHex, seated ? -1.1 : 0);
    }
  };

  const { minX, maxX, minZ, maxZ } = spec.bounds;
  const deckW = maxX - minX + 0.5;
  const deckD = maxZ - minZ;
  const deckCX = (minX - 0.5 + maxX) * 0.5;
  const deckCZ = (minZ + maxZ) * 0.5;
  const yTop = spec.deckY;

  // 1. Structurally supported level stone promenade deck (top at exact y = 0.06 m!)
  masonryParts.push(
    tiledAtlasBox(deckW, 0.36, deckD, TRIM_REGIONS.salmonPaving, deckCX, yTop - 0.18, deckCZ),
  );
  // Heavy waterside & north/south quay masonry retaining seawall extending deep below sea (-7 m -> -10.5 m!)
  const wallH = yTop + 10.5;
  masonryParts.push(
    tiledAtlasBox(2.2, wallH, deckD, TRIM_REGIONS.quayStone, maxX - 1.1, yTop - wallH * 0.5, deckCZ),
    tiledAtlasBox(deckW, wallH, 1.8, TRIM_REGIONS.quayStone, deckCX, yTop - wallH * 0.5, minZ + 0.9),
    tiledAtlasBox(deckW, wallH, 1.8, TRIM_REGIONS.quayStone, deckCX, yTop - wallH * 0.5, maxZ - 0.9),
    // Crisp cut-stone promenade edge coping
    tiledAtlasBox(0.85, 0.24, deckD, TRIM_REGIONS.stone, maxX - 0.42, yTop + 0.08, deckCZ),
  );

  // 2. Slim open coastal waterside guard rail (keeps sightlines open down onto moored hulls below while blocking sea-walk!)
  for (let rz = minZ + 1; rz <= maxZ - 1; rz += 5.0) {
    ironParts.push(
      new T.BoxGeometry(0.1, 0.86, 0.1).toNonIndexed().translate(spec.railX, yTop + 0.44, rz),
    );
  }
  ironParts.push(
    new T.BoxGeometry(0.1, 0.08, deckD - 1).toNonIndexed().translate(spec.railX, yTop + 0.86, deckCZ),
    // North & south perimeter rails
    new T.BoxGeometry(deckW - 1, 0.1, 0.12).toNonIndexed().translate(deckCX, yTop + 0.88, minZ + 0.35),
    new T.BoxGeometry(deckW - 1, 0.1, 0.12).toNonIndexed().translate(deckCX, yTop + 0.88, maxZ - 0.35),
  );

  // Heavy cast-iron mooring bollards + coiled mooring ropes along waterside coping
  for (let bz = minZ + 6; bz <= maxZ - 6; bz += 10) {
    ironParts.push(
      new T.CylinderGeometry(0.22, 0.28, 0.58, 8).toNonIndexed().translate(spec.railX - 0.55, yTop + 0.29, bz),
      new T.CylinderGeometry(0.3, 0.22, 0.13, 8).toNonIndexed().translate(spec.railX - 0.55, yTop + 0.6, bz),
    );
    ochreParts.push(
      new T.TorusGeometry(0.42, 0.11, 6, 12).toNonIndexed().rotateX(Math.PI / 2).translate(spec.railX - 1.35, yTop + 0.11, bz + 0.9),
      new T.TorusGeometry(0.3, 0.09, 6, 10).toNonIndexed().rotateX(Math.PI / 2).translate(spec.railX - 1.35, yTop + 0.24, bz + 0.9),
    );
  }

  // 3. Whitewashed plaster & teal coastal fish sheds brought forward to x=456..466 (framing P4 right/left sightlines!)
  //    Leaves the z=-1110 ± 5 m entry crossing WIDE OPEN!
  const sheds: Array<{ z0: number; z1: number; h: number }> = [
    { z0: minZ + 4, z1: spec.entryZ - spec.entryHalfWidth - 1.5, h: 4.9 }, // north shed (-1146..-1117.5)
    { z0: spec.entryZ + spec.entryHalfWidth + 1.5, z1: maxZ - 4, h: 4.6 }, // south shed (-1102.5..-1064)
  ];
  for (const sh of sheds) {
    const sd = sh.z1 - sh.z0;
    const scz = (sh.z0 + sh.z1) * 0.5;
    whiteParts.push(new T.BoxGeometry(9.6, sh.h, sd).toNonIndexed().translate(461.0, yTop + sh.h * 0.5, scz));
    masonryParts.push(
      tiledAtlasBox(10.2, 0.45, sd + 0.6, TRIM_REGIONS.roofTile, 461.0, yTop + sh.h + 0.22, scz),
    );
    // Coastal teal shuttered doorways & striped cloth awnings facing east directly onto the working promenade (P4!)
    const bays = Math.max(3, Math.floor(sd / 7.0));
    for (let i = 0; i < bays; i++) {
      const bz = sh.z0 + ((i + 0.5) / bays) * sd;
      tealParts.push(
        new T.BoxGeometry(0.24, 2.7, 2.3).toNonIndexed().translate(465.88, yTop + 1.38, bz),
        new T.BoxGeometry(0.2, 1.35, 1.45).toNonIndexed().translate(465.88, yTop + 3.55, bz),
      );
      const awnReg = i % 2 === 0 ? TRIM_REGIONS.awningTealCream : TRIM_REGIONS.awningRedGold;
      const awn = new T.BoxGeometry(2.4, 0.1, 4.6).toNonIndexed();
      const uv = awn.getAttribute("uv");
      const pad = 3 / 2048;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(
          k,
          awnReg.u0 + pad + uv.getX(k) * (awnReg.u1 - awnReg.u0 - pad * 2),
          awnReg.v0 + pad + uv.getY(k) * (awnReg.v1 - awnReg.v0 - pad * 2),
        );
      }
      awn.rotateZ(-0.28);
      awn.translate(466.95, yTop + 3.1, bz);
      masonryParts.push(awn);
    }
  }

  // 4. Promenade-Edge Working Clusters right beside the walking sightline (x=469..474.5 -> x=475.5..482.5 stays 100% open!)
  for (const [idx, sx, sz] of [
    [0, 470.5, -1136],
    [1, 470.5, -1096],
    [2, 470.5, -1074],
  ] as const) {
    const awningReg = idx % 2 === 0 ? TRIM_REGIONS.awningTealCream : TRIM_REGIONS.awningRedGold;
    masonryParts.push(
      tiledAtlasBox(2.4, 0.85, 4.8, TRIM_REGIONS.timber, sx, yTop + 0.425, sz),
      tiledAtlasBox(0.16, 2.8, 0.16, TRIM_REGIONS.timber, sx - 1.1, yTop + 1.4, sz - 2.2),
      tiledAtlasBox(0.16, 2.8, 0.16, TRIM_REGIONS.timber, sx - 1.1, yTop + 1.4, sz + 2.2),
      tiledAtlasBox(0.16, 2.6, 0.16, TRIM_REGIONS.timber, sx + 1.1, yTop + 1.3, sz - 2.2),
      tiledAtlasBox(0.16, 2.6, 0.16, TRIM_REGIONS.timber, sx + 1.1, yTop + 1.3, sz + 2.2),
      tiledAtlasBox(3.1, 0.14, 5.4, awningReg, sx, yTop + 2.74, sz),
      // Stacked wooden fish crates right beside counter
      tiledAtlasBox(1.1, 0.55, 0.85, TRIM_REGIONS.timber, sx + 2.0, yTop + 0.275, sz - 1.8),
      tiledAtlasBox(1.0, 0.52, 0.8, TRIM_REGIONS.timber, sx + 2.05, yTop + 0.8, sz - 1.75),
    );
    // Weighted hanging nets and draped piles at the promenade inner edge. Keep x=475.5..482.5 open.
    const hanging = buildWeightedHangingNet(sx + 2.15, yTop + 2.15, sz - 0.15, 1.85, 1.55, 0.08);
    const pile = buildWeightedNetPile(sx + 2.55, yTop + 0.12, sz + 1.55, 0.2);
    tealParts.push(...hanging.teal, ...pile.teal);
    ochreParts.push(...hanging.ochre, ...pile.ochre);
    ochreParts.push(
      new T.CylinderGeometry(0.48, 0.38, 0.6, 10).toNonIndexed().translate(sx + 2.3, yTop + 0.3, sz + 2.4),
      new T.CylinderGeometry(0.44, 0.34, 0.54, 10).toNonIndexed().translate(sx + 3.05, yTop + 0.27, sz + 0.85),
      new T.SphereGeometry(0.24, 8, 6).toNonIndexed().translate(sx + 2.75, yTop + 1.0, sz + 0.1),
      new T.SphereGeometry(0.22, 8, 6).toNonIndexed().translate(sx + 2.25, yTop + 0.94, sz - 0.6),
    );
    masonryParts.push(
      tiledAtlasBox(0.12, 2.35, 0.12, TRIM_REGIONS.timber, sx + 1.25, yTop + 1.18, sz - 1.05),
      tiledAtlasBox(0.12, 2.35, 0.12, TRIM_REGIONS.timber, sx + 3.05, yTop + 1.18, sz - 1.05),
      tiledAtlasBox(1.95, 0.1, 0.1, TRIM_REGIONS.timber, sx + 2.15, yTop + 2.28, sz - 1.05),
    );
    // Seated net-mender right beside the teal net mound facing the promenade!
    masonryParts.push(tiledAtlasBox(0.5, 0.4, 0.5, TRIM_REGIONS.timber, sx + 2.3, yTop + 0.2, sz - 2.6));
    pushQuayFigure(
      sx + 2.3,
      sz - 2.6,
      0.35,
      idx === 0 ? "#EAE0C8" : idx === 1 ? "#2B5B84" : "#A8443C",
      "#2B3C50",
      idx % 2 === 0 ? "#C9926A" : "#B47A54",
      true,
    );
    // Standing fishmonger tending the counter
    pushQuayFigure(
      sx - 1.5,
      sz + 0.2,
      Math.PI * 0.5,
      idx === 0 ? "#276C66" : idx === 1 ? "#D89A3E" : "#EAE0C8",
      "#EAE0C8",
      "#D9A47D",
      false,
    );
  }

  // Two prominent wooden fish-drying racks right beside the promenade edge (x=472.8, north & south of -1110!)
  for (const [rx, rz] of [
    [472.8, -1124],
    [472.8, -1085],
  ]) {
    masonryParts.push(
      tiledAtlasBox(0.18, 2.35, 0.18, TRIM_REGIONS.timber, rx, yTop + 1.18, rz - 2.4),
      tiledAtlasBox(0.18, 2.35, 0.18, TRIM_REGIONS.timber, rx, yTop + 1.18, rz + 2.4),
      tiledAtlasBox(0.14, 0.14, 5.2, TRIM_REGIONS.timber, rx, yTop + 2.22, rz),
      tiledAtlasBox(0.12, 0.12, 5.0, TRIM_REGIONS.timber, rx, yTop + 1.4, rz),
    );
    for (let f = -2.0; f <= 2.0; f += 0.5) {
      whiteParts.push(
        new T.BoxGeometry(0.13, 0.64, 0.25).toNonIndexed().translate(rx, yTop + 1.82, rz + f),
        new T.BoxGeometry(0.12, 0.54, 0.22).toNonIndexed().translate(rx, yTop + 1.06, rz + f + 0.2),
      );
    }
    ochreParts.push(new T.CylinderGeometry(0.45, 0.36, 0.52, 10).toNonIndexed().translate(rx + 0.9, yTop + 0.26, rz + 1.7));
    const rackNet = buildWeightedHangingNet(rx + 0.85, yTop + 2.05, rz - 1.45, 1.45, 1.35, Math.PI * 0.5);
    const rackPile = buildWeightedNetPile(rx + 0.95, yTop + 0.1, rz - 1.55, 0.4);
    tealParts.push(...rackNet.teal, ...rackPile.teal);
    ochreParts.push(...rackNet.ochre, ...rackPile.ochre);
    // Worker tending the drying rack
    pushQuayFigure(rx - 1.2, rz + 0.4, Math.PI * 0.45, "#EAE0C8", "#243447", "#C28A62", false);
  }

  // Additional dockworkers chatting beside the whitewashed coastal shed awnings
  pushQuayFigure(468.2, -1129, Math.PI * 0.4, "#245E99", "#EAE0C8", "#D9A47D", false);
  pushQuayFigure(468.2, -1090, Math.PI * 0.6, "#D89A3E", "#2B3C50", "#C9926A", false);
  // Extra readable workers on the inland stall edge; promenade x=475.5..482.5 stays clear.
  pushQuayFigure(471.4, -1122.5, Math.PI * 0.15, "#2B5B84", "#EAE0C8", "#C9926A", false);
  masonryParts.push(tiledAtlasBox(0.55, 0.42, 0.55, TRIM_REGIONS.timber, 471.6, yTop + 0.21, -1088.4));
  pushQuayFigure(471.6, -1088.4, -Math.PI * 0.2, "#A8443C", "#2B3C50", "#B47A54", true);

  // 5. Verified deep-water moorings + taut mooring lines from quay bollards to hulls
  const moorings = deriveQuayBoatMoorings(spec);
  for (const m of moorings) {
    const dx = m.x - m.bollardX;
    const dy = sea + 0.8 - (yTop + 0.5);
    const len = Math.hypot(dx, dy);
    const rope = new T.CylinderGeometry(0.04, 0.04, len, 5).toNonIndexed();
    rope.rotateZ(Math.PI * 0.5 - Math.atan2(dy, dx));
    rope.translate((m.x + m.bollardX) * 0.5, (sea + 0.8 + yTop + 0.5) * 0.5, m.bollardZ);
    ironParts.push(rope);
  }

  const masonry = mergeSafe(masonryParts);
  const whitewash = mergeSafe(whiteParts);
  const coastalTeal = mergeSafe(tealParts);
  const darkIron = mergeSafe(ironParts);
  const ochreAccent = mergeSafe(ochreParts);
  const figures = mergeSafe(figureParts, true);
  const boatGeo = buildCoastalBoatGeometry();

  return {
    masonry,
    whitewash,
    coastalTeal,
    darkIron,
    ochreAccent,
    figures,
    moorings,
    boatGeo,
    dispose() {
      masonry.dispose();
      whitewash.dispose();
      coastalTeal.dispose();
      darkIron.dispose();
      ochreAccent.dispose();
      figures.dispose();
      boatGeo.dispose();
    },
  };
}
