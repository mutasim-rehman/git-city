import { C, M, PI, box, ceil, cos, doors, fire, lantern, max, min, paved, person, rnd, seen, sin, type Draw, type Pt, type V3 } from "../places/kit";
import { LIT_PANES, WATER, boulder, garage, gateway, inside, picture, pottedPlant, wallLamp, type RoomKind } from "./kit";
import { CHALK, CLAY, DRY, INDIGO, LIME, MADDER, OCHRE, OLD, SAND, TEAK, TERRA, agave, ajrak, catcher, coping, earth, into, jambs, kite, post, ralli, type Gap, type Plane, type Way } from "./windParts";

/**
 * Windcatcher House: a home of rammed earth that breathes. The old houses of Hyderabad in Sindh wore
 * rows of wind towers, all turned to the sea breeze. Here six of them ride on one long curved wall that
 * folds round a court with water in it. The wind comes in at the top, cools over the pool and leaves
 * through the open side, where the city lies.
 */
/** Middle of the round court, the inner face of the house, and the first and last angle of the curved wall. Angles run from the street side to the right. */
const O = { x: 4.6, z: 3.4 }, R = 12.6, FROM = -98, TO = -308;
/** The wind towers look south-west, where the wind comes from the sea. */
const WIND = 0.58;
const deg = (a: number) => (a * PI) / 180, ramp = (a: number, b: number, v: number) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A point of the court: an angle and a distance from its middle. */
const pol = (a: number, r: number): Pt => [O.x + sin(deg(a)) * r, O.z + cos(deg(a)) * r];
/** Height of the curved house and how far out its back lies. It rises like a dune behind the entrance and runs out as a garden wall. */
const top = (a: number) => 1.25 + 7.0 * ramp(-262, -196, a) + 1.9 * ramp(-300, -250, a) - 0.7 * ramp(-125, -98, a) + 0.25 * sin(a * 0.07);
const outer = (a: number) => R + 0.95 + 5.3 * ramp(-250, -208, a) - 4.4 * ramp(-126, -99, a);
/** The garage wall: a round corner, a straight front, and a round corner into the court. */
const G = { x: -20.4, z: 3.2, r: 2.8, l: 10.74, c: 1.8 }, G1 = (G.r * PI) / 2, G2 = G1 + G.l, G3 = G2 + G.c * deg(82);
const low = (u: number) => 6 + 0.5 * sin(u * 0.24) + (top(FROM) - 6.3) * ramp(G2 - 3.6, G3, u);
const front: Way = (u, y) => {
  if (u < G1) { const t = -PI / 2 + u / G.r; return [G.x + sin(t) * G.r, y, G.z - G.r + cos(t) * G.r]; }
  if (u < G2) return [G.x + u - G1, y, G.z];
  const t = (u - G2) / G.c; return [G.x + G.l + sin(t) * G.c, y, G.z - G.c + cos(t) * G.c];
};
/** The inner face of the house. u runs from the garage round the court. */
const ang = (u: number) => FROM - (u / R) * (180 / PI), arcAt = (a: number) => deg(FROM - a) * R;
const inner: Way = (u, y) => { const [x, z] = pol(ang(u), R); return [x, y, z]; };
/** Openings to the court: the entrance, two halls, the shaft of the great tower, the kitchen. */
const DOOR = -121, SHAFT = -170.5;
const GROUND: (Gap & { a: number; room?: RoomKind })[] = [
  { a: DOOR, w: 3.2, foot: 0.45, h: 3, rise: 1 }, { a: -149, w: 5.2, foot: 0.3, h: 2.6, rise: 0.9, room: "lounge" }, { a: SHAFT, w: 1.7, foot: 0.3, h: 6, rise: 0.85 },
  { a: -192, w: 5.2, foot: 0.3, h: 2.6, rise: 0.9, room: "dining" }, { a: -217, w: 4, foot: 0.3, h: 2.5, rise: 0.8, room: "bare" },
].map((g) => ({ ...g, u: arcAt(g.a) })) as (Gap & { a: number; room?: RoomKind })[];
/** Tall slots upstairs, in twos and threes. */
const SLOTS: Gap[] = [-106, -109.4, -140, -143.6, -147.2, -156, -159.6, -182, -185.6, -189.2].map((a, i) => ({ u: arcAt(a), w: 0.62, foot: 5.7 + (i % 3) * 0.12, h: 2, rise: 0.3 }));
const TOWERS = [
  { a: -107, r: 15.4, w: 2.5, top: 19, mouth: 4.4, seed: 3 }, { a: -130, r: 15.6, w: 2.7, top: 23, mouth: 5, seed: 6 }, { a: -152, r: 16.2, w: 2.4, top: 19.6, mouth: 4.4, seed: 1 },
  { a: SHAFT, r: 14.9, w: 3.1, top: 28, mouth: 6, seed: 9 }, { a: -195, r: 16.1, w: 2.7, top: 22, mouth: 4.8, seed: 4 }, { a: -216, r: 15.4, w: 2.3, top: 16.4, mouth: 4, seed: 7 },
];

