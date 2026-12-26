import type { Place } from "../../placeLayout";

/**
 * The inside of a home, as a plan. One list says where the rooms, doors, stairs and furniture
 * are. The walls you see, the walls you bump into, the floor under your feet and the lamplight
 * all come from it, so they can never disagree.
 *
 * Every x and z is in the home's own coordinates, the same ones the outside is drawn in:
 * north is -z, the street side is +z. Heights inside a room count from its floor.
 */
export type RGB = readonly [number, number, number];
/** x0, x1, z0, z1. */
export type Rect = readonly [number, number, number, number];
export type Side = "n" | "s" | "e" | "w";
/**
 * An opening in a wall. `at` is its middle: x on a north or south wall, z on an east or west one.
 *  door:   you walk through it. Its frame is drawn, a leaf is not (see `doors`).
 *  arch:   the same with an arched head. `style` names the arch.
 *  gap:    a wide opening with no frame.
 *  window: starts at `foot`. The world outside is seen through it.
 */
export type Opening = {
  kind: "door" | "arch" | "gap" | "window";
  at: number;
  w: number;
  /** Height of the sill. Windows start at 1.2 if you do not say. */
  foot?: number;
  /** Height of the head: 3.7 for a door, 3.8 for a window. With an arch this is its highest point. */
  high?: number;
  arch?: "round" | "point" | "ogee" | "cusp" | "segment";
  /** Bars of a window: panes of wood, thin steel, a carved screen in its lower part, one sheet of glass. */
  style?: "wood" | "steel" | "jali" | "plain";
  /** Paint of the frame. */
  paint?: string;
  /** Curtains at both sides, in this paint. */
  drapes?: string;
};
export type FloorStuff = "boards" | "marble" | "check" | "tile" | "stone" | "terrazzo" | "carpet" | "herring";
export type Look = {
  /** Paint of the walls and what they are made of. */
  wall: string;
  stuff?: "paint" | "plaster" | "brick" | "block" | "plank";
  /** One wall in another paint. */
  accent?: Partial<Record<Side, string>>;
  /** Panels or tiles along the foot of the walls: paint, height, kind. */
  dado?: readonly [string, number, ("panel" | "tile" | "plank" | "block")?];
  /** Skirting, cornice, door and window frames. */
  trim?: string;
  floor: FloorStuff;
  floorPaint: string;
  /** The second colour of a check, or the band round the edge of the floor. */
  floorPaint2?: string;
  ceiling?: string;
  top?: "plain" | "beams" | "coffer" | "vault" | "cove" | "none";
  /** Paint of the beams or the ribs. */
  beam?: string;
};
/** A lamp of the room: where it hangs (y from the floor), how far it reaches, its colour. */
export type RoomLamp = { x: number; y: number; z: number; reach?: number; hue?: RGB };
export type Deck = {
  box: Rect;
  /** Height of its floor above the floor of the room. */
  y: number;
  /** Sides with a railing. */
  rails?: string;
  paint?: string;
  rail?: "bars" | "jali" | "glass" | "turned";
};
/** What stands in a room: kind, x, z, turn, and options. Turned 0 it looks towards +z; PI / 2 looks towards +x. */
export type Thing = readonly [kind: string, x: number, z: number, turn?: number, o?: ThingLook];
export type ThingLook = {
  paint?: string;
  /** Cushions, shades, seats. */
  second?: string;
  /** Width, depth and height, where a piece can be stretched. */
  w?: number; d?: number; h?: number;
  /** Height of its foot above the floor: things on a table, pictures on a wall. */
  y?: number;
  seed?: number;
  n?: number;
  /** Nobody bumps into it. */
  free?: boolean;
};
export type Room = {
  atrium?: Rect;
  gallery?: Rect;
  key: string;
  /** Shown when you walk in. */
  name: string;
  box: Rect;
  /** Height of the floor above the home's own ground, and of the ceiling above the floor. */
  y: number;
  high: number;
  /** What each wall has in it. A missing wall is solid. `null` means there is no wall. */
  n?: Opening[] | null; s?: Opening[] | null; e?: Opening[] | null; w?: Opening[] | null;
  look: Look;
  /** Up to two. The first one does most of the work. Left out: one in the middle, under the ceiling. */
  lamps?: RoomLamp[];
  /** Colour of the shade in this room. */
  shade?: RGB;
  decks?: Deck[];
  things?: Thing[];
  /** Who is at home: x, z, turn, pose (0 stands, 1 sits, 3 leans, 4 talks, 7 holds a cup), clothes, height of the feet above the floor. */
  people?: readonly (readonly [number, number, number, number, ("kameez" | "dupatta" | "sadri" | "elder" | "youth")?, number?])[];
  /** False: the home draws walls, floor and ceiling of this room itself. They are still solid. */
  shell?: boolean;
};
export type Stair = {
  /** The whole run, foot to top. */
  box: Rect;
  /** Which way you climb. */
  up: Side;
  y0: number; y1: number;
  paint?: string;
  /** A carpet down the middle. */
  runner?: string;
  /** Sides that stand against a wall and need no banister. */
  walls?: string;
  /** Closed underneath, or open with floating treads. */
  open?: boolean;
  rail?: "bars" | "jali" | "glass" | "turned";
};
/** A door that swings open when you come near: middle of the opening, foot, size, and the way it looks (its own +z faces out). */
export type Door = { x: number; z: number; y: number; w: number; h: number; turn: number; paint: string; trim?: string; style?: "panel" | "plank" | "glass" | "carved"; pair?: boolean };
export type Inside = {
  rooms: Room[];
  stairs?: Stair[];
  doors?: Door[];
  /** Things of its own that are solid: x, z, half width, half depth, height, turn, foot. */
  solids?: Place["solids"];
  /** Floors of its own to walk on: x, z, half width, half depth, turn, height, climb. */
  floors?: NonNullable<Place["floors"]>;
};

