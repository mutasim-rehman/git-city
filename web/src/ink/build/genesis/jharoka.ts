import { C, M, PI, bed, box, canopy, circle, cos, cut, hole, hood, max, min, person, reveal, rnd, ropeBed, round, seen, sheet, sin, tube, wall, type Draw, type Pt } from "../places/kit";
import { chhatri } from "../house";
import { balustrade, climber, cutWall, flowerPot, garage, gateway, hedge, lounger, pool, sofas, tilework, wallLamp } from "./kit";

const BRICK = seen("#b95f42"), DARK = seen("#9b4a34"), STONE = seen("#e2bd88"), CREAM = seen("#f3e2bd"), TIMBER = seen("#7c4729"), GREEN = seen("#23675f"), TILE = seen("#2f8f98"), FLOOR = seen("#c98662"), GRASS = seen("#7f8c3a"), DRIVE = seen("#cfa07c");
/** The painted inside of arches and domes. It is only ever seen in shade, so the paint is light. */
const VAULT = seen("#f0b469");
/** Coloured panes: crimson, amber, night blue, and green for the hub of a fan. */
const PANES = [seen("#bd3430"), seen("#eba23a"), seen("#28568c"), seen("#2f7d58")];

/**
 * A haveli from the old city of Lahore, built again on the hill. Rows of carved bays look down on the road, a tall
 * arch opens through the house to the court and its swing, and the roofs step down behind it to a pavilion on the water.
 */
