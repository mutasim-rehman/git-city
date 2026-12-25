import { spot, type Street } from "@/lib/city/junctions";
import { BRIDGES, BRIDGE_HALF, FLIGHT, HOUSES, JETTIES, JETTY_HALF, LANES, LIGHT, PATH, PIER, QUAY, STAIRS, TERRACE, flightY, laneY, ridgeY, type House } from "@/lib/city/harbour";
import { FOOT, REACH, type Place } from "@/lib/city/passEdges";
import { drawnLand, hash } from "@/lib/city/relief";
import { net, skiff } from "../build/boats";
import { awning, iron, jharoka, lantern, lime, rnd } from "../build/facade";
import type { Floor } from "../build/floor";
import { M, hole, hood, reveal, wall, type Hole, type Press, type Pt } from "../build/press";
import { barrel, bench, chai, charpai, crate, matkas, pots, tables, tyre } from "../build/props";
import type { Block } from "../build/rails";
import { sow, type Garden } from "../nature/garden";
import { seen } from "../palette";
import type { Stone } from "./hills";
import { bearing, cliffs } from "./passage";
import { hamlet, home, prayer, terrace } from "./village";

/**
 * Saffron harbour. You come down a stone bridge onto a low quay. The water and the
 * boats are on one side, white houses with tiled roofs on the other, the village
 * climbs the hill behind them, and the lighthouse stands on its rock at the end.
 */
const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
const s = seen, WEST = -PI / 2;
const STONE = s("#cda682"), PAVE = s("#dcae8e"), TIDE = s("#7a6a52"), DARK = s("#4f3328"), TILE = s("#c4573c"), RIM = s("#9c4433"), TIMBER = s("#9a6a42"), OLD = s("#74503a"), ROPE = s("#d2aa6c");
const WHITE = s("#f6e9d4"), NET = s("#2f8077"), GLOW = s("#ffc766"), GLASS = s("#6b8f94"), FISH = s("#c3cfca"), SCALE = s("#5d808c"), GOLD = s("#e2a63a"), RED = s("#c23a34"), STEEL = s("#3a4146");
const BED = -10, SEA = -7;

/* ---- pieces used in several places ---- */
/** Steps that climb from the front (z = 0) to the back, with a low wall on either side. */
function stairs(p: Press, half: number, run: number, rise: number, foot: (t: number) => number, cheek = 0.7) {
  const n = max(2, round(rise / 0.38)), m = max(1, ceil(run / 9));
  p.ink(s("#e3bd98"), M.block);
  for (let i = 0; i < n; i++) p.ink(s("#c79a78"), M.paint).face(-half, half, (i * rise) / n, ((i + 1) * rise) / n, (-i * run) / n).ink(s("#e6c3a0"), M.paint).slab(-half, half, (-(i + 1) * run) / n, (-i * run) / n, ((i + 1) * rise) / n);
  if (!cheek) return;
  for (const e of [-1, 1]) for (let i = 0; i < m; i++) {
    const a = i / m, b = (i + 1) / m, x0 = min(e * half, e * (half + 0.42)), x1 = max(e * half, e * (half + 0.42)), A = a * rise + cheek, B = b * rise + cheek, za = -a * run, zb = -b * run, la = min(A - 0.2, foot(a)), lb = min(B - 0.2, foot(b));
    const ca = max(la, A - cheek - 0.55), cb = max(lb, B - cheek - 0.55);
    p.ink(WHITE, M.plaster, { phase: 120 }).quad(x0, cb, zb, x0, ca, za, x0, A, za, x0, B, zb).quad(x1, ca, za, x1, cb, zb, x1, B, zb, x1, A, za);
    if (ca - la > 0.3 || cb - lb > 0.3) p.ink(STONE, M.block).quad(x0, lb, zb, x0, la, za, x0, ca, za, x0, cb, zb).quad(x1, la, za, x1, lb, zb, x1, cb, zb, x1, ca, za).ink(lime).rod(x0, ca, za, x0, cb, zb, 0.09).rod(x1, ca, za, x1, cb, zb, 0.09);
    p.ink(lime).quad(x0 - 0.07, A + 0.12, za, x1 + 0.07, A + 0.12, za, x1 + 0.07, B + 0.12, zb, x0 - 0.07, B + 0.12, zb);
    for (const [x, q] of [[x0 - 0.07, -1], [x1 + 0.07, 1]] as const) if (q < 0) p.quad(x, B, zb, x, A, za, x, A + 0.12, za, x, B + 0.12, zb); else p.quad(x, A, za, x, B, zb, x, B + 0.12, zb, x, A + 0.12, za);
    if (!i) p.ink(WHITE, M.plaster, { phase: 120 }).face(x0, x1, la, A, za).ink(lime).face(x0 - 0.07, x1 + 0.07, A, A + 0.12, za + 0.02);
  }
}
/** A rope or a chain that hangs between two points. */
function slack(p: Press, a: readonly [number, number, number], b: readonly [number, number, number], drop: number, r: number, n = 4) {
  let [x, y, z] = a;
  for (let i = 1; i <= n; i++) { const t = i / n, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t - 4 * drop * t * (1 - t), Z = a[2] + (b[2] - a[2]) * t; p.rod(x, y, z, X, Y, Z, r); [x, y, z] = [X, Y, Z]; }
}
/** A double door of painted planks in a heavy timber frame. */
function door(p: Press, x: number, w: number, h: number, wood: string, z = -0.5) {
  const l = x - w / 2, r = x + w / 2, t = 0.2;
  p.ink(wood, M.plank).face(l, r, 0, h, z).ink(wood);
  for (const e of [-1, 1]) for (const [y0, y1] of [[0.32, h * 0.42], [h * 0.5, h - 0.34]] as const) { const a = x + e * w * 0.25; p.box(a - w * 0.15, a + w * 0.15, y0, y1, z, z + 0.07); }
  p.box(x - 0.06, x + 0.06, 0, h, z, z + 0.1, "bud").box(l, r, h * 0.44, h * 0.48, z, z + 0.08, "blr");
  p.box(l - t, l + 0.02, 0, h, -0.1, 0.13, "bd").box(r - 0.02, r + t, 0, h, -0.1, 0.13, "bd").box(l - t - 0.16, r + t + 0.16, h, h + 0.28, -0.1, 0.19, "b");
  p.ink(iron, M.iron).box(x - 0.2, x - 0.1, h * 0.44, h * 0.56, z + 0.1, z + 0.17).box(x + 0.1, x + 0.2, h * 0.44, h * 0.56, z + 0.1, z + 0.17);
}
/** A small window with its bars, its sill, and shutters folded back against the wall. */
function pane(p: Press, q: Hole, wood: string, seed: number, shut = true) {
  const top = q.head[0]![1], l = q.x - q.w / 2, r = q.x + q.w / 2, w = q.w * 0.48;
  p.ink(GLASS, M.glass, { phase: (seed * 47 + round(q.x * 13)) & 255 }).face(l, r, q.foot, top, -0.32, [0, 0, 1, 0, 1, 2, 0, 2]);
  p.ink(wood).box(q.x - 0.05, q.x + 0.05, q.foot, top, -0.32, -0.22, "bud").box(l, r, (q.foot + top) / 2 - 0.05, (q.foot + top) / 2 + 0.05, -0.32, -0.22, "blr");
  p.box(l - 0.16, r + 0.16, top, top + 0.17, -0.05, 0.1).ink(lime).box(l - 0.2, r + 0.2, q.foot - 0.16, q.foot, -0.3, 0.17);
  if (shut) p.ink(wood, M.slat).box(l - w - 0.05, l - 0.05, q.foot, top, 0, 0.09).box(r + 0.05, r + w + 0.05, q.foot, top, 0, 0.09);
}

