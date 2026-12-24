import { spot, streets, type Spot, type Street } from "@/lib/city/junctions";
import { FOOT, LEAN, PARAPET, passEdges, reachOf, rockFoot, type Place } from "@/lib/city/passEdges";
import { drawnLand } from "@/lib/city/relief";
import type { Floor } from "../build/floor";
import type { Block } from "../build/rails";
import { M, type Press } from "../build/press";
import { rnd } from "../build/facade";
import { sow, type Garden } from "../nature/garden";
import { seen } from "../palette";
import type { Stone } from "./hills";
import { STRATA } from "./strata";
import { BAND, rowAt, tilt } from "./zones";

/**
 * The sides of the mountain pass. Rock walls are real blocks, laid along the same
 * beds the hills are painted with. Where the hill falls away there is a stone wall
 * under the road and a row of capped blocks along its edge.
 */
const { atan2, floor, hypot, max, min } = Math;
const MOSS = seen("#8b8638"), WALL = seen("#b8896a"), CAP = seen("#f3e6cc"), CLAY = seen("#b4583d"), STONE = seen("#c9a27c"), DARK = seen("#4a332b"), SIGN = seen("#e6a92f"), INK = seen("#2a2422"), IRON = seen("#2f6b5c"), GLOW = seen("#ffcf7a");

/**
 * The courses of the cliff, from the lowest bed up. Every band of colour is one
 * thick bed of large slabs with a thin, crumbling one on top. Dark bands are soft
 * and wear back under the ledge above them.
 */
type Course = { from: number; to: number; thin: boolean; hard: number; paint: string };
const COURSES: Course[] = [];
for (let band = -30; band < 77; band++) {
  const k = (((band + 3 * floor(band / 8)) % 8) + 8) % 8, soft = k === 2 || k === 5, [a, b, c, d] = [0, 1, 2, 3].map((i) => rowAt(band * BAND + i)) as [number, number, number, number], paint = seen(STRATA[k]!);
  if (d - a < 3) continue;
  const cut = soft ? (d - a > 6 ? (a + d) / 2 : d) : d - c > 1.7 ? c : d - b > 1.7 && c - b < 1.7 ? b : d;
  COURSES.push({ from: a, to: cut, thin: soft, hard: soft ? -1.1 : k === 1 || k === 4 || k === 7 ? 1 : 0.5, paint });
  if (cut < d) COURSES.push({ from: cut, to: d, thin: true, hard: soft ? -0.8 : -0.6, paint });
}

/** A flat piece with four corners, turned to look the way asked. */
export function put(p: Press, a: Spot, b: Spot, c: Spot, d: Spot, wx: number, wy: number, wz: number, uv?: number[], h?: [number, number]) {
  const nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  if (nx * wx + ny * wy + nz * wz >= 0) p.quad(...a, ...b, ...c, ...d, uv, h);
  else p.quad(...b, ...a, ...d, ...c, uv && [uv[2]!, uv[3]!, uv[0]!, uv[1]!, uv[6]!, uv[7]!, uv[4]!, uv[5]!], h);
}
/** Looks a value up between two entries of the list. */
const between = (list: Place[], s: number, get: (p: Place) => number) => {
  const f = min(list.length - 1.001, max(0, (s - list[0]!.s) / 6)), i = floor(f), a = get(list[i]!), b = get(list[i + 1] ?? list[i]!);
  return a + (b - a) * (f - i);
};
/** Stretches of the list that are all of one kind. */
function runs(list: Place[], kind: Place["kind"]) {
  const out: Place[][] = [];
  for (const p of list) {
    if (p.kind !== kind) continue;
    const last = out[out.length - 1];
    if (last && p.s - last[last.length - 1]!.s < 6.5) last.push(p);
    else out.push([p]);
  }
  return out.filter((r) => r.length > 1);
}
export const bearing = (r: Street, s: number) => { const a = spot(r, max(0, s - 2)), b = spot(r, min(r.length, s + 2)), l = hypot(b[0] - a[0], b[2] - a[2]) || 1, x = (b[0] - a[0]) / l, z = (b[2] - a[2]) / l; return { x, z, yaw: atan2(-z, x) }; };

