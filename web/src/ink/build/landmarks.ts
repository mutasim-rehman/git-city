import { shores, parcels } from "@/lib/city/sound";
import { shops } from "@/components/city/shops";
import { seen } from "../palette";
import { M, Press, hole, hood, reveal, wall, type Pt } from "./press";
import { GROUND, PAINTS, STOREY, awning, facade, garden, iron, jharoka, lantern, lime, look, rnd, type Extras, type Look, type Named } from "./facade";
import { chhatri, dome, house, tower, turret } from "./house";
import { laneGates } from "./lanes";
import { residences } from "./genesis";
import { places } from "./places";
import { garages } from "./garages/street";
import { squares } from "./garages/yards";

/**
 * The set pieces: places the player remembers and steers by. Each one is built
 * from the same arches, balconies and domes as the houses around it.
 */
const s = seen;
const copper = s("#4f9a8a"), gold = s("#e6b04f"), roofing = s("#c79a80"), brick = s("#c46a4d"), dark = s("#5a3a2c"), glow = s("#ffcf7a"), teal = s("#2e7a78"), crimson = s("#b8342f");

/** x, z, half width, half depth, height */
export type Block = [number, number, number, number, number];
export type Landmark = { name: string; x: number; z: number; /** From its middle to its edge, if it is wider than its map square. */ reach?: number; blocks: Block[]; draw: (p: Press, high: Press, detail: 0 | 1 | 2, out: Extras) => void };

const around = (p: Press, hw: number, hd: number, side: (W: number, D: number, i: number) => void) =>
  ([[hw, hd, 0], [hd, hw, Math.PI / 2], [hw, hd, Math.PI], [hd, hw, -Math.PI / 2]] as const).forEach(([W, D, yaw], i) => p.at(0, 0, 0, yaw, () => side(W, D, i)));

/** A round clock with hands. The numbers are plain strokes. */
function clock(p: Press, x: number, y: number, z: number, r: number, hour = 10.15) {
  const ring = (k: number, n = 28): Pt[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r * k, y + Math.sin((i / n) * 6.2832) * r * k]);
  p.ink(s("#5b3a2a")).plate(ring(1.12), z, z + 0.45);
  p.ink(s("#f7e3b4"), M.paint, { glow: 0.5 }).plate(ring(1), z + 0.3, z + 0.5);
  p.ink(s("#26282d"), M.iron);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832, c = Math.cos(a), q = Math.sin(a), t = i % 3 ? 0.035 : 0.06, n = i % 3 ? 0.84 : 0.76;
    p.quad(x + c * r * n + q * r * t, y + q * r * n - c * r * t, z + 0.53, x + c * r * 0.94 + q * r * t, y + q * r * 0.94 - c * r * t, z + 0.53, x + c * r * 0.94 - q * r * t, y + q * r * 0.94 + c * r * t, z + 0.53, x + c * r * n - q * r * t, y + q * r * n + c * r * t, z + 0.53);
  }
  for (const [turn, long, thick] of [[hour / 12, 0.55, 0.07], [hour % 1, 0.8, 0.045]] as const) {
    const a = Math.PI / 2 - turn * 6.2832, c = Math.cos(a), q = Math.sin(a);
    p.quad(x + q * r * thick, y - c * r * thick, z + 0.57, x + c * r * long, y + q * r * long, z + 0.57, x - q * r * thick, y + c * r * thick, z + 0.57, x - c * r * 0.14, y - q * r * 0.14, z + 0.57);
  }
}

