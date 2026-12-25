import { GROUND, STOREY } from "@/lib/city/massing";
import { frontOf, ledges, type FrontKind } from "@/lib/city/mohalla";
import { seen } from "../palette";
import { PAINTS, glowOf, gloom, iron, isDoor, lantern, lime, rnd, shop, windows, type Extras, type Guest, type Look } from "./facade";
import { M, Press, hole, hood, reveal, wall, type Hole, type Matter, type Pt } from "./press";

/**
 * The street floor of the old quarter. Nobody sells anything here: a family door,
 * barred windows, a bench by the step. Six kinds of front, each drawn the same
 * way round at every distance. Local axes as on any wall: x along it, z outwards.
 */
const s = seen;
const glow = s("#ffcf7a"), clay = s("#b8593f"), brass = s("#d9a441"), straw = s("#d9b878"), chalk = s("#f2ead8"), rope = s("#dcbf8c"), pipe = s("#8f8a84"), wood = s("#8a5636");
const GLASS = ["#b8342f", "#e9ae3c", "#2e7a78", "#f0d8ae", "#35558c"].map(s), BLOOM = ["#c2417a", "#d9702f", "#c93c3e"].map(s), LEAF = ["#6f8a3a", "#4c6e35", "#93994a"].map(s);

type Coat = { wall: string; stuff: Matter; dado: string; band: string; wood: string };
const coat = (wall: string, dado: string, band: string, wood: string, stuff: Matter = M.plaster): Coat => ({ wall: s(wall), dado: s(dado), band: s(band), wood: s(wood), stuff });
/** House colour, the paint at its foot, the line between them, and the woodwork. */
const COATS: Coat[] = [
  coat("#dca04a", "#9c4638", "#f0d8ae", "#2e7a78"), coat("#5f9a90", "#2b5f62", "#e3b25a", "#8c3b30"), coat("#ead2a0", "#b8593f", "#2e7a78", "#3f7a5c"),
  coat("#c9675a", "#74303a", "#e9c47c", "#2e7a78"), coat("#5a7ba2", "#2c4468", "#e9c47c", "#a8483a"), coat("#a9ad62", "#55683a", "#f0d8ae", "#2e6f78"),
  coat("#d98a5e", "#8a4434", "#f0d8ae", "#3b5488"), coat("#b96c54", "#3f7f84", "#e6cf9c", "#7b4a30", M.brick), coat("#a8604c", "#d9bd88", "#a9543f", "#2e7a78", M.brick),
  coat("#cd7c60", "#8c3b30", "#ecd2a4", "#3e8c82", M.brick), coat("#c98a6a", "#6f8a72", "#ecd2a4", "#8c3b30", M.brick), coat("#e5b56a", "#3f6f74", "#8c3b30", "#7b4a30"),
];
/** How a house of the quarter is painted. `dado` marks it as a home: no shops at its foot. */
export function homeLook(seed: number): Look {
  const r = rnd(seed * 5 + 77), c = COATS[Math.floor(r() * COATS.length)]!, brick = c.stuff === M.brick;
  return {
    wall: c.wall, stuff: c.stuff, dado: c.dado, trim: brick ? s("#e6b98a") : lime, band: brick ? s("#a9543f") : c.band, wood: c.wood, dark: gloom,
    street: "cusp", upper: (["cusp", "segment", "round", "cusp"] as const)[Math.floor(r() * 4)]!, crown: (["rail", "merlon", "garden", "rail"] as const)[Math.floor(r() * 4)]!, set: brick && r() < 0.6 ? 2 : 1,
    open: 0.55, neon: 0,
  };
}

const soul = (p: Press, out: Extras, x: number, y: number, z: number, turn: number, seed: number, pose: number, look?: Guest["look"]) => {
  const [X, Y, Z] = p.spot(x, y, z);
  out.people.push({ x: X, y: Y, z: Z, yaw: p.yaw + turn, seed, seated: pose === 1, pose, look });
};

/* ---- small things ---- */
const tuft = (p: Press, x: number, y: number, z: number, r: number, paint: string, sides = 6) => p.ink(paint, M.leaf, { hollow: 0.08 }).lathe([[0.02, -r * 0.2], [r * 0.8, r * 0.14], [r, r * 0.6], [r * 0.66, r * 1.12], [0.02, r * 1.4]], x, y, z, sides, true);
function potted(p: Press, x: number, y: number, z: number, k: number, seed: number) {
  p.ink(seed % 3 === 1 ? s("#2e7a78") : seed % 3 ? clay : s("#c98d4a")).lathe([[0.2 * k, 0], [0.36 * k, 0.5 * k], [0.4 * k, 0.6 * k], [0.36 * k, 0.6 * k]], x, y, z, 7, true);
  tuft(p, x, y + 0.6 * k, z, 0.5 * k, LEAF[seed % 3]!);
  if (seed % 2) for (let i = 0; i < 3; i++) tuft(p, x + 0.3 * k * Math.sin(i * 2.1 + seed), y + 0.95 * k + 0.1 * i, z + 0.3 * k * Math.cos(i * 2.1 + seed), 0.13 * k, BLOOM[(seed + i) % 3]!, 4);
}
/** A loose cushion of leaves or flowers. Many small ones that overlap make a plant. */
const clump = (p: Press, x: number, y: number, z: number, r: number, paint: string, turn: number, sides = 5) =>
  p.ink(paint, M.leaf, { hollow: 0.08 }).lathe([[0.02, -0.66 * r], [0.7 * r, -0.4 * r], [r, 0.06 * r], [0.74 * r, 0.5 * r], [0.02, 0.72 * r]], x, y, z, sides, true, turn);
