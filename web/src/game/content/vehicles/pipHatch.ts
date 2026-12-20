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
import type { VehicleLightRig } from "./cometGT";

/**
 * Pip Hatch (cm5)
 * Family: Compact Group-B Hot Hatchback
 *
 * Distinct architectural silhouette:
 * - Short, punchy, boxy two-box hatchback (L = 3.78 -> 7.56 total length)
 * - Long flat roof extending almost to rear bumper, steeply raked rear hatch
 *   flanked by wide sculpted painted C-pillars and topped by a chunky roof spoiler
 * - Boxed rally fender flares with matte-black lower textured ABS plastic cladding
 * - Iconic full-width black slatted rally grille with round headlights & twin inner rally spots
 * - Group-B 8-window turbofan rally dish wheels
 */

const W = 1.84;
const L = 3.78;
const Z_FRONT_AXLE = -2.24;
const Z_REAR_AXLE = 2.22;
const TIRE_R = 0.68;
const ARCH_R = 0.76;
const SILL_Y = 0.34;

const Z_NOSE = -L;
const Z_BUMPER_SEAM = -3.14;
const Z_DOOR_FRONT = -1.24;
const Z_DOOR_REAR = 1.18;
const Z_REAR_BUMPER_SEAM = 3.24;
const Z_TAIL = L;

// Classic two-box hot hatch greenhouse
const Z_WS_BASE = -1.26;
const Z_WS_TOP = -0.34;
const Z_ROOF_REAR = 2.58;
const Z_HATCH_BASE = 3.52;
const ROOF_Y = 2.86;

function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    return lerp(1.42, 1.66, Math.pow(t, 0.72));
  }
  return lerp(1.66, 1.72, clamp((z - Z_WS_BASE) / (Z_TAIL - Z_WS_BASE), 0, 1));
}

function planHalfW(z: number): number {
  const frontTaper = lerp(0.92, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.4, z));
  const rearTaper = lerp(1.0, 0.94, smoothstep(Z_REAR_AXLE + 0.45, Z_TAIL, z));
  return W * frontTaper * rearTaper;
}

function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);
  if (v < 0.18) return baseW * lerp(0.92, 0.99, v / 0.18);
  if (v < 0.8) return baseW * (0.99 + 0.015 * Math.sin(((v - 0.18) / 0.62) * Math.PI));
  return baseW * lerp(0.99, 0.93, (v - 0.8) / 0.2);
}

function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const hw = planHalfW(z) * 0.78;
  const u = clamp(xAbs / Math.max(0.2, hw), 0, 1);
  return bY + 0.04 * (1 - u * u);
}

function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.91;
  const roof = 1.48 * lerp(0.96, 1.0, smoothstep(Z_WS_TOP, 0.3, z)) *
    lerp(1.0, 0.95, smoothstep(1.6, Z_ROOF_REAR, z));
  return lerp(base, roof, Math.pow(t, 0.95)) + 0.018 * Math.sin(t * Math.PI);
}

export function getPipHatchLightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.1);
  return {
    headlights: [
      { x: noseW * 0.7, y: 1.16, z: Z_NOSE + 0.09, w: 0.36, h: 0.36, style: "rallyRound" },
      { x: -noseW * 0.7, y: 1.16, z: Z_NOSE + 0.09, w: 0.36, h: 0.36, style: "rallyRound" },
      // Iconic twin inner rally fog/driving spots in grille!
      { x: noseW * 0.28, y: 1.16, z: Z_NOSE + 0.07, w: 0.24, h: 0.24, style: "rallyRound" },
      { x: -noseW * 0.28, y: 1.16, z: Z_NOSE + 0.07, w: 0.24, h: 0.24, style: "rallyRound" },
    ],
    taillights: [
      { x: planHalfW(Z_TAIL - 0.1) * 0.66, y: 1.32, z: Z_TAIL - 0.03, w: 0.68, h: 0.3, style: "hatchBlock" },
      { x: -planHalfW(Z_TAIL - 0.1) * 0.66, y: 1.32, z: Z_TAIL - 0.03, w: 0.68, h: 0.3, style: "hatchBlock" },
    ],
    beamOrigin: [noseW * 0.68, 1.16, Z_NOSE - 0.06],
  };
}