/** The gate at the north end of the great avenue. Traffic passes under it. */
function clockGate(p: Press, detail: 0 | 1 | 2, out: Extras) {
  const fine = detail > 0, k = look("brick", 12), wood = teal;
  for (const e of [-1, 1]) p.at(e * 24, 0, -692, 0, () => {
    around(p, 5.5, 5.5, (W, D, i) => {
      // Three stacked niches climb each side of the tower.
      const holes = [0.6, 15, 28.4].map((y, j) => hole("ogee", 0, j ? 5.2 : 5.8, y, y + (j ? 6 : 7.4), 4.4, detail ? 6 : 3));
      [0, 14, 27.6, 43].forEach((y, j, a) => {
        if (j === 3) return;
        p.ink(k.wall, M.brick);
        wall(p, -W, W, y, a[j + 1]!, [holes[j]!], D);
        p.ink(k.wall, M.brick, { hollow: 0.2 });
        reveal(p, holes[j]!, D - 1.4, D);
        if (j) p.ink(k.wall, M.panes, { phase: ((j * 7 + i) << 3) & 255 }).quad(-2.6, y + 1, D - 1.4, 2.6, y + 1, D - 1.4, 2.6, y + 12.4, D - 1.4, -2.6, y + 12.4, D - 1.4, [0, 0, 2, 0, 2, 2.4, 0, 2.4]);
        else p.ink(s("#d9973f"), M.room, { phase: 9 }).quad(-2.9, 0.6, D - 1.4, 2.9, 0.6, D - 1.4, 2.9, 12, D - 1.4, -2.9, 12, D - 1.4, undefined, [0.4, 0.96]);
        if (fine) hood(p.ink(s("#e39c78"), M.ring), holes[j]!, 0.55, D, D + 0.2, 0.6);
        p.ink(k.band, M.jali, { phase: 60 }).box(-W, W, a[j + 1]! - 1.3, a[j + 1]! - 0.4, D, D + 0.12, "bud");
        p.ink(lime).box(-W - 0.3, W + 0.3, a[j + 1]! - 0.4, a[j + 1]! + 0.1, D - 0.3, D + 0.6, "b");
      });
      if (i !== 1 && i !== 3) jharoka(p, 0, 16.2, 5.4, 6.4, 2, wood, lime, i + 3, detail > 1);
      if (fine) { p.ink(k.wall, M.brick); for (const q of [-1, 1]) p.box(q < 0 ? -W : W - 0.8, q < 0 ? -W + 0.8 : W, 0, 42.6, D, D + 0.35, "bud"); }
    });
    p.ink(roofing, M.roof).slab(-5.5, 5.5, -5.5, 5.5, 43.05);
    p.ink(lime).course(5.5, 5.5, 42.6, 43.2, 1.1);
    for (const a of [-1, 1]) for (const c of [-1, 1]) chhatri(p, a * 4.6, 43.2, c * 4.6, 1.3, k, copper, detail);
    p.ink(k.wall, M.brick).lathe([[3.7, 0], [3.7, 5.2]], 0, 43.1, 0, 8, false, Math.PI / 8);
    p.ink(lime).lathe([[3.7, 4.8], [4.6, 5.3], [4.6, 5.7], [3.6, 5.9]], 0, 43.1, 0, 8, false, Math.PI / 8);
    dome(p, 0, 48.6, 0, 3.5, copper, lime, detail ? 2 : 1, true);
  });
  // The span: one great pointed arch under a gallery and a clock.
  p.at(0, 0, -692, 0, () => {
    const h = hole("point", 0, 34, 0, 13.5, 16.5, detail ? 14 : 5);
    for (const yaw of [0, Math.PI]) p.at(0, 0, 0, yaw, () => {
      p.ink(k.wall, M.brick);
      wall(p, -18.6, 18.6, 0, 33.4, [h], 4.3);
      hood(p.ink(s("#e39c78"), M.ring), h, 1.1, 4.3, 4.6, 6);
      p.ink(lime).box(-18.6, 18.6, 33.0, 33.6, 4, 5.2, "b");
      const m = 7, B = 37.2 / m, holes = Array.from({ length: m }, (_, i) => hole("cusp", -18.6 + (i + 0.5) * B, B * 0.62, 34.4, 37.2, 1.7, 4)).filter((_, i) => i !== 3);
      p.ink(k.wall, M.brick);
      wall(p, -18.6, 18.6, 33.4, 41, holes, 4.3);
      p.ink(k.wall, M.brick, { hollow: 0.2 });
      for (const o of holes) reveal(p, o, 3.2, 4.3);
      p.ink(s("#d9973f"), M.room, { phase: 21, hollow: 0.45 }).face(-18.6, -3, 34, 40, 3.2).face(3, 18.6, 34, 40, 3.2);
      p.ink(lime).box(-18.6, 18.6, 40.7, 41.3, 4, 5.3, "b");
      p.ink(k.wall, M.brick).box(-18.6, 18.6, 41.3, 42.2, 3.6, 4.4, "");
      for (let i = 0; i < 26; i++) { const x = -18.6 + ((i + 0.5) * 37.2) / 26; if (Math.abs(x) > 6) p.plate([[x - 0.5, 42.2], [x + 0.5, 42.2], [x + 0.5, 43], [x, 43.8], [x - 0.5, 43]], 3.7, 4.2, true); }
      // The clock stands in its own frame above the parapet.
      p.ink(k.wall, M.brick).box(-6.4, 6.4, 33.4, 47.6, 4.2, 5.0, "bd");
      p.ink(lime).box(-6.9, 6.9, 47.3, 47.9, 3.6, 5.5, "b");
      clock(p, 0, 40.4, 5.0, 5.2, 10.15);
    });
    p.ink(k.wall, M.brick, { hollow: 0.22 });
    reveal(p, h, -4.3, 4.3, false);
    p.ink(k.wall, M.brick).box(-6.4, 6.4, 41, 47.6, -4.4, 4.4, "dfb");
    p.ink(roofing, M.roof).slab(-18.6, 18.6, -4.3, 4.3, 41.3);
    chhatri(p, 0, 47.8, 0, 3.6, k, copper, 2, 8);
    // Lanterns hang in the arch, high above the traffic.
    for (let i = -2; i <= 2; i++) { if (fine) lantern(p, i * 6, 19 + (2 - Math.abs(i)) * 3, 0, 3, glow, 5); p.shine(i * 6, 0, 0, 10, 0.55, 1); }
  });
}

