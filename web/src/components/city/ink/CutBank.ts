import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { pass } from "@/lib/city/relief";
import { passPoint } from "@/lib/city/passEdges";
import { TRIM_REGIONS, type AtlasRegion } from "./Atlas";
import type { InkVolumeDescriptor } from "./Volumes";

export interface InkCutBankMeshSet {
  /** Warm sandstone discontinuous guard blocks along both shoulders outside road asphalt (/ink/trim.png). */
  readonly guardBlocks: T.BufferGeometry;
  /** Fractured warm terracotta strata rock outcrops rising outside uphill shoulder (P3!). */
  readonly strataTerracotta: T.BufferGeometry;
  /** Warm ochre mid-strata rock bands (P3!). */
  readonly strataOchre: T.BufferGeometry;
  /** Sunlit warm sandstone upper cap strata & ledges (P3!). */
  readonly strataSand: T.BufferGeometry;
  /** Deep shadowed horizontal fracture creases & guard contact plinths. */
  readonly fractureShadow: T.BufferGeometry;
  dispose(): void;
}

/**
 * INK-17 segment range matching 07-VERTICAL-SLICE.md:
 * Follows `pass` from (0, -1260) through first actual curve (72, -1790) (~segment 32)
 * plus a 45 m smooth height taper (~3 additional segments -> index 35).
 * Uphill fractured strata cliffs begin strictly NORTH of the Margalla Ringway merge
 * (CUTBANK_CLIFF_START_IDX = 11, z < -1445) so (0, -1380) stays 100% open & unobstructed!
 */
export const CUTBANK_START_IDX = 1;
export const CUTBANK_CLIFF_START_IDX = 11;
export const CUTBANK_CORE_END_IDX = 32;
export const CUTBANK_TAPER_END_IDX = 35;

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

function mergeSafe(parts: T.BufferGeometry[]): T.BufferGeometry {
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
  if (!merged) throw new Error("[INK-17] mergeGeometries failed in CutBank.ts");
  return merged;
}

function remapToRegion(g: T.BufferGeometry, region: AtlasRegion): T.BufferGeometry {
  const uv = g.getAttribute("uv");
  if (!uv) return g;
  const pad = 3.0 / 2048;
  const u0 = region.u0 + pad;
  const v0 = region.v0 + pad;
  const du = Math.max(0.001, region.u1 - region.u0 - pad * 2);
  const dv = Math.max(0.001, region.v1 - region.v0 - pad * 2);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  return g;
}

/**
 * Sculpt one fractured sedimentary rock stratum slab from an icosahedron displaced along
 * sheared bedding planes and stepped cleavage faces (organic Kite Press cliff craft, NOT flat boxes!).
 */
