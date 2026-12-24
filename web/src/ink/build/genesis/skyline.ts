import { C, M, PI, ball, board, circle, disc2, fire, max, person, rail, seen, sin, spread, steps, type Draw, type Pt, type V3 } from "../places/kit";
import { LIT_PANES, WATER, drape, dining, fall, garage, glassWall, lounger, pool, sofas, timber, tuft } from "./kit";
import { BRONZE, CAST, COPPER, DARK, PALE, RUST, WALNUT, WARM, block, boards, fins, forms, glaze, glow, ribbonStair } from "./skylineKit";

/**
 * Skyline House: long planes laid across each other on the edge of the hill. A concrete bar follows the
 * road and holds the cars. A second one sits on it, turned a little. Over both flies a wing of walnut, which
 * leaves the ground at the front door and ends in the air above the city. Beside it a copper stair climbs to the deck.
 */
const PAVE = seen("#cdb795"), BAND = seen("#94806b"), GRAVEL = seen("#dcc69e"), MEADOW = seen("#7f8f3c"), REED = seen("#a89a48"), TILE = seen("#1f5a62"), STONE = seen("#a08b75"), NIGHT = seen("#2d2826");
const pane = (i: number) => LIT_PANES[i % 7]!;

export const skyline: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lamps();
  ground();
  bar();
  p.at(-20, 6.9, 3.4, 0.16, loft);
  hall();
  entrance();
  p.at(11, 0, -16.5, PI / 2, wing);
  deck();
  ribbonStair(p, 23.8, -3, 12.2, 1.3, 4.2, d);
  water();
  p.at(-13, -1.2, -38.1, PI, under);
  street();
  if (near) garden();
  if (fine) people();

  /** All the light this file adds itself, the same at every distance. */
  function lamps() {
    for (const x of [-29.6, -20]) p.shine(x, 0, 2.6, 7.5, 1.3, 0);
    for (const z of [9, 0, -9, -18, -26]) p.shine(12.6, 0, z, 6.5, 1, 1);
    p.shine(23.8, 0, -1, 9, 1.3, 2).shine(28.4, 0, -18, 9, 1.2, 2);
    p.shine(11, 12.2, -17, 9, 1.1, 1).shine(-27, 0, 20, 7, 0.6, 1).shine(-8, 0, 21, 7, 0.6, 1).shine(31, 0, 31, 7, 1, 1).shine(16, 0, 29, 7, 1, 1).shine(-24, -1.2, -42.6, 7, 0.9, 2);
  }

  /* ---- the ground, the garden and the way in ---- */
  function ground() {
    p.ink(PAVE, M.paving); spread(p, -36, 37, -29, 30, 0.05);
    p.ink(GRAVEL, M.earth).slab(-36, 9.6, 12.2, 30, 0.09).slab(-36, -22.6, -29, -4.4, 0.09).slab(27.6, 36.6, -4, 30, 0.09).slab(20.8, 36.6, -33.8, -9, 0.09);
    if (!near) return;
    // Dark bands in the paving carry on the lines of the wing.
    p.ink(BAND, M.paving); for (const x of [10.6, 13.7, 17.4, 21.4, 25.4]) p.slab(x, x + 0.5, x > 18 ? -9 : -28.6, 29.8, 0.08);
    for (const z of [25, 17.6, 10.2]) p.slab(9.8, 27.4, z, z + 0.4, 0.1);
    // Stepping slabs across the gravel, from the gallery to the garden wall.
    for (let i = 0; i < 9; i++) p.ink(i % 2 ? PALE : PAVE, M.paint).box(-33 + i * 4.6, -29.6 + i * 4.6, 0.08, 0.24, 14.4 + sin(i * 2.1) * 0.5, 16 + sin(i * 2.1) * 0.5, "db");
    p.ink(seen("#a8703f"), M.plank).slab(-21.6, 3.8, -28.4, -20.2, 0.12);
  }
  function street() {
    // Three walls slide past each other. Grasses grow in the gaps between them.
    const walls: [number, number, number, number][] = [[-36, -18.6, 29.1, 2.3], [-20.4, -2.6, 28, 3], [-4.4, 11, 29.1, 2]];
    for (const [a, b, z, h] of walls) { block(p, a, b, -0.4, h, z - 0.32, z + 0.32, near ? "d" : "dblr", { d, top: PALE }); if (near) { forms(p, a, b, 0, h, z + 0.32, d); glow(p, a + 0.6, b - 0.6, 0.16, 0.24, z + 0.32, z + 0.36, "blrd"); } }
    // The gate: one tall blade with a slot of light, and two screens of copper that stand open.
    block(p, 13.6, 15.2, -0.6, 5.8, 27.7, 29.7, "du", { d, up: true }); p.ink(COPPER).box(13.4, 15.4, 5.8, 6.05, 27.5, 29.9, "");
    glow(p, 14.3, 14.5, 0.8, 5.2, 29.7, 29.76, "b");
    block(p, 25.2, 36.8, -1.6, 3.1, 28.6, 29.2, near ? "d" : "dblr", { d, top: PALE });
    if (!near) return;
    p.ink(COPPER).box(25.05, 36.95, 3.1, 3.24, 28.45, 29.35, "");
    forms(p, 25.2, 36.8, -0.4, 3.1, 29.2, d); board(p, out, "home_skyline", 30.7, 1.86, 29.2, 8.2, BRONZE, 0.16); glow(p, 27, 34.4, 3, 3.08, 29.2, 29.32, "b");
    for (const [x, yaw] of [[15.5, 1.42], [24.9, PI - 1.42]] as const) p.at(x, 0.12, 28, yaw, () => {
      p.ink(BRONZE, M.iron).box(0, 4.3, 0, 0.16, -0.08, 0.08, "").box(0, 4.3, 3.7, 3.86, -0.08, 0.08, "").box(0, 0.16, 0, 3.86, -0.08, 0.08, "").box(4.14, 4.3, 0, 3.86, -0.08, 0.08, "");
      const n = fine ? 15 : 6; for (let i = 1; i < n; i++) { const X = (4.3 * i) / n, t = 0.05 + 0.04 * (i % 3); p.ink(i % 4 === 1 ? RUST : COPPER, M.paint, { line: 1 }).box(X - t, X + t, 0.16, 3.7, -0.05, 0.05, "ud"); }
    });
  }
  /** Wild grass in a clump, drawn from all sides. */
  function grass(x: number, y: number, z: number, h: number, seed: number) {
    const n = fine ? 7 : 3;
    for (let i = 0; i < n; i++) p.at(x, y, z, seed + i * (6.28 / n), () => { const l = h * (0.7 + 0.3 * sin(seed * 3 + i * 5) ** 2), w = h * 0.15; p.ink(i % 3 ? REED : MEADOW, M.leaf, { line: 1 }).quad(-w, 0, 0.05, w, 0, 0.05, w * 0.7, l, h * 0.3, -w * 0.5, l * 0.86, h * 0.34).quad(w, 0, 0.04, -w, 0, 0.04, -w * 0.5, l * 0.86, h * 0.33, w * 0.7, l, h * 0.29); });
  }
  function garden() {
    const clumps: V3[] = [[-19.4, 0, 27], [-17.6, 0, 26.6], [-3.6, 0, 26.8], [-1.6, 0, 27.4], [0.6, 0, 27.8], [12.4, 0, 28.4], [26.4, 0, 27.6], [28.4, 0, 27.4], [32, 0, 27.6], [34.4, 0, 27.4], [19, 0, -9.6], [18.9, 0, -14.4], [19.2, 0, 2.4], [-34.6, 0, 11], [-23.6, 0, -8], [-23.8, 0, -13.4], [-23.4, 0, -25]];
    clumps.forEach(([x, y, z], i) => { grass(x, y, z, 1.5 + 0.5 * sin(i * 2.3), i + 1); if (fine) grass(x + 0.9, y, z - 0.5, 1.1, i + 9); });
    // Dark stones lie in the gravel like islands.
    for (const [x, z, r, h, k] of [[-24, 22.4, 2, 1.5, 1], [-21.6, 21, 1.1, 0.8, 2], [-12.4, 24.6, 1.6, 1.2, 3], [-1.2, 21.6, 2.2, 1.4, 4], [32.8, 10, 1.7, 1.3, 5], [31, 25, 1.3, 0.9, 6], [-31, -9, 1.9, 1.5, 7], [-27.4, -20.6, 1.4, 1, 8], [22.8, -31.4, 1.5, 1.1, 9]] as const) stone(x, z, r, h, k);
    // The fire garden: a bench of cast concrete bent round an open fire.
    p.ink(STONE, M.paving); disc2(p, 28.4, 0.02, -18, 5.2, 0.12, fine ? 20 : 10);
    p.ink(CAST, M.plaster, { phase: 122 }).lathe([[3.7, 0.1], [3.7, 0.62], [4.7, 0.62], [4.7, 0.1]].reverse() as Pt[], 28.4, 0, -18, fine ? 12 : 6, false, PI * 0.1, PI * 1.1);
    p.ink(CAST, M.plaster, { phase: 122 }).lathe([[4.75, 0.1], [4.75, 1.5], [4.45, 1.5], [4.45, 0.6]], 28.4, 0, -18, fine ? 12 : 6, false, PI * 0.1, PI * 1.1);
    p.ink(COPPER).lathe([[0.5, 0.1], [1.35, 0.8], [1.15, 0.8], [0.9, 0.62], [0.02, 0.62]], 28.4, 0, -18, fine ? 12 : 6, false); fire(p, 28.4, 0.6, -18, 1.5, 1.5, 6);
  }
  function stone(x: number, z: number, r: number, h: number, k: number) { p.ink(k % 2 ? STONE : seen("#8a7566"), M.crag, { phase: k * 37 }).lathe([[r, -0.1], [r * 1.04, h * 0.45], [r * 0.66, h * 0.92], [0.02, h * 1.04]], x, 0, z, fine ? 7 : 5, false, k); }

  /* ---- the bar along the road ---- */
  function bar() {
    const X0 = -35.4, H = 5.2;
    block(p, X0, X0 + 0.8, 0, H, -4, 8, "ud", { d });
    p.at(0, 0, 0, PI, () => { boards(p, 22, -X0, 0, H, 4, { d }); forms(p, 22, -X0, 0, H, 4, d); });
    // Its roof is a thick plate that reaches out over the gallery, with a garden on top.
    block(p, X0 - 0.9, 4, H, 6.3, -4, 9.8, "bu", { d, under: WARM });
    p.ink(GRAVEL, M.earth).slab(X0 - 0.5, 4, -4, 9.4, 6.32);
    if (near) { p.ink(BRONZE).box(X0 - 1, 4, 6.3, 6.42, 9.5, 9.9, "b"); forms(p, X0 - 0.9, 4, H, 6.3, 9.8, d, 5); }
    // The gallery: an open front, a striped horizon painted on the wall, cars on plates of light.
    const l = X0 + 0.8, r = -15;
    if (!near) p.ink(C.amber, M.room, { phase: 12 }).face(l, r, 0, H, 1);
    else {
      p.ink(seen("#e3c79a"), M.plaster, { phase: 121, glow: 0.12 }).face(l, r, 0, H, -3.4, undefined, [0.02, 0.12]);
      const w = r - l, band = (a: number, b: number, c: number, e: number, paint: string, z: number) => p.ink(paint, M.paint, { line: 1, glow: 0.1 }).quad(l, a, z, r, b, z, r, e, z, l, c, z);
      band(0, 0, 0.9, 2.1, seen("#24565c"), -3.37); band(0.9, 2.1, 1.7, 2.6, COPPER, -3.36); band(1.7, 2.6, 2.1, 3.3, seen("#e0a043"), -3.35);
      p.ink(seen("#c8452f"), M.paint, { line: 1, glow: 0.1 }).flat(circle(l + w * 0.64, 3.35, 1.25, fine ? 18 : 9), -3.38);
      p.ink(CAST, M.plaster, { phase: 121 }).quad(l, 0, 8, l, 0, -3.4, l, H, -3.4, l, H, 8, undefined, [0.05, 0.12]).quad(r, 0, -3.4, r, 0, 8, r, H, 8, r, H, -3.4, undefined, [0.05, 0.12]);
      p.ink(NIGHT, M.paint).slab(l, r, -3.4, 8.2, 0.1);
      for (const x of [-29.6, -20]) { p.ink(C.glow, M.lamp, { phase: 8, line: 0 }); disc2(p, x, 0.1, 2.6, 4.7, 0.04, fine ? 22 : 10); p.ink(seen("#574b44"), M.paint); disc2(p, x, 0.1, 2.6, 4.52, 0.1, fine ? 22 : 10); }
      for (const z of [-1.4, 2.4, 6.2]) glow(p, l + 1, r - 1, H - 0.08, H - 0.01, z - 0.09, z + 0.09, "u");
      for (const x of [l + 0.1, -28.2, -21.6, r - 0.1]) p.ink(BRONZE, M.iron).box(x - 0.1, x + 0.1, 0, H, 7.7, 8, "udb");
      block(p, r, r + 0.9, 0, H, -3.4, 8, "udbr", { d, wood: true, up: true });
    }
    // Three wide doors of glass, the middle one up.
    const holes = garage(p, d, -5.25, 0.05, 8, [{ style: "glass" }, { style: "glass", open: true }, { style: "glass" }], { h: 4.3, gap: 1, deep: 11.4, trim: BRONZE, paint: BRONZE, seed: 2, wall: [-14.1, 4, H, CAST, M.plaster] });
    if (near) for (const [a, b] of [[-14.1, holes[0]!.x - 2.8], [holes[0]!.x + 2.8, holes[1]!.x - 2.8], [holes[1]!.x + 2.8, holes[2]!.x - 2.8], [holes[2]!.x + 2.8, 4]] as const) fins(p, a, b, 0.05, H, 8, 8.3, d, 0.34, 0.14);
    if (!near) return;
    for (const [x, k] of [[-34, 1], [-6.6, 2], [-3.6, 3], [-0.6, 4], [2.4, 5]] as const) { grass(x, 6.3, 8.4, 1.3, k); if (fine) grass(x + 1.2, 6.3, 8.6, 0.9, k + 5); }
    for (const [x, w, l2] of [[-34.4, 2.2, 1.6], [-5.6, 3.2, 1.9], [1.4, 3.6, 1.5]] as const) drape(p, x, 6.44, 9.94, w, l2, C.leaf, x + 40);
  }
  /** The bedrooms: a second bar of upright boards that lies askew on the first. The middle is 0 and the floor y 0. */
  function loft() {
    const X = 13.5, Z = 5.6, H = 4.7, a = -11.6, b = 6.6, lo = 0.8, hi = 4;
    p.ink(NIGHT).box(-X + 1.6, X - 1.6, -0.62, 0, -Z + 1.4, Z - 1.6, "ud");
    if (near) glow(p, -X + 1.6, X - 1.6, -0.5, -0.42, Z - 1.6, Z - 1.5, "bud");
    const look = { d, up: true, paint: PALE };
    boards(p, -X, a, 0, H, Z, look); boards(p, b, X, 0, H, Z, look); boards(p, a, b, 0, lo, Z, look); boards(p, a, b, hi, H, Z, look);
    block(p, -X, X, 0, H, -Z, Z, "fu" + (near ? "" : "d"), { ...look, under: WARM });
    p.ink(GRAVEL, M.earth).slab(-X + 0.4, X - 0.4, -Z + 0.4, Z - 0.4, H - 0.2);
    p.ink(BRONZE).box(-X - 0.08, X + 0.08, H, H + 0.14, Z - 0.4, Z + 0.08, "").box(-X - 0.08, X + 0.08, H, H + 0.14, -Z - 0.08, -Z + 0.4, "").box(-X - 0.08, -X + 0.4, H, H + 0.14, -Z, Z, "fb").box(X - 0.4, X + 0.08, H, H + 0.14, -Z, Z, "fb");
    if (!near) { glaze(p, a, b, lo, hi, Z + 0.03, pane(1)); return; }
    // The window sits deep in a box of walnut.
    p.ink(WALNUT, M.plaster, { phase: 121, hollow: 0.05 }).quad(a, lo, Z, b, lo, Z, b, lo, Z - 1.1, a, lo, Z - 1.1).quad(a, lo, Z - 1.1, a, hi, Z - 1.1, a, hi, Z, a, lo, Z).quad(b, lo, Z, b, hi, Z, b, hi, Z - 1.1, b, lo, Z - 1.1);
    p.ink(WARM, M.lamp, { phase: 8, line: 1 }).slab(a, b, Z - 1.1, Z, hi, true);
    glassWall(p, out, a, -2.6, lo, hi, Z - 1.1, d, { room: "bed", seed: 3, deep: 3.8, frame: BRONZE, people: 0, dark: true, curtain: C.mustard }); glassWall(p, out, -2.3, b, lo, hi, Z - 1.1, d, { room: "study", seed: 5, deep: 3.8, frame: BRONZE, people: 1, dark: true });
    p.ink(BRONZE).box(-2.6, -2.3, lo, hi, Z - 1.3, Z - 0.7, "udb");
    // Two slots of copper in the blind end, and windows to the back and the side.
    for (const x of [8.6, 11.2]) { p.ink(COPPER).box(x - 0.42, x + 0.42, 0.7, 4.1, Z, Z + 0.16, "b"); p.ink(BRONZE, M.glass, { phase: pane(x | 0) }).quad(x - 0.24, 0.9, Z + 0.18, x + 0.24, 0.9, Z + 0.18, x + 0.24, 3.9, Z + 0.18, x - 0.24, 3.9, Z + 0.18, [0, 0, 1, 0, 1, 3, 0, 3]); }
    p.at(0, 0, 0, PI, () => { for (const [u, v, k] of [[-9.5, -1.5, 2], [2, 11, 4]] as const) { p.ink(BRONZE).box(u - 0.2, v + 0.2, 0.9, 3.9, Z, Z + 0.14, "b"); glaze(p, u, v, 1.1, 3.7, Z + 0.17, pane(k)); } });
    p.at(0, 0, 0, -PI / 2, () => { p.ink(BRONZE).box(-3, 3.2, 0.7, 4, X, X + 0.4, "b"); glaze(p, -2.8, 3, 0.9, 3.8, X + 0.42, pane(5), 1.5); });
    for (const x of [-7, -2, 3]) p.ink(BRONZE).box(x - 1.2, x + 1.2, H - 0.2, H + 0.4, -2.4, 0.4, "d").ink(BRONZE, M.glass, { phase: 66 }).quad(x - 1, H + 0.42, 0.2, x + 1, H + 0.42, 0.2, x + 1, H + 0.42, -2.2, x - 1, H + 0.42, -2.2, [0, 0, 2, 0, 2, 2, 0, 2]);
  }

  /* ---- the hall that looks at the city ---- */
  function hall() {
    const top = 8.7, roof = 9.5;
    // Blind walls to the side and the back, with one tall picture window towards the trees.
    p.at(-22, 0, -12, -PI / 2, () => { block(p, -8, 8, 0, top, -0.6, 0, "bud", { d }); if (!near) return; forms(p, -8, 8, 0, top, 0, d); p.ink(COPPER).box(-4.6, 1.6, 0.5, 7.4, 0, 0.5, "b"); glaze(p, -4.4, 1.4, 0.7, 7.2, 0.52, pane(2), 2, 3); });
    p.ink(BRONZE); glaze(p, -22, 4, 6.4, top, -3.98, pane(4), 1.6); if (near) fins(p, -7, 4, 6.3, top, -4, -3.6, d, 0.8, 0.12);
    if (near) p.at(4, 0, -12, PI / 2, () => { boards(p, -8, 8, 0, 6.3, 0, { d, wood: true, up: true }); p.ink(BRONZE).box(-6.4, 6.4, 0.3, 4.6, 0, 0.12, "b"); glaze(p, -6.2, 6.2, 0.5, 4.4, 0.14, pane(6), 2.1, 2); });
    p.at(-9, 0, -20, PI, () => {
      glassWall(p, out, -2.2, 12.6, 0.12, top, 0, d, { room: "lounge", deep: 9, seed: 4, people: 2, frame: BRONZE, cols: 6, walls: seen("#d3b48a") });
      glassWall(p, out, -12.8, -3.4, 0.12, 4.2, 0, d, { room: "dining", deep: 6, seed: 6, people: 2, frame: BRONZE, cols: 4 }); glassWall(p, out, -12.8, -3.4, 4.8, top, 0, d, { room: "study", deep: 6, seed: 2, people: 1, frame: BRONZE, cols: 4, dark: true });
      block(p, -13, -3.4, 4.2, 4.8, -1, 0.5, "b", { d, wood: true, under: WARM });
      // One blade of concrete cuts through the glass and stands above the roof. A line of light runs up its edge.
      block(p, -3.5, -2.3, 0, 11.6, -5, 5.4, "bd", { d, top: PALE }); if (near) { glow(p, -2.98, -2.82, 0.6, 11, 5.4, 5.46, "bud"); p.ink(COPPER).box(-3.6, -2.2, 11.6, 11.8, -5, 5.5, "b"); }
      if (fine) for (const e of [-3.5, -2.3]) p.at(e, 0, 0, e < -3 ? -PI / 2 : PI / 2, () => (e < -3 ? forms(p, 0, 5.4, 0, 11.6, 0, d, 2.7) : forms(p, -5.4, 0, 0, 11.6, 0, d, 2.7)));
      // The roof floats 4 out over the terrace on three thin posts.
      block(p, -13, 15.2, top, roof, -16, 4.2, "bu", { d, under: WARM }); if (near) p.ink(BRONZE).box(-13, 15.3, roof, roof + 0.14, 3.9, 4.3, "b").box(14.9, 15.3, roof, roof + 0.14, -16, 4.3, "fb");
      p.ink(MEADOW, M.lawn).slab(-13, 14.8, -16, 3.8, roof + 0.02);
      for (const x of [-12.2, 5.4, 14.4]) p.ink(BRONZE, M.iron).box(x - 0.13, x + 0.13, 0, top, 3.4, 3.66, "ud");
      if (!near) return;
      forms(p, -13, 15.2, top, roof, 4.2, d, 4.7);
      for (const [x, w, l] of [[-9, 3.4, 1.7], [3.4, 2.6, 1.3], [12, 4.2, 2.2]] as const) drape(p, x, roof + 0.18, 4.34, w, l, C.leaf, x + 30);
      const n = fine ? 26 : 9; for (let i = 0; i < n; i++) { const x = -12 + ((i * 0.618) % 1) * 26, z = -14.6 + ((i * 0.381 + 0.2) % 1) * 17.6; if (z < -11 && x > 6) continue; p.ink(i % 4 ? (i % 2 ? REED : MEADOW) : seen("#c07a3a"), M.leaf, { line: 1 }); tuft(p, x, roof + 0.3, z, [0.3, 1, 0.4], 0.8 + 0.5 * ((i * 0.27) % 1), i + 3, fine ? 10 : 6); }
    });
    // The chimney is a wide plane of its own, the highest thing here.
    block(p, -3.4, 1.2, 9.4, 19.2, -12.6, -11, "ud", { d }); p.ink(COPPER).box(-3.7, 1.5, 19.2, 19.5, -12.9, -10.7, "").box(-2.4, 0.2, 19.5, 20.1, -12.2, -11.4, "d");
    if (near) { forms(p, -3.4, 1.2, 9.6, 19.2, -11, d, 2.3); p.at(-1.1, 0, -12.6, PI, () => forms(p, -2.3, 2.3, 9.6, 19.2, 0, d, 2.3)); }
  }

  /* ---- the way under the wing ---- */
  function entrance() {
    // The front hall: glass, and a door of beaten copper as tall as the room.
    glassWall(p, out, 4.2, 7, 0.1, 6.2, 5.4, d, { room: "bare", deep: 7, frame: BRONZE, cols: 1, walls: seen("#cf9a62"), people: 0 });
    p.ink(COPPER).box(7.3, 10.7, 0.1, 6.2, 5.1, 5.5, "bu");
    p.at(11, 0, 0.6, PI / 2, () => { glaze(p, -4.8, 4.8, 0.1, 6.2, 0, pane(3), 2.4, 2); if (near) fins(p, -4.8, 4.8, 0.1, 6.2, 0, 0.4, d, 1.6, 0.12, BRONZE); });
    p.at(7.5, 0, -4.4, PI, () => { boards(p, -3.5, 3.5, 0, 6.2, 0, { d, wood: true, up: true }); });
    // Fins of concrete carry the wing on its far side, and the passage between is open to the sky.
    for (const z of [10, 4, -2, -8, -14, -20]) block(p, 17.35, 17.85, 0, 6.3, z - 1.3, z + 1.3, "ud", { d });
    if (!near) return;
    for (let i = 0; i < (fine ? 6 : 2); i++) { const y = 0.7 + i * 0.95; p.ink(i % 2 ? RUST : seen("#e08a52"), M.paint, { line: 1 }).box(7.5, 10.5, y, y + 0.1, 5.5, 5.56, "b"); }
    p.ink(BRONZE, M.iron).box(7.7, 7.86, 1.4, 4.4, 5.6, 5.76, "");
    block(p, 4.2, 11.4, 0.05, 0.24, 5.5, 8.4, "bd", { d, paint: PALE });
  }
  /** The wing, lengthwise: x runs from the road at -30.5 to its free end over the city at 30.5, z +7 looks at the stair. */
  function wing() {
    const L = 30.5, W = 7, lo = 6.3, hi = 12.4, s = 7.9, h = 10.9, back = W - 0.45;
    const blind: [number, number][] = [[-L, -22.4], [-9.4, -5.6], [11, 14.2], [27.4, L]], open: [number, number, number][] = [[-22.4, -9.4, 1], [-5.6, 11, 3], [14.2, 27.4, 5]];
    for (const e of [1, -1]) p.at(0, 0, 0, e > 0 ? 0 : PI, () => {
      const at = (a: number, b: number): [number, number] => (e > 0 ? [a, b] : [-b, -a]);
      if (!near) { boards(p, -L, L, lo, hi, W, { d, wood: true }); for (const [a, b, k] of open) glaze(p, ...at(a, b), s, h, W + 0.03, pane(k)); return; }
      p.ink(BRONZE).box(-L, L, lo, lo + 0.24, W - 0.4, W - 0.18, "budlr");
      boards(p, -L, L, lo + 0.24, s, W, { d, wood: true }); boards(p, -L, L, h, hi, W, { d, wood: true });
      p.ink(DARK).slab(-L, L, back, W, s).ink(COPPER).box(-L, L, hi, hi + 0.14, W - 0.42, W + 0.08, "");
      p.ink(NIGHT).slab(-L, L, back, W, h, true);
      for (const [a, b] of blind) { const [u, v] = at(a, b); boards(p, u, v, s, h, W, { d, wood: true, up: true, paint: DARK }); }
      for (const [a, b, k] of open) {
        const [u, v] = at(a, b);
        glaze(p, u, v, s, h, back, pane(k), 2.1);
        p.ink(DARK).quad(u, s, W, u, s, back, u, h, back, u, h, W).quad(v, s, back, v, s, W, v, h, W, v, h, back);
        fins(p, u + 0.5, v - 0.5, s - 0.4, h + 0.4, back + 0.05, W + 0.34, d, k === 3 ? 0.92 : 1.5, 0.15);
      }
    });
    // Both ends are open mouths with a room set back behind a balcony.
    for (const [yaw, deep, room, seed] of [[-PI / 2, 2.2, "study", 1], [PI / 2, 4.2, "lounge", 6]] as const) p.at(0, 0, 0, yaw, () => {
      const X = W - 0.7, y0 = lo + 0.62, y1 = hi - 0.8;
      p.ink(near ? DARK : WALNUT); p.face(-W, W, lo, y0, L); p.face(-W, W, y1, hi, L); p.face(-W, -X, y0, y1, L); p.face(X, W, y0, y1, L);
      if (!near) return glaze(p, -X, X, y0, y1, L - 0.6, pane(seed), 2.4, 2);
      p.ink(COPPER).box(-W - 0.08, W + 0.08, hi, hi + 0.14, L - 0.42, L + 0.08, "");
      p.ink(WARM, M.lamp, { phase: 8, line: 1 }).slab(-X, X, L - deep, L, y1, true).ink(WARM, M.plank).slab(-X, X, L - deep, L, y0);
      p.ink(WALNUT, M.plaster, { phase: 121, hollow: 0.06 }).quad(-X, y0, L, -X, y0, L - deep, -X, y1, L - deep, -X, y1, L).quad(X, y0, L - deep, X, y0, L, X, y1, L, X, y1, L - deep);
      glassWall(p, out, -X, X, y0, y1, L - deep, d, { room, seed, deep: 5, frame: BRONZE, cols: 5, people: 2, dark: true, curtain: yaw > 0 ? C.cream : undefined });
      rail(p, -X, L - 0.3, X, L - 0.3, y0, 1.3, BRONZE, d, "log");
      if (yaw > 0) { lounger(p, d, -4, y0, L - 2.2, 0.2, C.cream, DARK, COPPER); lounger(p, d, 4.2, y0, L - 2.1, -0.2, C.cream, DARK, C.teal); }
    });
    // Seen from below it is a ceiling of light wood with three lines of lamps.
    p.ink(WARM, M.lamp, { phase: 8, line: 1 }).slab(-L, L, -W, W, lo, true);
    if (near) { for (const z of [-4.2, 0, 4.2]) glow(p, z ? 6 : -L + 1, L - 1, lo - 0.05, lo - 0.01, z - 0.08, z + 0.08, "u"); p.ink(DARK, M.paint, { line: 0 }); for (let i = 0; i < (fine ? 20 : 7); i++) { const x = -L + 1.5 + i * (fine ? 3 : 8.6); p.slab(x, x + 0.07, -W, W, lo - 0.02, true); } }
    p.ink(seen("#b07a48"), M.plank).slab(-L, L, -W + 0.4, W - 0.4, hi - 0.2);
    // Two legs of concrete lean apart in the pool.
    for (const e of [-1, 1]) timber(p.ink(CAST, M.plaster, { phase: 122 }), [17.4, -0.4, e * 0.8], [20, lo, e * 5], [0.7, -0.26, 0], [0, -0.3, e * 0.42], false);
  }
  /** The deck on top of the wing, under a roof that is turned once more. */
  function deck() {
    const y = 12.22, z0 = -46.6, z1 = 13.6;
    p.at(11, 0, -17, -0.13, () => {
      block(p, -8.8, 8.8, 16.5, 17.1, -8.4, 8.4, "u", { d, under: WARM, paint: PALE }); p.ink(GRAVEL, M.earth).slab(-8.8, 8.8, -8.4, 8.4, 17.1);
      if (near) { p.ink(COPPER).box(-8.9, 8.9, 17.1, 17.24, 8.1, 8.5, "").box(-8.9, 8.9, 17.1, 17.24, -8.5, -8.1, "").box(-8.9, -8.5, 17.1, 17.24, -8.1, 8.1, "").box(8.5, 8.9, 17.1, 17.24, -8.1, 8.1, ""); }
      for (const [a, b] of [[-5.4, -6.6], [5.4, -6.6], [-5.4, 6.6], [5.4, 6.6]] as const) p.ink(BRONZE, M.iron).box(a - 0.14, a + 0.14, y, 16.5, b - 0.14, b + 0.14, "ud");
      block(p, -4.6, 4.6, y, 14.9, 5.2, 5.8, "d", { d });
      if (!near) return;
      // An open kitchen in front of the screen wall, sofas round a fire.
      p.ink(WALNUT, M.plank).box(-3.6, 3.6, y, y + 1.2, 3.2, 4.2, "d").ink(PALE).box(-3.8, 3.8, y + 1.2, y + 1.34, 3, 4.4, "");
      if (fine) for (const x of [-2.4, 0, 2.4]) { p.ink(BRONZE, M.paint, { line: 1 }).rod(x, 16.5, 3.7, x, 15.2, 3.7, 0.03).ink(COPPER).lathe([[0.42, 14.9], [0.1, 15.3]], x, 0, 3.7, 8, true).ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 14.82], [0.3, 14.92]], x, 0, 3.7, 6, true); }
      sofas(p, d, out, 0, y, -2.4, PI, { w: 6.4, sides: "both", table: "fire", people: 2, seed: 9, cloth: C.cream, base: DARK, pillows: [COPPER, C.teal, C.mustard] });
    });
    if (!near) return;
    for (const x of [4.6, 17.4]) for (const [a, b] of x > 10 ? [[z0, -5.4], [-0.6, z1]] as const : [[z0, z1]] as const) for (let i = 0, n = Math.ceil((b - a) / 16); i < n; i++) rail(p, x, a + ((b - a) * i) / n, x, a + ((b - a) * (i + 1)) / n, y, 1.25, BRONZE, d, "log");
    for (const z of [z0, z1]) rail(p, 4.6, z, 17.4, z, y, 1.25, BRONZE, d, "log");
    // The landing where the stair arrives.
    block(p, 17.4, 20, 11.9, 12.24, -5.2, -0.8, "l", { d, paint: WARM, wood: true, under: WARM });
    dining(p, d, out, 11, y, -34, PI / 2, { n: 4, full: 0.4, seed: 4, top: WALNUT, chairs: BRONZE, cushion: C.cream });
    lounger(p, d, 7.6, y, -43, PI + 0.15); lounger(p, d, 10.6, y, -43.3, PI - 0.1, C.cream, C.wood, COPPER);
    for (const [a, b] of [[-0.5, 11.5], [2.4, 9]] as const) { block(p, 5.2, 7.2, y, y + 0.8, b - 1, b + 1, "d", { d, top: DARK }); grass(6, y + 0.8, b, 1.6, a + 3); grass(6.6, y + 0.8, b - 0.4, 1.2, a + 7); }
  }

  /* ---- water and what lies under it ---- */
  function water() {
    pool(p, -28, 20, -37.4, -29.4, 0.05, d, { rim: PALE, tile: TILE, over: "b", steps: "r" });
    pool(p, 14.2, 17, -28.6, 10, 0.05, d, { rim: STONE, edge: 0.3, tile: TILE, lip: 0.3, hue: 3 });
    p.at(-4, 0, -37.4, PI, () => {
      // The outer wall: water slides over its lip into a long trough. Below it is bare concrete between ribs.
      p.ink(PALE, M.block).box(-24, 24, 0.02, 0.22, 0, 0.7, "bd"); p.ink(TILE).face(-24.7, 24.7, -1.4, 0.02, 0.7); boards(p, -24.7, 24.7, -9, -1.4, 0.7, { d });
      block(p, -24.7, 24.7, -2.2, -1, 0.7, 2.3, near ? "bu" : "bulr", { d }); p.ink(WATER, M.water, { line: 1 }).slab(-24.4, 24.4, 0.7, 2.1, -1.12); p.ink(PALE).slab(-24.7, 24.7, 2.05, 2.3, -0.98);
      for (let i = 0; i < 6; i++) fall(p, -23.4 + i * 8, -17.2 + i * 8, -1.1, 0.2, 0.74, d, 0.5);
      if (near) for (let i = 0; i <= 8; i++) { const x = -24.4 + i * 6.1; if (x > -2.6 && x < 22) continue; block(p, x - 0.3, x + 0.3, -9, -2.2, 0.7, 1.9, "bud", { d }); }
      for (const e of [-1, 1]) p.at(e * 24.7, 0, 0, (e * PI) / 2, () => boards(p, e > 0 ? -0.7 : -8, e > 0 ? 8 : 0.7, -9, 0.3, 0, { d }));
    });
    // The edge of the garden on both sides of the pool.
    block(p, 20.7, 37.2, -5, 0.7, -34.5, -33.9, "dl", { d, top: PALE }); block(p, 36.6, 37.2, -2, 0.7, -33.9, 29, "fbd", { d, top: PALE }); block(p, -36.4, -32.4, -4, 0.7, -34.5, -33.9, "d", { d, top: PALE });
    if (!near) return;
    p.at(0, 0, -34.5, PI, () => forms(p, -37, -20.7, -4, 0.7, 0, d));
    rail(p, 21, -34.2, 37, -34.2, 0.7, 1.1, BRONZE, d, "log"); for (const [a, b] of [[-34, -18], [-18, -2], [-2, 14], [14, 28.6]] as const) rail(p, 36.9, a, 36.9, b, 0.7, 1.1, BRONZE, d, "log");
    for (const [x, k] of [[-15, 0.3], [-11.4, -0.2], [-1.4, 0.2], [1.6, -0.1]] as const) lounger(p, d, x, 0.12, -25.6, PI + k, C.cream, WALNUT, k > 0 ? COPPER : C.teal);
    sofas(p, d, out, -17.6, 0.12, -22.4, PI, { w: 5, sides: "none", table: "stone", people: 1, seed: 5, cloth: PALE, base: DARK, pillows: [C.mustard, COPPER] });
    for (const x of [-20.8, 3]) { p.ink(BRONZE).lathe([[0.7, 0], [0.95, 1.2], [0.8, 1.2], [0.02, 1.1]], x, 0.12, -21.6, fine ? 10 : 6, false); grass(x, 1.2, -21.6, 2.2, x + 30); }
  }
  /** The rooms under the pool, hung on the wall of the hill. x runs to the left, z out over the city, and y 0 is their roof. */
  function under() {
    const F = 7.4, G = 6.1, lo = -5.4;
    block(p, -12.8, 19.4, -0.8, 0, 1.6, F, "b", { d, top: seen("#a8703f"), stuff: M.plank, under: WARM });
    block(p, -12.8, 12.8, lo - 0.7, lo, -0.6, F, "bu", { d }); p.ink(WARM, M.plank).slab(-12.8, 12.8, G, F, lo);
    for (const [a, b] of [[-12.8, -12.1], [12.1, 12.8]] as const) block(p, a, b, lo, -0.8, -0.6, F, "bud", { d });
    glassWall(p, out, -12.1, -0.4, lo, -0.8, G, d, { room: "kitchen", seed: 7, deep: 5, people: 2, frame: BRONZE, cols: 5, dark: true }); glassWall(p, out, 0.4, 12.1, lo, -0.8, G, d, { room: "lounge", seed: 8, deep: 5, people: 2, frame: BRONZE, cols: 5, dark: true });
    p.ink(BRONZE).box(-0.4, 0.4, lo, -0.8, G - 0.4, G + 0.3, "udb");
    // Two struts carry it back to the rock.
    for (const x of [-9.4, 9.4]) timber(p.ink(CAST, M.plaster, { phase: 122 }), [x, lo - 0.5, 6], [x, lo - 7, 0.6], [0.4, 0, 0], [0, 0.4, 0.4], false);
    if (!near) return;
    p.ink(COPPER).box(-12.9, 19.5, 0, 0.12, F - 0.3, F + 0.08, "b"); forms(p, -12.8, 19.4, -0.8, 0, F, d, 5.4);
    for (const [a, b] of [[-12.6, 3], [3, 19.2]] as const) rail(p, a, F - 0.2, b, F - 0.2, 0.1, 1.2, BRONZE, d, "log"); rail(p, 19.2, F - 0.2, 19.2, 1.8, 0.1, 1.2, BRONZE, d, "log"); rail(p, -12.6, 2.6, -12.6, F - 0.2, 0.1, 1.2, BRONZE, d, "log");
    // Steps come down to it beside the pool.
    block(p, 15.9, 19.4, -3.4, 0, -2, 1.6, "bu", { d, top: PALE }); p.ink(PALE, M.plaster, { phase: 122 }).slab(15.9, 19.4, -2, 1.6, 0);
    steps(p, 16.1, 19.2, -4, 0, 1.25, PALE, M.block, 0.7);
    sofas(p, d, out, 11, 0.04, 4.9, 0, { w: 6, sides: "both", table: "fire", people: 2, seed: 3, cloth: C.cream, base: DARK, pillows: [COPPER, C.mustard, C.teal] });
    for (const x of [-9, -5, -1]) lounger(p, d, x, 0.04, 4.9, 0.1 * sin(x), C.cream, WALNUT, C.teal);
    for (const [x, w, l] of [[-10, 3.4, 1.8], [3, 4.6, 2.3], [17, 3, 2]] as const) drape(p, x, 0.16, F + 0.12, w, l, C.leaf, x + 20);
  }
  function people() {
    person(p, out, 8.6, 0.24, 7, 0.4, 311, 8); person(p, out, 12.4, 0.08, 13.4, 2.6, 47, 0);
    person(p, out, -24.8, 0.1, 5.4, 0.9, 93, 5); person(p, out, 12.6, 0.08, -26.6, PI, 128, 3); person(p, out, -6, 0.12, -27.4, PI + 0.3, 205, 2); person(p, out, -7.2, 0.12, -27.6, PI - 1.2, 71, 2);
    person(p, out, 26, 0.62 - 0.6, -21.4, 0.6, 412, 0); person(p, out, 13.6, 12.24, 8, 0.2, 166, 4); person(p, out, -7, 0.1, 10.4, 0.2, 238, 7);
    p.ink(C.cream, M.cloth); ball(p, 2, 0.5, -33, 0.6, 0.3, 9);
  }
  void max;
};
