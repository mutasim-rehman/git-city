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
 * Regent 58 (cm7)
 * Family: Late-1950s American Luxury Hardtop Coupe (1958 Eldorado / Bel Air / 300D)
 *
 * Refined Luxury Proportions & Elegance:
 * - Lower, sleeker, longer luxury hardtop roofline (ROOF_Y = 2.74) with cantilevered
 *   1958 jet-age rear roof overhang visor and panoramic wraparound windshield
 * - Sculpted hooded fender cannons with recessed quad chrome-bezel round headlamps
 *   behind clear glass domes, sweeping curved chrome bullet-bar grille & two-tier bumper
 * - Flowing contoured chrome side spear widening into a classic two-tone rear quarter
 *   luxury trim cove framed in polished chrome
 * - Gracefully canted outward jet-age sculpted tailfins capped with chrome ridge spears
 *   and twin circular chrome-bezel rocket taillights
 * - Wide whitewall tires with gleaming chrome baby-moon dish hubcaps
 */

const W = 2.04;
const L = 5.1;
const Z_FRONT_AXLE = -3.02;
const Z_REAR_AXLE = 2.84;
const TIRE_R = 0.72;
const ARCH_R = 0.8;
const SILL_Y = 0.34;

const Z_NOSE = -L;
const Z_BUMPER_SEAM = -4.22;
const Z_DOOR_FRONT = -1.82;
const Z_DOOR_REAR = 1.38;
const Z_REAR_BUMPER_SEAM = 4.46;
const Z_TAIL = L;

// Sleek, low-slung 1958 hardtop coupe greenhouse (lowered from 2.90 -> 2.74 for luxury elegance!)
const Z_WS_BASE = -1.76;
const Z_WS_TOP = -0.68;
const Z_ROOF_REAR = 1.44;
const Z_REAR_GLASS_BASE = 2.52;
const ROOF_Y = 2.74;

function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    return lerp(1.5, 1.66, Math.pow(t, 0.7));
  }
  if (z <= Z_REAR_GLASS_BASE) {
    // Subtle classic 50s beltline dip across the door rising smoothly into the rear quarter fin!
    const u = (z - Z_WS_BASE) / (Z_REAR_GLASS_BASE - Z_WS_BASE);
    return 1.66 - 0.035 * Math.sin(u * Math.PI) + 0.03 * smoothstep(0.55, 1, u);
  }
  const t = clamp((z - Z_REAR_GLASS_BASE) / (Z_TAIL - Z_REAR_GLASS_BASE), 0, 1);
  return lerp(1.69, 1.6, t);
}

function planHalfW(z: number): number {
  const frontTaper = lerp(0.89, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.6, z));
  const rearTaper = lerp(1.0, 0.91, smoothstep(Z_REAR_AXLE + 0.6, Z_TAIL, z));
  return W * frontTaper * rearTaper;
}

function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);
  if (v < 0.18) return baseW * lerp(0.9, 0.99, v / 0.18);
  if (v < 0.76) return baseW * (0.99 + 0.026 * Math.sin(((v - 0.18) / 0.58) * Math.PI));
  return baseW * lerp(0.992, 0.915, (v - 0.76) / 0.24);
}

function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const hw = planHalfW(z) * 0.75;
  const u = clamp(xAbs / Math.max(0.2, hw), 0, 1);
  return bY + 0.085 * (1 - u * u) + 0.018 * (1 - u);
}

function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.89;
  const roof =
    1.54 *
    lerp(0.94, 1.0, smoothstep(Z_WS_TOP, 0.1, z)) *
    lerp(1.0, 0.94, smoothstep(0.6, Z_ROOF_REAR, z));
  return lerp(base, roof, Math.pow(t, 0.9)) + 0.038 * Math.sin(t * Math.PI);
}