/* ---- houses ---- */
type Plan = Omit<House, "z" | "back"> & { D: number };
function roofOver(p: Press, o: Plan, wallPaint: string) {
  const { W, D, seed } = o, H = o.low + o.high, X = W + 0.26, e = 0.8, white = (a: number[]) => p.ink(wallPaint, M.plaster, { phase: 120 }).quad(...(a as [number, number, number, number, number, number, number, number, number, number, number, number]));
  const stack = (x: number, y: number, z: number, h: number) => { p.ink(wallPaint, M.plaster, { phase: 120 }).box(x - 0.55, x + 0.55, y, y + h, z - 0.5, z + 0.5, "ud").ink(TILE).box(x - 0.7, x + 0.7, y + h, y + h + 0.2, z - 0.65, z + 0.65, "").ink(RIM).lathe([[0.2, y + h + 0.2], [0.17, y + h + 0.66]], x - 0.24, 0, z, 6, false).lathe([[0.2, y + h + 0.2], [0.17, y + h + 0.6]], x + 0.24, 0, z, 6, false); };
  const eave = (y: number, z: number, back = false) => {
    // The thickness of the tiles along the edge, and the dark under them.
    p.at(0, 0, back ? -D : 0, back ? PI : 0, () => { p.ink(RIM).box(-X, X, y - 0.17, y + 0.02, z - 0.1, z, "b").ink(DARK, M.paint, { hollow: 0.6 }).quad(-X, H - 0.04, 0, X, H - 0.04, 0, X, y - 0.16, z, -X, y - 0.16, z); });
  };
  if (o.roof === "lean") {
    const R = D * 0.15, k = R / D, y0 = H + 0.1 - k * e, y1 = H + 0.14 + R + k * 0.3;
    p.ink(TILE, M.tin).quad(-X, y0, e, X, y0, e, X, y1, -D - 0.3, -X, y1, -D - 0.3);
    eave(y0, e);
    p.ink(RIM).rod(-X, y0, e, -X, y1, -D - 0.3, 0.1).rod(X, y0, e, X, y1, -D - 0.3, 0.1);
    white([W, H, 0, W, H, -D, W, H + R, -D, W, H + 0.02, 0]); white([-W, H, -D, -W, H, 0, -W, H + 0.02, 0, -W, H + R, -D]); white([W, H, -D, -W, H, -D, -W, H + R, -D, W, H + R, -D]);
    stack((seed % 2 ? 1 : -1) * W * 0.55, H + R * 0.4, -D * 0.5, 1.9); if (seed % 3 === 0) stack((seed % 2 ? 1 : -1) * (W * 0.55 - 2.3), H + R * 0.5, -D * 0.62, 1.7);
  } else if (o.roof === "ridge") {
    const R = D * 0.21, y0 = H + 0.1 - (R / D) * 2 * e, y1 = H + 0.14 + R;
    p.ink(TILE, M.tin).quad(-X, y0, e, X, y0, e, X, y1, -D / 2, -X, y1, -D / 2).quad(X, y0, -D - e, -X, y0, -D - e, -X, y1, -D / 2, X, y1, -D / 2);
    eave(y0, e); eave(y0, e, true);
    p.ink(RIM).rod(-X, y1, -D / 2, X, y1, -D / 2, 0.16).rod(-X, y0, e, -X, y1, -D / 2, 0.1).rod(X, y0, e, X, y1, -D / 2, 0.1).rod(-X, y0, -D - e, -X, y1, -D / 2, 0.1).rod(X, y0, -D - e, X, y1, -D / 2, 0.1);
    white([W, H, 0, W, H, -D, W, H + R, -D / 2, W, H + R, -D / 2]); white([-W, H, -D, -W, H, 0, -W, H + R, -D / 2, -W, H + R, -D / 2]);
    stack((seed % 2 ? -1 : 1) * W * 0.6, H + R * 0.4, -D * 0.34, 2.3);
  } else if (o.roof === "gable") {
    const R = W * 0.5, y0 = H - 0.22, y1 = H + R + 0.16, Q = W + 0.5;
    p.ink(TILE, M.tin).quad(Q, y0, e, Q, y0, -D - 0.3, 0, y1, -D - 0.3, 0, y1, e).quad(-Q, y0, -D - 0.3, -Q, y0, e, 0, y1, e, 0, y1, -D - 0.3);
    p.ink(DARK, M.paint, { hollow: 0.6 }).quad(Q, y0 - 0.14, 0, Q, y0 - 0.14, e, 0, y1 - 0.14, e, 0, y1 - 0.14, 0).quad(-Q, y0 - 0.14, e, -Q, y0 - 0.14, 0, 0, y1 - 0.14, 0, 0, y1 - 0.14, e);
    p.ink(RIM).rod(0, y1, e, 0, y1, -D - 0.3, 0.16).rod(Q, y0 - 0.03, e, 0, y1 - 0.03, e, 0.13).rod(-Q, y0 - 0.03, e, 0, y1 - 0.03, e, 0.13);
    white([-W, H, 0, W, H, 0, 0.01, H + R, 0, -0.01, H + R, 0]); white([W, H, -D, -W, H, -D, -0.01, H + R, -D, 0.01, H + R, -D]);
    const disc = (r: number): Pt[] => Array.from({ length: 10 }, (_, i) => [r * cos((i * PI) / 5), H + R * 0.4 + r * sin((i * PI) / 5)]);
    p.ink(lime).plate(disc(0.68), 0, 0.08).ink(DARK, M.paint, { hollow: 0.5 }).plate(disc(0.48), 0.08, 0.1);
    stack((seed % 2 ? -1 : 1) * W * 0.5, H + R * 0.2, -D * 0.6, 2.4);
  } else {
    // A flat roof to sleep on: a parapet with a tiled coping, and what people keep up there.
    const t = 0.4, y = H + 0.95, r = rnd(seed + 5);
    p.ink(wallPaint, M.plaster, { phase: 120 }).box(-W, W, H, y, -t, 0, "ud").box(-W, W, H, y, -D, -D + t, "udb").box(-W, -W + t, H, y, -D + t, -t, "udfb").box(W - t, W, H, y, -D + t, -t, "udfb");
    p.quad(W, H, -D, -W, H, -D, -W, y, -D, W, y, -D);
    p.ink(TILE).box(-W - 0.16, W + 0.16, y, y + 0.2, -t - 0.1, 0.2, "b").box(-W - 0.16, -W + t + 0.1, y, y + 0.2, -D - 0.16, -t, "fb").box(W - t - 0.1, W + 0.16, y, y + 0.2, -D - 0.16, -t, "fb").box(-W, W, y, y + 0.2, -D - 0.16, -D + t + 0.1, "lr");
    p.ink(s("#d39a78"), M.roof).slab(-W + t, W - t, -D + t, -t, H + 0.06);
    p.ink(s("#3d6f8c")).lathe([[0.9, 0.5], [0.9, 1.9], [0.3, 2.4]], W - 1.9, H, -D + 2, 9, false);
    for (let k = 0; k < 4; k++) { const u = -W * 0.75 + k * 1.5, v = u + 0.9 + 0.4 * r(), z = -D * 0.45, c = [RED, s("#e9ae3c"), s("#2f6f9f"), WHITE][k]!; for (const f of [0, 1]) { const [a, b] = f ? [v, u] : [u, v]; p.ink(c, M.cloth).quad(a, H + 1.1, z, b, H + 1.1, z, b, H + 2.4, z, a, H + 2.4, z, [0, 0, 1, 0, 1, 1, 0, 1]); } }
    p.ink(OLD).rod(-W * 0.85, H, -D * 0.45, -W * 0.85, H + 2.5, -D * 0.45, 0.06).rod(-W * 0.75 + 6.3, H, -D * 0.45, -W * 0.75 + 6.3, H + 2.5, -D * 0.45, 0.06).rod(-W * 0.85, H + 2.42, -D * 0.45, -W * 0.75 + 6.3, H + 2.42, -D * 0.45, 0.025);
  }
}
/** A plastered house. Its front is the plane z = 0, W to either side, and it runs back to -D. */
function cottage(p: Press, o: Plan) {
  const { W, D, low, high, trade, seed } = o, H = low + high, e = seed % 2 ? 1 : -1, paint = s(o.paint), wood = s(o.wood), worn = seed % 5 < 3 ? 40 : 120, holes: Hole[] = [], up: Hole[] = [];
  let entry: Hole | null = null, shop: Hole | null = null;
  const flat = (x: number, w: number, y0: number, y1: number) => { const h = hole("flat", x, w, y0, y1, 0); holes.push(h); return h; };
  if (trade === "home") { entry = flat(e * W * 0.4, 2.5, 0, 3.2); flat(-e * W * 0.44, 1.5, 1.4, 2.95); if (W > 5.8) flat(-e * W * 0.02, 0.9, 1.9, 2.8); }
  else if (trade === "store") { entry = flat(e * W * 0.16, 3.7, 0, 3.7); flat(-e * W * 0.68, 1.1, 2.1, 3.2); }
  else if (trade === "shop") { shop = flat(e * W * 0.32, min(4.9, W * 0.92), 0.95, 3.35); entry = flat(-e * W * 0.6, 1.9, 0, 3.1); }
  else for (const k of [-1, 1]) holes.push(hole("segment", k * W * 0.45, W * 0.68, 0, 2.5, 0.8, 5));
  holes.sort((a, b) => a.x - b.x);
  p.ink(paint, M.plaster, { phase: worn }); wall(p, -W, W, 0, low, holes, 0);
  p.ink(paint, M.plaster, { phase: 120, hollow: 0.14 }); for (const h of holes) reveal(p, h, h === entry ? -0.5 : -0.62, 0, h.foot > 0);
  if (high > 2) {
    const n = max(2, round((2 * W) / 3.7)), mid = floor(n / 2);
    for (let i = 0; i < n; i++) if (!(o.balcony && i === mid)) up.push(hole("flat", -W + ((i + 0.5) * 2 * W) / n, 1.25, low + 1.15, low + 2.8, 0));
    p.ink(paint, M.plaster, { phase: worn }); wall(p, -W, W, low, H, up, 0);
    p.ink(paint, M.plaster, { phase: 120, hollow: 0.14 }); for (const h of up) reveal(p, h, -0.34, 0, false);
    up.forEach((h, i) => pane(p, h, wood, seed + i, true));
    if (o.balcony) jharoka(p, -W + ((mid + 0.5) * 2 * W) / n, low + 0.1, 3.3, high * 1.02, 1.5, wood, lime, seed, true);
  } else if (high) p.ink(paint, M.plaster, { phase: 120 }).face(-W, W, low, H, 0);
  if (high) p.ink(lime).box(-W, W, low - 0.1, low + 0.08, 0, 0.13, "blr");
  p.ink(paint, M.plaster, { phase: worn }).quad(-W, 0, -D, -W, 0, 0, -W, H, 0, -W, H, -D).quad(W, 0, 0, W, 0, -D, W, H, -D, W, H, 0);
  p.ink(paint, M.plaster, { phase: 120 }).quad(W, 0, -D, -W, 0, -D, -W, H, -D, W, H, -D);
  // A stone ledge to sit on along the foot of the wall, broken by the doors.
  let at = -W;
  p.ink(STONE, M.block);
  for (const h of [...holes.filter((q) => !q.foot), null]) { const to = h ? h.x - h.w / 2 - 0.26 : W; if (to - at > 0.4) p.box(at, to, 0, 0.62, 0, 0.5, "bd"); if (h) at = h.x + h.w / 2 + 0.26; }
  if (entry) { door(p, entry.x, entry.w, entry.head[0]![1], wood); p.ink(STONE, M.block).box(entry.x - entry.w / 2 - 0.35, entry.x + entry.w / 2 + 0.35, 0, 0.17, 0, 0.9, "bd"); lantern(p, entry.x + e * (entry.w / 2 + 0.62), entry.head[0]![1] - 0.62, 0.55, 1, GLOW, 0.3); if (seed % 5) p.shine(entry.x + e * (entry.w / 2 + 0.4), 0, 0.9, 6, 0.7, 1); p.ink(iron, M.iron).rod(entry.x + e * (entry.w / 2 + 0.62), entry.head[0]![1] + 0.3, 0, entry.x + e * (entry.w / 2 + 0.62), entry.head[0]![1] + 0.3, 0.6, 0.035); }
  for (const h of holes) if (h !== entry && h !== shop && h.foot) pane(p, h, wood, seed, h.w > 1);
  const inside = (h: Hole, top: number, depth: number, tone: number) => {
    const l = h.x - h.w / 2, r = h.x + h.w / 2;
    p.ink(s("#d9973f"), M.room, { phase: tone & 63 }).quad(l, h.foot, -depth, r, h.foot, -depth, r, top, -depth, l, top, -depth, undefined, [0.42, 0.95]);
    p.ink(s("#c98a42"), M.room, { phase: (tone + 9) & 63 }).quad(l, h.foot, -0.6, l, h.foot, -depth, l, top, -depth, l, top, -0.6, undefined, [0.5, 0.95]).quad(r, h.foot, -depth, r, h.foot, -0.6, r, top, -0.6, r, top, -depth, undefined, [0.5, 0.95]);
    p.ink(DARK, M.paint, { hollow: 0.85 }).slab(l, r, -depth, -0.6, top, true).ink(s("#b48a72"), M.paving, { hollow: 0.25 }).slab(l, r, -depth, 0, h.foot + 0.02);
  };
  if (shop) {
    inside(shop, 3.35, 2.4, seed * 7);
    p.shine(shop.x, 0, 1.6, 7, 0.95);
    const l = shop.x - shop.w / 2, n = max(3, round(shop.w / 0.95)), b = shop.w / n;
    p.ink(wood, M.plank).box(l - 0.1, l + shop.w + 0.1, 0.62, 1.02, -0.1, 1.05, "b").ink(OLD).box(l, l + 0.14, 0, 0.62, 0.75, 0.92).box(l + shop.w - 0.14, l + shop.w, 0, 0.62, 0.75, 0.92);
    for (let i = 0; i < n; i++) p.ink([GOLD, s("#8a9a3a"), RED, s("#d9702f"), FISH, s("#e6c860")][(i + seed) % 6]!, M.goods, { phase: (i * 41 + seed) & 255 }).lathe([[0.42, 0], [0.38, 0.16], [0.2, 0.34], [0.02, 0.4]], l + (i + 0.5) * b, 1.02, 0.5, 8, true);
  }
  if (trade === "tea") for (const h of holes) inside(h, 3.28, 3.2, seed * 5 + round(h.x));
  if (o.cloth) {
    const c = s(o.cloth), tea = trade === "tea", x = tea ? 0 : shop!.x, w = tea ? 2 * W - 0.5 : shop!.w + 1.1, out = tea ? 3.7 : 2.7, y = low - 0.22;
    awning(p, x, y, w, out, c, !!o.striped, true, seed);
    if (tea) { p.ink(OLD); for (const k of [-1, 0, 1]) p.rod(k * (w / 2 - 0.12), 0, out - 0.12, k * (w / 2 - 0.12), y - 0.98, out - 0.12, 0.08); }
    if (tea) for (const k of [-0.5, 0.5]) { lantern(p, k * W, y - 2, out * 0.5, 0.85, GLOW, 0.9); p.shine(k * W, 0, out * 0.5, 7.5, 0.9, k > 0 ? 0 : 1); }
  }
  if (o.cell !== undefined) { const w = min(2 * W - 1.4, 6); p.ink(OLD).box(-w / 2 - 0.08, w / 2 + 0.08, low + 0.1, low + 1.04, 0, 0.2); }
  roofOver(p, o, paint);
}

