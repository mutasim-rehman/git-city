import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * NORTHSTAR — Project Canvas
 * Reusable Sculptural Geometry Batchers & Organic Architectural Primitives
 */

export type InstPart = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
];

export interface ColliderItem {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  y: number;
  yaw: number;
  kind: "building" | "trunk" | "rail";
  label: string;
}

export function seeded(seedInit: number) {
  let s = seedInit >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const _c = new T.Color();
const _m = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler();
const _p = new T.Vector3();
const _s = new T.Vector3();

export class GeoBatch {
  parts: T.BufferGeometry[] = [];

  push(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
    uvScale = 0.25,
    preserveUv = false,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();

    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    if (!g.attributes.uv) {
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array(pos.count * 2), 2));
    }

    if (!preserveUv) {
      const uv = g.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        const nx = Math.abs(norm.getX(i));
        const ny = Math.abs(norm.getY(i));
        const nz = Math.abs(norm.getZ(i));
        if (ny >= nx && ny >= nz) {
          uv.setXY(i, px * uvScale, pz * uvScale);
        } else if (nx >= nz) {
          uv.setXY(i, pz * uvScale, py * uvScale);
        } else {
          uv.setXY(i, px * uvScale, py * uvScale);
        }
      }
    }

    // Compute local bounds for subtle vertical AO shading before world transform
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const spanY = Math.max(0.25, maxY - minY);

    _e.set(rx, ry, rz, "YXZ");
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(1, 1, 1);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);

    _c.set(col);
    const existingCol = g.attributes.color;
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const ny = Math.max(-1, Math.min(1, g.attributes.normal.getY(i)));
      const vFrac = existingCol ? 1.0 : 0.88 + 0.12 * Math.min(1, (pos.getY(i) - (y + minY)) / spanY);
      const shade = (0.91 + 0.09 * ny) * vFrac;
      const er = existingCol ? existingCol.getX(i) : 1;
      const eg = existingCol ? existingCol.getY(i) : 1;
      const eb = existingCol ? existingCol.getZ(i) : 1;
      colors[i * 3] = _c.r * er * shade;
      colors[i * 3 + 1] = _c.g * eg * shade;
      colors[i * 3 + 2] = _c.b * eb * shade;
    }
    // Normalize attribute set strictly to { position, normal, uv, color } so mergeGeometries never fails
    for (const key of Object.keys(g.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv" && key !== "color") {
        g.deleteAttribute(key);
      }
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts.push(g);
    geo.dispose();
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
    uvScale = 0.28,
  ) {
    this.push(new T.BoxGeometry(w, h, d), x, y, z, col, rx, ry, rz, uvScale);
  }

  cyl(
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
    uvScale = 0.35,
  ) {
    this.push(new T.CylinderGeometry(rt, rb, h, seg), x, y, z, col, rx, ry, rz, uvScale);
  }

  /**
   * Sweeps an organic curved 3D tube through `pts` with continuous radius taper
   * and subtle cross-section bark irregularity (for natural tree trunks, root
   * buttresses, and crooked boughs — eliminates rigid straight cylinders!).
   */
  curvedLimb(
    pts: Array<[number, number, number]>,
    radii: number[],
    radialSegs: number,
    col: string,
    fluting = 0.12,
  ) {
    if (pts.length < 2) return;
    const rings: Array<{ center: T.Vector3; right: T.Vector3; forward: T.Vector3; r: number; v: number }> = [];
    let prevTangent = new T.Vector3(0, 1, 0);
    let right = new T.Vector3(1, 0, 0);
    let runLen = 0;

    for (let i = 0; i < pts.length; i++) {
      const curr = new T.Vector3(...pts[i]);
      if (i > 0) runLen += curr.distanceTo(new T.Vector3(...pts[i - 1]));

      const prev = new T.Vector3(...pts[Math.max(0, i - 1)]);
      const next = new T.Vector3(...pts[Math.min(pts.length - 1, i + 1)]);
      const tan = next.clone().sub(prev);
      if (tan.lengthSq() < 1e-6) tan.set(0, 1, 0);
      else tan.normalize();

      if (i === 0) {
        const upRef = Math.abs(tan.y) > 0.92 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0);
        right = new T.Vector3().crossVectors(upRef, tan).normalize();
      } else {
        const qRot = new T.Quaternion().setFromUnitVectors(prevTangent, tan);
        right.applyQuaternion(qRot).normalize();
      }
      const forward = new T.Vector3().crossVectors(tan, right).normalize();
      prevTangent = tan;
      rings.push({ center: curr, right: right.clone(), forward, r: radii[i], v: runLen * 0.42 });
    }

    const verts: number[] = [];
    const uvs: number[] = [];
    const cols: number[] = [];
    const idxs: number[] = [];

    for (let i = 0; i < rings.length; i++) {
      const ring = rings[i];
      // Darker earth-contact occlusion at root/base, lighter upper limbs
      const ao = i === 0 ? 0.76 : Math.min(1.04, 0.86 + (i / (rings.length - 1)) * 0.18);
      for (let s = 0; s <= radialSegs; s++) {
        const a = (s / radialSegs) * Math.PI * 2;
        const flute = i === 0 ? 1 + fluting * 1.6 * Math.cos(a * 4) : 1 + fluting * Math.sin(a * 3 + i * 0.7);
        const rad = ring.r * flute;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const vx = ring.center.x + (ring.right.x * ca + ring.forward.x * sa) * rad;
        const vy = ring.center.y + (ring.right.y * ca + ring.forward.y * sa) * rad;
        const vz = ring.center.z + (ring.right.z * ca + ring.forward.z * sa) * rad;
        verts.push(vx, vy, vz);
        uvs.push((s / radialSegs) * 1.5, ring.v);
        cols.push(ao, ao, ao);
      }
    }

    const stride = radialSegs + 1;
    for (let i = 0; i < rings.length - 1; i++) {
      for (let s = 0; s < radialSegs; s++) {
        const a = i * stride + s;
        const b = a + 1;
        const c = (i + 1) * stride + s;
        const d = c + 1;
        idxs.push(a, c, b, b, c, d);
      }
    }

    // Cap tip
    const lastRing = rings[rings.length - 1];
    const tipIdx = verts.length / 3;
    verts.push(lastRing.center.x, lastRing.center.y, lastRing.center.z);
    uvs.push(0.5, lastRing.v);
    cols.push(1, 1, 1);
    const lastBase = (rings.length - 1) * stride;
    for (let s = 0; s < radialSegs; s++) {
      idxs.push(lastBase + s, tipIdx, lastBase + s + 1);
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    g.setIndex(idxs);
    g.computeVertexNormals();
    this.push(g, 0, 0, 0, col, 0, 0, 0, 1, true);
  }

  /**
   * Sculptural asymmetric or bowed pitched roof with thick overhanging eaves,
   * subtle weathered ridge sag, and solid gable end triangles.
   */
  pitchedRoof(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    ry = 0,
    opts?: { swoop?: number; ridgeOffset?: number; ridgeSag?: number; singleSlope?: boolean },
  ) {
    const swoop = opts?.swoop ?? 0.22;
    const ridgeX = (opts?.ridgeOffset ?? 0) * w * 0.5;
    const sag = opts?.ridgeSag ?? 0.14;
    const singleSlope = opts?.singleSlope ?? false;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const verts: number[] = [];
    const segsX = 4;
    const segsZ = 4;
    const thick = 0.2;

    if (singleSlope) {
      // Lean-to veranda / porch shed roof sloping from -Z (high) to +Z (low front eaves)
      for (let iz = 0; iz < segsZ; iz++) {
        const tz0 = iz / segsZ;
        const tz1 = (iz + 1) / segsZ;
        const z0 = -hd + tz0 * d;
        const z1 = -hd + tz1 * d;
        const y0 = h * (1 - tz0) - swoop * 0.35 * Math.sin(tz0 * Math.PI);
        const y1 = h * (1 - tz1) - swoop * 0.35 * Math.sin(tz1 * Math.PI);
        verts.push(-hw, y0, z0, -hw, y1, z1, hw, y1, z1);
        verts.push(-hw, y0, z0, hw, y1, z1, hw, y0, z0);
        verts.push(-hw, y0 - thick, z0, hw, y1 - thick, z1, -hw, y1 - thick, z1);
        verts.push(-hw, y0 - thick, z0, hw, y0 - thick, z0, hw, y1 - thick, z1);
      }
    } else {
      for (const side of [-1, 1]) {
        const outerX = side * hw;
        for (let ix = 0; ix < segsX; ix++) {
          const tx0 = ix / segsX;
          const tx1 = (ix + 1) / segsX;
          const x0 = ridgeX + (outerX - ridgeX) * tx0;
          const x1 = ridgeX + (outerX - ridgeX) * tx1;

          for (let iz = 0; iz < segsZ; iz++) {
            const tz0 = iz / segsZ;
            const tz1 = (iz + 1) / segsZ;
            const z0 = -hd + tz0 * d;
            const z1 = -hd + tz1 * d;
            const sag0 = sag * Math.sin(tz0 * Math.PI);
            const sag1 = sag * Math.sin(tz1 * Math.PI);

            const evalY = (t: number, sVal: number) =>
              (h - sVal * (1 - t * 0.5)) * (1 - t) -
              swoop * h * t * (1 - t) * 1.15 +
              (t > 0.72 ? swoop * 0.32 * (t - 0.72) : 0);

            const y00 = evalY(tx0, sag0);
            const y10 = evalY(tx1, sag0);
            const y01 = evalY(tx0, sag1);
            const y11 = evalY(tx1, sag1);

            if (side === 1) {
              verts.push(x0, y00, z0, x1, y10, z0, x1, y11, z1);
              verts.push(x0, y00, z0, x1, y11, z1, x0, y01, z1);
              verts.push(x0, y00 - thick, z0, x1, y11 - thick, z1, x1, y10 - thick, z0);
              verts.push(x0, y00 - thick, z0, x0, y01 - thick, z1, x1, y11 - thick, z1);
            } else {
              verts.push(x0, y01, z1, x1, y11, z1, x1, y10, z0);
              verts.push(x0, y01, z1, x1, y10, z0, x0, y00, z0);
              verts.push(x0, y01 - thick, z1, x1, y10 - thick, z0, x1, y11 - thick, z1);
              verts.push(x0, y01 - thick, z1, x0, y00 - thick, z0, x1, y10 - thick, z0);
            }
          }
        }
      }
      // Solid inset gable triangles so gable walls seal cleanly under the roof eaves
      verts.push(-hw * 0.86, -0.05, hd - 0.25, hw * 0.86, -0.05, hd - 0.25, ridgeX, h, hd - 0.25);
      verts.push(hw * 0.86, -0.05, -hd + 0.25, -hw * 0.86, -0.05, -hd + 0.25, ridgeX, h, -hd + 0.25);
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    this.push(g, x, y, z, col, 0, ry, 0, 0.38);
  }

  /**
   * True 3D vaulted stone arch ring (voussoir blocks) for bridges, culverts & portals.
   * Spans along local X (`-span/2` .. `+span/2`), depth along local Z (`-depth/2` .. `+depth/2`).
   */
  stoneArch(
    x: number,
    y: number,
    z: number,
    span: number,
    rise: number,
    ringThick: number,
    depth: number,
    voussoirs: number,
    col: string,
    ry = 0,
  ) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    for (let i = 0; i < voussoirs; i++) {
      const a0 = Math.PI * (i / voussoirs);
      const a1 = Math.PI * ((i + 1) / voussoirs);
      const am = (a0 + a1) * 0.5;
      const rx = span * 0.5 + ringThick * 0.45;
      const ryArch = rise + ringThick * 0.45;
      const lx = -Math.cos(am) * rx;
      const ly = Math.sin(am) * ryArch;
      const chord = Math.hypot(
        (Math.cos(a1) - Math.cos(a0)) * rx,
        (Math.sin(a1) - Math.sin(a0)) * ryArch,
      ) * 1.06;
      const tangentAng = Math.atan2(
        Math.cos(am) * ryArch,
        Math.sin(am) * rx,
      );
      const wx = x + lx * c;
      const wz = z - lx * s;
      const isKeystone = i === Math.floor(voussoirs / 2);
      this.box(
        wx,
        y + ly,
        wz,
        chord,
        ringThick * (isKeystone ? 1.18 : 1.0),
        depth + (isKeystone ? 0.16 : 0),
        col,
        0,
        ry,
        tangentAng,
        0.42,
      );
    }
  }

  /**
   * Terrain-conforming draped dry-stone wall or curb following a 2D polyline
   * across rolling hills without ever floating or burying!
   */
  drapedWall(
    points: Array<[number, number]>,
    groundFn: (x: number, z: number) => number,
    height: number,
    thickness: number,
    col: string,
    burial = 0.45,
  ) {
    if (points.length < 2) return;
    const verts: number[] = [];
    const ht = thickness * 0.5;

    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(segLen / 1.8));
      const nx = -(z1 - z0) / (segLen || 1);
      const nz = (x1 - x0) / (segLen || 1);

      for (let k = 0; k < steps; k++) {
        const tA = k / steps;
        const tB = (k + 1) / steps;
        const ax = x0 + (x1 - x0) * tA;
        const az = z0 + (z1 - z0) * tA;
        const bx = x0 + (x1 - x0) * tB;
        const bz = z0 + (z1 - z0) * tB;
        const ay0 = groundFn(ax, az) - burial;
        const ay1 = groundFn(ax, az) + height;
        const by0 = groundFn(bx, bz) - burial;
        const by1 = groundFn(bx, bz) + height;

        const aLx = ax + nx * ht, aLz = az + nz * ht;
        const aRx = ax - nx * ht, aRz = az - nz * ht;
        const bLx = bx + nx * ht, bLz = bz + nz * ht;
        const bRx = bx - nx * ht, bRz = bz - nz * ht;

        // Left face
        verts.push(aLx, ay0, aLz, bLx, by0, bLz, bLx, by1, bLz);
        verts.push(aLx, ay0, aLz, bLx, by1, bLz, aLx, ay1, aLz);
        // Right face
        verts.push(bRx, by0, bRz, aRx, ay0, aRz, aRx, ay1, aRz);
        verts.push(bRx, by0, bRz, aRx, ay1, aRz, bRx, by1, bRz);
        // Top cap
        verts.push(aLx, ay1, aLz, bLx, by1, bLz, bRx, by1, bRz);
        verts.push(aLx, ay1, aLz, bRx, by1, bRz, aRx, ay1, aRz);
        // End caps
        if (i === 0 && k === 0) {
          verts.push(aRx, ay0, aRz, aLx, ay0, aLz, aLx, ay1, aLz);
          verts.push(aRx, ay0, aRz, aLx, ay1, aLz, aRx, ay1, aRz);
        }
        if (i === points.length - 2 && k === steps - 1) {
          verts.push(bLx, by0, bLz, bRx, by0, bRz, bRx, by1, bRz);
          verts.push(bLx, by0, bLz, bRx, by1, bRz, bLx, by1, bLz);
        }
      }
    }

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    this.push(g, 0, 0, 0, col, 0, 0, 0, 0.42);
  }

  /** Sculpted strata-cleaved geological boulder (asymmetric planes, flat weathered top) */
  rock(
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    col: string,
    seedVal: number,
  ) {
    const g = new T.IcosahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let px = pos.getX(i);
      let py = pos.getY(i);
      let pz = pos.getZ(i);
      const strata = 0.84 + 0.20 * Math.sin(px * 3.7 + seedVal) * Math.cos(pz * 3.3 - seedVal * 0.7);
      // Geological cleavage planes (flatter top terrace & broad base)
      if (py > 0.28) py = 0.28 + (py - 0.28) * 0.48;
      if (py < -0.45) py = -0.45 + (py + 0.45) * 0.4;
      px += py * 0.22 * Math.sin(seedVal);
      pos.setXYZ(i, px * sx * strata, py * sy * strata, pz * sz * strata);
    }
    g.computeVertexNormals();
    this.push(g, x, y, z, col, 0, seedVal * 1.9, 0, 0.24);
  }

  finish(): T.BufferGeometry {
    if (!this.parts.length) {
      const empty = new T.BoxGeometry(0.01, 0.01, 0.01);
      empty.setAttribute(
        "color",
        new T.BufferAttribute(new Float32Array(empty.attributes.position.count * 3).fill(1), 3),
      );
      return empty;
    }
    const merged = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    merged.computeBoundingSphere();
    return merged;
  }
}

