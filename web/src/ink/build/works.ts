import { spot, streets, type Spot, type Street } from "@/lib/city/junctions";
import { BRIDGES, PIER } from "@/lib/city/harbour";
import { harbors, land, sea } from "@/lib/city/relief";
import { ROUNDABOUTS } from "@/lib/city/roadNetwork";
import { shores } from "@/lib/city/sound";
import { seen } from "../palette";
import { CREAM, Floor, LEVEL, STONE, WALKS, YARDS, drawBlocks, drawRoads, edge, floorInk } from "./floor";
import { iron, lime, look, rnd } from "./facade";
import { chhatri, dome } from "./house";
import { drawPark } from "./garden";
import { M, Press, hole, hood, reveal, wall, type Printed, type Pt } from "./press";
import { railing, type Block } from "./rails";

/** Sea walls, bridges, piers and wharves: everything that joins the city to the water. */
const { abs, atan2, ceil, cos, hypot, max, min, PI, sin, sign } = Math;
const s = seen;
const green = s("#2f6b5c"), rock = s("#c7a583"), tide = s("#5d5f3c"), copper = s("#4f9a8a"), ring = s("#e39c78"), wood = s("#a06a42"), glow = s("#ffcf7a"), dark = s("#5a3a2c"), brick = s("#c0664a");
/** Distance from the last street to the water. */
const FAR = 20.5;
/** Bottom of the sea walls, well under the lowest tide. */
const DEEP = -10;

/** Flat ground, things that stand on it and throw a shadow, railings, and everything a car can hit. */
export type Ground = { flat: Printed[]; tall: Printed[]; rails: Printed[]; blocks: Block[] };

/** Stretches of 0 to `length` where `ok` holds, found to within half a metre. */
function runs(length: number, ok: (s: number) => boolean) {
  const out: [number, number][] = [];
  let from = -1;
  for (let v = 0; v <= length + 0.01; v += 0.5) {
    const yes = v <= length && ok(v);
    if (yes && from < 0) from = v;
    if (!yes && from >= 0) { if (v - 0.5 - from > 1.5) out.push([from, v - 0.5]); from = -1; }
  }
  if (from >= 0 && length - from > 1.5) out.push([from, length]);
  return out;
}

