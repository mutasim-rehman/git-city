import * as T from "three";
import { MAT, type MatSlot } from "./automotiveMaterials";
import { creaseLines } from "@/ink/build/creases";
import { art } from "./livery";

export type Vec3 = [number, number, number];

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Computes area-weighted creased vertex normals on a non-indexed BufferGeometry.
 * Adjacent triangles meeting below `creaseAngleDeg` share smooth normals;
 * edges exceeding the angle stay razor-sharp (eliminating melted-plastic shading).
 */
export function computeCreasedNormals(
  geo: T.BufferGeometry,
  creaseAngleDeg = 32,
): T.BufferGeometry {
  const pos = geo.getAttribute("position");
  const count = pos.count;
  const triCount = Math.floor(count / 3);
  const cosThresh = Math.cos((creaseAngleDeg * Math.PI) / 180);

  const faceNormals = new Float32Array(triCount * 3);
  const faceAreas = new Float32Array(triCount);

  const vA = new T.Vector3();
  const vB = new T.Vector3();
  const vC = new T.Vector3();
  const e1 = new T.Vector3();
  const e2 = new T.Vector3();
  const n = new T.Vector3();

  // Map quantized position -> list of triangle indices touching this vertex
  const vertMap = new Map<string, number[]>();
  const keys = new Array<string>(count);

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const i1 = i0 + 1;
    const i2 = i0 + 2;

    vA.fromBufferAttribute(pos, i0);
    vB.fromBufferAttribute(pos, i1);
    vC.fromBufferAttribute(pos, i2);

    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    n.crossVectors(e1, e2);
    const len = n.length();
    faceAreas[t] = len * 0.5;
    if (len > 1e-10) {
      n.divideScalar(len);
    } else {
      n.set(0, 1, 0);
    }
    faceNormals[t * 3] = n.x;
    faceNormals[t * 3 + 1] = n.y;
    faceNormals[t * 3 + 2] = n.z;

    for (let k = 0; k < 3; k++) {
      const idx = i0 + k;
      const key = `${Math.round(pos.getX(idx) * 1500)},${Math.round(pos.getY(idx) * 1500)},${Math.round(pos.getZ(idx) * 1500)}`;
      keys[idx] = key;
      let list = vertMap.get(key);
      if (!list) {
        list = [];
        vertMap.set(key, list);
      }
      list.push(t);
    }
  }

  const outNormals = new Float32Array(count * 3);

  for (let t = 0; t < triCount; t++) {
    const fnx = faceNormals[t * 3];
    const fny = faceNormals[t * 3 + 1];
    const fnz = faceNormals[t * 3 + 2];

    for (let k = 0; k < 3; k++) {
      const idx = t * 3 + k;
      const list = vertMap.get(keys[idx])!;
      let sx = 0;
      let sy = 0;
      let sz = 0;

      for (let m = 0; m < list.length; m++) {
        const nt = list[m];
        const nx = faceNormals[nt * 3];
        const ny = faceNormals[nt * 3 + 1];
        const nz = faceNormals[nt * 3 + 2];
        const dot = fnx * nx + fny * ny + fnz * nz;
        if (dot >= cosThresh) {
          const w = Math.max(faceAreas[nt], 1e-6);
          sx += nx * w;
          sy += ny * w;
          sz += nz * w;
        }
      }

      const sl = Math.hypot(sx, sy, sz);
      if (sl > 1e-8) {
        outNormals[idx * 3] = sx / sl;
        outNormals[idx * 3 + 1] = sy / sl;
        outNormals[idx * 3 + 2] = sz / sl;
      } else {
        outNormals[idx * 3] = fnx;
        outNormals[idx * 3 + 1] = fny;
        outNormals[idx * 3 + 2] = fnz;
      }
    }
  }

  geo.setAttribute("normal", new T.Float32BufferAttribute(outNormals, 3));
  return geo;
}

/** Generate clean box-projected UVs so procedural bump maps tile seamlessly without stretching */
function ensureBoxUVs(geo: T.BufferGeometry) {
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  const count = pos.count;
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uvs[i * 2] = x * 0.5;
      uvs[i * 2 + 1] = z * 0.5;
    } else if (nx >= nz) {
      uvs[i * 2] = z * 0.5;
      uvs[i * 2 + 1] = y * 0.5;
    } else {
      uvs[i * 2] = x * 0.5;
      uvs[i * 2 + 1] = y * 0.5;
    }
  }
  geo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
}

/** Build a non-indexed BufferGeometry from a 2D grid of 3D vertices with controlled normals */
export function buildGridPatch(
  grid: Vec3[][],
  creaseDeg: number | null = 32,
  flipWinding = false,
): T.BufferGeometry {
  const rows = grid.length;
  const cols = grid[0].length;
  const positions: number[] = [];

  const pushTri = (a: Vec3, b: Vec3, c: Vec3) => {
    if (flipWinding) {
      positions.push(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2]);
    } else {
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
  };

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const p00 = grid[r][c];
      const p10 = grid[r + 1][c];
      const p01 = grid[r][c + 1];
      const p11 = grid[r + 1][c + 1];
      pushTri(p00, p10, p11);
      pushTri(p00, p11, p01);
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  if (creaseDeg === null) {
    geo.computeVertexNormals();
  } else {
    computeCreasedNormals(geo, creaseDeg);
  }
  return geo;
}

/** Build a solid beveled prism/bar (chamfered along all 4 longitudinal edges) */
export function buildChamferBoxGeo(
  W: number,
  H: number,
  L: number,
  bevel: number,
): T.BufferGeometry {
  const b = Math.min(bevel, W * 0.25, H * 0.25, L * 0.25);
  const hw = W * 0.5;
  const hh = H * 0.5;
  const shape = new T.Shape();
  shape.moveTo(-hw + b, -hh);
  shape.lineTo(hw - b, -hh);
  shape.lineTo(hw, -hh + b);
  shape.lineTo(hw, hh - b);
  shape.lineTo(hw - b, hh);
  shape.lineTo(-hw + b, hh);
  shape.lineTo(-hw, hh - b);
  shape.lineTo(-hw, -hh + b);
  shape.closePath();

  const extrudeLen = Math.max(0.005, L - b * 2);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: extrudeLen,
    bevelEnabled: b > 0.001,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -extrudeLen * 0.5);
  return geo;
}

interface BucketItem {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  uvs: Float32Array;
  hubs: Float32Array;
  vertexCount: number;
  livery: number;
}

/** What the builder of one car adds to the plain body: a paint scheme, and lamps at the end. */
export const order: { livery: number; plate: number; last: ((asm: CarAssembler) => void) | null } = { livery: 0, plate: 0, last: null };

/**
 * Multi-material procedural coachwork assembler.
 * Groups all geometry by MatSlot into one single BufferGeometry with `.groups`
 * so `Motor` renders every material independently while staying 100% compatible
 * with damage deformation and `cinema/lens.js`.
 */
export class CarAssembler {
  private buckets: Map<MatSlot, BucketItem[]> = new Map();
  /**
   * Centre of the wheel now being built, then its role: 1 steers and rolls,
   * 2 rolls, 3 steers only (a front brake caliper). Null for everything else.
   */
  hub: [number, number, number, number] | null = null;
  /** Paint scheme for the panels being added, see DRESS in coachInk.ts. */
  livery = order.livery;

  /** Copy a finished car into this one, so it can carry a box, beacon or livery. */
  absorb(geometry: T.BufferGeometry, keep: (slot: number, color: T.Color) => string | null = () => null) {
    const read = (name: string) => geometry.getAttribute(name).array as Float32Array;
    const p = read("position"), n = read("normal"), c = read("color"), u = read("uv"), h = read("hub"), part = read("part");
    const tint = new T.Color();
    for (const { start, count, materialIndex = 0 } of geometry.groups) {
      const colors = c.slice(start * 3, (start + count) * 3);
      for (let i = 0; i < colors.length; i += 3) {
        const swap = keep(materialIndex, tint.setRGB(colors[i]!, colors[i + 1]!, colors[i + 2]!, T.LinearSRGBColorSpace));
        if (swap) tint.set(swap).toArray(colors, i);
      }
      const slot = materialIndex as MatSlot;
      if (!this.buckets.has(slot)) this.buckets.set(slot, []);
      this.buckets.get(slot)!.push({
        positions: p.slice(start * 3, (start + count) * 3),
        normals: n.slice(start * 3, (start + count) * 3),
        colors,
        uvs: u.slice(start * 2, (start + count) * 2),
        hubs: h.slice(start * 4, (start + count) * 4),
        vertexCount: count,
        livery: Math.floor(part[start]! / 32),
      });
    }
  }