/** Bougainvillea is magenta on most streets. One in five is orange. */
const VINE = ["#a8285a", "#b9336b", "#a8285a", "#c2417a", "#c9603a"].map(s);
/** A creeper: it climbs from the ground beside `x0`, then lies along the top from there to `x1` and falls over the edge. */
function creeper(p: Press, x0: number, x1: number, y: number, z: number, seed: number, fine: boolean) {
  const r = rnd(seed + 9), way = Math.sign(x1 - x0), long = Math.abs(x1 - x0), paint = VINE[seed % 5]!, n = fine ? 15 : 4;
  const put = (x: number, Y: number, Z: number, k: number, bloom: number) => clump(p, x, Y, Z, k, r() < bloom ? paint : LEAF[Math.floor(r() * 3)]!, r() * 6);
  if (fine) p.ink(s("#6a4a3c")).rod(x0, 0, 0.3, x0 + way * 0.25, y * 0.5, 0.2, 0.075).rod(x0 + way * 0.25, y * 0.5, 0.2, x0 + way * 0.1, y, z * 0.6, 0.06).rod(x0 + way * 0.05, 0, 0.24, x0 - way * 0.2, y * 0.62, 0.16, 0.04);
  // Thick where it starts, thin where it ends.
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.8 * r()) / n) ** 1.15, k = (fine ? 0.52 : 0.95) * (1.15 - 0.6 * t) * (0.7 + 0.55 * r());
    put(x0 + way * long * t, y + (r() - 0.45) * 0.55 * (1.2 - t), z * (0.2 + 0.9 * r()), k, 0.66);
  }
  // It falls over the edge here and there, never at the same length.
  for (let i = 0; i < (fine ? 6 : 1); i++) {
    const t = r() ** 1.4, X = x0 + way * long * t, drop = (0.5 + 1.5 * r()) * (1.15 - 0.75 * t), m = fine ? Math.ceil(drop / 0.3) : 1;
    for (let j = 1; j <= m; j++) put(X + (r() - 0.5) * 0.34, y - 0.1 - (j / m) * drop, z + 0.14 + 0.16 * r(), (fine ? 0.36 : 0.7) * (1.1 - (0.62 * j) / m) * (0.8 + 0.4 * r()), 0.84);
  }
  // And it goes on up the wall where it started.
  for (let i = 0; i < (fine ? 13 : 3); i++) { const h = r() ** 1.5; put(x0 - way * 0.35 + way * 1.9 * r() * (1 - h * 0.6), y + 0.2 + h * 3.4, 0.14 + 0.16 * r(), (fine ? 0.44 : 0.85) * (1.1 - 0.6 * h) * (0.75 + 0.5 * r()), 0.6); }
  if (!fine) return;
  // Single leaves break the outline.
  for (let i = 0; i < 26; i++) {
    const t = r(), up = i % 3 === 0, X = up ? x0 - way * 0.6 + way * 2.2 * r() : x0 + way * long * t, Y = up ? y + 0.5 + 3.4 * r() : y - 0.2 - 1.3 * r() * (1.1 - t), Z = up ? 0.3 : z + 0.3 + 0.18 * r(), a = r() * 6, k = 0.13 + 0.1 * r(), c = Math.cos(a) * k, v = Math.sin(a) * k;
    p.ink(i % 4 ? paint : LEAF[i % 3]!, M.leaf, { hollow: 0.05, line: 1 }).quad(X - c, Y - v, Z, X + v * 0.6, Y - c * 0.6, Z + 0.05, X + c, Y + v, Z, X - v * 0.6, Y + c * 0.6, Z + 0.05);
  }
}
const SHIRT = ([[-0.3, 0], [-0.78, -0.42], [-0.62, -0.74], [-0.36, -0.52], [-0.42, -1.6], [0.42, -1.6], [0.36, -0.52], [0.62, -0.74], [0.78, -0.42], [0.3, 0]] as Pt[]);
/** Clothes on a line between two points of the wall. */
export function washing(p: Press, x0: number, x1: number, y: number, z: number, seed: number, fine = true) {
  const r = rnd(seed + 61), n = Math.max(2, Math.round((x1 - x0) / 1.25)), b = (x1 - x0) / n;
  if (fine) p.ink(iron, M.iron, { line: 1 }).rod(x0, y, 0, x0, y, z, 0.035).rod(x1, y, 0, x1, y, z, 0.035).rod(x0, y, z, x1, y, z, 0.016);
  for (let i = 0; i < n; i++) {
    if (r() < 0.16) continue;
    const x = x0 + (i + 0.5) * b, c = r() < 0.36 ? lime : PAINTS.cloth[Math.floor(r() * 8)]!, h = 0.9 + r() * 0.8, w = b * 0.42;
    if (fine && r() < 0.42) { p.ink(c, M.cloth); p.at(x, y, z, 0, () => p.plate(SHIRT.map(([u, v]): Pt => [u * 0.8, v * 0.86]), -0.03, 0.03, true)); continue; }
    p.ink(c, M.cloth, { phase: r() < 0.3 ? 1 : 0 }).quad(x - w, y - h, z + 0.1, x + w, y - h * 1.04, z - 0.04, x + w, y, z, x - w, y, z, [0, 0, 1, 0, 1, 1, 0, 1]);
    p.quad(x + w, y - h * 1.04, z - 0.05, x - w, y - h, z + 0.09, x - w, y, z - 0.01, x + w, y, z - 0.01, [1, 0, 0, 0, 0, 1, 1, 1]);
  }
}
/** A reed blind let down over a window. */
function reed(p: Press, x: number, w: number, top: number, h: number, z = 0.2) {
  p.ink(straw, M.slat, { line: 1 }).box(x - w / 2, x + w / 2, top - h, top, z, z + 0.05, "bu");
  p.ink(s("#a8713f")).rod(x - w / 2 - 0.06, top - h - 0.05, z + 0.03, x + w / 2 + 0.06, top - h - 0.05, z + 0.03, 0.09).box(x - w / 2 - 0.08, x + w / 2 + 0.08, top - 0.04, top + 0.12, 0, z + 0.1, "b");
}
/** Electric meters, their pipe, and the enamel plate with the house number. */
function meters(p: Press, x: number, seed: number) {
  p.ink(pipe, M.iron, { line: 1 }).box(x - 0.05, x + 0.05, 3.1, GROUND - 0.4, 0, 0.1, "bud");
  for (let i = 0; i < 1 + (seed % 3); i++) { p.ink(i % 2 ? s("#6f7f86") : s("#a7a39a")).box(x - 0.28 + i * 0.62, x + 0.28 + i * 0.62, 2.55, 3.25, 0, 0.24, "b"); p.ink(s("#26333a"), M.paint, { line: 1 }).face(x - 0.17 + i * 0.62, x + 0.17 + i * 0.62, 2.9, 3.14, 0.245); }
}
function plate(p: Press, x: number, y: number, z = 0) {
  p.ink(chalk).box(x - 0.36, x + 0.36, y, y + 0.46, z, z + 0.05, "b"); p.ink(s("#2c4f8c"), M.paint, { line: 1 }).face(x - 0.31, x + 0.31, y + 0.05, y + 0.41, z + 0.055);
  p.ink(chalk, M.paint, { line: 0 }).face(x - 0.2, x - 0.13, y + 0.12, y + 0.34, z + 0.06).face(x - 0.03, x + 0.05, y + 0.12, y + 0.34, z + 0.06).face(x - 0.03, x + 0.2, y + 0.3, y + 0.34, z + 0.06).face(x + 0.13, x + 0.2, y + 0.12, y + 0.34, z + 0.06);
}

