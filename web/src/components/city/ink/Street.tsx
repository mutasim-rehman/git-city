"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildSiteArcadeBundle, mergeArcadeBundles } from "./Arcade";
import { loadInkAtlases, TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import { buildQuayClockTower } from "./Clock";
import { createCreaseStripMaterial, createSilhouetteHullMaterial } from "./Contours";
import {
  createInkMaterial,
  createInkUniformBank,
  updateInkUniformBank,
} from "./InkMaterial";
import { INK_SWATCHES, weatherStateFromIndex } from "./Palette";
import { INK_GATE_C_STREET_CUTOUT, type InkStreetManifest } from "./Sites";

function normGeo(raw: T.BufferGeometry): T.BufferGeometry {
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

function mergeList(parts: T.BufferGeometry[]): T.BufferGeometry {
  if (!parts.length) {
    const empty = new T.BufferGeometry();
    empty.setAttribute("position", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("uv", new T.BufferAttribute(new Float32Array(0), 2));
    return empty;
  }
  const n = parts.map(normGeo);
  const merged = mergeGeometries(n, false);
  n.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("[INK-11] mergeGeometries failed in Street.tsx");
  return merged;
}

/**
 * Subdivided physical-metre atlas box: guarantees crisp rectangular salmon pavers,
 * cut-stone curbs, and asphalt wheel tracks with ZERO UV stretching over 120 m street spans!
 */
function tiledBox(
  w: number,
  h: number,
  d: number,
  region: AtlasRegion,
  x: number,
  y: number,
  z: number,
  rotateTopUV90 = false,
  subU: readonly [number, number] = [0, 1],
): T.BufferGeometry {
  const repeatW = region.physicalWidthM || 4.0;
  const repeatH = region.physicalHeightM || 4.0;
  const segX = Math.max(1, Math.min(48, Math.ceil(w / repeatW)));
  const segY = Math.max(1, Math.min(8, Math.ceil(h / repeatH)));
  const segZ = Math.max(1, Math.min(48, Math.ceil(d / repeatH)));
  const g = new T.BoxGeometry(w, h, d, segX, segY, segZ).toNonIndexed();
  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const pad = 2.5 / 2048;
  const baseU0 = region.u0 + pad;
  const baseDu = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const u0 = baseU0 + subU[0] * baseDu;
  const du = Math.max(0.001, (subU[1] - subU[0]) * baseDu);
  const v0 = region.v0 + pad;
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);

  for (let i = 0; i < pos.count; i += 6) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    let minA = Infinity;
    let maxA = -Infinity;
    let minB = Infinity;
    let maxB = -Infinity;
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
    const fracA = Math.min(1, spanA / repeatW);
    const fracB = Math.min(1, spanB / repeatH);
    for (let k = 0; k < 6; k++) {
      const idx = i + k;
      const a = ny > 0.5 ? pos.getX(idx) : nx > 0.5 ? pos.getZ(idx) : pos.getX(idx);
      const b = ny > 0.5 ? pos.getZ(idx) : pos.getY(idx);
      const lu = ((a - minA) / spanA) * fracA;
      const lv = ((b - minB) / spanB) * fracB;
      if (ny > 0.5 && rotateTopUV90) {
        uv.setXY(idx, u0 + lv * du, v0 + lu * dv);
      } else {
        uv.setXY(idx, u0 + lu * du, v0 + lv * dv);
      }
    }
  }
  uv.needsUpdate = true;
  g.translate(x, y, z);
  return g;
}

interface StreetPavingSet {
  readonly paving: T.BufferGeometry;
  readonly roadPaint: T.BufferGeometry;
  readonly buntingRed: T.BufferGeometry;
  readonly buntingGold: T.BufferGeometry;
  readonly buntingTeal: T.BufferGeometry;
  readonly lanternPoles: T.BufferGeometry;
  readonly lanternBulbs: T.BufferGeometry;
  dispose(): void;
}

/**
 * Build the exclusive continuous Gate C street surface along 1h-3 (x=0..288, z=-1155):
 * - Cool asphalt roadway split cleanly around junction bounds + unioned junction top faces
 * - Interrupted ivory center dashes
 * - Cut-stone curbs at ±7.5 m with 12 m open junction clearances at x=0, 144, 288
 * - Continuous salmon-paved sidewalks spanning ±7.5..±17.5 m right up to arcade fronts
 * - Festive overhead bunting strings above 9.5 m (clear of traffic and clock sightline)
 * - Warm curb-edge lantern posts outside the 9–11.6 m pedestrian walking strip
 */
function buildGateCStreetscape(manifest: InkStreetManifest): StreetPavingSet {
  const pavingParts: T.BufferGeometry[] = [];
  const paintParts: T.BufferGeometry[] = [];
  const buntRed: T.BufferGeometry[] = [];
  const buntGold: T.BufferGeometry[] = [];
  const buntTeal: T.BufferGeometry[] = [];
  const poleParts: T.BufferGeometry[] = [];
  const bulbParts: T.BufferGeometry[] = [];

  const axisZ = manifest.streetAxisZ; // -1155
  const curb = manifest.curbHalfWidth; // 7.5 m
  const junctions = INK_GATE_C_STREET_CUTOUT.junctions;

  // 1. Roadway asphalt between exact junction apron edges (flush to perpendicular street widths:
  //    x=0 avenue [-10, 10], x=144 street [136.5, 151.5], x=288 street [280.5, 295.5] -> ZERO overlap!)
  const blockSpans: Array<[number, number]> = [
    [junctions[0].maxX, junctions[1].minX], // [10.0, 136.5]
    [junctions[1].maxX, junctions[2].minX], // [151.5, 280.5]
  ];
  for (const [x0, x1] of blockSpans) {
    const len = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    // Sample ONLY clean slate asphalt strip subU=[0.70, 0.95] (zero repeated baked dashes or patch corners!)
    pavingParts.push(tiledBox(len, 0.22, curb * 2, TRIM_REGIONS.asphalt, cx, -0.04, axisZ, true, [0.7, 0.95]));

    // Interrupted ivory center dashes (kept cleanly outside crosswalk zones x0+6 .. x1-6)
    for (let dx = x0 + 9; dx < x1 - 7; dx += 12) {
      paintParts.push(new T.BoxGeometry(5.2, 0.024, 0.26).toNonIndexed().translate(dx, 0.084, axisZ));
    }
    // Subtle gutter-edge guide lines stopping cleanly before crosswalk zebra zones
    const edgeLen = Math.max(4, len - 10);
    for (const side of [-1, 1]) {
      paintParts.push(new T.BoxGeometry(edgeLen, 0.022, 0.12).toNonIndexed().translate(cx, 0.082, axisZ + side * (curb - 0.65)));
    }

    // Continuous salmon sidewalks + cut-stone curb lip on BOTH north and south sides
    // Flush with perpendicular street curbs (leaving full 20 m / 15 m / 15 m junction clearances!)
    const walkSpanD = 10.5; // spans 7.5 m .. 18.0 m from axisZ
    for (const side of [-1, 1]) {
      const curbZ = axisZ + side * (curb + 0.16);
      const walkZ = axisZ + side * (curb + 0.32 + walkSpanD * 0.5);
      pavingParts.push(
        tiledBox(len, 0.24, 0.32, TRIM_REGIONS.stone, cx, 0.08, curbZ),
        tiledBox(len, 0.22, walkSpanD, TRIM_REGIONS.salmonPaving, cx, 0.06, walkZ),
      );
    }

    // Warm curb-edge street lanterns at ±8.15 m (outside the 9–11.6 m pedestrian walking strip)
    for (let lx = x0 + 18; lx < x1 - 12; lx += 34) {
      for (const side of [-1, 1]) {
        const lz = axisZ + side * 8.15;
        const post = new T.CylinderGeometry(0.08, 0.11, 5.2, 6).toNonIndexed();
        post.translate(lx, 2.6, lz);
        poleParts.push(post);
        const arm = new T.BoxGeometry(0.1, 0.1, 0.72).toNonIndexed();
        arm.translate(lx, 5.15, lz - side * 0.32);
        poleParts.push(arm);
        const bulb = new T.BoxGeometry(0.42, 0.56, 0.42).toNonIndexed();
        bulb.translate(lx, 4.92, lz - side * 0.56);
        bulbParts.push(bulb);
      }
    }
  }

  // 2. Exact single-owner junction top aprons at x=0 (20×15 m), x=144 (15×15 m), x=288 (15×15 m)
  //    Flush at y = -0.04 (top 0.070 m) with ZERO stock paving, edge stripes, or center dashes inside!
  for (const j of junctions) {
    const jw = j.maxX - j.minX;
    const jd = j.maxZ - j.minZ;
    pavingParts.push(tiledBox(jw, 0.22, jd, TRIM_REGIONS.asphalt, j.x, -0.04, axisZ, true, [0.7, 0.95]));

    // Painted crosswalk zebra bars placed strictly OUTSIDE the apron on Ink approaches only
    for (const dir of [-1, 1]) {
      if (j.x === 0 && dir === -1) continue;
      if (j.x === 288 && dir === 1) continue;
      const cx = (dir === -1 ? j.minX : j.maxX) + dir * 2.2;
      for (let zOff = -5.4; zOff <= 5.4; zOff += 1.8) {
        paintParts.push(new T.BoxGeometry(2.4, 0.024, 0.72).toNonIndexed().translate(cx, 0.086, axisZ + zOff));
      }
    }
  }

  // 3. Quay Clock Tower stone apron plaza pad at (407, -1179) (leaves 4 m clearance from cinema plaza!)
  pavingParts.push(
    tiledBox(14.8, 0.22, 14.8, TRIM_REGIONS.salmonPaving, manifest.clock.x, 0.04, manifest.clock.z),
    tiledBox(15.2, 0.24, 0.36, TRIM_REGIONS.stone, manifest.clock.x, 0.06, manifest.clock.z + 7.4),
    tiledBox(15.2, 0.24, 0.36, TRIM_REGIONS.stone, manifest.clock.x, 0.06, manifest.clock.z - 7.4),
  );

  // 4. Festive overhead bunting strings above 9.5 m + high Basant paper kites framing the skyline (P1 reference!)
  const buntingXs = [36, 76, 114, 184, 224, 258];
  for (const bx of buntingXs) {
    const span = 22.0;
    const segments = 12;
    for (let i = 0; i < segments; i++) {
      const t0 = i / segments;
      const t1 = (i + 1) / segments;
      const tm = (t0 + t1) * 0.5;
      const z0 = axisZ - span * 0.5 + t0 * span;
      const z1 = axisZ - span * 0.5 + t1 * span;
      const zm = (z0 + z1) * 0.5;
      const sag = (t: number) => 11.4 - Math.sin(t * Math.PI) * 1.45; // lowest point = 9.95 m (> 9 m!)
      const ym = sag(tm);
      const wireLen = Math.hypot(z1 - z0, sag(t1) - sag(t0));
      const wire = new T.BoxGeometry(0.05, 0.05, wireLen).toNonIndexed();
      wire.translate(bx, ym, zm);
      poleParts.push(wire);

      // Triangular festive pennant hanging from cable
      const pen = new T.ConeGeometry(0.32, 0.58, 3).toNonIndexed();
      pen.rotateX(Math.PI);
      pen.translate(bx, ym - 0.3, zm);
      if (i % 3 === 0) buntRed.push(pen);
      else if (i % 3 === 1) buntGold.push(pen);
      else buntTeal.push(pen);
    }
  }

  // Colorful high-flying Basant diamond kites above the street canyon (y = 26..38 m, clear of traffic & clock dial!)
  const kites: Array<{ x: number; y: number; z: number; size: number; color: "red" | "gold" | "teal"; tilt: number }> = [
    { x: 162, y: 29.5, z: axisZ + 7.5, size: 1.85, color: "red", tilt: 0.32 },
    { x: 215, y: 34.0, z: axisZ - 8.2, size: 1.45, color: "gold", tilt: -0.25 },
    { x: 252, y: 31.5, z: axisZ + 11.0, size: 1.55, color: "teal", tilt: 0.2 },
    { x: 318, y: 37.5, z: axisZ - 4.5, size: 1.9, color: "red", tilt: -0.28 },
  ];
  for (const k of kites) {
    const diamond = new T.BoxGeometry(0.08, k.size, k.size).toNonIndexed();
    diamond.rotateX(Math.PI * 0.25);
    diamond.rotateZ(k.tilt);
    diamond.translate(k.x, k.y, k.z);
    if (k.color === "red") buntRed.push(diamond);
    else if (k.color === "gold") buntGold.push(diamond);
    else buntTeal.push(diamond);
  }

  const paving = mergeList(pavingParts);
  const roadPaint = mergeList(paintParts);
  const buntingRed = mergeList(buntRed);
  const buntingGold = mergeList(buntGold);
  const buntingTeal = mergeList(buntTeal);
  const lanternPoles = mergeList(poleParts);
  const lanternBulbs = mergeList(bulbParts);

  return {
    paving,
    roadPaint,
    buntingRed,
    buntingGold,
    buntingTeal,
    lanternPoles,
    lanternBulbs,
    dispose() {
      paving.dispose();
      roadPaint.dispose();
      buntingRed.dispose();
      buntingGold.dispose();
      buntingTeal.dispose();
      lanternPoles.dispose();
      lanternBulbs.dispose();
    },
  };
}

export interface InkStreetProps {
  manifest: InkStreetManifest;
  hour: number;
  rain: number;
  fog: number;
  quality: "low" | "medium" | "high" | "ultra";
  powered?: boolean;
  showDebugBounds?: boolean;
}

/**
 * Single exclusive Gate C visual layer for the nine commercial lots + Quay Clock Tower +
 * split continuous Kite Press streetscape. Mounted ONLY when `inkMode === "slice"`.
 */
export function InkStreet({
  manifest,
  hour,
  rain,
  fog,
  quality,
  powered = true,
  showDebugBounds = false,
}: InkStreetProps) {
  const { gl, camera } = useThree();
  const lowTier = quality === "low";
  const bank = useMemo(() => createInkUniformBank(), []);
  const atlases = useMemo(
    () => loadInkAtlases(gl.capabilities.getMaxAnisotropy()),
    [gl],
  );

  // Compile all 9 commercial arcades + Quay Clock Tower + continuous streetscape ONCE per manifest
  const geometryBundle = useMemo(() => {
    const perSite = manifest.sites.map((site) => buildSiteArcadeBundle(site, "near", true));
    const mergedArcades = mergeArcadeBundles(perSite);
    perSite.forEach((s) => s.dispose());

    const clock = buildQuayClockTower(manifest.clock, true);
    const streetscape = buildGateCStreetscape(manifest);

    return { mergedArcades, clock, streetscape };
  }, [manifest]);

  const materials = useMemo(() => {
    return {
      trimMasonry: createInkMaterial({
        bank,
        materialClass: "masonry",
        map: atlases.trim,
        maskMap: atlases.masks,
        inkWeight: 0.72,
        lowTier,
      }),
      interiors: createInkMaterial({
        bank,
        materialClass: "masonry",
        map: atlases.trim,
        maskMap: atlases.masks,
        inkWeight: 0,
        lowTier,
      }),
      signs: createInkMaterial({
        bank,
        materialClass: "masonry",
        map: atlases.signs,
        inkWeight: 0,
        lowTier,
      }),
      accentDark: createInkMaterial({
        bank,
        materialClass: "masonry",
        color: "#222C3B",
        lowTier,
      }),
      clockTeal: createInkMaterial({
        bank,
        materialClass: "masonry",
        color: INK_SWATCHES.joinery[1], // Jharokha Teal #14777A
        lowTier,
      }),
      clockDark: createInkMaterial({
        bank,
        materialClass: "masonry",
        color: INK_SWATCHES.contour[0], // Ink Contour #171C30
        lowTier,
      }),
      clockDial: createInkMaterial({
        bank,
        materialClass: "unlit",
        color: INK_SWATCHES.accents.creamPaper, // #FFF0D6
        lowTier,
      }),
      roadPaint: createInkMaterial({
        bank,
        materialClass: "masonry",
        color: INK_SWATCHES.accents.creamPaper,
        lowTier,
      }),
      buntingRed: createInkMaterial({
        bank,
        materialClass: "cloth",
        color: INK_SWATCHES.actors[3],
        lowTier,
      }),
      buntingGold: createInkMaterial({
        bank,
        materialClass: "cloth",
        color: INK_SWATCHES.actors[2],
        lowTier,
      }),
      buntingTeal: createInkMaterial({
        bank,
        materialClass: "cloth",
        color: INK_SWATCHES.joinery[2], // Glint Aqua #44ACAF
        lowTier,
      }),
      lanternGlow: createInkMaterial({
        bank,
        materialClass: "unlit",
        color: INK_SWATCHES.accents.lanternWarm,
        lowTier,
      }),
      hull: createSilhouetteHullMaterial(bank, { linePx: 2.15 }),
      crease: createCreaseStripMaterial(bank),
    };
  }, [bank, atlases, lowTier]);

  // Debug footprint wireframes for INK-07 inspection when requested
  const debugGeo = useMemo(() => {
    if (!showDebugBounds) return null;
    const pts: number[] = [];
    const addBoxOutline = (minX: number, maxX: number, minZ: number, maxZ: number, h: number) => {
      const y0 = 0.25;
      const y1 = h;
      const corners = [
        [minX, minZ],
        [maxX, minZ],
        [maxX, maxZ],
        [minX, maxZ],
      ];
      for (let i = 0; i < 4; i++) {
        const a = corners[i];
        const b = corners[(i + 1) % 4];
        pts.push(a[0], y0, a[1], b[0], y0, b[1]);
        pts.push(a[0], y1, a[1], b[0], y1, b[1]);
        pts.push(a[0], y0, a[1], a[0], y1, a[1]);
      }
    };
    for (const s of manifest.sites) {
      addBoxOutline(s.bounds.minX, s.bounds.maxX, s.bounds.minZ, s.bounds.maxZ, s.roofTopY);
    }
    const c = manifest.clock.bounds;
    addBoxOutline(c.minX, c.maxX, c.minZ, c.maxZ, manifest.clock.totalHeight);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    return g;
  }, [manifest, showDebugBounds]);

  useEffect(() => {
    return () => {
      atlases.dispose();
      geometryBundle.mergedArcades.dispose();
      geometryBundle.clock.dispose();
      geometryBundle.streetscape.dispose();
      Object.values(materials).forEach((m) => m.dispose());
      debugGeo?.dispose();
    };
  }, [atlases, geometryBundle, materials, debugGeo]);

  useFrame(({ clock }) => {
    const weatherIdx = rain > 0.35 ? 3 : fog > 0.35 ? 2 : 0;
    const weather = weatherStateFromIndex(weatherIdx);
    updateInkUniformBank(bank, {
      camera,
      renderer: gl,
      hour,
      weather,
      elapsedSeconds: clock.elapsedTime,
      shadowsEnabled: !lowTier,
      powered: powered ? 1.0 : 0.35,
      linePx: 1.75,
    });
  });

  const { mergedArcades, clock: clockGeo, streetscape } = geometryBundle;
  const cast = !lowTier;

  return (
    <group name="ink-gate-c-street">
      {/* 1. Merged 9-lot merchant arcade buildings (5 draw calls total!) */}
      <mesh
        geometry={mergedArcades.masonry}
        material={materials.trimMasonry}
        castShadow={cast}
        receiveShadow
      />
      <mesh
        geometry={mergedArcades.interiors}
        material={materials.interiors}
        receiveShadow
      />
      <mesh
        geometry={mergedArcades.signs}
        material={materials.signs}
        castShadow={cast}
        receiveShadow
      />
      <mesh
        geometry={mergedArcades.accentDark}
        material={materials.accentDark}
        castShadow={cast}
      />
      <mesh
        geometry={mergedArcades.creases}
        material={materials.crease}
      />

      {/* 2. Quay Clock Tower landmark at (407, -1179), 39 m top */}
      <mesh
        geometry={clockGeo.masonry}
        material={materials.trimMasonry}
        castShadow={cast}
        receiveShadow
      />
      <mesh
        geometry={clockGeo.tealTrim}
        material={materials.clockTeal}
        castShadow={cast}
        receiveShadow
      />
      <mesh
        geometry={clockGeo.illuminated}
        material={materials.clockDial}
      />
      <mesh
        geometry={clockGeo.darkInk}
        material={materials.clockDark}
      />
      <mesh
        geometry={clockGeo.hull}
        material={materials.hull}
      />
      <mesh
        geometry={clockGeo.creases}
        material={materials.crease}
      />

      {/* 3. Continuous Kite Press roadbed, salmon sidewalks, curbs, bunting & street lanterns */}
      <mesh
        geometry={streetscape.paving}
        material={materials.trimMasonry}
        receiveShadow
      />
      <mesh
        geometry={streetscape.roadPaint}
        material={materials.roadPaint}
        receiveShadow
      />
      <mesh
        geometry={streetscape.buntingRed}
        material={materials.buntingRed}
        castShadow={cast}
      />
      <mesh
        geometry={streetscape.buntingGold}
        material={materials.buntingGold}
        castShadow={cast}
      />
      <mesh
        geometry={streetscape.buntingTeal}
        material={materials.buntingTeal}
        castShadow={cast}
      />
      <mesh
        geometry={streetscape.lanternPoles}
        material={materials.accentDark}
        castShadow={cast}
      />
      <mesh
        geometry={streetscape.lanternBulbs}
        material={materials.lanternGlow}
      />

      {debugGeo && (
        <lineSegments geometry={debugGeo} renderOrder={998}>
          <lineBasicMaterial color="#44ACAF" toneMapped={false} />
        </lineSegments>
      )}
    </group>
  );
}
