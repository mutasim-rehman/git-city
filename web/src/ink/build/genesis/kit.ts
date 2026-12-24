/**
 * Parts shared by the homes on Genesis Heights: pools, retaining walls, gateways, garages, terraces.
 * Look here before you draw one yourself, and add what others can use. Everything works at the
 * three levels of detail of ../places/kit, which holds the roofs, windows, railings and lamps.
 */
import { abs, bed, board, type BoardName, box, C, ceil, cos, type Extras, floor, hole, hood, hypot, lantern, type Level, M, type Matter, max, min, PI, type Pt, reveal, rnd, round, seen, sheet, sin, swan, type V3, wall } from "../places/kit";
import type { Press } from "../press";

export type { Level, Press };
export { C };
/* ---- climbing plants and pergolas ---- */
/** What a climbing plant flowers in. */
export type Vine = "crimson" | "magenta" | "orange" | "white" | "wisteria" | "rose" | "green";
/** In the shade of the plant, in open light, in full sun. */
const VINES: Record<Vine, [string, string, string]> = {
  crimson: [seen("#93222f"), seen("#bb2f38"), seen("#dc5146")], magenta: [seen("#8e2153"), seen("#b92c69"), seen("#d95a88")], orange: [seen("#a94f24"), seen("#d4732e"), seen("#efa04a")],
  white: [seen("#b3ab86"), seen("#e6dcc0"), seen("#fbf3df")], wisteria: [seen("#57478a"), seen("#7a68b4"), seen("#a594d4")], rose: [seen("#a8435a"), seen("#cf667a"), seen("#eb98a0")], green: [seen("#3b5729"), seen("#56742f"), seen("#83963f")],
};
const LEAF = seen("#3f5f2c"), LEAFY = seen("#66803a");
/** One ragged clump of leaves or petals that looks along n. It is folded like paper, so every side takes the light its own way. */
export function tuft(p: Press, x: number, y: number, z: number, n: V3, r: number, seed: number, sides = 10) {
  const q = rnd(seed), l = hypot(...n) || 1, [a, b, c] = [n[0] / l, n[1] / l, n[2] / l], k = hypot(a, c), u: V3 = k < 0.2 ? [1, 0, 0] : [c / k, 0, -a / k];
  const v: V3 = [b * u[2] - c * u[1], c * u[0] - a * u[2], a * u[1] - b * u[0]], turn = q() * 6, H: V3 = [x + a * r * 0.44, y + b * r * 0.44, z + c * r * 0.44];
  const rim = Array.from({ length: sides }, (_, i): V3 => { const t = turn + (i / sides) * 2 * PI, e = r * (i & 1 ? 0.6 : 1) * (0.8 + 0.4 * q()), s = cos(t) * e * 1.08, w = sin(t) * e * 0.94; return [x + u[0] * s + v[0] * w, y + u[1] * s + v[1] * w, z + u[2] * s + v[2] * w]; });
  for (let i = 0; i < sides; i += 2) p.quad(...H, ...rim[i]!, ...rim[i + 1]!, ...rim[(i + 2) % sides]!);
}
export type ClimberLook = {
  /** One colour, or several mixed along the wall. */ hue?: Vine | Vine[]; seed?: number;
  /** How far the crown stands out from the wall. */ deep?: number;
  /** How far the crown folds back over the top of the wall. */ over?: number;
  /** Where crooked stems come up, and the height they start from. */ stems?: number[]; foot?: number;
  /** 0 gives an even lower edge, 1 long strands with gaps between them. */ hang?: number;
};
/** A flowering climber on a wall at z, from x0 to x1. Its crown is at y1 and its longest strands reach down to y0. Hang it on a parapet, over an arcade, or round a window. */
export function climber(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, o: ClimberLook = {}) {
  const { hue = "magenta", seed = 1, deep = 0.7, over = 0, stems = [], foot = 0, hang = 0.7 } = o, hues = Array.isArray(hue) ? hue : [hue], L = x1 - x0, H = y1 - y0, r = rnd(seed * 13 + 5);
  const long = (x: number) => { const w = 0.5 + 0.3 * sin(x * 1.31 + seed * 1.7) + 0.2 * sin(x * 2.9 + seed * 4.1), end = min(1, (x - x0) / 1.4 + 0.35, (x1 - x) / 1.4 + 0.35); return H * (1 - hang * 0.72 * (1 - w)) * end; };
  const crest = (x: number) => y1 + 0.16 * sin(x * 1.9 + seed) + 0.1 * sin(x * 4.3 + seed * 3), at = (x: number) => hues[floor((x - x0) / 4.7 + seed + 0.5 * sin(x * 2.1)) % hues.length]!;
  const m = max(2, ceil(L / (d === 2 ? 1 : d ? 1.6 : 3.4))), line = Array.from({ length: m + 1 }, (_, i) => x0 + (L * i) / m), back = d === 2 ? 0.05 : deep * 0.55;
  if (d === 2) p.ink(LEAF, M.leaf, { hollow: 0.25, line: 1 }); else p.ink(VINES[hues[0]!][1], hues[0] === "green" ? M.leaf : M.bloom, { line: 1 });
  p.ribbon(line.map((x): Pt => [x, crest(x) - long(x) * (d === 2 ? 0.86 : 1)]), line.map((x): Pt => [x, crest(x)]), z + back);
  if (d < 2 || over > 0.3) { if (d === 2) p.ink(LEAF, M.leaf, { line: 1 }); sheet(p, [x0, y1 + 0.04, z + back], [x1, y1 + 0.04, z + back], [x1, y1 + 0.02, z - over], [x0, y1 + 0.02, z - over]); }
  if (!d) return;
  for (const [i, X] of stems.entries()) {
    const n = d > 1 ? 5 : 2, top = y1 - H * 0.3, way = (t: number): V3 => [X + sin(t * 5 + i * 2 + seed) * 0.34 * t, foot + (top - foot) * t, z + 0.16 + 0.1 * sin(t * 7 + i)];
    p.ink(C.bark, M.ring); for (let k = 0; k < n; k++) p.rod(...way(k / n), ...way((k + 1) / n), 0.15 - 0.09 * (k / n));
  }
  const step = d > 1 ? 0.84 : 1.9, cols = max(1, round(L / step)), sides = d > 1 ? 10 : 6, big = d > 1 ? 0.68 : 1.1;
  for (let i = 0; i < cols; i++) {
    const x = x0 + ((i + 0.5 + (r() - 0.5) * 0.7) / cols) * L, len = long(x), v = VINES[at(x)]!, stuff = at(x) === "green" ? M.leaf : M.bloom;
    for (let j = -1, y = crest(x); y > crest(x) - len + 0.1 && j < 12; j++, y -= (d > 1 ? 0.62 : 1.1) * (0.85 + 0.3 * r())) {
      const t = (crest(x) - y) / H, lean = (r() - 0.5) * 0.8, k = r(), X = x + (r() - 0.5) * 0.4;
      if (j > 0 && k < 0.2) p.ink(k < 0.08 ? LEAFY : LEAF, M.leaf, { line: 1 }); else p.ink(v[j < 1 || k > 0.84 ? 2 : k < 0.44 || t > 0.6 ? 0 : 1], stuff, { line: 1 });
      if (j < 0) tuft(p, X, y + 0.05, z + deep * 0.2 - over * r(), [lean, 1, 0.5], big * (0.95 + 0.3 * r()), seed * 31 + i * 7, sides);
      else tuft(p, X, y - 0.1, z + 0.14 + deep * max(0.12, 0.8 - t * 0.8), [lean, 0.6 - t * 1.1, 1], big * (1.08 - 0.5 * t) * (0.85 + 0.35 * r()), seed * 31 + i * 7 + j * 3 + 1, sides);
    }
  }
}
/** Leaves and flowers spread over a flat top, such as the roof of a pergola. `full` 1 covers it all, less leaves one end open. */
export function spill(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, d: Level, hue: Vine | Vine[] = "wisteria", seed = 1, full = 0.75) {
  const hues = Array.isArray(hue) ? hue : [hue], r = rnd(seed * 17 + 3), W = x1 - x0, D = z1 - z0, step = d > 1 ? 1.16 : 2.2, n = max(1, round(W / step)), m = max(1, round(D / step)), flip = seed % 2 > 0;
  const paint = (k: number, q: number) => { const h = hues[k % hues.length]!; p.ink(q < 0.26 ? LEAF : VINES[h][q > 0.7 ? 2 : 1], q < 0.26 || h === "green" ? M.leaf : M.bloom, { line: 1 }); };
  const X = (u: number) => (flip ? x1 - u * W : x0 + u * W);
  if (!d) { paint(0, 0.5); p.slab(min(X(0), X(full)), max(X(0), X(full)), z0, z1, y + 0.3); return; }
  // From below it is a dark roof of leaves.
  p.ink(LEAFY, M.leaf, { line: 1 }); const a = min(X(0), X(full * 0.9)), b = max(X(0), X(full * 0.9)); p.slab(a, b, z0 + 0.2, z1 - 0.2, y + 0.02, true);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const u = (i + 0.5) / n, x = X(u) + (r() - 0.5) * step * 0.6, z = z0 + ((j + 0.5) / m) * D + (r() - 0.5) * step * 0.6, q = r();
    if (u > full + (r() - 0.6) * 0.4) continue;
    paint(floor(i / 4), q); tuft(p, x, y + 0.12 + 0.24 * r(), z, [(r() - 0.5) * 0.9, 1, (r() - 0.5) * 0.9 + (z > (z0 + z1) / 2 ? 0.35 : -0.35)], step * (0.74 + 0.24 * r()), seed * 41 + i * 9 + j, d > 1 ? 10 : 6);
  }
}
export type PergolaLook = {
  wood?: string; /** Timber posts, or square pillars of plaster or stone. */ post?: "wood" | "plaster" | "stone"; /** Paint of the pillars. */ pillar?: string;
  /** Sides that rest on a wall and need no posts: "b" back (z0), "f" front (z1). */ wall?: string;
  vine?: Vine | Vine[]; /** How much of the roof the plant covers. */ full?: number; lamps?: boolean; hue?: number; seed?: number; bay?: number;
};
/** A pergola on a floor at y, from x0 to x1 and z0 to z1, h high to the top of its beams. Posts stand on the two long sides, slats run across. */
export function pergola(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, h: number, d: Level, o: PergolaLook = {}) {
  const { wood = C.pale, post = "wood", pillar = C.white, wall = "", vine, full = 0.75, lamps = true, hue = 0, seed = 1, bay = 4.6 } = o, L = x1 - x0, top = y + h, n = max(1, round(L / bay)), thick = post === "wood" ? 0.2 : 0.42;
  const sides = ([["b", z0], ["f", z1]] as const).map(([k, z]) => ({ z: k === "b" ? z + (wall.includes(k) ? 0.12 : thick) : z - (wall.includes(k) ? 0.12 : thick), held: wall.includes(k) }));
  for (const { z, held } of sides) {
    p.ink(wood, M.plank).box(x0 - (held ? 0 : 0.6), x1 + (held ? 0 : 0.6), top - 0.46, top, z - 0.14, z + 0.14, d ? "" : "d");
    if (held) continue;
    for (let i = 0; i <= n; i++) {
      const x = x0 + thick + ((L - 2 * thick) * i) / n;
      if (post === "wood") p.ink(wood, M.plank).box(x - 0.19, x + 0.19, y, top - 0.46, z - 0.19, z + 0.19, "ud");
      else p.ink(pillar, post === "stone" ? M.block : M.plaster, { phase: 120 }).box(x - 0.42, x + 0.42, y, top - 0.46, z - 0.42, z + 0.42, "ud");
      if (!d) continue;
      if (post === "wood") {
        p.ink(C.stone, M.block).box(x - 0.32, x + 0.32, y, y + 0.36, z - 0.32, z + 0.32, "d");
        if (d > 1) { p.ink(wood); for (const e of [-1, 1]) if ((e < 0 && i > 0) || (e > 0 && i < n)) p.rod(x + e * 0.14, top - 1.4, z, x + e * 0.95, top - 0.5, z, 0.1); }
      } else p.ink(C.stone, M.block).box(x - 0.54, x + 0.54, y, y + 0.4, z - 0.54, z + 0.54, "d").box(x - 0.54, x + 0.54, top - 0.72, top - 0.46, z - 0.54, z + 0.54, "");
    }
  }
  const a = z0 - (wall.includes("b") ? 0 : 0.55), b = z1 + (wall.includes("f") ? 0 : 0.55);
  if (!d) p.ink(wood, M.slat).box(x0 - 0.3, x1 + 0.3, top, top + 0.22, a, b, "");
  else {
    const m = max(2, round(L / (d > 1 ? 0.92 : 1.9)));
    p.ink(wood); for (let i = 0; i <= m; i++) { const x = x0 + (L * i) / m, t = d > 1 ? 0.09 : 0.2; p.box(x - t, x + t, top, top + 0.3, a, b, ""); }
    if (d > 1) for (const e of [0.33, 0.67]) p.ink(wood).box(x0 - 0.2, x1 + 0.2, top + 0.3, top + 0.38, a + (b - a) * e - 0.07, a + (b - a) * e + 0.07, "");
  }
  if (lamps) for (let i = 0; i < n; i += 2) {
    const x = x0 + (L * (i + 0.5)) / n, z = (z0 + z1) / 2;
    p.shine(x, y, z, 7.5, 0.8, hue);
    if (d) { if (d > 1) lantern(p, x, top - 1.35, z, 0.72, C.glow, 0.9); else p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.2, x + 0.2, top - 1.3, top - 0.8, z - 0.2, z + 0.2, ""); }
  }
  if (vine) {
    spill(p, x0 - 0.2, x1 + 0.2, a, b, top + 0.3, d, vine, seed, full);
    const flip = seed % 2 > 0, w = L * full * 0.9;
    if (d && !wall.includes("f")) climber(p, flip ? x1 - w : x0, flip ? x1 : x0 + w, top - 1.3, top + 0.42, b - 0.2, d, { hue: vine, seed: seed + 3, deep: 0.5, over: 0.4, hang: 0.9, stems: d > 1 ? [flip ? x1 - thick - 0.3 : x0 + thick + 0.3] : [], foot: y });
  }
}

