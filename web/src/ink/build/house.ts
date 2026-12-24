import { seen } from "../palette";
import { towerTiers, type Side } from "@/lib/city/massing";
import { M, Press, archLine, hole, hood, reveal, wall, type Matter, type Pt } from "./press";
import { MURALS, mural } from "./murals";
import { GROUND, PAINTS, STOREY, facade, garden, iron, jharoka, lime, look, panesOn, rnd, type Extras, type Look, type Named } from "./facade";

const s = seen;
const slate = s("#3f6f74"), rose = s("#c05a48"), roofing = s("#c79a80"), tank = s("#3d6f8c"), copper = s("#4f9a8a");

/** 2 close by, 1 across the street, 0 on the skyline. */
export type Level = 0 | 1 | 2;

/** A dome with a drum and a finial. */
export function dome(p: Press, x: number, y: number, z: number, r: number, paint: string, trim: string, level: Level, ribs = false) {
  if (!level) {
    p.ink(trim).lathe([[r * 0.98, 0], [r * 0.98, r * 0.5]], x, y, z, 7);
    p.ink(paint).lathe([[r * 0.96, r * 0.5], [r * 1.05, r * 0.9], [r * 0.78, r * 1.4], [r * 0.1, r * 1.8], [0.02, r * 2.5]], x, y, z, 7);
    return;
  }
  const n = level > 1 ? 14 : 10;
  p.ink(trim).lathe([[r * 1.06, 0], [r * 1.06, r * 0.16], [r * 0.94, r * 0.2], [r * 0.94, r * 0.42], [r * 1.02, r * 0.5]], x, y, z, n, false);
  p.ink(paint, ribs ? M.ring : M.paint, ribs ? { phase: 1 } : undefined).lathe([[r * 0.96, r * 0.5], [r * 1.07, r * 0.78], [r * 1.0, r * 1.12], [r * 0.76, r * 1.42], [r * 0.42, r * 1.62], [r * 0.14, r * 1.76], [r * 0.05, r * 1.9]], x, y, z, n, true);
  p.ink(s("#e6b04f")).lathe([[r * 0.05, r * 1.86], [r * 0.12, r * 1.96], [r * 0.04, r * 2.06], [r * 0.07, r * 2.14], [0.01, r * 2.5]], x, y, z, 6);
}

/** Roof pavilion: four or more posts, a wide eave and a small dome. */
export function chhatri(p: Press, x: number, y: number, z: number, r: number, k: { wall: string; trim: string }, paint: string, level: Level, posts = 4) {
  const h = r * 1.75, fine = level > 1;
  if (!level) {
    // On the skyline: a dark waist under a pointed cap.
    p.ink(k.trim, M.paint, { hollow: 0.5 }).lathe([[r * 0.85, 0], [r * 0.85, h]], x, y, z, 3, false);
    p.ink(paint).lathe([[r * 1.45, h - r * 0.1], [r * 0.85, h + r * 0.8], [r * 0.04, h + r * 1.7]], x, y, z, 5);
    return;
  }
  if (!fine) {
    // Across the street: a dark waist, a wide eave and a small dome.
    p.ink(k.trim, M.paint, { hollow: 0.5 }).lathe([[r * 0.85, 0], [r * 0.85, h]], x, y, z, 4, false, Math.PI / 4);
    p.ink(paint).lathe([[r * 1.5, h - r * 0.1], [r * 0.96, h + r * 0.4], [r * 0.82, h + r * 0.98], [r * 0.1, h + r * 1.42], [r * 0.03, h + r * 1.9]], x, y, z, 6);
    return;
  }
  p.ink(k.trim).lathe([[r * 1.16, 0], [r * 1.16, r * 0.22], [r * 1.02, r * 0.26]], x, y, z, fine ? 8 : 4, false, Math.PI / (fine ? 8 : 4));
  p.ink(k.wall);
  for (let i = 0; i < posts; i++) {
    const a = ((i + 0.5) / posts) * Math.PI * 2, X = x + Math.sin(a) * r * 0.92, Z = z + Math.cos(a) * r * 0.92;
    if (fine) p.lathe([[r * 0.13, r * 0.24], [r * 0.09, r * 0.4], [r * 0.09, h - r * 0.25], [r * 0.15, h]], X, y, Z, 6, false);
    else p.rod(X, y + r * 0.2, Z, X, y + h, Z, r * 0.09);
  }
  p.ink(k.trim, M.paint, { hollow: 0.5 }).lathe([[r * 0.2, h - 0.02], [r * 1.5, h - r * 0.12]], x, y, z, 8, false);
  p.ink(k.trim).lathe([[r * 1.5, h - r * 0.12], [r * 1.02, h + r * 0.2], [r * 0.92, h + r * 0.34]], x, y, z, 8, false);
  p.ink(paint).lathe([[r * 0.9, h + r * 0.34], [r * 0.98, h + r * 0.6], [r * 0.82, h + r * 0.98], [r * 0.46, h + r * 1.26], [r * 0.1, h + r * 1.42], [r * 0.03, h + r * 1.9]], x, y, z, fine ? 10 : 6);
}

