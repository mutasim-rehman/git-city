"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Quality } from "../Print";
import { Planting, type Plant } from "../Planting";
import { seconds as surfaceSeconds, windStrength as surfaceWind } from "../Surfaces";
import {
  INK_REFERENCE_PATCHES,
  INK_SWATCHES,
  INK_TIME_KEYS,
  weatherStateFromIndex,
} from "./Palette";
import {
  createInkMaterial,
  createInkSkyMaterial,
  createInkUniformBank,
  getInkShaderDiagnostics,
  updateInkUniformBank,
  type InkUniformBank,
} from "./InkMaterial";
import {
  applyAtlasRegionUV,
  loadInkAtlases,
  SIGN_REGIONS,
  TRIM_REGIONS,
  verifyAtlasGutters,
  type AtlasRegion,
  type InkAtlasBundle,
} from "./Atlas";
import {
  buildStructuralCreaseGeometry,
  createCreaseStripMaterial,
  createSilhouetteHullMaterial,
  createSilhouetteProxyGeometry,
} from "./Contours";
import {
  buildBougainvilleaVine,
  buildInkBroadleafTree,
  buildInkDeodarPine,
} from "./Canopy";
import { buildSiteArcadeBundle } from "./Arcade";
import { buildQuayClockTower } from "./Clock";
import { INK_CLOCK_SPEC, type InkSiteRecord } from "./Sites";

export type LabViewId =
  | "hero"
  | "arch"
  | "fender"
  | "signs"
  | "concave"
  | "trees"
  | "treesBack"
  | "grove"
  | "parity"
  | "gatec";

export interface LabOrbitSpec {
  center: [number, number, number];
  radius: number;
  elevation: number;
  /** Radians per second (0 = fixed at angleRad) */
  speed: number;
  angleRad: number;
}

export interface LabState {
  hour: number;
  weather: number;
  view: LabViewId;
  clay: boolean;
  shadows: boolean;
  quality: Quality;
  orbit: boolean;
  grove: boolean;
  hud: boolean;
  isolate: boolean;
  showSprays: boolean;
  singleTreeOnly: boolean;
  cameraPose: { pos: [number, number, number]; target: [number, number, number] } | null;
  orbitSpec: LabOrbitSpec | null;
}

export interface PatchMeasurement {
  id: number;
  label: string;
  hex: string;
  expected: [number, number, number];
  actual: [number, number, number];
  delta: number;
}

export interface SrgbCalibrationResult {
  measured: boolean;
  passed: boolean;
  sampledCount: number;
  expectedCount: number;
  maxChannelDelta: number | null;
  patches: PatchMeasurement[];
  reason?: string;
}

const CAMERA_PRESETS: Record<
  LabViewId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [0.5, 4.4, 15.8], target: [0.5, 3.0, -1.5] },
  arch: { pos: [-2.1, 3.3, 10.6], target: [0.0, 3.4, -2.0] },
  fender: { pos: [-5.8, 2.05, 8.6], target: [-6.4, 1.15, 3.6] },
  signs: { pos: [-13.2, 2.5, 5.4], target: [-12.6, 2.4, -1.6] },
  concave: { pos: [9.8, 2.9, 8.8], target: [9.8, 2.1, 1.4] },
  trees: { pos: [21.5, 4.0, 14.5], target: [21.5, 3.2, -1.0] },
  treesBack: { pos: [21.5, 3.8, -11.5], target: [21.5, 3.2, -1.0] },
  grove: { pos: [34.0, 9.5, 25.0], target: [36.0, 3.2, -16.0] },
  parity: { pos: [-20.0, 3.4, -3.0], target: [-20.0, 2.4, -12.0] },
  gatec: { pos: [-45.0, 14.5, 28.0], target: [-54.0, 12.0, -4.0] },
};

/**
 * Build a BoxGeometry subdivided cleanly into physical-metre tiles matching the
 * published AtlasRegion physicalWidthM × physicalHeightM (05-ASSET-GRAMMAR / INK-04).
 * Eliminates UV stretching/compression along curbs, wide walkways, and cornices.
 */
function buildPhysicalTiledBox(
  width: number,
  height: number,
  depth: number,
  region: AtlasRegion,
  atlasSize = 2048,
): T.BufferGeometry {
  const pw = region.physicalWidthM;
  const ph = region.physicalHeightM;
  const parts: T.BufferGeometry[] = [];

  const pushFace = (
    uSpan: number,
    vSpan: number,
    makeMatrix: (uCenter: number, vCenter: number) => T.Matrix4,
  ) => {
    const nu = Math.max(1, Math.ceil(uSpan / pw));
    const nv = Math.max(1, Math.ceil(vSpan / ph));
    const stepU = uSpan / nu;
    const stepV = vSpan / nv;
    for (let iu = 0; iu < nu; iu++) {
      for (let iv = 0; iv < nv; iv++) {
        const plane = new T.PlaneGeometry(stepU, stepV);
        const uv = plane.attributes.uv;
        // Scale UV proportionally to actual tile size relative to physical repeat (clamped <= 1)
        const fracU = Math.min(1, stepU / pw);
        const fracV = Math.min(1, stepV / ph);
        for (let k = 0; k < uv.count; k++) {
          uv.setXY(k, uv.getX(k) * fracU, uv.getY(k) * fracV);
        }
        applyAtlasRegionUV(plane, region, 1.5, atlasSize);
        const uc = -uSpan * 0.5 + (iu + 0.5) * stepU;
        const vc = -vSpan * 0.5 + (iv + 0.5) * stepV;
        plane.applyMatrix4(makeMatrix(uc, vc));
        parts.push(plane);
      }
    }
  };

  // +Z front
  pushFace(width, height, (u, v) => new T.Matrix4().makeTranslation(u, v, depth * 0.5));
  // -Z back
  pushFace(width, height, (u, v) =>
    new T.Matrix4().makeTranslation(-u, v, -depth * 0.5).multiply(new T.Matrix4().makeRotationY(Math.PI)),
  );
  // +X right
  pushFace(depth, height, (u, v) =>
    new T.Matrix4().makeTranslation(width * 0.5, v, -u).multiply(new T.Matrix4().makeRotationY(Math.PI * 0.5)),
  );
  // -X left
  pushFace(depth, height, (u, v) =>
    new T.Matrix4().makeTranslation(-width * 0.5, v, u).multiply(new T.Matrix4().makeRotationY(-Math.PI * 0.5)),
  );
  // +Y top
  pushFace(width, depth, (u, v) =>
    new T.Matrix4().makeTranslation(u, height * 0.5, -v).multiply(new T.Matrix4().makeRotationX(-Math.PI * 0.5)),
  );
  // -Y bottom
  pushFace(width, depth, (u, v) =>
    new T.Matrix4().makeTranslation(u, -height * 0.5, v).multiply(new T.Matrix4().makeRotationX(Math.PI * 0.5)),
  );

  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return merged;
}

// ─── True Hollow Two-Centre Pakistani Merchant Arch Geometry (05-ASSET-GRAMMAR) ──
function buildTrueHollowArchway(
  totalW: number,
  totalH: number,
  depth: number,
  pierW: number,
  springY: number,
  rise: number,
  region?: AtlasRegion,
): T.BufferGeometry {
  const halfW = totalW * 0.5;
  const r = halfW - pierW;
  const shape = new T.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-halfW, totalH);
  shape.lineTo(halfW, totalH);
  shape.lineTo(halfW, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, springY);

  const c1 = new T.Vector2(-r, 0.52 * rise);
  const c2 = new T.Vector2(-0.38 * r, 0.8 * rise);
  const curve = new T.CubicBezierCurve(new T.Vector2(-r, 0), c1, c2, new T.Vector2(0, rise));
  const leftSamples = curve.getPoints(8);

  for (let i = 1; i < leftSamples.length; i++) {
    shape.lineTo(-leftSamples[i].x, springY + leftSamples[i].y);
  }
  for (let i = leftSamples.length - 2; i >= 0; i--) {
    shape.lineTo(leftSamples[i].x, springY + leftSamples[i].y);
  }
  shape.lineTo(-r, 0);
  shape.closePath();

  const extrude = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 1,
    curveSegments: 8,
  });
  extrude.translate(0, 0, -depth * 0.5);

  const pw = region?.physicalWidthM ?? 4;
  const ph = region?.physicalHeightM ?? 4;
  const pos = extrude.attributes.position;
  const norm = extrude.attributes.normal;
  const uv = extrude.attributes.uv;
  const clamp01 = (v: number) => T.MathUtils.clamp(((v % 1) + 1) % 1, 0.005, 0.995);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny > 0.7) {
      uv.setXY(i, clamp01((x + halfW) / pw), clamp01((z + depth * 0.5) / ph));
    } else if (nx > 0.7) {
      uv.setXY(i, clamp01((z + depth * 0.5) / pw), clamp01(y / ph));
    } else {
      uv.setXY(i, clamp01((x + halfW) / pw), clamp01(y / ph));
    }
  }
  uv.needsUpdate = true;
  if (region) applyAtlasRegionUV(extrude, region, 1.5, 2048);
  return extrude;
}

