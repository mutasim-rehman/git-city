import { RESIDENCES, type Residence } from "../index";
import { framework, reachOf, type Built, type Inside, type Room } from "./plan";
import { suite } from "./suites";
import { sixteen } from "./sixteen";

/**
 * The homes you can walk into. To open one more: write lib/city/genesis/inside/<key>.ts with its
 * plan and list it here. docs/production/09-INTERIORS.md says how, step by step.
 */
export const INSIDES: Record<string, Inside> = Object.fromEntries(
  RESIDENCES.map(r => [r.key, r.key === "sixteen" ? sixteen : suite(r)])
);

/** Number of a room on the sheet of lamps that all homes share: 32 for each home, counted from 1. */
export const SEATS = 32;
export const seatOf = (home: number, room: number) => home * SEATS + room + 1;

type Ground = { x: number; z: number; w: number; d: number; c: number; s: number; reach: number; y: number; rise: number };
export type Open = { r: Residence; inside: Inside; made: Built; reach: number; floors: Ground[]; c: number; s: number };
let known: Open[] | null = null;
/** Every home with an inside, with its floors where they lie in the world. */
export function opened(): Open[] {
  return (known ??= RESIDENCES.flatMap((r) => {
    const inside = INSIDES[r.key];
    if (!inside) return [];
    const made = framework(inside), c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    const floors = made.floors.map(([x, z, w, d, turn, y, rise = 0]): Ground => { const a = r.yaw + turn; return { x: r.x + c * x + s * z, z: r.z - s * x + c * z, w, d, c: Math.cos(a), s: Math.sin(a), reach: Math.hypot(w, d), y: r.y + y, rise }; });
    return [{ r, inside, made, reach: reachOf(inside), floors, c, s }];
  }));
}
const homeNear = (x: number, z: number) => opened().find((o) => Math.hypot(x - o.r.x, z - o.r.z) < o.reach + 6);

/** How high someone can step up without jumping. */
export const STEP = 1.25;
/**
 * The floor under someone whose feet are at `feet`: the highest one they could step onto.
 * `outside` is the height of the open ground there. Two floors above each other never get mixed up.
 */
export function standing(x: number, z: number, feet: number, outside: number) {
  const o = homeNear(x, z);
  if (!o) return outside;
  let best = outside <= feet + STEP ? outside : -Infinity;
  for (const f of o.floors) {
    const u = x - f.x, v = z - f.z;
    if (Math.abs(u) > f.reach || Math.abs(v) > f.reach) continue;
    const a = u * f.c - v * f.s, b = u * f.s + v * f.c;
    if (Math.abs(a) > f.w || Math.abs(b) > f.d) continue;
    const h = f.y + (f.rise * b) / (2 * f.d);
    if (h <= feet + STEP && h > best) best = h;
  }
  return best === -Infinity ? outside : best;
}
export type Here = { home: Open; room: Room; index: number };
/** The room a point is in, or null outside. `room` widens every room a little, so that a doorway belongs to one. */
export function roomAt(x: number, y: number, z: number, room = 0.16): Here | null {
  const home = homeNear(x, z);
  if (!home) return null;
  const dx = x - home.r.x, dz = z - home.r.z, u = dx * home.c - dz * home.s, v = dx * home.s + dz * home.c, h = y - home.r.y;
  const index = home.made.zones.findIndex(({ box: [a, b, c, d], y: foot, high }) => u > a - room && u < b + room && v > c - room && v < d + room && h > foot - 0.6 && h < foot + high);
  return index < 0 ? null : { home, room: home.inside.rooms[index]!, index };
}

