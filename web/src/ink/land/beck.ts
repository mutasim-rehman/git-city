import { beck, beckAt, drawnLand, hash } from "@/lib/city/relief";
import { floorInk, type Floor } from "../build/floor";
import { M, type Press } from "../build/press";
import type { Block } from "../build/rails";
import { sow, type Garden } from "../nature/garden";
import { seen } from "../palette";
import type { Stone } from "./hills";
import { home } from "./village";

/**
 * The beck under the railway at Kohsar: a mill pool that mirrors the arches, the stone
 * weir that holds it, a mill with a wheel, and the run down to the tidal inlet.
 */
const { cos, hypot, max, PI, round, sin } = Math;
const LEVEL = 8.15, WATER = floorInk("#2a7078", M.water, 0, 1), RAPID = floorInk("#5f9ea0", M.water, 0, 1), WHITE = floorInk("#eaf0e2", M.paint, 0, 0), QUICK = seen("#5f9ea0"), FOAM = seen("#eaf0e2"), ROCK = seen("#a98a72"), CAP = seen("#cda682"), OAK = seen("#6b4630");
/** The weir: its middle, and its turn, so that local +z runs downstream. */
const WEIR = { x: 553, z: -1672, yaw: -1.27 };
const at = (u: number, v: number): [number, number] => [WEIR.x + u * cos(WEIR.yaw) + v * sin(WEIR.yaw), WEIR.z - u * sin(WEIR.yaw) + v * cos(WEIR.yaw)];
const [wheelX, wheelZ] = at(8.4, 3.1);
/** Where the wheel turns. Its axle lies along local x. */
export const WHEEL = { x: wheelX, y: LEVEL + 0.35, z: wheelZ, yaw: WEIR.yaw, r: 2.7 };

/** The mill wheel, drawn round its own axle. */
export function millWheel(p: Press) {
  const n = 14, R = WHEEL.r, on = (i: number, r: number) => { const a = (i / n) * 2 * PI; return [cos(a) * r, sin(a) * r] as const; };
  p.ink(OAK, M.plank);
  for (const x of [-0.6, 0.6]) for (let i = 0; i < n; i++) for (const [r, t] of [[R, 0.1], [R * 0.76, 0.07]] as const) { const [a, b] = on(i, r), [c, d] = on(i + 1, r); p.rod(x, a, b, x, c, d, t); }
  for (const x of [-0.6, 0.6]) for (let i = 0; i < n; i += 2) { const [a, b] = on(i, R); p.rod(x, 0, 0, x, a, b, 0.075); }
  for (let i = 0; i < n; i++) { const [a, b] = on(i, R * 0.74), [c, d] = on(i + 0.25, R * 1.06); p.quad(-0.62, a, b, 0.62, a, b, 0.62, c, d, -0.62, c, d).quad(0.62, a, b, -0.62, a, b, -0.62, c, d, 0.62, c, d); }
  p.rod(-0.9, 0, 0, 3, 0, 0, 0.17);
}

/** The bed of the beck below the weir, sampled every few units: middle, direction and the lowest ground. */
function run() {
  const out: { x: number; z: number; nx: number; nz: number; y: number }[] = [];
  for (let i = 4; i < beck.length - 1; i++) {
    const [ax, az] = beck[i]!, [bx, bz] = beck[i + 1]!, l = hypot(bx - ax, bz - az), m = max(1, round(l / 5));
    for (let k = 0; k < m; k++) {
      const t = k / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = -(bz - az) / l, nz = (bx - ax) / l;
      let low = Infinity, off = 0;
      for (let o = -7; o <= 7; o++) { const y = drawnLand(x + nx * o, z + nz * o) + Math.abs(o) * 0.04; if (y < low) { low = y; off = o; } }
      out.push({ x: x + nx * off, z: z + nz * off, nx, nz, y: low + 0.5 });
    }
  }
  // Water never climbs: read back from the sea, each place is at least as high as the next.
  for (let i = out.length - 2; i >= 0; i--) out[i]!.y = max(out[i]!.y, out[i + 1]!.y);
  return out.filter((q) => (q.x - WEIR.x) * sin(WEIR.yaw) + (q.z - WEIR.z) * cos(WEIR.yaw) > 1.5);
}