  add(
    shape: T.BufferGeometry,
    colorHex: string,
    slot: MatSlot,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    creaseDeg: number | null = null,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    if (rx || ry || rz) {
      const m = new T.Matrix4().makeRotationFromEuler(
        new T.Euler(rx, ry, rz, "YXZ"),
      );
      g.applyMatrix4(m);
    }
    if (x || y || z) g.translate(x, y, z);

    if (creaseDeg !== null) {
      computeCreasedNormals(g, creaseDeg);
    } else if (!g.hasAttribute("normal")) {
      g.computeVertexNormals();
    }

    ensureBoxUVs(g);

    const posAttr = g.getAttribute("position") as T.BufferAttribute;
    const normAttr = g.getAttribute("normal") as T.BufferAttribute;
    const uvAttr = g.getAttribute("uv") as T.BufferAttribute;
    const count = posAttr.count;

    const c = new T.Color(colorHex);
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      colors[i] = c.r;
      colors[i + 1] = c.g;
      colors[i + 2] = c.b;
    }

    let list = this.buckets.get(slot);
    if (!list) {
      list = [];
      this.buckets.set(slot, list);
    }
    const hubs = new Float32Array(count * 4);
    if (this.hub) for (let i = 0; i < count; i++) hubs.set(this.hub, i * 4);
    list.push({
      livery: slot <= 2 ? this.livery : 0,
      hubs,
      positions: new Float32Array(posAttr.array as Float32Array),
      normals: new Float32Array(normAttr.array as Float32Array),
      colors,
      uvs: new Float32Array(uvAttr.array as Float32Array),
      vertexCount: count,
    });
    g.dispose();
  }

  /** Add a parametric grid patch, optionally mirrored to -X with flipped winding */
  patch(
    grid: Vec3[][],
    colorHex: string,
    slot: MatSlot,
    opts?: { mirrorX?: boolean; creaseDeg?: number | null; flip?: boolean },
  ) {
    const crease = opts?.creaseDeg === undefined ? 32 : opts.creaseDeg;
    const flip = opts?.flip ?? false;
    const gRight = buildGridPatch(grid, crease, flip);
    this.add(gRight, colorHex, slot, 0, 0, 0, 0, 0, 0, null);
    gRight.dispose();

    if (opts?.mirrorX) {
      const mirrored = grid.map((row) =>
        row.map(([x, y, z]): Vec3 => [-x, y, z]),
      );
      const gLeft = buildGridPatch(mirrored, crease, !flip);
      this.add(gLeft, colorHex, slot, 0, 0, 0, 0, 0, 0, null);
      gLeft.dispose();
    }
  }

  /** A picture from the paint shop. Corners run anticlockwise from bottom left, seen from outside. */
  picture(a: Vec3, b: Vec3, c: Vec3, d: Vec3, [u0, v0, u1, v1]: [number, number, number, number], tint = "#ffffff") {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    this.add(g, tint, MAT.ART);
    const list = this.buckets.get(MAT.ART)!;
    list[list.length - 1]!.uvs = new Float32Array([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1]);
    g.dispose();
  }

  /** Add a single oriented quad (a->b->c->d CCW when viewed from outside) */
  quad(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    d: Vec3,
    colorHex: string,
    slot: MatSlot,
    mirrorX = false,
  ) {
    this.patch(
      [
        [a, d],
        [b, c],
      ],
      colorHex,
      slot,
      { mirrorX, creaseDeg: null },
    );
  }

  box(
    x: number,
    y: number,
    z: number,
    W: number,
    H: number,
    L: number,
    colorHex: string,
    slot: MatSlot,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = new T.BoxGeometry(W, H, L);
    this.add(g, colorHex, slot, x, y, z, rx, ry, rz);
    g.dispose();
  }

  chamferBox(
    x: number,
    y: number,
    z: number,
    W: number,
    H: number,
    L: number,
    bevel: number,
    colorHex: string,
    slot: MatSlot,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = buildChamferBoxGeo(W, H, L, bevel);
    this.add(g, colorHex, slot, x, y, z, rx, ry, rz, 25);
    g.dispose();
  }

  /** Structural rectangular pillar / strut between two 3D points */
  pillar(
    a: Vec3,
    b: Vec3,
    thicknessX: number,
    thicknessZ: number,
    colorHex: string,
    slot: MatSlot,
    mirrorX = false,
  ) {
    const sides = mirrorX ? [1, -1] : [1];
    for (const s of sides) {
      const pA = new T.Vector3(s * a[0], a[1], a[2]);
      const pB = new T.Vector3(s * b[0], b[1], b[2]);
      const dir = pB.clone().sub(pA);
      const len = dir.length();
      if (len < 1e-4) continue;

      const g = new T.BoxGeometry(thicknessX, len, thicknessZ);
      // Orient Y along dir while keeping X roughly outward
      const up = dir.clone().normalize();
      const refX = new T.Vector3(s, 0, 0);
      const fwd = new T.Vector3().crossVectors(refX, up).normalize();
      const right = new T.Vector3().crossVectors(up, fwd).normalize();
      const m = new T.Matrix4().makeBasis(right, up, fwd);
      g.applyMatrix4(m);

      const mid = pA.clone().add(pB).multiplyScalar(0.5);
      this.add(g, colorHex, slot, mid.x, mid.y, mid.z);
      g.dispose();
    }
  }

  tube(
    a: Vec3,
    b: Vec3,
    rBottom: number,
    rTop: number,
    segs: number,
    colorHex: string,
    slot: MatSlot,
  ) {
    const vA = new T.Vector3(...a);
    const vB = new T.Vector3(...b);
    const dir = vB.clone().sub(vA);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new T.CylinderGeometry(rTop, rBottom, len, segs);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      ),
    );
    const mid = vA.clone().add(vB).multiplyScalar(0.5);
    this.add(g, colorHex, slot, mid.x, mid.y, mid.z);
    g.dispose();
  }

  build(lines = true): T.BufferGeometry {
    const last = order.last;
    order.last = null;
    last?.(this);
    let totalVerts = 0;
    const slots = [...this.buckets.keys()].sort((a, b) => a - b);
    for (const slot of slots) {
      for (const item of this.buckets.get(slot)!) {
        totalVerts += item.vertexCount;
      }
    }

    const positions = new Float32Array(totalVerts * 3);
    const normals = new Float32Array(totalVerts * 3);
    const colors = new Float32Array(totalVerts * 3);
    const uvs = new Float32Array(totalVerts * 2);
    const hubs = new Float32Array(totalVerts * 4);
    const parts = new Float32Array(totalVerts);

    const geo = new T.BufferGeometry();
    let offset = 0;

    for (const slot of slots) {
      const start = offset;
      const items = this.buckets.get(slot)!;
      for (const item of items) {
        positions.set(item.positions, offset * 3);
        normals.set(item.normals, offset * 3);
        colors.set(item.colors, offset * 3);
        uvs.set(item.uvs, offset * 2);
        hubs.set(item.hubs, offset * 4);
        parts.fill(slot + item.livery * 32, offset, offset + item.vertexCount);
        offset += item.vertexCount;
      }
      const count = offset - start;
      if (count > 0) {
        geo.addGroup(start, count, slot);
      }
    }

    geo.setAttribute("position", new T.BufferAttribute(positions, 3));
    geo.setAttribute("normal", new T.BufferAttribute(normals, 3));
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.setAttribute("uv", new T.BufferAttribute(uvs, 2));
    geo.setAttribute("hub", new T.BufferAttribute(hubs, 4));
    geo.setAttribute("part", new T.BufferAttribute(parts, 1));
    if (lines) creaseLines(geo);

    this.buckets.clear();
    return geo;
  }
}

