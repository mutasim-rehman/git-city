import { archLine, type Hole } from "../../press";
import { chhatri } from "../../house";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, abs, archWindow, bayLamps, bays, bed, board, chest, circle, cos, cut, disc, doors, hole, hood, lantern, marked, max, onBack, onSide,
  paint, person, reveal, shelfOf, sin, star, topiary, tube, upright, vine, wall, type Pt, type Street, type V3,
} from "./common";

/**
 * Fountain Court: a garden court from the time of the emperors, with cars where the
 * horses stood. Water still runs from the wall, and lamps are lit in its niches at dusk.
 */
const W0 = WALLS.fountain, SAND = paint("#bf6742"), DEEP = paint("#94452c"), PALE = paint("#edd6aa"), BLUE = paint("#27528c"), LAPIS = paint("#1f3f70"), TEAL = paint("#23737a"), GLAZE = paint("#1f7f80"), LEAF = paint("#3f6a35"), PINK = paint("#cf3f7c"), GOLD = paint("#e3a63a"), WATER = paint("#2f8e9a"), FOAM = paint("#d5eeea");
/** Top of the wall over the bays, and of the tall gate at the left. */
const H = 7.75, G = 10, L = -9.6, R = 9.6, SPLIT = -3.02;
/** How far the stone eave reaches out, and how low its edge hangs. */
const OUT = 1.5, EDGE = 6.95;
const diamond = (x: number, y: number, r: number, k = 1): Pt[] => [[x, y - r * k], [x + r, y], [x, y + r * k], [x - r, y]];

