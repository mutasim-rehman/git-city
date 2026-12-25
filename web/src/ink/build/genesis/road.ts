import { COURT, DRIVES, HALF, lengthOf } from "@/lib/city/genesis/drive";
import { beside, between, flanks, FRONT, lights, runs, THICK, type Flank, type Kind, type Light, type Post, type Run } from "@/lib/city/genesis/roadside";
import { spot, streets, type Spot, type Street } from "@/lib/city/junctions";
import { put } from "../../land/passage";
import { beside as past, curve } from "../floor";
import type { Landmark } from "../landmarks";
import { C, M, PI, board, ceil, climber, drape, max, min, seen, sin, type Extras, type Level, type Press, type Vine } from "./roadKit";

/**
 * Founder's Drive, the private drive and the driveways: the surface, and everything built along
 * their edges. The road is cut into pieces that load like houses do, each at its own level of
 * detail. What stands where comes from lib/city/genesis/roadside.ts.
 */
const STONE = seen("#c79c76"), BASE = seen("#a9805f"), CAP = seen("#f0e1c4"), KERB = seen("#dcc6a2"), PATH = seen("#d3b193"), SOIL = seen("#7f5a44"), LAWN = seen("#7f8b3c"), BOX = seen("#4c6a31");
const ASPHALT = seen("#7a6f74"), SETTS = seen("#b99d86"), PALE = seen("#d6bd9c"), GUTTER = seen("#9a8375"), CREAM = seen("#eadcc0"), BRONZE = seen("#4d4038"), GRAVEL = seen("#b98f6c");
/** Bends laid in stone setts, so a car hears the corner before it is there. */
const LAID: [number, number][] = [[342, 402], [714, 786], [1134, 1212]];
/** Heights above the line of the road. */
const TOP = 0.09, MARK = 0.14, WALKS = 0.32, BED = 0.27;
/** Length of one piece, and the distance between the piers of a wall. */
const LONG = 63, BAY = 10.5;

const laid = (r: Street, s: number) => r.id === "palaceway" || LAID.some(([a, b]) => s > a && s < b);
/** Which way a face at the side of the road looks: back at the road, or away from it. */
function looks(f: Flank, s: number, way: 1 | -1) { const a = beside(f, s, 1), b = beside(f, s, 0); return [(b[0] - a[0]) * way, 0, (b[2] - a[2]) * way] as const; }
type Look = "up" | "road" | "out";
/** One four-cornered piece beside the road, from a to b along it: distance from the edge and height of its first and of its second line. A height can differ at the two ends. */
function lay(p: Press, f: Flank, a: number, b: number, o0: number, y0: number | [number, number], o1: number, y1: number | [number, number], look: Look, hollow?: [number, number]) {
  const [ya, yb] = typeof y0 === "number" ? [y0, y0] : y0, [za, zb] = typeof y1 === "number" ? [y1, y1] : y1, w = look === "up" ? ([0, 1, 0] as const) : looks(f, (a + b) / 2, look === "road" ? 1 : -1);
  put(p, beside(f, a, o0, ya), beside(f, b, o0, yb), beside(f, b, o1, zb), beside(f, a, o1, za), w[0], w[1], w[2], undefined, hollow);
}
/** Works in the plane of the road at one place: x runs up the road, z looks at the road (or away from it), y is the height above its edge. */
function stand(p: Press, f: Flank, s: number, out: number, up: number, make: () => void, away = false) {
  const [x, y, z] = beside(f, s, out, up), [nx, , nz] = looks(f, s, away ? -1 : 1);
  p.at(x, y, z, Math.atan2(nx, nz), make);
}
const cuts = (a: number, b: number, step: number): [number, number][] => { const n = max(1, ceil((b - a) / step - 0.05)); return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };

