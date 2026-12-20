import * as T from "three";
import {
  MAT,
  paintSlotForFinish,
  type PaintFinishMode,
} from "../automotiveMaterials";
import {
  CarAssembler,
  addAutomotiveWheelPair,
  addCockpitInterior,
  addContouredVerticalShutline,
  addFuelCap,
  addGlassPerimeterGasket,
  addLicensePlate,
  addNorthstarBadge,
  addPolarWheelArchFender,
  addUnderbodyExhaust,
  addWindshieldWipers,
  buildGridPatch,
  clamp,
  lerp,
  smoothstep,
  type Vec3,
} from "../autoGeometry";

/**
 * Hero Benchmark Vehicle: Comet GT (cm1)
 * Family: Classic Japanese / European Grand Touring Coupe
 *
 * Hard-surface panel architecture:
 * - Separate stamped hood with recessed shutlines & subtle power bulge
 * - Watertight polar/radial front fenders & rear haunches with rolled wheel-arch lips
 * - Sculpted doors with shoulder crease, lower scallop, tucked rocker panels & fine shutlines
 * - Contoured coupe greenhouse with wide solid painted C-pillar sail panels
 * - Structured front & rear bumpers with recessed grille, fog ducts & diffuser
 * - Deep recessed dual-projector headlight pockets behind flush optical lenses
 * - Hollow cockpit interior with leather/fabric seats & zero clipping
 */

export interface VehicleLightRig {
  headlights: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    style:
      | "twinRound"
      | "angularBlade"
      | "rectClassic"
      | "rallyRound"
      | "suvRound"
      | "quadChrome";
    yaw?: number;
    pitch?: number;
  }>;
  taillights: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    style:
      | "twinBar"
      | "supercarLed"
      | "rectSedan"
      | "hatchBlock"
      | "suvVertical"
      | "finRocket";
  }>;
  beamOrigin: [number, number, number];
}

// Comet GT master dimensional blueprint (within collision envelope w=2.06, l=4.85)
const W = 2.04;
const L = 4.82;
const Z_FRONT_AXLE = -2.96;
const Z_REAR_AXLE = 2.86;
const TIRE_R = 0.72;
const ARCH_R = 0.8;
const SILL_Y = 0.34;

// Longitudinal panel seam stations
const Z_NOSE = -L;
const Z_BUMPER_SEAM = -3.96;
const Z_DOOR_FRONT = -1.72;
const Z_DOOR_REAR = 1.44;
const Z_REAR_BUMPER_SEAM = 4.38;
const Z_TAIL = L;

// Greenhouse stations
const Z_WS_BASE = -1.68;
const Z_WS_TOP = -0.32;
const Z_ROOF_REAR = 1.48;
const Z_REAR_GLASS_BASE = 3.38;
const ROOF_Y = 2.74;

/** Beltline height along Z — maintains clean painted fender brow over front & rear wheels */
function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    // Gentle linear slope across hood with confident painted clearance over front wheel arch
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    const base = lerp(1.36, 1.69, Math.pow(t, 0.65));
    const frontBrow =
      0.065 * Math.exp(-Math.pow((z - Z_FRONT_AXLE) / 0.85, 2));
    return base + frontBrow;
  }
  if (z <= Z_REAR_GLASS_BASE) {
    const t = (z - Z_WS_BASE) / (Z_REAR_GLASS_BASE - Z_WS_BASE);
    return lerp(1.69, 1.76, smoothstep(0, 1, t));
  }
  const t = clamp((z - Z_REAR_GLASS_BASE) / (Z_TAIL - Z_REAR_GLASS_BASE), 0, 1);
  return lerp(1.76, 1.65, t);
}

/** Plan-view outer body half-width along Z with subtle front taper and muscular rear haunch */
function planHalfW(z: number): number {
  const frontTaper = lerp(0.88, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.5, z));
  const rearTaper = lerp(1.0, 0.91, smoothstep(Z_REAR_AXLE + 0.5, Z_TAIL, z));
  let x = W * frontTaper * rearTaper;
  const rearHip = Math.exp(-Math.pow((z - Z_REAR_AXLE) / 1.35, 2));
  x += 0.055 * rearHip;
  return x;
}

/**
 * Exact 3D flank X coordinate as a function of (z, y).
 * Shared by polar fenders, doors, and bumpers so every panel aligns flush.
 */
function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);

  if (v < 0.19) {
    return baseW * lerp(0.91, 0.985, v / 0.19);
  }
  if (v < 0.72) {
    const k = (v - 0.19) / 0.53;
    return baseW * (0.985 + 0.022 * Math.sin(k * Math.PI));
  }
  const k = (v - 0.72) / 0.28;
  return baseW * lerp(0.988, 0.908, k * k * 0.38 + k * 0.62);
}