/** Thickness of a wall between two rooms. Leave this much between their boxes. */
export const WALL = 0.3;
const { abs, max, min, PI, hypot } = Math;
export const DOOR_HIGH = 3.7, SILL = 1.2, HEAD = 3.8;
export const headOf = (o: Opening) => o.high ?? (o.kind === "window" ? HEAD : DOOR_HIGH);
export const passable = (o: Opening) => o.kind !== "window";
export const SIDES: readonly Side[] = ["n", "s", "e", "w"];
/** Where a wall runs: its line, its two ends, and whether it runs along x. */
export function wallLine([x0, x1, z0, z1]: Rect, side: Side) {
  return side === "n" ? { along: true, at: z0, a: x0, b: x1, out: -1 } : side === "s" ? { along: true, at: z1, a: x0, b: x1, out: 1 }
    : side === "w" ? { along: false, at: x0, a: z0, b: z1, out: -1 } : { along: false, at: x1, a: z0, b: z1, out: 1 };
}
/** A rectangle with a hole in it, as up to four rectangles. */
export function without([x0, x1, z0, z1]: Rect, h: Rect | undefined): Rect[] {
  if (!h || h[0] >= x1 || h[1] <= x0 || h[2] >= z1 || h[3] <= z0) return [[x0, x1, z0, z1]];
  const a = max(x0, h[0]), b = min(x1, h[1]), c = max(z0, h[2]), d = min(z1, h[3]);
  return ([[x0, x1, z0, c], [x0, x1, d, z1], [x0, a, c, d], [b, x1, c, d]] as Rect[]).filter(([p, q, r, s]) => q - p > 0.02 && s - r > 0.02);
}
const over = (a: Rect, b: Rect) => a[0] < b[1] - 0.05 && a[1] > b[0] + 0.05 && a[2] < b[3] - 0.05 && a[3] > b[2] + 0.05;
/** The stair that comes up through the floor of this room, and the one that leaves through its ceiling. A flight that ends on a deck in the same room needs no hole. */
export const wellIn = (i: Inside, r: Room) => i.stairs?.find((s) => abs(s.y1 - r.y) < 0.3 && over(s.box, r.box));
export const wellAbove = (i: Inside, r: Room) => i.stairs?.find((s) => s.y0 < r.y + r.high - 0.5 && s.y1 > r.y + r.high - 0.2 && over(s.box, r.box));

