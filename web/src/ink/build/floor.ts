import { spot, streets, type Corner, type Span, type Spot, type Street } from "@/lib/city/junctions";
import { ROUNDABOUTS } from "@/lib/city/roadNetwork";
import { mohalla } from "@/lib/city/mohalla";
import { PIT, TANK } from "@/lib/city/park";
import { ownsBlock } from "@/lib/city/places";
import { cityRoads, shores } from "@/lib/city/sound";
import { seen } from "../palette";
import { M, Press, type Matter, type Printed } from "./press";

/**
 * The city floor: roads, kerbs, paving, yards and lawns. It is one flat drawing
 * cut into squares, with real kerbs and real edges, so the pen outlines them.
 */
const { abs, ceil, cos, floor, hypot, max, min, PI, sin } = Math;
const rand = (a: number, b: number) => {
  const v = sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - floor(v);
};
/** Side of one square of floor. */
const SIZE = 288;
/** Longest piece that follows the bent city. */
const PIECE = 16;
/** Heights. Each layer sits clear of the next, so none of them flicker. */
export const LEVEL = { bed: -0.5, yard: 0, road: 0.06, join: 0.076, turn: 0.082, paint: 0.115, walk: 0.1, kerb: 0.2 } as const;
/** Depth of the pavement between the kerb and the first yard or shop step. */
export const WALK = 5.6;

type Ink = { color: string; mat: Matter; phase?: number; line?: number };
const ink = (color: string, mat: Matter, phase = 0, line = 2): Ink => ({ color: seen(color), mat, phase, line });

// Each quarter has its own asphalt, paving and yards.
const ROAD = ["#867a7d", "#827679", "#7d7072", "#84797e", "#80767c", "#837b83", "#766b6b"];
const WALKS = ["#d9a68c", "#d6a184", "#cf9676", "#d8b092", "#cda58e", "#cfa99c", "#bd8d74"];
const YARDS = ["#c08a6c", "#b98365", "#b47a5a", "#c4a07c", "#b08a74", "#b99a8c", "#8f6f5c"];
const CREAM = "#eadcc0", AMBER = "#e0a53a", STONE = "#cbb594", COAL = "#2c2b30";
export const GRASS = ["#7c8a3c", "#6d7f38", "#8b8f42"];