/* ---- things on the quay ---- */
const FLESH: Pt[] = [[0, 0.98], [0.09, 0.86], [0.14, 0.6], [0.12, 0.34], [0.05, 0.16], [0.14, 0], [0, 0.07], [-0.14, 0], [-0.05, 0.16], [-0.12, 0.34], [-0.14, 0.6], [-0.09, 0.86]];
/** Fish hung out to dry on a pole. */
function rack(p: Press, seed: number) {
  const r = rnd(seed), w = 2.5;
  p.ink(OLD); for (const e of [-1, 1]) p.rod(e * w, 0, -0.5, e * w, 3.1, 0.05, 0.09).rod(e * w, 0, 0.6, e * w, 3.1, 0.05, 0.09);
  p.rod(-w - 0.5, 2.98, 0.05, w + 0.5, 3.04, 0.05, 0.075);
  for (let i = 0; i < 8; i++) { const x = -w + 0.45 + i * 0.6, k = 1.05 + 0.4 * r(); p.at(x, 2.9 - k, 0.05, (r() - 0.5) * 0.9, () => { p.ink(i % 3 === 1 ? SCALE : FISH).plate(FLESH.map(([a, b]): Pt => [a * k * 1.15, b * k]), -0.05, 0.05, true).ink(STEEL).rod(0, k, 0, 0, k + 0.12, 0, 0.018); }); }
}
/** A net spread between posts, to be mended. */
function frame(p: Press, w: number, c: string) {
  const n = 7, y = (t: number) => 2.9 - 1.5 * t * (1 - t);
  p.ink(OLD).rod(-w, 0, 0, -w, 3.1, 0, 0.1).rod(w, 0, 0, w, 3.1, 0, 0.1).rod(-w, 0, 0.9, -w, 2.4, 0, 0.06).rod(w, 0, 0.9, w, 2.4, 0, 0.06);
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, xa = -w + 2 * w * a, xb = -w + 2 * w * b, za = 0.35 * sin(a * 9), zb = 0.35 * sin(b * 9), uv = [a * w * 2, 0, b * w * 2, 0, b * w * 2, 2.6, a * w * 2, 2.6];
    p.ink(c, M.jali, { phase: 10 }).quad(xa, 0.3, za, xb, 0.3, zb, xb, y(b), 0, xa, y(a), 0, uv).quad(xb, 0.3, zb, xa, 0.3, za, xa, y(a), 0, xb, y(b), 0, [uv[2]!, 0, uv[0]!, 0, uv[0]!, 2.6, uv[2]!, 2.6]);
    p.ink(ROPE).rod(xa, y(a), 0, xb, y(b), 0, 0.045).ink(i % 3 ? GOLD : RED).lathe([[0.03, -0.14], [0.16, 0], [0.03, 0.14]], xa + 0.2, y(a) - 0.06, 0.02, 6, true);
  }
}
/** A cane basket, full or empty. */
const basket = (p: Press, x: number, z: number, k: number, full: number) => {
  p.ink(s("#c18f4e"), M.jali, { phase: 10 }).lathe([[0.52 * k, 0], [0.7 * k, 0.5 * k], [0.76 * k, 0.56 * k]], x, 0, z, 9, true).ink(OLD).lathe([[0.76 * k, 0.5 * k], [0.8 * k, 0.56 * k], [0.72 * k, 0.6 * k], [0.62 * k, 0.4 * k], [0.02, 0.36 * k]], x, 0, z, 9, true);
  if (full) p.ink(full === 1 ? FISH : [GOLD, RED][full - 2] ?? GOLD, M.goods, { phase: 40 * full }).lathe([[0.64 * k, 0.44 * k], [0.5 * k, 0.66 * k], [0.02, 0.76 * k]], x, 0, z, 9, true);
};
const coil = (p: Press, x: number, z: number) => p.ink(ROPE).lathe([[0.66, 0], [0.7, 0.1], [0.64, 0.18], [0.68, 0.28], [0.6, 0.38], [0.36, 0.38], [0.32, 0.1]], x, 0, z, 11, true).rod(x + 0.6, 0.05, z, x + 1.7, 0.05, z + 0.5, 0.05);
const anchor = (p: Press) => { p.ink(STEEL, M.iron).rod(0, 0.14, -1.2, 0, 0.3, 1.1, 0.09).rod(-0.55, 0.3, 0.86, 0.55, 0.3, 0.86, 0.06); let q: Pt = [-0.9, -0.55]; for (let i = 1; i <= 6; i++) { const a = -0.9 + (i / 6) * 1.8, z = -1.2 + 0.72 * a * a; p.rod(q[0], 0.14, i === 1 ? -0.62 : q[1], a, 0.14, z, 0.09); q = [a, z]; } };
/** A lamp on a timber post. */
const post = (p: Press) => { p.ink(OLD).rod(0, 0, 0, 0, 6.6, 0, 0.15).rod(0, 6.2, 0, 1.5, 6.4, 0, 0.09).rod(0, 5.2, 0, 1, 6.3, 0, 0.06).ink(STONE, M.block).box(-0.5, 0.5, 0, 0.55, -0.5, 0.5, "d"); lantern(p, 1.3, 4.7, 0, 1.45, GLOW, 0.7); p.shine(1.3, 0, 0, 10, 1, 1); };