/* ---- openings ---- */
type Way = { k: Look; fine: boolean; out: Extras; seed: number };
/** A barred window: shutters laid back, coloured lights along the top, pots on the sill. */
function barred(p: Press, x: number, y: number, w: number, h: number, o: Way, n: number, shutters = true): Hole {
  const { k, fine } = o, id = (o.seed * 13 + n * 47) & 255, rise = 0.36, cutout = hole("segment", x, w, y, y + h - rise, rise, fine ? 3 : 2), l = x - w / 2, q = x + w / 2, top = y + h, deep = -0.36;
  p.ink(k.wood, M.glass, { phase: id }).quad(l, y, deep, q, y, deep, q, top, deep, l, top, deep, [0, 0, 2, 0, 2, 3, 0, 3]);
  p.ink(k.trim).box(l - 0.2, q + 0.2, y - 0.2, y, 0, 0.36, "b");
  if (shutters) { p.ink(k.wood, M.slat); for (const e of [-1, 1]) p.box(e < 0 ? l - w * 0.5 : q + 0.02, e < 0 ? l - 0.02 : q + w * 0.5, y + 0.02, top - rise * 0.6, 0.02, 0.1, "bud"); }
  if (!fine) return cutout;
  p.ink(k.wall, k.stuff, { hollow: 0.2 }); reveal(p, cutout, deep, 0);
  for (let i = 0; i < 3; i++) p.ink(GLASS[(id + i * 2) % 5]!, M.lamp, { phase: 3, line: 1 }).face(l + (w * i) / 3 + 0.03, l + (w * (i + 1)) / 3 - 0.03, top - 1.0, top - 0.42, deep + 0.03);
  hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), cutout, 0.2, 0, 0.1, 0, true);
  // The bars bulge a little, so a cat or a pot fits behind them.
  p.ink(iron, M.iron, { line: 1 });
  for (let i = 0; i <= 5; i++) { const X = l + 0.06 + ((w - 0.12) * i) / 5; p.box(X - 0.028, X + 0.028, y, top - 0.42, 0.14, 0.19, "ubd"); }
  for (const Y of [y + 0.04, y + (h - 0.4) * 0.5, top - 0.46]) p.box(l - 0.04, q + 0.04, Y, Y + 0.06, 0.1, 0.2, "b");
  if (id % 3) for (let i = 0; i < 2; i++) potted(p, x + (i ? 0.42 : -0.4), y, 0.02 - 0.12, 0.42, id + i);
  return cutout;
}
/** Two leaves with panels and ring handles, set back in the wall. */
function leaves(p: Press, x: number, w: number, y0: number, y1: number, z: number, paint: string, fine: boolean, ajar: 0 | 1 = 0) {
  if (!fine) return void p.ink(paint, M.plank).face(x - w / 2, x + w / 2, y0, y1, z);
  const h = y1 - y0, leaf = (e: number) => {
    p.ink(paint, M.plank).box(-w / 4, w / 4, y0, y1, -0.05, 0.05, "du");
    p.ink(paint, M.paint, { line: 1 });
    for (const [a, b] of [[0.05, 0.3], [0.35, 0.66], [0.71, 0.95]] as const) p.box(-w * 0.19, w * 0.19, y0 + h * a, y0 + h * b, 0.05, 0.1, "b");
    p.ink(brass, M.iron, { line: 1 }).box(-e * w * 0.21 - 0.05, -e * w * 0.21 + 0.05, y0 + h * 0.4, y0 + h * 0.52, 0.1, 0.17, "b");
  };
  p.at(x + w / 4, 0, z, 0, () => leaf(1));
  if (!ajar) return void p.at(x - w / 4, 0, z, 0, () => leaf(-1));
  // The other leaf stands open and a lamp burns in the hall.
  p.ink(s("#7a4a30"), M.paint, { hollow: 0.55 }).face(x - w / 2, x, y0, y1, z - 1.5);
  p.quad(x - w / 2, y0, z, x - w / 2, y0, z - 1.5, x - w / 2, y1, z - 1.5, x - w / 2, y1, z);
  p.ink(glow, M.lamp, { phase: 5 }).lathe([[0.02, 0], [0.16, 0.08], [0.17, 0.3], [0.02, 0.44]], x - w * 0.24, y1 - 0.9, z - 0.9, 6, true);
  p.at(x - w / 2 + 0.06, 0, z - 0.02, 1.25, () => p.at(w / 4, 0, 0, 0, () => leaf(-1)));
}
/** Coloured glass in the head of an arch, laid out like a fan. */
function fan(p: Press, h: Hole, spring: number, z: number, shift: number) {
  for (let i = 0; i < h.head.length - 1; i++) { const [a, b] = h.head[i]!, [c, d] = h.head[i + 1]!; p.ink(GLASS[(i + shift) % 5]!, M.lamp, { phase: 4, line: 2 }).quad(h.x, spring, z, c, d, z, a, b, z, a, b, z); }
  p.ink(brass, M.lamp, { phase: 4 }).plate(Array.from({ length: 8 }, (_, i): Pt => [h.x + 0.3 * Math.cos((i / 7) * Math.PI), spring + 0.3 * Math.sin((i / 7) * Math.PI)]), z, z + 0.04);
}
/** The carved door of an old family house, under a cusped arch. */
function carved(p: Press, x: number, y0: number, w: number, o: Way): Hole {
  const { k, fine, seed } = o, spring = y0 + 3.0, rise = 1.25, h = hole("cusp", x, w, y0, spring, rise, fine ? 5 : 3), l = x - w / 2, q = x + w / 2, top = spring + rise, ajar = seed % 3 === 1;
  leaves(p, x, w, y0, spring - 0.08, -0.5, k.wood, fine, ajar ? 1 : 0);
  if (!fine) {
    p.ink(GLASS[seed % 5]!, M.lamp, { phase: 4 }).face(l, q, spring, top, -0.5);
    p.ink(k.trim).box(l - 0.5, l, y0, top + 0.3, 0, 0.12, "bd").box(q, q + 0.5, y0, top + 0.3, 0, 0.12, "bd").box(l - 0.6, q + 0.6, top + 0.3, top + 0.55, 0, 0.3, "b");
    return h;
  }
  p.ink(k.wood).box(l, q, spring - 0.14, spring + 0.04, -0.52, -0.38, "blr");
  fan(p, h, spring + 0.03, -0.46, seed);
  // Stone frame, flat pilasters with a foot and a cap, and a small eave on brackets.
  p.ink(k.trim); wall(p, l - 0.34, q + 0.34, y0, top + 0.26, [h], 0.08);
  p.ink(k.wall, k.stuff, { hollow: 0.16 }); reveal(p, h, -0.5, 0.08);
  p.ink(k.trim);
  for (const e of [-1, 1]) {
    const X = e < 0 ? l - 0.52 : q + 0.52;
    p.box(X - 0.2, X + 0.2, y0, top + 0.26, 0, 0.2, "bd").box(X - 0.28, X + 0.28, y0, y0 + 0.4, 0, 0.28, "bd").box(X - 0.27, X + 0.27, spring - 0.1, spring + 0.14, 0, 0.27, "b");
    p.ink(k.band).plate(Array.from({ length: 8 }, (_, i): Pt => [x + e * w * 0.38 + 0.2 * Math.cos(i * 0.785), top - 0.12 + 0.2 * Math.sin(i * 0.785)]), 0.08, 0.13); p.ink(k.trim);
  }
  p.box(l - 0.85, q + 0.85, top + 0.26, top + 0.42, 0, 0.4, "b");
  p.ink(k.wood, M.tin).quad(l - 0.95, top + 0.36, 1.05, q + 0.95, top + 0.36, 1.05, q + 0.8, top + 0.86, 0, l - 0.8, top + 0.86, 0);
  p.ink(k.wood, M.paint, { hollow: 0.45 }).slab(l - 0.9, q + 0.9, 0, 1.03, top + 0.35, true);
  if (ajar) soul(p, o.out, x - w * 0.2, y0, -0.35, 0.15, seed * 5 + 1, [4, 2, 0][seed % 3]!, (["dupatta", "elder", "braid"] as const)[(seed >> 2) % 3]);
  return h;
}
/** A plain family door with a step, a curtain or a string of paper flowers. */
function plainDoor(p: Press, x: number, y0: number, w: number, tall: number, o: Way): Hole {
  const { k, fine, seed } = o, h = hole("flat", x, w, y0, y0 + tall, 0), l = x - w / 2, q = x + w / 2, top = y0 + tall, sash = top - 0.7;
  leaves(p, x, w, y0, sash - 0.06, -0.4, k.wood, fine);
  for (let i = 0; i < (fine ? 4 : 1); i++) p.ink(GLASS[(seed + i) % 5]!, M.lamp, { phase: 4, line: 1 }).face(l + ((q - l) * i) / (fine ? 4 : 1) + 0.03, l + ((q - l) * (i + 1)) / (fine ? 4 : 1) - 0.03, sash, top, -0.4);
  p.ink(k.trim).box(l - 0.2, l, y0, top, 0, 0.14, "bud").box(q, q + 0.2, y0, top, 0, 0.14, "bud").box(l - 0.32, q + 0.32, top, top + 0.24, 0, 0.42, "b");
  p.ink(s("#c9a27a"), M.block).box(l - 0.3, q + 0.3, 0, y0 - 0.02, -0.4, 0.75, "bd");
  if (!fine) return h;
  p.ink(k.wall, k.stuff, { hollow: 0.2 }); reveal(p, h, -0.4, 0);
  // Marigolds over the lintel.
  if (seed % 3 === 0) for (let i = 0; i < 9; i++) { const X = l + ((q - l) * i) / 8, Y = top - 0.05 - 0.34 * Math.sin(((i % 4) / 4) * Math.PI); p.ink(i % 2 ? s("#e8912c") : s("#e9ae3c"), M.leaf).lathe([[0.02, -0.13], [0.12, 0], [0.02, 0.13]], X, Y, 0.1, 5, true); }
  return h;
}
/** A bench built against the wall, and whoever is using it. */
function bench(p: Press, x: number, half: number, out: number, high: number, o: Way, busy: boolean) {
  const { k, fine } = o, seed = o.seed + Math.round(x * 3), r = rnd(seed * 11 + 3);
  p.ink(k.dado!, k.stuff === M.brick ? M.brick : M.plaster).box(x - half, x + half, 0, high - 0.1, 0, out - 0.06, "bdu");
  p.ink(k.trim, M.block).box(x - half - 0.06, x + half + 0.06, high - 0.1, high, 0, out, "b");
  if (!fine) return;
  const mat = PAINTS.cloth[Math.floor(r() * 8)]!, a = x - half * 0.62;
  if (busy) {
    p.ink(mat, M.cloth, { phase: 1 }).box(a - 0.75, a + 1.35, high, high + 0.05, 0.12, out - 0.1, "bd");
    p.ink(PAINTS.cloth[Math.floor(r() * 8)]!, M.cloth).rod(a - 0.6, high + 0.17, 0.2, a - 0.6, high + 0.17, out - 0.25, 0.15);
    soul(p, o.out, a, high - 0.62, out * 0.6, 0.12, seed * 3 + 1, 1, r() < 0.7 ? "elder" : "dupatta");
    if (r() < 0.75) soul(p, o.out, a + 1.15, high - 0.62, out * 0.58, -0.25, seed * 3 + 2, 1, r() < 0.4 ? "elder" : "kameez");
    // Tea between them.
    p.ink(brass, M.iron).lathe([[0.2, 0], [0.22, 0.04], [0.02, 0.05]], a + 0.6, high + 0.05, out * 0.7, 8, true); p.ink(s("#c9803f")).lathe([[0.05, 0.05], [0.07, 0.2]], a + 0.54, high + 0.05, out * 0.7, 5, true).lathe([[0.05, 0.05], [0.07, 0.2]], a + 0.68, high + 0.05, out * 0.64, 5, true);
    if (r() < 0.6) potted(p, x + half * 0.78, high, 0.42, 0.75, seed);
  } else {
    for (let i = 0; i < 3; i++) if (r() < 0.8) potted(p, x + (i - 1) * half * 0.62, high, 0.45 + 0.2 * (i % 2), 0.55 + r() * 0.4, seed + i);
    if (r() < 0.5) p.ink(rope, M.goods, { phase: seed & 63 }).lathe([[0.3, 0], [0.42, 0.2], [0.4, 0.34], [0.02, 0.3]], x + half * 0.3, high, out * 0.62, 8, true);
  }
}
const lampAt = (p: Press, x: number, y: number, fine: boolean, out = 0.75) => {
  if (!fine) return void p.ink(glow, M.lamp, { phase: 9 }).lathe([[0.03, y - 0.9], [0.24, y - 0.7], [0.26, y - 0.3], [0.03, y]], x, 0, out, 4, true);
  p.ink(iron, M.iron, { line: 1 }).rod(x, y + 0.1, 0, x, y + 0.3, out, 0.035).rod(x, y - 0.5, 0, x, y + 0.24, out * 0.8, 0.026);
  lantern(p, x, y - 0.75, out, 1.05, glow, 0.34);
};