/** Wharves that reach out from the quays. Each is flush with the pavement. */
function wharves() {
  const out: { x: number; z: number; side: number; len: number; store: boolean; seed: number; shore: number }[] = [];
  shores.forEach(({ x, z, n, w }, i) => {
    const W = n * w + 20;
    for (const side of [-1, 1]) {
      if (i === 0 || i === 3 || (i === 6 && side === 1) || (i === 5 && side === 1)) continue;
      for (let j = -3; j <= 3; j++) {
        if (!j || (abs(j) === 3 && harbors.some((port) => port.sign === side && port.z === z && abs(x + side * W - port.x) < 35))) continue;
        out.push({ x: x + side * (W + 0.5), z: z + j * 101, side, len: 34 + abs(31 * sin(j * 13 + i)), store: (i + j) % 2 === 0, seed: i * 31 + j * 7 + side, shore: i });
      }
    }
  });
  return out;
}
/** A brick warehouse with a row of arched doors and a ridged tin roof. */
function godown(p: Press, W: number, D: number, H: number, seed: number) {
  const k = look("brick", seed), doors = [s("#2e7a78"), s("#7b4a30"), s("#3b5488"), s("#8c3b30")][seed & 3]!;
  for (const [w, d, yaw] of [[W, D, 0], [D, W, PI / 2], [W, D, PI], [D, W, -PI / 2]] as const)
    p.at(0, 0, 0, yaw, () => {
      const n = max(2, Math.round((2 * w) / 6.4)), b = (2 * w) / n, holes = Array.from({ length: n }, (_, i) => hole("round", -w + (i + 0.5) * b, b * 0.56, 0, 3.4, b * 0.28, 4));
      p.ink(k.wall, M.brick);
      wall(p, -w, w, 0, H, holes, d);
      for (const h of holes) {
        p.ink(k.wall, M.brick, { hollow: 0.2 });
        reveal(p, h, d - 0.6, d);
        p.ink(doors, M.plank).quad(h.x - b * 0.3, 0, d - 0.6, h.x + b * 0.3, 0, d - 0.6, h.x + b * 0.3, 5.6, d - 0.6, h.x - b * 0.3, 5.6, d - 0.6);
        hood(p.ink(ring, M.ring), h, 0.5, d, d + 0.16, 0.4);
      }
      p.ink(k.band, M.jali, { phase: 60 }).box(-w, w, H - 2.1, H - 1.2, d, d + 0.12, "bud");
      p.ink(lime).box(-w - 0.3, w + 0.3, H - 0.35, H + 0.1, d - 0.2, d + 0.6, "b");
      if (d === W) p.ink(k.wall, M.brick).plate([[-w, H], [w, H], [0, H + D * 0.55]], d - 0.5, d);
    });
  const top = H + D * 0.55, tin = [s("#8a9b8c"), s("#a4563f"), s("#6f8a92")][seed % 3]!;
  p.ink(tin, M.tin).quad(-W - 0.4, H - 0.1, D + 0.7, W + 0.4, H - 0.1, D + 0.7, W + 0.4, top + 0.25, 0, -W - 0.4, top + 0.25, 0);
  p.quad(W + 0.4, H - 0.1, -D - 0.7, -W - 0.4, H - 0.1, -D - 0.7, -W - 0.4, top + 0.25, 0, W + 0.4, top + 0.25, 0);
  p.ink(dark).box(-W - 0.4, W + 0.4, top + 0.1, top + 0.55, -0.3, 0.3, "d");
}
const BOLT = [[0.4, 0], [0.3, 0.2], [0.24, 0.7], [0.42, 0.86], [0.36, 1.06], [0.02, 1.14]] as Pt[];