/* ---- the quay and what stands on it ---- */
/** Two bridges of three arches bring the road down from the pier to the quay. */
function bridge(g: Floor, blocks: Block[], z: number) {
  const L = QUAY.x0 - PIER, p = g.at(PIER + L / 2, z), half = BRIDGE_HALF, top = (x: number) => 0.15 + ((QUAY.y - 0.15) * x) / L;
  const arches = [7.8, 22, 36.2].map((c) => ({ c, rise: top(c) - 1.15 + 8.2 }));
  for (const e of [1, -1]) p.at(PIER + L / 2, 0, z, e > 0 ? 0 : PI, () => {
    const deck = (x: number) => top(L / 2 + e * x), hs = arches.map(({ c, rise }) => hole("round", e * (c - L / 2), 11, BED, -8.2, rise, 7)).sort((a, b) => a.x - b.x);
    let at = -L / 2;
    const pier = (a: number, b: number) => p.ink(STONE, M.block).quad(a, BED, half, b, BED, half, b, deck(b), half, a, deck(a), half).ink(TIDE, M.block).face(a, b, BED, SEA + 0.6, half + 0.07);
    for (const h of hs) { pier(at, h.x - h.w / 2); p.ink(STONE, M.block).ribbon(h.head, h.head.map(([x]): Pt => [x, deck(x)]), half); at = h.x + h.w / 2; }
    pier(at, L / 2);
    for (const h of hs) hood(p.ink(s("#e0a07c"), M.ring), h, 0.55, half, half + 0.16, 0.4);
    if (e > 0) for (const h of hs) { p.ink(STONE, M.block, { hollow: 0.35 }); reveal(p, h, -half, half, false); }
    // Cutwaters, then the parapet.
    for (let i = 0; i < hs.length - 1; i++) { const m = (hs[i]!.x + hs[i + 1]!.x) / 2; p.ink(STONE, M.block).quad(m - 1.6, BED, half, m, BED, half + 1.7, m, SEA + 2, half + 1.7, m - 1.6, SEA + 2, half).quad(m, BED, half + 1.7, m + 1.6, BED, half, m + 1.6, SEA + 2, half, m, SEA + 2, half + 1.7).ink(lime).quad(m - 1.6, SEA + 2, half, m, SEA + 2, half + 1.7, m, SEA + 2.8, half, m, SEA + 2.8, half).quad(m, SEA + 2, half + 1.7, m + 1.6, SEA + 2, half, m, SEA + 2.8, half, m, SEA + 2.8, half); }
    for (let i = 0; i < 4; i++) {
      const a = -L / 2 + (i * L) / 4, b = a + L / 4, A = deck(a), B = deck(b), h = 0.95, i0 = half - 0.5;
      p.ink(WHITE, M.plaster, { phase: 120 }).quad(a, A, half, b, B, half, b, B + h, half, a, A + h, half).quad(b, B - 0.1, i0, a, A - 0.1, i0, a, A + h, i0, b, B + h, i0);
      p.ink(lime).quad(a, A + h + 0.14, half + 0.1, b, B + h + 0.14, half + 0.1, b, B + h + 0.14, i0 - 0.1, a, A + h + 0.14, i0 - 0.1).quad(a, A + h - 0.04, half + 0.1, b, B + h - 0.04, half + 0.1, b, B + h + 0.14, half + 0.1, a, A + h + 0.14, half + 0.1).quad(b, B + h - 0.04, i0 - 0.1, a, A + h - 0.04, i0 - 0.1, a, A + h + 0.14, i0 - 0.1, b, B + h + 0.14, i0 - 0.1);
      blocks.push([PIER + L / 2 + e * (a + b) / 2, z + e * (half - 0.25), L / 8, 0.3, 2 + abs(A - B), "rail", 0, min(A, B)]);
    }
    for (const x of [-L / 2 + 0.6, -L / 6, L / 6, L / 2 - 0.6]) p.ink(STONE, M.block).box(x - 0.55, x + 0.55, deck(x) - 0.3, deck(x) + 1.5, half - 0.78, half + 0.25, "d").ink(lime).box(x - 0.7, x + 0.7, deck(x) + 1.5, deck(x) + 1.72, half - 0.93, half + 0.4, "");
  });
  for (let i = 0; i < 4; i++) { const a = PIER + (i * L) / 4, b = a + L / 4; p.ink(PAVE, M.paving).quad(a, top(a - PIER), z + half - 0.5, b, top(b - PIER), z + half - 0.5, b, top(b - PIER), z - half + 0.5, a, top(a - PIER), z - half + 0.5); }
}
/** A timber jetty with rope rails. */
function jetty(g: Floor, blocks: Block[], z: number, l: number) {
  const x1 = QUAY.x0, x0 = x1 - l, y = QUAY.y, p = g.at(x0 + l / 2, z), h = JETTY_HALF, n = round(l / 4.6);
  p.at(0, y, z, 0, () => {
    p.ink(TIMBER, M.plank).box(x0, x1 + 0.4, -0.26, 0, -h, h, "dr").ink(OLD).box(x0, x1, -0.62, -0.26, -h + 0.2, -h + 0.5, "ud").box(x0, x1, -0.62, -0.26, h - 0.5, h - 0.2, "ud").ink(DARK, M.paint, { hollow: 0.6 }).slab(x0, x1, -h, h, -0.27, true);
    for (const e of [-1, 1]) for (let i = 0; i <= n; i++) {
      const x = x0 + 0.3 + (i * (l - 1)) / n, tall = 1.25 + 0.5 * hash(i, round(z) + e);
      p.ink(OLD).lathe([[0.27, BED - y], [0.25, tall], [0.02, tall + 0.05]], x, 0, e * (h + 0.12), 7, true).ink(ROPE).lathe([[0.31, 0.72], [0.34, 0.8], [0.31, 0.95]], x, 0, e * (h + 0.12), 7, true);
      if (i) { p.ink(ROPE, M.paint, { line: 1 }); slack(p, [x - (l - 1) / n, 0.84, e * (h + 0.12)], [x, 0.84, e * (h + 0.12)], 0.2, 0.05, 3); }
    }
    p.ink(ROPE, M.paint, { line: 1 }); slack(p, [x0 + 0.3, 0.84, -h], [x0 + 0.3, 0.84, h], 0.2, 0.05, 3);
    p.at(x0 + 1.4, 0, h - 0.6, 0, () => crate(p, round(-z) % 3)); coil(p, x0 + 1.2, -h + 0.9);
    p.at(x0 + 0.5, 0, -h + 0.1, PI, () => { p.ink(OLD).rod(0, 0, 0, 0, 4.6, 0, 0.11).rod(0, 4.4, 0, 0.9, 4.5, 0, 0.06); lantern(p, 0.8, 3.1, 0, 1.2, GLOW, 0.5); p.shine(0.8, 0, 0, 7, 0.85, 1); });
  });
  for (const e of [-1, 1]) blocks.push([x0 + l / 2, z + e * (h + 0.1), l / 2, 0.2, 1.4, "rail", 0, y]);
  blocks.push([x0 + 0.3, z, 0.2, h, 1.4, "rail", 0, y]);
}
function quay(g: Floor, blocks: Block[]) {
  const { x0, x1, z0, z1, y } = QUAY, n = 18, L = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const c = z0 + (i + 0.5) * L, p = g.at((x0 + x1) / 2, c), open = i % 3 === 1 && !BRIDGES.some((b) => abs(b - c) < 10) ? [hole("round", 0, 3.4, BED, -7.2, 1.35, 6)] : [];
    p.ink(PAVE, M.paving).slab(x0 + 0.8, x1, c - L / 2, c + L / 2, y);
    p.at(x0, 0, c, WEST, () => {
      p.ink(STONE, M.block); wall(p, -L / 2, L / 2, BED, y - 0.24, open, 0);
      p.ink(TIDE, M.block); if (open.length) p.face(-L / 2, -1.7, BED, SEA + 0.55, 0.07).face(1.7, L / 2, BED, SEA + 0.55, 0.07); else p.face(-L / 2, L / 2, BED, SEA + 0.55, 0.07);
      for (const h of open) { p.ink(STONE, M.block, { hollow: 0.4 }); reveal(p, h, -1.6, 0, false); p.ink(DARK, M.paint, { hollow: 0.9 }).face(-1.7, 1.7, BED, -5.7, -1.6); hood(p.ink(s("#e0a07c"), M.ring), h, 0.42, 0, 0.12, 0.3); }
    });
  }
  for (const [z, yaw] of [[z1, 0], [z0, PI]] as const) { const p = g.at(x0 + 10, z); p.at((x0 + x1) / 2, 0, z, yaw, () => p.ink(STONE, M.block).face((x0 - x1) / 2, (x1 - x0) / 2, BED, y, 0).ink(TIDE, M.block).face((x0 - x1) / 2, (x1 - x0) / 2, BED, SEA + 0.55, 0.07).ink(WHITE, M.plaster, { phase: 120 }).box((x0 - x1) / 2, yaw ? -8 : (x1 - x0) / 2, y, y + 0.9, -0.5, 0).ink(lime).box((x0 - x1) / 2, yaw ? -8 : (x1 - x0) / 2, y + 0.9, y + 1.08, -0.6, 0.1)); }
  blocks.push([(x0 + x1) / 2, z1 - 0.3, (x1 - x0) / 2, 0.4, 1.6, "rail", 0, y], [(x0 + 1840) / 2, z0 + 0.3, (1840 - x0) / 2, 0.4, 1.6, "rail", 0, y]);
  // Stone blocks joined by chains stand along the edge, with mooring piles in the water between them.
  const gaps = [...BRIDGES.map((z) => [z, BRIDGE_HALF + 0.3]), ...JETTIES.map(([z]) => [z, JETTY_HALF + 0.5])].sort((a, b) => a[0]! - b[0]!) as [number, number][];
  for (const [z, w] of gaps) g.at(x0, z).ink(PAVE, M.paving).slab(x0 - 0.2, x0 + 0.85, z - w, z + w, y).ink(STONE, M.block).quad(x0, y - 0.25, z - w, x0, y - 0.25, z + w, x0, y, z + w, x0, y, z - w);
  let from = z0 + 1;
  for (const [z, w] of [...gaps, [z1, 1] as [number, number]]) {
    const to = z - w, m = max(1, round((to - from) / 8.4)), d = (to - from) / m;
    // Long kerb stones.
    const a0 = from === z0 + 1 ? z0 : from, b0 = z === z1 ? z1 : to, c = round((b0 - a0) / 3.7);
    for (let k = 0; k < c; k++) { const u = a0 + ((b0 - a0) * k) / c, v = a0 + ((b0 - a0) * (k + 1)) / c; g.at(x0, u).at(x0, 0, (u + v) / 2, WEST, () => g.at(x0, u).ink([s("#e2c09c"), s("#d8b08c"), s("#dcb794")][floor(hash(k, round(z)) * 3)]!, M.paint).box((u - v) / 2 + 0.03, (v - u) / 2 - 0.03, y - 0.26, y + 0.12, -0.85, 0.16)); }
    blocks.push([x0 + 0.9, (from + to) / 2, 0.5, (to - from) / 2, 1.5, "rail", 0, y]);
    for (let i = 0; i <= m; i++) {
      const Z = from + i * d, p = g.at(x0, Z), k = hash(i, round(z)), t = 0.62 + 0.14 * k;
      p.at(x0 + 1, y, Z, (k - 0.5) * 0.24, () => p.ink([s("#dcb18e"), s("#cc9c7a"), s("#d5a684")][floor(k * 3)]!, M.paint).box(-t, t, 0.1, 1.15 + 0.3 * k, -t, t, "d"));
      if (i < m) {
        p.ink(STEEL, M.paint, { line: 0 }); slack(p, [x0 + 1, y + 0.95, Z + 0.6], [x0 + 1, y + 0.95, Z + d - 0.6], 0.36, 0.055, 5);
        const q = Z + d * (0.35 + 0.3 * k), h = y + 1.3 + 1.1 * hash(i, round(z) + 7);
        p.ink(OLD).lathe([[0.36, BED], [0.33, h], [0.02, h + 0.06]], x0 - 0.75, 0, q, 7, true).ink(ROPE).lathe([[0.4, y + 0.3], [0.44, y + 0.42], [0.42, y + 0.6], [0.44, y + 0.7], [0.4, y + 0.8]], x0 - 0.75, 0, q, 7, true);
        if (i % 3 === 1) p.at(x0 - 0.16, y - 1.35, Z + d * 0.85, WEST, () => p.ink(s("#24272c")).ribbon(Array.from({ length: 11 }, (_, j): Pt => [0.34 * sin((j / 10) * 2 * PI), 0.34 * cos((j / 10) * 2 * PI)]), Array.from({ length: 11 }, (_, j): Pt => [0.72 * sin((j / 10) * 2 * PI), 0.72 * cos((j / 10) * 2 * PI)]), 0.26));
      }
    }
    from = z + w;
  }
}
/** The wall and walk behind the front row, and the lanes that climb from it. */
function upper(g: Floor, garden: Garden, blocks: Block[]) {
  const { x0, x1, y } = TERRACE, z0 = QUAY.z0 + 4, z1 = QUAY.z1 - 4, n = 18, L = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const c = z0 + (i + 0.5) * L, p = g.at(x0, c); p.ink(PAVE, M.paving).slab(x0, x1 + 0.6, c - L / 2, c + L / 2, y); p.at(x0, 0, c, WEST, () => p.ink(STONE, M.block).face(-L / 2, L / 2, QUAY.y, y, 0)); }
  for (const [z, yaw] of [[z1, 0], [z0, PI]] as const) { const p = g.at(x0, z); p.at((x0 + x1) / 2 + 0.3, 0, z, yaw, () => p.ink(STONE, M.block).face(-4.05, 4.05, QUAY.y, y, 0).ink(WHITE, M.plaster, { phase: 120 }).box(-4, 4, y, y + 0.95, -0.42, 0, "d").ink(lime).box(-4.1, 4.1, y + 0.95, y + 1.12, -0.52, 0.1, "")); blocks.push([(x0 + x1) / 2, z + (yaw ? 0.2 : -0.2), 4, 0.3, 1.6, "rail", 0, y]); }
  // A parapet wherever the house in front is lower than the walk.
  for (const h of HOUSES) if (h.low + h.high < y - QUAY.y + 0.5) { const p = g.at(x0, h.z); p.at(x0 + 0.3, y, h.z, WEST, () => p.ink(WHITE, M.plaster, { phase: 120 }).box(-h.W, h.W, 0, 0.95, -0.2, 0.2, "d").ink(lime).box(-h.W - 0.05, h.W + 0.05, 0.95, 1.12, -0.3, 0.3, "")); blocks.push([x0 + 0.3, h.z, 0.3, h.W, 1.6, "rail", 0, y]); }
  for (const z of STAIRS) {
    const p = g.at(QUAY.front, z), run = TERRACE.x0 - QUAY.front;
    p.at(QUAY.front, QUAY.y, z, WEST, () => stairs(p, 2.4, run, y - QUAY.y, () => 0, 0.75));
    for (const e of [-1, 1]) blocks.push([QUAY.front + run / 2, z + e * 2.65, run / 2, 0.25, y - QUAY.y + 1, "rail", 0, QUAY.y]);
  }
  for (const lane of LANES) {
    const [z, X, Y] = lane, m = ceil((X - x1) / 15);
    for (let i = 0; i < m; i++) {
      const a = x1 + ((X - x1) * i) / m, b = x1 + ((X - x1) * (i + 1)) / m, A = laneY(lane, a), B = laneY(lane, b), p = g.at(a, z);
      p.at(a, A, z, WEST, () => stairs(p, 2, b - a, B - A, (t) => min(...[-3, 3].map((d) => drawnLand(a + (b - a) * t, z + d))) - A - 1.2, 0.62));
      for (const e of [-1, 1]) blocks.push([(a + b) / 2, z + e * 2.25, (b - a) / 2, 0.25, B - A + 1, "rail", 0, A]);
    }
    if (z !== -840) { const p = g.at(X, z); p.at(X + 2, Y, z, 0, () => p.ink(STONE, M.block).box(-2, 2.6, -5, 0, -2.6, 2.6, "u").ink(PAVE, M.paving).slab(-2, 2.6, -2.6, 2.6, 0)); sow(garden, "shade", X + 3.4, Y - 0.3, z + 1.4, 12); }
  }
  // The second row stands along the walk, between the lanes.
  const r = rnd(41), paints = ["#f6e9d4", "#f1dcc2", "#f8eedc", "#e6b566", "#f6e9d4", "#e6b49c", "#f1dcc2", "#d9825c"], woods = ["#23807c", "#35668f", "#1f6a72", "#7b4a30"], cloths = ["#c93c3e", "#2f8583", "#e2a63a"];
  let k = 0;
  for (const [from, to] of [[z1 - 1, -771.2], [-778.8, -836.2], [-843.8, -901.2], [-908.8, z0 + 1]] as const) {
    const m = 5, w = (from - to) / m;
    for (let i = 0; i < m; i++, k++) {
      const z = from - (i + 0.5) * w, W = w / 2 - 0.25 - 0.9 * r(), D = 9 + 1.6 * r(), high = r() < 0.72 ? 3.6 : 0, X = x1 + 0.5 + 0.7 * r(), p = g.at(X, z), shop = r() < 0.25;
      p.at(X, y, z, WEST, () => { p.ink(STONE, M.block).box(-W - 0.1, W + 0.1, -4, 0, -D - 0.1, 0.1, "ud"); cottage(p, { W, D, trade: shop ? "shop" : "home", low: 4.2 + 0.5 * r(), high, roof: (["ridge", "lean", "gable", "flat", "ridge"] as const)[(k * 3) % 5]!, paint: paints[(k * 5) % 8]!, wood: woods[(k * 3) % 4]!, cloth: shop ? cloths[k % 3] : undefined, striped: true, balcony: high > 0 && k % 4 === 1, seed: 100 + k * 7 }); });
      blocks.push([X + D / 2, z, D / 2, W, 9, "building", 0, y - 2]);
      if (r() < 0.55) sow(garden, "bougain", X - 0.5, y, z + W * (r() < 0.5 ? 0.9 : -0.9), 2.6 + 1.6 * r());
    }
  }
}
/** The front row, and everything people have put down in front of it. */
function row(g: Floor, garden: Garden, blocks: Block[]) {
  const y = QUAY.y;
  HOUSES.forEach((h, i) => {
    const X = QUAY.front + h.back, D = QUAY.x1 - X, p = g.at(X, h.z), r = rnd(h.seed * 19 + 2), e = h.seed % 2 ? 1 : -1;
    const put = (x: number, z: number, yaw: number, make: (q: Press) => void) => p.at(x, 0, z, yaw, () => make(p));
    p.at(X, y, h.z, WEST, () => {
      cottage(p, { ...h, D });
      if (h.trade === "tea") {
        for (const k of [-1, 0, 1]) put(k * h.W * 0.62, 2.1 + 0.4 * r(), r() * 6, tables);
        put(-e * h.W * 0.45, 5.6, 0.1 * e, charpai); put(e * h.W * 0.5, 5.5, -0.2, charpai);
        if (i % 2) put(e * (h.W - 0.2), 6.2, e * 0.5, chai);
      } else if (h.trade === "store") {
        put(-e * h.W * 0.35, 3.4, 0.1 * e, (q) => rack(q, h.seed)); net(p, e * h.W * 0.72, 0, 1.9, 1.35, 1.15, NET, 5); net(p, e * h.W * 0.45, 0, 3.5, 1, 0.8, i % 2 ? s("#3b6f8f") : NET, 4);
        put(-e * (h.W - 0.8), 0.9, 0, (q) => barrel(q)); put(-e * (h.W - 1.8), 1.1, 0.4, (q) => barrel(q, RED)); basket(p, 0.3, 2.2, 1.05, 1); basket(p, 1.7 * e, 4.6, 0.95, 0);
      } else if (h.trade === "shop") {
        put(-e * (h.W - 1), 1.4, 0.2, (q) => crate(q, i)); basket(p, e * (h.W - 0.8), 1.7, 1, 2 + (i % 2)); basket(p, e * (h.W - 2.1), 2.1, 0.9, 1); put(-e * h.W * 0.2, 1.1, 0, (q) => crate(q, i + 1));
      } else {
        put(-e * h.W * 0.5, 1.3, 0, i % 2 ? bench : charpai); put(e * (h.W - 0.6), 0.9, 0, pots); if (i % 3 === 0) put(-e * (h.W - 0.8), 1, 0.3, matkas);
        // Oars lean on the wall.
        p.ink(TIMBER); for (const k of [0, 0.35]) p.rod(-e * 0.4 + k, 0, 1.1, -e * 0.1 + k, 4, 0.12, 0.055).box(-e * 0.4 + k - 0.14, -e * 0.4 + k + 0.14, 0, 0.9, 1.05, 1.1);
      }
    });
    blocks.push([X + D / 2, h.z, D / 2, h.W, h.low + h.high + 1.4, "building", 0, y]);
    if (h.trade === "tea") blocks.push([X - 5.6, h.z + e * h.W * 0.5, 0.8, 1.5, 0.8, "bench", 0, y]);
    if (h.trade === "home" || h.balcony) sow(garden, "bougain", X - 0.7, y, h.z - e * h.W * 0.94, 3 + 1.8 * r());
  });
  // Along the water: nets, baskets, rope and lamps.
  const free = (z: number, m: number) => [...BRIDGES, ...JETTIES.map((j) => j[0])].every((q) => abs(q - z) > m);
  for (let i = 0; i < 24; i++) {
    const z = QUAY.z0 + 9 + i * 11.1, p = g.at(QUAY.x0 + 3, z), k = i % 6, r = rnd(i * 7 + 3);
    if (!free(z, k === 0 || k === 3 ? 6.4 : 8)) continue;
    p.at(QUAY.x0 + 2.9, y, z, 0, () => {
      if (k === 0 || k === 3) post(p);
      else if (k === 1) { net(p, 0.3, 0, 0, 1.6, 1.4, NET, 6); net(p, 0.9, 0, 2.7, 1.1, 0.9, i % 4 ? NET : s("#3b6f8f"), 4); basket(p, 0.2, -2.3, 1.1, 1); }
      else if (k === 2) { p.at(0.6, 0, 0, PI / 2 + 0.1, () => frame(p, 3.4, i % 4 ? NET : s("#3b6f8f"))); coil(p, 0.2, 4.4); }
      else if (k === 4) { p.at(0.2, 0, -1, 0.3, () => crate(p, i)); p.at(0.1, 0, 0.8, -0.2, () => crate(p, i + 1)); basket(p, 1.7, 0.2, 1, 1); basket(p, 1.5, 1.8, 0.85, 1); p.at(0.4, 0, 2.6, 0, () => barrel(p)); }
      else { p.at(0.8, 0, 0, 0.7 + r(), () => anchor(p)); coil(p, 0.3, 2.4); p.at(0.2, 0, -2.2, 0, () => tyre(p)); }
    });
    if (k === 0 || k === 3) blocks.push([QUAY.x0 + 2.9, z, 0.5, 0.5, 3, "planter", 0, y]);
    else blocks.push([QUAY.x0 + 3.2, z + 0.3, 1.1, k === 2 ? 3.4 : 1.8, 1, "planter", 0, y]);
  }
  // Two rowing boats up on trestles for painting.
  for (const [x, z, a, i] of [[1828.6, -713.5, 0.2, 1], [1829.5, -962, -0.3, 2]] as const) {
    const p = g.at(x, z);
    p.at(x, y, z, a, () => { p.at(0, 0.98, 0, 0, () => skiff(p, i * 2)); p.ink(OLD); for (const q of [-1.7, 1.7]) p.rod(-1.2, 0, q, -0.5, 0.75, q, 0.08).rod(1.2, 0, q, 0.5, 0.75, q, 0.08).rod(-0.9, 0.7, q, 0.9, 0.7, q, 0.09); });
    blocks.push([x, z, 1.4, 3.7, 2, "planter", a, y]);
  }
  // The old tree everyone meets under, on its round seat.
  const T: [number, number] = [1829.2, -851], p = g.at(...T);
  p.at(T[0], y, T[1], 0, () => p.ink(WHITE, M.plaster, { phase: 120 }).lathe([[2.5, 0], [2.4, 0.72]], 0, 0, 0, 14, true).ink(STONE, M.paint).lathe([[2.62, 0.72], [2.62, 0.86], [1.9, 0.88], [1.8, 0.7], [0.02, 0.7]], 0, 0, 0, 14, false));
  sow(garden, "banyan", T[0], y + 0.6, T[1], 15.5);
  blocks.push([T[0], T[1], 2.2, 2.2, 1.4, "planter", 0, y]);
  // Strings of lamps from the roofs to the posts on the edge.
  for (const [z, w] of [[-868, 7.6], [-858, 8.2], [-820, 7.6], [-734, 7.4]] as const) {
    const q = g.at(1824, z), A = [QUAY.front + 0.4, y + w, z] as const, B = [QUAY.x0 + 2.9, y + 6.4, z + 3] as const, n = 13;
    q.ink(iron, M.paint, { line: 0 }); slack(q, A, B, 1.5, 0.03, 9);
    q.ink(OLD).rod(B[0], y, B[2], B[0], B[1] + 0.2, B[2], 0.12);
    for (const t of [0.2, 0.5, 0.8]) q.shine(A[0] + (B[0] - A[0]) * t, y, A[2] + (B[2] - A[2]) * t, 6.5, 0.5, 1);
    for (let i = 1; i < n; i++) { const t = i / n, x = A[0] + (B[0] - A[0]) * t, Z = A[2] + (B[2] - A[2]) * t, Y = A[1] + (B[1] - A[1]) * t - 6 * t * (1 - t); if (i % 2) q.ink(GLOW, M.lamp, { glow: 1 }).lathe([[0.03, -0.46], [0.15, -0.3], [0.12, -0.1], [0.03, 0]], x, Y, Z, 6, true); else for (const f of [0, 1]) q.at(x, Y, Z, f * PI + 0.2, () => q.ink([RED, GOLD, s("#2f8583")][(i >> 1) % 3]!, M.cloth).quad(-0.3, 0, 0, 0, -0.62, 0, 0.3, 0, 0, 0.3, 0, 0)); }
  }
}