/** Collects pieces and files each one under the square it lies in. */
export class Floor {
  sheets = new Map<string, Press>();
  at(x: number, z: number) {
    const key = floor(x / SIZE) + "," + floor(z / SIZE);
    let p = this.sheets.get(key);
    if (!p) this.sheets.set(key, (p = new Press()));
    return p;
  }
  /** Four corners in order round the edge. They always face the sky unless `free`. */
  quad(i: Ink, a: Spot, b: Spot, c: Spot, d: Spot, uv?: number[], free = false) {
    const p = this.at((a[0] + c[0]) / 2, (a[2] + c[2]) / 2).ink(i.color, i.mat, { phase: i.phase, line: i.line });
    const y = (c[2] - a[2]) * (d[0] - b[0]) - (c[0] - a[0]) * (d[2] - b[2]);
    if (free || y > 0) p.quad(...a, ...b, ...c, ...d, uv);
    else p.quad(...a, ...d, ...c, ...b, uv && [uv[0]!, uv[1]!, uv[6]!, uv[7]!, uv[4]!, uv[5]!, uv[2]!, uv[3]!]);
  }
  tri(i: Ink, a: Spot, b: Spot, c: Spot, uv?: number[]) {
    this.quad(i, a, b, c, c, uv && [...uv, uv[4]!, uv[5]!]);
  }
  /** Flat rectangle, cut so that it bends with the city. */
  rect(i: Ink, x0: number, x1: number, z0: number, z1: number, y: number) {
    if (x1 - x0 < 0.05 || z1 - z0 < 0.05) return;
    const n = ceil((x1 - x0) / PIECE), m = ceil((z1 - z0) / PIECE);
    for (let u = 0; u < n; u++)
      for (let v = 0; v < m; v++) {
        const a = x0 + ((x1 - x0) * u) / n, b = x0 + ((x1 - x0) * (u + 1)) / n, c = z0 + ((z1 - z0) * v) / m, d = z0 + ((z1 - z0) * (v + 1)) / m;
        this.quad(i, [a, y, d], [b, y, d], [b, y, c], [a, y, c]);
      }
  }
  /** A strip that follows a road between two offsets. Pattern positions are metres across and along it. */
  lane(i: Ink, r: Street, spans: Span[], left: number, right: number, y: number, step = PIECE) {
    for (const [from, to] of spans) {
      const n = max(1, ceil((to - from) / step));
      for (let k = 0; k < n; k++) {
        const s = from + ((to - from) * k) / n, t = from + ((to - from) * (k + 1)) / n, base = floor(s / 64) * 64;
        this.quad(i, spot(r, s, left, y), spot(r, s, right, y), spot(r, t, right, y), spot(r, t, left, y), [left, s - base, right, s - base, right, t - base, left, t - base]);
      }
    }
  }
  /** Raised stone along an edge: a-b is the road side, d-c the pavement side. */
  kerb(i: Ink, a: Spot, b: Spot, c: Spot, d: Spot, from = 0) {
    const l = hypot(b[0] - a[0], b[2] - a[2]), base = floor(from / 6) * 6, u = from - base;
    this.quad(i, a, b, c, d, [u, 1, u + l, 1, u + l, 0, u, 0]);
    // The upright face looks at the road, whichever way round the corners came.
    const p = this.at((a[0] + b[0]) / 2, (a[2] + b[2]) / 2).ink(i.color, i.mat, { phase: i.phase, line: i.line }), low = 0.02;
    const out = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]);
    if (out > 0) p.quad(a[0], low, a[2], b[0], low, b[2], ...b, ...a, [u, 1, u + l, 1, u + l, 1, u, 1]);
    else p.quad(b[0], low, b[2], a[0], low, a[2], ...a, ...b, [u + l, 1, u, 1, u, 1, u + l, 1]);
  }
  done(): Printed[] {
    return [...this.sheets.values()].filter((p) => p.n).map((p) => p.done());
  }
}

/** A rounded street corner, with the direction away from the road at each point. */
function curve({ from, tip, to }: Corner, n = 7) {
  // The side away from the corner is the same all along the curve.
  const way = (tip[0] - from[0]) * (to[2] - tip[2]) - (tip[2] - from[2]) * (to[0] - tip[0]) < 0 ? 1 : -1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t;
    const p = [0, 1, 2].map((k) => a * from[k]! + b * tip[k]! + c * to[k]!) as Spot;
    const dx = (1 - t) * (tip[0] - from[0]) + t * (to[0] - tip[0]), dz = (1 - t) * (tip[2] - from[2]) + t * (to[2] - tip[2]), l = hypot(dx, dz) || 1;
    return { p, nx: (way * dz) / l, nz: (-way * dx) / l };
  });
}
type Bow = ReturnType<typeof curve>;
const beside = ({ p, nx, nz }: Bow[number], out: number, y: number): Spot => [p[0] + nx * out, y, p[2] + nz * out];

const sectorOf = (id: string) => {
  const n = Number(id[0]);
  return Number.isNaN(n) ? 0 : n;
};
/** Is this point among the blocks of any quarter? */
const inland = (x: number, z: number) => shores.some((o) => abs(x - o.x) < o.n * o.w && abs(z - o.z) < o.m * o.d);
const plain = (r: Street) => r.surface === "city" && !r.id.startsWith("pier");

