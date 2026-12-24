/**
 * Parts shared by the homes on Genesis Heights: pools, retaining walls, gateways, garages, terraces.
 * Look here before you draw one yourself, and add what others can use. Everything works at the
 * three levels of detail of ../places/kit, which holds the roofs, windows, railings and lamps.
 */
import { abs, bed, board, type BoardName, box, C, ceil, cos, type Extras, floor, hole, hood, hypot, lantern, type Level, M, type Matter, max, min, PI, type Pt, reveal, rnd, round, seen, sheet, sin, swan, type V3, wall, fire, person, type Arch, tube } from "../places/kit";
import { type Press, type Hole } from "../press";

export type { Level, Press };
export { C };
/* ---- climbing plants and pergolas ---- */
/** What a climbing plant flowers in. */
export type Vine = "crimson" | "magenta" | "orange" | "white" | "wisteria" | "rose" | "green";
/** In the shade of the plant, in open light, in full sun. */
const VINES: Record<Vine, [string, string, string]> = {
  crimson: [seen("#a3262f"), seen("#c2313a"), seen("#e0574a")], magenta: [seen("#a02459"), seen("#c2306f"), seen("#e0608f")], orange: [seen("#a94f24"), seen("#d4732e"), seen("#efa04a")],
  white: [seen("#b3ab86"), seen("#e6dcc0"), seen("#fbf3df")], wisteria: [seen("#57478a"), seen("#7a68b4"), seen("#a594d4")], rose: [seen("#a8435a"), seen("#cf667a"), seen("#eb98a0")], green: [seen("#3b5729"), seen("#56742f"), seen("#83963f")],
};
const LEAF = seen("#3f5f2c"), LEAFY = seen("#66803a"), STEM = seen("#7a5a44");
/** Petals so close together that no leaf shows, or single flowers among the leaves. */
const petals = (hue: Vine, k: number) => (hue === "green" || (k % 1) < (hue === "white" ? 0.35 : 0.7) ? M.leaf : M.bloom);
/** One ragged clump of leaves or petals that looks along n. It is folded like paper, so every side takes the light its own way. */
export function tuft(p: Press, x: number, y: number, z: number, n: V3, r: number, seed: number, sides = 10, notch = 0.72) {
  const q = rnd(seed), l = hypot(...n) || 1, [a, b, c] = [n[0] / l, n[1] / l, n[2] / l], k = hypot(a, c), u: V3 = k < 0.2 ? [1, 0, 0] : [c / k, 0, -a / k];
  const v: V3 = [b * u[2] - c * u[1], c * u[0] - a * u[2], a * u[1] - b * u[0]], turn = q() * 6, H: V3 = [x + a * r * 0.44, y + b * r * 0.44, z + c * r * 0.44];
  const rim = Array.from({ length: sides }, (_, i): V3 => { const t = turn + (i / sides) * 2 * PI, e = r * (i & 1 ? notch : 1) * (0.78 + 0.4 * q()), s = cos(t) * e * 1.08, w = sin(t) * e * 0.94; return [x + u[0] * s + v[0] * w, y + u[1] * s + v[1] * w, z + u[2] * s + v[2] * w]; });
  for (let i = 0; i < sides; i += 2) p.quad(...H, ...rim[i]!, ...rim[i + 1]!, ...rim[(i + 2) % sides]!);
}
export type ClimberLook = {
  /** One colour, or several mixed along the wall. */ hue?: Vine | Vine[]; seed?: number;
  /** How far the crown stands out from the wall. */ deep?: number;
  /** How far the crown folds back over the top of the wall. */ over?: number;
  /** Where crooked stems come up, and the height they start from. */ stems?: number[]; foot?: number;
  /** 0 gives an even lower edge, 1 long strands with gaps between them. */ hang?: number;
  /** How thick the clusters of petals lie. 1 shows leaves between them, 2 hides them. */ rich?: number;
};
/** A flowering climber on a wall at z, from x0 to x1. Its crown is at y1 and its longest strands reach down to y0. Hang it on a parapet, over an arcade, or round a window. */
export function climber(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, o: ClimberLook = {}) {
  const { hue = "magenta", seed = 1, deep = 0.7, over = 0, stems = [], foot = 0, hang = 0.7, rich = 1 } = o, hues = Array.isArray(hue) ? hue : [hue], L = x1 - x0, H = y1 - y0, r = rnd(seed * 13 + 5);
  const long = (x: number) => { const w = 0.5 + 0.3 * sin(x * 1.31 + seed * 1.7) + 0.2 * sin(x * 2.9 + seed * 4.1), end = min(1, (x - x0) / 1.4 + 0.35, (x1 - x) / 1.4 + 0.35); return H * (1 - hang * 0.72 * (1 - w)) * end; };
  const crest = (x: number) => y1 + 0.16 * sin(x * 1.9 + seed) + 0.1 * sin(x * 4.3 + seed * 3), at = (x: number) => hues[floor((x - x0) / 4.7 + seed + 0.5 * sin(x * 2.1)) % hues.length]!;
  if (!d) {
    const m = max(2, ceil(L / 3.4)), line = Array.from({ length: m + 1 }, (_, i) => x0 + (L * i) / m), front = z + deep * 0.55;
    p.ink(VINES[hues[0]!][1], M.leaf, { line: 1 }).ribbon(line.map((x): Pt => [x, crest(x) - long(x)]), line.map((x): Pt => [x, crest(x)]), front);
    sheet(p, [x0, y1 + 0.04, front], [x1, y1 + 0.04, front], [x1, y1 + 0.02, z - over], [x0, y1 + 0.02, z - over]);
    return;
  }
  for (const [i, X] of stems.entries()) {
    const n = d > 1 ? 5 : 2, top = y1 - H * 0.3, way = (t: number): V3 => [X + sin(t * 5 + i * 2 + seed) * 0.34 * t, foot + (top - foot) * t, z + 0.16 + 0.1 * sin(t * 7 + i)];
    p.ink(STEM); for (let k = 0; k < n; k++) tube(p, way(k / n), way((k + 1) / n), 0.17 - 0.11 * (k / n), 0.17 - 0.11 * ((k + 1) / n), d > 1 ? 5 : 3, false);
  }
  // The body: flowers among dark leaves, in three folds from the top of the wall out over its edge and down.
  const m = max(2, round(L / (d > 1 ? 0.95 : 1.8))), cols = Array.from({ length: m + 1 }, (_, i) => {
    const end = i === 0 || i === m, x = x0 + (L * i) / m + (end ? 0 : ((r() - 0.5) * L * 0.4) / m), c = crest(x), len = long(x), q = deep * (end ? 0.25 : 0.55 + 0.4 * r());
    return [[x, c + 0.02, z - over * (0.5 + 0.5 * r()) - 0.02], [x, c - 0.14, z + q * 0.7], [x, c - len * 0.42, z + 0.08 + q], [x, c - len * (i % 2 ? 0.84 : 0.7), z + 0.08]] as V3[];
  });
  for (let i = 0; i < m; i++) {
    const a = cols[i]!, b = cols[i + 1]!, x = (a[0]![0] + b[0]![0]) / 2, v = VINES[at(x)]!, green = at(x) === "green";
    for (let k = 0; k < 3; k++) p.ink(green ? (k === 2 ? LEAF : v[1 - k]!) : v[k === 0 ? 2 : 1], green ? M.leaf : M.bloom, { line: 1, phase: i * 7 }).quad(...a[k + 1]!, ...b[k + 1]!, ...b[k]!, ...a[k]!);
  }
  // Heavy clusters on top of it that break its outline, and shoots that hang below.
  const many = round(L * rich * (d > 1 ? 1.25 + min(1.9, H * 0.42) : 0.75)), sides = d > 1 ? 10 : 6;
  for (let i = 0; i < many; i++) {
    const s = ((i * 0.618 + seed * 0.13) % 1) * 1.02, u = ((i + 0.25 + 0.5 * r()) / many) * m, k = min(m - 1, floor(u)), t = u - k, j = s < 0.2 ? 0 : s < 0.6 ? 1 : 2, w = j === 0 ? s / 0.2 : j === 1 ? (s - 0.2) / 0.4 : (s - 0.6) / 0.4;
    const mid = (n: number): V3 => { const a = cols[k]![n]!, b = cols[k + 1]![n]!; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, A = mid(j), B = mid(j + 1), x = A[0] + (B[0] - A[0]) * w, y = A[1] + (B[1] - A[1]) * w, Z = A[2] + (B[2] - A[2]) * w;
    const q = r(), v = VINES[at(x)]!, big = (d > 1 ? 0.5 + 0.2 * r() : 0.95) * (1 - 0.25 * s);
    if (q < 0.2 && j) p.ink(q < 0.1 ? LEAFY : LEAF, M.leaf, { line: 1 }); else p.ink(v[j === 0 || q > 0.78 ? 2 : q < 0.42 ? 0 : 1], petals(at(x), q * 5), { line: 1 });
    tuft(p, x, y, Z + 0.05, [(r() - 0.5) * 1.1, j === 0 ? 1.1 : 0.55 - s * 0.7, j === 0 ? 0.6 : 1], big, seed * 31 + i * 7, sides, 0.66);
  }
  if (d > 1) for (let i = 1; i < m; i += 2) {
    if (r() > hang + 0.1) continue;
    const [X, Y, Z] = cols[i]![3]!, v = VINES[at(X)]!, n = 2 + (r() < 0.5 ? 1 : 0);
    for (let k = 0; k < n; k++) { p.ink(k === 1 ? LEAF : v[k ? 0 : 1], M.leaf, { line: 1 }); tuft(p, X + 0.12 * sin(k * 2 + i), Y + 0.08 - k * 0.4, Z + 0.12, [(r() - 0.5) * 0.8, 0.1, 1], 0.4 - k * 0.09, seed * 57 + i * 5 + k, 8, 0.6); }
  }
}
/** Leaves and flowers spread over a flat top, such as the roof of a pergola. `full` 1 covers it all, less leaves one end open. */
export function spill(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, d: Level, hue: Vine | Vine[] = "wisteria", seed = 1, full = 0.75) {
  const hues = Array.isArray(hue) ? hue : [hue], r = rnd(seed * 17 + 3), W = x1 - x0, D = z1 - z0, step = d > 1 ? 1.16 : 2.2, n = max(1, round(W / step)), m = max(1, round(D / step)), flip = seed % 2 > 0;
  const paint = (k: number, q: number) => { const h = hues[k % hues.length]!; p.ink(q < 0.24 ? LEAF : VINES[h][q > 0.66 ? 2 : 1], q < 0.24 ? M.leaf : petals(h, q * 7), { line: 1 }); };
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
    p.ink(wood).box(x0 - (held ? 0 : 0.6), x1 + (held ? 0 : 0.6), top - 0.46, top, z - 0.14, z + 0.14, d ? "" : "d");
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
  const { w, dep, sides = ["back", "left", "right"], top = 0, down = 9, stone = C.stone, trim = C.sand, stuff = M.block, green = C.leaf, every = 10.5, arches = true, lit = true, seed = 1 } = o, r = rnd(seed + 17);
  for (const side of sides) {
    const i = EDGES.indexOf(side), W = i % 2 ? dep : w, D = i % 2 ? w : dep, n = max(1, round((2 * W) / every)), step = (2 * W) / n, b = 0.75;
    p.at(0, top, 0, [0, PI / 2, PI, -PI / 2][i]!, () => {
      p.ink(trim, M.block).box(-W - 0.3, W + 0.3, -0.36, 0.12, D - 0.7, D + 0.34, d ? "b" : "bd");
      if (!d) { p.ink(stone, stuff).face(-W, W, -down, 0, D); for (let k = 0; k <= n; k += 2) { const x = min(W - b, max(-W + b, -W + k * step)); p.box(x - b, x + b, -down, -0.6, D, D + 0.9, k ? "udbl" : "udbr"); } return; }
      for (let k = 0; k <= n; k++) {
        // A buttress in two steps, with sloping shoulders that throw off the rain.
        const x = min(W - b, max(-W + b, -W + k * step)), foot = 1.15, neck = 0.55;
        if (d < 2) { p.ink(stone, stuff).box(x - b, x + b, -down, -1, D, D + 0.9, "udb").quad(x - b, -1, D + 0.9, x + b, -1, D + 0.9, x + b, -0.36, D, x - b, -0.36, D); continue; }
        p.ink(stone, stuff).face(x - b, x + b, -3.7, -1, D + neck).face(x - b, x + b, -down, -4.6, D + foot);
        for (const e of [-1, 1]) p.at(x + e * b, 0, D, (e * PI) / 2, () => p.flat([[0, -down], [-e * foot, -down], [-e * foot, -4.6], [-e * neck, -3.7], [-e * neck, -1], [0, -0.36]], 0));
        p.ink(trim, M.block).quad(x - b, -1, D + neck, x + b, -1, D + neck, x + b, -0.36, D, x - b, -0.36, D).quad(x - b, -4.6, D + foot, x + b, -4.6, D + foot, x + b, -3.7, D + neck, x - b, -3.7, D + neck);
      }
      for (let k = 0; k < n; k++) {
        const a = -W + k * step, m = a + step / 2, open = arches && (k + i) % 3 !== 1, g = hole("segment", m, step - 3.2, -down + 1.3, -3, 1.4, d > 1 ? 4 : 1);
        p.ink(stone, stuff);
        if (open && d > 1) {
          wall(p, a, a + step, -down, 0, [g], D);
          reveal(p.ink(stone, stuff, { hollow: 0.25 }), g, D - 0.9, D, true);
          p.ink(stone, stuff, { hollow: 0.3 }).face(m - g.w / 2, m + g.w / 2, -down + 1.3, -1.5, D - 0.9, undefined, [0.18, 0.6]);
          hood(p.ink(trim, M.block), g, 0.34, D, D + 0.12, 0.8, false);
          if (k % 2 === 0) { p.ink(trim, M.block).box(m - 1.5, m + 1.5, -4.9, -4.4, D - 0.9, D - 0.1, "bd"); bush(p, m, -4.4, D - 0.5, 1.1, green, d); drape(p, m, -4.5, D - 0.06, 2.5, 1.9, green, seed + k); }
          if (lit) { p.ink(C.ink, M.iron).box(m - 0.24, m + 0.24, -2.6, -2.5, D - 0.9, D - 0.5, "b"); p.ink(C.glow, M.lamp, { phase: 9 }).box(m - 0.17, m + 0.17, -3, -2.6, D - 0.86, D - 0.54, "ub"); }
        } else {
          p.face(a, a + step, -down, 0, D);
          if (open) { p.ink(stone, stuff, { hollow: 0.5 }).flat([[m - g.w / 2, g.foot], ...g.head, [m + g.w / 2, g.foot]], D + 0.03); if (lit) p.ink(C.glow, M.lamp, { phase: 9 }).face(m - 0.2, m + 0.2, -3, -2.6, D + 0.06); }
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
  for (const [a, c, k] of d > 1 ? ([[-0.45, 0.1, 0.78], [0.5, -0.06, 0.9], [0.05, 0.16, 1]] as const) : ([[0, 0, 1.2]] as const)) p.lathe([[size * 0.56 * k, 0], [size * 0.5 * k, size * 0.5 * k], [0.03, size * 0.84 * k]], x + a * size, y, z + c * size, d > 1 ? 6 : 5, false, a * 9);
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
    if (!d) { p.ink(cap === "tiles" || cap === "dome" ? roof : trim).lathe([[1.7, h], [cap === "slab" ? 1.7 : 0.1, h + (cap === "slab" ? 0.5 : 1.6)]], 0, 0, 0, 4, false, PI / 4); return; }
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
    p.ink(paint, stuff).box(mid - plate / 2, mid + plate / 2, 0, 2.7, z - 0.35, z + 0.35, d ? "d" : "dlr"); if (d) p.ink(trim, M.block).box(mid - plate / 2 - 0.1, mid + plate / 2 + 0.1, 2.7, 2.94, z - 0.5, z + 0.5, "");
    p.shine(mid, 0, z + 1.8, 7, 1, hue);
    if (d) { board(p, out, name, mid, 1.78, z + 0.35, 6.4, trim, 0.12); if (d > 1) for (const e of [-1, 1]) swan(p, mid + e * 1.9, 2.5, z + 0.4, metal, d, 0.8); bed(p, mid - plate / 2 + 0.2, mid + plate / 2 - 0.2, z + 0.6, z + 1.7, 0, 0.35, hedge ?? C.leaf, d, trim); }
  }
  for (const e of [-1, 1]) {
    const a = has && e === side ? mid + (side * plate) / 2 : x + e * (half + 0.95), b = e > 0 ? right : left, [x0, x1] = a < b ? [a, b] : [b, a];
    if ((b - a) * e < 0.4) continue;
    p.ink(d ? paint : trim, stuff).box(x0, x1, 0, low, z - 0.28, z + 0.28, d ? "du" : "dlrb"); if (!d) { if (hedge) p.ink(hedge, M.leaf).face(x0, x1, low, low + 1, z - 0.6); continue; }
    p.ink(trim, M.block).box(x0, x1, low, low + 0.18, z - 0.4, z + 0.4, "dlr");
    { const n = max(1, round((x1 - x0) / 8)); p.ink(paint, stuff); for (let i = 1; i < n; i++) box(p, x0 + ((x1 - x0) * i) / n, 0, z, 0.9, low + 0.5, 0.9); }
    if (!hedge) continue;
    if (d < 2) { p.ink(hedge, M.leaf).box(x0 + 0.1, x1 - 0.1, 0, low + 1, z - 1.7, z - 0.5, "d"); continue; }
    const r = rnd(round(x0 * 7) + 99), m = max(1, round((x1 - x0) / 4.2));
    p.ink(hedge, M.leaf);
    for (let i = 0; i < m; i++) p.box(x0 + 0.1 + ((x1 - x0 - 0.2) * i) / m, x0 + 0.1 + ((x1 - x0 - 0.2) * (i + 1)) / m, 0, low + 0.86 + 0.3 * r(), z - 1.62 - 0.16 * r(), z - 0.5, "d");
  }
}

/** Pools, falling water, fountains and stone rails: see water.ts for how to dress them. */
export { FOAM, LIT, SHALLOW, VEIL, WATER, balustrade, fall, fountain, pool, type FountainLook, type PoolLook, type RailLook } from "./water";
/* ---- garages ---- */
export type GarageDoor = { /** Width of the opening: 5 for one car, 9.4 for two. */ w?: number; style?: "panel" | "slat" | "glass" | "carriage"; open?: boolean };
export type GarageLook = {
  /** Height of the openings and the wall between them. */ h?: number; gap?: number;
  /** Shape of the head. Give anything but "flat" a rise. */ arch?: Arch; rise?: number;
  paint?: string; trim?: string; /** Paint of the room behind. */ inside?: string;
  /** How far the room goes back. */ deep?: number;
  /** Draws the wall round the doors as well: left end, right end, top, paint and material. */ wall?: [number, number, number, string, Matter];
  seed?: number;
};
/**
 * A row of garage doors facing +z: x is the middle of the row, y the floor and z the face of the wall. An open door
 * shows a lit room with shelves, tyres and a strip lamp. Put the car itself into the home's layout, its middle 5.8
 * behind the wall. Returns the openings, so you can cut your own wall round them: wall(p, x0, x1, y0, y1, holes, z).
 * An open door costs about 330 triangles close by, a shut one 60 to 190.
 */
export function garage(p: Press, d: Level, x: number, y: number, z: number, row: GarageDoor[], o: GarageLook = {}): Hole[] {
  const { h = 4.6, gap = 1, arch = "flat", rise = arch === "flat" ? 0 : 0.8, paint = C.deep, trim = C.cream, inside = C.sand, deep = 12.4, seed = 1 } = o, fine = d > 1, SET = 0.5;
  let at = x - (row.reduce((n, q) => n + (q.w ?? 5), 0) + gap * (row.length - 1)) / 2;
  const holes = row.map((q) => { const w = q.w ?? 5, g = hole(arch, at + w / 2, w, y, y + h - rise, rise, fine ? 6 : 3); at += w + gap; return g; });
  if (o.wall) { const [x0, x1, top, tint, stuff] = o.wall; p.ink(tint, stuff, { phase: 122 }); if (d) wall(p, x0, x1, y, top, holes, z); else p.face(x0, x1, y, top, z); }
  row.forEach((q, i) => {
    const g = holes[i]!, l = g.x - g.w / 2, r = g.x + g.w / 2, top = y + h, style = q.style ?? "panel", back = z - SET, H = top + 0.5;
    if (!d) return void (q.open ? p.ink(C.amber, M.room, { phase: 9 + i }) : p.ink(paint)).face(l, r, y, top, z + 0.03);
    if (arch === "flat") p.ink(trim).box(l - 0.28, l, y, top + 0.3, z, z + 0.16, "bdr").box(r, r + 0.28, y, top + 0.3, z, z + 0.16, "bdl").box(l, r, top, top + 0.3, z, z + 0.16, "blr"); else hood(p.ink(trim, M.block), g, 0.34, z, z + 0.16, h - rise, fine);
    reveal(p.ink(trim, M.paint, { hollow: 0.08 }), g, back, z, false);
    p.shine(g.x, y, z + 2.6, 7.5, 0.85, 1);
    if (!q.open) return shut(l, r, y, back, style);
    // The room: shelves at the back that shine after dark, bare walls, a swept floor and a strip of light.
    p.shine(g.x, y, z - 4.5, 7.5, 1, 1);
    p.ink(inside, M.room, { phase: (seed * 7 + i * 13) % 60, hollow: 0.05 }).face(l - 0.2, r + 0.2, y, H, z - deep, undefined, [0.3, 0.04]);
    p.ink(C.cream, M.plaster, { phase: 124, hollow: 0.12, glow: 0.3 }).quad(l - 0.2, y, back, l - 0.2, y, z - deep, l - 0.2, H, z - deep, l - 0.2, H, back).quad(r + 0.2, y, z - deep, r + 0.2, y, back, r + 0.2, H, back, r + 0.2, H, z - deep);
    p.ink(C.stone, M.paving).slab(l - 0.2, r + 0.2, z - deep, z, y + 0.03).ink(C.white, M.paint, { glow: 0.2 }).slab(l - 0.2, r + 0.2, z - deep, back, H, true);
    p.ink(C.glow, M.lamp, { phase: 9 }).box(g.x - 0.12, g.x + 0.12, H - 0.16, H - 0.04, z - deep + 1.4, z - 2, "u");
    if (style === "carriage") for (const e of [-1, 1]) p.at(e < 0 ? l : r, y, back + 0.1, e * 1.72, () => leaf(e < 0 ? 0 : -g.w / 2, e < 0 ? g.w / 2 : 0, h - rise - 0.06, -1));
    else { p.ink(style === "glass" ? C.steel : paint, style === "slat" ? M.slat : M.paint).box(l, r, top - 0.62, H, back - 0.2, back - 0.04, "ulr"); if (fine) { p.ink(C.steel, M.iron, { line: 1 }); for (const e of [l + 0.06, r - 0.06]) p.rod(e, H - 0.2, back - 0.2, e, H - 0.2, z - deep + 3, 0.05); } }
    if (!fine) return;
    // Tyres in a pile, and three on the wall above.
    p.ink(C.ink).lathe([[0.62, 0], [0.7, 0.2], [0.62, 0.42], [0.7, 0.62], [0.62, 0.84], [0.7, 1.04], [0.6, 1.26], [0.34, 1.26]], l + 0.75, y, z - deep + 0.85, 9, true);
    for (let k = 0; k < 3; k++) { const X = g.x - 1.3 + k * 1.3; p.ink(C.ink).plate(ring(X, H - 0.95, 0.56, 9), z - deep + 0.05, z - deep + 0.4); p.ink([C.steel, C.brass, C.cream][(k + seed) % 3]!).flat(ring(X, H - 0.95, 0.32, 7), z - deep + 0.42); }
    p.ink([C.crimson, C.teal, C.mustard][(i + seed) % 3]!).box(r - 1.35, r - 0.1, y, y + 1.5, z - deep + 0.1, z - deep + 0.9, "bd"); p.ink(C.ink, M.paint, { line: 1 }); for (const k of [0.45, 0.95]) p.box(r - 1.3, r - 0.15, y + k, y + k + 0.06, z - deep + 0.9, z - deep + 0.93, "blr");
  });
  return holes;

  function ring(X: number, Y: number, R: number, n: number): Pt[] { return Array.from({ length: n }, (_, k) => [X + Math.cos((k / n) * 2 * Math.PI) * R, Y + Math.sin((k / n) * 2 * Math.PI) * R]); }
  /** A door that is down, or a pair of leaves that is shut. */
  function shut(l: number, r: number, y0: number, z0: number, style: GarageDoor["style"]) {
    const w = r - l, top = y0 + h;
    if (style === "carriage") { for (const e of [-1, 1]) p.at((l + r) / 2, y0, z0, 0, () => leaf(e < 0 ? -w / 2 : 0, e < 0 ? 0 : w / 2, h, 1)); return; }
    if (style === "slat") { p.ink(paint, M.slat).face(l, r, y0, top, z0); p.ink(trim).box(l, r, y0, y0 + 0.24, z0, z0 + 0.08, "bdlr"); if (fine) p.ink(C.brass, M.iron).box((l + r) / 2 - 0.3, (l + r) / 2 + 0.3, y0 + 0.62, y0 + 0.74, z0, z0 + 0.12, "b"); return; }
    if (style === "glass") {
      const n = Math.max(3, Math.round(w / 1.25));
      p.ink(C.ink, M.glass, { phase: 66 + (seed % 4) * 35 }).quad(l, y0, z0, r, y0, z0, r, top, z0, l, top, z0, [0, 0, n, 0, n, 4, 0, 4]);
      p.ink(C.steel); for (let k = 0; k <= 4; k++) p.box(l, r, y0 + (k * (h - 0.16)) / 4, y0 + (k * (h - 0.16)) / 4 + 0.16, z0, z0 + 0.07, fine ? "blr" : "budlr");
      if (fine) for (let k = 0; k <= n; k++) { const X = l + 0.06 + (k * (w - 0.12)) / n; p.box(X - 0.06, X + 0.06, y0, top, z0, z0 + 0.06, "bud"); }
      return;
    }
    // Four hinged rows, the third one with windows.
    const n = Math.max(3, Math.round(w / 1.25)), s = (w - 0.2) / n, t = h / 4;
    p.ink(paint).face(l, r, y0, top, z0);
    p.ink(C.deep, M.glass, { phase: 31 + (seed % 5) * 35 }).quad(l + 0.2, y0 + t * 2 + 0.16, z0 + 0.03, r - 0.2, y0 + t * 2 + 0.16, z0 + 0.03, r - 0.2, y0 + t * 3 - 0.16, z0 + 0.03, l + 0.2, y0 + t * 3 - 0.16, z0 + 0.03, [0, 0, n, 0, n, 1, 0, 1]);
    for (let k = 1; k < 4; k++) p.ink(C.ink, M.paint, { line: 0 }).face(l, r, y0 + t * k - 0.03, y0 + t * k + 0.03, z0 + 0.02);
    if (fine) { p.ink(paint); for (const j of [0, 1, 3]) for (let k = 0; k < n; k++) p.box(l + 0.1 + k * s + 0.12, l + 0.1 + (k + 1) * s - 0.12, y0 + t * j + 0.17, y0 + t * (j + 1) - 0.17, z0, z0 + 0.08, "bd"); }
  }
  /** One leaf of an old carriage door: boards, a frame, a cross brace and four small panes. */
  function leaf(a: number, b: number, H: number, front: number) {
    const w = b - a, m = H * 0.6, f = front > 0 ? (z0: number, z1: number) => [z0, z1] as const : (z0: number, z1: number) => [-z1, -z0] as const, skip = front > 0 ? "b" : "f";
    p.ink(paint, M.plank).box(a, b, 0.05, H, -0.07, 0.07, "u");
    const [g0, g1] = f(0.07, 0.1), [b0, b1] = f(0.07, 0.17);
    p.at(0, 0, 0, front > 0 ? 0 : Math.PI, () => { const [q, k] = front > 0 ? [a, b] : [-b, -a]; p.ink(C.deep, M.glass, { phase: 101 }).quad(q + 0.3, m + 0.2, 0.09, k - 0.3, m + 0.2, 0.09, k - 0.3, H - 0.3, 0.09, q + 0.3, H - 0.3, 0.09, [0, 0, 3, 0, 3, 2, 0, 2]); });
    if (!fine) return void g0;
    p.ink(trim).box(a, a + 0.28, 0.05, H, b0, b1, skip + "ud").box(b - 0.28, b, 0.05, H, b0, b1, skip + "ud").box(a + 0.28, b - 0.28, 0.05, 0.4, b0, b1, skip + "dlr").box(a + 0.28, b - 0.28, m - 0.1, m + 0.2, b0, b1, skip + "lr").box(a + 0.28, b - 0.28, H - 0.3, H, b0, b1, skip + "ulr");
    p.rod(a + 0.3, 0.4, (b0 + b1) / 2, b - 0.3, m - 0.1, (b0 + b1) / 2, 0.1);
    p.ink(C.ink, M.iron); for (const v of [0.7, H - 0.9]) p.box(a + w * 0.08, b - w * 0.08, v, v + 0.13, Math.min(b1, b1 + front * 0.05), Math.max(b1, b1 + front * 0.05), skip + "lr"); void g1;
  }
}

/* ---- seats for terraces and lawns ---- */
/** A sun lounger. Its head is at -z and whoever lies on it looks along +z. About 60 triangles. */
export function lounger(p: Press, d: Level, x: number, y: number, z: number, yaw = 0, cloth: string = C.cream, frame: string = C.wood, pillow: string = C.teal) {
  if (!d) return;
  p.at(x, y, z, yaw, () => {
    p.ink(frame, M.plank).box(-0.62, 0.62, 0.34, 0.46, -1.55, 1.6, d > 1 ? "" : "d");
    // A flat part and a back that is propped up.
    p.ink(cloth, M.cloth).box(-0.56, 0.56, 0.46, 0.64, -0.5, 1.54, "db");
    const A = 0.5, B = 1.36, F = -0.5, K = -1.62;
    p.quad(-0.56, A + 0.16, F, 0.56, A + 0.16, F, 0.56, B + 0.1, K, -0.56, B + 0.1, K).quad(0.56, A, F, -0.56, A, F, -0.56, B - 0.08, K, 0.56, B - 0.08, K).quad(-0.56, A, F, -0.56, A + 0.16, F, -0.56, B + 0.1, K, -0.56, B - 0.08, K).quad(0.56, A + 0.16, F, 0.56, A, F, 0.56, B - 0.08, K, 0.56, B + 0.1, K).quad(0.56, B - 0.08, K, -0.56, B - 0.08, K, -0.56, B + 0.1, K, 0.56, B + 0.1, K);
    if (d < 2) return;
    p.ink(pillow, M.cloth).rod(-0.42, 1.36, -1.32, 0.42, 1.36, -1.32, 0.17);
    p.ink(frame); for (const e of [-1, 1]) for (const f of [-1.3, 1.36]) p.box(e * 0.52 - 0.06, e * 0.52 + 0.06, 0, 0.34, f - 0.06, f + 0.06, "ud");
  });
}
export type SofaLook = {
  /** Width of the long sofa at the back. */ w?: number; /** Shorter ones along the sides. */ sides?: "none" | "left" | "right" | "both";
  cloth?: string; base?: string; pillows?: string[]; /** What stands in the middle. */ table?: "wood" | "stone" | "fire" | "none"; people?: number; seed?: number;
};
/** Outdoor sofas round a low table. The long one stands at the back and faces +z. The whole group is w wide and about 5 deep. */
export function sofas(p: Press, d: Level, out: Extras, x: number, y: number, z: number, yaw = 0, o: SofaLook = {}) {
  const { w = 5.4, sides = "left", cloth = C.cream, base = C.wood, pillows = [C.teal, C.mustard, C.rust], table = "wood", people = 0, seed = 1 } = o;
  if (!d) return;
  p.at(x, y, z, yaw, () => {
    const seat = (l: number, k: number) => {
      p.ink(base, M.plank).box(-l / 2, l / 2, 0.1, 0.34, -0.62, 0.62, d > 1 ? "" : "d");
      p.ink(cloth, M.cloth).box(-l / 2, l / 2, 0.34, 0.66, -0.6, 0.66, "db").box(-l / 2, l / 2, 0.34, 1.32, -0.7, -0.34, "d");
      if (d < 2) return;
      p.ink(base).box(-l / 2 - 0.16, -l / 2, 0.1, 0.98, -0.7, 0.66, "").box(l / 2, l / 2 + 0.16, 0.1, 0.98, -0.7, 0.66, "");
      const n = Math.max(1, Math.round(l / 1.7));
      p.ink(C.ink, M.paint, { line: 0 }); for (let i = 1; i < n; i++) p.box(-l / 2 + (i * l) / n - 0.02, -l / 2 + (i * l) / n + 0.02, 0.4, 0.67, -0.33, 0.67, "bdlr");
      for (let i = 0; i < Math.min(3, n + 1); i++) p.at((i - (Math.min(3, n + 1) - 1) / 2) * (l * 0.36), 0.68, -0.2, ((i * 7 + k) % 3 - 1) * 0.22, () => p.ink(pillows[(i + k) % pillows.length]!, M.cloth).box(-0.36, 0.36, 0, 0.62, -0.13, 0.1, "db"));
    };
    p.at(0, 0, -1.7, 0, () => seat(w, 0));
    for (const e of [-1, 1]) if (sides === "both" || sides === (e < 0 ? "left" : "right")) p.at(e * (w / 2 + 0.5), 0, 0.9, -e * Math.PI / 2, () => seat(2.8, 1 + e));
    const T = 0.6;
    if (table === "wood") { p.ink(base, M.plank).box(-1.1, 1.1, T - 0.12, T, 0.2, 1.5, ""); if (d > 1) { p.box(-0.95, -0.8, 0, T - 0.12, 0.3, 1.4, "ud").box(0.8, 0.95, 0, T - 0.12, 0.3, 1.4, "ud"); p.ink(C.brass).lathe([[0.1, 0], [0.24, 0.14], [0.2, 0.34], [0.05, 0.44], [0.02, 0.5]], -0.4, T, 0.8, 7, true); p.ink(C.crimson, M.goods, { line: 1 }).lathe([[0.3, 0], [0.24, 0.16], [0.02, 0.26]], 0.5, T, 0.9, 7, true); } }
    else if (table === "stone") p.ink(C.stone, M.block).lathe([[0.95, 0], [1.05, T], [0.02, T]], 0, 0, 0.9, d > 1 ? 10 : 6, false);
    else if (table === "fire") { p.ink(C.rock, M.block).lathe([[1.0, 0], [1.1, 0.56], [0.82, 0.56], [0.78, 0.4], [0.02, 0.4]], 0, 0, 0.9, d > 1 ? 10 : 6, false); fire(p, 0, 0.4, 0.9, 1.1, 0.95, 5); p.shine(0, 0, 0.9, 7, 1, 2); }
    if (d > 1) for (let i = 0; i < people; i++) person(p, out, (i - (people - 1) / 2) * 1.5, 0.05, -1.55, ((i * 5 + seed) % 3 - 1) * 0.25, seed * 31 + i * 17, 1);
  });
}
export type DiningLook = { /** Chairs along each long side. */ n?: number; top?: string; chairs?: string; cushion?: string; laid?: boolean; /** Share of the chairs that are taken. */ full?: number; round?: boolean; seed?: number };
/** A dining table along x with a chair for everyone: n on each long side, or 2n round a circular table. About 25 triangles a chair. */
export function dining(p: Press, d: Level, out: Extras, x: number, y: number, z: number, yaw = 0, o: DiningLook = {}) {
  const { n = 4, top = C.wood, chairs = C.bark, cushion = C.cream, laid = true, full = 0.4, seed = 1 } = o, l = n * 1.35 + 0.5, R = Math.max(1.2, n * 0.52), rest = rnd(seed * 7 + 3), T = 1.16;
  if (!d) return;
  const chair = (X: number, Z: number, turn: number, taken: boolean) => p.at(X, 0, Z, turn, () => {
    p.ink(chairs).box(-0.42, 0.42, 0.5, 0.62, -0.42, 0.42, d > 1 ? "" : "d").box(-0.42, 0.42, 0.62, 1.52, -0.44, -0.34, "d");
    if (d < 2) return;
    p.box(-0.42, -0.33, 0, 0.5, -0.42, 0.42, "ud").box(0.33, 0.42, 0, 0.5, -0.42, 0.42, "ud");
    p.ink(cushion, M.cloth).box(-0.36, 0.36, 0.62, 0.7, -0.32, 0.4, "db");
    if (taken) person(p, out, 0, 0.04, 0.02, 0, Math.floor(rest() * 900) + seed, 1);
  });
  p.at(x, y, z, yaw, () => {
    if (o.round) p.ink(top, M.plank).lathe([[R, T - 0.1], [R, T], [0.02, T]], 0, 0, 0, d > 1 ? 14 : 8, false).ink(chairs).lathe([[0.5, 0], [0.14, 0.2], [0.14, T - 0.1]], 0, 0, 0, 6, true);
    else { p.ink(top, M.plank).box(-l / 2, l / 2, T - 0.12, T, -0.8, 0.8, ""); if (d > 1) for (const e of [-1, 1]) p.box(e * (l / 2 - 0.5) - 0.08, e * (l / 2 - 0.5) + 0.08, 0, T - 0.12, -0.6, 0.6, "ud"); }
    const seats: [number, number, number][] = o.round ? Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 2 * Math.PI; return [Math.sin(a) * (R + 0.55), Math.cos(a) * (R + 0.55), a + Math.PI]; }) : Array.from({ length: n * 2 }, (_, i) => { const e = i % 2 ? 1 : -1; return [(Math.floor(i / 2) - (n - 1) / 2) * 1.35, e * 1.35, e > 0 ? Math.PI : 0]; });
    for (const [X, Z, a] of seats) { chair(X, Z, a, rest() < full); if (d > 1 && laid) { const k = o.round ? (R - 0.4) / (R + 0.55) : 1; p.ink(rest() < 0.5 ? C.white : C.sand).lathe([[0.27, 0], [0.27, 0.04], [0.02, 0.05]], X * k, T, o.round ? Z * k : Math.sign(Z) * 0.45, 8, false); } }
    if (d > 1 && laid) { p.ink(C.copper).lathe([[0.16, 0], [0.26, 0.2], [0.12, 0.46], [0.18, 0.56]], 0, T, 0, 7, true); p.ink(C.leaf, M.leaf).lathe([[0.1, 0.5], [0.42, 0.8], [0.3, 1.15], [0.02, 1.25]], 0, T, 0, 7, true); if (!o.round) for (const e of [-1, 1]) p.ink([C.orange, C.crimson][e > 0 ? 1 : 0]!, M.goods, { phase: 20, line: 1 }).lathe([[0.32, 0], [0.24, 0.16], [0.02, 0.28]], e * l * 0.27, T, 0, 7, true); }
  });
}

/** Glass walls with rooms behind them, hedges, topiary and pots: see rooms.ts. `inside` draws only the room, for openings you cut yourself. */
export { LIT_PANES, boulder, boxBall, glassWall, hedge, inside, picture, pottedPlant, sofa, timber, topiary, type GlassLook, type HedgeLook, type RoomKind, type RoomLook } from "./rooms";
/** Roofs of barrel tiles in terracotta or green glaze, chimneys with a tiled hat, and painted wall tiles: see tiles.ts. */
export { GREEN_GLAZE, TERRACOTTA, barrelRoof, hatChimney, pantiles, tilework, type BarrelLook, type TilePaint } from "./tiles";

/** A thick wall with deep windows, shutters, bars, carved doors and open arches cut through it, and iron balconies: see openings.ts. */
export { cutWall, ironBalcony, type Opening, type WallLook } from "./openings";

/* ---- tiled roofs and field stone ---- */
/** Barrel tiles as they come out of the kiln, no two alike. */
export const TILES = [seen("#c9673f"), seen("#b5502f"), seen("#d58752"), seen("#c05a38"), seen("#cc7444")];
const GUTTER = seen("#8a3d28");
/** One slope of barrel tiles that looks along +z. a and b are the ends of the eave, c and e the right and the left end of the upper edge. */
export function tileSlope(p: Press, a: V3, b: V3, c: V3, e: V3, d: Level, seed = 1, paints: string[] = TILES) {
  const r = rnd(round(seed * 19) + 7), [x0, y0, z0] = a, x1 = b[0], y1 = c[1], z1 = c[2], L = hypot(y1 - y0, z1 - z0), ny = (z0 - z1) / L, nz = (y1 - y0) / L, fine = d > 1;
  p.ink(d ? GUTTER : paints[0]!); sheet(p, a, b, c, e);
  if (!d) return;
  const n = max(1, round((x1 - x0) / (fine ? 0.86 : 1.8))), step = (x1 - x0) / n, w = step * 0.37, h = fine ? 0.2 : 0.3, at = (t: number, up: number): [number, number] => [y0 + (y1 - y0) * t + ny * up, z0 + (z1 - z0) * t + nz * up];
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * step, t = min(1, e[0] > x0 ? (x - x0) / (e[0] - x0) : 1, c[0] < x1 ? (x1 - x) / (x1 - c[0]) : 1), s = r() * 4, q = s + (t * L) / 1.15;
    if (t < 0.05) continue;
    const [ay, az] = at(0, 0), [by, bz] = at(0, h), [cy, cz] = at(t, h), [ey, ez] = at(t, 0), uv = [s, 0, s, 0, q, 0, q, 0];
    p.ink(paints[floor(r() * paints.length)]!, M.ring, { line: 0 }).quad(x - w, ay, az, x, by, bz, x, cy, cz, x - w, ey, ez, uv).quad(x, by, bz, x + w, ay, az, x + w, ey, ez, x, cy, cz, uv);
    if (fine) p.ink(C.ink, M.paint, { line: 0 }).flat([[x - w, y0], [x + w, y0], [x, y0 + h * ny]], z0 + 0.02);
  }
}
export type TileLook = {
  /** How far the ends of the ridge stand back from the eaves. 0 is a gable. */ hip?: number; /** Paint and material of the wall under a gable. */ gable?: [string, Matter];
  trim?: string; /** Beam ends under the two long eaves. */ rafters?: boolean; paints?: string[]; seed?: number;
};
/** A low roof of barrel tiles with its ridge along x. The eaves are at y, over walls 2hw wide and 2hd deep. Returns the height of the ridge. */
export function tiled(p: Press, hw: number, hd: number, y: number, rise: number, over: number, d: Level, o: TileLook = {}) {
  const { hip = 0, gable, trim = C.bark, rafters = false, paints = TILES, seed = 1 } = o, k = rise / hd, X = hw + over, Z = hd + over, low = y - over * k, top = y + rise, r = hip ? max(0, X - hip) : X, t = 0.14;
  for (const [i, yaw] of [0, PI].entries()) p.at(0, 0, 0, yaw, () => tileSlope(p, [-X, low, Z], [X, low, Z], [r, top, 0], [-r, top, 0], d, seed + i * 5, paints));
  if (hip) for (const [i, yaw] of [PI / 2, -PI / 2].entries()) p.at(0, 0, 0, yaw, () => tileSlope(p, [-Z, low, X], [Z, low, X], [0, top, r], [0, top, r], d, seed + 2 + i * 5, paints));
  else if (gable) for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => { const g = 2.3; p.ink(...gable).quad(-hd, y, hw, hd, y, hw, 0, top - 0.05, hw, 0, top - 0.05, hw, [-hd * g, y * g, hd * g, y * g, 0, top * g, 0, top * g]); });
  if (!d) return top;
  // Boards under the overhang, a gutter, and round tiles along every edge.
  p.ink(C.pale, M.plank); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => sheet(p, [X, low - t, Z], [-X, low - t, Z], [-r, top - t, 0], [r, top - t, 0]));
  if (hip) for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => p.quad(Z, low - t, X, -Z, low - t, X, 0, top - t, r, 0, top - t, r));
  p.ink(trim); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { p.box(-X, X, low - 0.22, low, Z - 0.08, Z + 0.03, "bu"); if (rafters && d > 1) { const n = round((2 * X) / 1.5); for (let i = 0; i < n; i++) { const x = -X + ((i + 0.5) * 2 * X) / n; p.box(x - 0.11, x + 0.11, low - 0.4, low - 0.14, hd - 0.1, Z - 0.16, "bu"); } } });
  if (hip) for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => p.box(-Z, Z, low - 0.22, low, X - 0.08, X + 0.03, "bu"));
  p.ink(paints[2] ?? paints[0]!, M.paint); if (r > 0.1) p.rod(-r, top + 0.1, 0, r, top + 0.1, 0, 0.22);
  for (const e of [-1, 1]) for (const f of [-1, 1]) if (hip || d > 1) p.rod(e * X, low + 0.1, f * Z, e * r, top + 0.1, 0, hip ? 0.2 : 0.17);
  return top;
}
/** A wall of rough field stones, cut like wall() from ../press. Choose the paint first: p.ink(paint, M.crag, { phase }), with a phase of 0, 19, 56 or 75 for stones of good size. A larger k makes them smaller. */
export function rubble(p: Press, x0: number, x1: number, y0: number, y1: number, holes: Hole[] = [], z = 0, k = 3) {
  const piece = (a: number, b: number, c: number, e: number) => {
    if (b - a < 1e-3 || e - c < 1e-3) return;
    const n = ceil((b - a) / 16);
    for (let i = 0; i < n; i++) { const u = a + ((b - a) * i) / n, v = a + ((b - a) * (i + 1)) / n; p.quad(u, c, z, v, c, z, v, e, z, u, e, z, [u * k, c * k, v * k, c * k, v * k, e * k, u * k, e * k]); }
  };
  let at = x0;
  for (const h of holes) {
    const l = h.x - h.w / 2, r = h.x + h.w / 2;
    piece(at, l, y0, y1); piece(l, r, y0, h.foot);
    for (let i = 0; i + 1 < h.head.length; i++) { const [a, b] = h.head[i]!, [c, e] = h.head[i + 1]!; p.quad(a, b, z, c, e, z, c, y1, z, a, y1, z, [a * k, b * k, c * k, e * k, c * k, y1 * k, a * k, y1 * k]); }
    at = r;
  }
  piece(at, x1, y0, y1);
}