/* ---- the carriageway ---- */
function surface(p: Press, r: Street, s0: number, s1: number, d: Level) {
  const w = r.hw, base = Math.floor(s0 / 64) * 64, G = d ? 0.75 : 0;
  const strip = (a: number, b: number, o0: number, o1: number, up: number, uv = false) => put(p, spot(r, a, o0, up), spot(r, b, o0, up), spot(r, b, o1, up), spot(r, a, o1, up), 0, 1, 0, uv ? [o0, a - base, o0, b - base, o1, b - base, o1, a - base] : undefined);
  // Where the drive meets Chinar road and where it ends in the court, other pieces take over.
  const from = max(s0, r.id === "palaceway" ? COURT.r - 0.4 : 6.8), lip = (e: 1 | -1) => (r.id === "founders" ? r.mouths[e][0]![1] : 0), to = r.id === "founders" ? min(s1, r.length - COURT.r + 0.4) : s1;
  if (to <= from) return;
  for (const [a, b] of cuts(from, to, d > 1 ? 3.5 : 7)) {
    if (laid(r, (a + b) / 2)) { p.ink(r.id === "palaceway" ? PALE : SETTS, M.yard, { line: 0 }); strip(a, b, -w + G, 0, TOP); strip(a, b, 0, w - G, TOP); }
    else { p.ink(ASPHALT, M.road, { phase: Math.round(w * 8), line: 0 }); strip(a, b, -w + G, 0, TOP, true); strip(a, b, 0, w - G, TOP, true); }
    if (d) for (const e of [-1, 1] as const) {
      // The gutter begins where the mouth at Chinar road ends.
      const g = max(a, min(b, lip(e)));
      if (g > a) { p.ink(ASPHALT, M.road, { phase: Math.round(w * 8), line: 0 }); strip(a, g, e * (w - G), e * w, TOP, true); }
      if (b > g) { p.ink(GUTTER, M.yard, { line: 1 }); strip(g, b, e * (w - G), e * w, TOP - 0.02); }
    }
  }
  if (!d) return;
  // A band of long stones where the setts begin and end.
  if (r.id === "founders") for (const s of LAID.flat()) if (s >= from && s < to) { p.ink(KERB, M.block, { line: 1 }); for (const e of [-1, 1]) strip(s - 0.45, s + 0.45, 0, e * (w - G), TOP + 0.02); }
  p.ink(CREAM, M.mark, { line: 0 });
  if (r.id === "palaceway") return;
  const net = streets(), inside = (a: number, b: number): [number, number] | null => (b > from && a < to ? [max(a, from), min(b, to)] : null);
  for (const e of [-1, 1]) for (const [a, b] of net.visible(r, e * (w - 0.95))) { const q = inside(a, b); if (q) for (const [u, v] of cuts(q[0], q[1], 7)) if (!laid(r, (u + v) / 2)) strip(u, v, e * (w - 1.06), e * (w - 0.86), MARK); }
  for (const [a, b] of net.visible(r, 0)) for (let v = a + 5; v < b - 6; v += 12.5) if (v >= from && v + 4.6 < to && !laid(r, v)) strip(v, v + 4.6, -0.11, 0.11, MARK);
}