/** The Meridian tower: brick, copper and a clock that the whole city can read. */
function meridian(p: Press, high: Press, detail: 0 | 1 | 2, out: Extras) {
  const k = look("mall", 41);
  p.at(65, 0, -895, 0, () => {
    // A market block round its foot, seven floors of arcades.
    around(p, 39, 39, (W, D, i) => p.at(0, 0, D, 0, () => facade(p, W * 2, { look: k, storeys: 6, seed: 900 + i * 13, street: true, detail: detail > 1 && i !== 2 ? 1 : detail }, out)));
    p.ink(roofing, M.roof).slab(-39, 39, -39, 39, 33.45);
    for (const a of [-1, 1]) for (const c of [-1, 1]) turret(p, a * 38.4, c * 38.4, 3.2, 0, 38, k, copper, detail);
  });
  high.at(65, 0, -895, 0, () => {
    const p = high, ring = s("#e39c78");
    const shaft = (hw: number, y0: number, y1: number, n: number, style: number) => around(p, hw, hw, (W, D) => {
      const w = ((2 * W) / n) * 0.66, tall = y1 - y0, rise = Math.min(w * 0.95, tall * 0.3), top = y1 - 5;
      const holes = Array.from({ length: n }, (_, i) => hole("point", -W + ((i + 0.5) * 2 * W) / n, w, y0 + 2, top - rise, rise, detail ? 7 : 3));
      p.ink(k.wall, M.panes, { phase: style + 40 });
      for (const h of holes) p.quad(h.x - w / 2, y0 + 1, D - 2, h.x + w / 2, y0 + 1, D - 2, h.x + w / 2, top, D - 2, h.x - w / 2, top, D - 2, [0, 0, Math.round(w / 2.6), 0, Math.round(w / 2.6), Math.round((top - y0) / STOREY), 0, Math.round((top - y0) / STOREY)]);
      p.ink(k.wall, M.brick);
      wall(p, -W, W, y0, y1, holes, D);
      p.ink(k.wall, M.brick, { hollow: 0.2 });
      for (const h of holes) reveal(p, h, D - 2, D);
      for (const h of holes) hood(p.ink(ring, M.ring), h, 1, D, D + 0.4, 0, false);
      p.ink(k.band, M.jali, { phase: 60 }).box(-W, W, y1 - 3, y1 - 0.8, D, D + 0.2, "bud");
      p.ink(lime).box(-W - 0.6, W + 0.6, y1 - 0.8, y1 + 0.4, D - 0.4, D + 1.6, "b");
    });
    const corner = (hw: number, y0: number, y1: number, r: number) => { for (const a of [-1, 1]) for (const c of [-1, 1]) turret(p, a * hw, c * hw, r, y0, y1, k, copper, 1); };
    shaft(27, 33, 88, 3, 1); shaft(27, 88, 143, 3, 1); corner(27, 33, 149, 3);
    p.ink(roofing, M.roof).slab(-27, 27, -27, 27, 143.3);
    shaft(21.5, 143, 196, 3, 0); corner(21.5, 143, 200, 2.4);
    p.ink(roofing, M.roof).slab(-21.5, 21.5, -21.5, 21.5, 196.3);
    // The clock stage, then an open belfry.
    around(p, 18, 18, (W, D) => { p.ink(k.wall, M.brick).face(-W, W, 196, 232, D); p.ink(lime).box(-W - 0.8, W + 0.8, 231, 232.6, D - 0.4, D + 2, "b"); p.ink(ring).box(-W, W, 198, 199.4, D, D + 0.6, "b"); clock(p, 0, 215, D, 13); });
    corner(18, 196, 236, 2.2);
    around(p, 14, 14, (W, D) => {
      const holes = [-1, 0, 1].map((i) => hole("cusp", i * 9, 6.4, 236, 247, 6, 5));
      p.ink(k.wall, M.brick); wall(p, -W, W, 232, 258, holes, D);
      p.ink(k.wall, M.brick, { hollow: 0.2 }); for (const h of holes) reveal(p, h, D - 3, D);
      p.ink(dark, M.room, { hollow: 0.9, phase: 4 }).face(-W, W, 234, 256, D - 3);
      p.ink(lime).box(-W - 1, W + 1, 257, 258.6, D - 0.4, D + 2.2, "b");
    });
    p.ink(roofing, M.roof).slab(-18, 18, -18, 18, 232.4);
    dome(p, 0, 258, 0, 15, copper, lime, 2, true);
    p.ink(gold).lathe([[1.6, 0], [2.4, 2], [0.7, 5], [1.3, 7], [0.4, 9], [0.1, 24]], 0, 293, 0, 10);
  });
}