/* ---- the fronts ---- */
/** Bold paint to shoulder height, a line, and the house colour above it. */
function paintwork(p: Press, W: number, k: Look, holes: Hole[], at: number) {
  const L = -W / 2, low: Hole[] = [], high: Hole[] = [];
  holes.sort((a, b) => a.x - b.x);
  for (const h of holes) {
    const l = h.x - h.w / 2, q = h.x + h.w / 2;
    if (h.foot < at - 1e-3) low.push({ ...h, head: [[l, at], [q, at]] });
    high.push({ ...h, foot: Math.max(at, h.foot) });
  }
  p.ink(k.dado!, k.stuff === M.brick ? M.brick : M.plaster); wall(p, L, -L, 0, at, low);
  p.ink(k.wall, k.stuff); wall(p, L, -L, at, GROUND, high);
  p.ink(k.stuff === M.brick ? k.trim : k.band);
  let x = L;
  for (const h of [...low, null]) { const to = h ? h.x - h.w / 2 : -L; if (to - x > 0.1) p.box(x, to, at - 0.06, at + 0.08, 0, 0.07, "blr"); if (h) x = h.x + h.w / 2; }
}
/** Where the door of a front stands, for its lamp. */
const doorAt = (kind: FrontKind, e: number, W: number) => (kind === "old" ? 0 : kind === "shop" ? e * 5.3 : kind === "gate" ? -e * 2.7 : kind === "veranda" ? e * 4.7 : kind === "tiled" ? e * 3.6 : e * (W / 2 - 3.4));
/** The corner shop of a shop front never turns out to be a door. */
const shopSeed = (seed: number) => { let n = seed * 17 + 3; while (isDoor(n)) n++; return n; };

