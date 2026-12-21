import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PositionedBuilding } from "@/lib/types";
import {
  CANVAS_LOOP,
  CANVAS_WATER_Y,
  canvasGround,
  nearestCanvasRoad,
} from "./canvasTerrain";

/**
 * NORTHSTAR — Project Canvas
 * Sculptural 3D Illustrated World Builder
 *
 * Replaces realistic boxes & cones with expressive hand-crafted 3D illustrated
 * architecture, bowed overhanging shingle roofs, cantilevered balconies,
 * scalloped striped awnings, glowing lantern clusters, gnarled rooted broadleaf
 * trees, 36m cathedral forest pines, moss curtains, mossy stone ruins,
 * cozy red-white lighthouse & fisherman's cabin on a braced timber pier,
 * crackling campfire cove, fishing boats, and terraced pastel harbor houses.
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
    id: "commercial",
    label: "1. Illustrated Bazaar Street",
    subtitle: "Chinar Commercial Lane · Afternoon",
    x: 42,
    z: 144,
    yaw: Math.PI * 0.48,
    hour: 15.1,
    rain: 0,
  },
  {
    id: "village",
    label: "2. Illustrated Village",
    subtitle: "Margalla Hillside Cottages · Morning",
    x: -182,
    z: 84,
    yaw: 0.25,
    hour: 9.0,
    rain: 0,
  },
  {
    id: "forest",
    label: "3. Ancient Forest Road",
    subtitle: "Cathedral Pines & Mossy Ruins · Sunset",
    x: -158,
    z: -162,
    yaw: -0.58,
    hour: 17.5,
    rain: 0,
  },
  {
    id: "lighthouse",
    label: "4. Lighthouse & Harbor Cove",
    subtitle: "Saffron Bay Cabin, Pier & Campfire · Twilight",
    x: 158,
    z: -86,
    yaw: -1.62,
    hour: 20.6,
    rain: 0,
  },
  {
    id: "rain_bazaar",
    label: "5. Rainy Night Bazaar",
    subtitle: "Glowing Lantern Street & Puddles · Rainy Night",
    x: 24,
    z: 142,
    yaw: Math.PI * 0.5,
    hour: 21.4,
    rain: 3,
  },
];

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

export interface IllustratedWorldData {
  /** Merged geometry per hand-painted material batch (minimal draw calls!) */
  plasterGeo: T.BufferGeometry;
  timberGeo: T.BufferGeometry;
  shingleGeo: T.BufferGeometry;
  stoneGeo: T.BufferGeometry;
  cobbleGeo: T.BufferGeometry;
  barkGeo: T.BufferGeometry;
  accentGeo: T.BufferGeometry;
  glowGeo: T.BufferGeometry;
  signGeo: T.BufferGeometry;
  terrainGeo: T.BufferGeometry;
  waterGeo: T.BufferGeometry;
  sunbeamGeo: T.BufferGeometry;
  lighthouseBeamGeo: T.BufferGeometry;
  mossCurtainGeo: T.BufferGeometry;
  /** GPU-instanced botanical batches */
  leafClusters: InstPart[];
  pineClusters: InstPart[];
  grassTufts: InstPart[];
  fernTufts: InstPart[];
  flowers: InstPart[];
  lanternOrbs: InstPart[];
  /** Animated props / lights */
  campfirePos: [number, number, number];
  lighthouseTop: [number, number, number];
  warmLightPos: Array<[number, number, number, string, number]>;
  /** Exact collision footprints */
  colliders: ColliderItem[];
  /** Remapped developer buildings inside the illustrated commercial & village zones */
  developerBuildings: PositionedBuilding[];
}

function seeded(seedInit: number) {
  let s = seedInit >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const _c = new T.Color();
const _m = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler();
const _p = new T.Vector3();
const _s = new T.Vector3();

class GeoBatch {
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
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!g.attributes.normal) g.computeVertexNormals();

    // Triplanar-like world/box UV scaling so hand-painted bricks, planks & shingles never stretch!
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    if (!g.attributes.uv) {
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array(pos.count * 2), 2));
    }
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

    _e.set(rx, ry, rz, "YXZ");
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(1, 1, 1);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);

    _c.set(col);
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // Subtle vertical painted AO gradient inside each piece
      const shade = 0.92 + 0.08 * Math.max(-1, Math.min(1, norm.getY(i)));
      colors[i * 3] = _c.r * shade;
      colors[i * 3 + 1] = _c.g * shade;
      colors[i * 3 + 2] = _c.b * shade;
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
    openEnded = false,
  ) {
    const g = new T.CylinderGeometry(rt, rb, h, seg, 1, openEnded);
    if (openEnded) {
      // Preserve vertical UV 0..1 cleanly for soft volumetric beam end-fade!
      const pos = g.attributes.position;
      const gNon = g.index ? g.toNonIndexed() : g;
      if (!gNon.attributes.normal) gNon.computeVertexNormals();
      _e.set(rx, ry, rz, "YXZ");
      _q.setFromEuler(_e);
      _p.set(x, y, z);
      _s.set(1, 1, 1);
      _m.compose(_p, _q, _s);
      gNon.applyMatrix4(_m);
      _c.set(col);
      const colors = new Float32Array(gNon.attributes.position.count * 3);
      for (let i = 0; i < gNon.attributes.position.count; i++) {
        colors[i * 3] = _c.r;
        colors[i * 3 + 1] = _c.g;
        colors[i * 3 + 2] = _c.b;
      }
      gNon.setAttribute("color", new T.BufferAttribute(colors, 3));
      this.parts.push(gNon);
      if (gNon !== g) g.dispose();
      void pos;
      return;
    }
    this.push(g, x, y, z, col, rx, ry, rz, uvScale);
  }

  /**
   * Sculptural bowed/swooped overhanging pitched roof (Image 2 & Image 6!).
   * Two curved slopes flaring gently at the eaves + solid gable end triangles.
   */
  swoopRoof(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
    ry = 0,
    swoop = 0.24,
  ) {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const verts: number[] = [];
    const segs = 4;
    // Left and right bowed slopes (running along Z, sloping along X)
    for (const side of [-1, 1]) {
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const x0 = side * hw * t0;
        const x1 = side * hw * t1;
        // Graceful upturned eave curve
        const y0 = h * (1 - t0) + swoop * h * t0 * (1 - t0) * -1.4 + (t0 > 0.7 ? swoop * 0.35 * (t0 - 0.7) : 0);
        const y1 = h * (1 - t1) + swoop * h * t1 * (1 - t1) * -1.4 + (t1 > 0.7 ? swoop * 0.35 * (t1 - 0.7) : 0);
        const thick = 0.22;
        if (side === 1) {
          verts.push(x0, y0, -hd, x1, y1, -hd, x1, y1, hd);
          verts.push(x0, y0, -hd, x1, y1, hd, x0, y0, hd);
          // Underside eaves thickness
          verts.push(x0, y0 - thick, hd, x1, y1 - thick, hd, x1, y1 - thick, -hd);
          verts.push(x0, y0 - thick, hd, x1, y1 - thick, -hd, x0, y0 - thick, -hd);
        } else {
          verts.push(x0, y0, hd, x1, y1, hd, x1, y1, -hd);
          verts.push(x0, y0, hd, x1, y1, -hd, x0, y0, -hd);
          verts.push(x0, y0 - thick, -hd, x1, y1 - thick, -hd, x1, y1 - thick, hd);
          verts.push(x0, y0 - thick, -hd, x1, y1 - thick, hd, x0, y0 - thick, hd);
        }
      }
    }
    // Solid front & back gable triangles
    verts.push(-hw * 0.88, 0, hd - 0.15, hw * 0.88, 0, hd - 0.15, 0, h, hd - 0.15);
    verts.push(hw * 0.88, 0, -hd + 0.15, -hw * 0.88, 0, -hd + 0.15, 0, h, -hd + 0.15);

    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    this.push(g, x, y, z, col, 0, ry, 0, 0.36);
  }

  /** Sculpted faceted rock outcrop / coastal boulder (Image 1, 2, 4!) */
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
    const g = new T.DodecahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const bump = 0.82 + 0.24 * Math.sin(px * 4.7 + seedVal) * Math.cos(pz * 3.9 - seedVal);
      const flatTop = py > 0.35 ? 0.35 + (py - 0.35) * 0.45 : py;
      pos.setXYZ(i, px * sx * bump, flatTop * sy * bump, pz * sz * bump);
    }
    g.computeVertexNormals();
    this.push(g, x, y, z, col, 0, seedVal * 2.1, 0, 0.22);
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