export function getRegent58LightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.14);
  const tailW = planHalfW(Z_TAIL - 0.12);
  return {
    headlights: [
      { x: noseW * 0.69, y: 1.28, z: Z_NOSE + 0.13, w: 0.48, h: 0.24, style: "quadChrome" },
      { x: -noseW * 0.69, y: 1.28, z: Z_NOSE + 0.13, w: 0.48, h: 0.24, style: "quadChrome" },
    ],
    taillights: [
      { x: tailW * 0.84, y: 1.62, z: Z_TAIL - 0.03, w: 0.2, h: 0.42, style: "finRocket" },
      { x: -tailW * 0.84, y: 1.62, z: Z_TAIL - 0.03, w: 0.2, h: 0.42, style: "finRocket" },
    ],
    beamOrigin: [noseW * 0.69, 1.28, Z_NOSE - 0.06],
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

export function buildRegent58Glass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.025;

  // Panoramic sweeping 1958 wraparound windshield
  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4;
    const y = lerp(beltY(Z_WS_BASE) + 0.01, ROOF_Y - 0.06, t);
    const zBase = lerp(Z_WS_BASE + 0.02, Z_WS_TOP + 0.02, t);
    const hw = cabinSideX(zBase, t) - 0.07;
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      row.push([u * hw, y + 0.045 * t * (1 - u * u), zBase - 0.18 * (1 - u * u)]);
    }
    wsGrid.push(row);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  // Sweeping wraparound hardtop rear glass tucked under cantilevered roof visor
  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4;
    const y = lerp(beltY(Z_REAR_GLASS_BASE) + 0.02, ROOF_Y - 0.06, t);
    const zBase = lerp(Z_REAR_GLASS_BASE - 0.04, Z_ROOF_REAR - 0.04, t);
    const hw = cabinSideX(zBase, t) - lerp(0.24, 0.13, t);
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      row.push([u * hw, y + 0.042 * (1 - u * u), zBase + 0.14 * (1 - u * u)]);
    }
    rwGrid.push(row);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  // Pillarless hardtop panoramic side windows
  const sideZBot = [Z_WS_BASE + 0.16, 0.2, 1.92];
  const sideZTop = [Z_WS_TOP + 0.14, 0.2, Z_ROOF_REAR - 0.16];
  for (const s of [1, -1]) {
    const sg: Vec3[][] = [];
    for (let r = 0; r <= 3; r++) {
      const t = r / 3;
      const row: Vec3[] = [];
      for (let c = 0; c < sideZBot.length; c++) {
        const z = lerp(sideZBot[c], sideZTop[c], t);
        const y = lerp(beltY(z) + 0.02, ROOF_Y - 0.07, t);
        row.push([s * (cabinSideX(z, t) - inset), y, z]);
      }
      sg.push(row);
    }
    parts.push(buildGridPatch(sg, 45, s < 0));
  }

  return mergeSimple(parts);
}

/** Clear optical dome lenses over quad round headlamps & rear jet-age rocket tail jewels */
export function buildRegent58LampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.14);
  for (const s of [-1, 1]) {
    const hx = s * noseW * 0.69;
    for (const off of [-0.15, 0.15]) {
      const dome = new T.CylinderGeometry(0.088, 0.088, 0.022, 16);
      dome.rotateX(Math.PI / 2);
      dome.translate(hx + off, 1.28, Z_NOSE + 0.085);
      parts.push(dome.toNonIndexed());
      dome.dispose();
    }
  }
  const tailW = planHalfW(Z_TAIL - 0.12);
  for (const s of [-1, 1]) {
    const rl = new T.BoxGeometry(0.22, 0.44, 0.02);
    rl.translate(s * (tailW * 0.84), 1.62, Z_TAIL - 0.005);
    parts.push(rl.toNonIndexed());
    rl.dispose();
  }
  return mergeSimple(parts);
}

