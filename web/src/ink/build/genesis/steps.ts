import { C, M, PI, box, canopy, cos, hole, max, min, person, reveal, round, seen, sheet, sin, steps as flight, type Draw, type Pt, type V3 } from "../places/kit";
import { climber, cutWall, dining, flowerPot, gateway, ironBalcony, lounger, pool, sofas, spill, wallLamp, type Opening, type WallLook } from "./kit";

const LIME = seen("#fdf0d3"), WARM = seen("#f8dcab"), VAULT = seen("#f6c386"), BLUE = seen("#1f56a3"), DEEP = seen("#183f7a"), FLOOR = seen("#dfb584"), COBBLE = seen("#cfa57a"), ROCK = seen("#b98a5c"), GRASS = seen("#8a9440"), SAIL = seen("#e59a3c"), CLAY = seen("#c0663a");

/** Where the fig tree stands. */
const FIG = [21, 14.4] as const;

/**
 * White cubes and vaults that fall down the hill in five levels, from the road to the city. Every level has its own
 * terrace, its own water and its own way down. The outside stairs are the real house: the rooms are where you rest.
 */
export const steps: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d === 2, L1 = 4.4, L2 = 8.6, LOOK: WallLook = { paint: LIME, band: 0, deep: 0.55, inner: WARM, trim: LIME, trimStuff: M.paint };
  ground();
  west();
  tower();
  bridge();
  vaults();
  middle();
  upper();
  stairs();
  water();
  edge();
  garden();
  life();
  gateway(p, out, d, { x: 14, z: 19.1, name: "home_steps", style: "timber", wall: LIME, stuff: M.paint, trim: WARM, metal: BLUE, cap: "slab", h: 4.4, left: -24, right: 24, low: 1.3, side: -1, hue: 0 });

  function ground() {
    p.ink(GRASS, M.lawn).box(-24, 24, -3, 0, -24.5, 20, "d");
    p.ink(COBBLE, M.paving).slab(10, 18, 8.6, 20, 0.03).slab(-8, 10, 8.6, 13.4, 0.03).slab(18, 21, 8.6, 13.4, 0.03);
    p.ink(FLOOR, M.paving).slab(-24, 24, -24.6, -8.8, 0.03).slab(-1.2, 7.6, -8.8, 8.6, 0.03).slab(-9.2, -3.4, -8.8, -5.9, 0.03);
    if (!near) return;
    // Low white walls run along both sides of the plot.
    for (const e of [-1, 1]) p.ink(LIME, M.plaster, { phase: 122 }).box(e * 24 - 0.25, e * 24 + 0.25, 0, 1.5, -24.6, 18.6, "d");
  }

  /** Two rooms, a stair on the road side, and a long vault on the roof next to a terrace. */
  function west() {
    const x0 = -20, x1 = -9, z0 = -1, z1 = 7.6, y = 7.8;
    cube(x0, x1, z0, z1, 0, L1, { l: [{ x: 1.4, w: 1.3, foot: 1.5, h: 1.5, phase: 12, shut: BLUE }, { x: 5, w: 1.3, foot: 1.5, h: 1.5, phase: 66, shut: BLUE }], skip: "br", bare: true });
    cube(x0, x1, z0, z1, L1, y, {
      f: [{ x: -19, w: 1.5, foot: L1 + 0.04, h: 1.9, rise: 0.75, fill: "door", wood: BLUE }, { x: -15.2, w: 1.4, foot: L1 + 0.9, h: 1.2, rise: 0.6, phase: 101, wood: BLUE }, { x: -11.8, w: 1.4, foot: L1 + 0.9, h: 1.2, rise: 0.6, phase: 14, wood: BLUE }],
      l: [{ x: 3.2, w: 1.8, foot: L1 + 0.7, h: 1.6, phase: 31, shut: BLUE }],
      b: [{ x: -17.2, w: 2.3, foot: L1 + 0.04, h: 1.5, rise: 1.15, phase: 136, wood: BLUE }, { x: -12.4, w: 2.3, foot: L1 + 0.04, h: 1.5, rise: 1.15, phase: 171, wood: BLUE }], rim: "f", skip: "r",
    });
    barrel(-17.3, 5.4, y, 0.5, 2.1, z0, z1); lunette(-17.3, 5.4, y, 0.5, 2.1, z1, 1.5, 206); p.at(0, 0, z0, PI, () => lunette(17.3, 5.4, y, 0.5, 2.1, 0, 1.5, 241));
    if (fine) chimney(-10.2, 0.6, y, 2);
  }

  /** The front door, a balcony, and on top a high vault over a pattern of pigeon holes, as on the islands. */
  function tower() {
    const x0 = -9, x1 = -1.2, z0 = 0, z1 = 8.8, y = 12, cx = -5.1;
    p.ink(LIME, M.plaster, { phase: 122 });
    cutWall(p, x0, x1, 0, L1, z1, d, [{ x: cx, w: 2.7, foot: 0.3, h: 2.2, rise: 1.2, fill: "door", wood: BLUE }], { ...LOOK, deep: 1.1, band: 0.42, trim: WARM });
    cutWall(p, x0, x1, L1, L2, z1, d, [{ x: cx, w: 1.9, foot: L1 + 0.62, h: 2.1, rise: 0.5, kind: "segment", phase: 66, wood: BLUE, shut: BLUE }], LOOK);
    p.ink(LIME, M.plaster, { phase: 122 }).face(x0, x1, L2, y, z1); if (near) ironBalcony(p, cx, L1 + 0.6, z1, 4.6, 1.15, d, LIME, DEEP);
    p.ink(LIME, M.paint).box(cx - 2, cx + 2, 0, 0.16, z1, z1 + 1.3, "bd").box(cx - 1.6, cx + 1.6, 0.16, 0.32, z1, z1 + 0.7, "bd");
    p.at(x0, 0, 0, -PI / 2, () => { cutWall(p, 7.6, z1, 0, 7.8, 0, d, [], LOOK); cutWall(p, z0, z1, 7.8, y, 0, d, near ? [{ x: 4.4, w: 1.5, foot: 8.6, h: 1.5, phase: 7, shut: BLUE }] : [], LOOK); });
    p.at(x1, 0, 0, PI / 2, () => { cutWall(p, -z1, -7.4, 0, 8.2, 0, d, [], LOOK); cutWall(p, -z1, -z0, 8.2, y, 0, d, [{ x: -4.6, w: 1.7, foot: 8.26, h: 1.9, rise: 0.7, phase: 31, wood: BLUE }], LOOK); });
    p.at(0, 0, z0, PI, () => cutWall(p, -x1, -x0, L2, y, 0, d, [{ x: -cx, w: 3, foot: L2 + 0.04, h: 1.7, rise: 1.3, phase: 206, wood: BLUE, cols: 4 }], { ...LOOK, band: 0.3, trim: WARM }));
    barrel(cx, x1 - x0, y, 0, 2.7, z0, z1); lunette(cx, x1 - x0, y, 0, 2.7, z1, 2.4, 101); p.at(0, 0, z0, PI, () => lunette(-cx, x1 - x0, y, 0, 2.7, 0, 2.4, 136));
    p.shine(cx - 2.6, 0, z1 + 1.8, 9, 1, 0); p.shine(cx + 2.6, 0, z1 + 1.8, 9, 1, 0); p.shine(cx, L2, z0 - 1.6, 8, 1, 0);
    if (!near) return;
    pigeons(x0 + 0.7, x1 - 0.7, 9.3, 11.7, z1); wallLamp(p, cx - 2.4, 3, z1 + 0.02, d, 1.1); wallLamp(p, cx + 2.4, 3, z1 + 0.02, d, 1.1);
    // A ledge under the vault, all the way round.
    p.ink(LIME).box(x0 - 0.16, x1 + 0.16, y - 0.16, y + 0.12, z0 - 0.16, z1 + 0.16, "");
  }

  /** Rooms on top of a wide arch: from the road you look through the house at the water and the city. */
  function bridge() {
    const x0 = -1.2, x1 = 7.6, z0 = 1.4, z1 = 7.4, y = 8.2, way = { x: 3.7, w: 4.6, foot: 0, h: 2.3, rise: 1.7, fill: "open" as const };
    cutWall(p, x0, x1, 0, L1, z1, d, [way], { ...LOOK, deep: 0.02, band: 0.42, trim: WARM });
    p.at(0, 0, z0, PI, () => cutWall(p, -x1, -x0, 0, L1, 0, d, [{ ...way, x: -way.x }], { ...LOOK, deep: 0.02, band: 0.3, trim: WARM }));
    if (near) reveal(p.ink(VAULT), hole("round", way.x, way.w, 0, way.h, way.rise, fine ? 5 : 4), z0, z1, false);
    cube(x0, x1, z0, z1, L1, y, {
      f: [{ x: 1.4, w: 1.4, foot: L1 + 0.9, h: 1.6, phase: 9, shut: BLUE }, { x: 5.6, w: 1.4, foot: L1 + 0.9, h: 1.6, phase: 171, shut: BLUE }],
      b: [{ x: 0.2, w: 1.7, foot: L1 + 0.04, h: 1.9, rise: 0.8, fill: "door", wood: BLUE }, { x: 4.8, w: 2.4, foot: L1 + 0.7, h: 1.5, phase: 241, wood: BLUE, shut: BLUE }], rim: "fbr", skip: "l",
    });
    p.shine(way.x, 0, 4.4, 8, 1.1, 0);
    if (!near) return;
    // An amber sail over the roof, on driftwood poles.
    p.ink(C.wood); for (const [a, b, h] of [[0, 6.6, 2.7], [6.9, 6.6, 2.9], [6.9, 2.2, 3.4], [0, 2.2, 3.3]] as const) p.rod(a, y, b, a, y + h, b, 0.08);
    canopy(p, [0, y + 2.6, 6.6], [6.9, y + 2.8, 6.6], [6.9, y + 3.3, 2.2], [0, y + 3.2, 2.2], SAIL, false, 0.35);
    lantern(way.x, 2.7, 4.4, 4);
    climber(p, 5.4, 8.8, 1.5, 7.9, z1 + 0.05, d, { hue: ["magenta", "crimson"], seed: 4, deep: 0.8, over: 0.5, stems: [7.1], hang: 0.75, rich: 1.4 });
    if (fine) { sofas(p, d, out, 3.2, y, 3.5, PI, { w: 4.2, sides: "right", cloth: LIME, base: C.wood, pillows: [BLUE, SAIL, CLAY], seed: 9 }); flowerPot(p, 6.8, y, 6.6, 1.2, d, CLAY, "crimson", 2); }
  }

  /** Two long vaults side by side: cars go in from the road, guests live at the city end. */
  function vaults() {
    const z0 = -8, z1 = 8.6, back = -1.6, w = 6;
    [10.7, 16.9].forEach((cx, i) => {
      barrel(cx, w, 0, 3, 2.8, z0, z1);
      const inner = hole("round", cx, w - 1.1, 0, 3, 2.2, fine ? 6 : near ? 4 : 2);
      band(cx, w, inner, 3, 2.8, z1);
      if (!near) p.ink(DEEP, M.paint, { hollow: 0.4 }).face(cx - 2.4, cx + 2.4, 0, 4.4, z1 + 0.05);
      else {
        // Inside: painted warm, with a workbench wall at the end.
        reveal(p.ink(VAULT), inner, back, z1, false); p.ink(WARM).flat([[cx - 2.45, 0], [cx + 2.45, 0], ...[...inner.head].reverse()], back);
        p.ink(BLUE, M.plank).face(cx - 1.2, cx + 1.2, 0, 2.6, back + 0.05); if (fine) { p.ink(C.wood, M.plank).box(cx - 2.3, cx + 2.3, 3, 3.12, back, back + 0.5, "b"); p.ink(i ? CLAY : SAIL).box(cx - 1.8, cx - 0.9, 3.12, 3.6, back + 0.05, back + 0.45, "bd"); p.ink(i ? BLUE : CLAY).box(cx + 0.3, cx + 1.5, 3.12, 3.5, back + 0.05, back + 0.45, "bd"); }
        lantern(cx, 3.8, 5.6, 5.1);
      }
      p.shine(cx, 0, 5.4, 8, 1.1, 0);
      // The city end is one tall arch of blue-framed glass.
      p.at(0, 0, z0, PI, () => { const g = hole("round", -cx, w - 1.5, 0.04, 2.9, 2, fine ? 6 : near ? 4 : 2); band(-cx, w, g, 3, 2.8, 0); if (near) { reveal(p.ink(WARM), g, -0.8, 0, false); glass(-cx, w - 1.5, 0.04, g.head, -0.8, 4, 4, i ? 31 : 101); if (fine) { p.ink(BLUE); for (const e of [-1.1, 0, 1.1]) p.box(-cx + e - 0.07, -cx + e + 0.07, 0.04, 2.9, -0.8, -0.66, "bud"); p.box(-cx - 2.2, -cx + 2.2, 2.8, 3, -0.8, -0.62, "blr"); } } else p.ink(BLUE, M.glass, { phase: i ? 31 : 101 }).face(-cx - 2.2, -cx + 2.2, 0, 4.4, 0.05, [0, 0, 4, 0, 4, 4, 0, 4]); });
      p.shine(cx, 0, z0 - 1.8, 8, 0.9, 0);
    });
    p.ink(LIME, M.plaster, { phase: 122 }).box(7.6, 7.75, 0, 3, z0, z1, "bud").face(13.6, 14, 0, 3.4, z1 - 0.02); p.at(0, 0, z0, PI, () => p.face(-14, -13.6, 0, 3.4, -0.02));
    p.at(7.7, 0, 0, -PI / 2, () => p.face(z0, 1.4, 0, 3, 0)); p.at(19.9, 0, 0, PI / 2, () => cutWall(p, -z1, -z0, 0, 3, 0, d, near ? [{ x: 4.6, w: 1.4, foot: 1, h: 1.3, rise: 0.4, phase: 66, shut: BLUE }, { x: 0.4, w: 1.4, foot: 1, h: 1.3, rise: 0.4, phase: 8, shut: BLUE }] : [], LOOK));
    p.ink(CLAY).slab(13.7, 13.9, z0, z1, 3.3);
    if (near) spill(p, 13.2, 14.4, 2.4, 8.2, 3.4, d, ["magenta", "rose"], 5, 0.9);
  }

  /** The long low range. Its roof is the breakfast terrace, and a cool room is dug into it. */
  function middle() {
    const x0 = -20, x1 = -1.2, z0 = -9.4, cave = { x: -6.3, w: 5.6, foot: 0.04, h: 1.9, rise: 1.85, fill: "open" as const };
    p.at(0, 0, z0, PI, () => {
      cutWall(p, 10.4, -x0, 0, L1, 0, d, [{ x: 17.6, w: 2.3, foot: 0.04, h: 1.9, rise: 1.15, phase: 31, wood: BLUE }, { x: 13.2, w: 2.3, foot: 0.04, h: 1.9, rise: 1.15, phase: 206, wood: BLUE }], LOOK);
      cutWall(p, -x1, 10.4, 0, L1, 0, d, [{ ...cave, x: -cave.x }], { ...LOOK, deep: 3.4, inner: VAULT, band: 0.4, trim: WARM });
      if (!near) return;
      const g = hole("round", -cave.x, cave.w, 0.04, 1.94, 1.85, fine ? 5 : 4); p.ink(WARM).flat([[-cave.x - 2.8, 0.04], [-cave.x + 2.8, 0.04], ...[...g.head].reverse()], -3.4);
      if (fine) {
        // The outdoor kitchen: a white counter, an oven mouth, shelves with jars.
        const k = -cave.x; p.ink(LIME).box(k - 2.75, k + 2.75, 0, 1.15, -3.4, -2.5, "bd"); p.ink(ROCK).box(k - 2.75, k + 2.75, 1.15, 1.26, -3.4, -2.42, "b"); p.ink(C.ink, M.paint, { hollow: 0.5 }).flat([[k - 0.6, 0.24], [k + 0.6, 0.24], [k + 0.56, 0.66], [k, 0.94], [k - 0.56, 0.66]], -2.46); p.ink(C.orange, M.lamp, { phase: 8 }).flat([[k - 0.4, 0.26], [k + 0.4, 0.26], [k, 0.6]], -2.44);
        p.ink(C.wood, M.plank).box(k - 2, k + 2, 2.15, 2.26, -3.4, -3, "b"); [BLUE, CLAY, SAIL, LIME, BLUE, CLAY].forEach((paint, i) => p.ink(paint).lathe([[0.13, 0], [0.19, 0.2], [0.1, 0.42], [0.13, 0.48]], k - 1.6 + i * 0.64, 2.26, -3.2, 5, true));
      }
    });
    cube(x0, x1, z0, -1, 0, L1, { l: [{ x: -5.2, w: 1.4, foot: 1.4, h: 1.5, phase: 241, shut: BLUE }], skip: "fbr", rim: "lb" });
    p.at(x1, 0, 0, PI / 2, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-1.4, 9.4, 0, L1, 0));
    p.shine(cave.x, 0, -7.6, 8, 1.2, 0); p.shine(-15.4, 0, z0 - 1.6, 8, 0.9, 0); p.shine(-14, L1, -3, 8, 1, 0);
    if (!near) return;
    pool(p, -19, -14.8, -8.3, -5.4, L1, d, { rim: LIME, edge: 0.4, tile: BLUE });
    // Breakfast under a striped sail, tied to the wall of the west rooms.
    p.ink(C.wood); for (const a of [-13.6, -9.8]) p.rod(a, L1, -5.4, a, L1 + 2.7, -5.4, 0.08);
    canopy(p, [-9.7, L1 + 2.6, -5.5], [-13.8, L1 + 2.6, -5.5], [-13.8, L1 + 3.2, -1.1], [-9.7, L1 + 3.2, -1.1], BLUE, true, 0.28);
    if (fine) p.at(0, L1, 0, 0, () => { dining(p, d, out, -11.7, 0, -3.4, PI / 2, { n: 1, round: true, top: LIME, chairs: BLUE, cushion: SAIL, full: 0, seed: 4 }); flowerPot(p, -19, 0, -2.2, 1.2, d, CLAY, "magenta", 5); flowerPot(p, -13.4, 0, -8.6, 1, d, BLUE, "white", 6); });
    p.at(0, 0, z0, PI, () => climber(p, 9, 11.9, 1.1, L1 + 0.8, 0.05, d, { hue: ["magenta", "crimson"], seed: 7, deep: 0.7, over: 0.5, stems: [10.3], hang: 0.8, rich: 1.3 }));
  }

  /** One more room in front of the tower. The highest pool lies on its roof. */
  function upper() {
    const x0 = -9, x1 = -1.2, z0 = -5.2;
    cube(x0, x1, z0, 0, L1, L2, { l: [{ x: -3, w: 1.6, foot: L1 + 0.7, h: 1.6, phase: 101, shut: BLUE }], r: [{ x: -2.4, w: 2.2, foot: L1 + 0.04, h: 1.7, rise: 1.1, phase: 136, wood: BLUE }], skip: "f", rim: "r" });
    if (near) { p.ink(LIME, M.plaster, { phase: 122 }).box(x0, x0 + 0.36, L2, L2 + 0.85, z0, 0, "d").box(-7.2, x1, L2, L2 + 0.85, z0, z0 + 0.36, "d"); }
    pool(p, -5.2, -2.2, -4.2, -1.2, L2, d, { rim: LIME, edge: 0.4, tile: BLUE });
    if (fine) { lounger(p, d, -7.6, L2, -2.4, PI, BLUE, C.wood, SAIL); person(p, out, -5.6, L2 + 0.02, -0.5, PI - 0.3, 77, 1, "youth"); }
  }

  function stairs() {
    // From the city terrace to the breakfast terrace.
    const zTop = -9.4, xa = -1.2, xb = 1.5;
    p.ink(LIME, M.plaster, { phase: 122 }); p.at(xb, 0, 0, PI / 2, () => {
      cutWall(p, -1.4, -zTop, 0, L1, 0, d, near ? [{ x: 5.6, w: 3, foot: 0.04, h: 1.5, rise: 1.3, fill: "open" }, { x: 1.2, w: 1.5, foot: 0.04, h: 1.9, rise: 0.75, fill: "door", wood: BLUE }] : [], { ...LOOK, deep: 0.9, band: 0.32, trim: WARM });
      if (near) p.ink(VAULT).face(4, 7.2, 0, 2.9, -0.88).ink(BLUE, M.plank).box(4.2, 7, 0.5, 0.64, -0.88, -0.2, "b");
      if (fine) { p.ink(CLAY).lathe([[0.16, 0.64], [0.34, 1], [0.3, 1.3], [0.14, 1.5], [0.2, 1.62]], 6.4, 0, -0.5, 8, true); p.ink(SAIL, M.cloth).box(4.4, 5.3, 0.64, 0.86, -0.8, -0.3, "b"); }
    });
    p.ink(FLOOR, M.paving).slab(xa, xb, zTop, 1.4, L1);
    run(xa, xb, zTop, 0, L1, 7.6, PI, true, "lr");
    if (near) p.ink(LIME, M.plaster, { phase: 122 }).box(xb - 0.36, xb, L1, L1 + 0.85, zTop, 1.4, "d");
    // Up again, the other way, to the highest pool.
    p.at(0, 0, -6.2, 0, () => {
      const w = 1, from = -1.4, to = -7.3;
      p.at(to, 0, 0, PI / 2, () => run(-w, w, 0, L1, L2, from - to, 0, false, "r"));
      p.ink(LIME, M.plaster, { phase: 122 }).box(-9, to, L1, L2, -w, w, "fd"); p.ink(FLOOR, M.paving).slab(-9, to, -w, w, L2 + 0.01);
      if (near) p.ink(LIME, M.plaster, { phase: 122 }).box(-9, to, L2, L2 + 0.85, -w, -w + 0.32, "d").box(-9, -8.68, L2, L2 + 0.85, -w, w, "d");
    });
    // On the road side, up to the west rooms.
    p.at(-18, 0, 8.6, 0, () => {
      p.at(0, 0, 0, PI / 2, () => run(-1, 1, 0, 0, L1, 8.4, 0, false, "l"));
      p.ink(LIME, M.plaster, { phase: 122 }); cutWall(p, -2, 0, 0, L1, 1, d, [{ x: -1, w: 1.2, foot: 0.04, h: 1.7, rise: 0.6, fill: "door", wood: BLUE }], { ...LOOK, deep: 0.4 }); p.at(-2, 0, 0, -PI / 2, () => p.ink(LIME, M.plaster, { phase: 122 }).face(-1, 1, 0, L1, 0)); p.ink(FLOOR, M.paving).slab(-2, 0, -1, 1, L1);
      if (near) p.ink(LIME, M.plaster, { phase: 122 }).box(-2, 0, L1, L1 + 0.85, 0.68, 1, "d").box(-2, -1.68, L1, L1 + 0.85, -1, 1, "d");
    });
  }
  /** A straight stair that goes down along the local +z from z0. Side walls follow it in one smooth line. */
  function run(x0: number, x1: number, z0: number, y0: number, y1: number, long: number, yaw: number, both: boolean, walls: string) {
    void both;
    p.at(0, 0, z0, yaw, () => {
      const a = yaw ? -x1 : x0, b = yaw ? -x0 : x1, n = round((y1 - y0) / 0.3), tread = long / n;
      if (!near) { p.ink(FLOOR); sheet(p, [a, y0, long], [b, y0, long], [b, y1, 0], [a, y1, 0]); }
      else if (fine) flight(p, walls.includes("l") ? a + 0.28 : a, walls.includes("r") ? b - 0.28 : b, 0, y0, y1, FLOOR, M.paint, tread);
      else { p.ink(FLOOR); sheet(p, [a, y0, long], [b, y0, long], [b, y1, 0], [a, y1, 0]); }
      p.ink(LIME, M.plaster, { phase: 122 });
      const up = near ? 0.85 : 0, t = 0.3;
      for (const [s, x] of [["l", a], ["r", b]] as const) {
        if (!walls.includes(s)) continue; const e = s === "l" ? -1 : 1, i = x - e * t;
        p.at(x, 0, 0, (e * PI) / 2, () => { const q = (v: number) => (e < 0 ? v : -v), line: Pt[] = e < 0 ? [[q(0), y0], [q(long), y0], [q(long), y0 + up], [q(0), y1 + up]] : [[q(long), y0], [q(0), y0], [q(0), y1 + up], [q(long), y0 + up]]; p.flat(line, 0); });
        if (!near) continue;
        sheet(p, ...(e < 0 ? [[x, y0 + up, long], [i, y0 + up, long], [i, y1 + up, 0], [x, y1 + up, 0]] : [[i, y0 + up, long], [x, y0 + up, long], [x, y1 + up, 0], [i, y1 + up, 0]]) as [V3, V3, V3, V3]);
        p.at(i, 0, 0, (-e * PI) / 2, () => { const q = (v: number) => (e > 0 ? v : -v), line: Pt[] = e > 0 ? [[q(0), y1], [q(long), y0], [q(long), y0 + up], [q(0), y1 + up]] : [[q(long), y0], [q(0), y1], [q(0), y1 + up], [q(long), y0 + up]]; p.flat(line, 0); });
        p.face(min(x, i), max(x, i), y0, y0 + up, long);
      }
    });
  }

  /** The pool at the edge, open towards the city. */
  function water() {
    pool(p, -5.4, 12.4, -26.6, -20.8, 0, d, { rim: LIME, tile: BLUE, over: "b", steps: "f" });
    if (!near) return;
    // A round floor of black, white and blue pebbles.
    for (const [r, paint, y] of [[2.9, LIME, 0.05], [2.5, BLUE, 0.07], [1.5, LIME, 0.09], [1.1, SAIL, 0.11]] as const) p.ink(paint, M.paint, { line: 1 }).lathe([[r, y], [0.02, y]], -11, 0, -15.6, fine ? 18 : 9, false);
    if (fine) { p.ink(LIME, M.paint, { line: 1 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, at = (t: number, r: number): V3 => [-11 + cos(t) * r, 0.1, -15.6 - sin(t) * r]; p.quad(...at(a, 2.36), ...at(a + 0.2, 1.52), ...at(a, 1.3), ...at(a - 0.2, 1.52)); } }
    for (const [i, x] of [-13.6, -10.4, -7.6].entries()) lounger(p, d, x, 0.03, -22.2, PI, LIME, C.wood, [BLUE, SAIL, BLUE][i]);
    if (fine) { sofas(p, d, out, 17.6, 0.03, -12.6, PI / 2, { w: 5, sides: "both", cloth: LIME, base: LIME, pillows: [BLUE, SAIL, CLAY], table: "stone", seed: 3 }); }
    // A white parasol of cloth on ropes between the sofas and the vaults.
    p.ink(C.wood); for (const [a, b] of [[13.2, -16.2], [20.6, -16.2]] as const) p.rod(a, 0, b, a, 3.7, b, 0.09); canopy(p, [20.7, 3.6, -16.3], [13.1, 3.6, -16.3], [13.8, 4.6, -8.3], [20, 4.6, -8.3], SAIL, true, 0.5);
  }

  /** The white walls that hold the terraces, and one last terrace below them with the smallest pool. */
  function edge() {
    const low = -1.5;
    wallDown(-24.3, -5.9, -24.6, 0, 3.4); wallDown(-5.9, 13, -27.2, -0.02, 4.6, true); wallDown(13, 24.3, -24.6, 0, 2.6);
    p.ink(LIME, M.plaster, { phase: 122 }); p.at(-5.9, 0, 0, -PI / 2, () => p.face(-27.2, -24.6, -4.6, 0, 0)); p.at(13, 0, 0, PI / 2, () => p.face(24.6, 27.2, -4.6, 0, 0)); p.ink(FLOOR, M.paving).slab(-5.9, 13, -27.2, -24.6, 0.02);
    // The lowest level.
    const x0 = -25, x1 = -17.4, z0 = -31.6, z1 = -26.8;
    p.ink(FLOOR, M.paving).slab(x0, x1, z0, z1, low); wallDown(x0, x1, z0, low, 5.6, true); p.ink(LIME, M.plaster, { phase: 122 }); p.at(x0, 0, 0, -PI / 2, () => p.face(z0, z1, low - 5.6, low + 0.7, 0)); p.at(x1, 0, 0, PI / 2, () => p.face(-z1, -z0, low - 5.6, low, 0));
    pool(p, -24, -19.6, -30.9, -28.5, low, d, { rim: LIME, edge: 0.45, tile: BLUE, over: "b" });
    p.at(-21.4, 0, -24.6, PI, () => { if (near) flight(p, -1.3, 1.3, 0, low, 0, FLOOR, M.paint, 0.46); }); p.shine(-18.4, low, -29.4, 7, 0.9, 0);
    if (!near) return;
    p.ink(LIME, M.plaster, { phase: 122 }).box(-24.3, -22.8, 0, 0.85, -24.6, -24.25, "d").box(-20, -5.9, 0, 0.85, -24.6, -24.25, "d").box(13, 24.3, 0, 0.85, -24.6, -24.25, "d");
    if (fine) { lounger(p, d, -18.4, low, -29.6, PI, SAIL, C.wood, BLUE); flowerPot(p, -24.2, low, -27.6, 1.2, d, CLAY, "crimson", 8); }
    spill(p, -20, -14.4, -24.9, -24.1, 0.9, d, ["magenta", "crimson"], 3, 1);
  }
  /** A white wall that faces the city, from y down, with sloping buttresses and dark blue store doors. */
  function wallDown(x0: number, x1: number, z: number, y: number, down: number, store = false) {
    p.at(0, 0, z, PI, () => {
      p.ink(LIME, M.plaster, { phase: 122 }).face(-x1, -x0, y - down, y, 0);
      if (!near) return; const n = max(1, round((x1 - x0) / 4.7)), s = (x1 - x0) / n, foot = store ? 0.9 : 0.5;
      for (let i = 0; i <= n; i++) { const x = -x1 + min(x1 - x0 - 0.5, max(0.5, i * s)); sheet(p, [x - 0.4, y - down, foot], [x + 0.4, y - down, foot], [x + 0.4, y - 0.7, 0.02], [x - 0.4, y - 0.7, 0.02]); for (const e of [-1, 1]) p.at(x + e * 0.4, 0, 0, (e * PI) / 2, () => p.flat(e < 0 ? [[0, y - down], [foot, y - down], [0, y - 0.7]] : [[-foot, y - down], [0, y - down], [0, y - 0.7]], 0)); }
      if (store) for (let i = 0; i < n; i++) { const x = -x1 + (i + 0.5) * s, w = s * 0.56, g = hole("round", x, w, y - down, y - 0.7 - w / 2, w / 2, fine ? 6 : 3); p.ink(i % 2 ? BLUE : DEEP, i % 2 ? M.plank : M.paint).flat([[x - w / 2, y - down], [x + w / 2, y - down], ...[...g.head].reverse()], 0.03); }
    });
  }

  function garden() {
    if (!near) return;
    // A round white seat under the fig tree.
    p.ink(LIME).lathe([[2.3, 0.03], [2.3, 0.62], [1.5, 0.62], [1.5, 0.4]], FIG[0], 0, FIG[1], fine ? 16 : 9, false); p.ink(ROCK, M.earth).lathe([[1.5, 0.42], [0.02, 0.5]], FIG[0], 0, FIG[1], fine ? 12 : 7, false);
    // White stones along the drive, and a rockery with cactus on the left.
    if (fine) for (let i = 0; i < 6; i++) stone(8.9, 14 + i * 0.86, 0.34 + 0.08 * sin(i * 2.3), LIME);
    for (const [x, z, r] of [[-20.6, 12.2, 1.3], [-17.8, 13.6, 0.9], [-13.4, 12.4, 1.1], [-19, 16.4, 1], [22, -21.6, 1.1], [20.8, -23, 0.7], [22.2, 2, 0.9]] as const) stone(x, z, r, ROCK);
    if (fine) for (const [x, z] of [[-7.6, 9.7], [-2.6, 9.7], [8.6, 9.3], [-20.8, -10.4], [-1.9, -10.2], [8.4, -9], [14, -8.9]] as const) flowerPot(p, x, 0.03, z, 1.3, d, x < -5 ? CLAY : BLUE, x > 5 ? "white" : "crimson", round(x + 30));
    climber(p, -21.6, -19.4, 0.9, 7.2, 7.64, d, { hue: ["orange", "crimson"], seed: 3, deep: 0.5, over: 0.4, stems: [-20.4], hang: 0.8, rich: 1.2 });
    p.shine(FIG[0], 0, FIG[1], 7, 0.9, 0);
  }
  function stone(x: number, z: number, r: number, paint: string) { p.ink(paint, M.paint).lathe([[r, -0.1], [r * 1.08, r * 0.3], [r * 0.8, r * 0.66], [r * 0.4, r * 0.84], [0.03, r * 0.88]], x, 0, z, 7, true, x); }

  function life() {
    if (!fine) return;
    // Two old friends under the fig, somebody whitewashing the stair, two at breakfast, one looking out over the city.
    person(p, out, FIG[0] - 1.9, 0.02, FIG[1] - 0.7, -PI / 2 - 0.3, 402, 1, "elder"); person(p, out, FIG[0] - 1.7, 0.02, FIG[1] + 0.8, -PI / 2 + 0.4, 118, 1, "sadri");
    person(p, out, -12.4, 0.02, 10.5, PI + 0.2, 55, 7, "worker"); p.ink(LIME).lathe([[0.2, 0.03], [0.26, 0.5]], -11.6, 0, 10.4, 7, false); p.ink(C.steel, M.iron).lathe([[0.26, 0.5], [0.02, 0.46]], -11.6, 0, 10.4, 7, false);
    person(p, out, -10.8, L1 + 0.02, -7.2, PI + 0.3, 233, 3, "office"); person(p, out, 10, 0.02, -18.6, PI - 0.3, 91, 2, "dupatta"); person(p, out, 11.3, 0.02, -18.2, PI + 0.5, 340, 2, "youth");
  }

  // --- parts ---
  /** Four walls, a floor on top and low parapets. Openings are given in the house's own x (or z for the sides). */
  function cube(x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, o: { f?: Opening[]; b?: Opening[]; l?: Opening[]; r?: Opening[]; skip?: string; rim?: string; bare?: boolean }) {
    const { f = [], b = [], l = [], r = [], skip = "", rim = "" } = o, turn = (list: Opening[]) => list.map((g) => ({ ...g, x: -g.x }));
    if (!skip.includes("f")) cutWall(p, x0, x1, y0, y1, z1, d, f, LOOK);
    if (!skip.includes("b")) p.at(0, 0, z0, PI, () => cutWall(p, -x1, -x0, y0, y1, 0, d, turn(b), LOOK));
    if (!skip.includes("l")) p.at(x0, 0, 0, -PI / 2, () => cutWall(p, z0, z1, y0, y1, 0, d, l, LOOK));
    if (!skip.includes("r")) p.at(x1, 0, 0, PI / 2, () => cutWall(p, -z1, -z0, y0, y1, 0, d, turn(r), LOOK));
    if (!o.bare) p.ink(FLOOR, M.paving).slab(x0, x1, z0, z1, y1);
    p.ink(LIME, M.plaster, { phase: 122 });
    if (rim.includes("f")) p.box(x0, x1, y1, y1 + 0.85, z1 - 0.36, z1, "d"); if (rim.includes("b")) p.box(x0, x1, y1, y1 + 0.85, z0, z0 + 0.36, "d");
    if (rim.includes("l")) p.box(x0, x0 + 0.36, y1, y1 + 0.85, z0, z1, "d"); if (rim.includes("r")) p.box(x1 - 0.36, x1, y1, y1 + 0.85, z0, z1, "d");
  }
  function curve(cx: number, w: number, spring: number, rise: number, n: number): Pt[] { return Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i * PI) / n; return [cx + (cos(a) * w) / 2, spring + sin(a) * rise]; }); }
  /** The outside of a barrel vault along z. `leg` is the straight wall under the curve. */
  function barrel(cx: number, w: number, y: number, leg: number, rise: number, z0: number, z1: number) {
    const line = curve(cx, w, y + leg, rise, fine ? 10 : near ? 6 : 4); p.ink(LIME, M.plaster, { phase: 122 }).sleeve([...line].reverse(), z0, z1);
    if (leg && y) p.sleeve([[cx - w / 2, y + leg], [cx - w / 2, y]], z0, z1).sleeve([[cx + w / 2, y], [cx + w / 2, y + leg]], z0, z1);
  }
  /** The end of a vault with a half-round window in it. */
  function lunette(cx: number, w: number, y: number, leg: number, rise: number, z: number, s: number, phase: number) {
    const line = curve(cx, w, y + leg, rise, fine ? 10 : near ? 6 : 4), foot = y + leg * 0.6 + 0.3, g = curve(cx, s, foot, s * 0.5, fine ? 6 : 3);
    p.ink(LIME, M.plaster, { phase: 122 }).flat([[cx - w / 2, y], [cx + w / 2, y], ...[...line].reverse()], z); if (!near) return;
    glass(cx, s, foot - 0.02, g, z + 0.03, 3, 2, phase);
    p.ink(BLUE); for (let i = 0; i < g.length - 1; i++) { const [a, b] = g[i]!, [c, e] = g[i + 1]!, k = 1.18, o = (x: number, v: number): Pt => [cx + (x - cx) * k, foot + (v - foot) * k]; p.quad(a, b, z + 0.06, c, e, z + 0.06, ...o(c, e), z + 0.06, ...o(a, b), z + 0.06); }
    p.box(cx - s * 0.6, cx + s * 0.6, foot - 0.16, foot, z, z + 0.2, "b"); if (fine) p.box(cx - 0.05, cx + 0.05, foot, foot + s * 0.48, z + 0.03, z + 0.08, "bud");
  }
  /** The face of a vault round an opening: a broad white arch. */
  function band(cx: number, w: number, g: { x: number; w: number; foot: number; head: Pt[] }, spring: number, rise: number, z: number) {
    const n = g.head.length - 1, line = curve(cx, w, spring, rise, n); p.ink(LIME, M.plaster, { phase: 122 }).face(cx - w / 2, g.x - g.w / 2, 0, spring, z).face(g.x + g.w / 2, cx + w / 2, 0, spring, z);
    p.ribbon(g.head.map(([a, b]): Pt => [a, max(b, spring)]), line, z);
  }
  /** Panes cut to a curve. */
  function glass(cx: number, w: number, foot: number, head: Pt[], z: number, cols: number, rows: number, phase: number) {
    const top = max(...head.map(([, b]) => b)), u = (x: number) => ((x - cx + w / 2) / w) * cols, v = (y: number) => ((y - foot) / (top - foot)) * rows; p.ink(BLUE, M.glass, { phase });
    for (let i = 0; i < head.length - 1; i++) { const [a, b] = head[i]!, [c, e] = head[i + 1]!; p.quad(a, foot, z, c, foot, z, c, e, z, a, b, z, [u(a), 0, u(c), 0, u(c), v(e), u(a), v(b)]); }
  }
  /** Rows of small triangles cut in the wall for pigeons: the old ornament of the islands. */
  function pigeons(x0: number, x1: number, y0: number, y1: number, z: number) {
    p.ink(DEEP, M.paint, { line: 1, hollow: 0.2 }); const n = fine ? 9 : 5, m = 3, w = (x1 - x0) / n, h = (y1 - y0) / m;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, y = y0 + j * h, up = (i + j) % 2 === 0, a = w * 0.36; p.flat(up ? [[x - a, y + 0.1], [x + a, y + 0.1], [x, y + h - 0.12]] : [[x, y + 0.1], [x + a, y + h - 0.12], [x - a, y + h - 0.12]], z + 0.02); }
    p.ink(LIME).box(x0 - 0.2, x1 + 0.2, y0 - 0.22, y0 - 0.06, z, z + 0.18, "b").box(x0 - 0.2, x1 + 0.2, y1 + 0.04, y1 + 0.16, z, z + 0.14, "b");
  }
  function chimney(x: number, z: number, y: number, h: number) { p.ink(LIME, M.plaster, { phase: 122 }); box(p, x, y, z, 0.9, h, 0.9, "d"); p.ink(DEEP, M.paint, { line: 1 }).flat([[x - 0.26, y + h - 0.62], [x + 0.26, y + h - 0.62], [x, y + h - 0.2]], z + 0.47); p.ink(CLAY).lathe([[0.2, 0], [0.28, 0.5], [0.22, 0.56]], x, y + h, z, 6, true); }
  function lantern(x: number, y: number, z: number, y1: number) { p.ink(DEEP, M.iron, { line: 1 }).rod(x, y + 0.6, z, x, y1, z, 0.025).lathe([[0.3, 0.42], [0.04, 0.72]], x, y, z, 6, false); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.04, -0.1], [0.24, 0.08], [0.24, 0.42]], x, y, z, 6, false); }
};
