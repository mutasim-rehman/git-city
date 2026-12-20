import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CarVariant } from "./cars";
import { profiles } from "./vehicleShapes";
import { PALETTE } from "@/lib/city/palette";

const CM = PALETTE.carMaterials;

// Per-vertex PBR finish packing: [roughness, metalness, clearcoat]
type Finish = readonly [number, number, number];
const FINISH = {
  paint: [0.18, 0.56, 1.0] as Finish,
  chrome: [0.1, 0.95, 0.35] as Finish,
  alloy: [0.2, 0.88, 0.25] as Finish,
  gunmetal: [0.34, 0.72, 0.15] as Finish,
  trimDark: [0.46, 0.18, 0.06] as Finish,
  carbon: [0.3, 0.24, 0.45] as Finish,
  rubber: [0.89, 0.02, 0.0] as Finish,
  leather: [0.68, 0.04, 0.04] as Finish,
  rotor: [0.34, 0.86, 0.05] as Finish,
  caliper: [0.26, 0.42, 0.85] as Finish,
  lampLens: [0.06, 0.15, 1.0] as Finish,
  glassDark: [0.08, 0.45, 0.85] as Finish,
} as const;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export interface VariantSpec {
  noseDrop: number;
  tailHeight: number;
  frontTaper: number;
  rearTaper: number;
  hoodCrown: number;
  fenderFlare: number;
  tumblehome: number;
  fastback: boolean;
  hatch: boolean;
  suv: boolean;
  classic: boolean;
  sport: boolean;
  taxi: boolean;
  wheelStyle: "twin5" | "mesh" | "offroad" | "classic";
}

export const SPECS: Record<CarVariant, VariantSpec> = {
  cm1: {
    noseDrop: 0.76,
    tailHeight: 0.96,
    frontTaper: 0.87,
    rearTaper: 0.93,
    hoodCrown: 0.1,
    fenderFlare: 0.065,
    tumblehome: 0.78,
    fastback: true,
    hatch: false,
    suv: false,
    classic: false,
    sport: false,
    taxi: false,
    wheelStyle: "twin5",
  },
  cm3: {
    noseDrop: 0.69,
    tailHeight: 1.04,
    frontTaper: 0.85,
    rearTaper: 0.96,
    hoodCrown: 0.08,
    fenderFlare: 0.095,
    tumblehome: 0.74,
    fastback: true,
    hatch: false,
    suv: false,
    classic: false,
    sport: true,
    taxi: false,
    wheelStyle: "twin5",
  },
  cm4: {
    noseDrop: 0.8,
    tailHeight: 0.96,
    frontTaper: 0.9,
    rearTaper: 0.94,
    hoodCrown: 0.06,
    fenderFlare: 0.04,
    tumblehome: 0.82,
    fastback: false,
    hatch: false,
    suv: false,
    classic: false,
    sport: false,
    taxi: true,
    wheelStyle: "mesh",
  },
  cm5: {
    noseDrop: 0.78,
    tailHeight: 0.98,
    frontTaper: 0.89,
    rearTaper: 0.95,
    hoodCrown: 0.055,
    fenderFlare: 0.075,
    tumblehome: 0.83,
    fastback: false,
    hatch: true,
    suv: false,
    classic: false,
    sport: false,
    taxi: false,
    wheelStyle: "mesh",
  },
  cm6: {
    noseDrop: 0.86,
    tailHeight: 1.0,
    frontTaper: 0.93,
    rearTaper: 0.96,
    hoodCrown: 0.045,
    fenderFlare: 0.07,
    tumblehome: 0.86,
    fastback: false,
    hatch: true,
    suv: true,
    classic: false,
    sport: false,
    taxi: false,
    wheelStyle: "offroad",
  },
  cm7: {
    noseDrop: 0.82,
    tailHeight: 0.94,
    frontTaper: 0.88,
    rearTaper: 0.9,
    hoodCrown: 0.13,
    fenderFlare: 0.085,
    tumblehome: 0.76,
    fastback: false,
    hatch: false,
    suv: false,
    classic: true,
    sport: false,
    taxi: false,
    wheelStyle: "classic",
  },
};

/** Compute physically proportioned wheel radius so tires sit cleanly UNDER sculpted fenders */
export function wheelRadiusOf(id: CarVariant) {
  const [, , h, , , , , , R] = profiles[id];
  const spec = SPECS[id];
  // Real automotive proportion: wheel diameter is ~74-82% of front fender height
  return Math.min(R * (spec.suv ? 0.92 : 0.84), h * (spec.suv ? 0.44 : 0.445));
}

