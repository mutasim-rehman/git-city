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
 * Summit 4x4 (cm6)
 * Family: Rugged Off-Road Expedition Utility SUV
 *
 * Final Polish Upgrades:
 * - Chunky 3D lugged all-terrain tires + visible live solid axles, differentials,
 *   painted coil springs, shocks & radius arms under the high-clearance chassis
 * - External exposed Defender/G-Class door & tailgate hinges
 * - Double-rail expedition roof rack with 4 roof-mounted LED spot pods & rear climbing ladder
 * - Proper swing-arm rear spare-wheel carrier with matching 6-spoke beadlock wheel & treaded tire
 * - Transparent optical headlamp & vertical tail cluster covers + rubber window gaskets
 */

const W = 2.08;
const L = 4.94;
const Z_FRONT_AXLE = -3.02;
const Z_REAR_AXLE = 2.94;
const TIRE_R = 0.88;
const ARCH_R = 0.99;
const SILL_Y = 0.66;

const Z_NOSE = -L;
const Z_BUMPER_SEAM = -4.22;
const Z_DOOR_FRONT = -1.78;
const Z_DOOR_MID = 0.16;
const Z_DOOR_REAR = 1.78;
const Z_REAR_BUMPER_SEAM = 4.34;
const Z_TAIL = L;

// Tall upright boxy 4x4 expedition greenhouse (4 solid structural pillars)
const Z_WS_BASE = -1.84;
const Z_WS_TOP = -1.16;
const Z_ROOF_REAR = 4.24;
const Z_REAR_GLASS_BASE = 4.58;
const ROOF_Y = 3.58;

function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    return lerp(2.04, 2.14, Math.pow(t, 0.72));
  }
  return 2.14;
}

function planHalfW(z: number): number {
  const frontTaper = lerp(0.955, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.35, z));
  const rearTaper = lerp(1.0, 0.96, smoothstep(Z_REAR_AXLE + 0.6, Z_TAIL, z));
  return W * frontTaper * rearTaper;
}

function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);
  if (v < 0.12) return baseW * lerp(0.95, 0.998, v / 0.12);
  if (v < 0.88) return baseW;
  return baseW * lerp(1.0, 0.96, (v - 0.88) / 0.12);
}

function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const hw = planHalfW(z) * 0.72;
  const u = clamp(xAbs / Math.max(0.2, hw), 0, 1);
  return bY + 0.08 * smoothstep(1.0, 0.75, u) + 0.025 * (1 - u * u);
}

function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.945;
  const roof = 1.78 * lerp(0.97, 1.0, smoothstep(Z_WS_TOP, 0, z));
  return lerp(base, roof, t);
}

export function getSummit4x4LightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.1);
  return {
    headlights: [
      { x: noseW * 0.68, y: 1.66, z: Z_NOSE + 0.1, w: 0.38, h: 0.38, style: "suvRound" },
      { x: -noseW * 0.68, y: 1.66, z: Z_NOSE + 0.1, w: 0.38, h: 0.38, style: "suvRound" },
    ],
    taillights: [
      { x: planHalfW(Z_TAIL - 0.1) * 0.78, y: 1.64, z: Z_TAIL - 0.03, w: 0.24, h: 0.62, style: "suvVertical" },
      { x: -planHalfW(Z_TAIL - 0.1) * 0.78, y: 1.64, z: Z_TAIL - 0.03, w: 0.24, h: 0.62, style: "suvVertical" },
    ],
    beamOrigin: [noseW * 0.68, 1.66, Z_NOSE - 0.06],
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

export function buildSummit4x4Glass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.03;

  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 2; r++) {
    const t = r / 2;
    const y = lerp(beltY(Z_WS_BASE) + 0.04, ROOF_Y - 0.09, t);
    const zBase = lerp(Z_WS_BASE + 0.03, Z_WS_TOP + 0.02, t);
    const hw = cabinSideX(zBase, t) - 0.1;
    wsGrid.push([
      [-hw, y, zBase],
      [0, y + 0.02, zBase - 0.04],
      [hw, y, zBase],
    ]);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 2; r++) {
    const t = r / 2;
    const y = lerp(beltY(Z_REAR_GLASS_BASE) + 0.06, ROOF_Y - 0.09, t);
    const zBase = lerp(Z_REAR_GLASS_BASE - 0.03, Z_ROOF_REAR + 0.01, t);
    const hw = cabinSideX(zBase, t) - 0.24;
    rwGrid.push([
      [-hw, y, zBase],
      [0, y + 0.02, zBase + 0.03],
      [hw, y, zBase],
    ]);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  const sideZBot = [Z_WS_BASE + 0.16, Z_DOOR_MID, Z_DOOR_REAR + 0.14, 4.18];
  const sideZTop = [Z_WS_TOP + 0.14, Z_DOOR_MID, Z_DOOR_REAR + 0.14, Z_ROOF_REAR - 0.22];
  for (const s of [1, -1]) {
    const sg: Vec3[][] = [];
    for (let r = 0; r <= 2; r++) {
      const t = r / 2;
      const row: Vec3[] = [];
      for (let c = 0; c < sideZBot.length; c++) {
        const z = lerp(sideZBot[c], sideZTop[c], t);
        const y = lerp(beltY(z) + 0.04, ROOF_Y - 0.1, t);
        row.push([s * (cabinSideX(z, t) - inset), y, z]);
      }
      sg.push(row);
    }
    parts.push(buildGridPatch(sg, 45, s < 0));
  }

  return mergeSimple(parts);
}