export function buildRegent58(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const chrome = "#d6dee4";
  const ivoryRoof = "#e4dccd";

  // 1. Classic Chrome-Rimmed Wheel Arches & Flowing Luxury Fenders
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
    flareOut: 0.04,
    flareBand: 0.088,
    wellDepth: 0.56,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: chrome,
    lipSlot: MAT.CHROME,
    lod,
  });

  addPolarWheelArchFender(asm, {
    zStart: Z_DOOR_REAR + 0.005,
    zEnd: Z_REAR_BUMPER_SEAM - 0.004,
    zWheel: Z_REAR_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R * 0.94,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "round",
    flareOut: 0.04,
    flareBand: 0.088,
    wellDepth: 0.56,
    paintColor: paint,
    paintSlot: bodySlot,
    lipColor: chrome,
    lipSlot: MAT.CHROME,
    lod,
  });

  // 2. Sweeping Long Luxury Hood & Sculpted Front Fender Cannons
  const hoodZ = [Z_NOSE + 0.14, Z_BUMPER_SEAM, Z_FRONT_AXLE, -2.35, Z_WS_BASE - 0.03];
  const fTopGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.755;
    fTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.045, z],
      [xIn, hoodSurfaceY(xIn, z), z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: true });

  const hoodGrid: Vec3[][] = [];
  for (const z of hoodZ) {
    const hw = planHalfW(z) * 0.744;
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      row.push([u * hw, hoodSurfaceY(Math.abs(u * hw), z), z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 28, flip: false });

  // Sculpted 1958 Chrome Jet-Age Hood Spear & Twin Hood Wind-Splits!
  if (lod === 0) {
    asm.chamferBox(0, hoodSurfaceY(0, -3.35) + 0.03, -3.35, 0.055, 0.038, 2.55, 0.012, chrome, MAT.CHROME, 0.042, 0, 0);
    // Delicate chrome jet hood ornament at leading tip
    const jet = new T.ConeGeometry(0.042, 0.22, 10);
    jet.rotateX(-Math.PI / 2);
    asm.add(jet, chrome, MAT.CHROME, 0, hoodSurfaceY(0, -4.65) + 0.065, -4.68);
    jet.dispose();
  }

  for (const s of [1, -1]) {
    const gp: Vec3[][] = [];
    for (const z of hoodZ) {
      const y = hoodSurfaceY(planHalfW(z) * 0.745, z) - 0.018;
      gp.push([
        [s * planHalfW(z) * 0.735, y, z],
        [s * planHalfW(z) * 0.762, y, z],
      ]);
    }
    asm.patch(gp, "#0c0f14", MAT.PANEL_GAP, { creaseDeg: null, flip: s < 0 });
  }
  asm.box(0, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE - 0.01, planHalfW(Z_WS_BASE) * 1.62, 0.05, 0.16, "#1b1f26", MAT.PLASTIC);
  if (lod === 0) {
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.018, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0), true);
  }

  // 3. Long Sweeping Hardtop Doors, Contoured Chrome Spear & Classic Two-Tone Rear Quarter Cove!
  const doorZ = [Z_DOOR_FRONT + 0.005, -0.7, 0.35, Z_DOOR_REAR - 0.005];
  const doorGrid: Vec3[][] = [];
  for (const v of [0.0, 0.18, 0.48, 0.78, 1.0]) {
    const row: Vec3[] = [];
    for (const z of doorZ) {
      const y = lerp(SILL_Y, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    doorGrid.push(row);
  }
  asm.patch(doorGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  const doorTopGrid: Vec3[][] = [];
  for (const z of doorZ) {
    const bY = beltY(z);
    doorTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0), bY + 0.014, z],
    ]);
  }
  asm.patch(doorTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_DOOR_REAR, SILL_Y, beltY(Z_DOOR_REAR), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);

  // Flowing 1958 Contoured Chrome Side Spear (cleanly segmented around front & rear chrome wheel arches!)
  const addChromeSpearSeg = (zs: number[]) => {
    const grid: Vec3[][] = [];
    for (const z of zs) {
      const ySpear = 1.32 + 0.06 * smoothstep(1.2, 4.8, z);
      const x = flankX(z, ySpear);
      grid.push([
        [x - 0.004, ySpear - 0.03, z],
        [x + 0.03, ySpear, z],
        [x - 0.004, ySpear + 0.03, z],
      ]);
    }
    asm.patch(grid, chrome, MAT.CHROME, { mirrorX: true, creaseDeg: 30, flip: true });
  };
  // Front fender leading spear, main mid-body door spear, and rear quarter trailing rocket spear
  addChromeSpearSeg([-4.62, -4.34, -3.98]);
  addChromeSpearSeg([-2.06, Z_DOOR_FRONT, -0.35, Z_DOOR_REAR, 1.94]);
  addChromeSpearSeg([3.74, 4.18, Z_REAR_BUMPER_SEAM, 4.86]);

  // Classic 1958 Two-Tone Satin-Ivory Luxury Side Cove framed cleanly between front & rear wheel arches!
  const coveZ = [-1.96, -1.2, -0.1, 0.95, 1.92];
  const coveGrid: Vec3[][] = [];
  const lowerTrimGrid: Vec3[][] = [];
  for (const z of coveZ) {
    const t = clamp((z - -1.96) / (1.92 - -1.96), 0, 1);
    const yTop = 1.32 + 0.06 * smoothstep(1.2, 4.8, z) - 0.028;
    const yBot = yTop - lerp(0.14, 0.28, smoothstep(0, 1, t));
    const xT = flankX(z, yTop) + 0.006;
    const xB = flankX(z, yBot) + 0.006;
    coveGrid.push([
      [xB, yBot, z],
      [xT, yTop, z],
    ]);
    lowerTrimGrid.push([
      [xB - 0.004, yBot - 0.018, z],
      [xB + 0.02, yBot, z],
      [xB - 0.004, yBot + 0.018, z],
    ]);
  }
  asm.patch(coveGrid, ivoryRoof, MAT.PAINT_SATIN, { mirrorX: true, creaseDeg: 28, flip: true });
  asm.patch(lowerTrimGrid, chrome, MAT.CHROME, { mirrorX: true, creaseDeg: 30, flip: true });

  for (const s of [1, -1]) {
    // Gleaming full chrome rocker panel molding
    asm.chamferBox(s * (W * 0.93), SILL_Y + 0.05, -0.08, 0.12, 0.11, Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02, 0.016, chrome, MAT.CHROME);
    // Chrome beltline window sweep molding
    asm.box(s * (cabinSideX(0, 0) + 0.01), beltY(0) + 0.02, (Z_WS_BASE + Z_REAR_GLASS_BASE) * 0.5, 0.038, 0.034, Z_REAR_GLASS_BASE - Z_WS_BASE - 0.16, chrome, MAT.CHROME);
  }
  asm.box(0, SILL_Y + 0.05, 0, W * 1.6, 0.1, L * 1.84, "#13161b", MAT.PANEL_GAP);

  // 4. Elegant Late-1950s American Luxury Front Fascia: Curved Chrome Grille, Hooded Quad Lamps & Two-Tier Bumper!
  const noseW = planHalfW(Z_NOSE + 0.12);
  const fWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.3, 0.68, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_NOSE + 0.12, -4.6, Z_BUMPER_SEAM - 0.004]) {
      const y = lerp(SILL_Y + 0.08, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Solid sculpted painted nose header & upper headlamp brow beam
  asm.chamferBox(0, 1.44, Z_NOSE + 0.22, noseW * 1.9, 0.34, 0.24, 0.03, paint, bodySlot);
  // Wide recessed luxury chrome horizontal-and-bullet grille spanning full nose width!
  const grilleW = noseW * 1.78;
  asm.box(0, 0.98, Z_NOSE + 0.17, grilleW, 0.38, 0.12, "#10141a", MAT.PANEL_GAP);
  asm.chamferBox(0, 1.17, Z_NOSE + 0.11, grilleW + 0.06, 0.048, 0.14, 0.012, chrome, MAT.CHROME);
  if (lod === 0) {
    // Classic 1958 horizontal chrome grille bars + vertical chrome tooth bullets!
    for (const gy of [0.89, 0.98, 1.07]) {
      asm.box(0, gy, Z_NOSE + 0.11, grilleW - 0.04, 0.022, 0.05, chrome, MAT.CHROME);
    }
    for (let j = -6; j <= 6; j++) {
      asm.box(j * (grilleW / 14), 0.98, Z_NOSE + 0.115, 0.022, 0.34, 0.04, chrome, MAT.CHROME);
    }
    addNorthstarBadge(asm, 0, 1.42, Z_NOSE + 0.09, true, 0.062);
    addLicensePlate(asm, 0, 0.68, Z_NOSE - 0.18, true);
  }

  // Sculpted Hooded Fender Cannon Eyebrows + Quad Chrome-Bezel Round Headlamps!
  for (const s of [-1, 1]) {
    const hx = s * noseW * 0.69;
    // Chrome-trimmed hooded headlamp visor brow
    asm.chamferBox(hx, 1.44, Z_NOSE + 0.11, 0.64, 0.085, 0.36, 0.024, paint, bodySlot);
    asm.box(hx, 1.395, Z_NOSE - 0.06, 0.62, 0.022, 0.04, chrome, MAT.CHROME);
    asm.box(hx, 1.28, Z_NOSE + 0.18, 0.56, 0.24, 0.09, "#12161d", MAT.PANEL_GAP);
    if (lod === 0) {
      for (const off of [-0.15, 0.15]) {
        const ring = new T.TorusGeometry(0.094, 0.022, 8, 20);
        asm.add(ring, chrome, MAT.CHROME, hx + off, 1.28, Z_NOSE + 0.1);
        ring.dispose();
      }
      // Integrated amber parking/turn jewel lamps recessed inside outer bumper ends
      asm.box(s * (noseW * 0.78), 0.74, Z_NOSE - 0.15, 0.22, 0.085, 0.04, "#d67b1f", MAT.LAMP_LENS);
    }
  }

  // Sweeping Two-Tier Full-Width Polished Chrome Front Bumper with Sleek Dagmar Bullet Guards!
  asm.chamferBox(0, 0.7, Z_NOSE + 0.04, noseW * 2.04, 0.25, 0.42, 0.045, chrome, MAT.CHROME);
  asm.chamferBox(0, 0.54, Z_NOSE + 0.12, noseW * 1.94, 0.12, 0.3, 0.028, chrome, MAT.CHROME);
  for (const s of [-1, 1]) {
    const bullet = new T.CylinderGeometry(0.055, 0.095, 0.26, 14);
    bullet.rotateX(-Math.PI / 2);
    asm.add(bullet, chrome, MAT.CHROME, s * (noseW * 0.44), 0.74, Z_NOSE - 0.2);
    bullet.dispose();
    asm.chamferBox(s * (noseW * 0.44), 0.74, Z_NOSE - 0.12, 0.14, 0.34, 0.16, 0.03, chrome, MAT.CHROME);
  }

  // 5. Sleek Lowered Contrasting Ivory Hardtop Roof with Cantilevered Jet-Age Rear Visor Overhang!
  const roofZ = [Z_WS_TOP, 0.0, 0.85, Z_ROOF_REAR + 0.22]; // Extended +0.22 cantilevered rear overhang visor!
  const roofGrid: Vec3[][] = [];
  for (const z of roofZ) {
    const rw = cabinSideX(Math.min(z, Z_ROOF_REAR), 1) - 0.04;
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      const visorDrop = z > Z_ROOF_REAR ? -0.025 : 0;
      row.push([u * rw, ROOF_Y + 0.06 * (1 - u * u) + visorDrop, z]);
    }
    roofGrid.push(row);
  }
  asm.patch(roofGrid, ivoryRoof, bodySlot, { creaseDeg: 28, flip: false });
  asm.box(0, ROOF_Y - 0.03, (Z_WS_TOP + Z_ROOF_REAR) * 0.5, 2.68, 0.045, Z_ROOF_REAR - Z_WS_TOP - 0.06, "#3a322a", MAT.FABRIC);

  // Sculpted ivory roof rails with crisp polished chrome drip moldings!
  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    const zClamp = Math.min(z, Z_ROOF_REAR);
    railGrid[0].push([cabinSideX(zClamp, 0.94), ROOF_Y - 0.075, z]);
    railGrid[1].push([cabinSideX(zClamp, 1) - 0.035, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, ivoryRoof, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });
  for (const s of [-1, 1]) {
    asm.box(s * (cabinSideX(0.3, 0.96) + 0.012), ROOF_Y - 0.06, (Z_WS_TOP + Z_ROOF_REAR + 0.2) * 0.5, 0.028, 0.028, Z_ROOF_REAR - Z_WS_TOP + 0.22, chrome, MAT.CHROME);
  }
  asm.chamferBox(0, ROOF_Y - 0.02, Z_WS_TOP, cabinSideX(Z_WS_TOP, 1) * 1.88, 0.075, 0.12, 0.02, ivoryRoof, bodySlot);
  asm.chamferBox(0, ROOF_Y - 0.025, Z_ROOF_REAR + 0.16, cabinSideX(Z_ROOF_REAR, 1) * 1.86, 0.065, 0.14, 0.02, ivoryRoof, bodySlot);

  if (lod === 0) {
    // Gleaming chrome perimeter windshield & rear-glass frames
    addGlassPerimeterGasket(
      asm,
      beltY(Z_WS_BASE) + 0.01,
      Z_WS_BASE + 0.02,
      cabinSideX(Z_WS_BASE, 0) - 0.07,
      ROOF_Y - 0.055,
      Z_WS_TOP + 0.01,
      cabinSideX(Z_WS_TOP, 1) - 0.07,
      chrome,
      MAT.CHROME,
    );
    addGlassPerimeterGasket(
      asm,
      beltY(Z_REAR_GLASS_BASE) + 0.02,
      Z_REAR_GLASS_BASE - 0.04,
      cabinSideX(Z_REAR_GLASS_BASE, 0) - 0.22,
      ROOF_Y - 0.055,
      Z_ROOF_REAR - 0.02,
      cabinSideX(Z_ROOF_REAR, 1) - 0.12,
      chrome,
      MAT.CHROME,
    );
  }

  // Polished chrome wraparound A-pillars & sleek sweeping ivory hardtop C-pillar sail panels
  asm.pillar(
    [cabinSideX(Z_WS_BASE, 0) - 0.03, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE + 0.03],
    [cabinSideX(Z_WS_TOP, 1) - 0.03, ROOF_Y - 0.02, Z_WS_TOP + 0.02],
    0.082,
    0.09,
    chrome,
    MAT.CHROME,
    true,
  );
  const cPillarGrid: Vec3[][] = [];
  for (let r = 0; r <= 3; r++) {
    const t = r / 3;
    const zF = lerp(1.92, Z_ROOF_REAR - 0.18, t);
    const zR = lerp(Z_REAR_GLASS_BASE + 0.02, Z_ROOF_REAR + 0.06, t);
    const y = lerp(beltY(zR), ROOF_Y - 0.015, t);
    const xF = cabinSideX(zF, t);
    const xR = cabinSideX(zR, t);
    cPillarGrid.push([
      [xF, y, zF],
      [xR + 0.01, y, lerp(zF, zR, 0.65)],
      [xR - lerp(0.24, 0.13, t), y + 0.02, zR],
    ]);
  }
  asm.patch(cPillarGrid, ivoryRoof, bodySlot, { mirrorX: true, creaseDeg: 28, flip: false });

  // 6. GRACEFULLY CANTED 1958 JET-AGE TAILFINS, CHROME CROWN SPEARS & TWIN ROCKET TAILLIGHTS!
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rTopZ = [Z_DOOR_REAR, Z_REAR_GLASS_BASE, 3.55, Z_REAR_BUMPER_SEAM, Z_TAIL - 0.08];
  const rTopGrid: Vec3[][] = [];
  for (const z of rTopZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = z < Z_REAR_GLASS_BASE ? cabinSideX(z, 0) - 0.03 : planHalfW(z) * 0.74;
    rTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.02, z],
      [xIn, bY + 0.028, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  const trunkZ = [Z_REAR_GLASS_BASE, 3.4, 4.3, Z_TAIL - 0.1];
  const trunkGrid: Vec3[][] = [];
  for (const z of trunkZ) {
    const dw = planHalfW(z) * 0.72;
    const bY = beltY(z);
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      row.push([u * dw, bY + 0.048 * (1 - u * u), z]);
    }
    trunkGrid.push(row);
  }
  asm.patch(trunkGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  // Gracefully Sculpted, Slightly Outward-Canted Late-1950s Tailfins (smooth S-rise!)
  const finZ = [1.8, 2.55, 3.45, 4.35, Z_TAIL - 0.06];
  const finOutGrid: Vec3[][] = [];
  const finInGrid: Vec3[][] = [];
  for (const z of finZ) {
    const t = clamp((z - 1.8) / (Z_TAIL - 0.06 - 1.8), 0, 1);
    const bY = beltY(z);
    const finH = 0.42 * smoothstep(0, 1, Math.pow(t, 0.85));
    const cantOut = 0.065 * t; // Classic Cadillac / Plymouth subtle outward jet flare!
    const xOuter = flankX(z, bY) - 0.03;
    const xRidge = xOuter - 0.02 + cantOut;
    const xInner = xOuter - 0.25;
    finOutGrid.push([
      [xOuter, bY - 0.02, z],
      [xRidge, bY + finH, z],
    ]);
    finInGrid.push([
      [xRidge, bY + finH, z],
      [xInner, bY + 0.02, z],
    ]);
  }
  asm.patch(finOutGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });
  asm.patch(finInGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: true });

  // Polished Chrome Fin Crown Spears & Twin Stacked Chrome Rocket Taillight Nacelles!
  for (const s of [-1, 1]) {
    asm.pillar(
      [s * (planHalfW(1.85) * 0.9), beltY(1.85) + 0.02, 1.85],
      [s * (tailW * 0.88), beltY(Z_TAIL - 0.06) + 0.42, Z_TAIL - 0.06],
      0.048,
      0.05,
      chrome,
      MAT.CHROME,
      false,
    );
    // Sculpted chrome rocket tailfin bezel housing twin stacked round jewel rings
    asm.chamferBox(s * (tailW * 0.84), 1.62, Z_TAIL - 0.1, 0.24, 0.5, 0.18, 0.03, chrome, MAT.CHROME);
    if (lod === 0) {
      for (const ry of [1.49, 1.74]) {
        const ring = new T.TorusGeometry(0.088, 0.022, 8, 18);
        asm.add(ring, chrome, MAT.CHROME, s * (tailW * 0.84), ry, Z_TAIL - 0.01);
        ring.dispose();
      }
    }
  }

  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.32, 0.68, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.004, 4.78, Z_TAIL - 0.08]) {
      const y = lerp(SILL_Y + 0.08, beltY(z), v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Rear fascia deck panel + sculpted chrome trunk garnish + V-badge + molded license plate
  asm.chamferBox(0, 1.24, Z_TAIL - 0.16, tailW * 1.84, 0.66, 0.24, 0.026, paint, bodySlot);
  asm.chamferBox(0, 1.4, Z_TAIL - 0.035, tailW * 1.42, 0.055, 0.045, 0.012, chrome, MAT.CHROME);
  addLicensePlate(asm, 0, 1.12, Z_TAIL - 0.02, false);
  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.4, Z_TAIL - 0.01, false, 0.058);
    addFuelCap(asm, -1, flankX(2.4, 1.44), 1.44, 2.4, paint, bodySlot, false);
  }

  // Sculpted Full-Width Chrome Rear Bumper with Dagmar Overriders & Integrated Exhaust Outlets!
  asm.chamferBox(0, 0.7, Z_TAIL - 0.04, tailW * 2.04, 0.26, 0.42, 0.045, chrome, MAT.CHROME);
  for (const s of [-1, 1]) {
    asm.chamferBox(s * (tailW * 0.44), 0.76, Z_TAIL + 0.16, 0.14, 0.38, 0.18, 0.032, chrome, MAT.CHROME);
  }
  if (lod === 0) {
    addUnderbodyExhaust(asm, Z_TAIL + 0.03, 0.48, [-tailW * 0.62, tailW * 0.62], 0.078, true);
  }

  // 7. Wide Whitewall Tires & Polished Chrome Baby-Moon Dish Hubcaps
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_FRONT_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.5,
    rimRatio: 0.58,
    design: "classicWhitewall",
    rimColor: chrome,
    caliperColor: "#383e46",
    centerCapColor: chrome,
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_REAR_AXLE) - 0.24,
    y: TIRE_R,
    z: Z_REAR_AXLE,
    tireR: TIRE_R,
    width: 0.5,
    rimRatio: 0.58,
    design: "classicWhitewall",
    rimColor: chrome,
    caliperColor: "#383e46",
    centerCapColor: chrome,
    lod,
  });

  // 8. Chrome Bullet Mirrors, Chrome Door Handles & Classic Two-Tone Leather Interior
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mz = Z_WS_BASE + 0.28;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.pillar([s * (mx - 0.03), mbY + 0.01, mz], [s * (mx + 0.18), mbY + 0.12, mz + 0.04], 0.034, 0.04, chrome, MAT.CHROME, false);
      const mirrorPod = new T.SphereGeometry(0.135, 16, 12);
      mirrorPod.scale(1.1, 0.85, 1.35);
      asm.add(mirrorPod, chrome, MAT.CHROME, s * (mx + 0.2), mbY + 0.14, mz + 0.04);
      mirrorPod.dispose();
      asm.chamferBox(s * (flankX(0.68, 1.44) + 0.018), 1.44, 0.68, 0.045, 0.055, 0.3, 0.012, chrome, MAT.CHROME);
    }

    addCockpitInterior(asm, {
      w: W,
      floorY: SILL_Y + 0.14,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.44,
      seatZ: 0.08,
      rearWallZ: Z_REAR_GLASS_BASE - 0.24,
      leatherColor: "#75382e",
      fabricColor: "#c8bca8",
      accentColor: "#9c483a",
      classic: true,
      rearBench: true,
    });
  } else {
    const gGlass = buildRegent58Glass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