/** Picture palaces on Theatre Canyon: a deco front, a lit marquee and painted posters. */
function theatre(p: Press, high: Press, x: number, z: number, face: number, seed: number, detail: 0 | 1 | 2, out: Extras) {
  const k = { ...look("deco", seed), wall: [s("#8c3a34"), s("#2c5f66"), s("#c9793a")][seed % 3]!, trim: s("#f0d29a") } as Look;
  p.at(x, 0, z, 0, () => {
    // Long walls run north and south, 66 wide. The marquee side looks at the avenue.
    around(p, 25, 33, (W, D, i) => p.at(0, 0, D, 0, () => {
      const front = (i === 1 && face > 0) || (i === 3 && face < 0);
      facade(p, W * 2, { look: k, storeys: 9, seed: seed * 31 + i, street: i !== 2, detail: detail > 1 && !front ? 1 : detail }, out);
      if (!front) return;
      // Marquee with rows of bulbs.
      p.ink(crimson).box(-19, 19, 6.7, 9.3, 0, 5.6, "b");
      p.ink(glow, M.lamp).box(-19.1, 19.1, 6.5, 6.72, 0, 5.7, "b").box(-19.1, 19.1, 9.28, 9.5, 0, 5.7, "b");
      if (detail) for (let j = 0; j < 38; j++) p.ink(glow, M.lamp).box(-18.6 + j - 0.14, -18.6 + j + 0.14, 7.0, 7.28, 5.6, 5.78, "b").box(-18.6 + j - 0.14, -18.6 + j + 0.14, 8.76, 9.04, 5.6, 5.78, "b");
      for (let j = 0; j < 3; j++) { const [X, Y, Z] = p.spot(-12 + j * 12, 8, 5.72); out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 10, h: 1.5, cell: (seed * 11 + j * 17) % 64 }); }
      // Two film posters, five storeys high, and a blade sign over the street.
      for (const e of [-1, 1]) { const [X, Y, Z] = p.spot(e * 17, 26, 0.9); p.ink(k.trim).box(e * 17 - 11.6, e * 17 + 11.6, 17.4, 34.6, 0, 0.8, "b"); out.signs.push({ x: X, y: Y, z: Z, yaw: p.yaw, w: 22, h: 16, cell: 64 + ((seed * 3 + e + 1) % 8) }); }
      p.ink(crimson).box(-1.5, 1.5, 12, 48, 0, 6.4, "b");
      p.ink(glow, M.lamp);
      for (let y = 13; y < 48; y += 1.6) for (const e of [-1, 1]) p.box(e * 1.5 - 0.12, e * 1.5 + 0.12, y, y + 0.3, 5.9, 6.5, "b");
      for (let j = 0; j < 5; j++) p.shine(-16 + j * 8, 0, 6, 12, 1.15, j === 1 ? 4 : j === 3 ? 3 : 1);
    }));
    p.ink(roofing, M.roof).slab(-25, 25, -33, 33, GROUND + 9 * STOREY + 0.05);
  });
  high.at(x, 0, z, 0, () => tower(high, "deco", 36, 46, GROUND + 9 * STOREY, 11, seed * 7, detail));
}

/** A covered market: arcades on every side and a row of domes. */
function market(p: Press, x: number, z: number, seed: number, detail: 0 | 1 | 2, out: Extras) {
  const k = look(seed % 2 ? "haveli" : "brick", seed);
  p.at(x, 0, z, 0, () => {
    around(p, 18, 17.5, (W, D, i) => p.at(0, 0, D, 0, () => facade(p, W * 2, { look: k, storeys: 1, seed: seed * 19 + i * 5, street: true, detail }, out)));
    p.ink(roofing, M.roof).slab(-18, 18, -17.5, 17.5, GROUND + STOREY + 0.05);
    for (let a = -1; a <= 1; a++) for (const c of [-1, 1]) dome(p, a * 11, GROUND + STOREY, c * 7.5, 4.3, a ? copper : s("#f0dcb4"), k.trim, detail ? 2 : 1, true);
    for (const a of [-1, 1]) for (const c of [-1, 1]) turret(p, a * 17.6, c * 17.1, 1.5, 0, GROUND + STOREY + 2.4, k, copper, detail);
  });
}