/**
 * Evaluate a point along the outer rectangular fender perimeter
 * (zStart, sillY) -> (zStart, belt(zStart)) -> belt(z) -> (zEnd, belt(zEnd)) -> (zEnd, sillY)
 * parameterized monotonically by t in [0..1] for 100% watertight stitching to sill & seams.
 */
function sampleFenderPerimeter(
  t: number,
  zStart: number,
  zEnd: number,
  sillY: number,
  beltAtZ: (z: number) => number,
): [number, number] {
  const hFront = Math.max(0.2, beltAtZ(zStart) - sillY);
  const hRear = Math.max(0.2, beltAtZ(zEnd) - sillY);
  const wTop = Math.max(0.2, zEnd - zStart);
  const total = hFront + wTop + hRear;
  const d = clamp(t, 0, 1) * total;

  if (d <= hFront) {
    return [zStart, sillY + d];
  }
  if (d <= hFront + wTop) {
    const z = zStart + (d - hFront);
    return [z, beltAtZ(z)];
  }
  const rem = d - (hFront + wTop);
  return [zEnd, Math.max(sillY, beltAtZ(zEnd) - rem)];
}

export interface PolarFenderParams {
  zStart: number; // Front edge of fender (smaller Z)
  zEnd: number; // Rear edge of fender (larger Z)
  zWheel: number;
  yWheel: number;
  archR: number;
  sillY: number;
  beltAtZ: (z: number) => number;
  flankX: (z: number, y: number) => number;
  archStyle: "round" | "flared" | "trapezoid" | "boxed";
  flareOut: number; // How far wheel arch brow flares outward (+X)
  flareBand: number; // Radial width of crisp wheel arch lip
  wellDepth: number; // Recessed wheel-well depth inward (-X)
  paintColor: string;
  paintSlot: MatSlot;
  lipColor?: string;
  lipSlot?: MatSlot;
  lod: number;
}

/**
 * Builds a 100% watertight, distortion-free left + right automotive fender panel
 * with an integrated polar/radial wheel arch cutout, crisp rolled lip / flare,
 * and deep recessed dark inner wheelhouse liner.
 */
export function addPolarWheelArchFender(
  asm: CarAssembler,
  p: PolarFenderParams,
) {
  const segs = p.lod === 0 ? 18 : 10;
  const lipColor = p.lipColor ?? p.paintColor;
  const lipSlot = p.lipSlot ?? p.paintSlot;

  // Compute exact angle where wheel arch meets the lower sill line (extends below axle center!)
  const dySill = clamp((p.sillY - p.yWheel) / p.archR, -0.82, 0);
  const dropAngle = Math.asin(dySill); // negative angle below horizontal
  const thetaStart = Math.PI - dropAngle; // > PI (front-bottom at sillY)
  const thetaEnd = dropAngle; // < 0 (rear-bottom at sillY)

  // Include exact perimeter corner t-values so top-front and top-rear fender corners are 100% crisp & square!
  const hFront = Math.max(0.2, p.beltAtZ(p.zStart) - p.sillY);
  const hRear = Math.max(0.2, p.beltAtZ(p.zEnd) - p.sillY);
  const wTop = Math.max(0.2, p.zEnd - p.zStart);
  const totalPerim = hFront + wTop + hRear;
  const tCornerFront = hFront / totalPerim;
  const tCornerRear = (hFront + wTop) / totalPerim;

  const rawT: number[] = [0, tCornerFront, tCornerRear, 1];
  for (let i = 1; i < segs; i++) rawT.push(i / segs);
  rawT.sort((a, b) => a - b);
  const tList = rawT.filter((v, idx, arr) => idx === 0 || v - arr[idx - 1] > 0.012);
  const nPts = tList.length;

  const archPts: [number, number][] = [];
  const flarePts: [number, number][] = [];
  const outerPts: [number, number][] = [];

  for (let i = 0; i < nPts; i++) {
    const t = tList[i];
    const theta = lerp(thetaStart, thetaEnd, t);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    let rLocal = p.archR;
    if (p.archStyle === "trapezoid") {
      const topLimit = p.archR * 0.94;
      const sideLimit = p.archR * 1.04;
      const diagLimit = p.archR * 1.24;
      const rTop = sinT > 0.08 ? topLimit / sinT : 1e6;
      const rSide = Math.abs(cosT) > 0.08 ? sideLimit / Math.abs(cosT) : 1e6;
      const rDiag = sinT > 0 ? diagLimit / (Math.abs(cosT) + sinT) : 1e6;
      rLocal = Math.min(p.archR * 1.08, rTop, rSide, rDiag);
    } else if (p.archStyle === "boxed") {
      const rBox =
        (p.archR * 1.05) / Math.max(Math.abs(cosT) * 0.96, Math.max(0, sinT) * 1.02, 0.28);
      rLocal = lerp(p.archR, Math.min(p.archR * 1.1, rBox), 0.34);
    }

    const zA = clamp(p.zWheel + cosT * rLocal, p.zStart + 0.04, p.zEnd - 0.04);
    const yA = clamp(
      p.yWheel + sinT * rLocal,
      p.sillY,
      p.beltAtZ(zA) - 0.06,
    );
    archPts.push([zA, yA]);

    const [zO, yO] = sampleFenderPerimeter(t, p.zStart, p.zEnd, p.sillY, p.beltAtZ);
    outerPts.push([zO, yO]);

    // Flare outer edge moves smoothly radially outward from arch toward perimeter (never overshoots!)
    const dxToO = zO - zA;
    const dyToO = yO - yA;
    const distToO = Math.hypot(dxToO, dyToO);
    const bandFrac = distToO > 1e-4 ? Math.min(0.72, p.flareBand / distToO) : 0.3;
    const zF = zA + dxToO * bandFrac;
    const yF = Math.max(p.sillY, yA + dyToO * bandFrac);
    flarePts.push([zF, yF]);
  }

  // Pin endpoints cleanly to exact sill height
  const last = nPts - 1;
  archPts[0][1] = p.sillY;
  archPts[last][1] = p.sillY;
  flarePts[0][1] = p.sillY;
  flarePts[last][1] = p.sillY;
  outerPts[0] = [p.zStart, p.sillY];
  outerPts[last] = [p.zEnd, p.sillY];

  // 1. Dark inner wheelhouse return liner (tucked cleanly inside arch — never pokes above belt!)
  const wellGrid: Vec3[][] = [[], []];
  for (let i = 0; i < nPts; i++) {
    const [zA, yA] = archPts[i];
    const xBase = p.flankX(zA, yA);
    wellGrid[0].push([xBase + p.flareOut * 0.85, yA, zA]);
    wellGrid[1].push([xBase - p.wellDepth, Math.min(yA, p.beltAtZ(zA) - 0.08), zA]);
  }
  asm.patch(wellGrid, "#101318", MAT.PANEL_GAP, {
    mirrorX: true,
    creaseDeg: 40,
    flip: true,
  });

  // Inner dark vertical backing wall inside wheel well (seals chassis completely!)
  const backGrid: Vec3[][] = [[], []];
  for (let i = 0; i < nPts; i++) {
    const [zA, yA] = archPts[i];
    const xBack = p.flankX(zA, yA) - p.wellDepth;
    backGrid[0].push([xBack, p.sillY, zA]);
    backGrid[1].push([xBack, Math.min(yA, p.beltAtZ(zA) - 0.08), zA]);
  }
  asm.patch(backGrid, "#0e1116", MAT.PANEL_GAP, {
    mirrorX: true,
    creaseDeg: null,
    flip: false,
  });

  // 2. Sculpted wheel arch lip / fender flare bevel ring
  const flareGrid: Vec3[][] = [[], [], []];
  for (let i = 0; i < nPts; i++) {
    const [zA, yA] = archPts[i];
    const [zF, yF] = flarePts[i];
    const xA = p.flankX(zA, yA);
    const xF = p.flankX(zF, yF);
    const zMid = lerp(zA, zF, 0.48);
    const yMid = lerp(yA, yF, 0.48);
    const xMid = lerp(xA, xF, 0.48);
    const crownBump =
      p.archStyle === "flared"
        ? p.flareOut * 1.08
        : p.archStyle === "boxed"
          ? p.flareOut * 1.15
          : p.flareOut * 1.02;

    flareGrid[0].push([xA + p.flareOut * 0.85, yA, zA]);
    flareGrid[1].push([xMid + crownBump, yMid, zMid]);
    flareGrid[2].push([xF, yF, zF]);
  }
  asm.patch(flareGrid, lipColor, lipSlot, {
    mirrorX: true,
    creaseDeg: 32,
    flip: false,
  });

  // 3. Main outer fender panel skin (watertight from flare edge to exact fender perimeter)
  const skinGrid: Vec3[][] = [[], [], []];
  for (let i = 0; i < nPts; i++) {
    const [zF, yF] = flarePts[i];
    const [zO, yO] = outerPts[i];
    const zM = lerp(zF, zO, 0.5);
    const yM = lerp(yF, yO, 0.5);
    skinGrid[0].push([p.flankX(zF, yF), yF, zF]);
    skinGrid[1].push([p.flankX(zM, yM), yM, zM]);
    skinGrid[2].push([p.flankX(zO, yO), yO, zO]);
  }
  asm.patch(skinGrid, p.paintColor, p.paintSlot, {
    mirrorX: true,
    creaseDeg: 28,
    flip: false,
  });
}