/** Eight-sided corner tower with a lantern top. */
export function turret(p: Press, x: number, z: number, r: number, from: number, to: number, k: Look, paint: string, level: Level) {
  p.ink(k.wall, k.stuff).lathe([[r, from], [r, to]], x, 0, z, [4, 6, 8][level]!, false, level ? Math.PI / 8 : 0);
  if (level < 2) return chhatri(p, x, to, z, r, k, paint, level);
  p.ink(k.trim);
  for (let y = from + STOREY; y < to - 1; y += STOREY) p.lathe([[r, y - 0.16], [r + 0.2, y - 0.12], [r + 0.2, y + 0.1], [r, y + 0.16]], x, 0, z, 8, false, Math.PI / 8);
  for (let y = from + 1.1; y < to - 2; y += STOREY) for (let i = 0; i < 8; i += 2) {
    const a = (i / 8) * Math.PI * 2;
    p.at(x, y, z, a, () => p.ink(k.wood, M.glass, { phase: (i * 37 + y * 11) & 255 }).quad(-r * 0.2, 0, r * 0.94, r * 0.2, 0, r * 0.94, r * 0.2, 2.2, r * 0.94, -r * 0.2, 2.2, r * 0.94, [0, 0, 1, 0, 1, 3, 0, 3]));
  }
  p.ink(k.trim).lathe([[r, to - 0.3], [r * 1.35, to], [r * 1.35, to + 0.22], [r, to + 0.3]], x, 0, z, 8, false, Math.PI / 8);
  chhatri(p, x, to + 0.25, z, r * 0.92, k, paint, 2, 8);
}

