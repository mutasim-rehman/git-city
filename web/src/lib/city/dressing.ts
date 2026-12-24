/**
 * The small, untidy things that make a street look lived in: power poles, parked
 * cars, awnings, carts, pots and crates. Positions come from the road network, so
 * nothing stands in a side street or on the water.
 */
import { onGaragePlot } from "./garages";
import { spot, streets, type Street } from "./junctions";
import { mohalla, shades, TO_WALL } from "./mohalla";
import { onPlace, placed } from "./places";
import { cityRoads } from "./sound";
import { urban } from "./relief";

const { PI, abs, floor, sin, cos, atan2 } = Math;
export type PropKind =
  | "pole" | "planter" | "pots" | "bench" | "bin" | "bollards" | "kiosk" | "crates" | "cabinet" | "sign" | "cones" | "bikes"
  | "shelter" | "barrels" | "cart" | "tables" | "wall" | "lamp" | "chai" | "kites" | "cloth" | "matkas" | "charpai" | "motorbike" | "tyres"
  | "seat" | "ring" | "pump" | "goats" | "wicket" | "hopscotch";
/** y is the ground, yaw turns the front (+z) of the prop towards the road or away from the wall. */
export interface Prop { kind: PropKind; x: number; y: number; z: number; yaw: number; seed: number }
export interface ParkedCar { x: number; y?: number; z: number; yaw: number; model: number }
export interface Wire { from: [number, number, number]; to: [number, number, number]; sag: number; flags: boolean; /** Washing hangs on it. */ wash?: boolean }

/** Half width and depth of the things a car cannot drive through. Everything else gets knocked over. */
export const SOLID: Partial<Record<PropKind, { w: number; d: number; h: number; kind: "pole" | "planter" | "bench" | "building" | "rail" }>> = {
  pole: { w: 0.24, d: 0.24, h: 11, kind: "pole" },
  lamp: { w: 0.32, d: 0.32, h: 9, kind: "pole" },
  chai: { w: 1.95, d: 0.8, h: 3.3, kind: "building" },
  planter: { w: 1.3, d: 0.6, h: 1.1, kind: "planter" },
  bench: { w: 1.5, d: 0.55, h: 1.1, kind: "bench" },
  kiosk: { w: 2, d: 1.4, h: 4, kind: "building" },
  cabinet: { w: 0.8, d: 0.45, h: 1.8, kind: "planter" },
  shelter: { w: 2.9, d: 0.9, h: 3.8, kind: "building" },
  wall: { w: 2.1, d: 0.42, h: 1.1, kind: "rail" },
  seat: { w: 1.55, d: 1.55, h: 0.62, kind: "planter" },
  ring: { w: 2.45, d: 2.45, h: 0.62, kind: "planter" },
  pump: { w: 0.4, d: 0.4, h: 1.7, kind: "pole" },
  goats: { w: 1.4, d: 0.95, h: 1.1, kind: "planter" },
};
/** Loose things, and how far their centre reaches. */
export const LOOSE: Partial<Record<PropKind, number>> = { pots: 1, bin: 0.6, crates: 1.2, sign: 0.4, cones: 1.2, bikes: 1.1, barrels: 1.1, cart: 1.5, tables: 1.3, bollards: 1.2, kites: 1.4, cloth: 1.4, matkas: 1.1, charpai: 1.4, motorbike: 1.1, tyres: 0.9, wicket: 0.7 };

const THEMES: PropKind[][] = [
  ["planter", "bench", "pots", "bikes", "kiosk", "cart", "matkas"],
  ["motorbike", "chai", "shelter", "cart", "sign", "kiosk", "tables", "matkas", "planter"],
  ["cart", "crates", "cloth", "kiosk", "tables", "chai", "kites", "motorbike", "cart", "charpai"],
  ["charpai", "bench", "pots", "bikes", "matkas", "motorbike", "cart", "chai"],
  ["cabinet", "bin", "planter", "sign", "shelter", "motorbike", "kiosk", "cart"],
  ["cloth", "kiosk", "bench", "kites", "pots", "cart", "motorbike"],
  ["barrels", "crates", "tyres", "cabinet", "chai", "motorbike", "tyres", "cart"],
];
/** In the old quarter people live in the street. */
const HOME: PropKind[] = ["charpai", "goats", "pots", "bikes", "wicket", "matkas", "motorbike", "pump", "pots", "hopscotch", "cart", "bench", "bikes", "planter", "charpai", "motorbike", "pots", "bench", "cart"];
const rand = (a: number, b: number) => {
  const v = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - floor(v);
};

export interface Dressing { props: Prop[]; cars: ParkedCar[]; wires: Wire[] }

