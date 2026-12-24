import { V, type Place } from "../placeLayout";

/** The foot of the great sundial. Its shadow points to the hour, see ink/build/garages/yards/midtown. */
export const DIAL = { x: 34, z: -18, high: 16, r: 17.5 } as const;
/** Beds for the plane trees, the used cars and their price boards, the poles of the pennants, lamps, and the tea tables. */
export const BEDS = [[-28.5, -2.5], [-17.8, -2.5], [-28.5, -12], [-17.8, -12], [-28.5, -24.5], [-17.8, -24.5], [-28.5, -35.5], [-17.8, -35.5]] as const;
export const LOT = [18, 24.6, 31.2, 37.8, 44.4, 51] as const;
export const POLES = [[14.6, -37.4], [27.9, -37.4], [41.1, -37.4], [54, -37.4], [14.6, -48.4], [27.9, -48.4], [41.1, -48.4], [54, -48.4]] as const;
export const LAMPS = [[51.4, -2.2], [51.6, -34.6], [17, -33.2], [20.2, -3.4]] as const;
export const TABLES = [[-7.5, -27.5], [-2.2, -31.5], [3.6, -27.8], [8.6, -32]] as const;
export const OFFICE = [7.2, -44] as const, KIOSK = [16.4, -0.6] as const;
/** Where the price of a car stands: beside its nose. */
export const priceAt = (x: number) => [x + 3.25, -36.9] as const;

/** Meridian Square, beside Midtown Motors. */
export const midtown: Place = {
  solids: [
    [DIAL.x, DIAL.z, 2.5, 2.5, 1.2], [DIAL.x, DIAL.z, 1, 1, 15],
    ...BEDS.map(([x, z]): Place["solids"][number] => [x, z, 1.7, 1.7, 0.62]),
    ...POLES.map(([x, z]): Place["solids"][number] => [x, z, 0.24, 0.24, 7.2]),
    ...LAMPS.map(([x, z]): Place["solids"][number] => [x, z, 0.36, 0.36, 6.4]),
    ...TABLES.map(([x, z]): Place["solids"][number] => [x, z, 0.74, 0.74, 1.1]),
    ...LOT.map((x): Place["solids"][number] => [...priceAt(x), 0.62, 0.2, 1.7]),
    [OFFICE[0], OFFICE[1], 3.1, 2.3, 4.4], [KIOSK[0], KIOSK[1], 1.5, 1.5, 4],
  ],
  strolls: [],
  trees: BEDS.map(([x, z], i) => [i % 3 === 1 ? "gold" : "shade", x, z, 9.4 + ((i * 7) % 4) * 0.5]),
  props: [["bench", -23.2, -30, 0], ["bench", -23.2, 1.6, Math.PI], ["bikes", 0.5, -47.6, 0], ["cart", 8, -36.6, 0.2]],
  cars: LOT.map((x, i) => [[V.saloon, V.hatch, V.coupe, V.jeep, V.saloon + 1, V.racer][i]!, x, -42.6, Math.PI + (i % 2 ? 0.05 : -0.04)]),
};
