import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import {
  buildStructuralCreaseGeometry,
  createSilhouetteProxyGeometry,
} from "./Contours";
import { INK_CLOCK_SPEC, type InkClockSpec } from "./Sites";

export interface InkClockMeshSet {
  /** Brick plinth, paneled shaft, stone courses, scalloped dome canopy (/ink/trim.png + masks). */
  readonly masonry: T.BufferGeometry;
  /** Teal rim, colonnade trim, arched clock surrounds (solid Ink trim material). */
  readonly tealTrim: T.BufferGeometry;
  /** Four readable cream clock faces + illuminated octagonal lantern drum (unlit/emissive warm cream). */
  readonly illuminated: T.BufferGeometry;
  /** Clock hands, hour ticks, finial, dark ink recesses. */
  readonly darkInk: T.BufferGeometry;
  /** Welded silhouette hull for skyline readability against warm sky. */
  readonly hull: T.BufferGeometry;
  /** Exterior >48 deg structural ink creases. */
  readonly creases: T.BufferGeometry;
  dispose(): void;
}

function normalizeGeo(raw: T.BufferGeometry): T.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.getAttribute("normal")) g.computeVertexNormals();
  if (!g.getAttribute("uv")) {
    const count = g.getAttribute("position").count;
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(count * 2), 2));
  }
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
  const norm = parts.map(normalizeGeo);
  const merged = mergeGeometries(norm, false);
  norm.forEach((g) => g.dispose());
  parts.forEach((g) => g.dispose());
  if (!merged) throw new Error("[INK-10] mergeGeometries failed in Clock.ts");
  return merged;
}