/* ---- the light ---- */
/** The cliff round the headland, as a road nobody drives on. It starts in the north, rounds the tip and ends at the flight, with the rock on its left. */
function ring(): { road: Street; places: Place[] } {
  const R = LIGHT.foot + FOOT, base = -8.6, end = FLIGHT.x - FLIGHT.half - 1, bend = R * PI, long = LIGHT.back + 6 - LIGHT.x, total = long + bend + end - LIGHT.x, n = round(total / 6);
  const pts = Array.from({ length: n + 1 }, (_, i): [number, number, number] => {
    const d = (total * i) / n, a = -PI / 2 - PI * max(0, min(1, (d - long) / bend)), x = d < long ? LIGHT.back + 6 - d : d > long + bend ? LIGHT.x + d - long - bend : LIGHT.x;
    // Bays and noses, so the rock never looks turned on a lathe. It is trimmed beside the flight.
    const o = R + 1.6 + (3.4 * sin(d * 0.052 + 1.2) + 2.2 * sin(d * 0.117)) * min(1, (total - d) / 24);
    return [x + o * cos(a), base, LIGHT.z + o * sin(a)];
  }), at = [0], N = n;
  for (let i = 1; i <= N; i++) at.push(at[i - 1]! + hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]));
  const side = pts.map((_, i): [number, number] => { const a = pts[max(0, i - 1)]!, b = pts[min(N, i + 1)]!, l = hypot(b[0] - a[0], b[2] - a[2]); return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; });
  const road = { id: "light", index: -1, hw: 0, surface: "country", top: 0, ring: false, pts, side, at, length: at[N]!, mouths: { "-1": [], "1": [] } } as Street, places: Place[] = [];
  for (let d = 0; d <= road.length; d += 6) {
    const hill = REACH.map((o) => { const [x, , z] = spot(road, d, -o, 0); return drawnLand(x, z) - base; }), [x] = spot(road, d, -FOOT, 0), full = ridgeY(x) - base - 2;
    // Here and there the top has broken away and left a shoulder.
    places.push({ s: d, kind: "cut", y: base, top: full * (1 - 0.3 * max(0, sin(d * 0.061 + 2.2)) ** 2) + 0.8 * sin(d * 0.07), hill });
  }
  return { road, places };
}
function lighthouse(g: Floor, garden: Garden, stones: Stone[], blocks: Block[]) {
  const { x, z, y, yard } = LIGHT, { road, places } = ring(), p = g.at(x, z), white = WHITE, band = s("#c4573c"), teal = s("#2f7f7a");
  cliffs(g, road, places, -1, garden, stones, false);
  for (const [a, b] of places.slice(1).map((q, i) => [places[i]!, q] as const)) { const m = (a.s + b.s) / 2, [X, , Z] = spot(road, m, -(FOOT + 6), 0); blocks.push([X, Z, 3.4, 5.5, 30, "building", bearing(road, m).yaw, -9]); }
  p.at(x, y, z, 0, () => {
    p.ink(STONE, M.block).lathe([[yard + 0.6, -7], [yard + 0.3, 0]], 0, 0, 0, 26, false).ink(PAVE, M.paving);
    for (let i = 0; i < 26; i++) { const a = (i * PI) / 13, b = ((i + 1) * PI) / 13; p.quad(0, 0, 0, yard * sin(a), 0, yard * cos(a), yard * sin(b), 0, yard * cos(b), 0, 0, 0); }
    // The wall round the yard is open where the path comes in.
    for (let i = 0; i < 26; i++) {
      const a = ((i + 0.5) * PI) / 13, w = yard * sin(PI / 26) + 0.05;
      if (sin(a) > 0.4 && sin(a) < 0.86 && cos(a) > 0) continue;
      p.at((yard - 0.2) * sin(a), 0, (yard - 0.2) * cos(a), a, () => p.ink(white, M.plaster, { phase: 120 }).box(-w, w, 0, 1, -0.22, 0.22, "dlr").ink(lime).box(-w, w, 1, 1.18, -0.32, 0.32, "dlr"));
      blocks.push([x + (yard - 0.2) * sin(a), z + (yard - 0.2) * cos(a), w, 0.3, 1.7, "rail", a, y]);
    }
    p.at(-2.5, 0, -2, 0, () => {
      const at = (h: number) => 4.3 - 1.5 * (h / 30) ** 0.8;
      p.ink(STONE, M.block).lathe([[5.9, 0], [5.8, 1], [4.8, 1.05]], 0, 0, 0, 12, false);
      p.ink(white, M.plaster, { phase: 120 }).lathe([[at(0) + 0.1, 1], [at(7), 7], [at(14), 14], [at(22), 22], [at(30), 30]], 0, 0, 0, 20, true);
      p.ink(band); for (const h of [6.6, 15.4, 24.4]) p.lathe([[at(h) + 0.05, h], [at(h + 3.6) + 0.05, h + 3.6]], 0, 0, 0, 20, true);
      p.at(0, 1, at(0) - 0.45, 0, () => { p.ink(white, M.plaster, { phase: 120 }).box(-1.4, 1.4, 0, 3.5, -0.2, 0.75, "bd").ink(TILE, M.tin).quad(-1.8, 3.4, 1.2, 0, 4.6, 1.2, 0, 4.6, -0.6, -1.8, 3.4, -0.6).quad(0, 4.6, 1.2, 1.8, 3.4, 1.2, 1.8, 3.4, -0.6, 0, 4.6, -0.6).ink(white, M.plaster, { phase: 120 }).quad(-1.4, 3.5, 0.75, 1.4, 3.5, 0.75, 0, 4.45, 0.75, 0, 4.45, 0.75).ink(teal, M.plank).box(-0.7, 0.7, 0, 2.8, 0.75, 0.82, "bd"); });
      for (const [a, h] of [[0.5, 11.4], [-1.4, 12.6], [2.4, 20.4], [-0.4, 20.8], [-2.6, 11.2]] as const) p.at(0, h, 0, a, () => { const d = at(h) - 0.1; p.ink(lime).box(-0.62, 0.62, -0.1, 1.85, d - 0.3, d + 0.16).ink(DARK, M.glass, { phase: 90 }).face(-0.42, 0.42, 0.1, 1.65, d + 0.18, [0, 0, 1, 0, 1, 1, 0, 1]); });
      // Gallery, lantern room and cap. The lamp itself is lit by the game.
      p.ink(lime).lathe([[at(30), 29.2], [3.7, 30.3], [4.5, 30.7], [4.6, 31.2], [0.02, 31.22]], 0, 0, 0, 20, false);
      p.ink(iron, M.jali, { phase: 60 }).lathe([[4.35, 31.22], [4.35, 32.4]], 0, 0, 0, 20, true).ink(iron, M.iron).lathe([[4.4, 32.38], [4.47, 32.47], [4.4, 32.56], [4.3, 32.47]], 0, 0, 0, 20, true);
      p.ink(white).lathe([[2.6, 31.22], [2.6, 32.3]], 0, 0, 0, 12, false).ink(teal, M.iron);
      for (let i = 0; i < 8; i++) p.rod(2.5 * sin((i * PI) / 4), 32.3, 2.5 * cos((i * PI) / 4), 2.5 * sin((i * PI) / 4), 36, 2.5 * cos((i * PI) / 4), 0.1);
      p.ink(teal).lathe([[3.1, 35.9], [3.15, 36.2], [2.6, 37.1], [1.5, 38.1], [0.55, 38.6], [0.5, 39.1], [0.15, 39.5], [0.07, 41.4], [0.01, 41.5]], 0, 0, 0, 14, true);
    });
    p.at(6.6, 0, -5.2, 0.2, () => home(p, 3.7, 2.7, 1, white, lime, 8, true));
    p.at(1.6, 0, -4.4, 0.4, () => pots(p)); p.at(-3, 0, 9.6, 2.9, () => bench(p)); basket(p, 9.6, -0.6, 1, 0); coil(p, -8.4, 5);
  });
  blocks.push([x - 2.5, z - 2, 4.6, 4.6, 34, "building", 0, y], [x + 6.6, z - 5.2, 4.2, 3.4, 6, "building", 0.2, y]);
  sow(garden, "shade", x + 15.5, y - 1.6, z - 8, 10); sow(garden, "bougain", x + 10.6, y, z - 1.6, 3.2); sow(garden, "cypress", x + 21, y - 2.6, z - 4, 9); sow(garden, "chir", x + 33, ridgeY(x + 33) - 0.8, z - 7, 15); sow(garden, "shade", x + 40, ridgeY(x + 40) - 0.8, z - 2, 11);
  // The long flight, in two pieces so it follows the bend, with a landing half way.
  const q = g.at(FLIGHT.x, FLIGHT.z0 - 1), m = 3, l = (FLIGHT.z0 - FLIGHT.z1) / m;
  for (let i = 0; i < m; i++) {
    const a = FLIGHT.z0 - i * l, A = flightY(a), B = flightY(a - l);
    q.at(FLIGHT.x, A, a, 0, () => stairs(q, FLIGHT.half, l, B - A, (t) => min(...[-3.4, 3.4].map((d) => drawnLand(FLIGHT.x + d, a - l * t))) - A - 1.5, 0.75));
    for (const e of [-1, 1]) blocks.push([FLIGHT.x + e * (FLIGHT.half + 0.25), a - l / 2, 0.25, l / 2, B - A + 1.2, "rail", 0, A]);
  }
  // A landing with a view, then broad steps along the ridge to the yard.
  const low = LIGHT.low, X = FLIGHT.x - 1.5, Z = FLIGHT.z1 - 4, rim = (o: Press, x0: number, x1: number, z0: number, z1: number, at: number) => { o.ink(white, M.plaster, { phase: 120 }).box(x0, x1, at, at + 1, z0, z1, "d").ink(lime).box(x0 - 0.1, x1 + 0.1, at + 1, at + 1.18, z0 - 0.1, z1 + 0.1, ""); blocks.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 1.7, "rail", 0, at]); };
  q.ink(STONE, M.block).box(X - 4.6, X + 4.6, low - 12, low - 0.02, Z - 4.4, Z + 4.4, "u").ink(PAVE, M.paving).slab(X - 4.6, X + 4.6, Z - 4.4, Z + 4.4, low + 0.01);
  rim(q, X + 4.2, X + 4.6, Z - 4.4, Z + 4.4, low); rim(q, X - 4.6, X + 4.2, Z - 4.4, Z - 4, low); rim(q, X - 4.6, X - 4.2, Z + 0.7, Z + 4.4, low); rim(q, X - 4.2, FLIGHT.x - FLIGHT.half - 0.3, Z + 4, Z + 4.4, low);
  const o = g.at((PATH.x0 + PATH.x1) / 2, PATH.z), run = PATH.x1 - PATH.x0;
  o.at(PATH.x1, low, PATH.z, PI / 2, () => stairs(o, PATH.half, run, y - low, (t) => min(...[-3.4, 3.4].map((d) => drawnLand(PATH.x1 - run * t, PATH.z + d))) - low - (y - low) * t - 1.5, 0.8));
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) blocks.push([PATH.x0 + ((i + 0.5) * run) / 4, PATH.z + e * (PATH.half + 0.25), run / 8, 0.25, 3, "rail", 0, y - ((i + 1) * (y - low)) / 4]);
  o.ink(STONE, M.block).box(PATH.x0 - 6.4, PATH.x0, y - 8, y - 0.02, PATH.z - PATH.half, PATH.z + PATH.half, "u").ink(PAVE, M.paving).slab(PATH.x0 - 6.4, PATH.x0, PATH.z - PATH.half, PATH.z + PATH.half, y + 0.01);
  rim(o, PATH.x0 - 4.6, PATH.x0, PATH.z + PATH.half, PATH.z + PATH.half + 0.4, y);
}