/** A corner on the front of a course: where it stands at its foot and at its brow, how deep in shadow, and whether the brow is worn. */
type Corner = { s: number; o: number; S: number; O: number; h: number; lip: number; dark: number; back: number; from: number };
/** `tone` can give the beds another colour than the mountain has. */
export function cliffs(g: Floor, road: Street, list: Place[], side: number, garden: Garden, stones: Stone[], rubble = true, tone: (paint: string) => string = (c) => c) {
  const r = rnd(side + 77), at = (s: number, o: number): Spot => spot(road, s, side * o, 0);
  for (const run of runs(list, "cut")) {
    const s0 = run[0]!.s, s1 = run[run.length - 1]!.s;
    let low = Infinity, high = -Infinity;
    for (const p of run) { const [x, , z] = at(p.s, FOOT + 6), t = tilt(x, z); low = min(low, p.y - 2 + t); high = max(high, p.y + p.top + t); }
    for (let k = 1; k < COURSES.length - 1; k++) {
      const { from, to, thin, hard } = COURSES[k]!, over = COURSES[k + 1]!.to, tall = to - from, sunk = thin ? 0.5 : 1.1;
      if (to < low || from > high) continue;
      const paint = tone(COURSES[k]!.paint);
      const P = (u: number, off: number, h: number): Spot => { const [x, , z] = at(u, off); return [x, h - tilt(x, z), z]; };
      const foot = (c: Corner): Spot => { const q = P(c.s, c.o, from - sunk), y = between(run, c.s, (p) => p.y); return q[1] < y + 0.9 ? [q[0], min(q[1], y - 0.9), q[2]] : q; };
      let line: Corner[] = [], id = 0, lead = 0, last = false;
      /** Draws everything gathered so far as one unbroken face. */
      const flush = () => {
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1]!, b = line[i]!, m = (a.s + b.s) / 2, [mx, , mz] = at(m, FOOT + 5), p = g.at(mx, mz);
          const lay = (A: Spot, B: Spot, C: Spot, D: Spot, uv?: number[], h?: [number, number]) => { if (side < 0) p.quad(...A, ...B, ...C, ...D, uv, h); else p.quad(...B, ...A, ...D, ...C, uv && [uv[2]!, uv[3]!, uv[0]!, uv[1]!, uv[6]!, uv[7]!, uv[4]!, uv[5]!], h); };
          const A = foot(a), B = foot(b), C = P(b.S, b.O, b.h - b.lip), D = P(a.S, a.O, a.h - a.lip), u = a.s - a.from, v = b.s - a.from, up = tall + sunk;
          p.ink(paint, M.crag, { phase: id + a.from * 7, hollow: 0 });
          const deep = max(a.dark, b.dark);
          lay(A, B, C, D, [u, 0, v, 0, v, up - b.lip, u, up - a.lip], deep ? [deep, deep] : thin ? [0, 0.55] : undefined);
          if (deep) continue;
          const C2 = P(b.S, b.O + b.lip * 1.3, b.h), D2 = P(a.S, a.O + a.lip * 1.3, a.h);
          if (a.lip + b.lip > 0.2) lay(D, C, C2, D2, [u, up - a.lip, v, up - b.lip, v, up, u, up]);
        }
        // The ledge on top runs back to the next course, over every groove.
        const crest = line.filter((c) => !c.dark);
        for (let i = 1; i < crest.length; i++) {
          const a = crest[i - 1]!, b = crest[i]!, [mx, , mz] = at((a.s + b.s) / 2, FOOT + 5), p = g.at(mx, mz), back = max(a.back, b.back);
          p.ink(MOSS, M.rock, { phase: last ? 205 : thin ? 90 : 165 });
          put(p, P(a.S, a.O + a.lip * 1.3, a.h), P(b.S, b.O + b.lip * 1.3, b.h), P(b.S, back, b.h), P(a.S, back, a.h), 0, 1, 0);
        }
        for (const [c, way] of [[line[0], -1], [line[line.length - 1], 1]] as const) if (c) {
          const e = bearing(road, c.s), [mx, , mz] = at(c.s, FOOT + 5);
          put(g.at(mx, mz).ink(paint, M.crag, { phase: id }), foot(c), foot({ ...c, o: c.back }), P(c.S, c.back, c.h), P(c.S, c.O, c.h), e.x * way, 0, e.z * way, [0, 0, 5, 0, 5, tall, 0, tall]);
        }
        line = [];
      };
      for (let s = s0 - r() * 7; s < s1; ) {
        const long = thin ? 1.5 + 3.4 * r() * r() + 1.2 * r() : 4 + 8.4 * r() * r() + 2.8 * r(), a = max(s, s0), b = min(s + long, s1), m = (a + b) / 2, [r1, r2, r3, r4, r5, r6] = [r(), r(), r(), r(), r(), r()];
        s += long;
        if (b - a < 0.9) continue;
        const base = between(run, m, (p) => p.y), top = between(run, m, (p) => p.top), [mx, , mz] = at(m, FOOT + 5), t = tilt(mx, mz), lo = from - t, hi = to - t;
        if (hi < base + 0.4 || (lo + hi) / 2 > base + top) { flush(); continue; }
        const crown = (to + over) / 2 - t > base + top;
        if (crown !== last) { flush(); last = crown; }
        const hill = run[min(run.length - 1, max(0, Math.round((m - s0) / 6)))]!.hill, reach = reachOf(hill, hi - base);
        const o = max(rockFoot(m, side) - 0.6, min(reach - 1.6, rockFoot(m, side) + LEAN * max(0, (lo + hi) / 2 - base) + hard + (r1 - 0.5) * (thin ? 1.6 : 2.6)));
        const back = crown ? min(60, max(o + 3, (reach === Infinity ? o + 8 : reach) + 1.6)) : o + 5.8, w = b - a;
        // The slab leans back, its joints are never quite upright and its brow is chipped.
        const corner = (u: number, off: number, j: number, q: number, dark = 0): Corner => {
          const S = u + (q - 0.5) * min(1.5, tall * 0.26), prev = line[line.length - 1];
          return { s: max(u, (prev?.s ?? -1) + 0.03), o: off, S: max(S, (prev?.S ?? -1) + 0.03), O: off + tall * (0.06 + 0.15 * r4) + (j - 0.5) * 0.7, h: to - (thin ? 0.5 : 1.1) * j * j, lip: thin || dark ? 0 : 0.2 + 0.5 * q * r2, dark, back, from: a };
        };
        id = floor(r4 * 256);
        if (thin) line.push(corner(a, o, r2, r3), corner(b - 0.12, o + (r5 - 0.5) * 1.3, r6, r4));
        else {
          const slack = min(0.5, w * 0.1), push = 0.2 + 1.15 * r2, c = a + w * (0.2 + 0.6 * r3);
          if (line.length) line.push(corner(a - 0.06, max(o, lead) + 0.55 + 0.9 * r5, r6, 0.5, 0.72));
          line.push(corner(a + slack * r5, o + 0.25 * r6, r5, r3), corner(c, o - push, r6, r1), corner(b - slack * r6, o + (r1 - 0.4) * 0.6, r2, r5));
          lead = o;
        }

        // Whatever finds a hold grows on the ledges.
        const [ux, , uz] = at(m, o + tall * 0.15 + 1.1), uy = hi - 0.45;
        if (crown) {
          if (r1 < 0.7) sow(garden, "bush", ux, uy, uz, 1.6 + 2.1 * r2);
          else if (r1 < 0.78 && base < 90) sow(garden, "bougain", ux, uy, uz, 3 + 1.5 * r2);
          if (back - o > 7 && r3 < (thin ? 0.2 : 0.5)) { const [x, , z] = at(m + (r4 - 0.5) * 3, o + (back - o) * (0.4 + 0.3 * r2)); sow(garden, base > 120 ? (r4 < 0.55 ? "chir" : "deodar") : r4 < 0.5 ? "chir" : r4 < 0.85 ? "shade" : "gold", x, hi - 0.6, z, 11 + 8 * r2); }
          else if (r4 < 0.6) { const [x, , z] = at(m, o + 2.8); sow(garden, "grass", x, uy, z, 1.1 + r2); }
          // Broken rock along the back, where the ledge meets the hill.
          if (reach !== Infinity && r2 < (thin ? 0.35 : 0.7)) { const [x, , z] = at(m, back - 1); stones.push([x, hi - 0.6, z, 3 + 3 * r3, 1.6 + 1.6 * r4, 2.4 + 2 * r1, r3 * 40, floor(r4 * 3)]); }
        } else if (!thin && r2 < 0.46) sow(garden, "bush", ux, uy, uz, 1 + 1.7 * r4);
        else if (r2 < (thin ? 0.12 : 0.66)) sow(garden, "grass", ux, uy, uz, 0.9 + 0.8 * r4);
      }
      flush();
    }
    // Rubble and scrub gather where the rock meets the road.
    if (rubble) for (let s = s0 + 1; s < s1 - 1; s += 2.3) {
      const [r1, r2, r3, r4] = [r(), r(), r(), r()], foot = rockFoot(s, side), o = foot - 0.5 - 1.1 * r2, [x, y, z] = at(s, o), h = y + max(0, (o - 13.6) * 0.26);
      if (r1 < 0.34) sow(garden, "bush", x, h - 0.12, z, 0.9 + 1.5 * r3 * r3);
      else if (r1 < 0.66) sow(garden, "grass", x, h - 0.05, z, 0.8 + 0.7 * r3);
      else if (r1 < 0.86) stones.push([x, h - 0.12, z, 0.6 + 1.3 * r3 * r3, 0.4 + 0.8 * r4 * r3, 0.6 + r2, r4 * 40, floor(r2 * 3)]);
    }
  }
}