export function drawBeck(g: Floor, garden: Garden, stones: Stone[], blocks: Block[]) {
  const p = g.at(WEIR.x, WEIR.z);
  // The pool. Its edges run into the banks, which draw the shore.
  const line = [[610, -1720, 7], [597, -1702, 17], [587, -1689, 27], [570, -1679, 23], [WEIR.x + 0.4, WEIR.z, 17]] as const;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az, ar] = line[i]!, [bx, bz, br] = line[i + 1]!, l = hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l, m = 2;
    for (let k = 0; k < m; k++) { const a = k / m, b = (k + 1) / m, P = (t: number, e: number) => [ax + (bx - ax) * t + nx * e * (ar + (br - ar) * t), LEVEL, az + (bz - az) * t + nz * e * (ar + (br - ar) * t)] as [number, number, number]; for (const e of [0, -1]) g.quad(WATER, P(a, e), P(a, e + 1), P(b, e + 1), P(b, e)); }
  }
  // Below the weir it hurries: paler water, and white where it breaks over stones.
  const flow = run();
  for (let i = 0; i < flow.length - 1; i++) {
    const a = flow[i]!, b = flow[i + 1]!, w = 3.3 + i * 0.09, v = 3.3 + (i + 1) * 0.09, steep = a.y - b.y > 0.7;
    g.quad(steep ? RAPID : WATER, [a.x + a.nx * w, a.y, a.z + a.nz * w], [a.x - a.nx * w, a.y, a.z - a.nz * w], [b.x - b.nx * v, b.y, b.z - b.nz * v], [b.x + b.nx * v, b.y, b.z + b.nz * v]);
    if (steep) for (let k = 0; k < 4; k++) { const e = -2.4 + k * 1.5 + hash(i, k), t = 0.1 + 0.5 * hash(k, i), f = t + 0.4, X = (q: number, o: number) => [a.x + (b.x - a.x) * q + a.nx * o, a.y + (b.y - a.y) * q + 0.05, a.z + (b.z - a.z) * q + a.nz * o] as const; g.quad(WHITE, [...X(t, e + 0.34)], [...X(t, e)], [...X(f, e + 0.1)], [...X(f, e + 0.3)]); }
    for (const e of [-1, 1]) if (hash(i * 3 + e, 57) > 0.24) { const s = 1.4 + 2.2 * hash(i, 91 + e), d = w + 0.7 + 1.6 * hash(i, 13 + e), x = a.x + a.nx * d * e, z = a.z + a.nz * d * e; stones.push([x, drawnLand(x, z) - 0.35, z, s * 1.2, s * 0.8, s, i * 2.1 + e, (i + (e > 0 ? 1 : 0)) % 3]); }
  }

  // The weir: rough stone with a worn cap, open in the middle and at the mill race.
  const { x, z, yaw } = WEIR;
  p.at(x, 0, z, yaw, () => {
    for (const [a, b, top] of [[-19, -2.8, 8.9], [-2.8, 2.8, 7.9], [2.8, 7.6, 8.9], [7.6, 9.2, 7.9], [9.2, 19, 8.9]] as const) {
      p.ink(ROCK, M.block).box(a, b, 2, top, -0.9, 1, "d");
      if (top > 8) p.ink(CAP, M.block).box(a, b, top, top + 0.22, -1.08, 1.18, "");
    }
    for (const u of [-2.8, 2.8, 7.4, 9.4]) p.ink(CAP, M.block).box(u - 0.4, u + 0.4, 4, 9.7, -1.2, 1.3, "d");
    // The fall, drawn as one curved sheet with torn white strokes.
    const fall = [[0.7, 8.12], [1.25, 7.9], [1.6, 7.1], [1.85, 5.9]] as const;
    for (const [a, b, r] of [[-2.4, 2.4, 8], [7.8, 9, 3]] as const) {
      for (let i = 0; i < 3; i++) p.ink(QUICK, M.paint, { line: 1 }).quad(a, fall[i + 1]![1], fall[i + 1]![0], b, fall[i + 1]![1], fall[i + 1]![0], b, fall[i]![1], fall[i]![0], a, fall[i]![1], fall[i]![0]);
      p.ink(FOAM, M.paint, { line: 0 });
      for (let i = 0; i < r; i++) { const u = a + ((i + 0.5) * (b - a)) / r, w = 0.1 + 0.08 * (i % 3); p.quad(u - w, 7.1, 1.63, u + w, 7.1, 1.63, u + w, 7.95, 1.28, u - w * 0.5, 8.0, 1.24).quad(u - w * 1.4, 5.9, 1.9, u + w * 1.4, 5.9, 1.9, u + w * 0.8, 6.9 - (i % 2) * 0.4, 1.7, u - w * 0.8, 6.9 - (i % 2) * 0.4, 1.7); }
      if (b < 5) for (let i = 0; i < 7; i++) { const a0 = i * 0.9; p.lathe([[0.02, -0.1], [0.55 - 0.05 * i, 0.12], [0.02, 0.3]], a + 0.4 + ((b - a - 0.8) * i) / 6, 5.95 + 0.1 * sin(a0), 2.3 + 0.3 * cos(a0), 6, true); }
    }
    // The chute that feeds the wheel.
    p.ink(OAK, M.plank).box(7.5, 7.66, 7.9, 8.5, 0.6, 2.4, "").box(9.14, 9.3, 7.9, 8.5, 0.6, 2.4, "");
    p.at(14.8, 9, 3.6, 0, () => { p.ink(ROCK, M.block).box(-3.7, 3.7, -6, 0.05, -3, 3, "d"); home(p, 3.5, 2.8, 1, seen("#ead2a4"), CAP, 13, true, true); });
  });
  const block = (u: number, v: number, hw: number, hd: number, h: number, y: number, kind: Block[5]) => { const [X, Z] = at(u, v); blocks.push([X, Z, hw, hd, h, kind, yaw, y]); };
  block(-10.9, 0, 8.1, 1, 5, 4, "rail"); block(5.2, 0, 2.4, 1, 5, 4, "rail"); block(14.1, 0, 4.9, 1, 5, 4, "rail"); block(14.8, 3.6, 3.5, 2.8, 7, 6, "building"); block(8.4, 3.1, 0.7, 2.6, 5, 5.6, "building");

  // Reeds, ferns and rocks round the shore, and three poplars to stand in the mirror.
  for (let i = 0; i < 170; i++) {
    const X = 540 + 78 * hash(i, 401), Z = -1728 + 76 * hash(i, 977), y = drawnLand(X, Z), over = y - LEVEL, r = hash(i, 55);
    if (beckAt(X, Z).out > 14 || (X - WEIR.x) * sin(yaw) + (Z - WEIR.z) * cos(yaw) > -2.5) continue;
    if (over > -0.7 && over < 0.7 && r < 0.62) for (let k = 0; k < 4; k++) { const a = k * 2.4 + r * 9, u = X + cos(a) * 0.9, v = Z + sin(a) * 0.9; sow(garden, "reed", u, max(drawnLand(u, v), LEVEL - 0.6), v, 1.9 + 1.5 * hash(k, i)); }
    else if (over > -0.9 && over < 1.6 && r < 0.86) { const s = 1.3 + 3.2 * hash(i, 71) ** 2; stones.push([X, y - 0.4, Z, s * 1.3, s * 0.8, s, i * 1.7, i % 3]); }
    else if (over > 0.6 && over < 5) sow(garden, i % 3 ? "grass" : i % 2 ? "fern" : "bush", X, y - 0.05, Z, 1 + 0.9 * r);
  }
  for (const [u, v, h] of [[-15, -8, 15], [-18.5, -11, 18], [-17, -15.5, 13]] as const) { const [X, Z] = at(u, v); sow(garden, "poplar", X, drawnLand(X, Z) - 0.1, Z, h); }
}
