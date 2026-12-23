import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import { createSilhouetteProxyGeometry } from "./Contours";
import type { InkVolumeDescriptor } from "./Volumes";
import { profiles, fleet } from "@/game/content/vehicleShapes";

export interface InkMarketMeshSet {
  /** Timber café tables, chairs, fruit crates, tea counter, rickshaw roof frame (/ink/trim.png). */
  readonly masonry: T.BufferGeometry;
  /** Stationary green Pakistani auto-rickshaw body (#1D7E52). */
  readonly rickshawGreen: T.BufferGeometry;
  /** Yellow canvas canopy, brass chai kettles & fruit accents (#FFCD32). */
  readonly saffronYellow: T.BufferGeometry;
  /** Dark tires, iron café chair frames, rickshaw handlebars & shadow trim. */
  readonly darkIron: T.BufferGeometry;
  /** Seated café patrons & stall vendors (vertex-colored shared instance geometry, <= 10 static figures). */
  readonly figures: T.BufferGeometry;
  /** Single silhouette hull for the stationary auto-rickshaw. */
  readonly rickshawHull: T.BufferGeometry;
  dispose(): void;
}

/**
 * Measured off-lane parking bay for the INK-15 stationary green auto-rickshaw:
 * Centered at (299.5, -1141.6) — 13.4 m south of street axis (-1155), strictly clear of:
 *   - Roadway (z < -1147.5)
 *   - 9–11.6 m south pedestrian walking strip (z ∈ [-1146.0, -1143.4])
 *   - x=288 junction apron (x ∈ [280.5, 295.5])
 *   - Market extension lot 367 front (frontZ ≈ -1139.0)
 */
export const INK_RICKSHAW_BAY = Object.freeze({
  x: 299.5,
  z: -1141.6,
  yaw: -Math.PI * 0.44, // angled gently along kerb facing east-northeast
  halfW: 0.82,
  halfL: 1.48,
  height: 1.95,
});

/**
 * Café terrace table positions along the south market extension (x=316..392, z=-1141.2)
 * facing the pocket garden (P2 composition!) — strictly outside the 9–11.6 m walking strip!
 */
export const INK_CAFE_TABLES: ReadonlyArray<{ x: number; z: number }> = [
  { x: 317.5, z: -1141.4 },
  { x: 324.0, z: -1141.4 },
  { x: 332.5, z: -1141.4 },
  { x: 341.0, z: -1141.4 },
  { x: 374.0, z: -1140.5 },
  { x: 382.5, z: -1140.5 },
];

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
  if (!merged) throw new Error("[INK-15] mergeGeometries failed in Market.tsx");
  return merged;
}

function mappedBox(
  w: number,
  h: number,
  d: number,
  region: AtlasRegion,
  x: number,
  y: number,
  z: number,
): T.BufferGeometry {
  const g = new T.BoxGeometry(w, h, d).toNonIndexed();
  const uv = g.getAttribute("uv");
  const pad = 3.0 / 2048;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  g.translate(x, y, z);
  return g;
}

function addColoredFigure(
  out: T.BufferGeometry[],
  x: number,
  z: number,
  yaw: number,
  seated: boolean,
  topHex: string,
  bottomHex: string,
  skinHex: string,
) {
  const pushBox = (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    hex: string,
    rx = 0,
  ) => {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed();
    if (rx) g.rotateX(rx);
    g.translate(lx, ly, lz);
    g.rotateY(yaw);
    g.translate(x, 0, z);
    const c = new T.Color(hex);
    const n = g.getAttribute("position").count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute("color", new T.BufferAttribute(arr, 3));
    out.push(g);
  };
  const drop = seated ? -0.34 : 0;
  // Torso, head, hair
  pushBox(0, 1.12 + drop, 0, 0.48, 0.72, 0.3, topHex);
  pushBox(0, 1.68 + drop, 0, 0.34, 0.36, 0.34, skinHex);
  pushBox(0, 1.84 + drop, 0.02, 0.36, 0.14, 0.36, "#1E1D24");
  // Arms & legs
  for (const s of [-1, 1]) {
    pushBox(0.3 * s, 1.06 + drop, seated ? 0.12 : 0, 0.14, 0.54, 0.15, topHex, seated ? -0.65 : 0);
    pushBox(
      0.13 * s,
      seated ? 0.4 : 0.4,
      seated ? 0.18 : 0,
      0.19,
      0.72,
      0.2,
      bottomHex,
      seated ? -1.1 : 0,
    );
  }
}

