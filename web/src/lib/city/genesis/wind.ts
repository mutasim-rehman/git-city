import { V, type Place } from "../placeLayout";

/** Middle of the round court, as in ink/build/genesis/wind.ts. */
const O = [4.6, 3.4] as const;
/** A piece of the curved house at angle a (in degrees, from the street side to the right), its middle r away from that of the court. */
const piece = (a: number, r: number, half: number, deep: number, h: number): Place["solids"][number] => { const t = (a * Math.PI) / 180; return [O[0] + Math.sin(t) * r, O[1] + Math.cos(t) * r, half, deep, h, t]; };

export const wind: Place = {
  solids: [
    // The garage, the curved house and the garden wall it runs out into.
    [-16.4, -3.5, 6.8, 6.7, 6.4],
    piece(-112, 14.4, 2.6, 1.8, 8.6), piece(-130, 15.7, 3.2, 3, 9.4), piece(-150, 15.7, 3.3, 3.1, 9.6), piece(-170, 15.7, 3.3, 3.1, 9.8), piece(-190, 15.7, 3.3, 3.1, 9.4), piece(-210, 15.6, 3.2, 3, 7.6), piece(-229, 14.5, 3, 1.9, 5),
    ...[-243, -256, -269, -282, -295, -304].map((a) => piece(a, 13.1, 1.6, 0.5, a < -275 ? 1.9 : 3)),
    // The great tower.
    piece(-170.5, 14.9, 1.6, 1.6, 28),
    // The seats round the fire, the pool, the swing.
    ...[-120, -148, -180, -212, -240].map((a) => piece(a, 3.85, 1.1, 0.75, 1.4)), [O[0], O[1], 1, 1, 1],
    [11.2, 8.15, 0.3, 1.2, 4.6, -0.62], [14.1, 10.2, 0.3, 1.2, 4.6, -0.62], [12.2, 8.7, 1.6, 0.6, 2, -0.62],
    // The way in from the road and the wall of the terrace.
    [-19.1, 19, 0.95, 0.95, 5], [-8.9, 19, 0.95, 0.95, 5], [-4.1, 19, 3.8, 0.36, 2.9], [-21.7, 19, 1.7, 0.36, 1.3], [4.2, 18.6, 4.5, 0.4, 1.3], [12.2, 18, 3.6, 0.4, 1.5, 0.27], [18.2, 14.8, 3.4, 0.4, 1.6, 0.84], [21.8, 9.4, 3.2, 0.4, 1.8, 1.26],
    // The larger stones.
    [21.4, -7.6, 1.5, 1.5, 1.3], [19.4, -12.6, 1.8, 1.8, 1.6],
  ],
  strolls: [[[-9.4, 16], [-8.4, 9.8], [-4.4, 8.6], [-2.4, 3], [-3.2, -1.4]], [[-2, 14.6], [4, 15.4], [10, 14.2], [14.6, 11.6]], [[19, 11], [18.8, 4], [20, -3]]],
  trees: [["shade", 21, 3.6, 9.4, 0.9], ["palm", 18.4, 12.6, 14], ["palm", 22.6, -5.6, 17], ["palm", 19.6, -13.4, 13], ["palm", -22.2, 15.6, 12.5], ["palm", -1.8, -17.8, 15], ["shade", -17.6, -15.8, 10],
    ["grass", 3, 16.8, 1.5], ["grass", 7.4, 17.6, 1.4], ["grass", 10.4, 16.8, 1.6], ["grass", 14.4, 15.4, 1.5], ["grass", 19.8, 11.6, 1.6], ["grass", 21.8, 6.8, 1.5], ["grass", 22.6, -1.6, 1.6], ["grass", -22.4, 12.6, 1.5], ["grass", -20.8, 10.6, 1.3], ["grass", -5, 17.2, 1.3], ["grass", 18, -7, 1.6], ["bush", -23, 6.4, 1.6], ["flower", 0.4, 17.4, 1]],
  props: [],
  cars: [[V.jeep + 1, -17.75, -2.8, 0], [V.coupe, -12.3, 9.2, 0.03]],
  smoke: [[O[0], 1.6, O[1], 0.4]],
};
