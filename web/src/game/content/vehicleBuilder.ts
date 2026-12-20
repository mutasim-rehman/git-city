import * as T from "three";
import type { CarVariant } from "./cars";
import { profiles } from "./vehicleShapes";
import { MAT, type PaintFinishMode } from "./automotiveMaterials";
import {
  buildCometGT,
  buildCometGTGlass,
  buildCometGTLampCovers,
  getCometGTLightRig,
  type VehicleLightRig,
} from "./vehicles/cometGT";
import {
  buildArrowRS,
  buildArrowRSGlass,
  buildArrowRSLampCovers,
  getArrowRSLightRig,
} from "./vehicles/arrowRS";
import {
  buildCrosstownTaxi,
  buildCrosstownTaxiGlass,
  buildCrosstownTaxiLampCovers,
  getCrosstownTaxiLightRig,
} from "./vehicles/crosstownTaxi";
import {
  buildPipHatch,
  buildPipHatchGlass,
  buildPipHatchLampCovers,
  getPipHatchLightRig,
} from "./vehicles/pipHatch";
import {
  buildSummit4x4,
  buildSummit4x4Glass,
  buildSummit4x4LampCovers,
  getSummit4x4LightRig,
} from "./vehicles/summit4x4";
import {
  buildRegent58,
  buildRegent58Glass,
  buildRegent58LampCovers,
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
export function buildVehicleCoach(
  id: CarVariant,
  paint: string,
  lod = 0,
  finishMode: PaintFinishMode = "gloss",
): T.BufferGeometry {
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

export function buildGreenhouseGlass(id: CarVariant): T.BufferGeometry {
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

export function buildLampCovers(id: CarVariant): T.BufferGeometry | null {
  switch (id) {
    case "cm1":
      return buildCometGTLampCovers();
    case "cm3":
      return buildArrowRSLampCovers();
    case "cm4":
      return buildCrosstownTaxiLampCovers();
    case "cm5":
      return buildPipHatchLampCovers();
    case "cm6":
      return buildSummit4x4LampCovers();
    case "cm7":
      return buildRegent58LampCovers();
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