/**
 * Adds a contoured recessed dark panel-gap backing strip along a vertical body seam
 * (door shutline or bumper seam). Follows `flankX(z, y) - inset` at every height
 * so it NEVER pokes out at the curved upper shoulder or lower rocker undercut!
 */
export function addContouredVerticalShutline(
  asm: CarAssembler,
  zSeam: number,
  sillY: number,
  topY: number,
  flankX: (z: number, y: number) => number,
  halfWidthZ = 0.011,
  insetX = 0.014,
) {
  const grid: Vec3[][] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const y = lerp(sillY, topY, i / steps);
    const x = flankX(zSeam, y) - insetX;
    grid.push([
      [x, y, zSeam - halfWidthZ],
      [x, y, zSeam + halfWidthZ],
    ]);
  }
  asm.patch(grid, "#0c0f14", MAT.PANEL_GAP, {
    mirrorX: true,
    creaseDeg: null,
    flip: false,
  });
}

export type WheelDesign =
  | "jdm5"
  | "supercarY"
  | "sedanMulti"
  | "rallyDish"
  | "offroad6"
  | "classicWhitewall";

export interface WheelParams {
  x: number; // Center X of wheel (positive = right side; mirrored automatically)
  y: number; // Tire radius (wheel center Y)
  z: number; // Axle Z position
  tireR: number;
  width: number;
  rimRatio: number; // Rim radius / tire radius (e.g. 0.68 sporty, 0.58 offroad/classic)
  design: WheelDesign;
  rimColor: string;
  caliperColor: string;
  centerCapColor: string;
  lod: number;
}

function buildTireLathe(
  R: number,
  width: number,
  rimR: number,
  segs: number,
  chunky = false,
): T.BufferGeometry {
  const hw = width * 0.5;
  const shoulder = chunky ? 0.992 : 0.964;
  const grooveD = chunky ? 0.978 : 0.988;
  // Detailed profile with sidewall bead lip, rounded sidewall bulge & dual circumferential tread channels
  const pts: T.Vector2[] = [
    new T.Vector2(rimR * 0.98, -hw * 0.84),
    new T.Vector2(lerp(rimR, R, 0.25), -hw * 0.97),
    new T.Vector2(lerp(rimR, R, 0.52), -hw * 1.005),
    new T.Vector2(R * shoulder, -hw * 0.92),
    new T.Vector2(R, -hw * 0.74),
    new T.Vector2(R * grooveD, -hw * 0.36),
    new T.Vector2(R * 1.004, -hw * 0.22),
    new T.Vector2(R * 1.004, hw * 0.22),
    new T.Vector2(R * grooveD, hw * 0.36),
    new T.Vector2(R, hw * 0.74),
    new T.Vector2(R * shoulder, hw * 0.92),
    new T.Vector2(lerp(rimR, R, 0.52), hw * 1.005),
    new T.Vector2(lerp(rimR, R, 0.25), hw * 0.97),
    new T.Vector2(rimR * 0.98, hw * 0.84),
  ];
  const g = new T.LatheGeometry(pts, segs);
  g.rotateZ(Math.PI / 2);
  return computeCreasedNormals(g.toNonIndexed(), 44);
}

function buildRimBarrelLathe(
  rimR: number,
  width: number,
  segs: number,
  deepDish = false,
): T.BufferGeometry {
  const hw = width * 0.5;
  const dishInset = deepDish ? hw * 0.34 : hw * 0.56;
  const pts: T.Vector2[] = [
    new T.Vector2(rimR * 0.82, -hw * 0.78),
    new T.Vector2(rimR * 0.95, -hw * 0.62),
    new T.Vector2(rimR * 0.96, hw * 0.62),
    new T.Vector2(rimR * 1.02, hw * 0.84),
    new T.Vector2(rimR * 0.96, hw * 0.88),
    new T.Vector2(rimR * 0.87, dishInset),
    new T.Vector2(rimR * 0.28, dishInset - hw * 0.26),
    new T.Vector2(0.01, dishInset - hw * 0.22),
  ];
  const g = new T.LatheGeometry(pts, segs);
  g.rotateZ(Math.PI / 2);
  return computeCreasedNormals(g.toNonIndexed(), 35);
}

/** How the rim of each design looks from the pavement: how many spokes, how far their pairs spread, and half their width at the hub and at the edge. */
const SPOKES: Record<WheelDesign, [many: number, spread: number, hub: number, edge: number] | null> = {
  jdm5: [5, 0, 0.12, 0.17], supercarY: [5, 0.2, 0.055, 0.075], sedanMulti: [10, 0, 0.055, 0.075], rallyDish: [8, 0, 0.09, 0.2], offroad6: [6, 0, 0.12, 0.17], classicWhitewall: null,
};

/**
 * The wheel of a parked car or of the traffic: a round tyre, a rim with spokes, and
 * a dark bowl behind them that closes it, so nobody looks through to the road.
 * It turns its face to +x. Fewer triangles than the plain rings it replaced.
 */
function buildFarWheel(p: WheelParams) {
  const hw = p.width * 0.5, R = p.tireR, rimR = p.tireR * p.rimRatio, segs = 20, middle = lerp(rimR, R, 0.4), spokes = SPOKES[p.design];
  const turned = (pts: [number, number][], crease = 40) => {
    const g = new T.LatheGeometry(pts.map(([r, x]) => new T.Vector2(r, x * hw)), segs);
    g.rotateZ(-Math.PI / 2);
    return computeCreasedNormals(g.toNonIndexed(), crease);
  };
  const parts: [T.BufferGeometry, string, MatSlot][] = [
    [turned([[rimR * 0.98, -0.84], [middle, -1], [R * 0.964, -0.92], [R, -0.74], [R, 0.74], [R * 0.964, 0.92], [middle, 1], [rimR * 0.98, 0.84]], 44), "#1a1c20", MAT.RUBBER],
    [turned([[0, -0.6], [rimR, -0.6]]), "#14171d", MAT.PANEL_GAP],
  ];
  const metal = spokes ? MAT.ALUMINUM : MAT.CHROME;
  parts.push([turned([[rimR * 1.02, 0.84], [rimR * 0.95, 0.9], [rimR * 0.88, 0.5]]), p.rimColor, metal]);
  if (!spokes) {
    // The classic wears a full chrome cap.
    parts.push([turned([[rimR * 0.9, 0.5], [rimR * 0.78, 0.7], [rimR * 0.42, 0.86], [0.001, 0.9]]), p.rimColor, metal]);
    return parts;
  }
  parts.push([turned([[rimR * 0.9, 0.52], [rimR * 0.7, 0.14], [0.001, 0.14]]), "#14171d", MAT.PANEL_GAP]);
  const [many, spread, hub, edge] = spokes, at: number[] = [];
  for (let i = 0; i < many; i++) for (const side of spread ? [-1, 1] : [0]) {
    const a = (i / many) * Math.PI * 2;
    const point = (x: number, r: number, w: number): Vec3 => { const b = a + side * spread * (r > 0.5 ? 1 : 0.45), c = Math.cos(b), s = Math.sin(b); return [x * hw, rimR * (s * r + c * w), rimR * (c * r - s * w)]; };
    const face = (x0: number, x1: number, w: number) => [point(x0, 0.1, w * hub), point(x1, 0.91, w * edge)] as const;
    const [a0, a1] = face(0.52, 0.66, -1), [b0, b1] = face(0.52, 0.66, 1), [c0, c1] = face(0.14, 0.4, 1), [d0, d1] = face(0.14, 0.4, -1);
    for (const [q, r, s, t] of [[a0, b0, b1, a1], [b0, c0, c1, b1], [d0, a0, a1, d1]] as const) at.push(...q, ...r, ...s, ...q, ...s, ...t);
  }
  const arms = new T.BufferGeometry();
  arms.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  arms.computeVertexNormals();
  parts.push([arms, p.rimColor, metal]);
  const cap = new T.CylinderGeometry(rimR * 0.19, rimR * 0.21, hw * 0.4, 10);
  cap.rotateZ(-Math.PI / 2);
  cap.translate(hw * 0.52, 0, 0);
  parts.push([cap, p.centerCapColor, MAT.PLASTIC]);
  return parts;
}