/** Quays: the wall down to the water, its coping, the railing and the wharves. */
function drawQuays(f: Floor, g: Floor, rails: Floor, blocks: Block[]) {
  const net = streets(), piers = wharves();
  const other = (x: number, z: number, self: number) => shores.some((o, i) => i !== self && abs(x - o.x) < o.n * o.w + FAR - 0.1 && abs(z - o.z) < o.m * o.d + FAR - 0.1);
  shores.forEach(({ x, z, n, m, w, d }, id) => {
    const W = n * w + FAR, D = m * d + FAR, stone = floorInk(WALKS[id]!, M.paving);
    // Outer corners of the pavement, where two edge roads turn.
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const cx = x + a * (W - 10), cz = z + b * (D - 10);
      if (!other(cx, cz, id)) f.rect(stone, min(x + a * (W - FAR), x + a * W), max(x + a * (W - FAR), x + a * W), min(z + b * (D - FAR), z + b * D), max(z + b * (D - FAR), z + b * D), LEVEL.yard);
    }
    // Each side as a line with the city on its left hand, so walls face the water.
    const sides: [number, number, number, number, number, number][] = [
      [x + W, z + D, x + W, z - D, 1, 0], [x - W, z - D, x - W, z + D, -1, 0], [x + W, z - D, x - W, z - D, 0, -1], [x - W, z + D, x + W, z + D, 0, 1],
    ];
    for (const [ax, az, bx, bz, nx, nz] of sides) {
      const l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, yaw = atan2(-uz, ux);
      const at = (v: number, out = 0) => [ax + ux * v + nx * out, az + uz * v + nz * out] as const;
      const wet = (v: number) => { const [px, pz] = at(v, 26); return land(px, pz) < sea + 2.5; };
      const known = Array.from({ length: ceil(l / 8) + 1 }, (_, i) => wet(min(l, i * 8)));
      const water = (v: number) => known[Math.round(v / 8)] ?? false;
      const shore = runs(l, (v) => { const [px, pz] = at(v, 0.4); return water(v) && !other(px, pz, id); });
      for (const [from, to] of shore) {
        const pieces = max(1, ceil((to - from) / 16));
        for (let i = 0; i < pieces; i++) {
          const a = from + ((to - from) * i) / pieces, b = from + ((to - from) * (i + 1)) / pieces, [px, pz] = at(a), len = b - a, p = f.at(...at((a + b) / 2, -1));
          // The local z axis points at the water.
          p.at(px, 0, pz, yaw, () => {
            p.ink(rock, M.block).face(0, len, sea + 0.7, -0.55, 0.12);
            p.ink(tide, M.block).face(0, len, DEEP, sea + 0.7, 0.16);
            p.ink(s(STONE), M.block).box(0, len, -0.55, 0.12, -0.7, 0.5, "lrb");
            p.ink(rock, M.block).box(-0.9, 0.9, DEEP, -0.55, 0.1, 1.1, "bd");
            p.ink(dark, M.paint, { hollow: 0.5 }).box(len / 2 - 0.35, len / 2 + 0.35, -3.6, -2.7, 0.1, 0.2, "bud");
          });
        }
      }
      const gate = (px: number, pz: number) => piers.some((q) => abs(q.z - pz) < 14.8 && sign(q.side) === nx && abs(q.x - px) < 6);
      for (const [from, to] of runs(l, (v) => { const [px, pz] = at(v, -0.9), [qx, qz] = at(v, 1); return water(v) && !other(...at(v, 0.4), id) && !net.under(null, px, pz, 1) && !net.under(null, qx, qz, 1) && !gate(px, pz); })) {
        const [px, pz] = at(from + 0.5, -0.9), [qx, qz] = at(to - 0.5, -0.9);
        railing(g, rails, px, pz, qx, qz);
        blocks.push([(px + qx) / 2, (pz + qz) / 2, abs(qx - px) / 2 + 0.25, abs(qz - pz) / 2 + 0.25, 1.9, "rail"]);
      }
    }
  });
  for (const { x, z, side, len, store, seed, shore } of piers) {
    const p = f.at(x + side * len * 0.5, z), x0 = min(x - side * 0.4, x + side * len), x1 = max(x - side * 0.4, x + side * len);
    f.rect(floorInk(YARDS[shore]!, M.yard), x0, x1, z - 14.5, z + 14.5, 0.06);
    edge(f, floorInk(STONE, M.kerb), x0, x1, z - 14.5, z + 14.5, 0.3, 0.8);
    p.at((x0 + x1) / 2, 0, z, 0, () => {
      const hw = (x1 - x0) / 2, n = max(3, Math.round((hw * 2) / 9));
      for (const [w, d, yaw] of [[hw, 14.5, 0], [14.5, hw, PI / 2], [hw, 14.5, PI], [14.5, hw, -PI / 2]] as const)
        p.at(0, 0, 0, yaw, () => {
          const k = w === hw ? n : 3, b = (2 * w) / k, holes = Array.from({ length: k }, (_, i) => hole("segment", -w + (i + 0.5) * b, b * 0.66, DEEP, -4.4, 2, 4));
          p.ink(rock, M.block);
          wall(p, -w, w, DEEP, 0.06, holes, d);
          p.ink(dark, M.paint, { hollow: 0.75 });
          for (const h of holes) { reveal(p, h, d - 2, d, false); p.quad(h.x - b * 0.34, DEEP, d - 2, h.x + b * 0.34, DEEP, d - 2, h.x + b * 0.34, -2.2, d - 2, h.x - b * 0.34, -2.2, d - 2); }
          p.ink(s(STONE), M.block).box(-w, w, -1, -0.4, d, d + 0.3, "b");
        });
      p.ink(iron, M.iron);
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) p.lathe(BOLT, -hw + (i + 0.5) * ((hw * 2) / n), 0.3, e * 13.6, 7, true);
    });
    const q = g.at(x + side * len * 0.5, z);
    if (!store) continue;
    q.at((x0 + x1) / 2 + side * 1.5, 0.06, z, 0, () => godown(q, (x1 - x0) / 2 - 5, 9.4, 8.2, abs(seed)));
    blocks.push([(x0 + x1) / 2 + side * 1.5, z, (x1 - x0) / 2 - 5, 9.4, 13, "building"]);
  }
}