export const jharoka: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d === 2, LOW = 5.2, MID = 9.4, TOP = 13.6, X = 7, r = rnd(41);
  ground();
  front();
  side(-1);
  side(1);
  dalan();
  court();
  garageWing();
  kiosks();
  water();
  garden();
  gateway(p, out, d, { x: -14, z: 19.1, name: "home_jharoka", style: "jali", wall: BRICK, stuff: M.brick, trim: STONE, metal: GREEN, cap: "dome", roof: TILE, h: 4.8, left: -24, right: 24, low: 1.3, hedge: C.dark, side: 1, hue: 0 });

  function ground() {
    p.ink(GRASS, M.lawn).box(-24, 24, -3, 0, -28, 20, "d");
    p.ink(DRIVE, M.paving).slab(-18.2, -9.8, 10, 20, 0.03).slab(-23.4, -8, 3, 10, 0.03);
    p.ink(FLOOR, M.paving).slab(-8, 11, 10.6, 14, 0.04).slab(3.6, 10.4, 9, 10.6, 0.04).slab(0, 14, -12, 9, 0.04).slab(-8, 22, -15, -12, 0.03);
    if (!near) return;
    p.ink(STONE, M.block).box(-24.3, 24.3, -3, 0.14, -28.4, -27.7, "d");
    // A star in the paving, where the axis of the house crosses the court.
    star(X, -2.5, 3.3, 0.06, CREAM); star(X, -2.5, 2.7, 0.08, TILE); star(X, 12.3, 1.5, 0.06, CREAM);
    for (const e of [-1, 1]) { p.ink(BRICK, M.brick).box(e * 24 - 0.25, e * 24 + 0.25, 0, 1.6, -27.6, 18.6, "d"); p.ink(STONE, M.block).box(e * 24 - 0.4, e * 24 + 0.4, 1.6, 1.8, -27.6, 18.6, ""); }
  }
  function star(x: number, z: number, R: number, y: number, paint: string) {
    p.ink(paint, M.paint, { line: 1 }); const at = (i: number): [number, number, number] => { const a = (i / 16) * 2 * PI, k = i % 2 ? R * 0.74 : R; return [x + cos(a) * k, y, z - sin(a) * k]; };
    for (let i = 0; i < 16; i += 2) p.quad(x, y, z, ...at(i - 1), ...at(i), ...at(i + 1));
  }

  /** The tall middle of the house with its great arch. */
  function front() {
    const x0 = 0, x1 = 14, z = 9, zb = 2, f = 9.9, H = 10, arch = { x: X, w: 6.2, foot: 0, h: 5, rise: 3.3, kind: "cusp" as const, fill: "open" as const };
    // The frame of the arch stands forward of the wall and is laid out with tiles.
    cutWall(p, 2, 12, 0, H, f, d, [arch], { paint: BRICK, stuff: M.brick, trim: STONE, band: 0.42, deep: 0.02 });
    const g = hole("cusp", X, 6.2, 0, 5, 3.3, fine ? 5 : 4);
    if (near) reveal(p.ink(VAULT), g, zb, f, false); else p.ink(C.ink, M.paint, { hollow: 0.6 }).face(4.2, 9.8, 0, 7.4, f + 0.04);
    p.ink(BRICK, M.brick); for (const e of [-1, 1]) p.at(X + e * 5, 0, (z + f) / 2, (e * PI) / 2, () => p.face(-(f - z) / 2, (f - z) / 2, 0, H, 0));
    p.ink(STONE, M.block).box(1.7, 12.3, H, H + 0.34, z, f + 0.3, "b");
    p.ink(BRICK, M.brick).face(x0, 2, 0, H, z).face(12, x1, 0, H, z).face(x0, x1, H, TOP, z);
    for (const e of [-1, 1]) p.at(X + e * 7, 0, (z + zb) / 2, (e * PI) / 2, () => { p.ink(BRICK, M.brick).face(-3.5, 3.5, 0, TOP, 0); if (near) flatWindow(0, 10.6, 1.5, 1.9, 66); });
    p.at(0, 0, zb, PI, () => {
      cutWall(p, -x1, -x0, 0, 9.6, 0, d, [{ ...arch, x: -X }], { paint: BRICK, stuff: M.brick, trim: STONE, band: 0.42, deep: 0.02 });
      cutWall(p, -x1, -x0, 9.6, TOP, 0, d, [-10.8, -7, -3.2].map((x, i) => ({ x, w: 2.5, foot: 10, h: 1.7, rise: 1.2, phase: [101, 136, 171][i]!, wood: GREEN })), { paint: BRICK, stuff: M.brick, trim: STONE });
      if (near) { [-10.8, -7, -3.2].forEach((x) => fan(x, 11.7, 1.15, -0.44)); eave(-x1, -x0, TOP - 0.5, 0, 1.1); }
    });
    p.ink(FLOOR, M.paving).slab(x0, x1, zb, z, TOP - 0.02); if (near) { star(X, 5.4, 2.7, TOP, CREAM); star(X, 5.4, 2.1, TOP + 0.02, TILE); }
    for (const x of [4.2, 9.8]) p.shine(x, 0, f + 1.2, 8, 1.1, 0); p.shine(X, 0, 5.4, 8, 1.1, 0);
    // One big bay sits on the frame, under a curved Bengal roof.
    p.at(0, 0, z, 0, () => bay(X, H + 0.36, 5.6, 3.3, 1.7, 1, true));
    if (!near) return void p.ink(BRICK, M.brick).box(x0, x1, TOP, TOP + 1.1, zb, z, "du");
    eave(x0, 3.9, TOP - 0.4, z, 1.2); eave(10.1, x1, TOP - 0.4, z, 1.2);
    parapet(x0, 4, z, TOP); parapet(10, x1, z, TOP); p.at(0, 0, zb, PI, () => parapet(-x1, -x0, 0, TOP)); for (const e of [-1, 1]) p.at(X + e * 7, 0, (z + zb) / 2, (e * PI) / 2, () => parapet(-3.5, 3.5, 0, TOP));
    // Tiles: a border of blue stars round the arch, and gold ones in the corners above it.
    for (const e of [-1, 1]) { tilework(p, X + e * 4.28 - 0.38, X + e * 4.28 + 0.38, 0.9, H - 0.75, f + 0.03, d, { base: TILE, star: CREAM, heart: C.mustard, size: 0.76 }); p.ink(STONE, M.block).box(X + e * 4.84 - 0.2, X + e * 4.84 + 0.2, 0, H, f, f + 0.16, "bdu"); }
    tilework(p, X - 3.9, X + 3.9, H - 1.4, H - 0.66, f + 0.03, d, { base: TILE, star: CREAM, heart: C.mustard, size: 0.76 });
    if (fine) for (const e of [-1, 1]) { p.ink(C.mustard, M.paint, { line: 1 }).flat(rosette(X + e * 2.75, 7.75, 0.52), f + 0.04); p.ink(TILE, M.paint, { line: 1 }).flat(circle(X + e * 2.75, 7.75, 0.2, 6), f + 0.06); }
    // Three blind niches climb the wall on either side.
    for (const x of [1, 13]) for (const [i, y] of [1, 4.4, 7.4].entries()) niche(x, y, 1.05, 2.2, z, i);
    // The old doors stand folded back in the passage.
    for (const e of [-1, 1]) p.at(X + e * 3.02, 0, 7.6, -e * PI / 2, () => { p.ink(TIMBER, M.plank).box(-1.5, 1.5, 0.05, 5.2, 0, 0.16, "bd"); if (!fine) return; p.ink(C.brass, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) p.box(-1.4, 1.4, 0.7 + i * 1.2, 0.84 + i * 1.2, 0.16, 0.2, "blr"); });
    hanging(X, 5.4, 5.6, 8.1, 1.3);
    if (fine) { person(p, out, X - 1.6, 0.04, 7.4, 0.3, 91, 5, "elder"); wallLamp(p, 3.1, 4.4, f + 0.02, d, 1.3); wallLamp(p, 10.9, 4.4, f + 0.02, d, 1.3); }
  }

  /** The two shoulders: living rooms below, two bays above, and a terrace at the back. */
  function side(e: number) {
    const cx = X + e * 11, x0 = cx - 4, x1 = cx + 4, z = 8, zb = -5, outer = e < 0 ? x0 : x1;
    const gaps = [cx - 1.95, cx + 1.95];
    cutWall(p, x0, x1, 0, LOW, z, d, gaps.map((x, i) => ({ x, w: 2, foot: 0.9, h: 1.9, rise: 1, phase: e < 0 ? 31 + i * 35 : 206 - i * 35, wood: GREEN })), { paint: BRICK, stuff: M.brick, trim: STONE, band: 0.28 });
    p.ink(BRICK, M.brick).face(x0, x1, LOW, MID, z);
    p.at(0, 0, z, 0, () => gaps.forEach((x, i) => bay(x, LOW + 0.25, 2.7, 3.55, 1.25, 3 + i + e)));
    p.at(outer, 0, 0, (e * PI) / 2, () => {
      const a = e < 0 ? zb : -z, b = e < 0 ? z : -zb; p.ink(BRICK, M.brick).face(a, b, 0, MID, 0);
      if (!near) return; for (const t of e < 0 ? [5.4] : [-5.4, -1.2, 3]) flatWindow(t, 1.4, 1.5, 2.1, 12); bay(e < 0 ? 0.6 : -3.4, LOW + 0.25, 2.7, 3.55, 1.1, 8 + e); if (e > 0) bay(1.4, LOW + 0.25, 2.7, 3.55, 1.1, 6); eave(a, b, MID - 0.4, 0, 1.1); parapet(a, b, 0, MID);
    });
    p.at(X + e * 7, 0, 0, (-e * PI) / 2, () => p.ink(BRICK, M.brick).face(e < 0 ? -2 : zb, e < 0 ? -zb : 2, LOW, MID, 0));
    p.at(0, 0, zb, PI, () => { cutWall(p, -x1, -x0, LOW, MID, 0, d, [{ x: -cx, w: 3.4, foot: LOW + 0.04, h: 2, rise: 1.3, phase: e < 0 ? 241 : 31, wood: GREEN, cols: 4 }], { paint: BRICK, stuff: M.brick, trim: STONE }); if (near) { fan(-cx, LOW + 2.04, 1.6, -0.44); eave(-x1, -x0, MID - 0.4, 0, 1.1); parapet(-x1, -x0, 0, MID); } });
    p.ink(FLOOR, M.paving).slab(x0, x1, zb, z, MID - 0.02); if (near) { star(cx, 1.4, 2.6, MID, CREAM); star(cx, 1.4, 2, MID + 0.02, e < 0 ? DARK : TILE); }
    p.shine(cx, 0, z + 1.4, 8, 0.9, 0); p.shine(cx, LOW, zb - 1.4, 7, 0.9, 0);
    if (!near) return void p.ink(BRICK, M.brick).box(x0, x1, MID, MID + 1.1, zb, z, "du");
    gaps.forEach((x) => fan(x, 2.8, 0.92, z - 0.44));
    eave(x0, x1, MID - 0.4, z, 1.2); parapet(x0, x1, z, MID); band(x0, x1, LOW - 0.3, z);
    for (const x of [x0 + 0.24, x1 - 0.24]) p.ink(STONE, M.block).box(x - 0.24, x + 0.24, 0, MID, z, z + 0.16, "bdu");
    p.ink(STONE, M.block).box(x0, x1, 0, 0.5, z, z + 0.2, "bd");
    // Evenings are spent up here, under a striped cloth on the right and between pots on the left.
    if (e > 0) {
      p.ink(TIMBER); for (const a of [x0 + 0.9, x1 - 0.9]) for (const b of [-3.9, 0.9]) box(p, a, MID, b, 0.16, b > 0 ? 2.9 : 3.5, 0.16, "d");
      canopy(p, [x0 + 0.5, MID + 2.9, 1.2], [x1 - 0.5, MID + 2.9, 1.2], [x1 - 0.5, MID + 3.5, -4.2], [x0 + 0.5, MID + 3.5, -4.2], C.crimson, true, 0.3);
      if (fine) { ropeBed(p, out, cx - 1.7, -1.6, 0.1, d, 31, 0); p.ink(C.crimson, M.cloth, { line: 1 }).slab(cx + 0.2, x1 - 1.3, -3.4, 0.4, MID + 0.03); p.ink(TILE, M.cloth, { line: 1 }).slab(cx + 0.6, x1 - 1.7, -3, 0, MID + 0.05); }
    }
    if (fine) for (const [a, b, i] of [[x0 + 1, 7, 0], [x1 - 1, -4, 1], [e < 0 ? x0 + 1 : x1 - 1, 4.4, 2]] as const) flowerPot(p, a, MID, b, 1.2, d, [TILE, DARK, TILE][i]!, i ? "crimson" : "orange", 11 + i);
  }

  /** The low range at the back: a hall of three arches, open on both sides, and a room at each end. */
  function dalan() {
    const x0 = -8, x1 = 22, z = -7, zb = -12, arches = [2.4, 7, 11.6].map((x) => ({ x, w: 3.7, foot: 0, h: 2.5, rise: 1.75, kind: "ogee" as const, fill: "open" as const }));
    cutWall(p, 0, 14, 0, LOW + 0.05, z, d, arches, { paint: BRICK, stuff: M.brick, trim: STONE, band: 0.3, deep: 0.6, inner: VAULT });
    p.at(0, 0, z - 0.6, PI, () => cutWall(p, -14, 0, 0, LOW, 0, d, near ? arches.map((a) => ({ ...a, x: -a.x, plain: true })) : [], { paint: CREAM, stuff: M.paint, deep: 0.02, band: 0 }));
    p.at(0, 0, zb, PI, () => {
      cutWall(p, -x1, -x0, 0, LOW + 0.05, 0, d, [...arches.map((a) => ({ ...a, x: -a.x })), ...[-19.9, -16.2, 2.2, 5.9].map((x, i) => ({ x, w: 2.3, foot: 0.04, h: 2.4, rise: 1.15, phase: [31, 66, 101, 136][i]!, wood: GREEN }))], { paint: BRICK, stuff: M.brick, trim: STONE, band: 0.3, deep: 0.6, inner: VAULT });
      if (!near) return; for (const x of [-19.9, -16.2, 2.2, 5.9]) fan(x, 2.44, 1.05, -0.52); eave(-x1, -x0, LOW + 0.1, 0, 1.3); band(-x1, -x0, LOW - 0.5, 0); parapet(-x1, -x0, 0, LOW + 0.05);
    });
    for (const e of [-1, 1]) {
      const xs = e < 0 ? x0 : x1, xi = e < 0 ? 0 : 14;
      p.at(xs, 0, 0, (e * PI) / 2, () => { const a = e < 0 ? zb : 5, b = e < 0 ? -5 : -zb; p.ink(BRICK, M.brick).face(a, b, 0, LOW, 0); if (near) { flatWindow((a + b) / 2, 1.2, 1.8, 2.4, 241); eave(a, b, LOW + 0.1, 0, 1.1); parapet(a, b, 0, LOW + 0.05); } });
      // Doors to the court, each under its own fan of glass.
      p.at(xi, 0, 0, (-e * PI) / 2, () => { const a = e < 0 ? -2 : zb, b = e < 0 ? -zb : 2, t = e < 0 ? 1 : -1; cutWall(p, a, b, 0, LOW, 0, d, [{ x: t * 0.4, w: 2, foot: 0.04, h: 2.5, rise: 1, phase: 171, wood: GREEN }, { x: t * 4.4, w: 2, foot: 0.04, h: 2.5, rise: 1, phase: 206, wood: GREEN }], { paint: BRICK, stuff: M.brick, trim: STONE }); if (near) for (const q of [0.4, 4.4]) fan(t * q, 2.54, 0.92, -0.44); });
    }
    p.ink(FLOOR, M.paving).slab(x0, x1, zb, z, LOW).slab(x0, 0, z, -5, LOW).slab(14, x1, z, -5, LOW); p.ink(VAULT).slab(0, 14, zb, z, LOW - 0.14, true);
    if (near) parapet(0, 14, z, LOW + 0.05);
    for (const x of [2.4, 7, 11.6]) { p.shine(x, 0, -9.5, 6.5, 1, 0); hanging(x, 3.5, -9.5, LOW - 0.14); }
    if (!fine) return;
    p.ink(TIMBER); for (let i = 0; i < 9; i++) p.box(0.7 + i * 1.57 - 0.11, 0.7 + i * 1.57 + 0.11, LOW - 0.44, LOW - 0.14, zb + 0.6, z - 0.6, "ufb");
    sofas(p, d, out, 18, LOW, -8.8, PI, { w: 4.4, sides: "right", cloth: CREAM, base: TIMBER, pillows: [C.crimson, TILE, C.mustard], people: 1, seed: 6 });
    person(p, out, -3.4, LOW, -10.9, PI - 0.4, 311, 3, "kameez");
  }

  /** The court: a swing, a mango tree and a lotus basin on the axis. */
  function court() {
    p.shine(X, 0, -2.5, 8, 0.9, 1);
    const n = fine ? 16 : near ? 8 : 6;
    p.ink(STONE, M.block).lathe([[1.5, 0.04], [1.5, 0.5], [1.2, 0.5]], X, 0, -2.5, n, false); p.ink(seen("#2a7078"), M.water, { line: 1 }).lathe([[1.22, 0.42], [0.02, 0.43]], X, 0, -2.5, n, false);
    if (!near) return;
    p.ink(CREAM).lathe([[0.14, 0.4], [0.1, 0.8], [0.56, 1.06], [0.62, 1.16], [0.02, 1.1]], X, 0, -2.5, fine ? 10 : 6, true); p.ink(seen("#e8f1e2"), M.paint, { glow: 0.3, line: 1 }).lathe([[0.05, 1.1], [0.09, 1.5], [0.01, 1.8]], X, 0, -2.5, 4, true);
    if (fine) { p.ink(C.rose, M.paint, { line: 1 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; p.lathe([[0.02, 0.44], [0.16, 0.52], [0.02, 0.62]], X + sin(a) * 0.92, 0, -2.5 + cos(a) * 0.92, 5, false); } }
    // The swing hangs in a frame of turned posts.
    p.at(11.2, 0, -2.6, -PI / 2, () => {
      const w = 1.9, h = 4.3;
      p.ink(GREEN); for (const e of [-1, 1]) { if (fine) p.lathe([[0.3, 0.04], [0.3, 0.3], [0.17, 0.5], [0.24, 0.9], [0.13, 1.2], [0.12, h - 0.8], [0.2, h - 0.6], [0.12, h - 0.4], [0.18, h]], e * w, 0, 0, 7, true); else box(p, e * w, 0, 0, 0.3, h, 0.3); for (const f of [-1, 1]) p.rod(e * w, 0.1, f * 1, e * w, 1.5, 0, 0.08); }
      p.ink(C.mustard).box(-w - 0.5, w + 0.5, h, h + 0.3, -0.18, 0.18, ""); if (fine) cut(p, [[-1.2, h + 0.3], [1.2, h + 0.3], [0.7, h + 0.55], [0.3, h + 0.6], [0, h + 1], [-0.3, h + 0.6], [-0.7, h + 0.55]], -0.08, 0.08);
      p.ink(C.brass, M.iron, { line: 1 }); for (const e of [-1, 1]) for (const f of [-1, 1]) p.rod(e * 1.2, 0.7, f * 0.42, e * 1.2, h, f * 0.06, 0.03);
      p.ink(TIMBER, M.plank).box(-1.35, 1.35, 0.52, 0.66, -0.5, 0.5, "").box(-1.35, 1.35, 0.66, 1.4, -0.52, -0.42, "d"); p.ink(C.crimson, M.cloth).box(-1.2, 1.2, 0.66, 0.76, -0.4, 0.44, "db");
      if (fine) { p.ink(C.mustard, M.cloth).rod(-1.1, 0.92, -0.2, -1.1, 0.92, 0.3, 0.16).rod(1.1, 0.92, -0.2, 1.1, 0.92, 0.3, 0.16); person(p, out, -0.45, 0.1, 0.1, 0.1, 512, 1, "dupatta"); person(p, out, 0.5, 0.1, 0.1, -0.15, 87, 1, "child"); }
    });
    if (fine) { flowerPot(p, 1.2, 0.04, 1, 1.2, d, TILE, "crimson", 3); flowerPot(p, 12.8, 0.04, 1, 1.2, d, TILE, "orange", 5); flowerPot(p, 4.7, 0.04, -6.2, 1.1, d, DARK, "rose", 7); flowerPot(p, 9.3, 0.04, -6.2, 1.1, d, DARK, "crimson", 8); }
  }

  /** Two arches for the cars. Their roof belongs to the kites. */
  function garageWing() {
    const x0 = -23.4, x1 = -8, z = 3, zb = -8.4;
    garage(p, d, -15.7, 0, z, [{ w: 5.2, open: true, style: "slat" }, { w: 5.2, style: "carriage" }], { h: 4.4, arch: "point", rise: 1.5, gap: 1.1, paint: GREEN, trim: STONE, inside: CREAM, deep: 11, wall: [x0, x1, LOW + 0.05, BRICK, M.brick], seed: 3 });
    p.at(x0, 0, 0, -PI / 2, () => { p.ink(BRICK, M.brick).face(zb, z, 0, LOW + 0.05, 0); if (near) { for (const t of [-5.4, -0.6]) flatWindow(t, 1.5, 1.4, 1.8, 14); eave(zb, z, LOW - 0.1, 0, 1); parapet(zb, z, 0, LOW + 0.05); } });
    p.at(0, 0, zb, PI, () => { p.ink(BRICK, M.brick).face(-x1, -x0, 0, LOW + 0.05, 0); if (near) { for (const t of [11.4, 15.7, 20]) flatWindow(t, 1.3, 1.7, 2.2, t > 15 && t < 16 ? 66 : 9); eave(-x1, -x0, LOW - 0.1, 0, 1); parapet(-x1, -x0, 0, LOW + 0.05); } });
    p.ink(FLOOR, M.paving).slab(x0, x1, zb, z, LOW);
    if (!near) return;
    eave(x0, x1, LOW + 0.1, z, 1); parapet(x0, x1, z, LOW + 0.05); band(x0, x1, LOW - 0.44, z);
    climber(p, -9.9, -7.8, 1.4, 6.6, z + 0.04, d, { hue: "orange", seed: 5, deep: 0.6, over: 0.4, stems: [-8.8], hang: 0.8, rich: 1.2 });
    p.at(0, LOW, 0, 0, () => {
      if (!fine) return;
      ropeBed(p, out, -19.8, -4.6, 0.3, d, 7, 1);
      // Two children and a kite that is already over the road.
      person(p, out, -13.4, 0.02, 0.6, 0.2, 44, 8, "child"); person(p, out, -12, 0.02, 0.9, 0.1, 208, 0, "youth");
      p.ink(C.ink, M.paint, { line: 0 }); const string = (t: number): [number, number, number] => [-13.2 + 5 * t, 2.2 + 11 * t * t + 2 * t, 1 + 11 * t]; for (let i = 0; i < 6; i++) p.rod(...string(i / 6), ...string((i + 1) / 6), 0.02);
      const [kx, ky, kz] = string(1); for (const yaw of [0, PI]) p.at(kx, ky, kz, yaw, () => { p.ink(C.crimson, M.cloth, { line: 1 }).flat([[-0.9, 0], [0, -1], [0, 1]], 0.02); p.ink(C.mustard, M.cloth, { line: 1 }).flat([[0, -1], [0.9, 0], [0, 1]], 0.02); p.ink(C.crimson, M.cloth, { line: 1 }).flat([[0, -1], [0.3, -1.5], [-0.3, -1.5]], 0.02); });
      flowerPot(p, -22.4, 0, 1.8, 1.2, d, TILE, "rose", 4); flowerPot(p, -9.4, 0, -7.2, 1.2, d, TILE, "crimson", 9);
    });
  }

  /** Small domes on every corner where the roofs step down. */
  function kiosks() {
    const at: [number, number, number, number][] = [[1.3, TOP, 7.7, 1.15], [12.7, TOP, 7.7, 1.15], [-6.7, MID, 6.7, 1.2], [20.7, MID, 6.7, 1.2], [-6.6, LOW, -10.6, 1.3], [20.6, LOW, -10.6, 1.3], [-22, LOW, -7, 1.2]];
    for (const [x, y, z, q] of at) kiosk(x, y + (y === TOP ? 0.5 : y === MID ? 0.4 : 0), z, q);
  }
  function kiosk(x: number, y: number, z: number, q: number) {
    if (!near) return void (p.ink(CREAM).lathe([[1.2 * q, 0], [1.2 * q, 1.7 * q], [0.05, 3.3 * q]], x, y, z, 4, false, PI / 4));
    if (!fine) return chhatri(p, x, y, z, q, { wall: CREAM, trim: STONE }, CREAM, d);
    const h = q * 1.8;
    p.ink(STONE, M.block).lathe([[1.18 * q, 0], [1.18 * q, 0.24 * q], [0.02, 0.24 * q]], x, y, z, 8, false, PI / 8);
    for (const a of [-1, 1]) for (const c of [-1, 1]) box(p, x + a * 0.68 * q, y + 0.24 * q, z + c * 0.68 * q, 0.24 * q, h - 0.24 * q, 0.24 * q, "ud");
    p.ink(VAULT).lathe([[0.1, h - 0.02], [1.48 * q, h - 0.14 * q]], x, y, z, 8, false, PI / 8); p.ink(STONE).lathe([[1.48 * q, h - 0.14 * q], [1.48 * q, h - 0.06 * q], [1.0 * q, h + 0.2 * q], [0.94 * q, h + 0.38 * q]], x, y, z, 8, false, PI / 8);
    p.ink(CREAM).lathe([[0.92 * q, h + 0.36 * q], [1.04 * q, h + 0.68 * q], [0.86 * q, h + 1.06 * q], [0.42 * q, h + 1.38 * q], [0.06 * q, h + 1.54 * q]], x, y, z, 9, true);
    p.ink(C.brass, M.iron).lathe([[0.03, h + 1.5 * q], [0.12 * q, h + 1.66 * q], [0.03, h + 1.84 * q], [0.01, h + 2.2 * q]], x, y, z, 5, true); p.shine(x, y, z, 5, 0.9, 1);
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.03, h - 0.72], [0.17, h - 0.56], [0.03, h - 0.26]], x, y, z, 5, false);
  }

  /** A long pool, a bridge over the middle of it and a pavilion that looks at the city. */
  function water() {
    const z0 = -20.6, z1 = -16;
    for (const [a, b] of [[-5, X - 1.6], [X + 1.6, 19]] as const) if (!near) { p.ink(STONE).slab(a - 0.5, b + 0.5, z0 - 0.5, z1 + 0.5, 0.3); p.ink(TILE, M.water).slab(a, b, z0, z1, 0.33); } else pool(p, a, b, z0, z1, 0, d, { rim: STONE, tile: TILE, lip: 0.36 });
    if (!near) return void (p.ink(CREAM).box(X - 2.9, X + 2.9, 0, 5, -27.3, -21.5, "d"), p.ink(CREAM).lathe([[2.2, 5], [2.3, 6.8], [0.05, 9]], X, 0, -24.4, 6, true), p.shine(X, 0, -24.4, 8, 1.2, 1));
    p.ink(FLOOR, M.paving).slab(X - 1.1, X + 1.1, z0 - 1, z1 + 1, 0.05).slab(-8, 22, -27.7, -21.3, 0.03);
    p.at(X, 0, -24.4, 0, () => {
      const w = 2.9, h = 4.4;
      p.ink(STONE, M.block).box(-w - 0.5, w + 0.5, 0, 0.44, -w - 0.5, w + 0.5, "d"); p.ink(CREAM, M.block).box(-1.2, 1.2, 0, 0.22, w + 0.5, w + 1.1, "bd");
      p.at(0, 0.44, 0, 0, () => {
        const g = hole("ogee", 0, 4, 0, 2.3, 1.5, fine ? 5 : near ? 2 : 1);
        for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => {
          p.ink(CREAM, M.block); wall(p, -w, w, 0, h, [g], w); if (!near) return;
          reveal(p.ink(VAULT), g, w - 0.4, w, false); hood(p.ink(STONE, M.block), g, 0.2, w, w + 0.08, 2.3, false); p.at(0, 0, w - 0.4, PI, () => { p.ink(VAULT); wall(p, -w + 0.4, w - 0.4, 0, h, [g], 0); });
          eave(-w, w, h + 0.02, w, 1); p.ink(TILE).box(-w, w, h - 0.44, h - 0.22, w, w + 0.05, "blr"); p.ink(CREAM, M.block).box(-w - 0.1, w + 0.1, h, h + 0.6, w - 0.3, w + 0.1, "bd");
        });
        p.ink(C.roofing).slab(-w, w, -w, w, h + 0.3); p.ink(VAULT).slab(-w, w, -w, w, h - 0.05, true);
        const n = fine ? 14 : near ? 9 : 6, R = 2.1;
        p.ink(TILE).lathe([[R, h + 0.3], [R, h + 1]], 0, 0, 0, n, false); p.ink(CREAM, M.ring, { phase: 1 }).lathe([[R * 0.98, h + 1], [R * 1.1, h + 1.7], [R * 0.98, h + 2.5], [R * 0.62, h + 3.3], [R * 0.2, h + 3.8], [0.05, h + 4]], 0, 0, 0, n, true);
        if (near) p.ink(C.brass, M.iron).lathe([[0.05, h + 3.9], [0.26, h + 4.2], [0.08, h + 4.5], [0.14, h + 4.7], [0.01, h + 5.5]], 0, 0, 0, 6, true);
        p.shine(0, 0, 0, 8, 1.2, 1); hanging(0, 3, 0, h - 0.05);
        if (fine) { for (const a of [-1, 1]) for (const c of [-1, 1]) p.ink(CREAM).lathe([[0.3, h + 0.6], [0.36, h + 0.9], [0.05, h + 1.5]], a * (w - 0.2), 0, c * (w - 0.2), 6, true); p.ink(C.crimson, M.cloth, { line: 1 }).slab(-1.7, 1.7, -1.7, 1.7, 0.03); person(p, out, -1.1, 0.05, -1.7, PI, 640, 5, "sadri"); person(p, out, 0.9, 0.05, -1.5, PI + 0.5, 641, 2, "dupatta"); }
      });
    });
    for (const [a, b] of [[-23.6, 3.2], [10.8, 23.6]] as const) if (fine) balustrade(p, [a, 0, -27.4], [b, 0, -27.4], d, { paint: STONE, kind: "screen", h: 1.1, every: 5.2, top: "ball" }); else { p.ink(STONE, M.jali, { phase: 40, line: 1 }).box(a, b, 0, 1, -27.5, -27.4, "udlr"); p.ink(STONE, M.block).box(a, b, 1, 1.2, -27.6, -27.3, "dlr"); }
    if (!near) return;
    for (const [i, x] of [13, 16.4].entries()) lounger(p, d, x, 0.03, -13.6, PI, CREAM, TIMBER, [C.crimson, TILE][i]);
    ropeBed(p, out, -4.6, -13.4, 0, d, 12, 0);
    for (const x of [-2.6, 16.6]) { p.shine(x, 0, -14.4, 7, 0.7, 0); wallish(x, -14.6); }
  }
  /** A low stone lantern beside the water. */
  function wallish(x: number, z: number) { p.ink(STONE, M.block); box(p, x, 0, z, 0.6, 0.7, 0.6); p.ink(C.glow, M.lamp, { phase: 9 }); box(p, x, 0.7, z, 0.4, 0.44, 0.4, "ud"); p.ink(STONE, M.block).lathe([[0.55, 1.14], [0.04, 1.6]], x, 0, z, 4, false, PI / 4); }

  function garden() {
    if (!near) return;
    for (const [a, b] of [[-7.4, 2.8], [11.2, 21.6]] as const) { hedge(p, [[a, 9.4], [b, 9.4]], 0.8, 0.9, d, { paint: C.dark }); }
    for (const [a, b] of [[-7, 2.4], [11.8, 23]] as const) bed(p, a, b, 14.8, 16.2, 0, 0.35, C.leaf, 1, STONE);
    hedge(p, [[1, 18], [23, 18]], 0.9, 1.4, d, { paint: C.dark });
    for (const x of [3, 11]) { p.shine(x, 0, 11, 6, 0.8, 0); wallish(x, 11.2); }
    if (fine) { flowerPot(p, 3, 0.04, 9.9, 1.3, d, TILE, "crimson", 2); flowerPot(p, 11, 0.04, 9.9, 1.3, d, TILE, "crimson", 6); }
  }

  // --- parts ---
  /** A carved bay on the wall at z = 0: brackets, panels, three arches with coloured glass over them, and a sloping hood or a curved roof. */
  function bay(x: number, y: number, w: number, h: number, o: number, seed: number, crown = false) {
    const l = x - w / 2, q = x + w / 2, sill = y + h * 0.3, head = y + h * 0.74, brow = y + h * 0.87, paint = seed % 3 === 1 ? GREEN : TIMBER, other = seed % 3 === 1 ? C.mustard : GREEN, phase = [31, 66, 101, 136, 171, 206, 241][(seed + 7) % 7]!;
    if (!near) { p.ink(paint).box(l, q, y, brow, 0, o, "b"); p.ink(C.glow, M.glass, { phase }).face(l + 0.2, q - 0.2, sill, head, o + 0.03, [0, 0, 3, 0, 3, 2, 0, 2]); }
    else if (!fine) {
      const n = max(2, round(w / 0.95));
      p.ink(paint).box(l, q, y - 0.2, brow, 0, o, "u"); p.ink(paint, M.glass, { phase }).face(l + 0.12, q - 0.12, sill + 0.1, head - 0.1, o + 0.03, [0, 0, n, 0, n, 2, 0, 2]);
      p.ink(other).face(l - 0.04, q + 0.04, sill - 0.08, sill + 0.1, o + 0.05); p.ink(PANES[1]!, M.lamp, { phase: 8 }).face(l + 0.1, q - 0.1, head + 0.1, brow - 0.08, o + 0.03);
    } else {
      const n = max(2, round(w / 0.95)), b = w / n, m = max(1, round(o / 0.9)), rise = min(0.42, b * 0.45);
      p.ink(paint).box(l + 0.12, q - 0.12, y - 0.26, y, 0, o - 0.1, "b").box(l + 0.5, q - 0.5, y - 0.5, y - 0.26, 0, o - 0.45, "b");
      p.ink(paint, M.plank).box(l, q, y, sill, 0, o, "bu");
      // Lit panes, then the carved frame with its arches in front of them.
      p.ink(paint, M.glass, { phase }).quad(l, sill, o - 0.14, q, sill, o - 0.14, q, head, o - 0.14, l, head, o - 0.14, [0, 0, n, 0, n, 2, 0, 2]);
      const holes = Array.from({ length: n }, (_, i) => hole("round", l + (i + 0.5) * b, b - 0.2, sill + 0.1, head - rise - 0.12, rise, fine ? 3 : 1));
      p.ink(paint); wall(p, l, q, sill, head, holes, o);
      for (const e of [-1, 1]) p.at(e < 0 ? l : q, 0, o / 2, (e * PI) / 2, () => { p.ink(paint, M.glass, { phase: phase + 3 }).quad(-o / 2, sill, 0, o / 2, sill, 0, o / 2, head, 0, -o / 2, head, 0, [0, 0, m, 0, m, 2, 0, 2]); p.ink(paint).face(-o / 2, o / 2, head, brow, 0).box(o / 2 - 0.12, o / 2, sill, head, 0, 0.05, "bud"); });
      // A row of small coloured panes under the hood.
      p.ink(paint).box(l, q, head, brow, 0, o, "bu"); const k = n * 2;
      for (let i = 0; i < k; i++) p.ink(PANES[(i + seed) % 4]!, M.lamp, { phase: 8, line: 1 }).face(l + ((i + 0.14) * w) / k, l + ((i + 0.86) * w) / k, head + 0.1, brow - 0.08, o + 0.02);
      p.ink(other).box(l - 0.08, q + 0.08, sill - 0.08, sill + 0.08, 0, o + 0.1, "b");
      if (fine) {
        for (let i = 0; i < n; i++) p.ink(other, M.paint, { line: 1 }).flat([[l + (i + 0.5) * b - b * 0.32, (y + sill) / 2], [l + (i + 0.5) * b, y + 0.12], [l + (i + 0.5) * b + b * 0.32, (y + sill) / 2], [l + (i + 0.5) * b, sill - 0.14]], o + 0.025);
        for (const e of [-1, 1]) { const X = x + e * (w / 2 - 0.3); p.ink(paint); tube(p, [X, y - 1.3, 0.02], [X, y - 0.8, o * 0.34], 0.1, 0.12, 4, false); tube(p, [X, y - 0.8, o * 0.34], [X, y - 0.1, o * 0.84], 0.12, 0.14, 4, false); }
      }
    }
    const L = l - 0.5, R = q + 0.5, Z = o + 0.55, low = brow - 0.12, top = brow + (crown ? 0.1 : 0.62);
    if (!crown) {
      p.ink(paint, M.plank).quad(L, low, Z, R, low, Z, q, top, 0.02, l, top, 0.02).quad(R, low, Z, R, low, 0, q, top, 0, q, top, 0.02).quad(L, low, 0, L, low, Z, l, top, 0.02, l, top, 0);
      if (!fine) return;
      p.ink(VAULT).slab(L, R, 0, Z, low - 0.01, true); p.ink(other).box(L, R, low - 0.14, low + 0.02, Z - 0.05, Z + 0.03, "b"); if (fine) fringe(L, R, low - 0.12, Z + 0.035, other);
      return;
    }
    // The Bengal roof: an arc that dips at both ends.
    const k = fine ? 10 : 6, arcAt = (t: number, up: number): Pt => { const a = -1 + 2 * t; return [x + a * (R - L) * 0.5, low + up + 1.75 * (1 - a * a * a * a * 0.35 - a * a * 0.65)]; };
    const line = Array.from({ length: k + 1 }, (_, i) => arcAt(i / k, 0.26)), under = Array.from({ length: k + 1 }, (_, i) => arcAt(i / k, 0));
    p.ink(CREAM, M.paint).sleeve([...line].reverse(), -1.6, Z); p.ink(C.pale).sleeve(under, 0, Z); p.ink(STONE).ribbon(under, line, Z);
    p.ink(paint).flat([[l, brow - 0.1], ...under.filter(([a]) => a > l && a < q), [q, brow - 0.1]], o + 0.01);
    if (near) { for (const e of [-1, 0, 1]) p.ink(C.brass, M.iron).lathe([[0.1, 0], [0.2, 0.2], [0.06, 0.44], [0.1, 0.56], [0.01, 1.1]], x + e * (R - L) * 0.3, arcAt(0.5 + e * 0.3, 0.24)[1], Z * 0.4, 5, true); }
    if (fine) { p.ink(TILE, M.paint, { line: 1 }).flat(rosette(x, low + 0.98, 0.5), o + 0.03); p.ink(C.mustard, M.paint, { line: 1 }).flat(circle(x, low + 0.98, 0.18, 6), o + 0.05); }
  }
  /** Coloured panes in the head of an arch: a fan of six. x and y are the middle of its foot. */
  function fan(x: number, y: number, R: number, z: number) {
    if (!near) return; const n = fine ? 5 : 3;
    for (let i = 0; i < n; i++) { const a = PI - (i * PI) / n, b = PI - ((i + 1) * PI) / n, m = (a + b) / 2, at = (t: number, k: number): Pt => [x + cos(t) * k, y + sin(t) * k]; p.ink(PANES[min(i, n - 1 - i)]!, M.lamp, { phase: 8, line: 1 }).flat([at(b, R * 0.3), at(b, R * 0.96), at(m, R), at(a, R * 0.96), at(a, R * 0.3)].reverse(), z); }
    if (fine) p.ink(PANES[3]!, M.lamp, { phase: 8, line: 1 }).flat([[x - R * 0.28, y + 0.03], [x + R * 0.28, y + 0.03], [x + R * 0.2, y + R * 0.2], [x, y + R * 0.28], [x - R * 0.2, y + R * 0.2]], z);
  }
  /** Points of cloth or wood that hang from an edge. */
  function fringe(a: number, b: number, y: number, z: number, paint: string) { const n = max(3, round((b - a) / 0.42)); p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < n; i++) { const u = a + ((b - a) * i) / n, v = a + ((b - a) * (i + 1)) / n; p.flat([[u, y], [(u + v) / 2, y - 0.26], [v, y]], z); } }
  /** A stone hood along the top of a wall at z, on brackets. */
  function eave(a: number, b: number, y: number, z: number, o: number) {
    p.ink(STONE, M.block); sheet(p, [a - 0.3, y - 0.42, z + o], [b + 0.3, y - 0.42, z + o], [b, y + 0.12, z], [a, y + 0.12, z]);
    if (!fine) return void p.ink(STONE).face(a - 0.3, b + 0.3, y - 0.56, y - 0.4, z + o);
    p.ink(VAULT); sheet(p, [b + 0.3, y - 0.5, z + o], [a - 0.3, y - 0.5, z + o], [a, y - 0.16, z], [b, y - 0.16, z]); p.ink(STONE).box(a - 0.3, b + 0.3, y - 0.52, y - 0.4, z + o - 0.05, z + o + 0.02, "bud");
    const n = max(2, round((b - a) / 1.9)); p.ink(TIMBER, M.paint, { line: 1 }); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * (b - a)) / n; p.quad(x - 0.09, y - 1, z + 0.02, x + 0.09, y - 1, z + 0.02, x + 0.09, y - 0.46, z + o * 0.72, x - 0.09, y - 0.46, z + o * 0.72); for (const e of [-1, 1]) p.at(x + e * 0.09, y, z, (e * PI) / 2, () => p.flat(e < 0 ? [[0, -1], [o * 0.72, -0.46], [0, -0.3]] : [[-o * 0.72, -0.46], [0, -1], [0, -0.3]], 0)); }
  }
  /** Pierced screens between low brick piers. */
  function parapet(a: number, b: number, z: number, y: number) {
    if (!fine) return void (p.ink(BRICK, M.brick).face(a, b, y, y + 0.42, z), p.ink(STONE, M.jali, { phase: 40, line: 1 }).box(a, b, y + 0.42, y + 1.02, z - 0.14, z - 0.1, "udlr"), p.ink(STONE, M.block).box(a, b, y + 1.02, y + 1.18, z - 0.36, z + 0.06, "dlrb"));
    p.ink(BRICK, M.brick).box(a, b, y, y + 0.42, z - 0.3, z, "d"); p.ink(STONE, M.jali, { phase: 40, line: 1 }).box(a, b, y + 0.42, y + 1.02, z - 0.18, z - 0.12, "dulr"); p.ink(STONE, M.block).box(a, b, y + 1.02, y + 1.18, z - 0.36, z + 0.06, "");
    const n = max(1, round((b - a) / 3.6)); p.ink(BRICK, M.brick); for (let i = 0; i <= n; i++) { const x = min(b - 0.22, max(a + 0.22, a + ((b - a) * i) / n)); p.box(x - 0.22, x + 0.22, y + 0.42, y + 1.02, z - 0.32, z + 0.02, "ud"); }
  }
  /** A string of diamonds in darker brick. */
  function band(a: number, b: number, y: number, z: number) {
    p.ink(STONE, M.block).box(a, b, y + 0.32, y + 0.5, z, z + 0.16, "b").box(a, b, y - 0.5, y - 0.36, z, z + 0.12, "b"); if (!fine) return;
    const n = max(2, round((b - a) / 0.8)); p.ink(DARK, M.paint, { line: 1 }); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * (b - a)) / n; p.quad(x, y - 0.32, z + 0.03, x + 0.3, y - 0.01, z + 0.03, x, y + 0.28, z + 0.03, x - 0.3, y - 0.01, z + 0.03); }
  }
  /** A blind arch with a painted vase in it. */
  function niche(x: number, y: number, w: number, h: number, z: number, i: number) {
    const g = hole("ogee", x, w, y, y + h * 0.6, h * 0.36, fine ? 3 : 1), shape: Pt[] = [[x - w / 2, y], [x + w / 2, y], ...[...g.head].reverse()];
    p.ink(CREAM).flat(shape, z + 0.03); if (!fine) return; hood(p.ink(STONE, M.block), g, 0.16, z, z + 0.1, h * 0.6, false); p.ink(STONE, M.block).box(x - w / 2 - 0.2, x + w / 2 + 0.2, y - 0.16, y, z, z + 0.2, "bd");
    p.ink([TILE, C.crimson, GREEN][i]!, M.paint, { line: 1 }).flat([[x - 0.1, y + 0.2], [x + 0.1, y + 0.2], [x + 0.26, y + 0.55], [x + 0.1, y + 0.85], [x - 0.1, y + 0.85], [x - 0.26, y + 0.55]], z + 0.05); p.ink(C.leaf, M.paint, { line: 1 }).flat([[x - 0.06, y + 0.85], [x + 0.06, y + 0.85], [x + 0.34, y + 1.3], [x, y + 1.66], [x - 0.34, y + 1.3]], z + 0.05);
  }
  /** A window laid on the wall at z = 0: glass, a stone frame and a sill. */
  function flatWindow(x: number, y: number, w: number, h: number, phase: number) {
    p.ink(GREEN, M.glass, { phase }).quad(x - w / 2, y, 0.03, x + w / 2, y, 0.03, x + w / 2, y + h, 0.03, x - w / 2, y + h, 0.03, [0, 0, 2, 0, 2, 3, 0, 3]);
    p.ink(STONE, M.block).box(x - w / 2 - 0.22, x + w / 2 + 0.22, y - 0.2, y, 0, 0.22, "bd").box(x - w / 2 - 0.22, x + w / 2 + 0.22, y + h, y + h + 0.24, 0, 0.26, "b"); if (fine) p.box(x - w / 2 - 0.2, x - w / 2, y, y + h, 0, 0.1, "bud").box(x + w / 2, x + w / 2 + 0.2, y, y + h, 0, 0.1, "bud");
  }
  function rosette(x: number, y: number, q: number): Pt[] { return Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, k = i % 2 ? q * 0.66 : q; return [x + cos(a) * k, y + sin(a) * k]; }); }
  /** A glass lantern on a chain. */
  function hanging(x: number, y: number, z: number, y1: number, k = 1) { if (!near) return; p.ink(C.brass, M.iron, { line: 1 }).rod(x, y + 0.7 * k, z, x, y1, z, 0.025).lathe([[0.32 * k, 0.46 * k], [0.04, 0.84 * k]], x, y, z, 6, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.04, -0.14 * k], [0.28 * k, 0.1 * k], [0.28 * k, 0.46 * k]], x, y, z, 6, false); }
  void r;
};