/** Shared body-envelope evaluator used by both the lofted body AND fascia fixtures */
export function evaluateBodyProfile(id: CarVariant, z: number) {
  const [w, l, h, , f, , , r] = profiles[id];
  const spec = SPECS[id];
  const tireR = wheelRadiusOf(id);
  const archR = tireR + 0.095;
  const zFront = -l * 0.625;
  const zRear = l * 0.615;
  const sillY = spec.suv ? 0.5 : 0.28;
  const u = clamp((z + l) / (2 * l), 0, 1);

  const frontT = smoothstep(0.0, 0.2, u);
  const rearT = smoothstep(1.0, 0.84, u);
  let planW =
    w * lerp(spec.frontTaper, 1.0, frontT) * lerp(spec.rearTaper, 1.0, rearT);

  // Subtle rounded bumper corner return only at the very tip
  const noseRound = u < 0.025 ? lerp(0.86, 1.0, u / 0.025) : 1.0;
  const tailRound = u > 0.975 ? lerp(1.0, 0.9, (u - 0.975) / 0.025) : 1.0;
  planW *= noseRound * tailRound;

  const df = Math.abs(z - zFront) / (archR * 1.55);
  const dr = Math.abs(z - zRear) / (archR * 1.55);
  const frontHaunch = Math.exp(-df * df * 1.8);
  const rearHaunch = Math.exp(-dr * dr * 1.65);
  const haunch = Math.max(frontHaunch, rearHaunch * (spec.sport ? 1.2 : 1.05));
  planW += w * spec.fenderFlare * haunch;

  if (spec.sport) {
    const waist = Math.exp(
      -Math.pow((z - (zFront + zRear) * 0.45) / (l * 0.3), 2),
    );
    planW -= w * 0.04 * waist;
  }

  let beltY: number;
  if (z < f) {
    const hoodT = clamp((z + l) / (f + l), 0, 1);
    const curve = Math.pow(hoodT, spec.sport ? 0.62 : 0.52);
    beltY = h * lerp(spec.noseDrop, 1.0, curve);
    // Guarantee sculpted painted fender brow smoothly clears the front tire!
    const minFenderOverWheel = tireR + archR + 0.14;
    beltY = Math.max(
      beltY,
      lerp(beltY, minFenderOverWheel, frontHaunch * 0.95),
    );
  } else if (z <= r) {
    const midT = (z - f) / Math.max(0.1, r - f);
    beltY = h * (1.0 + (spec.sport ? 0.06 * midT : 0.015 * midT));
  } else {
    const deckT = clamp((z - r) / Math.max(0.1, l - r), 0, 1);
    beltY = h * lerp(spec.sport ? 1.06 : 1.015, spec.tailHeight, deckT);
    const minRearFender = tireR + archR + 0.14;
    beltY = Math.max(beltY, lerp(beltY, minRearFender, rearHaunch * 0.95));
  }

  const isHood = z < f;
  const crownBoost = isHood
    ? spec.hoodCrown * Math.sin(clamp((z + l) / (f + l), 0, 1) * Math.PI)
    : 0.045 * (1 - Math.abs(u - 0.5));
  const centerTopY = beltY + crownBoost;

  // Smooth wheel-arch opening along the lower side panel (never rises above beltY - 0.14)
  let archLift = 0;
  for (const zw of [zFront, zRear]) {
    const dz = Math.abs(z - zw);
    if (dz < archR) {
      const yArch = tireR + Math.sqrt(Math.max(0, archR * archR - dz * dz));
      archLift = Math.max(archLift, yArch - sillY);
    }
  }
  const frontClear = u < 0.05 ? (1 - u / 0.05) * 0.12 : 0;
  const rearClear = u > 0.93 ? ((u - 0.93) / 0.07) * 0.16 : 0;
  const lowerSideY = Math.min(
    beltY - 0.14,
    sillY + archLift + frontClear + rearClear,
  );
  const bottomCenterY = sillY + frontClear * 0.65 + rearClear * 0.75;

  return { planW, beltY, centerTopY, lowerSideY, bottomCenterY, tireR, archR };
}

class PartAssembler {
  parts: T.BufferGeometry[] = [];

  add(
    shape: T.BufferGeometry,
    colorHex: string,
    finish: Finish,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    g.deleteAttribute("uv");
    if (rx || ry || rz) {
      const m = new T.Matrix4().makeRotationFromEuler(
        new T.Euler(rx, ry, rz, "YXZ"),
      );
      g.applyMatrix4(m);
    }
    if (x || y || z) g.translate(x, y, z);
    if (!g.hasAttribute("normal")) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const fArr = new Float32Array(count * 3);
    for (let i = 0; i < fArr.length; i += 3) {
      fArr[i] = finish[0];
      fArr[i + 1] = finish[1];
      fArr[i + 2] = finish[2];
    }
    g.setAttribute("finish", new T.BufferAttribute(fArr, 3));
    const c = new T.Color(colorHex);
    const rgb = new Float32Array(count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    this.parts.push(g);
  }

  box(
    x: number,
    y: number,
    z: number,
    W: number,
    H: number,
    L: number,
    colorHex: string,
    finish: Finish,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.add(new T.BoxGeometry(W, H, L), colorHex, finish, x, y, z, rx, ry, rz);
  }

  tube(
    a: T.Vector3,
    b: T.Vector3,
    rBottom: number,
    rTop: number,
    segs: number,
    colorHex: string,
    finish: Finish,
  ) {
    const dir = b.clone().sub(a);
    const len = dir.length();
    if (len < 1e-4) return;
    const g = new T.CylinderGeometry(rTop, rBottom, len, segs);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        dir.normalize(),
      ),
    );
    const mid = a.clone().add(b).multiplyScalar(0.5);
    this.add(g, colorHex, finish, mid.x, mid.y, mid.z);
  }

  merge() {
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts.length = 0;
    return merged!;
  }
}