/** The whole street floor of a home, `W` wide. `main` is the side with the family door. */
export function home(p: Press, W: number, k: Look, seed: number, main: boolean, detail: 0 | 1 | 2, out: Extras) {
  const { kind, flip: e } = main ? frontOf(seed) : { kind: "wall" as const, flip: (seed & 1 ? 1 : -1) as 1 | -1 }, fine = detail > 1, L = -W / 2, x0 = doorAt(kind, e, W), o: Way = { k, fine, out, seed }, r = rnd(seed * 3 + 29);
  // After dark each house keeps one lamp by its door. That is all the light the lanes have.
  p.shine(x0, 0, 1.7, kind === "veranda" ? 8.5 : 6.8, kind === "wall" ? 0.45 : 0.8, kind === "tiled" ? 5 : 1);
  if (kind === "shop") glowOf(p, -e * 4.7, shopSeed(seed), k);
  if (!detail) return distant(p, W, k, seed, kind, e, x0);
  const holes: Hole[] = [], at = kind === "tiled" ? 2.62 : 2.2 + r() * 0.35;
  p.ink(s("#a88a7c"), M.block).box(L, -L, 0, 0.2, 0, 0.24, "blr");

  if (kind === "old") {
    const [l] = ledges(kind, e, W);
    for (let i = 0; i < 3; i++) p.ink(k.trim, M.block).box(-1.95, 1.95, i * 0.25, (i + 1) * 0.25, 0, 1.36 - i * 0.44, "bd");
    holes.push(carved(p, 0, 0.75, 2.7, o));
    for (const n of [-1, 1]) { holes.push(barred(p, n * 4.75, 1.95, 1.75, 2.85, o, n + 2)); bench(p, n * 4.5, l!.half, l!.out, l!.high, o, n === e || r() < 0.3); }
    lampAt(p, e * 2.45, 4.7, fine); if (fine) { plate(p, -e * 2.5, 3.5); meters(p, -e * 6.75, seed); }
  } else if (kind === "shop") {
    holes.push(shop(p, -e * 4.7, 5, k, shopSeed(seed), out, detail), barred(p, e * 0.95, 2.0, 1.9, 2.8, o, 1), plainDoor(p, x0, 0.42, 1.9, 3.7, o));
    lampAt(p, e * 3.45, 4.7, fine); if (fine) { plate(p, e * 6.85, 3.4); potted(p, e * 3.6, 0, 0.7, 1.0, seed); potted(p, e * 2.7, 0, 0.55, 0.8, seed + 1); meters(p, e * 2.75, seed); }
  } else if (kind === "gate") {
    const x = x0, w = 5.0, top = 4.05, h = hole("flat", x, w, 0.06, top, 0), l = x - w / 2, q = x + w / 2, tin = [k.wood, s("#2f6b5c"), s("#8c3b30"), s("#2c4f7c")][seed % 4]!;
    holes.push(h, barred(p, e * 4.7, 1.95, 2.0, 2.9, o, 2));
    p.ink(tin, M.tin).face(l, q, 0.1, top, -0.22);
    p.ink(k.trim).box(l - 0.62, l, 0, top + 0.5, 0, 0.34, "bd").box(q, q + 0.62, 0, top + 0.5, 0, 0.34, "bd");
    // The slab over the gate, and what grows on it.
    p.box(l - 0.95, q + 0.95, top + 0.5, top + 0.74, 0, 1.35, "b"); p.ink(k.trim, M.paint, { hollow: 0.4 }).slab(l - 0.9, q + 0.9, 0, 1.33, top + 0.49, true);
    creeper(p, e < 0 ? l - 0.75 : q + 0.75, x - e * w * 0.42, top + 0.9, 0.95, seed, fine);
    if (fine) {
      p.ink(tin).box(l, q, 0.1, 0.32, -0.2, -0.1, "blr").box(l, q, top - 0.62, top - 0.42, -0.2, -0.1, "blr").box(l, l + 0.18, 0.1, top - 0.42, -0.2, -0.1, "bd").box(q - 0.18, q, 0.1, top - 0.42, -0.2, -0.1, "bd").box(x - 0.13, x + 0.13, 0.1, top - 0.42, -0.2, -0.08, "bd");
      // A sun with its rays, half on each leaf, the way every gate painter does it.
      const n = 7, cy = 1.15, sun = s("#e3a02f");
      p.ink(sun, M.paint, { line: 1 });
      for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI, c = Math.cos(a), v = Math.sin(a), R = Math.min(1.9 / Math.max(0.02, Math.abs(c)), 2.15); if (i !== n) p.rod(x + c * 0.5, cy + v * 0.5, -0.14, x + c * R, cy + v * R, -0.14, 0.05); }
      p.plate(Array.from({ length: 12 }, (_, i): Pt => [x + 0.46 * Math.cos(i * 0.5236), cy + 0.46 * Math.sin(i * 0.5236)]), -0.2, -0.06);
      for (let i = 0; i < 10; i++) { const X = l + ((q - l) * (i + 0.5)) / 10; p.ink(tin, M.paint, { line: 1 }).plate([[X - 0.14, top - 0.42], [X + 0.14, top - 0.42], [X, top - 0.04]], -0.18, -0.12); }
      p.ink(k.wall, k.stuff, { hollow: 0.2 }); reveal(p, h, -0.24, 0, false);
      for (const X of [l - 0.31, q + 0.31]) p.ink(glow, M.lamp, { phase: 9 }).lathe([[0.05, 0], [0.24, 0.14], [0.28, 0.32], [0.2, 0.5], [0.02, 0.58]], X, top + 0.74, 0.85, 8, true);
      plate(p, e > 0 ? q + 1.05 : l - 1.05, 2.9); meters(p, e * 6.7, seed); for (let i = 0; i < 3; i++) potted(p, e * (3.5 + i * 1.1), 0, 0.62, 0.8 + 0.25 * ((i * 7 + seed) % 3), seed + i);
      if (seed % 2) soul(p, out, x + e * 3.3, 0, 1.0, -e * 0.7, seed * 5, [2, 4, 3][seed % 3]!, seed % 5 ? undefined : "braid");
    } else lampAt(p, e > 0 ? q + 0.4 : l - 0.4, 5, false);
  } else if (kind === "veranda") {
    const deep = 2.75, floorAt = 0.5, n = 3, b = (W - 0.5) / n, spring = 3.15, z1 = deep - 0.3, top = 5.0;
    p.ink(k.trim, M.block).box(L + 0.1, -L - 0.1, 0, floorAt, 0, deep, "b"); p.ink(s("#c08a6c"), M.yard).slab(L + 0.1, -L - 0.1, 0, deep, floorAt + 0.01);
    p.ink(k.trim, M.block).box(x0 - 1.7, x0 + 1.7, 0, 0.25, deep, deep + 0.5, "bd");
    const arches = Array.from({ length: n }, (_, i) => hole((["cusp", "round", "point"] as const)[seed % 3]!, L + 0.25 + (i + 0.5) * b, b - 0.62, floorAt, spring, 1.3, fine ? 5 : 3));
    // Front and back of the arcade, its thickness, the posts, then the roof that is the terrace upstairs.
    p.ink(k.wall, k.stuff); wall(p, L + 0.1, -L - 0.1, spring - 0.02, GROUND - 0.5, arches.map((h) => ({ ...h, foot: spring - 0.02 })), z1);
    for (const side of [-1, 1]) p.at(side * (W / 2 - 0.1), 0, 0, side * Math.PI / 2, () => p.ink(k.wall, k.stuff).face(side > 0 ? -z1 : 0, side > 0 ? 0 : z1, 3.4, GROUND - 0.5, 0));
    if (fine) { p.ink(k.wall, k.stuff, { hollow: 0.3 }); for (const h of arches) reveal(p, { ...h, foot: spring - 0.02 }, z1 - 0.3, z1, false); for (const h of arches) hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), h, 0.26, z1, z1 + 0.1); }
    p.ink(k.wall, M.paint, { hollow: 0.62 }).slab(L + 0.1, -L - 0.1, 0, z1 - (fine ? 0.3 : 0), top + 0.2, true);
    for (let i = 0; i <= n; i++) {
      const X = Math.min(-L - 0.42, Math.max(L + 0.42, L + 0.25 + i * b));
      p.ink(k.trim); if (fine) p.lathe([[0.34, 0], [0.34, 0.24], [0.22, 0.42], [0.2, 1.0], [0.16, spring - floorAt - 0.5], [0.2, spring - floorAt - 0.42], [0.34, spring - floorAt - 0.06]], X, floorAt, z1 - 0.15, 8, true); p.box(X - 0.33, X + 0.33, spring - (fine ? 0.08 : 3), spring + 0.14, z1 - 0.42, z1 + 0.06, fine ? "" : "b");
    }
    p.ink(k.trim).box(L - 0.05, -L + 0.05, GROUND - 0.5, GROUND - 0.22, 0, deep + 0.35, "b"); p.ink(k.wall, M.paint, { hollow: 0.4 }).slab(L, -L, z1, deep + 0.33, GROUND - 0.51, true);
    p.ink(k.trim, M.jali, { phase: 90 }).box(L + 0.1, -L - 0.1, GROUND - 0.2, GROUND + 0.72, deep - 0.05, deep + 0.05, "ud"); p.ink(k.trim).box(L + 0.05, -L - 0.05, GROUND + 0.72, GROUND + 0.88, deep - 0.14, deep + 0.14, "b");
    for (const X of [L + 0.2, -L - 0.2]) p.ink(k.trim).box(X - 0.16, X + 0.16, GROUND - 0.22, GROUND + 1.15, 0, deep + 0.14, "bd");
    // Back wall: the door on one side, windows on the other.
    holes.push(plainDoor(p, x0, floorAt + 0.02, 2.0, 3.5, { ...o, seed: seed * 3 }), barred(p, 0, 1.9, 1.8, 2.5, o, 1, false), barred(p, -e * 4.7, 1.9, 1.8, 2.5, o, 2, false));
    if (fine) {
      lantern(p, 0, 3.55, z1 - 1.1, 1.0, glow, 0.8);
      p.at(-e * 4.3, floorAt, 1.25, 0, () => cot(p, out, seed)); p.at(e * 0.3, floorAt, 1.3, 0, () => (seed % 5 < 2 ? swing(p, out, seed, top - floorAt + 0.2) : null));
      for (let i = 0; i < 5; i++) if (r() < 0.7) potted(p, L + 1.0 + i * (W - 2) / 4 + 0.4 * r(), i % 2 ? GROUND - 0.2 : floorAt, i % 2 ? deep - 0.45 : deep - 0.35, 0.6 + 0.3 * r(), seed + i);
      for (let i = 0; i < 4; i++) if (r() < 0.75) potted(p, L + 0.9 + i * (W - 1.8) / 3, GROUND + 0.88, deep, 0.45, seed + i * 3);
      if (seed % 3 !== 1) soul(p, out, -e * 2.2, GROUND - 0.2, deep - 0.6, 0.2, seed * 7 + 3, [0, 5, 2, 3][seed % 4]!, (["dupatta", "youth", undefined, "braid"] as const)[(seed >> 1) % 4]);
      plate(p, x0 + e * 1.6, 3.3); meters(p, x0 - e * 1.75, seed);
    }
  } else if (kind === "tiled") {
    const [l] = ledges(kind, e, W), x = x0, cream = s("#ecd9ae"), tile = [s("#2e7a78"), s("#a8483a"), s("#35558c"), s("#6f7f3a")][seed % 4]!, w = 4.3, wx = -e * 2.6;
    const pane = hole("flat", wx, w, 2.2, 4.35, 0);
    holes.push(plainDoor(p, x, 0.42, 2.3, 3.75, { ...o, seed: seed * 3 + 1 }), pane, barred(p, e * 6.35, 2.95, 1.1, 1.5, o, 3, false));
    // One long window with coloured lights, bars that run across, and rounded concrete round it.
    const a = wx - w / 2, c = wx + w / 2;
    p.ink(k.wood, M.glass, { phase: (seed * 29) & 255 }).quad(a, 2.2, -0.34, c, 2.2, -0.34, c, 4.35, -0.34, a, 4.35, -0.34, [0, 0, 5, 0, 5, 2, 0, 2]);
    p.ink(cream).box(a - 0.26, a, 2.0, 4.6, 0, 0.3, "b").box(c, c + 0.26, 2.0, 4.6, 0, 0.3, "b").box(a - 0.26, c + 0.26, 4.35, 4.62, 0, 0.62, "b").box(a - 0.26, c + 0.26, 1.98, 2.2, 0, 0.42, "b");
    // The concrete shade over the door sweeps on along the wall and ends in a curve.
    const tip = x + e * 2.2, back = wx - e * 3.0;
    p.ink(cream).box(Math.min(tip, back), Math.max(tip, back), 4.98, 5.3, 0, 1.5, "b"); p.ink(cream, M.paint, { hollow: 0.35 }).slab(Math.min(tip, back), Math.max(tip, back), 0, 1.48, 4.97, true);
    p.ink(cream).lathe([[1.5, 4.98], [1.5, 5.3], [0.02, 5.3]], tip, 0, 0, 14, false, e > 0 ? 0 : -Math.PI / 2, Math.PI / 2); p.ink(tile).box(Math.min(tip, back), Math.max(tip, back), 5.1, 5.18, 1.5, 1.54, "b");
    // The bed under the window.
    p.ink(tile, M.block).box(wx - l!.half, wx + l!.half, 0, l!.high - 0.1, 0, l!.out - 0.05, "bdu"); p.ink(cream).box(wx - l!.half - 0.05, wx + l!.half + 0.05, l!.high - 0.1, l!.high, 0, l!.out, "b");
    if (fine) {
      for (let i = 0; i < 5; i++) p.ink(GLASS[(seed + i) % 5]!, M.lamp, { phase: 3, line: 1 }).face(a + (w * i) / 5 + 0.03, a + (w * (i + 1)) / 5 - 0.03, 3.72, 4.3, -0.31);
      p.ink(iron, M.iron, { line: 1 }); for (let i = 0; i < 5; i++) p.box(a, c, 2.45 + i * 0.36, 2.5 + i * 0.36, 0.02, 0.07, "blr");
      p.ink(k.wall, k.stuff, { hollow: 0.2 }); reveal(p, pane, -0.34, 0);
      // Cream tiles with a diamond on every one, up to the shoulder.
      const step = 0.66, free = (X: number, Y: number) => holes.every((h) => Math.abs(X - h.x) > h.w / 2 + 0.55 || Y < h.foot - 0.5) && (Math.abs(X - wx) > l!.half + 0.4 || Y > l!.high + 0.3);
      p.ink(cream, M.paint, { line: 1 });
      for (let i = 0; i < Math.floor(W / step); i++) for (let j = 0; j < 3; j++) { const X = L + (i + 0.5) * (W / Math.floor(W / step)), Y = 0.55 + (j + 0.5) * step; if (free(X, Y)) p.ink((i + j) % 2 ? cream : k.band, M.paint, { line: 1 }).quad(X - 0.27, Y, 0.02, X, Y - 0.27, 0.02, X + 0.27, Y, 0.02, X, Y + 0.27, 0.02); }
      for (let i = 0; i < 6; i++) { const X = wx - 2.2 + i * 0.88; if (i % 3 === 1) tuft(p, X, l!.high, 0.42, 0.42, BLOOM[seed % 3]!); else tuft(p, X, l!.high, 0.42, 0.4 + 0.2 * r(), LEAF[i % 3]!); }
      p.ink(pipe, M.iron); for (const u of [0.2, 0.55]) p.rod(tip - e * u, 0, 1.2, tip - e * u, 4.98, 1.2, 0.055);
      plate(p, x - e * 1.75, 3.3); meters(p, e * 7.0 - 0.3, seed);
      if (seed % 2) soul(p, out, x + e * 0.2, 0.42, 0.45, 0, seed * 5 + 2, [3, 4, 2][seed % 3]!, seed % 3 ? "youth" : "office");
    }
    p.ink(s("#f3e2bd"), M.lamp, { phase: 5 }).lathe([[0.02, 4.72], [0.2, 4.78], [0.22, 4.96]], x, 0, 0.8, 8, true);
  } else {
    // The long side of a corner house: high windows, a back door, and a wall that belongs to the children.
    const n = Math.max(2, Math.floor((W - 6.5) / 5));
    holes.push(plainDoor(p, x0, 0.42, 1.8, 3.4, { ...o, seed: seed * 5 }));
    for (let i = 0; i < n; i++) { const x = -e * (W / 2 - 2.6 - i * 5); if (Math.abs(x - x0) > 3) holes.push(barred(p, x, 3.0, 1.5, 1.9, o, i, false)); }
    lampAt(p, x0 - e * 1.7, 4.7, fine);
    if (fine) {
      const x = -e * (W / 2 - 5.1);
      if (seed % 3) { p.ink(chalk, M.paint, { line: 0 }); for (const u of [-0.32, 0, 0.32]) p.face(x + u - 0.035, x + u + 0.035, 0.2, 1.75, 0.015); p.face(x - 0.4, x + 0.4, 1.75, 1.82, 0.015).face(x + 1.3, x + 1.36, 1.2, 1.9, 0.015).face(x + 1.5, x + 1.56, 1.2, 1.9, 0.015).face(x + 1.7, x + 1.76, 1.2, 1.9, 0.015); }
      else { const [X, Y, Z] = p.spot(x, 2.35, 0.05); out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 3.05, h: 1.8, cell: 64 + (seed & 7) }); }
      p.ink(pipe, M.iron).box(x0 + e * 2.3 - 0.07, x0 + e * 2.3 + 0.07, 0, GROUND, 0, 0.16, "b"); meters(p, x0 - e * 2.6, seed);
      for (let i = 0; i < 3; i++) if (r() < 0.6) potted(p, x0 - e * (3.4 + i * 1.2), 0, 0.5, 0.7 + 0.4 * r(), seed + i);
      p.ink(s("#d9cdb4"), M.slat).box(-0.6, 0.6, 4.9, 5.8, 0.02, 0.62, "b");
    }
  }
  paintwork(p, W, k, holes, at);
}

