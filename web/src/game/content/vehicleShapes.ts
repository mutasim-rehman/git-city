import type { CarVariant } from './cars';
// half-width, half-length, belt, roof, windshield foot & header, rear header & sill, tyre, paint
export const profiles: Record<CarVariant, number[]> = {
  cm1: [2.06, 4.85, 1.64, 2.91, -2.55, -1.13, 1.02, 2.96, 0.85, 0],
  cm3: [2.09, 4.51, 1.37, 2.42, -2.93, -0.98, 0.76, 2.79, 0.79, 3],
  cm4: [1.94, 4.96, 1.74, 3.02, -2.46, -1.18, 1.57, 3.06, 0.78, 1],
  cm5: [1.83, 3.79, 1.65, 3.15, -2.58, -1.21, 2.6, 3.38, 0.74, 2],
  cm6: [2.11, 4.99, 2.04, 3.88, -2.82, -1.56, 3.83, 4.42, 0.96, 5],
  cm7: [2.01, 5.11, 1.74, 3.14, -2.12, -1.26, 1.49, 2.52, 0.88, 4],
};
export const fleet: CarVariant[] = ["cm4", "cm5", "cm6", "cm7", "cm3", "cm1"];

// Permanent apron spaces outside the ten-metre promenade half width.
export const parked = [
  {x:14.35,z:-253.5,id:"cm5"},
  {x:14.35,z:-296,id:"cm7"},
] as const;
