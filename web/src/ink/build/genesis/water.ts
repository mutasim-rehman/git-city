import { C, M, PI, ball, ceil, cos, follow, hypot, max, round, seen, sin, type Level, type Press, type Pt, type V3 } from "../places/kit";

/** Water for the homes on Genesis Heights, and the stone rails that run along it. */
export const WATER = seen("#2a7078"), SHALLOW = seen("#4f9f98"), FOAM = seen("#e8f1e2"), VEIL = seen("#a8d3c8"), LIT = seen("#93e6d2");

/* ---- pools ---- */
export type PoolLook = {
  /** Paint and width of the stone edge. */ rim?: string; edge?: number;
  /** How high the edge stands above the floor. 0.34 suits a pool on unbroken ground. */ lip?: number;
  /** How far the water lies below the top of the edge. */ drop?: number;
  /** Paint of the band of tile above the water. */ tile?: string;
  /** Sides without an edge, where the water runs over: l r f b (f is towards +z). */ over?: string;
  /** Sides with broad steps down into the water: l r f b. */ steps?: string;
  /** Colour of the light after dark: 3 teal, 1 gold, 5 pale, -1 none. */ hue?: number;
};
/**
 * A still pool. x0 to x1 and z0 to z1 is the water itself and y is the floor round it. The floor may run on
 * underneath: the edge stands up from it and holds the water above it. Returns the height of the water.
 */
export function pool(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, d: Level, o: PoolLook = {}) {
  const { rim = C.white, edge = 0.7, lip = 0.34, drop = 0.14, tile = C.teal, over = "", steps = "", hue = 3 } = o, top = y + lip, level = top - drop, has = (s: string) => !over.includes(s);
  p.ink(WATER, M.water, { line: 1 }).slab(x0, x1, z0, z1, level);
  // Broad steps show through the water as paler bands.
  if (d) for (const s of steps) for (const [w, h, paint] of [[2.2, 0.012, seen("#38857f")], [1.1, 0.024, SHALLOW]] as const)
    p.ink(paint, M.water, { line: 0 }).slab(s === "r" ? x1 - w : x0, s === "l" ? x0 + w : x1, s === "f" ? z1 - w : z0, s === "b" ? z0 + w : z1, level + h);
  const e = edge, sides: [string, Pt, Pt][] = [["f", [x0 - (has("l") ? e : 0), z1], [x1 + (has("r") ? e : 0), z1]], ["r", [x1, z1], [x1, z0]], ["b", [x1 + (has("r") ? e : 0), z0], [x0 - (has("l") ? e : 0), z0]], ["l", [x0, z0], [x0, z1]]];
  for (const [s, a, b] of sides) if (has(s)) follow(p, [a, b], (l) => {
    const L = l / 2;
    if (!d) return void p.ink(rim, M.block).box(-L, L, y, top, 0, e, "bd");
    if (d > 1 && lip > 0.2) { p.ink(rim, M.block).box(-L, L, y, top - 0.1, 0, e, "bdu"); p.box(-L - 0.06, L + 0.06, top - 0.1, top, -0.07, e + 0.09, ""); } else p.ink(rim, M.block).box(-L, L, y, top, 0, e, "bd");
    // Tile above the water line, with a line of light in it.
    p.at(0, 0, 0, PI, () => { p.ink(tile).face(-L, L, level - 0.04, top - 0.02, 0.01); if (hue >= 0) p.ink(hue === 3 ? LIT : C.glow, M.lamp, { phase: 8, line: 0 }).face(-L, L, level + 0.01, level + 0.055, 0.03); });
  });
  if (hue >= 0) { const w = x1 - x0, q = z1 - z0, n = max(1, round(w / 9)), m = max(1, round(q / 9)), r = max(5, Math.min(w, q, 14) * 0.75); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.shine(x0 + ((i + 0.5) * w) / n, y, z0 + ((j + 0.5) * q) / m, r, 0.75, hue); }
  return level;
}

