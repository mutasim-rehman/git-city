import { ridgeSites } from "@/game/airspace";
import { onGaragePlot } from "@/lib/city/garages";
import { harbourEdge } from "@/lib/city/harbour";
import { clearOf, homeNear, openView } from "@/lib/city/genesis/hill";
import { beckAt, grid, gridPoint, hash, land, nearestPass, surface, urban } from "@/lib/city/relief";
import { lineDistance } from "@/lib/city/railway";
import { nearestNetworkRoad, settlementPadAt } from "@/lib/city/roadNetwork";
import { sow, type Garden } from "../nature/garden";
import type { Species } from "../nature/trees";
import { forestFloor } from "./forest";
import { BANK, cedars, estate, farm, FARM, LANE, packRoom, plotAt, room, ROW, wood } from "./zones";

/**
 * The open land, cut into patches. Each patch is a grid of true heights with
 * smooth normals, the water above it, and everything that grows on it.
 */
const { abs, cos, floor, hypot, max, min, round, sin } = Math;
const SIDE = 576;
/** A boulder: x, y, z of its foot, width, height, depth, turn, shape. */
export type Stone = [number, number, number, number, number, number, number, number];
export type Wild = { garden: Garden; stones: Stone[] };

/** One patch of ground. `heights` is the 512 by 512 map of the whole land, 16 units a square. */
export function patch(X: number, Z: number, wild: Wild, heights: Uint8Array) {
  const [dx, dz] = grid(X, Z), W = SIDE / dx + 1, H = SIDE / dz + 1, n = W * H, x0 = X * SIDE, z0 = Z * SIDE;
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), level = new Float32Array(n), depth = new Float32Array(n), city = new Float32Array(n);
  for (let j = 0, k = 0; j < H; j++)
    for (let i = 0; i < W; i++, k++) {
      const x = x0 + i * dx, z = z0 + j * dz, y = !i || !j || i === W - 1 || j === H - 1 ? gridPoint(x, z) : land(x, z);
      position[k * 3] = x; position[k * 3 + 1] = y; position[k * 3 + 2] = z;
      level[k] = surface(x, z);
      depth[k] = level[k]! - y;
      city[k] = urban(x, z);
    }
  const at = (i: number, j: number) => position[(j * W + i) * 3 + 1]!;
  for (let j = 0, k = 0; j < H; j++)
    for (let i = 0; i < W; i++, k++) {
      // On the border both neighbours work out the same slope, so no seam shows.
      const rim = !i || !j || i === W - 1 || j === H - 1, x = x0 + i * dx, z = z0 + j * dz;
      const sx = rim ? (land(x + 12, z) - land(x - 12, z)) / 24 : (at(i + 1, j) - at(i - 1, j)) / (2 * dx), sz = rim ? (land(x, z + 12) - land(x, z - 12)) / 24 : (at(i, j + 1) - at(i, j - 1)) / (2 * dz), l = hypot(sx, 1, sz);
      // The length of the normal tells the painter where there is room for a field. Between points far apart a road could hide.
      const steep = 1 - 1 / l, y = position[k * 3 + 1]!, q = l / packRoom(steep < 0.06 && city[k]! > 4 ? room(x, z, y, steep) - 0.35 * max(0, max(dx, dz) - 12) : -99);
      normal[k * 3] = -sx / q; normal[k * 3 + 1] = 1 / q; normal[k * 3 + 2] = -sz / q;
    }
  const dry: number[] = [], wet: number[] = [];
  const tri = (a: number, b: number, c: number) => {
    // Nothing is seen below the streets.
    if (city[a]! > -14 || city[b]! > -14 || city[c]! > -14) dry.push(a, b, c);
    if (max(depth[a]!, depth[b]!, depth[c]!) > -0.4) wet.push(a, b, c);
  };
  for (let j = 1; j < H; j++) for (let i = 1; i < W; i++) { const k = j * W + i; tri(k - W - 1, k - 1, k); tri(k - W - 1, k, k - W); }

  /** Height of the drawn ground inside this patch. */
  const ground = (x: number, z: number) => {
    const fx = min(W - 1.0001, max(0, (x - x0) / dx)), fz = min(H - 1.0001, max(0, (z - z0) / dz)), i = floor(fx), j = floor(fz), u = fx - i, v = fz - j;
    return at(i, j) * (1 - max(u, v)) + at(i + 1, j + 1) * min(u, v) + (u > v ? at(i + 1, j) : at(i, j + 1)) * abs(u - v);
  };
  for (let j = Math.ceil(z0 / 16); j * 16 < z0 + SIDE; j++)
    for (let i = Math.ceil(x0 / 16); i * 16 < x0 + SIDE; i++)
      if (abs(i + 0.5) < 256 && abs(j + 0.5) < 256) heights[(j + 256) * 512 + i + 256] = max(0, min(255, (128 + ground(i * 16, j * 16)) / 4));

  if (dx <= 36 && dz <= 36) plant(wild, x0, z0, dx, dz, W, H, normal, ground);
  // Water lies level, so it only needs its height, depth and the triangles that are wet.
  const sea = new Float32Array(wet.length ? n * 3 : 0), shore = new Float32Array(wet.length ? n * 2 : 0);
  if (wet.length) for (let k = 0; k < n; k++) { sea[k * 3] = position[k * 3]!; sea[k * 3 + 1] = level[k]!; sea[k * 3 + 2] = position[k * 3 + 2]!; shore[k * 2] = depth[k]!; shore[k * 2 + 1] = min(city[k]!, harbourEdge(position[k * 3]!, position[k * 3 + 2]!)); }
  return { soil: { position, normal, index: Uint32Array.from(dry) }, sea: wet.length ? { position: sea, shore, index: Uint32Array.from(wet) } : null };
}