/**
 * Adds a symmetric pair (left & right) of sculpted multi-piece automotive wheels.
 * Uses true cast/forged 3D tapered spoke geometry instead of thin floating tubes.
 */
export function addAutomotiveWheelPair(asm: CarAssembler, p: WheelParams) {
  const segs = 28;
  const rimR = p.tireR * p.rimRatio;
  if (p.lod > 0) {
    const parts = buildFarWheel(p);
    for (const s of [1, -1]) {
      asm.hub = [s * p.x, p.y, p.z, p.z < 0 ? 1 : 2];
      for (const [g, color, slot] of parts) {
        asm.add(g, color, slot, s * p.x, p.y, p.z);
        g.rotateY(Math.PI);
      }
      if (p.design === "classicWhitewall") {
        const white = new T.RingGeometry(rimR * 1.04, lerp(rimR, p.tireR, 0.56), 20);
        white.rotateY((s * Math.PI) / 2);
        asm.add(white, "#ddd6c6", MAT.PAINT_MATTE, s * (p.x + p.width * 0.508), p.y, p.z);
        white.dispose();
      }
    }
    asm.hub = null;
    for (const [g] of parts) g.dispose();
    return;
  }
  const chunky = p.design === "offroad6";
  const deepDish = p.design === "jdm5" || p.design === "rallyDish";
  const rimSlot = p.design === "classicWhitewall" ? MAT.CHROME : MAT.ALUMINUM;

  const tireGeo = buildTireLathe(p.tireR, p.width, rimR, segs, chunky);
  const barrelGeo = buildRimBarrelLathe(
    rimR,
    p.width,
    24,
    deepDish,
  );

  for (const s of [1, -1]) {
    const wx = s * p.x;
    const wy = p.y;
    const wz = p.z;
    const role = wz < 0 ? 1 : 2;
    asm.hub = [wx, wy, wz, role];

    // 1. Matte grooved rubber tire + raised sidewall ring & optional 3D off-road tread lugs
    asm.add(tireGeo, "#1a1c20", MAT.RUBBER, wx, wy, wz);
    if (p.design !== "classicWhitewall") {
      // Subtle molded sidewall rib ring
      const swRing = new T.TorusGeometry(lerp(rimR, p.tireR, 0.54), 0.012, 6, segs);
      swRing.rotateY(Math.PI / 2);
      asm.add(swRing, "#22252b", MAT.RUBBER, wx + s * (p.width * 0.48), wy, wz);
      swRing.dispose();
    }
    if (chunky) {
      // Chunky 3D shoulder tread lug blocks for all-terrain off-road tires!
      const lugCount = 18;
      for (let k = 0; k < lugCount; k++) {
        const ang = (k * Math.PI * 2) / lugCount;
        const lug = new T.BoxGeometry(p.width * 0.96, 0.048, 0.11);
        lug.rotateX(-ang);
        asm.add(
          lug,
          "#17191d",
          MAT.RUBBER,
          wx,
          wy + Math.sin(ang) * (p.tireR - 0.005),
          wz + Math.cos(ang) * (p.tireR - 0.005),
        );
        lug.dispose();
      }
    }

    // Optional whitewall ring for classic American cruiser
    if (p.design === "classicWhitewall") {
      const ww = new T.RingGeometry(rimR * 1.04, lerp(rimR, p.tireR, 0.56), segs);
      ww.rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2);
      asm.add(
        ww,
        "#ddd6c6",
        MAT.PAINT_MATTE,
        wx + s * (p.width * 0.485),
        wy,
        wz,
      );
      ww.dispose();
    }

    // 2. Stepped alloy rim barrel
    const bClone = barrelGeo.clone();
    if (s < 0) bClone.rotateY(Math.PI);
    asm.add(bClone, p.rimColor, rimSlot, wx, wy, wz);
    bClone.dispose();

    const outerFaceX = wx + s * (p.width * (deepDish ? 0.24 : 0.34));

    if (p.lod === 0) {
      // 3. Ventilated steel brake disc rotor + dark recessed central rotor hat + slotted accents
      const rotorR = rimR * 0.78;
      const rotor = new T.CylinderGeometry(rotorR, rotorR, 0.045, 24);
      rotor.rotateZ(Math.PI / 2);
      asm.add(rotor, "#8b929a", MAT.ALUMINUM, wx + s * 0.04, wy, wz);
      rotor.dispose();

      // Dark cast-iron rotor center hat
      const hat = new T.CylinderGeometry(rotorR * 0.48, rotorR * 0.5, 0.068, 16);
      hat.rotateZ(Math.PI / 2);
      asm.add(hat, "#2c3138", MAT.PLASTIC, wx + s * 0.052, wy, wz);
      hat.dispose();

      // Subtle performance brake rotor cooling slots on sports & supercar wheels
      if (p.design === "jdm5" || p.design === "supercarY") {
        for (let sl = 0; sl < 6; sl++) {
          const sa = (sl * Math.PI * 2) / 6 + 0.25;
          const slot = new T.BoxGeometry(0.052, rotorR * 0.36, 0.014);
          slot.rotateX(-sa + 0.28);
          asm.add(
            slot,
            "#3c424a",
            MAT.PANEL_GAP,
            wx + s * 0.044,
            wy + Math.sin(sa) * rotorR * 0.72,
            wz + Math.cos(sa) * rotorR * 0.72,
          );
          slot.dispose();
        }
      }

      // Two-piece multi-piston brake caliper + dark brake pad carrier
      const calZ = wz < 0 ? wz + rotorR * 0.56 : wz - rotorR * 0.56;
      asm.hub = role === 1 ? [wx, wy, wz, 3] : null;
      asm.box(wx + s * 0.055, wy + rotorR * 0.14, calZ, 0.085, rotorR * 0.68, 0.14, "#1f2329", MAT.PLASTIC);
      asm.chamferBox(
        wx + s * 0.09,
        wy + rotorR * 0.14,
        calZ,
        0.105,
        rotorR * 0.6,
        0.165,
        0.02,
        p.caliperColor,
        MAT.PAINT_SATIN,
      );

      asm.hub = [wx, wy, wz, role];
      // 4. Sculpted alloy spokes by wheel design
      const spokeInner = rimR * 0.23;
      const spokeOuter = rimR * 0.9;

      if (p.design === "jdm5") {
        // Iconic 5-spoke concave JDM forged wheel (TE37 / GT style) — true radial arms!
        for (let j = 0; j < 5; j++) {
          const ang = (j * Math.PI * 2) / 5;
          const sy = Math.sin(ang);
          const sz = Math.cos(ang);
          const pIn: Vec3 = [
            outerFaceX - s * 0.04,
            wy + sy * spokeInner,
            wz + sz * spokeInner,
          ];
          const pOut: Vec3 = [
            outerFaceX + s * 0.055,
            wy + sy * spokeOuter,
            wz + sz * spokeOuter,
          ];
          asm.pillar(pIn, pOut, 0.068, 0.118, p.rimColor, MAT.ALUMINUM, false);
        }
      } else if (p.design === "supercarY") {
        // Forged split 5-Y spoke supercar wheel
        for (let j = 0; j < 5; j++) {
          const baseA = (j * Math.PI * 2) / 5;
          for (const spread of [-1, 1]) {
            const a1 = baseA + spread * 0.08;
            const a2 = baseA + spread * 0.24;
            const p1: Vec3 = [
              outerFaceX - s * 0.03,
              wy + Math.sin(a1) * spokeInner,
              wz + Math.cos(a1) * spokeInner,
            ];
            const p2: Vec3 = [
              outerFaceX + s * 0.055,
              wy + Math.sin(a2) * spokeOuter,
              wz + Math.cos(a2) * spokeOuter,
            ];
            asm.pillar(p1, p2, 0.048, 0.056, p.rimColor, MAT.ALUMINUM, false);
          }
        }
      } else if (p.design === "sedanMulti") {
        // Classic 10-spoke Euro touring alloy
        for (let j = 0; j < 10; j++) {
          const ang = (j * Math.PI * 2) / 10;
          const p1: Vec3 = [
            outerFaceX - s * 0.02,
            wy + Math.sin(ang) * spokeInner,
            wz + Math.cos(ang) * spokeInner,
          ];
          const p2: Vec3 = [
            outerFaceX + s * 0.04,
            wy + Math.sin(ang) * spokeOuter,
            wz + Math.cos(ang) * spokeOuter,
          ];
          asm.pillar(p1, p2, 0.045, 0.052, p.rimColor, MAT.ALUMINUM, false);
        }
      } else if (p.design === "rallyDish") {
        // Group-B 8-window rally dish wheel
        const disc = new T.CylinderGeometry(rimR * 0.88, rimR * 0.88, 0.04, 20);
        disc.rotateZ(Math.PI / 2);
        asm.add(disc, p.rimColor, MAT.ALUMINUM, outerFaceX, wy, wz);
        disc.dispose();
        for (let j = 0; j < 8; j++) {
          const ang = (j * Math.PI * 2) / 8;
          const slot = new T.BoxGeometry(0.052, rimR * 0.24, rimR * 0.16);
          slot.rotateX(ang);
          asm.add(
            slot,
            "#14171d",
            MAT.PANEL_GAP,
            outerFaceX + s * 0.008,
            wy + Math.sin(ang) * rimR * 0.62,
            wz + Math.cos(ang) * rimR * 0.62,
          );
          slot.dispose();
        }
      } else if (p.design === "offroad6") {
        // Heavy-duty 6-spoke beadlock SUV wheel
        for (let j = 0; j < 6; j++) {
          const ang = (j * Math.PI * 2) / 6;
          const p1: Vec3 = [
            outerFaceX - s * 0.02,
            wy + Math.sin(ang) * spokeInner,
            wz + Math.cos(ang) * spokeInner,
          ];
          const p2: Vec3 = [
            outerFaceX + s * 0.04,
            wy + Math.sin(ang) * spokeOuter,
            wz + Math.cos(ang) * spokeOuter,
          ];
          asm.pillar(p1, p2, 0.072, 0.115, p.rimColor, MAT.ALUMINUM, false);
        }
        // Beadlock ring bolts
        for (let b = 0; b < 12; b++) {
          const ang = (b * Math.PI * 2) / 12;
          const bolt = new T.CylinderGeometry(0.018, 0.018, 0.03, 6);
          bolt.rotateZ(Math.PI / 2);
          asm.add(
            bolt,
            "#c2c8ce",
            MAT.CHROME,
            wx + s * (p.width * 0.43),
            wy + Math.sin(ang) * rimR * 0.95,
            wz + Math.cos(ang) * rimR * 0.95,
          );
          bolt.dispose();
        }
      } else {
        // Classic chrome baby-moon dish hubcap
        const dish = new T.SphereGeometry(rimR * 0.72, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45);
        dish.rotateZ(s > 0 ? -Math.PI / 2 : Math.PI / 2);
        dish.scale(0.32, 1, 1);
        asm.add(dish, "#cfd6dc", MAT.CHROME, outerFaceX - s * 0.02, wy, wz);
        dish.dispose();
      }

      // 5. Recessed hub bowl, 5 lug nuts & center cap
      if (p.design !== "classicWhitewall") {
        const hub = new T.CylinderGeometry(rimR * 0.25, rimR * 0.27, 0.07, 16);
        hub.rotateZ(Math.PI / 2);
        asm.add(hub, "#2c3138", MAT.ALUMINUM, outerFaceX, wy, wz);
        hub.dispose();

        const cap = new T.CylinderGeometry(rimR * 0.12, rimR * 0.12, 0.085, 14);
        cap.rotateZ(Math.PI / 2);
        asm.add(
          cap,
          p.centerCapColor,
          MAT.PAINT_SATIN,
          outerFaceX + s * 0.01,
          wy,
          wz,
        );
        cap.dispose();

        for (let n = 0; n < 5; n++) {
          const ang = (n * Math.PI * 2) / 5 + 0.31;
          const lug = new T.CylinderGeometry(0.019, 0.019, 0.045, 6);
          lug.rotateZ(Math.PI / 2);
          asm.add(
            lug,
            "#c8cfd6",
            MAT.CHROME,
            outerFaceX + s * 0.025,
            wy + Math.sin(ang) * rimR * 0.18,
            wz + Math.cos(ang) * rimR * 0.18,
          );
          lug.dispose();
        }
      }
    }
  }

  asm.hub = null;
  tireGeo.dispose();
  barrelGeo.dispose();
}