/** A sheet of water that falls from y1 to y0 in front of z. `lit` is how much of it glows after dark. */
export function fall(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, lit = 0.4, veil = VEIL) {
  const w = x1 - x0, h = y1 - y0;
  p.ink(veil, M.cloth, { glow: lit, line: 1 }).quad(x0, y0, z + 0.1, x1, y0, z + 0.1, x1, y1, z, x0, y1, z, [0, 0, w * 3, 0, w * 3, h, 0, h]);
  if (!d) return;
  // White strokes of uneven length, a bright lip and foam at the foot.
  p.ink(FOAM, M.paint, { glow: lit * 1.2, line: 0 });
  const n = max(2, round(w * (d > 1 ? 1.5 : 0.6)));
  for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.3 + 0.4 * sin(i * 5.3)) * w) / n, t = 0.035 + 0.03 * sin(i * 3.1) ** 2, a = y0 + h * 0.36 * (1 + sin(i * 7.7)) * 0.5, b = y1 - h * 0.3 * (1 + sin(i * 4.1)) * 0.5, q = z + 0.13; p.quad(x - t, a, q, x + t, a, q, x + t * 0.5, b, q, x - t * 0.5, b, q); }
  p.box(x0, x1, y1 - 0.05, y1 + 0.04, z - 0.14, z + 0.09, "bd");
  if (d > 1) for (let i = 0, m = max(2, round(w / 1.4)); i < m; i++) { const x = x0 + ((i + 0.5) * w) / m; p.lathe([[0.42, 0], [0.02, 0.22]], x, y0, z + 0.3 + 0.12 * sin(i * 2.3), 5, false); }
}

