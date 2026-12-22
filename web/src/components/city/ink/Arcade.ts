import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  SIGN_REGIONS,
  TRIM_REGIONS,
  type AtlasRegion,
} from "./Atlas";
import { buildStructuralCreaseGeometry } from "./Contours";
import type { InkSiteRecord } from "./Sites";
import { computeArcadeBayLayout, computeSiteJharokhaSpecs } from "./Volumes";

export type InkArcadeLod = "near" | "mid" | "coarse";

export interface InkArcadeMeshSet {
  /** Warm masonry/brick/plaster/stone/roof/jali/shutters/awings using /ink/trim.png + /ink/masks.png. */
  readonly masonry: T.BufferGeometry;
  /** Recessed shop interiors using /ink/trim.png (`litShop` emissive-ready at night). */
  readonly interiors: T.BufferGeometry;
  /** Extruded fascia shop signboards using /ink/signs.png. */
  readonly signs: T.BufferGeometry;
  /** Dark slate rainwater pipes, window frames, iron rails (untextured Ink masonry/metal). */
  readonly accentDark: T.BufferGeometry;
  /** Exterior structural ink creases (>48 deg) from Contours.ts. */
  readonly creases: T.BufferGeometry;
  dispose(): void;
}

/** Normalize a BufferGeometry to non-indexed with position, normal, uv so mergeGeometries never fails. */
function normalizeGeo(raw: T.BufferGeometry): T.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const count = g.getAttribute("position").count;
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(count * 2), 2));
  }
  // Strip any extra attributes (e.g. color/tangent) for uniform merge
  for (const name of Object.keys(g.attributes)) {
    if (name !== "position" && name !== "normal" && name !== "uv") {
      g.deleteAttribute(name);
    }
  }
  return g;
}

function safeMerge(parts: T.BufferGeometry[]): T.BufferGeometry {
  if (!parts.length) {
    const empty = new T.BufferGeometry();
    empty.setAttribute("position", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("normal", new T.BufferAttribute(new Float32Array(0), 3));
    empty.setAttribute("uv", new T.BufferAttribute(new Float32Array(0), 2));
    return empty;
  }
  const normalized = parts.map(normalizeGeo);
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) {
    throw new Error("[INK-10] mergeGeometries failed in Arcade.ts");
  }
  return merged;
}

/**
 * Remap a geometry's [0,1] UVs cleanly inside an atlas region with safe inset padding.
 */
function remapUVToRegion(
  g: T.BufferGeometry,
  region: AtlasRegion,
  padPx = 2.0,
  sheetPx = 2048,
): T.BufferGeometry {
  const uv = g.getAttribute("uv");
  if (!uv) return g;
  const pad = padPx / sheetPx;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);
  for (let i = 0; i < uv.count; i++) {
    const u = Math.max(0, Math.min(1, uv.getX(i)));
    const v = Math.max(0, Math.min(1, uv.getY(i)));
    uv.setXY(i, u0 + u * du, v0 + v * dv);
  }
  uv.needsUpdate = true;
  return g;
}

/**
 * Build a box with true subdivided physical-metre face tiles mapped inside a safe atlas region.
 * Eliminates UV stretching on long facades, cornices, sidewalks, and parapets while keeping
 * every texel strictly inside the 8 px dilated gutters (ZERO neighbor bleed!).
 */
function makeAtlasBox(
  w: number,
  h: number,
  d: number,
  region: AtlasRegion,
  x: number,
  y: number,
  z: number,
  sheetPx = 2048,
): T.BufferGeometry {
  const repeatW = region.physicalWidthM || 4.0;
  const repeatH = region.physicalHeightM || 4.0;
  const segX = Math.max(1, Math.min(24, Math.ceil(w / repeatW)));
  const segY = Math.max(1, Math.min(16, Math.ceil(h / repeatH)));
  const segZ = Math.max(1, Math.min(24, Math.ceil(d / repeatW)));
  const g = new T.BoxGeometry(w, h, d, segX, segY, segZ).toNonIndexed();
  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const pad = 2.5 / sheetPx;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);

  // Assign each quad (2 triangles = 6 vertices) its own local [0..1] tile UV inside [u0..u1, v0..v1]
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
      uv.setXY(idx, u0 + lu * du, v0 + lv * dv);
    }
  }
  uv.needsUpdate = true;
  g.translate(x, y, z);
  return g;
}

/**
 * Construct one true hollow mirrored South Asian arch bay (05-ASSET-GRAMMAR.md):
 * - Left half sampled from (-r, 0) to (0, rise) via cubic controls (-r, 0.52*rise), (-0.38*r, 0.8*rise)
 * - Mirrored cleanly about center
 * - 8 segments/half at `near`, 4 segments/half at `mid`
 * - Extruded through pier depth with front/back/soffit faces closed
 */
