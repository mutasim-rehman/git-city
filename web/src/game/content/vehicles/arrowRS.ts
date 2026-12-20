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
 * Arrow RS (cm3)
 * Family: Modern Mid-Engine Supercar
 *
 * Distinct architectural silhouette:
 * - Cab-forward ultra-low teardrop cockpit (ROOF_Y = 2.40)
 * - Sharply dipping wedge front hood with low carbon aero splitter & twin nostrils
 * - Dramatic hourglass side waist feeding deep recessed mid-engine side air scoops
 * - Wide sculpted flying rear buttresses flanking a flat louvered mid-engine decklid
 * - Slim angular LED blade headlights & split supercar LED rear clusters
 * - High central twin exhausts, aggressive multi-fin diffuser & chassis-mounted GT wing
 */

const W = 2.1;
const L = 4.52;
const Z_FRONT_AXLE = -2.78;
const Z_REAR_AXLE = 2.68;
const TIRE_R = 0.72;
const ARCH_R = 0.8;
const SILL_Y = 0.28;

const Z_NOSE = -L;
const Z_BUMPER_SEAM = -3.72;
const Z_DOOR_FRONT = -1.62;
const Z_DOOR_REAR = 1.18;
const Z_REAR_BUMPER_SEAM = 4.02;
const Z_TAIL = L;

// Cab-forward supercar greenhouse
const Z_WS_BASE = -2.14;
const Z_WS_TOP = -0.52;
const Z_ROOF_REAR = 0.62;
const Z_BUTTRESS_END = 3.55;
const ROOF_Y = 2.42;

function beltY(z: number): number {
  if (z < Z_WS_BASE) {
    const t = clamp((z - Z_NOSE) / (Z_WS_BASE - Z_NOSE), 0, 1);
    const wedge = lerp(1.06, 1.54, Math.pow(t, 0.72));
    // Sculpted high front fender brow arching cleanly over front wheel
    const frontBrow =
      0.14 * Math.exp(-Math.pow((z - Z_FRONT_AXLE) / 0.78, 2));
    return wedge + frontBrow;
  }
  if (z <= Z_DOOR_REAR) {
    const t = (z - Z_WS_BASE) / (Z_DOOR_REAR - Z_WS_BASE);
    return lerp(1.54, 1.62, smoothstep(0, 1, t));
  }
  // High muscular mid-engine rear haunches rising behind the cabin
  const t = clamp((z - Z_DOOR_REAR) / (Z_TAIL - Z_DOOR_REAR), 0, 1);
  return lerp(1.62, 1.72, smoothstep(0, 0.45, t)) - 0.04 * smoothstep(0.65, 1, t);
}

function planHalfW(z: number): number {
  const frontTaper = lerp(0.83, 1.0, smoothstep(Z_NOSE, Z_BUMPER_SEAM + 0.55, z));
  const rearTaper = lerp(1.0, 0.94, smoothstep(Z_REAR_AXLE + 0.6, Z_TAIL, z));
  let x = W * frontTaper * rearTaper;
  // Pronounced supercar waist pinch behind front wheel + wide muscular rear haunch
  const waist = Math.exp(-Math.pow((z + 0.35) / 1.15, 2));
  x -= 0.1 * waist;
  const rearHaunch = Math.exp(-Math.pow((z - Z_REAR_AXLE) / 1.4, 2));
  x += 0.095 * rearHaunch;
  return x;
}

function flankX(z: number, y: number): number {
  const baseW = planHalfW(z);
  const topY = beltY(z);
  const v = clamp((y - SILL_Y) / Math.max(0.2, topY - SILL_Y), 0, 1);

  if (v < 0.2) return baseW * lerp(0.89, 0.985, v / 0.2);
  if (v < 0.7) {
    const k = (v - 0.2) / 0.5;
    return baseW * (0.985 + 0.025 * Math.sin(k * Math.PI));
  }
  const k = (v - 0.7) / 0.3;
  return baseW * lerp(0.99, 0.895, k * k * 0.4 + k * 0.6);
}

function hoodSurfaceY(xAbs: number, z: number): number {
  const bY = beltY(z);
  const maxW = planHalfW(z) * 0.72;
  const u = clamp(xAbs / Math.max(0.2, maxW), 0, 1);
  // Supercar hood dips slightly in center between raised front fender crests!
  const trough = -0.055 * (1 - u * u) * smoothstep(Z_NOSE + 0.3, Z_FRONT_AXLE + 0.5, z);
  return bY + trough + 0.02;
}