/** What people keep on a flat roof. */
function rooftop(p: Press, w: number, d: number, y: number, k: Look, seed: number, fine: boolean) {
  const r = rnd(seed + 40), X = () => (r() - 0.5) * (w - 4.5), Z = () => (r() - 0.5) * (d - 5);
  // Stair hut.
  const hx = X() * 0.7, hz = -Math.abs(Z()) * 0.6;
  p.ink(k.wall, k.stuff).box(hx - 1.6, hx + 1.6, y, y + 2.9, hz - 1.4, hz + 1.4, "d");
  p.ink(k.trim).box(hx - 1.85, hx + 1.85, y + 2.9, y + 3.12, hz - 1.65, hz + 1.65, "");
  if (!fine) return;
  p.ink(k.wood, M.plank).box(hx - 0.5, hx + 0.5, y, y + 2.1, hz + 1.36, hz + 1.44, "b");
  // Water tanks on a stand.
  for (let i = 0; i < 1 + Math.floor(r() * 2); i++) {
    const x = X(), z = Z(), c = r() < 0.5 ? tank : s("#2f3438");
    p.ink(iron, M.iron);
    for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) p.box(x + a - 0.05, x + a + 0.05, y, y + 1.1, z + b - 0.05, z + b + 0.05, "du");
    p.box(x - 0.8, x + 0.8, y + 1.1, y + 1.2, z - 0.8, z + 0.8, "");
    p.ink(c).lathe([[0.72, 1.2], [0.76, 1.4], [0.72, 1.6], [0.76, 1.8], [0.72, 2.2], [0.4, 2.5], [0.2, 2.6]], x, y, z, 10);
  }
  // A washing line.
  if (r() < 0.7) {
    const z = Z(), l = -w * 0.32, q = w * 0.32, n = 6;
    p.ink(iron, M.iron).rod(l, y, z, l, y + 2.2, z, 0.05).rod(q, y, z, q, y + 2.2, z, 0.05).rod(l, y + 2.1, z, q, y + 2.1, z, 0.015);
    for (let i = 0; i < n; i++) if (r() < 0.8) {
      const a = l + ((q - l) * (i + 0.15)) / n, b = a + 0.9 + r() * 0.5, h = 0.8 + r() * 0.7, c = [PAINTS.cloth[Math.floor(r() * 8)]!, s("#f5e3bf")][i % 2]!;
      p.ink(c, M.cloth).quad(a, y + 2.1 - h, z + 0.12, b, y + 2.1 - h, z - 0.05, b, y + 2.1, z, a, y + 2.1, z, [0, 0, 2, 0, 2, 1, 0, 1]);
      p.quad(b, y + 2.1 - h, z - 0.05, a, y + 2.1 - h, z + 0.12, a, y + 2.1, z, b, y + 2.1, z, [0, 0, 2, 0, 2, 1, 0, 1]);
    }
  }
  // Dish, rope bed, plants.
  const x = X(), z = Z();
  p.at(x, y, z, r() * 6, () => p.ink(s("#e6dcc4")).lathe([[0.05, 0], [0.45, 0.12], [0.72, 0.36]], 0, 1.0, 0, 9).ink(iron, M.iron).rod(0, 0, 0, 0, 1, 0, 0.05));
  if (r() < 0.6) { const a = X(), b = Z(); p.ink(s("#c79a5a"), M.jali, { phase: 10 }).box(a - 1.3, a + 1.3, y + 0.5, y + 0.6, b - 0.6, b + 0.6, ""); }
  for (let i = 0; i < 3; i++) { const a = X(), b = Z(), h = 0.5 + r() * 0.5; p.ink(s("#b8593f")).lathe([[0.18, 0], [0.26, 0.4]], a, y, b, 7);
    // Three soft cushions of leaves, never one hard ball.
    for (let j = 0; j < 3; j++) { const q = h * (0.74 - j * 0.12), t = r() * 6.28, o = j ? h * 0.42 : 0; p.ink([s("#6f8a3a"), s("#4c6e35"), s("#93994a")][(i + j) % 3]!, M.leaf, { hollow: 0.08 }).lathe([[0.02, -0.5 * q], [0.76 * q, -0.24 * q], [q, 0.2 * q], [0.72 * q, 0.66 * q], [0.02, 0.86 * q]], a + Math.sin(t) * o, y + 0.44 + h * (0.42 + j * 0.34), b + Math.cos(t) * o, 6, true, t); }
  }
}