export interface InteriorParams {
  w: number;
  floorY: number;
  beltY: number;
  roofY: number;
  dashZ: number;
  seatZ: number;
  rearWallZ: number;
  leatherColor: string;
  fabricColor: string;
  accentColor: string;
  classic?: boolean;
  rearBench?: boolean;
}

/**
 * Builds a properly proportioned hollow cockpit interior with leather dash,
 * fabric carpet & seat centers, hooded instrument dials, 3-spoke steering wheel,
 * center console, door cards, and zero body-panel clipping.
 */
export function addCockpitInterior(asm: CarAssembler, p: InteriorParams) {
  const cabinW = p.w * 1.54;
  const cabinLen = Math.max(1.4, p.rearWallZ - p.dashZ + 0.9);
  const cabinMidZ = (p.dashZ - 0.35 + p.rearWallZ) * 0.5;

  // 1. Dark carpeted cabin floor & recessed firewall
  asm.box(0, p.floorY, cabinMidZ, cabinW, 0.08, cabinLen, "#1c1f24", MAT.FABRIC);
  asm.box(
    0,
    lerp(p.floorY, p.beltY, 0.48),
    p.dashZ - 0.35,
    cabinW,
    p.beltY - p.floorY,
    0.1,
    "#191c22",
    MAT.PLASTIC,
  );
  // Rear bulkhead / parcel shelf
  asm.box(
    0,
    lerp(p.floorY, p.beltY, 0.52),
    p.rearWallZ,
    cabinW,
    p.beltY - p.floorY,
    0.12,
    "#1d2026",
    MAT.FABRIC,
  );

  // Inner door cards (matte leather + armrest trim)
  for (const s of [-1, 1]) {
    asm.box(
      s * (cabinW * 0.49),
      lerp(p.floorY, p.beltY, 0.5),
      cabinMidZ,
      0.08,
      p.beltY - p.floorY - 0.06,
      cabinLen - 0.1,
      "#23262c",
      MAT.PLASTIC,
    );
    asm.box(
      s * (cabinW * 0.455),
      lerp(p.floorY, p.beltY, 0.62),
      lerp(p.dashZ, p.seatZ, 0.55),
      0.09,
      0.1,
      cabinLen * 0.55,
      p.leatherColor,
      MAT.LEATHER,
    );
  }

  // 2. Center transmission tunnel & console
  const tunnelTopY = p.floorY + 0.36;
  asm.chamferBox(
    0,
    lerp(p.floorY, tunnelTopY, 0.5),
    lerp(p.dashZ, p.rearWallZ, 0.45),
    0.42,
    0.36,
    cabinLen * 0.78,
    0.04,
    "#202329",
    MAT.LEATHER,
  );

  // 3. Multi-tier sculpted dashboard
  const dashTopY = p.beltY - 0.04;
  // Upper soft-touch leather dash pad
  asm.chamferBox(
    0,
    dashTopY,
    p.dashZ,
    cabinW - 0.06,
    0.18,
    0.66,
    0.035,
    "#202328",
    MAT.LEATHER,
  );
  // Lower dash fascia
  asm.box(
    0,
    dashTopY - 0.22,
    p.dashZ + 0.06,
    cabinW - 0.1,
    0.26,
    0.46,
    "#272b32",
    MAT.PLASTIC,
  );
  // Brushed aluminum horizontal dash trim blade
  asm.box(
    0,
    dashTopY - 0.08,
    p.dashZ + 0.335,
    cabinW - 0.18,
    0.038,
    0.025,
    p.classic ? "#c8cfd6" : "#8b939c",
    p.classic ? MAT.CHROME : MAT.ALUMINUM,
  );

  // Hooded driver instrument binnacle
  // The wheel is on the right, as in the driver's own view.
  const driverX = p.w * 0.34;
  asm.chamferBox(
    driverX,
    dashTopY + 0.13,
    p.dashZ + 0.06,
    0.78,
    0.18,
    0.34,
    0.03,
    "#1c1f24",
    MAT.LEATHER,
  );
  // Twin recessed analog instrument gauges
  for (const dx of [-0.17, 0.17]) {
    const bezel = new T.TorusGeometry(0.088, 0.012, 8, 20);
    asm.add(
      bezel,
      "#aeb6be",
      MAT.ALUMINUM,
      driverX + dx,
      dashTopY + 0.12,
      p.dashZ + 0.23,
    );
    bezel.dispose();
    const face = new T.CircleGeometry(0.08, 16);
    asm.add(
      face,
      "#131920",
      MAT.GLASS_DARK,
      driverX + dx,
      dashTopY + 0.12,
      p.dashZ + 0.222,
    );
    face.dispose();
  }

  // Center infotainment / switchgear panel + HVAC air vents & passenger glovebox detail
  asm.box(
    0,
    dashTopY + 0.06,
    p.dashZ + 0.24,
    0.48,
    0.2,
    0.05,
    "#151c24",
    MAT.GLASS_DARK,
    -0.22,
    0,
    0,
  );
  // Twin recessed HVAC dashboard air vents + aluminum sliders
  for (const vx of [-0.14, 0.14]) {
    asm.box(vx, dashTopY - 0.12, p.dashZ + 0.31, 0.18, 0.08, 0.04, "#12151a", MAT.PANEL_GAP);
    asm.box(vx, dashTopY - 0.12, p.dashZ + 0.33, 0.15, 0.015, 0.02, "#8b939c", MAT.ALUMINUM);
  }
  // Passenger-side glovebox seam & brushed latch
  const passX = -p.w * 0.34;
  asm.box(passX, dashTopY - 0.22, p.dashZ + 0.295, 0.68, 0.18, 0.02, "#1e2228", MAT.PLASTIC);
  asm.box(passX - 0.16, dashTopY - 0.15, p.dashZ + 0.31, 0.12, 0.024, 0.02, "#9ca4ac", MAT.ALUMINUM);
  // Driver aluminum sport pedals in footwell
  for (const px of [-0.14, 0.0, 0.14]) {
    asm.box(driverX + px, p.floorY + 0.16, p.dashZ - 0.08, 0.075, 0.13, 0.025, "#9ea6ae", MAT.ALUMINUM, -0.35, 0, 0);
  }

  // Gear shifter lever & leather boot
  asm.tube(
    [0, tunnelTopY, p.dashZ + 0.62],
    [0, tunnelTopY + 0.28, p.dashZ + 0.68],
    0.024,
    0.018,
    8,
    "#aeb5bc",
    MAT.ALUMINUM,
  );
  const knob = new T.SphereGeometry(0.052, 12, 10);
  asm.add(knob, p.accentColor, MAT.LEATHER, 0, tunnelTopY + 0.31, p.dashZ + 0.68);
  knob.dispose();

  // 4. Contoured 3-spoke steering wheel + steering column + center horn emblem
  const swY = dashTopY + 0.11;
  const swZ = p.dashZ + 0.5;
  asm.tube(
    [driverX, dashTopY - 0.04, p.dashZ + 0.14],
    [driverX, swY - 0.02, swZ - 0.04],
    0.055,
    0.048,
    10,
    "#20242a",
    MAT.PLASTIC,
  );
  const swRim = new T.TorusGeometry(0.26, 0.03, 10, 28);
  asm.add(swRim, "#1b1d21", MAT.LEATHER, driverX, swY, swZ, -0.26, 0, 0);
  swRim.dispose();
  asm.box(driverX, swY, swZ, 0.46, 0.048, 0.036, "#9aa3ac", MAT.ALUMINUM, -0.26, 0, 0);
  asm.box(
    driverX,
    swY - 0.11,
    swZ + 0.028,
    0.054,
    0.2,
    0.036,
    "#9aa3ac",
    MAT.ALUMINUM,
    -0.26,
    0,
    0,
  );
  const swHub = new T.CylinderGeometry(0.082, 0.09, 0.07, 16);
  swHub.rotateX(Math.PI / 2 - 0.26);
  asm.add(swHub, "#1f2329", MAT.LEATHER, driverX, swY, swZ);
  swHub.dispose();
  const swEmblem = new T.CylinderGeometry(0.028, 0.028, 0.015, 14);
  swEmblem.rotateX(Math.PI / 2 - 0.26);
  asm.add(swEmblem, "#c8cfd6", MAT.CHROME, driverX, swY + 0.01, swZ + 0.035);
  swEmblem.dispose();

  // 5. Sculpted bolstered front seats (leather bolsters + woven fabric center inserts)
  const seatBackH = clamp((p.roofY - p.floorY) * 0.5, 0.72, 1.05);
  const cushionY = p.floorY + 0.24;
  for (const s of [-1, 1]) {
    const sx = s * (p.w * 0.35);
    // Base cushion (fabric center + leather side bolsters)
    asm.chamferBox(sx, cushionY, p.seatZ - 0.18, 0.44, 0.17, 0.62, 0.03, p.fabricColor, MAT.FABRIC);
    for (const bs of [-1, 1]) {
      asm.chamferBox(
        sx + bs * 0.28,
        cushionY + 0.04,
        p.seatZ - 0.16,
        0.14,
        0.2,
        0.64,
        0.03,
        p.leatherColor,
        MAT.LEATHER,
      );
    }
    // Backrest (fabric center + leather side bolsters)
    const backY = cushionY + seatBackH * 0.48;
    const backZ = p.seatZ + 0.15;
    asm.chamferBox(
      sx,
      backY,
      backZ,
      0.42,
      seatBackH * 0.88,
      0.16,
      0.03,
      p.fabricColor,
      MAT.FABRIC,
      -0.18,
      0,
      0,
    );
    for (const bs of [-1, 1]) {
      asm.chamferBox(
        sx + bs * 0.27,
        backY,
        backZ - 0.03,
        0.14,
        seatBackH * 0.84,
        0.22,
        0.03,
        p.leatherColor,
        MAT.LEATHER,
        -0.18,
        0,
        0,
      );
    }
    // Headrest on twin steel posts
    for (const ps of [-0.07, 0.07]) {
      asm.box(
        sx + ps,
        backY + seatBackH * 0.5,
        backZ + 0.05,
        0.022,
        0.16,
        0.022,
        "#9ba3ab",
        MAT.CHROME,
      );
    }
    asm.chamferBox(
      sx,
      backY + seatBackH * 0.62,
      backZ + 0.04,
      0.34,
      0.22,
      0.14,
      0.035,
      p.leatherColor,
      MAT.LEATHER,
      -0.08,
      0,
      0,
    );
  }

  // Optional rear bench seat for 4-door sedans, hatchbacks & SUVs
  if (p.rearBench && p.rearWallZ - p.seatZ > 1.05) {
    const rz = lerp(p.seatZ, p.rearWallZ, 0.68);
    asm.chamferBox(0, cushionY + 0.02, rz - 0.16, cabinW - 0.24, 0.2, 0.58, 0.04, p.fabricColor, MAT.FABRIC);
    asm.chamferBox(
      0,
      cushionY + seatBackH * 0.44,
      rz + 0.16,
      cabinW - 0.26,
      seatBackH * 0.78,
      0.18,
      0.04,
      p.leatherColor,
      MAT.LEATHER,
      -0.14,
      0,
      0,
    );
  }

  // Interior rear-view mirror & twin overhead sun visors tucked cleanly behind windshield header
  const visorZ = lerp(p.dashZ, p.seatZ, 0.88);
  const mirrorZ = visorZ - 0.04;
  asm.box(0, p.roofY - 0.24, mirrorZ, 0.3, 0.08, 0.04, "#191c22", MAT.PLASTIC);
  asm.tube([0, p.roofY - 0.08, mirrorZ - 0.02], [0, p.roofY - 0.21, mirrorZ], 0.014, 0.014, 6, "#191c22", MAT.PLASTIC);
  for (const s of [-1, 1]) {
    asm.chamferBox(s * (p.w * 0.3), p.roofY - 0.135, visorZ, p.w * 0.44, 0.036, 0.15, 0.01, "#2a2d34", MAT.FABRIC, 0.05, 0, 0);
  }
}