// ─── Sculpted Rounded Coupe Rear Fender + Deck Study (INK-03 / P1 Comet GT) ────
function buildCoupeFenderGeometry(): T.BufferGeometry {
  const width = 2.04;
  const length = 2.65;
  const geom = new T.BoxGeometry(width, 0.88, length, 18, 6, 16);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / (width * 0.5);
    const ny = y / 0.44;
    const nz = z / (length * 0.5);
    const shoulderTaper = ny > 0.2 ? 1.0 - 0.14 * Math.pow((ny - 0.2) / 0.8, 1.5) : 1.0;
    const haunchFlare = Math.exp(-Math.pow((nz - 0.15) * 1.9, 2)) * 0.08 * (1 - Math.abs(ny) * 0.5);
    const rearTaper = nz > 0.4 ? 1.0 - 0.07 * Math.pow((nz - 0.4) / 0.6, 2) : 1.0;
    x = x * (shoulderTaper + haunchFlare) * rearTaper;
    const deckDrop = ny > 0 ? -0.11 * Math.max(0, nz + 0.2) : 0;
    const crownArch = ny > 0.5 ? (1 - nx * nx) * 0.07 : 0;
    const wheelWell =
      Math.abs(nx) > 0.88 && ny < -0.15 && Math.abs(nz - 0.05) < 0.36 ? 0.12 : 0;
    y = y + deckDrop + crownArch + wheelWell;
    z += ny > 0 ? -0.05 * ny : 0;
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildDrapedClothGeometry(): T.BufferGeometry {
  const g = new T.CylinderGeometry(0.28, 0.48, 1.42, 24, 14, false);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const h = (y + 0.71) / 1.42;
    const fold =
      1.0 +
      (1 - h * 0.75) * (0.11 * Math.sin(5 * a + h * 1.4) + 0.06 * Math.cos(8 * a - h * 2.1));
    pos.setXYZ(i, x * fold * 1.18, y, z * fold * 0.68);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Real wind-driven stock Planting rows for honest INK-06 side-by-side comparison.
 * Placed at the exact left slot of the trees stage (world x=15.5, z=-1.0).
 */
const STOCK_TRUNK_ROWS: Plant[] = [[15.5, 1.6, -1.0, 0.7, 3.2, 0.7, "#5c4639", 0.3]];
const STOCK_CROWN_ROWS: Plant[] = [[15.5, 4.5, -1.0, 4.2, 3.8, 4.2, "#83AD52", 0.3]];

function LabScene({
  state,
  onStats,
  onReady,
}: {
  state: LabState;
  onStats: (info: {
    programs: number;
    calls: number;
    triangles: number;
    srgbMaxDelta: number | null;
    srgbSampled: number;
  }) => void;
  onReady: (ready: boolean) => void;
}) {
  const { gl, camera, scene } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const sunRef = useRef<T.DirectionalLight | null>(null);
  const swatchGroupRef = useRef<T.Group | null>(null);
  const groveTrunkRef = useRef<T.InstancedMesh | null>(null);
  const groveLobeRef = useRef<T.InstancedMesh | null>(null);
  const groveSprayRef = useRef<T.InstancedMesh | null>(null);
  const groveShadowRef = useRef<T.InstancedMesh | null>(null);
  const parityInstRef = useRef<T.InstancedMesh | null>(null);
  const rainRef = useRef<T.LineSegments<T.BufferGeometry, T.LineBasicMaterial> | null>(null);
  const rainMatRef = useRef<T.LineBasicMaterial | null>(null);
  const nightPoolMatRef = useRef<T.MeshBasicMaterial | null>(null);
  const orbitAngleRef = useRef(0);
  const lastDiagTickRef = useRef(0);
  const cleanFramesRef = useRef(0);
  const signaledReadyRef = useRef(false);
  const glErrorsObservedRef = useRef<number[]>([]);
  const lastCalibrationRef = useRef<SrgbCalibrationResult>({
    measured: false,
    passed: false,
    sampledCount: 0,
    expectedCount: INK_REFERENCE_PATCHES.length,
    maxChannelDelta: null,
    patches: [],
    reason: "Open Signs/Chart stage to sample all 20 rendered patch centers.",
  });

  const bank: InkUniformBank = useMemo(() => createInkUniformBank(), []);
  const atlases: InkAtlasBundle = useMemo(
    () => loadInkAtlases(gl.capabilities.getMaxAnisotropy()),
    [gl],
  );
  const skyMat = useMemo(() => createInkSkyMaterial(bank), [bank]);

  useEffect(() => {
    return () => {
      atlases.dispose();
      skyMat.dispose();
    };
  }, [atlases, skyMat]);

  const lowTier = state.quality === "low";

  // Shared materials cached by feature flags (never by hour!)
  const materials = useMemo(() => {
    const matClass = (cls: Parameters<typeof createInkMaterial>[0]["materialClass"]) =>
      state.clay ? "clay" : cls;
    return {
      studioGround: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        color: "#A88D7F",
        inkWeight: 0,
        lowTier,
      }),
      // Shadow-proxy-only material: invisible in color pass, casts directional shadows cleanly!
      shadowOnly: new T.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: false,
      }),
      trimMasonry: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        map: atlases.trim,
        maskMap: atlases.masks,
        lowTier,
      }),
      trimJoinery: createInkMaterial({
        bank,
        materialClass: matClass("trim"),
        map: atlases.trim,
        maskMap: atlases.masks,
        lowTier,
      }),
      trimAwning: createInkMaterial({
        bank,
        materialClass: matClass("cloth"),
        map: atlases.trim,
        maskMap: atlases.masks,
        side: T.DoubleSide,
        lowTier,
      }),
      signBoard: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        map: atlases.signs,
        inkWeight: 0,
        lowTier,
      }),
      coupeYellow: createInkMaterial({
        bank,
        materialClass: matClass("clearcoat"),
        color: INK_SWATCHES.actors[2],
        stripeMask: !state.clay,
        lowTier,
      }),
      coupeGlass: createInkMaterial({
        bank,
        materialClass: matClass("glass"),
        color: "#1B2E42",
        lowTier,
      }),
      coupeChrome: createInkMaterial({
        bank,
        materialClass: matClass("chrome"),
        color: "#D8E0E6",
        lowTier,
      }),
      coupeDark: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        color: "#1F2433",
        lowTier,
      }),
      coupeTail: createInkMaterial({
        bank,
        materialClass: state.clay ? "clay" : "unlit",
        color: INK_SWATCHES.actors[3],
        lowTier,
      }),
      kurtaCobalt: createInkMaterial({
        bank,
        materialClass: matClass("cloth"),
        color: INK_SWATCHES.actors[0],
        lowTier,
      }),
      bagOchre: createInkMaterial({
        bank,
        materialClass: matClass("cloth"),
        color: INK_SWATCHES.actors[1],
        lowTier,
      }),
      bark: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        color: "#523228",
        lowTier,
      }),
      foliageLobe: createInkMaterial({
        bank,
        materialClass: matClass("foliage"),
        color: "#ffffff",
        vertexColors: true,
        lowTier,
      }),
      foliageSpray: createInkMaterial({
        bank,
        materialClass: matClass("foliage"),
        map: atlases.leaves,
        alphaTest: 0.44,
        side: T.DoubleSide,
        lowTier,
      }),
      parityBrick: createInkMaterial({
        bank,
        materialClass: matClass("masonry"),
        color: "#CF6449",
        side: T.DoubleSide,
        lowTier,
      }),
      hull: createSilhouetteHullMaterial(bank, { linePx: 1.9 }),
      hullFine: createSilhouetteHullMaterial(bank, { linePx: 1.35 }),
      crease: createCreaseStripMaterial(bank),
    };
  }, [bank, atlases, lowTier, state.clay]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // 20 Unlit calibration patch materials (exact sRGB targets from 02-ART-BIBLE)
  const patchMaterials = useMemo(
    () =>
      INK_REFERENCE_PATCHES.map((p) =>
        createInkMaterial({
          bank,
          materialClass: "unlit",
          color: p.hex,
          fogEnabled: false,
          lowTier: true,
        }),
      ),
    [bank],
  );
  useEffect(() => () => patchMaterials.forEach((m) => m.dispose()), [patchMaterials]);

  // Authored Lab geometries using published physical repeat sizes (zero stretched curbs!)
  const geos = useMemo(() => {
    // 1. Arcade bays: deeper 0.92 m piers + modeled side return walls & interior counters so clay reveals read crisply
    const archBayA = buildTrueHollowArchway(4.6, 5.2, 0.92, 0.64, 2.55, 1.38, TRIM_REGIONS.brickA);
    const archBayB = buildTrueHollowArchway(4.6, 5.2, 0.92, 0.64, 2.55, 1.38, TRIM_REGIONS.brickB);
    const archCreasesA = buildStructuralCreaseGeometry(archBayA, {
      minAngleDeg: 48,
      stripWidthM: 0.032,
      normalOffsetM: 0.012,
    });
    // Interior partition & deep recessed shop alcove walls
    const returnWall = buildPhysicalTiledBox(0.32, 5.0, 1.65, TRIM_REGIONS.brickA);
    const shopCounter = buildPhysicalTiledBox(3.1, 1.1, 0.72, TRIM_REGIONS.timber);

    const upperWallA = buildPhysicalTiledBox(4.6, 3.6, 1.8, TRIM_REGIONS.brickA);
    const upperWallB = buildPhysicalTiledBox(4.6, 3.2, 1.8, TRIM_REGIONS.plaster);
    const copingCornice = buildPhysicalTiledBox(9.6, 0.34, 1.25, TRIM_REGIONS.stone);
    const corniceCreases = buildStructuralCreaseGeometry(copingCornice, {
      minAngleDeg: 48,
      stripWidthM: 0.026,
      normalOffsetM: 0.008,
    });
    const parapetCap = buildPhysicalTiledBox(9.5, 0.85, 0.36, TRIM_REGIONS.jaliRail);
    const soffitBack = applyAtlasRegionUV(new T.BoxGeometry(9.0, 5.0, 0.25), TRIM_REGIONS.litShop);
    const soffitCeiling = buildPhysicalTiledBox(9.0, 0.16, 1.85, TRIM_REGIONS.soffitHatch);

    // Projecting teal Jharokha with 3 stepped carved brackets & silhouette hull
    const jharokhaBody = applyAtlasRegionUV(new T.BoxGeometry(2.65, 2.55, 1.08), TRIM_REGIONS.jharokha);
    const jharokhaHull = createSilhouetteProxyGeometry(jharokhaBody, { edgeWeight: 1.0 });
    const jharokhaCreases = buildStructuralCreaseGeometry(jharokhaBody, {
      minAngleDeg: 48,
      stripWidthM: 0.028,
      normalOffsetM: 0.01,
    });
    const jharokhaHood = buildPhysicalTiledBox(3.05, 0.24, 1.35, TRIM_REGIONS.tealShutter);
    const bracket = buildPhysicalTiledBox(0.24, 0.62, 0.92, TRIM_REGIONS.timber);
    const bracketCreases = buildStructuralCreaseGeometry(bracket, {
      minAngleDeg: 48,
      stripWidthM: 0.022,
      normalOffsetM: 0.008,
    });
    const shutterPanel = applyAtlasRegionUV(new T.BoxGeometry(1.42, 2.15, 0.18), TRIM_REGIONS.tealShutter);

    // Scalloped striped cloth awnings
    const awningSlope = applyAtlasRegionUV(new T.BoxGeometry(4.1, 0.08, 1.55), TRIM_REGIONS.awningRedGold);
    const awningTeal = applyAtlasRegionUV(new T.BoxGeometry(3.9, 0.08, 1.55), TRIM_REGIONS.awningTealCream);

    // Properly physical-metre tiled salmon sidewalk + dedicated cut-stone curb (ZERO compressed curb masonry!)
    const sidewalk = buildPhysicalTiledBox(11.6, 0.22, 5.0, TRIM_REGIONS.salmonPaving);
    const curbLip = buildPhysicalTiledBox(11.64, 0.24, 0.28, TRIM_REGIONS.stone);
    const asphaltRoad = buildPhysicalTiledBox(14.0, 0.12, 8.0, TRIM_REGIONS.asphalt);
    const jaliFence = buildPhysicalTiledBox(5.6, 1.15, 0.26, TRIM_REGIONS.jaliRail);
    const roofSlope = buildPhysicalTiledBox(9.4, 0.24, 2.2, TRIM_REGIONS.roofTile);

    // Shop fascia signs (4 extruded panels from /ink/signs.png)
    const signGeos = SIGN_REGIONS.slice(0, 4).map((reg) => {
      const g = new T.BoxGeometry(3.6, 1.12, 0.16);
      applyAtlasRegionUV(g, reg, 1.5, 1024);
      return g;
    });

    // Coupe fender study + smooth hull
    const coupeBody = buildCoupeFenderGeometry();
    const coupeHull = createSilhouetteProxyGeometry(coupeBody, { edgeWeight: 1.15 });
    const coupeGlassGeo = new T.BoxGeometry(1.52, 0.42, 0.92);
    const coupeWheel = new T.CylinderGeometry(0.37, 0.37, 0.28, 20).rotateZ(Math.PI * 0.5);
    const coupeWheelHull = createSilhouetteProxyGeometry(coupeWheel, { edgeWeight: 0.9 });

    // Draped cobalt kurta + ochre bag
    const kurtaGeo = buildDrapedClothGeometry();
    const kurtaHull = createSilhouetteProxyGeometry(kurtaGeo, { edgeWeight: 1.05 });
    const bagGeo = new T.BoxGeometry(0.34, 0.36, 0.14);
    const bagHull = createSilhouetteProxyGeometry(bagGeo, { edgeWeight: 0.95 });

    // Isolated concave opening & structural ink study (INK-05)
    const concaveArch = buildTrueHollowArchway(3.8, 3.8, 1.2, 0.72, 1.85, 1.15, TRIM_REGIONS.stone);
    const concaveCreases = buildStructuralCreaseGeometry(concaveArch, {
      minAngleDeg: 48,
      stripWidthM: 0.03,
      normalOffsetM: 0.012,
    });
    const concaveHull = createSilhouetteProxyGeometry(concaveArch, { edgeWeight: 1.0 });

    // Botanical kits (INK-06) with shadow proxies exercised directly
    const broadleafNear = buildInkBroadleafTree(42, "near");
    const broadleafNearTrunkHull = createSilhouetteProxyGeometry(broadleafNear.trunk, { edgeWeight: 0.85 });
    const broadleafNearLobeHull = createSilhouetteProxyGeometry(broadleafNear.lobes, { edgeWeight: 0.9 });
    const broadleafMid = buildInkBroadleafTree(42, "mid");
    const broadleafMidLobeHull = createSilhouetteProxyGeometry(broadleafMid.lobes, { edgeWeight: 0.85 });
    const pineNear = buildInkDeodarPine(91, "near");
    const pineNearLobeHull = createSilhouetteProxyGeometry(pineNear.lobes, { edgeWeight: 0.8 });
    const vine = buildBougainvilleaVine(303);
    const planterCurb = buildPhysicalTiledBox(2.8, 0.52, 2.8, TRIM_REGIONS.stone);
    const planterSoil = new T.BoxGeometry(2.45, 0.46, 2.45);

    // Rain streak segments
    const rainVerts: number[] = [];
    for (let i = 0; i < 420; i++) {
      const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 32;
      const ry = Math.abs((Math.sin(i * 78.233) * 12345.6789) % 1) * 14 + 0.6;
      const rz = ((Math.sin(i * 39.425) * 98765.4321) % 1) * 26;
      rainVerts.push(rx, ry, rz, rx + 0.08, ry - 0.72, rz + 0.02);
    }
    const rainGeo = new T.BufferGeometry();
    rainGeo.setAttribute("position", new T.Float32BufferAttribute(rainVerts, 3));

    const parityGeo = buildTrueHollowArchway(2.1, 2.4, 0.7, 0.42, 1.1, 0.65);

    // INK-10 Gate C Representative Merchant Arcade + Quay Clock Tower Study (clay & color turntables)
    const sampleGateCSite: InkSiteRecord = {
      slotIndex: 297,
      id: "lab-gatec-sample",
      city: "islamabad",
      sectorId: 1,
      row: "north",
      rowIndex: 0,
      cellKey: "0,-9",
      x: 0,
      z: 0,
      width: 24,
      depth: 18,
      originalHeight: 208,
      logicalFloors: 58,
      workspaceCount: 20,
      seed: 101,
      frontSign: 1,
      frontZ: 7.65,
      backZ: -7.65,
      bounds: { minX: -12, maxX: 12, minZ: -7.65, maxZ: 7.65 },
      upperBands: 3,
      bodyHeight: 15.5,
      parapetHeight: 1.05,
      stairHeadExtra: 2.4,
      roofTopY: 16.55,
      maxPhysicalY: 18.95,
      bands: [],
      tradeIndex: 0,
      hasJharokha: true,
      hasShadedPortal: true,
      source: {} as InkSiteRecord["source"],
    };
    const gateCArcade = buildSiteArcadeBundle(sampleGateCSite, "near", false);
    const gateCClock = buildQuayClockTower(INK_CLOCK_SPEC, false);

    return {
      archBayA,
      archBayB,
      archCreasesA,
      returnWall,
      shopCounter,
      upperWallA,
      upperWallB,
      copingCornice,
      corniceCreases,
      parapetCap,
      soffitBack,
      soffitCeiling,
      jharokhaBody,
      jharokhaHull,
      jharokhaCreases,
      jharokhaHood,
      bracket,
      bracketCreases,
      shutterPanel,
      awningSlope,
      awningTeal,
      sidewalk,
      curbLip,
      asphaltRoad,
      jaliFence,
      roofSlope,
      signGeos,
      coupeBody,
      coupeHull,
      coupeGlassGeo,
      coupeWheel,
      coupeWheelHull,
      kurtaGeo,
      kurtaHull,
      bagGeo,
      bagHull,
      concaveArch,
      concaveCreases,
      concaveHull,
      broadleafNear,
      broadleafNearTrunkHull,
      broadleafNearLobeHull,
      broadleafMid,
      broadleafMidLobeHull,
      pineNear,
      pineNearLobeHull,
      vine,
      planterCurb,
      planterSoil,
      rainGeo,
      parityGeo,
      gateCArcade,
      gateCClock,
    };
  }, []);

  useEffect(() => {
    return () => {
      geos.archBayA.dispose();
      geos.archBayB.dispose();
      geos.archCreasesA.geometry.dispose();
      geos.returnWall.dispose();
      geos.shopCounter.dispose();
      geos.upperWallA.dispose();
      geos.upperWallB.dispose();
      geos.copingCornice.dispose();
      geos.corniceCreases.geometry.dispose();
      geos.parapetCap.dispose();
      geos.soffitBack.dispose();
      geos.soffitCeiling.dispose();
      geos.jharokhaBody.dispose();
      geos.jharokhaHull.dispose();
      geos.jharokhaCreases.geometry.dispose();
      geos.jharokhaHood.dispose();
      geos.bracket.dispose();
      geos.bracketCreases.geometry.dispose();
      geos.shutterPanel.dispose();
      geos.awningSlope.dispose();
      geos.awningTeal.dispose();
      geos.sidewalk.dispose();
      geos.curbLip.dispose();
      geos.asphaltRoad.dispose();
      geos.jaliFence.dispose();
      geos.roofSlope.dispose();
      geos.signGeos.forEach((g) => g.dispose());
      geos.coupeBody.dispose();
      geos.coupeHull.dispose();
      geos.coupeGlassGeo.dispose();
      geos.coupeWheel.dispose();
      geos.coupeWheelHull.dispose();
      geos.kurtaGeo.dispose();
      geos.kurtaHull.dispose();
      geos.bagGeo.dispose();
      geos.bagHull.dispose();
      geos.concaveArch.dispose();
      geos.concaveCreases.geometry.dispose();
      geos.concaveHull.dispose();
      geos.broadleafNear.dispose();
      geos.broadleafNearTrunkHull.dispose();
      geos.broadleafNearLobeHull.dispose();
      geos.broadleafMid.dispose();
      geos.broadleafMidLobeHull.dispose();
      geos.pineNear.dispose();
      geos.pineNearLobeHull.dispose();
      geos.vine.dispose();
      geos.planterCurb.dispose();
      geos.planterSoil.dispose();
      geos.rainGeo.dispose();
      geos.parityGeo.dispose();
      geos.gateCArcade.dispose();
      geos.gateCClock.dispose();
    };
  }, [geos]);

  const parityTransforms = useMemo(
    () => [
      { pos: [-24.0, 0, -12.0] as [number, number, number], rot: [0, 0, 0] as [number, number, number], scale: [1, 1, 1] as [number, number, number] },
      { pos: [-21.3, 0, -12.0] as [number, number, number], rot: [0, 1.85, 0] as [number, number, number], scale: [1, 1, 1] as [number, number, number] },
      { pos: [-18.5, 0, -12.0] as [number, number, number], rot: [0, -0.45, 0] as [number, number, number], scale: [1.35, 0.76, 1.15] as [number, number, number] },
      { pos: [-15.8, 0, -12.0] as [number, number, number], rot: [0, 0.35, 0] as [number, number, number], scale: [-1.05, 1.05, 1.0] as [number, number, number] },
    ],
    [],
  );

  // Stage visibility rules so isolated studies NEVER have neighboring stations intruding during 360° orbits
  const showArch = !state.isolate || state.view === "hero" || state.view === "arch";
  const showFender = !state.isolate || state.view === "hero" || state.view === "fender";
  const showSigns = !state.isolate || state.view === "hero" || state.view === "signs";
  const showConcave = !state.isolate || state.view === "hero" || state.view === "concave";
  const showParity = !state.isolate || state.view === "parity";
  const showGateC = state.view === "gatec";
  const showTrees =
    !state.isolate || state.view === "trees" || state.view === "treesBack" || state.view === "hero";
  const showGrove = state.grove || state.view === "grove";

  useEffect(() => {
    const inst = parityInstRef.current;
    if (!inst) return;
    const dummy = new T.Object3D();
    parityTransforms.forEach((tr, i) => {
      dummy.position.set(tr.pos[0], tr.pos[1] + 2.75, tr.pos[2]);
      dummy.rotation.set(...tr.rot);
      dummy.scale.set(...tr.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
  }, [parityTransforms, geos.parityGeo, showParity]);

  // Populate 50-instance broadleaf grove + 50-instance shadow proxy
  useEffect(() => {
    if (!showGrove) return;
    const tMesh = groveTrunkRef.current;
    const lMesh = groveLobeRef.current;
    const sMesh = groveSprayRef.current;
    const shMesh = groveShadowRef.current;
    if (!tMesh || !lMesh || !shMesh) return;
    const dummy = new T.Object3D();
    let idx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 10; col++) {
        const jitterX = Math.sin(idx * 12.9898) * 1.8;
        const jitterZ = Math.cos(idx * 78.233) * 1.8;
        const scale = 0.82 + ((idx * 37) % 100) * 0.0038;
        dummy.position.set(16 + col * 5.2 + jitterX, 0, -10 - row * 6.4 + jitterZ);
        dummy.rotation.set(0, idx * 2.39996, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        tMesh.setMatrixAt(idx, dummy.matrix);
        lMesh.setMatrixAt(idx, dummy.matrix);
        sMesh?.setMatrixAt(idx, dummy.matrix);
        shMesh.setMatrixAt(idx, dummy.matrix);
        idx++;
      }
    }
    tMesh.instanceMatrix.needsUpdate = true;
    lMesh.instanceMatrix.needsUpdate = true;
    if (sMesh) sMesh.instanceMatrix.needsUpdate = true;
    shMesh.instanceMatrix.needsUpdate = true;
    tMesh.computeBoundingSphere();
    lMesh.computeBoundingSphere();
    sMesh?.computeBoundingSphere();
    shMesh.computeBoundingSphere();
  }, [showGrove, state.showSprays]);

  // NOTE: Do NOT call bare gl.compile(scene, camera) before shadowMap.render() has allocated
  // sunRef.current.shadow.map (DepthTexture), or Three.js r183 PCFShadowMap binds a non-shadow
  // dummy texture onto sampler2DShadow causing GL_INVALID_OPERATION (1282)!
  // Instead, normal R3F render frames allocate the shadow map first before drawing shadow receivers.

  // Position camera when view or custom cameraPose / orbitSpec changes
  useEffect(() => {
    if (state.orbitSpec) {
      orbitAngleRef.current = state.orbitSpec.angleRad;
      const { center, radius, elevation, angleRad } = state.orbitSpec;
      camera.position.set(
        center[0] + Math.sin(angleRad) * radius,
        center[1] + elevation,
        center[2] + Math.cos(angleRad) * radius,
      );
      if (controlsRef.current) {
        controlsRef.current.target.set(...center);
        controlsRef.current.update();
      } else {
        camera.lookAt(...center);
      }
      return;
    }
    const pose = state.cameraPose ?? CAMERA_PRESETS[state.view];
    camera.position.set(...pose.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...pose.target);
      controlsRef.current.update();
    } else {
      camera.lookAt(...pose.target);
    }
  }, [state.view, state.cameraPose, state.orbitSpec, camera]);

  // Update directional light shadow casting cleanly via ref
  useEffect(() => {
    if (sunRef.current) {
      sunRef.current.castShadow = state.shadows && !lowTier;
      sunRef.current.shadow.needsUpdate = true;
    }
  }, [state.shadows, lowTier]);

  /**
   * Pixel-only 20-patch sRGB calibration verification (INK-03):
   * Projects all 20 unlit swatch centers in the active signs view, reads the actual
   * WebGL framebuffer pixels, and rejects if <20 centers are sampled or any channel delta > 3.
   * ZERO CPU fallback!
   */
  const measureRenderedPatches = () => {
    if (!swatchGroupRef.current || !showSigns) {
      return {
        measured: false,
        passed: false,
        sampledCount: 0,
        expectedCount: INK_REFERENCE_PATCHES.length,
        maxChannelDelta: null,
        patches: [],
        reason: "Calibration swatch board is not mounted in current isolated view.",
      } satisfies SrgbCalibrationResult;
    }
    // Render a fresh frame into the framebuffer before sampling pixels
    gl.render(scene, camera);
    const rawGl = gl.getContext();
    rawGl.finish();
    const w = gl.domElement.width;
    const h = gl.domElement.height;
    const pixel = new Uint8Array(4);
    const worldPos = new T.Vector3();
    const ndc = new T.Vector3();

    swatchGroupRef.current.updateMatrixWorld(true);
    const patches: PatchMeasurement[] = [];
    let maxDelta = 0;

    for (let i = 0; i < INK_REFERENCE_PATCHES.length; i++) {
      const target = INK_REFERENCE_PATCHES[i];
      const tr = parseInt(target.hex.slice(1, 3), 16);
      const tg = parseInt(target.hex.slice(3, 5), 16);
      const tb = parseInt(target.hex.slice(5, 7), 16);
      const child = swatchGroupRef.current.children[i];
      if (!child) continue;
      child.getWorldPosition(worldPos);
      ndc.copy(worldPos).project(camera);
      if (ndc.x <= -0.99 || ndc.x >= 0.99 || ndc.y <= -0.99 || ndc.y >= 0.99 || ndc.z >= 1) {
        continue;
      }
      const px = Math.round(((ndc.x + 1) * 0.5) * w);
      const py = Math.round(((ndc.y + 1) * 0.5) * h);
      rawGl.readPixels(px, py, 1, 1, rawGl.RGBA, rawGl.UNSIGNED_BYTE, pixel);
      const delta = Math.max(
        Math.abs(pixel[0] - tr),
        Math.abs(pixel[1] - tg),
        Math.abs(pixel[2] - tb),
      );
      maxDelta = Math.max(maxDelta, delta);
      patches.push({
        id: target.id,
        label: target.label,
        hex: target.hex,
        expected: [tr, tg, tb],
        actual: [pixel[0], pixel[1], pixel[2]],
        delta,
      });
    }

    const complete = patches.length === INK_REFERENCE_PATCHES.length;
    const passed = complete && maxDelta <= 3;
    const result: SrgbCalibrationResult = {
      measured: true,
      passed,
      sampledCount: patches.length,
      expectedCount: INK_REFERENCE_PATCHES.length,
      maxChannelDelta: patches.length ? maxDelta : null,
      patches,
      reason: !complete
        ? `Only ${patches.length}/${INK_REFERENCE_PATCHES.length} patch centers visible in viewport.`
        : maxDelta > 3
          ? `Max sRGB channel delta ${maxDelta} exceeds limit 3.`
          : undefined,
    };
    lastCalibrationRef.current = result;
    return result;
  };

  // Expose pixel-only measurement hook & real-time render health/coverage check for harness
  useEffect(() => {
    const win = window as unknown as {
      __inkLabMeasurePatches?: () => SrgbCalibrationResult;
      __inkLabCheckHealth?: () => {
        ready: boolean;
        atlasesReady: boolean;
        atlasErrors: string[];
        glError: number;
        glErrorsObserved: number[];
        shadersOk: boolean;
        shaderCount: number;
        programs: number;
        calls: number;
        triangles: number;
        canvasBuffer: { width: number; height: number };
        dpr: number;
        activeState: {
          view: LabViewId;
          clay: boolean;
          shadows: boolean;
          quality: Quality;
          isolate: boolean;
          hour: number;
          weather: number;
        };
        solidCoverage: {
          passed: boolean;
          solidSamples: number;
          totalSamples: number;
          ratio: number;
          skyRef: [number, number, number];
          groundPixel: [number, number, number];
          centerPixel: [number, number, number];
        };
      };
    };
    win.__inkLabMeasurePatches = measureRenderedPatches;
    win.__inkLabCheckHealth = () => {
      gl.render(scene, camera);
      const rawGl = gl.getContext();
      rawGl.finish();
      const glErr = rawGl.getError();
      if (glErr !== 0) glErrorsObservedRef.current.push(glErr);

      const w = gl.domElement.width;
      const h = gl.domElement.height;
      const px = new Uint8Array(4);
      const readAt = (fx: number, fy: number): [number, number, number] => {
        rawGl.readPixels(
          Math.max(0, Math.min(w - 1, Math.floor(w * fx))),
          Math.max(0, Math.min(h - 1, Math.floor(h * fy))),
          1,
          1,
          rawGl.RGBA,
          rawGl.UNSIGNED_BYTE,
          px,
        );
        return [px[0], px[1], px[2]];
      };

      // Reference upper-corner sky color vs 5x4 grid covering ground + center subject
      const skyRef = readAt(0.06, 0.94);
      const groundPixel = readAt(0.15, 0.12);
      const centerPixel = readAt(0.5, 0.45);
      let solidSamples = 0;
      let totalSamples = 0;
      for (const fx of [0.15, 0.32, 0.5, 0.68, 0.85]) {
        for (const fy of [0.1, 0.25, 0.42, 0.56]) {
          totalSamples++;
          const c = readAt(fx, fy);
          const diff =
            Math.abs(c[0] - skyRef[0]) +
            Math.abs(c[1] - skyRef[1]) +
            Math.abs(c[2] - skyRef[2]);
          if (diff > 28) solidSamples++;
        }
      }
      const ratio = totalSamples ? Number((solidSamples / totalSamples).toFixed(3)) : 0;
      const groundDiff =
        Math.abs(groundPixel[0] - skyRef[0]) +
        Math.abs(groundPixel[1] - skyRef[1]) +
        Math.abs(groundPixel[2] - skyRef[2]);

      const shaders = getInkShaderDiagnostics();
      const shadersOk = shaders.length > 0 && shaders.every((s) => s.anchorsOk);
      return {
        ready: signaledReadyRef.current,
        atlasesReady: atlases.isReady(),
        atlasErrors: atlases.getLoadErrors(),
        glError: glErr,
        glErrorsObserved: [...glErrorsObservedRef.current],
        shadersOk,
        shaderCount: shaders.length,
        programs: gl.info.programs?.length ?? 0,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        canvasBuffer: { width: w, height: h },
        dpr: window.devicePixelRatio,
        activeState: {
          view: state.view,
          clay: state.clay,
          shadows: state.shadows,
          quality: state.quality,
          isolate: state.isolate,
          hour: state.hour,
          weather: state.weather,
        },
        solidCoverage: {
          passed: ratio >= 0.45 && groundDiff > 24,
          solidSamples,
          totalSamples,
          ratio,
          skyRef,
          groundPixel,
          centerPixel,
        },
      };
    };
    return () => {
      delete win.__inkLabMeasurePatches;
      delete win.__inkLabCheckHealth;
    };
  });

  useFrame(({ clock }, dt) => {
    const weather = weatherStateFromIndex(state.weather);

    // Advance stock Surfaces.ts wind clock so the real stock Planting tree sways live!
    surfaceSeconds.value = clock.elapsedTime;
    surfaceWind.value = Math.max(0.25, weather.cloud);

    // Drive continuous deterministic slow orbit when orbitSpec is active
    if (state.orbitSpec) {
      orbitAngleRef.current += state.orbitSpec.speed * Math.min(dt, 0.05);
      const { center, radius, elevation } = state.orbitSpec;
      const a = orbitAngleRef.current;
      camera.position.set(
        center[0] + Math.sin(a) * radius,
        center[1] + elevation,
        center[2] + Math.cos(a) * radius,
      );
      camera.lookAt(...center);
      if (controlsRef.current) {
        controlsRef.current.target.set(...center);
      }
    }

    const lit = updateInkUniformBank(bank, {
      camera,
      renderer: gl,
      sunLight: sunRef.current,
      hour: state.hour,
      weather,
      elapsedSeconds: clock.elapsedTime,
      shadowsEnabled: state.shadows && !lowTier,
      powered: 1.0,
      linePx: 1.8,
    });

    if (sunRef.current) {
      // Slightly angled golden-hour azimuth so arcade reveals & brackets catch crisp side light
      sunRef.current.position.copy(lit.sunDirWorld).multiplyScalar(48);
      sunRef.current.color.copy(lit.key);
      sunRef.current.intensity = lit.sunIntensity;
    }

    // Drive pre-warmed night pool opacity smoothly (zero shader recompilation at dusk!)
    const isNight = state.hour < 5.5 || state.hour > 18.2;
    if (nightPoolMatRef.current) {
      nightPoolMatRef.current.opacity = !state.clay && isNight ? 0.24 : 0.0;
    }

    skyMat.uniforms.uSkyHorizon.value.copy(lit.skyHorizon);
    skyMat.uniforms.uSkyTop.value.copy(lit.skyTop);
    skyMat.uniforms.uSunWorld.value.copy(lit.sunDirWorld);

    if (rainRef.current && rainMatRef.current) {
      const raining = weather.rain > 0.1;
      rainMatRef.current.opacity = raining ? 0.42 : 0.0;
      if (raining) {
        rainRef.current.position.y = -((clock.elapsedTime * 11) % 3.5);
      }
    }

    const now = performance.now();
    // Genuine readiness gate: require all 4 PNG atlases loaded + >= 4 error-free rendered frames
    if (!signaledReadyRef.current && atlases.isReady() && gl.info.render.calls > 0) {
      const err = gl.getContext().getError();
      if (err === 0) {
        cleanFramesRef.current++;
        if (cleanFramesRef.current >= 4) {
          signaledReadyRef.current = true;
          onReady(true);
        }
      } else {
        glErrorsObservedRef.current.push(err);
      }
    }

    if (now - lastDiagTickRef.current > 350) {
      lastDiagTickRef.current = now;

      // Auto-measure when unobstructed signs calibration view is active
      if (state.view === "signs" && !state.clay && !lastCalibrationRef.current.passed) {
        measureRenderedPatches();
      }

      const diagPayload = {
        revision: "ink-v1",
        programs: gl.info.programs?.length ?? 0,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        srgbCalibration: lastCalibrationRef.current,
        shaders: getInkShaderDiagnostics(),
        atlasGutterCheck: verifyAtlasGutters(),
        decodedAtlasBytes: atlases.decodedBytesEstimate,
        languageReviewStatus: atlases.languageReviewStatus,
        creaseStats: {
          archKeptEdges: geos.archCreasesA.keptEdgeCount,
          archRejectedCoplanar: geos.archCreasesA.rejectedCoplanarCount,
          archRejectedConcave: geos.archCreasesA.rejectedConcaveCount,
          concaveKeptEdges: geos.concaveCreases.keptEdgeCount,
          concaveRejectedCoplanar: geos.concaveCreases.rejectedCoplanarCount,
        },
        canopyStats: {
          broadleafNear: geos.broadleafNear.stats,
          broadleafMid: geos.broadleafMid.stats,
          pineNear: geos.pineNear.stats,
          shadowProxyExercised: true,
          groveInstances: showGrove ? 50 : 0,
        },
      };
      (window as unknown as { __inkLabDiagnostics?: unknown }).__inkLabDiagnostics = diagPayload;
      onStats({
        programs: diagPayload.programs,
        calls: diagPayload.calls,
        triangles: diagPayload.triangles,
        srgbMaxDelta: lastCalibrationRef.current.maxChannelDelta,
        srgbSampled: lastCalibrationRef.current.sampledCount,
      });
    }
  });

  const shadowMapSize =
    state.quality === "ultra" ? 2048 : state.quality === "high" ? 2048 : 1024;
  const castShadows = state.shadows && !lowTier;

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={!state.orbitSpec}
        autoRotate={state.orbit && !state.orbitSpec}
        autoRotateSpeed={0.9}
        enableDamping
        dampingFactor={0.08}
      />

      {/* Illustrated Kite Press Sky Dome */}
      <mesh renderOrder={-1000} frustumCulled={false}>
        <sphereGeometry args={[320, 32, 24]} />
        <primitive object={skyMat} attach="material" />
      </mesh>

      {/* Single directional shadow sun (03-RENDERING-SPECIFICATION) */}
      <directionalLight
        ref={sunRef}
        position={[28, 30, -18]}
        intensity={1.0}
        castShadow={castShadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={2}
        shadow-camera-far={140}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={38}
        shadow-camera-bottom={-38}
        shadow-bias={-0.00025}
        shadow-normalBias={0.04}
      />

      {/* Hemisphere fill for real wind-driven stock Planting comparison tree */}
      <hemisphereLight args={["#FFE0C2", "#493956", 0.95]} />

      {/* Clean matte studio floor */}
      <mesh position={[0, -0.08, 0]} receiveShadow material={materials.studioGround}>
        <boxGeometry args={[220, 0.16, 220]} />
      </mesh>

      {/* Rain streaks (always visible with opacity=0 in clear weather so LineBasicMaterial compiles on frame 1 — zero program churn at rain!) */}
      <lineSegments ref={rainRef} geometry={geos.rainGeo} frustumCulled={false}>
        <lineBasicMaterial
          ref={rainMatRef}
          color="#D8E2EC"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </lineSegments>

      {/* ═══ STAGE 1: RECESSED PAKISTANI MERCHANT ARCADE, DEEP REVEALS & JHAROKHA ═══ */}
      {showArch && (
        <group position={[0, 0, -2]}>
          {/* Properly physical-metre tiled salmon sidewalk + dedicated cut-stone curb */}
          <mesh
            geometry={geos.sidewalk}
            material={materials.trimMasonry}
            position={[0, 0.11, 1.85]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.curbLip}
            material={materials.trimMasonry}
            position={[0, 0.12, 4.44]}
            castShadow={castShadows}
            receiveShadow
          />
          {/* Pre-warmed night sidewalk light pools (opacity=0 during day, zero program churn!) */}
          <mesh position={[-2.3, 0.235, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.95, 24]} />
            <meshBasicMaterial
              ref={nightPoolMatRef}
              color="#FFBF56"
              transparent
              opacity={0}
              depthWrite={false}
              blending={T.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[2.3, 0.235, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.95, 24]} />
            <meshBasicMaterial
              color="#FFBF56"
              transparent
              opacity={!state.clay && (state.hour < 5.5 || state.hour > 18.2) ? 0.24 : 0}
              depthWrite={false}
              blending={T.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>

          {/* Cool asphalt roadway */}
          <mesh
            geometry={geos.asphaltRoad}
            material={materials.trimMasonry}
            position={[0, 0.0, 8.55]}
            receiveShadow
          />

          {/* Two hollow arched masonry bays with 0.92 m deep reveals */}
          <mesh
            geometry={geos.archBayA}
            material={materials.trimMasonry}
            position={[-2.3, 0.22, 0]}
            castShadow={castShadows}
            receiveShadow
          />
          {!state.clay && (
            <mesh
              geometry={geos.archCreasesA.geometry}
              material={materials.crease}
              position={[-2.3, 0.22, 0]}
            />
          )}
          <mesh
            geometry={geos.archBayB}
            material={materials.trimMasonry}
            position={[2.3, 0.22, 0]}
            castShadow={castShadows}
            receiveShadow
          />
          {!state.clay && (
            <mesh
              geometry={geos.archCreasesA.geometry}
              material={materials.crease}
              position={[2.3, 0.22, 0]}
            />
          )}

          {/* Deep modeled interior return walls + timber shop counters so clay reveals read crisply */}
          {[-4.44, 0, 4.44].map((rx) => (
            <mesh
              key={rx}
              geometry={geos.returnWall}
              material={materials.trimMasonry}
              position={[rx, 2.72, -1.05]}
              castShadow={castShadows}
              receiveShadow
            />
          ))}
          <mesh
            geometry={geos.shopCounter}
            material={materials.trimMasonry}
            position={[-2.3, 0.77, -1.15]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.shopCounter}
            material={materials.trimMasonry}
            position={[2.3, 0.77, -1.15]}
            castShadow={castShadows}
            receiveShadow
          />

          {/* Recessed shopfront back wall & hatched arch soffit ceiling */}
          <mesh
            geometry={geos.soffitBack}
            material={materials.trimMasonry}
            position={[0, 2.72, -1.82]}
            receiveShadow
          />
          <mesh
            geometry={geos.soffitCeiling}
            material={materials.trimMasonry}
            position={[0, 5.05, -0.88]}
            receiveShadow
          />

          {/* Cut-stone spring cornice */}
          <mesh
            geometry={geos.copingCornice}
            material={materials.trimMasonry}
            position={[0, 5.42, -0.02]}
            castShadow={castShadows}
            receiveShadow
          />
          {!state.clay && (
            <mesh
              geometry={geos.corniceCreases.geometry}
              material={materials.crease}
              position={[0, 5.42, -0.02]}
            />
          )}

          {/* Upper stepped brick & lime-plaster storeys */}
          <mesh
            geometry={geos.upperWallA}
            material={materials.trimMasonry}
            position={[-2.3, 7.22, -0.58]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.upperWallB}
            material={materials.trimMasonry}
            position={[2.3, 7.02, -0.58]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.parapetCap}
            material={materials.trimMasonry}
            position={[0, 9.35, 0.12]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.roofSlope}
            material={materials.trimMasonry}
            position={[0, 9.15, -1.25]}
            rotation={[0.14, 0, 0]}
            castShadow={castShadows}
          />

          {/* Projecting Teal Timber Jharokha with 3 carved brackets */}
          <group position={[-2.3, 7.05, 0.85]}>
            <mesh
              geometry={geos.jharokhaBody}
              material={materials.trimJoinery}
              castShadow={castShadows}
              receiveShadow
            />
            {!state.clay && (
              <>
                <mesh geometry={geos.jharokhaHull} material={materials.hull} />
                <mesh geometry={geos.jharokhaCreases.geometry} material={materials.crease} />
              </>
            )}
            <mesh
              geometry={geos.jharokhaHood}
              material={materials.trimJoinery}
              position={[0, 1.38, 0.12]}
              rotation={[0.14, 0, 0]}
              castShadow={castShadows}
            />
            {[-0.95, 0, 0.95].map((bx) => (
              <group key={bx} position={[bx, -1.55, -0.14]}>
                <mesh geometry={geos.bracket} material={materials.trimMasonry} castShadow={castShadows} receiveShadow />
                {!state.clay && (
                  <mesh geometry={geos.bracketCreases.geometry} material={materials.crease} />
                )}
              </group>
            ))}
          </group>

          {/* Teal louvered shutters */}
          <mesh
            geometry={geos.shutterPanel}
            material={materials.trimJoinery}
            position={[2.3, 7.05, 0.36]}
            castShadow={castShadows}
            receiveShadow
          />

          {/* Extruded fascia signs */}
          <mesh geometry={geos.signGeos[0]} material={materials.signBoard} position={[-2.3, 4.78, 0.56]} castShadow={castShadows} />
          <mesh geometry={geos.signGeos[1]} material={materials.signBoard} position={[2.3, 4.78, 0.56]} castShadow={castShadows} />

          {/* Striped cloth awnings + bougainvillea vine */}
          <mesh
            geometry={geos.awningSlope}
            material={materials.trimAwning}
            position={[-2.3, 3.85, 1.15]}
            rotation={[0.36, 0, 0]}
            castShadow={castShadows}
            receiveShadow
          />
          <mesh
            geometry={geos.awningTeal}
            material={materials.trimAwning}
            position={[2.3, 3.85, 1.15]}
            rotation={[0.36, 0, 0]}
            castShadow={castShadows}
            receiveShadow
          />
          <group position={[4.15, 1.35, 0.55]}>
            <mesh geometry={geos.vine.branches} material={materials.bark} castShadow={castShadows} />
            <mesh geometry={geos.vine.blossoms} material={materials.foliageSpray} castShadow={castShadows} />
          </group>

          {/* Pierced sandstone garden parapet */}
          <mesh
            geometry={geos.jaliFence}
            material={materials.trimMasonry}
            position={[-6.8, 0.82, 2.2]}
            rotation={[0, 0.25, 0]}
            castShadow={castShadows}
            receiveShadow
          />
        </group>
      )}

      {/* ═══ STAGE 2: YELLOW COUPE FENDER + COBALT KURTA CLOTH STUDY ═══ */}
      {showFender && (
        <group position={[-6.4, 0.08, 3.6]} rotation={[0, 0.32, 0]}>
          <group position={[0, 0.78, 0]}>
            <mesh geometry={geos.coupeBody} material={materials.coupeYellow} castShadow={castShadows} receiveShadow />
            {!state.clay && <mesh geometry={geos.coupeHull} material={materials.hull} />}
            <mesh geometry={geos.coupeGlassGeo} material={materials.coupeGlass} position={[0, 0.56, -0.35]} rotation={[0.32, 0, 0]} />
            <mesh position={[0, 0.04, 1.31]} material={materials.coupeDark}>
              <boxGeometry args={[1.82, 0.26, 0.06]} />
            </mesh>
            {[-0.64, -0.44, 0.44, 0.64].map((lx) => (
              <mesh key={lx} position={[lx, 0.04, 1.35]} material={materials.coupeTail}>
                <boxGeometry args={[0.16, 0.14, 0.03]} />
              </mesh>
            ))}
            <mesh position={[0, -0.24, 1.36]} material={materials.coupeChrome} castShadow={castShadows}>
              <boxGeometry args={[1.94, 0.12, 0.12]} />
            </mesh>
            {[-0.96, 0.96].map((wx) => (
              <group key={wx} position={[wx, -0.42, 0.06]}>
                <mesh geometry={geos.coupeWheel} material={materials.coupeDark} castShadow={castShadows} />
                {!state.clay && <mesh geometry={geos.coupeWheelHull} material={materials.hullFine} />}
              </group>
            ))}
          </group>

          <group position={[2.25, 0.92, 0.5]}>
            <mesh geometry={geos.kurtaGeo} material={materials.kurtaCobalt} castShadow={castShadows} receiveShadow />
            {!state.clay && <mesh geometry={geos.kurtaHull} material={materials.hull} />}
            <mesh geometry={geos.bagGeo} material={materials.bagOchre} position={[-0.32, -0.18, 0.22]} rotation={[0.1, 0.25, 0.18]} castShadow={castShadows} />
            {!state.clay && (
              <mesh geometry={geos.bagHull} material={materials.hullFine} position={[-0.32, -0.18, 0.22]} rotation={[0.1, 0.25, 0.18]} />
            )}
          </group>
        </group>
      )}

      {/* ═══ STAGE 3: UNOBSTRUCTED 20-PATCH sRGB CHART & SIGN GALLERY (INK-03/04) ═══ */}
      {showSigns && (
        <group position={[-12.2, 0, -1.6]}>
          <mesh position={[-2.4, 2.35, -0.08]} material={materials.coupeDark} castShadow={castShadows}>
            <boxGeometry args={[3.4, 2.8, 0.12]} />
          </mesh>
          <group ref={swatchGroupRef} position={[-2.4, 2.35, 0.02]}>
            {INK_REFERENCE_PATCHES.map((p, i) => {
              const col = i % 5;
              const row = Math.floor(i / 5);
              return (
                <mesh
                  key={p.id}
                  position={[(col - 2) * 0.62, (1.5 - row) * 0.62, 0]}
                  material={patchMaterials[i]}
                >
                  <planeGeometry args={[0.52, 0.52]} />
                </mesh>
              );
            })}
          </group>
          {geos.signGeos.map((g, i) => (
            <mesh
              key={i}
              geometry={g}
              material={materials.signBoard}
              position={[2.0, 1.0 + i * 1.28, -0.3 + i * 0.18]}
              rotation={[0, -0.22, 0]}
              castShadow={castShadows}
            />
          ))}
        </group>
      )}

      {/* ═══ STAGE 4: ISOLATED CONCAVE OPENING & STRUCTURAL INK TURNTABLE (INK-05) ═══ */}
      {showConcave && (
        <group position={[9.8, 0.0, 1.4]}>
          <mesh
            geometry={geos.concaveArch}
            material={materials.trimMasonry}
            castShadow={castShadows}
            receiveShadow
          />
          {!state.clay && (
            <>
              <mesh geometry={geos.concaveCreases.geometry} material={materials.crease} />
              <mesh geometry={geos.concaveHull} material={materials.hull} />
            </>
          )}
        </group>
      )}

      {/* ═══ STAGE 5: INSTANCED-NORMAL PARITY PROOF (03-RENDERING-SPECIFICATION) ═══ */}
      {showParity && (
        <group>
          {parityTransforms.map((tr, i) => (
            <mesh
              key={i}
              geometry={geos.parityGeo}
              material={materials.parityBrick}
              position={tr.pos}
              rotation={tr.rot}
              scale={tr.scale}
              castShadow={castShadows}
              receiveShadow
            />
          ))}
          <instancedMesh
            ref={parityInstRef}
            args={[geos.parityGeo, undefined, 4]}
            material={materials.parityBrick}
            castShadow={castShadows}
            receiveShadow
          />
        </group>
      )}

      {/* ═══ STAGE 6: REAL WIND-DRIVEN STOCK PLANTING vs KITE PRESS CANOPY & SHADOW PROXY (INK-06) ═══ */}
      {showTrees && (
        <group>
          {/* Left: Actual wind-driven stock Planting/Boughs component */}
          {!state.singleTreeOnly && (
            <>
              <Planting rows={STOCK_TRUNK_ROWS} kind="trunk" />
              <Planting rows={STOCK_CROWN_ROWS} kind="crown" />
            </>
          )}

          {/* Center-Left: Kite Press Broadleaf NEAR inside carved stone planter (casts via shadowProxy!) */}
          <group position={[21.1, 0, -1.0]}>
            <mesh geometry={geos.planterCurb} material={materials.trimMasonry} position={[0, 0.26, 0]} castShadow={castShadows} receiveShadow />
            <mesh geometry={geos.planterSoil} material={materials.bark} position={[0, 0.24, 0]} receiveShadow />
            <group position={[0, 0.46, 0]}>
              <mesh geometry={geos.broadleafNear.trunk} material={materials.bark} receiveShadow />
              <mesh geometry={geos.broadleafNear.lobes} material={materials.foliageLobe} receiveShadow />
              {/* Actual low-poly shadowProxy casting directional shadows! */}
              <mesh
                geometry={geos.broadleafNear.shadowProxy}
                material={materials.shadowOnly}
                castShadow={castShadows}
              />
              {!state.clay && (
                <>
                  <mesh geometry={geos.broadleafNearTrunkHull} material={materials.hullFine} />
                  <mesh geometry={geos.broadleafNearLobeHull} material={materials.hullFine} />
                </>
              )}
              {state.showSprays && geos.broadleafNear.sprays && (
                <mesh geometry={geos.broadleafNear.sprays} material={materials.foliageSpray} />
              )}
            </group>
          </group>

          {/* Center-Right: Upgraded 5-lobe Kite Press Broadleaf MID LOD (casts via shadowProxy!) */}
          {!state.singleTreeOnly && (
            <group position={[26.7, 0, -1.0]}>
              <mesh geometry={geos.broadleafMid.trunk} material={materials.bark} receiveShadow />
              <mesh geometry={geos.broadleafMid.lobes} material={materials.foliageLobe} receiveShadow />
              <mesh
                geometry={geos.broadleafMid.shadowProxy}
                material={materials.shadowOnly}
                castShadow={castShadows}
              />
              {!state.clay && <mesh geometry={geos.broadleafMidLobeHull} material={materials.hullFine} />}
            </group>
          )}

          {/* Far-Right: Kite Press Himalayan Deodar Pine (casts via shadowProxy!) */}
          {!state.singleTreeOnly && (
            <group position={[31.7, 0, -1.0]}>
              <mesh geometry={geos.pineNear.trunk} material={materials.bark} receiveShadow />
              <mesh geometry={geos.pineNear.lobes} material={materials.foliageLobe} receiveShadow />
              <mesh
                geometry={geos.pineNear.shadowProxy}
                material={materials.shadowOnly}
                castShadow={castShadows}
              />
              {!state.clay && <mesh geometry={geos.pineNearLobeHull} material={materials.hullFine} />}
              {state.showSprays && geos.pineNear.sprays && (
                <mesh geometry={geos.pineNear.sprays} material={materials.foliageSpray} />
              )}
            </group>
          )}
        </group>
      )}

      {/* INK-10 Gate C Merchant Arcade + Quay Clock Tower isolated study (clay & color turntables) */}
      {showGateC && (
        <group position={[-54, 0, -4]}>
          <group position={[-11, 0, 0]}>
            <mesh geometry={geos.gateCArcade.masonry} material={materials.trimMasonry} castShadow={castShadows} receiveShadow />
            <mesh geometry={geos.gateCArcade.interiors} material={materials.trimMasonry} receiveShadow />
            <mesh geometry={geos.gateCArcade.signs} material={materials.signBoard} castShadow={castShadows} receiveShadow />
            <mesh geometry={geos.gateCArcade.accentDark} material={materials.coupeDark} castShadow={castShadows} />
            {!state.clay && <mesh geometry={geos.gateCArcade.creases} material={materials.crease} />}
          </group>
          <group position={[11, 0, -2]}>
            <mesh geometry={geos.gateCClock.masonry} material={materials.trimMasonry} castShadow={castShadows} receiveShadow />
            <mesh geometry={geos.gateCClock.tealTrim} material={materials.kurtaCobalt} castShadow={castShadows} receiveShadow />
            <mesh geometry={geos.gateCClock.illuminated} material={materials.coupeChrome} />
            <mesh geometry={geos.gateCClock.darkInk} material={materials.coupeDark} />
            {!state.clay && <mesh geometry={geos.gateCClock.hull} material={materials.hull} />}
            {!state.clay && <mesh geometry={geos.gateCClock.creases} material={materials.crease} />}
          </group>
        </group>
      )}

      {/* 50-instance broadleaf grove benchmark exercising instanced shadowProxy */}
      {showGrove && (
        <group>
          <instancedMesh
            ref={groveTrunkRef}
            args={[geos.broadleafNear.trunk, undefined, 50]}
            material={materials.bark}
            receiveShadow
          />
          <instancedMesh
            ref={groveLobeRef}
            args={[geos.broadleafNear.lobes, undefined, 50]}
            material={materials.foliageLobe}
            receiveShadow
          />
          <instancedMesh
            ref={groveShadowRef}
            args={[geos.broadleafNear.shadowProxy, undefined, 50]}
            material={materials.shadowOnly}
            castShadow={castShadows}
          />
          {state.showSprays && (
            <instancedMesh
              ref={groveSprayRef}
              args={[geos.broadleafNear.sprays!, undefined, 50]}
              material={materials.foliageSpray}
            />
          )}
        </group>
      )}
    </>
  );
}

export function InkLab() {
  const [state, setState] = useState<LabState>(() => {
    let hour = 16.75;
    let weather = 0;
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search);
      const hp = q.get("hour");
      if (hp !== null && hp !== "" && Number.isFinite(Number(hp))) {
        hour = ((Number(hp) % 24) + 24) % 24;
      }
      const wp = q.get("weather");
      if (wp !== null && wp !== "" && Number.isInteger(Number(wp))) {
        weather = Math.max(0, Math.min(4, Number(wp)));
      }
    }
    return {
      hour,
      weather,
      view: "hero",
      clay: false,
      shadows: true,
      quality: "high",
      orbit: false,
      grove: false,
      hud: true,
      isolate: true,
      showSprays: true,
      singleTreeOnly: false,
      cameraPose: null,
      orbitSpec: null,
    };
  });

  const [labReady, setLabReady] = useState(false);
  const [stats, setStats] = useState({
    programs: 0,
    calls: 0,
    triangles: 0,
    srgbMaxDelta: null as number | null,
    srgbSampled: 0,
  });

  useEffect(() => {
    const win = window as unknown as {
      __inkLabSet?: (patch: Partial<LabState>) => void;
    };
    win.__inkLabSet = (patch) => {
      setState((prev) => ({ ...prev, ...patch }));
    };
    return () => {
      delete win.__inkLabSet;
    };
  }, []);

  const dpr: number | [number, number] =
    state.quality === "low"
      ? 1
      : [1, state.quality === "ultra" ? 2 : state.quality === "high" ? 1.5 : 1.25];

  return (
    <div
      data-ink-mode="lab"
      data-ink-lab-ready={labReady ? "1" : "0"}
      className="relative h-screen w-screen overflow-hidden bg-[#171C30] text-[#FFF0D6]"
    >
      <Canvas
        dpr={dpr}
        shadows="percentage"
        gl={{
          antialias: state.quality !== "low",
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = T.NoToneMapping;
          gl.toneMappingExposure = 1.0;
          gl.outputColorSpace = T.SRGBColorSpace;
          gl.shadowMap.type = T.PCFShadowMap;
        }}
        camera={{ position: CAMERA_PRESETS.hero.pos, fov: 55, near: 0.35, far: 1200 }}
      >
        <LabScene state={state} onStats={setStats} onReady={setLabReady} />
      </Canvas>

      {state.hud && (
        <aside className="pointer-events-auto absolute left-3 top-3 z-40 max-w-sm rounded-xl border border-[#44ACAF]/40 bg-[#171C30]/92 p-3 text-xs shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2 border-b border-[#525276]/50 pb-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFCD32]">
                Project Ink · Gate B Laboratory (v2)
              </div>
              <div className="text-[11px] text-[#FFD3AB]/85">
                Direct Output · Kite Press v1 · Isolated Turntables
              </div>
            </div>
            <button
              className="rounded border border-[#525276] px-2 py-0.5 text-[10px] hover:bg-[#343751]"
              onClick={() => setState((s) => ({ ...s, hud: false }))}
            >
              Hide
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {(
              [
                ["hero", "Hero"],
                ["arch", "Arch"],
                ["fender", "Coupe"],
                ["signs", "Signs/Chart"],
                ["concave", "Ink/Concave"],
                ["trees", "Trees"],
                ["treesBack", "Backlight"],
                ["grove", "50 Grove"],
                ["parity", "Inst Parity"],
              ] as [LabViewId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() =>
                  setState((s) => ({
                    ...s,
                    view: id,
                    cameraPose: null,
                    orbitSpec: null,
                    grove: id === "grove",
                  }))
                }
                className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                  state.view === id
                    ? "bg-[#CF6449] text-[#FFF0D6]"
                    : "bg-[#343751]/70 text-[#FFD3AB] hover:bg-[#525276]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#FFD3AB]/70">
              <span>Lighting Key ({state.hour.toFixed(2)}h)</span>
            </div>
            <input
              type="range"
              min={0}
              max={23.95}
              step={0.05}
              value={state.hour}
              onChange={(e) => setState((s) => ({ ...s, hour: Number(e.target.value) }))}
              className="mt-1 w-full accent-[#FFCD32]"
            />
            <div className="mt-1 flex flex-wrap gap-1">
              {INK_TIME_KEYS.map((k) => (
                <button
                  key={k.name}
                  onClick={() => setState((s) => ({ ...s, hour: k.hour }))}
                  className="rounded bg-[#343751]/80 px-1.5 py-0.5 text-[10px] hover:bg-[#525276]"
                >
                  {k.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1">
            {["Clear", "Cloud", "Fog", "Rain", "Snow"].map((name, i) => (
              <button
                key={name}
                onClick={() => setState((s) => ({ ...s, weather: i }))}
                className={`rounded px-2 py-0.5 text-[10px] ${
                  state.weather === i
                    ? "bg-[#14777A] text-white"
                    : "bg-[#343751]/70 text-[#FFD3AB]"
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Lab Quality"
              value={state.quality}
              onChange={(e) => setState((s) => ({ ...s, quality: e.target.value as Quality }))}
              className="rounded bg-[#343751] px-2 py-1 text-[11px] text-white"
            >
              <option value="low">Low (No Shadow)</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="ultra">Ultra</option>
            </select>
            <button
              onClick={() => setState((s) => ({ ...s, clay: !s.clay }))}
              className={`rounded px-2 py-1 text-[10px] ${
                state.clay ? "bg-[#EDAA29] font-bold text-[#171C30]" : "bg-[#343751]"
              }`}
            >
              {state.clay ? "Clay: ON" : "Clay: OFF"}
            </button>
            <button
              onClick={() => setState((s) => ({ ...s, shadows: !s.shadows }))}
              className={`rounded px-2 py-1 text-[10px] ${
                state.shadows ? "bg-[#14777A]" : "bg-[#343751]"
              }`}
            >
              {state.shadows ? "Shadows: ON" : "Shadows: OFF"}
            </button>
            <button
              onClick={() => setState((s) => ({ ...s, isolate: !s.isolate }))}
              className={`rounded px-2 py-1 text-[10px] ${
                state.isolate ? "bg-[#14777A]" : "bg-[#343751]"
              }`}
            >
              {state.isolate ? "Isolate: ON" : "Isolate: OFF"}
            </button>
            <button
              onClick={() => setState((s) => ({ ...s, showSprays: !s.showSprays }))}
              className={`rounded px-2 py-1 text-[10px] ${
                state.showSprays ? "bg-[#51792E]" : "bg-[#343751]"
              }`}
            >
              Sprays
            </button>
          </div>

          <div className="mt-2.5 border-t border-[#525276]/50 pt-2 font-mono text-[10px] text-[#FFD3AB]/85">
            <div>
              Programs: <b>{stats.programs}</b> · Calls: <b>{stats.calls}</b> · Tris:{" "}
              <b>{Math.round(stats.triangles / 1000)}k</b>
            </div>
            <div>
              Pixels sRGB ({stats.srgbSampled}/20):{" "}
              <b>{stats.srgbMaxDelta === null ? "unmeasured" : `${stats.srgbMaxDelta} / 3`}</b> ·
              Gutter: <b>8 px</b>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

export default InkLab;