/** The part of a road that is laid in brick, because it runs through the old quarter, and the parts that are not. */
function paved(r: Street): { brick: Span[]; plain: Span[] } {
  const brick: Span[] = [], plain: Span[] = [];
  if (r.id[0] !== "2" || r.hw > 9) return { brick, plain: [[0, r.length]] };
  let from = 0, was = false;
  for (let t = 0; t <= r.length; t += 0.5) {
    const [x, , z] = spot(r, t, 0), is = mohalla(x, z);
    if (t && is !== was) { (was ? brick : plain).push([from, t]); from = t; }
    was = is;
  }
  (was ? brick : plain).push([from, r.length]);
  return { brick, plain };
}
const within = (spans: Span[], s: number) => spans.some(([a, b]) => s >= a && s <= b);
/** Brick on edge, a drain with a stone lip down each side, and a worn stone sill where the asphalt ends. */
function brickLane(f: Floor, r: Street, spans: Span[], net: ReturnType<typeof streets>) {
  const brick = ink("#a9664c", M.yard, r.index), worn = ink("#b9765a", M.yard, r.index + 3), lip = ink("#cbb594", M.kerb, 0, 1), wet = ink("#39434a", M.road, 40, 1);
  f.lane(brick, r, spans, -r.hw, -2.6, LEVEL.road); f.lane(brick, r, spans, 2.6, r.hw, LEVEL.road);
  // The middle is polished by a hundred years of feet.
  f.lane(worn, r, spans, -2.6, 0, LEVEL.road); f.lane(worn, r, spans, 0, 2.6, LEVEL.road);
  for (const side of [-1, 1]) for (const [a, b] of net.visible(r, side * (r.hw - 0.6))) for (const [from, to] of spans) {
    const u = max(a, from), v = min(b, to);
    if (v - u < 2) continue;
    f.lane(wet, r, [[u, v]], side * (r.hw - 0.12), side * (r.hw - 0.52), LEVEL.paint);
    f.lane(lip, r, [[u, v]], side * (r.hw - 0.52), side * (r.hw - 0.84), LEVEL.paint + 0.01);
    // A slab across the drain here and there, for a cart or a pram.
    for (let s = u + 5; s < v - 3; s += 13 + 6 * rand(s, r.index + side)) f.lane(ink(STONE, M.block), r, [[s, s + 1.3]], side * (r.hw - 0.02), side * (r.hw - 0.95), LEVEL.paint + 0.03);
  }
  for (const [from, to] of spans) for (const s of [from, to]) if (s > 1 && s < r.length - 1) f.lane(ink("#d8bf98", M.kerb), r, [[s - 0.45, s + 0.45]], -r.hw, r.hw, LEVEL.paint);
}