// ============================================================================
// Shared Production Automotive Finishing Helpers
// ============================================================================

/** Articulated twin windshield wipers parked cleanly across the lower cowl */
export function addWindshieldWipers(
  asm: CarAssembler,
  yBase: number,
  zBase: number,
  halfW: number,
  classicChrome = false,
) {
  const armColor = classicChrome ? "#cfd6dc" : "#1a1e24";
  const armSlot = classicChrome ? MAT.CHROME : MAT.PLASTIC;
  for (const offset of [-0.34, 0.26]) {
    const px = offset * halfW;
    // Wiper pivot hub
    const hub = new T.CylinderGeometry(0.022, 0.026, 0.03, 8);
    asm.add(hub, "#181b20", MAT.PLASTIC, px - 0.26, yBase + 0.015, zBase - 0.01);
    hub.dispose();
    // Articulated arm & rubber squeegee blade
    asm.box(px, yBase + 0.032, zBase + 0.025, 0.62, 0.014, 0.022, armColor, armSlot, 0.08, 0.08, 0.04);
    asm.box(px + 0.04, yBase + 0.026, zBase + 0.032, 0.56, 0.018, 0.014, "#14171c", MAT.RUBBER, 0.08, 0.08, 0.04);
  }
}

/** Recessed fuel filler door with fine dark perimeter shutline on rear quarter panel */
export function addFuelCap(
  asm: CarAssembler,
  side: 1 | -1,
  xSurface: number,
  y: number,
  z: number,
  paintColor: string,
  paintSlot: MatSlot,
  round = false,
) {
  if (round) {
    const seam = new T.CylinderGeometry(0.115, 0.115, 0.02, 16);
    seam.rotateZ(Math.PI / 2);
    asm.add(seam, "#0e1116", MAT.PANEL_GAP, side * (xSurface - 0.004), y, z);
    seam.dispose();
    const cap = new T.CylinderGeometry(0.098, 0.098, 0.024, 16);
    cap.rotateZ(Math.PI / 2);
    asm.add(cap, "#b8c0c8", MAT.ALUMINUM, side * (xSurface + 0.004), y, z);
    cap.dispose();
  } else {
    asm.box(side * (xSurface - 0.002), y, z, 0.02, 0.2, 0.24, "#0d1015", MAT.PANEL_GAP);
    asm.chamferBox(side * (xSurface + 0.004), y, z, 0.022, 0.175, 0.215, 0.005, paintColor, paintSlot);
  }
}