/* ---- pots and lamps on walls ---- */
/** A pot of flowers, about 1.4 high at size 1. 90 triangles. */
export function flowerPot(p: Press, x: number, y: number, z: number, size: number, d: Level, pot: string = C.clay, hue: Vine = "crimson", seed = 1) {
  if (!d) return;
  p.ink(pot).lathe([[0.26 * size, 0], [0.4 * size, 0.52 * size], [0.45 * size, 0.54 * size], [0.42 * size, 0.66 * size]], x, y, z, d > 1 ? 7 : 4, true);
  p.ink(LEAF, M.leaf, { line: 1 }).lathe([[0.3 * size, 0.6 * size], [0.52 * size, 0.84 * size], [0.36 * size, 1.12 * size], [0.03, 1.2 * size]], x, y, z, d > 1 ? 6 : 4, false, seed);
  if (d > 1) for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed, up = i % 2 ? 0.92 : 1.12; p.ink(VINES[hue][i % 3 ? 1 : 2], M.leaf, { line: 1 }); tuft(p, x + sin(a) * 0.34 * size, y + up * size, z + cos(a) * 0.34 * size, [sin(a), 0.8, cos(a)], 0.27 * size, seed * 7 + i, 6, 0.6); }
}
/** A small pot that hangs on a wall at z, as in the courts of Cordoba. 30 triangles. */
export function wallPot(p: Press, x: number, y: number, z: number, pot: string = C.teal, hue: Vine = "crimson", seed = 1) {
  p.ink(pot).lathe([[0.03, -0.42], [0.24, -0.26], [0.32, 0.08]], x, y, z + 0.03, 4, false, -PI / 2, PI);
  p.ink(LEAFY, M.leaf, { line: 1 }); tuft(p, x, y + 0.2, z + 0.16, [0.3, 0.5, 1], 0.46, seed * 11 + 5, 8, 0.6);
  p.ink(VINES[hue][seed % 2 ? 1 : 2], M.leaf, { line: 1 }); tuft(p, x + 0.1, y + 0.34, z + 0.3, [0.2, 0.5, 1], 0.3, seed * 5 + 3, 8, 0.62); tuft(p, x - 0.16, y + 0.12, z + 0.36, [-0.3, 0.2, 1], 0.24, seed * 3 + 1, 6, 0.62);
}
/** An iron lamp on a wall at z. Add p.shine yourself where its light should fall. 36 triangles. */
export function wallLamp(p: Press, x: number, y: number, z: number, d: Level, size = 1, glass: string = C.glow, iron: string = C.ink) {
  if (!d) return;
  p.ink(iron, M.iron, { line: 1 }).box(x - 0.05, x + 0.05, y + 0.3 * size, y + 0.4 * size, z, z + 0.62 * size, "b");
  p.ink(glass, M.lamp, { phase: 9 }).lathe([[0.12 * size, -0.42 * size], [0.24 * size, 0.12 * size]], x, y, z + 0.5 * size, 4, false, PI / 4);
  p.ink(iron, M.iron, { line: 1 }).lathe([[0.32 * size, 0.1 * size], [0.04, 0.34 * size]], x, y, z + 0.5 * size, 4, false, PI / 4).lathe([[0.02, -0.56 * size], [0.14 * size, -0.42 * size]], x, y, z + 0.5 * size, 4, false, PI / 4);
}

// --- add new parts above this line ---