/** Hanging gardens: six planted terraces with an open pavilion on top. */
function gardens(p: Press, x: number, z: number, seed: number, detail: 0 | 1 | 2, out: Extras) {
  const k = look("saddar", seed);
  p.at(x, 0, z, 0, () => {
    let y = 0;
    for (let t = 0; t < 5; t++) {
      const hw = 32.5 - t * 5.2, hd = 31 - t * 5, tall = t ? 6.2 : GROUND + STOREY;
      around(p, hw, hd, (W, D, i) => {
        if (!t) return void p.at(0, 0, D, 0, () => facade(p, W * 2, { look: k, storeys: 1, seed: seed + i * 3, street: true, detail }, out));
        const n = Math.max(3, Math.round((2 * W) / 5.4)), B = (2 * W) / n, holes = Array.from({ length: n }, (_, j) => hole("cusp", -W + (j + 0.5) * B, B * 0.62, y + 0.4, y + 3, 1.5, detail ? 4 : 2));
        p.ink(k.wall, k.stuff); wall(p, -W, W, y, y + tall, holes, D);
        p.ink(k.wall, k.stuff, { hollow: 0.2 }); for (const h of holes) reveal(p, h, D - 1.1, D);
        p.ink(s("#d9973f"), M.room, { hollow: 0.5, phase: t * 9 + i }).face(-W, W, y + 0.3, y + tall - 0.6, D - 1.1);
        p.ink(k.trim).box(-W - 0.4, W + 0.4, y + tall - 0.4, y + tall + 0.1, D - 0.4, D + 0.7, "b");
      });
      y += tall;
      p.ink(roofing, M.roof).slab(-hw, hw, -hd, hd, y + 0.03);
      if (detail) around(p, hw - 0.6, hd - 0.6, (W, D, i) => p.at(0, 0, D, 0, () => garden(p, W * 2, y + 0.7, seed + t * 7 + i)));
      else around(p, hw - 0.6, hd - 0.6, (W, D) => p.ink(s("#6f8a3a"), M.leaf).box(-W, W, y, y + 1.4, D - 1.2, D, "bd"));
    }
    chhatri(p, 0, y, 0, 5, k, copper, detail ? 2 : 0, 8);
    for (const a of [-1, 1]) for (const c of [-1, 1]) chhatri(p, a * 9, y, c * 8, 1.6, k, copper, detail);
  });
}

/** The works: brick sheds under a tall banded chimney. */
function furnace(p: Press, x: number, z: number, seed: number, detail: 0 | 1 | 2, out: Extras) {
  const k = { ...look("studio", seed), wall: s("#a9543f"), stuff: M.brick } as Look;
  p.at(x, 0, z, 0, () => {
    p.at(0, 0, 10, 0, () => {
      house(p, { w: 43, d: 23.6, storeys: 3, look: k, seed, sides: { front: "street", back: "lane", left: "street", right: "street" }, detail, bare: true }, out);
      const H = GROUND + 3 * STOREY, tin = s("#7f9a98");
      for (let i = 0; i < 5; i++) {
        const a = -21.5 + i * 8.6;
        p.ink(tin, M.tin).quad(a, H, 11.6, a + 8, H + 5.4, 11.6, a + 8, H + 5.4, -11.6, a, H, -11.6);
        p.ink(s("#3a7f86"), M.glass, { phase: i * 40 }).quad(a + 8, H, 11.6, a + 8, H, -11.6, a + 8, H + 5.4, -11.6, a + 8, H + 5.4, 11.6, [0, 0, 14, 0, 14, 5, 0, 5]);
        p.ink(k.wall, M.brick);
        for (const e of [-1, 1]) p.plate([[a, H], [a + 8, H], [a + 8, H + 5.4]], e * 11.4 - 0.2, e * 11.4 + 0.2, true);
      }
    });
    p.ink(brick, M.brick).lathe([[4.4, 0], [4.4, 7], [3.2, 9], [2.3, 50]], 0, 0, -8, 14, true);
    p.ink(s("#efe0c0")).lathe([[2.75, 34], [2.62, 38]], 0, 0, -8, 14, true).lathe([[2.3, 48], [3.1, 50.5], [3.1, 53], [2.2, 54]], 0, 0, -8, 14, false);
  });
}