export function drawHarbour(g: Floor, garden: Garden, stones: Stone[], blocks: Block[]) {
  quay(g, blocks);
  for (const z of BRIDGES) bridge(g, blocks, z);
  for (const [z, l] of JETTIES) jetty(g, blocks, z, l);
  row(g, garden, blocks);
  upper(g, garden, blocks);
  lighthouse(g, garden, stones, blocks);
  // The village mosque stands at the head of the middle lane, and houses fill the hill round it.
  const X = 1924, Z = -840, Y = 33, p = g.at(X, Z);
  p.at(X, Y, Z, WEST, () => { terrace(p, 11, 6, 8.5, min(-1, drawnLand(X - 8, Z) - Y - 2)); prayer(p, 4); });
  blocks.push([X - 1, Z, 7.2, 10, 8, "building", 0, Y - 4]);
  const clear = LANES.flatMap(([z, x]) => Array.from({ length: ceil((x - TERRACE.x1) / 4) + 2 }, (_, i): [number, number, number] => [TERRACE.x1 + i * 4, z, 2.4]));
  hamlet(g, garden, blocks, { x: 1905, z: -840, rows: 6, cols: 21, seed: 21, pitched: true, tight: 0.84, clear: [...clear, [X, Z, 10]] });
  // Trees on the slopes beside the village, clear of the flight.
  for (let i = 0; i < 60; i++) {
    const north = i % 5 < 3, a = hash(i, 41), b = hash(i, 43), c = hash(i, 47), x = 1857 + 74 * a, z = north ? -958 - 50 * b : -724 + 44 * b;
    if (north && abs(x - FLIGHT.x) < 17 && z > FLIGHT.z1 - 12) continue;
    sow(garden, (["shade", "gold", "shade", "cypress", "poplar", "shade", "flame"] as const)[i % 7]!, x, drawnLand(x, z) - 0.3, z, 8 + 6 * c);
  }
  // Broken rock at both ends of the quay, where the hill comes down to the water.
  for (let i = 0; i < 34; i++) {
    const north = i % 3 === 0, a = hash(i, 5), b = hash(i, 9), x = 1826 + 34 * a, z = north ? QUAY.z0 - 3 - 8 * b : QUAY.z1 + 2 + 26 * b, w = 1.6 + 3.6 * hash(i, 17) ** 2;
    if (north && x > 1838) continue;
    stones.push([x, max(-7.9, drawnLand(x, z)) - 0.5, z, w, w * (0.5 + 0.4 * b), w * 0.9, a * 40, i % 3]);
  }
}