/* ---- the edge of the hill ---- */
export type Edge = "front" | "right" | "back" | "left";
const EDGES: readonly Edge[] = ["front", "right", "back", "left"];
export type SkirtLook = {
  /** Half width and half depth of the ground the wall goes round. */ w: number; dep: number;
  /** The edges where the hill falls away. */ sides?: Edge[];
  /** Height of its top, and how far down it goes. The ground may hide its foot. */ top?: number; down?: number;
  stone?: string; trim?: string; stuff?: Matter; green?: string;
  /** Width of a bay between two buttresses. */ every?: number;
  /** Sunk arches between the buttresses. Without them it is a plain wall with drains. */ arches?: boolean;
  /** Small lamps in the arches after dark. */ lit?: boolean;
  seed?: number;
};
/** Retaining wall round the downhill edges of a home: buttresses, sunk arches, drains with their stains, and green that hangs from pockets. */
export function skirt(p: Press, d: Level, o: SkirtLook) {
  const { w, dep, sides = ["back", "left", "right"], top = 0, down = 9, stone = C.stone, trim = C.sand, stuff = M.block, green = C.leaf, every = 9, arches = true, lit = true, seed = 1 } = o, r = rnd(seed + 17);
  for (const side of sides) {
    const i = EDGES.indexOf(side), W = i % 2 ? dep : w, D = i % 2 ? w : dep, n = max(1, round((2 * W) / every)), step = (2 * W) / n, b = 0.75;
    p.at(0, top, 0, [0, PI / 2, PI, -PI / 2][i]!, () => {
      p.ink(trim, M.block).box(-W - 0.3, W + 0.3, -0.36, 0.12, D - 0.7, D + 0.34, d ? "b" : "bd");
      if (!d) { p.ink(stone, stuff).face(-W, W, -down, 0, D); for (let k = 0; k <= n; k += 2) { const x = min(W - b, max(-W + b, -W + k * step)); p.box(x - b, x + b, -down, -0.6, D, D + 0.9, "udb"); } return; }
      for (let k = 0; k <= n; k++) {
        // A buttress in two steps, with sloping shoulders that throw off the rain.
        const x = min(W - b, max(-W + b, -W + k * step)), foot = 1.15, neck = 0.55;
        p.ink(stone, stuff).face(x - b, x + b, -3.7, -1, D + neck).face(x - b, x + b, -down, -4.6, D + foot);
        for (const e of [-1, 1]) p.at(x + e * b, 0, D, (e * PI) / 2, () => p.flat([[0, -down], [-e * foot, -down], [-e * foot, -4.6], [-e * neck, -3.7], [-e * neck, -1], [0, -0.36]], 0));
        p.ink(trim, M.block).quad(x - b, -1, D + neck, x + b, -1, D + neck, x + b, -0.36, D, x - b, -0.36, D).quad(x - b, -4.6, D + foot, x + b, -4.6, D + foot, x + b, -3.7, D + neck, x - b, -3.7, D + neck);
      }
      for (let k = 0; k < n; k++) {
        const a = -W + k * step, m = a + step / 2, open = arches && (k + i) % 3 !== 1, g = hole("segment", m, step - 3.2, -down + 1.3, -3.5, 1.35, d > 1 ? 6 : 2);
        p.ink(stone, stuff);
        if (open && d > 1) {
          wall(p, a, a + step, -down, 0, [g], D);
          reveal(p.ink(stone, stuff, { hollow: 0.25 }), g, D - 0.9, D, true);
          p.ink(stone, stuff, { hollow: 0.3 }).face(m - g.w / 2, m + g.w / 2, -down + 1.3, -2, D - 0.9, undefined, [0.18, 0.6]);
          hood(p.ink(trim, M.block), g, 0.32, D, D + 0.14, 0.8, true);
          if (k % 2 === 0) { p.ink(trim, M.block).box(m - 1.5, m + 1.5, -5.6, -5, D - 0.9, D - 0.1, "b"); bush(p, m, -5, D - 0.5, 1.25, green, d); drape(p, m, -5.1, D - 0.06, 2.5, 1.7, green, seed + k); }
          if (lit) { p.ink(C.ink, M.iron).box(m - 0.24, m + 0.24, -3.1, -3, D - 0.9, D - 0.5, ""); p.ink(C.glow, M.lamp, { phase: 9 }).box(m - 0.17, m + 0.17, -3.5, -3.1, D - 0.86, D - 0.54, "u"); }
        } else {
          p.face(a, a + step, -down, 0, D);
          if (open) { p.ink(stone, stuff, { hollow: 0.5 }).flat([[m - g.w / 2, g.foot], ...g.head, [m + g.w / 2, g.foot]], D + 0.03); if (lit) p.ink(C.glow, M.lamp, { phase: 9 }).face(m - 0.2, m + 0.2, -3.6, -3.1, D + 0.06); }
          else if (d > 1) {
            // A drain, the stain under it, and a stone basket of green beside it.
            const q = m + (r() - 0.5) * 2, h = q > m ? m - 1.7 : m + 1.7, y = -3.2 - r() * 1.6;
            p.ink(C.ink, M.paint, { line: 1 }).face(q - 0.24, q + 0.24, -2.72, -2.4, D + 0.02); p.ink(trim, M.block).box(q - 0.3, q + 0.3, -2.92, -2.7, D, D + 0.72, "b");
            p.ink(C.rock, stuff, { hollow: 0.22, line: 0 }).flat([[q - 0.2, -2.95], [q + 0.2, -2.95], [q + 0.42, -4.8], [q + 0.1, -6.6], [q - 0.08, -5.6], [q - 0.36, -5]], D + 0.025);
            p.ink(trim, M.block).lathe([[0.15, -0.8], [0.8, -0.2], [0.86, 0.1]], h, y, D, 6, false, -PI / 2, PI); bush(p, h, y + 0.05, D + 0.35, 0.8, green, d);
          }
        }
        // Something trails over the edge here and there.
        if (r() < 0.55) drape(p, a + step * (0.2 + 0.6 * r()), 0.14, D + 0.4, 1.8 + 2.2 * r(), 1.2 + 1.7 * r(), green, seed * 3 + k + i * 11);
      }
      p.ink(trim, M.block).box(-W, W, -1.5, -1.2, D, D + 0.2, "bd");
    });
  }
}
/** A ragged sheet of leaves that hangs from an edge at y, facing +z. */
export function drape(p: Press, x: number, y: number, z: number, w: number, l: number, green: string, seed = 1) {
  const r = rnd(seed + 5), n = max(2, round(w / 0.9)), o: Pt[] = [[x - w / 2, y]];
  for (let i = 0; i < n; i++) { const a = x - w / 2 + (i * w) / n, e = w / n, h = l * (0.55 + 0.45 * r()) * (0.6 + 0.4 * sin(((i + 0.5) / n) * PI)); o.push([a + e * 0.12, y - h * 0.7], [a + e * 0.5, y - h], [a + e * 0.86, y - h * 0.62]); }
  o.push([x + w / 2, y]);
  return p.ink(green, M.leaf).flat(o, z);
}
/** A round bush in two tufts, half as high as it is wide. */
export function bush(p: Press, x: number, y: number, z: number, size: number, green: string, d: Level) {
  p.ink(green, M.leaf);
  for (const [a, c, k] of d > 1 ? ([[-0.45, 0.1, 0.78], [0.5, -0.06, 0.9], [0.05, 0.16, 1]] as const) : ([[0, 0, 1.2]] as const)) p.lathe([[size * 0.5 * k, 0], [size * 0.62 * k, size * 0.3 * k], [size * 0.44 * k, size * 0.66 * k], [0.03, size * 0.82 * k]], x + a * size, y, z + c * size, 6, false, a * 9);
}