/* ---- walls, parapets and verges ---- */
const VINES: Vine[][] = [["magenta"], ["crimson", "orange"], ["white", "rose"], ["green"], ["wisteria"], ["orange", "magenta"]];
const flag = (f: Flank, s: number) => (f.road.index * 7 + Math.round(s) * 13 + (f.side > 0 ? 5 : 0)) >>> 0;
function edge(p: Press, f: Flank, a: number, b: number, d: Level, path: boolean, to: number) {
  if (!d) { p.ink(path ? PATH : LAWN, path ? M.paving : M.lawn, { line: 1 }); lay(p, f, a, b, 0, WALKS, to, WALKS, "up"); return; }
  p.ink(KERB, M.block, { line: 1 });
  lay(p, f, a, b, 0, 0.03, 0, WALKS, "road"); lay(p, f, a, b, 0, WALKS, 0.36, WALKS, "up");
  p.ink(path ? PATH : SOIL, path ? M.paving : M.earth, { line: 1 });
  lay(p, f, a, b, 0.36, path ? WALKS : BED, to, path ? WALKS : BED, "up");
}
/** A pier in a garden wall, wider than the wall, with a stepped cap. Some carry a ball or a bowl of flowers. */
function pier(p: Press, f: Flank, s: number, out: number, foot: number, h: number, d: Level, top: number, wide = 0.95) {
  stand(p, f, s, out, foot, () => {
    const w = wide / 2, z = THICK / 2 + 0.16;
    p.ink(STONE, M.block).box(-w, w, 0, h, -z, z, "ud");
    p.ink(BASE, M.block).box(-w - 0.1, w + 0.1, 0, min(0.7, h * 0.3), -z - 0.1, z + 0.1, "d");
    p.ink(CAP, M.plaster, { phase: 200 }).box(-w - 0.16, w + 0.16, h, h + 0.24, -z - 0.16, z + 0.16, "d");
    if (d < 2 && top !== 1) return;
    if (top === 1) { p.lathe([[0.2, 0], [0.14, 0.12], [0.4, 0.36], [0.46, 0.58], [0.38, 0.86], [0.12, 1.02]], 0, h + 0.24, 0, d > 1 ? 9 : 5, true); }
    else if (top === 2) { p.lathe([[0.22, 0], [0.12, 0.14], [0.5, 0.5], [0.58, 0.72], [0.46, 0.7]], 0, h + 0.24, 0, 9, true); p.ink(BOX, M.leaf).lathe([[0.5, 0.66], [0.56, 0.95], [0.3, 1.25], [0.02, 1.34]], 0, h + 0.24, 0, 8, true); }
  });
}
const SECTIONS: Record<Exclude<Kind, "open">, (p: Press, f: Flank, q: Run, s0: number, s1: number, d: Level) => void> = {
  wall(p, f, q, s0, s1, d) {
    const at = (get: (p: Post) => number) => (s: number) => between(f, max(q.lo, min(q.hi, s)), get), H = at((p) => p.h), B = at((p) => p.back), H2 = at((p) => p.h2), F2 = at((p) => p.front2), B2 = at((p) => p.back2), high = f.road.id === "palaceway" || q.lo > 1100;
    /** One wall with its foot, its cap and the bed behind it. */
    const tier = (a: number, b: number, o0: number, o1: number, foot: [number, number], h: [number, number], k0: number, k1: number, main: boolean) => {
      const put4 = (x0: number, y0: [number, number], x1: number, y1: [number, number], look: Look, hollow?: [number, number]) => { const A = beside(f, a, o0 + x0, y0[0]), B = beside(f, b, o1 + x0, y0[1]), D = beside(f, b, o1 + x1, y1[1]), E = beside(f, a, o0 + x1, y1[0]), w = look === "up" ? ([0, 1, 0] as const) : looks(f, (a + b) / 2, look === "road" ? 1 : -1); put(p, A, B, D, E, w[0], w[1], w[2], undefined, hollow); };
      const less = (y: [number, number], k: number): [number, number] => [y[0] - k, y[1] - k];
      p.ink(STONE, M.block);
      if (!d) { put4(0, foot, 0, h, "road"); p.ink(CAP); put4(0, h, THICK, h, "up"); }
      else {
        const plinth: [number, number] = [min(foot[0] + 0.75, h[0] - 0.4), min(foot[1] + 0.75, h[1] - 0.4)];
        if (main) { p.ink(BASE, M.block); put4(-0.14, foot, -0.14, plinth, "road"); p.ink(KERB); put4(-0.14, plinth, 0, plinth, "up"); p.ink(STONE, M.block); }
        put4(0, main ? plinth : foot, 0.06, less(h, 0.26), "road", [0, 0.12]);
        p.ink(CAP, M.plaster, { phase: 200 }); put4(-0.12, less(h, 0.26), -0.12, h, "road"); put4(-0.12, h, THICK + 0.1, h, "up");
        p.ink(STONE, M.block); put4(THICK, less(h, 0.6), THICK, h, "out");
      }
      p.ink(LAWN, M.lawn, { line: 1 });
      const A = beside(f, a, o0 + THICK, h[0] - 0.4), Z = beside(f, b, o1 + THICK, h[1] - 0.4), Y = beside(f, b, k1, h[1] - 0.36), X = beside(f, a, k0, h[0] - 0.36);
      put(p, A, Z, Y, X, 0, 1, 0);
    };
    for (const [a, b] of cuts(max(q.a, s0), min(q.b, s1), d > 1 ? 3.5 : 7)) {
      edge(p, f, a, b, d, f.walk((a + b) / 2), FRONT);
      tier(a, b, FRONT, FRONT, [0.2, 0.2], [H(a), H(b)], B(a), B(b), true);
      if (H2(a) > H(a) + 0.4 && H2(b) > H(b) + 0.4) tier(a, b, F2(a), F2(b), [H(a) - 0.5, H(b) - 0.5], [H2(a), H2(b)], B2(a), B2(b), false);
    }
    // Piers stand at both ends and at even distances between them.
    const n = max(1, Math.round((q.b - q.a) / BAY));
    for (let i = 0; i <= n; i++) {
      const s = q.a + ((q.b - q.a) * i) / n, end = i === 0 || i === n;
      if (s < s0 || s >= s1 || (!d && !end)) continue;
      const k = flag(f, s);
      pier(p, f, max(q.a + 0.5, min(q.b - 0.5, s)), FRONT + THICK / 2, 0, H(s) + 0.3, d, end ? 1 : high ? (k % 3 ? 2 : 1) : k % 3 === 0 ? 2 : 0);
    }
    if (d < 1) return;
    for (let i = 0; i < n; i++) {
      const s = q.a + ((q.b - q.a) * (i + 0.5)) / n, h = H(s), k = flag(f, s);
      if (s < s0 || s >= s1) continue;
      // Flowers spill over some of the walls. Others show what is built into them: a drinking bowl in a niche, a row of drains.
      if (k % 5 < 2 && h > 1.5) stand(p, f, s, FRONT, 0, () => { const w = 2.6 + (k % 3) * 0.7; climber(p, -w, w, max(0.5, h * 0.35), h + 0.06, 0.02, d, { hue: VINES[(k >> 2) % VINES.length], seed: (k % 17) + 1, deep: 0.55, over: 0.9, rich: 0.8 }); });
      else if (d > 1 && h > 2.2 && k % 5 === 2) stand(p, f, s, FRONT + 0.03, 0, () => {
        p.ink(KERB, M.block).box(-0.95, -0.7, 0.7, 2, 0, 0.12, "bd").box(0.7, 0.95, 0.7, 2, 0, 0.12, "bd").box(-1.05, 1.05, 2, 2.25, 0, 0.18, "b");
        p.ink(C.deep, M.paint, { hollow: 0.6 }).quad(-0.7, 0.9, 0.04, 0.7, 0.9, 0.04, 0.7, 2, 0.04, -0.7, 2, 0.04);
        p.ink(KERB, M.block).lathe([[0.2, 0], [0.62, 0.3], [0.7, 0.44], [0.56, 0.4], [0.3, 0.3]], 0, 0.7, 0.3, 10, true);
      });
      else if (d > 1 && h > 1.3) for (const x of [-3, 0, 3]) stand(p, f, s + x * f.side, FRONT + 0.02, 0, () => { p.ink(C.dark, M.paint, { hollow: 0.8 }).quad(-0.16, 0.86, 0.02, 0.16, 0.86, 0.02, 0.16, 1.1, 0.02, -0.16, 1.1, 0.02); });
      if (h > 2 && k % 4 === 1) stand(p, f, s + 2.6 * f.side, FRONT - 0.12, 0, () => drape(p, 0, h - 0.1, 0.06, 2.4, h * 0.6, k % 8 < 4 ? C.leaf : BOX, k % 23));
    }
  },
  drop(p, f, q, s0, s1, d) {
    const fall = (s: number) => between(f, max(q.lo, min(q.hi, s)), (p) => p.fall), kind = f.road.id === "palaceway" ? 2 : q.lo < 420 ? 0 : q.lo < 1180 ? 1 : 2, foot = (s: number) => -max(1.4, fall(s) + 1.6), lean = (s: number) => 3.32 - foot(s) * 0.07;
    for (const [a, b] of cuts(max(q.a, s0), min(q.b, s1), d > 1 ? 3.5 : 7)) {
      const walk = f.walk((a + b) / 2), low = kind === 0 ? 1.22 : 0.62;
      edge(p, f, a, b, d, walk, 2.7);
      if (!walk && f.road.id === "palaceway") box(p, f, a, b, 0.9, 2.1, BED, 0.95, d);
      p.ink(STONE, M.block);
      if (!d) {
        lay(p, f, a, b, 2.85, 0.2, 2.85, 1.3, "road"); lay(p, f, a, b, 3.2, 1.3, lean(a), [foot(a), foot(b)], "out");
        p.ink(CAP); lay(p, f, a, b, 2.8, 1.3, 3.3, 1.3, "up");
        continue;
      }
      lay(p, f, a, b, 2.72, 0.25, 2.72, low, "road", [0.1, 0]); lay(p, f, a, b, 3.3, low, lean((a + b) / 2), [foot(a), foot(b)], "out");
      p.ink(CAP, M.plaster, { phase: 200 });
      lay(p, f, a, b, 2.62, low, 2.62, low + 0.2, "road"); lay(p, f, a, b, 2.62, low + 0.2, 3.4, low + 0.2, "up"); lay(p, f, a, b, 3.4, low + 0.2, 3.4, low, "out");
      if (kind === 1) for (const y of d > 1 ? [1, 1.32, 1.66] : [1.66]) {
        const A = beside(f, a, 3, y), B = beside(f, b, 3, y);
        p.ink(BRONZE, M.iron, { line: 1 }).rod(...A, ...B, y > 1.6 ? 0.09 : 0.05);
      }
      if (kind === 2) {
        p.ink(CAP, M.jali, { phase: 40, line: 1 }); lay(p, f, a, b, 2.96, low + 0.2, 2.96, 1.46, "road"); lay(p, f, a, b, 3.06, low + 0.2, 3.06, 1.46, "out");
        p.ink(CAP, M.plaster, { phase: 200 }); lay(p, f, a, b, 2.78, 1.46, 2.78, 1.66, "road"); lay(p, f, a, b, 2.78, 1.66, 3.24, 1.66, "up"); lay(p, f, a, b, 3.24, 1.66, 3.24, 1.46, "out");
      }
    }
    if (!d) return;
    const step = kind === 1 ? 3.5 : 7, n = max(1, Math.round((q.b - q.a) / step));
    for (let i = 0; i <= n; i++) {
      const s = max(q.a + 0.4, min(q.b - 0.4, q.a + ((q.b - q.a) * i) / n)), end = i === 0 || i === n;
      if (s < s0 || s >= s1) continue;
      stand(p, f, s, 3.01, 0.25, () => {
        const w = end ? 0.44 : kind === 1 ? 0.2 : 0.32, h = (kind === 0 ? 1.4 : 1.62) + (end ? 0.2 : 0);
        p.ink(STONE, M.block).box(-w, w, 0, h, -w, w, "ud");
        p.ink(CAP, M.plaster, { phase: 200 }).box(-w - 0.1, w + 0.1, h, h + 0.16, -w - 0.1, w + 0.1, "d");
        if (end) p.lathe([[0.18, 0], [0.13, 0.1], [0.34, 0.3], [0.38, 0.5], [0.3, 0.72], [0.1, 0.86]], 0, h + 0.16, 0, d > 1 ? 9 : 5, true);
      });
      // Buttresses hold the wall under the road.
      if (fall(s) > 2.4 && i % (kind === 1 ? 3 : 2) === 1) stand(p, f, s, 3.3, 0.1, () => {
        const y = foot(s), z = 1 - y * 0.16;
        p.ink(BASE, M.block).quad(-0.6, y, z, 0.6, y, z, 0.5, 0, 0.3, -0.5, 0, 0.3).quad(-0.6, y, 0, -0.6, y, z, -0.5, 0, 0.3, -0.5, 0, 0).quad(0.6, y, z, 0.6, y, 0, 0.5, 0, 0, 0.5, 0, 0.3);
        p.ink(CAP, M.plaster, { phase: 200 }).quad(-0.6, 0, 0.36, 0.6, 0, 0.36, 0.6, 0.2, 0, -0.6, 0.2, 0);
      }, true);
    }
  },
  rock(p, f, q, s0, s1, d) {
    for (const [a, b] of cuts(max(q.a, s0), min(q.b, s1), d > 1 ? 3.5 : 7)) {
      edge(p, f, a, b, d, false, 1.3);
      p.ink(GRAVEL, M.earth, { line: 1 }); lay(p, f, a, b, 1.3, BED, 8, 1.6, "up");
    }
  },
  verge(p, f, q, s0, s1, d) {
    for (const [a, b] of cuts(max(q.a, s0), min(q.b, s1), d > 1 ? 3.5 : 7)) {
      const walk = f.walk((a + b) / 2);
      edge(p, f, a, b, d, walk, 2.7);
      p.ink(LAWN, M.lawn, { line: 1 });
      lay(p, f, a, b, 2.7, BED, 3.7, BED, "up"); lay(p, f, a, b, 3.7, BED, 7, -1.5, "up");
      if (f.road.id === "palaceway" || (q.lo > 1100 && !walk)) box(p, f, a, b, walk ? 2.8 : 1, walk ? 3.6 : 2.2, BED, 0.95, d);
    }
  },
};
/** A clipped box hedge that follows the road. */
function box(p: Press, f: Flank, a: number, b: number, o0: number, o1: number, y: number, h: number, d: Level) {
  for (const [u, v] of cuts(a, b, d > 1 ? 1.75 : 7)) {
    const k = d > 1 ? 1 : 0, A = h + k * (0.07 * sin(u * 1.9) + 0.04 * sin(u * 4.3)), B = h + k * (0.07 * sin(v * 1.9) + 0.04 * sin(v * 4.3));
    p.ink(BOX, M.leaf); lay(p, f, u, v, o0, y, o0 + 0.05, [y + A, y + B], "road"); lay(p, f, u, v, o0 + 0.05, [y + A, y + B], o1 - 0.05, [y + A, y + B], "up"); lay(p, f, u, v, o1 - 0.05, [y + A, y + B], o1, y, "out");
  }
}