/** Transparent optical cover lenses over round off-road headlamps & vertical rear clusters */
export function buildSummit4x4LampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.1);
  for (const s of [-1, 1]) {
    const hl = new T.CylinderGeometry(0.18, 0.18, 0.024, 18);
    hl.rotateX(Math.PI / 2);
    hl.translate(s * (noseW * 0.68), 1.66, Z_NOSE + 0.056);
    parts.push(hl.toNonIndexed());
    hl.dispose();
  }
  const tailW = planHalfW(Z_TAIL - 0.1);
  for (const s of [-1, 1]) {
    const rl = new T.BoxGeometry(0.26, 0.64, 0.02);
    rl.translate(s * (tailW * 0.78), 1.64, Z_TAIL - 0.002);
    parts.push(rl.toNonIndexed());
    rl.dispose();
  }
  return mergeSimple(parts);
}

export function buildSummit4x4(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const armor = "#1d2128";
  const steel = "#363c45";
  const skidAlloy = "#9ea7b0";

  // 1. Trapezoidal Off-Road Wheel Arches with Bolt-On Matte Plastic Flares & Stainless Rivets
  addPolarWheelArchFender(asm, {
    zStart: Z_BUMPER_SEAM + 0.004,
    zEnd: Z_DOOR_FRONT - 0.005,
    zWheel: Z_FRONT_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "trapezoid",
    flareOut: 0.11,
    flareBand: 0.165,
    wellDepth: 0.72,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: armor,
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
    archStyle: "trapezoid",
    flareOut: 0.11,
    flareBand: 0.165,
    wellDepth: 0.72,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: armor,
    lipSlot: MAT.PLASTIC,
    lod,
  });

  // Recessed stainless flare bolt rivets along the trapezoidal flares (LOD 0)
  if (lod === 0) {
    for (const s of [-1, 1]) {
      for (const zw of [Z_FRONT_AXLE, Z_REAR_AXLE]) {
        for (const [dz, dy] of [
          [-0.94, 0.36],
          [-0.68, 0.88],
          [-0.28, 0.99],
          [0.28, 0.99],
          [0.68, 0.88],
          [0.94, 0.36],
        ]) {
          const bolt = new T.CylinderGeometry(0.016, 0.016, 0.025, 6);
          bolt.rotateZ(Math.PI / 2);
          asm.add(bolt, "#bcc4cc", MAT.CHROME, s * (W + 0.085), TIRE_R + dy, zw + dz);
          bolt.dispose();
        }
      }
    }
  }

  // 2. Flat Wing Tops & Raised Clamshell Hood
  const hoodZ = [Z_NOSE + 0.12, Z_BUMPER_SEAM, Z_FRONT_AXLE, Z_WS_BASE - 0.03];
  const fTopGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.725;
    fTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.015, z],
      [xIn, bY + 0.018, z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: true });

  if (lod === 0) {
    for (const s of [-1, 1]) {
      // Diamond-plate tread plates on front wings + G-Class raised wing-top turn lamps
      asm.box(s * (W * 0.84), beltY(Z_FRONT_AXLE) + 0.025, Z_FRONT_AXLE - 0.1, 0.34, 0.02, 1.25, armor, MAT.PLASTIC);
      asm.chamferBox(s * (W * 0.85), beltY(Z_NOSE + 0.55) + 0.06, Z_NOSE + 0.55, 0.13, 0.085, 0.24, 0.016, "#cc711c", MAT.LAMP_LENS);
      asm.box(s * (W * 0.85), beltY(Z_NOSE + 0.55) + 0.025, Z_NOSE + 0.55, 0.15, 0.03, 0.27, armor, MAT.PLASTIC);
    }
  }

  const hoodGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const hw = planHalfW(z) * 0.712;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * hw, hoodSurfaceY(Math.abs(u * hw), z), z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 24, flip: false });

  for (const s of [1, -1]) {
    const gp: Vec3[][] = [];
    for (const z of hoodZ) {
      const y = beltY(z) - 0.015;
      gp.push([
        [s * planHalfW(z) * 0.702, y, z],
        [s * planHalfW(z) * 0.732, y, z],
      ]);
    }
    asm.patch(gp, "#0c0f14", MAT.PANEL_GAP, { creaseDeg: null, flip: s < 0 });
  }
  asm.box(0, beltY(Z_WS_BASE), Z_WS_BASE - 0.02, planHalfW(Z_WS_BASE) * 1.62, 0.06, 0.18, armor, MAT.PLASTIC);
  if (lod === 0) {
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.035, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0));
  }

  // 3. Slab-Sided 4-Door SUV Flanks, Exposed External Door Hinges & Heavy Rock Sliders
  for (const [za, zb] of [
    [Z_DOOR_FRONT + 0.005, Z_DOOR_MID - 0.005],
    [Z_DOOR_MID + 0.005, Z_DOOR_REAR - 0.005],
  ]) {
    const zs = [za, (za + zb) * 0.5, zb];
    const grid: Vec3[][] = [];
    for (const v of [0.0, 0.14, 0.52, 0.88, 1.0]) {
      const row: Vec3[] = [];
      for (const z of zs) {
        const y = lerp(SILL_Y, beltY(z), v);
        row.push([flankX(z, y), y, z]);
      }
      grid.push(row);
    }
    asm.patch(grid, paint, bodySlot, { mirrorX: true, creaseDeg: 22, flip: false });
    const topGrid: Vec3[][] = [];
    for (const z of zs) {
      const bY = beltY(z);
      topGrid.push([
        [flankX(z, bY), bY, z],
        [cabinSideX(z, 0), bY + 0.015, z],
      ]);
    }
    asm.patch(topGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: true });
  }

  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_MID, SILL_Y, beltY(Z_DOOR_MID), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_REAR, SILL_Y, beltY(Z_DOOR_REAR), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);

  // External Exposed Defender / G-Class Door Hinges + Heavy Rock Sliders
  for (const s of [1, -1]) {
    const stepLen = Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02;
    asm.chamferBox(s * (W * 1.035), SILL_Y - 0.02, 0, 0.28, 0.1, stepLen, 0.016, steel, MAT.PLASTIC);
    asm.box(s * (W * 1.015), 1.48, (Z_DOOR_FRONT + Z_DOOR_REAR) * 0.5, 0.045, 0.075, Z_DOOR_REAR - Z_DOOR_FRONT - 0.08, armor, MAT.PLASTIC);

    if (lod === 0) {
      // Exposed matte-steel door hinges (front door leading edge + rear door leading edge)
      for (const hz of [Z_DOOR_FRONT + 0.08, Z_DOOR_MID + 0.08]) {
        for (const hy of [1.05, 1.88]) {
          asm.chamferBox(s * (W + 0.025), hy, hz, 0.055, 0.095, 0.14, 0.01, steel, MAT.ALUMINUM);
        }
      }
    }
  }

  // Heavy-Duty Ladder Frame Chassis Rails + VISIBLE LIVE SOLID AXLES, DIFFERENTIALS, COIL SPRINGS & SHOCKS!
  asm.box(0, SILL_Y + 0.08, 0, W * 1.54, 0.16, L * 1.82, "#15181e", MAT.PANEL_GAP);
  if (lod === 0) {
    // Twin longitudinal steel ladder-frame rails
    for (const s of [-1, 1]) {
      asm.box(s * 0.96, SILL_Y - 0.04, 0, 0.14, 0.18, L * 1.65, "#232830", MAT.PLASTIC);
    }
    // Live solid front & rear axles with differential pumpkins, coil springs, shocks & trailing arms!
    for (const zw of [Z_FRONT_AXLE, Z_REAR_AXLE]) {
      // Solid axle beam tube
      asm.tube([-1.58, TIRE_R, zw], [1.58, TIRE_R, zw], 0.085, 0.085, 10, "#2b3038", MAT.PLASTIC);
      // Cast-iron offset differential housing pumpkin
      const diff = new T.SphereGeometry(0.24, 12, 10);
      asm.add(diff, "#2f353e", MAT.ALUMINUM, zw < 0 ? 0.28 : -0.22, TIRE_R, zw);
      diff.dispose();
      // Left & right painted heavy-duty coil springs + yellow/amber off-road shocks + trailing control arms!
      for (const s of [-1, 1]) {
        const sx = s * 1.18;
        // Stacked helical coil spring rings
        for (let c = 0; c < 5; c++) {
          const coil = new T.TorusGeometry(0.115, 0.024, 6, 14);
          coil.rotateX(Math.PI / 2);
          asm.add(coil, "#b23426", MAT.PAINT_SATIN, sx, TIRE_R + 0.14 + c * 0.1, zw);
          coil.dispose();
        }
        // Telescopic shock absorber strut alongside coil spring
        asm.tube([sx + s * 0.16, TIRE_R + 0.04, zw + (zw < 0 ? 0.16 : -0.16)], [sx + s * 0.1, TIRE_R + 0.64, zw + (zw < 0 ? 0.12 : -0.12)], 0.042, 0.042, 8, "#d49b28", MAT.PAINT_SATIN);
        // Trailing control arm linking axle to ladder frame
        const frameZ = zw < 0 ? zw + 1.15 : zw - 1.15;
        asm.tube([sx, TIRE_R - 0.04, zw], [s * 0.96, SILL_Y - 0.06, frameZ], 0.045, 0.045, 8, steel, MAT.PLASTIC);
      }
    }
  }

  // 4. Heavy-Duty Off-Road Front Fascia, Vertical Slatted Grille, Bull Bar & Skid Plate
  const noseW = planHalfW(Z_NOSE + 0.1);
  const fWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.35, 0.72, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_NOSE + 0.1, -4.55, Z_BUMPER_SEAM - 0.004]) {
      const y = lerp(SILL_Y + 0.25, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

  asm.chamferBox(0, 2.04, Z_NOSE + 0.18, noseW * 1.88, 0.16, 0.22, 0.018, paint, bodySlot);
  asm.box(0, 1.66, Z_NOSE + 0.15, noseW * 1.9, 0.68, 0.14, armor, MAT.PLASTIC);
  asm.box(0, 1.66, Z_NOSE + 0.11, noseW * 1.06, 0.54, 0.1, "#0d1015", MAT.PANEL_GAP);
  if (lod === 0) {
    for (let j = -3; j <= 3; j++) {
      asm.box(j * (noseW * 0.145), 1.66, Z_NOSE + 0.065, 0.055, 0.52, 0.06, steel, MAT.PLASTIC);
    }
    addNorthstarBadge(asm, 0, 1.66, Z_NOSE + 0.04, true, 0.068);
    addLicensePlate(asm, 0, 1.12, Z_NOSE - 0.19, true);
    for (const s of [-1, 1]) {
      const ring = new T.TorusGeometry(0.18, 0.025, 8, 20);
      asm.add(ring, "#c5ccd4", MAT.CHROME, s * (noseW * 0.68), 1.66, Z_NOSE + 0.068);
      ring.dispose();
    }
  }
  asm.chamferBox(0, 1.12, Z_NOSE + 0.04, noseW * 2.04, 0.32, 0.44, 0.026, armor, MAT.PLASTIC);
  asm.chamferBox(0, 0.78, Z_NOSE + 0.22, noseW * 1.38, 0.42, 0.12, 0.015, skidAlloy, MAT.ALUMINUM, 0.52, 0, 0);
  if (lod === 0) {
    asm.tube([-0.72, 1.26, Z_NOSE - 0.14], [-0.56, 1.94, Z_NOSE - 0.12], 0.048, 0.048, 10, steel, MAT.ALUMINUM);
    asm.tube([0.72, 1.26, Z_NOSE - 0.14], [0.56, 1.94, Z_NOSE - 0.12], 0.048, 0.048, 10, steel, MAT.ALUMINUM);
    asm.tube([-0.58, 1.94, Z_NOSE - 0.12], [0.58, 1.94, Z_NOSE - 0.12], 0.048, 0.048, 10, steel, MAT.ALUMINUM);
    for (const s of [-1, 1]) {
      asm.chamferBox(s * 0.68, 1.04, Z_NOSE - 0.2, 0.1, 0.12, 0.14, 0.015, "#a62b22", MAT.PAINT_SATIN);
    }
  }

  // 5. Long Boxy Expedition Roof, 4 Solid Structural Pillars, Rubber Seals & Upgraded Roof Rack!
  const roofZ = [Z_WS_TOP, 0.4, 2.2, Z_ROOF_REAR];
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
  asm.patch(roofGrid, "#d2cbc0", MAT.PAINT_SATIN, { creaseDeg: 26, flip: false });
  asm.box(0, ROOF_Y - 0.03, (Z_WS_TOP + Z_ROOF_REAR) * 0.5, 3.2, 0.05, Z_ROOF_REAR - Z_WS_TOP - 0.08, "#252930", MAT.FABRIC);

  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    railGrid[0].push([cabinSideX(z, 0.92), ROOF_Y - 0.11, z]);
    railGrid[1].push([cabinSideX(z, 1) - 0.035, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, "#d2cbc0", MAT.PAINT_SATIN, { mirrorX: true, creaseDeg: 24, flip: false });
  asm.chamferBox(0, ROOF_Y - 0.04, Z_WS_TOP, cabinSideX(Z_WS_TOP, 1) * 1.9, 0.11, 0.14, 0.02, "#d2cbc0", MAT.PAINT_SATIN);
  asm.chamferBox(0, ROOF_Y - 0.04, Z_ROOF_REAR, cabinSideX(Z_ROOF_REAR, 1) * 1.9, 0.11, 0.14, 0.02, "#d2cbc0", MAT.PAINT_SATIN);

  if (lod === 0) {
    addGlassPerimeterGasket(
      asm,
      beltY(Z_WS_BASE) + 0.03,
      Z_WS_BASE + 0.03,
      cabinSideX(Z_WS_BASE, 0) - 0.095,
      ROOF_Y - 0.08,
      Z_WS_TOP + 0.01,
      cabinSideX(Z_WS_TOP, 1) - 0.095,
    );
    addGlassPerimeterGasket(
      asm,
      beltY(Z_REAR_GLASS_BASE) + 0.05,
      Z_REAR_GLASS_BASE - 0.02,
      cabinSideX(Z_REAR_GLASS_BASE, 0) - 0.23,
      ROOF_Y - 0.08,
      Z_ROOF_REAR + 0.01,
      cabinSideX(Z_ROOF_REAR, 1) - 0.23,
    );
  }

  asm.pillar(
    [cabinSideX(Z_WS_BASE, 0) - 0.03, beltY(Z_WS_BASE), Z_WS_BASE + 0.04],
    [cabinSideX(Z_WS_TOP, 1) - 0.03, ROOF_Y - 0.03, Z_WS_TOP + 0.02],
    0.12,
    0.14,
    paint,
    bodySlot,
    true,
  );
  asm.pillar(
    [cabinSideX(Z_DOOR_MID, 0) - 0.02, beltY(Z_DOOR_MID), Z_DOOR_MID],
    [cabinSideX(Z_DOOR_MID, 1) - 0.03, ROOF_Y - 0.06, Z_DOOR_MID],
    0.1,
    0.18,
    paint,
    bodySlot,
    true,
  );
  asm.pillar(
    [cabinSideX(Z_DOOR_REAR + 0.12, 0) - 0.02, beltY(Z_DOOR_REAR), Z_DOOR_REAR + 0.12],
    [cabinSideX(Z_DOOR_REAR + 0.12, 1) - 0.03, ROOF_Y - 0.06, Z_DOOR_REAR + 0.12],
    0.11,
    0.26,
    paint,
    bodySlot,
    true,
  );
  const dPillarGrid: Vec3[][] = [];
  for (let r = 0; r <= 2; r++) {
    const t = r / 2;
    const zF = lerp(4.12, Z_ROOF_REAR - 0.24, t);
    const zR = lerp(Z_REAR_GLASS_BASE + 0.02, Z_ROOF_REAR + 0.03, t);
    const y = lerp(beltY(zR), ROOF_Y - 0.02, t);
    const xF = cabinSideX(zF, t);
    const xR = cabinSideX(zR, t);
    dPillarGrid.push([
      [xF, y, zF],
      [xR + 0.01, y, lerp(zF, zR, 0.65)],
      [xR - 0.25, y + 0.02, zR],
    ]);
  }
  asm.patch(dPillarGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

  // Double-Rail Tubular Expedition Roof Rack Basket + 4 Front Auxiliary Off-Road Spot Pods!
  if (lod === 0) {
    const rkY = ROOF_Y + 0.18;
    const rkTopY = rkY + 0.16;
    for (const s of [-1, 1]) {
      // Lower & upper perimeter basket rails
      asm.box(s * 1.48, rkY, 1.55, 0.055, 0.055, 4.95, steel, MAT.ALUMINUM);
      asm.box(s * 1.48, rkTopY, 1.55, 0.048, 0.048, 4.88, steel, MAT.ALUMINUM);
      // 4 heavy-duty gutter mounting feet + basket uprights per side
      for (const fz of [-0.8, 0.75, 2.35, 3.9]) {
        asm.box(s * 1.48, ROOF_Y + 0.1, fz, 0.065, 0.18, 0.14, armor, MAT.PLASTIC);
        asm.box(s * 1.48, (rkY + rkTopY) * 0.5, fz, 0.048, 0.16, 0.048, steel, MAT.ALUMINUM);
      }
    }
    // Front & rear upper basket guard rails + 6 floor crossbars
    asm.box(0, rkTopY, -0.88, 2.98, 0.048, 0.048, steel, MAT.ALUMINUM);
    asm.box(0, rkTopY, 3.98, 2.98, 0.048, 0.048, steel, MAT.ALUMINUM);
    for (let k = 0; k < 6; k++) {
      const cz = lerp(-0.85, 3.95, k / 5);
      asm.box(0, rkY, cz, 2.98, 0.048, 0.06, steel, MAT.ALUMINUM);
    }
    // 4 Front-Mounted Expedition Roof Spot Lamps on Light Bar!
    for (const lx of [-0.92, -0.32, 0.32, 0.92]) {
      const pod = new T.CylinderGeometry(0.125, 0.11, 0.12, 14);
      pod.rotateX(Math.PI / 2);
      asm.add(pod, armor, MAT.PLASTIC, lx, rkY + 0.09, -0.96);
      pod.dispose();
      const lens = new T.CylinderGeometry(0.105, 0.105, 0.025, 14);
      lens.rotateX(Math.PI / 2);
      asm.add(lens, "#f2e6c8", MAT.LAMP_LENS, lx, rkY + 0.09, -1.02);
      lens.dispose();
    }
    // Expedition traction recovery board mounted cleanly on left roof rack side
    asm.chamferBox(-1.54, rkY + 0.08, 2.35, 0.05, 0.24, 1.55, 0.01, "#b86b2c", MAT.PLASTIC);
  }

  // 6. Boxy Rear Swing-Gate, Rear Climbing Ladder, Exposed Hinges & Full-Size Beadlock Spare Wheel!
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rTopGrid: Vec3[][] = [];
  for (const z of [Z_DOOR_REAR, Z_REAR_AXLE, Z_REAR_BUMPER_SEAM, Z_TAIL - 0.08]) {
    const bY = beltY(z);
    rTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0) - 0.02, bY + 0.02, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: true });

  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.4, 0.75, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.004, 4.66, Z_TAIL - 0.06]) {
      const y = lerp(SILL_Y + 0.22, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

  asm.chamferBox(0, 1.66, Z_TAIL - 0.14, tailW * 1.92, 0.96, 0.24, 0.024, paint, bodySlot);
  for (const s of [-1, 1]) {
    asm.box(s * (tailW * 0.78), 1.64, Z_TAIL - 0.05, 0.28, 0.68, 0.07, armor, MAT.PLASTIC);
    // Upper amber indicator & lower reverse chambers in vertical corner lights
    asm.box(s * (tailW * 0.78), 1.9, Z_TAIL - 0.015, 0.22, 0.12, 0.025, "#cc711c", MAT.LAMP_LENS);
    asm.box(s * (tailW * 0.78), 1.38, Z_TAIL - 0.015, 0.22, 0.1, 0.025, "#d8dfe5", MAT.LAMP_LENS);
  }
  asm.chamferBox(0, 1.06, Z_TAIL - 0.04, tailW * 2.02, 0.28, 0.42, 0.024, armor, MAT.PLASTIC);
  addLicensePlate(asm, -0.82, 1.48, Z_TAIL + 0.01, false);

  if (lod === 0) {
    addFuelCap(asm, 1, flankX(2.45, 1.72), 1.72, 2.45, paint, bodySlot, false);
    // Exposed rear swing-gate hinges & red rear recovery shackles
    for (const hy of [1.45, 1.95]) {
      asm.chamferBox(1.16, hy, Z_TAIL + 0.01, 0.14, 0.09, 0.06, 0.01, steel, MAT.ALUMINUM);
    }
    for (const s of [-1, 1]) {
      asm.chamferBox(s * 0.88, 1.02, Z_TAIL + 0.18, 0.1, 0.12, 0.12, 0.015, "#a62b22", MAT.PAINT_SATIN);
    }
    // Tubular Expedition Climbing Ladder on left rear quarter/tailgate!
    for (const lx of [-1.22, -0.78]) {
      asm.tube([lx, 1.24, Z_TAIL + 0.06], [lx, ROOF_Y + 0.14, Z_ROOF_REAR + 0.26], 0.028, 0.028, 8, steel, MAT.ALUMINUM);
    }
    for (let r = 0; r < 5; r++) {
      const f = (r + 0.5) / 5;
      asm.tube(
        [-1.22, lerp(1.3, ROOF_Y, f), lerp(Z_TAIL + 0.06, Z_ROOF_REAR + 0.28, f)],
        [-0.78, lerp(1.3, ROOF_Y, f), lerp(Z_TAIL + 0.06, Z_ROOF_REAR + 0.28, f)],
        0.024,
        0.024,
        8,
        steel,
        MAT.ALUMINUM,
      );
    }

    // Proper Swing-Arm Carrier Bracket + Full-Size 6-Spoke Beadlock Spare Wheel & Lugged Tire!
    const spX = 0.28;
    const spY = 1.9;
    const spZ = Z_TAIL + 0.34;
    const spR = TIRE_R * 0.86;
    const spRimR = spR * 0.56;
    // Heavy-duty tubular swing-arm carrier mount
    asm.chamferBox(spX, spY, Z_TAIL + 0.08, 0.42, 0.36, 0.28, 0.02, steel, MAT.PLASTIC);
    const spareTire = new T.CylinderGeometry(spR, spR, 0.52, 24);
    spareTire.rotateX(Math.PI / 2);
    asm.add(spareTire, "#1a1c20", MAT.RUBBER, spX, spY, spZ);
    spareTire.dispose();
    // Molded 3D tread lugs around the rear spare tire!
    for (let k = 0; k < 16; k++) {
      const ang = (k * Math.PI * 2) / 16;
      const lug = new T.BoxGeometry(0.11, 0.05, 0.5);
      lug.rotateZ(ang);
      asm.add(lug, "#17191d", MAT.RUBBER, spX + Math.cos(ang) * spR, spY + Math.sin(ang) * spR, spZ);
      lug.dispose();
    }
    // Beadlock alloy rim + 6 spokes + lug nuts on spare wheel!
    const spareRim = new T.CylinderGeometry(spRimR, spRimR, 0.46, 20);
    spareRim.rotateX(Math.PI / 2);
    asm.add(spareRim, "#343a42", MAT.ALUMINUM, spX, spY, spZ + 0.02);
    spareRim.dispose();
    const spareRing = new T.TorusGeometry(spRimR * 0.94, 0.038, 8, 22);
    asm.add(spareRing, "#555d68", MAT.ALUMINUM, spX, spY, spZ + 0.23);
    spareRing.dispose();
    for (let j = 0; j < 6; j++) {
      const ang = (j * Math.PI * 2) / 6;
      asm.pillar(
        [spX + Math.cos(ang) * spRimR * 0.25, spY + Math.sin(ang) * spRimR * 0.25, spZ + 0.2],
        [spX + Math.cos(ang) * spRimR * 0.88, spY + Math.sin(ang) * spRimR * 0.88, spZ + 0.23],
        0.095,
        0.055,
        "#555d68",
        MAT.ALUMINUM,
        false,
      );
    }
    const spareHub = new T.CylinderGeometry(spRimR * 0.24, spRimR * 0.26, 0.1, 14);
    spareHub.rotateX(Math.PI / 2);
    asm.add(spareHub, armor, MAT.PLASTIC, spX, spY, spZ + 0.22);
    spareHub.dispose();

    // Rugged side-exit/rear-corner steel exhaust connected to underbody muffler
    addUnderbodyExhaust(asm, Z_TAIL - 0.06, 0.84, [-tailW * 0.68], 0.082, false);
  }

  // 7. Heavy-Duty 6-Spoke Beadlock All-Terrain Wheels (now with 3D tread lugs!)
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_FRONT_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.64,
    rimRatio: 0.56,
    design: "offroad6",
    rimColor: "#4b525c",
    caliperColor: "#3a4048",
    centerCapColor: "#22262c",
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_REAR_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_REAR_AXLE,
    tireR: TIRE_R,
    width: 0.64,
    rimRatio: 0.56,
    design: "offroad6",
    rimColor: "#4b525c",
    caliperColor: "#3a4048",
    centerCapColor: "#22262c",
    lod,
  });

  // 8. Large Utility Towing Mirrors, Exposed Door Handles & High-Command SUV Interior
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mz = Z_WS_BASE + 0.22;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.pillar([s * (mx - 0.04), mbY + 0.05, mz], [s * (mx + 0.2), mbY + 0.14, mz + 0.04], 0.036, 0.036, armor, MAT.PLASTIC, false);
      asm.chamferBox(s * (mx + 0.24), mbY + 0.24, mz + 0.04, 0.24, 0.34, 0.14, 0.022, armor, MAT.PLASTIC);
      asm.box(s * (mx + 0.24), mbY + 0.24, mz + 0.11, 0.2, 0.28, 0.015, "#cfd6dc", MAT.CHROME);
      for (const hz of [-0.28, 1.38]) {
        asm.chamferBox(s * (flankX(hz, 1.86) + 0.025), 1.86, hz, 0.055, 0.06, 0.28, 0.01, armor, MAT.PLASTIC);
      }
    }

    addCockpitInterior(asm, {
      w: W,
      floorY: SILL_Y + 0.22,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.44,
      seatZ: -0.1,
      rearWallZ: Z_DOOR_REAR + 0.85,
      leatherColor: "#47372b",
      fabricColor: "#363b36",
      accentColor: "#755d45",
      rearBench: true,
    });
  } else {
    const gGlass = buildSummit4x4Glass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
