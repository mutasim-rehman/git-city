import { spot, streets, type Spot, type Street } from "../junctions";
import { drawnLand } from "../relief";
import { BAYS, COURT, GATEHOUSE, HALF } from "./drive";

/**
 * What stands on each side of Founder's Drive and of the private drive: a garden wall where the
 * hill is cut, a parapet where it falls away, bare rock, or a planted verge. The drawing, the
 * planting and everything a car can hit read the same list, so they always agree.
 */
const { abs, cos, floor, hypot, max, min, sin } = Math;
/** Distance between two entries of a list, along the road. */
export const PACE = 3.5;
/** Measured from the edge of the carriageway: the footpath, the front of a wall, the middle of a parapet, and the end of the level ground. */
export const WALK = 2.6, FRONT = 3, RAIL = 3, LEVEL = 3.4;
/** Thickness of a wall. */
export const THICK = 0.75;
export type Kind = "open" | "wall" | "rock" | "drop" | "verge";
export type Post = {
  s: number; kind: Kind;
  /** Top of the first wall above the road, and how far from the edge of the road the bed behind it meets the hill. */
  h: number; back: number;
  /** Top of a second wall above the road, 0 where there is none, where its front stands and where its bed ends. */
  h2: number; front2: number; back2: number;
  /** How far the ground lies below the road just outside the parapet. */
  fall: number;
  /** Ground above the road, 4, 5, 6 ... units from its edge. */
  hill: number[];
};
export type Flank = { id: string; road: Street; side: 1 | -1; hw: number; walk: (s: number) => boolean; list: Post[] };

/** Stretches where the road is blasted through the rock itself, and how high the face stands: road, side, from, to, height. */
const ROCKS: [string, 1 | -1, number, number, number][] = [
  ["founders", -1, 136, 198, 15], ["founders", 1, 438, 508, 17], ["founders", -1, 836, 886, 14], ["founders", -1, 926, 978, 18],
  ["founders", 1, 1178, 1200, 10], ["founders", 1, 1450, 1500, 16], ["founders", 1, 1566, 1612, 20], ["founders", 1, 1664, 1700, 13], ["founders", 1, 1748, 1790, 15],
  ["palaceway", 1, 62, 112, 9],
];
/** The footpath runs on the side of the valley and changes over in the bends. */
const PATH: [until: number, side: 1 | -1][] = [[348, 1], [742, -1], [1152, 1], [Infinity, -1]];
export const walkSide = (s: number) => PATH.find(([until]) => s < until)![1];

const at = (f: { road: Street; side: number; hw: number }, s: number, out: number, up = 0): Spot => spot(f.road, s, f.side * (f.hw + out), up);
/** A point beside the road: `out` from its edge, `up` above its edge. */
export const beside = at;
const mean = (l: number[], i: number, r: number) => { let a = 0, n = 0; for (let k = max(0, i - r); k <= min(l.length - 1, i + r); k++) { const w = r + 1 - abs(k - i); a += l[k]! * w; n += w; } return a / n; };