/* ---- lamps ---- */
/** The lamp of Genesis Heights: a bronze stem on a stone foot under a six-sided lantern. */
export function lamp(p: Press, d: Level, h: number, reach = 2.6) {
  p.shine(0, 0, reach, 13.5, 1.12, 1);
  if (!d) {
    p.ink(BRONZE).box(-0.09, 0.09, 0, h, -0.09, 0.09, "ud");
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.34, 0], [0.5, 0.5], [0.05, 1.2]], 0, h, 0, 4, true);
    return;
  }
  const n = d > 1 ? 8 : 5;
  p.ink(KERB, M.block).box(-0.42, 0.42, 0, 0.5, -0.42, 0.42, "d");
  p.ink(BRONZE, M.iron).lathe([[0.3, 0.5], [0.3, 0.72], [0.15, 1], [0.11, h * 0.52], [0.17, h * 0.54], [0.17, h * 0.57], [0.09, h * 0.6], [0.075, h - 0.3], [0.22, h - 0.05], [0.24, h]], 0, 0, 0, n, true);
  p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.24, 0], [0.4, 0.86]], 0, h, 0, 6, false);
  p.ink(BRONZE, M.iron).lathe([[0.4, 0.86], [0.56, 0.9], [0.5, 1.02], [0.2, 1.24], [0.16, 1.4], [0.05, 1.5], [0.02, 1.86]], 0, h, 0, 6, false);
  if (d > 1) { p.ink(BRONZE, M.iron, { line: 1 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, c = Math.cos(a), q = Math.sin(a); p.rod(c * 0.25, h, q * 0.25, c * 0.42, h + 0.88, q * 0.42, 0.028); } p.rod(-0.62, h - 0.62, 0, 0.62, h - 0.62, 0, 0.04); }
}
function light(p: Press, l: Light, d: Level) {
  const { flank: f, s, on } = l, walk = f.walk(s);
  if (on === "rail") stand(p, f, s, 3.01, 0.25, () => {
    p.ink(STONE, M.block).box(-0.55, 0.55, 0, 1.75, -0.55, 0.55, "ud"); p.ink(CAP, M.plaster, { phase: 200 }).box(-0.68, 0.68, 1.75, 1.95, -0.68, 0.68, "d");
    p.at(0, 1.95, 0, 0, () => lamp(p, d, 3.3, 3.2));
  });
  else stand(p, f, s, on === "wall" || !walk ? 1.55 : 3.15, BED, () => lamp(p, d, 5.1));
}