/** `busy` says whether something already stands at a point, within a radius. */
export function dressing(busy: (x: number, z: number, r: number) => boolean, ground: (x: number, z: number) => number): Dressing {
  const props: Prop[] = [],
    cars: ParkedCar[] = [],
    wires: Wire[] = [];
  const net = streets(),
    classes = new Map(cityRoads().map((r) => [r.id, r.roadClass]));
  const put = (kind: PropKind, x: number, y: number, z: number, yaw: number, seed: number) => props.push({ kind, x, y, z, yaw, seed });

  // Old trees with a seat built about them.
  const old = shades();
  for (const t of old) if (t.seat) put(t.kind === "banyan" ? "ring" : "seat", t.x, 0.1, t.z, t.z > 0 === abs(t.z) % 105 < 52 ? PI : 0, floor(rand(t.x, t.z) * 1000));
  const taken = (x: number, z: number, r: number) => old.some((t) => abs(t.x - x) < r + 3 && abs(t.z - z) < r + 3);

  /** Poles and their cables along one side of a road, leaning a little, never quite in line. */
  const line = (r: Street, side: number, out: number, gap: number, runs: [number, number][], level: (x: number, z: number) => number) => {
    let last: { p: [number, number, number]; s: number; nx: number; nz: number } | null = null;

    for (const [from, to] of runs) {
      const n = floor((to - from - 6) / gap);
      for (let i = 0; i <= n; i++) {
        const s = from + 3 + i * gap + (rand(i, r.index + side) - 0.5) * 5;
        if (s > to - 2) continue;
        const o = side * (r.hw + out + rand(i, r.index * 3) * 0.35),
          [x, , z] = spot(r, s, o),
          [ax, , az] = spot(r, s, 0);
        if (busy(x, z, 0.7)) continue;
        const y = level(x, z),
          yaw = atan2(ax - x, az - z);
        put("pole", x, y, z, yaw, floor(rand(s, r.index) * 1000));
        const nx = cos(yaw),
          nz = -sin(yaw),
          p: [number, number, number] = [x, y, z];
        if (last && s - last.s < gap * 2.3) {
          for (const [across, height, sag] of [[-1.05, 10.35, 0.9], [0, 10.35, 1.05], [1.05, 10.35, 0.8], [0.3, 8.1, 1.5]])
            wires.push({ from: [last.p[0] + last.nx * across, last.p[1] + height, last.p[2] + last.nz * across], to: [p[0] + nx * across, p[1] + height, p[2] + nz * across], sag: sag * ((s - last.s) / gap), flags: false });
        }
        last = { p, s, nx, nz };
      }
    }
  };

  for (const r of net.streets) {
    if (r.surface !== "city" || r.ring || r.id.startsWith("pier") || r.id.startsWith("span")) continue;
    const roadClass = classes.get(r.id),
      sector = Number.isNaN(Number(r.id[0])) ? 0 : Number(r.id[0]),
      theme = THEMES[sector],
      avenue = roadClass === "avenue",
      poleSide = rand(r.index, 4) < 0.5 ? -1 : 1;
    for (const side of [-1, 1]) {
      const runs = net.visible(r, side * (r.hw + 1.2), 1.5).filter(([a, b]) => b - a > 16);
      // Only the land side of a quay road has a pavement.
      const inland = runs.filter(([a, b]) => {
        const [x, , z] = spot(r, (a + b) / 2, side * (r.hw + 7));
        return urban(x, z) < -4;
      });
      if (!avenue && side === poleSide) line(r, side, 0.95, 31, inland, () => 0);
      if (!avenue && side !== poleSide)
        for (const [from, to] of inland)
          for (let s = from + 14; s < to - 8; s += 34) {
            const [x, , z] = spot(r, s, side * (r.hw + 1.0)), [ax, , az] = spot(r, s, 0);
            if (!busy(x, z, 0.8)) put("lamp", x, 0.1, z, atan2(ax - x, az - z) + PI / 2, floor(s));
          }
      for (const [from, to] of inland)
        for (let s = from + 7; s < to - 7; s += 12.5) {
          const roll = rand(s, r.index * 7 + side),
            seed = floor(rand(s * 3, side + r.index) * 1000);
          const [ax, , az] = spot(r, s, 0), home = !avenue && mohalla(ax, az);
          if (!avenue && roll < (home ? 0.09 : 0.3)) {
            // Parked half up on the pavement, a little crooked.
            const [x, , z] = spot(r, s + 2 * (rand(s, 9) - 0.5), side * (r.hw + 2.75 + rand(s, 5) * 0.5));
            if ((home && taken(x, z, 4)) || busy(x, z, 2.5) || busy(x + (r.side[0][1] ? 4 : 0), z + (r.side[0][0] ? 4 : 0), 1.6)) continue;
            const [bx, , bz] = spot(r, s + 1, 0),
              way = rand(s, 11) < 0.85 ? -side : side;
            cars.push({ x, z, yaw: atan2((ax - bx) * way, (az - bz) * way) + (rand(s, 13) - 0.5) * 0.12, model: seed % 17 });
          } else if (roll < 0.72) {
            const own = home ? HOME : theme, kind = own[floor(rand(s, 21) * own.length)],
              big = kind === "goats" || kind === "wicket" || kind === "hopscotch" || kind === "pump" || kind === "shelter" || kind === "kiosk" || kind === "cart" || kind === "chai" || kind === "cloth" || kind === "kites" || kind === "charpai";
            const [x, , z] = spot(r, s + 5 * (rand(s, 23) - 0.5), side * (r.hw + (big ? 2.6 : 1.5) + rand(s, 25) * 0.7));
            if (busy(x, z, big ? 2.4 : 1.3) || (home && taken(x, z, kind === "wicket" ? 4 : big ? 1.6 : 0.8))) continue;
            put(kind, x, 0.1, z, atan2(ax - x, az - z) + (rand(s, 27) - 0.5) * (LOOSE[kind] ? 0.7 : 0.05), seed);
          }
        }
    }
    // Flags strung across the market lanes.
    if (sector === 2 && !avenue)
      for (const [from, to] of net.visible(r, 0).filter(([a, b]) => b - a > 60))
        for (let s = from + 18; s < to - 14; s += 24) {
          const [mx, , mz] = spot(r, s, 0);
          if (mohalla(mx, mz)) {
            // Here it is washing, from one house to the house across.
            if (abs(r.side[0][0]) > 0.5 || rand(s, r.index + 3) < 0.3 || old.some((t) => abs(t.x - mx) < 9 && abs(t.z - mz) < 14)) continue;
            const a = spot(r, s, 0.12 - TO_WALL), b = spot(r, s + 5 * (rand(s, 3) - 0.5), TO_WALL - 0.12);
            wires.push({ from: [a[0], 9.2 + rand(s, 5), a[2]], to: [b[0], 9.2 + rand(s, 6), b[2]], sag: 1.1, flags: false, wash: true });
            continue;
          }
          if (rand(s, r.index) < 0.25) continue;
          const a = spot(r, s, -r.hw - 1.4),
            b = spot(r, s + 9 * (rand(s, 3) - 0.5), r.hw + 1.4);
          wires.push({ from: [a[0], 8.6, a[2]], to: [b[0], 9.1, b[2]], sag: 1.5, flags: true });
        }
  }

  // Country lanes: cables on one side, dry stone walls in broken lengths.
  for (const r of net.streets) {
    if (r.surface === "city") continue;
    const rural = r.id === "chinar" || r.id === "farmtrack" || r.id === "pinetrail";
    if (rural || r.id === "corniche" || r.id === "ringway")
      line(r, 1, r.surface === "dirt" ? 3.4 : 4.6, 38, net.visible(r, r.hw + 4, 3).filter(([a, b]) => b - a > 40), (x, z) => ground(x, z) - 0.3);
    for (const side of [-1, 1]) {
      if (!rural && r.id !== "calder") continue;
      for (const [from, to] of net.visible(r, side * (r.hw + 2.6), 3))
        for (let s = from + 6; s < to - 6; s += 4.1) {
          // Whole stretches with a wall, then none.
          if (sin(s * 0.021 + side * 1.7 + r.index) + 0.5 * sin(s * 0.057) < 0.55) continue;
          if (r.id === "calder" && s > 2600) break;
          const [x, , z] = spot(r, s, side * (r.hw + (r.surface === "country" ? 3.1 : 2.4))),
            [ax, , az] = spot(r, s, 0),
            y = ground(x, z);
          if (abs(y - spot(r, s, 0, 0)[1]) > 2.4 || y < 1 && urban(x, z) > 0 && y < -0.3) continue;
          if (onGaragePlot(x, z, 2.2) || onPlace(x, z)) continue;
          put("wall", x, y - 0.25, z, atan2(ax - x, az - z), floor(rand(s, side) * 1000));
        }
    }
  }

  // What stands about at the special places.
  for (const { dest, place, at } of placed()) {
    const level = (x: number, z: number) => (dest.sectorId >= 0 ? dest.y : ground(x, z));
    for (const [kind, lx, lz, turn, up = 0.04] of place.props) { const [x, z] = at(lx, lz); put(kind, x, level(x, z) + up, z, dest.yaw + turn, abs(floor(lx * 7 + lz * 3))); }
    for (const [model, lx, lz, turn, up = 0] of place.cars) { const [x, z] = at(lx, lz); cars.push({ x, y: level(x, z) + up, z, yaw: dest.yaw + turn, model }); }
  }
  return { props, cars, wires };
}
