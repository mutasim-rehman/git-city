import { archLine } from "../../press";
import {
  C, FL, FRONT, LIT, M, PI, WALLS, archWindow, bayLamps, bays, bed, block, board, cat, chest, circle, clockFace, cos, disc, doors, framed, hole, hood, marked, max, min, neon, onBack, onSide,
  paint, person, pitched, poster, rail, reveal, roadPlate, sheetCut, shelfOf, sin, star, swan, tools, topiary, tube, upright, wall, type Pt, type Street,
} from "./common";

/**
 * Northstar Works: a brick railway shed at the edge of Crown Park, with the signal box
 * it was worked from. The signal by the kerb has stood at "go" for sixty years.
 */
const W0 = WALLS.northstar, BRICK = paint("#b9583d"), DEEP = paint("#8f3f2f"), GREEN = paint("#1f4b3f"), SLATE = paint("#46707a"), ROOF = paint("#5b6f78"), LAWN = paint("#48632f");
const CX = 3.2, HW = 6.4, CZ = -2.4, HD = 5.6, EAVE = 7, RISE = 4.4, RIDGE = EAVE + RISE;
const slope = (x: number) => EAVE + RISE * (1 - Math.abs(x) / HW);

export const northstar: Street = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  ground();
  shed();
  p.at(W0.left[0], 0, W0.left[1], 0, signalBox);
  store();
  semaphore();
  bays(p, d, { floor: [paint("#a8897c"), M.paving], wall: [paint("#c57a58"), M.brick], low: [GREEN, M.plank], ceil: [C.wood, M.plank], h: EAVE - 0.1, dado: 1.5 });
  if (!near) return far();
  inside();
  forecourt();

  /** From the other end of the street: the board, the door and the window as plain shapes. */
  function far() {
    p.ink(GREEN).box(-1.9, 8.8, 5.2, 6.5, FRONT, FRONT + 0.1, "blrud").face(-6.4 + 0.6, -6.4 + 2.5, 0, 3.8, FRONT + 0.03);
    p.ink(GREEN, M.glass, { phase: 101 }).quad(-6.4 - 2.45, 1.7, FRONT + 0.03, -6.4 - 0.25, 1.7, FRONT + 0.03, -6.4 - 0.25, 4.0, FRONT + 0.03, -6.4 - 2.45, 4.0, FRONT + 0.03, [0, 0, 3, 0, 3, 3, 0, 3]);
  }

  function ground() {
    p.ink(paint("#b98d78"), M.paving).slab(-10.5, 10.5, -8.5, 9, FL - 0.02);
    if (!near) return;
    // Two rails still run from the back wall to the kerb.
    p.ink(paint("#5a4a46"), M.paint, { line: 0 }); for (const x of [-1, 1.4]) p.slab(x - 0.2, x + 0.2, -7.5, 9, FL + 0.01);
    p.ink(C.steel, M.iron, { line: 1 }); for (const x of [-1, 1.4]) p.slab(x - 0.07, x + 0.07, -7.5, 9, FL + 0.025);
  }

  /* ---- the shed ---- */
  function shed() {
    const mine = hole("segment", 0.2, 6.06, 0, 4.1, 1.0, fine ? 8 : near ? 4 : 1), show = hole("segment", 6.475, 5.15, 0, 4.1, 1.0, fine ? 8 : near ? 4 : 1), n = fine ? 12 : near ? 7 : 4;
    p.ink(BRICK, M.brick, { glow: 0.12 }); wall(p, CX - HW, CX + HW, 0, EAVE, [mine, show], FRONT);
    // The gable, with a great half-round window in it.
    const R = 2.95, foot = EAVE + 0.1, arch = archLine("round", CX, foot, R * 2, R, n), low: Pt[] = [[CX - HW, EAVE], [CX - R - 0.001, EAVE], ...arch, [CX + R + 0.001, EAVE], [CX + HW, EAVE]];
    p.ribbon(low, low.map(([x]): Pt => [x, slope(x - CX)]), FRONT);
    onSide(p, 1, 9.6, CZ, () => p.ink(BRICK, M.brick).face(-HD, HD, 0, EAVE, 0));
    onSide(p, -1, -3.2, CZ, () => p.ink(BRICK, M.brick).face(-HD, HD, 0, EAVE, 0));
    onBack(p, -8, () => { p.ink(BRICK, M.brick).face(-CX - HW, -CX + HW, 0, EAVE, 0).quad(-CX - HW, EAVE, 0, -CX + HW, EAVE, 0, -CX, RIDGE, 0, -CX, RIDGE, 0); });
    // Glass between iron spokes. The sky is in it by day and the lamps by night.
    for (let i = 0; i < arch.length - 1; i++) { const [a, b] = arch[i]!, [c, e] = arch[i + 1]!; p.ink(GREEN, M.glass, { phase: LIT[i % 7]! }).quad(CX, foot, FRONT - 0.3, c, foot + (e - foot), FRONT - 0.3, a, b, FRONT - 0.3, a, b, FRONT - 0.3, [0, 0, 2, 3, 0, 3, 0, 3]); }
    p.at(CX, 0, CZ, PI / 2, () => pitched(p, HD, HW, EAVE, RISE, 0.75, ROOF, d, { stuff: M.tin, trim: C.cream, phase: 20, lace: true }));
    // The ridge stands open to let the smoke of the engines out.
    p.at(CX, 0, CZ - 0.6, PI / 2, () => {
      p.ink(GREEN, near ? M.slat : M.paint, { hollow: near ? 0.1 : 0.3 }).box(-3.9, 3.9, RIDGE - 1.1, RIDGE + 0.75, -1.25, 1.25, "d");
      pitched(p, 3.9, 1.25, RIDGE + 0.75, 0.85, 0.4, ROOF, near ? 1 : 0, { stuff: M.tin, trim: C.cream, gable: [GREEN, M.plank] });
    });
    if (near) p.ink(C.cream, M.block).box(CX - R - 0.5, CX + R + 0.5, EAVE - 0.14, foot, FRONT - 0.3, FRONT + 0.32, "b");
    // The star of the house on the peak.
    const top = RIDGE + 1.75, Z = near ? FRONT + 0.98 : FRONT + 0.4;
    if (near) for (const [yaw, cx, z] of [[0, CX, Z], [PI, -CX, -Z + 0.14]] as const) p.at(0, 0, 0, yaw, () => rose(cx, top, z)); else p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).plate([[CX - 0.7, top], [CX, top - 0.9], [CX + 0.7, top], [CX, top + 1.0]], Z - 0.12, Z, true);
    p.ink(C.ink, M.iron).box(CX - 0.06, CX + 0.06, RIDGE - 0.2, top - 0.3, Z - 0.12, Z - 0.04, "ud");
    if (!near) return;
    p.ink(BRICK, M.brick, { hollow: 0.22 }); reveal(p, mine, FRONT - 0.68, FRONT, false); reveal(p, show, FRONT - 0.68, FRONT, false);
    p.ink(C.cream, M.ring); hood(p, mine, 0.44, FRONT, FRONT + 0.12, 0); hood(p, show, 0.44, FRONT, FRONT + 0.12, 0);
    p.ink(C.cream, M.ring); hood(p, { x: CX, w: R * 2, foot, head: arch }, 0.4, FRONT, FRONT + 0.16, 0);
    p.ink(GREEN); for (let i = 1; i < 6; i++) { const a = (i / 6) * PI; p.rod(CX + 0.9 * cos(a), foot + 0.9 * sin(a), FRONT - 0.2, CX + R * cos(a), foot + R * sin(a), FRONT - 0.2, 0.07); }
    for (const r of [0.92, 2.0]) { const q = fine ? 10 : 6; for (let i = 0; i < q; i++) { const a = (i / q) * PI, b = ((i + 1) / q) * PI; p.rod(CX + r * cos(a), foot + r * sin(a), FRONT - 0.2, CX + r * cos(b), foot + r * sin(b), FRONT - 0.2, 0.06); } }
    // Stones that take the push of the arches.
    for (const [a, b] of [[-3.24, -2.83], [3.23, 3.9], [9.05, 9.82]] as const) {
      p.ink(C.cream); for (const [y0, y1, e] of [[3.8, 3.98, 0.05], [3.98, 4.34, 0.02], [4.34, 4.54, 0.08]] as const) p.box(a - e, b + e, y0, y1, FRONT - 0.68 - e, FRONT + 0.13 + e, "b");
      if (fine) p.ink(C.brass, M.paint, { line: 1 }).flat(star((a + b) / 2, 4.16, 0.15, 8, 0.45), FRONT + 0.17);
    }
    // Stone feet and brick piers.
    p.ink(C.stone, M.block); for (const [a, b] of [[-3.24, -2.79], [3.19, 3.94], [9.01, 9.86]] as const) p.box(a, b, 0, 1.1, FRONT - 0.72, FRONT + 0.1, "bd");
    p.ink(C.cream).box(CX - HW - 0.1, CX + HW + 0.12, EAVE - 0.62, EAVE - 0.4, FRONT, FRONT + 0.22, "b");
    board(p, out, "northstar", CX + 0.25, 5.88, FRONT + 0.03, 10.6, C.bark, 0.14);
    if (fine) for (const x of [-0.6, 3.45, 7.5]) swan(p, x, 6.5, FRONT + 0.1, GREEN, d, 1.0);
    // The side to the park: three tall windows between piers, and a painted advertisement.
    onSide(p, 1, 9.6, CZ, () => {
      p.ink(C.stone, M.block).box(-HD - 0.06, HD, 0, 1.0, 0, 0.1, "bd").ink(DEEP, M.brick); for (const x of [-HD + 0.3, -1.95, 1.95, HD - 0.3]) p.box(x - 0.3, x + 0.3, 0, EAVE - 0.5, 0, 0.2, "bdu");
      p.ink(C.cream, M.block).box(-HD, HD, EAVE - 0.5, EAVE - 0.24, 0, 0.3, "b");
      for (const [i, x] of [-3.75, 0, 3.75].entries()) archWindow(p, "round", x, 1.7, 1.9, 2.4, 0.95, 0, GREEN, C.cream, M.ring, d, LIT[(i * 2 + 1) % 7]!);
      if (fine) { p.ink(C.ink, M.iron).rod(HD - 0.75, 0, 0.3, HD - 0.75, EAVE - 0.2, 0.3, 0.09); poster(p, out, 67, -1.95, 5.62, 0.24, 2.6, 1.3, GREEN); }
    });
    onBack(p, -8, () => {
      p.ink(DEEP, M.brick); for (const x of [-CX - HW + 0.3, -CX - 2.1, -CX + 2.1, -CX + HW - 0.3]) p.box(x - 0.3, x + 0.3, 0, EAVE, 0, 0.2, "bdu");
      p.ink(C.cream, M.block).box(-CX - HW, -CX + HW, EAVE - 0.26, EAVE, 0, 0.3, "b");
      for (const [i, x] of [-CX - 4.2, -CX, -CX + 4.2].entries()) archWindow(p, "round", x, 1.9, 2.2, 2.2, 1.1, 0, GREEN, C.cream, M.ring, d, LIT[i * 2]!);
      p.ink(C.cream, M.ring).plate(circle(-CX, EAVE + 1.5, 0.95, 12), 0, 0.12).ink(GREEN, M.glass, { phase: 66 }).plate(circle(-CX, EAVE + 1.5, 0.7, 12), 0.1, 0.13);
    });
  }

  /** Eight points round a brass heart, long and short by turns. */
  function rose(cx: number, cy: number, z: number) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 2, long = i % 2 ? 0.82 : 1.3, at = (q: number, r: number): Pt => [cx + r * cos(q), cy + r * sin(q)], tip = at(a, long);
      p.ink(paint("#ffd76a"), M.lamp, { phase: 8, line: 1 }).flat([[cx, cy], at(a - PI / 8, 0.42), tip], z); p.ink(paint("#c9812e"), M.lamp, { phase: 8, line: 1 }).flat([[cx, cy], tip, at(a + PI / 8, 0.42)], z);
    }
  }

  /* ---- the signal box ---- */
  function signalBox() {
    const H = 3.2, F0 = 7.3, F1 = 10.3;
    p.ink(BRICK, M.brick).box(-H, H, 0, F0 - 0.3, -H, H, "d");
    p.ink(C.cream, M.block).box(-H - 0.45, H + 0.45, F0 - 0.3, F0, -H - 0.45, H + 0.7, "");
    p.ink(GREEN, M.plank).box(-H + 0.1, H - 0.1, F0, F0 + 1.0, -H + 0.1, H - 0.1, "du");
    for (const [i, yaw] of [0, PI / 2, PI, -PI / 2].entries()) p.at(0, 0, 0, yaw, () => {
      const l = H - 0.14, z = H - 0.16;
      p.ink(GREEN, M.glass, { phase: LIT[(i + 3) % 7]! }).quad(-l, F0 + 1, z, l, F0 + 1, z, l, F1, z, -l, F1, z, [0, 0, 7, 0, 7, 3, 0, 3]);
      if (!near) return;
      p.ink(C.cream); for (let k = 0; k <= 3; k++) { const x = -l + (2 * l * k) / 3; p.box(x - 0.11, x + 0.11, F0 + 1, F1, z, z + 0.1, "bud"); }
      p.box(-H, H, F0 + 0.94, F0 + 1.1, z, z + 0.16, "b").box(-H, H, F1 - 0.2, F1 - 0.04, z, z + 0.14, "b");
    });
    const top = pitched(p, H, H, F1, 2.1, 0.6, SLATE, d, { stuff: M.roof, trim: C.cream, hip: H + 0.15 });
    p.ink(C.ink, M.iron).rod(0, top - 0.1, 0, 0, top + 1.7, 0, 0.07);
    if (!near) return;
    // A weather vane in the shape of the first engine that ran here.
    p.ink(C.mustard, M.iron); p.at(0, top + 1.55, 0, 0.5, () => {
      const k = 1.15, o: Pt[] = [[-1.3, 0.26], [1.12, 0.26], [1.12, 0.04], [1.56, 0.04], [1.24, 0.42], [1.16, 0.46], [1.16, 0.88], [1.0, 0.88], [1.0, 1.1], [1.13, 1.34], [0.67, 1.34], [0.8, 1.1], [0.8, 0.88], [0.4, 0.88], [0.36, 1.04], [0.2, 1.12], [0.04, 1.04], [0, 0.88], [-0.4, 0.88], [-0.4, 1.34], [-0.26, 1.34], [-0.26, 1.48], [-1.42, 1.48], [-1.42, 1.34], [-1.3, 1.34]];
      sheetCut(p, o.map(([x, y]): Pt => [x * k, y * k]), 0, 0.1);
      if (!fine) return;
      p.ink(C.ink, M.paint, { line: 0 }); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { const e = yaw ? -1 : 1, a = e * -1.1 * k, b = e * -0.62 * k; p.face(min(a, b), max(a, b), 0.92 * k, 1.24 * k, 0.07); });
      p.ink(paint("#a5631f"), M.iron); for (const [x, r] of [[-0.95, 0.27], [-0.32, 0.27], [0.31, 0.27], [0.86, 0.18]] as const) { disc(p, x * k, r * k, 0.05, r * k, 0.05, 9); p.at(0, 0, 0, PI, () => disc(p, -x * k, r * k, 0.05, r * k, 0.05, 9)); }
    });
    p.ink(C.stone, M.block).box(-H - 0.08, H + 0.08, 0, 1.0, -H, H + 0.08, "d");
    // Walkway for whoever cleans the windows.
    if (fine) { const y = F0, a = H + 0.38, f = H + 0.62; rail(p, -a, f, a, f, y, 0.95, C.cream, 1); rail(p, -a, -a, -a, f, y, 0.95, C.cream, 1); rail(p, a, f, a, -a, y, 0.95, C.cream, 1); }
    // Front: a green door with light over it, an arched window, and what the driving school hands out.
    doors(p, 1.55, FL, 1.9, 3.7, H, GREEN, C.cream, d, false);
    p.ink(GREEN, M.glass, { phase: 206 }).quad(0.6, 3.08, H + 0.04, 2.5, 3.08, H + 0.04, 2.5, 3.82, H + 0.04, 0.6, 3.82, H + 0.04, [0, 0, 3, 0, 3, 1, 0, 1]);
    p.ink(C.cream); for (const x of [1.08, 1.55, 2.02]) p.box(x - 0.035, x + 0.035, 3.08, 3.82, H + 0.04, H + 0.1, "bud");
    archWindow(p, "segment", -1.35, 1.7, 2.2, 2.0, 0.5, H, GREEN, C.cream, M.ring, d, 101);
    if (!fine) return;
    bed(p, -2.6, -0.1, H, H + 0.62, 1.0, 0.25, LAWN, d, C.bark);
    roadPlate(p, -2.45, 5.7, H + 0.02, 0.5, 0); roadPlate(p, -1.3, 5.72, H + 0.02, 0.5, 1); roadPlate(p, -0.15, 5.72, H + 0.02, 0.5, 2);
    // The red L that every learner hangs on the back of the car.
    p.ink(C.cream).box(1.0, 2.1, 5.15, 6.3, H, H + 0.08, "b").ink(C.red, M.paint, { line: 1 }).box(1.24, 1.44, 5.32, 6.12, H + 0.08, H + 0.11, "b").box(1.24, 1.86, 5.32, 5.52, H + 0.08, H + 0.11, "b");
    // Platform clock on an iron arm, facing up and down the street.
    p.ink(GREEN, M.iron).rod(2.9, 6.35, H, 2.9, 6.35, H + 1.7, 0.07).rod(2.9, 5.6, H, 2.9, 6.3, H + 1.0, 0.05);
    p.at(2.9, 0, H + 1.55, PI / 2, () => clockFace(p, 0, 5.62, -0.05, 0.6, 16.4, d, GREEN)); p.at(2.9, 0, H + 1.55, -PI / 2, () => clockFace(p, 0, 5.62, -0.05, 0.6, 16.4, d, GREEN));
    // Outside: the stair up to the box.
    onSide(p, -1, -H, 0, () => {
      const n = 13, x0 = -7.6, run = 0.55; p.ink(C.wood, M.plank);
      for (let i = 0; i < n; i++) p.box(x0 + i * run, x0 + (i + 1) * run + 0.08, (i + 1) * (F0 / n) - 0.1, (i + 1) * (F0 / n), 0.06, 0.86, "");
      p.ink(GREEN); for (const z of [0.86, 0.1]) p.rod(x0, 0.1, z, x0 + n * run, F0 - 0.1, z, 0.08); for (let i = 0; i < 5; i++) p.rod(x0 + 0.3 + i * 1.6, 0.4 + i * 1.64, 0.86, x0 + 0.3 + i * 1.6, 1.4 + i * 1.64, 0.86, 0.045); p.rod(x0 + 0.2, 1.25, 0.86, x0 + 0.3 + 6.4, 1.4 + 6.56, 0.86, 0.05);
      framed(p, 1.4, 2.0, 1.6, 2.2, 0, { trim: C.cream, wood: GREEN, phase: 31 });
    });
  }

  /** Coal and sand below, water above. */
  function store() {
    const [x, z] = W0.store;
    p.ink(DEEP, M.brick); block(p, W0.store); p.ink(C.cream, M.block); if (near) p.box(x - 3.35, x + 3.35, 3.1, 3.3, z - 2.55, z + 2.4, "d");
    p.ink(GREEN, M.iron); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(x + a * 1.7, 3.1, z + b * 1.5, x + a * 1.35, 7.6, z + b * 1.2, near ? 0.12 : 0.2);
    if (near) for (const b of [-1, 1]) p.rod(x - 1.6, 3.6, z + b * 1.45, x + 1.4, 7.2, z + b * 1.25, 0.05).rod(x + 1.6, 3.6, z + b * 1.45, x - 1.4, 7.2, z + b * 1.25, 0.05);
    p.ink(C.crimson, near ? M.ring : M.paint).lathe(near ? [[1.7, 7.5], [2.1, 7.6], [2.1, 8.2], [2.16, 8.26], [2.1, 8.32], [2.1, 9.7], [2.2, 9.78]] : [[2.1, 7.5], [2.1, 9.75]], x, 0, z, fine ? 14 : near ? 9 : 6, false);
    p.ink(ROOF, M.tin).lathe([[2.35, 9.74], [1.1, 10.5], [0.04, 10.95]], x, 0, z, fine ? 14 : near ? 9 : 6, false);
    if (!fine) return;
    onSide(p, -1, x - 3.2, z, () => { p.ink(C.ink, M.paint, { hollow: 0.5 }).face(-1.4, 1.4, 0.2, 2.3, 0.02).ink(C.bark, M.plank).box(-1.6, 1.6, 0, 1.0, 0, 0.12, "bd"); p.ink(C.ink, M.goods, { phase: 9 }).lathe([[1.3, 0], [0.8, 0.5], [0.02, 0.8]], 0, 0.9, -0.2, 9, true); });
    p.ink(C.cream, M.paint, { line: 1 }); p.at(x, 0, z, 0.9, () => p.flat(star(0, 8.9, 0.6, 8, 0.42), 2.14));
  }

  /** Arm up, lamp green: the road is clear. */
  function semaphore() {
    const [x, z, , , h] = W0.signal;
    p.ink(C.cream).box(x - 0.13, x + 0.13, 0, h, z - 0.13, z + 0.13, "d");
    p.ink(C.crimson).lathe([[0.2, h], [0.26, h + 0.2], [0.03, h + 1.1]], x, 0, z, near ? 6 : 4, false);
    const arm = (y: number, tilt: number, color: string, notch: boolean) => p.at(x, y, z, -PI / 2, () => {
      // Along the street the arm shows its broad side, whichever way you come from.
      const c = cos(tilt), q = sin(tilt), at = (u: number, v: number): Pt => [u * c - v * q, u * q + v * c], o = [at(0.1, -0.26), at(2.7, -0.3), ...(notch ? [at(2.5, 0)] : []), at(2.7, 0.3), at(0.1, 0.26)];
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { const f = (l: Pt[]) => (yaw ? l.map(([a, b]): Pt => [-a, b]).reverse() : l); p.ink(color).flat(f(o), 0.16); if (near) p.ink(notch ? C.ink : C.cream, M.paint, { line: 1 }).flat(f([at(1.9, -0.285), at(2.16, -0.29), at(2.16, 0.29), at(1.9, 0.285)]), 0.18); });
    });
    arm(10.9, 0.5, C.red, false); arm(8.7, 0.12, C.mustard, true);
    if (!near) return;
    p.ink(paint("#3fd08a"), M.lamp, { phase: 8, line: 1 }); for (const e of [-1, 1]) p.at(x, 10.55, z - 0.42, (e * PI) / 2, () => p.plate(circle(0, 0, 0.24, 9), 0, 0.2)); p.ink(C.ink, M.iron).box(x - 0.2, x + 0.2, 10.25, 10.85, z - 0.7, z - 0.1, "");
    p.ink(C.amber, M.lamp, { phase: 8, line: 1 }); for (const e of [-1, 1]) p.at(x, 8.35, z - 0.42, (e * PI) / 2, () => p.plate(circle(0, 0, 0.2, 9), 0, 0.2));
    p.ink(C.ink).box(x - 0.13, x + 0.13, 0.1, 1.5, z - 0.14, z + 0.14, "bd");
    if (fine) { p.ink(C.ink, M.iron, { line: 1 }); for (let i = 0; i < 13; i++) p.rod(x - 0.3, 2 + i * 0.75, z + 0.15, x + 0.3, 2 + i * 0.75, z + 0.15, 0.03); }
  }

  /* ---- the bays ---- */
  function inside() {
    const H = EAVE - 0.1;
    p.ink(C.bark); for (const z of [-5.6, -2.8, 0]) p.box(-2.87, 9.1, H - 0.42, H - 0.05, z - 0.13, z + 0.13, "ulr");
    bayLamps(p, d, H - 0.3, GREEN, 5.0);
    if (!fine) return;
    marked(p, d, C.mustard);
    tools(p, -2.3, 2.7, 2.1, 4.1, -7.58, paint("#e0c48e"), 3); shelfOf(p, -2.5, 2.9, 5.0, -7.58, 11);
    for (const [i, x] of [4.5, 5.9, 7.3, 8.6].entries()) upright(p, x, 4.7, -7.3, 0, 0.62, [C.steel, C.brass, C.cream][i % 3]!, 10, false);
    shelfOf(p, 3.8, 9.0, 3.5, -7.58, 5);
    // On the wall to the left: coats, a ladder and the map of the driving test.
    p.at(-2.86, 0, -2.4, PI / 2, () => { streetMap(); for (let i = 0; i < 3; i++) roadPlate(p, 2.4 + i * 0.95, 3.4, 0.02, 0.4, i + 1); });
    chest(p, 4.3, -6.6, 0.1, C.crimson, d);
    person(p, out, 4.25, FL, 1.5, 0.25, 41, 4, "worker"); person(p, out, 3.6, FL, -4.6, 0.9, 42, 7, "worker");
  }

  function streetMap() {
    p.ink(C.bark).box(-1.4, 1.5, 2.3, 4.4, 0, 0.07, "b").ink(paint("#e9d6a4"), M.paint, { glow: 0.5 }).face(-1.3, 1.4, 2.4, 4.3, 0.08);
    const tint = ["#c98a4b", "#a9683f", "#8a8f4a", "#c98a4b", "#5b8f8d", "#b9784a", "#8a8f4a", "#a9683f", "#c98a4b", "#b9784a", "#c98a4b", "#8a8f4a"];
    const xs = [-1.24, -0.62, 0.02, 0.86, 1.34], ys = [2.46, 3.0, 3.72, 4.24];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) p.ink(paint(tint[j * 4 + i]!), M.paint, { line: 1, glow: 0.5 }).face(xs[i]! + 0.05, xs[i + 1]! - 0.05, ys[j]! + 0.05, ys[j + 1]! - 0.05, 0.09);
    p.ink(C.red, M.paint, { line: 0, glow: 0.5 }).face(-1.24, 0.05, 2.97, 3.03, 0.1).face(-0.01, 0.05, 3.0, 3.75, 0.1).face(0.02, 0.9, 3.69, 3.75, 0.1).face(0.83, 0.89, 3.72, 4.2, 0.1); disc(p, 0.86, 4.16, 0.1, 0.1, 0.04, 8);
  }
  /** Painted tin trunks and a bedroll. Someone has come by train to fetch a car. */
  function luggage() {
    p.at(8.95, FL, 4.0, -0.22, () => {
      const trunk = (x0: number, x1: number, y0: number, y1: number, d0: number, color: string) => { p.ink(color, M.iron).box(x0, x1, y0, y1, -d0, d0, "d"); p.ink(C.brass, M.iron, { line: 1 }).box(x0 - 0.02, x1 + 0.02, y1 - 0.16, y1 - 0.11, -d0 - 0.02, d0 + 0.02, "ud"); for (const x of [x0 + 0.16, x1 - 0.24]) p.box(x, x + 0.08, y0, y1, d0, d0 + 0.02, "bud"); p.box((x0 + x1) / 2 - 0.09, (x0 + x1) / 2 + 0.09, y1 - 0.26, y1 - 0.04, d0, d0 + 0.04, "b"); };
      trunk(-0.72, 0.7, 0, 0.62, 0.42, C.crimson); trunk(-0.5, 0.56, 0.62, 1.04, 0.32, C.teal);
      p.ink(C.cream, M.cloth, { phase: 1 }); tube(p, [-0.46, 1.24, 0], [0.5, 1.24, 0], 0.2, 0.2, 9, true); p.ink(C.bark); for (const x of [-0.24, 0.26]) tube(p, [x - 0.03, 1.24, 0], [x + 0.03, 1.24, 0], 0.215, 0.215, 9, false);
    });
  }
  function forecourt() {
    const [bx, bz] = W0.bench;
    // A bench for those who wait, the cat that belongs to it, and somebody's first lesson.
    if (fine) {
      p.ink(GREEN, M.plank).box(bx - 1.5, bx + 1.5, 0.66, 0.78, bz - 0.36, bz + 0.36, "").box(bx - 1.5, bx + 1.5, 1.0, 1.6, bz - 0.44, bz - 0.34, ""); p.ink(C.ink, M.iron); for (const e of [-1.2, 1.2]) p.rod(bx + e, FL, bz + 0.3, bx + e, 0.7, bz + 0.3, 0.06).rod(bx + e, FL, bz - 0.3, bx + e, 1.6, bz - 0.42, 0.06);
      cat(p, bx - 1.0, 0.78, bz, 0.5, paint("#d98a3f")); person(p, out, bx + 0.5, FL, bz + 0.05, 0.1, 71, 1, "elder");
      person(p, out, -4.0, FL, 4.25, 0.9, 72, 2, "sadri"); person(p, out, -2.9, FL, 4.3, -1.0, 74, 3, "youth");
    }
    topiary(p, -8.95, 3.95, 1.5, C.clay, d, false, LAWN); topiary(p, -3.55, 3.7, 1.9, C.clay, d, true, LAWN); topiary(p, 9.95, 3.6, 1.9, C.clay, d, true, LAWN);
    if (near) bed(p, 9.72, 10.45, -8, 2.6, 0, 1.0, LAWN, d, C.cream);
    p.shine(-5, FL, 5, 8, 0.8, 1).shine(0.4, FL, 5.2, 8, 0.7, 1).shine(6.6, FL, 5, 8, 0.7, 1);
    if (fine) { luggage(); neon(p, [[-9.4, 6.96, 3.95], [-3.4, 6.96, 3.95]], C.glow, 0.04); }
  }
};