/** Number plate: a dark frame and a painted face. */
export function addLicensePlate(
  asm: CarAssembler,
  x: number,
  y: number,
  z: number,
  facingFront: boolean,
  which = order.plate,
) {
  const dir = facingFront ? -1 : 1, w = 0.42 * dir, h = 0.125, at = z + dir * 0.024;
  asm.chamferBox(x, y, z, 0.92, 0.31, 0.04, 0.008, "#16191f", MAT.PLASTIC);
  asm.picture([x - w, y - h, at], [x + w, y - h, at], [x + w, y + h, at], [x - w, y + h, at], art("plate", which));
}

/** Northstar metallic crest badge (brushed chrome bezel + enamel core) */
export function addNorthstarBadge(
  asm: CarAssembler,
  x: number,
  y: number,
  z: number,
  facingFront: boolean,
  radius = 0.055,
) {
  const dir = facingFront ? -1 : 1;
  const ring = new T.CylinderGeometry(radius, radius, 0.022, 16);
  ring.rotateX(Math.PI / 2);
  asm.add(ring, "#cfd6dc", MAT.CHROME, x, y, z);
  ring.dispose();
  const core = new T.CylinderGeometry(radius * 0.72, radius * 0.72, 0.014, 14);
  core.rotateX(Math.PI / 2);
  asm.add(core, "#1c334a", MAT.PAINT_GLOSS, x, y, z + dir * 0.009);
  core.dispose();
}

/** Underbody muffler silencer canister + exhaust routing connected to rear tips */
export function addUnderbodyExhaust(
  asm: CarAssembler,
  rearZ: number,
  tipY: number,
  tipOffsetsX: number[],
  tipRadius = 0.082,
  chrome = false,
) {
  const slot = chrome ? MAT.CHROME : MAT.ALUMINUM;
  const color = chrome ? "#d2dae0" : "#b4bcc4";
  // Recessed dark metallic muffler silencer box underneath rear bumper
  asm.chamferBox(0, tipY + 0.06, rearZ - 0.72, 1.35, 0.24, 0.56, 0.04, "#363c44", MAT.ALUMINUM);
  // Central exhaust pipe running forward along chassis floor pan
  asm.tube([0, tipY + 0.05, rearZ - 0.96], [0, tipY + 0.05, rearZ - 2.6], 0.055, 0.055, 8, "#3e444d", MAT.ALUMINUM);
  for (const px of tipOffsetsX) {
    // Connecting tailpipe stub from muffler to tip
    asm.tube([px * 0.75, tipY + 0.04, rearZ - 0.45], [px, tipY, rearZ - 0.12], 0.052, 0.058, 8, "#4c535d", MAT.ALUMINUM);
    // Thin-walled beveled exhaust tip & deep matte soot bore
    const outer = new T.CylinderGeometry(tipRadius, tipRadius * 0.94, 0.24, 16);
    outer.rotateX(Math.PI / 2);
    asm.add(outer, color, slot, px, tipY, rearZ);
    outer.dispose();
    const bore = new T.CylinderGeometry(tipRadius * 0.76, tipRadius * 0.76, 0.26, 12);
    bore.rotateX(Math.PI / 2);
    asm.add(bore, "#0b0d11", MAT.PANEL_GAP, px, tipY, rearZ + 0.02);
    bore.dispose();
  }
}

/** Crisp dark rubber windshield / rear glass perimeter weatherstrip gasket */
export function addGlassPerimeterGasket(
  asm: CarAssembler,
  yBot: number,
  zBot: number,
  wBot: number,
  yTop: number,
  zTop: number,
  wTop: number,
  color = "#171a20",
  slot: MatSlot = MAT.RUBBER,
) {
  // Bottom & top horizontal weatherstrip seals
  asm.box(0, yBot + 0.015, zBot, wBot * 2, 0.036, 0.045, color, slot);
  asm.box(0, yTop - 0.015, zTop, wTop * 2, 0.036, 0.045, color, slot);
  // Left & right sloped side rubber gaskets tucked cleanly inside pillars
  asm.pillar([wBot, yBot + 0.015, zBot], [wTop, yTop - 0.015, zTop], 0.034, 0.042, color, slot, true);
}