/** Roads, crossings, corners, kerbs and pavements. */
export function drawRoads(f: Floor) {
  const net = streets(), classes = new Map(cityRoads().map((r) => [r.id, r.roadClass]));
  const asphalt = (r: Street) => ink(ROAD[sectorOf(r.id)]!, M.road, Math.round(r.hw * 8), 0);
  const cream = ink(CREAM, M.mark, 0, 1), amber = ink(AMBER, M.mark, 0, 1);

  for (const r of net.streets) {
    if (!plain(r)) continue;
    const span = r.id.startsWith("span"), kind = classes.get(r.id), avenue = kind === "avenue", i = sectorOf(r.id), lay = paved(r);
    if (r.ring) {
      f.lane(asphalt(r), r, [[0, r.length]], -r.hw, 0, 0.074, 2.6);
      f.lane(asphalt(r), r, [[0, r.length]], 0, r.hw, 0.074, 2.6);
    } else {
      f.lane(asphalt(r), r, lay.plain, -r.hw, 0, span ? 0.07 : LEVEL.road);
      f.lane(asphalt(r), r, lay.plain, 0, r.hw, span ? 0.07 : LEVEL.road);
      if (lay.brick.length) brickLane(f, r, lay.brick, net);
      // Dashes down the middle, laid by hand: no two are quite the same length.
      for (const [a, b] of net.visible(r, 0)) {
        const gap = span ? 5 : b - a > 62 ? 24 : 10;
        for (let s = a + gap; s < b - gap - 3; s += 12) if (!within(lay.brick, s + 2)) f.lane(avenue || span ? amber : cream, r, [[s, s + 4.2 + rand(s, r.index)]], -0.15, 0.15, LEVEL.paint);
      }
      if (avenue || span || kind === "arterial")
        for (const side of [-1, 1]) f.lane(cream, r, net.visible(r, side * (r.hw - 1)), side * (r.hw - 1.1), side * (r.hw - 0.9), LEVEL.paint);
      if (kind === "commercial")
        for (const side of [-1, 1])
          for (const [a, b] of net.visible(r, side * (r.hw - 1))) for (let s = a + 12; s < b - 11; s += 6.2) if (!within(lay.brick, s)) f.lane(cream, r, [[s, s + 0.17]], side * (r.hw - 0.4), side * (r.hw - 2.5), LEVEL.paint);
    }
    if (span) continue;

    // Black and white blocks on the avenues, yellow on the outer roads, bare stone in the lanes.
    const block = avenue || r.ring ? ink(CREAM, M.kerb, 1) : kind === "arterial" ? ink(AMBER, M.kerb, 2) : ink(STONE, M.kerb, 0);
    const walk = ink(WALKS[i]!, M.paving);
    for (const side of r.ring ? [1] : [-1, 1]) {
      const edge = side * r.hw, back = side * (r.hw + 0.46);
      for (const [from, to] of net.visible(r, side * (r.hw + 0.18), 0.1)) {
        const n = max(1, ceil((to - from) / (r.ring ? 2.4 : PIECE)));
        for (let k = 0; k < n; k++) {
          const s = from + ((to - from) * k) / n, t = from + ((to - from) * (k + 1)) / n;
          f.kerb(block, spot(r, s, edge, LEVEL.kerb), spot(r, t, edge, LEVEL.kerb), spot(r, t, back, LEVEL.kerb), spot(r, s, back, LEVEL.kerb), s);
        }
      }
      if (!r.ring) f.lane(walk, r, reach(r, side, net.visible(r, side * (r.hw + 2.9), 0)), side * r.hw, side * (r.hw + WALK), LEVEL.walk);
      // Along the water the pavement runs out to the quay.
      if (kind === "arterial")
        for (const [from, to] of net.visible(r, side * (r.hw + 9))) {
          const n = max(1, ceil((to - from) / PIECE));
          for (let k = 0; k < n; k++) {
            const a = from + ((to - from) * k) / n, b = from + ((to - from) * (k + 1)) / n, [x, , z] = spot(r, (a + b) / 2, side * (r.hw + 9));
            if (!inland(x, z)) f.lane(walk, r, [[a, b]], side * (r.hw + WALK), side * (r.hw + 13), LEVEL.walk);
          }
        }
      // Drains.
      if (!r.ring)
        for (const [a, b] of net.visible(r, side * (r.hw - 1)))
          for (let s = a + 30; s < b - 20; s += 88) {
            if (within(lay.brick, s)) continue;
            f.lane(ink(COAL, M.paint), r, [[s, s + 2]], side * (r.hw - 0.1), side * (r.hw - 1.1), LEVEL.paint);
            f.lane(ink("#8d8078", M.slat), r, [[s + 0.12, s + 1.88]], side * (r.hw - 0.2), side * (r.hw - 1), 0.15);
          }
    }
  }

  // The green in the middle of each roundabout.
  for (const { x, z, islandRadius: R } of ROUNDABOUTS)
    for (let i = 0; i < 40; i++) {
      const p = (k: number, r: number, y: number): Spot => [x + cos((k / 20) * PI) * r, y, z + sin((k / 20) * PI) * r];
      f.tri(ink(GRASS[0]!, M.lawn), [x, 0.31, z], p(i, R, 0.3), p(i + 1, R, 0.3));
      f.kerb(ink(CREAM, M.kerb, 1), p(i, R + 0.7, 0.42), p(i + 1, R + 0.7, 0.42), p(i + 1, R, 0.42), p(i, R, 0.42), i * 0.157 * (R + 0.7));
    }

  for (const c of net.crossings) {
    const arms = c.arms.filter((a) => plain(a.street) && !a.street.ring);
    if (arms.length < 2 || c.arms.some((a) => a.street.ring)) continue;
    const across = max(...arms.filter((a) => abs(a.street.side[0]![0]) > 0.5).map((a) => a.street.hw), 0),
      along = max(...arms.filter((a) => abs(a.street.side[0]![1]) > 0.5).map((a) => a.street.hw), 0);
    if (!across || !along) continue;
    const y = LEVEL.join, main = arms.reduce((a, b) => (b.street.hw > a.street.hw ? b : a)).street;
    // The middle of a crossing carries strokes in the direction of the bigger road.
    const old = mohalla(c.x, c.z), black = old ? ink("#a9664c", M.yard) : ink(ROAD[sectorOf(main.id)]!, M.road, 255, 0), upright = abs(main.side[0]![0]) > 0.5;
    const uv = (p: Spot) => (upright ? [p[0] - c.x, p[2] - c.z] : [p[2] - c.z, p[0] - c.x]);
    const patch = (a: Spot, b: Spot, d: Spot, e?: Spot) => (e ? f.quad(black, a, b, d, e, [...uv(a), ...uv(b), ...uv(d), ...uv(e)]) : f.tri(black, a, b, d, [...uv(a), ...uv(b), ...uv(d)]));
    if (arms.length === 2 && c.arms.length === 2) {
      // A street corner: round off the outside as well.
      const [ta, tb] = arms.map((a) => { const p = spot(a.street, a.s0), q = spot(a.street, a.s0 + a.way); return [p[0] - q[0], p[2] - q[2]] as const; }) as [readonly [number, number], readonly [number, number]];
      const ha = arms[0]!.street.hw, hb = arms[1]!.street.hw;
      const rim = (t: number, k: number, h: number): Spot => [c.x + tb[0] * ha * k * cos(t) + ta[0] * hb * k * sin(t), h, c.z + tb[1] * ha * k * cos(t) + ta[1] * hb * k * sin(t)];
      const walk = ink(WALKS[sectorOf(main.id)]!, M.paving);
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * PI * 0.5, u = ((i + 1) / 8) * PI * 0.5;
        patch([c.x, y, c.z], rim(t, 1, y), rim(u, 1, y));
        f.kerb(ink(AMBER, M.kerb, 2), rim(t, 1, LEVEL.kerb), rim(u, 1, LEVEL.kerb), rim(u, 1.06, LEVEL.kerb), rim(t, 1.06, LEVEL.kerb), i * 1.5);
        f.quad(walk, rim(t, 1.03, LEVEL.walk), rim(u, 1.03, LEVEL.walk), rim(u, 1.76, LEVEL.walk), rim(t, 1.76, LEVEL.walk));
        f.quad(cream, rim(t, 0.857, LEVEL.paint), rim(t, 0.885, LEVEL.paint), rim(u, 0.885, LEVEL.paint), rim(u, 0.857, LEVEL.paint));
      }
    }
    if (arms.length > 2) patch([c.x - across, y, c.z + along], [c.x + across, y, c.z + along], [c.x + across, y, c.z - along], [c.x - across, y, c.z - along]);
    if (arms.length < 3) continue;

    for (const { street: r, s0, way, mouth } of arms) {
      const seed = rand(c.x + way * 3, c.z + r.index), room = way > 0 ? r.length - s0 : s0;
      if (room < mouth + 26 || r.id.startsWith("span")) continue;
      const at = (d: number) => s0 + way * d;
      const bar = (d0: number, d1: number, o0: number, o1: number, i = cream) => f.quad(i, spot(r, at(d0), o0, LEVEL.paint), spot(r, at(d0), o1, LEVEL.paint), spot(r, at(d1), o1, LEVEL.paint), spot(r, at(d1), o0, LEVEL.paint));
      const civic = classes.get(r.id) === "avenue";
      if (mohalla(...(([x, , z]) => [x, z] as const)(spot(r, at(mouth + 6), 0))) && r.hw < 9) continue;
      const zebra = civic || seed < 0.62;
      if (zebra) {
        const wide = r.hw - 1.4, n = floor((wide * 2) / 1.45);
        for (let i = 0; i <= n; i++) {
          const o = -wide + (i * wide * 2) / n, w = rand(i + c.x, seed * 9);
          bar(mouth + 0.6 + w * 0.2, mouth + 4.4 - w * 0.3, o - 0.36, o + 0.36);
        }
      }
      const stop = mouth + (zebra ? 5.6 : 1.4);
      bar(stop, stop + 0.44, way * 0.35, way * (r.hw - 1.2));
      if (r.hw >= 9.5 && room > mouth + 60)
        for (const o of [3.1, 6.6]) {
          const a = stop + 6.2, mid = way * o;
          bar(a, a + 2.6, mid - 0.14, mid + 0.14);
          f.tri(cream, spot(r, at(a - 1.6), mid, LEVEL.paint), spot(r, at(a + 0.1), mid - 0.56, LEVEL.paint), spot(r, at(a + 0.1), mid + 0.56, LEVEL.paint));
        }
    }
  }

  for (const corner of net.corners) {
    if (!plain(corner.a) || !plain(corner.b)) continue;
    const bow = curve(corner), y = LEVEL.turn, tip: Spot = [corner.tip[0], y, corner.tip[2]], i = sectorOf(corner.a.id);
    const black = mohalla(tip[0], tip[2]) && corner.a.hw < 9 && corner.b.hw < 9 ? ink("#a9664c", M.yard) : ink(ROAD[i]!, M.road, 255, 0), walk = ink(WALKS[i]!, M.paving), uv = (p: Spot) => [p[0] - tip[0], p[2] - tip[2]];
    const wide = classes.get(corner.a.id) === "avenue" || classes.get(corner.b.id) === "avenue" || corner.a.ring || corner.b.ring;
    let run = 0;
    for (let k = 1; k < bow.length; k++) {
      const a = bow[k - 1]!, b = bow[k]!, p = beside(a, 0, y), q = beside(b, 0, y);
      f.tri(black, tip, p, q, [...uv(tip), ...uv(p), ...uv(q)]);
      if (corner.a.ring || corner.b.ring || !corner.a.id.startsWith("span") || !corner.b.id.startsWith("span")) {
        f.kerb(ink(wide ? CREAM : STONE, M.kerb, wide ? 1 : 0), beside(a, 0, LEVEL.kerb), beside(b, 0, LEVEL.kerb), beside(b, 0.46, LEVEL.kerb), beside(a, 0.46, LEVEL.kerb), run);
        // Paving behind the curve, where neither straight strip reaches.
        f.quad(walk, beside(a, 0.3, LEVEL.walk), beside(b, 0.3, LEVEL.walk), beside(b, 3.2, LEVEL.walk), beside(a, 3.2, LEVEL.walk));
      }
      run += hypot(q[0] - p[0], q[2] - p[2]);
    }
  }
}
/** Pavements run on round the corner, up to the next kerb. */
function reach(r: Street, side: number, spans: Span[]) {
  const list = r.mouths[side as 1 | -1];
  return spans.map(([a, b]): Span => {
    for (const [lo, hi] of list) {
      if (abs(hi - a) < 0.6) a = max(0, a - min(4.5, hi - lo));
      if (abs(lo - b) < 0.6) b = min(r.length, b + min(4.5, hi - lo));
    }
    return [a, b];
  });
}