function makeHollowArchBay(
  bayWidth: number,
  bayHeight: number,
  pierDepth: number,
  openingWidth: number,
  springY: number,
  rise: number,
  region: AtlasRegion,
  halfSegments: number,
  x: number,
  y: number,
  z: number,
): T.BufferGeometry {
  const halfW = bayWidth * 0.5;
  const r = Math.min(openingWidth * 0.5, halfW - 0.16);
  const shape = new T.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(-r, 0);
  shape.lineTo(-r, springY);

  // Sample left cubic Bezier half
  const p0 = new T.Vector2(-r, springY);
  const p1 = new T.Vector2(-r, springY + 0.52 * rise);
  const p2 = new T.Vector2(-0.38 * r, springY + 0.8 * rise);
  const p3 = new T.Vector2(0, springY + rise);
  const leftCurve = new T.CubicBezierCurve(p0, p1, p2, p3);
  const leftPts = leftCurve.getPoints(halfSegments);
  for (let i = 1; i < leftPts.length; i++) {
    shape.lineTo(leftPts[i].x, leftPts[i].y);
  }
  // Mirror right half cleanly about x=0
  for (let i = leftPts.length - 2; i >= 0; i--) {
    shape.lineTo(-leftPts[i].x, leftPts[i].y);
  }

  shape.lineTo(r, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, bayHeight);
  shape.lineTo(-halfW, bayHeight);
  shape.closePath();

  const extrude = new T.ExtrudeGeometry(shape, {
    depth: pierDepth,
    bevelEnabled: false,
    curveSegments: halfSegments,
  });
  extrude.translate(0, 0, -pierDepth * 0.5);
  const g = extrude.toNonIndexed();
  extrude.dispose();

  // Compute physical-metre safe UVs inside the brick region
  const pos = g.getAttribute("position");
  const norm = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const repeatW = region.physicalWidthM || 4.0;
  const repeatH = region.physicalHeightM || 4.0;
  const pad = 2.5 / 2048;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const mu = (nx > 0.5 ? pz + pierDepth * 0.5 : px + halfW) / repeatW;
    const mv = py / repeatH;
    const fu = 1 - Math.abs(((mu % 2) + 2) % 2 - 1);
    const fv = 1 - Math.abs(((mv % 2) + 2) % 2 - 1);
    uv.setXY(i, u0 + fu * du, v0 + fv * dv);
  }
  uv.needsUpdate = true;
  g.translate(x, y, z);
  return g;
}

/**
 * Construct one complete Gate C merchant arcade building in local coordinates
 * (centered at x=0, z=0, facing local +Z), then rotate by PI for south-row lots
 * and translate to exact source `(site.x, 0, site.z)`.
 */