/** Half width, half depth and height of the furniture people walk round. Drawn in ink/build/genesis/inside/furniture.ts. */
export const SIZE: Record<string, readonly [number, number, number]> = {
  sofa: [1.9, 0.72, 1.5], daybed: [1.7, 0.8, 1], armchair: [0.75, 0.75, 1.5], wingchair: [0.8, 0.8, 2.2], pouf: [0.5, 0.5, 0.6], bench: [1.3, 0.4, 0.75], takht: [1.9, 1.1, 1.1],
  coffee: [1, 0.6, 0.6], round: [1.1, 1.1, 1.16], side: [0.4, 0.4, 0.9], console: [1.3, 0.35, 1.3], dining: [2.6, 1.7, 1.3], chair: [0.48, 0.48, 1.7], stool: [0.42, 0.42, 1.2],
  bed: [1.75, 2, 1.1], poster: [1.9, 2.1, 3.6], cot: [1.1, 0.7, 1.3], wardrobe: [1.5, 0.5, 3.4], dresser: [1.2, 0.45, 1.5], vanity: [1.1, 0.5, 1.3], nightstand: [0.42, 0.4, 0.9], chest: [0.9, 0.5, 0.9],
  desk: [1.5, 0.7, 1.2], office: [0.5, 0.5, 1.8], bookcase: [1.4, 0.34, 3.6], tv: [1.5, 0.35, 2.4], piano: [1.35, 0.7, 2], grand: [1.4, 1.7, 1.7], easel: [0.7, 0.7, 2.4], telescope: [0.8, 0.8, 2.2], globe: [0.5, 0.5, 1.5], rack: [0.7, 0.55, 3.4], loom: [1.3, 0.9, 2.2],
  hearth: [1.9, 0.55, 5], stove: [0.7, 0.6, 2], counter: [2, 0.5, 1.45], cooker: [0.8, 0.5, 1.45], sinkunit: [1.2, 0.5, 1.45], fridge: [0.75, 0.6, 3.2], island: [1.9, 0.75, 1.45], cupboard: [1.2, 0.45, 3.2],
  bath: [1.5, 0.75, 1], basin: [0.75, 0.42, 1.4], wc: [0.42, 0.6, 1.2], shower: [0.9, 0.9, 3.4], towels: [0.5, 0.2, 1.6],
  plant: [0.45, 0.45, 2.4], palm: [0.55, 0.55, 3.4], lamp: [0.32, 0.32, 2.7], column: [0.5, 0.5, 5], statue: [0.6, 0.6, 3], fountain: [1.6, 1.6, 1.4], urn: [0.45, 0.45, 1.5], swing: [1.5, 0.6, 1.4], screen: [1.4, 0.3, 2.8], clock: [0.45, 0.35, 3.4], samovar: [0.5, 0.5, 1.6], birdcage: [0.5, 0.5, 2.4],
  billiard: [2, 1.2, 1.3], bar: [1.8, 0.45, 1.7], shelfwine: [1.2, 0.35, 3.2], treadmill: [0.6, 1.3, 1.6], weights: [1.1, 0.45, 1.2], throne: [1.1, 1, 3.6], case: [0.9, 0.55, 2], console2: [1.3, 0.35, 1.3],
};
/** How wide a piece is after stretching. */
export function footprint([kind, , , , o]: Thing): [number, number, number] | null {
  const s = SIZE[kind];
  if (!s || o?.free) return null;
  return [o?.w !== undefined ? o.w / 2 : s[0], o?.d !== undefined ? o.d / 2 : s[1], o?.h ?? s[2]];
}

type Solid = Place["solids"][number];
type Floor = NonNullable<Place["floors"]>[number];
export type Zone = { room: Room; box: Rect; y: number; high: number };
export type Built = { walls: Solid[]; things: Solid[]; floors: Floor[]; zones: Zone[] };