const spans = () => streets().streets.filter((r) => r.id.startsWith("span"));
/** Arched bridges with two gates and a pair of cables, carrying the avenue from island to island. */
function drawBridges(f: Floor, g: Floor, rails: Floor, blocks: Block[]) {
  for (const r of spans()) {
    const [ax, , z] = r.pts[0]!, bx = r.pts[1]![0], cx = (ax + bx) / 2, L = r.length, clear = L - 15, k = look("brick", r.index + 3);
    for (const e of [-1, 1]) {
      railing(g, rails, cx - clear / 2, z + e * 13, cx + clear / 2, z + e * 13, 0.07);
      blocks.push([cx, z + e * 13, clear / 2, 0.375, 2, "rail"], [cx - L * 0.23, z + e * 17, 2.9, 2.9, 36, "building"], [cx + L * 0.23, z + e * 17, 2.9, 2.9, 36, "building"]);
    }
    for (const e of [-1, 1]) {
      const inner = z + e * 9.6, outer = z + e * 13.4;
      f.rect(floorInk(WALKS[0]!, M.paving), cx - clear / 2, cx + clear / 2, min(inner, outer), max(inner, outer), 0.16);
      const n = ceil(clear / 16);
      for (let i = 0; i < n; i++) {
        const a = cx - clear / 2 + (clear * i) / n, b = cx - clear / 2 + (clear * (i + 1)) / n;
        f.kerb(floorInk(CREAM, M.kerb, 1), [a, 0.28, inner], [b, 0.28, inner], [b, 0.28, inner + e * 0.46], [a, 0.28, inner + e * 0.46], i * 16);
      }
    }
    // Stone arches under the road.
    const n = Math.round(clear / 23), step = clear / n;
    for (let i = 0; i < n; i++) {
      const x = cx - clear / 2 + (i + 0.5) * step, p = f.at(x, z);
      p.at(x, 0, z, 0, () => {
        const h = hole("segment", 0, step * 0.76, DEEP - 2, -6.6, 5, 8);
        for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
          p.ink(rock, M.block);
          wall(p, -step / 2, step / 2, DEEP - 2, 0.05, [h], 13.6);
          hood(p.ink(ring, M.ring), h, 0.8, 13.6, 13.85, 0);
          p.ink(s(STONE), M.block).box(-step / 2, step / 2, -0.7, 0.2, 13.4, 14.3, "lrb");
          p.ink(rock, M.block).lathe([[2.5, DEEP - 2], [2.5, -4.4], [1.9, -3.6], [0.1, -2.2]], -step / 2, 0, 13.6, 8, true, -PI / 2, PI);
        });
        p.ink(rock, M.block, { hollow: 0.35 });
        reveal(p, h, -13.6, 13.6, false);
      });
    }
    const top = 30.5;
    for (const e of [-1, 1]) {
      const x = cx + e * L * 0.23, p = g.at(x, z);
      p.at(x, 0, z, PI / 2, () => {
        // The gate stands across the road. Its local x axis runs from one parapet to the other.
        for (const q of [-1, 1]) p.at(q * 17, 0, 0, 0, () => {
          for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => {
            const holes = [2, 12, 21.5].map((y) => hole("ogee", 0, 3, y, y + 4.6, 2.6, 5));
            p.ink(rock, M.block).face(-2.9, 2.9, DEEP - 2, 0.2, 2.9);
            p.ink(k.wall, M.brick);
            wall(p, -2.9, 2.9, 0.2, top, holes, 2.9);
            holes.forEach((h, j) => {
              p.ink(k.wall, M.brick, { hollow: 0.24 });
              reveal(p, h, 2.1, 2.9);
              const y = [2, 12, 21.5][j]!;
              p.ink(j ? k.wall : dark, j ? M.jali : M.plank, { phase: 85 }).quad(-1.5, y, 2.1, 1.5, y, 2.1, 1.5, y + 7.2, 2.1, -1.5, y + 7.2, 2.1);
              hood(p.ink(ring, M.ring), h, 0.42, 2.9, 3.05, 0.5);
            });
            for (const y of [10.6, 20.2, top - 0.4]) p.ink(lime).box(-3.2, 3.2, y, y + 0.5, 2.7, 3.45, "b");
          });
          p.ink(s("#c79a80"), M.roof).slab(-2.9, 2.9, -2.9, 2.9, top);
          chhatri(p, 0, top + 0.1, 0, 2.4, k, copper, 2, 8);
        });
        // Only the part above the road is built, so the parapets stay clear.
        const arch = hole("ogee", 0, 25, 14.4, 14.5, 9.5, 11);
        for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
          p.ink(k.wall, M.brick);
          wall(p, -14.2, 14.2, 14.4, 28, [arch], 1.5);
          hood(p.ink(ring, M.ring), arch, 0.8, 1.5, 1.8, 0);
          p.ink(k.band, M.jali, { phase: 60 }).box(-14.2, 14.2, 25.4, 26.6, 1.5, 1.7, "bud");
          p.ink(lime).box(-14.2, 14.2, 27.7, 28.3, 1.2, 2.2, "b");
          p.ink(k.wall, M.brick);
          for (let i = 0; i < 15; i++) { const u = -13.2 + (i * 26.4) / 14; p.plate([[u - 0.55, 28.3], [u + 0.55, 28.3], [u + 0.55, 29.2], [u, 30.1], [u - 0.55, 29.2]], 0.9, 1.4, false); }
        });
        p.ink(k.wall, M.brick, { hollow: 0.24 });
        reveal(p, arch, -1.5, 1.5, false);
        p.ink(s("#c79a80"), M.roof).slab(-14.2, 14.2, -1.5, 1.5, 28);
        p.ink(k.wall, M.brick).lathe([[2.2, 28], [2.2, 30.2]], 0, 0, 0, 8, false, PI / 8);
        dome(p, 0, 30.2, 0, 2.2, copper, lime, 2);
      });
    }
    // Cables sag from gate to gate and drop a rod to the deck every eight metres.
    const sag = (x: number) => {
      const t = L * 0.23, u = abs(x - cx);
      return u < t ? 7 + (top - 9) * (u / t) ** 2 : 4 + (top - 6) * max(0, 1 - (u - t) / (clear / 2 - t)) ** 1.7;
    };
    for (const e of [-1, 1]) {
      const m = ceil(clear / 8);
      for (let i = 0; i < m; i++) {
        const a = cx - clear / 2 + (clear * i) / m, b = cx - clear / 2 + (clear * (i + 1)) / m, p = g.at(a, z);
        p.ink(iron, M.iron).rod(a, sag(a), z + e * 14.6, b, sag(b), z + e * 14.6, 0.24);
        if (i) p.rod(a, 0.2, z + e * 14.6, a, sag(a), z + e * 14.6, 0.07);
      }
    }
  }
}