/* ---- driveways ---- */
/** The rounded mouth where one road leaves another, with its kerb and a strip of lawn. */
function mouths(p: Press, r: Street, s0: number, s1: number, d: Level) {
  for (const corner of streets().corners) {
    const other = corner.a === r ? corner.b : corner.b === r ? corner.a : null;
    if (!other) continue;
    const { tip } = corner, own = DRIVES.find((o) => "drive-" + o.home.key === other.id), s = own ? own.s : 0;
    if (s < s0 || s >= s1 || r.id !== "founders") continue;
    const bow = curve(corner, d > 1 ? 9 : 5), top: Spot = [tip[0], tip[1], tip[2]], up = (q: Spot, y: number): Spot => [q[0], q[1] + y, q[2]];
    for (let i = 1; i < bow.length; i++) {
      const a = bow[i - 1]!, b = bow[i]!, A = past(a, 0, a.p[1]), B = past(b, 0, b.p[1]), x = (a.nx + b.nx) / 2, z = (a.nz + b.nz) / 2;
      p.ink(own ? PALE : ASPHALT, own ? M.yard : M.road, { phase: own ? 0 : 255, line: 0 });
      put(p, top, A, B, B, 0, 1, 0, [0, 0, A[0] - tip[0], A[2] - tip[2], B[0] - tip[0], B[2] - tip[2], B[0] - tip[0], B[2] - tip[2]]);
      const K = (q: typeof a, o: number, y: number) => up(past(q, o, q.p[1]), y);
      p.ink(KERB, M.block, { line: 1 }); put(p, K(a, 0, -0.08), K(b, 0, -0.08), K(b, 0, 0.23), K(a, 0, 0.23), -x, 0, -z); put(p, K(a, 0, 0.23), K(b, 0, 0.23), K(b, 0.36, 0.23), K(a, 0.36, 0.23), 0, 1, 0);
      p.ink(own ? LAWN : PATH, own ? M.lawn : M.paving, { line: 1 }); put(p, K(a, 0.36, 0.2), K(b, 0.36, 0.2), K(b, 3.4, 0.2), K(a, 3.4, 0.2), 0, 1, 0);
      p.ink(LAWN, M.lawn, { line: 1 }); put(p, K(a, 3.4, 0.2), K(b, 3.4, 0.2), K(b, 5.6, -0.9), K(a, 5.6, -0.9), 0, 1, 0);
    }
  }
}
function driveway(p: Press, key: string, d: Level) {
  const r = streets().streets.find((o) => o.id === "drive-" + key)!, L = r.length - 2, w = r.hw;
  const strip = (a: number, b: number, o0: number, y0: number, o1: number, y1: number, look: "up" | 1 | -1) => { const A = spot(r, a, o0, y0), B = spot(r, b, o0, y0), D = spot(r, b, o1, y1), E = spot(r, a, o1, y1); let n = [0, 1, 0]; if (look !== "up") { const u = spot(r, (a + b) / 2, 0), v = spot(r, (a + b) / 2, look); n = [v[0] - u[0], 0, v[2] - u[2]]; } put(p, A, B, D, E, n[0]!, n[1]!, n[2]!); };
  for (const [a, b] of cuts(0, L, d > 1 ? 2.4 : 6)) {
    p.ink(PALE, M.yard, { line: 0 }); strip(a, b, -w, TOP, 0, TOP, "up"); strip(a, b, 0, TOP, w, TOP, "up");
    if (a < 3.6) continue;
    for (const e of [-1, 1] as const) {
      if (d) { p.ink(KERB, M.block, { line: 1 }); strip(a, b, e * w, 0, e * w, 0.26, -e as 1 | -1); strip(a, b, e * w, 0.26, e * (w + 0.4), 0.26, "up"); }
      p.ink(BOX, M.leaf); strip(a, b, e * (w + 0.45), 0.1, e * (w + 0.5), 1.05, -e as 1 | -1); strip(a, b, e * (w + 0.5), 1.05, e * (w + 1.2), 1.05, "up"); strip(a, b, e * (w + 1.2), 1.05, e * (w + 1.25), -0.5, e);
    }
  }
}