/** Quad batcher for 2x2 painted `windowAtlas` panels */
export class WindowBatch {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  /** panelIdx: 0 = casement, 1 = Pakistani jharokha arch, 2 = shopfront display, 3 = cottage mullion */
  addPane(x: number, y: number, z: number, w: number, h: number, ry: number, panelIdx: number) {
    const col = panelIdx % 2;
    const row = Math.floor(panelIdx / 2) % 2;
    const u0 = col * 0.5 + 0.01;
    const u1 = (col + 1) * 0.5 - 0.01;
    const v1 = 1 - row * 0.5 - 0.01;
    const v0 = 1 - (row + 1) * 0.5 + 0.01;

    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const base = this.pos.length / 3;
    const corners: Array<[number, number, number, number]> = [
      [-hw, -hh, u0, v0],
      [hw, -hh, u1, v0],
      [hw, hh, u1, v1],
      [-hw, hh, u0, v1],
    ];
    for (const [lx, ly, u, v] of corners) {
      this.pos.push(x + lx * c, y + ly, z - lx * s);
      this.uv.push(u, v);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  finish(): T.BufferGeometry {
    if (!this.pos.length) return new T.PlaneGeometry(0.01, 0.01);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

/** Quad batcher for 4x4 painted `shopSigns` heritage Urdu/English atlas */
export class SignBatch {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];

  addSign(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry: number,
    atlasIdx: number,
    doubleSided = true,
  ) {
    const col = atlasIdx % 4;
    const row = Math.floor(atlasIdx / 4) % 4;
    const u0 = col * 0.25 + 0.006;
    const u1 = (col + 1) * 0.25 - 0.006;
    const v1 = 1 - row * 0.25 - 0.006;
    const v0 = 1 - (row + 1) * 0.25 + 0.006;

    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const hw = w * 0.5;
    const hh = h * 0.5;
    const faces = doubleSided ? [1, -1] : [1];

    for (const face of faces) {
      const base = this.pos.length / 3;
      const off = face * 0.045;
      const corners: Array<[number, number, number, number]> =
        face === 1
          ? [
              [-hw, -hh, u0, v0],
              [hw, -hh, u1, v0],
              [hw, hh, u1, v1],
              [-hw, hh, u0, v1],
            ]
          : [
              [hw, -hh, u0, v0],
              [-hw, -hh, u1, v0],
              [-hw, hh, u1, v1],
              [hw, hh, u0, v1],
            ];
      for (const [lx, ly, u, v] of corners) {
        this.pos.push(x + lx * c + off * s, y + ly, z - lx * s + off * c);
        this.uv.push(u, v);
      }
      this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }

  finish(): T.BufferGeometry {
    if (!this.pos.length) return new T.PlaneGeometry(0.01, 0.01);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