/** The two harbour piers: a road on stone columns with a boardwalk on each side. */
function drawPiers(f: Floor, g: Floor, rails: Floor, blocks: Block[]) {
  const net = streets();
  for (const port of harbors) {
    const r = net.streets.find((v) => v.id === "pier " + port.name)!, home = shores.find((o) => o.z === port.z && sign(o.x) === port.sign)!, all: [number, number][] = [[0, r.length]];
    f.lane(floorInk("#84797e", M.road, 56), r, all, -7, 0, 0.055, 10);
    f.lane(floorInk("#84797e", M.road, 56), r, all, 0, 7, 0.055, 10);
    for (let v = 14; v < r.length - 14; v += 12) f.lane(floorInk(CREAM, M.mark, 0, 1), r, [[v, v + 4.6]], -0.14, 0.14, LEVEL.paint);
    /** Where a bridge to the fishing village leaves the pier. */
    const gate = (v: number, o: number) => { const [x, , z] = spot(r, v, o); return x > PIER - 8 && BRIDGES.some((b) => abs(b - z) < 5.2); };
    const inside = (v: number, o: number) => { const [x, , z] = spot(r, v, o); return abs(x - home.x) < home.n * home.w + FAR + 0.4 && abs(z - home.z) < home.m * home.d + FAR; };
    for (const e of [-1, 1]) {
      const out = runs(r.length, (v) => !inside(v, e * 10));
      f.lane(floorInk("#b98457", M.kerb), r, out, e * 7.3, e * 10.4, 0.18, 9);
      for (const [from, to] of out) {
        const n = ceil((to - from) / 9);
        for (let i = 0; i < n; i++) {
          const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, P = (v: number, o: number, y: number): Spot => spot(r, v, e * o, y);
          // The outer face of the deck.
          const p = f.at(P(a, 10.4, 0)[0], P(a, 10.4, 0)[2]).ink(rock, M.block), q = [P(a, 10.4, -2.6), P(b, 10.4, -2.6), P(b, 10.4, 0.18), P(a, 10.4, 0.18)];
          const side = (q[1]![2] - q[0]![2]) * (P(a, 11, 0)[0] - q[0]![0]) - (q[1]![0] - q[0]![0]) * (P(a, 11, 0)[2] - q[0]![2]);
          if (side < 0) p.quad(...q[0]!, ...q[1]!, ...q[2]!, ...q[3]!);
          else p.quad(...q[1]!, ...q[0]!, ...q[3]!, ...q[2]!);
        }
      }
      for (const [from, to] of runs(r.length, (v) => !inside(v, e * 10) && !gate(v, e * 10))) {
        const n = ceil((to - from) / 9);
        for (let i = 0; i < n; i++) {
          const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n, P = (v: number, o: number, y: number): Spot => spot(r, v, e * o, y);
          f.kerb(floorInk(CREAM, M.kerb, 1), P(a, 7, 0.26), P(b, 7, 0.26), P(b, 7.4, 0.26), P(a, 7.4, 0.26), a);
          if (i % 2 === 0) {
            const c = min(to, b + (b - a)), A = P(a, 10.05, 0), C = P(c, 10.05, 0);
            const l = hypot(C[0] - A[0], C[2] - A[2]);
            if (l > 3) {
              railing(g, rails, A[0], A[2], C[0], C[2], 0.18, i % 4 === 0);
              blocks.push([(A[0] + C[0]) / 2, (A[2] + C[2]) / 2, 0.25, l / 2, 2, "rail", atan2(C[0] - A[0], C[2] - A[2])]);
            }
          }
        }
      }
    }
    for (let v = 24; v < r.length - 20; v += 30) for (const o of [-7.6, 0, 7.6]) {
      const [x, , z] = spot(r, v, o);
      f.at(x, z).ink(rock, M.block).lathe([[2, DEEP - 6], [1.5, -6.4], [1.35, -3.6], [2.1, -2.5]], x, 0, z, 9, true);
    }
    for (let i = 0; i * 9 < r.length; i++) {
      // The underside, so boats never look up into nothing.
      const a = i * 9, b = min(r.length, a + 9), P = (v: number, o: number): Spot => spot(r, v, o, -2.6), A = P(a, -10.4), B = P(b, -10.4), C = P(b, 10.4), D = P(a, 10.4);
      const p = f.at(A[0], A[2]).ink(dark, M.paint, { hollow: 0.4 }), y = (C[2] - A[2]) * (D[0] - B[0]) - (C[0] - A[0]) * (D[2] - B[2]);
      if (y < 0) p.quad(...A, ...B, ...C, ...D);
      else p.quad(...A, ...D, ...C, ...B);
    }
    if (port.sign < 0) freight(f, g, port.x - 89, port.z, blocks);
  }
}
const BOX = ["#a8402f", "#2c6a78", "#c98330", "#3f7a62", "#7a3a4c", "#d2b27a"];
/** Container stacks and gantry cranes on the freight side. */
function freight(f: Floor, g: Floor, X: number, z0: number, blocks: Block[]) {
  for (let i = -2; i <= 2; i++) {
    const Z = z0 + i * 76, r = rnd(700 + i);
    f.rect(floorInk("#94806f", M.earth), X - 67.5, X + 67.5, Z - 34, Z + 34, 0.04);
    edge(f, floorInk(STONE, M.kerb, 2), X - 67.5, X + 67.5, Z - 34, Z + 34, 0.36, 0.9);
    const p = f.at(X, Z);
    p.at(X, 0, Z, 0, () => {
      for (const [w, d, yaw] of [[67.5, 34, 0], [34, 67.5, PI / 2], [67.5, 34, PI], [34, 67.5, -PI / 2]] as const) p.at(0, 0, 0, yaw, () => { p.ink(rock, M.block).face(-w, w, sea + 0.7, 0.04, d); p.ink(tide, M.block).face(-w, w, DEEP, sea + 0.7, d + 0.1); });
    });
    for (let row = -1; row <= 1; row++)
      for (let j = -3; j <= 3; j++) {
        blocks.push([X + 15 * j, Z + row * 17, 7.1, 3.1, 5 * (1 + abs((row + j + i) % 3)), "building"]);
        for (let k = 0; k < 1 + abs((row + j + i) % 3); k++) {
          const u = X + 15 * j + (r() - 0.5) * (k ? 0.7 : 0.2), v = Z + row * 17 + (r() - 0.5) * 0.4, q = g.at(u, v), paint = s(BOX[(i + j + k * 2 + row + 12) % 6]!), y = 0.1 + 5 * k;
          q.at(u, y, v, 0, () => {
            q.ink(paint, M.tin).box(-6.9, 6.9, 0.25, 4.7, -2.9, 2.9, "ud");
            q.ink(paint, M.roof).slab(-7, 7, -3, 3, 4.86);
            q.ink(dark, M.paint);
            for (const y of [0, 4.6]) for (const e of [-1, 1]) { q.box(-7, 7, y, y + 0.26, e * 2.96 - 0.1, e * 2.96 + 0.1, "lrud"); q.box(e * 6.96 - 0.1, e * 6.96 + 0.1, y, y + 0.26, -3, 3, "fbud"); }
            for (const a of [-1, 1]) for (const b of [-1, 1]) q.box(a * 6.9 - 0.16, a * 6.9 + 0.16, 0, 4.86, b * 2.9 - 0.16, b * 2.9 + 0.16, "ud");
            // Door bars on one end.
            for (const e of [-1.9, -0.7, 0.7, 1.9]) q.ink(s("#d9c7a4"), M.iron).box(6.92, 7.06, 0.5, 4.5, e - 0.06, e + 0.06, "lud");
          });
        }
      }
    if (i % 2 === 0) {
      crane(g.at(X - 46, Z), X - 46, Z);
      for (const a of [-1, 1]) for (const b of [-1, 1]) blocks.push([X - 46 + a * 6, Z + b * 9, 0.6, 0.6, 44, "rail"]);
    }
  }
}
/** A lattice crane. Straight pen lines, so it reads as a drawing against the sky. */
function crane(p: Press, x: number, z: number) {
  const paint = s("#d68a2c"), H = 44;
  p.at(x, 0, z, 0, () => {
    p.ink(paint, M.iron);
    for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * 6, 0, b * 9, a * 2.6, H, b * 2.6, 0.42);
    for (let k = 0; k < 5; k++) {
      const y0 = (H * k) / 5, y1 = (H * (k + 1)) / 5, at = (y: number) => [6 - (3.4 * y) / H, 9 - (6.4 * y) / H] as const, [a0, b0] = at(y0), [a1, b1] = at(y1);
      for (const e of [-1, 1]) { p.rod(-a0, y0, e * b0, a1, y1, e * b1, 0.16); p.rod(e * a0, y0, -b0, e * a1, y1, b1, 0.16); p.rod(-a1, y1, e * b1, a1, y1, e * b1, 0.2); p.rod(e * a1, y1, -b1, e * a1, y1, b1, 0.2); }
    }
    // The jib and its counterweight.
    p.ink(paint, M.iron);
    for (const e of [-1, 1]) { p.rod(e * 2, H, -26, e * 2, H, 52, 0.3); p.rod(0, H + 4.4, -18, 0, H + 1.4, 50, 0.24); }
    for (let k = 0; k < 12; k++) { const v = -26 + k * 6.5; p.rod(-2, H, v, 0, H + 4.2 - max(0, k - 3) * 0.32, v + 3.2, 0.12); p.rod(2, H, v + 6.4, 0, H + 4.2 - max(0, k - 3) * 0.32, v + 3.2, 0.12); }
    p.rod(0, H, 0, 0, H + 13, 0, 0.36);
    p.rod(0, H + 13, 0, 0, H + 1.6, 46, 0.12);
    p.rod(0, H + 13, 0, 0, H, -24, 0.12);
    p.ink(s("#b8342f"), M.tin).box(-3, 3, H - 2.6, H + 2, -28, -21, "");
    p.ink(s("#2e7a78"), M.paint).box(-2, 2, H - 4.6, H - 0.4, 2.2, 6.4, "");
    p.ink(s("#f0dcb4"), M.glass, { phase: 77 }).face(-1.6, 1.6, H - 3.6, H - 1.4, 6.45);
    p.ink(iron, M.iron).rod(0, 14, 34, 0, H, 34, 0.09);
    p.ink(paint, M.paint).box(-2.6, 2.6, 13, 14, 32.6, 35.4, "");
  });
}