function cabinSideX(z: number, t: number): number {
  const base = planHalfW(z) * 0.84;
  // Narrow teardrop canopy tapering smoothly toward rear engine bay
  const roof =
    1.26 *
    lerp(0.92, 1.0, smoothstep(Z_WS_TOP - 0.2, -0.1, z)) *
    lerp(1.0, 0.86, smoothstep(0.15, Z_ROOF_REAR + 0.3, z));
  return lerp(base, roof, Math.pow(t, 0.92)) + 0.03 * Math.sin(t * Math.PI);
}

export function getArrowRSLightRig(): VehicleLightRig {
  const noseW = planHalfW(Z_NOSE + 0.16);
  return {
    headlights: [
      {
        x: noseW * 0.66,
        y: 0.99,
        z: Z_NOSE + 0.15,
        w: 0.68,
        h: 0.08,
        style: "angularBlade",
        yaw: -0.22,
        pitch: -0.16,
      },
      {
        x: -noseW * 0.66,
        y: 0.99,
        z: Z_NOSE + 0.15,
        w: 0.68,
        h: 0.08,
        style: "angularBlade",
        yaw: 0.22,
        pitch: -0.16,
      },
    ],
    taillights: [
      {
        x: 0,
        y: 1.38,
        z: Z_TAIL - 0.03,
        w: planHalfW(Z_TAIL - 0.1) * 1.66,
        h: 0.09,
        style: "supercarLed",
      },
    ],
    beamOrigin: [noseW * 0.65, 0.98, Z_NOSE - 0.05],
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

export function buildArrowRSGlass(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const inset = 0.025;

  // 1. Steep wraparound supercar windshield
  const wsGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4;
    const y = lerp(beltY(Z_WS_BASE) + 0.01, ROOF_Y - 0.05, t);
    const zBase = lerp(Z_WS_BASE + 0.03, Z_WS_TOP + 0.02, t);
    const halfW = cabinSideX(zBase, t) - 0.07;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * halfW;
      const zCurve = zBase - 0.16 * (1 - u * u);
      const yCrown = 0.04 * t * (1 - u * u);
      row.push([x, y + yCrown, zCurve]);
    }
    wsGrid.push(row);
  }
  parts.push(buildGridPatch(wsGrid, 45, false));

  // 2. Vertical rear cabin bulkhead glass behind seats (mid-engine!)
  const rwGrid: Vec3[][] = [];
  for (let r = 0; r <= 2; r++) {
    const t = r / 2;
    const y = lerp(beltY(Z_DOOR_REAR) + 0.06, ROOF_Y - 0.06, t);
    const z = lerp(Z_ROOF_REAR + 0.42, Z_ROOF_REAR + 0.02, t);
    const hw = cabinSideX(z, t) - 0.24;
    rwGrid.push([
      [-hw, y, z],
      [0, y + 0.03, z + 0.04],
      [hw, y, z],
    ]);
  }
  parts.push(buildGridPatch(rwGrid, 45, true));

  // 3. Sleek teardrop side windows
  const sideZBot = [Z_WS_BASE + 0.16, -0.5, 0.92];
  const sideZTop = [Z_WS_TOP + 0.12, 0.02, Z_ROOF_REAR - 0.06];
  for (const s of [1, -1]) {
    const sg: Vec3[][] = [];
    for (let r = 0; r <= 3; r++) {
      const t = r / 3;
      const row: Vec3[] = [];
      for (let c = 0; c < sideZBot.length; c++) {
        const z = lerp(sideZBot[c], sideZTop[c], t);
        const y = lerp(beltY(z) + 0.01, ROOF_Y - 0.06, t);
        row.push([s * (cabinSideX(z, t) - inset), y, z]);
      }
      sg.push(row);
    }
    parts.push(buildGridPatch(sg, 45, s < 0));
  }

  return mergeSimple(parts);
}