export const wind: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lights(); grounds(); wing(); house(); towers();
  if (near) { porch(); court(); }
  edge(); if (near) { roofs(); garden(); }
  gateway(p, out, d, { x: -14, z: 19, name: "home_wind", style: "timber", wall: OCHRE, stuff: M.plaster, trim: LIME, metal: TEAK, cap: "slab", h: 3.7, low: 1.1, left: -23.4, right: -0.3, hue: 0 });

  /** Every lamp of the house, the same at each level of detail. */
  function lights() {
    for (const [a, r, reach, power, hue] of [[DOOR, 10.6, 7, 1.15, 0], [-150, 10.4, 7, 0.8, 0], [SHAFT, 10.2, 7, 1, 1], [-192, 10.4, 7, 0.8, 0], [-217, 10.4, 6.5, 0.8, 0], [-248, 10.8, 6.5, 0.8, 0], [-285, 11, 6, 0.7, 0]] as const) { const [x, z] = pol(a, r); p.shine(x, 0, z, reach, power, hue); }
    p.shine(O.x, 0, O.z, 7, 1, 2); p.shine(-8, 0, 6, 7, 0.8, 0);
    for (const t of TOWERS) { const [x, z] = pol(t.a, t.r); p.shine(x + sin(WIND) * 2.4, top(t.a) - 1, z + cos(WIND) * 2.4, 6, 1, 0); }
    for (const [x, z] of [[4, 17], [12, 16], [20.6, 11]] as const) p.shine(x, 0, z, 6, 0.6, 0);
    p.shine(-18.4, 5.12, -4.6, 6, 0.9, 0);
    // The kit lights the garage and the rooms itself when it draws them. From far away only their lamps are left.
    if (near) return;
    for (const x of [-17.75, -12.15]) p.shine(x, 0, G.z + 2.6, 7.5, 0.85, 1);
    p.shine(-17.75, 0, G.z - 4.5, 7.5, 1, 1); for (const g of GROUND) if (g.room) into(p, inner, g.u, () => room(g));
  }

  /** The garage inside the thick wall, with a roof you can walk on. */
  function wing() {
    const holes = near ? garage(p, d, -14.95, 0, G.z, [{ w: 4.7, open: true, style: "slat" }, { w: 4.7, style: "carriage" }], { h: 4.1, gap: 0.9, paint: TEAK, trim: OLD, deep: 12, inside: SAND, seed: 4 }) : [];
    const gaps: Gap[] = near ? holes.map((h) => ({ u: G1 + h.x - G.x, w: h.w, foot: 0, h: 4.1 })) : [];
    earth(p, d, front, 0, G3, fine ? 1.4 : near ? 2.2 : 4.4, () => 0, low, gaps, 2); coping(p, d, front, 0, G3, fine ? 1.1 : 2.2, low, () => 0.7, 0.9);
    if (!near) p.ink(TEAK).face(-20, -15.4, 0, 4.1, G.z + 0.05).face(-14.5, -9.9, 0, 4.1, G.z + 0.05);
    // Round the back, from the house to the front corner.
    const B = [[-8.4, -10.2], [-20.4, -10.2]] as const, L = 12, C1 = L + G1, C2 = C1 + 7.8;
    const rear: Way = (u, y) => { if (u < L) return [B[0][0] - u, y, B[0][1]]; if (u < C1) { const t = PI + (u - L) / G.r; return [G.x + sin(t) * G.r, y, -7.4 + cos(t) * G.r]; } return [-23.2, y, -7.4 + (u - C1)]; };
    earth(p, d, rear, 0, C2, fine ? 2.8 : 4, () => 0, () => low(0), [], 5); coping(p, d, rear, 0, C2, 2.4, () => low(0), () => 0.7, 0.9);
    p.ink(seen("#c9905e"), M.paving); paved(p, [[-9, -9.8], [-9, 2.8], [-20.4, 2.8], [-22.2, 2], [-22.8, 0.4], [-22.8, -7.4], [-22, -9.2], [-20.4, -9.8]], 5.12);
  }

  /** The curved house: its face to the court, its back to the hill, and the roof between them. */
  function house() {
    const last = arcAt(TO), step = fine ? 1.7 : near ? 2.4 : 5.4, hi = (u: number) => top(ang(u)), wide = (a: number) => outer(a) - R;
    const cut = near ? [...GROUND, ...(fine ? SLOTS : [])] : GROUND.filter((g) => g.a === SHAFT);
    earth(p, d, inner, 0, last, step, () => 0, hi, cut);
    // The back is seen from the road above.
    const back: Way = (u, y) => { const a = TO + u, [x, z] = pol(a, outer(a)); return [x, y, z]; }, turn = FROM - TO;
    earth(p, d, back, 0, turn, fine ? 9 : near ? 12 : 21, (u) => (TO + u > -128 ? 4.9 : 0), (u) => top(TO + u), [], 3);
    if (fine) for (const [i, a] of [-150, -163, -166.4, -186, -189.4, -204].entries()) into(p, back, a - TO, () => { p.ink(LIME, M.plaster, { phase: 122 }).box(-0.62, 0.62, 5.2, 5.44, 0, 0.24, "b"); p.ink(TEAK, M.glass, { phase: LIT_PANES[(i * 3 + 1) % 7]! }).quad(-0.4, 5.44, 0.1, 0.4, 5.44, 0.1, 0.4, 7.4, 0.1, -0.4, 7.4, 0.1, [0, 0, 1, 0, 1, 4, 0, 4]); });
    const rim = (a: number) => min(0.75, wide(a) / 2);
    coping(p, d, inner, 0, last, fine ? 1.7 : near ? 2.8 : 5.4, hi, (u) => rim(ang(u)), 0.9); coping(p, d, back, 0, turn, near ? 8 : 21, (u) => top(TO + u), (u) => rim(TO + u), 0.9);
    // The end of the garden wall is round.
    const [ex, ez] = pol(TO, R + 0.47); p.ink(OCHRE, M.plaster, { phase: 122 }).lathe([[0.5, 0], [0.5, top(TO)], [0.34, top(TO) + 0.16], [0.02, top(TO) + 0.16]], ex, 0, ez, near ? 9 : 4, true);
    // The roof slopes with the wall, as a dune does.
    p.ink(seen("#cf9a66"), M.paving);
    for (let a = FROM, n = fine ? 6 : 12; a > -246; a -= n) { const b = max(-248, a - n), [ax, az] = pol(a, R + 0.6), [bx, bz] = pol(b, R + 0.6), [cx, cz] = pol(b, outer(b) - 0.6), [ex, ez] = pol(a, outer(a) - 0.6), y = (v: number) => top(v) - 0.7; p.quad(ax, y(a), az, bx, y(b), bz, cx, y(b), cz, ex, y(a), ez); }
    if (!near) {
      for (const g of GROUND) into(p, inner, g.u, () => p.ink(g.a === DOOR ? TEAK : C.deep, g.a === DOOR ? M.paint : M.glass, { phase: 66 }).quad(-g.w / 2, 0.4, 0.4, g.w / 2, 0.4, 0.4, g.w / 2, 3.6, 0.4, -g.w / 2, 3.6, 0.4, [0, 0, 2, 0, 2, 2, 0, 2]));
      return;
    }
    for (const [i, g] of GROUND.entries()) {
      const deep = 0.9; jambs(p, d, inner, g, deep, i % 2 ? SAND : OCHRE);
      if (g.a === DOOR) { into(p, inner, g.u, portal); continue; }
      if (g.a === SHAFT) { into(p, inner, g.u, shaft); continue; }
      into(p, inner, g.u, () => {
        const w = g.w / 2;
        room(g);
        // Folding doors of teak louvres, pushed to the sides.
        for (const e of [-1, 1]) p.at(e * (w - 0.08), g.foot, -deep + 0.3, e * -1.15, () => { p.ink(TEAK, M.slat).box(e > 0 ? -1.05 : 0, e > 0 ? 0 : 1.05, 0.05, g.h, -0.05, 0.05, "ud"); });
      });
    }
    if (fine) for (const [i, g] of SLOTS.entries()) {
      jambs(p, d, inner, g, 0.55, LIME);
      into(p, inner, g.u, () => { const w = g.w / 2 + 0.02, a = g.foot, b = g.foot + g.h + 0.3; p.ink(TEAK, M.glass, { phase: LIT_PANES[i % 7]! }).quad(-w, a, -0.5, w, a, -0.5, w, b, -0.5, -w, b, -0.5, [0, 0, 1, 0, 1, 4, 0, 4]); if (i % 3 === 1) p.ink(TEAK, M.slat).face(-w, w, a, a + g.h * 0.55, -0.42); });
    } else for (const [i, g] of SLOTS.entries()) into(p, inner, g.u, () => p.ink(TEAK, M.glass, { phase: LIT_PANES[i % 7]! }).quad(-0.32, g.foot, 0.05, 0.32, g.foot, 0.05, 0.32, g.foot + 2.2, 0.05, -0.32, g.foot + 2.2, 0.05, [0, 0, 1, 0, 1, 4, 0, 4]));
  }
  /** A furnished room behind an opening. */
  function room(g: (typeof GROUND)[number]) { const w = g.w / 2 + 0.35, seed = g.room === "lounge" ? 4 : g.room === "dining" ? 9 : 13; inside(p, out, -w, w, g.foot, g.foot + g.h + (g.rise ?? 0) + 0.12, -0.58, d, { room: g.room, seed, deep: 4.3, walls: seed === 9 ? LIME : SAND, people: 1, hue: 0 }); if (fine && seed === 13) { picture(p, 0, 2.2, -4.86, 1.6, 1.2, 5); pottedPlant(p, 1.2, g.foot, -4, 2.4, d, INDIGO, C.dark, 3); } }
  /** The way in: a tall front with a rounded head, ajrak tile on both sides of the arch and carved teak doors. */
  function portal() {
    const W = 3.1, Z = 0.62, flat: Way = (u, y) => [u, y, Z], hi = (u: number) => 6.1 + 1.3 * Math.sqrt(max(0, 1 - (u / (W + 0.05)) ** 2)), g: Gap = { u: 0, w: 3.2, foot: 0.45, h: 3, rise: 1 };
    earth(p, d, flat, -W, W, fine ? 0.7 : 1.6, () => 0, hi, [g], 4); coping(p, d, flat, -W, W, fine ? 0.52 : 1.6, hi, () => 0.9);
    p.ink(OCHRE, M.plaster, { phase: 122 }); for (const e of [-1, 1]) p.at(e * W, 0, 0, (e * PI) / 2, () => p.face(e > 0 ? -Z : -0.2, e > 0 ? 0.2 : Z, 0, 6.15, 0));
    jambs(p, d, flat, g, 1.2, LIME);
    const band = (x0: number, x1: number, y0: number, y1: number, up: boolean): Plane => (up ? (s, t, k) => [x1 - (x1 - x0) * t, y0 + (y1 - y0) * s, Z + 0.05 + k] : (s, t, k) => [x0 + (x1 - x0) * s, y0 + (y1 - y0) * t, Z + 0.05 + k]);
    for (const e of [-1, 1]) ajrak(p, d, band(e * 2.4 - 0.46, e * 2.4 + 0.46, 0.55, 5.75, true), 5.2, 0.92);
    ajrak(p, d, band(-1.86, 1.86, 4.82, 5.75, false), 3.72, 0.93);
    p.ink(C.glow, M.lamp, { phase: 5 }).face(-1.6, 1.6, 3.4, 4.5, -0.5);
    doors(p, 0, 0.45, 3.2, 3, -0.52, TEAK, OLD, d, false);
    if (fine) { p.ink(TEAK); for (const x of [-0.8, 0, 0.8]) p.rod(0, 3.45, -0.44, x * 1.5, 4.5, -0.44, 0.05); for (const e of [-1, 1]) wallLamp(p, e * 1.66, 4.1, Z, d, 1.1); }
    // Two steps with tile on their risers.
    for (const [w, y0, y1, z] of [[2.7, 0, 0.24, 2], [2.1, 0.24, 0.45, 1.35]] as const) { p.ink(LIME, M.block).box(-w, w, y0, y1, Z - 0.6, z, "bd"); if (near) ajrak(p, d, (s, t, k) => [-w + 2 * w * s, y0 + 0.02 + (y1 - y0 - 0.05) * t, z + 0.02 + k], 2 * w, 0.8); }
  }
  /** Where the wind of the great tower comes down: a tall niche with a thread of water that runs out to the pool. */
  function shaft() {
    p.ink(seen("#b06a40"), M.lamp, { phase: 5, line: 1 }).face(-1.1, 1.1, 0.3, 7.4, -0.88);
    p.ink(seen("#9fd0c4"), M.cloth, { glow: 0.3, line: 1 }).quad(-0.3, 0.3, -0.6, 0.3, 0.3, -0.6, 0.22, 5.6, -0.84, -0.22, 5.6, -0.84, [0, 0, 1, 0, 1, 5, 0, 5]);
    if (fine) { p.ink(C.brass, M.iron); for (const [x, y, s] of [[-0.42, 6.2, 0.9], [0.05, 5.7, 1.2], [0.46, 6.35, 0.8]] as const) { p.lathe([[0.24 * s, -0.42 * s], [0.15 * s, -0.28 * s], [0.13 * s, 0], [0.02, 0.1 * s]], x, y, -0.3, 7, true); p.rod(x, y, -0.3, x, 7, -0.3, 0.02); } }
    // The channel in the floor.
    p.ink(LIME, M.block).box(-0.75, 0.75, 0, 0.3, -0.9, 4.1, "bd"); p.ink(WATER, M.water, { line: 1 }).slab(-0.42, 0.42, -0.86, 4.2, 0.33);
  }
  function towers() {
    for (const [i, t] of TOWERS.entries()) { const [x, z] = pol(t.a, t.r); p.at(x, 0, z, WIND, () => catcher(p, d, { x: 0, z: 0, w: t.w, foot: top(t.a) - 1.1, top: t.top, mouth: t.mouth, seed: t.seed, tile: i === 1 || i === 3 || i === 4, bell: i % 2 === 1 })); }
  }

  /** A deep porch of teak round the court. It leaves the shaft of the great tower free. */
  function porch() {
    const r0 = 9.5, y = 4.15;
    for (const [from, to] of [[-138, -165], [-176, -232]] as const) {
      const n = max(1, ceil((from - to) / 9.4)), s = (to - from) / n, m = fine ? n * 2 : n;
      for (let i = 0; i <= n; i++) { const [x, z] = pol(from + i * s, r0); p.ink(TEAK, M.plank); post(p, x, z, 0.3, y - 0.2, 0.19, d); p.ink(LIME, M.block); box(p, x, 0.3, z, 0.7, 0.16, 0.7); }
      for (let i = 0; i < n; i++) { const [ax, az] = pol(from + i * s, r0), [bx, bz] = pol(from + (i + 1) * s, r0); p.ink(TEAK, M.plank); for (const [g, f, c] of [[y - 0.2, y + 0.16, 0.14]] as const) p.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { const L = Math.hypot(bx - ax, bz - az) / 2; p.box(-L - 0.1, L + 0.1, g, f, -c, c, ""); if (fine) for (const e of [-1, 1]) p.rod(e * (L - 0.14), y - 1.05, 0, e * (L - 0.85), y - 0.18, 0, 0.08); }); }
      for (let i = 0; i <= m; i++) { const a = from + ((to - from) * i) / m, [x, z] = pol(a, 10.85); p.ink(OLD, M.plank).at(x, 0, z, deg(a), () => p.box(-0.1, 0.1, y + 0.16, y + 0.4, -2, 1.75, "")); }
      // Reeds on top, a warm underside below.
      for (let i = 0; i < n; i++) { const a = from + i * s, b = a + s, [ax, az] = pol(a, 9.1), [bx, bz] = pol(b, 9.1), [cx, cz] = pol(b, R), [ex, ez] = pol(a, R); p.ink(DRY, M.slat).quad(ax, y + 0.42, az, bx, y + 0.42, bz, cx, y + 0.72, cz, ex, y + 0.72, ez); p.ink(seen("#c79a5e"), M.lamp, { phase: 8, line: 1 }).quad(bx, y + 0.4, bz, ax, y + 0.4, az, ex, y + 0.7, ez, cx, y + 0.7, cz); }
      if (fine) for (let i = 0; i < n; i += 3) { const [x, z] = pol(from + (i + 0.5) * s, 10.9); lantern(p, x, y - 0.95, z, 0.7, C.glow, 1); }
    }
    // Its floor is one step up.
    p.ink(LIME, M.paving);
    for (let a = -134, n = fine ? 6 : 12; a > -236; a -= n) { const b = max(-238, a - n), [ax, az] = pol(a, 9), [bx, bz] = pol(b, 9), [cx, cz] = pol(b, R), [ex, ez] = pol(a, R); p.quad(ax, 0.3, az, bx, 0.3, bz, cx, 0.3, cz, ex, 0.3, ez).quad(ax, 0, az, bx, 0, bz, bx, 0.3, bz, ax, 0.3, az); }
    // Long cloths between the posts. The wind has hold of them.
    for (const [i, [a, r]] of ([[-142.6, 9.5], [-160.6, 9.5], [-180.6, 9.5], [-208.6, 9.5], [-227.4, 9.5]] as const).entries()) {
      const [x, z] = pol(a, r), w = 1.25, L = 3.5, blow = [0.9, 0.5, 0.75, 1.1, 0.6][i]!;
      for (const e of [0, PI]) p.at(x, 0, z, deg(a) + PI + e, () => { const f = e ? 1 : -1; ajrak(p, e ? 1 : d, (s, t, k) => [f * -1 * ((t - 0.5) * w + 0.1 * sin(s * 5 + i)), 3.95 - L * s * (1 - 0.08 * blow), f * (blow * s * s + 0.16 * sin(s * 7 + i)) * -1 + k + 0.01], L, w, M.cloth, fine ? 5 : 3); });
    }
  }

  /** Water, an island with seats round a fire, and a carved swing. */
  function court() {
    const ring = (r0: number, r1: number, y: number, a0: number, a1: number, n: number) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n, [ax, az] = pol(a, r0), [bx, bz] = pol(b, r0), [cx, cz] = pol(b, r1), [ex, ez] = pol(a, r1); p.quad(ax, y, az, bx, y, bz, cx, y, cz, ex, y, ez); } };
    const wall = (r: number, y0: number, y1: number, a0: number, a1: number, n: number) => { for (let i = 0; i < n; i++) { const [ax, az] = pol(a0 + ((a1 - a0) * i) / n, r), [bx, bz] = pol(a0 + ((a1 - a0) * (i + 1)) / n, r); p.quad(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az); } };
    const a0 = -142, a1 = -244, n = fine ? 16 : 7;
    p.ink(WATER, M.water, { line: 1 }); ring(5.9, 8.5, 0.24, a0, a1, n);
    p.ink(LIME, M.block); ring(5.4, 5.9, 0.36, a0, a1, n); ring(8.5, 9.02, 0.36, a0, a1, n); wall(5.4, 0, 0.36, a0, a1, n); wall(8.5, 0.1, 0.36, a0, a1, n); wall(5.9, 0.36, 0.1, a0, a1, n);
    for (const [a, e] of [[a0, 1], [a1, -1]] as const) { const [x, z] = pol(a, 7.2); p.at(x, 0, z, deg(a) + (e > 0 ? PI / 2 : -PI / 2), () => p.box(-1.85, 1.85, 0, 0.36, -0.3, 0.3, "d")); }
    // Stepping stones on the line of the great tower.
    if (fine) { p.ink(SAND, M.block); for (const [a, r] of [[SHAFT + 17, 6.6], [SHAFT + 17.6, 7.9], [SHAFT - 26, 6.6], [SHAFT - 26.6, 7.9]] as const) { const [x, z] = pol(a, r); p.lathe([[0.62, 0.1], [0.58, 0.42], [0.02, 0.42]], x, 0, z, 9, false); } }
    // Sofas of earth with thick mats and patchwork, in an open ring that looks at the city.
    const s0 = -112, s1 = -248, m = fine ? 14 : 6;
    p.ink(OCHRE, M.plaster, { phase: 122 }); wall(3.1, 0.08, 0.5, s0, s1, m); p.ink(MADDER, M.cloth); ring(3.02, 4.2, 0.68, s0, s1, m); wall(3.02, 0.48, 0.68, s0, s1, m);
    p.ink(TERRA, M.plaster, { phase: 122 }); wall(4.2, 0.68, 1.4, s0, s1, m); p.ink(LIME); ring(4.2, 4.6, 1.4, s0, s1, m);
    p.ink(CLAY, M.plaster, { phase: 122 }); for (let i = 0; i < m; i++) { const [ax, az] = pol(s1 + ((s0 - s1) * i) / m, 4.6), [bx, bz] = pol(s1 + ((s0 - s1) * (i + 1)) / m, 4.6); p.quad(ax, 0, az, bx, 0, bz, bx, 1.4, bz, ax, 1.4, az); }
    for (const [a, e] of [[s0, 1], [s1, -1]] as const) { const [x, z] = pol(a, 3.85); p.ink(OCHRE, M.plaster, { phase: 122 }).at(x, 0, z, deg(a) + (e * PI) / 2, () => p.box(-0.8, 0.8, 0, 1.4, -0.2, 0.12, "d")); }
    if (fine) for (let i = 0; i < 9; i++) { const a = s0 - 9 - i * 14.7, [x, z] = pol(a, 3.86); ralli(p, d, x, 0.68, z, deg(a) + PI, 0.78, i * 3 + 1); }
    p.at(O.x, 0.08, O.z, 0, () => { p.ink(CLAY, M.plaster, { phase: 122 }).lathe([[0.95, 0], [1.1, 0.5], [0.85, 0.5], [0.7, 0.34], [0.02, 0.34]], 0, 0, 0, fine ? 12 : 7, false); fire(p, 0, 0.34, 0, 1.1, 1, fine ? 5 : 3); });
    if (fine) { for (const [a, s, look] of [[-140, 611, "kameez"], [-163, 613, "dupatta"], [-226, 617, "elder"]] as const) { const [x, z] = pol(a, 3.45); person(p, out, x, 0.1, z, deg(a) + PI, s, 1, look); } const [x, z] = pol(-133, 9.6); person(p, out, x, 0, z, 0.9, 619, 5, "sadri"); }
    swing();
  }
  /** The jhoola: a bench on brass chains in a turned frame, as old as any house in Sindh. */
  function swing() {
    p.at(12.4, 0, 9, -0.62, () => {
      const W = 2.1, H = 4.4;
      const red = seen("#8f3229"); p.ink(red, M.paint);
      for (const e of [-1, 1]) { post(p, e * W, 0, 0, H, 0.2, d); for (const f of [-1, 1]) p.rod(e * W, H * 0.62, 0, e * W, 0.05, f * 1.15, 0.1); if (fine) { p.ink(C.brass, M.iron).lathe([[0.16, 0], [0.18, 0.14], [0.05, 0.28], [0.01, 0.56]], e * W, H, 0, 6, true); p.ink(red, M.paint); } }
      p.box(-W - 0.5, W + 0.5, H - 0.3, H, -0.17, 0.17, "");
      if (fine) { p.ink(C.mustard, M.paint, { line: 1 }); for (let i = 0; i < 7; i++) p.quad(-1.8 + i * 0.6 - 0.2, H - 0.15, 0.2, -1.8 + i * 0.6, H - 0.27, 0.2, -1.8 + i * 0.6 + 0.2, H - 0.15, 0.2, -1.8 + i * 0.6, H - 0.03, 0.2); }
      // The seat hangs a little back.
      const z = -0.25; p.ink(C.brass, M.iron, { line: 1 }); for (const e of [-1, 1]) for (const f of [-0.5, 0.5]) p.rod(e * 1.45, H - 0.3, 0, e * 1.45, 1, z + f, 0.04);
      p.ink(TEAK, M.plank).box(-1.6, 1.6, 0.86, 1.02, z - 0.6, z + 0.6, "").box(-1.6, 1.6, 1.02, 1.95, z - 0.62, z - 0.5, "d"); p.ink(INDIGO, M.cloth).box(-1.45, 1.45, 1.02, 1.2, z - 0.48, z + 0.56, "d");
      if (fine) { ralli(p, d, -1, 1.2, z - 0.24, 0.1, 0.72, 4); ralli(p, d, 1, 1.2, z - 0.24, -0.1, 0.72, 8); person(p, out, -0.1, 0.56, z + 0.1, 0, 631, 1, "dupatta"); }
    });
  }

  /** The low wall along the terrace, where you look over the road to the city. */
  function edge() {
    const L1 = 9, r = 14, way: Way = (u, y) => { if (u < L1) return [-0.3 + u, y, 19]; const t = (u - L1) / r; return [-0.3 + L1 + sin(t) * r, y, 19 - r + cos(t) * r]; }, L = L1 + r * 1.42, hi = (u: number) => 1.1 + 0.55 * ramp(4, 26, u) + 0.16 * sin(u * 0.5), t = 0.75;
    earth(p, d, way, 0, L, fine ? 1.4 : near ? 3 : 7, () => -0.6, hi, [], 1); coping(p, d, way, 0, L, near ? 1.8 : 7, hi, () => t, near ? 1.4 : 0);
    if (!near) return;
    for (const u of [6, 14, 22]) into(p, way, u, () => { p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.24, 0.24, 0.5, 0.72, -0.05, 0.05, "b"); });
  }

  /** What is up on the roofs: a workbench for kites under a reed shade, a vane, and a kite on its string. */
  function roofs() {
    const y = 5.12, x0 = -21.2, x1 = -15.8, z0 = -7.6, z1 = -2.8;
    p.ink(TEAK, M.plank); for (const x of [x0, x1]) for (const z of [z0, z1]) post(p, x, z, y, y + 3.2 + (z === z1 ? 0.5 : 0), 0.13, 1);
    p.ink(DRY, M.slat).quad(x0 - 0.5, y + 3.8, z1 + 0.6, x1 + 0.5, y + 3.8, z1 + 0.6, x1 + 0.5, y + 3.2, z0 - 0.5, x0 - 0.5, y + 3.2, z0 - 0.5); p.ink(seen("#c79a5e"), M.lamp, { phase: 8, line: 1 }).quad(x1 + 0.5, y + 3.74, z1 + 0.6, x0 - 0.5, y + 3.74, z1 + 0.6, x0 - 0.5, y + 3.14, z0 - 0.5, x1 + 0.5, y + 3.14, z0 - 0.5);
    p.ink(TEAK, M.plank).box(-20.4, -16.8, y + 1.1, y + 1.26, -7, -5.6, ""); for (const x of [-20, -17.2]) box(p, x, y, -6.3, 0.16, 1.1, 1.1, "ud");
    // A great frame of split bamboo waits for its paper. Finished kites hang beside it.
    kite(p, d, -13.2, y + 2.3, -4.6, 0.35, 2, MADDER, C.mustard, 0.24, true); kite(p, d, -11.2, y + 1.9, -7.4, 0.2, 1.3, C.mustard, MADDER, 0.2); kite(p, d, -15.4, y + 2.2, -8.8, 0.1, 1.5, seen("#2f7a6a"), CHALK, 0.14);
    if (fine) { kite(p, d, -18.6, y + 1.36, -6.3, 0.4, 0.6, INDIGO, CHALK, -1.35); lantern(p, -18.5, y + 2.3, -4.4, 0.7, C.glow, 0.7); for (const [i, c] of [MADDER, INDIGO, C.mustard].entries()) p.ink(c).lathe([[0.2, 0], [0.12, 0.1], [0.12, 0.34], [0.2, 0.44], [0.02, 0.44]], -20 + i * 0.5, y + 1.26, -5.95, 6, true); person(p, out, -18.4, y, -7.6, 0.1, 641, 7, "sadri"); person(p, out, -13.6, y, 0.6, 0.5, 643, 8, "youth"); }
    // The kite in the air, and its string.
    const K: V3 = [-23, 23, -13]; kite(p, d, ...K, 0.5, 1.5, MADDER, C.mustard, 0.5);
    if (fine) { p.ink(CHALK, M.paint, { line: 0 }); const at = (t: number): V3 => [-13.4 + (K[0] + 13.4) * t, y + 2.6 + (K[1] - y - 2.6) * t - 3.4 * t * (1 - t), 0.8 + (K[2] - 0.8) * t]; for (let i = 0; i < 6; i++) p.rod(...at(i / 6), ...at((i + 1) / 6), 0.02); for (let i = 0; i < 5; i++) { p.ink(i % 2 ? CHALK : MADDER, M.cloth, { line: 1 }); const t = i * 0.55; p.quad(K[0] - 0.2 - t * 0.3, K[1] - 1.9 - t, K[2] - 0.6 - t * 0.2, K[0] + 0.1 - t * 0.3, K[1] - 2.1 - t, K[2] - 0.6 - t * 0.2, K[0] + 0.2 - t * 0.3, K[1] - 1.7 - t, K[2] - 0.6 - t * 0.2, K[0] - t * 0.3, K[1] - 1.6 - t, K[2] - 0.6 - t * 0.2); } }
    // The weather vane: an arrow of brass that points where the towers look.
    const [vx, , vz] = front(G2 + 1.2, 0), vy = low(G2 + 1.2);
    p.at(vx, vy, vz - 0.4, WIND, () => { p.ink(C.ink, M.iron).rod(0, 0, 0, 0, 3.6, 0, 0.07); p.ink(C.brass, M.iron); p.rod(0, 3.1, -1.1, 0, 3.1, 1.2, 0.06); for (const e of [-1, 1]) { const q = (a: Pt, b: Pt, c: Pt, f: Pt) => { const v = ([z, h]: Pt): V3 => [0.03 * e, h, z]; if (e > 0) p.quad(...v(f), ...v(c), ...v(b), ...v(a)); else p.quad(...v(a), ...v(b), ...v(c), ...v(f)); }; q([1.1, 2.75], [1.9, 3.1], [1.1, 3.45], [1.1, 3.1]); q([-1.9, 2.6], [-0.9, 3.1], [-1.9, 3.6], [-1.6, 3.1]); } p.lathe([[0.02, 0], [0.18, 0.18], [0.02, 0.4]], 0, 3.55, 0, 6, true); if (fine) for (const a of [0, 1, 2, 3]) p.at(0, 2.2, 0, (a * PI) / 2 - WIND, () => { p.rod(0, 0, 0, 0, 0, 0.7, 0.03); p.lathe([[0.02, -0.1], [0.1, 0], [0.02, 0.1]], 0, 0, 0.74, 5, true); }); });
  }

  /** Agaves, dry grass and stones. */
  function garden() {
    const beds: [number, number, number][] = [[1.6, 17.2, 1.3], [9.4, 16.9, 1.5], [16.6, 13.4, 1.5], [19.4, 9.6, 1.2], [21.4, -3.4, 1.7], [-20.6, 13.4, 1.5], [-22, 9, 1.1], [-7.4, 16.6, 1.2]];
    for (const [i, [x, z, r]] of beds.entries()) agave(p, d, x, 0.05, z, r, i * 3 + 1);
    for (const [i, [x, z, r, h]] of ([[21.4, -7.6, 1.9, 1.3], [19.4, -12.6, 2.2, 1.6], [-22.4, 11.6, 0.9, 0.6]] as const).entries()) if (fine || i % 2 === 0) boulder(p, x, 0, z, r, h, d, i + 3, 0.12, C.olive, i % 2 ? CLAY : OCHRE);
  }

  /** Raked earth, a drive of brick on edge, the paving of the court, and a runner of tile that shows the way in. */
  function grounds() {
    p.ink(seen("#c08f56"), M.earth); paved(p, [[-24, 19], [8.6, 19], [13.6, 18.1], [17.6, 15.6], [20.6, 12], [22.4, 7.4], [22.8, 0], [21.6, -8], [16, -15], [8, -18.4], [-4, -18.6], [-14, -14], [-24, -12]], 0.03);
    p.ink(seen("#b9714a"), M.yard); paved(p, [[-19.2, 20], [-8.8, 20], [-8.6, 12], [-7.2, 8], [-9.4, 3.2], [-20.6, 3.2], [-20.2, 11]], 0.06);
    p.ink(seen("#dcb27c"), M.paving);
    const n = near ? 28 : 12, o: Pt[] = Array.from({ length: n }, (_, i): Pt => { const a = deg(FROM + 8 + (352 * i) / n); return [O.x + sin(a) * (R - 0.02), O.z + cos(a) * (R - 0.02)]; }); paved(p, o, 0.08);
    if (!near) return;
    const A: Pt = [-8.4, 9], B: Pt = [-1.4, 8.6], D: Pt = [-3.4, -1.7], at = (s: number): Pt => [(1 - s) ** 2 * A[0] + 2 * s * (1 - s) * B[0] + s * s * D[0], (1 - s) ** 2 * A[1] + 2 * s * (1 - s) * B[1] + s * s * D[1]];
    ajrak(p, d, (s, t, k) => { const [x, z] = at(s), [u, v] = at(min(1, s + 0.01)), [q, w] = at(max(0, s - 0.01)), l = Math.hypot(u - q, v - w), f = (0.5 - t) * 1.7; return [x + ((v - w) / l) * f * -1, 0.11 + k, z + ((u - q) / l) * f]; }, 15, 1.7, M.paint, 9);
    const q = rnd(5); p.ink(LIME, M.paving); if (fine) for (let i = 0; i < 9; i++) p.lathe([[0.5 + q() * 0.16, 0], [0.5, 0.1], [0.02, 0.1]], 18.6 + sin(i * 0.9) * 0.9 + (i > 5 ? 0.6 : 0), 0.02, 11 - i * 2.1, 7, false, i);
  }
};