/** Exchange station: iron ribs and glass over the tracks, with a brick arch at each end. */
function station(p: Press, x: number, z: number, seed: number, detail: 0 | 1 | 2) {
  const k = look("mall", seed), steel = s("#2f6f72"), R = 37, base = 9, up = 24, n = detail ? 14 : 8;
  const curve = (k2 = 1): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * R * k2, base + Math.sin(a) * up * k2]; });
  p.at(x, 0, z, 0, () => {
    const c = curve();
    // Glass and tin panels between the ribs.
    for (let b = 0; b < 6; b++) for (let i = 0; i < n; i++) {
      const [ax, ay] = c[i]!, [bx, by] = c[i + 1]!, z0 = -31 + b * 10.34, z1 = z0 + 10.34, glass = i > 2 && i < n - 3 && i % 2 === 0;
      p.ink(glass ? s("#3a7f86") : s("#8aa59c"), glass ? M.glass : M.tin, { phase: (b * 37 + i * 11) & 255 });
      p.quad(ax, ay, z1, ax, ay, z0, bx, by, z0, bx, by, z1, [0, 0, 8, 0, 8, 3, 0, 3]);
      p.ink(steel, M.paint, { hollow: 0.35 }).quad(ax, ay - 0.1, z0, ax, ay - 0.1, z1, bx, by - 0.1, z1, bx, by - 0.1, z0);
    }
    p.ink(steel, M.iron);
    for (let b = 0; b <= 6; b++) {
      const Z = -31 + b * 10.34;
      for (let i = 0; i < n; i++) p.rod(c[i]![0] * 0.985, c[i]![1], Z, c[i + 1]![0] * 0.985, c[i + 1]![1], Z, 0.38);
      for (const e of [-1, 1]) p.lathe([[1.1, 0], [1.1, 0.9], [0.55, 1.3], [0.5, 8], [0.95, 9]], e * 37, 0, b === 6 ? 30 : b * 10 - 30, 8, false);
    }
    // End walls: a wide arch between two clock turrets.
    for (const yaw of [0, Math.PI]) p.at(0, 0, 0, yaw, () => {
      const h = hole("round", 0, 44, 0, 8, 17, detail ? 12 : 5), side = [-1, 1].map((e) => hole("point", e * 30, 7, 0, 5.4, 4, 5));
      p.ink(k.wall, M.brick);
      wall(p, -39, 39, 0, 30, [side[0]!, h, side[1]!], 32);
      hood(p.ink(s("#ecd2a4"), M.ring), h, 1.4, 32, 32.4, 3);
      for (const o of side) hood(p.ink(s("#ecd2a4"), M.ring), o, 0.6, 32, 32.3, 0.6);
      p.ink(k.wall, M.brick, { hollow: 0.2 });
      for (const o of [h, ...side]) reveal(p, o, 30.6, 32, false);
      p.ink(k.wall, M.brick).box(-39, 39, 0, 30, 30.6, 31.9, "fdlr".replace("d", "") + "d");
      p.ink(lime).box(-39.4, 39.4, 29.6, 30.4, 30.4, 33, "");
      p.ink(k.wall, M.brick).plate([[-14, 30.4], [14, 30.4], [14, 34], [8, 38], [0, 40.5], [-8, 38], [-14, 34]], 30.8, 32.2, true);
      clock(p, 0, 34.8, 32.2, 3.2, 8.4);
      for (const e of [-1, 1]) turret(p, e * 38, 31.4, 2.6, 0, 33, k, copper, detail);
    });
  });
}

/** A gateway through a street wall into the lanes behind, with rooms over the arch. */
function gatehouse(p: Press, x: number, z: number, yaw: number, wide: number, seed: number, detail: 0 | 1 | 2, out: Extras) {
  const r = rnd(seed), name: Named = (["brick", "haveli", "mall", "saddar"] as const)[seed % 4]!, k = look(name, seed), up = 1 + (seed % 3 === 0 ? 1 : 0), D = 3.6, H = 8.2 + up * STOREY, L = wide / 2;
  p.at(x, 0, z, yaw, () => {
    const arch = hole(k.street === "round" ? "point" : k.street === "flat" ? "point" : k.street, 0, 8.4, 0, 3.6, 3.7, detail ? 8 : 3);
    const doors = L > 9 ? [-1, 1].map((e) => hole(k.street === "flat" ? "point" : k.street, e * (L / 2 + 2.4), 3, 0.2, 2.9, 1.7, detail ? 5 : 1)) : [];
    for (const back of [0, Math.PI]) p.at(0, 0, 0, back, () => p.at(0, 0, D, 0, () => {
      p.ink(k.wall, k.stuff);
      wall(p, -L, L, 0, 8.2, doors.length ? [doors[0]!, arch, doors[1]!] : [arch]);
      if (detail) { hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), arch, 0.55, 0, 0.2, 0.8); for (const d of doors) hood(p.ink(k.trim, k.stuff === M.brick ? M.ring : M.paint), d, 0.3, 0, 0.14); }
      for (const d of doors) { if (detail) reveal(p.ink(k.wall, k.stuff, { hollow: 0.2 }), d, -0.6, 0); p.ink(k.wood, M.plank).quad(d.x - 1.5, 0.2, -0.5, d.x + 1.5, 0.2, -0.5, d.x + 1.5, 4.8, -0.5, d.x - 1.5, 4.8, -0.5); }
      p.ink(k.band, M.jali, { phase: 90 }).box(-L, L, 7.4, 8.0, 0, 0.1, "bud");
      p.ink(k.trim).box(-L, L, 8.0, 8.3, 0, 0.4, "blr");
      p.at(0, 8.2, 0, 0, () => facade(p, wide, { look: k, storeys: up, seed, street: !back, detail, ground: false }, out));
      if (!back) jharoka(p, 0, 8.5, 6.4, STOREY, 2, k.wood, k.trim, seed, detail > 1);
      if (!back) p.shine(0, 0, -D, 9, 0.95);
    }));
    // The vault, and lanterns under it.
    p.ink(k.wall, k.stuff, { hollow: 0.3 });
    reveal(p, arch, -D, D, false);
    if (detail > 1) lantern(p, 0, 5.4, 0, 1.6, glow, 1);
    for (const e of [-1, 1]) p.at(e * L, 0, 0, (e * Math.PI) / 2, () => p.ink(k.wall, k.stuff).face(-D, D, 0, H + 0.8, 0));
    p.ink(roofing, M.roof).slab(-L, L, -D, D, H + 0.05);
    if (r() < 0.6) for (const e of [-1, 1]) chhatri(p, e * (L - 1.9), H + 0.1, 0, 1.4, k, [copper, s("#c05a48"), s("#3f6f74")][seed % 3]!, detail);
  });
}