export type Plot = { w: number; d: number; storeys: number; look: Look; seed: number; sides: { front: Side; back: Side; left: Side; right: Side }; detail: 0 | 1 | 2; corner?: -1 | 0 | 1 | 2; bare?: boolean; /** Storeys of the lower neighbour that hides the foot of a side wall. */ over?: { left: number; right: number } };
/** A whole house on its plot. The front faces +z. */
export function house(p: Press, o: Plot, out: Extras) {
  const { w, d, storeys, look: k, seed, sides, detail, corner = 0 } = o, H = GROUND + storeys * STOREY, fine = detail > 1;
  const side = (kind: Side, width: number, x: number, z: number, yaw: number, n: number) => {
    if (kind === "none") return;
    p.at(x, 0, z, yaw, () => {
      if (kind === "wall") {
        p.ink(k.wall, k.stuff).face(-width / 2, width / 2, 0, H + 0.9, 0);
        // Painted adverts, high on whatever part of the wall shows, near the street end.
        const hides = n === 2 ? o.over?.right : n === 3 ? o.over?.left : 0, foot = hides ? GROUND + hides * STOREY + 1.1 : 4.4, free = H + 0.5 - foot;
        const mw = Math.min(width - 0.8, 11.5), mh = Math.min(free, mw * 1.35), pick = (seed * 7 + n * 5) % 11;
        if (detail && pick < 9 && mw > 4.8 && mh > mw * 0.62) mural(p, (n === 2 ? -1 : n === 3 ? 1 : 0) * Math.max(0, width / 2 - mw / 2 - 1.2), H + 0.5 - mh, mw, mh, (seed + n) % MURALS + ((seed >> 4) & 7) * MURALS, out);
        else if (fine && pick < 9 && width > 9 && storeys > 2 && !hides) { const [X, Y, Z] = p.spot(0, H - 4.6, 0.05); out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 8, h: 5.4, cell: 64 + ((seed >> 2) & 7) }); }
      } else facade(p, width, { look: k, storeys, seed: seed + n * 7, street: kind === "street", detail, main: n === 0 }, out);
    });
  };
  side(sides.front, w, 0, d / 2, 0, 0);
  side(sides.back, w, 0, -d / 2, Math.PI, 1);
  side(sides.right, d, w / 2, 0, Math.PI / 2, 2);
  side(sides.left, d, -w / 2, 0, -Math.PI / 2, 3);
  p.ink(roofing, M.roof).slab(-w / 2, w / 2, -d / 2, d / 2, H + 0.05);
  if (!o.bare) rooftop(p, w, d, H + 0.05, k, seed, fine);
  const paint = [copper, rose, lime, slate][seed % 4]!;
  if (corner) for (const e of corner === 2 ? [-1, 1] : [corner]) turret(p, (e * w) / 2, d / 2, 1.75, 0, H + 1.6, k, paint, detail);
  else if (k.crown === "rail" && seed % 3 !== 1) {
    const n = w > 18 ? 2 : 1;
    for (let i = 0; i < n; i++) chhatri(p, n === 1 ? 0 : (i ? 1 : -1) * (w / 2 - 2.1), H + 0.05, d / 2 - 2.1, 1.35, k, paint, detail);
  }
}