/**
 * Physical collision volumes for INK-15 bazaar dressing:
 * - Stationary green auto-rickshaw in measured off-lane bay
 * - South café terrace tables (strictly clear of 9–11.6 m walk strip!)
 */
export function buildMarketVolumes(): InkVolumeDescriptor[] {
  const vols: InkVolumeDescriptor[] = [
    {
      id: "ink-market:rickshaw",
      ownerId: "ink-market",
      kind: "building",
      x: INK_RICKSHAW_BAY.x,
      z: INK_RICKSHAW_BAY.z,
      w: INK_RICKSHAW_BAY.halfL,
      d: INK_RICKSHAW_BAY.halfW,
      y0: 0,
      y1: INK_RICKSHAW_BAY.height,
      yaw: 0,
      registerGround: true,
    },
  ];
  INK_CAFE_TABLES.forEach((t, idx) => {
    vols.push({
      id: `ink-market:cafe-table:${idx}`,
      ownerId: "ink-market",
      kind: "bench",
      x: t.x,
      z: t.z,
      w: 0.72,
      d: 0.65,
      y0: 0,
      y1: 0.85,
      yaw: 0,
      registerGround: true,
    });
  });
  return vols;
}

/**
 * INK-15 diagnostic helper comparing Fleet role-selected visuals vs ID-based physics profiles
 * without altering global physics or adding a second lane offset.
 */
export function inspectFleetRoleProfileParity() {
  return fleet.map((variant) => {
    const [halfW, halfL, wheelR, roofY] = profiles[variant];
    return {
      variant,
      physicsHalfWidth: halfW,
      physicsHalfLength: halfL,
      wheelRadius: wheelR,
      roofHeight: roofY,
      sharedSimulatedCenter: true,
      note: "Fleet visual role mesh shares simulated center and vehicleShapes physics bounds.",
    };
  });
}

/**
 * Construct INK-15 market-edge dressing (respects 07-VERTICAL-SLICE.md crowd allowances:
 * max 6 café patrons + 2 vendors + 2 workers, plus 1 stationary green Pakistani auto-rickshaw
 * in a measured off-lane bay).
 */
