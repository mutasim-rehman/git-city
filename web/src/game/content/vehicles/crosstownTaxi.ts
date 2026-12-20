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
 * Crosstown Taxi (cm4)
 * Family: Classic Executive / Luxury 3-Box 4-Door Sedan
 *
 * Distinct architectural silhouette:
 * - Formal 3-box proportions: long horizontal flat hood, upright formal 4-door
 *   greenhouse with distinct A/B/C pillars & rear quarter glass, and flat notched trunk
 * - FOUR doors with real front-door, B-pillar, and rear-door vertical shutlines & 4 handles
 * - Chrome-framed vertical slatted executive radiator grille + recessed rectangular headlamps
 * - Wraparound black rubber impact bumper moldings & side protective rub-strips
 * - Classic illuminated amber roof taxi medallion
 */

const W = 1.94;
const L = 4.94;
const Z_FRONT_AXLE = -3.02;
const Z_REAR_AXLE = 2.94;
const TIRE_R = 0.72;
const ARCH_R = 0.8;
const SILL_Y = 0.38;

const Z_NOSE = -L;
const Z_BUMPER_SEAM = -4.08;
const Z_DOOR_FRONT = -1.82;
const Z_DOOR_MID = 0.08; // B-pillar 4-door split!
const Z_DOOR_REAR = 1.88;
const Z_REAR_BUMPER_SEAM = 4.35;
const Z_TAIL = L;

// Formal upright 3-box sedan greenhouse
const Z_WS_BASE = -1.78;
const Z_WS_TOP = -0.84;
const Z_ROOF_REAR = 1.72;
const Z_REAR_GLASS_BASE = 2.68;
const ROOF_Y = 2.94;

function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    return lerp(1.56, 1.74, Math.pow(t, 0.78));
  }
  if (z <= Z_REAR_GLASS_BASE) return 1.74;
  const t = clamp((z - Z_REAR_GLASS_BASE) / (Z_TAIL - Z_REAR_GLASS_BASE), 0, 1);
  return lerp(1.74, 1.66, t);
}

function planHalfW(z: number): number {
  const frontTaper = lerp(0.92, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.5, z));
  const rearTaper = lerp(1.0, 0.93, smoothstep(Z_REAR_AXLE + 0.6, Z_TAIL, z));
  return W * frontTaper * rearTaper;
}

function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);
  if (v < 0.16) return baseW * lerp(0.93, 0.99, v / 0.16);
  if (v < 0.8) return baseW * (0.99 + 0.012 * Math.sin(((v - 0.16) / 0.64) * Math.PI));
  return baseW * lerp(0.99, 0.935, (v - 0.8) / 0.2);
}

function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const hw = planHalfW(z) * 0.78;
  const u = clamp(xAbs / Math.max(0.2, hw), 0, 1);
  return bY + 0.045 * (1 - u * u);
}

function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.91;
  const roof = 1.54 * lerp(0.96, 1.0, smoothstep(Z_WS_TOP, 0, z)) *
    lerp(1.0, 0.96, smoothstep(0.6, Z_ROOF_REAR, z));
  return lerp(base, roof, Math.pow(t, 0.96)) + 0.02 * Math.sin(t * Math.PI);
}