/** Hood / deck centerline crown height */
function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const hoodHalfW = planHalfW(z) * 0.75;
  const u = clamp(xAbs / Math.max(0.2, hoodHalfW), 0, 1);
  const baseCrown = 0.055 * (1 - u * u);
  const powerBulge =
    0.036 *
    smoothstep(0.58, 0.22, u) *
    smoothstep(Z_NOSE + 0.4, Z_NOSE + 1.35, z) *
    smoothstep(Z_WS_BASE + 0.08, Z_WS_BASE - 0.55, z);
  return bY + baseCrown + powerBulge;
}

/** Greenhouse side profile at height fraction t in [0..1] (0=beltline, 1=roof rail) */
function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.87;
  const roof =
    1.42 *
    lerp(0.95, 1.0, smoothstep(Z_WS_TOP - 0.2, 0.3, z)) *
    lerp(1.0, 0.94, smoothstep(0.6, Z_ROOF_REAR + 0.2, z));
  return lerp(base, roof, Math.pow(t, 0.94)) + 0.028 * Math.sin(t * Math.PI);
}

export function getCometGTLightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.12);
  return {
    headlights: [
      {
        x: noseW * 0.64,
        y: 1.13,
        z: Z_NOSE + 0.14,
        w: 0.64,
        h: 0.22,
        style: "twinRound",
        yaw: -0.08,
      },
      {
        x: -noseW * 0.64,
        y: 1.13,
        z: Z_NOSE + 0.14,
        w: 0.64,
        h: 0.22,
        style: "twinRound",
        yaw: 0.08,
      },
    ],
    taillights: [
      {
        x: 0,
        y: 1.32,
        z: Z_TAIL - 0.035,
        w: planHalfW(Z_TAIL - 0.1) * 1.56,
        h: 0.19,
        style: "twinBar",
      },
    ],
    beamOrigin: [noseW * 0.64, 1.13, Z_NOSE - 0.06],
  };
}

export function buildCometGTGlass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.03;

  // 1. Contoured Front Windshield
  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4;
    const y = lerp(beltY(Z_WS_BASE) + 0.01, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_WS_BASE + 0.04, Z_WS_TOP + 0.02, t);
    const halfW = cabinSideX(zBase, t) - 0.08;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * halfW;
      const zCurve = zBase - 0.1 * (1 - u * u);
      const yCrown = 0.035 * t * (1 - u * u);
      row.push([x, y + yCrown, zCurve]);
    }
    wsGrid.push(row);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  // 2. Contoured Fastback Rear Window (framed between solid C-pillar sail panels)
  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4;
    const y = lerp(beltY(Z_REAR_GLASS_BASE) + 0.02, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_REAR_GLASS_BASE - 0.06, Z_ROOF_REAR - 0.01, t);
    const halfW = cabinSideX(zBase, t) - lerp(0.32, 0.13, t);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * halfW;
      const zCurve = zBase + 0.075 * (1 - u * u);
      const yCrown = 0.04 * (1 - u * u);
      row.push([x, y + yCrown, zCurve]);
    }
    rwGrid.push(row);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  // 3. Side Windows (Left & Right)
  const sideZBot = [Z_WS_BASE + 0.14, 0.28, 1.38, 2.38];
  const sideZTop = [Z_WS_TOP + 0.12, 0.28, 1.18, 1.48];
  for (const s of [1, -1]) {
    const sg: Vec3[][] = [];
    for (let r = 0; r <= 3; r++) {
      const t = r / 3;
      const row: Vec3[] = [];
      for (let c = 0; c < sideZBot.length; c++) {
        const z = lerp(sideZBot[c], sideZTop[c], t);
        const y = lerp(beltY(z) + 0.02, ROOF_Y - 0.08, t);
        const x = s * (cabinSideX(z, t) - inset);
        row.push([x, y, z]);
      }
      sg.push(row);
    }
    parts.push(buildGridPatch(sg, 45, s < 0));
  }

  return mergeSimpleGeos(parts);
}

/** Flush transparent polycarbonate cover lenses sealing front headlights AND rear taillight cove */
export function buildCometGTLampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.12);
  for (const s of [1, -1]) {
    const cx = s * noseW * 0.64;
    const g = new T.BoxGeometry(0.68, 0.23, 0.024);
    g.rotateY(s * -0.08);
    g.rotateX(-0.07);
    g.translate(cx, 1.13, Z_NOSE + 0.055);
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  // Smoked flush clear rear tail cluster lens cover
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rearLens = new T.BoxGeometry(tailW * 1.66, 0.23, 0.02);
  rearLens.translate(0, 1.32, Z_TAIL - 0.002);
  parts.push(rearLens.toNonIndexed());
  rearLens.dispose();
  return mergeSimpleGeos(parts);
}

