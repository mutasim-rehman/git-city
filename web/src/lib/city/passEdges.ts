import { box, type Box } from "../../game/physics/Footprints";
import { onGaragePlot } from "./garages";
import { spot, streets, type Spot } from "./junctions";
import { drawnLand, hash, lake, pass } from "./relief";
import { settlementPadAt } from "./roadNetwork";

/**
 * What stands on each side of the mountain pass: a rock wall where the road is
 * cut into the hill, a parapet where the hill falls away, or nothing. The
 * drawing and the physics read the same list, so they always agree.
 */
const { abs, atan2, floor, hypot, max, min, sin } = Math;
export const passPoint = (i: number, u: number, h: number) => {
  const a = pass[max(0, i - 1)]!, b = pass[min(i + 1, pass.length - 1)]!, l = hypot(b.x - a.x, b.z - a.z), m = pass[i]!;
  return [m.x + (u * (a.z - b.z)) / l, m.y + h, m.z + (u * (b.x - a.x)) / l] as const;
};

/** Distance between two entries of the list, along the road. */
export const PACE = 6;
/** Foot of the rock, and the middle of the parapet, from the centre of the road. */
export const FOOT = 14.6, PARAPET = 12.1;
/** How far a rock wall leans back for each unit it rises. */
export const LEAN = 0.36;
export type Kind = "open" | "flat" | "drop" | "cut" | "bridge";
export type Place = { s: number; kind: Kind; y: number; /** Height of the rock wall. */ top: number; /** Ground beside the road, sampled at REACH. */ hill: number[] };
export const REACH = [14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 56, 62];
/** Where the hill first stands this high above the road, or Infinity. */
export function reachOf(hill: number[], h: number) {
  let far = -Infinity;
  for (let i = 0; i < REACH.length; i++) {
    const y = hill[i]!;
    if (y >= h) return i && y > far ? REACH[i - 1]! + ((REACH[i]! - REACH[i - 1]!) * max(0, h - far)) / (y - far) : REACH[i]!;
    far = max(far, y);
  }
  return Infinity;
}
/** Foot of the rock at a place along the road. It comes forward and falls back like the piers of a wall. */
export const rockFoot = (s: number, side: number) => max(FOOT + 0.4, FOOT + 2 + 1.7 * sin(s * 0.052 + side * 2.1) + 1.1 * sin(s * 0.137 + side));

function survey(side: number): Place[] {
  const net = streets(), road = net.streets.find((r) => r.id === "calder")!, n = floor(road.length / PACE);
  const list: Place[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i * PACE, [cx, y, cz] = spot(road, s, 0, 0), at = (o: number) => spot(road, s, side * o, 0), [ex, , ez] = at(13);
    const hill = REACH.map((o) => { const [x, , z] = at(o); return drawnLand(x, z) - y; });
    let kind: Kind = "flat", top = 0;
    if (net.open(road, s, side) || net.under(road, ex, ez, 3) || onGaragePlot(ex, ez, 2)) kind = "open";
    else if (lake(cx, cz) < 464) kind = "bridge";
    // The hill falls away further out, or the road itself runs on a bank.
    else if (hill[3]! < -3 || hill[0]! < -1.5) kind = "drop";
    else if (settlementPadAt(ex, ez).blend < 0.25) {
      const most = 13 + 30 * hash(floor(s / 96), side + 7) + 9 * sin(s * 0.031 + side) + (hill[8]! > 60 ? 22 : 0);
      for (let h = 3; h <= most; h += 1.5) { if (reachOf(hill, h) > 60) break; top = h; }
      if (top >= 5) kind = "cut"; else top = 0;
    }
    list.push({ s, kind, y, top, hill });
  }
  // Short scraps of wall would look like litter.
  for (let i = 0; i <= n; ) {
    let j = i;
    while (j <= n && list[j]!.kind === list[i]!.kind) j++;
    const { kind } = list[i]!;
    if ((kind === "cut" && j - i < 5) || (kind === "drop" && j - i < 3)) for (let k = i; k < j; k++) { list[k]!.kind = "flat"; list[k]!.top = 0; }
    // Walls step down to the ground at both ends.
    else if (kind === "cut") { const raw = list.slice(i, j).map((p) => p.top); for (let k = i; k < j; k++) { const q = k - i, near = min(q, j - 1 - k), mean = (raw[max(0, q - 1)]! + 2 * raw[q]! + raw[min(raw.length - 1, q + 1)]!) / 4; list[k]!.top = min(mean, 4 + near * 6.5); } }
    i = j;
  }
  return list;
}
/** x, z, half width and top of an upright block that stops the camera and anything that flies. */
export type Column = [number, number, number, number];
let made: { left: Place[]; right: Place[]; barriers: Box[]; columns: Column[] } | null = null;
export function passEdges() {
  if (made) return made;
  const road = streets().streets.find((r) => r.id === "calder")!, sides = { left: survey(-1), right: survey(1) }, barriers: Box[] = [], columns: Column[] = [];
  for (const [name, side] of [["left", -1], ["right", 1]] as const) {
    const list = sides[name];
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1]!, b = list[i]!, kind = a.kind === b.kind ? a.kind : a.kind === "open" || b.kind === "open" ? "open" : a.kind === "cut" || b.kind === "cut" ? "cut" : a.kind;
      if (kind === "open" || kind === "flat") continue;
      const near = kind === "cut" ? min(rockFoot(a.s, side), rockFoot(b.s, side)) - 1 : PARAPET - 0.55, top = max(a.top, b.top), far = kind === "cut" ? max(near + 3, min(58, max(...[a, b].map((p) => { const r = reachOf(p.hill, p.top); return r === Infinity ? 0 : r; })) + 1.5)) : PARAPET + 0.55;
      const mid = (near + far) / 2, A: Spot = spot(road, a.s, side * mid, 0), B: Spot = spot(road, b.s, side * mid, 0);
      barriers.push(box(kind === "cut" ? "terrain" : "rail", "pass " + name + " " + i, (A[0] + B[0]) / 2, (A[2] + B[2]) / 2, (far - near) / 2, hypot(B[0] - A[0], B[2] - A[2]) / 2 + 0.06, abs(b.y - a.y) + (kind === "cut" ? top + 1.6 : 2.6), min(a.y, b.y) - 0.6, atan2(B[0] - A[0], B[2] - A[2])));
      // The rock leans back, so what flies past it may come closer the higher it is.
      if (kind === "cut") for (let o = near + 3; o - 3 < far; o += 6) { const [x, , z] = spot(road, (a.s + b.s) / 2, side * o, 0); columns.push([x, z, 3.1, max(a.y, b.y) + min(top + 1, (o + 3 - near) / LEAN)]); }
    }
  }
  return (made = { ...sides, barriers, columns });
}