function makeRockStratum(
  sx: number,
  sy: number,
  sz: number,
  seed: number,
): T.BufferGeometry {
  const g = new T.IcosahedronGeometry(1.0, 1).toNonIndexed();
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    // Flatten top & bottom gently into terraced sedimentary bedding planes while faceting flanks
    const flatY = Math.sign(vy) * Math.pow(Math.abs(vy), 0.72);
    const ledge = 0.86 + 0.24 * Math.sin(vx * 3.7 + vz * 2.9 + seed * 1.7);
    const shearX = flatY * 0.28 + 0.14 * Math.cos(vz * 4.1 + seed);
    const x = (vx * ledge + shearX) * sx * 0.5;
    const y = flatY * sy * 0.5;
    const z = vz * (0.92 + 0.18 * Math.sin(vy * 3.2 + seed * 2.3)) * sz * 0.5;
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function isRingwayMergeOpen(x: number, z: number, sideSign: -1 | 1): boolean {
  // Keep Margalla Ringway junction at (0, -1380) completely open on the east (+X) shoulder!
  return sideSign === 1 && Math.abs(x) < 48 && z > -1445 && z < -1330;
}

function taperFactor(segIdx: number): number {
  if (segIdx <= CUTBANK_START_IDX + 1) return 0.55;
  if (segIdx <= CUTBANK_CORE_END_IDX) return 1.0;
  const span = Math.max(1, CUTBANK_TAPER_END_IDX - CUTBANK_CORE_END_IDX);
  return Math.max(0, 1 - (segIdx - CUTBANK_CORE_END_IDX) / span);
}

/**
 * Physical obstacle intervals matching INK-17 discontinuous guard blocks & uphill cut-bank ledges
 * strictly OUTSIDE the ±10 m pass roadbed and strictly CLEAR of the (0, -1380) Ringway merge!
 */
export function buildCutBankVolumes(): InkVolumeDescriptor[] {
  const vols: InkVolumeDescriptor[] = [];
  const ownerId = "ink-calder-cutbank";
  const maxIdx = Math.min(CUTBANK_TAPER_END_IDX, pass.length - 2);

  for (let i = CUTBANK_START_IDX; i <= maxIdx; i++) {
    const a = pass[i];
    const b = pass[i + 1];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const taper = taperFactor(i);
    if (taper <= 0.05) continue;

    const pPos = passPoint(i, 12, 0);
    const eastSign: -1 | 1 = pPos[0] > a.x ? 1 : -1;

    for (const side of [-1, 1] as const) {
      const worldSide: -1 | 1 = side === eastSign ? 1 : -1;
      if (isRingwayMergeOpen(a.x, a.z, worldSide)) continue;

      // Discontinuous warm stone guard blocks along outer shoulder (u = ±11.4 m)
      const gPt = passPoint(i, side * 11.4, 0);
      vols.push({
        id: `${ownerId}:guard:${i}:${side}`,
        ownerId,
        kind: "rail",
        x: gPt[0],
        z: gPt[2],
        w: 0.45,
        d: 2.2,
        y0: gPt[1] - 0.5,
        y1: gPt[1] + 0.95 * taper,
        yaw,
        registerGround: true,
      });

      // Uphill rock cut bank collider strictly north of Ringway merge (i >= 11, z < -1445), cleanly behind roadside fence
      if (worldSide === 1 && i >= CUTBANK_CLIFF_START_IDX) {
        const rampIn = Math.min(1, (i - CUTBANK_CLIFF_START_IDX + 1) / 4);
        const bPt = passPoint(i, side * 24.5, 0);
        vols.push({
          id: `${ownerId}:bank:${i}`,
          ownerId,
          kind: "building",
          x: bPt[0],
          z: bPt[2],
          w: 5.0,
          d: 9.0,
          y0: bPt[1] - 4,
          y1: bPt[1] + 18 * rampIn * taper,
          yaw,
          registerGround: true,
        });
      }
    }
  }
  return vols;
}

/**
 * Construct INK-17 Calder approach side art from (0, -1260) through (72, -1790) + 45 m taper:
 * - Preserves original road pavement, curve, pass grade, and (0, -1380) Ringway merge 100% open & unchanged
 * - Adds P3 discontinuous cut-stone guard blocks along both shoulders
 * - Adds organic fractured warm terracotta/ochre/sandstone stratified rock outcrops rising smoothly
 *   north of the Ringway merge along the uphill right flank, leaving a clear open valley vista left!
 */
export function buildInkCalderCutBanks(): InkCutBankMeshSet {
  const guardParts: T.BufferGeometry[] = [];
  const terraParts: T.BufferGeometry[] = [];
  const ochreParts: T.BufferGeometry[] = [];
  const sandParts: T.BufferGeometry[] = [];
  const shadowParts: T.BufferGeometry[] = [];

  const maxIdx = Math.min(CUTBANK_TAPER_END_IDX, pass.length - 2);

  for (let i = CUTBANK_START_IDX; i <= maxIdx; i++) {
    const a = pass[i];
    const b = pass[i + 1];
    const segLen = Math.hypot(b.x - a.x, b.z - a.z);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const taper = taperFactor(i);
    if (taper <= 0.05) continue;

    const pPos = passPoint(i, 12, 0);
    const eastSign: -1 | 1 = pPos[0] > a.x ? 1 : -1;

    // 1. Discontinuous warm sandstone guard blocks along BOTH shoulders (P3 signature!)
    for (const side of [-1, 1] as const) {
      const worldSide: -1 | 1 = side === eastSign ? 1 : -1;
      if (isRingwayMergeOpen(a.x, a.z, worldSide)) continue;

      for (const frac of [0.22, 0.72]) {
        const pA = passPoint(i, side * 11.35, 0);
        const pB = passPoint(i + 1, side * 11.35, 0);
        const gx = pA[0] + (pB[0] - pA[0]) * frac;
        const gy = pA[1] + (pB[1] - pA[1]) * frac;
        const gz = pA[2] + (pB[2] - pA[2]) * frac;

        const blockH = 0.88 * taper;
        const block = remapToRegion(
          new T.BoxGeometry(0.76, blockH, 3.6).toNonIndexed(),
          TRIM_REGIONS.stone,
        );
        block.rotateY(yaw);
        block.translate(gx, gy + blockH * 0.32, gz);
        guardParts.push(block);

        const base = new T.BoxGeometry(0.84, 0.65, 3.7).toNonIndexed();
        base.rotateY(yaw);
        base.translate(gx, gy - 0.35, gz);
        shadowParts.push(base);
      }
    }

    // 2. Overlapping terraced sedimentary rock courses & receding canyon ridge strictly NORTH of Ringway merge (i >= 11, z < -1445!)
    //    5 interlocking horizontal strata courses rise smoothly behind the roadside fence (offset >= 18.5 m)
    //    sweeping around the bend into a warm receding ridge crest matching P3 of approved.png while preserving 100% roadbed clearance!
    if (i >= CUTBANK_CLIFF_START_IDX && !isRingwayMergeOpen(a.x, a.z, 1)) {
      const uphillSide = eastSign;
      const rampIn = Math.min(1, (i - CUTBANK_CLIFF_START_IDX + 1) / 4);
      const cliffScale = (0.78 + 0.72 * Math.min(1, (i - CUTBANK_CLIFF_START_IDX) / 12)) * rampIn * taper;
      const len = segLen * 1.65; // generous overlap so adjacent strata lock into continuous terraced rock courses

      const p1A = passPoint(i, uphillSide * 19.5, 0);
      const p1B = passPoint(i + 1, uphillSide * 19.5, 0);
      const mx = (p1A[0] + p1B[0]) * 0.5;
      const my = (p1A[1] + p1B[1]) * 0.5;
      const mz = (p1A[2] + p1B[2]) * 0.5;

      // Course 1: Lower warm terracotta sandstone bench (behind wooden fence)
      const s1H = (5.4 + Math.sin(i * 2.1) * 0.9) * cliffScale;
      const s1 = makeRockStratum(11.5, s1H, len, i * 11 + 1);
      s1.rotateY(yaw + 0.05 * Math.sin(i * 1.5));
      s1.rotateZ(uphillSide * -0.07);
      s1.translate(mx, my + s1H * 0.36 - 0.9, mz);
      terraParts.push(s1);

      // Horizontal shadowed bedding crease 1
      const f1 = makeRockStratum(10.4, 0.75 * cliffScale, len * 0.94, i * 13 + 7);
      f1.rotateY(yaw);
      f1.translate(mx + uphillSide * 1.1, my + s1H * 0.74 - 0.7, mz);
      shadowParts.push(f1);

      // Course 2: Stepped-back sunlit ochre sedimentary ledge (offset 23.5 m)
      const p2A = passPoint(i, uphillSide * (23.5 + Math.sin(i * 1.6) * 0.9), 0);
      const p2B = passPoint(i + 1, uphillSide * (23.5 + Math.sin(i * 1.6) * 0.9), 0);
      const bx = (p2A[0] + p2B[0]) * 0.5;
      const bz = (p2A[2] + p2B[2]) * 0.5;
      const s2H = (6.2 + Math.cos(i * 1.8) * 1.0) * cliffScale;
      const s2 = makeRockStratum(12.2, s2H, len * 1.04, i * 17 + 3);
      s2.rotateY(yaw - 0.06 * Math.cos(i * 1.3));
      s2.rotateZ(uphillSide * -0.09);
      s2.translate(bx, my + s1H * 0.68 + s2H * 0.36 - 0.7, bz);
      ochreParts.push(s2);

      // Horizontal shadowed bedding crease 2
      const f2 = makeRockStratum(10.8, 0.8 * cliffScale, len * 0.92, i * 19 + 4);
      f2.rotateY(yaw);
      f2.translate(bx + uphillSide * 1.2, my + s1H * 0.68 + s2H * 0.76 - 0.5, bz);
      shadowParts.push(f2);

      // Course 3: Mid-upper terracotta band (alternating red/ochre geological striping like P3!)
      const p3A = passPoint(i, uphillSide * (27.8 + Math.cos(i * 1.9) * 1.0), 0);
      const p3B = passPoint(i + 1, uphillSide * (27.8 + Math.cos(i * 1.9) * 1.0), 0);
      const cx = (p3A[0] + p3B[0]) * 0.5;
      const cz = (p3A[2] + p3B[2]) * 0.5;
      const s3H = (6.4 + Math.sin(i * 2.3) * 1.1) * cliffScale;
      const s3 = makeRockStratum(12.6, s3H, len * 1.02, i * 23 + 5);
      s3.rotateY(yaw + 0.05 * Math.sin(i));
      s3.rotateZ(uphillSide * -0.08);
      s3.translate(cx, my + s1H * 0.68 + s2H * 0.72 + s3H * 0.34 - 0.5, cz);
      terraParts.push(s3);

      // Course 4: High sunlit golden sandstone escarpment (offset 32.2 m)
      const p4A = passPoint(i, uphillSide * (32.2 + Math.sin(i * 2.2) * 1.1), 0);
      const p4B = passPoint(i + 1, uphillSide * (32.2 + Math.sin(i * 2.2) * 1.1), 0);
      const dx = (p4A[0] + p4B[0]) * 0.5;
      const dz = (p4A[2] + p4B[2]) * 0.5;
      const s4H = (6.8 + Math.cos(i * 2.5) * 1.2) * cliffScale;
      const s4 = makeRockStratum(13.2, s4H, len * 1.0, i * 29 + 2);
      s4.rotateY(yaw - 0.05 * Math.cos(i));
      s4.rotateZ(uphillSide * -0.07);
      s4.translate(dx, my + s1H * 0.68 + s2H * 0.72 + s3H * 0.72 + s4H * 0.32 - 0.4, dz);
      sandParts.push(s4);

      // Course 5: Receding sunlit ochre ridge crest sweeping into the mountain curve (offset 37.0 m)
      const p5A = passPoint(i, uphillSide * (37.0 + Math.cos(i * 1.5) * 1.2), 0);
      const p5B = passPoint(i + 1, uphillSide * (37.0 + Math.cos(i * 1.5) * 1.2), 0);
      const rx = (p5A[0] + p5B[0]) * 0.5;
      const rz = (p5A[2] + p5B[2]) * 0.5;
      const s5H = (7.2 + Math.sin(i * 1.4) * 1.5) * cliffScale;
      const s5 = makeRockStratum(14.0, s5H, len * 1.08, i * 31 + 9);
      s5.rotateY(yaw + 0.04 * Math.sin(i * 0.9));
      s5.translate(rx, my + s1H * 0.68 + s2H * 0.72 + s3H * 0.72 + s4H * 0.68 + s5H * 0.28 - 0.3, rz);
      ochreParts.push(s5);
    }
  }

  const guardBlocks = mergeSafe(guardParts);
  const strataTerracotta = mergeSafe(terraParts);
  const strataOchre = mergeSafe(ochreParts);
  const strataSand = mergeSafe(sandParts);
  const fractureShadow = mergeSafe(shadowParts);

  return {
    guardBlocks,
    strataTerracotta,
    strataOchre,
    strataSand,
    fractureShadow,
    dispose() {
      guardBlocks.dispose();
      strataTerracotta.dispose();
      strataOchre.dispose();
      strataSand.dispose();
      fractureShadow.dispose();
    },
  };
}