function mergeSimple(geos: T.BufferGeometry[]): T.BufferGeometry {
  let total = 0;
  for (const g of geos) total += g.getAttribute("position").count;
  const pos = new Float32Array(total * 3);
  const norm = new Float32Array(total * 3);
  let off = 0;
  for (const g of geos) {
    if (!g.hasAttribute("normal")) g.computeVertexNormals();
    pos.set(g.getAttribute("position").array as Float32Array, off * 3);
    norm.set(g.getAttribute("normal").array as Float32Array, off * 3);
    off += g.getAttribute("position").count;
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.BufferAttribute(norm, 3));
  return out;
}

export function buildPipHatchGlass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.025;

  // Front upright hatchback windshield
  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const y = lerp(beltY(Z_WS_BASE) + 0.01, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_WS_BASE + 0.03, Z_WS_TOP + 0.02, t);
    const hw = cabinSideX(zBase, t) - 0.075;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, y + 0.03 * t * (1 - u * u), zBase - 0.07 * (1 - u * u)]);
    }
    wsGrid.push(row);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  // Steep rear hatch glass (nearly vertical tailgate!)
  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const y = lerp(beltY(Z_HATCH_BASE) + 0.04, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_HATCH_BASE - 0.03, Z_ROOF_REAR + 0.01, t);
    const hw = cabinSideX(zBase, t) - lerp(0.24, 0.14, t);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, y + 0.025 * (1 - u * u), zBase + 0.05 * (1 - u * u)]);
    }
    rwGrid.push(row);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  // Side windows (front door + rear quarter glass ahead of thick rally C-pillar)
  const sideZBot = [Z_WS_BASE + 0.12, 0.65, 2.55];
  const sideZTop = [Z_WS_TOP + 0.1, 0.65, Z_ROOF_REAR - 0.36];
  for (const s of [1, -1]) {
    const sg: Vec3[][] = [];
    for (let r = 0; r <= 3; r++) {
      const t = r / 3;
      const row: Vec3[] = [];
      for (let c = 0; c < sideZBot.length; c++) {
        const z = lerp(sideZBot[c], sideZTop[c], t);
        const y = lerp(beltY(z) + 0.02, ROOF_Y - 0.08, t);
        row.push([s * (cabinSideX(z, t) - inset), y, z]);
      }
      sg.push(row);
    }
    parts.push(buildGridPatch(sg, 45, s < 0));
  }

  return mergeSimple(parts);
}

/** Transparent optical cover glass over the 4 round rally headlamps & rear Euro tail clusters */
export function buildPipHatchLampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.1);
  for (const [rx, rRad] of [
    [noseW * 0.7, 0.165],
    [-noseW * 0.7, 0.165],
    [noseW * 0.28, 0.115],
    [-noseW * 0.28, 0.115],
  ]) {
    const lens = new T.CylinderGeometry(rRad, rRad, 0.024, 16);
    lens.rotateX(Math.PI / 2);
    lens.translate(rx, 1.16, Z_NOSE + 0.052);
    parts.push(lens.toNonIndexed());
    lens.dispose();
  }
  const tailW = planHalfW(Z_TAIL - 0.1);
  for (const s of [-1, 1]) {
    const rl = new T.BoxGeometry(0.7, 0.31, 0.02);
    rl.translate(s * (tailW * 0.66), 1.32, Z_TAIL - 0.002);
    parts.push(rl.toNonIndexed());
    rl.dispose();
  }
  return mergeSimple(parts);
}