export const fountain: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  court();
  gate();
  roof();
  bays(p, d, { floor: [paint("#d9b48e"), M.paving], wall: [paint("#e2a878"), M.plaster, 120], low: [TEAL, M.paint], ceil: [C.wood, M.plank], h: 6.7, dado: 1.7 });
  // The map of lamplight keeps the lamps of whichever level it saw first, so they are the same at all three.
  p.shine(-6.3, FL, 5.0, 9.5, 1, 1).shine(-8.6, FL, 4.4, 5, 0.9, 0).shine(-4.0, FL, 4.4, 5, 0.9, 0).shine(0.4, FL, 5.2, 8, 0.8, 1).shine(6.6, FL, 5, 8, 0.75, 1);
  if (!near) return;
  inside();
  forecourt();

  /* ---- tile ---- */
  /** A panel of glazed tile: a cypress or a vase of flowers in a pointed arch. */
  function panel(x: number, y: number, z: number, w: number, h: number, kind: number, plain = false) {
    const l = x - w / 2, r = x + w / 2, b = min2(0.15, w * 0.12);
    p.ink(PALE, M.paint, { line: 1 }).face(l, r, y, y + h, z).ink(kind % 2 ? TEAL : BLUE, M.paint, { line: 1 }).face(l + b, r - b, y + b, y + h - b, z + 0.02);
    const head = archLine("point", x, y + h * 0.74, w - b * 4, h * 0.17, fine ? 5 : 2);
    p.ink(kind % 2 ? paint("#f4e3b6") : paint("#eebf52"), M.paint, { line: 1 }).flat([[l + b * 2, y + b * 2], [r - b * 2, y + b * 2], ...[...head].reverse()], z + 0.04);
    const k = w * 0.5 - b * 2, Z = z + 0.06, t = y + b * 2;
    if (kind % 2 === 0) {
      const T = h * 0.8 - b * 2;
      p.ink(paint("#8a4a2c"), M.paint, { line: 0 }).face(x - 0.05, x + 0.05, t, t + T * 0.2, Z);
      p.ink(paint("#24604a"), M.paint, { line: 1 }).flat([[x, t + T * 0.08], [x + k * 0.4, t + T * 0.18], [x + k * 0.62, t + T * 0.36], [x + k * 0.5, t + T * 0.6], [x + k * 0.22, t + T * 0.84], [x, t + T], [x - k * 0.22, t + T * 0.84], [x - k * 0.5, t + T * 0.6], [x - k * 0.62, t + T * 0.36], [x - k * 0.4, t + T * 0.18]], Z);
      if (!fine) return;
      p.ink(paint("#c4452f"), M.paint, { line: 1 }); for (const e of [-1, 1]) for (const v of [0.1, 0.62]) p.flat(star(x + e * k * 0.76, t + T * v, k * 0.2, 6, 0.5), Z);
      p.ink(paint("#8fbf6a"), M.paint, { line: 0 }); for (let i = 0; i < 4; i++) p.flat(diamond(x, t + T * (0.28 + i * 0.16), 0.06, 1.7), Z + 0.015);
    } else {
      const T = h * 0.78 - b * 2, v = k * 0.42;
      p.ink(BLUE, M.paint, { line: 1 }).flat([[x - v * 0.5, t], [x + v * 0.5, t], [x + v * 0.4, t + T * 0.05], [x + v, t + T * 0.16], [x + v * 0.8, t + T * 0.26], [x + v * 0.45, t + T * 0.32], [x + v * 0.7, t + T * 0.37], [x - v * 0.7, t + T * 0.37], [x - v * 0.45, t + T * 0.32], [x - v * 0.8, t + T * 0.26], [x - v, t + T * 0.16], [x - v * 0.4, t + T * 0.05]], Z);
      const heads: [number, number, number][] = [[0, 0.92, 0.3], [-0.55, 0.72, 0.25], [0.55, 0.72, 0.25], [-0.62, 0.48, 0.2], [0.62, 0.48, 0.2]];
      p.ink(paint("#2f7048"), M.iron, { line: 0 }); for (const [a, q] of heads) p.rod(x + a * k * 0.2, t + T * 0.37, Z, x + a * k, t + T * q, Z, 0.022);
      for (const [i, [a, q, s]] of heads.entries()) { p.ink(i % 2 ? paint("#c4452f") : PINK, M.paint, { line: 1 }).flat(star(x + a * k, t + T * q, k * s, fine ? 7 : 4, 0.6), Z + 0.03); if (fine) p.ink(GOLD, M.paint, { line: 0 }).flat(diamond(x + a * k, t + T * q, k * s * 0.35), Z + 0.045); }
    }
    if (!fine || plain) return;
    p.ink(GOLD, M.paint, { line: 0 }); const n = max(2, Math.round((w - b) / 0.3)), m = Math.round((h - b) / 0.3);
    for (let i = 0; i < n; i++) for (const Y of [y + b * 1.5, y + h - b * 1.5]) p.flat(diamond(l + b + ((i + 0.5) * (w - 2 * b)) / n, Y, b * 0.36), z + 0.035);
    for (let j = 1; j < m - 1; j++) for (const X of [l + b * 1.5, r - b * 1.5]) p.flat(diamond(X, y + b + ((j + 0.5) * (h - 2 * b)) / m, b * 0.36), z + 0.035);
  }
  /** A small pointed niche with an oil lamp in it. */
  function niche(x: number, y: number, z: number, k = 1) {
    const o: Pt[] = [[x - 0.2 * k, y], [x + 0.2 * k, y], [x + 0.2 * k, y + 0.34 * k], [x, y + 0.62 * k], [x - 0.2 * k, y + 0.34 * k]];
    p.ink(DEEP, M.paint, { hollow: 0.55 }).flat(o, z + 0.02);
    p.ink(paint("#ffb347"), M.lamp, { phase: 8, line: 0 }).flat([[x - 0.1 * k, y + 0.08 * k], [x + 0.1 * k, y + 0.08 * k], [x + 0.08 * k, y + 0.22 * k], [x, y + 0.46 * k], [x - 0.08 * k, y + 0.22 * k]], z + 0.04);
    if (fine) p.ink(PALE, M.paint, { line: 1 }).box(x - 0.26 * k, x + 0.26 * k, y - 0.07, y, z, z + 0.12, "b");
  }
  /** Battlements like a row of leaves, from x0 to x1 on the wall top y. */
  function leaves(x0: number, x1: number, y: number, z: number, gap: [number, number] = [99, 99]) {
    p.ink(PALE, M.block).box(x0, x1, y, y + 0.34, z - 0.36, z + 0.14, "d");
    if (!near) return;
    const n = Math.round((x1 - x0) / 0.92), w = (x1 - x0) / n;
    p.ink(SAND, M.paint);
    for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w; if (x > gap[0] && x < gap[1]) continue; const o: Pt[] = [[x - w * 0.34, y + 0.34], [x + w * 0.34, y + 0.34], [x + w * 0.47, y + 0.58], [x + w * 0.4, y + 0.8], [x + w * 0.14, y + 0.94], [x, y + 1.12], [x - w * 0.14, y + 0.94], [x - w * 0.4, y + 0.8], [x - w * 0.47, y + 0.58]]; if (fine) { p.plate(o, z - 0.2, z, true); if (z > 0) { p.ink(PALE, M.paint, { line: 1 }).flat(diamond(x, y + 0.66, w * 0.2, 1.1), z + 0.02); p.ink(SAND); } } else { p.flat(o, z); p.at(0, 0, 0, PI, () => p.flat(o.map(([a, b]): Pt => [-a, b]).reverse(), -z + 0.02)); } }
  }
  /** The stone eave along one wall, with brackets under it and lamps between them. */
  function eave(x0: number, x1: number, z: number, mitre: number, seed: number) {
    const at = (x: number, t: number, y: number): V3 => [x, y, z + t], a = x0, b = x1;
    p.ink(PALE, M.block).quad(...at(a, OUT, EDGE), ...at(b + mitre * OUT, OUT, EDGE), ...at(b, 0, H - 0.05), ...at(a, 0, H - 0.05));
    p.ink(paint("#eab48a"), M.paint, { hollow: 0.34 }).quad(...at(b + mitre * OUT, OUT, EDGE - 0.16), ...at(a, OUT, EDGE - 0.16), ...at(a, 0, H - 0.24), ...at(b, 0, H - 0.24));
    p.ink(PALE).quad(...at(a, OUT, EDGE - 0.16), ...at(b + mitre * OUT, OUT, EDGE - 0.16), ...at(b + mitre * OUT, OUT, EDGE), ...at(a, OUT, EDGE));
    if (!near) return;
    const n = Math.round((x1 - x0) / 1.4), w = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * w + (i ? (i === n ? -0.14 : 0) : 0.14);
      p.ink(SAND); p.at(x, 0, z, -PI / 2, () => { const o: Pt[] = fine ? [[0, 6.1], [0.16, 6.1], [0.3, 6.3], [0.22, 6.5], [0.44, 6.56], [0.7, 6.68], [0.66, 6.84], [1.02, 6.86], [1.1, 6.98], [0, 7.44]] : [[0, 6.2], [0.3, 6.3], [1.05, 6.9], [0, 7.4]]; cut(p, o, -0.11, 0.11); });
      if (i < n) niche(x0 + (i + 0.5) * w, 6.76, z, 0.86);
    }
    void seed;
  }

  /* ---- the arcade over the bays ---- */
  function court() {
    p.ink(paint("#c98f6c"), M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
    const kind = near ? "cusp" : "point", mine = hole(kind, 0.2, 6.06, 0, 3.15, 1.95, 1), show = hole(kind, 6.475, 5.15, 0, 3.25, 1.85, 1);
    p.ink(SAND, M.block); wall(p, SPLIT, R, 0, H, [mine, show], FRONT);
    onSide(p, 1, R, -2.4, () => p.ink(SAND, M.block).face(-5.6, 5.6, 0, H, 0));
    onBack(p, -8, () => p.ink(SAND, M.block).face(-R, -SPLIT, 0, H, 0));
    p.ink(paint("#c9956e"), M.paving).slab(SPLIT, R, -8, FRONT, H + 0.05);
    eave(SPLIT + 0.02, R, FRONT, 1, 1);
    onSide(p, 1, R, -2.4, () => { const at = (x: number, t: number, y: number): V3 => [x, y, t]; void at; eave2(-5.6, 5.6); });
    leaves(SPLIT, R, H, FRONT - 0.1, [0.4, 4.3]);
    onSide(p, 1, R, -2.4, () => leaves(-5.6, 5.5, H, -0.1));
    onBack(p, -8, () => leaves(-R, -SPLIT, H, -0.1, [-99, 99]));
    if (!near) { p.ink(PALE).box(-2.1, 8.5, 5.3, 6.6, FRONT, FRONT + 0.1, "blrud"); return; }
    p.ink(SAND, M.block, { hollow: 0.2 }); reveal(p, mine, FRONT - 0.68, FRONT, false); reveal(p, show, FRONT - 0.68, FRONT, false);
    // Blue glaze over the arches, a white lip along every scallop.
    const cap = (h: Hole, l: number, r: number, y0: number) => {
      p.ink(BLUE, M.paint); wall(p, l, r, y0, 5.24, [{ ...h, foot: y0 }], FRONT + 0.03);
      p.ink(PALE, M.paint); hood(p, h, 0.17, FRONT, FRONT + 0.12, 0, fine);
      p.box(l - 0.12, l + 0.02, y0, 5.24, FRONT, FRONT + 0.12, "bud").box(r - 0.02, r + 0.12, y0, 5.24, FRONT, FRONT + 0.12, "bud");
      for (const e of [-1, 1]) { const x = h.x + e * (h.w / 2 - 0.62), y = 4.72; p.ink(GOLD, M.paint, { line: 1 }).flat(star(x, y, 0.36, 8, 0.62), FRONT + 0.05); if (fine) p.ink(paint("#c4452f"), M.paint, { line: 1 }).flat(circle(x, y, 0.14, 8), FRONT + 0.07); }
    };
    cap(mine, -2.86, 3.26, 3.15); cap(show, 3.87, 9.08, 3.25);
    p.ink(PALE, M.block).box(SPLIT, R + 0.12, 5.2, 5.32, FRONT, FRONT + 0.16, "b").box(SPLIT, R + 0.12, 6.62, 6.74, FRONT, FRONT + 0.16, "b");
    board(p, out, "fountain", 3.2, 5.97, FRONT + 0.03, 10.1, LAPIS, 0.12);
    // Slender columns with a pot at the foot carry the arches.
    for (const x of [-2.93, 3.58, 9.36]) {
      const wide = x > 0 && x < 9 ? 0.33 : 0.24;
      p.ink(PALE, M.block).box(x - wide, x + wide, 0, 0.62, FRONT - 0.1, FRONT + 0.32, "bd");
      p.ink(PALE).lathe(fine ? [[0.2, 0.62], [0.27, 0.74], [0.24, 0.96], [0.13, 1.1], [0.17, 1.2], [0.14, 1.3], [0.12, 2.72], [0.17, 2.8], [0.13, 2.9], [0.2, 3.08], [0.27, 3.16], [0.27, 3.3]] : [[0.24, 0.62], [0.14, 1.2], [0.13, 2.8], [0.26, 3.3]], x, 0, FRONT + 0.1, fine ? 8 : 5, fine);
      p.ink(PALE, M.block).box(x - wide, x + wide, 3.3, 3.5, FRONT, FRONT + 0.36, "b");
      if (x !== 3.58) panelStrip(x);
    }
    panel(3.565, 3.62, FRONT + 0.02, 0.5, 1.5, 0);
    // The side to the garden: three blind arches with tile and pierced stone.
    onSide(p, 1, R, -2.4, () => {
      p.ink(DEEP, M.block).box(-5.62, 5.5, 0, 0.9, 0, 0.1, "bd"); p.ink(PALE, M.block).box(-5.6, 5.6, 5.2, 5.34, 0, 0.14, "b");
      for (const [i, x] of [-3.6, 0, 3.6].entries()) blind(x, 2.6, i % 2 ? "jali" : "tile", i);
    });
    onBack(p, -8, () => { p.ink(DEEP, M.block).box(-R, -SPLIT, 0, 0.9, 0, 0.1, "bd"); p.ink(PALE, M.block).box(-R, -SPLIT, 5.2, 5.34, 0, 0.14, "b"); for (const [i, x] of [-7.6, -4.4, -1.2, 1.4].entries()) blind(x, 2.0, i % 2 ? "jali" : "tile", i + 1); });
  }
  function panelStrip(x: number) { if (fine) { p.ink(GOLD, M.paint, { line: 1 }); for (const y of [3.9, 4.4, 4.9]) p.flat(diamond(x + (x > 0 ? -0.02 : 0.04), y, 0.12, 1.5), FRONT + 0.03); } }
  /** The eave turns the corner and runs along the garden side. */
  function eave2(x0: number, x1: number) {
    p.ink(PALE, M.block).quad(x0, EDGE, OUT, x1, EDGE, OUT, x1, H - 0.05, 0, x0, H - 0.05, 0).quad(x1, EDGE, OUT, x1 + OUT, EDGE, OUT, x1, H - 0.05, 0, x1, H - 0.05, 0);
    p.ink(paint("#eab48a"), M.paint, { hollow: 0.34 }).quad(x1 + OUT, EDGE - 0.16, OUT, x0, EDGE - 0.16, OUT, x0, H - 0.24, 0, x1, H - 0.24, 0);
    p.ink(PALE).quad(x0, EDGE - 0.16, OUT, x1 + OUT, EDGE - 0.16, OUT, x1 + OUT, EDGE, OUT, x0, EDGE, OUT);
    if (!near) return;
    p.ink(SAND); for (let i = 0; i < 7; i++) p.at(x0 + 0.2 + i * 1.8, 0, 0, -PI / 2, () => cut(p, [[0, 6.2], [0.3, 6.3], [1.05, 6.9], [0, 7.4]], -0.11, 0.11));
  }
  function blind(x: number, w: number, fill: "tile" | "jali", i: number) {
    const h = hole("point", x, w, 1.1, 3.4, 1.3, fine ? 5 : 2);
    p.ink(DEEP, M.paint, { hollow: 0.25 }).flat([[x - w / 2, 1.1], [x + w / 2, 1.1], ...[...h.head].reverse()], 0.02);
    if (fill === "jali") p.ink(paint("#f0b45c"), M.jali, { phase: 60 }).face(x - w / 2 + 0.3, x + w / 2 - 0.3, 1.4, 3.5, 0.04); else panel(x, 1.35, 0.03, w - 0.7, 2.6, i >> 1, true);
    p.ink(PALE); hood(p, h, 0.15, 0, 0.12, 2.3, false); p.ink(PALE, M.block).box(x - w / 2 - 0.2, x + w / 2 + 0.2, 0.94, 1.1, 0, 0.24, "b");
  }

  /* ---- the tall gate with the fountain in it ---- */
  function gate() {
    const [bx] = W0.basin, q = hole(near ? "cusp" : "point", bx, 3.0, 0.9, 3.35, 1.55, 1), z0 = -3.4;
    p.ink(SAND, M.block); wall(p, L, SPLIT, 0, G, near ? [q] : [], FRONT);
    onSide(p, -1, L, (FRONT + z0) / 2, () => p.ink(SAND, M.block).face(-3.3, 3.3, 0, G, 0));
    onSide(p, 1, SPLIT, (FRONT + z0) / 2, () => p.ink(SAND, M.block).face(-3.3, 3.3, H, G, 0));
    p.at(0, 0, z0, PI, () => p.ink(SAND, M.block).face(-SPLIT, -L, H, G, 0));
    p.ink(paint("#c9956e"), M.paving).slab(L, SPLIT, z0, FRONT, G + 0.05).slab(L, SPLIT, -8, z0, H + 0.05);
    onSide(p, -1, L, (z0 - 8) / 2, () => { p.ink(SAND, M.block).face(-2.3, 2.3, 0, H, 0); leaves(-2.3, 2.3, H, -0.1); });
    onBack(p, -8, () => { p.ink(SAND, M.block).face(-SPLIT, -L, 0, H, 0); leaves(-SPLIT, -L, H, -0.1, [-99, 99]); });
    p.ink(PALE, M.block).box(L - 0.16, SPLIT + 0.16, G - 0.5, G - 0.2, z0, FRONT + 0.3, "b").box(L - 0.3, SPLIT + 0.3, G - 0.2, G + 0.02, z0, FRONT + 0.5, "b");
    leaves(L, SPLIT, G, FRONT + 0.1); onSide(p, -1, L, (FRONT + z0) / 2, () => leaves(-3.3, 3.3, G, 0)); onSide(p, 1, SPLIT, (FRONT + z0) / 2, () => leaves(-3.3, 3.3, G, 0)); p.at(0, 0, z0, PI, () => leaves(-SPLIT, -L, G, -0.1, [-99, 99]));
    balcony();
    if (!near) { p.ink(BLUE).face(bx - 1.5, bx + 1.5, 0.9, 4.6, FRONT + 0.02); for (const x of [-8.85, -3.75]) p.ink(GOLD).face(x - 0.55, x + 0.55, 1.2, 4.9, FRONT + 0.02); return; }
    p.ink(SAND, M.block, { hollow: 0.2 }); reveal(p, q, FRONT - 0.8, FRONT, true);
    p.ink(LAPIS, M.paint, { hollow: 0.08 }).face(bx - 1.6, bx + 1.6, 0.9, 5, FRONT - 0.8);
    p.ink(PALE); hood(p, q, 0.18, FRONT, FRONT + 0.14, 2.45, fine);
    p.ink(DEEP, M.block).box(L - 0.08, SPLIT - 0.06, 0, 0.9, FRONT, FRONT + 0.1, "bd");
    // Two pilasters, then a strip of tile on each side of the water.
    p.ink(PALE, M.block); for (const x of [L + 0.12, SPLIT - 0.1]) p.box(x - 0.14, x + 0.14, 0.9, G - 0.5, FRONT, FRONT + 0.14, "bud");
    panel(-8.62, 1.15, FRONT + 0.02, 1.2, 4.1, 0); panel(-3.98, 1.15, FRONT + 0.02, 1.2, 4.1, 0);
    // Spandrels in glaze.
    p.ink(TEAL); wall(p, bx - 1.72, bx + 1.72, 3.35, 5.25, [{ x: bx, w: 3.36, foot: 3.35, head: [[bx - 1.68, 3.35], ...archLine("point", bx, 3.4, 3.36, 1.75, 6).slice(1, -1), [bx + 1.68, 3.35]] }], FRONT + 0.03);
    if (fine) for (const e of [-1, 1]) p.ink(GOLD, M.paint, { line: 1 }).flat(star(bx + e * 1.36, 4.86, 0.26, 8, 0.6), FRONT + 0.05);
    fountainWall(bx);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) niche(bx + e * 2.72, 6.3 + i * 0.95, FRONT, 0.95);
    if (fine) p.ink(C.ink, M.iron, { line: 1 });
    for (const e of [-1, 1]) { const X = bx + e * 2.32, Z = FRONT + 0.62; p.ink(C.bark, M.iron).rod(X, 5.5, FRONT, X, 5.62, Z, 0.045); if (fine) lantern(p, X, 4.72, Z, 1.05, C.amber, 0.24); else p.ink(C.amber, M.lamp, { phase: 9 }).box(X - 0.2, X + 0.2, 4.7, 5.3, Z - 0.2, Z + 0.2, ""); }
    onSide(p, -1, L, (FRONT + z0) / 2, () => {
      p.ink(DEEP, M.block).box(-3.3, 3.38, 0, 0.9, 0, 0.1, "bd"); p.ink(PALE, M.block).box(-3.3, 3.3, 5.2, 5.4, 0, 0.16, "b");
      doors(p, -1.5, FL, 2.2, 3.9, 0, C.deep, PALE, d, false); panel(1.55, 1.2, 0.02, 1.7, 3.5, 1);
      for (const [i, x] of [-1.9, 0, 1.9].entries()) { archWindow(p, "point", x, 6.2, 1.1, 1.3, 0.8, 0, C.deep, PALE, M.paint, d, LIT[(i * 2 + 2) % 7]!); }
      if (fine) for (let i = 0; i < 5; i++) niche(-2.6 + i * 1.3, 5.52, 0, 0.8);
    });
    onSide(p, -1, L, (z0 - 8) / 2, () => { p.ink(DEEP, M.block).box(-2.3, 2.3, 0, 0.9, 0, 0.1, "bd"); blind(0, 2.6, "jali", 0); });
    onSide(p, 1, SPLIT, 0.2, () => archWindow(p, "point", 0, 8.15, 1.0, 0.8, 0.5, 0, C.deep, PALE, M.paint, 1, 66));
  }
  /** Three little arches on corbels under a roof bent like a bow. */
  function balcony() {
    const x = -6.3, w = 2.25, y = 5.95, top = 8.55, Z = FRONT + 1.35, n = fine ? 10 : near ? 6 : 2;
    if (near) { p.ink(PALE, M.block); for (const [k, a] of [[0, 0.3], [1, 0.75], [2, 1.15]] as const) p.box(x - w + 0.5 - k * 0.2, x + w - 0.5 + k * 0.2, y - 0.72 + k * 0.2, y - 0.52 + k * 0.2, FRONT, FRONT + a, "b"); }
    p.ink(PALE, M.block).box(x - w - 0.1, x + w + 0.1, y - 0.14, y + 0.02, FRONT, Z + 0.1, "b");
    // The dark room behind, with a lamp on.
    p.ink(paint("#e39a52"), M.glass, { phase: 136 }).quad(x - 1.7, y, FRONT + 0.02, x + 1.7, y, FRONT + 0.02, x + 1.7, top - 0.2, FRONT + 0.02, x - 1.7, top - 0.2, FRONT + 0.02, [0, 0, 6, 0, 6, 4, 0, 4]);
    p.ink(paint("#f3dcae"), near ? M.jali : M.paint, { phase: 30 }).box(x - w, x + w, y, y + 0.85, Z - 0.1, Z, "bd").box(x - w, x - w + 0.1, y, y + 0.85, FRONT, Z, "dbf").box(x + w - 0.1, x + w, y, y + 0.85, FRONT, Z, "dbf");
    if (near) {
      p.ink(PALE).box(x - w - 0.06, x + w + 0.06, y + 0.85, y + 0.98, Z - 0.16, Z + 0.06, "").box(x - w - 0.06, x - w + 0.16, y + 0.85, y + 0.98, FRONT, Z - 0.16, "bf").box(x + w - 0.16, x + w + 0.06, y + 0.85, y + 0.98, FRONT, Z - 0.16, "bf");
      const post = (a: number, b: number) => p.lathe(fine ? [[0.11, y + 0.98], [0.13, y + 1.14], [0.07, y + 1.24], [0.07, top - 0.7], [0.13, top - 0.55], [0.13, top - 0.4]] : [[0.1, y + 0.98], [0.1, top - 0.4]], a, 0, b, fine ? 7 : 4, fine);
      for (const a of [-w + 0.08, -w / 3, w / 3, w - 0.08]) post(x + a, Z - 0.06); for (const a of [-w + 0.08, w - 0.08]) post(x + a, FRONT + 0.14);
      const front = [-1, 0, 1].map((i) => hole("cusp", x + (i * 2 * w) / 3, (2 * w) / 3 - 0.2, top - 1.1, top - 0.86, 0.5, 1));
      p.ink(SAND, M.paint); wall(p, x - w, x + w, top - 0.86, top + 0.1, front.map((h) => ({ ...h, foot: top - 0.86 })), Z);
      if (fine) for (const e of [-1, 1]) onSide(p, e, x + e * w, FRONT + 0.68, () => wall(p, -0.68, 0.68, top - 0.86, top + 0.1, [{ ...hole("cusp", 0, 1.0, 0, top - 0.86, 0.5, 1), foot: top - 0.86 }], 0));
    }
    // The bow: low at both ends, high in the middle.
    const W1 = w + 0.6, bow = (t: number) => 1.05 * (1 - t * t), P = (i: number, e: number, lift = 0): V3 => { const t = -1 + (2 * i) / n; return e ? [x + t * (W1 - 0.25), top + 0.72 + bow(t) * 0.86 + lift, FRONT + 0.1] : [x + t * W1, top - 0.32 + bow(t) + lift, Z + 0.55]; };
    for (let i = 0; i < n; i++) { p.ink(GLAZE).quad(...P(i, 0), ...P(i + 1, 0), ...P(i + 1, 1), ...P(i, 1), [i, 0, i + 1, 0, i + 1, 3, i, 3]); if (near) p.ink(PALE).quad(...P(i, 0, -0.22), ...P(i + 1, 0, -0.22), ...P(i + 1, 0, 0.04), ...P(i, 0, 0.04)).ink(paint("#eab48a"), M.paint, { hollow: 0.35 }).quad(...P(i + 1, 0, -0.2), ...P(i, 0, -0.2), ...P(i, 1, -0.2), ...P(i + 1, 1, -0.2)); }
    for (const e of [0, n]) { const a = P(e, 0), b = P(e, 1), low = [x + (e ? 1 : -1) * W1, top - 0.32, FRONT] as V3; p.ink(GLAZE); if (e) p.quad(...a, ...low, ...b, ...b); else p.quad(...low, ...a, ...b, ...b); }
    if (!near) return;
    p.ink(GOLD); for (const t of [-0.55, 0, 0.55]) p.lathe([[0.1, 0], [0.16, 0.14], [0.05, 0.28], [0.09, 0.38], [0.01, 0.72]], x + t * W1, top + 0.7 + bow(t) * 0.86, FRONT + 0.16, 6, true);
    if (fine) person(p, out, x + 0.75, y, Z - 0.55, -0.35, 311, 3, "dupatta");
  }
  /** Water from a brass flower, down two shells, into the long basin. */
  function fountainWall(x: number) {
    const [, bz, hw, hd, bh] = W0.basin, z = FRONT - 0.8;
    // Scales of tile behind the water.
    if (fine) { for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - (j & 1); i++) p.ink((i + j) % 2 ? TEAL : paint("#4aa3a6"), M.paint, { line: 1 }).flat(circle(x - 1.16 + i * 0.58 + (j & 1 ? 0.29 : 0), 1.3 + j * 0.52, 0.28, 8), z + 0.02 + j * 0.012); }
    p.ink(PALE).lathe([[0.1, -0.5], [0.2, -0.3], [0.5, 0], [0.7, 0.2], [0.62, 0.2], [0.02, 0.1]], x, 2.9, z + 0.42, fine ? 14 : 8, fine).lathe([[0.12, -0.4], [0.3, -0.2], [0.85, 0.08], [1.12, 0.3], [1.02, 0.3], [0.02, 0.2]], x, 1.85, z + 0.5, fine ? 14 : 8, fine);
    p.ink(GOLD, M.iron).flat(star(x, 4.0, 0.46, 9, 0.6), z + 0.1); p.ink(paint("#b86b2a")); disc(p, x, 4.0, z + 0.1, 0.2, 0.1, 8);
    // Each thread leaves the lip, bends over and grows thin before it lands in a ring.
    const fall = (a: number, y0: number, y1: number, za: number, zb: number, r: number) => { const n = fine ? 5 : 2, at = (t: number) => [x + a, y1 + 0.06 * t - (y1 - y0 + 0.06) * t * t, za + (zb - za) * Math.sqrt(t), r * (1 - 0.55 * t)] as const; p.ink(FOAM, M.paint, { line: fine ? 1 : 0, glow: 0.3 }); for (let i = 0; i < n; i++) { const [X, A, Z0, q] = at(i / n), [, B, Z1, w] = at((i + 1) / n); p.quad(X - w, B, Z1, X + w, B, Z1, X + q, A, Z0, X - q, A, Z0); if (fine) p.quad(X, B, Z1 - 0.05, X, B, Z1 + 0.05, X, A, Z0 + 0.05, X, A, Z0 - 0.05).quad(X, B, Z1 + 0.05, X, B, Z1 - 0.05, X, A, Z0 - 0.05, X, A, Z0 + 0.05); } if (fine && y0 < 1) p.ink(FOAM, M.paint, { line: 0, glow: 0.4 }).lathe([[0.19, 0], [0.13, 0.02]], x + a, y0 + 0.02, zb, 9, false).lathe([[0.09, 0.02], [0.02, 0.05]], x + a, y0 + 0.02, zb, 7, false); };
    fall(0, 3.08, 4.0, z + 0.2, z + 0.44, 0.075); for (const a of [-0.5, -0.17, 0.17, 0.5]) fall(a, 2.1, 3.09, z + 1.02 - abs(a) * 0.3, z + 1.2, 0.05); for (const a of [-0.88, -0.45, 0, 0.45, 0.88]) fall(a, bh - 0.12, 2.13, z + 1.5 - abs(a) * 0.45, z + 1.8, 0.06);
    // The basin.
    const x0 = x - hw, x1 = x + hw, z1 = bz + hd, t = 0.22;
    p.ink(PALE, M.block).box(x0, x1, 0, bh - 0.18, FRONT, z1, "bdu"); p.ink(PALE);
    p.box(x0 - 0.08, x1 + 0.08, bh - 0.18, bh + 0.02, z1 - t, z1 + 0.08, "").box(x0 - 0.08, x0 + t, bh - 0.18, bh + 0.02, FRONT, z1 - t, "bf").box(x1 - t, x1 + 0.08, bh - 0.18, bh + 0.02, FRONT, z1 - t, "bf");
    p.ink(WATER, M.paint, { glow: 0.35 }).slab(x0 + t, x1 - t, FRONT - 0.7, z1 - t, bh - 0.12);
    if (!fine) return;
    // After dark the lamps lie on the water in strokes.
    p.ink(paint("#7fc4c0"), M.lamp, { phase: 3, line: 0 }); for (const [a, b, w] of [[-1.45, 4.3, 0.5], [-1.2, 4.12, 0.3], [-0.3, 4.34, 0.7], [0.2, 4.12, 0.36], [1.15, 4.36, 0.6], [1.35, 3.95, 0.36], [-1.5, 3.7, 0.4]] as const) p.slab(x + a - w / 2, x + a + w / 2, b - 0.022, b + 0.022, bh - 0.1);
    for (let i = 0; i < 5; i++) p.ink(i % 2 ? BLUE : TEAL, M.paint, { line: 1 }).flat(diamond(x - 1.5 + i * 0.75, 0.42, 0.24, 1.0), z1 + 0.02);
    // Clay lamps float on the water, roses with them.
    for (const [a, b] of [[-1.35, 4.2], [-0.3, 4.02], [1.0, 4.28], [1.5, 3.7], [-1.0, 3.6]] as const) { p.ink(C.clay).lathe([[0.06, 0], [0.13, 0.08], [0.02, 0.06]], x + a, bh - 0.11, b, 6, true); p.ink(C.glow, M.lamp, { phase: 8, line: 0 }).lathe([[0.05, 0.06], [0.06, 0.14], [0.01, 0.28]], x + a, bh - 0.11, b, 5, true); }
  }

  /* ---- the roof ---- */
  function roof() {
    const k = { wall: PALE, trim: PALE };
    chhatri(p, -6.3, G + 0.05, -0.2, 1.5, k, GLAZE, d, fine ? 6 : 4);
    chhatri(p, -1.5, H + 0.3, 1.5, 0.82, k, SAND, d, 4);
    // The dome over the second bay is ribbed like a melon.
    const x = 6.2, z = -1.6, r = 2.9, y = H + 0.05, n = fine ? 12 : near ? 9 : 4;
    p.ink(SAND, M.block).lathe([[r * 1.06, 0], [r * 1.06, 1.15]], x, y, z, 8, false, PI / 8);
    p.ink(PALE).lathe(near ? [[r * 1.2, 1.1], [r * 1.2, 1.26], [r * 0.98, 1.4]] : [[r * 1.15, 1.1], [r * 0.98, 1.4]], x, y, z, near ? 16 : 8, false);
    if (near) { for (let i = 0; i < 8; i++) p.at(x, y, z, (i * PI) / 4, () => { if (fine && (i < 2 || i > 6)) niche(0, 0.3, r * 1.06 * cos(PI / 8), 1.0); else p.ink(BLUE, M.paint, { line: 1 }).flat(diamond(0, 0.6, 0.3), r * 1.06 * cos(PI / 8) + 0.02); }); }
    const prof: Pt[] = fine ? [[0.97, 1.38], [1.05, 1.8], [1.0, 2.4], [0.83, 3.0], [0.56, 3.5], [0.26, 3.86], [0.08, 4.0]] : near ? [[0.97, 1.38], [1.04, 2.0], [0.8, 3.1], [0.08, 4.0]] : [[1.0, 1.38], [0.8, 3.0], [0.05, 4.0]];
    const at = (a: number, [q, h]: Pt, crease: boolean): V3 => { const f = r * q * (crease ? 0.93 : 1.03); return [x + sin(a) * f, y + h, z + cos(a) * f]; };
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 2 * PI, b = ((i + 1) / (n * 2)) * 2 * PI; p.ink(GLAZE); for (let j = 0; j < prof.length - 1; j++) p.quad(...at(a, prof[j]!, i % 2 === 0), ...at(b, prof[j]!, i % 2 === 1), ...at(b, prof[j + 1]!, i % 2 === 1), ...at(a, prof[j + 1]!, i % 2 === 0)); }
    p.ink(GOLD).lathe(near ? [[0.5, 3.88], [0.3, 4.05], [0.1, 4.1], [0.3, 4.34], [0.08, 4.54], [0.18, 4.7], [0.05, 4.86], [0.01, 5.6]] : [[0.3, 3.95], [0.02, 5.5]], x, y, z, fine ? 8 : 4, near);
    if (near) peacock(1.6, H + 0.36, FRONT - 0.2, 1.1);
  }
  /** It walks along the parapet, and its train hangs behind it. Seen from the side, head to the left. */
  function peacock(x: number, y: number, z: number, k: number) {
    p.at(x, y, z, 0, () => {
      const blue = paint("#1f58b0"), green = paint("#23805a"), q = (l: [number, number][]) => l.map(([a, b]): Pt => [a * k, b * k]);
      p.ink(green); cut(p, q([[0.05, 0.62], [0.5, 0.4], [1.3, 0.16], [2.1, 0.04], [2.24, 0.16], [2.2, 0.4], [1.7, 0.62], [0.9, 0.86], [0.15, 0.94]]), -0.12, 0.12);
      p.ink(blue); cut(p, q([[-0.02, 0.5], [0.3, 0.56], [0.42, 0.82], [0.16, 0.98], [-0.12, 1.02], [-0.24, 1.4], [-0.22, 1.62], [-0.32, 1.76], [-0.44, 1.7], [-0.58, 1.6], [-0.42, 1.58], [-0.42, 1.2], [-0.4, 0.86], [-0.24, 0.6]]), -0.18, 0.18);
      p.ink(C.ink, M.iron).rod(-0.02 * k, 0, 0.08, 0.02 * k, 0.52 * k, 0.08, 0.035).rod(0.14 * k, 0, -0.08, 0.1 * k, 0.52 * k, -0.08, 0.035);
      p.ink(blue, M.iron, { line: 1 }); for (const a of [-0.12, 0, 0.12]) p.rod(-0.3 * k, 1.74 * k, 0, (-0.28 + a) * k, 2.0 * k, 0, 0.022);
      if (fine) for (const e of [0, PI]) p.at(0, 0, 0, e, () => { const s = e ? -1 : 1; for (const [a, b] of [[0.55, 0.64], [0.95, 0.62], [0.95, 0.4], [1.4, 0.5], [1.36, 0.28], [1.8, 0.4], [1.8, 0.16], [2.1, 0.24]] as const) { p.ink(GOLD, M.paint, { line: 1 }).flat(circle(s * a * k, b * k, 0.085 * k, 7), 0.135); p.ink(blue, M.paint, { line: 0 }).flat(circle(s * a * k, b * k, 0.045 * k, 6), 0.15); } });
    });
  }

  /* ---- inside, and in front ---- */
  function inside() {
    p.ink(C.bark); for (const z of [-5.8, -3.2, -0.6, 2]) p.box(-2.87, 9.1, 6.3, 6.68, z - 0.13, z + 0.13, "ulr");
    bayLamps(p, d, 6.3, C.crimson, 5.1);
    // The back wall keeps the painted niches of the old stable.
    p.at(0, 0, -7.6, 0, () => {
      for (const [i, x] of [-1.75, 0.2, 2.15, 5.0, 7.0, 8.4].entries()) { const w = i > 2 ? 1.3 : 1.5; p.ink(PALE, M.paint, { glow: 0.5 }).box(x - w / 2 - 0.12, x + w / 2 + 0.12, 2.0, 5.0, 0, 0.06, "b"); p.ink(i % 2 ? TEAL : BLUE, M.paint, { glow: 0.45 }).flat([[x - w / 2, 2.12], [x + w / 2, 2.12], ...[...archLine("cusp", x, 3.9, w, 0.95, 1)].reverse()], 0.08); if (fine) { p.ink(i % 2 ? GOLD : C.clay, M.paint, { glow: 0.5 }).flat([[-0.16, 0], [0.16, 0], [0.34, 0.3], [0.28, 0.56], [0.12, 0.74], [0.2, 0.9], [-0.2, 0.9], [-0.12, 0.74], [-0.28, 0.56], [-0.34, 0.3]].map(([a, b]): Pt => [x + a!, 2.14 + b!]), 0.12); p.ink(LEAF, M.paint, { glow: 0.4 }).flat(star(x, 3.34, 0.56, 7, 0.72), 0.14); p.ink([PINK, GOLD, C.red][i % 3]!, M.paint, { line: 1, glow: 0.5 }); for (let j = 0; j < 5; j++) p.flat(star(x + 0.32 * cos(j * 1.3), 3.36 + 0.28 * sin(j * 1.3), 0.17, 5, 0.6), 0.17 + j * 0.02); } }
      if (fine) { p.ink(PALE, M.paint, { line: 1, glow: 0.5 }); for (let i = 0; i < 12; i++) p.flat(diamond(-2.4 + i, 1.05, 0.3, 1.5), 0.03); }
    });
    if (!fine) return;
    marked(p, d, PALE);
    for (const e of [-1, 1]) p.at(e > 0 ? 9.1 : -2.87, 0, -2.4, (-e * PI) / 2, () => { p.ink(PALE, M.paint, { line: 1, glow: 0.5 }); for (let i = 0; i < 9; i++) p.flat(diamond(-4.4 + i * 1.1, 1.05, 0.3, 1.5), 0.03); p.box(-5, 5.4, 1.7, 1.8, 0, 0.06, "b"); for (const x of [-2.8, 0.8]) { p.ink(PALE, M.paint, { glow: 0.5 }).face(x - 1, x + 1, 2.3, 4.9, 0.02); p.ink(e > 0 ? GOLD : paint("#8fb8a8"), M.paint, { glow: 0.5 }).flat([[x - 0.85, 2.45], [x + 0.85, 2.45], ...[...archLine("cusp", x, 3.7, 1.7, 1, 1)].reverse()], 0.04); } });
    shelfOf(p, 4.0, 9.0, 5.35, -7.58, 21, C.bark);
    chest(p, 4.4, -6.7, 0.1, C.teal, d); upright(p, -2.5, 0.8, -6.6, PI / 2, 0.66, C.cream, 12, false); upright(p, 8.7, 0.8, -6.9, 0, 0.66, C.brass, 12, false);
    person(p, out, 3.55, FL, -4.4, 0.8, 312, 7, "worker"); person(p, out, 4.25, FL, 1.7, 0.3, 313, 5, "sadri");
  }
  function forecourt() {
    // An eight-pointed star of white marble lies in the floor in front of the empty bay.
    if (fine) { const line = (r: number, q: number) => { for (const t of [0, PI / 4]) for (let i = 0; i < 4; i++) { const a = t + (i * PI) / 2, b = a + PI / 2, A: Pt = [0.2 + sin(a) * r, 6.9 + cos(a) * r * 0.7], B: Pt = [0.2 + sin(b) * r, 6.9 + cos(b) * r * 0.7], f = (P: Pt): Pt => [0.2 + (P[0] - 0.2) * q, 6.9 + (P[1] - 6.9) * q], c = f(A), e = f(B); p.quad(A[0], FL, A[1], B[0], FL, B[1], e[0], FL, e[1], c[0], FL, c[1]); } }; p.ink(PALE, M.paint, { line: 1 }); line(2.7, 0.92); p.ink(TEAL, M.paint, { line: 1 }); line(1.5, 0.86); }
    topiary(p, -9.95, 3.85, 3.1, BLUE, d, true, LEAF); topiary(p, -3.55, 3.75, 2.6, TEAL, d, true, LEAF); topiary(p, 3.58, 3.95, 2.3, BLUE, d, true, LEAF); 
    if (near) bed(p, 9.76, 10.45, -8, 2.7, 0, 0.7, LEAF, d, PALE);
    // Bougainvillea has taken the corner by the garden and part of the gate.
    vine(p, d, [[7.6, 8.35, 0.5], [8.3, 8.3, 0.7], [9.1, 8.15, 0.85], [9.8, 7.8, 0.8], [10.6, 7.25, 0.6], [10.9, 6.6, 0.42]], FRONT + 0.5, 3, LEAF);
    vine(p, d, [[-8.6, 10.75, 0.45], [-9.2, 10.4, 0.65], [-9.75, 9.7, 0.7], [-9.95, 8.8, 0.6], [-9.9, 8.0, 0.5], [-9.95, 7.3, 0.34]], FRONT + 0.62, 5, LEAF);
    if (fine) {
      p.ink(paint("#6b4a34")); for (const [a, b, c, u, v] of [[9.95, FL, 9.78, 1.5, 0.15], [9.78, 1.5, 10.05, 2.9, 0.12], [10.05, 2.9, 9.8, 4.3, 0.1], [9.8, 4.3, 10.15, 5.6, 0.08], [10.15, 5.6, 10.7, 6.8, 0.06], [9.78, 1.5, 9.74, 3.4, 0.07], [9.74, 3.4, 10.0, 5.0, 0.05]] as const) tube(p, [a, b, 2.95], [c, u, 2.95], v, v * 0.84, 5, false);
      person(p, out, -8.6, FL, 4.2, 0.5, 314, 1, "elder"); p.ink(C.wood, M.plank).box(-9.1, -8.1, 0.5, 0.62, 3.85, 4.35, ""); p.ink(C.bark); for (const a of [-9.0, -8.2]) p.box(a - 0.05, a + 0.05, FL, 0.5, 3.95, 4.25, "ud");
      person(p, out, -2.95, FL, 4.35, -1.3, 316, 7, "elder"); topiary(p, 9.75, 3.75, 0.7, C.clay, 1, false, LEAF);
      // A brass can for the one who waters the pots.
      p.ink(C.brass, M.iron).lathe([[0.2, 0], [0.24, 0.1], [0.22, 0.4], [0.1, 0.46]], 9.4, FL, 4.1, 8, true); tube(p, [9.25, FL + 0.12, 4.1], [8.85, FL + 0.5, 4.1], 0.05, 0.035, 5);
    }
  }
};
const min2 = Math.min;