export function buildArrowRSLampCovers(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const noseW = planHalfW(Z_NOSE + 0.16);
  for (const s of [1, -1]) {
    const g = new T.BoxGeometry(0.7, 0.11, 0.025);
    g.rotateY(s * -0.22);
    g.rotateX(-0.16);
    g.translate(s * noseW * 0.66, 1.0, Z_NOSE + 0.09);
    parts.push(g.toNonIndexed());
    g.dispose();
  }
  // Transparent clear mid-engine showcase cover over twin-plenum V8/V10 bay!
  const bayGlass = new T.BoxGeometry(1.76, 0.03, 1.95);
  bayGlass.rotateX(0.04);
  bayGlass.translate(0, 1.72, 2.25);
  parts.push(bayGlass.toNonIndexed());
  bayGlass.dispose();
  // Smoked flush rear taillight cover lenses
  const tailW = planHalfW(Z_TAIL - 0.08);
  for (const s of [-1, 1]) {
    const rl = new T.BoxGeometry(tailW * 0.56, 0.1, 0.02);
    rl.translate(s * (tailW * 0.56), 1.38, Z_TAIL - 0.005);
    parts.push(rl.toNonIndexed());
    rl.dispose();
  }
  return mergeSimple(parts);
}

export function buildArrowRS(
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
  const asm = new CarAssembler();
  const bodySlot = paintSlotForFinish(finishMode);
  const carbon = "#1b1f25";
  const gunmetal = "#373d46";

  // 1. Polar front fenders & wide muscular rear mid-engine haunches (tight fine panel gaps)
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
    flareOut: 0.065,
    flareBand: 0.135,
    wellDepth: 0.58,
    paintColor: paint,
    paintSlot: bodySlot,
    lod,
  });

  addPolarWheelArchFender(asm, {
    zStart: Z_DOOR_REAR + 0.005,
    zEnd: Z_REAR_BUMPER_SEAM - 0.004,
    zWheel: Z_REAR_AXLE,
    yWheel: TIRE_R,
    archR: ARCH_R + 0.02,
    sillY: SILL_Y,
    beltAtZ: beltY,
    flankX,
    archStyle: "flared",
    flareOut: 0.09,
    flareBand: 0.155,
    wellDepth: 0.68,
    paintColor: paint,
    paintSlot: bodySlot,
    lod,
  });

  // 2. Sculpted Front Fender Crests & Short Dipping Wedge Hood
  const fTopZ = [Z_NOSE + 0.14, Z_BUMPER_SEAM, Z_FRONT_AXLE - 0.45, Z_FRONT_AXLE, Z_WS_BASE];
  const fTopGrid: Vec3[][] = [];
  for (const z of fTopZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.725;
    const dip = z < Z_NOSE + 0.22 ? -0.04 : 0;
    fTopGrid.push([
      [xOut, bY + dip, z],
      [lerp(xOut, xIn, 0.5), bY + 0.03 + dip, z],
      [xIn, hoodSurfaceY(xIn, z) + dip, z],
    ]);
  }
  asm.patch(fTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: true });

  const hoodGrid: Vec3[][] = [];
  for (const z of fTopZ) {
    const hw = planHalfW(z) * 0.71;
    const dip = z < Z_NOSE + 0.22 ? -0.04 : 0;
    const row: Vec3[] = [];
    for (let c = 0; c <= 8; c++) {
      const u = (c / 8) * 2 - 1;
      const x = u * hw;
      row.push([x, hoodSurfaceY(Math.abs(x), z) + dip, z]);
    }
    hoodGrid.push(row);
  }
  asm.patch(hoodGrid, paint, bodySlot, { creaseDeg: 26, flip: false });

  // Recessed dark hood shutlines
  for (const s of [1, -1]) {
    const gp: Vec3[][] = [];
    for (const z of fTopZ) {
      const dip = z < Z_NOSE + 0.22 ? -0.04 : 0;
      const y = hoodSurfaceY(planHalfW(z) * 0.71, z) - 0.02 + dip;
      gp.push([
        [s * planHalfW(z) * 0.695, y, z],
        [s * planHalfW(z) * 0.735, y, z],
      ]);
    }
    asm.patch(gp, "#0c0f14", MAT.PANEL_GAP, { creaseDeg: null, flip: s < 0 });
  }

  // 3. Sculpted Scalloped Supercar Doors + Integrated Aerodynamic Mid-Engine Side Scoops!
  const doorZ = [Z_DOOR_FRONT + 0.005, -0.75, 0.2, Z_DOOR_REAR - 0.005];
  const doorV = [0.0, 0.2, 0.36, 0.58, 0.76, 0.9, 1.0];
  const doorGrid: Vec3[][] = [];
  for (const v of doorV) {
    const row: Vec3[] = [];
    for (const z of doorZ) {
      const bY = beltY(z);
      const y = lerp(SILL_Y, bY, v);
      let x = flankX(z, y);
      // Dramatic inward air-channel carve leading into the rear side intake scoop!
      const intakeChannel =
        smoothstep(-0.6, Z_DOOR_REAR, z) *
        Math.sin(clamp((v - 0.22) / 0.58, 0, 1) * Math.PI);
      x -= 0.14 * intakeChannel;
      row.push([x, y, z]);
    }
    doorGrid.push(row);
  }
  asm.patch(doorGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 24, flip: false });

  // Door upper sill strip
  const doorTopGrid: Vec3[][] = [];
  for (const z of doorZ) {
    const bY = beltY(z);
    doorTopGrid.push([
      [flankX(z, bY), bY, z],
      [cabinSideX(z, 0), bY + 0.012, z],
    ]);
  }
  asm.patch(doorTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: true });

  // Integrated Sculpted 3D Carbon Side Intake Shrouds, Splitter Vanes & Aero Side-Skirt Winglets!
  for (const s of [-1, 1]) {
    const iz = Z_DOOR_REAR + 0.04;
    const ix = flankX(iz, 1.02) - 0.08;
    // Deep recessed dark radiator intake throat
    asm.box(s * (ix - 0.04), 1.02, iz + 0.06, 0.18, 0.72, 0.34, "#0b0e13", MAT.PANEL_GAP);
    // Chamfered carbon-fiber C-frame intake shroud integrated flush against rear haunch!
    asm.chamferBox(s * (ix + 0.05), 1.38, iz + 0.05, 0.16, 0.065, 0.42, 0.014, carbon, MAT.PAINT_SATIN, 0, s * 0.12, 0);
    asm.chamferBox(s * (ix + 0.05), 0.66, iz + 0.05, 0.16, 0.065, 0.42, 0.014, carbon, MAT.PAINT_SATIN, 0, s * 0.12, 0);
    asm.chamferBox(s * (ix + 0.07), 1.02, iz + 0.22, 0.12, 0.76, 0.08, 0.016, carbon, MAT.PAINT_SATIN, 0, s * 0.16, 0);
    // Twin horizontal aero intake splitter vanes inside mouth
    for (const vy of [0.9, 1.14]) {
      asm.chamferBox(s * (ix + 0.03), vy, iz + 0.02, 0.16, 0.032, 0.34, 0.008, gunmetal, MAT.PLASTIC, 0, s * 0.08, 0);
    }
    // Aggressive carbon lower side sill aero blade + vertical rear winglet fin
    const skirtLen = Z_REAR_AXLE - Z_FRONT_AXLE - ARCH_R * 2.02;
    asm.chamferBox(
      s * (W * 0.91),
      SILL_Y + 0.02,
      (Z_FRONT_AXLE + Z_REAR_AXLE) * 0.5,
      0.26,
      0.08,
      skirtLen,
      0.016,
      carbon,
      MAT.PLASTIC,
    );
    asm.chamferBox(
      s * (W * 0.97),
      SILL_Y + 0.14,
      Z_DOOR_REAR + 0.18,
      0.036,
      0.24,
      0.34,
      0.008,
      carbon,
      MAT.PAINT_SATIN,
    );
  }

  addContouredVerticalShutline(asm, Z_DOOR_FRONT, SILL_Y, beltY(Z_DOOR_FRONT), flankX, 0.011, 0.014);
  addContouredVerticalShutline(asm, Z_BUMPER_SEAM, SILL_Y, beltY(Z_BUMPER_SEAM), flankX, 0.01, 0.014);
  addContouredVerticalShutline(asm, Z_REAR_BUMPER_SEAM, SILL_Y, beltY(Z_REAR_BUMPER_SEAM), flankX, 0.01, 0.014);
  asm.box(0, SILL_Y + 0.05, 0, W * 1.58, 0.09, L * 1.84, "#12151a", MAT.PANEL_GAP);

  // 4. Aggressive Wedge Front Bumper, Twin Nostrils, Splitter & Angular LED Headlights
  const noseW = planHalfW(Z_NOSE + 0.12);
  const fWrapZ = [Z_NOSE + 0.1, Z_NOSE + 0.28, -4.05, Z_BUMPER_SEAM - 0.006];
  const fWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.28, 0.62, 0.85, 1.0]) {
    const row: Vec3[] = [];
    for (const z of fWrapZ) {
      const bY = beltY(z);
      const dip = z < Z_NOSE + 0.2 ? -0.04 * v : 0;
      const y = lerp(SILL_Y + 0.02, bY, v) + dip;
      row.push([flankX(z, y), y, z]);
    }
    fWrapGrid.push(row);
  }
  asm.patch(fWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Pointed aerodynamic front nose cone, central splitter bridge, aero dive planes & badge
  asm.chamferBox(0, 0.84, Z_NOSE + 0.16, noseW * 1.88, 0.24, 0.36, 0.03, paint, bodySlot, -0.14, 0, 0);
  if (lod === 0) {
    addNorthstarBadge(asm, 0, 1.0, Z_NOSE + 0.09, true, 0.055);
    addWindshieldWipers(asm, beltY(Z_WS_BASE) + 0.01, Z_WS_BASE + 0.02, cabinSideX(Z_WS_BASE, 0));
    addGlassPerimeterGasket(
      asm,
      beltY(Z_WS_BASE) + 0.01,
      Z_WS_BASE + 0.03,
      cabinSideX(Z_WS_BASE, 0) - 0.07,
      ROOF_Y - 0.045,
      Z_WS_TOP + 0.02,
      cabinSideX(Z_WS_TOP, 1) - 0.07,
    );
  }
  // Wide aggressive matte-carbon front chin splitter protruding crisply + corner aero canards
  asm.chamferBox(0, 0.32, Z_NOSE + 0.12, noseW * 2.0, 0.07, 0.56, 0.016, carbon, MAT.PLASTIC);
  for (const s of [-1, 1]) {
    asm.chamferBox(s * (noseW * 0.99), 0.44, Z_NOSE + 0.24, 0.04, 0.2, 0.34, 0.008, carbon, MAT.PAINT_SATIN);
  }
  // Twin aggressive flanking air intake mouths separated by painted center nose fang
  asm.chamferBox(0, 0.56, Z_NOSE + 0.16, 0.32, 0.4, 0.32, 0.02, paint, bodySlot);
  for (const s of [-1, 1]) {
    asm.box(s * (noseW * 0.5), 0.56, Z_NOSE + 0.18, noseW * 0.72, 0.36, 0.18, "#0c0f14", MAT.PANEL_GAP);
    // Horizontal aero intake splitter vane
    asm.box(s * (noseW * 0.5), 0.56, Z_NOSE + 0.11, noseW * 0.7, 0.028, 0.08, gunmetal, MAT.PLASTIC);
    // Outer bumper cheek
    asm.chamferBox(s * (noseW * 0.88), 0.58, Z_NOSE + 0.2, 0.22, 0.42, 0.28, 0.02, paint, bodySlot);
    // Slim recessed angular LED headlight pocket
    asm.box(
      s * (noseW * 0.66),
      1.0,
      Z_NOSE + 0.2,
      0.7,
      0.11,
      0.12,
      "#10141b",
      MAT.PANEL_GAP,
      -0.16,
      s * -0.22,
      0,
    );
  }

  // 5. Cab-Forward Teardrop Roofline, Flying Rear Buttresses & Louvered Mid-Engine Deck
  const roofZ = [Z_WS_TOP, -0.15, 0.25, Z_ROOF_REAR];
  const roofGrid: Vec3[][] = [];
  for (const z of roofZ) {
    const rw = cabinSideX(z, 1) - 0.04;
    const row: Vec3[] = [];
    for (let c = 0; c <= 6; c++) {
      const u = (c / 6) * 2 - 1;
      const x = u * rw;
      const crown = 0.045 * (1 - u * u);
      row.push([x, ROOF_Y + crown, z]);
    }
    roofGrid.push(row);
  }
  // Contrasting satin-carbon supercar roof panel!
  asm.patch(roofGrid, "#1e2229", MAT.PAINT_SATIN, { creaseDeg: 28, flip: false });
  asm.box(0, ROOF_Y - 0.03, (Z_WS_TOP + Z_ROOF_REAR) * 0.5, 2.2, 0.04, Z_ROOF_REAR - Z_WS_TOP - 0.06, "#1a1d23", MAT.FABRIC);

  // Sculpted painted roof cant rails & A-pillars
  const railGrid: Vec3[][] = [[], []];
  for (const z of roofZ) {
    railGrid[0].push([cabinSideX(z, 0.94), ROOF_Y - 0.075, z]);
    railGrid[1].push([cabinSideX(z, 1) - 0.035, ROOF_Y + 0.005, z]);
  }
  asm.patch(railGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  asm.pillar(
    [cabinSideX(Z_WS_BASE, 0) - 0.03, beltY(Z_WS_BASE) - 0.01, Z_WS_BASE + 0.03],
    [cabinSideX(Z_WS_TOP, 1) - 0.03, ROOF_Y - 0.02, Z_WS_TOP + 0.02],
    0.088,
    0.1,
    paint,
    bodySlot,
    true,
  );
  asm.chamferBox(0, ROOF_Y - 0.02, Z_WS_TOP, cabinSideX(Z_WS_TOP, 1) * 1.88, 0.075, 0.11, 0.014, paint, bodySlot);
  asm.chamferBox(0, ROOF_Y - 0.02, Z_ROOF_REAR, cabinSideX(Z_ROOF_REAR, 1) * 1.88, 0.075, 0.11, 0.014, paint, bodySlot);

  // Iconic Mid-Engine Flying Rear Buttresses sweeping from roof rear to rear haunches!
  const butGrid: Vec3[][] = [];
  for (let r = 0; r <= 4; r++) {
    const t = r / 4; // 0 = rear tail end, 1 = roof rear header
    const zOut = lerp(Z_BUTTRESS_END, Z_ROOF_REAR, t);
    const yTop = lerp(beltY(Z_BUTTRESS_END) + 0.04, ROOF_Y - 0.01, Math.pow(t, 0.85));
    const xOut = lerp(planHalfW(zOut) * 0.88, cabinSideX(Z_ROOF_REAR, 1) - 0.02, t);
    const xIn = lerp(planHalfW(zOut) * 0.56, cabinSideX(Z_ROOF_REAR, 1) - 0.24, t);
    butGrid.push([
      [xOut, beltY(zOut) - 0.02, zOut],
      [xOut - 0.06, yTop, zOut],
      [xIn, yTop - 0.04, zOut],
    ]);
  }
  asm.patch(butGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: false });

  // Wide Rear Haunch Upper Shoulders (from door rear to tail)
  const rTopZ = [Z_DOOR_REAR, 2.0, Z_REAR_AXLE, 3.45, Z_REAR_BUMPER_SEAM, Z_TAIL - 0.08];
  const rTopGrid: Vec3[][] = [];
  for (const z of rTopZ) {
    const bY = beltY(z);
    const xOut = flankX(z, bY);
    const xIn = planHalfW(z) * 0.58;
    rTopGrid.push([
      [xOut, bY, z],
      [lerp(xOut, xIn, 0.5), bY + 0.028, z],
      [xIn, bY + 0.015, z],
    ]);
  }
  asm.patch(rTopGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 28, flip: true });

  // Recessed Dark Mid-Engine Bay with Detailed Twin-Plenum V10 Engine & Louvered Slats!
  const bayLen = Z_TAIL - 0.35 - (Z_ROOF_REAR + 0.45);
  const bayMidZ = (Z_ROOF_REAR + 0.45 + Z_TAIL - 0.35) * 0.5;
  asm.box(0, 1.54, bayMidZ, 2.18, 0.08, bayLen, "#101319", MAT.PANEL_GAP);
  if (lod === 0) {
    // Visible metallic twin-plenum V10 intake manifolds + signature red valve covers!
    for (const s of [-1, 1]) {
      asm.chamferBox(s * 0.32, 1.61, bayMidZ - 0.18, 0.32, 0.11, 1.38, 0.02, "#8e969e", MAT.ALUMINUM);
      asm.chamferBox(s * 0.58, 1.59, bayMidZ - 0.18, 0.14, 0.08, 1.32, 0.015, "#9c261e", MAT.PAINT_SATIN);
    }
    // Cross-brace titanium strut bar over engine bay
    asm.tube([-0.82, 1.69, bayMidZ - 0.5], [0.82, 1.69, bayMidZ + 0.2], 0.025, 0.025, 8, "#aeb6be", MAT.ALUMINUM);
    asm.tube([0.82, 1.69, bayMidZ - 0.5], [-0.82, 1.69, bayMidZ + 0.2], 0.025, 0.025, 8, "#aeb6be", MAT.ALUMINUM);
    // Side heat-extractor louvers flanking the clear glass engine showcase
    for (let k = 0; k < 5; k++) {
      const lz = lerp(Z_ROOF_REAR + 0.72, Z_TAIL - 0.72, k / 4);
      for (const s of [-1, 1]) {
        asm.box(s * 0.96, 1.71, lz, 0.24, 0.026, 0.22, carbon, MAT.PLASTIC, 0.18, 0, 0);
      }
    }
    // Round machined aluminum motorsport fuel filler cap on right rear haunch
    addFuelCap(asm, 1, flankX(2.05, 1.62), 1.62, 2.05, paint, bodySlot, true);
  }

  // 6. Refined Supercar Rear Fascia: Slatted Vent Grille, Molded Plate, Diffuser & Swan-Neck Wing
  const tailW = planHalfW(Z_TAIL - 0.08);
  const rWrapGrid: Vec3[][] = [];
  for (const v of [0.0, 0.3, 0.65, 1.0]) {
    const row: Vec3[] = [];
    for (const z of [Z_REAR_BUMPER_SEAM + 0.004, 4.28, Z_TAIL - 0.06]) {
      const bY = beltY(z);
      const y = lerp(SILL_Y + 0.12, bY, v);
      row.push([flankX(z, y), y, z]);
    }
    rWrapGrid.push(row);
  }
  asm.patch(rWrapGrid, paint, bodySlot, { mirrorX: true, creaseDeg: 26, flip: false });

  // Upper sculpted rear fascia brow above mesh vent
  asm.chamferBox(0, 1.6, Z_TAIL - 0.14, tailW * 1.9, 0.22, 0.24, 0.026, paint, bodySlot);
  // Full-width recessed rear engine heat-extraction mesh cove + crisp horizontal grille blades
  asm.box(0, 1.34, Z_TAIL - 0.09, tailW * 1.76, 0.34, 0.1, "#0b0e14", MAT.PANEL_GAP);
  if (lod === 0) {
    for (const gy of [1.22, 1.3, 1.46]) {
      asm.box(0, gy, Z_TAIL - 0.04, tailW * 1.72, 0.016, 0.04, gunmetal, MAT.PLASTIC);
    }
    addNorthstarBadge(asm, 0, 1.6, Z_TAIL - 0.015, false, 0.052);
  }
  // Outer painted rear bumper corner blades
  for (const s of [-1, 1]) {
    asm.chamferBox(s * (tailW * 0.88), 1.12, Z_TAIL - 0.14, 0.26, 0.78, 0.24, 0.024, paint, bodySlot);
  }
  // Mid rear bumper bridge with molded license plate
  asm.chamferBox(0, 0.98, Z_TAIL - 0.12, tailW * 1.66, 0.28, 0.26, 0.024, paint, bodySlot);
  addLicensePlate(asm, 0, 0.98, Z_TAIL + 0.02, false);

  // Oversized multi-fin carbon rear aero diffuser + central twin titanium exhausts
  asm.chamferBox(0, 0.56, Z_TAIL - 0.14, tailW * 1.84, 0.44, 0.34, 0.024, carbon, MAT.PLASTIC);
  if (lod === 0) {
    for (const dx of [-1.08, -0.72, -0.36, 0.36, 0.72, 1.08]) {
      asm.chamferBox(dx, 0.54, Z_TAIL - 0.01, 0.038, 0.4, 0.28, 0.008, "#151920", MAT.PLASTIC);
    }
    // Signature High-Mounted Central Twin Titanium Exhausts connected to muffler bay
    addUnderbodyExhaust(asm, Z_TAIL - 0.01, 1.32, [-0.22, 0.22], 0.11, true);

    // Sculpted Cambered Airfoil GT Rear Wing on Top-Mount Swan-Neck Pylons!
    const wingY = 2.08;
    const wingZ = Z_TAIL - 0.34;
    for (const s of [-1, 1]) {
      // Lower vertical upright + curved forward swan-neck top bracket gripping upper airfoil!
      asm.pillar([s * 0.66, 1.66, wingZ + 0.04], [s * 0.66, wingY + 0.08, wingZ - 0.08], 0.048, 0.16, carbon, MAT.PAINT_SATIN, false);
      asm.chamferBox(s * 0.66, wingY + 0.06, wingZ - 0.01, 0.052, 0.06, 0.26, 0.01, "#7c848e", MAT.ALUMINUM);
      // Aerodynamic chamfered painted wing endplates with cutaway bottom edge
      asm.chamferBox(s * (tailW * 0.89), wingY - 0.01, wingZ, 0.045, 0.29, 0.56, 0.012, paint, bodySlot);
    }
    // Dual-element sculpted cambered carbon wing blade + subtle Gurney trailing flap
    const wingGrid: Vec3[][] = [];
    const wHalf = tailW * 0.88;
    for (const [dz, dy] of [
      [-0.22, -0.02],
      [-0.08, 0.032],
      [0.08, 0.022],
      [0.22, 0.05],
    ]) {
      const row: Vec3[] = [];
      for (let c = 0; c <= 6; c++) {
        const u = (c / 6) * 2 - 1;
        row.push([u * wHalf, wingY + dy - 0.03 * u * u, wingZ + dz]);
      }
      wingGrid.push(row);
    }
    asm.patch(wingGrid, carbon, MAT.PAINT_SATIN, { creaseDeg: 34, flip: false });
    asm.chamferBox(0, wingY - 0.01, wingZ, wHalf * 2, 0.042, 0.4, 0.012, carbon, MAT.PAINT_SATIN, 0.11, 0, 0);
  }

  // 7. Forged Split-Y Supercar Wheels & Oversized Gold Calipers
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_FRONT_AXLE) - 0.26,
    y: TIRE_R,
    z: Z_FRONT_AXLE,
    tireR: TIRE_R,
    width: 0.58,
    rimRatio: 0.72,
    design: "supercarY",
    rimColor: "#464d56",
    caliperColor: "#c89028",
    centerCapColor: "#c89028",
    lod,
  });
  addAutomotiveWheelPair(asm, {
    x: planHalfW(Z_REAR_AXLE) - 0.28,
    y: TIRE_R + 0.02,
    z: Z_REAR_AXLE,
    tireR: TIRE_R + 0.02,
    width: 0.66,
    rimRatio: 0.72,
    design: "supercarY",
    rimColor: "#464d56",
    caliperColor: "#c89028",
    centerCapColor: "#c89028",
    lod,
  });

  // 8. Aero Mirrors & Focused 2-Seat Supercar Cockpit
  if (lod === 0) {
    for (const s of [-1, 1]) {
      const mz = Z_WS_BASE + 0.52;
      const mbY = beltY(mz);
      const mx = flankX(mz, mbY);
      asm.pillar(
        [s * (mx - 0.05), mbY - 0.02, mz],
        [s * (mx + 0.2), mbY + 0.1, mz + 0.06],
        0.042,
        0.06,
        carbon,
        MAT.PLASTIC,
        false,
      );
      asm.chamferBox(s * (mx + 0.28), mbY + 0.13, mz + 0.06, 0.32, 0.13, 0.2, 0.035, paint, bodySlot, 0, s * -0.18, 0);
    }

    addCockpitInterior(asm, {
      w: W * 0.94,
      floorY: SILL_Y + 0.1,
      beltY: beltY(Z_WS_BASE),
      roofY: ROOF_Y,
      dashZ: Z_WS_BASE + 0.58,
      seatZ: -0.02,
      rearWallZ: Z_ROOF_REAR + 0.36,
      leatherColor: "#23262c",
      fabricColor: "#333740",
      accentColor: "#c89028",
    });
  } else {
    const gGlass = buildArrowRSGlass();
    asm.add(gGlass, "#1b2833", MAT.GLASS_DARK);
    gGlass.dispose();
  }

  return asm.build();
}