function survey(road: Street, side: 1 | -1, hw: number, walk: Flank["walk"]): Flank {
  const net = streets(), n = floor(road.length / PACE), f = { id: road.id + (side > 0 ? " left" : " right"), road, side, hw, walk, list: [] as Post[] }, own = (o: Street) => o === road;
  /** Ground above the edge of the road at a distance from it, read from the samples. */
  const level = (hill: number[], out: number) => { const k = max(0, min(hill.length - 1.001, out - 4)), i = floor(k); return hill[i]! + (hill[i + 1]! - hill[i]!) * (k - i); };
  const meet = (hill: number[], y: number, from: number, to: number) => { for (let o = from; o <= to; o += 0.5) if (level(hill, o) >= y) return o; return to; };
  for (let i = 0; i <= n; i++) {
    const s = i * PACE, y = at(f, s, 0)[1], hill = Array.from({ length: 20 }, (_, k) => { const [x, , z] = at(f, s, 4 + k); return drawnLand(x, z) - y; }), [ex, , ez] = at(f, s, 2);
    const bay = road.id === "founders" && BAYS.some((b) => b.side === side && abs(b.s - s) < b.half + 1), [cx, , cz] = at(f, s, 0), court = hypot(cx - COURT.x, cz - COURT.z) < COURT.r + 1;
    const mouth = net.open(road, s, side) || !!net.under(road, ex, ez, 0.6, own) || (road.id === "palaceway" && (s < GATEHOUSE + 9 || s > road.length - 6));
    const low = min(...hill.slice(2, 9)), high = max(...hill.slice(6, 10));
    const kind: Kind = bay || court || mouth ? "open" : low < -1.15 && high < 1.2 ? "drop" : high > 1.15 ? "wall" : "verge";
    f.list.push({ s, kind, h: 0, back: 0, h2: 0, front2: 0, back2: 0, fall: max(0, -low), hill });
  }
  const list = f.list, kinds = () => { const out: [number, number][] = []; for (let i = 0; i <= n; ) { let j = i; while (j <= n && list[j]!.kind === list[i]!.kind) j++; out.push([i, j]); i = j; } return out; };
  // Short scraps take the kind of their neighbours.
  for (const [i, j] of kinds()) {
    const { kind } = list[i]!;
    if (kind === "open" || j - i > 4) continue;
    const before = list[i - 1]?.kind, after = list[j]?.kind, to: Kind = before === after && before && before !== "open" ? before : "verge";
    for (let k = i; k < j; k++) if (!(kind === "drop" && list[k]!.fall > 1.6)) list[k]!.kind = to;
  }
  for (const [id, e, from, to] of ROCKS) if (id === road.id && e === side) for (const p of list) if (p.s >= from && p.s <= to && p.kind !== "open") p.kind = "rock";
  for (const [i, j] of kinds()) {
    if (list[i]!.kind !== "wall") continue;
    const raw = list.slice(i, j).map((p) => max(0.95, min(4.4, level(p.hill, 8.6) + 0.5)));
    for (let k = i; k < j; k++) {
      const p = list[k]!, q = k - i, edge = (o: number, kind?: Kind) => (kind === "rock" ? 9 : 0.85 + o * 0.85);
      p.h = min(mean(raw, q, 3), edge(q, list[i - 1]?.kind), edge(j - 1 - k, list[j]?.kind));
      p.back = meet(p.hill, p.h - 0.38, FRONT + 1.4, 14);
      p.front2 = min(p.back, 8.6) - 0.1;
      const above = level(p.hill, p.front2 + 5.4) + 0.4;
      if (p.front2 > FRONT + 2.6 && above > p.h + 1.7) { p.h2 = min(above, p.h + 4.6); p.back2 = meet(p.hill, p.h2 - 0.38, p.front2 + 1.3, 22); }
    }
    // The second wall is worth its stone only over some length, and it steps down at its ends.
    for (let k = i; k < j; k++) {
      if (!list[k]!.h2) continue;
      let m = k;
      while (m < j && list[m]!.h2) m++;
      const run = list.slice(k, m), tops = run.map((p) => p.h2 - p.h);
      run.forEach((p, q) => { p.h2 = m - k < 6 ? 0 : p.h + max(0.7, min(mean(tops, q, 2), 0.8 + min(q, m - 1 - k - q) * 1.1)); if (p.h2) p.back2 = meet(p.hill, p.h2 - 0.38, p.front2 + 1.3, 22); });
      k = m;
    }
  }
  return f;
}