/** Everything between the streets: brick yards, squares, lawns and the ground under them all. */
export function drawBlocks(f: Floor) {
  shores.forEach(({ x, z, n, m, w, d }, id) => {
    // A bed below everything, so a gap between two pieces never shows the sea.
    const bed = ink("#a98567", M.earth, 0, 1), X = n * w + 20, Z = m * d + 20;
    if (id) f.rect(bed, x - X, x + X, z - Z, z + Z, LEVEL.bed);
    else {
      // The park tank and the stepwell are dug through it.
      const x0 = TANK.x - TANK.w, x1 = TANK.x + TANK.w, z0 = TANK.z - TANK.d, z1 = TANK.z + TANK.d;
      f.rect(bed, -X, X, -Z, z0, LEVEL.bed);
      f.rect(bed, -X, x0, z0, z1, LEVEL.bed);
      f.rect(bed, x1, X, z0, z1, LEVEL.bed);
      f.rect(bed, -X, X, z1, PIT.z0, LEVEL.bed);
      f.rect(bed, -X, PIT.x0, PIT.z0, PIT.z1, LEVEL.bed);
      f.rect(bed, PIT.x1, X, PIT.z0, PIT.z1, LEVEL.bed);
      f.rect(bed, -X, X, PIT.z1, Z, LEVEL.bed);
    }
    const half = (i: number) => (i ? 7.5 : 10);
    for (let a = -n; a < n; a++)
      for (let b = -m; b < m; b++) {
        const u = abs(a + 0.5), v = abs(b + 0.5);
        if (!id && u < 1 && v < 3) continue;
        const x0 = x + a * w + half(a) + WALK - 0.1, x1 = x + (a + 1) * w - half(a + 1) - WALK + 0.1, z0 = z + b * d + half(b) + WALK - 0.1, z1 = z + (b + 1) * d - half(b + 1) - WALK + 0.1;
        const civic = id > 0 && u + v === 1;
        const green = (id === 1 && b === -4 && u > 2) || (id === 4 && b >= 2 && u > 4 - b) || (id === 6 && b === 3 && a >= 1) || (id === 3 && a === -3 && v < 1);
        if (green && !ownsBlock(x0, x1, z0, z1)) {
          // A public garden: four lawns, a cross of brick paths and a round bed in the middle.
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, path = ink(YARDS[id]!, M.yard), lawn = ink(GRASS[id % 3]!, M.lawn), stone = ink(STONE, M.kerb);
          f.rect(path, x0, x1, cz - 2.6, cz + 2.6, 0.02);
          for (const s of [-1, 1]) f.rect(path, cx - 2.6, cx + 2.6, s < 0 ? z0 : cz + 2.6, s < 0 ? cz - 2.6 : z1, 0.02);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            const p0 = sx < 0 ? x0 : cx + 2.6, p1 = sx < 0 ? cx - 2.6 : x1, q0 = sz < 0 ? z0 : cz + 2.6, q1 = sz < 0 ? cz - 2.6 : z1;
            f.rect(lawn, p0, p1, q0, q1, 0.05);
            edge(f, stone, p0, p1, q0, q1);
          }
          continue;
        }
        f.rect(ink(civic ? WALKS[id]! : YARDS[id]!, civic ? M.paving : M.yard, a * 5 + b * 3), x0, x1, z0, z1, LEVEL.yard);
      }
  });
}
/** Low stone edging round a rectangle. */
export function edge(f: Floor, i: Ink, x0: number, x1: number, z0: number, z1: number, h = 0.24, w = 0.34) {
  const run = (a: Spot, b: Spot, c: Spot, d: Spot) => {
    const l = hypot(b[0] - a[0], b[2] - a[2]), n = max(1, ceil(l / PIECE)), mix = (p: Spot, q: Spot, t: number): Spot => [p[0] + (q[0] - p[0]) * t, p[1], p[2] + (q[2] - p[2]) * t];
    for (let k = 0; k < n; k++) f.kerb(i, mix(a, b, k / n), mix(a, b, (k + 1) / n), mix(d, c, (k + 1) / n), mix(d, c, k / n), (l * k) / n);
  };
  run([x0, h, z0], [x1, h, z0], [x1 - w, h, z0 + w], [x0 + w, h, z0 + w]);
  run([x1, h, z0], [x1, h, z1], [x1 - w, h, z1 - w], [x1 - w, h, z0 + w]);
  run([x1, h, z1], [x0, h, z1], [x0 + w, h, z1 - w], [x1 - w, h, z1 - w]);
  run([x0, h, z1], [x0, h, z0], [x0 + w, h, z0 + w], [x0 + w, h, z1 - w]);
}
export { ink as floorInk, curve, beside, WALKS, YARDS, CREAM, AMBER, STONE };
