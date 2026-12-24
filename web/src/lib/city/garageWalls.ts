/**
 * What is solid about each garage, in its own axes: across, out towards the road,
 * half width, half depth and height. The drawings in ink/build/garages/street and the
 * physics in GarageHouses both read this list, so you never hit a wall you cannot see.
 *
 * Every garage has the same plan. The bay in the middle stays empty for the player, from
 * the kerb to the back wall. The bay on the right holds the car on show. The left part is shut.
 */
export type Wall = [across: number, out: number, hw: number, hd: number, high: number];
/** The two open doors, from side to side. */
export const DOORS = { mine: [-2.85, 3.25], show: [3.9, 9.05] } as const;
/** Where the walls end: the front, the back, and half the width. */
export const FRONT = 3.2, BACK = -8, SIDE = 9.6;

/** The part on the left, the back, the right side and the pier between the doors. */
const shell = (high: number, pier: Wall = [3.575, 2.86, 0.325, 0.34, high]) => ({
  left: [-6.3, -2.4, 3.3, 5.6, high] as Wall,
  back: [3.3, -7.8, 6.3, 0.2, high] as Wall,
  right: [9.35, -2.4, 0.25, 5.6, high] as Wall,
  pier,
});

export const WALLS = {
  /** A signal box, with a low coal store behind it, beside the brick shed. The signal stands at the kerb side. */
  northstar: {
    ...shell(7), left: [-6.4, 0, 3.2, 3.2, 12] as Wall, store: [-6.4, -5.6, 3.2, 2.4, 3.1] as Wall, party: [-3.05, -2.4, 0.18, 5.6, 7] as Wall,
    bench: [-6.6, 4.0, 1.5, 0.45, 1] as Wall, signal: [-9.95, 4.06, 0.15, 0.15, 12.6] as Wall,
  },
  /** The tall gate with the fountain stands at the left, its basin in front of it. */
  fountain: { ...shell(7.7), left: [-6.3, -2.4, 3.3, 5.6, 10] as Wall, basin: [-6.3, 3.9, 2, 0.7, 0.9] as Wall },
  /** The round glass corner is three walls. The pylon stands at the left, the ticket booth by the glass. */
  midtown: { ...shell(8), left: [-6.3, -2.4, 3.3, 5.6, 8] as Wall, right: [9.35, -3.9, 0.25, 4.1, 8] as Wall, glass: [5.25, 3.0, 1.35, 0.2, 5] as Wall, bend: [7.4, 2.75, 0.8, 0.2, 5] as Wall, corner: [8.97, 1.6, 0.35, 0.8, 5] as Wall, pylon: [-7.3, 3.0, 1.1, 1.3, 13] as Wall, booth: [9.95, 3.7, 0.72, 0.72, 3] as Wall },
  /** A tall old house, lower rooms behind it, and the tea counter in front of its arch. */
  lantern: { ...shell(7.4), left: [-6.4, -0.1, 3.2, 3.3, 14.4] as Wall, rear: [-6.4, -5.7, 3.2, 2.3, 10.4] as Wall, party: [-3.05, -2.4, 0.18, 5.6, 7.4] as Wall, counter: [-6.9, 3.74, 2.2, 0.5, 1.3] as Wall },
  /** The hall rises to the left, where the crystal stands in front of the old brick part. */
  prism: { ...shell(6.6), left: [-7.1, -3.35, 2.5, 4.65, 5.3] as Wall, hall: [-3.8, -2.4, 0.8, 5.6, 10] as Wall, crystal: [-7.0, 1.2, 1.9, 1.8, 14] as Wall, stack: [-7.0, 3.75, 1.25, 0.46, 4] as Wall, mast: [-9.55, 3.84, 0.3, 0.3, 12] as Wall, tyres: [9.95, 3.75, 0.6, 0.6, 1.8] as Wall },
  /** The bridge of a trawler stands on the store at the left, with an anchor in front. */
  docknine: { ...shell(7), left: [-6.4, -2.4, 3.2, 5.6, 5.75] as Wall, party: [-3.05, -2.4, 0.18, 5.6, 7] as Wall, bridge: [-6.9, -2.9, 2.5, 2.4, 10.5] as Wall, anchor: [-7.9, 3.8, 1.2, 0.4, 2.7] as Wall, crates: [-5.72, 4.0, 0.47, 0.42, 1.4] as Wall, seat: [-3.9, 4.0, 0.42, 0.42, 0.72] as Wall, drum: [9.95, 3.95, 0.54, 0.54, 2] as Wall },
  /** Firewood under the eave, clear of the kitchen door. */
  azure: { ...shell(6.9), logs: [-7.8, 3.72, 1.7, 0.42, 1.6] as Wall },
  /** The tower stands in the left part, a boat on its rack in front of it. */
  corniche: { ...shell(6.7), left: [-6.3, -2.4, 3.3, 5.6, 11] as Wall, rack: [-7.6, 3.88, 1.75, 0.5, 1.3] as Wall },
} satisfies Record<string, Record<string, Wall>>;
/** The garages that are drawn in ink. The others keep their old building until they stand in this list. */
export type GarageId = keyof typeof WALLS;
export const isDrawn = (id: string): id is GarageId => id in WALLS;
/** How high the roofs reach above the floor. The helicopter keeps clear of this. */
const TOP: Record<GarageId, number> = { northstar: 13, fountain: 15.5, midtown: 16.5, lantern: 21, prism: 16, docknine: 17, azure: 18, corniche: 19 };
export const topOf = (id: string) => (isDrawn(id) ? TOP[id] : 8.6);
export const wallsOf = (id: string): [name: string, wall: Wall][] => (isDrawn(id) ? Object.entries(WALLS[id]) : []);