export function getCrosstownTaxiLightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.1);
  return {
    headlights: [
      {
        x: noseW * 0.66,
        y: 1.24,
        z: Z_NOSE + 0.1,
        w: 0.62,
        h: 0.34,
        style: "rectClassic",
      },
      {
        x: -noseW * 0.66,
        y: 1.24,
        z: Z_NOSE + 0.1,
        w: 0.62,
        h: 0.34,
        style: "rectClassic",
      },
    ],
    taillights: [
      {
        x: planHalfW(Z_TAIL - 0.1) * 0.62,
        y: 1.28,
        z: Z_TAIL - 0.04,
        w: 0.84,
        h: 0.24,
        style: "rectSedan",
      },
      {
        x: -planHalfW(Z_TAIL - 0.1) * 0.62,
        y: 1.28,
        z: Z_TAIL - 0.04,
        w: 0.84,
        h: 0.24,
        style: "rectSedan",
      },
    ],
    beamOrigin: [noseW * 0.65, 1.24, Z_NOSE - 0.06],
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

export function buildCrosstownTaxiGlass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.025;

  // Front upright formal windshield
  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const y = lerp(beltY(Z_WS_BASE) + 0.01, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_WS_BASE + 0.03, Z_WS_TOP + 0.02, t);
    const hw = cabinSideX(zBase, t) - 0.08;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, y + 0.03 * t * (1 - u * u), zBase - 0.08 * (1 - u * u)]);
    }
    wsGrid.push(row);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  // Formal rear sedan glass
  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const y = lerp(beltY(Z_REAR_GLASS_BASE) + 0.01, ROOF_Y - 0.07, t);
    const zBase = lerp(Z_REAR_GLASS_BASE - 0.03, Z_ROOF_REAR - 0.01, t);
    const hw = cabinSideX(zBase, t) - lerp(0.18, 0.1, t);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, y + 0.03 * (1 - u * u), zBase + 0.06 * (1 - u * u)]);
    }
    rwGrid.push(row);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  // Formal 4-door side windows (front door + rear door + rear quarter glass)
  const sideZBot = [Z_WS_BASE + 0.12, Z_DOOR_MID, 1.98];
  const sideZTop = [Z_WS_TOP + 0.1, Z_DOOR_MID, Z_ROOF_REAR - 0.18];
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

export function buildCrosstownTaxiLampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.1);
  for (const s of [1, -1]) {
    const g = new T.BoxGeometry(0.64, 0.34, 0.025);
    g.translate(s * noseW * 0.66, 1.24, Z_NOSE + 0.04);
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  // Transparent fluted rear taillight covers
  const tailW = planHalfW(Z_TAIL - 0.1);
  for (const s of [1, -1]) {
    const rl = new T.BoxGeometry(0.86, 0.27, 0.02);
    rl.translate(s * (tailW * 0.62), 1.28, Z_TAIL - 0.005);
    parts.push(rl.toNonIndexed());
    rl.dispose();
  }
  return mergeSimple(parts);
}