function remapUVToRegion(
  g: T.BufferGeometry,
  region: AtlasRegion,
  padPx = 3.0,
): T.BufferGeometry {
  const uv = g.getAttribute("uv");
  if (!uv) return g;
  const pad = padPx / 2048;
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

function mapRegionBox(
  w: number,
  h: number,
  d: number,
  region: AtlasRegion,
  x: number,
  y: number,
  z: number,
): T.BufferGeometry {
  const repeatW = region.physicalWidthM || 4.0;
  const repeatH = region.physicalHeightM || 4.0;
  const segX = Math.max(1, Math.min(12, Math.ceil(w / repeatW)));
  const segY = Math.max(1, Math.min(12, Math.ceil(h / repeatH)));
  const segZ = Math.max(1, Math.min(12, Math.ceil(d / repeatW)));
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

/**
 * Construct the Quay Clock Tower civic landmark matching 07-VERTICAL-SLICE.md & 05-ASSET-GRAMMAR.md:
 * - Center (407, -1179), base 12×12 m, top 39 m
 * - 5 m plinth (y=0..5), 19 m paneled brick shaft (y=5..24), 6 m four-face clock band (y=24..30),
 *   6 m octagonal lantern (y=30..36), 3 m scalloped canopy + finial (y=36..39)
 * - West face cleanly visible driving east along z=-1155!
 *
 * When `worldSpace` is false, builds centered at origin (0, 0, 0) for Lab.tsx turntables.
 */
export function buildQuayClockTower(
  spec: InkClockSpec = INK_CLOCK_SPEC,
  worldSpace = true,
): InkClockMeshSet {
  const masonryParts: T.BufferGeometry[] = [];
  const tealParts: T.BufferGeometry[] = [];
  const illumParts: T.BufferGeometry[] = [];
  const darkParts: T.BufferGeometry[] = [];
  const silhouetteSources: T.BufferGeometry[] = [];

  const bw = spec.baseWidth; // 12 m
  const bd = spec.baseDepth; // 12 m

  // 1. 5 m Square Plinth (y = 0 .. 5) with cream limestone quoins & grand civic arch portal
  const plinth = mapRegionBox(bw, 4.55, bd, TRIM_REGIONS.brickA, 0, 2.275, 0);
  const plinthCap = mapRegionBox(bw + 0.95, 0.52, bd + 0.95, TRIM_REGIONS.stone, 0, 4.82, 0);
  masonryParts.push(plinth, plinthCap);
  silhouetteSources.push(plinth.clone());

  // Bold pale limestone corner quoins & cream-framed dark arched portals on all 4 cardinal faces
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      masonryParts.push(
        mapRegionBox(1.85, 4.6, 1.85, TRIM_REGIONS.stone, sx * (bw * 0.5 - 0.7), 2.3, sz * (bd * 0.5 - 0.7)),
      );
    }
  }
  for (let face = 0; face < 4; face++) {
    const angle = face * (Math.PI * 0.5);
    const portalFrame = mapRegionBox(4.8, 4.1, 0.44, TRIM_REGIONS.stone, 0, 2.05, bd * 0.5 + 0.04);
    portalFrame.rotateY(angle);
    masonryParts.push(portalFrame);

    const portal = new T.BoxGeometry(3.55, 3.65, 0.36).toNonIndexed();
    portal.translate(0, 1.825, bd * 0.5 + 0.12);
    portal.rotateY(angle);
    darkParts.push(portal);
  }

  // 2. 19 m High-Contrast Brick & Cream-Stone Paneled Shaft (y = 5 .. 24)
  //    Slightly fuller proportions (9.6 m) + pale stone corner quoins + wide horizontal limestone belts
  //    give crisp figure-ground separation against distant background towers from x=55 and x=190!
  const shaftW = 9.6;
  const shaft = mapRegionBox(shaftW, 19.0, shaftW, TRIM_REGIONS.brickB, 0, 14.5, 0);
  masonryParts.push(shaft);
  silhouetteSources.push(shaft.clone());

  // Bold pale cream-stone corner pilasters running the full shaft height for skyline pop
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      masonryParts.push(
        mapRegionBox(1.55, 19.0, 1.55, TRIM_REGIONS.stone, sx * (shaftW * 0.5 - 0.52), 14.5, sz * (shaftW * 0.5 - 0.52)),
      );
    }
  }
  // Wide projecting limestone string courses & dentil trim bands
  for (const cy of [10.8, 17.0, 23.65]) {
    masonryParts.push(
      mapRegionBox(shaftW + 1.05, 0.62, shaftW + 1.05, TRIM_REGIONS.stone, 0, cy, 0),
    );
  }
  // Paired recessed dark lancet windows with bright stone sills on all 4 shaft faces
  for (let face = 0; face < 4; face++) {
    const angle = face * (Math.PI * 0.5);
    for (const ly of [8.0, 13.9, 20.1]) {
      for (const lx of [-1.25, 1.25]) {
        const slit = new T.BoxGeometry(0.95, 2.9, 0.26).toNonIndexed();
        slit.translate(lx, ly, shaftW * 0.5 + 0.04);
        slit.rotateY(angle);
        darkParts.push(slit);
      }
      const sill = mapRegionBox(4.2, 0.28, 0.42, TRIM_REGIONS.stone, 0, ly - 1.55, shaftW * 0.5 + 0.08);
      sill.rotateY(angle);
      masonryParts.push(sill);
    }
  }

  // 3. 6 m High-Contrast Four-Face Clock Band (y = 24 .. 30)
  const clockW = 10.2;
  const clockBody = mapRegionBox(clockW, 5.5, clockW, TRIM_REGIONS.brickA, 0, 26.75, 0);
  const clockTopCap = mapRegionBox(clockW + 1.2, 0.62, clockW + 1.2, TRIM_REGIONS.stone, 0, 29.75, 0);
  masonryParts.push(clockBody, clockTopCap);
  silhouetteSources.push(clockBody.clone());

  // Pale cream-stone corner pilasters on the clock stage
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      masonryParts.push(
        mapRegionBox(1.5, 5.55, 1.5, TRIM_REGIONS.stone, sx * (clockW * 0.5 - 0.5), 26.78, sz * (clockW * 0.5 - 0.5)),
      );
    }
  }

  // Prominent teal cornice frieze framing the top of the clock band
  const tealRim = new T.BoxGeometry(clockW + 1.35, 0.48, clockW + 1.35).toNonIndexed();
  tealRim.translate(0, 29.32, 0);
  tealParts.push(tealRim);

  // 4 Large Readable Clock Faces (North, South, East, West — West faces directly down P1 street!)
  const dialRadius = 2.55;
  for (let face = 0; face < 4; face++) {
    const angle = face * (Math.PI * 0.5);
    const faceZ = clockW * 0.5 + 0.08;

    // Bright pale cream-stone surround square for instant contrast against background skyscrapers
    const stoneSurround = mapRegionBox(dialRadius * 2.52, dialRadius * 2.32, 0.3, TRIM_REGIONS.stone, 0, 26.8, faceZ - 0.02);
    stoneSurround.rotateY(angle);
    masonryParts.push(stoneSurround);

    // Teal inset frame around dial
    const surround = new T.BoxGeometry(dialRadius * 2.28, dialRadius * 2.18, 0.24).toNonIndexed();
    surround.translate(0, 26.8, faceZ + 0.06);
    surround.rotateY(angle);
    tealParts.push(surround);

    // Bold dark ink outer dial ring
    const bezel = new T.CylinderGeometry(dialRadius + 0.24, dialRadius + 0.24, 0.2, 28).toNonIndexed();
    bezel.rotateX(Math.PI * 0.5);
    bezel.translate(0, 26.8, faceZ + 0.16);
    bezel.rotateY(angle);
    darkParts.push(bezel);

    // Luminous warm-cream circular clock face (#FFF0D6)
    const dial = new T.CylinderGeometry(dialRadius, dialRadius, 0.14, 28).toNonIndexed();
    dial.rotateX(Math.PI * 0.5);
    dial.translate(0, 26.8, faceZ + 0.22);
    dial.rotateY(angle);
    illumParts.push(dial);

    // 12 bold dark-ink hour ticks + thick 10:10 hands + center hub (legible from 350 m!)
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      const major = h % 3 === 0;
      const tick = new T.BoxGeometry(major ? 0.24 : 0.14, major ? 0.52 : 0.3, 0.1).toNonIndexed();
      tick.translate(0, dialRadius - (major ? 0.34 : 0.24), 0);
      tick.rotateZ(a);
      tick.translate(0, 26.8, faceZ + 0.31);
      tick.rotateY(angle);
      darkParts.push(tick);
    }
    // Hour hand (~10 o'clock)
    const hourHand = new T.BoxGeometry(0.26, dialRadius * 0.58, 0.11).toNonIndexed();
    hourHand.translate(0, dialRadius * 0.25, 0);
    hourHand.rotateZ(Math.PI / 3);
    hourHand.translate(0, 26.8, faceZ + 0.34);
    hourHand.rotateY(angle);
    darkParts.push(hourHand);

    // Minute hand (~2 o'clock)
    const minHand = new T.BoxGeometry(0.18, dialRadius * 0.82, 0.11).toNonIndexed();
    minHand.translate(0, dialRadius * 0.38, 0);
    minHand.rotateZ(-Math.PI / 3);
    minHand.translate(0, 26.8, faceZ + 0.35);
    minHand.rotateY(angle);
    darkParts.push(minHand);

    const hub = new T.CylinderGeometry(0.24, 0.24, 0.14, 12).toNonIndexed();
    hub.rotateX(Math.PI * 0.5);
    hub.translate(0, 26.8, faceZ + 0.38);
    hub.rotateY(angle);
    darkParts.push(hub);
  }

  // 4. 6 m Bright Cream-Stone Octagonal Cupola Lantern (y = 30 .. 36)
  //    Matches P1's bright pale cupola crown that pops cleanly against darker skyline towers!
  const drum = new T.CylinderGeometry(3.35, 3.45, 5.15, 8).toNonIndexed();
  drum.translate(0, 32.7, 0);
  illumParts.push(drum);

  const lanternBase = remapUVToRegion(
    new T.CylinderGeometry(4.4, 4.65, 0.82, 8).toNonIndexed(),
    TRIM_REGIONS.stone,
  );
  lanternBase.translate(0, 30.4, 0);
  masonryParts.push(lanternBase);

  const lanternCap = remapUVToRegion(
    new T.CylinderGeometry(4.55, 4.3, 0.82, 8).toNonIndexed(),
    TRIM_REGIONS.stone,
  );
  lanternCap.translate(0, 35.62, 0);
  masonryParts.push(lanternCap);
  silhouetteSources.push(lanternCap.clone());

  const lanternTealRim = new T.CylinderGeometry(4.78, 4.78, 0.44, 8).toNonIndexed();
  lanternTealRim.translate(0, 35.22, 0);
  tealParts.push(lanternTealRim);

  // Bright cream-stone corner piers & dark window arches around the octagon
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = mapRegionBox(0.92, 4.9, 0.92, TRIM_REGIONS.stone, Math.cos(a) * 3.85, 33.0, Math.sin(a) * 3.85);
    masonryParts.push(col);
    // Dark recessed arch mullions between lantern piers
    const am = (i / 8) * Math.PI * 2;
    const mullion = new T.BoxGeometry(0.18, 3.8, 0.18).toNonIndexed();
    mullion.translate(Math.cos(am) * 3.58, 32.85, Math.sin(am) * 3.58);
    darkParts.push(mullion);
  }

  // 5. 3 m Bright Luminous Dome Canopy & Dark Finial (y = 36 .. 39)
  //    Use illuminated warm cream dome with teal base band & dark ribs so crown reads crisply from 350 m!
  const dome = new T.SphereGeometry(3.85, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52).toNonIndexed();
  dome.scale(1, 0.56, 1); // ~2.16 m dome height -> y=36..38.16
  dome.translate(0, 36.0, 0);
  illumParts.push(dome);
  silhouetteSources.push(dome.clone());

  // 8 dark ink meridian ribs on dome
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new T.BoxGeometry(0.14, 2.05, 0.18).toNonIndexed();
    rib.rotateX(-0.55);
    rib.translate(0, 37.0, 2.8);
    rib.rotateY(a);
    tealParts.push(rib);
  }

  const finialBase = new T.CylinderGeometry(0.48, 0.78, 0.42, 8).toNonIndexed();
  finialBase.translate(0, 38.05, 0);
  tealParts.push(finialBase);

  const finialSpire = new T.ConeGeometry(0.24, 0.9, 8).toNonIndexed();
  finialSpire.translate(0, 38.55, 0); // peaks cleanly at exact 39.0 m!
  darkParts.push(finialSpire);

  const translateToWorld = (g: T.BufferGeometry) => {
    if (worldSpace) g.translate(spec.x, 0, spec.z);
    return g;
  };

  const masonry = translateToWorld(safeMerge(masonryParts));
  const tealTrim = translateToWorld(safeMerge(tealParts));
  const illuminated = translateToWorld(safeMerge(illumParts));
  const darkInk = translateToWorld(safeMerge(darkParts));

  // Use clean closed primitives for silhouette hull & structural creases (omit open-bottom hemisphere so backface hull never bleeds across bright cream dome!)
  const cleanHullPrimitives = [
    new T.BoxGeometry(bw, 4.55, bd).toNonIndexed().translate(0, 2.275, 0),
    new T.BoxGeometry(shaftW, 19.0, shaftW).toNonIndexed().translate(0, 14.5, 0),
    new T.BoxGeometry(clockW, 5.5, clockW).toNonIndexed().translate(0, 26.75, 0),
    new T.CylinderGeometry(4.55, 4.3, 0.82, 8).toNonIndexed().translate(0, 35.62, 0),
  ];
  silhouetteSources.forEach((g) => g.dispose());
  const silMerged = translateToWorld(safeMerge(cleanHullPrimitives));
  const hull = createSilhouetteProxyGeometry(silMerged, { edgeWeight: 1.25 });
  const creases = buildStructuralCreaseGeometry(silMerged, {
    minAngleDeg: 48,
    stripWidthM: 0.055,
    normalOffsetM: 0.024,
  }).geometry;
  silMerged.dispose();

  return {
    masonry,
    tealTrim,
    illuminated,
    darkInk,
    hull,
    creases,
    dispose() {
      masonry.dispose();
      tealTrim.dispose();
      illuminated.dispose();
      darkInk.dispose();
      hull.dispose();
      creases.dispose();
    },
  };
}