/** A rope bed on the veranda, with somebody on it. */
function cot(p: Press, out: Extras, seed: number) {
  p.ink(wood, M.plank); for (const x of [-1.3, 1.3]) for (const z of [-0.56, 0.56]) p.lathe([[0.08, 0], [0.1, 0.36], [0.07, 0.6], [0.11, 0.74]], x, 0, z, 5, true);
  p.box(-1.3, 1.3, 0.5, 0.62, -0.62, -0.5, "lr").box(-1.3, 1.3, 0.5, 0.62, 0.5, 0.62, "lr"); p.ink(rope, M.slat).slab(-1.26, 1.26, -0.52, 0.52, 0.6);
  p.ink(PAINTS.cloth[seed % 8]!, M.cloth, { phase: 1 }).rod(-1.0, 0.75, -0.42, -1.0, 0.75, 0.42, 0.15); p.ink(PAINTS.cloth[(seed + 3) % 8]!, M.cloth).box(0.1, 1.1, 0.61, 0.7, -0.48, 0.48, "d");
  soul(p, out, -0.25, 0.02, 0.26, 0.1, seed * 7, 1, "elder"); if (seed % 2) soul(p, out, 0.75, 0.02, 0.26, -0.2, seed * 7 + 1, 1, seed % 4 === 1 ? "child" : "dupatta");
}
/** The veranda swing: a painted seat on four chains. */
function swing(p: Press, out: Extras, seed: number, high: number) {
  p.ink(iron, M.iron, { line: 1 }); for (const x of [-1.05, 1.05]) for (const z of [-0.36, 0.36]) p.rod(x, 0.62, z, x, high, z * 0.3, 0.028);
  p.ink(PAINTS.wood[seed % 8]!, M.plank).box(-1.2, 1.2, 0.54, 0.64, -0.45, 0.45, "").box(-1.2, 1.2, 0.8, 1.35, -0.5, -0.42, ""); p.ink(PAINTS.cloth[(seed + 2) % 8]!, M.cloth, { phase: 1 }).box(-1.05, 1.05, 0.64, 0.74, -0.4, 0.4, "d");
  soul(p, out, -0.45, 0.04, 0.12, 0.05, seed * 9 + 1, 1, "dupatta"); if (seed % 3) soul(p, out, 0.5, 0.04, 0.12, -0.1, seed * 9 + 2, 1, seed % 2 ? "child" : "braid");
}

