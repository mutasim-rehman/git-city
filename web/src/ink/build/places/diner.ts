import { C, CLOTH, M, PI, abs, around, board, cafeTable, cedarPost, chimney, circle, cut, dormer, doors, festoon, framed, lantern, longTable, parasol, person, pitched, poster, rail, ropeBed, round, sheet, sin, stall, steps, woodpile, type Draw, type Pt } from "./kit";

/**
 * Big Cedar: a timber lodge in the manner of Swat, with carved posts, a tin roof the
 * colour of brick and a chimney built from the mountain. The road runs behind the
 * middle of the plot, so the house is turned round to look at it.
 */
const RED = "#b8472f", STONE = C.rock, LOG = C.wood;
export const diner: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, F = 1.1;
  p.at(10, 0, 18.5, PI, () => {
    base(); hall(); porch(); gable(); deck(); kitchen();
  });
  roadside();

  function base() {
    p.ink(STONE, M.block).box(-15, 15, -1.4, F, -7.4, 8, "d");
    p.ink(C.stone, M.block).box(-15.2, 15.2, F - 0.28, F, -7.6, 8.2, "d");
    p.ink(LOG, M.plank).slab(-15, 15, 3.2, 8, F + 0.02);
    if (near) steps(p, -3.2, 3.2, 8.2, 0, F, C.stone);
  }
  /** Walls of stone laced with cedar beams, the way they stand up to earthquakes. */
  function hall() {
    const w = 12.4, z0 = -7, z1 = 3.2, hd = (z1 - z0) / 2, mid = (z0 + z1) / 2, h = 5.6;
    p.at(0, F, mid, 0, () => {
      around(p, w, hd, (W, D, i) => {
        p.ink(STONE, M.block).face(-W, W, 0, h, D);
        if (!near) return void p.ink(C.wood, M.glass, { phase: 66 }).quad(-W + 1.5, 1.4, D + 0.04, W - 1.5, 1.4, D + 0.04, W - 1.5, 3.6, D + 0.04, -W + 1.5, 3.6, D + 0.04, [0, 0, round(W * 1.4), 0, round(W * 1.4), 2, 0, 2]);
        p.ink(C.bark, M.plank);
        for (const y of [0.1, 1.15, 3.95, 4.9]) for (const [a, b] of i || y > 4.5 ? [[-W - 0.12, W + 0.12]] : [[-W - 0.12, -1.7], [1.7, W + 0.12]]) p.box(a!, b!, y, y + 0.3, D, D + 0.16, "b");
        for (const x of [-W, W]) p.box(x - 0.24, x + 0.24, 0, h, D, D + 0.2, "bud");
        const xs = i === 0 ? [-9.6, -5.6, 5.6, 9.6] : i === 2 ? [-8, 0, 8] : [-1.8, 1.8];
        for (const x of xs) framed(p, x, 1.55, 2.3, 2.25, D + 0.02, { wood: C.red, trim: C.cream, cols: 3, rows: 2, phase: [31, 66, 101, 136][(round(abs(x)) + i) % 4]!, shut: fine && i ? C.teal : undefined });
        if (i === 0) { doors(p, 0, 0.05, 3, 4.1, D + 0.02, C.teal, C.mustard, d); if (fine) { poster(p, out, 66, -2.9, 2.6, D + 0.02, 1.7, 1.25); board(p, out, "menu", 2.9, 2.6, D + 0.02, 1.4); } }
      });
    });
    const y = F + h;
    p.at(0, 0, mid, 0, () => {
      pitched(p, w + 0.2, hd, y, 6.6, 1.3, RED, d, { trim: C.cream, gable: [C.wood, M.plank], lace: true });
      if (near) for (const x of [-8.2, 8.2]) dormer(p, x, y + 1.7, 3.5, 2.5, 1.7, 3.4, RED, C.wood, C.cream, d, x < 0 ? 101 : 171);
      if (near) for (const e of [-1, 1]) p.at(0, 0, 0, (e * PI) / 2, () => framed(p, 0, y + 1.5, 1.5, 1.7, w + 0.24, { wood: C.teal, cols: 2, rows: 2, phase: 136 }));
    });
    chimney(p, -13.7, -1.6, 2.4, 0, 16.4, STONE, M.block, d, 0.5);
  }
  /** The verandah: carved posts, a rail and tables that are taken by noon. */
  function porch() {
    const y = F + 4.35, z = 7.5, xs = [-14.4, -10.8, -7.2, -3.6, 3.6, 7.2, 10.8, 14.4];
    for (const x of xs) cedarPost(p, x, z, F, 4.35, C.wood, d, 0, 1.35);
    p.ink(C.bark, M.plank).box(-15, 15, y, y + 0.42, z - 0.2, z + 0.2, "");
    p.ink(RED, M.tin); for (const e of [-1, 1]) sheet(p, e > 0 ? [2.6, y + 0.14, z + 1.1] : [-15.6, y + 0.14, z + 1.1], e > 0 ? [15.6, y + 0.14, z + 1.1] : [-2.6, y + 0.14, z + 1.1], e > 0 ? [15.6, F + 5.95, 2.6] : [-2.6, F + 5.95, 2.6], e > 0 ? [2.6, F + 5.95, 2.6] : [-15.6, F + 5.95, 2.6]);
    if (!near) return;
    p.ink(C.bark, M.paint, { hollow: 0.5 }); sheet(p, [15.6, y, z + 1.1], [-15.6, y, z + 1.1], [-15.6, F + 5.8, 2.6], [15.6, F + 5.8, 2.6]);
    p.ink(C.cream).box(-15.7, -2.6, y - 0.06, y + 0.2, z + 1.02, z + 1.16, "b").box(2.6, 15.7, y - 0.06, y + 0.2, z + 1.02, z + 1.16, "b");
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) rail(p, e > 0 ? 3.6 + i * 3.6 : -14.4 + i * 3.6, z, e > 0 ? 7.2 + i * 3.6 : -10.8 + i * 3.6, z, F, 1.25, C.wood, d, "cross");
    rail(p, -14.6, 3.6, -14.6, z, F, 1.25, C.wood, d, "cross");
    for (const x of [-12.6, -5.4, 5.4, 12.6]) { p.shine(x, F, z - 1, 7.5, 0.95, 0); if (fine) lantern(p, x, y - 0.95, z - 0.5, 1.35, C.glow, 0.3); }
    for (const [x, k] of [[-11.8, 3], [-6.6, 8], [7.4, 5], [11.9, 11]] as const) cafeTable(p, out, x, 5.6, F, d, k, C.pale, 3, 0.8);
    if (!fine) return;
    // Flower boxes on the rail and strings of dried corn and chillies under the beam.
    for (const x of [-12.6, -9, 9, 12.6]) { p.ink(C.bark, M.plank).box(x - 1.1, x + 1.1, F + 1.28, F + 1.62, z + 0.1, z + 0.52, ""); p.ink(C.leaf, M.leaf).box(x - 1.05, x + 1.05, F + 1.6, F + 1.98, z + 0.06, z + 0.56, "d"); for (let i = 0; i < 6; i++) p.ink(CLOTH[(i * 3 + round(abs(x))) % 8]!, M.paint, { line: 1 }).lathe([[0.02, -0.1], [0.15, 0.05], [0.02, 0.12]], x - 0.9 + i * 0.36, F + 2.02 + 0.1 * sin(i * 3), z + 0.3 + 0.12 * sin(i * 5), 5, false); }
    for (let i = 0; i < 9; i++) { const x = -13.4 + i * 1.05; if (i === 4) continue; p.ink(i % 2 ? C.crimson : C.hay, M.goods, { phase: i * 11, line: 1 }).lathe([[0.02, -0.9], [0.13, -0.7], [0.17, -0.2], [0.05, 0]], x, y - 0.05, z - 0.02, 6, true); }
    person(p, out, -1.7, F, 6.4, 0.3, 17, 4, "sadri"); person(p, out, 1.9, F, 5, 2.6, 23, 6, "kameez");
  }
  /** A gable stands forward over the steps and carries the name. */
  function gable() {
    p.at(0, 0, 4.6, PI / 2, () => { pitched(p, 4.6, 3.9, F + 4.9, 4.7, 0.8, RED, d, { trim: C.cream, gable: [C.wood, M.plank], lace: true }); });
    if (!near) return void board(p, out, "cedar", 0, F + 5.36, 9.3, 5.5, C.bark, 0.1);
    for (const e of [-1, 1]) cedarPost(p, e * 3.6, 8.7, 0, F + 4.9, C.wood, d, 0, 1.2);
    p.ink(C.bark, M.plank).box(-4.2, 4.2, F + 4.75, F + 5.05, 8.5, 8.9, "");
    // A carved sun fills the gable above the board.
    p.at(0, F + 6.75, 9.24, 0, () => { p.ink(C.mustard, M.plank).plate(circle(0, 0, 0.62, 12), 0, 0.12); p.ink(C.mustard, M.paint, { line: 1 }); for (let i = 0; i < 9; i++) { const a = (i / 8) * PI, q = (r: number, o: number): Pt => [Math.cos(a) * r - Math.sin(a) * o, Math.sin(a) * r + Math.cos(a) * o]; p.flat([q(0.75, -0.1), q(1.25, 0), q(0.75, 0.1)], 0.05); } });
    board(p, out, "cedar", 0, F + 5.36, 9.24, 5.5, C.bark, 0.14);
    if (fine) for (const x of [-2.6, 2.6]) lantern(p, x, F + 3.6, 8.7, 1.3, C.glow, 0.5);
    p.shine(0, 0, 9.6, 9, 1.05, 1);
  }
  /** Out here the ground falls away and the tables stand among the tree tops. */
  function deck() {
    const x0 = 15, x1 = 27.5, z0 = -7, z1 = 7, y = F;
    p.ink(LOG, M.plank).box(x0, x1, y - 0.3, y, z0, z1, "");
    if (!near) return;
    p.ink(C.bark, M.plank);
    for (const x of [16, 21, 26.8]) for (const z of [-6.4, 0, 6.4]) { p.rod(x, -4.6, z, x, y - 0.3, z, 0.24); if (x < 26) p.rod(x, -2.2, z, x + 4.6, y - 0.4, z, 0.12); }
    rail(p, x0 + 0.2, z1 - 0.1, x1 - 0.1, z1 - 0.1, y, 1.3, C.wood, d, "cross"); rail(p, x1 - 0.1, z1 - 0.1, x1 - 0.1, z0 + 0.1, y, 1.3, C.wood, d, "cross"); rail(p, x1 - 0.1, z0 + 0.1, x0, z0 + 0.1, y, 1.3, C.wood, d, "cross");
    for (const [x, z, a, k] of [[18.4, 3.6, C.teal, 2], [23.8, 3.4, C.crimson, 6], [18.8, -3.2, C.mustard, 9], [24, -3.4, C.teal, 13]] as const) { parasol(p, x, z, y, 2.3, 3, a, C.cream, d); cafeTable(p, out, x, z, y, d, k * 5, C.pale, 3, 0.75); }
    p.ink(C.bark); for (const [x, z] of [[x1 - 0.1, z1 - 0.1], [x1 - 0.1, z0 + 0.1], [21.4, 0]] as const) p.rod(x, y, z, x, y + 4.8, z, 0.09);
    festoon(p, [15, F + 5, 5.6], [x1 - 0.1, y + 4.7, z1 - 0.1], 0.8, 15, d); festoon(p, [x1 - 0.1, y + 4.7, z1 - 0.1], [x1 - 0.1, y + 4.7, z0 + 0.1], 0.8, 15, d); festoon(p, [12.6, F + 5.4, -6.8], [x1 - 0.1, y + 4.7, z0 + 0.1], 0.8, 15, d);
    for (const [x, z] of [[18.4, 3.2], [24, -3]] as const) p.shine(x, y, z, 8, 0.8, 0);
    if (fine) { person(p, out, 26.6, y, 0.4, PI / 2, 71, 5, "elder"); person(p, out, 26.5, y, -1, PI / 2, 72, 0, "child"); }
  }
  /** The kitchen: a low stone shed with a clay oven at its door. */
  function kitchen() {
    p.at(-20.4, 0, -3.4, 0, () => {
      around(p, 5, 3.6, (W, D, i) => { p.ink(STONE, M.block).face(-W, W, -0.6, 3.9, D); if (near && i === 0) { p.ink(C.amber, M.room, { phase: 12, hollow: 0.3 }).face(-3.6, 1.6, 1.1, 3.1, D + 0.03); p.ink(C.wood, M.plank).box(-3.9, 1.9, 0.9, 1.1, D, D + 0.7, "b").box(-3.9, 1.9, 3.1, 3.3, D, D + 0.24, "b"); doors(p, 3.4, 0, 1.6, 3, D, C.teal, C.bark, d, false); } });
      p.ink(RED, M.tin); sheet(p, [-5.8, 3.5, 5.6], [5.8, 3.5, 5.6], [5.8, 5.6, -4.2], [-5.8, 5.6, -4.2]);
      if (!near) return;
      p.ink(C.bark, M.paint, { hollow: 0.5 }); sheet(p, [5.8, 3.35, 5.6], [-5.8, 3.35, 5.6], [-5.8, 5.45, -4.2], [5.8, 5.45, -4.2]);
      for (const x of [-5.4, 5.4]) p.ink(C.wood, M.plank).rod(x, 0, 5.2, x, 3.5, 5.2, 0.14);
      p.ink(C.ink, M.iron).lathe([[0.32, 0], [0.32, 3.6], [0.6, 3.8], [0.1, 4.4]], -2.6, 5, -2, 8, false);
      woodpile(p, -5, -1.4, 0, 5.2, 1.5, d, 4);
      p.shine(0, 0, 5, 7, 0.9, 2);
    });
    if (!near) return;
    stall(p, out, -20.6, 6.6, 0.1, "tandoor", "tandoor", 13, d);
  }
  /** What a driver sees first: the sign on its two trunks, and a lorry pulled in for tea. */
  function roadside() {
    p.at(-9.4, 0, 4.6, PI / 2 + 0.12, () => {
      p.ink(C.bark, M.plank); for (const e of [-1, 1]) p.lathe([[0.42, -0.4], [0.32, 1], [0.27, 10.6], [0.05, 11.2]], e * 4.2, 0, 0, near ? 8 : 4, true);
      p.box(-5.4, 5.4, 9.3, 9.62, -0.16, 0.16, "").box(-5, 5, 6.1, 6.36, -0.14, 0.14, "");
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { board(p, out, "cedar", 0, 7.85, 0.06, 8.6, C.bark, 0.1); if (near) { board(p, out, "tyres", 0, 5.15, 0.02, 4.2, C.bark, 0.08); for (const e of [-1, 1]) p.ink(C.ink, M.iron, { line: 1 }).rod(e * 1.9, 5.5, 0.05, e * 1.9, 6.1, 0.05, 0.03); } });
      // The big cedar itself, cut from sheet metal and edged with light.
      const tiers: Pt[] = [[0, 15.4], [0.7, 13.9], [0.3, 13.9], [1.5, 12.4], [0.6, 12.4], [2.4, 10.8], [0.4, 10.8], [0.4, 9.6]];
      p.ink(C.green, M.iron); cut(p, [...tiers, ...tiers.slice(1).map(([a, b]): Pt => [-a, b]).reverse()], -0.12, 0.12);
      if (fine) { p.ink("#ffd98a", M.lamp, { phase: 8, line: 1 }); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const [a, b] = tiers[i]!, [u, v] = tiers[i + 1]!; for (const z of [-0.16, 0.16]) p.rod(e * a, b, z, e * u, v, z, 0.045); } }
      if (near) for (const e of [-1, 1]) lantern(p, e * 5, 7.9, 0, 1.4, C.glow, 0.9);
      p.shine(0, 0, 2, 9, 0.9, 1); p.shine(0, 0, -2, 9, 0.9, 1);
    });
    if (!near) return;
    for (const [x, z, yaw, k] of [[30.4, 12.6, -0.3, 3], [33.6, 15.6, 1.2, 7]] as const) ropeBed(p, out, x, z, yaw, d, k, k === 3 ? 2 : 1);
    longTable(p, out, 31, 19.4, 4.2, d, 31, C.wood, 0.6);
    woodpile(p, 13.6, 21, 0, 11.2, 1.7, d, 9);
    p.ink(C.bark); for (const x of [13.5, 21.1]) p.rod(x, 0, 10.7, x, 2.2, 10.7, 0.1);
    if (fine) { person(p, out, 26.4, 0, 9.6, 2.6, 91, 2, "kameez"); person(p, out, 27.2, 0, 8.7, -0.7, 93, 2, "sadri"); person(p, out, 1.4, 0, 6.4, 2.9, 95, 8, "child"); }
  }
};