/** A capped block of the parapet. No two are quite alike. */
function block(p: Press, w: number, a: number, b: number) {
  p.ink(CLAY, M.brick).box(-w, w, -0.7, 1.12 + 0.12 * a, -0.55, 0.55, "ud");
  const y = 1.12 + 0.12 * a, h = 0.3 + 0.1 * b, e = 0.1;
  p.ink(CAP, M.plaster, { phase: 200 }).box(-w - e, w + e, y, y + h, -0.55 - e, 0.55 + e, "u");
  // The cap rises to a low ridge that sheds the rain.
  p.quad(-w - e, y + h, 0.55 + e, w + e, y + h, 0.55 + e, w - 0.2, y + h + 0.13, 0.1, -w + 0.2, y + h + 0.13, 0.1);
  p.quad(w + e, y + h, -0.55 - e, -w - e, y + h, -0.55 - e, -w + 0.2, y + h + 0.13, 0.1, w - 0.2, y + h + 0.13, 0.1);
  p.quad(w + e, y + h, 0.55 + e, w + e, y + h, -0.55 - e, w - 0.2, y + h + 0.13, 0.1, w - 0.2, y + h + 0.13, 0.1);
  p.quad(-w - e, y + h, -0.55 - e, -w - e, y + h, 0.55 + e, -w + 0.2, y + h + 0.13, 0.1, -w + 0.2, y + h + 0.13, 0.1);
}
function parapet(g: Floor, road: Street, list: Place[], side: number, garden: Garden, stones: Stone[]) {
  const at = (s: number, o: number): Spot => spot(road, s, side * o, 0), r = rnd(side + 9);
  for (const run of runs(list, "drop")) {
    const s0 = run[0]!.s, s1 = run[run.length - 1]!.s, n = Math.round((s1 - s0) / 4.6), w = (s1 - s0) / n;
    for (let i = 0; i < n; i++) {
      const s = s0 + (i + 0.5) * w, [r1, r2, r3] = [r(), r(), r()], [x, y, z] = at(s, PARAPET + (r1 - 0.5) * 0.24);
      g.at(x, z).at(x, y, z, bearing(road, s).yaw + (r2 - 0.5) * 0.12, () => block(g.at(x, z), 1.16 + 0.3 * r3, r1, r2));
      // Weeds and a loose stone or two in the gaps.
      const [u, , v] = at(s + w / 2, PARAPET + 0.1 + 0.6 * r3);
      if (r1 < 0.5) sow(garden, "grass", u, y - 0.1, v, 0.7 + 0.7 * r2);
      else if (r1 < 0.68) stones.push([u, y - 0.15, v, 0.6 + 0.8 * r2, 0.45 + 0.5 * r3, 0.6 + 0.5 * r2, r2 * 40, floor(r3 * 3)]);
      // Shrubs on the slope below look over the edge.
      const [q, , t] = at(s, 15.4 + 2.6 * r2), land = drawnLand(q, t);
      if (r3 < 0.55 && land > y - 5) sow(garden, "bush", q, land - 0.2, t, min(5.4, y - land + 0.8 + 1.5 * r1), 1);
    }
    // The wall that carries the road, down to where the hill takes over.
    const m = max(1, Math.round((s1 - s0) / 9));
    for (let i = 0; i < m; i++) {
      const a = s0 + ((s1 - s0) * i) / m, b = s0 + ((s1 - s0) * (i + 1)) / m, A = at(a, 13), B = at(b, 13), e = bearing(road, (a + b) / 2), nx = -e.z * side, nz = e.x * side, p = g.at((A[0] + B[0]) / 2, (A[2] + B[2]) / 2);
      const foot = (s: number, y: number) => { const [u, , v] = at(s, 13.6), [q, , t] = at(s, 15.5); return min(y - 1.6, drawnLand(u, v), drawnLand(q, t)) - 1.6; };
      const ya = foot(a, A[1]), yb = foot(b, B[1]), C = at(b, 13 + (B[1] - yb) * 0.1), D = at(a, 13 + (A[1] - ya) * 0.1);
      A[1] -= 0.06; B[1] -= 0.06;
      put(p.ink(WALL, M.block), [D[0], ya, D[2]], [C[0], yb, C[2]], B, A, nx, 0, nz);
      // A string course under the edge, and a pier every second bay.
      p.at((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, e.yaw, () => {
        const l = hypot(B[0] - A[0], B[2] - A[2]) / 2 + 0.05;
        p.ink(STONE, M.block).box(-l, l, -0.62, 0.05, side > 0 ? -0.2 : -0.34, side > 0 ? 0.34 : 0.2, "lrb");
        if (i % 2 === 0) p.ink(WALL, M.block).box(-1, 1, (ya + yb) / 2 - (A[1] + B[1]) / 2, -0.62, side > 0 ? -0.2 : -1.1, side > 0 ? 1.1 : 0.2, "ud");
        // Weep holes.
        else if (A[1] - ya > 4) p.ink(DARK, M.paint, { hollow: 0.6 }).box(-0.3, 0.3, -2.6, -2, side > 0 ? 0.1 : -0.36, side > 0 ? 0.36 : -0.1, "bud");
      });
    }
  }
}
/** Whitewashed stones along the level stretches, and milestones. */
function markers(g: Floor, road: Street, list: Place[], side: number) {
  const net = streets(), at = (s: number, o: number): Spot => spot(road, s, side * o, 0);
  for (const run of runs(list, "flat")) {
    const s0 = run[0]!.s, s1 = run[run.length - 1]!.s;
    for (let s = s0 + 2; s < s1; s += 6.4) {
      const [x, y, z] = at(s, 12.2);
      if (y < 1 || net.under(road, x, z, 2)) continue;
      const p = g.at(x, z);
      p.at(x, y, z, bearing(road, s).yaw + 0.1 * Math.sin(s), () => { p.ink(CLAY, M.plaster, { phase: 200 }).box(-0.62, 0.62, -0.6, 0.3, -0.32, 0.32, "ud"); p.ink(CAP, M.plaster, { phase: 200 }).box(-0.6, 0.6, 0.3, 0.72, -0.3, 0.3, "d"); });
    }
  }
  if (side > 0) for (let s = 210; s < road.length - 60; s += 354) {
    const p0 = list[min(list.length - 1, Math.round(s / 6))]!, [x, y, z] = at(s, p0.kind === "cut" ? 13.2 : 13.3), p = g.at(x, z), e = bearing(road, s);
    if (p0.kind === "open" || p0.kind === "bridge") continue;
    p.at(x, y - 0.1, z, e.yaw - Math.PI / 2, () => {
      for (const yaw of [0, Math.PI]) p.at(0, 0, 0, yaw, () => {
        p.ink(CAP, M.plaster, { phase: 200 }).plate([[-0.62, -0.4], [0.62, -0.4], [0.62, 1.5], [-0.62, 1.5]], 0, 0.24);
        p.ink(SIGN, M.paint).plate([[-0.62, 1.5], [0.62, 1.5], [0.5, 1.9], [0.24, 2.14], [-0.24, 2.14], [-0.5, 1.9]], 0, 0.24);
        p.ink(INK, M.paint).box(-0.36, 0.36, 1.02, 1.14, 0.24, 0.27, "b").box(-0.3, 0.3, 0.72, 0.82, 0.24, 0.27, "b").box(-0.2, 0.2, 0.4, 0.62, 0.24, 0.27, "b");
      });
    });
  }
}
/** Iron lamps lean over the pass, far enough apart that the road goes dark between them. */
function lamps(g: Floor, road: Street, sides: Record<"-1" | "1", Place[]>, blocks: Block[]) {
  const net = streets(), rank = { drop: 0, flat: 1, cut: 2, bridge: 9, open: 9 } as Record<string, number>;
  for (let s = 84, i = 0; s < road.length - 40; s += 116, i++) {
    const k = Math.round(s / 6), l = sides["-1"][k], r = sides["1"][k];
    if (!l || !r) continue;
    const a = rank[l.kind] ?? 9, b = rank[r.kind] ?? 9, side = a === b ? (i % 2 ? 1 : -1) : a < b ? -1 : 1, [x, y, z] = spot(road, s, side * 13.2, 0);
    if (min(a, b) > 2 || net.under(road, x, z, 2)) continue;
    const p = g.at(x, z);
    p.at(x, y, z, bearing(road, s).yaw + (side > 0 ? Math.PI : 0), () => {
      p.ink(IRON, M.iron).lathe([[0.34, -1], [0.32, 0.5], [0.2, 0.8], [0.13, 7.3]], 0, 0, 0, 7, true).rod(0, 7.2, 0, 0, 8.1, 0.7, 0.1).rod(0, 8.1, 0.7, 0, 8.45, 1.9, 0.09).rod(0, 8.45, 1.9, 0, 8.2, 3, 0.08).rod(0, 6.1, 0, 0, 8.2, 1.1, 0.05);
      p.ink(CAP, M.paint).lathe([[0.72, 7.5], [0.6, 7.72], [0.2, 7.98], [0.1, 8.2]], 0, 0, 3, 9, true);
      p.ink(GLOW, M.lamp, { glow: 1 }).lathe([[0.03, 7.16], [0.22, 7.28], [0.26, 7.46], [0.2, 7.56]], 0, 0, 3, 7, true);
      p.shine(0, 0, 3.8, 15, 1.15, 1);
    });
    blocks.push([x, z, 0.35, 0.35, 8, "rail", 0, y]);
  }
}
/** Yellow arrow boards on the outside of every sharp bend. */
function arrows(g: Floor, road: Street, sides: Record<"-1" | "1", Place[]>) {
  let last = -99;
  for (let s = 120; s < road.length - 120; s += 12) {
    const a = bearing(road, s - 26), b = bearing(road, s + 26), turn = a.x * b.z - a.z * b.x;
    if (Math.abs(turn) < 0.46 || s - last < 34) continue;
    // Positive offsets lie to the right of the way we travel, so a right turn has its outside on the left.
    const side = turn > 0 ? -1 : 1, place = sides[side === 1 ? "1" : "-1"][Math.round(s / 6)];
    if (!place || place.kind === "open" || place.kind === "bridge") continue;
    last = s;
    for (const way of [1, -1]) {
      const u = s + way * 9, [x, y, z] = spot(road, u, side * 13.1, 0), e = bearing(road, u), p = g.at(x, z);
      // The board looks at whoever is about to turn.
      p.at(x, y, z, atan2(-e.x * way, -e.z * way) + 0.35 * side * way, () => {
        p.ink(DARK, M.iron).rod(-1, -0.4, -0.1, -1, 2.2, -0.1, 0.07).rod(1, -0.4, -0.1, 1, 2.2, -0.1, 0.07);
        p.ink(SIGN, M.paint).box(-1.6, 1.6, 1.3, 2.9, -0.05, 0.05, "");
        const to = -side * way;
        for (const c of [-0.95, 0, 0.95]) p.ink(INK, M.paint).plate(to > 0 ? [[c - 0.3, 1.5], [c + 0.06, 1.5], [c + 0.36, 2.1], [c + 0.06, 2.7], [c - 0.3, 2.7], [c, 2.1]] : [[c + 0.3, 2.7], [c - 0.06, 2.7], [c - 0.36, 2.1], [c - 0.06, 1.5], [c + 0.3, 1.5], [c, 2.1]], 0.05, 0.07);
      });
    }
  }
}

export function drawPassage(g: Floor, garden: Garden, stones: Stone[], blocks: Block[]) {
  const road = streets().streets.find((r) => r.id === "calder")!, { left, right } = passEdges();
  for (const [list, side] of [[left, -1], [right, 1]] as const) {
    cliffs(g, road, list, side, garden, stones);
    parapet(g, road, list, side, garden, stones);
    markers(g, road, list, side);
  }
  arrows(g, road, { "-1": left, "1": right });
  lamps(g, road, { "-1": left, "1": right }, blocks);
}