/** Sign quad builder mapped to the 4x4 painted `shopSigns` atlas */
class SignBatch {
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
  ) {
    const col = atlasIdx % 4;
    const row = Math.floor(atlasIdx / 4) % 4;
    const u0 = col * 0.25 + 0.005;
    const u1 = (col + 1) * 0.25 - 0.005;
    const v1 = 1 - row * 0.25 - 0.005;
    const v0 = 1 - (row + 1) * 0.25 + 0.005;

    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const hw = w * 0.5;
    const hh = h * 0.5;

    // Front + Back faces so hanging vertical banners read from both directions down the street!
    for (const face of [1, -1]) {
      const base = this.pos.length / 3;
      const off = face * 0.06;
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
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

export function buildIllustratedWorld(
  sourceDevelopers: PositionedBuilding[] = [],
): IllustratedWorldData {
  const rand = seeded(20261221);
  const plaster = new GeoBatch();
  const timber = new GeoBatch();
  const shingles = new GeoBatch();
  const stone = new GeoBatch();
  const cobble = new GeoBatch();
  const bark = new GeoBatch();
  const accent = new GeoBatch();
  const glow = new GeoBatch();
  const signs = new SignBatch();
  const sunbeams = new GeoBatch();
  const lighthouseBeams = new GeoBatch();
  const mossCurtains = new GeoBatch();

  const leafClusters: InstPart[] = [];
  const pineClusters: InstPart[] = [];
  const grassTufts: InstPart[] = [];
  const fernTufts: InstPart[] = [];
  const flowers: InstPart[] = [];
  const lanternOrbs: InstPart[] = [];
  const warmLightPos: Array<[number, number, number, string, number]> = [];
  const colliders: ColliderItem[] = [];
  const developerBuildings: PositionedBuilding[] = [];

  // Helper to transform local building coordinates into world space
  const localHelper = (ax: number, ay: number, az: number, yaw: number) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return (lx: number, ly: number, lz: number): [number, number, number] => [
      ax + lx * c + lz * s,
      ay + ly,
      az - lx * s + lz * c,
    ];
  };

  // =========================================================================
  // HELPER 1: EXPRESSIVE ILLUSTRATED BUILDING (Commercial Shop / Village Cottage / Harbor House)
  // Inspired directly by Target Images 2, 5, and 6!
  // =========================================================================
  function addIllustratedBuilding(cfg: {
    x: number;
    z: number;
    yaw: number;
    w: number;
    d: number;
    floors: number;
    wallCol: string;
    upperCol?: string;
    roofCol: string;
    trimCol: string;
    awningCol?: string;
    signIdx?: number;
    verticalBanner?: boolean;
    flowerBoxes?: boolean;
    stoneBase?: boolean;
    label?: string;
    devIdx?: number;
  }) {
    const {
      x,
      z,
      yaw,
      w,
      d,
      floors,
      wallCol,
      upperCol = wallCol,
      roofCol,
      trimCol,
      awningCol,
      signIdx,
      verticalBanner,
      flowerBoxes = true,
      stoneBase = true,
      label = "Illustrated Building",
      devIdx,
    } = cfg;

    const baseY = canvasGround(x, z);
    const pt = localHelper(x, baseY, z, yaw);
    const floorH = 3.5;
    const totalH = floors * floorH;

    // 1. Stepped stone foundation plinth & carved front stairs (buried 2m into slope)
    if (stoneBase) {
      const [fx, fy, fz] = pt(0, -0.75, 0);
      stone.box(fx, fy, fz, w + 0.7, 2.3, d + 0.7, "#9c9488", 0, yaw, 0, 0.34);
      // Carved stone entry steps at front (+Z local)
      for (let st = 0; st < 3; st++) {
        const [sx, sy, sz] = pt(0, 0.15 + st * 0.18, d * 0.5 + 0.9 - st * 0.32);
        stone.box(sx, sy, sz, Math.min(3.4, w * 0.42), 0.24, 0.48, "#b8ae9c", 0, yaw, 0, 0.45);
      }
    }

    // 2. Ground story walls + corner dark-timber posts + wooden doorway + warm glowing shop windows
    const [gx, gy, gz] = pt(0, floorH * 0.5 + 0.35, 0);
    plaster.box(gx, gy, gz, w, floorH, d, wallCol, 0, yaw, 0, 0.25);

    // Timber corner posts & lintel beam
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const [px, py, pz] = pt(sx * (w * 0.5 - 0.1), floorH * 0.5 + 0.35, sz * (d * 0.5 - 0.1));
        timber.box(px, py, pz, 0.36, floorH + 0.2, 0.36, "#4f372b", 0, yaw);
      }
    }
    const [bmx, bmy, bmz] = pt(0, floorH + 0.32, d * 0.5 + 0.08);
    timber.box(bmx, bmy, bmz, w + 0.45, 0.34, 0.34, "#4a3328", 0, yaw);

    // Front wooden doorway + glowing ground shop windows
    const [dx, dy, dz] = pt(-w * 0.22, 1.55, d * 0.5 + 0.05);
    timber.box(dx, dy, dz, 1.55, 2.45, 0.22, trimCol, 0, yaw);
    const [dpx, dpy, dpz] = pt(-w * 0.22, 1.95, d * 0.5 + 0.14);
    glow.box(dpx, dpy, dpz, 0.85, 0.9, 0.12, "#ffd990", 0, yaw);

    const [wx, wy, wz] = pt(w * 0.2, 1.9, d * 0.5 + 0.05);
    timber.box(wx, wy, wz, Math.min(3.4, w * 0.42), 1.95, 0.24, "#4a3328", 0, yaw);
    const [wgx, wgy, wgz] = pt(w * 0.2, 1.9, d * 0.5 + 0.12);
    glow.box(wgx, wgy, wgz, Math.min(3.0, w * 0.37), 1.6, 0.14, "#ffda8e", 0, yaw);

    // 3. Cantilevered upper stories with timber balconies, recessed shuttered windows & flower boxes!
    for (let f = 1; f < floors; f++) {
      const overhang = f === 1 ? 0.55 : 0.35;
      const uw = w + overhang;
      const ud = d + overhang;
      const fyCenter = 0.35 + f * floorH + floorH * 0.5;
      const [ux, uy, uz] = pt(0, fyCenter, 0);
      plaster.box(ux, uy, uz, uw, floorH, ud, f % 2 === 1 ? upperCol : wallCol, 0, yaw, 0, 0.25);

      // Timber support brackets beneath cantilevered upper story
      for (const bx of [-w * 0.38, 0, w * 0.38]) {
        const [kx, ky, kz] = pt(bx, 0.35 + f * floorH - 0.22, d * 0.5 + 0.18);
        timber.box(kx, ky, kz, 0.26, 0.52, 0.65, "#4a3328", 0.35, yaw);
      }

      // Expressive shuttered recessed windows across front & sides
      const winCount = Math.max(2, Math.floor(uw / 3.2));
      for (let wi = 0; wi < winCount; wi++) {
        const wxLocal = ((wi + 0.5) / winCount - 0.5) * (uw - 1.6);
        const [fpx, fpy, fpz] = pt(wxLocal, fyCenter + 0.15, ud * 0.5 + 0.06);
        timber.box(fpx, fpy, fpz, 1.55, 1.85, 0.24, "#f2e6cf", 0, yaw);
        const [glx, gly, glz] = pt(wxLocal, fyCenter + 0.15, ud * 0.5 + 0.13);
        glow.box(glx, gly, glz, 1.22, 1.48, 0.12, "#ffdf96", 0, yaw);
        // Painted side wooden shutters flanking every upper window (Image 5!)
        for (const shSide of [-1, 1]) {
          const [shx, shy, shz] = pt(wxLocal + shSide * 0.96, fyCenter + 0.15, ud * 0.5 + 0.14);
          timber.box(shx, shy, shz, 0.42, 1.75, 0.12, trimCol, 0, yaw);
        }
        // Cascading lush flower box tucked beneath upper windows (Image 6!)
        if (flowerBoxes && f === 1) {
          const [fbx, fby, fbz] = pt(wxLocal, fyCenter - 0.9, ud * 0.5 + 0.32);
          timber.box(fbx, fby, fbz, 1.65, 0.34, 0.44, "#6e4733", 0, yaw);
          leafClusters.push([fbx, fby + 0.32, fbz + Math.cos(yaw) * 0.08, 1.25, 0.72, 0.85, "#599e58"]);
          flowers.push([
            fbx,
            fby + 0.52,
            fbz,
            0.95,
            0.46,
            0.65,
            wi % 2 === 0 ? "#e85d75" : "#f5b841",
          ]);
        }
      }

      // Projecting timber balcony on story 2 for multi-story bazaar buildings (Image 6!)
      if (f === 1 && floors >= 2) {
        const balY = 0.35 + f * floorH + 0.1;
        const [blx, bly, blz] = pt(0, balY, ud * 0.5 + 0.65);
        timber.box(blx, bly, blz, uw * 0.78, 0.24, 1.35, "#6b4735", 0, yaw);
        const [rlx, rly, rlz] = pt(0, balY + 0.92, ud * 0.5 + 1.24);
        timber.box(rlx, rly, rlz, uw * 0.78, 0.16, 0.16, "#4a3226", 0, yaw);
        for (let bi = -3; bi <= 3; bi++) {
          const [px, py, pz] = pt((bi / 3) * (uw * 0.36), balY + 0.48, ud * 0.5 + 1.24);
          timber.box(px, py, pz, 0.14, 0.88, 0.14, "#5c3d2e", 0, yaw);
        }
      }
    }

    // 4. Bowed overhanging pitched shingle roof + thick dark bargeboards + stone chimney!
    const roofY = 0.35 + totalH;
    const roofW = w + (floors > 1 ? 2.5 : 2.1);
    const roofD = d + (floors > 1 ? 2.4 : 2.0);
    const roofH = Math.max(2.6, Math.min(4.8, w * 0.34));
    const [rx, ry, rz] = pt(0, roofY, 0);
    shingles.swoopRoof(rx, ry, rz, roofW, roofH, roofD, roofCol, yaw, 0.26);
    // Bold wooden ridge beam cap along the roof crest
    const [rgx, rgy, rgz] = pt(0, roofY + roofH + 0.08, 0);
    timber.box(rgx, rgy, rgz, 0.42, 0.38, roofD + 0.5, "#3a2822", 0, yaw);
    // Tapered stone chimney poking through roof slope
    const [chx, chy, chz] = pt(w * 0.28, roofY + roofH * 0.65, -d * 0.2);
    stone.box(chx, chy, chz, 1.15, 2.8, 1.15, "#a89886", 0, yaw);
    stone.box(chx, chy + 1.48, chz, 1.42, 0.24, 1.42, "#594842", 0, yaw);

    // 5. Scalloped striped canvas awning + glowing lantern clusters + painted shop sign (Image 6!)
    if (awningCol) {
      const awY = 3.35;
      const awW = w * 0.88;
      const stripes = 6;
      const sw = awW / stripes;
      for (let si = 0; si < stripes; si++) {
        const sxLocal = -awW * 0.5 + (si + 0.5) * sw;
        const [ax, ay, az] = pt(sxLocal, awY, d * 0.5 + 1.15);
        const col = si % 2 === 0 ? awningCol : "#f6ead2";
        accent.box(ax, ay, az, sw - 0.02, 0.14, 2.35, col, 0.32, yaw);
        // Front scalloped valance drop
        const [vx, vy, vz] = pt(sxLocal, awY - 0.42, d * 0.5 + 2.22);
        accent.box(vx, vy, vz, sw - 0.04, 0.38, 0.1, col, 0, yaw);
      }
      // Colorful glowing paper lantern cluster tucked beneath awning eaves (Image 6!)
      const lCols = ["#ffbe55", "#ff7754", "#66d1c6", "#ffe394"];
      for (let li = -2; li <= 2; li++) {
        const [lx, ly, lz] = pt(li * (awW * 0.18), awY - 0.68 - Math.abs(li % 2) * 0.14, d * 0.5 + 1.85);
        lanternOrbs.push([lx, ly, lz, 0.42, 0.48, 0.42, lCols[(Math.abs(li) + Math.floor(x)) % 4]]);
      }
    }

    // 6. Hand-painted Pakistani wooden signboard & tall vertical street banner
    if (signIdx !== undefined) {
      const [sgx, sgy, sgz] = pt(0, 3.85, d * 0.5 + 0.52);
      signs.addSign(sgx, sgy, sgz, Math.min(3.8, w * 0.44), 1.45, yaw, signIdx);
      if (verticalBanner && floors >= 2) {
        const [bx, by, bz] = pt(w * 0.5 + 0.95, 4.8 + totalH * 0.25, d * 0.5 + 0.2);
        timber.box(bx - Math.cos(yaw) * 0.65, by + 2.3, bz + Math.sin(yaw) * 0.65, 1.6, 0.14, 0.14, "#3b2a22", 0, yaw);
        signs.addSign(bx, by, bz, 1.35, 4.4, yaw + Math.PI * 0.5, (signIdx + 5) % 16);
      }
    }

    colliders.push({
      x,
      z,
      hw: w * 0.52,
      hd: d * 0.52,
      h: totalH + roofH,
      y: baseY,
      yaw,
      kind: "building",
      label,
    });

    // Bind real GitHub developer building metadata if available so player inspection works!
    if (devIdx !== undefined && sourceDevelopers.length > 0) {
      const src = sourceDevelopers[devIdx % sourceDevelopers.length];
      developerBuildings.push({
        ...src,
        id: `canvas-${devIdx}-${src.id}`,
        x,
        z,
        width: w,
        depth: d,
        height: totalH + roofH,
        floors,
      });
    }
  }

  // =========================================================================
  // HELPER 2: ENORMOUS GNARLED ROOTED BROADLEAF TREE (Image 2 & Image 4!)
  // =========================================================================
  function addAncientBroadleaf(
    x: number,
    z: number,
    scale: number,
    canopyPalette: string[],
    registerCollider = true,
  ) {
    const y = canvasGround(x, z);
    const trunkH = 5.4 * scale;
    const baseR = 0.72 * scale;
    const topR = 0.34 * scale;
    // Slight expressive organic lean
    const leanX = (rand() - 0.5) * 0.18;
    const leanZ = (rand() - 0.5) * 0.18;
    bark.cyl(x, y + trunkH * 0.44, z, topR, baseR, trunkH, 8, "#5c3f31", leanX, rand() * 6, leanZ, 0.45);

    // 5-6 thick sprawling buttress roots gripping the earth (exact Image 2 & 4 motif!)
    const rootCount = 5 + Math.floor(rand() * 2);
    for (let r = 0; r < rootCount; r++) {
      const a = (r / rootCount) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const reach = (1.15 + rand() * 0.65) * scale;
      const rx = x + Math.cos(a) * reach * 0.55;
      const rz = z + Math.sin(a) * reach * 0.55;
      const ry = canvasGround(rx, rz);
      bark.cyl(
        rx,
        Math.min(y + 0.55 * scale, ry + 0.35 * scale),
        rz,
        0.12 * scale,
        0.38 * scale,
        reach * 1.15,
        6,
        "#52382c",
        0,
        -a,
        1.12,
        0.45,
      );
    }

    // 4 gnarled forked limbs + lush billowing multi-layered leaf cluster clouds!
    const limbs = 4;
    for (let i = 0; i < limbs; i++) {
      const a = (i / limbs) * Math.PI * 2 + rand() * 0.5;
      const lLen = (2.6 + rand() * 1.4) * scale;
      const bx = x + Math.cos(a) * lLen * 0.45;
      const bz = z + Math.sin(a) * lLen * 0.45;
      const by = y + trunkH * 0.78 + rand() * 0.6 * scale;
      bark.cyl(bx, by, bz, 0.12 * scale, 0.26 * scale, lLen, 6, "#5c3f31", 0, -a, -0.78, 0.45);

      const cx = x + Math.cos(a) * lLen * 0.85;
      const cz = z + Math.sin(a) * lLen * 0.85;
      const cy = by + lLen * 0.48;
      const col = canopyPalette[i % canopyPalette.length];
      const puffR = (3.4 + rand() * 1.3) * scale;
      leafClusters.push([cx, cy, cz, puffR, puffR * 0.78, puffR, col, 0, 0, rand() * 6]);
    }
    // Bright sunlit crown topper puff
    leafClusters.push([
      x,
      y + trunkH + 1.45 * scale,
      z,
      4.2 * scale,
      3.1 * scale,
      4.2 * scale,
      canopyPalette[0],
      0,
      0,
      rand() * 6,
    ]);

    if (registerCollider) {
      colliders.push({
        x,
        z,
        hw: baseR * 0.9,
        hd: baseR * 0.9,
        h: trunkH,
        y,
        yaw: 0,
        kind: "trunk",
        label: "Ancient Broadleaf",
      });
    }
  }

  // =========================================================================
  // HELPER 3: CATHEDRAL 24m-40m FOREST PINE (Image 3 & Image 4!)
  // Tall dramatic trunks letting volumetric light & teal mist stream underneath!
  // =========================================================================
  function addCathedralPine(
    x: number,
    z: number,
    height: number,
    boughCol: string,
    withMossCurtain = false,
  ) {
    const y = canvasGround(x, z);
    const rBase = Math.max(0.45, height * 0.032);
    const leanX = (rand() - 0.5) * 0.06;
    const leanZ = (rand() - 0.5) * 0.06;
    bark.cyl(x, y + height * 0.48, z, rBase * 0.22, rBase, height, 7, "#3a2e38", leanX, rand() * 6, leanZ, 0.35);

    // Flared mossy root spurs at base
    for (let r = 0; r < 4; r++) {
      const a = r * 1.57 + rand() * 0.5;
      bark.cyl(
        x + Math.cos(a) * rBase * 1.1,
        y + rBase * 0.4,
        z + Math.sin(a) * rBase * 1.1,
        rBase * 0.18,
        rBase * 0.48,
        rBase * 2.2,
        5,
        "#352932",
        0,
        -a,
        1.05,
      );
    }

    // Layered jagged evergreen canopy tiers on upper 60% of trunk (high Cathedral silhouette!)
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1);
      const ty = y + height * (0.42 + f * 0.54);
      const span = height * (0.28 - f * 0.16) * (0.9 + rand() * 0.25);
      pineClusters.push([
        x + (rand() - 0.5) * 1.2,
        ty,
        z + (rand() - 0.5) * 1.2,
        span,
        span * 0.65,
        span,
        boughCol,
        0,
        0,
        rand() * 6.28,
      ]);
    }

    // Hanging mossy forest curtains draping down from lower cathedral boughs (Image 4!)
    if (withMossCurtain) {
      for (let m = 0; m < 2; m++) {
        const a = rand() * Math.PI * 2;
        const dist = 2.6 + rand() * 2.5;
        const mx = x + Math.cos(a) * dist;
        const mz = z + Math.sin(a) * dist;
        const mLen = 4.5 + rand() * 4.2;
        mossCurtains.box(
          mx,
          y + height * 0.44 - mLen * 0.45,
          mz,
          1.35 + rand() * 0.8,
          mLen,
          0.14,
          "#4a8c58",
          0,
          rand() * Math.PI,
        );
      }
    }

    colliders.push({
      x,
      z,
      hw: rBase * 0.9,
      hd: rBase * 0.9,
      h: height,
      y,
      yaw: 0,
      kind: "trunk",
      label: "Cathedral Pine",
    });
  }

  // =========================================================================
  // 0. ORGANIC CURVED ILLUSTRATED ROAD RIBBON (Warm Cobblestone -> Woodland Lane)
  // =========================================================================
  {
    const verts: number[] = [];
    const uvs: number[] = [];
    const cols: number[] = [];
    const idxs: number[] = [];
    const n = CANVAS_LOOP.length;
    let runDist = 0;

    for (let i = 0; i <= n; i++) {
      const p = CANVAS_LOOP[i % n];
      const prev = CANVAS_LOOP[(i - 1 + n) % n];
      if (i > 0) runDist += Math.hypot(p.x - prev.x, p.z - prev.z);

      const nx = -p.tz;
      const nz = p.tx;
      const hw = p.width * 0.5;
      // Warm illustrated street tint per zone (Image 6 peach-ochre cobble, Image 2 sandy village path, cool twilight forest lane)
      const colHex =
        p.zone === "commercial"
          ? "#e6cca6"
          : p.zone === "village"
            ? "#dfc496"
            : p.zone === "lakeside"
              ? "#d9cbb0"
              : "#8c9c92";
      _c.set(colHex);

      // Left verge -> warm illustrated road deck (raised cleanly above terrain triangles!) -> right verge
      const baseV = verts.length / 3;
      const offsets = [-hw - 1.8, -hw, 0, hw, hw + 1.8];
      const lifts = [-0.26, 0.24, 0.30, 0.24, -0.26];
      for (let k = 0; k < offsets.length; k++) {
        const px = p.x + nx * offsets[k];
        const pz = p.z + nz * offsets[k];
        const py = p.y + lifts[k];
        verts.push(px, py, pz);
        uvs.push(offsets[k] * 0.28, runDist * 0.26);
        const edgeShade = k === 0 || k === 4 ? 0.80 : k === 2 ? 1.05 : 0.96;
        cols.push(_c.r * edgeShade, _c.g * edgeShade, _c.b * edgeShade);
      }

      if (i > 0) {
        const prevBase = baseV - 5;
        for (let k = 0; k < 4; k++) {
          // Upward-facing (+Y) CCW winding so warm illustrated cobblestones render crisply & catch shadows!
          idxs.push(prevBase + k, baseV + k + 1, baseV + k);
          idxs.push(prevBase + k, prevBase + k + 1, baseV + k + 1);
        }
      }
    }
    const roadGeo = new T.BufferGeometry();
    roadGeo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    roadGeo.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
    roadGeo.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    roadGeo.setIndex(idxs);
    roadGeo.computeVertexNormals();
    cobble.parts.push(roadGeo);
  }

  // =========================================================================
  // ZONE 1: LIVELY ILLUSTRATED COMMERCIAL STREET (Center x = -80..85, z ≈ 144)
  // Directly evokes Target Image 6 + Pakistani Bazaar Identity!
  // =========================================================================
  const bazaarWalls = ["#f2dfd0", "#e8c49a", "#d98f79", "#c2dcd6", "#f0d494", "#c79e92"];
  const bazaarRoofs = ["#3d4a5c", "#9c473b", "#2d606b", "#5c423d", "#b55b43"];
  const bazaarAwnings = ["#1c9aa0", "#e65a37", "#d98e2b", "#2e6d94", "#c9465c"];
  const bazaarTrim = ["#246b73", "#a83c32", "#475975", "#7a4435", "#2d6e58"];

  let devCounter = 0;
  // Walk along the commercial street segment of CANVAS_LOOP and line both sides with asymmetrical handcrafted shops!
  const commIndices = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33];
  for (let ci = 0; ci < commIndices.length; ci++) {
    const sp = CANVAS_LOOP[commIndices[ci]];
    const nx = -sp.tz;
    const nz = sp.tx;
    for (const side of [-1, 1]) {
      const w = 8.4 + ((ci * 7 + (side > 0 ? 3 : 0)) % 4) * 1.2;
      const d = 8.8 + (ci % 3) * 1.1;
      const floors = ci % 4 === 0 ? 3 : ci % 3 === 1 ? 2 : 2 + ((ci + (side > 0 ? 1 : 0)) % 2);
      const setback = sp.width * 0.5 + d * 0.5 + 2.4 + (ci % 2) * 0.7;
      const bx = sp.x + nx * side * setback;
      const bz = sp.z + nz * side * setback;
      // Face directly toward the curved cobblestone street!
      const faceYaw = Math.atan2(-nx * side, -nz * side);

      addIllustratedBuilding({
        x: bx,
        z: bz,
        yaw: faceYaw,
        w,
        d,
        floors,
        wallCol: bazaarWalls[(ci * 2 + (side > 0 ? 1 : 0)) % bazaarWalls.length],
        upperCol: bazaarWalls[(ci * 2 + 3) % bazaarWalls.length],
        roofCol: bazaarRoofs[(ci + (side > 0 ? 2 : 0)) % bazaarRoofs.length],
        trimCol: bazaarTrim[(ci + (side > 0 ? 1 : 0)) % bazaarTrim.length],
        awningCol: bazaarAwnings[(ci * 3 + (side > 0 ? 1 : 0)) % bazaarAwnings.length],
        signIdx: (ci * 2 + (side > 0 ? 1 : 0)) % 16,
        verticalBanner: ci % 2 === 0,
        flowerBoxes: true,
        label: `Chinar Bazaar Shop ${ci + 1}`,
        devIdx: devCounter++,
      });

      // Outdoor wooden café tables, stools & tea crates tucked beside the sidewalk (Image 6!)
      if (ci % 2 === 0) {
        const tx = sp.x + nx * side * (sp.width * 0.5 + 1.5);
        const tz = sp.z + nz * side * (sp.width * 0.5 + 1.5);
        const ty = canvasGround(tx, tz);
        timber.cyl(tx, ty + 0.78, tz, 0.75, 0.75, 0.12, 8, "#8f5e3e");
        timber.cyl(tx, ty + 0.38, tz, 0.12, 0.16, 0.76, 6, "#4d3326");
        for (const sOff of [-0.95, 0.95]) {
          timber.cyl(tx + sp.tx * sOff, ty + 0.28, tz + sp.tz * sOff, 0.28, 0.28, 0.52, 6, "#754b32");
        }
      }
    }

    // Overhead draped cables + glowing warm lantern garlands crossing the commercial street!
    if (ci % 2 === 1) {
      const hWire = 9.4 + (ci % 2) * 1.1;
      // Visible dark overhead catenary wire connecting shop roofs across the bazaar lane
      for (let k = -4; k < 4; k++) {
        const f0 = k / 4.5;
        const f1 = (k + 1) / 4.5;
        const s0 = 1.05 * (1 - f0 * f0);
        const s1 = 1.05 * (1 - f1 * f1);
        const mx = sp.x + nx * ((k + 0.5) * 2.1);
        const mz = sp.z + nz * ((k + 0.5) * 2.1);
        const my = sp.y + hWire - (s0 + s1) * 0.5;
        timber.box(mx, my, mz, 2.2, 0.07, 0.07, "#24222c", 0, Math.atan2(-nx, -nz) + Math.PI * 0.5, (s0 - s1) * 0.45);
      }
      for (let k = -4; k <= 4; k++) {
        const frac = k / 4.5;
        const sag = 1.05 * (1 - frac * frac);
        const lx = sp.x + nx * (k * 2.1);
        const lz = sp.z + nz * (k * 2.1);
        const ly = sp.y + hWire - sag;
        if (k % 2 === 0) {
          lanternOrbs.push([
            lx,
            ly - 0.34,
            lz,
            0.46,
            0.54,
            0.46,
            Math.abs(k) === 2 ? "#ff7c52" : "#ffcf6e",
          ]);
        }
      }
      if (ci === 3 || ci === 7 || ci === 11) {
        warmLightPos.push([sp.x, sp.y + 6.2, sp.z, "#ffba66", 34]);
      }
      // Soft open-ended golden sunlight shaft slicing diagonally across the commercial street (Image 6!)
      if (ci === 5 || ci === 9) {
        sunbeams.cyl(sp.x, sp.y + 12, sp.z, 2.2, 6.2, 26, 12, "#ffdf99", 0.32, 0.4, -0.35, 1, true);
      }
    }
  }

  // Lush broadleaf street shade trees framing both ends of the commercial street
  addAncientBroadleaf(82, 132, 1.05, ["#8bc44f", "#4c9658", "#2d6f5c"]);
  addAncientBroadleaf(-102, 134, 1.15, ["#96cc56", "#549e58", "#32755c"]);

  // =========================================================================
  // ZONE 2: ILLUSTRATED RESIDENTIAL VILLAGE (West Hillside x = -255..-140, z = -35..125)
  // Directly evokes Target Image 2 (timber cottages, crooked shingle roofs,
  // stone garden walls, enormous rooted broadleaf trees, wooden cart, wildflowers!)
  // =========================================================================
  const villageHomes: Array<{
    x: number;
    z: number;
    yaw: number;
    w: number;
    d: number;
    wall: string;
    roof: string;
    trim: string;
    awning?: string;
    signIdx?: number;
  }> = [
    { x: -162, z: 98, yaw: -2.2, w: 9.2, d: 8.2, wall: "#e8d2ae", roof: "#6e564a", trim: "#386b82", awning: "#d95b3c", signIdx: 0 },
    { x: -214, z: 86, yaw: 1.35, w: 10.4, d: 8.6, wall: "#dfbe8f", roof: "#785a4a", trim: "#2d6e62" },
    { x: -222, z: 46, yaw: 1.55, w: 9.6, d: 8.4, wall: "#f0e2c6", roof: "#9c4d3e", trim: "#3a5e78", awning: "#229699", signIdx: 5 },
    { x: -166, z: 42, yaw: -1.55, w: 9.0, d: 7.8, wall: "#e5a688", roof: "#664e44", trim: "#2d6e62" },
    { x: -226, z: 4, yaw: 1.75, w: 10.2, d: 8.8, wall: "#d4dfb8", roof: "#8c4a3c", trim: "#465d83" },
    { x: -172, z: -12, yaw: -1.6, w: 8.8, d: 7.8, wall: "#edd6a4", roof: "#594842", trim: "#a84438" },
    { x: -246, z: 64, yaw: 1.25, w: 9.2, d: 8.0, wall: "#f2e5cc", roof: "#7d5848", trim: "#2e6d8a" },
    { x: -242, z: 24, yaw: 1.5, w: 9.8, d: 8.4, wall: "#e2b886", roof: "#994c3d", trim: "#2d6e58" },
  ];

  villageHomes.forEach((vh, idx) => {
    addIllustratedBuilding({
      x: vh.x,
      z: vh.z,
      yaw: vh.yaw,
      w: vh.w,
      d: vh.d,
      floors: idx % 3 === 0 ? 2 : 1,
      wallCol: vh.wall,
      roofCol: vh.roof,
      trimCol: vh.trim,
      awningCol: vh.awning,
      signIdx: vh.signIdx,
      flowerBoxes: true,
      label: `Village Cottage ${idx + 1}`,
      devIdx: devCounter++,
    });
  });

  // Chunky dry-stone retaining walls & wooden gates lining the village meadows (Image 2!)
  const stoneWalls: Array<[number, number, number, number, number]> = [
    [-204, 72, 16, 1.35, 0.12],
    [-206, 26, 18, 1.4, -0.08],
    [-174, 64, 14, 1.3, 0.2],
    [-232, 48, 15, 1.5, 1.5],
    [-208, -16, 16, 1.35, 0.15],
  ];
  for (const [wx, wz, len, h, ry] of stoneWalls) {
    const wy = canvasGround(wx, wz);
    stone.box(wx, wy + h * 0.45, wz, len, h, 0.85, "#a69c8e", 0, ry, 0, 0.42);
    // Mossy capping stones & wooden fence posts
    stone.box(wx, wy + h * 0.94, wz, len + 0.3, 0.22, 1.02, "#7da362", 0, ry, 0, 0.45);
    for (const end of [-len * 0.48, len * 0.48]) {
      const px = wx + Math.cos(ry) * end;
      const pz = wz - Math.sin(ry) * end;
      timber.cyl(px, wy + h * 0.65, pz, 0.22, 0.24, h + 0.6, 6, "#664533");
    }
    colliders.push({ x: wx, z: wz, hw: len * 0.5, hd: 0.5, h, y: wy, yaw: ry, kind: "rail", label: "Stone Garden Wall" });
  }

  // Charming wooden village handcart & signpost parked on the sunlit green (exact Image 2 detail!)
  {
    const cx = -196;
    const cz = 58;
    const cy = canvasGround(cx, cz);
    timber.box(cx, cy + 0.85, cz, 2.2, 0.62, 1.35, "#c4743c", 0, 0.4);
    timber.box(cx + 1.4, cy + 0.72, cz - 0.5, 1.4, 0.14, 0.14, "#66402a", 0, 0.4);
    for (const s of [-0.72, 0.72]) {
      timber.cyl(cx - 0.2, cy + 0.42, cz + s, 0.42, 0.42, 0.16, 10, "#4a2f22", Math.PI * 0.5, 0.4);
    }
    // Warm village lantern post at intersection
    const lx = -182;
    const lz = 68;
    const ly = canvasGround(lx, lz);
    timber.cyl(lx, ly + 2.4, lz, 0.16, 0.22, 4.8, 6, "#54392c");
    lanternOrbs.push([lx + 0.55, ly + 4.3, lz, 0.52, 0.62, 0.52, "#ffd980"]);
    warmLightPos.push([lx + 0.55, ly + 4.2, lz, "#ffcf78", 26]);
  }

  // Enormous gnarled rooted broadleaf trees towering around the village green (Image 2!)
  const villageTreeSpots: Array<[number, number, number]> = [
    [-205, 104, 1.35],
    [-236, 82, 1.45],
    [-168, 76, 1.15],
    [-212, 34, 1.4],
    [-248, 40, 1.55],
    [-162, 14, 1.25],
    [-216, -24, 1.35],
    [-156, 108, 1.1],
    [-244, -6, 1.4],
    [-142, 62, 1.25],
  ];
  const villageCanopy = ["#89cc52", "#47995c", "#266e5c", "#6eb854"];
  for (const [tx, tz, sc] of villageTreeSpots) {
    addAncientBroadleaf(tx, tz, sc, villageCanopy);
  }

  // Lush meadow grass tufts & colorful wildflower patches carpeting the village (Image 2!)
  for (let i = 0; i < 420; i++) {
    const gx = -265 + rand() * 145;
    const gz = -35 + rand() * 165;
    if (nearestCanvasRoad(gx, gz).distance < 7.2) continue;
    const gy = canvasGround(gx, gz);
    grassTufts.push([gx, gy + 0.28, gz, 0.9 + rand() * 0.9, 0.55 + rand() * 0.65, 0.9 + rand() * 0.9, i % 2 ? "#7ec252" : "#539e5c", 0, 0, rand() * 6]);
    if (i % 3 === 0) {
      const fCols = ["#ffe055", "#f2798f", "#fff6d6", "#87c2ff", "#ff9e59"];
      flowers.push([gx + 0.3, gy + 0.38, gz - 0.2, 0.55 + rand() * 0.5, 0.38, 0.55 + rand() * 0.5, fCols[i % fCols.length]]);
    }
  }

  // =========================================================================
  // ZONE 3: DENSE ANCIENT ATMOSPHERIC FOREST & WOODED VALLEY (Image 3 & Image 4!)
  // =========================================================================
  const forestPinCols = ["#1c424a", "#255956", "#1d4c54", "#2e6b58", "#183947"];
  // Dense ecological forest flanking the north mountain road AND filling the central valley hills
  // so aerial, village, and harbor views are richly wooded instead of empty flat grass!
  for (let i = 0; i < 265; i++) {
    const inCentralWood = i >= 185;
    const fx = inCentralWood ? -125 + rand() * 230 : -245 + rand() * 380;
    const fz = inCentralWood ? -115 + rand() * 195 : -330 + rand() * 235;
    const rd = nearestCanvasRoad(fx, fz);
    if (rd.distance < rd.width * 0.5 + 4.8) continue;
    // Keep sunlit glade around ancient stone ruins (-95, -182)
    if (Math.hypot(fx + 95, fz + 182) < 18) continue;
    if (inCentralWood && i % 2 === 0) {
      addAncientBroadleaf(fx, fz, 1.1 + rand() * 0.65, ["#6cb852", "#3e8c58", "#236358"], false);
    } else {
      const h = inCentralWood ? 15 + rand() * 14 : 22 + rand() * 21;
      const col = forestPinCols[i % forestPinCols.length];
      addCathedralPine(fx, fz, h, col, !inCentralWood && i % 4 === 0);
    }
  }

  // Enormous ancient buttress-rooted guardian trees framing the forest entrance & clearing (Image 4!)
  const ancientGuardians: Array<[number, number, number]> = [
    [-132, -162, 1.85],
    [-112, -196, 1.95],
    [-76, -168, 1.8],
    [-146, -218, 1.75],
    [-58, -222, 1.9],
    [16, -206, 1.7],
  ];
  for (const [gx, gz, sc] of ancientGuardians) {
    addAncientBroadleaf(gx, gz, sc, ["#5ea856", "#317a5c", "#205954"]);
  }

  // Moss-blanketed Ancient Stone Ruin Archway & Watchtower in the sunlit forest glade (-95, -182) (Image 4!)
  {
    const rx = -95;
    const rz = -182;
    const ry = canvasGround(rx, rz);
    // Stepped mossy terrace foundation
    stone.box(rx, ry + 1.1, rz, 14, 2.8, 12, "#87948d", 0, 0.32, 0, 0.35);
    stone.box(rx - 0.6, ry + 3.4, rz - 0.8, 9.6, 2.6, 8.8, "#8e9a92", 0, 0.32, 0, 0.35);
    // Crumbling overgrown ruin tower rising into golden sunbeams!
    stone.box(rx - 1.5, ry + 7.6, rz - 1.8, 5.2, 7.2, 5.2, "#9aa396", 0, 0.32, 0, 0.35);
    stone.box(rx - 2.6, ry + 11.6, rz - 2.4, 2.4, 2.2, 2.6, "#88968a", 0, 0.32, 0, 0.35);
    // Weathered stone portal pillars
    stone.box(rx + 4.2, ry + 4.4, rz + 3.2, 1.8, 5.8, 1.8, "#909990", 0, 0.32);
    stone.box(rx + 0.4, ry + 4.8, rz + 4.4, 1.8, 6.4, 1.8, "#909990", 0, 0.32);
    stone.box(rx + 2.3, ry + 7.6, rz + 3.8, 6.4, 1.3, 2.0, "#7c8e82", 0.06, 0.32, -0.05);
    // Mossy stone boulders & fallen ancient hollow log in the clearing (Image 3 & 4!)
    stone.rock(rx + 8, canvasGround(rx + 8, rz + 6) + 0.8, rz + 6, 3.2, 1.8, 2.6, "#83968e", 11);
    stone.rock(rx - 9, canvasGround(rx - 9, rz + 9) + 0.6, rz + 9, 2.6, 1.5, 2.2, "#7c8c88", 23);
    // Fallen moss-covered pine trunk leaning across a stump near the road (Image 3!)
    const lx = -142;
    const lz = -176;
    const ly = canvasGround(lx, lz);
    bark.cyl(lx, ly + 0.8, lz, 0.62, 0.72, 1.8, 7, "#3a2d36");
    bark.cyl(lx + 4.2, ly + 2.1, lz - 2.2, 0.42, 0.58, 11.5, 7, "#3d313a", 0.25, 0.5, 1.24);
    colliders.push({ x: rx, z: rz, hw: 7.2, hd: 6.2, h: 12, y: ry, yaw: 0.32, kind: "building", label: "Ancient Forest Ruins" });
  }

  // Soft open-ended volumetric sunbeam shafts (god rays) slicing down into the ancient forest! (Image 3 & 4!)
  const raySpots: Array<[number, number, number]> = [
    [-95, -182, 7.6],
    [-132, -198, 6.0],
    [-148, -158, 5.4],
    [-64, -225, 6.8],
    [-112, -224, 5.8],
    [-18, -214, 6.0],
  ];
  for (const [rx, rz, rad] of raySpots) {
    const ry = canvasGround(rx, rz);
    sunbeams.cyl(rx, ry + 17, rz, rad * 0.36, rad, 40, 14, "#ffeaad", 0.28, 0.42, -0.34, 1, true);
  }

  // Stylized woodland deer silhouettes standing quietly in the misty forest glade (Image 3!)
  for (const [dx, dz, yaw] of [
    [-108, -172, 0.8],
    [-102, -167, 1.3],
    [-82, -196, -0.9],
  ]) {
    const dy = canvasGround(dx, dz);
    const p = localHelper(dx, dy, dz, yaw);
    const deerCol = "#8a5c46";
    // Sculpted body, slender neck, head, legs & glowing pale antlers
    accent.box(...p(0, 1.18, 0), 0.48, 0.56, 1.32, deerCol, 0, yaw);
    accent.box(...p(0, 1.68, 0.56), 0.24, 0.72, 0.28, deerCol, -0.32, yaw);
    accent.box(...p(0, 2.02, 0.76), 0.24, 0.24, 0.46, deerCol, 0.12, yaw);
    for (const sx of [-0.15, 0.15]) {
      for (const sz of [-0.46, 0.46]) {
        accent.box(...p(sx, 0.52, sz), 0.1, 1.04, 0.1, "#5c3c32", 0, yaw);
      }
      // Pale luminous stag antlers catching forest mist light (Image 3!)
      glow.box(...p(sx * 1.4, 2.38, 0.72), 0.06, 0.58, 0.06, "#fff0cc", -0.25, yaw, sx * -2.2);
      glow.box(...p(sx * 2.1, 2.55, 0.8), 0.05, 0.34, 0.05, "#fff0cc", 0.2, yaw, sx * -1.4);
    }
  }

  // Dense luminous forest floor grass blades & vivid scarlet/rust woodland ferns (Image 3!)
  for (let i = 0; i < 1250; i++) {
    const gx = -230 + rand() * 355;
    const gz = -300 + rand() * 205;
    const rd = nearestCanvasRoad(gx, gz);
    if (rd.distance < rd.width * 0.5 + 1.4) continue;
    const gy = canvasGround(gx, gz);
    grassTufts.push([
      gx,
      gy + 0.42,
      gz,
      1.15 + rand() * 1.1,
      0.85 + rand() * 0.95,
      1.15 + rand() * 1.1,
      i % 3 === 0 ? "#48b8a8" : i % 2 === 0 ? "#389c78" : "#67b862",
      0,
      0,
      rand() * 6,
    ]);
    if (i % 3 === 0) {
      fernTufts.push([
        gx + (rand() - 0.5) * 2,
        gy + 0.52,
        gz + (rand() - 0.5) * 2,
        1.15 + rand() * 0.95,
        0.98 + rand() * 0.85,
        1.15 + rand() * 0.95,
        i % 6 === 0 ? "#e04f48" : "#cf6b42",
        0,
        0,
        rand() * 6,
      ]);
    }
  }

  // Timber mountain guardrails along the winding forest road curves
  for (let i = 60; i < 125; i += 2) {
    const sp = CANVAS_LOOP[i % CANVAS_LOOP.length];
    const nxt = CANVAS_LOOP[(i + 2) % CANVAS_LOOP.length];
    const nx = -sp.tz;
    const nz = sp.tx;
    const segLen = Math.hypot(nxt.x - sp.x, nxt.z - sp.z);
    for (const side of [-1, 1]) {
      const gx = sp.x + nx * side * (sp.width * 0.5 + 0.85);
      const gz = sp.z + nz * side * (sp.width * 0.5 + 0.85);
      timber.box(gx, sp.y + 0.45, gz, 0.24, 0.95, 0.24, "#593e32");
      const mx = (sp.x + nxt.x) * 0.5 + nx * side * (sp.width * 0.5 + 0.85);
      const mz = (sp.z + nxt.z) * 0.5 + nz * side * (sp.width * 0.5 + 0.85);
      timber.box(mx, (sp.y + nxt.y) * 0.5 + 0.72, mz, 0.16, 0.2, segLen * 0.98, "#825d44", 0, sp.yaw);
    }
  }

  // =========================================================================
  // ZONE 4: LAKESIDE LIGHTHOUSE, COZY RED CABIN, CAMPFIRE COVE & HARBOR VILLAGE
  // Directly evokes Target Image 1 (Red-White Lighthouse, Red Cabin on Braced Pier,
  // String Lights, Crackling Campfire Cove, Moored Trawler) AND Target Image 5
  // (Terraced Stone Quay, Pastel Harbor Cottages, Wooden Docks & Fishing Boats)!
  // =========================================================================
  const lhX = 234;
  const lhZ = -95;
  const lhY = canvasGround(lhX, lhZ);
  const lighthouseTop: [number, number, number] = [lhX, lhY + 23.2, lhZ];

  // 4A. Iconic Tapered Red & Cream Banded Lighthouse (Image 1!)
  stone.cyl(lhX, lhY + 0.8, lhZ, 4.3, 4.8, 3.2, 12, "#787d85");
  for (let b = 0; b < 6; b++) {
    const rBot = 3.9 - b * 0.34;
    const rTop = 3.9 - (b + 1) * 0.34;
    const by = lhY + 2.4 + b * 3.1 + 1.55;
    plaster.cyl(lhX, by, lhZ, rTop, rBot, 3.1, 12, b % 2 === 0 ? "#bd362c" : "#efe5cf");
  }
  glow.box(lhX - 3.1, lhY + 12.2, lhZ + 0.2, 0.35, 1.35, 1.1, "#ffe099");
  timber.cyl(lhX, lhY + 21.1, lhZ, 2.75, 2.3, 0.7, 12, "#bd362c");
  timber.cyl(lhX, lhY + 21.6, lhZ, 2.85, 2.85, 0.28, 12, "#efe5cf");
  glow.cyl(lhX, lhY + 23.1, lhZ, 1.95, 1.95, 2.8, 12, "#fff0bd");
  shingles.cyl(lhX, lhY + 25.6, lhZ, 0.15, 2.65, 2.5, 12, "#bd362c");
  // Soft twilight-only open-ended conical lighthouse light mist radiating over the bay!
  lighthouseBeams.cyl(lhX - 24, lhY + 23.1, lhZ + 6, 1.8, 12.5, 48, 14, "#fff2c2", 0, 0.24, Math.PI * 0.5, 1, true);
  warmLightPos.push([lhX, lhY + 23.5, lhZ, "#ffe59e", 46]);
  colliders.push({ x: lhX, z: lhZ, hw: 4.5, hd: 4.5, h: 26, y: lhY, yaw: 0, kind: "building", label: "Saffron Point Lighthouse" });

  // Sculpted dark-spruce coastal pines clustering tightly behind the lighthouse (Image 1!)
  for (const [px, pz, ph] of [
    [244, -104, 17],
    [250, -92, 19],
    [244, -80, 15],
    [228, -110, 16],
    [238, -114, 14],
    [252, -83, 12],
  ]) {
    addCathedralPine(px, pz, ph, "#1d3d36", false);
  }

  // 4B. Cozy Red Timber Fisherman's Cabin + Elevated Braced Timber Pier + String Lights (Image 1!)
  // Sits cleanly elevated at +1.2m OVER rocks & cove water, 100% clear of the lighthouse hill!
  const pierY = CANVAS_WATER_Y + 3.4;
  const cabX = 205;
  const cabZ = -90;
  timber.box(202, pierY - 0.18, -89, 28, 0.36, 22, "#a8744c", 0, 0, 0, 0.34);
  timber.box(181, pierY * 0.5 + 0.45, -89, 15, 0.36, 6.2, "#9e6c45", 0, 0, 0.06, 0.35);
  for (let px = 190; px <= 214; px += 6) {
    for (let pz = -98; pz <= -80; pz += 6) {
      timber.cyl(px, pierY - 3.2, pz, 0.26, 0.3, 6.4, 6, "#573a2b");
    }
  }
  for (let px = 191; px <= 209; px += 6) {
    timber.box(px + 3, pierY - 2.3, -78.2, 6.6, 0.2, 0.2, "#634231", 0, 0, 0.52);
    timber.box(px + 3, pierY - 2.3, -78.2, 6.6, 0.2, 0.2, "#634231", 0, 0, -0.52);
  }

  // Cozy Red Fisherman's Cabin standing proudly on the timber pier (Image 1!)
  timber.box(cabX, pierY + 2.4, cabZ, 10.6, 4.8, 7.6, "#be3428", 0, 0, 0, 0.42);
  shingles.swoopRoof(cabX, pierY + 4.8, cabZ, 12.2, 3.6, 9.2, "#2f3a47", 0, 0.08);
  timber.box(cabX - 1.8, pierY + 1.65, cabZ + 3.85, 1.5, 2.8, 0.22, "#b5ccd6");
  timber.box(cabX - 1.8, pierY + 0.35, cabZ + 4.45, 2.0, 0.65, 1.1, "#966542");
  for (const wx of [1.2, 3.3]) {
    timber.box(cabX + wx, pierY + 2.45, cabZ + 3.85, 1.45, 1.75, 0.22, "#f0e6d2");
    glow.box(cabX + wx, pierY + 2.45, cabZ + 3.94, 1.15, 1.42, 0.12, "#ffe29c");
  }
  timber.box(cabX - 5.36, pierY + 2.15, cabZ, 0.22, 1.6, 2.8, "#f0e6d2");
  glow.box(cabX - 5.44, pierY + 2.15, cabZ, 0.12, 1.32, 2.45, "#ffe4a3");
  timber.box(cabX - 6.6, pierY + 0.58, cabZ + 2.8, 3.2, 1.1, 1.2, "#8f603e");
  timber.cyl(191.5, pierY + 0.65, -81.5, 0.55, 0.55, 1.25, 8, "#8c5234");
  timber.cyl(193.0, pierY + 0.55, -81.0, 0.48, 0.48, 1.05, 8, "#7a462c");
  lanternOrbs.push([193.0, pierY + 1.22, -81.0, 0.34, 0.42, 0.34, "#ffda82"]);
  warmLightPos.push([cabX, pierY + 3.4, cabZ + 5.2, "#ffca78", 28]);
  colliders.push({ x: cabX, z: cabZ, hw: 5.5, hd: 4.0, h: 8.5, y: pierY, yaw: 0, kind: "building", label: "Fisherman's Cabin" });

  // String-light wooden posts & glowing warm cafe bulbs draped around the pier (Image 1!)
  const posts: Array<[number, number]> = [
    [189, -79],
    [198, -79],
    [208, -79],
    [216, -84],
    [216, -96],
  ];
  for (let pi = 0; pi < posts.length; pi++) {
    const [px, pz] = posts[pi];
    timber.cyl(px, pierY + 1.65, pz, 0.12, 0.14, 3.3, 6, "#4d3528");
    if (pi < posts.length - 1) {
      const [nx, nz] = posts[pi + 1];
      for (let b = 1; b <= 4; b++) {
        const f = b / 5;
        const sag = 0.55 * Math.sin(f * Math.PI);
        lanternOrbs.push([
          px + (nx - px) * f,
          pierY + 3.1 - sag,
          pz + (nz - pz) * f,
          0.26,
          0.28,
          0.26,
          "#ffe194",
        ]);
      }
    }
  }

  // 4C. Crackling Campfire Cove, Log Benches & Coastal Rocks right below pier (Image 1!)
  const cfX = 205;
  const cfZ = -73;
  const cfY = CANVAS_WATER_Y + 0.9;
  const campfirePos: [number, number, number] = [cfX, cfY + 0.35, cfZ];
  // Rock-ringed terrace platform + wooden staircase descending from pier to campfire cove
  stone.cyl(cfX, cfY - 0.5, cfZ, 5.2, 6.2, 1.8, 10, "#757c85");
  for (let st = 0; st < 6; st++) {
    timber.box(212, pierY - 0.25 - st * 0.25, -79 + st * 0.72, 2.8, 0.22, 0.75, "#9c6b46");
  }
  // Curved log campfire benches
  timber.box(cfX - 2.6, cfY + 0.55, cfZ - 1.2, 3.4, 0.45, 0.72, "#8f5c3a", 0, 0.55);
  timber.box(cfX + 2.2, cfY + 0.55, cfZ - 1.6, 3.4, 0.45, 0.72, "#8f5c3a", 0, -0.5);
  // Sculpted faceted shoreline boulders enclosing the campfire cove (Image 1!)
  for (let ri = 0; ri < 14; ri++) {
    const a = -0.3 + ri * 0.45;
    const dist = 5.4 + (ri % 3) * 1.4;
    stone.rock(
      cfX + Math.cos(a) * dist + 4,
      CANVAS_WATER_Y + 0.5 + (ri % 3) * 0.45,
      cfZ + Math.sin(a) * dist,
      1.6 + (ri % 3) * 0.65,
      1.2 + (ri % 2) * 0.55,
      1.5 + (ri % 3) * 0.5,
      ri % 2 === 0 ? "#8e969e" : "#76808a",
      ri * 7.3,
    );
  }
  warmLightPos.push([cfX, cfY + 1.8, cfZ, "#ff9944", 36]);

  // 4D. Charming Painted Miniature Fishing Trawler & Wooden Rowboats (Image 1 & 5!)
  function addFishingBoat(bx: number, bz: number, yaw: number, hullCol: string, roofCol: string, scale = 1) {
    const p = localHelper(bx, CANVAS_WATER_Y + 0.15, bz, yaw);
    timber.box(...p(0, 0.65 * scale, 0), 3.2 * scale, 1.3 * scale, 6.8 * scale, hullCol, 0, yaw);
    plaster.box(...p(0, 1.38 * scale, 0), 3.35 * scale, 0.28 * scale, 6.95 * scale, "#f2e8d4", 0, yaw);
    // Cozy wheelhouse cabin with warm glowing porthole & window!
    plaster.box(...p(0, 2.25 * scale, -0.4 * scale), 2.1 * scale, 1.65 * scale, 2.5 * scale, "#f0e5d0", 0, yaw);
    timber.box(...p(0, 3.18 * scale, -0.4 * scale), 2.35 * scale, 0.26 * scale, 2.8 * scale, roofCol, 0, yaw);
    glow.box(...p(0, 2.35 * scale, 0.88 * scale), 1.45 * scale, 0.85 * scale, 0.14 * scale, "#ffe099", 0, yaw);
    glow.cyl(...p(1.08 * scale, 2.35 * scale, -0.4 * scale), 0.34 * scale, 0.34 * scale, 0.16 * scale, 8, "#ffe099", 0, yaw, Math.PI * 0.5);
    // Mast & warm masthead lamp
    timber.cyl(...p(0, 4.4 * scale, -0.8 * scale), 0.08 * scale, 0.12 * scale, 2.6 * scale, 6, "#573d2e");
    lanternOrbs.push([...p(0, 5.65 * scale, -0.8 * scale), 0.3, 0.3, 0.3, "#ffdf8c"]);
  }
  addFishingBoat(196, -71, 0.72, "#bd3b2e", "#b54c38", 1.05); // Moored right by the campfire & lighthouse pier (Image 1!)
  addFishingBoat(195, -24, -0.45, "#f0e6d2", "#5a9c54", 1.15); // Green-roof harbor trawler (Image 5!)
  addFishingBoat(186, 12, 0.35, "#3a6e8c", "#d96846", 0.95);
  addFishingBoat(202, 28, -0.25, "#e6c678", "#2d6e6e", 0.85);

  // 4E. Terraced Pastel Harbor Village, Carved Stone Quays & Timber Docks (Image 5!)
  // Ashlar stone harbor seawall & stepped terrace running from z = -62 to z = 48
  stone.box(168, -0.8, -8, 18, 3.8, 114, "#b8ae9e", 0, 0, 0, 0.32);
  stone.box(177.2, 1.15, -8, 0.9, 0.35, 114, "#dcd2c0", 0, 0, 0, 0.4);
  // Three wooden harbor finger docks jutting east into the shimmering emerald-teal bay
  for (const dz of [-42, -10, 22]) {
    timber.box(188, CANVAS_WATER_Y + 1.45, dz, 22, 0.36, 5.4, "#a6744c", 0, 0, 0, 0.35);
    for (let px = 180; px <= 198; px += 4.5) {
      for (const s of [-2.4, 2.4]) {
        timber.cyl(px, CANVAS_WATER_Y + 0.2, dz + s, 0.22, 0.26, 4.4, 6, "#573b2c");
      }
    }
    // Dock crates, rope barrels & warm harbor lantern post
    timber.box(194, CANVAS_WATER_Y + 2.1, dz - 1.2, 1.2, 1.0, 1.2, "#bf8452");
    timber.cyl(196, CANVAS_WATER_Y + 2.1, dz + 1.3, 0.45, 0.45, 1.05, 8, "#8c5738");
    timber.cyl(198, CANVAS_WATER_Y + 3.0, dz, 0.14, 0.16, 3.2, 6, "#3a4959");
    lanternOrbs.push([198, CANVAS_WATER_Y + 4.7, dz, 0.44, 0.52, 0.44, "#ffe08c"]);
  }

  // Sun-washed pastel terraced cottages stepping up behind the harbor road (Image 5!)
  const harborHouses: Array<[number, number, number, number, number, string, string, string, string?]> = [
    [139, -52, 10, 9.2, 2, "#f0cf78", "#d46a4c", "#3b6582", "#3a89b8"],
    [138, -32, 9.6, 8.8, 2, "#df7b68", "#c95b42", "#f2e5c9", "#289299"],
    [140, -12, 10.4, 9.0, 2, "#a3c478", "#d47348", "#3a5e78", "#3a89b8"],
    [139, 10, 9.8, 9.2, 2, "#6da9c7", "#34728f", "#f2e5c9", "#e06040"],
    [141, 32, 10.2, 8.8, 2, "#efe3cb", "#cc6247", "#2e6b62", "#3a89b8"],
    // Higher second tier rising behind for authentic terraced Mediterranean/Ghibli skyline!
    [122, -44, 10.8, 9.5, 3, "#e8bc72", "#bf5e44", "#3b6582"],
    [121, -20, 10.2, 9.2, 3, "#d4887a", "#3a6b8a", "#f2e5c9"],
    [123, 6, 11.0, 9.6, 3, "#c4d8b0", "#c96647", "#465d83"],
  ];
  harborHouses.forEach(([hx, hz, hw, hd, fl, wall, roof, trim, aw], idx) => {
    addIllustratedBuilding({
      x: hx,
      z: hz,
      yaw: Math.PI * 0.5,
      w: hw,
      d: hd,
      floors: fl,
      wallCol: wall,
      roofCol: roof,
      trimCol: trim,
      awningCol: aw,
      signIdx: idx < 5 ? (idx + 7) % 16 : undefined,
      flowerBoxes: true,
      label: `Harbor Village House ${idx + 1}`,
      devIdx: devCounter++,
    });
  });

  // Coastal stone quay wall, carved terrace risers, bollards, wooden dock crane & greenery (Image 5!)
  stone.box(130, 1.8, -14, 16, 4.2, 92, "#b5aa98", 0, 0, 0, 0.34); // upper village retaining terrace!
  for (let st = 0; st < 6; st++) {
    stone.box(139.2 + st * 0.45, 3.4 - st * 0.45, -26, 0.75, 0.45, 4.4, "#cfc4b2", 0, 0, 0, 0.45);
  }
  // Wooden dock cargo crane & crates on center pier (exact Image 5 centerpiece!)
  timber.box(188, CANVAS_WATER_Y + 3.2, -10, 0.45, 3.6, 0.45, "#754c32");
  timber.box(190.2, CANVAS_WATER_Y + 4.4, -10, 4.4, 0.35, 0.35, "#87583a", 0, 0, 0.25);
  timber.box(186.8, CANVAS_WATER_Y + 2.15, -11.4, 1.5, 1.2, 1.4, "#c48a54");
  timber.box(186.8, CANVAS_WATER_Y + 3.2, -11.4, 1.0, 0.9, 1.0, "#b07644");
  // Lush garden broadleaf trees & coastal cypresses framing the harbor cottages (Image 5!)
  for (const [tx, tz, sc] of [
    [146, -64, 0.95],
    [145, -22, 0.85],
    [147, 22, 0.9],
    [116, -54, 1.15],
    [115, 18, 1.2],
  ]) {
    addAncientBroadleaf(tx, tz, sc, ["#7ec252", "#47965c", "#2d6e58"], false);
  }

  // =========================================================================
  // 5. CONTINUOUS ILLUSTRATED VALLEY TERRAIN + DISTANT FIREWATCH PEAKS
  // =========================================================================
  const terrainGeo = (() => {
    const size = 1850;
    const segs = 132;
    const g = new T.PlaneGeometry(size, size, segs, segs);
    g.rotateX(-Math.PI * 0.5);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      let py = canvasGround(px, pz);
      // Depress terrain vertices slightly underneath the road ribbon so warm cobblestones NEVER z-fight or get buried!
      const rd = nearestCanvasRoad(px, pz);
      if (rd.distance < rd.width * 0.5 + 7) {
        const sub = 1 - Math.max(0, Math.min(1, (rd.distance - rd.width * 0.45) / 7.5));
        py -= 0.48 * sub;
      }
      pos.setY(i, py);
      uv.setXY(i, px * 0.045, pz * 0.045);

      // Rich illustrated painterly biome color (Ghibli sunlit lime meadow -> deep forest teal -> warm sandy shore -> Firewatch purple-blue peaks!)
      const dist = Math.hypot(px, pz);
      const inForest = pz < -95 && px < 140;
      const col = new T.Color();
      if (py < CANVAS_WATER_Y + 0.9) {
        col.set("#d9c293"); // warm sandy cove bed
      } else if (dist > 390) {
        // Firewatch layered mountain palette (warm ridge ochre -> dusty slate-indigo -> snow peak tips)
        col.set(py > 165 ? "#cfdbe3" : py > 85 ? "#6d7894" : "#517078");
      } else if (inForest) {
        col.set(py > 14 ? "#367862" : "#448c6e"); // atmospheric teal-emerald forest floor
      } else {
        // Vibrant sunlit Ghibli meadow greens (Image 2!)
        const patch = Math.sin(px * 0.032) * Math.cos(pz * 0.028);
        col.set(patch > 0.15 ? "#8ec958" : patch < -0.25 ? "#57a05a" : "#74ba58");
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  })();

  // =========================================================================
  // 6. STYLIZED SHIMMERING BAY & LAKE WATER SURFACE
  // =========================================================================
  const waterGeo = (() => {
    const g = new T.PlaneGeometry(1400, 1400, 96, 96);
    g.rotateX(-Math.PI * 0.5);
    g.translate(420, CANVAS_WATER_Y, -30);
    const pos = g.attributes.position;
    const depthAttr = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      depthAttr[i] = Math.max(0, CANVAS_WATER_Y - canvasGround(px, pz));
    }
    g.setAttribute("aDepth", new T.BufferAttribute(depthAttr, 1));
    return g;
  })();

  return {
    plasterGeo: plaster.finish(),
    timberGeo: timber.finish(),
    shingleGeo: shingles.finish(),
    stoneGeo: stone.finish(),
    cobbleGeo: cobble.finish(),
    barkGeo: bark.finish(),
    accentGeo: accent.finish(),
    glowGeo: glow.finish(),
    signGeo: signs.finish(),
    terrainGeo,
    waterGeo,
    sunbeamGeo: sunbeams.finish(),
    lighthouseBeamGeo: lighthouseBeams.finish(),
    mossCurtainGeo: mossCurtains.finish(),
    leafClusters,
    pineClusters,
    grassTufts,
    fernTufts,
    flowers,
    lanternOrbs,
    campfirePos,
    lighthouseTop,
    warmLightPos,
    colliders,
    developerBuildings,
  };
}