/* ---- fountains ---- */
export type FountainLook = { stone?: string; tile?: string; /** How many bowls stand above the basin: 0 to 3. */ tiers?: number; /** Thin arcs that spring from the rim. */ jets?: number; hue?: number; /** What stands on top: a lotus bud, or only water. */ bud?: string | null };
/** One stroke of water through several points. Both sides show. */
function stroke(p: Press, at: (t: number) => V3, n: number, r: number) { for (let i = 0; i < n; i++) p.rod(...at(i / n), ...at((i + 1) / n), r); }
/** A round fountain with its basin at y. r is the radius of the basin. Returns its height. */
export function fountain(p: Press, x: number, z: number, y: number, r: number, d: Level, o: FountainLook = {}) {
  const { stone = C.white, tile = C.teal, tiers = 2, jets = 8, hue = 3, bud = C.brass } = o, n = d > 1 ? 16 : d ? 10 : 8, low = 0.62;
  const bowls = Array.from({ length: tiers }, (_, i) => ({ y: low + r * (0.44 + 0.4 * i), r: r * (0.46 - 0.15 * i) })), last = bowls.at(-1), top = last ? last.y + r * 0.12 : low, tall = top + r * 0.5;
  p.at(x, y, z, 0, () => {
    if (!d) {
      p.ink(stone).lathe([[r * 1.05, 0], [r * 1.05, 0.8], [r * 0.9, 0.8]], 0, 0, 0, n, false); p.ink(WATER, M.water, { line: 1 }).lathe([[r * 0.92, low], [0.02, low + 0.01]], 0, 0, 0, n, false);
      p.ink(stone).lathe([[r * 0.12, low], [r * 0.09, top]], 0, 0, 0, 4, false); for (const b of bowls) p.lathe([[r * 0.08, b.y - 0.3], [b.r, b.y], [0.02, b.y + 0.05]], 0, 0, 0, 6, false);
      return void p.ink(FOAM, M.paint, { glow: 0.4 }).lathe([[r * 0.05, top], [0.02, tall]], 0, 0, 0, 4, false);
    }
    // The basin: a foot, a belly and a broad edge to sit on.
    p.ink(stone, M.block).lathe(d > 1 ? [[r * 1.12, 0], [r * 1.12, 0.14], [r * 1.02, 0.2], [r * 1.0, 0.5], [r * 1.09, 0.62], [r * 1.09, 0.8], [r * 0.92, 0.8]] : [[r * 1.1, 0], [r * 1.02, 0.2], [r * 1.09, 0.62], [r * 1.09, 0.8], [r * 0.92, 0.8]], 0, 0, 0, n, false);
    if (d > 1) p.ink(tile).lathe([[r * 1.025, 0.24], [r * 1.01, 0.46]], 0, 0, 0, n, false);
    p.ink(tile).lathe([[r * 0.92, 0.8], [r * 0.92, low - 0.05]], 0, 0, 0, n, false);
    if (hue >= 0) p.ink(hue === 3 ? LIT : C.glow, M.lamp, { phase: 8, line: 0 }).lathe([[r * 0.912, low + 0.07], [r * 0.912, low + 0.02]], 0, 0, 0, n, false);
    p.ink(WATER, M.water, { line: 1 }).lathe([[r * 0.93, low], [0.02, low + 0.004]], 0, 0, 0, n, false);
    // A turned stem with its bowls, each spilling into the one below.
    p.ink(stone); let foot = low;
    bowls.forEach((b, i) => {
      const k = r * (0.13 - i * 0.03), s = b.y - foot;
      p.lathe([[k * 1.5, foot], [k * 1.4, foot + s * 0.12], [k * 0.7, foot + s * 0.3], [k, foot + s * 0.5], [k * 0.6, foot + s * 0.72], [b.r * 0.62, b.y - b.r * 0.2], [b.r * 0.96, b.y - 0.04], [b.r, b.y + 0.08], [b.r * 0.9, b.y + 0.05]], 0, 0, 0, d > 1 ? 10 : 6, true);
      p.ink(WATER, M.water, { line: 1 }).lathe([[b.r * 0.92, b.y + 0.04], [0.02, b.y + 0.045]], 0, 0, 0, d > 1 ? 10 : 6, false);
      p.ink(FOAM, M.paint, { glow: 0.3, line: 0 }); const m = d > 1 ? 8 - i * 2 : 4, drop = b.y - foot;
      for (let j = 0; j < m; j++) { const a = ((j + 0.5 * (i % 2)) / m) * 2 * PI, c = cos(a), q = sin(a); stroke(p, (t) => [q * (b.r + r * 0.09 * t), b.y + 0.06 - drop * t * t, c * (b.r + r * 0.09 * t)], 2, 0.03); }
      p.ink(stone); foot = b.y;
    });
    if (last && bud) { const q = last.r * 0.36; p.ink(bud).lathe([[q * 0.3, last.y], [q * 0.36, last.y + q], [q, last.y + q * 1.9], [q * 0.82, last.y + q * 2.7], [q * 0.2, last.y + q * 3.7], [0.02, last.y + q * 4.2]], 0, 0, 0, d > 1 ? 10 : 6, true); }
    // Jets: one in the middle, and arcs from the edge that meet under the lowest bowl.
    p.ink(FOAM, M.paint, { glow: 0.3, line: 1 }).lathe([[0.05, top], [0.08, top + r * 0.2], [0.16, tall - 0.1], [0.01, tall + 0.12]], 0, 0, 0, 5, true);
    for (let j = 0; j < (d > 1 ? 6 : 0); j++) { const a = (j / 6) * 2 * PI, c = cos(a), q = sin(a), h = tall - top; stroke(p, (t) => [q * r * 0.24 * t, tall - 0.05 + h * 0.3 * t - h * 1.3 * t * t, c * r * 0.24 * t], 2, 0.028); }
    p.ink(FOAM, M.paint, { glow: 0.3, line: 0 });
    if (jets) for (let j = 0; j < (d > 1 ? jets : ceil(jets / 2)); j++) { const a = ((j + 0.5) / (d > 1 ? jets : ceil(jets / 2))) * 2 * PI, c = cos(a), q = sin(a), h = r * 0.5; stroke(p, (t) => { const R = r * (0.86 - 0.44 * t); return [q * R, low + 4 * h * t * (1 - t), c * R]; }, d > 1 ? 4 : 3, 0.034); }
    if (hue >= 0) p.shine(0, 0, 0, r * 2.6, 1.1, hue);
  });
  return tall;
}