function plant({ garden, stones }: Wild, x0: number, z0: number, dx: number, dz: number, W: number, H: number, normal: Float32Array, ground: (x: number, z: number) => number) {
  // Finer ground does not carry more plants: four small squares count as one.
  const gx = dx, gz = dz, by = dx < 12 ? 2 : 1;
  dx *= by;
  dz *= by;
  const tries = min(4, round((dx * dz) / 144));
  for (let j = 0; j < (H - 1) / by; j++)
    for (let i = 0; i < (W - 1) / by; i++)
      for (let t = 0; t < tries; t++) {
        const a = x0 + i * dx, b = z0 + j * dz, r = hash(a + t * 7, b), s = hash(b + 41, a + t * 13);
        const x = a + dx * (0.06 + 0.88 * hash(a + 84, b + t * 5)), z = b + dz * (0.06 + 0.88 * hash(a + t * 3, b + 17));
        if (urban(x, z) < 15) continue;
        const y = ground(x, z), over = y - surface(x, z);
        if (over < 0.4 || y > 440 || (abs(x) < 800 && min(abs(z), abs(abs(z) - 840)) < 19)) continue;
        const pass = nearestPass(x, z).distance, net = nearestNetworkRoad(x, z), road = min(pass, net.distance + 10 - net.width / 2);
        if (road < 14.5 || onGaragePlot(x, z, 4.5) || settlementPadAt(x, z).blend > 0.2 || lineDistance(x, z) < 10 || beckAt(x, z).out < 3 || clearOf(x, z) < 9) continue;
        if (abs(x + 898) < 39 && z < -2470 && z > -2720) continue;
        if (ridgeSites.some(([p, q]) => hypot(p! - x, q! - z) < 24)) continue;
        const k = (Math.round((b - z0) / gz) * W + Math.round((a - x0) / gx)) * 3, slope = hypot(normal[k]!, normal[k + 2]!) / normal[k + 1]!, thick = wood(x, z), old = cedars(x, z), near = road < 105, tended = estate(x, z);
        const field = farm(x, z) > FARM - 0.02 && slope > 0.12 && slope < 0.45 && over > 5 && y < 134 && old < 0.2 && tended < 0.1;
        const put = (kind: Species, u: number, v: number, h: number, wide = 1, tint?: number) => {
          const g = ground(u, v);
          if (g < surface(u, v) + 0.1 || (near && nearestPass(u, v).distance < 13)) return;
          sow(garden, kind, u, g - 0.06 * h * min(1, slope) - 0.05, v, h, wide, tint);
        };
        const ring = (n: number, reach: number, make: (u: number, v: number, m: number) => void) => { for (let m = 0; m < n; m++) { const q = m * 2.4 + r * 13, d = reach * Math.sqrt((m + 0.6) / n); make(x + d * cos(q), z + d * sin(q), m); } };

        // The shore: reeds where it is flat, boulders where it is not.
        if (over < 3.8) {
          if (slope < 0.5 && r > 0.55 && (near || s > 0.5)) ring(5, 3.6, (u, v, m) => put("reed", u, v, 2 + 1.5 * hash(m, a)));
          else if (r < 0.10) stones.push([x, y - 0.8, z, 4 + 5 * s, 3 + 3 * s, 4 + 4 * r * 10, r * 50, floor(s * 3)]);
          else if (r < 0.16 && slope < 0.4) put("palm", x, z, 13 + 6 * s);
          continue;
        }
        // Ploughed land: poplars stand in rows along the lanes, a tree here and there on a bank, and tall crops in their plot beside a road.
        const space = slope < 0.3 && old < 0.05 && tended < 0.05 ? room(x, z, y, 1 - 1 / hypot(slope, 1)) : -1, plot = space > 2 ? plotAt(x, z) : null;
        if (plot?.tilled) {
          if (plot.lane < 8 && space > 9) {
            const u = plotAt(x + 1, z).lane - plot.lane, v = plotAt(x, z + 1).lane - plot.lane, l = hypot(u, v) || 1, go = LANE + 1.1 - plot.lane, side = hash(floor(x / 170) + 9, floor(z / 170) + 71);
            if (side < 0.42) put(side < 0.06 ? "cypress" : "poplar", x + (u / l) * go, z + (v / l) * go, 14 + 6 * s);
            else if (r < 0.10) put(s < 0.6 ? "shade" : s < 0.8 ? "gold" : "banyan", x + (u / l) * go, z + (v / l) * go, 11 + 5 * s);
            else if (r < 0.3) put("bush", x + (u / l) * (go + 0.4), z + (v / l) * (go + 0.4), 1.4 + 1.2 * s);
          } else if (plot.bank < BANK + 1 && r < 0.12) put(r < 0.05 ? "shade" : "bush", x, z, r < 0.05 ? 10 + 5 * s : 1.3 + 1.3 * s);
          else if (road < 110 && (plot.crop === 4 || (plot.crop === 1 && r < 0.4))) {
            const cane = plot.crop === 4;
            for (let m = 0; m < (cane ? 11 : 3); m++) {
              let u = x + 12 * (hash(a + m, b + 3) - 0.5), v = z + 12 * (hash(b + m, a + 5) - 0.5);
              const q = plotAt(u, v), step = (floor(q.row) + 0.5 - q.row) * ROW;
              u += q.nx * step; v += q.nz * step;
              if (q.crop === plot.crop && q.bank > BANK + 1.6) put(cane ? "reed" : "crop", u, v, cane ? 2.7 + 0.9 * hash(m, b) : 1.35, cane ? 1.5 : 1, cane ? 0.9 : 0.1);
            }
          }
          continue;
        }
        // Genesis Heights is planted by hand: city trees at its foot, cypress and olive in the middle, pine and cedar on top.
        if (tended > 0.35) {
          // No loose rock lies under the rooms and terraces that reach out over the slope.
          const room = openView(x, z) - y, rocky = homeNear(x, z) > 24, q = hash(a + 9, b + 31 + t), group = thick * 0.09 + (sin(x * 0.043 + z * 0.021) > 0.35 ? 0.13 : 0);
          if (r < 0.13 + group && slope < 1.25) {
            let kind: Species = y < 34 ? (q < 0.3 ? "shade" : q < 0.46 ? "flame" : q < 0.6 ? "gold" : q < 0.7 ? "blossom" : q < 0.84 ? "poplar" : "cypress") : y < 104 ? (q < 0.32 ? "cypress" : q < 0.58 ? "shade" : q < 0.82 ? "chir" : q < 0.9 ? "gold" : q < 0.96 ? "blossom" : "flame") : q < 0.36 ? "chir" : q < 0.7 ? "deodar" : q < 0.86 ? "cypress" : "shade";
            let h = kind === "chir" ? 15 + 8 * s : kind === "deodar" ? 14 + 11 * s : kind === "cypress" ? 11 + 7 * s : kind === "poplar" ? 16 + 6 * s : kind === "blossom" ? 7 + 3 * s : 10 + 6 * s;
            if (h > room) { kind = room > 6 && s > 0.4 ? "blossom" : "bougain"; h = min(room, kind === "blossom" ? 9 : 3 + 2 * s); }
            if (h > 2) { put(kind, x, z, h); if (kind === "cypress" && s > 0.3) for (const e of [-1, 1]) put(kind, x + e * 3.6, z + e * 1.3, h * (0.72 + 0.16 * hash(e + 3, a))); }
            ring(3, 4.2, (u, v, m) => put(m ? "bush" : "fern", u, v, m ? 1.2 + 1.6 * hash(m, b) : 1.4));
          } else if (slope > 0.9) {
            if (s < 0.2 && rocky) stones.push([x, y - 1.6, z, 5 + 9 * hash(a, 7), 4 + 6 * hash(b, 5), 5 + 6 * r, r * 90, floor(r * 9) % 3]);
            else if (r < 0.62) put(q < 0.22 ? "bougain" : "bush", x, z, min(room, 1.8 + 2.4 * s));
          } else if (r < 0.56) {
            const drift = sin(x * 0.061) * cos(z * 0.053) > 0.2;
            ring(4, 5, (u, v, m) => put(drift && m < 2 ? "flower" : m === 3 ? "grass" : "bush", u, v, drift && m < 2 ? 1.1 : m === 3 ? 1.2 : 1 + 1.7 * hash(m, a), 1, drift && m < 2 ? s : undefined));
          } else if (s > 0.93 && rocky) stones.push([x, y - 0.7, z, 3 + 4 * r, 2 + 3 * r, 3 + 3 * r, r * 70, floor(r * 9) % 3]);
          continue;
        }
        // Bare rock: a few cedars that found a crack, and bushes on the ledges.
        if (slope > 0.95) {
          if (r < 0.20) put("bush", x, z, 1.8 + 2.2 * s);
          else if (r > 0.965 && y < 330) put("deodar", x, z, 10 + 9 * s);
          else if (near && r > 0.90 && slope < 1.3) stones.push([x, y - 1.2, z, 4 + 6 * s, 3 + 4 * s, 4 + 5 * s, r * 90, floor(s * 3)]);
          continue;
        }
        if (old > 0.45) {
          forestFloor({ a, b, x, z, r, s, road, slope, stones, ground, put });
          continue;
        }
        if (field) {
          if (r < 0.03) put(s < 0.6 ? "poplar" : "shade", x, z, 15 + 6 * s);
          else if (road < 95 && r < 0.55) ring(3, 5, (u, v, m) => put("crop", u, v, 1.3 + 0.35 * hash(m, b)));
          continue;
        }
        const chance = max(0.015, 0.07 + 0.075 * thick) + 0.62 * old - (road < 26 ? 0.05 : 0) - 0.08 * max(0, slope - 0.55);
        if (r < chance) {
          const q = hash(a + 9, b + 31 + t);
          let kind: Species, h: number;
          // The skirt of the old forest: cedars that kept their lower branches, because light reaches them.
          if (old > 0.05) { kind = q < 0.86 ? "deodar" : "chir"; h = 17 + 15 * s; }
          else if (y > 230) { kind = "deodar"; h = 14 + 13 * s; }
          else if (y > 95) { kind = q < 0.56 ? "chir" : q < 0.90 ? "deodar" : "shade"; h = 16 + 12 * s; }
          else if (y > 34) { kind = q < 0.44 ? "chir" : q < 0.80 ? "shade" : q < 0.89 ? "poplar" : q < 0.95 ? "blossom" : "gold"; h = 13 + 9 * s; }
          else { kind = q < 0.50 ? "shade" : q < 0.62 ? "chir" : q < 0.78 ? "poplar" : q < 0.84 ? "flame" : q < 0.90 ? "gold" : q < 0.94 ? "banyan" : "cypress"; h = 12 + 7 * s; }
          if (kind === "poplar") h += 5; else if (kind === "blossom") h = 7 + 4 * s; else if (kind === "chir") h += 4; else if (kind === "cypress") h -= 2;
          if (kind === "deodar") h = min(h, (road - 5) * 1.7);
          put(kind, x, z, h);
          // Undergrowth gathers at the foot of a tree.
          if (road < 170 || old > 0.3) ring(2, 3.4, (u, v, m) => put(m ? "grass" : "bush", u, v, m ? 1.3 + s : 1.5 + 1.6 * r * 5));
          continue;
        }
        if (r > (road < 130 ? 0.82 : 0.915) - 0.06 * thick - 0.1 * old) { put("bush", x, z, 1.7 + 2 * s); if (near && s > 0.5) put("bush", x + 2.2, z + 1.4, 1.2 + s); continue; }
        if (near && r > 0.42) {
          const drift = sin(x * 0.047) * cos(z * 0.039) > 0.45;
          ring(3, 4, (u, v, m) => put(drift && m === 1 ? "flower" : "grass", u, v, drift && m === 1 ? 0.9 : 1.1 + 0.9 * hash(m, a), 1, drift && m === 1 ? s : undefined));
          if (s > 0.955) stones.push([x + 3, y - 0.5, z, 2 + 3 * r, 1.6 + 2 * r, 2 + 2 * r, r * 70, floor(r * 9) % 3]);
        }
      }
}