function mergeSimpleGeos(geos: T.BufferGeometry[]): T.BufferGeometry {
  let total = 0;
  for (const g of geos) total += g.getAttribute("position").count;
  const pos = new Float32Array(total * 3);
  const norm = new Float32Array(total * 3);
  let off = 0;
  for (const g of geos) {
    if (!g.hasAttribute("normal")) g.computeVertexNormals();
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    pos.set(p.array as Float32Array, off * 3);
    norm.set(n.array as Float32Array, off * 3);
    off += p.count;
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.BufferAttribute(norm, 3));
  return out;
}

export function buildCometGT(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const trimDark = "#1c2026";
  const gunmetal = "#3c434d";
  const silver = "#aeb6be";

  // =========================================================================
  // 1. WATERTIGHT POLAR FRONT FENDERS & REAR QUARTER HAUNCHES
  // =========================================================================
  addPolarWheelArchFender(asm, {
    zStart: Z_BUMPER_SEAM + 0.004,
    zEnd: Z_DOOR_FRONT - 0.005,
    zWheel: Z_FRONT_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "flared",
    flareOut: 0.055,
    flareBand: 0.13,
    wellDepth: 0.56,
    paintColor: paint,
    paintSlot: bodySlot,
    lod,
  });

  addPolarWheelArchFender(asm, {
    zStart: Z_DOOR_REAR + 0.005,
    zEnd: Z_REAR_BUMPER_SEAM - 0.004,
    zWheel: Z_REAR_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "flared",
    flareOut: 0.068,
    flareBand: 0.145,
    wellDepth: 0.6,
    paintColor: paint,
    paintSlot: bodySlot,
    lod,
  });

  // =========================================================================
  // 2. UPPER FENDER TOP SHOULDERS (flush with nose tip & hood shutline!)
  // =========================================================================
  const frontShoulderZ = [
    Z_NOSE + 0.1,
    Z_BUMPER_SEAM,
    Z_FRONT_AXLE - 0.5,
    Z_FRONT_AXLE,
    Z_FRONT_AXLE + 0.55,
    Z_DOOR_FRONT,
  ];
  const fTopGrid: Vec3[][] = [];
  for (const z of frontShoulderZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.752;
    const xMid = lerp(xOut, xIn, 0.5);
    const noseDip = z < Z_NOSE + 0.16 ? -0.08 : 0;
    fTopGrid.push([
      [xOut, bY + noseDip, z],
      [xMid, bY + 0.02 + noseDip, z],
      [xIn, hoodSurfaceY(xIn, z) + noseDip, z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 28,
    flip: true,
  });

  // Rear quarter upper deck shoulder
  const rearShoulderZ = [
    Z_DOOR_REAR,
    2.1,
    Z_REAR_AXLE,
    Z_REAR_GLASS_BASE,
    3.92,
    Z_REAR_BUMPER_SEAM,
    Z_TAIL - 0.08,
  ];
  const rTopGrid: Vec3[][] = [];
  for (const z of rearShoulderZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn =
      z < Z_REAR_GLASS_BASE ? cabinSideX(z, 0) - 0.03 : planHalfW(z) * 0.72;
    const xMid = lerp(xOut, xIn, 0.5);
    rTopGrid.push([
      [xOut, bY, z],
      [xMid, bY + 0.022, z],
      [xIn, bY + 0.032, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 28,
    flip: true,
  });

  // =========================================================================
  // 3. DEFINED STAMPED HOOD / BONNET PANEL WITH FINE RECESSED SHUTLINES
  // =========================================================================
  const hoodZ = [
    Z_NOSE + 0.1,
    -4.38,
    Z_BUMPER_SEAM,
    -3.3,
    -2.55,
    Z_WS_BASE - 0.04,
  ];
  const hoodGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    // Crisp 1.0cm shutline gap between hood edge (0.744) and fender edge (0.752)
    const maxW = planHalfW(z) * 0.744;
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      const x = u * maxW;
      const noseDip = z < Z_NOSE + 0.16 ? -0.08 : 0;
      row.push([x, hoodSurfaceY(Math.abs(x), z) + noseDip, z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  // Recessed dark shutline trough tucked strictly UNDER the hood-to-fender gap
  for (const s of [1, -1]) {
    const gapPts: Vec3[][] = [];
    for (const z of hoodZ) {
      const xOuter = s * (planHalfW(z) * 0.758);
      const xInner = s * (planHalfW(z) * 0.734);
      const noseDip = z < Z_NOSE + 0.16 ? -0.08 : 0;
      const y = hoodSurfaceY(Math.abs(xInner), z) - 0.018 + noseDip;
      gapPts.push([
        [xInner, y, z],
        [xOuter, y, z],
      ]);
    }
    asm.patch(gapPts, "#0c0f14", MAT.PANEL_GAP, {
      creaseDeg: null,
      flip: s < 0,
    });
  }

  // Sleek flush recessed hood extractor slats (angled cleanly to hood slope)
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const vz = -2.88;
      const vy = hoodSurfaceY(0.56, vz) - 0.006;
      const slope = -0.105;
      asm.box(s * 0.56, vy, vz, 0.34, 0.016, 0.5, "#11141a", MAT.PANEL_GAP, slope, 0, 0);
      for (let k = -1; k <= 1; k++) {
        asm.box(
          s * 0.56,
          vy + 0.008,
          vz + k * 0.125,
          0.3,
          0.009,
          0.04,
          trimDark,
          MAT.PLASTIC,
          slope - 0.14,
          0,
          0,
        );
      }
    }
  }

  // Recessed Matte Black Wiper Cowl & Articulated Windshield Wipers
  asm.box(
    0,
    beltY(Z_WS_BASE) - 0.01,
    Z_WS_BASE - 0.02,
    planHalfW(Z_WS_BASE) * 1.58,
    0.055,
    0.2,
    trimDark,
    MAT.PLASTIC,
  );
  if (lod === 0) {
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.015, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0));
  }

  // =========================================================================
  // 4. SCULPTED SIDE DOORS, CHARACTER CREASES, ROCKER PANELS & FINE SHUTLINES
  // =========================================================================
  const doorZ = [
    Z_DOOR_FRONT + 0.005,
    -0.8,
    0.0,
    0.75,
    Z_DOOR_REAR - 0.005,
  ];
  const doorV = [0.0, 0.19, 0.34, 0.52, 0.72, 0.88, 1.0];
  const doorGrid: Vec3[][] = [];
  for (let ri = 0; ri < doorV.length; ri++) {
    const v = doorV[ri];
    const row: Vec3[] = [];
    for (const z of doorZ) {
      const bY = beltY(z);
      const y = lerp(SILL_Y, bY, v);
      let x = flankX(z, y);
      // Intentional horizontal lower body scallop (catches crisp studio highlight!)
      if (v > 0.25 && v < 0.45) {
        x -= 0.032 * Math.sin(((v - 0.25) / 0.2) * Math.PI);
      }
      row.push([x, y, z]);
    }
    doorGrid.push(row);
  }
  asm.patch(doorGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 24,
    flip: false,
  });

  // Upper door shoulder sill strip bridging flank top to window base
  const doorTopGrid: Vec3[][] = [];
  for (const z of doorZ) {
    const bY = beltY(z);
    doorTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0), bY + 0.014, z],
    ]);
  }
  asm.patch(doorTopGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 28,
    flip: true,
  });

  // Contoured recessed vertical door & bumper shutlines (fine 1cm stamped seams)
  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_REAR, SILL_Y, beltY(Z_DOOR_REAR), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);

  for (const s of [1, -1]) {
    // Lower matte textured rocker side-skirt blade with subtle undercut
    const skirtLen = Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02;
    asm.chamferBox(
      s * (W * 0.895),
      SILL_Y + 0.025,
      (Z_FRONT_AXLE + Z_REAR_AXLE) * 0.5,
      0.16,
      0.1,
      skirtLen,
      0.016,
      trimDark,
      MAT.PLASTIC,
    );
    // Black rubber window-belt weatherstripping along door sill
    asm.box(
      s * (cabinSideX(0, 0) + 0.004),
      beltY(0) + 0.018,
      (Z_WS_BASE + Z_REAR_GLASS_BASE) * 0.48,
      0.036,
      0.034,
      Z_REAR_GLASS_BASE - Z_WS_BASE - 0.28,
      "#171a20",
      MAT.RUBBER,
    );
  }

  // Solid dark underbody chassis pan
  asm.box(0, SILL_Y + 0.05, 0, W * 1.6, 0.1, L * 1.82, "#13161b", MAT.PANEL_GAP);

  // =========================================================================
  // 5. STRUCTURED FRONT BUMPER, RECESSED GRILLE & RECESSED HEADLIGHT POCKETS
  // =========================================================================
  const noseW = planHalfW(Z_NOSE + 0.1);

  // Front corner bumper wraps (stitching front fender leading edge to nose fascia)
  const fCornerZ = [Z_NOSE + 0.08, Z_NOSE + 0.24, -4.35, Z_BUMPER_SEAM - 0.006];
  const fCornerV = [0.0, 0.25, 0.55, 0.78, 1.0];
  const fWrapGrid: Vec3[][] = [];
  for (const v of fCornerV) {
    const row: Vec3[] = [];
    for (const z of fCornerZ) {
      const bY = beltY(z);
      const noseDip = z < Z_NOSE + 0.16 ? -0.08 * v : 0;
      const y = lerp(SILL_Y + 0.03, bY, v) + noseDip;
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 26,
    flip: false,
  });

  // Outer painted front fender cheek sealing cleanly outside each headlight pocket
  for (const s of [-1, 1]) {
    asm.chamferBox(
      s * (noseW * 0.905),
      1.13,
      Z_NOSE + 0.17,
      0.18,
      0.27,
      0.22,
      0.02,
      paint,
      bodySlot,
    );
  }

  // Structured Front Bumper Beam (horizontal step ledge at y = 0.90)
  const bumperW = noseW * 1.92;
  // Upper nose bridge header between headlights (flush with hood nose tip)
  asm.chamferBox(
    0,
    1.16,
    Z_NOSE + 0.16,
    noseW * 0.7,
    0.3,
    0.24,
    0.024,
    paint,
    bodySlot,
  );
  // Crisp horizontal front bumper beam below headlights
  asm.chamferBox(
    0,
    0.9,
    Z_NOSE + 0.12,
    bumperW,
    0.17,
    0.34,
    0.026,
    paint,
    bodySlot,
  );
  // Lower bumper valance cheeks flanking central radiator intake
  for (const s of [-1, 1]) {
    asm.chamferBox(
      s * (noseW * 0.71),
      0.61,
      Z_NOSE + 0.16,
      noseW * 0.48,
      0.41,
      0.28,
      0.022,
      paint,
      bodySlot,
    );
    // Recessed side brake-cooling duct + round fog light
    asm.box(
      s * (noseW * 0.71),
      0.61,
      Z_NOSE + 0.06,
      noseW * 0.34,
      0.2,
      0.08,
      "#101318",
      MAT.PANEL_GAP,
    );
    if (lod === 0) {
      const fog = new T.CylinderGeometry(0.065, 0.065, 0.035, 14);
      fog.rotateX(Math.PI / 2);
      asm.add(
        fog,
        "#d8e0e6",
        MAT.LAMP_LENS,
        s * (noseW * 0.68),
        0.61,
        Z_NOSE + 0.035,
      );
      fog.dispose();
    }
  }
  // Matte textured plastic chin splitter lip
  asm.chamferBox(
    0,
    0.37,
    Z_NOSE + 0.14,
    bumperW * 0.96,
    0.075,
    0.42,
    0.016,
    trimDark,
    MAT.PLASTIC,
  );

  // Recessed central radiator grille cavity + horizontal matte louvers + upper GT slot
  const grilleW = noseW * 0.96;
  asm.box(0, 0.61, Z_NOSE + 0.15, grilleW, 0.38, 0.14, "#0d1015", MAT.PANEL_GAP);
  if (lod === 0) {
    for (let j = -2; j <= 2; j++) {
      asm.box(
        0,
        0.61 + j * 0.064,
        Z_NOSE + 0.085,
        grilleW - 0.04,
        0.02,
        0.05,
        gunmetal,
        MAT.PLASTIC,
      );
    }
    // Upper slim heritage intake slot between headlights + Northstar badge & front plate
    asm.box(0, 1.13, Z_NOSE + 0.055, noseW * 0.62, 0.13, 0.05, "#101318", MAT.PANEL_GAP);
    asm.box(0, 1.13, Z_NOSE + 0.032, noseW * 0.6, 0.018, 0.024, silver, MAT.CHROME);
    addNorthstarBadge(asm, 0, 1.25, Z_NOSE + 0.045, true, 0.058);
    addLicensePlate(asm, 0, 0.87, Z_NOSE - 0.045, true);
  }

  // Deep Recessed Headlight Pockets (backing seated BEHIND reflectors & emissives!)
  for (const s of [-1, 1]) {
    const hx = s * noseW * 0.64;
    const hy = 1.13;
    // Recessed dark housing backing wall at Z_NOSE + 0.22
    asm.box(hx, hy, Z_NOSE + 0.22, 0.68, 0.23, 0.08, "#10141b", MAT.PANEL_GAP, -0.07, s * -0.08, 0);
    // Top, bottom, inner & outer pocket side walls forming a true 3D recessed nacelle
    asm.box(hx, hy + 0.122, Z_NOSE + 0.14, 0.7, 0.022, 0.18, trimDark, MAT.PLASTIC, -0.07, s * -0.08, 0);
    asm.box(hx, hy - 0.122, Z_NOSE + 0.14, 0.7, 0.022, 0.18, gunmetal, MAT.ALUMINUM, -0.07, s * -0.08, 0);
    asm.box(hx - s * 0.34, hy, Z_NOSE + 0.14, 0.026, 0.24, 0.18, trimDark, MAT.PLASTIC, -0.07, s * -0.08, 0);
    asm.box(hx + s * 0.34, hy, Z_NOSE + 0.14, 0.026, 0.24, 0.18, trimDark, MAT.PLASTIC, -0.07, s * -0.08, 0);

    if (lod === 0) {
      // Twin recessed chrome parabolic reflector rings cleanly visible in front of dark backing!
      for (const off of [-0.14, 0.11]) {
        const ring = new T.TorusGeometry(0.068, 0.014, 8, 18);
        asm.add(
          ring,
          "#d2d8de",
          MAT.CHROME,
          hx + s * off,
          hy,
          Z_NOSE + 0.125,
          -0.07,
          s * -0.08,
          0,
        );
        ring.dispose();
        const bowl = new T.CylinderGeometry(0.076, 0.048, 0.06, 16);
        bowl.rotateX(Math.PI / 2);
        asm.add(
          bowl,
          "#c0c8d0",
          MAT.CHROME,
          hx + s * off,
          hy,
          Z_NOSE + 0.155,
          -0.07,
          s * -0.08,
          0,
        );
        bowl.dispose();
      }
      // Crisp amber corner turn-signal lens at outer edge of recessed pocket
      asm.box(
        hx + s * 0.27,
        hy - 0.005,
        Z_NOSE + 0.105,
        0.085,
        0.16,
        0.045,
        "#cc6f1a",
        MAT.LAMP_LENS,
        -0.07,
        s * -0.1,
        0,
      );
    }
  }

  // =========================================================================
  // 6. PROPERLY CONSTRUCTED COUPE GREENHOUSE, SOLID C-PILLARS & ROOF PANEL
  // =========================================================================
  const roofZ = [Z_WS_TOP, 0.2, 0.85, Z_ROOF_REAR];
  const roofGrid: Vec3[][] = [];
  for (const z of roofZ) {
    const rw = cabinSideX(z, 1) - 0.05;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * rw;
      const crown =
        0.052 * (1 - u * u) +
        0.022 *
          Math.sin(
            clamp((z - Z_WS_TOP) / (Z_ROOF_REAR - Z_WS_TOP), 0, 1) * Math.PI,
          );
      row.push([x, ROOF_Y + crown, z]);
    }
    roofGrid.push(row);
  }
  asm.patch(roofGrid, paint, bodySlot, { creaseDeg: 28, flip: false });

  // Matte-dark fabric headliner underside
  asm.box(
    0,
    ROOF_Y - 0.03,
    (Z_WS_TOP + Z_ROOF_REAR) * 0.5,
    2.5,
    0.05,
    Z_ROOF_REAR - Z_WS_TOP - 0.06,
    "#1f2228",
    MAT.FABRIC,
  );

  // Roof side cant rails
  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    const xOut = cabinSideX(z, 0.94);
    const xIn = cabinSideX(z, 1) - 0.04;
    railGrid[0].push([xOut, ROOF_Y - 0.085, z]);
    railGrid[1].push([xIn, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 26,
    flip: false,
  });

  // Black rubber rain-gutter molding along roof panel seam
  for (const s of [1, -1]) {
    asm.box(
      s * (cabinSideX(0.5, 1) - 0.055),
      ROOF_Y + 0.012,
      (Z_WS_TOP + Z_ROOF_REAR) * 0.5,
      0.032,
      0.02,
      Z_ROOF_REAR - Z_WS_TOP,
      "#171a20",
      MAT.RUBBER,
    );
  }

  // Windshield & rear window headers trimmed flush inside cant rails + rubber weatherstrip gaskets!
  asm.chamferBox(
    0,
    ROOF_Y - 0.025,
    Z_WS_TOP - 0.01,
    cabinSideX(Z_WS_TOP, 1) * 1.88,
    0.088,
    0.13,
    0.022,
    paint,
    bodySlot,
  );
  asm.chamferBox(
    0,
    ROOF_Y - 0.025,
    Z_ROOF_REAR + 0.005,
    cabinSideX(Z_ROOF_REAR, 1) * 1.86,
    0.088,
    0.13,
    0.022,
    paint,
    bodySlot,
  );
  if (lod === 0) {
    // Crisp black rubber windshield & rear glass weatherstrip seals
    addGlassPerimeterGasket(
      asm,
      beltY(Z_WS_BASE) + 0.01,
      Z_WS_BASE + 0.04,
      cabinSideX(Z_WS_BASE, 0) - 0.08,
      ROOF_Y - 0.065,
      Z_WS_TOP + 0.01,
      cabinSideX(Z_WS_TOP, 1) - 0.08,
    );
    addGlassPerimeterGasket(
      asm,
      beltY(Z_REAR_GLASS_BASE) + 0.02,
      Z_REAR_GLASS_BASE - 0.05,
      cabinSideX(Z_REAR_GLASS_BASE, 0) - 0.3,
      ROOF_Y - 0.065,
      Z_ROOF_REAR - 0.01,
      cabinSideX(Z_ROOF_REAR, 1) - 0.13,
    );
  }

  // Solid sculpted A-pillar beams (mirrored symmetrically left & right)
  asm.pillar(
    [cabinSideX(Z_WS_BASE, 0) - 0.03, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE + 0.04],
    [cabinSideX(Z_WS_TOP, 1) - 0.035, ROOF_Y - 0.02, Z_WS_TOP + 0.02],
    0.095,
    0.105,
    paint,
    bodySlot,
    true,
  );

  // Matte-black flush B-pillars
  asm.pillar(
    [cabinSideX(0.32, 0) - 0.02, beltY(0.32) + 0.01, 0.32],
    [cabinSideX(0.32, 1) - 0.03, ROOF_Y - 0.07, 0.32],
    0.052,
    0.105,
    "#181b21",
    MAT.PLASTIC,
    true,
  );

  // WIDE SOLID SCULPTED C-PILLAR SAIL PANELS (stitched flush to roof & rear glass!)
  const cPillarGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const zFrontEdge = lerp(2.38, Z_ROOF_REAR - 0.16, t);
    const zRearEdge = lerp(Z_REAR_GLASS_BASE + 0.02, Z_ROOF_REAR + 0.03, t);
    const y = lerp(beltY(zRearEdge), ROOF_Y - 0.015, t);
    const xFront = cabinSideX(zFrontEdge, t);
    const xRear = cabinSideX(zRearEdge, t);
    const xInnerRear = xRear - lerp(0.33, 0.13, t);
    cPillarGrid.push([
      [xFront, y, zFrontEdge],
      [xRear + 0.01, y, lerp(zFrontEdge, zRearEdge, 0.65)],
      [xInnerRear, y + 0.022, zRearEdge],
    ]);
  }
  asm.patch(cPillarGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 28,
    flip: false,
  });

  // =========================================================================
  // 7. REAR DECKLID, DUCKTAIL SPOILER, SMOKED TAIL COVE & REAR BUMPER
  // =========================================================================
  const tailW = planHalfW(Z_TAIL - 0.08);

  // Rear quarter bumper corner wrap
  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.25, 0.58, 0.82, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.006, 4.58, Z_TAIL - 0.06]) {
      const bY = beltY(z);
      const y = lerp(SILL_Y + 0.08, bY, v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, {
    mirrorX: true,
    creaseDeg: 26,
    flip: false,
  });

  // Separate Rear Trunk Decklid Panel with fine recessed shutline
  const deckZ = [Z_REAR_GLASS_BASE, 3.85, 4.35, Z_TAIL - 0.1];
  const deckGrid: Vec3[][] = [];
  for (const z of deckZ) {
    const dw = planHalfW(z) * 0.708;
    const bY = beltY(z);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * dw;
      row.push([x, bY + 0.042 * (1 - u * u), z]);
    }
    deckGrid.push(row);
  }
  asm.patch(deckGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  // Integrated sculpted GT ducktail lip spoiler
  asm.chamferBox(
    0,
    beltY(Z_TAIL - 0.14) + 0.08,
    Z_TAIL - 0.18,
    tailW * 1.66,
    0.115,
    0.25,
    0.022,
    paint,
    bodySlot,
    0.26,
    0,
    0,
  );

  // Upper rear vertical fascia panel surrounding smoked taillight cove
  asm.chamferBox(
    0,
    1.36,
    Z_TAIL - 0.15,
    tailW * 1.88,
    0.54,
    0.22,
    0.024,
    paint,
    bodySlot,
  );
  // Recessed dark smoked taillight backing (seated cleanly behind glowing tail bars!)
  asm.box(0, 1.32, Z_TAIL - 0.08, tailW * 1.68, 0.24, 0.08, "#10141a", MAT.PANEL_GAP);
  asm.box(0, 1.45, Z_TAIL - 0.045, tailW * 1.7, 0.02, 0.07, gunmetal, MAT.ALUMINUM);
  asm.box(0, 1.19, Z_TAIL - 0.045, tailW * 1.7, 0.02, 0.07, gunmetal, MAT.ALUMINUM);

  // Structured Rear Bumper with horizontal step shelf & recessed license alcove
  asm.chamferBox(
    0,
    0.86,
    Z_TAIL - 0.11,
    tailW * 1.94,
    0.37,
    0.34,
    0.028,
    paint,
    bodySlot,
  );
  // Molded recessed rear license plate & subtle rear Northstar badge
  addLicensePlate(asm, 0, 0.87, Z_TAIL + 0.045, false);
  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.32, Z_TAIL - 0.015, false, 0.05);
    addFuelCap(asm, -1, flankX(2.2, 1.46), 1.46, 2.2, paint, bodySlot, false);
  }

  // Textured matte plastic lower rear diffuser, aero strakes & connected underbody quad exhausts
  asm.chamferBox(
    0,
    0.54,
    Z_TAIL - 0.14,
    tailW * 1.76,
    0.24,
    0.32,
    0.02,
    trimDark,
    MAT.PLASTIC,
  );
  if (lod === 0) {
    for (const dx of [-0.52, -0.26, 0.26, 0.52]) {
      asm.box(dx, 0.51, Z_TAIL - 0.04, 0.032, 0.18, 0.2, "#14171d", MAT.PLASTIC);
    }
    addUnderbodyExhaust(
      asm,
      Z_TAIL - 0.02,
      0.52,
      [-tailW * 0.58 - 0.14, -tailW * 0.58 + 0.14, tailW * 0.58 - 0.14, tailW * 0.58 + 0.14],
      0.086,
      false,
    );
  }

  // =========================================================================
  // 8. SCULPTED 5-SPOKE CONCAVE JDM WHEELS & BRAKES
  // =========================================================================
  const frontWheelX = planHalfW(Z_FRONT_AXLE) - 0.27;
  const rearWheelX = planHalfW(Z_REAR_AXLE) - 0.26;
  addAutomotiveWheelPair(asm, {
    x: frontWheelX,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.56,
    rimRatio: 0.69,
    design: "jdm5",
    rimColor: "#b4bcc4",
    caliperColor: "#9c261e",
    centerCapColor: "#242830",
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: rearWheelX,
    y: TIRE_R,
    z: Z_REAR_AXLE,
    tireR: TIRE_R,
    width: 0.6,
    rimRatio: 0.69,
    design: "jdm5",
    rimColor: "#b4bcc4",
    caliperColor: "#9c261e",
    centerCapColor: "#242830",
    lod,
  });

  // =========================================================================
  // 9. EXTERIOR FIXTURES & HOLLOW COCKPIT INTERIOR (LOD 0)
  // =========================================================================
  if (lod === 0) {
    for (const s of [-1, 1]) {
      // Aerodynamic side wing mirrors with clean tucked stalk at front door corner
      const mz = Z_WS_BASE + 0.34;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.pillar(
        [s * (mx - 0.06), mbY - 0.01, mz + 0.02],
        [s * (mx + 0.16), mbY + 0.12, mz + 0.05],
        0.048,
        0.065,
        trimDark,
        MAT.PLASTIC,
        false,
      );
      asm.chamferBox(
        s * (mx + 0.25),
        mbY + 0.15,
        mz + 0.04,
        0.34,
        0.155,
        0.19,
        0.038,
        paint,
        bodySlot,
        0,
        s * -0.14,
        0,
      );
      asm.box(
        s * (mx + 0.25),
        mbY + 0.145,
        mz + 0.13,
        0.26,
        0.11,
        0.02,
        "#cfd6dc",
        MAT.CHROME,
        0,
        s * -0.14,
        0,
      );

      // Flush recessed door handles
      const hz = 0.72;
      const hy = beltY(hz) - 0.24;
      const hx = flankX(hz, hy);
      asm.box(s * (hx - 0.008), hy, hz, 0.036, 0.064, 0.31, "#12151b", MAT.PANEL_GAP);
      asm.chamferBox(s * (hx + 0.01), hy, hz, 0.032, 0.044, 0.26, 0.008, trimDark, MAT.PLASTIC);
    }

    addCockpitInterior(asm, {
      w: W,
      floorY: SILL_Y + 0.12,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.42,
      seatZ: 0.28,
      rearWallZ: Z_DOOR_REAR + 0.6,
      leatherColor: "#4f3425",
      fabricColor: "#2c2f36",
      accentColor: "#8a5b3e",
    });
  } else {
    const gGlass = buildCometGTGlass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