function buildSculptedBody(id: CarVariant, lod: number): T.BufferGeometry {
  const [, l, , , f, , , r] = profiles[id];
  const tireR = wheelRadiusOf(id);
  const archR = tireR + 0.095;
  const zFront = -l * 0.625;
  const zRear = l * 0.615;

  const rawZ: number[] =
    lod > 0
      ? [
          -l,
          -l * 0.94,
          zFront - archR * 1.02,
          zFront - archR * 0.62,
          zFront,
          zFront + archR * 0.62,
          zFront + archR * 1.02,
          f,
          0,
          r,
          zRear - archR * 1.02,
          zRear - archR * 0.62,
          zRear,
          zRear + archR * 0.62,
          zRear + archR * 1.02,
          l * 0.94,
          l,
        ]
      : [
          -l,
          -l * 0.985,
          -l * 0.95,
          -l * 0.88,
          zFront - archR * 1.15,
          zFront - archR * 0.98,
          zFront - archR * 0.82,
          zFront - archR * 0.56,
          zFront - archR * 0.28,
          zFront,
          zFront + archR * 0.28,
          zFront + archR * 0.56,
          zFront + archR * 0.82,
          zFront + archR * 0.98,
          zFront + archR * 1.15,
          f - 0.14,
          f + 0.18,
          lerp(f, r, 0.32),
          lerp(f, r, 0.66),
          r,
          zRear - archR * 1.15,
          zRear - archR * 0.98,
          zRear - archR * 0.82,
          zRear - archR * 0.56,
          zRear - archR * 0.28,
          zRear,
          zRear + archR * 0.28,
          zRear + archR * 0.56,
          zRear + archR * 0.82,
          zRear + archR * 0.98,
          zRear + archR * 1.15,
          l * 0.89,
          l * 0.96,
          l * 0.988,
          l,
        ];

  const stations = rawZ
    .slice()
    .sort((a, b) => a - b)
    .filter((z, idx, arr) => idx === 0 || z - arr[idx - 1] > 0.035);

  const ringCount = 16;
  const positions: number[] = [];
  const indices: number[] = [];

  const rings = stations.map((z) => {
    const { planW, beltY, centerTopY, lowerSideY, bottomCenterY } =
      evaluateBodyProfile(id, z);

    const halfProfile: [number, number][] = [
      [0.0, bottomCenterY],
      [planW * 0.72, bottomCenterY + 0.02],
      [planW * 0.93, lowerSideY],
      [planW * 1.0, lerp(lowerSideY, beltY, 0.34)],
      [planW * 1.015, lerp(lowerSideY, beltY, 0.68)],
      [planW * 0.955, lerp(lowerSideY, beltY, 0.9)],
      [planW * 0.82, beltY],
      [planW * 0.44, lerp(beltY, centerTopY, 0.82)],
      [0.0, centerTopY],
    ];

    const ring: [number, number, number][] = [];
    for (let i = 0; i <= 8; i++) ring.push([halfProfile[i][0], halfProfile[i][1], z]);
    for (let i = 7; i >= 1; i--) ring.push([-halfProfile[i][0], halfProfile[i][1], z]);
    return ring;
  });

  for (let s = 0; s < rings.length; s++) {
    for (let k = 0; k < ringCount; k++) {
      const p = rings[s][k];
      positions.push(p[0], p[1], p[2]);
    }
  }

  for (let s = 0; s < rings.length - 1; s++) {
    const a0 = s * ringCount;
    const b0 = (s + 1) * ringCount;
    for (let k = 0; k < ringCount; k++) {
      const kNext = (k + 1) % ringCount;
      indices.push(a0 + k, a0 + kNext, b0 + k);
      indices.push(b0 + k, a0 + kNext, b0 + kNext);
    }
  }

  // Front cap
  const frontCenterIdx = positions.length / 3;
  const r0 = rings[0];
  positions.push(0, (r0[0][1] + r0[8][1]) * 0.5, stations[0] - 0.03);
  for (let k = 0; k < ringCount; k++) {
    indices.push(frontCenterIdx, (k + 1) % ringCount, k);
  }

  // Rear cap
  const lastBase = (rings.length - 1) * ringCount;
  const rearCenterIdx = positions.length / 3;
  const rLast = rings[rings.length - 1];
  positions.push(0, (rLast[0][1] + rLast[8][1]) * 0.5, stations[stations.length - 1] + 0.025);
  for (let k = 0; k < ringCount; k++) {
    indices.push(rearCenterIdx, lastBase + k, lastBase + ((k + 1) % ringCount));
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

export function buildGreenhouseGlass(id: CarVariant): T.BufferGeometry {
  const [w, , h, H, f, a, b, r] = profiles[id];
  const spec = SPECS[id];
  const baseW = w * 0.81;
  const roofW = w * spec.tumblehome * 0.87;

  const rows: [number, number, number, number, number, number][] = [
    [h - 0.03, baseW, f, r, 0.28, 0.02],
    [
      lerp(h, H, 0.52),
      lerp(baseW, roofW, 0.54),
      lerp(f, a, 0.52),
      lerp(r, b, 0.52),
      0.26,
      0.05,
    ],
    [H - 0.14, roofW, a, b, 0.24, 0.07],
  ];

  const steps = 4;
  const count = (steps + 1) * 4;
  const points: number[] = [];
  const faces: number[] = [];

  rows.forEach(([y, rw, zf, zb, cr, crown], rowIdx) => {
    const base = rowIdx * count;
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (rw - cr);
      const cz = corner < 2 ? zb - cr : zf + cr;
      for (let i = 0; i <= steps; i++) {
        const ang = (corner + i / steps) * (Math.PI / 2);
        const px = cx + cr * Math.cos(ang);
        const pz = cz + cr * Math.sin(ang);
        const camber = crown * (1 - Math.pow(px / Math.max(0.1, rw), 2));
        points.push(px, y + camber, pz);
      }
    }
    if (rowIdx > 0) {
      for (let i = 0; i < count; i++) {
        const curr = base + i;
        const next = base + ((i + 1) % count);
        faces.push(curr - count, curr, next - count, next - count, curr, next);
      }
    }
  });

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function buildRoofPanel(
  w: number,
  H: number,
  a: number,
  b: number,
  spec: VariantSpec,
): T.BufferGeometry {
  const roofW = w * spec.tumblehome * 0.9;
  const rows: [number, number, number, number, number, number][] = [
    [H - 0.16, roofW + 0.03, a - 0.08, b + 0.08, 0.26, 0.06],
    [H - 0.06, roofW - 0.04, a + 0.02, b - 0.02, 0.25, 0.11],
    [H - 0.01, roofW - 0.15, a + 0.15, b - 0.14, 0.22, 0.12],
  ];
  const steps = 4;
  const count = (steps + 1) * 4;
  const points: number[] = [];
  const faces: number[] = [];

  rows.forEach(([y, rw, zf, zb, cr, crown], rowIdx) => {
    const base = rowIdx * count;
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (rw - cr);
      const cz = corner < 2 ? zb - cr : zf + cr;
      for (let i = 0; i <= steps; i++) {
        const ang = (corner + i / steps) * (Math.PI / 2);
        const px = cx + cr * Math.cos(ang);
        const pz = cz + cr * Math.sin(ang);
        const camber = crown * (1 - Math.pow(px / Math.max(0.1, rw), 2));
        points.push(px, y + camber, pz);
      }
    }
    if (rowIdx > 0) {
      for (let i = 0; i < count; i++) {
        const curr = base + i;
        const next = base + ((i + 1) % count);
        faces.push(curr - count, curr, next - count, next - count, curr, next);
      }
    }
  });

  const lastBase = (rows.length - 1) * count;
  const centerIdx = points.length / 3;
  points.push(0, H + 0.11, (a + b) * 0.5);
  for (let i = 0; i < count; i++) {
    faces.push(centerIdx, lastBase + ((i + 1) % count), lastBase + i);
  }

  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function buildTireGeo(R: number, width: number, segs: number): T.BufferGeometry {
  const hw = width * 0.5;
  const rimR = R * 0.67;
  const pts: T.Vector2[] = [
    new T.Vector2(rimR, -hw * 0.86),
    new T.Vector2(lerp(rimR, R, 0.48), -hw * 0.98),
    new T.Vector2(R * 0.965, -hw * 0.93),
    new T.Vector2(R, -hw * 0.72),
    new T.Vector2(R * 1.004, 0),
    new T.Vector2(R, hw * 0.72),
    new T.Vector2(R * 0.965, hw * 0.93),
    new T.Vector2(lerp(rimR, R, 0.48), hw * 0.98),
    new T.Vector2(rimR, hw * 0.86),
  ];
  const g = new T.LatheGeometry(pts, segs);
  g.rotateZ(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

function buildRimBarrelGeo(R: number, width: number, segs: number): T.BufferGeometry {
  const hw = width * 0.5;
  const rimR = R * 0.68;
  const pts: T.Vector2[] = [
    new T.Vector2(rimR * 0.78, -hw * 0.76),
    new T.Vector2(rimR * 0.93, -hw * 0.58),
    new T.Vector2(rimR * 0.96, hw * 0.58),
    new T.Vector2(rimR * 1.01, hw * 0.84),
    new T.Vector2(rimR * 0.94, hw * 0.88),
    new T.Vector2(rimR * 0.86, hw * 0.6),
    new T.Vector2(rimR * 0.32, hw * 0.2),
    new T.Vector2(rimR * 0.22, hw * 0.48),
    new T.Vector2(0.01, hw * 0.48),
  ];
  const g = new T.LatheGeometry(pts, segs);
  g.rotateZ(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

export function buildVehicleCoach(
  id: CarVariant,
  paint: string,
  lod = 0,
): T.BufferGeometry {
  const [w, l, h, H, f, a, b, r] = profiles[id];
  const spec = SPECS[id];
  const asm = new PartAssembler();
  const trim = spec.classic ? CM.chrome : CM.trimDark;
  const trimFinish = spec.classic ? FINISH.chrome : FINISH.trimDark;

  const tireR = wheelRadiusOf(id);
  const archR = tireR + 0.095;
  const zFront = -l * 0.625;
  const zRear = l * 0.615;

  // 1. Sculpted continuous body shell (seamless integrated fenders over wheels!)
  asm.add(buildSculptedBody(id, lod), paint, FINISH.paint);

  // 2. Sculpted roof cap
  asm.add(buildRoofPanel(w, H, a, b, spec), spec.classic ? "#ddd5c5" : paint, FINISH.paint);

  if (lod > 0) {
    asm.add(buildGreenhouseGlass(id), CM.glassTint, FINISH.glassDark);
  }

  // 3. Dark underbody pan & flush rocker skirt between wheel arches
  asm.box(0, 0.29, 0, w * 1.56, 0.12, l * 1.78, CM.trimDark, FINISH.trimDark);
  for (const s of [-1, 1]) {
    const skirtLen = zRear - zFront - archR * 2.12;
    if (skirtLen > 0.4) {
      asm.box(
        s * (w * 0.94),
        spec.suv ? 0.5 : 0.31,
        (zFront + zRear) * 0.5,
        0.13,
        0.11,
        skirtLen,
        spec.classic ? CM.chrome : CM.trimDark,
        spec.classic ? FINISH.chrome : FINISH.carbon,
      );
    }
  }

  // 4. Deep recessed dark inner wheel liners (strictly INSIDE the fender skin!) + multi-piece wheels
  const tireWidth = spec.sport ? 0.6 : spec.suv ? 0.62 : 0.52;
  const tireSegs = lod === 0 ? 28 : lod === 1 ? 14 : 10;
  const tireGeo = buildTireGeo(tireR, tireWidth, tireSegs);
  const rimBarrelGeo =
    lod < 2 ? buildRimBarrelGeo(tireR, tireWidth, lod === 0 ? 24 : 12) : null;

  for (const s of [-1, 1]) {
    for (const zw of [zFront, zRear]) {
      const axleEnv = evaluateBodyProfile(id, zw);
      // Tire sits tucked cleanly inside the sculpted flared haunch
      const wheelX = s * (axleEnv.planW * 0.965 - tireWidth * 0.48);

      // Dark inner wheelhouse backing disc (behind tire, strictly inside body!)
      if (lod < 2) {
        const innerWell = new T.CylinderGeometry(
          archR - 0.03,
          archR - 0.03,
          0.16,
          16,
        );
        innerWell.rotateZ(Math.PI / 2);
        asm.add(
          innerWell,
          "#0e1116",
          FINISH.trimDark,
          wheelX - s * (tireWidth * 0.54),
          tireR,
          zw,
        );
      }

      // Rounded-shoulder tire
      asm.add(tireGeo, CM.rubber, FINISH.rubber, wheelX, tireR, zw);

      if (lod === 2) continue;

      // Concave alloy rim barrel
      const barrel = rimBarrelGeo!.clone();
      if (s < 0) barrel.rotateY(Math.PI);
      asm.add(
        barrel,
        spec.classic ? CM.chrome : CM.satinAlloy,
        spec.classic ? FINISH.chrome : FINISH.alloy,
        wheelX,
        tireR,
        zw,
      );

      const faceX = wheelX + s * (tireWidth * 0.36);
      if (lod === 0) {
        // Ventilated steel brake disc rotor
        const rotor = new T.CylinderGeometry(
          tireR * 0.51,
          tireR * 0.51,
          0.045,
          20,
        );
        rotor.rotateZ(Math.PI / 2);
        asm.add(rotor, "#7a828c", FINISH.rotor, wheelX + s * 0.06, tireR, zw);

        // Multi-piston painted brake caliper
        const caliperZ = zw < 0 ? zw + tireR * 0.32 : zw - tireR * 0.32;
        asm.box(
          wheelX + s * 0.1,
          tireR + 0.03,
          caliperZ,
          0.1,
          tireR * 0.46,
          0.15,
          spec.sport || id === "cm1" ? CM.brakeCaliper : CM.gunmetal,
          FINISH.caliper,
        );

        // Sculpted alloy spokes
        const spokeR = tireR * 0.62;
        const spokeColor = spec.classic
          ? CM.chrome
          : spec.suv
            ? CM.gunmetal
            : CM.satinAlloy;
        const spokeFinish = spec.classic ? FINISH.chrome : FINISH.alloy;

        if (spec.wheelStyle === "twin5") {
          for (let j = 0; j < 5; j++) {
            const baseA = (j * Math.PI * 2) / 5;
            for (const spread of [-0.14, 0.14]) {
              const a1 = baseA + spread * 0.45;
              const a2 = baseA + spread * 1.15;
              const p1 = new T.Vector3(
                faceX - s * 0.02,
                tireR + Math.sin(a1) * tireR * 0.16,
                zw + Math.cos(a1) * tireR * 0.16,
              );
              const p2 = new T.Vector3(
                faceX + s * 0.04,
                tireR + Math.sin(a2) * spokeR,
                zw + Math.cos(a2) * spokeR,
              );
              asm.tube(p1, p2, 0.032, 0.023, 6, spokeColor, spokeFinish);
            }
          }
        } else if (spec.wheelStyle === "mesh") {
          for (let j = 0; j < 7; j++) {
            const ang = (j * Math.PI * 2) / 7;
            const p1 = new T.Vector3(
              faceX - s * 0.02,
              tireR + Math.sin(ang) * tireR * 0.15,
              zw + Math.cos(ang) * tireR * 0.15,
            );
            const p2 = new T.Vector3(
              faceX + s * 0.04,
              tireR + Math.sin(ang) * spokeR,
              zw + Math.cos(ang) * spokeR,
            );
            asm.tube(p1, p2, 0.04, 0.028, 6, spokeColor, spokeFinish);
          }
        } else if (spec.wheelStyle === "offroad") {
          for (let j = 0; j < 6; j++) {
            const ang = (j * Math.PI * 2) / 6;
            const p1 = new T.Vector3(
              faceX - s * 0.02,
              tireR + Math.sin(ang) * tireR * 0.18,
              zw + Math.cos(ang) * tireR * 0.18,
            );
            const p2 = new T.Vector3(
              faceX + s * 0.04,
              tireR + Math.sin(ang) * spokeR,
              zw + Math.cos(ang) * spokeR,
            );
            asm.tube(p1, p2, 0.062, 0.05, 6, spokeColor, spokeFinish);
          }
        } else {
          for (let j = 0; j < 10; j++) {
            const ang = (j * Math.PI * 2) / 10;
            const p1 = new T.Vector3(
              faceX,
              tireR + Math.sin(ang) * tireR * 0.18,
              zw + Math.cos(ang) * tireR * 0.18,
            );
            const p2 = new T.Vector3(
              faceX + s * 0.03,
              tireR + Math.sin(ang) * spokeR,
              zw + Math.cos(ang) * spokeR,
            );
            asm.tube(p1, p2, 0.025, 0.02, 5, CM.chrome, FINISH.chrome);
          }
        }

        // Center hub & painted center cap
        const hub = new T.CylinderGeometry(
          tireR * 0.17,
          tireR * 0.19,
          0.065,
          14,
        );
        hub.rotateZ(Math.PI / 2);
        asm.add(hub, CM.trimDark, FINISH.gunmetal, faceX + s * 0.01, tireR, zw);
        const cap = new T.CylinderGeometry(
          tireR * 0.095,
          tireR * 0.095,
          0.075,
          12,
        );
        cap.rotateZ(Math.PI / 2);
        asm.add(
          cap,
          spec.classic ? CM.chrome : paint,
          FINISH.paint,
          faceX + s * 0.025,
          tireR,
          zw,
        );
      }
    }
  }
  tireGeo.dispose();
  rimBarrelGeo?.dispose();

  // 5. Slender, flush-curved A / B / C pillars & window trim
  if (lod < 2) {
    const baseW = w * 0.81;
    const roofW = w * spec.tumblehome * 0.88;
    for (const s of [-1, 1]) {
      asm.box(
        s * (baseW + 0.015),
        h - 0.01,
        (f + r) * 0.5,
        0.04,
        0.045,
        r - f - 0.15,
        spec.classic ? CM.chrome : CM.trimDark,
        spec.classic ? FINISH.chrome : FINISH.trimDark,
      );
      asm.tube(
        new T.Vector3(s * (baseW - 0.03), h - 0.02, f + 0.05),
        new T.Vector3(s * (roofW - 0.01), H - 0.1, a + 0.02),
        0.055,
        0.05,
        8,
        paint,
        FINISH.paint,
      );
      const bZ = lerp(a, b, 0.48);
      asm.tube(
        new T.Vector3(s * (baseW - 0.02), h - 0.02, bZ),
        new T.Vector3(s * (roofW - 0.02), H - 0.11, bZ),
        0.04,
        0.036,
        6,
        CM.trimDark,
        FINISH.trimDark,
      );
      asm.tube(
        new T.Vector3(s * (baseW - 0.04), h - 0.02, r - 0.06),
        new T.Vector3(s * (roofW - 0.01), H - 0.1, b - 0.04),
        spec.fastback ? 0.08 : 0.068,
        0.058,
        8,
        paint,
        FINISH.paint,
      );
      asm.tube(
        new T.Vector3(s * (roofW - 0.01), H - 0.1, a + 0.02),
        new T.Vector3(s * (roofW - 0.01), H - 0.1, b - 0.04),
        0.042,
        0.042,
        6,
        paint,
        FINISH.paint,
      );
    }
  }

  // 6. Front Fascia — fitted tightly to exact nose profile with crisp automotive headlight housings
  const noseEnv = evaluateBodyProfile(id, -l * 0.975);
  const noseHalfW = noseEnv.planW;
  const noseTopY = noseEnv.beltY;
  const noseBotY = noseEnv.bottomCenterY;

  const grilleY = lerp(noseBotY, noseTopY, 0.42);
  const grilleH = Math.max(0.24, (noseTopY - noseBotY) * 0.44);
  const grilleW = noseHalfW * (spec.classic ? 0.72 : 0.88);

  // Recessed radiator intake grille flush in front nose
  asm.box(0, grilleY, -l + 0.01, grilleW, grilleH, 0.12, "#0d1015", FINISH.trimDark);
  const gRimC = spec.classic || id === "cm4" ? CM.chrome : CM.gunmetal;
  const gRimF = spec.classic || id === "cm4" ? FINISH.chrome : FINISH.gunmetal;
  asm.box(0, grilleY + grilleH * 0.5, -l - 0.045, grilleW + 0.04, 0.03, 0.04, gRimC, gRimF);
  asm.box(0, grilleY - grilleH * 0.5, -l - 0.045, grilleW + 0.04, 0.03, 0.04, gRimC, gRimF);
  for (const s of [-1, 1]) {
    asm.box(s * (grilleW * 0.5 + 0.01), grilleY, -l - 0.045, 0.03, grilleH + 0.03, 0.04, gRimC, gRimF);
  }
  if (lod === 0) {
    if (spec.classic) {
      for (let j = -4; j <= 4; j++) {
        asm.box(j * (grilleW / 10), grilleY, -l - 0.048, 0.022, grilleH - 0.03, 0.035, CM.chrome, FINISH.chrome);
      }
    } else {
      for (let j = -2; j <= 2; j++) {
        asm.box(0, grilleY + j * (grilleH * 0.18), -l - 0.04, grilleW - 0.06, 0.018, 0.035, CM.gunmetal, FINISH.gunmetal);
      }
    }
    const badge = new T.CylinderGeometry(0.068, 0.068, 0.035, 16);
    badge.rotateX(Math.PI / 2);
    asm.add(badge, CM.chrome, FINISH.chrome, 0, grilleY + grilleH * 0.08, -l - 0.058);
  }

  // Sculpted lower chin splitter — tapered strictly within noseHalfW!
  const chinY = noseBotY + 0.02;
  const chinW = noseHalfW * 1.48;
  asm.box(
    0,
    chinY,
    -l + 0.06,
    chinW,
    spec.classic ? 0.13 : 0.075,
    0.34,
    spec.classic ? CM.chrome : CM.trimDark,
    spec.classic ? FINISH.chrome : FINISH.carbon,
  );

  // Integrated Recessed Headlight Assemblies — cleanly seated flush on curved nose corners!
  const hlY = lerp(grilleY, noseTopY, 0.64);
  const hlX = noseHalfW * 0.63;
  const hlW = noseHalfW * 0.42;
  const hlZ = -l - 0.015;
  for (const s of [-1, 1]) {
    // Smoked dark-chrome housing bucket angled slightly back with nose sweep
    asm.box(s * hlX, hlY, hlZ + 0.025, hlW, 0.19, 0.11, "#11151d", FINISH.trimDark, -0.1, s * -0.1, 0);
    // Crisp brushed chrome lower & upper optic surround
    asm.box(s * hlX, hlY - 0.092, hlZ - 0.025, hlW * 0.96, 0.02, 0.035, CM.chrome, FINISH.chrome, -0.1, s * -0.1, 0);
    asm.box(s * hlX, hlY + 0.092, hlZ - 0.02, hlW * 0.96, 0.018, 0.035, CM.gunmetal, FINISH.gunmetal, -0.1, s * -0.1, 0);
    if (lod === 0) {
      // Twin circular projector reflector rings + glass optic lenses
      for (const offset of [-hlW * 0.24, hlW * 0.19]) {
        const ring = new T.TorusGeometry(0.062, 0.014, 6, 18);
        asm.add(
          ring,
          CM.chrome,
          FINISH.chrome,
          s * (hlX + offset),
          hlY + 0.008,
          hlZ - 0.032,
          -0.1,
          s * -0.1,
          0,
        );
        const lens = new T.SphereGeometry(0.052, 10, 8);
        lens.scale(1, 1, 0.42);
        asm.add(
          lens,
          "#2d4052",
          FINISH.lampLens,
          s * (hlX + offset),
          hlY + 0.008,
          hlZ - 0.028,
          -0.1,
          s * -0.1,
          0,
        );
      }
      // Amber turn-signal accent at outer corner
      asm.box(
        s * (hlX + hlW * 0.44),
        hlY + 0.005,
        hlZ - 0.01,
        0.052,
        0.13,
        0.05,
        "#c9721e",
        FINISH.lampLens,
        -0.1,
        s * -0.16,
        0,
      );
    }
  }

  // 7. Rear Fascia — fitted tightly to exact tail profile
  const tailEnv = evaluateBodyProfile(id, l * 0.985);
  const rearHalfW = tailEnv.planW;
  const tailY = lerp(tailEnv.bottomCenterY, tailEnv.beltY, 0.62);
  const diffY = tailEnv.bottomCenterY + 0.08;

  // Smoked full-width rear taillight cove panel
  asm.box(0, tailY, l - 0.02, rearHalfW * 1.56, 0.22, 0.12, "#13171f", FINISH.trimDark);
  asm.box(0, tailY + 0.115, l + 0.02, rearHalfW * 1.58, 0.022, 0.05, gRimC, gRimF);
  asm.box(0, tailY - 0.115, l + 0.02, rearHalfW * 1.58, 0.022, 0.05, gRimC, gRimF);

  // Integrated rear bumper valance & diffuser
  asm.box(0, diffY, l - 0.03, rearHalfW * 1.58, 0.22, 0.2, trim, trimFinish);

  if (lod === 0) {
    for (let j = -3; j <= 3; j++) {
      if (j === 0) continue;
      asm.box(j * 0.19, diffY - 0.03, l + 0.02, 0.03, 0.19, 0.24, CM.trimDark, FINISH.carbon);
    }
    // Recessed license plate alcove
    asm.box(0, lerp(diffY, tailY, 0.45), l + 0.035, 0.84, 0.28, 0.045, "#191c22", FINISH.trimDark);
    asm.box(0, lerp(diffY, tailY, 0.45), l + 0.055, 0.74, 0.2, 0.02, "#dcd5c5", FINISH.trimDark);

    // Thin-walled brushed stainless steel exhaust tips
    const pipes = spec.sport || id === "cm1" ? [-0.15, 0.15] : [0];
    for (const s of [-1, 1]) {
      for (const off of pipes) {
        const px = s * (rearHalfW * 0.56 + off);
        const outer = new T.CylinderGeometry(0.105, 0.105, 0.22, 16);
        outer.rotateX(Math.PI / 2);
        asm.add(outer, CM.exhaustSteel, FINISH.chrome, px, diffY - 0.02, l + 0.06);
        const bore = new T.CylinderGeometry(0.078, 0.078, 0.24, 12);
        bore.rotateX(Math.PI / 2);
        asm.add(bore, "#0d0f14", FINISH.trimDark, px, diffY - 0.02, l + 0.07);
      }
    }
  }

  // 8. Detailed Exterior Fixtures & Variant-Specific Signatures (LOD 0)
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mirZ = f + 0.46;
      const mirEnv = evaluateBodyProfile(id, mirZ);
      asm.tube(
        new T.Vector3(s * (mirEnv.planW * 0.88), mirEnv.beltY - 0.01, mirZ),
        new T.Vector3(s * (mirEnv.planW * 1.03), mirEnv.beltY + 0.14, mirZ + 0.05),
        0.038,
        0.028,
        6,
        CM.trimDark,
        FINISH.trimDark,
      );
      const cap = new T.SphereGeometry(1, 14, 10);
      cap.scale(0.22, 0.1, 0.14);
      asm.add(cap, paint, FINISH.paint, s * (mirEnv.planW * 1.07), mirEnv.beltY + 0.16, mirZ + 0.04);
      asm.box(s * (mirEnv.planW * 1.07), mirEnv.beltY + 0.155, mirZ + 0.15, 0.3, 0.13, 0.022, CM.chrome, FINISH.chrome);

      // Flush recessed door handles
      const handleZ = lerp(a, b, 0.54);
      const hEnv = evaluateBodyProfile(id, handleZ);
      asm.box(
        s * (hEnv.planW * 1.005),
        hEnv.beltY - 0.22,
        handleZ,
        0.035,
        0.05,
        0.32,
        spec.classic ? CM.chrome : CM.gunmetal,
        FINISH.chrome,
      );
    }

    // Supercar cm3: sculpted side intake scoops, rear louvers, swan-neck GT wing
    if (spec.sport) {
      for (const s of [-1, 1]) {
        const intakeZ = zRear - archR - 0.26;
        const inEnv = evaluateBodyProfile(id, intakeZ);
        asm.box(s * (inEnv.planW * 0.96), h * 0.64, intakeZ, 0.15, 0.38, 0.66, "#11141a", FINISH.carbon, 0, s * 0.12, 0);
        asm.box(s * 0.84, tailEnv.beltY + 0.22, l - 0.54, 0.06, 0.42, 0.2, CM.trimDark, FINISH.carbon, -0.18, 0, 0);
        asm.box(s * (rearHalfW * 0.84), tailEnv.beltY + 0.41, l - 0.52, 0.042, 0.24, 0.5, paint, FINISH.paint);
      }
      asm.box(0, tailEnv.beltY + 0.42, l - 0.52, rearHalfW * 1.68, 0.068, 0.42, CM.trimDark, FINISH.carbon, 0.08, 0, 0);
      for (let k = 0; k < 5; k++) {
        const lz = lerp(b + 0.25, l - 0.72, k / 4);
        asm.box(0, tailEnv.beltY + 0.03, lz, rearHalfW * 0.88, 0.028, 0.13, CM.trimDark, FINISH.carbon, 0.16, 0, 0);
      }
    }

    if (id === "cm1") {
      asm.box(0, tailEnv.beltY + 0.04, l - 0.2, rearHalfW * 1.5, 0.1, 0.24, paint, FINISH.paint, 0.22, 0, 0);
      for (const s of [-1, 1]) {
        asm.box(s * 0.48, h * 0.92, lerp(-l, f, 0.55), 0.32, 0.025, 0.56, CM.trimDark, FINISH.carbon, 0.12, 0, 0);
      }
    }

    if (id === "cm5") {
      asm.box(0, H - 0.05, b + 0.22, w * spec.tumblehome * 1.62, 0.09, 0.36, paint, FINISH.paint, 0.16, 0, 0);
      for (const s of [-1, 1]) {
        const pod = new T.CylinderGeometry(0.12, 0.11, 0.12, 14);
        pod.rotateX(Math.PI / 2);
        asm.add(pod, CM.trimDark, FINISH.trimDark, s * 0.35, grilleY + 0.04, -l - 0.04);
      }
    }

    if (spec.suv) {
      for (const s of [-1, 1]) {
        asm.box(s * (w * 0.66), H + 0.09, (a + b) * 0.5, 0.075, 0.13, b - a - 0.3, CM.gunmetal, FINISH.gunmetal);
      }
      for (let k = -2; k <= 2; k++) {
        asm.box(0, H + 0.12, (a + b) * 0.5 + k * ((b - a) * 0.18), w * 1.34, 0.05, 0.07, CM.gunmetal, FINISH.gunmetal);
      }
      const spare = buildTireGeo(tireR * 0.8, 0.38, 18);
      spare.rotateY(Math.PI / 2);
      asm.add(spare, CM.rubber, FINISH.rubber, 0, h * 0.84, l + 0.24);
      spare.dispose();
      asm.box(0, 0.46, -l + 0.08, noseHalfW * 1.12, 0.12, 0.32, CM.satinAlloy, FINISH.alloy, 0.3, 0, 0);
    }

    if (spec.taxi) {
      asm.box(0, H + 0.16, lerp(a, b, 0.35), 1.14, 0.26, 0.42, "#e6c77c", FINISH.lampLens);
      asm.box(0, H + 0.03, lerp(a, b, 0.35), 1.2, 0.055, 0.46, CM.trimDark, FINISH.trimDark);
    }

    if (spec.classic) {
      for (const s of [-1, 1]) {
        asm.box(s * (noseHalfW * 0.45), chinY + 0.04, -l - 0.09, 0.1, 0.3, 0.13, CM.chrome, FINISH.chrome);
        asm.box(s * (rearHalfW * 0.45), diffY + 0.04, l + 0.09, 0.1, 0.3, 0.13, CM.chrome, FINISH.chrome);
        asm.box(s * (rearHalfW * 0.84), tailEnv.beltY + 0.04, l - 0.8, 0.1, 0.22, 1.4, paint, FINISH.paint, 0.08, 0, 0);
        asm.box(s * (rearHalfW * 0.84), tailEnv.beltY + 0.14, l - 0.8, 0.05, 0.04, 1.42, CM.chrome, FINISH.chrome, 0.08, 0, 0);
      }
    }

    // 9. Sculpted Cockpit Interior
    const dashZ = lerp(f, a, 0.45);
    const cabinFloorY = h - 0.25;
    asm.box(0, h + 0.08, dashZ, w * 1.42, 0.22, 0.66, CM.trimDark, FINISH.leather);
    asm.box(0, cabinFloorY + 0.24, (a + b) * 0.5, 0.4, 0.32, b - a + 0.4, CM.trimDark, FINISH.leather);
    const driverX = -w * 0.34;
    asm.box(driverX, h + 0.21, dashZ + 0.08, 0.84, 0.22, 0.36, CM.trimDark, FINISH.leather);
    for (const dx of [-0.17, 0.17]) {
      const bezel = new T.TorusGeometry(0.105, 0.014, 6, 18);
      asm.add(bezel, CM.satinAlloy, FINISH.alloy, driverX + dx, h + 0.23, dashZ + 0.26);
      asm.box(driverX + dx, h + 0.23, dashZ + 0.245, 0.17, 0.17, 0.02, "#15232b", FINISH.glassDark);
    }
    const swZ = dashZ + 0.44;
    const swY = h + 0.25;
    const swRim = new T.TorusGeometry(0.31, 0.036, 8, 26);
    asm.add(swRim, CM.rubber, FINISH.leather, driverX, swY, swZ, -0.26, 0, 0);
    asm.box(driverX, swY, swZ, 0.56, 0.055, 0.045, CM.satinAlloy, FINISH.alloy, -0.26, 0, 0);
    asm.box(driverX, swY - 0.13, swZ + 0.03, 0.06, 0.24, 0.045, CM.satinAlloy, FINISH.alloy, -0.26, 0, 0);
    const swHub = new T.CylinderGeometry(0.095, 0.105, 0.085, 14);
    swHub.rotateX(Math.PI / 2 - 0.26);
    asm.add(swHub, CM.trimDark, FINISH.leather, driverX, swY, swZ);

    asm.box(0, h + 0.19, dashZ + 0.21, 0.54, 0.22, 0.055, "#162630", FINISH.glassDark, -0.18, 0, 0);
    asm.tube(
      new T.Vector3(0, cabinFloorY + 0.34, dashZ + 0.56),
      new T.Vector3(0, h + 0.03, dashZ + 0.62),
      0.026,
      0.02,
      6,
      CM.chrome,
      FINISH.chrome,
    );
    asm.add(new T.SphereGeometry(0.06, 10, 8), CM.leatherAccent, FINISH.leather, 0, h + 0.05, dashZ + 0.62);

    const seatZ = lerp(a, b, 0.52);
    const seatH = Math.min(0.84, (H - h) * 0.66);
    for (const s of [-1, 1]) {
      const sx = s * (w * 0.34);
      asm.box(sx, cabinFloorY + 0.25, seatZ - 0.16, 0.7, 0.2, 0.64, CM.leather, FINISH.leather);
      asm.box(sx, h + seatH * 0.3, seatZ + 0.12, 0.66, seatH, 0.2, CM.leather, FINISH.leather, -0.18, 0, 0);
      for (const bs of [-1, 1]) {
        asm.box(sx + bs * 0.33, h + seatH * 0.26, seatZ + 0.06, 0.13, seatH * 0.84, 0.28, CM.leatherAccent, FINISH.leather, -0.18, 0, 0);
      }
      asm.box(sx, h + seatH * 0.84, seatZ + 0.16, 0.42, 0.24, 0.17, CM.leatherAccent, FINISH.leather, -0.1, 0, 0);
    }

    asm.box(0, H - 0.28, a + 0.12, 0.34, 0.09, 0.055, CM.trimDark, FINISH.trimDark);
  }

  return asm.merge();
}
