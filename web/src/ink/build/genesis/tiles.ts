import { C, M, PI, box, hypot, max, min, rnd, round, seen, sheet, type Level, type Matter, type Press, type V3 } from "../places/kit";

/** Roofs of barrel tiles and walls of painted tiles, for the houses that look south: Spain, Morocco, Multan. */

/** Clay as it comes from the kiln, no two rows quite alike. */
export const TERRACOTTA = [seen("#c4623f"), seen("#b5533a"), seen("#cf7449"), seen("#a94a35"), seen("#c86a45")];
/** The same tiles under a green glaze. */
export const GREEN_GLAZE = [seen("#2f6f55"), seen("#3a805f"), seen("#265c4b"), seen("#4a9169"), seen("#2b6852")];

/**
 * Rows of barrel tiles on a slope. a-b is the lower edge from left to right, c-e the upper edge from right to left, as in
 * `sheet`. The rows run straight up from the lower edge and are cut where a hip leans in, so it also takes triangles.
 */
export function pantiles(p: Press, a: V3, b: V3, c: V3, e: V3, d: Level, paints: readonly string[] = TERRACOTTA, seed = 1, pitch = 0.76) {
  if (!d) { p.ink(paints[0]!); sheet(p, a, b, c, e); return; }
  const sub = (q: V3, o: V3): V3 => [q[0] - o[0], q[1] - o[1], q[2] - o[2]], dot = (q: V3, o: V3) => q[0] * o[0] + q[1] * o[1] + q[2] * o[2];
  const L = hypot(...sub(b, a)), u = sub(b, a).map((v) => v / L) as V3, w = sub(e, a), left = dot(w, u), g0: V3 = [w[0] - u[0] * left, w[1] - u[1] * left, w[2] - u[2] * left], H = hypot(...g0), g = g0.map((v) => v / H) as V3;
  const N: V3 = [u[1] * g[2] - u[2] * g[1], u[2] * g[0] - u[0] * g[2], u[0] * g[1] - u[1] * g[0]], right = L - dot(sub(c, a), u);
  const n = max(1, round(L / (d > 1 ? pitch : pitch * 2))), k = L / n, bump = k * 0.3, r = rnd(seed * 7 + 1);
  const tall = (x: number) => H * max(0, min(1, left > 0.02 ? x / left : 1, right > 0.02 ? (L - x) / right : 1));
  const at = (x: number, h: number, up: number): V3 => [a[0] + u[0] * x + g[0] * h + N[0] * up, a[1] + u[1] * x + g[1] * h + N[1] * up, a[2] + u[2] * x + g[2] * h + N[2] * up];
  for (let i = 0; i < n; i++) {
    const x = i * k, m = x + k / 2, y = x + k, q = r(), paint = paints[q < 0.46 ? 0 : 1 + ((q * 97) | 0) % (paints.length - 1)]!;
    p.ink(paint, M.paint, { line: 1 }).quad(...at(x, 0, 0), ...at(m, 0, bump), ...at(m, tall(m), bump), ...at(x, tall(x), 0)).quad(...at(m, 0, bump), ...at(y, 0, 0), ...at(y, tall(y), 0), ...at(m, tall(m), bump));
    // The open end of the row, seen from below.
    if (d > 1) p.ink(C.bark, M.paint, { hollow: 0.35, line: 1 }).quad(...at(x, 0.01, -0.03), ...at(y, 0.01, -0.03), ...at(m, 0.01, bump - 0.03), ...at(m, 0.01, bump - 0.03));
  }
}
export type BarrelLook = {
  paints?: readonly string[]; /** How far the two ends lean in. 0 is a plain gable, hd + over gives four equal slopes. */ hip?: number;
  /** Paint and material of the wall under a gable. */ gable?: [string, Matter]; /** Paint of the moulding under the eaves. */ trim?: string; seed?: number; pitch?: number;
};
/** A roof of barrel tiles with its ridge along x, over walls 2hw wide and 2hd deep whose top is at y. Returns the height of the ridge. */
export function barrelRoof(p: Press, hw: number, hd: number, y: number, rise: number, over: number, d: Level, o: BarrelLook = {}) {
  const { paints = TERRACOTTA, hip = 0, gable, trim = C.cream, seed = 1, pitch } = o, k = rise / hd, X = hw + over, Z = hd + over, low = y - over * k, top = y + rise, r = hip ? max(0.02, X - hip) : X;
  for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => pantiles(p, [-X, low, Z], [X, low, Z], [r, top, 0], [-r, top, 0], d, paints, seed + yaw, pitch));
  if (hip) for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => pantiles(p, [-Z, low, X], [Z, low, X], [0.01, top, r], [-0.01, top, r], d, paints, seed + yaw, pitch));
  if (gable && !hip) { p.ink(gable[0], gable[1], { phase: 122 }); for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => p.quad(-hd, y, hw, hd, y, hw, 0, top - 0.02, hw, 0, top - 0.02, hw)); }
  if (!d) return top;
  // Two steps of moulding carry the eaves.
  const e = min(over * 0.5, 0.45);
  p.ink(trim);
  if (hip) p.course(hw, hd, low - 0.42, low - 0.18, e * 0.6).course(hw, hd, low - 0.18, low + 0.04, e * 1.3);
  else for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => p.box(-hw, hw, low - 0.42, low - 0.18, hd, hd + e * 0.6, "b").box(-hw, hw, low - 0.18, low + 0.04, hd, hd + e * 1.3, "b"));
  // The underside of the overhang, and round tiles along ridge and hips.
  p.ink(C.stone); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => sheet(p, [X, low - 0.05, Z], [-X, low - 0.05, Z], [-X, y - 0.05, hd], [X, y - 0.05, hd]));
  p.ink(paints[2] ?? paints[0]!).box(-r, r, top - 0.04, top + 0.2, -0.19, 0.19, "d");
  if (d > 1) for (const f of [-1, 1]) for (const h of [-1, 1]) p.rod(f * X, low + 0.06, h * Z, f * r, top + 0.04, 0, 0.15);
  return top;
}
/** A white chimney under its own small roof of tiles, open on four sides. */
export function hatChimney(p: Press, x: number, z: number, w: number, y0: number, y1: number, d: Level, wallPaint: string = C.white, paints: readonly string[] = TERRACOTTA) {
  p.ink(wallPaint, M.plaster, { phase: 122 }); box(p, x, y0, z, w, y1 - y0, w);
  if (!d) { p.ink(paints[0]!).lathe([[w * 0.95, y1], [0.03, y1 + w * 0.8]], x, 0, z, 4, false, PI / 4); return; }
  p.ink(C.cream); box(p, x, y1 - 0.16, z, w + 0.36, 0.2, w + 0.36, "");
  p.ink(wallPaint); for (const e of [-1, 1]) for (const f of [-1, 1]) box(p, x + e * w * 0.36, y1 + 0.04, z + f * w * 0.36, w * 0.24, 0.56, w * 0.24, "ud");
  p.ink(C.ink, M.paint, { hollow: 0.8 }); box(p, x, y1 + 0.04, z, w * 0.5, 0.56, w * 0.5, "ud");
  const R = (w * 0.5 + 0.34) * Math.SQRT2, y = y1 + 0.6;
  p.ink(paints[1]!).lathe([[R, y], [R, y + 0.12], [0.04, y + w * 0.62]], x, 0, z, 4, false, PI / 4); p.ink(C.stone).lathe([[0.04, y], [R, y]], x, 0, z, 4, false, PI / 4);
}
export type TilePaint = { /** Ground, star and heart of each tile. */ base?: string; star?: string; heart?: string; size?: number; /** Paint of the border. */ edge?: string };
/** Painted tiles on a wall at z: stars in a chequer. About 5 triangles a tile close by, one sheet from further away. */
export function tilework(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, o: TilePaint = {}) {
  const { base = seen("#2f5fa0"), star = C.cream, heart = C.mustard, size = 0.62, edge } = o;
  p.ink(base).face(x0, x1, y0, y1, z);
  if (d < 2) return;
  const n = max(1, round((x1 - x0) / size)), m = max(1, round((y1 - y0) / size)), w = (x1 - x0) / n, h = (y1 - y0) / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w, y = y0 + (j + 0.5) * h, odd = (i + j) % 2 > 0;
    p.ink(odd ? star : heart, M.paint, { line: 0 }).quad(x, y - h * 0.46, z + 0.02, x + w * (odd ? 0.46 : 0.26), y, z + 0.02, x, y + h * 0.46, z + 0.02, x - w * (odd ? 0.46 : 0.26), y, z + 0.02);
    if (odd) p.ink(base, M.paint, { line: 0 }).face(x - w * 0.13, x + w * 0.13, y - h * 0.13, y + h * 0.13, z + 0.04);
  }
  if (edge) p.ink(edge).box(x0 - 0.1, x1 + 0.1, y1, y1 + 0.14, z - 0.02, z + 0.08, "b");

}