/** Wires, bunting and lanterns strung across a street. */
function strings(p: Press, x: number, z: number, along: boolean, half: number, seed: number, detail: 0 | 1 | 2) {
  const r = rnd(seed + 9), pt = (t: number, y: number, off: number): [number, number, number] => { const a = (t - 0.5) * 2 * half; return along ? [x + off, y, z + a] : [x + a, y, z + off]; };
  const line = (y: number, sag: number, off: number, lean: number, every: number, hang?: (i: number, a: [number, number, number], b: [number, number, number]) => void) => {
    const n = Math.max(6, Math.round((half * 2) / every));
    let last = pt(0, y, off);
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = pt(t, y - sag * 4 * t * (1 - t), off + lean * t);
      if (detail) p.ink(iron, M.iron, { line: 0 }).rod(...last, ...q, 0.035);
      hang?.(i, last, q);
      last = q;
    }
  };
  for (let i = 0; i < 2 + Math.floor(r() * 2); i++) line(12 + r() * 5, 1.2 + r(), (r() - 0.5) * 8, (r() - 0.5) * 9, 5);
  if (r() < 0.55) {
    const colors = [PAINTS.cloth[0]!, PAINTS.cloth[1]!, PAINTS.cloth[2]!, s("#f5e3bf"), PAINTS.cloth[4]!, PAINTS.cloth[6]!];
    for (let k = 0; k < 2; k++) line(10.6 + r() * 2, 1.8, k * 3.4 - 1.7, (r() - 0.5) * 5, 1.15, (i, a, b) => {
      if (!detail) return;
      const m: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.15, (a[2] + b[2]) / 2];
      p.ink(colors[(i + k * 2) % 6]!, M.cloth, { line: 1 }).quad(a[0], a[1], a[2], m[0], m[1], m[2], b[0], b[1], b[2], b[0], b[1], b[2]).quad(b[0], b[1], b[2], m[0], m[1], m[2], a[0], a[1], a[2], a[0], a[1], a[2]);
    });
  } else if (r() < 0.6) line(10 + r() * 2, 1.6, 0, 0, 3.1, (i, _, b) => { p.shine(b[0], 0, b[2], 6.5, 0.5, [0, 2, 3][i % 3]!); if (!detail) return; if (detail > 1) lantern(p, b[0], b[1] - 0.95, b[2], 1.15, [glow, s("#d8574a"), s("#3f9a8e")][i % 3]!, 0.3); else p.ink(glow, M.lamp).box(b[0] - 0.18, b[0] + 0.18, b[1] - 0.9, b[1] - 0.3, b[2] - 0.18, b[2] + 0.18, ""); });
}