/* ---- signs ---- */
/** A road sign between two stone posts. It looks at the cars that come up the hill, or at those that come down. */
export function sign(p: Press, out: Extras, f: Flank, s: number, name: Parameters<typeof board>[2], d: Level, away = 1.7, w = 4.4, down = false) {
  const [x, y, z] = beside(f, s, away, BED), [a, , b] = beside(f, max(0, s - 1), away), [u, , v] = beside(f, min(f.road.length, s + 1), away);
  p.at(x, y, z, Math.atan2(a - u, b - v) + (down ? PI : 0), () => {
    for (const e of [-1, 1]) { p.ink(STONE, M.block).box(e * (w / 2 + 0.3) - 0.2, e * (w / 2 + 0.3) + 0.2, 0, 2.9, -0.2, 0.2, "d"); p.ink(CAP, M.plaster, { phase: 200 }).box(e * (w / 2 + 0.3) - 0.3, e * (w / 2 + 0.3) + 0.3, 2.9, 3.08, -0.3, 0.3, d > 1 ? "" : "d"); }
    board(p, out, name, 0, 2.05, 0, w, BRONZE, 0.12);
    p.ink(BRONZE).box(-w / 2 - 0.2, w / 2 + 0.2, 1.36, 2.74, -0.08, 0, "f");
  });
}