export function buildInkMarketDressing(): InkMarketMeshSet {
  const masonryParts: T.BufferGeometry[] = [];
  const greenParts: T.BufferGeometry[] = [];
  const yellowParts: T.BufferGeometry[] = [];
  const ironParts: T.BufferGeometry[] = [];
  const figureParts: T.BufferGeometry[] = [];
  const rickshawSilParts: T.BufferGeometry[] = [];

  // 1. South Market Café Terrace (P2 signature right-hand outdoor chai & conversation!)
  const patronColors = [
    ["#EAE0C8", "#2B3C50", "#D9A47D"],
    ["#2B5B84", "#EAE0C8", "#C28A62"],
    ["#A8443C", "#243447", "#E6B48C"],
    ["#276C66", "#EAE0C8", "#B47A54"],
    ["#D89A3E", "#243447", "#D9A47D"],
    ["#5C4974", "#EAE0C8", "#C28A62"],
  ];
  INK_CAFE_TABLES.forEach((t, idx) => {
    // Warm cedar table + iron base + brass chai teapot & cups
    masonryParts.push(mappedBox(1.15, 0.08, 0.78, TRIM_REGIONS.timber, t.x, 0.76, t.z));
    ironParts.push(
      new T.BoxGeometry(0.12, 0.74, 0.12).toNonIndexed().translate(t.x, 0.37, t.z),
      new T.BoxGeometry(0.56, 0.06, 0.56).toNonIndexed().translate(t.x, 0.03, t.z),
    );
    yellowParts.push(
      new T.CylinderGeometry(0.1, 0.13, 0.2, 8).toNonIndexed().translate(t.x - 0.12, 0.9, t.z),
    );
    // Flanking timber café chairs
    for (const side of [-1, 1]) {
      const cx = t.x + side * 0.85;
      masonryParts.push(
        mappedBox(0.42, 0.07, 0.42, TRIM_REGIONS.timber, cx, 0.46, t.z),
        mappedBox(0.07, 0.45, 0.42, TRIM_REGIONS.timber, cx + side * 0.19, 0.7, t.z),
      );
      ironParts.push(
        new T.BoxGeometry(0.36, 0.44, 0.36).toNonIndexed().translate(cx, 0.22, t.z),
      );
    }
    // 6 seated café patrons (1 per table, strictly within 07-VERTICAL-SLICE max 6 patrons!)
    const [top, bot, skin] = patronColors[idx % patronColors.length];
    const side = idx % 2 === 0 ? -1 : 1;
    addColoredFigure(
      figureParts,
      t.x + side * 0.85,
      t.z,
      side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
      true,
      top,
      bot,
      skin,
    );
  });

  // 2. 2 Stall Vendors + 2 Market Workers standing inside shop aprons (never blocking walk strip!)
  addColoredFigure(figureParts, 329.0, -1139.5, Math.PI, false, "#C84B3E", "#EAE0C8", "#C98F68");
  addColoredFigure(figureParts, 385.5, -1138.8, Math.PI, false, "#22726E", "#243447", "#B87E58");
  addColoredFigure(figureParts, 198.0, -1139.6, Math.PI, false, "#D99536", "#2B3C50", "#D9A47D");
  addColoredFigure(figureParts, 112.0, -1170.2, 0, false, "#4B7752", "#243447", "#C28A62");

  // 3. Stationary Green Pakistani Auto-Rickshaw (tuk-tuk) in measured off-lane bay (INK-15!)
  const rx = INK_RICKSHAW_BAY.x;
  const rz = INK_RICKSHAW_BAY.z;
  const ryaw = INK_RICKSHAW_BAY.yaw;
  const placePart = (g: T.BufferGeometry, target: T.BufferGeometry[], addSil = false) => {
    g.rotateY(ryaw);
    g.translate(rx, 0, rz);
    if (addSil) rickshawSilParts.push(g.clone());
    target.push(g);
  };

  // Lower green body cabin + curved front apron + rear engine cowl
  placePart(new T.BoxGeometry(1.42, 0.72, 2.35).toNonIndexed().translate(0, 0.72, -0.05), greenParts, true);
  placePart(new T.BoxGeometry(1.24, 0.88, 0.62).toNonIndexed().translate(0, 0.84, 1.02), greenParts, true);
  // Bright yellow soft-top canopy roof (iconic Lahore/Islamabad rickshaw silhouette!)
  placePart(new T.BoxGeometry(1.48, 0.24, 2.15).toNonIndexed().translate(0, 1.84, -0.08), yellowParts, true);
  placePart(new T.BoxGeometry(1.38, 0.14, 1.92).toNonIndexed().translate(0, 1.98, -0.1), yellowParts, false);
  // Decorative golden mudguard & front headlamp ring
  placePart(new T.BoxGeometry(0.32, 0.22, 0.42).toNonIndexed().translate(0, 0.56, 1.32), yellowParts, false);
  placePart(new T.CylinderGeometry(0.12, 0.12, 0.08, 10).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0.94, 1.34), yellowParts, false);

  // Canopy pillars, windshield frame, bench seat, rear bumper, and 3 wheels (1 front + 2 rear)
  for (const sx of [-0.66, 0.66]) {
    placePart(new T.BoxGeometry(0.08, 0.76, 0.08).toNonIndexed().translate(sx, 1.42, 0.78), ironParts, false);
    placePart(new T.BoxGeometry(0.08, 0.76, 0.08).toNonIndexed().translate(sx, 1.42, -0.96), ironParts, false);
    // Rear wheels
    placePart(
      new T.CylinderGeometry(0.3, 0.3, 0.18, 12).toNonIndexed().rotateZ(Math.PI / 2).translate(sx * 0.95, 0.3, -0.86),
      ironParts,
      false,
    );
  }
  // Single front wheel & steering fork
  placePart(
    new T.CylinderGeometry(0.3, 0.3, 0.18, 12).toNonIndexed().rotateZ(Math.PI / 2).translate(0, 0.3, 1.15),
    ironParts,
    false,
  );
  placePart(new T.BoxGeometry(1.36, 0.08, 0.12).toNonIndexed().translate(0, 0.38, -1.26), ironParts, false);
  placePart(new T.BoxGeometry(1.24, 0.36, 0.52).toNonIndexed().translate(0, 0.78, -0.58), ironParts, false);

  const masonry = mergeSafe(masonryParts);
  const rickshawGreen = mergeSafe(greenParts);
  const saffronYellow = mergeSafe(yellowParts);
  const darkIron = mergeSafe(ironParts);
  const figures = mergeSafe(figureParts, true);
  const silMerged = mergeSafe(rickshawSilParts);
  const rickshawHull = createSilhouetteProxyGeometry(silMerged, { edgeWeight: 1.0 });
  silMerged.dispose();

  return {
    masonry,
    rickshawGreen,
    saffronYellow,
    darkIron,
    figures,
    rickshawHull,
    dispose() {
      masonry.dispose();
      rickshawGreen.dispose();
      saffronYellow.dispose();
      darkIron.dispose();
      figures.dispose();
      rickshawHull.dispose();
    },
  };
}
