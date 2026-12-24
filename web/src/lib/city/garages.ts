/**
 * The garages. Each one is a real building you can drive into, keeps its own
 * three cars, and is a place to start a drive from.
 */
import type { CarVariant } from "@/game/content/cars";

export type GarageRoof = "gable" | "sawtooth" | "barrel" | "flat" | "steep";
export type GarageView = "park" | "skyline" | "market" | "garden" | "neon" | "docks" | "falls" | "sea";
export interface Garage {
  id: string;
  name: string;
  district: string;
  /** One line about the place. */
  about: string;
  /** What it is known for, in three words or so. */
  known: string;
  x: number;
  z: number;
  /** The way the doors face: (sin yaw, cos yaw). */
  yaw: number;
  /** Set for garages outside the city: the height of the floor, and of the road the drive leads to. */
  y?: number;
  road?: number;
  /** How far out the drive starts. Set where the kerb is too tight for the camera. */
  start?: number;
  roof: GarageRoof;
  view: GarageView;
  /** wall, lower wall, trim, roof, accent, floor, floor check */
  colors: [string, string, string, string, string, string, string];
  cars: [CarVariant, CarVariant, CarVariant];
}

const { sin, cos, hypot, abs, PI } = Math;
/** Half width and half depth of the plot. The house fills the back of it. */
export const PLOT = { w: 10.5, d: 8.5 };
/** The house: half width, back wall, front wall and height, measured from the middle of the plot. */
export const HOUSE = { w: 9.6, back: -8, front: 3.2, h: 6.4 };
/** The bay left empty for the player, and how wide its door is. */
export const BAY = { x: 0.2, w: 6.1 };

export const GARAGES: Garage[] = [
  {
    id: "northstar", name: "Northstar Works", district: "Crown Park", known: "First cars, fair prices",
    about: "Two bays beside the park. Everyone in town learned to drive from here.",
    x: -124, z: -184, yaw: -PI / 2, roof: "gable", view: "park",
    colors: ["#fbeed3", "#7fc4b0", "#fffaf0", "#e8806c", "#dd9d2c", "#efe3cd", "#dccfb8"], cars: ["cm1", "cm5", "cm4"],
  },
  {
    id: "midtown", name: "Midtown Motors", district: "Meridian", known: "Fast and polished",
    about: "A marble showroom with the metro rumbling underneath. The waiting list is very long.",
    x: -124, z: -904, yaw: -PI / 2, roof: "flat", view: "skyline",
    colors: ["#e4ecf7", "#5f7fc4", "#ffffff", "#6f8fd0", "#d8432f", "#e6eaf2", "#cfd7e6"], cars: ["cm3", "cm1", "cm7"],
  },
  {
    id: "lantern", name: "Lantern Lane Autos", district: "Prospect Row", known: "Taxis and tea",
    about: "Squeezed in behind the night market. The kettle is always on.",
    x: 1118, z: -58, yaw: PI / 2, start: 13, roof: "steep", view: "market",
    colors: ["#ffe1b8", "#d9604f", "#fff4dc", "#b8493f", "#ff9c42", "#f0d9b5", "#dfc197"], cars: ["cm4", "cm5", "cm7"],
  },
  {
    id: "fountain", name: "Fountain Court Garage", district: "Westbank", known: "Classics, kept slowly",
    about: "An old courtyard with a stepwell under the floor. Nobody here hurries.",
    x: -1550, z: -58, yaw: -PI / 2, roof: "barrel", view: "garden",
    colors: ["#f9dfe2", "#8fb98a", "#fff8f2", "#79a37c", "#cc5a72", "#f3e6dc", "#e2cfc6"], cars: ["cm7", "cm4", "cm1"],
  },
  {
    id: "prism", name: "Prism Speed Lab", district: "Prism Quay", known: "Late nights, low cars",
    about: "Neon, loud speakers and very little sleep. Bring something fast.",
    x: 1024, z: -904, yaw: -PI / 2, roof: "sawtooth", view: "neon",
    colors: ["#cfc3f2", "#6b57b8", "#f6f0ff", "#54468f", "#ff4f9a", "#bdb2df", "#a698cf"], cars: ["cm3", "cm5", "cm1"],
  },
  {
    id: "docknine", name: "Dock Nine", district: "Red Hook Works", known: "Heavy metal",
    about: "An old boat shed with a crane in the roof. If it is big, they can fix it.",
    x: -1238, z: 764, yaw: -PI / 2, roof: "sawtooth", view: "docks",
    colors: ["#e9a987", "#a4573f", "#f8e6d0", "#7b8f9c", "#f0b02e", "#d8cbbb", "#c4b3a0"], cars: ["cm6", "cm4", "cm7"],
  },
  {
    id: "azure", name: "Azure Pass Lodge", district: "Calder Hills", known: "Hill climbers",
    about: "A timber lodge high on the pass. You can hear the falls from the bench.",
    x: -511, z: -2197, yaw: -1.13, y: 68.7, road: 68.62, roof: "steep", view: "falls",
    colors: ["#d9a878", "#8a5f49", "#fff1d8", "#4f8f86", "#ffb566", "#d8b88f", "#c6a27a"], cars: ["cm6", "cm5", "cm3"],
  },
  {
    id: "corniche", name: "Corniche Boathouse", district: "South Coast", known: "Sunday cruisers",
    about: "White walls, sea air, sand on the floor. The coast road starts outside.",
    x: 788, z: 890, yaw: -3.06, y: 4.1, road: 3.98, roof: "barrel", view: "sea",
    colors: ["#f6fbfb", "#6fb7d6", "#ffffff", "#5aa0c4", "#e8694a", "#eee5d2", "#dbcfb5"], cars: ["cm7", "cm6", "cm1"],
  },
];
export const DEFAULT_GARAGE = GARAGES[0].id;
export const garageById = (id: string | null | undefined) => GARAGES.find((g) => g.id === id) ?? GARAGES[0];
export const garagesWith = (car: CarVariant) => GARAGES.filter((g) => g.cars.includes(car));