export function buildSiteArcadeBundle(
  site: InkSiteRecord,
  lod: InkArcadeLod = "near",
  worldSpace = true,
): InkArcadeMeshSet {
  const masonryParts: T.BufferGeometry[] = [];
  const interiorParts: T.BufferGeometry[] = [];
  const signParts: T.BufferGeometry[] = [];
  const accentParts: T.BufferGeometry[] = [];
  const creaseSources: T.BufferGeometry[] = [];

  const layout = computeArcadeBayLayout(site);
  const w = site.width;
  const totalD = site.depth * 0.85;
  const frontLocalZ = totalD * 0.5;
  const backLocalZ = -totalD * 0.5;
  const pierD = 0.92;
  const bodyH = site.bodyHeight;
  const paraH = site.parapetHeight;

  // Sub-tenancy architectural division so wide lots read as distinct merchant houses, not repeated stamps!
  const subCount = layout.bayCount >= 8 ? 3 : layout.bayCount >= 5 ? 2 : 1;
  const subBoundaries: number[] = [0];
  if (subCount === 2) {
    subBoundaries.push(Math.max(2, Math.floor(layout.bayCount * (site.rowIndex % 2 === 0 ? 0.45 : 0.55))));
  } else if (subCount === 3) {
    subBoundaries.push(Math.floor(layout.bayCount * 0.34), Math.floor(layout.bayCount * 0.68));
  }
  subBoundaries.push(layout.bayCount);

  const wallPalette = [
    TRIM_REGIONS.brickA,
    TRIM_REGIONS.plaster,
    TRIM_REGIONS.brickB,
    TRIM_REGIONS.stone,
  ];
  const subInfo = Array.from({ length: subCount }, (_, si) => {
    const startBay = subBoundaries[si];
    const endBay = subBoundaries[si + 1];
    const xMin = -w * 0.5 + startBay * layout.bayWidth;
    const xMax = -w * 0.5 + endBay * layout.bayWidth;
    const subW = Math.max(0.5, xMax - xMin);
    const subCX = (xMin + xMax) * 0.5;
    const styleSeed = site.rowIndex * 3 + si * 2 + (site.row === "south" ? 1 : 0);
    const wallReg = wallPalette[styleSeed % wallPalette.length];
    const upperReg = wallPalette[(styleSeed + (si === 1 ? 1 : 0)) % wallPalette.length];
    // 0: arched recessed balcony loggia, 1: warm lit arched stone windows, 2: shuttered + stone chhajja, 3: plaster triple gallery
    const fenestration = (site.rowIndex + si * 2 + (site.row === "south" ? 1 : 0)) % 4;
    // Stepped roof parapet profile (always <= site.parapetHeight = 1.05 m!)
    const parapetStep = si % 2 === (site.rowIndex % 2) ? paraH : Math.max(0.56, paraH - 0.42);
    const hasCrest = (styleSeed % 2 === 0) && subW >= 8;
    return {
      si,
      startBay,
      endBay,
      xMin,
      xMax,
      subW,
      subCX,
      wallReg,
      upperReg,
      fenestration,
      parapetStep,
      hasCrest,
    };
  });

  const primaryBrick = subInfo[0].wallReg === TRIM_REGIONS.plaster ? TRIM_REGIONS.brickA : subInfo[0].wallReg;
  const jharokhas = computeSiteJharokhaSpecs(site, layout);

  const isCoveredByJharokha = (bandIdx: number, bayIdx: number) =>
    jharokhas.some(
      (j) =>
        j.bayIndex === bayIdx &&
        bandIdx >= j.startBand &&
        bandIdx < j.startBand + j.spanBands,
    );

  if (lod === "coarse") {
    // Low-poly watertight outer envelope matching exact footprint & roofTopY
    masonryParts.push(
      makeAtlasBox(w, bodyH, totalD, primaryBrick, 0, bodyH * 0.5, 0),
      makeAtlasBox(w + 0.35, 0.34, totalD + 0.35, TRIM_REGIONS.stone, 0, bodyH + 0.17, 0),
      makeAtlasBox(w, paraH, totalD, TRIM_REGIONS.jaliRail, 0, bodyH + paraH * 0.5, 0),
    );
    if (site.stairHeadExtra > 0) {
      const stairW = Math.min(4.6, w * 0.26);
      const stairD = Math.min(4.2, totalD * 0.26);
      const stairX = (site.rowIndex % 2 === 0 ? -1 : 1) * w * 0.2 * site.frontSign;
      masonryParts.push(
        makeAtlasBox(
          stairW,
          site.stairHeadExtra,
          stairD,
          TRIM_REGIONS.plaster,
          stairX,
          site.roofTopY + site.stairHeadExtra * 0.5,
          -totalD * 0.2,
        ),
      );
    }
  } else {
    const halfSegs = lod === "near" ? 8 : 4;

    // 1. Ground-floor hollow mirrored arched bays along front face (+Z in local coords)
    const archCenterZ = frontLocalZ - pierD * 0.5;
    for (let i = 0; i < layout.bayCount; i++) {
      const bx = layout.bayXs[i];
      const sub = subInfo.find((s) => i >= s.startBay && i < s.endBay) ?? subInfo[0];
      const bayBrick =
        sub.wallReg === TRIM_REGIONS.stone
          ? TRIM_REGIONS.brickA
          : sub.wallReg;

      const arch = makeHollowArchBay(
        layout.bayWidth,
        5.0,
        pierD,
        layout.openingWidth,
        layout.archSpringY,
        layout.archRise,
        bayBrick,
        halfSegs,
        bx,
        0,
        archCenterZ,
      );
      if (lod === "near") creaseSources.push(arch.clone());
      masonryParts.push(arch);

      // Carved limestone pier impost capital at spring line on alternating sub-tenancies
      if (lod === "near" && i > 0) {
        const isPartyWall = subBoundaries.includes(i);
        if (isPartyWall) {
          // Full-height cream stone dividing pilaster between sub-tenancies (breaks up wide frontages!)
          masonryParts.push(
            makeAtlasBox(0.54, bodyH + 0.2, 0.34, TRIM_REGIONS.stone, layout.pierXs[i], bodyH * 0.5, frontLocalZ + 0.08),
          );
        } else {
          masonryParts.push(
            makeAtlasBox(layout.pierWidth + 0.14, 0.22, pierD + 0.16, TRIM_REGIONS.stone, layout.pierXs[i], layout.archSpringY, archCenterZ),
          );
        }
      }

      // Partition return walls between bays inside recess
      if (i > 0) {
        masonryParts.push(
          makeAtlasBox(
            0.26,
            4.8,
            layout.recessDepth + 0.2,
            bayBrick,
            layout.pierXs[i],
            2.4,
            frontLocalZ - pierD - layout.recessDepth * 0.4,
          ),
        );
      }

      // Recessed shop interior panel + timber service counter (or shaded courtyard door)
      const isPortalBay = site.hasShadedPortal && i === Math.floor(layout.bayCount * 0.5);
      const interiorZ = frontLocalZ - pierD - layout.recessDepth + 0.12;
      if (isPortalBay) {
        // Closed recessed carved timber portal (05-ASSET-GRAMMAR: keep nonenterable portals visibly closed)
        const doorW = Math.min(layout.openingWidth * 0.78, 2.55);
        masonryParts.push(
          makeAtlasBox(doorW, 3.45, 0.24, TRIM_REGIONS.timber, bx, 1.725, interiorZ + 0.08),
          makeAtlasBox(doorW + 0.48, 0.34, 0.46, TRIM_REGIONS.stone, bx, 3.55, interiorZ + 0.14),
        );
        accentParts.push(
          makeAtlasBox(doorW * 0.88, 0.14, 0.3, TRIM_REGIONS.timber, bx, 2.6, interiorZ + 0.16),
        );
        // Flanking terracotta planters beside courtyard portal (strictly inside shop apron!)
        if (lod === "near") {
          for (const side of [-1, 1]) {
            masonryParts.push(
              makeAtlasBox(0.46, 0.52, 0.46, TRIM_REGIONS.brickA, bx + side * (layout.openingWidth * 0.46), 0.26, frontLocalZ + 0.42),
            );
            accentParts.push(
              makeAtlasBox(0.56, 0.42, 0.56, TRIM_REGIONS.tealShutter, bx + side * (layout.openingWidth * 0.46), 0.68, frontLocalZ + 0.42),
            );
          }
        }
      } else {
        // Warm lit shop backing plane (glows warm gold at dusk/night)
        const panel = new T.BoxGeometry(layout.bayWidth * 0.88, 4.15, 0.18).toNonIndexed();
        remapUVToRegion(panel, TRIM_REGIONS.litShop, 3.0, 2048);
        panel.translate(bx, 2.18, interiorZ);
        interiorParts.push(panel);

        if (lod === "near") {
          // Modeled 1.1 m shop counter inside recess (05-ASSET-GRAMMAR)
          masonryParts.push(
            makeAtlasBox(
              layout.openingWidth * 0.82,
              1.08,
              0.58,
              TRIM_REGIONS.timber,
              bx,
              0.54,
              interiorZ + 0.48,
            ),
          );

          // Tucked sidewalk bazaar stalls / tea tables / fruit-spice crates strictly in shop apron (<= 1.25 m from pier, 100% clear of 9..11.6 m walk strip!)
          const stallHash = (site.rowIndex * 5 + i * 3 + (site.row === "south" ? 1 : 0)) % 5;
          if (stallHash === 0) {
            // Tea-stall table + two small stools tucked beside shopfront
            masonryParts.push(
              makeAtlasBox(1.15, 0.08, 0.72, TRIM_REGIONS.timber, bx - 0.25, 0.76, frontLocalZ + 0.68),
              makeAtlasBox(0.1, 0.74, 0.1, TRIM_REGIONS.timber, bx - 0.72, 0.37, frontLocalZ + 0.42),
              makeAtlasBox(0.1, 0.74, 0.1, TRIM_REGIONS.timber, bx + 0.22, 0.37, frontLocalZ + 0.42),
              makeAtlasBox(0.1, 0.74, 0.1, TRIM_REGIONS.timber, bx - 0.72, 0.37, frontLocalZ + 0.94),
              makeAtlasBox(0.1, 0.74, 0.1, TRIM_REGIONS.timber, bx + 0.22, 0.37, frontLocalZ + 0.94),
              makeAtlasBox(0.42, 0.44, 0.42, TRIM_REGIONS.timber, bx - 0.88, 0.22, frontLocalZ + 0.68),
              makeAtlasBox(0.42, 0.44, 0.42, TRIM_REGIONS.timber, bx + 0.44, 0.22, frontLocalZ + 0.68),
            );
          } else if (stallHash === 2) {
            // Stepped wooden fruit/spice display crates with warm colorful awnings/goods
            masonryParts.push(
              makeAtlasBox(1.45, 0.56, 0.68, TRIM_REGIONS.timber, bx + 0.15, 0.28, frontLocalZ + 0.54),
              makeAtlasBox(0.62, 0.32, 0.52, TRIM_REGIONS.awningRedGold, bx - 0.22, 0.72, frontLocalZ + 0.52),
              makeAtlasBox(0.62, 0.32, 0.52, TRIM_REGIONS.awningTealCream, bx + 0.52, 0.72, frontLocalZ + 0.52),
            );
          } else if (stallHash === 4) {
            // Wooden bench tucked flush against shop pier
            masonryParts.push(
              makeAtlasBox(1.55, 0.1, 0.48, TRIM_REGIONS.timber, bx, 0.46, frontLocalZ + 0.42),
              makeAtlasBox(0.12, 0.44, 0.42, TRIM_REGIONS.timber, bx - 0.62, 0.22, frontLocalZ + 0.42),
              makeAtlasBox(0.12, 0.44, 0.42, TRIM_REGIONS.timber, bx + 0.62, 0.22, frontLocalZ + 0.42),
            );
          }
        }
      }

      // Varied striped cloth shop awnings (skip occasional grand stone-framed arch bays for authentic bazaar rhythm!)
      const skipAwning = isPortalBay || ((i + site.rowIndex) % 4 === 3 && sub.fenestration === 0);
      if (lod === "near" && !skipAwning) {
        const awningChoice = (i + sub.si + site.tradeIndex) % 3;
        const awningReg =
          awningChoice === 0
            ? TRIM_REGIONS.awningRedGold
            : awningChoice === 1
              ? TRIM_REGIONS.awningTealCream
              : TRIM_REGIONS.roofTile;
        const awnW = Math.min(layout.bayWidth * 0.92, 4.1);
        const awnDepth = awningChoice === 0 ? 1.62 : awningChoice === 1 ? 1.38 : 1.18;
        const awnY = 3.45 + (sub.si % 2) * 0.24; // always >= 2.85 m clear above sidewalk!
        const awn = new T.BoxGeometry(awnW, 0.09, awnDepth).toNonIndexed();
        remapUVToRegion(awn, awningReg, 3.0, 2048);
        awn.rotateX(0.3);
        awn.translate(bx, awnY, frontLocalZ + awnDepth * 0.44);
        masonryParts.push(awn);

        // Front awning valance flap + thin dark iron support struts
        const valance = new T.BoxGeometry(awnW, 0.22, 0.05).toNonIndexed();
        remapUVToRegion(valance, awningReg, 3.0, 2048);
        valance.translate(bx, awnY - awnDepth * 0.15 - 0.1, frontLocalZ + awnDepth * 0.9);
        masonryParts.push(valance);
      }

      // Legible extruded shop signboard on varied bays (from /ink/signs.png)
      if (lod === "near" && !isPortalBay && (i % 2 === 0 || i === sub.startBay)) {
        const signReg = SIGN_REGIONS[(site.rowIndex * 3 + i + site.tradeIndex) % SIGN_REGIONS.length];
        const signW = Math.min(layout.bayWidth * 0.88, 3.7);
        const signH = i === sub.startBay ? 1.06 : 0.86;
        const signBox = new T.BoxGeometry(signW, signH, 0.18).toNonIndexed();
        remapUVToRegion(signBox, signReg, 2.5, 1024);
        signBox.translate(bx, 4.38, frontLocalZ + 0.13);
        signParts.push(signBox);
      }
    }

    // 2. Solid ground-floor rear & side structural mass behind recessed arcade
    const recessTotal = pierD + layout.recessDepth;
    const coreD = Math.max(2.0, totalD - recessTotal);
    const coreZ = backLocalZ + coreD * 0.5;
    masonryParts.push(
      makeAtlasBox(w, 5.0, coreD, primaryBrick, 0, 2.5, coreZ),
    );
    // Arcade recess soffit ceiling
    masonryParts.push(
      makeAtlasBox(w - 0.1, 0.22, recessTotal, TRIM_REGIONS.soffitHatch, 0, 4.92, frontLocalZ - recessTotal * 0.5),
    );

    // 3. Cream stone spring cornice band at y = 5.0 m
    const midCornice = makeAtlasBox(w + 0.44, 0.38, totalD + 0.44, TRIM_REGIONS.stone, 0, 5.1, 0);
    if (lod === "near") creaseSources.push(midCornice.clone());
    masonryParts.push(midCornice);

    // 4. Upper stories mass split by sub-tenancy (distinct masonry/plaster materials per wing!)
    const upperH = bodyH - 5.0;
    for (const sub of subInfo) {
      const upperBox = makeAtlasBox(sub.subW, upperH, totalD, sub.upperReg, sub.subCX, 5.0 + upperH * 0.5, 0);
      if (lod === "near") creaseSources.push(upperBox.clone());
      masonryParts.push(upperBox);

      // Distinct string courses per sub-tenancy
      for (let b = 1; b < site.upperBands; b++) {
        if ((sub.fenestration === 3) || b % 2 === 0) {
          masonryParts.push(
            makeAtlasBox(sub.subW + 0.26, 0.24, totalD + 0.26, TRIM_REGIONS.stone, sub.subCX, 5.0 + b * 3.5, 0),
          );
        }
      }
    }

    // Upper floor varied fenestration per sub-tenancy across front and rear elevations
    for (let b = 0; b < site.upperBands; b++) {
      const bandBottom = 5.0 + b * 3.5;
      const winY = bandBottom + 1.82;

      for (let i = 0; i < layout.bayCount; i++) {
        const bx = layout.bayXs[i];
        const sub = subInfo.find((s) => i >= s.startBay && i < s.endBay) ?? subInfo[0];

        if (!isCoveredByJharokha(b, i)) {
          if (sub.fenestration === 0) {
            // Grammar 0 — Arched Brick/Stone Recessed Balcony Loggia with railing!
            const archW = Math.min(2.35, layout.bayWidth * 0.62);
            const archH = 2.35;
            // Deep dark arched loggia recess with crisp timber cross-mullions (no shop lamps on upper residential windows!)
            accentParts.push(
              makeAtlasBox(archW, archH, 0.22, TRIM_REGIONS.soffitHatch, bx, winY - 0.1, frontLocalZ + 0.02),
            );
            masonryParts.push(
              makeAtlasBox(0.11, archH * 0.88, 0.14, TRIM_REGIONS.timber, bx, winY - 0.12, frontLocalZ + 0.11),
              makeAtlasBox(archW * 0.86, 0.11, 0.14, TRIM_REGIONS.timber, bx, winY + 0.22, frontLocalZ + 0.11),
              makeAtlasBox(archW * 0.86, 0.1, 0.14, TRIM_REGIONS.timber, bx, winY - 0.35, frontLocalZ + 0.11),
            );

            if (lod === "near") {
              // Stone surround pilasters + arched lintel + projecting sandstone balcony slab & jali railing
              masonryParts.push(
                makeAtlasBox(0.24, archH + 0.15, 0.28, TRIM_REGIONS.stone, bx - archW * 0.5 - 0.06, winY - 0.05, frontLocalZ + 0.08),
                makeAtlasBox(0.24, archH + 0.15, 0.28, TRIM_REGIONS.stone, bx + archW * 0.5 + 0.06, winY - 0.05, frontLocalZ + 0.08),
                makeAtlasBox(archW + 0.42, 0.24, 0.34, TRIM_REGIONS.stone, bx, winY + archH * 0.5, frontLocalZ + 0.1),
                makeAtlasBox(archW + 0.55, 0.18, 0.72, TRIM_REGIONS.stone, bx, bandBottom + 0.26, frontLocalZ + 0.32),
                makeAtlasBox(archW + 0.48, 0.72, 0.12, TRIM_REGIONS.jaliRail, bx, bandBottom + 0.7, frontLocalZ + 0.62),
              );
            }
          } else if (sub.fenestration === 1) {
            // Grammar 1 — Tall Arched Merchant Windows with Cream Stone Keystones & Divided Panes!
            const winW = Math.min(1.85, layout.bayWidth * 0.5);
            const winH = 2.15;
            accentParts.push(
              makeAtlasBox(winW, winH, 0.16, TRIM_REGIONS.soffitHatch, bx, winY, frontLocalZ + 0.03),
            );
            // Warm cream/cedar window sash mullions dividing into 6 crisp architectural panes
            masonryParts.push(
              makeAtlasBox(0.11, winH * 0.94, 0.14, TRIM_REGIONS.stone, bx, winY, frontLocalZ + 0.09),
              makeAtlasBox(winW * 0.94, 0.1, 0.14, TRIM_REGIONS.stone, bx, winY + 0.34, frontLocalZ + 0.09),
              makeAtlasBox(winW * 0.94, 0.1, 0.14, TRIM_REGIONS.stone, bx, winY - 0.3, frontLocalZ + 0.09),
            );
            if (lod === "near") {
              masonryParts.push(
                makeAtlasBox(winW + 0.46, 0.22, 0.38, TRIM_REGIONS.stone, bx, winY - winH * 0.5 - 0.08, frontLocalZ + 0.14),
                makeAtlasBox(winW + 0.48, 0.26, 0.36, TRIM_REGIONS.stone, bx, winY + winH * 0.5 + 0.1, frontLocalZ + 0.13),
                makeAtlasBox(0.32, 0.38, 0.42, TRIM_REGIONS.stone, bx, winY + winH * 0.5 + 0.22, frontLocalZ + 0.16),
              );
            }
          } else if (sub.fenestration === 2) {
            // Grammar 2 — Paired Teal Timber Shutters with Terracotta Chhajja Sun-Hoods!
            const winW = Math.min(1.75, layout.bayWidth * 0.46);
            const winH = 2.0;
            const shutter = new T.BoxGeometry(winW, winH, 0.16).toNonIndexed();
            remapUVToRegion(shutter, TRIM_REGIONS.tealShutter, 3.0, 2048);
            shutter.translate(bx, winY, frontLocalZ + 0.06);
            masonryParts.push(shutter);
            if (lod === "near") {
              masonryParts.push(
                makeAtlasBox(winW + 0.38, 0.18, 0.38, TRIM_REGIONS.stone, bx, winY - winH * 0.5 - 0.06, frontLocalZ + 0.14),
              );
              const chhajja = new T.BoxGeometry(winW + 0.52, 0.12, 0.62).toNonIndexed();
              remapUVToRegion(chhajja, TRIM_REGIONS.roofTile, 3.0, 2048);
              chhajja.rotateX(0.28);
              chhajja.translate(bx, winY + winH * 0.5 + 0.16, frontLocalZ + 0.28);
              masonryParts.push(chhajja);
            }
          } else {
            // Grammar 3 — Plaster Triple Merchant Window Gallery with Dark Timber Mullions & Planter Sill!
            const winW = Math.min(2.45, layout.bayWidth * 0.66);
            const winH = 1.72;
            const screen = new T.BoxGeometry(winW, winH, 0.16).toNonIndexed();
            remapUVToRegion(screen, TRIM_REGIONS.jharokha, 3.0, 2048);
            screen.translate(bx, winY + 0.05, frontLocalZ + 0.05);
            masonryParts.push(screen);
            if (lod === "near") {
              masonryParts.push(
                makeAtlasBox(winW + 0.34, 0.2, 0.42, TRIM_REGIONS.stone, bx, winY - winH * 0.5 - 0.04, frontLocalZ + 0.16),
                makeAtlasBox(winW + 0.34, 0.2, 0.3, TRIM_REGIONS.stone, bx, winY + winH * 0.5 + 0.12, frontLocalZ + 0.1),
              );
            }
          }
        }

        // Rear elevation windows on alternating bays (05-ASSET-GRAMMAR: generate rear & side elevations!)
        if (i % 2 === 0) {
          const rearW = Math.min(1.45, layout.bayWidth * 0.38);
          const rearShutter = new T.BoxGeometry(rearW, 1.75, 0.12).toNonIndexed();
          remapUVToRegion(rearShutter, TRIM_REGIONS.tealShutter, 3.0, 2048);
          rearShutter.translate(bx, winY, backLocalZ - 0.04);
          masonryParts.push(rearShutter);
        }
      }
    }

    // 5. Prominent Projecting Teal Timber Jharokha Bays (1:1 synchronized with Volumes.ts!)
    for (const jh of jharokhas) {
      const jx = jh.localX;
      const jW = jh.width;
      const jH = jh.height;
      const jProj = jh.projection;
      const jY = (jh.y0 + jh.y1) * 0.5;
      const jZ = frontLocalZ + jProj * 0.5;

      if (jh.spanBands === 2) {
        // Tall double-height corner/feature teal oriel (iconic P1 silhouette!)
        const lowerH = jH * 0.46;
        const upperTierH = jH * 0.48;
        const lowerY = jh.y0 + lowerH * 0.5 + 0.15;
        const upperY = jh.y1 - upperTierH * 0.5 - 0.08;

        const lowerBox = new T.BoxGeometry(jW, lowerH, jProj).toNonIndexed();
        remapUVToRegion(lowerBox, TRIM_REGIONS.tealShutter, 3.0, 2048);
        lowerBox.translate(jx, lowerY, jZ);
        if (lod === "near") creaseSources.push(lowerBox.clone());
        masonryParts.push(lowerBox);

        // Mid teal cornice belt between lower and upper Jharokha tiers
        masonryParts.push(
          makeAtlasBox(jW + 0.36, 0.24, jProj + 0.28, TRIM_REGIONS.timber, jx, jh.y0 + jH * 0.5, jZ + 0.06),
        );

        const upperTier = new T.BoxGeometry(jW + 0.16, upperTierH, jProj + 0.12).toNonIndexed();
        remapUVToRegion(upperTier, TRIM_REGIONS.jharokha, 3.0, 2048);
        upperTier.translate(jx, upperY, jZ + 0.05);
        if (lod === "near") creaseSources.push(upperTier.clone());
        masonryParts.push(upperTier);

        // Bold overhanging pitched roof-tile chhajja canopy
        const hood = new T.BoxGeometry(jW + 0.68, 0.18, jProj + 0.64).toNonIndexed();
        remapUVToRegion(hood, TRIM_REGIONS.roofTile, 3.0, 2048);
        hood.rotateX(0.26);
        hood.translate(jx, jh.y1 + 0.12, jZ + 0.2);
        masonryParts.push(hood);

        // 4 carved supporting dark cedar corbel brackets beneath bay
        for (const frac of [-0.4, -0.14, 0.14, 0.4]) {
          masonryParts.push(
            makeAtlasBox(0.24, 0.72, jProj * 0.92, TRIM_REGIONS.timber, jx + jW * frac, jh.y0 - 0.32, frontLocalZ + jProj * 0.4),
          );
        }
      } else {
        // Wide triple-arch or paired single-band projecting teal Jharokha bay
        const jBody = new T.BoxGeometry(jW, jH * 0.74, jProj).toNonIndexed();
        remapUVToRegion(jBody, TRIM_REGIONS.jharokha, 3.0, 2048);
        jBody.translate(jx, jY + jH * 0.12, jZ);
        if (lod === "near") creaseSources.push(jBody.clone());
        masonryParts.push(jBody);

        // Carved lower apron panel beneath Jharokha windows
        const apron = new T.BoxGeometry(jW - 0.1, jH * 0.24, jProj - 0.06).toNonIndexed();
        remapUVToRegion(apron, TRIM_REGIONS.tealShutter, 3.0, 2048);
        apron.translate(jx, jh.y0 + jH * 0.13, jZ - 0.02);
        masonryParts.push(apron);

        // Sloped overhanging chhajja canopy
        const hood = new T.BoxGeometry(jW + 0.56, 0.16, jProj + 0.54).toNonIndexed();
        remapUVToRegion(hood, TRIM_REGIONS.roofTile, 3.0, 2048);
        hood.rotateX(0.25);
        hood.translate(jx, jh.y1 + 0.08, jZ + 0.16);
        masonryParts.push(hood);

        // 3 carved timber brackets beneath Jharokha
        for (const offset of [-jW * 0.36, 0, jW * 0.36]) {
          masonryParts.push(
            makeAtlasBox(0.24, 0.62, jProj * 0.9, TRIM_REGIONS.timber, jx + offset, jh.y0 - 0.28, frontLocalZ + jProj * 0.4),
          );
        }
      }
    }

    // 6. Stepped Roof Cornices, Sub-Tenancy Parapets (<= 1.1 m), Stepped Crests, & Chhatri Stair Heads
    const roofCornice = makeAtlasBox(w + 0.56, 0.34, totalD + 0.56, TRIM_REGIONS.stone, 0, bodyH + 0.12, 0);
    if (lod === "near") creaseSources.push(roofCornice.clone());
    masonryParts.push(roofCornice);

    // 4-sided hollow roof parapet wall with stepped heights & cresting along front sub-tenancies!
    const wallT = 0.34;
    for (const sub of subInfo) {
      const ph = sub.parapetStep;
      const paraReg = sub.si % 2 === 0 ? TRIM_REGIONS.jaliRail : sub.upperReg;
      masonryParts.push(
        makeAtlasBox(sub.subW, ph, wallT, paraReg, sub.subCX, bodyH + ph * 0.5, frontLocalZ - wallT * 0.5),
        makeAtlasBox(sub.subW + 0.14, 0.16, wallT + 0.16, TRIM_REGIONS.stone, sub.subCX, bodyH + ph + 0.06, frontLocalZ - wallT * 0.5),
      );
      // Stepped Mughal parapet merlons / central pediment crest (capped strictly within roofTopY!)
      if (lod === "near" && sub.hasCrest && ph < paraH - 0.05) {
        const crestH = Math.min(0.45, paraH - ph);
        const crestW = Math.min(4.8, sub.subW * 0.42);
        masonryParts.push(
          makeAtlasBox(crestW, crestH, wallT + 0.08, TRIM_REGIONS.stone, sub.subCX, bodyH + ph + crestH * 0.5, frontLocalZ - wallT * 0.5),
        );
      }
    }
    const backParaY = bodyH + paraH * 0.5;
    masonryParts.push(
      makeAtlasBox(w, paraH, wallT, TRIM_REGIONS.jaliRail, 0, backParaY, backLocalZ + wallT * 0.5),
      makeAtlasBox(wallT, paraH, totalD - wallT * 2, TRIM_REGIONS.jaliRail, -w * 0.5 + wallT * 0.5, backParaY, 0),
      makeAtlasBox(wallT, paraH, totalD - wallT * 2, TRIM_REGIONS.jaliRail, w * 0.5 - wallT * 0.5, backParaY, 0),
      // Recessed warm plaster/terracotta roof floor slab
      makeAtlasBox(w - wallT * 2, 0.2, totalD - wallT * 2, TRIM_REGIONS.plaster, 0, bodyH + 0.05, 0),
    );

    if (site.stairHeadExtra > 0) {
      const stairW = Math.min(4.6, w * 0.26);
      const stairD = Math.min(4.2, totalD * 0.26);
      // Keep local stair X aligned with world stair X in Volumes.ts
      const stairWorldOffsetX = (site.rowIndex % 2 === 0 ? -1 : 1) * w * 0.2;
      const stairLocalX = stairWorldOffsetX * site.frontSign;
      const stairY = site.roofTopY + site.stairHeadExtra * 0.5;
      masonryParts.push(
        makeAtlasBox(stairW, site.stairHeadExtra * 0.78, stairD, TRIM_REGIONS.plaster, stairLocalX, site.roofTopY + site.stairHeadExtra * 0.39, -totalD * 0.2),
        makeAtlasBox(stairW + 0.48, 0.24, stairD + 0.48, TRIM_REGIONS.stone, stairLocalX, site.roofTopY + site.stairHeadExtra * 0.82, -totalD * 0.2),
      );
      // Low octagonal rooftop chhatri cap crowning stair head (stays strictly <= maxPhysicalY!)
      const chhatriR = Math.min(stairW, stairD) * 0.38;
      const capH = Math.max(0.32, site.stairHeadExtra * 0.16);
      const cap = remapUVToRegion(
        new T.CylinderGeometry(chhatriR * 0.35, chhatriR, capH, 8).toNonIndexed(),
        TRIM_REGIONS.roofTile,
      );
      cap.translate(stairLocalX, site.roofTopY + site.stairHeadExtra * 0.86 + capH * 0.5, -totalD * 0.2);
      masonryParts.push(cap);
      void stairY;
    }

    // Rainwater downpipes on front corners (05-ASSET-GRAMMAR)
    if (lod === "near") {
      for (const side of [-1, 1]) {
        const pipe = new T.CylinderGeometry(0.065, 0.065, bodyH - 0.4, 6).toNonIndexed();
        pipe.translate(side * (w * 0.5 - 0.14), bodyH * 0.5, frontLocalZ + 0.08);
        accentParts.push(pipe);
      }
    }
  }

  // Transform from local (+Z front) into exact world coordinates for north (+Z) or south (-Z) row
  const applySiteTransform = (g: T.BufferGeometry) => {
    if (!worldSpace) return g;
    if (site.frontSign === -1) g.rotateY(Math.PI);
    g.translate(site.x, 0, site.z);
    return g;
  };

  const masonry = applySiteTransform(safeMerge(masonryParts));
  const interiors = applySiteTransform(safeMerge(interiorParts));
  const signs = applySiteTransform(safeMerge(signParts));
  const accentDark = applySiteTransform(safeMerge(accentParts));

  // Build structural ink creases (>48 deg) across front architectural breaks
  let creases: T.BufferGeometry;
  if (creaseSources.length > 0) {
    const combinedCreaseSrc = applySiteTransform(safeMerge(creaseSources));
    const creaseRes = buildStructuralCreaseGeometry(combinedCreaseSrc, {
      minAngleDeg: 48,
      stripWidthM: 0.036,
      normalOffsetM: 0.016,
    });
    combinedCreaseSrc.dispose();
    creases = creaseRes.geometry;
  } else {
    creases = safeMerge([]);
  }

  return {
    masonry,
    interiors,
    signs,
    accentDark,
    creases,
    dispose() {
      masonry.dispose();
      interiors.dispose();
      signs.dispose();
      accentDark.dispose();
      creases.dispose();
    },
  };
}

/**
 * Merge multiple InkArcadeMeshSet bundles (e.g., all 9 Gate C street sites) into
 * ONE static street draw batch per material class (total ~5 draw calls for all 9 buildings!).
 */
export function mergeArcadeBundles(sets: readonly InkArcadeMeshSet[]): InkArcadeMeshSet {
  const masonry = safeMerge(sets.map((s) => s.masonry.clone()));
  const interiors = safeMerge(sets.map((s) => s.interiors.clone()));
  const signs = safeMerge(sets.map((s) => s.signs.clone()));
  const accentDark = safeMerge(sets.map((s) => s.accentDark.clone()));
  const creases = safeMerge(sets.map((s) => s.creases.clone()));
  return {
    masonry,
    interiors,
    signs,
    accentDark,
    creases,
    dispose() {
      masonry.dispose();
      interiors.dispose();
      signs.dispose();
      accentDark.dispose();
      creases.dispose();
    },
  };
}