/** The pavilion on the great roundabout: steps, eight columns and a dome among cypresses. */
function drawRoundabouts(g: Floor, blocks: Block[]) {
  for (const { x, z, islandRadius: R } of ROUNDABOUTS) {
    const p = g.at(x, z), k = look("saddar", 7), foot = R * 0.78;
    blocks.push([x, z, foot * 0.92, foot * 0.92, 2.4, "rail"], [x, z, foot * 0.4, foot * 0.4, foot, "building"]);
    p.at(x, 0.3, z, 0, () => {
      p.ink(rock, M.block).lathe([[foot, 0], [foot, 0.6]], 0, 0, 0, 8, false, PI / 8);
      p.ink(s(STONE), M.block).lathe([[foot, 0.6], [foot * 0.86, 0.62], [foot * 0.86, 1.2]], 0, 0, 0, 8, false, PI / 8);
      p.lathe([[foot * 0.86, 1.2], [foot * 0.5, 1.22], [foot * 0.5, 1.8], [0.01, 1.82]], 0, 0, 0, 8, false, PI / 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI, r = foot * 0.93;
        p.ink([s("#4c6e35"), s("#5f7a35")][i & 1]!, M.leaf, { hollow: 0.1 }).lathe([[0.02, 0], [0.75, 0.5], [0.9, 1.8], [0.62, 4], [0.3, 5.6], [0.02, 6.6]], sin(a) * r * 0.98, 0.62, cos(a) * r * 0.98, 7, true, i);
      }
      chhatri(p, 0, 1.8, 0, foot * 0.36, k, copper, 2, 8);
    });
  }
}

export function drawGround(): Ground {
  const f = new Floor(), g = new Floor(), rails = new Floor(), blocks: Block[] = [];
  drawBlocks(f);
  drawRoads(f);
  drawQuays(f, g, rails, blocks);
  drawBridges(f, g, rails, blocks);
  drawPiers(f, g, rails, blocks);
  drawRoundabouts(g, blocks);
  drawPark(f, g, rails, blocks);
  return { flat: f.done(), tall: g.done(), rails: rails.done(), blocks };
}
export type { Street };
