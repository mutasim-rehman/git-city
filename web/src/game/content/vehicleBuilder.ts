import * as T from "three";
import type { CarVariant } from "./cars";
import { profiles } from "./vehicleShapes";
import { MAT, type PaintFinishMode } from "./automotiveMaterials";
import { order, type CarAssembler } from "./autoGeometry";
import { seen } from "@/ink/palette";
import { creaseLines } from "@/ink/build/creases";
import {
  buildCometGT,
  buildCometGTGlass,
  getCometGTLightRig,
  type VehicleLightRig,
} from "./vehicles/cometGT";
import {
  buildArrowRS,
  buildArrowRSGlass,
  getArrowRSLightRig,
} from "./vehicles/arrowRS";
import {
  buildCrosstownTaxi,
  buildCrosstownTaxiGlass,
  getCrosstownTaxiLightRig,
} from "./vehicles/crosstownTaxi";
import {
  buildPipHatch,
  buildPipHatchGlass,
  getPipHatchLightRig,
} from "./vehicles/pipHatch";
import {
  buildSummit4x4,
  buildSummit4x4Glass,
  getSummit4x4LightRig,
} from "./vehicles/summit4x4";
import {
  buildRegent58,
  buildRegent58Glass,
  getRegent58LightRig,
} from "./vehicles/regent58";

export type { VehicleLightRig };

/**
 * Dispatches each CarVariant to its own independent procedural vehicle family:
 * - cm1 (Comet GT): Classic Japanese / European Grand Touring Coupe
 * - cm3 (Arrow RS): Modern Mid-Engine Supercar
 * - cm4 (Crosstown Taxi): Executive 3-Box 4-Door Sedan
 * - cm5 (Pip Hatch): Compact Group-B Hot Hatchback
 * - cm6 (Summit 4x4): Off-Road Expedition Utility SUV
 * - cm7 (Regent 58): Classic 1958 American Chrome-Finned Cruiser
 */
/** Paint schemes by car: 1 stripes, 2 city cab, 3 rally blocks, 4 waist line, 5 dark sills. */
export const LIVERY: Record<CarVariant, number> = { cm1: 1, cm3: 5, cm4: 2, cm5: 3, cm6: 4, cm7: 0 };

/** Lamps, built into the body so a whole car is one drawing. */
function addLamps(asm: CarAssembler, id: CarVariant, lod: number) {
  const rig = getVehicleLightRig(id), pale = "#e9dfc6", red = "#c02a22", round = (x: number, y: number, z: number, r: number, yaw: number, pitch: number) => {
    const g = new T.CylinderGeometry(r, r, 0.03, lod ? 10 : 18);
    g.rotateX(Math.PI / 2);
    asm.add(g, pale, MAT.LAMP_LENS, x, y, z, pitch, yaw, 0);
    g.dispose();
  };
  for (const h of rig.headlights) {
    const yaw = h.yaw ?? 0, pitch = h.pitch ?? -0.06, s = Math.sign(h.x || 1);
    if (h.style === "twinRound") for (const off of [-0.14, 0.11]) round(h.x + s * off, h.y, h.z - 0.045, 0.082, yaw, pitch);
    else if (h.style === "quadChrome") for (const off of [-0.15, 0.15]) round(h.x + off, h.y, h.z - 0.035, 0.105, yaw, pitch);
    else if (h.style === "rallyRound" || h.style === "suvRound") round(h.x, h.y, h.z - 0.035, h.h * 0.46, yaw, pitch);
    else asm.box(h.x, h.y, h.z - 0.03, h.w * (h.style === "angularBlade" ? 0.92 : 0.8), h.style === "angularBlade" ? 0.05 : h.h * 0.68, 0.03, pale, MAT.LAMP_LENS, pitch, yaw, 0);
  }
  for (const t of rig.taillights) {
    if (t.style === "twinBar") for (const s of [-1, 1]) for (const [y, h] of [[0.03, 0.085], [-0.062, 0.055]] as const) asm.box(t.x + s * t.w * 0.29, t.y + y, t.z + 0.03, t.w * 0.36, h, 0.03, red, MAT.LAMP_LENS);
    else if (t.style === "supercarLed") for (const s of [-1, 1]) asm.box(t.x + s * t.w * 0.33, t.y, t.z + 0.025, t.w * 0.29, 0.085, 0.03, red, MAT.LAMP_LENS);
    else asm.box(t.x, t.y, t.z + 0.025, t.w, t.h, 0.03, red, MAT.LAMP_LENS);
  }
}