/* ---- the way in ---- */
export type GateLook = {
  /** Middle of the drive, the line of the gate, and the clear width between the piers. */ x: number; z: number; w?: number;
  /** Nameplate of the home. */ name: BoardName;
  /** Wrought bars, a pierced screen, walnut boards or one cut sheet of metal. */ style?: "bars" | "jali" | "timber" | "plate";
  wall?: string; stuff?: Matter; trim?: string; metal?: string; h?: number;
  /** What sits on the piers. */ cap?: "ball" | "dome" | "slab" | "tiles"; roof?: string;
  /** How far the low wall runs to each side, as the home's own x, and its height. */ left?: number; right?: number; low?: number;
  /** Paint of the hedge behind the low wall. Leave it out for none. */ hedge?: string;
  /** Side of the drive where the nameplate stands: 1 is +x. */ side?: -1 | 1;
  /** Colour of the light, see press.ts. */ hue?: number;
};
/**
 * The way in from the road: two piers with lamps, a metal gate that stands open, the nameplate on its own wall
 * and a low wall or hedge either side. For the layout: the piers are 1.1 wide each way at x +- (w / 2 + 1.1).
 */
export function gateway(p: Press, out: Extras, d: Level, o: GateLook) {
  const { x, z, w = 8, name, style = "bars", wall: paint = C.stone, stuff = M.block, trim = C.sand, metal = C.ink, h = 4.8, cap = "ball", roof = C.clay, low = 1.4, hedge, side = o.x > 0 ? -1 : 1, hue = 1 } = o;
  const left = o.left ?? x - w / 2 - 14, right = o.right ?? x + w / 2 + 14, half = w / 2 + 1.1, plate = 7.6;
  for (const e of [-1, 1]) p.at(x + e * half, 0, z, 0, () => {
    p.shine(-e * 0.4, 0, 2, 9, 1, hue);
    p.ink(paint, stuff).box(-0.95, 0.95, 0, h, -0.95, 0.95, "ud");
    if (!d) { p.ink(cap === "tiles" || cap === "dome" ? roof : trim).box(-1.25, 1.25, h, h + (cap === "slab" ? 0.5 : 1), -1.25, 1.25, "d"); return; }
    p.ink(trim, M.block).box(-1.12, 1.12, 0, 0.55, -1.12, 1.12, "d");
    // A sunk panel on the road side, with a lamp hanging in it.
    if (d > 1) for (const [a, b, c, f] of [[-0.66, -0.5, 1, h - 0.7], [0.5, 0.66, 1, h - 0.7], [-0.5, 0.5, 1, 1.16], [-0.5, 0.5, h - 0.86, h - 0.7]] as const) p.box(a, b, c, f, 0.95, 1.05, "b");
    p.ink(metal, M.iron).box(-0.2, 0.2, h - 1.3, h - 1.18, 0.95, 1.4, "b").box(-0.24, 0.24, h - 1.3 - 0.08, h - 1.3, 1.02, 1.5, ""); p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.18, 0.18, h - 2, h - 1.38, 1.08, 1.44, "u"); p.ink(metal, M.iron).box(-0.22, 0.22, h - 2.08, h - 2, 1.04, 1.48, "");
    if (cap === "slab") { p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.8, 0.8, h, h + 0.22, -0.8, 0.8, "ud"); p.ink(trim, M.block).box(-1.3, 1.3, h + 0.22, h + 0.56, -1.3, 1.3, ""); return; }
    p.ink(trim, M.block).box(-1.1, 1.1, h, h + 0.22, -1.1, 1.1, "").box(-1.32, 1.32, h + 0.22, h + 0.46, -1.32, 1.32, "");
    if (cap === "ball") p.lathe([[0.5, 0], [0.34, 0.3], [0.62, 0.62], [0.74, 0.98], [0.62, 1.36], [0.28, 1.6], [0.1, 1.7], [0.02, 1.9]], 0, h + 0.46, 0, d > 1 ? 10 : 6, true);
    else if (cap === "dome") { p.lathe([[0.9, 0], [0.9, 0.34]], 0, h + 0.46, 0, 8, false); p.ink(roof, M.ring, { phase: 1 }).lathe([[0.9, 0.34], [1.02, 0.66], [0.9, 1.04], [0.5, 1.42], [0.12, 1.66], [0.05, 1.8]], 0, h + 0.46, 0, d > 1 ? 10 : 6, true); p.ink(C.brass, M.iron).lathe([[0.1, 1.76], [0.04, 1.96], [0.08, 2.06], [0.01, 2.5]], 0, h + 0.46, 0, 5, true); }
    else { p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.6, 0.6, h + 0.46, h + 1.1, -0.6, 0.6, "ud"); p.ink(C.bark); for (const a of [-1, 1]) for (const c of [-1, 1]) box(p, a * 0.7, h + 0.46, c * 0.7, 0.16, 0.7, 0.16); p.ink(roof, M.tin).lathe([[2.1, 0], [0.9, 0.7], [0.08, 1.7]], 0, h + 1.12, 0, 4, false, PI / 4); p.ink(C.bark, M.paint, { hollow: 0.3 }).lathe([[0.1, 0.05], [2.08, 0]], 0, h + 1.1, 0, 4, false, PI / 4); }
  });
  // Both halves of the gate stand open, swung in towards the house.
  if (d) for (const e of [-1, 1]) p.at(x + e * (w / 2 - 0.05), 0, z - 0.5, e < 0 ? 1.28 : PI - 1.28, () => {
    const L = w / 2 - 0.15, tall = (u: number) => h - 1.7 + 0.95 * sin((u * PI) / 2), n = d > 1 ? 5 : 2, line = Array.from({ length: n + 1 }, (_, i): Pt => [(L * i) / n, tall(i / n)]), both = (make: () => void) => { make(); p.at(L, 0, 0, PI, () => make()); };
    p.ink(metal, M.iron).box(-0.02, 0.16, 0.12, tall(0) + 0.2, -0.1, 0.1, "").box(L - 0.14, L, 0.12, tall(1) + 0.1, -0.08, 0.08, "").box(0, L, 0.14, 0.32, -0.08, 0.08, "lr");
    for (let i = 0; i < n; i++) p.rod(line[i]![0], line[i]![1], 0, line[i + 1]![0], line[i + 1]![1], 0, 0.09);
    if (style === "bars") {
      const m = d > 1 ? 11 : 5; p.box(0, L, 1.3, 1.42, -0.06, 0.06, "lr");
      for (let i = 1; i < m; i++) { const u = i / m, X = L * u, t = tall(u); p.ink(metal, M.iron, { line: 1 }).box(X - 0.045, X + 0.045, 0.3, t + 0.34, -0.045, 0.045, "ud"); if (d > 1) { p.ink(C.brass, M.iron, { line: 1 }).lathe([[0.02, 0.24], [0.1, 0.42], [0.02, 0.72]], X, t, 0, 4, false); if (i % 2) p.ink(metal, M.iron, { line: 1 }).box(X - 0.02, X + L / m + 0.02, 0.74, 0.82, -0.04, 0.04, "lr"); } }
    } else {
      // A sheet that fills the frame, drawn on both sides. The far side is its mirror image.
      let back = false;
      both(() => {
        const top = back ? line.map(([a, b]): Pt => [L - a, b]).reverse() : line;
        if (style === "jali") p.ink(metal, M.jali, { phase: 30 }).ribbon(top.map(([a]): Pt => [a, 0.3]), top, 0.03);
        else if (style === "timber") for (let i = 0; i < (d > 1 ? 7 : 3); i++) { const m = d > 1 ? 7 : 3, a = (L * i) / m + 0.05, c = (L * (i + 1)) / m - 0.05, u = (a + c) / 2 / L; p.ink(i % 2 ? C.wood : C.pale, M.plank).box(a, c, 0.36, tall(back ? 1 - u : u) - 0.1, 0, 0.07, "bd"); }
        else p.ink(metal, M.paint).ribbon(top.map(([a]): Pt => [a, 0.3]), top, 0.03);
        back = true;
      });
      if (style === "plate" && d > 1) for (const f of [0, 1]) p.at(f ? L : 0, 0, 0, f ? PI : 0, () => { p.ink(C.glow, M.paint, { line: 1 }); for (let i = 0; i < 6; i++) { const X = f ? L - (0.5 + i * 0.58) : 0.5 + i * 0.58; p.face(X - 0.05 - (i % 3) * 0.03, X + 0.05, 0.7 + (i % 2) * 0.5, 2.2 + ((i * 7) % 5) * 0.16, 0.05); } });
    }
  });
  // The nameplate on a wall of its own, with a bed of flowers at its foot.
  const from = x + side * (half + 0.95), mid = from + (side * plate) / 2, reach = side > 0 ? right : left, has = abs(reach - from) > plate;
  if (has) {
    p.ink(paint, stuff).box(mid - plate / 2, mid + plate / 2, 0, 2.7, z - 0.35, z + 0.35, "d"); p.ink(trim, M.block).box(mid - plate / 2 - 0.1, mid + plate / 2 + 0.1, 2.7, 2.94, z - 0.5, z + 0.5, "");
    p.shine(mid, 0, z + 1.8, 7, 1, hue);
    if (d) { board(p, out, name, mid, 1.78, z + 0.35, 6.4, trim, 0.12); if (d > 1) for (const e of [-1, 1]) swan(p, mid + e * 1.9, 2.5, z + 0.4, metal, d, 0.8); bed(p, mid - plate / 2 + 0.2, mid + plate / 2 - 0.2, z + 0.6, z + 1.7, 0, 0.35, hedge ?? C.leaf, d, trim); }
  }
  for (const e of [-1, 1]) {
    const a = has && e === side ? mid + (side * plate) / 2 : x + e * (half + 0.95), b = e > 0 ? right : left, [x0, x1] = a < b ? [a, b] : [b, a];
    if ((b - a) * e < 0.4) continue;
    p.ink(paint, stuff).box(x0, x1, 0, low, z - 0.28, z + 0.28, "d"); p.ink(trim, M.block).box(x0, x1, low, low + 0.18, z - 0.4, z + 0.4, "");
    if (d) { const n = max(1, round((x1 - x0) / 8)); p.ink(paint, stuff); for (let i = 1; i < n; i++) box(p, x0 + ((x1 - x0) * i) / n, 0, z, 0.9, low + 0.5, 0.9); }
    if (!hedge) continue;
    if (d < 2) { p.ink(hedge, M.leaf).box(x0 + 0.1, x1 - 0.1, 0, low + 1, z - 1.7, z - 0.5, "d"); continue; }
    const r = rnd(round(x0 * 7) + 99), m = max(1, round((x1 - x0) / 2.6));
    p.ink(hedge, M.leaf);
    for (let i = 0; i < m; i++) p.box(x0 + 0.1 + ((x1 - x0 - 0.2) * i) / m, x0 + 0.1 + ((x1 - x0 - 0.2) * (i + 1)) / m, 0, low + 0.86 + 0.3 * r(), z - 1.62 - 0.16 * r(), z - 0.5, i && i < m - 1 ? "d" : "d");
  }
}

/** Pools, falling water, fountains and stone rails: see water.ts for how to dress them. */
export { FOAM, LIT, SHALLOW, VEIL, WATER, balustrade, fall, fountain, pool, type FountainLook, type PoolLook, type RailLook } from "./water";
// --- add new parts above this line ---