/* ---- pieces ---- */
function piece(p: Press, r: Street, s0: number, s1: number, d: Level, out: Extras) {
  surface(p, r, s0, s1, d);
  for (const f of flanks()) {
    if (f.road !== r) continue;
    for (const q of runs(f)) if (q.kind !== "open" && q.b > s0 && q.a < s1) SECTIONS[q.kind](p, f, q, s0, s1, d);
  }
  for (const l of lights()) if (l.flank.road === r && l.s >= s0 && l.s < s1) light(p, l, d);
  mouths(p, r, s0, s1, d);
  if (r.id !== "founders") return;
  for (const o of DRIVES) if (o.s >= s0 && o.s < s1) driveway(p, o.home.key, d);
  const right = flanks().find((f) => f.road === r && f.side < 0)!;
  for (const [s, name] of [[31, "founders"], [1796, "palaceWay"]] as const) if (s >= s0 && s < s1) sign(p, out, right, s, name, d);
}
/** The two roads as landmarks, one for every few seconds of driving. */
export function roadPieces(): Landmark[] {
  return ["founders", "palaceway"].flatMap((id) => {
    const r = streets().streets.find((o) => o.id === id)!, n = Math.round(r.length / LONG);
    return Array.from({ length: n }, (_, i): Landmark => { const a = (r.length * i) / n, b = (r.length * (i + 1)) / n, [x, , z] = spot(r, (a + b) / 2); return { name: "founders" === id ? "Founder's Drive" : "Palace Way", x, z, blocks: [], draw: (p, _high, d, out) => piece(p, r, a, b, d, out) }; });
  });
}
void HALF; void lengthOf;