const gate = (z: number, x: number) => Math.abs(Math.floor(x * 7 + z * 13)) % 9973;
let known: Landmark[] | null = null;
/** Every set piece in the city, in a fixed order. */
export function landmarks(): Landmark[] {
  if (known) return known;
  const list: Landmark[] = [];
  const add = (name: string, x: number, z: number, blocks: Block[], draw: Landmark["draw"]) => list.push({ name, x, z, blocks, draw });
  add("Clock gate", 0, -692, [[-24, -692, 5.6, 5.6, 48], [24, -692, 5.6, 5.6, 48]], (p, _h, d, o) => clockGate(p, d, o));
  add("Meridian tower", 65, -895, [[65, -895, 39, 39, 34]], meridian);
  ([[-46, -894, 1, 2], [55, -786, -1, 4], [-55, -786, 1, 6]] as const).forEach(([x, z, face, seed]) => add("Theatre", x, z, [[x, z, 25, 33, 47]], (p, h, d, o) => theatre(p, h, x, z, face, seed, d, o)));
  for (const u of [-64, 64]) for (const v of [-48, 48]) {
    const n = (u > 0 ? 1 : 0) + (v > 0 ? 2 : 0);
    add("Market hall", 1120 + u + 13.5, v, [[1120 + u + 13.5, v, 18, 17.5, 12]], (p, _h, d, o) => market(p, 1120 + u + 13.5, v, 60 + n, d, o));
    add("Hanging gardens", -1150 + u, v, [[-1150 + u, v, 32.5, 31, 11]], (p, _h, d, o) => gardens(p, -1150 + u, v, 70 + n, d, o));
    add("Quay tower", 1140 + u, -840 + v, [[1140 + u, -840 + v, 26, 24.5, 30]], (p, h, d, o) => {
      const k = look("mall", 80 + n);
      p.at(1140 + u, 0, -840 + v, 0, () => { around(p, 26, 24.5, (W, D, i) => p.at(0, 0, D, 0, () => facade(p, W * 2, { look: k, storeys: 4, seed: 300 + n * 9 + i, street: true, detail: d }, o))); p.ink(roofing, M.roof).slab(-26, 26, -24.5, 24.5, GROUND + 4 * STOREY + 0.05); });
      h.at(1140 + u, 0, -840 + v, 0, () => tower(h, n % 2 ? "loft" : "prism", 40, 38, GROUND + 4 * STOREY, 20 + n * 3, 800 + n * 17, d));
    });
    add("Furnace", -1150 + u, 840 + v, [[-1150 + u, 850 + v, 21.5, 11.8, 20], [-1150 + u, 832 + v, 4.4, 4.4, 50]], (p, _h, d, o) => furnace(p, -1150 + u, 840 + v, 90 + n, d, o));
    // Iron columns down both sides and the brick piers of the two end walls.
    const shed: Block[] = [-1, 1].flatMap((e) => [
      ...Array.from({ length: 7 }, (_, i): Block => [u + e * 37, 840 + v - 30 + i * 10, 0.6, 0.6, 10]),
      ...[-1, 1].flatMap((o): Block[] => [[u + e * 24.25, 840 + v + o * 31.3, 2.25, 0.9, 14], [u + e * 36.25, 840 + v + o * 31.3, 2.75, 0.9, 14]]),
    ]);
    add("Station shed", u, 840 + v, shed, (p, _h, d) => station(p, u, 840 + v, 95 + n, d));
  }
  list.push(...places(), ...residences(), ...garages(), ...squares(), ...laneGates());
  // Narrow houses where the free-standing shops used to be.
  for (const site of shops()) {
    const x = site.x - 3 * Math.sin(site.angle), up = 2 + (site.seed % 3), kind: Named = (["brick", "haveli", "mall", "saddar", "brick", "deco"] as const)[site.venue % 6]!;
    add("Shop row", x, site.z, [[x, site.z, 3, 9.5, GROUND + up * STOREY]], (p, _h, d, o) => p.at(x, 0, site.z, site.angle, () => [-1, 1].forEach((e, i) =>
      p.at(e * 4.74, 0, 0, 0, () => house(p, { w: 9.48, d: 5.97, storeys: up + (i ? 0 : -1), look: look(i ? kind : "haveli", site.seed * 13 + i), seed: site.seed * 57 + i * 9, sides: { front: "street", back: "lane", left: e < 0 ? "wall" : "none", right: "wall" }, detail: d, bare: true }, o)))));
  }
  // Gateways between the rows of houses, and strings of lanterns across the streets.
  const rows = parcels();
  shores.forEach((q, id) => {
    for (let a = -q.n; a <= q.n; a++) for (let b = -q.m; b < q.m; b++) {
      const X = q.x + a * q.w, z = q.z + b * q.d + 52.5;
      const lots = (e: number) => rows.filter((l) => l.id === id && Math.abs(l.z - z) < 32 && Math.abs(l.x - (X + e * (16 + l.width / 2))) < 4);
      for (const e of [-1, 1]) {
        const near = lots(e), seed = gate(z, X * e + 5);
        if (near.length < 2 || seed % 10 > 6) continue;
        // Fill the space between the two houses either side.
        const north = near.reduce((m, l) => (l.z < z ? Math.max(m, l.z + l.depth * 0.425) : m), -Infinity), south = near.reduce((m, l) => (l.z > z ? Math.min(m, l.z - l.depth * 0.425) : m), Infinity);
        const wide = south - north, x = X + e * 19.6, mid = (north + south) / 2;
        if (!(wide > 13 && wide < 34)) continue;
        const pier = (wide - 8.4) / 4;
        add("Gatehouse", x, mid, [[x, north + pier, 3.6, pier, 13], [x, south - pier, 3.6, pier, 13]], (p, _h, d, o) => gatehouse(p, x, mid, (-e * Math.PI) / 2, wide - 0.1, seed, d, o));
      }
      if (Math.abs(a) < q.n && lots(-1).length && lots(1).length) {
        for (let i = 0; i < 2; i++) { const zz = z + (i ? 21 : -23), seed = gate(zz, X + 3); add("Strings", X, zz, [], (p, _h, d) => strings(p, X, zz, false, 16.7, seed, d)); }
      }
    }
  });
  return (known = list);
}
export { awning };