export function buildCrosstownTaxi(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const trimDark = "#1d2128";
  const chrome = "#cfd6dc";

  // 1. Clean conservative sedan fenders with polar wheel arches (fine 1cm panel seams)
  addPolarWheelArchFender(asm, {
    zStart: Z_BUMPER_SEAM + 0.004,
    zEnd: Z_DOOR_FRONT - 0.005,
    zWheel: Z_FRONT_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "round",
    flareOut: 0.032,
    flareBand: 0.1,
    wellDepth: 0.52,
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
    archStyle: "round",
    flareOut: 0.032,
    flareBand: 0.1,
    wellDepth: 0.52,
    paintColor: paint,
    paintSlot: bodySlot,
    lod,
  });

  // 2. Formal Flat Hood & Raised Fender Shoulders
  const hoodZ = [Z_NOSE + 0.1, Z_BUMPER_SEAM, Z_FRONT_AXLE, -2.35, Z_WS_BASE - 0.03];
  const fTopGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.78;
    fTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.018, z],
      [xIn, hoodSurfaceY(xIn, z), z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  const hoodGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const hw = planHalfW(z) * 0.766;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * hw;
      row.push([x, hoodSurfaceY(Math.abs(x), z), z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  for (const s of [1, -1]) {
    const gp: Vec3[][] = [];
    for (const z of hoodZ) {
      const y = hoodSurfaceY(planHalfW(z) * 0.77, z) - 0.02;
      gp.push([
        [s * planHalfW(z) * 0.75, y, z],
        [s * planHalfW(z) * 0.79, y, z],
      ]);
    }
    asm.patch(gp, "#0c0f14", MAT.PANEL_GAP, { creaseDeg: null, flip: s < 0 });
  }

  // Wiper cowl & articulated chrome-arm windshield wipers
  asm.box(0, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE - 0.01, planHalfW(Z_WS_BASE) * 1.65, 0.05, 0.18, trimDark, MAT.PLASTIC);
  if (lod === 0) {
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.015, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0), true);
  }

  // 3. FOUR-DOOR SEDAN SIDE FLANKS (Front Door + Rear Door with fine B-pillar seam!)
  for (const [za, zb] of [
    [Z_DOOR_FRONT + 0.005, Z_DOOR_MID - 0.005],
    [Z_DOOR_MID + 0.005, Z_DOOR_REAR - 0.005],
  ]) {
    const zs = [za, (za + zb) * 0.5, zb];
    const grid: Vec3[][] = [];
    for (const v of [0.0, 0.16, 0.45, 0.78, 1.0]) {
      const row: Vec3[] = [];
      for (const z of zs) {
        const y = lerp(SILL_Y, beltY(z), v);
        row.push([flankX(z, y), y, z]);
      }
      grid.push(row);
    }
    asm.patch(grid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

    const topGrid: Vec3[][] = [];
    for (const z of zs) {
      const bY = beltY(z);
      topGrid.push([
        [flankX(z, bY), bY, z],
        [cabinSideX(z, 0), bY + 0.012, z],
      ]);
    }
    asm.patch(topGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });
  }

  // Fine contoured shutlines for front door, B-pillar rear door, rear quarter, and bumpers
  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_MID, SILL_Y, beltY(Z_DOOR_MID), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_REAR, SILL_Y, beltY(Z_DOOR_REAR), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);

  // Protective black rubber side rub-strip, iconic checkered taxi stripe & chrome beltline trim
  for (const s of [1, -1]) {
    const doorSpan = Z_DOOR_REAR - Z_DOOR_FRONT - 0.08;
    const doorMid = (Z_DOOR_FRONT + Z_DOOR_REAR) * 0.5;
    asm.chamferBox(s * (W * 0.992), 0.92, doorMid, 0.05, 0.095, doorSpan, 0.01, trimDark, MAT.RUBBER);
    asm.box(s * (W * 1.01), 0.94, doorMid, 0.02, 0.022, doorSpan - 0.04, chrome, MAT.CHROME);
    // Subtle authentic checkered cab stripe band above side molding!
    if (lod === 0) {
      const checks = 16;
      const stepZ = (doorSpan - 0.14) / checks;
      for (let ck = 0; ck < checks; ck++) {
        const cz = Z_DOOR_FRONT + 0.1 + (ck + 0.5) * stepZ;
        const cTop = ck % 2 === 0 ? "#181b20" : "#e6dfd0";
        const cBot = ck % 2 === 0 ? "#e6dfd0" : "#181b20";
        asm.box(s * (W * 1.002), 1.055, cz, 0.014, 0.042, stepZ * 0.96, cTop, MAT.PAINT_SATIN);
        asm.box(s * (W * 1.002), 1.012, cz, 0.014, 0.042, stepZ * 0.96, cBot, MAT.PAINT_SATIN);
      }
    }
    // Lower dark rocker sill
    asm.chamferBox(s * (W * 0.93), SILL_Y + 0.04, (Z_FRONT_AXLE + Z_REAR_AXLE) * 0.5, 0.12, 0.11, Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02, 0.015, trimDark, MAT.PLASTIC);
    // Classic chrome beltline window molding + rubber inner weatherstrip
    asm.box(s * (cabinSideX(0, 0) + 0.01), beltY(0) + 0.022, (Z_WS_BASE + Z_REAR_GLASS_BASE) * 0.5, 0.036, 0.032, Z_REAR_GLASS_BASE - Z_WS_BASE - 0.2, chrome, MAT.CHROME);
  }
  asm.box(0, SILL_Y + 0.05, 0, W * 1.62, 0.1, L * 1.84, "#13161b", MAT.PANEL_GAP);

  // 4. Structured Upright Executive Front Fascia & Vertical Chrome Slatted Grille
  const noseW = planHalfW(Z_NOSE + 0.1);
  const fWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.28, 0.65, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_NOSE + 0.08, -4.45, Z_BUMPER_SEAM - 0.006]) {
      const y = lerp(SILL_Y + 0.04, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Solid painted upper front nose header sealing hood lip cleanly to grille & headlights
  asm.chamferBox(0, 1.5, Z_NOSE + 0.18, noseW * 1.9, 0.18, 0.22, 0.02, paint, bodySlot);
  // Formal vertical chrome-framed radiator grille
  const grilleW = noseW * 0.72;
  asm.box(0, 1.22, Z_NOSE + 0.14, grilleW, 0.56, 0.14, "#0f1218", MAT.PANEL_GAP);
  asm.chamferBox(0, 1.5, Z_NOSE + 0.09, grilleW + 0.08, 0.055, 0.12, 0.01, chrome, MAT.CHROME);
  asm.chamferBox(0, 0.94, Z_NOSE + 0.09, grilleW + 0.08, 0.055, 0.12, 0.01, chrome, MAT.CHROME);
  for (const s of [-1, 1]) {
    asm.chamferBox(s * (grilleW * 0.5 + 0.02), 1.22, Z_NOSE + 0.09, 0.055, 0.6, 0.12, 0.01, chrome, MAT.CHROME);
  }
  if (lod === 0) {
    // Classic vertical chrome grille ribs + Northstar crest badge
    for (let j = -3; j <= 3; j++) {
      asm.box(j * (grilleW / 8), 1.22, Z_NOSE + 0.085, 0.022, 0.5, 0.05, j === 0 ? chrome : "#8a929c", MAT.CHROME);
    }
    addNorthstarBadge(asm, 0, 1.52, Z_NOSE + 0.065, true, 0.056);
    addLicensePlate(asm, 0, 0.72, Z_NOSE - 0.095, true);
  }

  // Recessed large rectangular classic headlights with chrome reflector surrounds & amber corner markers
  for (const s of [-1, 1]) {
    const hx = s * noseW * 0.66;
    asm.box(hx, 1.24, Z_NOSE + 0.17, 0.64, 0.34, 0.08, "#141820", MAT.PANEL_GAP);
    asm.box(hx, 1.42, Z_NOSE + 0.11, 0.66, 0.026, 0.14, chrome, MAT.CHROME);
    asm.box(hx, 1.06, Z_NOSE + 0.11, 0.66, 0.026, 0.14, chrome, MAT.CHROME);
    // Amber wraparound corner indicator
    asm.box(s * (noseW * 0.9), 1.24, Z_NOSE + 0.14, 0.16, 0.32, 0.18, "#cc711c", MAT.LAMP_LENS);
    // Recessed rectangular lower bumper amber fog lamps
    if (lod === 0) {
      asm.box(s * (noseW * 0.64), 0.52, Z_NOSE + 0.05, 0.28, 0.1, 0.05, "#e0b34c", MAT.LAMP_LENS);
    }
  }

  // Structured Wraparound Executive Front Bumper with black rubber impact strip & chrome top edge
  asm.chamferBox(0, 0.72, Z_NOSE + 0.12, noseW * 1.98, 0.34, 0.36, 0.028, paint, bodySlot);
  asm.chamferBox(0, 0.78, Z_NOSE - 0.02, noseW * 2.0, 0.12, 0.14, 0.015, trimDark, MAT.RUBBER);
  asm.box(0, 0.85, Z_NOSE - 0.03, noseW * 1.96, 0.022, 0.04, chrome, MAT.CHROME);
  asm.box(0, 0.48, Z_NOSE + 0.16, noseW * 1.72, 0.16, 0.24, trimDark, MAT.PLASTIC);

  // 5. Upright Formal 3-Pillar Greenhouse & Taxi Roof Medallion
  const roofZ = [Z_WS_TOP, 0.0, 0.9, Z_ROOF_REAR];
  const roofGrid: Vec3[][] = [];
  for (const z of roofZ) {
    const rw = cabinSideX(z, 1) - 0.04;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * rw, ROOF_Y + 0.055 * (1 - u * u), z]);
    }
    roofGrid.push(row);
  }
  asm.patch(roofGrid, paint, bodySlot, { creaseDeg: 28, flip: false });
  asm.box(0, ROOF_Y - 0.03, (Z_WS_TOP + Z_ROOF_REAR) * 0.5, 2.7, 0.05, Z_ROOF_REAR - Z_WS_TOP - 0.06, "#262a30", MAT.FABRIC);

  // Roof rails, headers & rubber/chrome window perimeter seals
  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    railGrid[0].push([cabinSideX(z, 0.94), ROOF_Y - 0.085, z]);
    railGrid[1].push([cabinSideX(z, 1) - 0.035, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });
  asm.chamferBox(0, ROOF_Y - 0.025, Z_WS_TOP, cabinSideX(Z_WS_TOP, 1) * 1.88, 0.085, 0.13, 0.02, paint, bodySlot);
  asm.chamferBox(0, ROOF_Y - 0.025, Z_ROOF_REAR, cabinSideX(Z_ROOF_REAR, 1) * 1.88, 0.085, 0.13, 0.02, paint, bodySlot);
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
      beltY(Z_REAR_GLASS_BASE) + 0.01,
      Z_REAR_GLASS_BASE - 0.03,
      cabinSideX(Z_REAR_GLASS_BASE, 0) - 0.17,
      ROOF_Y - 0.065,
      Z_ROOF_REAR - 0.01,
      cabinSideX(Z_ROOF_REAR, 1) - 0.1,
    );
  }

  // A-pillars, solid B-pillars, and formal solid C-pillar sedan sails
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
    [cabinSideX(Z_DOOR_MID, 0) - 0.02, beltY(Z_DOOR_MID), Z_DOOR_MID],
    [cabinSideX(Z_DOOR_MID, 1) - 0.03, ROOF_Y - 0.06, Z_DOOR_MID],
    0.075,
    0.14,
    paint,
    bodySlot,
    true,
  );
  // Wide formal C-pillar connecting rear door frame to flat trunk deck
  const cPillarGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const zF = lerp(1.96, Z_ROOF_REAR - 0.22, t);
    const zR = lerp(Z_REAR_GLASS_BASE + 0.02, Z_ROOF_REAR + 0.03, t);
    const y = lerp(beltY(zR), ROOF_Y - 0.015, t);
    const xF = cabinSideX(zF, t);
    const xR = cabinSideX(zR, t);
    cPillarGrid.push([
      [xF, y, zF],
      [xR + 0.01, y, lerp(zF, zR, 0.65)],
      [xR - lerp(0.19, 0.11, t), y + 0.02, zR],
    ]);
  }
  asm.patch(cPillarGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: false });

  // Classic Detailed Illuminated Taxi Roof Medallion Sign with Bezel & Side Vacancy Lamps
  const signZ = -0.18;
  asm.chamferBox(0, ROOF_Y + 0.075, signZ, 1.24, 0.075, 0.48, 0.016, trimDark, MAT.PLASTIC);
  asm.chamferBox(0, ROOF_Y + 0.21, signZ, 1.12, 0.22, 0.38, 0.038, "#f0c860", MAT.LAMP_LENS);
  // Crisp roof medallion top cap & TAXI signage block
  asm.chamferBox(0, ROOF_Y + 0.32, signZ, 1.04, 0.03, 0.32, 0.008, trimDark, MAT.PLASTIC);
  for (const sz of [-0.188, 0.188]) {
    asm.box(0, ROOF_Y + 0.21, signZ + sz, 0.68, 0.088, 0.018, "#181a1f", MAT.PAINT_MATTE);
    // Flanking small amber fare status indicator lenses
    for (const sx of [-0.46, 0.46]) {
      asm.box(sx, ROOF_Y + 0.21, signZ + sz, 0.09, 0.08, 0.018, "#d95b2b", MAT.LAMP_LENS);
    }
  }

  // 6. Formal Flat Notched Trunk Deck, Rear Bumper & Classic Sedan Taillights
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rTopZ = [Z_DOOR_REAR, Z_REAR_GLASS_BASE, 3.6, Z_REAR_BUMPER_SEAM, Z_TAIL - 0.08];
  const rTopGrid: Vec3[][] = [];
  for (const z of rTopZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = z < Z_REAR_GLASS_BASE ? cabinSideX(z, 0) - 0.03 : planHalfW(z) * 0.74;
    rTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.018, z],
      [xIn, bY + 0.026, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  const trunkZ = [Z_REAR_GLASS_BASE, 3.45, 4.25, Z_TAIL - 0.09];
  const trunkGrid: Vec3[][] = [];
  for (const z of trunkZ) {
    const dw = planHalfW(z) * 0.725;
    const bY = beltY(z);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * dw, bY + 0.036 * (1 - u * u), z]);
    }
    trunkGrid.push(row);
  }
  asm.patch(trunkGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.3, 0.68, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.006, 4.65, Z_TAIL - 0.06]) {
      const y = lerp(SILL_Y + 0.08, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Vertical trunk rear face + multi-chamber recessed rectangular taillight housings
  asm.chamferBox(0, 1.32, Z_TAIL - 0.14, tailW * 1.88, 0.64, 0.24, 0.024, paint, bodySlot);
  for (const s of [-1, 1]) {
    asm.box(s * (tailW * 0.62), 1.28, Z_TAIL - 0.06, 0.88, 0.28, 0.08, "#141820", MAT.PANEL_GAP);
    // Crisp chrome perimeter bezel + amber upper turn & clear inner reverse chambers
    asm.box(s * (tailW * 0.62), 1.425, Z_TAIL - 0.025, 0.89, 0.018, 0.04, chrome, MAT.CHROME);
    asm.box(s * (tailW * 0.62), 1.135, Z_TAIL - 0.025, 0.89, 0.018, 0.04, chrome, MAT.CHROME);
    asm.box(s * (tailW * 0.78), 1.35, Z_TAIL - 0.02, 0.24, 0.1, 0.03, "#cc711c", MAT.LAMP_LENS);
    asm.box(s * (tailW * 0.46), 1.21, Z_TAIL - 0.02, 0.2, 0.1, 0.03, "#d8dfe5", MAT.LAMP_LENS);
  }
  // Center molded license plate, trunk lock badge & rear-quarter fuel cap
  addLicensePlate(asm, 0, 1.22, Z_TAIL - 0.01, false);
  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.48, Z_TAIL - 0.02, false, 0.046);
    addFuelCap(asm, 1, flankX(2.45, 1.48), 1.48, 2.45, paint, bodySlot, false);
  }

  // Formal wraparound rear bumper with rubber rub strip & chrome trim
  asm.chamferBox(0, 0.74, Z_TAIL - 0.1, tailW * 1.98, 0.34, 0.36, 0.028, paint, bodySlot);
  asm.chamferBox(0, 0.79, Z_TAIL + 0.04, tailW * 2.0, 0.12, 0.14, 0.015, trimDark, MAT.RUBBER);
  asm.box(0, 0.86, Z_TAIL + 0.05, tailW * 1.96, 0.022, 0.04, chrome, MAT.CHROME);

  if (lod === 0) {
    addUnderbodyExhaust(asm, Z_TAIL - 0.02, 0.5, [tailW * 0.56 - 0.1, tailW * 0.56 + 0.1], 0.064, true);
  }

  // 7. Classic 10-Spoke Touring Sedan Alloys
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_FRONT_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.48,
    rimRatio: 0.62,
    design: "sedanMulti",
    rimColor: "#c2c9d0",
    caliperColor: "#464d56",
    centerCapColor: "#242830",
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_REAR_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_REAR_AXLE,
    tireR: TIRE_R,
    width: 0.48,
    rimRatio: 0.62,
    design: "sedanMulti",
    rimColor: "#c2c9d0",
    caliperColor: "#464d56",
    centerCapColor: "#242830",
    lod,
  });

  // 8. Mirrors, FOUR Door Handles & Spacious 4-Seat Executive Interior
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mz = Z_WS_BASE + 0.22;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.chamferBox(s * (mx + 0.2), mbY + 0.14, mz + 0.04, 0.3, 0.18, 0.18, 0.03, trimDark, MAT.PLASTIC);
      // Front & rear door handles!
      for (const hz of [-0.36, 1.48]) {
        const hy = beltY(hz) - 0.22;
        asm.chamferBox(s * (flankX(hz, hy) + 0.015), hy, hz, 0.04, 0.052, 0.28, 0.01, chrome, MAT.CHROME);
      }
    }

    addCockpitInterior(asm, {
      w: W,
      floorY: SILL_Y + 0.14,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.44,
      seatZ: -0.05,
      rearWallZ: Z_REAR_GLASS_BASE - 0.28,
      leatherColor: "#3a322d",
      fabricColor: "#4c4842",
      accentColor: "#755a44",
      classic: true,
      rearBench: true,
    });
  } else {
    const gGlass = buildCrosstownTaxiGlass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