/* ---- stone rails ---- */
export type RailLook = {
  paint?: string; h?: number;
  /** Turned balusters, or pierced screens between the piers. Screens cost far less on a long run. */ kind?: "turned" | "screen";
  /** Distance between piers. */ every?: number;
  /** What stands on the piers at the two ends (or on every pier with `all`): a ball, a planted urn, a lamp, or nothing. */ top?: "ball" | "urn" | "lamp" | "flat"; all?: boolean;
  /** Leave out the pier at the start or at the end, where two rails meet. */ open?: "a" | "b" | "ab"; hue?: number;
};
/** A stone rail from a to b, along the foot of it. The ends may stand at different heights, as beside a stair. */
export function balustrade(p: Press, a: V3, b: V3, d: Level, o: RailLook = {}) {
  const { paint = C.white, h = 1.2, kind = "turned", every = 4.4, top = "ball", all = false, open = "", hue = 1 } = o, l = hypot(b[0] - a[0], b[2] - a[2]), k = (b[1] - a[1]) / l;
  p.at(a[0], a[1], a[2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]), () => {
    /** A bar that follows the slope. */
    const bar = (y0: number, y1: number, t: number, under = false) => { const n = max(1, ceil(l / 16)); for (let i = 0; i < n; i++) { const u = (l * i) / n, v = (l * (i + 1)) / n, A = k * u, B = k * v; p.quad(u, A + y0, t, v, B + y0, t, v, B + y1, t, u, A + y1, t).quad(v, B + y0, -t, u, A + y0, -t, u, A + y1, -t, v, B + y1, -t).quad(u, A + y1, t, v, B + y1, t, v, B + y1, -t, u, A + y1, -t); if (under) p.quad(u, A + y0, -t, v, B + y0, -t, v, B + y0, t, u, A + y0, t); } };
    p.ink(paint);
    if (!d) return bar(0, h, 0.12);
    bar(0, 0.2, 0.2); bar(h - 0.16, h, 0.2, d > 1);
    const n = max(1, round(l / every));
    for (let i = 0; i <= n; i++) {
      const end = i === 0 || i === n, x = (l * i) / n, y = k * x;
      if ((i === 0 && open.includes("a")) || (i === n && open.includes("b"))) continue;
      const w = end ? 0.3 : 0.23, H = h + (end ? 0.12 : 0.04);
      p.ink(paint).box(x - w, x + w, y - 0.02, y + H, -w, w, "d"); p.box(x - w - 0.08, x + w + 0.08, y + H, y + H + 0.12, -w - 0.08, w + 0.08, d > 1 ? "" : "d");
      if (!end && !all) continue;
      const Y = y + H + 0.12, m = d > 1 ? 8 : 5;
      if (top === "ball") ball(p, x, Y + 0.28, 0, 0.25, 0.3, m);
      else if (top === "urn") { p.lathe([[0.16, 0], [0.09, 0.14], [0.3, 0.42], [0.36, 0.62], [0.28, 0.6]], x, Y, 0, m, true); p.ink(C.leaf, M.leaf); ball(p, x, Y + 0.94, 0, 0.42, 0.42, m); }
      else if (top === "lamp") { p.ink(C.brass, M.iron).lathe([[0.16, 0], [0.06, 0.12], [0.06, 0.3], [0.2, 0.36]], x, Y, 0, m, true); p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, x, Y + 0.62, 0, 0.27, 0.29, m); p.shine(x, y, 0, 7.5, 0.85, hue); }
    }
    if (kind === "screen" || d < 2) { p.ink(paint, M.jali, { phase: 40, line: 1 }); const m = max(1, ceil(l / 16)); for (let i = 0; i < m; i++) { const u = (l * i) / m, v = (l * (i + 1)) / m, A = k * u, B = k * v; p.quad(u, A + 0.2, 0.05, v, B + 0.2, 0.05, v, B + h - 0.16, 0.05, u, A + h - 0.16, 0.05).quad(v, B + 0.2, -0.05, u, A + 0.2, -0.05, u, A + h - 0.16, -0.05, v, B + h - 0.16, -0.05); } return; }
    p.ink(paint, M.paint, { line: 1 }); const m = max(2, round(l / 0.6)), q = h - 0.36;
    for (let i = 0; i < m; i++) { const x = ((i + 0.5) * l) / m; if (Math.abs(((x / l) * n) % 1 - 0.5) > 0.5 - (0.3 * n) / l) continue; p.lathe([[0.08, 0], [0.16, q * 0.3], [0.06, q * 0.72], [0.1, q]], x, k * x + 0.2, 0, 4, false, PI / 4); }
  });
}