let made: Flank[] | null = null;
/** Both sides of both roads. */
export function flanks(): Flank[] {
  if (made) return made;
  const road = (id: string) => streets().streets.find((r) => r.id === id)!, drive = road("founders"), way = road("palaceway");
  return (made = ([1, -1] as const).flatMap((e) => [survey(drive, e, HALF.road, (s) => walkSide(s) === e), survey(way, e, HALF.avenue, () => false)]));
}
/** The entry nearest to a place along the road. */
export const postAt = (f: Flank, s: number) => f.list[max(0, min(f.list.length - 1, Math.round(s / PACE)))]!;
/** A value read between two entries. */
export function between(f: Flank, s: number, get: (p: Post) => number) {
  const k = max(0, min(f.list.length - 1.001, s / PACE)), i = floor(k), a = get(f.list[i]!), b = get(f.list[i + 1]!);
  return a + (b - a) * (k - i);
}
/** Unbroken stretches of one kind, as [from, to] along the road. */
export function stretches(f: Flank, ...want: Kind[]): [number, number][] {
  const out: [number, number][] = [];
  for (const p of f.list) {
    if (!want.includes(p.kind)) continue;
    const last = out[out.length - 1];
    if (last && p.s - last[1] < PACE * 1.5) last[1] = p.s;
    else out.push([p.s, p.s]);
  }
  return out.filter(([a, b]) => b - a > 1);
}
export const rocks = () => ROCKS;
/** Everything on one side in order. Neighbours touch each other: `a` and `b` are the ends, `lo` and `hi` the first and the last entry. */
export type Run = { kind: Kind; a: number; b: number; lo: number; hi: number };
const cut = new Map<Flank, Run[]>();
export function runs(f: Flank): Run[] {
  const old = cut.get(f);
  if (old) return old;
  const out: Run[] = [];
  for (const p of f.list) {
    const last = out[out.length - 1];
    if (last?.kind === p.kind) last.hi = p.s;
    else out.push({ kind: p.kind, a: 0, b: 0, lo: p.s, hi: p.s });
  }
  for (const [i, r] of out.entries()) { r.a = i ? r.lo - PACE / 2 : 0; r.b = i < out.length - 1 ? r.hi + PACE / 2 : f.road.length; }
  // Beside an opening a stretch begins where the rounded corner ends.
  const corner = (k: 0 | 1, s: number) => { let best = s, d = 3.6; for (const m of f.road.mouths[f.side]) if (abs(m[k] - s) < d) { d = abs(m[k] - s); best = m[k]; } return best; };
  for (const [i, r] of out.entries()) if (r.kind !== "open") { if (out[i - 1]?.kind === "open") r.a = corner(1, r.a); if (out[i + 1]?.kind === "open") r.b = corner(0, r.b); }
  cut.set(f, out);
  return out;
}

/** A street lamp beside the road: which side, where along it, and whether it stands on a parapet, on a wall or on the grass. */
export type Light = { flank: Flank; s: number; on: "rail" | "wall" | "grass" };
let lit: Light[] | null = null;
/** Lamps stand on alternate sides. In the bends and near the houses they are closer together. */
export function lights(): Light[] {
  if (lit) return lit;
  lit = [];
  // One lamp on each side of the mouth at Chinar road, so the way in is easy to find after dark.
  for (const f of flanks()) if (f.road.id === "founders") lit.push({ flank: f, s: 16, on: "grass" });
  for (const id of ["founders", "palaceway"]) {
    const [left, right] = [1, -1].map((e) => flanks().find((f) => f.road.id === id && f.side === e)!) as [Flank, Flank], step = id === "founders" ? 24.5 : 21;
    for (let s = id === "founders" ? 24.5 : 52.5, i = 0; s < left.road.length - 8; s += step, i++) {
      const pair = i % 2 ? [left, right] : [right, left], fits = (f: Flank) => [0, 1, -1, 2, -2].map((k) => s + k * PACE).find((v) => { const k = postAt(f, v).kind; return k !== "open" && k !== "rock"; });
      const f = pair.find((o) => fits(o) !== undefined);
      if (!f) continue;
      const v = fits(f)!, k = postAt(f, v).kind;
      lit.push({ flank: f, s: v, on: k === "drop" ? "rail" : k === "wall" ? "wall" : "grass" });
    }
  }
  return lit;
}
/** Which way a point beside the road looks when it faces the road, as a turn. */
export function facing(f: Flank, s: number) {
  const [ax, , az] = at(f, s, 6), [bx, , bz] = at(f, s, 0);
  return Math.atan2(bx - ax, bz - az);
}
export const wave = (s: number, a: number, b: number) => sin(s * a + b) + 0.5 * cos(s * a * 2.3 + b * 3);