/** What people hang out of the rooms above: blinds, washing, a creeper from the roof. Drawn over the finished wall. */
export function upstairs(p: Press, W: number, k: Look, seed: number, storeys: number, detail: 0 | 1 | 2, bays: { x: number; w: number }[], boxed: (i: number, f: number) => boolean) {
  const r = rnd(seed * 7 + 3), fine = detail > 1;
  for (let f = 0; f < Math.min(storeys, 4); f++) bays.forEach(({ x, w }, i) => {
    if (boxed(i, f)) return;
    const y = GROUND + f * STOREY, a = r();
    if (fine && a < 0.2) { const h = windows(k, x, w, y, f === 0 ? 2.75 : 2.5); for (const o of h) reed(p, o.x, o.w + 0.34, Math.max(...o.head.map((q) => q[1])) + 0.1, 1.1 + 1.3 * r(), 0.16); }
    else if (a > 0.86 && f > 0) washing(p, x - w * 0.44, x + w * 0.44, y + 0.62, 1.1, seed + i * 7 + f, fine);
  });
}

/** From far off: two paints, a dark door, dark windows, and the veranda as a block of shade. */
function distant(p: Press, W: number, k: Look, seed: number, kind: FrontKind, e: number, x0: number) {
  const L = -W / 2, at = 2.3, stuff = k.stuff === M.brick ? M.brick : M.paint;
  p.ink(k.dado!, stuff).face(L, -L, 0, at, 0); p.ink(k.wall, k.stuff).face(L, -L, at, GROUND, 0);
  const pane = (x: number, w: number, y: number, h: number, n: number) => p.ink(k.wood, M.glass, { phase: (seed * 13 + n * 47) & 255 }).quad(x - w / 2, y, 0.03, x + w / 2, y, 0.03, x + w / 2, y + h, 0.03, x - w / 2, y + h, 0.03, [0, 0, 2, 0, 2, 3, 0, 3]);
  if (kind === "shop") { p.ink(k.wall, M.room, { hollow: 0.4 }).face(-e * 4.7 - 1.9, -e * 4.7 + 1.9, 0, 4, 0.03); p.ink(PAINTS.cloth[seed % 8]!, M.cloth, { phase: 1 }).quad(-e * 4.7 - 2.2, 3.0, 1.9, -e * 4.7 + 2.2, 3.0, 1.9, -e * 4.7 + 2.2, 4.0, 0.05, -e * 4.7 - 2.2, 4.0, 0.05, [0, 0, 5, 0, 5, 1, 0, 1]); }
  else if (kind === "gate") { p.ink(k.wood, M.tin).face(x0 - 2.5, x0 + 2.5, 0, 4.05, 0.03); tuft(p, x0 - e * -1.6, 5.0, 0.8, 1.5, BLOOM[seed % 3]!, 5); }
  else if (kind !== "wall") pane(-e * 4.7, 2, 1.9, 2.8, 1);
  if (kind === "old") pane(e * 4.7, 2, 1.9, 2.8, 2);
  if (kind === "wall") for (let i = 0; i < 3; i++) pane(-e * (W / 2 - 2.6 - i * 5), 1.6, 3, 1.9, i);
  if (kind === "veranda") {
    p.ink(k.wall, k.stuff).box(L + 0.1, -L - 0.1, 4.4, GROUND, 0, 2.7, "b"); p.ink(k.trim).box(L, -L, GROUND, GROUND + 0.8, 2.6, 2.75, "bd");
    for (let i = 0; i <= 3; i++) { const X = L + 0.4 + (i * (W - 0.8)) / 3; p.box(X - 0.25, X + 0.25, 0, 4.4, 2.2, 2.6, "bud"); }
    p.ink(k.dado!, M.paint).box(L + 0.1, -L - 0.1, 0, 0.5, 0, 2.7, "bd");
  }
  if (kind !== "gate") p.ink(k.wood, M.plank).face(x0 - 1.2, x0 + 1.2, 0.4, 4, 0.03);
}
