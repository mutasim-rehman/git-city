/** Places that stay awake after dark: x, z, how far the crowd spreads, how many shops stay open and how many have coloured lights. */
const LATE: [number, number, number, number, number][] = [
  [0, -840, 190, 0.98, 0.36], // Theatre row in Meridian
  [55, -1155, 150, 0.97, 0.14], // the brick bazaar
  [330, -1180, 150, 0.95, 0.16], // cafes and the Kohsar cinema
  [1140, 0, 230, 0.94, 0.12], // the market halls of Prospect Row
  [1140, -840, 220, 0.92, 0.42], // Prism Quay
  [360, 1208, 160, 0.95, 0.14], // Saffron food market
  [-1139, 56, 170, 0.88, 0.22], // the Westbank cinema
];
/** How a street behaves after dark. Quiet blocks close early, so light and dark take turns. */
export function nightlife(x: number, z: number) {
  const avenue = Math.abs(x) < 42;
  let open = avenue ? 0.76 : 0.42, neon = avenue ? 0.08 : 0.03;
  for (const [a, b, reach, lively, colour] of LATE) {
    const t = Math.min(1, Math.max(0, 1 - Math.hypot(x - a, z - b) / reach) * 2.4);
    open = Math.max(open, 0.42 + (lively - 0.42) * t);
    neon = Math.max(neon, colour * t);
  }
  return { open, neon };
}