/** From the garage's own axes (across, towards the road) to the map. */
export function garagePoint(g: Garage, across: number, out: number) {
  return { x: g.x + across * cos(g.yaw) + out * sin(g.yaw), z: g.z - across * sin(g.yaw) + out * cos(g.yaw) };
}
/** Country garages have a short drive down to the road: half its width, and its length. */
export const DRIVE = { w: 4.3, l: 8.4 };
/** Waiting at the kerb by the open door, facing along the near lane. */
export function garageExit(g: Garage) {
  return { ...garagePoint(g, BAY.x, g.start ?? 6.8), yaw: g.yaw + PI / 2 };
}
/** Is this spot inside a garage plot, give or take a margin? Trees and street things keep out. */
export function onGaragePlot(x: number, z: number, margin = 0) {
  return GARAGES.some((g) => {
    const dx = x - g.x,
      dz = z - g.z;
    if (hypot(dx, dz) > 24 + margin) return false;
    const u = dx * cos(g.yaw) - dz * sin(g.yaw),
      v = dx * sin(g.yaw) + dz * cos(g.yaw);
    if (abs(u) < PLOT.w + margin && v > -PLOT.d - margin && v < PLOT.d + 5 + margin) return true;
    return g.road !== undefined && abs(u - BAY.x) < DRIVE.w + 1 + margin && v > 0 && v < PLOT.d + DRIVE.l + 3;
  });
}
/** Height of a country garage's floor or drive here, or null when this is neither. */
export function garageFloor(x: number, z: number) {
  for (const g of GARAGES) {
    if (g.y === undefined || g.road === undefined) continue;
    const dx = x - g.x,
      dz = z - g.z;
    if (hypot(dx, dz) > 24) continue;
    const u = dx * cos(g.yaw) - dz * sin(g.yaw),
      v = dx * sin(g.yaw) + dz * cos(g.yaw),
      floor = g.y + 0.09;
    if (abs(u) <= PLOT.w && abs(v) <= PLOT.d) return floor;
    if (abs(u - BAY.x) <= DRIVE.w && v > PLOT.d && v <= PLOT.d + DRIVE.l) return floor + ((g.road - floor) * (v - PLOT.d)) / DRIVE.l;
  }
  return null;
}
/** The garage whose doorway this is, if any. */
export function garageAt(x: number, z: number) {
  return (
    GARAGES.find((g) => {
      const p = garagePoint(g, BAY.x, 2);
      return hypot(p.x - x, p.z - z) < 7.5;
    }) ?? null
  );
}
