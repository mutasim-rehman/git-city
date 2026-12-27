import { INSIDES, seatOf } from "@/lib/city/genesis/inside";
import { RESIDENCES, type Residence } from "@/lib/city/genesis";
import { HEAD, SILL, WALL, wallLine, type Door, type Inside, type Opening, type Room, type Side } from "@/lib/city/genesis/inside/plan";
import { extras, type Extras } from "../../facade";
import {opaqueFaces,roomRanges,type Range} from "../../visibility";
import { PIECE, Press, type Printed } from "../../press";
import { KINDS, furnish } from "./furniture";
import { leaf, shell, stair } from "./shell";
import { atrium, lodge } from "./atrium";
import { sixteen } from "./sixteen";

/** What a home draws inside by itself, besides its plan. Its own coordinates, after everything else. `enter(key)` gives what follows the light of that room. */
export type Own = (p: Press, out: Extras, enter: (room: string) => Room) => void;
/** Homes that draw something of their own inside. A home without a line here is drawn from its plan alone. */
const OWN: Record<string, Own> = { sixteen };

/** Ten numbers of four for each room: two lamps, the shade, two rows of windows. The shader reads them, see language.ts. */
export const ROWS = 10;
export type Leaf = { printed: Printed; x: number; y: number; z: number; yaw: number; /** Swings to the left or the right, and how wide the whole door is. */ side: 1 | -1; w: number };
export type Furnished = { faces: Float32Array; ranges: Range[]; key: string; solid: Printed; leaves: Leaf[]; /** First column on the sheet, then ROWS × 4 numbers for each room. */ from: number; light: Float32Array; extras: Extras; ms: number };