export function buildPipHatch(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const cladding = "#1d2128";
  const gunmetal = "#3b424c";

  // 1. Boxed Group-B Rally Fender Flares with Matte Black Textured Cladding Lips!
  addPolarWheelArchFender(asm, {
    zStart: Z_BUMPER_SEAM + 0.004,
    zEnd: Z_DOOR_FRONT - 0.005,
    zWheel: Z_FRONT_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "boxed",
    flareOut: 0.075,
    flareBand: 0.135,
    wellDepth: 0.52,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: cladding,
    lipSlot: MAT.PLASTIC,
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
    archStyle: "boxed",
    flareOut: 0.082,
    flareBand: 0.145,
    wellDepth: 0.54,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: cladding,
    lipSlot: MAT.PLASTIC,
    lod,
  });

  // 2. Short Crisp Hood & Fender Shoulders
  const hoodZ = [Z_NOSE + 0.1, Z_BUMPER_SEAM, Z_FRONT_AXLE, Z_WS_BASE - 0.03];
  const fTopGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.775;
    fTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.018, z],
      [xIn, hoodSurfaceY(xIn, z), z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  const hoodGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const hw = planHalfW(z) * 0.76;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, hoodSurfaceY(Math.abs(u * hw), z), z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  for (const s of [1, -1]) {
    const gp: Vec3[][] = [];
    for (const z of hoodZ) {
      const y = hoodSurfaceY(planHalfW(z) * 0.76, z) - 0.02;
      gp.push([
        [s * planHalfW(z) * 0.745, y, z],
        [s * planHalfW(z) * 0.785, y, z],
      ]);
    }
    asm.patch(gp, "#0c0f14", MAT.PANEL_GAP, { creaseDeg: null, flip: s < 0 });
  }
  asm.box(0, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE - 0.01, planHalfW(Z_WS_BASE) * 1.64, 0.05, 0.16, cladding, MAT.PLASTIC);
  if (lod === 0) {
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.015, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0));
  }

  // 3. Compact Hot Hatch Doors & Chunky Black Side Cladding (fine 1cm panel seams)
  const doorZ = [Z_DOOR_FRONT + 0.005, 0.0, Z_DOOR_REAR - 0.005];
  const doorGrid: Vec3[][] = [];
  for (const v of [0.0, 0.2, 0.5, 0.8, 1.0]) {
    const row: Vec3[] = [];
    for (const z of doorZ) {
      const y = lerp(SILL_Y, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    doorGrid.push(row);
  }
  asm.patch(doorGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

  const doorTopGrid: Vec3[][] = [];
  for (const z of doorZ) {
    const bY = beltY(z);
    doorTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0), bY + 0.012, z],
    ]);
  }
  asm.patch(doorTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_REAR, SILL_Y, beltY(Z_DOOR_REAR), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);

  for (const s of [1, -1]) {
    // Chunky matte textured ABS rocker & mid-door rally molding
    const skirtLen = Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02;
    asm.chamferBox(s * (W * 0.96), SILL_Y + 0.06, 0, 0.16, 0.15, skirtLen, 0.018, cladding, MAT.PLASTIC);
    asm.chamferBox(s * (W * 0.992), 0.96, 0, 0.05, 0.085, Z_DOOR_REAR - Z_DOOR_FRONT - 0.06, 0.01, cladding, MAT.PLASTIC);
    // GTI red accent pinstripe along grille/side molding!
    asm.box(s * (W * 1.012), 0.96, 0, 0.018, 0.022, Z_DOOR_REAR - Z_DOOR_FRONT - 0.08, "#b52a22", MAT.PAINT_SATIN);
    // Rubber window sill seal
    asm.box(s * (cabinSideX(0.4, 0) + 0.005), beltY(0.4) + 0.02, 0.9, 0.036, 0.032, 3.8, "#171a20", MAT.RUBBER);
  }
  asm.box(0, SILL_Y + 0.05, 0, W * 1.6, 0.1, L * 1.84, "#13161b", MAT.PANEL_GAP);

  // 4. Iconic Golf GTI / Delta Rally Front Fascia: Black Slatted Grille + Quad Round Lamps
  const noseW = planHalfW(Z_NOSE + 0.1);
  const fWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.3, 0.68, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_NOSE + 0.08, -3.45, Z_BUMPER_SEAM - 0.006]) {
      const y = lerp(SILL_Y + 0.04, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Solid painted upper front nose header sealing hood lip cleanly onto the rally grille
  asm.chamferBox(0, 1.42, Z_NOSE + 0.16, noseW * 1.88, 0.12, 0.2, 0.018, paint, bodySlot);
  // Full-width recessed matte-black rally radiator grille panel
  asm.box(0, 1.16, Z_NOSE + 0.13, noseW * 1.82, 0.44, 0.12, "#12151b", MAT.PANEL_GAP);
  // Iconic red GTI-style pinstripe perimeter surround around grille!
  asm.box(0, 1.38, Z_NOSE + 0.07, noseW * 1.82, 0.028, 0.04, "#b52a22", MAT.PAINT_SATIN);
  asm.box(0, 0.94, Z_NOSE + 0.07, noseW * 1.82, 0.028, 0.04, "#b52a22", MAT.PAINT_SATIN);
  if (lod === 0) {
    for (let j = -2; j <= 2; j++) {
      asm.box(0, 1.16 + j * 0.075, Z_NOSE + 0.08, noseW * 1.78, 0.022, 0.04, gunmetal, MAT.PLASTIC);
    }
    // Round chrome bezels for outer headlights + inner rally spots
    for (const [rx, rRad] of [
      [noseW * 0.7, 0.165],
      [-noseW * 0.7, 0.165],
      [noseW * 0.28, 0.115],
      [-noseW * 0.28, 0.115],
    ]) {
      const bezel = new T.TorusGeometry(rRad, 0.022, 8, 20);
      asm.add(bezel, "#cfd6dc", MAT.CHROME, rx, 1.16, Z_NOSE + 0.068);
      bezel.dispose();
    }
  }
  // Chunky matte-black Euro rally front bumper with amber turn signals, front plate & badge
  asm.chamferBox(0, 0.72, Z_NOSE + 0.08, noseW * 2.02, 0.34, 0.4, 0.026, cladding, MAT.PLASTIC);
  asm.chamferBox(0, 0.42, Z_NOSE + 0.12, noseW * 1.88, 0.16, 0.3, 0.016, "#16191f", MAT.PLASTIC);
  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.16, Z_NOSE + 0.055, true, 0.055);
    addLicensePlate(asm, 0, 0.72, Z_NOSE - 0.115, true);
  }
  for (const s of [-1, 1]) {
    asm.box(s * (noseW * 0.66), 0.74, Z_NOSE - 0.11, 0.34, 0.1, 0.04, "#cc6f1a", MAT.LAMP_LENS);
  }

  // 5. Long Flat Two-Box Hatchback Roof, Wide Solid C-Pillars & Upper Roof Spoiler
  const roofZ = [Z_WS_TOP, 0.6, 1.6, Z_ROOF_REAR];
  const roofGrid: Vec3[][] = [];
  for (const z of roofZ) {
    const rw = cabinSideX(z, 1) - 0.04;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * rw, ROOF_Y + 0.045 * (1 - u * u), z]);
    }
    roofGrid.push(row);
  }
  asm.patch(roofGrid, paint, bodySlot, { creaseDeg: 28, flip: false });
  asm.box(0, ROOF_Y - 0.03, (Z_WS_TOP + Z_ROOF_REAR) * 0.5, 2.6, 0.05, Z_ROOF_REAR - Z_WS_TOP - 0.06, "#22252b", MAT.FABRIC);

  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    railGrid[0].push([cabinSideX(z, 0.94), ROOF_Y - 0.08, z]);
    railGrid[1].push([cabinSideX(z, 1) - 0.035, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });
  asm.chamferBox(0, ROOF_Y - 0.025, Z_WS_TOP, cabinSideX(Z_WS_TOP, 1) * 1.88, 0.085, 0.125, 0.02, paint, bodySlot);
  asm.chamferBox(0, ROOF_Y - 0.025, Z_ROOF_REAR, cabinSideX(Z_ROOF_REAR, 1) * 1.88, 0.085, 0.125, 0.02, paint, bodySlot);
  if (lod === 0) {
    addGlassPerimeterGasket(
      asm,
      beltY(Z_WS_BASE) + 0.01,
      Z_WS_BASE + 0.03,
      cabinSideX(Z_WS_BASE, 0) - 0.075,
      ROOF_Y - 0.065,
      Z_WS_TOP + 0.01,
      cabinSideX(Z_WS_TOP, 1) - 0.075,
    );
    addGlassPerimeterGasket(
      asm,
      beltY(Z_HATCH_BASE) + 0.04,
      Z_HATCH_BASE - 0.02,
      cabinSideX(Z_HATCH_BASE, 0) - 0.23,
      ROOF_Y - 0.065,
      Z_ROOF_REAR + 0.01,
      cabinSideX(Z_ROOF_REAR, 1) - 0.13,
    );
  }

  // Structural A-pillars, matte-black B-pillars, and WIDE SOLID HOT-HATCH C-PILLARS!
  asm.pillar(
    [cabinSideX(Z_WS_BASE, 0) - 0.03, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE + 0.03],
    [cabinSideX(Z_WS_TOP, 1) - 0.03, ROOF_Y - 0.02, Z_WS_TOP + 0.02],
    0.095,
    0.1,
    paint,
    bodySlot,
    true,
  );
  asm.pillar(
    [cabinSideX(0.65, 0) - 0.02, beltY(0.65), 0.65],
    [cabinSideX(0.65, 1) - 0.03, ROOF_Y - 0.06, 0.65],
    0.068,
    0.12,
    cladding,
    MAT.PLASTIC,
    true,
  );

  // Thick Iconic Golf/Delta C-Pillar Sail Panels!
  const cPillarGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const zF = lerp(2.55, Z_ROOF_REAR - 0.36, t);
    const zR = lerp(Z_HATCH_BASE + 0.04, Z_ROOF_REAR + 0.03, t);
    const y = lerp(beltY(zR), ROOF_Y - 0.015, t);
    const xF = cabinSideX(zF, t);
    const xR = cabinSideX(zR, t);
    cPillarGrid.push([
      [xF, y, zF],
      [xR + 0.01, y, lerp(zF, zR, 0.65)],
      [xR - lerp(0.25, 0.14, t), y + 0.02, zR],
    ]);
  }
  asm.patch(cPillarGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: false });

  // Chunky upper hatchback roof spoiler!
  asm.chamferBox(
    0,
    ROOF_Y - 0.01,
    Z_ROOF_REAR + 0.28,
    cabinSideX(Z_ROOF_REAR, 1) * 1.92,
    0.13,
    0.46,
    0.022,
    paint,
    bodySlot,
    0.18,
    0,
    0,
  );

  // 6. Flat Vertical Rear Tailgate, Square Euro Tail Clusters & Chunky Black Rear Bumper
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rTopZ = [Z_DOOR_REAR, Z_REAR_AXLE, Z_REAR_BUMPER_SEAM, Z_TAIL - 0.08];
  const rTopGrid: Vec3[][] = [];
  for (const z of rTopZ) {
    const bY = beltY(z);
    rTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0) - 0.02, bY + 0.02, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.32, 0.68, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.006, 3.5, Z_TAIL - 0.06]) {
      const y = lerp(SILL_Y + 0.06, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Vertical hatchback lower tailgate panel
  asm.chamferBox(0, 1.32, Z_TAIL - 0.14, tailW * 1.9, 0.82, 0.24, 0.024, paint, bodySlot);
  // Matte black tailgate garnish bar, multi-chamber tail accents & molded rear plate
  asm.box(0, 1.32, Z_TAIL - 0.04, tailW * 1.72, 0.32, 0.08, "#14181e", MAT.PLASTIC);
  for (const s of [-1, 1]) {
    // Upper amber indicator & inner reverse strip inside square Euro tail clusters
    asm.box(s * (tailW * 0.76), 1.4, Z_TAIL - 0.018, 0.24, 0.1, 0.026, "#cc711c", MAT.LAMP_LENS);
    asm.box(s * (tailW * 0.54), 1.4, Z_TAIL - 0.018, 0.2, 0.1, 0.026, "#d8dfe5", MAT.LAMP_LENS);
  }
  addLicensePlate(asm, 0, 1.28, Z_TAIL + 0.005, false);
  // Chunky matte-black Euro rear bumper
  asm.chamferBox(0, 0.72, Z_TAIL - 0.08, tailW * 2.02, 0.34, 0.38, 0.026, cladding, MAT.PLASTIC);

  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.56, Z_TAIL - 0.02, false, 0.045);
    addFuelCap(asm, 1, flankX(1.92, 1.42), 1.42, 1.92, paint, bodySlot, true);
    // Rear rally mudflaps behind rear wheels!
    for (const s of [-1, 1]) {
      asm.box(s * (tailW * 0.84), 0.36, Z_REAR_AXLE + ARCH_R + 0.06, 0.44, 0.34, 0.028, "#15181e", MAT.RUBBER, 0.12, 0, 0);
    }
    // Rear hatch wiper blade
    asm.box(0.18, 1.84, Z_HATCH_BASE + 0.02, 0.56, 0.026, 0.03, "#14171d", MAT.RUBBER, 0, 0, 0.12);
    // Sporty twin-tip rally exhaust connected to underbody muffler
    addUnderbodyExhaust(asm, Z_TAIL - 0.01, 0.48, [-tailW * 0.56 - 0.09, -tailW * 0.56 + 0.09], 0.068, false);
  }

  // 7. Group-B 8-Window Turbofan Rally Dish Wheels
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_FRONT_AXLE) - 0.22,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.5,
    rimRatio: 0.64,
    design: "rallyDish",
    rimColor: "#d6d9dd",
    caliperColor: "#b52a22",
    centerCapColor: "#b52a22",
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_REAR_AXLE) - 0.22,
    y: TIRE_R,
    z: Z_REAR_AXLE,
    tireR: TIRE_R,
    width: 0.5,
    rimRatio: 0.64,
    design: "rallyDish",
    rimColor: "#d6d9dd",
    caliperColor: "#b52a22",
    centerCapColor: "#b52a22",
    lod,
  });

  // 8. Mirrors, Handles & Sporty Hot-Hatch Interior
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mz = Z_WS_BASE + 0.26;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.chamferBox(s * (mx + 0.18), mbY + 0.12, mz + 0.04, 0.28, 0.16, 0.16, 0.026, cladding, MAT.PLASTIC);
      asm.chamferBox(s * (flankX(0.62, 1.44) + 0.012), 1.44, 0.62, 0.036, 0.048, 0.26, 0.008, cladding, MAT.PLASTIC);
    }

    addCockpitInterior(asm, {
      w: W,
      floorY: SILL_Y + 0.12,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.36,
      seatZ: 0.28,
      rearWallZ: Z_ROOF_REAR - 0.15,
      leatherColor: "#24272d",
      fabricColor: "#463132",
      accentColor: "#b52a22",
      rearBench: true,
    });
  } else {
    const gGlass = buildPipHatchGlass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
