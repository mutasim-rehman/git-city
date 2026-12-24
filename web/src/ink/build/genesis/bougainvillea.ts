import { C, M, PI, abs, bed, box, circle, cos, festoon, hole, hood, parasol, person, postLamp, reveal, rnd, round, seen, sin, wall, type Draw, type Pt } from "../places/kit";
import { barrelRoof, climber, cutWall, dining, flowerPot, fountain, garage, gateway, hatChimney, hedge, ironBalcony, lounger, pergola, pool, pottedPlant, tilework, tuft, wallLamp, wallPot, TERRACOTTA } from "./kit";

const LIME = seen("#f5e9d0"), SHADE = seen("#ecdcbc"), BLUE = seen("#2c5a9e"), SHUT = seen("#2f6c80"), WOOD = seen("#7a4527"), FLOOR = seen("#cf8d66"), DRIVE = seen("#d9b48c"), RED = seen("#c8323a"), GRASS = seen("#7f8c3a"), LAVENDER = seen("#7d6bb0");

/**
 * A house from the hills of Andalusia. A long arcade carries a terrace under a flood of bougainvillea, a stair of
 * painted tiles climbs to it, and a look-out tower stands over the garage. The pool lies in front, over the road.
 */
export const bougainvillea: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d === 2, UP = 5.2, r = rnd(77);
  ground();
  house();
  arcade();
  salon();
  tower();
  stair();
  garageWing();
  garden();
  gateway(p, out, d, { x: 14, z: 19.1, name: "home_bougainvillea", style: "bars", wall: LIME, stuff: M.paint, trim: C.stone, cap: "tiles", roof: TERRACOTTA[1]!, h: 4.6, left: -24, right: 24, low: 1.3, hedge: C.dark, side: -1, hue: 0 });

  function ground() {
    p.ink(GRASS, M.lawn).box(-24, 24, -3, 0, -20, 20, "d");
    p.ink(DRIVE, M.paving).slab(9.9, 23.4, -3, 9, 0.03).slab(9.9, 18.2, 9, 20, 0.03);
    p.ink(FLOOR, M.paving).slab(-14, 6, -6, 9.4, 0.04).slab(-23.4, -2.6, 9.4, 17.4, 0.03);
    if (!near) return;
    // A star of blue and cream stone round the fountain.
    const star = (R: number, q: number, turn: number): Pt[] => Array.from({ length: 16 }, (_, i) => { const a = turn + (i / 16) * 2 * PI, k = i % 2 ? R * q : R; return [cos(a) * k, sin(a) * k]; });
    const lay = (o: Pt[], y: number, paint: string) => { p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < o.length; i += 2) { const a = o[(i + 15) % 16]!, b = o[i]!, c = o[i + 1]!; p.quad(-4, y, 4.2, -4 + a[0], y, 4.2 - a[1], -4 + b[0], y, 4.2 - b[1], -4 + c[0], y, 4.2 - c[1]); } };
    lay(star(4.3, 0.74, 0), 0.06, BLUE); lay(star(3.9, 0.74, 0), 0.08, C.cream);
    // The hill is held back by a wall, and low walls run down both sides.
    p.ink(LIME, M.plaster, { phase: 122 }).box(-24, 24, 0, 3.4, -20.4, -19.6, "db"); p.ink(TERRACOTTA[1]!).box(-24, 24, 3.4, 3.62, -20.6, -19.4, "db");
    for (const e of [-1, 1]) { p.ink(LIME, M.plaster, { phase: 122 }).box(e * 24 - 0.25, e * 24 + 0.25, 0, 1.7, -19.6, 18.8, "d"); p.ink(TERRACOTTA[1]!).box(e * 24 - 0.42, e * 24 + 0.42, 1.7, 1.9, -19.6, 18.8, ""); }
  }

  /** The main house: two floors under a hipped roof. */
  function house() {
    const x0 = -14, x1 = 6, zf = -6, zb = -17, top = 9.9;
    // Behind the arcade.
    cutWall(p, x0, x1, 0, UP, zf, d, [
      { x: -4, w: 2.8, foot: 0.04, h: 3, rise: 1.2, fill: "door", wood: WOOD }, { x: -8, w: 1.7, foot: 0.8, h: 2.2, rise: 0.8, phase: 31, wood: SHUT, bars: true }, { x: 0, w: 1.7, foot: 0.8, h: 2.2, rise: 0.8, phase: 66, wood: SHUT, bars: true },
      { x: -12, w: 2.4, foot: 0.04, h: 2.8, rise: 1.1, phase: 101, wood: SHUT }, { x: 4, w: 2.4, foot: 0.04, h: 2.8, rise: 1.1, phase: 136, wood: SHUT },
    ], { paint: LIME, trim: C.stone, inner: SHADE });
    // The upper floor opens on the terrace.
    cutWall(p, x0, x1, UP, top, zf, d, [
      { x: -11.4, w: 1.9, foot: UP + 0.04, h: 2.7, rise: 0.9, phase: 171, wood: SHUT, shut: SHUT }, { x: -6.4, w: 1.9, foot: UP + 0.04, h: 2.7, rise: 0.9, phase: 206, wood: SHUT, shut: SHUT }, { x: -1.4, w: 1.9, foot: UP + 0.04, h: 2.7, rise: 0.9, phase: 31, wood: SHUT, shut: SHUT }, { x: 3.4, w: 1.5, foot: UP + 1.1, h: 1.6, rise: 0.7, phase: 12, wood: SHUT, bars: true },
    ], { paint: LIME, trim: C.stone, inner: SHADE });
    p.at(0, 0, zb, PI, () => cutWall(p, -x1, -x0, 0, top, 0, d, near ? [-2, 4, 10].flatMap((x, i) => [{ x, w: 1.3, foot: 1.6, h: 1.6, phase: 20 + i * 9, wood: SHUT, flat: true }, { x, w: 1.3, foot: UP + 1.4, h: 1.8, phase: i === 1 ? 66 : 40 + i, wood: SHUT, flat: true }]) : [], { paint: LIME, trim: C.stone, inner: SHADE }));
    for (const e of [-1, 1]) p.at(e < 0 ? x0 : x1, 0, (zf + zb) / 2, (e * PI) / 2, () => cutWall(p, -5.5, 5.5, e < 0 ? 4 : UP, top, 0, d, e < 0 && near ? [{ x: 0, w: 1.4, foot: 7.2, h: 1.3, rise: 0.6, phase: 101, wood: SHUT }] : [], { paint: LIME, trim: C.stone, inner: SHADE }));
    p.at((x0 + x1) / 2, 0, (zf + zb) / 2, 0, () => barrelRoof(p, 10, 5.5, top, 3.4, 0.95, d, { hip: 5.6, trim: LIME, seed: 3 }));
    hatChimney(p, -10.4, -13.4, 1.3, 10.6, 14.6, d, LIME); hatChimney(p, 1.6, -9.2, 1.1, 11, 14, d, LIME);
    if (!near) return;
    // Blue pots with geraniums hang on the wall between the windows, and lamps light the terrace.
    for (const x of [-9, -3.9]) { p.shine(x, UP, zf + 1.4, 6, 0.9, 0); wallLamp(p, x, UP + 3, zf, d); }
    if (fine) for (const [x, y] of [[-13.4, 7.4], [-13.4, 8.6], [0.9, 8.4], [0.9, 7.2], [5.2, 7.3], [5.2, 8.5]] as const) pot(x, y, zf);
  }

  /** Five arches on stone columns. Their roof is the terrace of the upper floor. */
  function arcade() {
    const x0 = -14, x1 = 6, z = -2, spring = 2.75, n = 5, w = 3.44, top = UP + 1.05;
    const arches = Array.from({ length: n }, (_, i) => hole("round", x0 + (i + 0.5) * 4, w, spring, spring, 1.66, fine ? 8 : near ? 4 : 2));
    p.ink(LIME, M.plaster, { phase: 122 }); wall(p, x0, x1, spring, top, arches, z);
    p.at(0, 0, z - 0.7, PI, () => { p.ink(LIME, M.plaster, { phase: 122 }).face(-x1, -x0, UP, top, 0); });
    if (near) for (const h of arches) { reveal(p.ink(SHADE, M.paint, { hollow: 0.05 }), h, z - 0.7, z, false); hood(p.ink(C.stone, M.block), h, 0.3, z, z + 0.1, 0, false); }
    p.ink(FLOOR, M.paving).slab(x0, x1, -6, z - 0.7, UP); p.ink(TERRACOTTA[2]!).box(x0, x1, top, top + 0.14, z - 0.84, z + 0.14, "d");
    p.ink(C.stone, M.block).box(x0, x1, UP - 0.16, UP + 0.1, z, z + 0.16, "b");
    p.ink(C.pale, M.paint, { hollow: 0.05 }).slab(x0, x1, -6, z - 0.7, UP - 0.12, true);
    if (fine) { p.ink(WOOD); for (let i = 0; i < 13; i++) p.box(x0 + 0.7 + i * 1.55 - 0.11, x0 + 0.7 + i * 1.55 + 0.11, UP - 0.42, UP - 0.12, -6, z - 0.7, "ufb"); }
    // Columns with a cushion under the arches.
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * 4, zc = z - 0.35;
      if (i === 0 || i === n) { p.ink(LIME, M.plaster, { phase: 122 }).box(x - (i ? 0.28 : 0.1), x + (i ? 0.1 : 0.28), 0, spring, z - 0.7, z, "udb"); continue; }
      p.ink(C.stone, M.block); if (!near) { box(p, x, 0, zc, 0.5, spring, 0.5, "ud"); continue; }
      box(p, x, 0, zc, 0.86, 0.3, 0.86); box(p, x, spring - 0.24, zc, 0.92, 0.24, 0.8, "");
      p.ink(C.cream).lathe(fine ? [[0.38, 0.3], [0.28, 0.52], [0.23, spring - 0.74], [0.31, spring - 0.64], [0.26, spring - 0.54], [0.42, spring - 0.24]] : [[0.3, 0.3], [0.22, spring - 0.6], [0.42, spring - 0.24]], x, 0, zc, fine ? 8 : 5, true);
    }
    for (const i of [0, 2, 4]) { p.shine(x0 + 2 + i * 4, 0, -3.4, 7, 0.95, 0); if (near) hanging(x0 + 2 + i * 4, 3.4, -3.6, UP - 0.12); }
    // The flood of flowers. The middle bay stays open over the front door.
    climber(p, x0 - 0.2, -5.6, 3.3, top + 0.15, z + 0.02, d, { hue: ["crimson", "magenta", "crimson"], seed: 3, over: 1.1, deep: 0.8, stems: near ? [-13.9, -9.9] : [], hang: 0.8, rich: 1.45 });
    climber(p, -5.6, -2.2, 4.9, top + 0.1, z + 0.02, d, { hue: "magenta", seed: 6, over: 0.8, deep: 0.5, hang: 0.7, rich: 1.3 });
    climber(p, -2.2, x1 + 0.3, 3.2, top + 0.2, z + 0.02, d, { hue: ["magenta", "crimson", "magenta"], seed: 11, over: 1.1, deep: 0.8, stems: near ? [2.1, 5.8] : [], hang: 0.85, rich: 1.45 });
    if (!fine) return;
    for (const x of [-6.05, -1.95]) pottedPlant(p, x, 0.04, -1, 2.3, d, BLUE, C.dark, round(x * 3)); for (const x of [-10.8, -9.4, 2.4]) flowerPot(p, x, 0.04, -1.1, x < -10 ? 1.5 : 1.1, d, x < -10 ? TERRACOTTA[0] : BLUE, x === -9.4 ? "rose" : "crimson", round(x * 5));
    person(p, out, -0.4, UP, -3.2, 0.2, 412, 3, "dupatta"); person(p, out, -6.9, 0.04, -4.4, 0.5, 77, 6, "kameez");
  }

  /** The room for guests on the left, with its gable to the road. */
  function salon() {
    const cx = -18.7, hw = 4.7, zf = 5.6, zb = -13, eave = 6.3;
    cutWall(p, cx - hw, cx + hw, 0, eave, zf, d, [{ x: cx, w: 3.7, foot: 0.7, h: 2.6, rise: 1.85, phase: 206, wood: WOOD, cols: 4, rows: 5 }], { paint: LIME, trim: BLUE, trimStuff: M.paint, band: 0.42, deep: 0.8, inner: SHADE });
    p.at(cx + hw, 0, 0, PI / 2, () => cutWall(p, -zf, 2, 0, eave, 0, d, [{ x: -3.4, w: 2, foot: 0.8, h: 2.3, rise: 1, phase: 241, wood: SHUT, shut: SHUT }], { paint: LIME, trim: C.stone, inner: SHADE }));
    p.at(cx - hw, 0, 0, -PI / 2, () => cutWall(p, zb, zf, 0, eave, 0, d, near ? [-9, -4, 1].map((x, i) => ({ x, w: 1.6, foot: 1.2, h: 2.4, phase: [31, 12, 171][i]!, wood: SHUT, flat: true })) : [], { paint: LIME, trim: C.stone, inner: SHADE }));
    p.at(cx, 0, zb, PI, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-hw, hw, 0, eave, 0));
    p.at(cx, 0, (zf + zb) / 2, PI / 2, () => barrelRoof(p, (zf - zb) / 2, hw, eave, 3.1, 0.75, d, { gable: [LIME, M.plaster], trim: LIME, seed: 8 }));
    hatChimney(p, cx - 2.4, -7, 1.2, 7, 10.8, d, LIME);
    p.shine(cx, 0, zf + 2, 8, 1, 0);
    if (!near) return;
    // Painted tiles under the window, a round light in the gable and pots on either side.
    tilework(p, cx - 2.6, cx + 2.6, 0.1, 0.62, zf + 0.03, d, { base: BLUE, size: 0.52 });
    p.ink(C.stone, M.block).plate(circle(cx, 7.5, 0.78, fine ? 14 : 8), zf, zf + 0.12); p.ink(SHUT, M.glass, { phase: 66 }).flat(circle(cx, 7.5, 0.54, fine ? 14 : 8), zf + 0.15);
    if (fine) { p.ink(WOOD, M.paint, { line: 1 }).box(cx - 0.04, cx + 0.04, 6.98, 8.02, zf + 0.14, zf + 0.2, "bud").box(cx - 0.52, cx + 0.52, 7.46, 7.54, zf + 0.14, zf + 0.2, "blr"); for (const e of [-1, 1]) for (const y of [2.5, 3.9, 5.3]) pot(cx + e * 3.4, y, zf); }
    climber(p, cx - hw - 0.1, cx - hw + 2.1, 1.7, 6.9, zf, d, { hue: "orange", seed: 21, deep: 0.6, over: 0.3, stems: [cx - hw + 0.7], hang: 0.8 });
  }

  /** The look-out: a square tower that opens to all sides under a pointed roof. */
  function tower() {
    const cx = 9, cz = -11.5, w = 3.2, base = 13.4, open = 3.5;
    p.at(cx, 0, cz, 0, () => {
      for (const [i, yaw] of [0, PI / 2, PI, -PI / 2].entries()) p.at(0, 0, 0, yaw, () => {
        if (!i) cutWall(p, -w, w, UP, 9.3, w, d, [{ x: 0, w: 1.6, foot: UP + 0.04, h: 2.5, rise: 0.8, fill: "door", wood: SHUT }], { paint: LIME, trim: C.stone, inner: SHADE });
        cutWall(p, -w, w, i ? (i === 2 ? UP : 4) : 9.3, base, w, d, i === 0 ? [{ x: 0, w: 1.6, foot: 9.5, h: 1.9, rise: 0.8, phase: 101, wood: SHUT }] : near ? [{ x: 0, w: 0.9, foot: 7.4, h: 1.7, phase: 31 + i * 35, wood: SHUT, flat: true }, { x: 0, w: 0.9, foot: 10.3, h: 1.7, phase: 9 + i, wood: SHUT, flat: true }] : [], { paint: LIME, trim: C.stone, inner: SHADE });
        // Two open arches to each side, with a rail of stone between them.
        const a = [-1.42, 1.42].map((x) => hole("round", x, 1.96, base + 1, base + 1.95, 0.98, fine ? 4 : near ? 2 : 1));
        p.ink(LIME, M.plaster, { phase: 122 }); wall(p, -w, w, base, base + open, a, w);
        if (!near) return;
        for (const h of a) { reveal(p.ink(SHADE, M.paint), h, w - 0.5, w, true); hood(p.ink(C.stone, M.block), h, 0.2, w, w + 0.08, 0.9, false); }
        p.at(0, 0, w - 0.5, PI, () => { p.ink(SHADE, M.paint, { hollow: 0.1 }); wall(p, -w + 0.5, w - 0.5, base, base + open, [...a].map((h) => ({ ...h })), 0); });
        p.ink(C.stone, M.block).box(-w - 0.18, w + 0.18, base - 0.2, base + 0.12, w - 0.1, w + 0.18, "b");
        tilework(p, -w, w, base - 1.1, base - 0.2, w + 0.02, d, { base: BLUE, size: 0.9 });
      });
      p.ink(C.stone, M.paving).slab(-w, w, -w, w, base + 0.02); p.ink(C.pale).slab(-w, w, -w, w, base + open - 0.02, true);
      barrelRoof(p, w, w, base + open, 2.5, 0.85, d, { hip: w + 0.85, trim: LIME, seed: 5, pitch: 0.68 });
      p.shine(0, base, 0, 7, 1.1, 0); p.shine(0, UP, w + 1.4, 6, 0.9, 0);
      if (!near) return;
      const y = base + open + 2.5;
      p.ink(C.ink, M.iron).rod(0, y, 0, 0, y + 1.9, 0, 0.05); for (const e of [0, PI]) p.at(0, y + 1.7, 0, e, () => { const o: Pt[] = [[-0.9, -0.16], [0.2, -0.2], [0.2, -0.36], [0.74, 0], [0.2, 0.36], [0.2, 0.2], [-0.9, 0.16], [-0.66, 0]]; p.ink(C.ink, M.iron).flat(e ? o.map(([a, b]): Pt => [-a, b]).reverse() : o, 0.03); }); p.ink(C.brass).lathe([[0.02, 0], [0.19, 0.16], [0.02, 0.36]], 0, y + 0.2, 0, 7, true);
      if (fine) { hanging(0, base + 2, 0, base + open); person(p, out, 1.2, base + 0.04, 1.6, 0.2, 31, 5, "sadri"); }
      p.at(0, 0, w, 0, () => { ironBalcony(p, 0, 9.46, 0, 3, 1.1, d, C.stone); if (fine) for (const x of [-1.2, 1.2]) { p.ink(TERRACOTTA[0]!).box(x - 0.42, x + 0.42, 9.46, 9.8, 0.72, 1.02, "d"); p.ink(RED, M.bloom, { line: 1 }); tuft(p, x, 9.95, 0.9, [0, 0.8, 1], 0.5, round(x * 9) + 40, 10); } });
    });
  }

  /** The stair that everybody photographs: each riser has its own row of painted tiles. */
  function stair() {
    const x0 = 6.7, x1 = 9.7, zt = -2, n = 16, tread = 0.57, zs = zt + n * tread, rise = UP / n;
    // The landing that joins both terraces, with a cellar door below.
    cutWall(p, 6, 12, 0, UP, zt, d, near ? [{ x: 10.9, w: 1.4, foot: 0.04, h: 2.4, rise: 0.7, fill: "door", wood: SHUT }] : [], { paint: LIME, trim: C.stone, inner: SHADE });
    p.ink(FLOOR, M.paving).slab(6, 12, -8.3, zt, UP);
    p.ink(LIME, M.plaster, { phase: 122 });
    if (!near) { p.quad(x0, 0, zs, x1, 0, zs, x1, UP, zt, x0, UP, zt); for (const e of [-1, 1]) p.at(e < 0 ? x0 : x1, 0, 0, (e * PI) / 2, () => p.flat(e < 0 ? [[zt, 0], [zs, 0], [zs, 0.9], [zt, UP + 0.9]] : [[-zs, 0], [-zt, 0], [-zt, UP + 0.9], [-zs, 0.9]], 0)); return; }
    for (let i = 0; i < n; i++) {
      const y = i * rise, z = zs - i * tread;
      if (fine) tilework(p, x0 + 0.34, x1 - 0.34, y, y + rise, z, d, { base: [BLUE, SHUT, BLUE, TERRACOTTA[1]!][i % 4]!, star: i % 2 ? C.cream : C.mustard, heart: i % 2 ? C.mustard : C.cream, size: 0.46 }); else p.ink(i % 2 ? BLUE : SHUT).face(x0, x1, y, y + rise, z);
      p.ink(C.stone, M.block).box(x0 + 0.3, x1 - 0.3, y + rise - 0.05, y + rise, z - tread, z + 0.05, "db");
    }
    // Thick walls that step up with the stair, four steps at a time, and a pot on every step.
    for (const e of [-1, 1]) {
      const x = e < 0 ? x0 : x1, a = x - 0.3, b = x + 0.3;
      for (let k = 0; k < 4; k++) {
        const z1 = zs + 0.2 - k * 4 * tread, z0 = z1 - 4 * tread, y = (k * 4 + 3) * rise + 0.95;
        p.ink(LIME, M.plaster, { phase: 122 }).box(a, b, 0, y, z0, z1, k ? "db" : "db"); p.ink(C.stone, M.block).box(a - 0.09, b + 0.09, y, y + 0.16, z0, z1 + 0.09, "b");
        if (fine && (k < 3 || e < 0)) flowerPot(p, x, y + 0.16, z1 - 0.7, k ? 0.86 : 1.15, d, k % 2 ? TERRACOTTA[0] : BLUE, k % 2 ? "magenta" : "crimson", k * 7 + (e > 0 ? 3 : 0));
      }
    }
    // On the patio side a tiled bench fills the space below.
    p.at(x0 - 0.3, 0, 0, -PI / 2, () => { tilework(p, -1.6, 6, 0.05, 1.25, 0.03, d, { base: BLUE, size: 0.6, edge: C.stone }); p.ink(C.stone, M.block).box(-1.4, 5.8, 0, 0.62, 0.05, 0.75, "db"); if (fine) for (const [x, y] of [[-0.4, 3.4], [1.2, 2.9], [2.6, 2.4], [-0.6, 2.2]] as const) pot(x, y, 0); });
    p.at(x1 + 0.3, 0, 0, PI / 2, () => climber(p, -2.6, 1.9, 1.2, 4.6, 0, d, { hue: "rose", seed: 27, deep: 0.5, stems: [-0.4], hang: 0.8 }));
    p.shine(8.2, 0, zs + 1.4, 7, 0.9, 0); p.shine(8.2, 2.6, 2.4, 5, 0.7, 0);
    if (fine) { person(p, out, 8.1, 7 * rise, zs - 6.6 * tread, 0.1, 205, 6, "dupatta"); wallLamp(p, 10.9, 3.9, zt, d); }
  }

  /** Two carriage doors under a terrace where the family eats. */
  function garageWing() {
    const x0 = 12, x1 = 23.4, zf = -3, zb = -15.4, top = UP + 1.05;
    garage(p, d, 17.7, 0, zf, [{ w: 4.8, open: true, style: "carriage" }, { w: 4.8, style: "carriage" }], { h: 4.3, arch: "segment", rise: 0.7, gap: 0.9, paint: SHUT, trim: C.stone, inside: SHADE, deep: 11.6, wall: [x0, x1, top, LIME, M.plaster], seed: 4 });
    p.at(x1, 0, 0, PI / 2, () => cutWall(p, -zf, -zb, 0, top, 0, d, near ? [{ x: 7, w: 1.4, foot: 1.6, h: 1.3, rise: 0.6, phase: 101, wood: SHUT }, { x: 11, w: 1.4, foot: 1.6, h: 1.3, rise: 0.6, phase: 14, wood: SHUT }] : [], { paint: LIME, trim: C.stone, inner: SHADE }));
    p.at(0, 0, zb, PI, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-x1, -x0, 0, top, 0));
    p.at(0, 0, zf - 0.5, PI, () => p.ink(SHADE, M.plaster, { phase: 122 }).face(-x1, -x0, UP, top, 0)); p.at(x1 - 0.5, 0, 0, -PI / 2, () => p.ink(SHADE, M.plaster, { phase: 122 }).face(zb, zf, UP, top, 0));
    p.ink(TERRACOTTA[2]!).box(x0, x1 + 0.12, top, top + 0.14, zf - 0.62, zf + 0.12, "d").box(x1 - 0.62, x1 + 0.12, top, top + 0.14, zb, zf - 0.62, "d");
    p.ink(FLOOR, M.paving).slab(x0, x1, zb, zf, UP);
    pergola(p, 13, 22.4, -14.4, -7, UP, 3.7, d, { wood: seen("#a8683c"), vine: ["white", "green"], full: 0.6, seed: 4, hue: 0, bay: 4.7 });
    climber(p, 11.9, 16.6, 4.75, top + 0.15, zf + 0.02, d, { hue: "magenta", seed: 14, over: 0.7, deep: 0.5, hang: 0.8 });
    climber(p, 20.6, x1 + 0.1, 3.2, top + 0.15, zf + 0.02, d, { hue: ["crimson", "orange"], seed: 17, over: 0.7, deep: 0.6, hang: 0.8, stems: [23.1] });
    dining(p, d, out, 17.7, UP, -10.8, 0, { n: 2, top: WOOD, chairs: SHUT, cushion: C.cream, full: 0.5, seed: 9 });
    if (!fine) return;
    wallLamp(p, 17.7, 3.3, zf, d, 1.1); flowerPot(p, 13, UP, -4.2, 1.2, d, BLUE, "orange", 5);
  }

  function garden() {
    fountain(p, -4, 4.2, 0.05, 2, d, { stone: C.stone, tile: BLUE, tiers: 1, jets: 8, hue: 3 });
    // The pool with a wall of three spouts at its end.
    const level = pool(p, -20.4, -6, 11.2, 15.8, 0, d, { rim: C.stone, tile: BLUE, lip: 0.4, steps: "r" });
    if (near) {
      p.ink(LIME, M.plaster, { phase: 122 }).box(-22.2, -21.3, 0, 2.7, 10.4, 16.6, "d"); p.ink(TERRACOTTA[1]!).box(-22.36, -21.14, 2.7, 2.9, 10.3, 16.7, "");
      p.at(-21.3, 0, 13.5, PI / 2, () => { tilework(p, -2.6, 2.6, 0.5, 2.1, 0.03, d, { base: BLUE, size: 0.58, edge: C.stone }); for (const x of [-1.6, 0, 1.6]) { p.ink(C.brass, M.iron).lathe([[0.02, -0.2], [0.2, -0.06], [0.2, 0.08], [0.02, 0.2]], x, 1.5, 0.12, 6, false); if (fine) { p.ink(seen("#e8f1e2"), M.paint, { glow: 0.3, line: 1 }); const at = (t: number): [number, number, number] => [x, 1.46 - t * t * (1.46 - level), 0.2 + t * 0.95]; for (let k = 0; k < 3; k++) p.rod(...at(k / 3), ...at((k + 1) / 3), 0.05); } } });
      for (const [i, x] of [-20.4, -18, -14.2].entries()) lounger(p, d, x, 0.03, 9.2, 0, i === 2 ? C.cream : C.white, WOOD, [RED, BLUE, C.mustard][i]);
      parasol(p, -16.1, 9, 0.03, 1.9, 3.2, C.cream, RED, d);
      hedge(p, [[-23, 17.9], [0.2, 17.9]], 0.9, 1.5, d, { paint: C.dark });
      // Lavender along the drive and roses under the salon.
      bed(p, -12.6, -0.4, 8.3, 9.3, 0.03, 0.4, LAVENDER, 1, C.stone); if (fine) flowers(-12.4, -0.6, 8.8, LAVENDER, 20);
      bed(p, -23, -14.6, 6, 7.1, 0.03, 0.45, C.leaf, 1, C.stone); 
      bed(p, 19, 23.4, 9.6, 18, 0, 0.3, C.leaf, 1, C.stone);
    }
    for (const [x, z] of [[9.2, 11.4]] as const) postLamp(p, x, z, 0, 3.4, C.ink, d, 1, 0);
    if (!fine) return;
    person(p, out, -18, 0.1, 9.3, 0, 64, 1, "youth"); person(p, out, -6.6, 0.05, 5, 2.2, 118, 2, "kameez"); person(p, out, -7.4, 0.05, 3.9, 0.7, 119, 2, "dupatta");
    festoon(p, [-14, 5.6, 4], [6.6, 5.4, 4.6], 0.9, 14, d);
  }
  /** Clumps of flowers along a bed. */
  function flowers(x0: number, x1: number, z: number, paint: string, n: number) { p.ink(paint, M.leaf, { line: 1 }); for (let i = 0; i < n; i++) tuft(p, x0 + ((x1 - x0) * (i + 0.5)) / n, 0.86, z + (i % 2 ? 0.18 : -0.16), [r() - 0.5, 1, r() - 0.3], 0.34 + 0.12 * r(), i * 13 + round(abs(x0) * 7), 6); }
  /** A blue pot of red geraniums on a wall at z. */
  function pot(x: number, y: number, z: number) { wallPot(p, x, y, z, BLUE, r() < 0.6 ? "crimson" : "magenta", round(abs(x) * 31 + y * 17)); }
  /** A lamp of eight panes on a chain from a ceiling at y1. */
  function hanging(x: number, y: number, z: number, y1: number) { p.ink(C.ink, M.iron, { line: 1 }).rod(x, y + 0.7, z, x, y1, z, 0.025).lathe([[0.32, 0.46], [0.04, 0.8]], x, y, z, 5, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.04, -0.14], [0.26, 0.06], [0.28, 0.46]], x, y, z, 5, false); }
  void sin;
};