/** The drawn version of a tower wall. */
const stackOn = (stuff: Matter): Matter => (stuff === M.plaster ? M.stackPlaster : stuff === M.block ? M.stackBlock : M.stack);
/** One side of a tower: tall arched recesses stacked in belts, with drawn windows inside them. */
function climb(p: Press, W: number, D: number, y: number, storeys: number, kind: string, k: Look, seed: number, detail: 0 | 1 | 2, face: boolean) {
  const arch = kind === "loft" ? "cusp" : kind === "deco" ? "flat" : kind === "prism" ? "point" : "ogee";
  const each = kind === "prism" ? storeys : kind === "deco" ? 7 : 5, belts = Math.max(1, Math.round(storeys / each)), wide = W * 2;
  const n = Math.max(1, Math.round(wide / (kind === "prism" ? 7.4 : kind === "deco" ? 5.4 : 8.6))), pitch = wide / n, w = pitch * (kind === "deco" ? 0.62 : 0.68), deep = 1.15;
  const style = kind === "deco" || kind === "prism" ? 3 : kind === "loft" ? 1 : 0, shape = ["ogee", "cusp", "flat", "point"].indexOf(arch);
  const near = detail > 1, pieces = Math.ceil(wide / 17);
  let from = 0;
  for (let b = 0; b < belts; b++) {
    const to = Math.round(((b + 1) * storeys) / belts), s0 = y + from * STOREY, s1 = y + to * STOREY, tall = s1 - s0;
    if (!near) {
      // One sheet for the whole stack. The shader carves the arches and lights them.
      p.ink(k.wall, stackOn(k.stuff), { phase: shape + ((n - 1) << 2) + (((seed + b * 3) & 7) << 5), hollow: (to - from) / 255, line: Math.round(pitch * 20) });
      for (let i = 0; i < pieces; i++) {
        const a = i / pieces, c = (i + 1) / pieces;
        p.quad(-W + wide * a, s0, D, -W + wide * c, s0, D, -W + wide * c, s1, D, -W + wide * a, s1, D, [n * a, to - from, n * c, to - from, n * c, 0, n * a, 0]);
      }
      p.ink(k.trim);
      if (detail) p.box(-W - 0.2, W + 0.2, s1 - 0.22, s1 + 0.22, D - 0.2, D + 0.75, "bu").quad(-W - 0.2, s1 + 0.22, D + 0.75, W + 0.2, s1 + 0.22, D + 0.75, W, s1 + 0.3, D, -W, s1 + 0.3, D);
      else p.quad(-W - 0.75, s1 - 0.24, D + 0.75, W + 0.75, s1 - 0.24, D + 0.75, W, s1 + 0.4, D, -W, s1 + 0.4, D);
      if (detail && face && kind !== "deco" && kind !== "prism" && b < belts - 1) {
        const w0 = pitch * 0.68, bays = kind === "loft" || n < 3 ? [n >> 1] : [0, n - 1];
        for (const j of bays) jharoka(p, -W + (j + 0.5) * pitch, s0 + STOREY * 1.1, w0 * 0.86, STOREY, 1.5, k.wood, k.trim, seed + b, false);
      }
      from = to;
      continue;
    }
    const rise = arch === "flat" ? 0 : Math.min(tall * 0.42, w * (arch === "cusp" ? 0.62 : 0.86)), top = s1 - 1.5;
    const holes = Array.from({ length: n }, (_, j) => hole(arch, -W + (j + 0.5) * pitch, w, s0 + 0.5, top - rise, rise, 5));
    // Windows sit deep inside each recess.
    const m = Math.max(1, Math.round(w / 2.3));
    p.ink(kind === "prism" ? s("#3a7f86") : k.wall, kind === "prism" ? M.panesBlock : panesOn(k.stuff), { phase: style + (((seed + b * 7) % 31) << 3), hollow: 0.12 });
    for (const h of holes) p.quad(h.x - w / 2, s0 + 0.3, D - deep, h.x + w / 2, s0 + 0.3, D - deep, h.x + w / 2, top + 0.1, D - deep, h.x - w / 2, top + 0.1, D - deep, [0, 0.07, m, 0.07, m, (top + 0.1 - s0) / STOREY, 0, (top + 0.1 - s0) / STOREY]);
    p.ink(k.wall, k.stuff);
    wall(p, -W, W, s0, s1, holes, D);
    p.ink(k.wall, k.stuff, { hollow: 0.16 });
    for (const h of holes) reveal(p, h, D - deep, D);
    for (const h of holes) if (arch !== "flat") hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), h, 0.5, D, D + 0.16, 0, true);
    // Slits climb the piers between the arches.
    if (n > 1) {
      p.ink(k.wood, M.glass, { phase: (seed + b * 31) & 255 });
      for (let j = 1; j < n; j++) for (let f = from + 1; f < to - 1; f += 2) { const x = -W + j * pitch, q = y + f * STOREY; p.quad(x - 0.32, q, D + 0.03, x + 0.32, q, D + 0.03, x + 0.32, q + 2.6, D + 0.03, x - 0.32, q + 2.6, D + 0.03, [0, 0, 1, 0, 1, 3, 0, 3]); }
    }
    // A pierced belt and a ledge close each stack.
    p.ink(k.band, M.jali, { phase: 60 }).box(-W, W, s1 - 0.95, s1 - 0.2, D, D + 0.1, "bud");
    p.ink(k.trim).box(-W - 0.2, W + 0.2, s1 - 0.22, s1 + 0.22, D - 0.2, D + 0.75, "b");
    if (face && kind !== "deco" && kind !== "prism" && b < belts - 1) for (const h of kind === "loft" ? [holes[n >> 1]!] : n > 2 ? [holes[0]!, holes[n - 1]!] : [holes[n >> 1]!]) jharoka(p, h.x, s0 + STOREY * 1.1, w * 0.86, STOREY, 1.5, k.wood, k.trim, seed + b, false);
    from = to;
  }
  if (kind === "deco") {
    // Fins run the whole height and break the skyline.
    p.ink(k.trim);
    for (let j = 0; j <= n; j += detail ? 1 : 2) { const x = Math.max(-W + 0.4, Math.min(W - 0.4, -W + j * pitch)); p.box(x - 0.4, x + 0.4, y, y + storeys * STOREY + 2.4, D, D + 0.9, detail ? "bd" : "bdu"); }
  }
}