const drawn = new Map<string, T.BufferGeometry>();
/** The far version of a car is kept and shared, so never dispose of it. */
export function sharedCoach(id: CarVariant, paint: string, livery = LIVERY[id]): T.BufferGeometry {
  const key = id + paint + livery;
  let g = drawn.get(key);
  if (!g) drawn.set(key, (g = buildVehicleCoach(id, paint, 1, "gloss", livery)));
  return g;
}

export function buildVehicleCoach(
  id: CarVariant,
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
  livery = LIVERY[id],
): T.BufferGeometry {
  order.livery = livery;
  // The hero car wears the city's own number. Everyone else has a provincial plate.
  order.plate = lod ? (paint.charCodeAt(2) + id.charCodeAt(2)) % 3 : 3;
  order.last = (asm) => { asm.livery = 0; asm.hub = null; addLamps(asm, id, lod); };
  try {
    return makeVehicle(id, seen(paint), lod, finishMode);
  } finally {
    order.livery = 0;
    order.last = null;
  }
}
function makeVehicle(id: CarVariant, paint: string, lod: number, finishMode: PaintFinishMode): T.BufferGeometry {
  switch (id) {
    case "cm1":
      return buildCometGT(paint, lod, finishMode);
    case "cm3":
      return buildArrowRS(paint, lod, finishMode);
    case "cm4":
      return buildCrosstownTaxi(paint, lod, finishMode);
    case "cm5":
      return buildPipHatch(paint, lod, finishMode);
    case "cm6":
      return buildSummit4x4(paint, lod, finishMode);
    case "cm7":
      return buildRegent58(paint, lod, finishMode);
  }
}

/** Glass you can look through, with an ink line round each pane. */
export function buildGreenhouseGlass(id: CarVariant): T.BufferGeometry {
  const made = glassOf(id), g = made.index ? made.toNonIndexed() : made;
  if (!g.getAttribute("uv")) g.setAttribute("uv", new T.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
  return creaseLines(g, { angle: 60 });
}
function glassOf(id: CarVariant): T.BufferGeometry {
  switch (id) {
    case "cm1":
      return buildCometGTGlass();
    case "cm3":
      return buildArrowRSGlass();
    case "cm4":
      return buildCrosstownTaxiGlass();
    case "cm5":
      return buildPipHatchGlass();
    case "cm6":
      return buildSummit4x4Glass();
    case "cm7":
      return buildRegent58Glass();
  }
}

export function getVehicleLightRig(id: CarVariant): VehicleLightRig {
  switch (id) {
    case "cm1":
      return getCometGTLightRig();
    case "cm3":
      return getArrowRSLightRig();
    case "cm4":
      return getCrosstownTaxiLightRig();
    case "cm5":
      return getPipHatchLightRig();
    case "cm6":
      return getSummit4x4LightRig();
    case "cm7":
      return getRegent58LightRig();
  }
}

export function evaluateBodyProfile(id: CarVariant, _z: number) {
  const [w, , h, , , , , , R] = profiles[id];
  return {
    planW: w * 0.96,
    beltY: h,
    centerTopY: h + 0.08,
    lowerSideY: id === "cm6" ? 0.64 : 0.34,
    bottomCenterY: id === "cm6" ? 0.64 : 0.34,
    tireR: R * 0.85,
    archR: R * 0.95,
  };
}

export { MAT };