/** Everything the game has to know about an inside: what stops you, what carries you, and which room is where. */
export function framework(i: Inside): Built {
  const walls: Solid[] = [...(i.solids ?? [])], things: Solid[] = [], floors: Floor[] = [...(i.floors ?? [])], zones: Zone[] = [];
  const slab = ([x0, x1, z0, z1]: Rect, y: number, thick: number) => walls.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, thick, 0, y]);
  const floor = ([x0, x1, z0, z1]: Rect, y: number) => floors.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y]);
  for (const r of i.rooms) {
    const [x0, x1, z0, z1] = r.box, G = WALL / 2 + 0.03;
    zones.push({ room: r, box: r.box, y: r.y, high: r.high });
    for (const f of without([x0 - G, x1 + G, z0 - G, z1 + G], r.gallery ?? wellIn(i, r)?.box)) floor(f, r.y);
    for (const c of without(r.box, r.atrium ?? wellAbove(i, r)?.box)) slab(c, r.y + r.high, 0.4);
    if (r.gallery) {
      const [a,b,c,d]=r.gallery;
      for(const x of [a,b]) walls.push([x,(c+d)/2,.1,(d-c)/2,1.45,0,r.y]);
      for(const z of [c,d]) walls.push([(a+b)/2,z,(b-a)/2,.1,1.45,0,r.y]);
    }
    for (const side of SIDES) {
      const open = r[side];
      if (open === null) continue;
      const { along, at, a, b, out } = wallLine(r.box, side), mid = at + (out * WALL) / 2;
      const put = (p: number, q: number, y: number, h: number) => { if (q - p > 0.02 && h > 0.02) walls.push(along ? [(p + q) / 2, mid, (q - p) / 2, WALL / 2, h, 0, y] : [mid, (p + q) / 2, WALL / 2, (q - p) / 2, h, 0, y]); };
      let from = a - WALL;
      for (const o of [...(open ?? [])].filter(passable).sort((p, q) => p.at - q.at)) {
        put(from, o.at - o.w / 2, r.y, r.high);
        put(o.at - o.w / 2, o.at + o.w / 2, r.y + headOf(o), r.high - headOf(o));
        from = o.at + o.w / 2;
      }
      put(from, b + WALL, r.y, r.high);
    }
    for (const k of r.decks ?? []) { floor(k.box, r.y + k.y); slab(k.box, r.y + k.y - 0.4, 0.38); }
    for (const t of r.things ?? []) {
      const f = footprint(t);
      if (f) things.push([t[1], t[2], f[0], f[1], f[2], t[3] ?? 0, r.y + (t[4]?.y ?? 0)]);
    }
  }
  for (const s of i.stairs ?? []) {
    const [x0, x1, z0, z1] = s.box, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, rise = s.y1 - s.y0, long = s.up === "n" || s.up === "s", l = long ? z1 - z0 : x1 - x0, wide = long ? x1 - x0 : z1 - z0;
    // Its own +z is the way up.
    const turn = s.up === "s" ? 0 : s.up === "n" ? PI : s.up === "e" ? PI / 2 : -PI / 2, dx = s.up === "e" ? 1 : s.up === "w" ? -1 : 0, dz = s.up === "s" ? 1 : s.up === "n" ? -1 : 0;
    floors.push([X, Z, wide / 2, l / 2 + 0.05, turn, (s.y0 + s.y1) / 2, rise]);
    const n = Math.ceil(rise / 0.75);
    for (let k = 1; k < n; k++) { const t = (k + 0.5) / n - 0.5, top = (rise * k) / n - Math.max(0.1, 0.45 * rise / l), low = s.open ? top - 0.5 : 0; walls.push([X + dx * l * t, Z + dz * l * t, wide / 2, l / n / 2, top - low, turn, s.y0 + low]); }
  }
  return { walls, things, floors, zones };
}
/** How far the plan reaches from the middle of the home. */
export const reachOf = (i: Inside) => max(...i.rooms.flatMap(({ box: [a, b, c, d] }) => [hypot(a, c), hypot(a, d), hypot(b, c), hypot(b, d)]));