/** A tower behind the street wall. Each kind has its own silhouette. */
export function tower(p: Press, kind: string, w: number, d: number, y0: number, storeys: number, seed: number, detail: 0 | 1 | 2, flat = false) {
  const fine = detail > 1, r = rnd(seed + 3), tiers = towerTiers(storeys);
  const name: Named = kind === "gothic" ? "brick" : kind === "deco" ? "deco" : kind === "slab" ? "studio" : kind === "loft" ? "haveli" : "mall";
  const k = look(name, seed), dark = s("#5d4238");
  let y = y0;
  tiers.forEach((t, i) => {
    const hw = (w * t.scale) / 2, hd = (d * t.scale) / 2, H = t.storeys * STOREY, top = y + H;
    for (const [W, D, yaw] of [[hw, hd, 0], [hd, hw, Math.PI / 2], [hw, hd, Math.PI], [hd, hw, -Math.PI / 2]] as const)
      p.at(0, 0, 0, yaw, () => {
        const face = yaw === 0 || yaw === Math.PI;
        if (kind !== "slab") return climb(p, W, D, y, t.storeys, kind, k, seed + i * 5, detail, face);
        // The garden tower: open floors, deep ledges and planting.
        const n = Math.max(2, Math.round((2 * W) / 3.6));
        p.ink(k.wall, M.panes, { phase: 3 + (((seed + i * 5) % 31) << 3) }).quad(-W, y, D, W, y, D, W, top, D, -W, top, D, [0, 0, n, 0, n, t.storeys, 0, t.storeys]);
        p.ink(k.trim);
        if (detail) for (let f = 1; f < t.storeys; f++) p.box(-W, W, y + f * STOREY - 0.3, y + f * STOREY + 0.5, D, D + 1.3, detail > 1 ? "b" : "bu");
        else for (let f = 2; f < t.storeys; f += 2) p.quad(-W, y + f * STOREY - 0.4, D + 1.3, W, y + f * STOREY - 0.4, D + 1.3, W, y + f * STOREY + 0.8, D, -W, y + f * STOREY + 0.8, D);
        p.ink(k.wall, k.stuff);
        for (const e of [-1, 1]) p.box(e < 0 ? -W : W - 1.5, e < 0 ? -W + 1.5 : W, y, top, D, D + 1.5, "bd");
        if (fine) for (let f = 1; f < t.storeys; f++) if ((f + seed) % 3 === 0) p.at(0, 0, D + 1.1, 0, () => garden(p, 2 * W * 0.7, y + f * STOREY + 0.5, seed + f));
      });
    p.ink(roofing, M.roof).slab(-hw, hw, -hd, hd, top + 0.02);
    p.ink(k.trim).course(hw, hd, top - 0.35, top + 0.15, 0.95);
    p.ink(k.wall, k.stuff === M.brick ? M.brick : M.paint).course(hw - 0.3, hd - 0.3, top + 0.15, top + 1.25, 0.3, false);
    // Pavilions stand on every step.
    const next = tiers[i + 1], paint = [copper, rose, slate][seed % 3]!;
    if (next && kind !== "slab") for (const a of [-1, 1]) for (const c of [-1, 1]) chhatri(p, a * (hw - 1.7), top + 0.1, c * (hd - 1.7), 1.35, k, paint, fine && storeys > 29 ? 1 : detail);
    if ((kind === "gothic" || kind === "loft") && (detail || i === 0)) for (const a of [-1, 1]) for (const c of [-1, 1]) turret(p, a * hw, c * hd, kind === "loft" ? 0.95 : 1.35, y, top + (next ? 1.6 : 4.6), k, paint, detail ? 1 : 0);
    y = top;
  });
  const last = tiers[tiers.length - 1]!.scale, hw = (w * last) / 2, hd = (d * last) / 2, cap = Math.min(hw, hd);
  // A roof that carries a landing pad stays clear.
  if (flat) return;
  if (kind === "gothic") dome(p, 0, y, 0, cap * 0.8, r() < 0.5 ? s("#f0dcb4") : copper, k.trim, detail, true);
  else if (kind === "deco") {
    for (let i = 0; i < 4; i++) { const a = 1 - (i + 1) * 0.17; p.ink(i % 2 ? k.trim : k.wall).box(-hw * a, hw * a, y + i * 2.2, y + (i + 1) * 2.2, -hd * a, hd * a, "d"); }
    p.ink(s("#e6b04f")).lathe([[0.8, 0], [0.5, 1.2], [0.55, 1.4], [0.2, 5], [0.24, 5.3], [0.03, storeys * 0.32 + 7]], 0, y + 8.8, 0, 8);
  } else if (kind === "loft") {
    // Hipped roof in copper, with a pavilion on top.
    const h = cap * 0.7;
    for (const [W, D, yaw] of [[hw, hd, 0], [hd, hw, Math.PI / 2], [hw, hd, Math.PI], [hd, hw, -Math.PI / 2]] as const) p.at(0, 0, 0, yaw, () => p.ink(copper, M.tin).quad(-W - 0.7, y + 1, D + 0.7, W + 0.7, y + 1, D + 0.7, W * 0.3, y + 1 + h, D * 0.3, -W * 0.3, y + 1 + h, D * 0.3));
    chhatri(p, 0, y + 1 + h, 0, cap * 0.3, k, copper, detail, 8);
  } else if (kind === "prism") {
    // A gateway to the sky: a tall arch cut through the crown.
    const t = Math.min(2.4, hw * 0.2), h = Math.min(20, cap * 1.7), W = hw * 2;
    const hh = hole("point", 0, W - t * 2, 0, h * 0.42, (W - t * 2) * 0.5, detail ? 8 : 3);
    for (const yaw of [0, Math.PI]) p.at(0, y, 0, yaw, () => { p.ink(k.wall, M.brick); wall(p, -hw, hw, 0, h, [hh], hd * 0.45); if (detail) hood(p.ink(k.trim, M.ring), hh, 0.6, hd * 0.45, hd * 0.45 + 0.2); });
    p.at(0, y, 0, 0, () => { p.ink(k.wall, M.brick, { hollow: 0.15 }); reveal(p, hh, -hd * 0.45, hd * 0.45, false); p.ink(k.wall, M.brick).box(-hw, hw, 0, h, -hd * 0.45, hd * 0.45, "fbd"); p.ink(k.trim).box(-hw - 0.4, hw + 0.4, h, h + 0.7, -hd * 0.45 - 0.4, hd * 0.45 + 0.4, ""); });
  } else {
    p.ink(dark).box(-hw * 0.3, hw * 0.3, y, y + 5, -hd * 0.4, hd * 0.4, "d");
    p.ink(k.trim).box(-hw * 0.7, hw * 0.7, y + 5, y + 5.4, -hd * 0.75, hd * 0.75, "");
    for (const a of [-1, 1]) for (const c of [-1, 1]) p.ink(k.trim).box(a * hw * 0.62 - 0.15, a * hw * 0.62 + 0.15, y, y + 5, c * hd * 0.66 - 0.15, c * hd * 0.66 + 0.15, "ud");
    if (fine) for (const yaw of [0, Math.PI]) p.at(0, 0, 0, yaw, () => p.at(0, 0, hd - 0.4, 0, () => garden(p, hw * 1.7, y + 1.2, seed)));
  }
}
export type { Pt };
export { archLine };