const { hypot, max, min, cos, sin } = Math;
type Band = { x: number; y: number; z: number; half: number; nx: number; nz: number; tall: number; pitch: number; one: number; area: number };
/** Windows of one size in one wall count as a single row of light. */
function bands(r: Room): Band[] {
  const out: Band[] = [];
  for (const side of ["n", "s", "e", "w"] as Side[]) {
    const l = wallLine(r.box, side), list = (r[side] ?? []).filter((o): o is Opening => o.kind === "window"), sets = new Map<string, Opening[]>();
    for (const o of list) { const k = [o.w, o.foot ?? SILL, o.high ?? HEAD].join(); sets.set(k, [...(sets.get(k) ?? []), o]); }
    for (const set of sets.values()) {
      set.sort((a, b) => a.at - b.at);
      const n = set.length, one = set[0]!.w / 2, a = set[0]!.at - one, b = set[n - 1]!.at + one, foot = set[0]!.foot ?? SILL, top = set[0]!.high ?? HEAD, at = l.at + l.out * WALL, mid = (a + b) / 2;
      out.push({ x: l.along ? mid : at, z: l.along ? at : mid, y: r.y + (foot + top) / 2, half: (b - a) / 2, nx: l.along ? 0 : l.out, nz: l.along ? l.out : 0, tall: (top - foot) / 2, pitch: n > 1 ? (b - a - 2 * one) / (n - 1) : 0, one, area: n * 2 * one * (top - foot) });
    }
  }
  return out.sort((a, b) => b.area - a.area);
}
/** The light of every room, in the coordinates of the world. */
export function lightOf(i: Inside, home: Residence): Float32Array {
  const all = new Float32Array(i.rooms.length * ROWS * 4), c = cos(home.yaw), s = sin(home.yaw), spot = (x: number, y: number, z: number) => [home.x + c * x + s * z, home.y + y, home.z - s * x + c * z] as const;
  i.rooms.forEach((r, n) => {
    const put = (row: number, v: readonly number[]) => all.set(v, (n * ROWS + row) * 4), [x0, x1, z0, z1] = r.box, size = hypot(x1 - x0, z1 - z0), [a, b] = r.lamps ?? [];
    const one = a ?? { x: (x0 + x1) / 2, y: min(r.high - 1, 3.9), z: (z0 + z1) / 2 }, two = b ?? { ...one, reach: 0.1 }, w = bands(r), area = (x1 - x0) * (z1 - z0), sky = min(1, w.reduce((q, k) => q + k.area, 0) / (area * 0.16));
    put(0, [...spot(one.x, r.y + one.y, one.z), one.reach ?? max(6.5, size * 0.72 + 1.6)]); put(1, [...(one.hue ?? [1.2, 0.88, 0.54]), 0]); put(2, [...(r.shade ?? [0.3, 0.235, 0.25]), sky]);
    put(3, [...spot(two.x, r.y + two.y, two.z), two.reach ?? 5]); put(4, [...(two.hue ?? [1.15, 0.74, 0.4]), 0]);
    for (const k of [0, 1]) { const q = w[k]; if (!q) continue; put(5 + k * 2, [...spot(q.x, q.y, q.z), q.half]); put(6 + k * 2, [c * q.nx + s * q.nz, -s * q.nx + c * q.nz, q.tall, q.pitch]); }
    put(9, [w[0]?.one ?? 0, w[1]?.one ?? 0, 0, 0]);
  });
  return all;
}
/** Draw everything inside one home into a press that already stands in the home's own coordinates. */
export function draw(p: Press, out: Extras, key: string, from: number) {
  const i = INSIDES[key]!, enter = (name: string) => { const n = i.rooms.findIndex((r) => r.key === name); if (n < 0) throw new Error(key + " has no room " + name); p.cell = from + n + 1; return i.rooms[n]!; };
  for (const r of i.rooms) {
    enter(r.key); shell(p, i, r);
    if(r.atrium || r.gallery) atrium(p,r,key==="palace");
    // One piece that fails leaves a gap in the room, nothing more.
    (r.things ?? []).forEach((t, n) => { try { furnish(p, out, r, t, n + 1); } catch (e) { console.error("Could not draw " + t[0] + " in " + key + " " + r.key, e); } });
    for (const [x, z, turn, pose, look, y = 0] of r.people ?? []) { const [X, Y, Z] = p.spot(x, r.y + y + 0.02, z); out.people.push({ x: X, y: Y, z: Z, yaw: p.yaw + turn, seed: Math.abs(Math.round(x * 37 + z * 91)) + 3, seated: pose === 1, pose, look }); }
  }
  for (const s of i.stairs ?? []) { enter((i.rooms.find((r) => Math.abs(r.y - s.y0) < 0.3 && s.box[0] >= r.box[0] - 0.2 && s.box[1] <= r.box[1] + 0.2 && s.box[2] >= r.box[2] - 0.2 && s.box[3] <= r.box[3] + 0.2) ?? i.rooms[0]!).key); stair(p, s); }
  OWN[key]?.(p, out, enter);
  if(key==="sixteen"){enter("hall");lodge(p);}
}
const leavesOf = (d: Door, home: Residence): Leaf[] => {
  const c = cos(home.yaw), s = sin(home.yaw), half = d.w / 2, w = d.pair ? half : d.w;
  return (d.pair ? [-1, 1] as const : [-1] as const).map((side) => {
    const p = new Press(), lx = d.x + cos(d.turn) * side * half, lz = d.z - sin(d.turn) * side * half;
    // The right leaf is the left one seen in a mirror, so it is turned round and hangs the other way.
    p.at(0, 0, 0, side > 0 ? Math.PI : 0, () => leaf(p, w - 0.02, d.h, d.paint, d.trim, d.style));
    return { printed: p.done(), x: home.x + c * lx + s * lz, y: home.y + d.y, z: home.z - s * lx + c * lz, yaw: home.yaw + d.turn, side, w: d.w };
  });
};
/** Build the inside of one home: one mesh, its doors, its lamps and who lives there. */
export function furnished(key: string): Furnished | null {
  const at = RESIDENCES.findIndex((r) => r.key === key), home = RESIDENCES[at], i = INSIDES[key];
  if (!home || !i) return null;
  const began = performance.now(), p = new Press(), out = extras(), from = seatOf(at, 0) - 1;
  p.piece = PIECE[2];
  p.at(home.x, home.y, home.z, home.yaw, () => draw(p, out, key, from));
  const solid=p.done();
  return { key, solid, faces:opaqueFaces(solid,1),ranges:roomRanges(solid), leaves: (i.doors ?? []).flatMap((d) => leavesOf(d, home)), from, light: lightOf(i, home), extras: out, ms: performance.now() - began };
}
export const sizeOf = (key: string) => { const p = new Press(); draw(p, extras(), key, 0); return p.f; };
export { KINDS };
