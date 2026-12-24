import { chhatri } from "../house";
import { C, CLOTH, M, PI, abs, archWindow, around, ball, bed, board, box, canopy, circle, clockFace, cos, disc2, doors, flag, floor, framed, heap, hole, hood, hypot, lantern, max, paved, person, pitched, postLamp, rail, reveal, round, seen, sin, spread, stall, steps, wall, type Draw, type Look, type Matter, type Pt } from "./kit";

/**
 * Northstar General Hospital, 1912: red brick behind white arcades, a portico an ambulance
 * can drive through and a clock under a copper dome. Two ward wings hold a garden with one
 * great tree. Behind them stands the new block of 1968, with a landing pad on its roof.
 */
const WHITE = seen("#f8efdf"), LIME = seen("#eadcc2"), CEIL = seen("#fff3da"), BRICK = C.brick, TIN = seen("#3d6b66"), BLUE = seen("#2458a6"), CREAM = seen("#e9d9b8"), SETT = seen("#a08d83"), GRASS = seen("#7f8c3f"), RED = seen("#c8322f"), CLEAN = seen("#fdf6e6"), DUSK = seen("#6d5a55");
/** Middle of the plot, the three floors, the depth and the bay of the verandahs. */
const MX = 1.75, F0 = 0.9, F1 = 5.8, F2 = 10.3, TOP = 14.4, DEEP = 3.8, B = 3.75;
/** Where the great tree stands (the layout plants it). */
const TREE = [-7.7, 33.8] as const;
/** Windows with these numbers are always lit after dark. */
const lit = (k: number) => [31, 66, 101, 7, 136, 171, 206, 12, 241][abs(k) % 9]!;
/** These numbers dress someone in a white tunic, in surgeon's green, or in a white suit. */
const NURSE = [26, 94, 99, 124, 257, 288, 308, 437, 561, 567, 749, 811, 829, 889], GREEN = [11, 111, 144, 239, 271, 300], DOCTOR = [6, 8, 12, 35, 37, 58, 59, 68, 91, 92];

export const hospital: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, kiosk = { wall: WHITE, trim: fine ? WHITE : DUSK };
  p.at(MX, 0, 0, 0, () => {
    ground();
    oldBlock();
    portico();
    turret();
    wing(-1);
    wing(1);
    newBlock();
    fences();
    emergency();
    pharmacy();
    if (!near) return;
    garden();
    yards();
    life();
  });

  /* ---- the plot ---- */
  function ground() {
    p.ink(C.pave, M.paving); spread(p, -38.2, 38.2, -57, 57, 0.04);
    // Drives of worn setts: two gates, one ring, and a bay of their own for the ambulances.
    p.ink(SETT, M.paving); spread(p, -19.6, 19.6, 5, 47, 0.06, 20); for (const e of [-1, 1]) p.slab(e * 15.6 - 4, e * 15.6 + 4, 47, 57, 0.06); spread(p, 24, 36.2, 30.2, 57, 0.06, 20);
    p.ink(GRASS, M.lawn, { phase: 1 }); paved(p, circle(0, 32.4, 12, near ? 28 : 12), 0.09);
    if (!near) return;
    p.ink(C.sand, M.paving).slab(-1.4, 1.4, 20, 47, 0.11);
    // Black and white kerbs, with a gap where the path crosses.
    p.ink(CLEAN, M.kerb, { phase: 1 }); for (const e of [0, 1]) p.lathe([[12.4, 0], [12.4, 0.34], [12, 0.34], [12, 0.08]], 0, 0, 32.4, fine ? 15 : 9, false, 0.12 + e * PI, PI - 0.24);
    for (const e of [-1, 1]) kerb(e * 19.6, e > 0 ? 47 : 16.4, e * 19.6, e > 0 ? 16.4 : 47);
    kerb(24, 30.4, 24, 47); kerb(24, 47, 24, 30.4);
    // White lines and a blue square with an H where the ambulances stand.
    p.ink(CLEAN, M.mark); for (const x of [24.6, 30.1, 35.6]) p.slab(x - 0.1, x + 0.1, 42, 50, 0.08); flatH(27.3, 53.4, 1.7, 0.075);
  }
  /** A kerb between two points; the pattern runs along it. Its face looks to the right of the walk from a to b. */
  function kerb(ax: number, az: number, bx: number, bz: number) {
    const l = hypot(bx - ax, bz - az), n = Math.ceil(l / 17);
    p.ink(CLEAN, M.kerb, { phase: 1 });
    p.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { for (let i = 0; i < n; i++) { const a = -l / 2 + (l * i) / n, b = a + l / n; p.quad(a, 0, 0.2, b, 0, 0.2, b, 0.26, 0.2, a, 0.26, 0.2, [a, 0, b, 0, b, 1, a, 1]).quad(a, 0.26, 0.2, b, 0.26, 0.2, b, 0.26, -0.2, a, 0.26, -0.2, [a, 0, b, 0, b, 1, a, 1]); } });
  }
  /** The white H on blue, laid on the ground or on the roof. */
  function flatH(x: number, z: number, r: number, y: number, disc = false) {
    p.ink(BLUE); if (disc) paved(p, circle(x, z, r * 1.5, fine ? 24 : 10), y); else p.slab(x - r, x + r, z - r, z + r, y);
    const k = disc ? 1.15 : 1;
    p.ink(CLEAN); for (const e of [-1, 1]) p.slab(x + e * r * 0.42 * k - r * 0.14, x + e * r * 0.42 * k + r * 0.14, z - r * 0.7 * k, z + r * 0.7 * k, y + 0.02);
    p.slab(x - r * 0.42 * k + r * 0.14, x + r * 0.42 * k - r * 0.14, z - r * 0.14, z + r * 0.14, y + 0.02);
  }
  /** The same sign standing up: a blue disc in a white ring. */
  function roundel(x: number, y: number, z: number, r: number) {
    const n = fine ? 18 : near ? 15 : 8;
    p.ink(CLEAN, M.paint, { glow: 0.42 }); if (near) p.plate(circle(x, y, r * 1.14, n), z, z + 0.14); else p.flat(circle(x, y, r * 1.14, n), z + 0.14);
    p.ink(BLUE, M.paint, { glow: 0.5 }).flat(circle(x, y, r, n), z + 0.2);
    p.ink(CLEAN, M.paint, { glow: 0.72 }); for (const e of [-1, 1]) p.face(x + e * r * 0.38 - r * 0.13, x + e * r * 0.38 + r * 0.13, y - r * 0.58, y + r * 0.58, z + 0.225);
    p.face(x - r * 0.25, x + r * 0.25, y - r * 0.13, y + r * 0.13, z + 0.225);
  }

  /* ---- walls that repeat ---- */
  /** A wall with windows drawn on it, in pieces short enough to follow the city. */
  function drawn(x0: number, x1: number, y0: number, y1: number, z: number, cols: number, rows: number, paint: string, stuff: Matter, phase: number) {
    const w = (x1 - x0) / cols, k = max(1, floor(17 / w));
    p.ink(paint, stuff, { phase });
    for (let c = 0; c < cols; c += k) { const n = Math.min(k, cols - c), a = x0 + c * w, b = a + n * w; p.quad(a, y0, z, b, y0, z, b, y1, z, a, y1, z, [c, 0, c + n, 0, c + n, rows, c, rows]); }
  }
  /** One floor of a verandah, n arches wide. White arches in front, brick with doors and windows in their shade. */
  function verandah(n: number, y: number, h: number, arch: "round" | "point" | "segment", seed: number, way = -1) {
    const H = (n * B) / 2, bay = (i: number) => -H + (i + 0.5) * B, [w, spring, rise] = arch === "round" ? [2.75, 2.5, 1.45] : arch === "point" ? [2.7, 2.15, 1.55] : [3.15, 2.7, 0.55];
    p.at(0, y, 0, 0, () => {
      if (!near) return drawn(-H, H, 0, h, DEEP, n, 1, WHITE, M.panesPlaster, (arch === "round" ? 1 : arch === "point" ? 0 : 3) + ((seed % 20) << 3));
      const holes = Array.from({ length: n }, (_, i) => hole(arch, bay(i), w, 0, spring, rise, fine ? (arch === "round" ? 5 : arch === "point" ? 4 : 2) : arch === "point" ? 2 : 1));
      p.ink(BRICK, M.brick).face(-H, H, 0, h, 0);
      p.ink(WHITE, M.plaster, { phase: 121 }); wall(p, -H, H, 0, h, holes, DEEP);
      // The back of the arches is what throws their shadow on the brick.
      if (fine) p.ink(LIME, M.plaster, { phase: 122 }).at(0, 0, DEEP - 0.5, PI, () => wall(p, -H, H, 0, h - 0.3, holes, 0));
      p.ink(WHITE, M.plaster, { phase: 123, hollow: 0.06 }); for (const g of holes) reveal(p, g, DEEP - 0.5, DEEP, false);
      p.ink(C.sand, M.paving).slab(-H, H, 0, DEEP, 0.02); p.ink(CEIL, M.paint, { glow: 0.14 }).slab(-H, H, 0, DEEP - 0.5, h - 0.3, true);
      p.ink(WHITE).box(-H, H, h - 0.34, h - 0.02, DEEP, DEEP + 0.24, "b");
      for (let i = 0; i < n; i++) {
        const x = bay(i), k = (i * 5 + seed * 3) % 8, open = i === way;
        if (!fine) { p.ink(C.deep, M.glass, { phase: lit(k + i) }).quad(x - 0.75, 0.9, 0.04, x + 0.75, 0.9, 0.04, x + 0.75, 3.2, 0.04, x - 0.75, 3.2, 0.04, [0, 0, 2, 0, 2, 3, 0, 3]); if (!open) p.ink(WHITE, M.jali, { phase: 30 }).face(x - w / 2, x + w / 2, 0.06, 1.05, DEEP - 0.12); continue; }
        if (k % 4 === 1 || open) doors(p, x, 0, 1.9, 3.35, 0, k > 4 ? TIN : C.teal, WHITE, 1, k !== 5);
        else sash(x, 0.95, 1.5, 2.35, lit(k + i), k % 4 === 2);
        // A foot, a collar and a tile for every pier, and a pierced rail between them.
        p.ink(WHITE, M.block); if (y < 2) p.box(x + w / 2 - 0.07, x + B - w / 2 + 0.07, 0, 0.42, DEEP, DEEP + 0.09, "bd"); p.box(x + w / 2 - 0.07, x + B - w / 2 + 0.07, spring - 0.16, spring + 0.04, DEEP, DEEP + 0.1, "b");
        if (arch !== "segment" && i < n - 1) p.ink(i % 2 ? BLUE : C.teal, M.paint, { line: 1 }).flat(petals(x + B / 2, spring + 0.98, 0.34), DEEP + 0.02);
        if (!open) { p.ink(WHITE, M.jali, { phase: 30 }).box(x - w / 2, x + w / 2, 0.06, 0.98, DEEP - 0.32, DEEP - 0.18, "lrud"); p.ink(WHITE).box(x - w / 2, x + w / 2, 0.98, 1.12, DEEP - 0.4, DEEP - 0.1, "lr"); }
        // Bamboo blinds, let down as far as somebody liked.
        if (k === 3 || k === 6) { const low = spring + rise * 0.5 - (k === 3 ? 0.9 : 1.6); p.ink(C.hay, M.slat).box(x - w / 2 + 0.05, x + w / 2 - 0.05, low, spring + rise, DEEP - 0.62, DEEP - 0.56, "ulr"); p.ink(C.pale).rod(x - w / 2 + 0.05, low, DEEP - 0.59, x + w / 2 - 0.05, low, DEEP - 0.59, 0.09); }
        if (i % 2) bulb(x - B / 2, h - 1.3, 1.7, 1);
      }
    });
    for (let i = 0; i < n; i += near ? 2 : 4) p.shine(bay(i) + B / 2, y, 2, 7.4, y > 8 ? 0.7 : 0.85, 0);
  }
  /** A sash window in a white frame, with or without its green shutters. */
  function sash(x: number, y: number, w: number, h: number, phase: number, shut = false, z = 0) {
    p.ink(WHITE).box(x - w / 2 - 0.15, x + w / 2 + 0.15, y - 0.12, y + h + 0.16, z, z + 0.1, "b").box(x - w / 2 - 0.26, x + w / 2 + 0.26, y - 0.2, y - 0.04, z, z + 0.24, "bd");
    p.ink(TIN, M.glass, { phase }).quad(x - w / 2, y, z + 0.115, x + w / 2, y, z + 0.115, x + w / 2, y + h, z + 0.115, x - w / 2, y + h, z + 0.115, [0, 0, 2, 0, 2, 3, 0, 3]);
    if (shut) { p.ink(C.teal, M.slat); for (const e of [-1, 1]) { const a = x + e * (w / 2 + 0.15); p.box(e < 0 ? a - w * 0.46 : a, e < 0 ? a : a + w * 0.46, y, y + h, z + 0.02, z + 0.12, "bud"); } }
  }
  /** A lamp on a rod. */
  function bulb(x: number, y: number, z: number, drop: number, r = 0.24) { p.ink(C.ink, M.iron, { line: 1 }).rod(x, y + r, z, x, y + drop, z, 0.03); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[r * 0.2, -r * 1.3], [r, -r * 0.1], [r * 0.7, r * 0.8], [r * 0.2, r]], x, y, z, 5, true); }
  function petals(x: number, y: number, r: number): Pt[] { return Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * 2 * PI, k = i % 2 ? 0.56 : 1; return [x + cos(a) * r * k, y + sin(a) * r * k]; }); }
  /** A parapet of pierced brick between white posts, from x0 to x1. */
  function parapet(x0: number, x1: number, y: number, z: number, n: number, best = false) {
    p.ink(BRICK, M.jali, { phase: 24 }).box(x0, x1, y, y + 1.05, z - 0.16, z, near ? "dlr" : "bdlr"); if (!near) return;
    p.ink(WHITE).box(x0, x1, y + 1.05, y + 1.22, z - 0.26, z + 0.1, "lr");
    if (best || fine) for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; p.ink(WHITE, M.block).box(x - 0.24, x + 0.24, y, y + 1.4, z - 0.32, z + 0.14, "d"); if (fine && best) p.ink(WHITE).lathe([[0.12, 0], [0.27, 0.24], [0.03, 0.8]], x, y + 1.4, z - 0.09, 5, true); }
  }

  /* ---- 1912 ---- */
  function oldBlock() {
    const W = 29.4, Z = -15;
    p.ink(C.stone, M.block).box(-W, W, 0, F0, Z - 0.2, DEEP + 0.3, near ? "db" : "udb");
    for (const e of [-1, 1]) {
      p.at(e * 16.1, 0, 0, 0, () => { verandah(4, F0, F1 - F0, "round", 5 + e); verandah(4, F1, F2 - F1, "point", 9 + e); verandah(4, F2, TOP - F2, "segment", 13 + e); });
      // Where the verandah meets the wing.
      if (near) p.ink(BRICK, M.brick).at(e * 23.6, 0, DEEP / 2, -e * (PI / 2), () => p.face(-DEEP / 2, DEEP / 2, F0, TOP, 0));
      // Brick ends with a small dome each.
      p.at(e * 26.5, 0, 0, 0, () => {
        p.ink(BRICK, M.brick).face(-2.9, 2.9, F2, TOP + 1.2, DEEP + 0.5); p.at(-e * 2.9, 0, 2.1, -e * (PI / 2), () => p.face(-2.2, 2.2, TOP - 0.1, TOP + 1.2, 0));
        p.ink(WHITE, M.block).box(-3.2, 3.2, TOP + 1.1, TOP + 1.5, -2, DEEP + 0.8, near ? "" : "db");
        if (near) { for (const x of [-2.65, 2.65]) p.box(x - 0.26, x + 0.26, F2, TOP + 1.1, DEEP + 0.5, DEEP + 0.62, "bud"); archWindow(p, "round", 0, F2 + 1.2, 1.7, 1.6, 0.85, DEEP + 0.5, TIN, WHITE, M.block, d, 101); }
        chhatri(p, 0, TOP + 1.5, 1, 1.75, kiosk, C.copper, d, 4); if (near && !fine) posts(4, 1.62, TOP + 1.5, 3, 1);
      });
      p.at(e * W, 0, (Z + DEEP) / 2, e * (PI / 2), () => { drawn(-9.4, 9.4, F0, TOP, 0, 5, 3, BRICK, M.panes, 1 + (30 << 3)); if (near) p.ink(WHITE, M.block).box(-9.6, 9.6, F1 - 0.2, F1, 0, 0.2, "b").box(-9.6, 9.6, F2 - 0.2, F2, 0, 0.2, "b"); p.ink(WHITE).box(-9.6, 9.6, TOP - 0.2, TOP + 0.2, 0, 0.45, "b"); parapet(-9.4, 9.4, TOP + 0.1, 0, 4); });
      p.ink(WHITE).box(e > 0 ? 8.6 : -23.6, e > 0 ? 23.6 : -8.6, TOP - 0.05, TOP + 0.3, DEEP - 0.4, DEEP + 0.62, "b"); parapet(e > 0 ? 8.9 : -23.6, e > 0 ? 23.6 : -8.9, TOP + 0.3, DEEP + 0.1, 4, true);
    }
    p.at(0, 0, Z, PI, () => { drawn(-W, W, F0, TOP, 0, 15, 3, BRICK, M.panes, 1 + (17 << 3)); if (near) { p.ink(WHITE).box(-W, W, TOP - 0.2, TOP + 0.2, 0, 0.45, "b"); parapet(-W, W, TOP + 0.1, 0, 8); } });
    p.ink(C.roofing, M.roof).slab(-W, W, Z, DEEP, TOP + 0.04);
    if (!near) return;
    // On the roof: tanks, and a line of sheets that never gets shorter.
    for (const [x, z] of [[-18, -11], [-14.6, -11.4], [17.5, -11]] as const) p.ink(C.steel).lathe([[1.2, 0.5], [1.2, 2.2], [0.3, 2.7]], x, TOP, z, fine ? 10 : 6, true);
  }

  /** Room for one ambulance on its way through, with the great door behind it. */
  function portico() {
    const W = 8.6, Z = 15.4, H = 6.3, mid = (DEEP + Z) / 2, half = (Z - DEEP) / 2, n = fine ? 7 : 3;
    const front = [hole("round", -5.55, 3.4, 0, 3.4, 1.7, n), hole("round", 0, 5.3, 0, 3.2, 2.5, n), hole("round", 5.55, 3.4, 0, 3.4, 1.7, n)], way = hole("round", 0, 8.2, 0, 3.1, 2.6, n);
    // The name of the house, carried on four columns.
    p.ink(BRICK, M.brick).box(-W, W, H + 0.6, H + 2.75, DEEP, Z + 0.86, "bud"); p.ink(WHITE).box(-W - 0.7, W + 0.7, H + 2.75, H + 3.1, DEEP, Z + 1.55, "b").box(-W - 0.2, W + 0.2, H - 0.02, H + 0.62, DEEP, Z + 1.1, "bdu");
    if (near) p.at(0, 0, Z + 0.8, PI, () => p.face(-W, W, H, H + 2.7, 0));
    board(p, out, "hospital", 0, H + 1.68, Z + 0.86, 13.6, C.brass, 0.12);
    p.shine(0, 0, mid, 13, 1.15, 1); p.shine(0, 0, Z + 5, 10, 0.8, 1);
    if (!near) { p.ink(BRICK, M.brick).box(-W, W, 0, H, DEEP, Z, "bud"); p.ink(C.bark, M.paint, { hollow: 0.6 }); for (const g of front) p.face(g.x - g.w / 2, g.x + g.w / 2, 0, 4.8, Z + 0.05); for (const e of [-1, 1]) p.at(e * W, 0, mid, e * (PI / 2), () => p.face(-4, 4, 0, 5, 0.05)); return bays(); }
    p.ink(BRICK, M.brick); wall(p, -W, W, 0, H, front, Z); p.at(0, 0, Z - 0.8, PI, () => wall(p, -W, W, 0, H, front, 0));
    for (const e of [-1, 1]) p.at(e * W, 0, mid, e * (PI / 2), () => { p.ink(BRICK, M.brick); wall(p, -half, half, 0, H, [way], 0); p.at(0, 0, -0.8, PI, () => wall(p, -half, half, 0, H, [way], 0)); reveal(p.ink(LIME, M.plaster, { phase: 121 }), way, -0.8, 0, false); hood(p.ink(WHITE, M.block), way, 0.4, 0, 0.16, 3.1, fine); });
    p.ink(LIME, M.plaster, { phase: 121 }); for (const g of front) reveal(p, g, Z - 0.8, Z, false); p.ink(WHITE, M.block); for (const g of front) hood(p, g, 0.34, Z, Z + 0.15, 0, fine);
    if (fine) for (const g of front) { const top = Math.max(...g.head.map((q) => q[1])); p.ink(WHITE, M.block).plate([[g.x - 0.2, top - 0.1], [g.x + 0.2, top - 0.1], [g.x + 0.32, top + 0.62], [g.x - 0.32, top + 0.62]], Z + 0.1, Z + 0.34); }
    // Columns on blocks of stone.
    for (const x of [-7.95, -3.25, 3.25, 7.95]) { p.ink(C.stone, M.block); box(p, x, 0, Z + 0.5, 1.15, 1, 1.15); p.ink(WHITE); box(p, x, 1, Z + 0.5, 1, 0.2, 1); box(p, x, H - 0.24, Z + 0.5, 1.06, 0.24, 1.06, "u"); p.lathe(fine ? [[0.5, 1.2], [0.4, 1.42], [0.34, H - 0.86], [0.42, H - 0.8], [0.35, H - 0.68], [0.5, H - 0.24]] : [[0.42, 1.2], [0.35, H - 0.6], [0.46, H - 0.24]], x, 0, Z + 0.5, fine ? 10 : 6, true); }
    // Ceiling, beams and one big lamp over the drive.
    p.ink(CEIL, M.paint, { glow: 0.2 }).slab(-W, W, 0, Z, H - 0.04, true).slab(-W - 0.2, W + 0.2, Z, Z + 1.1, H - 0.03, true); p.ink(WHITE); for (const x of [-3.25, 3.25]) p.box(x - 0.2, x + 0.2, H - 0.4, H - 0.04, 0, Z - 0.8, "ufb"); p.box(-W, W, H - 0.55, H - 0.04, DEEP - 0.1, DEEP + 0.35, "u");
    if (fine) { lantern(p, 0, H - 2.15, mid, 1.7, C.glow, 1); for (let i = 0; i < 20; i++) { const x = -W - 0.2 + (i + 0.5) * ((2 * W + 0.4) / 20); p.ink(WHITE).box(x - 0.18, x + 0.18, H + 2.42, H + 2.75, Z + 0.86, Z + 1.3, "bu"); } }
    steps(p, -7.2, 7.2, DEEP + 0.3, 0, F0, WHITE, M.block, 0.5);
    entrance();
    // The balcony over the drive.
    p.ink(C.sand, M.paving).slab(-W - 0.1, W + 0.1, DEEP + 0.4, Z + 0.9, H + 3.12);
    for (const [ax, az, bx, bz] of [[-W, Z + 0.9, W, Z + 0.9], [W, Z + 0.9, W, DEEP + 0.5], [-W, DEEP + 0.5, -W, Z + 0.9]] as const) rail(p, ax, az, bx, bz, H + 3.1, 1.05, WHITE, d, "jali");
    for (const x of [-W, W]) { p.ink(WHITE, M.block); box(p, x, H + 3.1, Z + 0.9, 0.66, 1.5, 0.66); p.ink(C.brass, M.iron); box(p, x, H + 4.6, Z + 0.9, 0.3, 0.2, 0.3); p.ink(C.glow, M.lamp, { phase: 9 }); if (fine) ball(p, x, H + 5.1, Z + 0.9, 0.36, 0.4, 7); else p.lathe([[0.04, H + 4.7], [0.36, H + 5.1], [0.04, H + 5.5]], x, 0, Z + 0.9, 5, true); }
    if (fine) for (const x of [-7.4, -5.9, 5.9, 7.4]) { p.ink(C.clay).lathe([[0.3, 0], [0.42, 0.56], [0.34, 0.52]], x, H + 3.12, Z + 0.2, 7, false); p.ink(C.leaf, M.leaf).lathe([[0.3, 0.5], [0.62, 0.9], [0.5, 1.36], [0.05, 1.62]], x, H + 3.12, Z + 0.2, 7, false, x); }
    bays();
  }
  /** What rises behind the balcony: three tall windows and a pediment with the sign of the house. */
  function bays() {
    const z = DEEP + 0.4, W = 8.6;
    p.ink(BRICK, M.brick).face(-W, W, 9.4, TOP + 0.4, z); for (const e of [-1, 1]) p.at(e * W, 0, z - 0.7, e * (PI / 2), () => p.face(-0.7, 0.7, 9.4, TOP + 0.4, 0));
    p.ink(WHITE).box(-W - 0.6, W + 0.6, TOP - 0.1, TOP + 0.55, z - 1, z + 0.62, "b");
    if (near) {
      p.ink(WHITE, M.block); for (const x of [-8.1, -3.05, 3.05, 8.1]) p.box(x - 0.42, x + 0.42, 9.4, TOP - 0.1, z, z + 0.2, "bd");
      for (const [i, x] of [-5.6, 0, 5.6].entries()) archWindow(p, "round", x, 9.9, i === 1 ? 3 : 2.5, 2.1, i === 1 ? 1.5 : 1.25, z, TIN, WHITE, M.block, d, [66, 31, 101][i]!);
    }
    p.at(0, 0, -2, PI / 2, () => pitched(p, 6.4, 8.8, TOP + 0.5, 4.5, 0.6, TIN, d, { gable: [BRICK, M.brick], trim: WHITE }));
    roundel(0, TOP + 2.15, z + 0.02, 1.2);
    // Laurels either side of the sign.
    if (fine) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.36, x = e * cos(a) * 1.95, y = TOP + 2.15 + sin(a) * 1.75; p.ink(WHITE, M.paint, { line: 1 }).flat(e > 0 ? [[x - 0.12, y - 0.26], [x + 0.2, y], [x + 0.04, y + 0.3], [x - 0.12, y + 0.06]] : [[x + 0.12, y - 0.26], [x + 0.12, y + 0.06], [x - 0.04, y + 0.3], [x - 0.2, y]], z + 0.1); }
  }
  /** The door is open at all hours, and you look into the hall. */
  function entrance() {
    const g = hole("round", 0, 4.4, F0, F0 + 2.6, 1.6, fine ? 6 : 3), side = [-5.6, 5.6].map((x) => hole("round", x, 2.2, F0 + 0.9, F0 + 2.9, 1.1, fine ? 5 : 2));
    p.ink(BRICK, M.brick); wall(p, -8.6, 8.6, F0, 6.3, [side[0]!, g, side[1]!], 0); p.ink(C.sand, M.paving).slab(-8.6, 8.6, 0, DEEP + 0.3, F0 + 0.02);
    p.ink(WHITE, M.block); for (const h of [g, ...side]) hood(p, h, 0.3, 0, 0.16, h === g ? 2.6 : 2, fine); reveal(p.ink(WHITE), g, -0.5, 0, false);
    for (const x of [-5.6, 5.6]) p.ink(TIN, M.glass, { phase: x > 0 ? 31 : 171 }).quad(x - 1.1, F0 + 0.9, -0.12, x + 1.1, F0 + 0.9, -0.12, x + 1.1, F0 + 4.05, -0.12, x - 1.1, F0 + 4.05, -0.12, [0, 0, 2, 0, 2, 4, 0, 4]);
    // The hall: cream walls over a green dado, a chequered floor and a desk.
    p.at(0, F0, -3.6, 0, () => {
      p.ink(seen("#f0d9a6"), M.paint, { glow: 0.35 }).face(-3.4, 3.4, 1.3, 5, 0); p.ink(C.copper, M.paint, { glow: 0.2 }).face(-3.4, 3.4, 0, 1.3, 0.01);
      p.ink(seen("#e2c48c"), M.paint, { glow: 0.24 }).quad(-3.4, 0, 3.1, -3.4, 0, 0, -3.4, 5, 0, -3.4, 5, 3.1).quad(3.4, 0, 0, 3.4, 0, 3.1, 3.4, 5, 3.1, 3.4, 5, 0); p.ink(CEIL, M.paint, { glow: 0.4 }).slab(-3.4, 3.4, 0, 3.1, 5, true);
      p.ink(WHITE).slab(-3.4, 3.4, 0, 3.6, 0.01); if (!fine) return;
      p.ink(C.ink); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) p.slab(-3 + i * 1.2, -1.8 + i * 1.2, j * 0.72, j * 0.72 + 0.72, 0.03);
      p.ink(C.wood, M.plank).box(-1.6, 1.6, 0, 1.15, 0.9, 1.7, "db"); p.ink(WHITE).box(-1.7, 1.7, 1.15, 1.26, 0.8, 1.8, ""); p.at(0, 3.5, 0, 0, () => clockFace(p, 0, 0, 0, 0.5, 4.4, 1, C.bark));
      for (const x of [-2.3, 2.3]) { p.ink(C.bark).face(x - 0.6, x + 0.6, 1.9, 3.3, 0.04); p.ink(x < 0 ? C.cream : BLUE).face(x - 0.52, x + 0.52, 1.98, 3.22, 0.06); }
      person(p, out, 0.3, 0, 0.5, 0, NURSE[0]!, 7, "dupatta"); lantern(p, 0, 3.6, 1.6, 0.8, C.glow, 0.6);
    });
  }

  /** Slim white posts round a kiosk, for the middle distance. */
  function posts(n: number, r: number, y: number, h: number, z: number) { p.ink(WHITE); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI; p.lathe([[0.2, 0], [0.2, h]], sin(a) * r, y, z + cos(a) * r, 3, false, a); } }
  /** Brick, then a clock to each side, then open arches with the old bell and a copper dome. */
  function turret() {
    p.at(0, 0, -5, 0, () => {
      const y1 = 20.8, y2 = 25.9;
      around(p, 3.7, 3.7, (w, z, i) => {
        p.ink(BRICK, M.brick).face(-w, w, TOP, y1, z); p.ink(WHITE).box(-w - 0.4, w + 0.4, y1 - 0.35, y1 + 0.15, z - 0.5, z + 0.45, "b"); if (!near) return;
        p.ink(WHITE, M.block); for (const e of [-1, 1]) p.box(e * (w - 0.35) - 0.36, e * (w - 0.35) + 0.36, TOP, y1 - 0.35, z, z + 0.14, "bud");
        if (i !== 2) for (const x of fine ? [-1.1, 1.1] : [0]) { archWindow(p, "round", x, 16.9, 1.3, 1.7, 0.65, z, C.bark, WHITE, M.block, fine ? 1 : 0, i ? 136 : 66); if (fine) p.ink(TIN, M.slat).face(x - 0.56, x + 0.56, 17, 18.7, z + 0.06); }
      });
      around(p, 3.25, 3.25, (w, z, i) => {
        p.ink(WHITE, M.plaster, { phase: 122 }).face(-w, w, y1, y2, z); if (near ? i !== 2 : !i) clockFace(p, 0, 23.3, z, 1.8, 4.4, i === 1 && fine ? 1 : d, BLUE); else if (!near && i !== 2) p.ink(seen("#f7e3b4"), M.paint, { glow: 0.5 }).flat(circle(0, 23.3, 1.8, 8), z + 0.1); p.ink(WHITE).box(-w - 0.55, w + 0.55, y2 - 0.3, y2 + 0.15, z - 0.6, z + 0.6, "b"); if (!near) return;
        p.ink(BRICK, M.brick); for (const e of [-1, 1]) p.box(e * (w - 0.3) - 0.3, e * (w - 0.3) + 0.3, y1 + 0.15, y2 - 0.3, z, z + 0.16, "bud");
        if (fine) p.ink(WHITE).lathe([[0.34, 0], [0.34, 0.45], [0.15, 0.7], [0.25, 1], [0.03, 1.9]], w + 0.12, y2 + 0.15, z + 0.12, 5, true);
      });
      p.ink(WHITE).slab(-3.4, 3.4, -3.4, 3.4, y2 + 0.14);
      if (fine) { p.ink(C.brass, M.iron).lathe([[0.95, 0], [0.7, 0.4], [0.55, 1.1], [0.2, 1.4]], 0, y2 + 2.4, 0, 10, true); p.ink(C.bark).rod(-2.2, y2 + 4, 0, 2.2, y2 + 4, 0, 0.12); }
      chhatri(p, 0, y2 + 0.1, 0, 2.75, kiosk, C.copper, d, 8); if (near && !fine) posts(8, 2.56, y2 + 0.1, 4.8, 0);
      p.ink(C.brass, M.iron).lathe([[0.1, 0], [0.26, 0.4], [0.08, 0.9], [0.18, 1.2], [0.02, 3]], 0, y2 + 9.9, 0, fine ? 7 : 4, true);
    });
  }

  /** A ward wing: arches to the garden, a gable to the street and tall windows on the far side. */
  function wing(e: number) {
    const L = 3.5 * B, mid = DEEP + L;
    p.at(e * 27.5, 0, mid, -e * (PI / 2), () => {
      p.ink(C.stone, M.block).box(-L, L, 0, F0, 0, DEEP + 0.3, "dblr"); verandah(7, F0, F1 - F0, "round", 17 + e, 3); verandah(7, F1, F2 - F1, "point", 23 + e);
      if (near) { p.at(0, 0, DEEP + 0.3, 0, () => steps(p, -1.7, 1.7, 0, 0, F0, WHITE, M.block, 0.42)); p.ink(BRICK, M.brick).at(-e * L, 0, DEEP / 2, e * (PI / 2), () => p.face(-DEEP / 2, DEEP / 2, F0, F2, 0)); }
    });
    p.at(e * 36.5, 0, mid, e * (PI / 2), () => {
      if (!near) return drawn(-L, L, 0, F2 + 0.2, 0, 7, 2, BRICK, M.panes, 1 + ((9 + e) << 3));
      p.ink(BRICK, M.brick).face(-L, L, 0, F2 + 0.2, 0); p.ink(C.stone, M.block).box(-L, L, 0, F0, 0, 0.18, "bd"); p.ink(WHITE, M.block).box(-L, L, F1 - 0.24, F1, 0, 0.16, "b").box(-L, L, F2 - 0.16, F2 + 0.2, 0, 0.3, "b");
      for (let i = 0; i <= 7; i++) p.box(-L + i * B - 0.28, -L + i * B + 0.28, F0, F2 - 0.16, 0, 0.14, "bud");
      for (let i = 0; i < 7; i++) for (const [f, y] of [F0 + 1, F1 + 0.9].entries()) { const x = -L + (i + 0.5) * B; if (fine) sash(x, y, 1.6, f ? 2.3 : 2.6, lit(i * 2 + f + 3), e < 0 || (i + f) % 3 > 0); else p.ink(TIN, M.glass, { phase: lit(i * 2 + f + 3) }).quad(x - 0.8, y, 0.04, x + 0.8, y, 0.04, x + 0.8, y + 2.5, 0.04, x - 0.8, y + 2.5, 0.04, [0, 0, 2, 0, 2, 4, 0, 4]); }
    });
    p.at(e * 30.1, 0, DEEP + 2 * L, 0, () => gable(e));
    p.at(e * 30.1, 0, mid, PI / 2, () => pitched(p, L + 0.05, 6.4, F2 + 0.2, 4.8, 0.85, TIN, d, { gable: [BRICK, M.brick], trim: WHITE }));
    if (fine) for (const z of [-7, 1, 9]) p.at(e * 30.1, F2 + 5, mid + z, 0, () => { p.ink(WHITE, M.slat).box(-0.6, 0.6, -0.5, 0.7, -0.7, 0.7, "d"); p.ink(TIN).lathe([[1.15, 0.7], [0.05, 1.5]], 0, 0, 0, 4, false, PI / 4); });
  }
  /** The end of a wing: one wide doorway, three windows on a white sill and a star of brick in the gable. */
  function gable(e: number) {
    const w = 6.4, h = F2 + 0.2, g = hole("segment", 0, 8.4, 0, 3.7, 0.7, fine ? 6 : 2);
    p.ink(BRICK, M.brick); wall(p, -w, w, 0, h, [g], 0);
    if (!near) { p.ink(C.deep, M.glass, { phase: 31 }).quad(-3.4, F1 + 0.9, 0.05, 3.4, F1 + 0.9, 0.05, 3.4, F1 + 3.6, 0.05, -3.4, F1 + 3.6, 0.05, [0, 0, 3, 0, 3, 1, 0, 1]); return; }
    reveal(p.ink(LIME, M.plaster, { phase: 121 }), g, -0.9, 0, false); hood(p.ink(WHITE, M.block), g, 0.32, 0, 0.14, 3.7, fine);
    p.ink(WHITE, M.block).box(-w - 0.1, w + 0.1, F1 - 0.3, F1, 0, 0.24, "b").box(-w - 0.1, w + 0.1, h - 0.3, h + 0.05, 0, 0.4, "b"); for (const x of [-w, w]) for (let i = 0; i < (fine ? 9 : 0); i++) p.box(x < 0 ? x : x - (i % 2 ? 0.7 : 1.05), x < 0 ? x + (i % 2 ? 0.7 : 1.05) : x, 0.1 + i * 1.14, 0.62 + i * 1.14, 0, 0.1, "bud"); if (!fine) for (const x of [-w + 0.4, w - 0.4]) p.box(x - 0.4, x + 0.4, 0, h - 0.3, 0, 0.1, "bud");
    for (const [i, x] of [-3.3, 0, 3.3].entries()) archWindow(p, "round", x, F1 + 0.75, i === 1 ? 2.4 : 1.8, i === 1 ? 2 : 1.7, i === 1 ? 1.2 : 0.9, 0, TIN, WHITE, M.block, d, lit(i * 2 + 9 + e)); p.ink(WHITE, M.block).box(-4.7, 4.7, F1 + 0.4, F1 + 0.6, 0, 0.42, "b");
    p.ink(WHITE, M.block).plate(circle(0, 12.5, 1.3, fine ? 16 : 8), 0, 0.12); p.ink(seen("#e8a24c"), M.jali, { phase: 100 }).plate(circle(0, 12.5, 1, fine ? 16 : 8), 0.05, 0.16);
  }

  /* ---- 1968 ---- */
  /** Seven floors of wards behind sunshades, a stair in brick and a place to land on top. */
  function newBlock() {
    const W = 24, D = 8, S = 3.9, N = 7, H = N * S;
    // The Fountain Court garage stands right behind, from z = -41.5 on.
    p.at(0, 0, -32, 0, () => {
      around(p, W, D, (w, z, i) => {
        const n = i % 2 ? 4 : 12, b = (2 * w) / n;
        if (!near) { drawn(-w, w, 0, H, z, n, N, CREAM, M.panesPlaster, 3 + (i << 3)); p.ink(WHITE).face(-w, w, H, H + 1, z); return; }
        p.ink(CREAM, M.plaster, { phase: 121 }).face(-w, w, 0, H + 1.1, z); p.ink(WHITE).box(-w - 0.1, w + 0.1, H + 0.9, H + 1.2, z - 0.4, z + 0.16, "b");
        for (let f = 0; f < N; f++) {
          const y = f * S, hid = i === 0 && f < 3;
          if (!fine || hid) for (let k = 0; k < n; k += 4) p.ink(C.deep, M.glass, { phase: lit(k + f * 7 + i) }).quad(-w + k * b + 0.2, y + 1.3, z + 0.03, -w + (k + 4) * b - 0.2, y + 1.3, z + 0.03, -w + (k + 4) * b - 0.2, y + 3.4, z + 0.03, -w + k * b + 0.2, y + 3.4, z + 0.03, [0, 0, 12, 0, 12, 2, 0, 2]);
          else for (let k = 0; k < n; k++) { const x = -w + k * b, tone = (k * 3 + f * 5 + i) % 11; p.ink(C.deep, M.glass, { phase: lit(k * 5 + f * 7 + i) }).quad(x + 0.16, y + 1.3, z + 0.03, x + b - 0.16, y + 1.3, z + 0.03, x + b - 0.16, y + 3.4, z + 0.03, x + 0.16, y + 3.4, z + 0.03, [0, 0, 3, 0, 3, 2, 0, 2]); if (!hid && (tone === 2 || tone === 7)) p.ink(tone === 2 ? C.teal : C.mustard).face(x + 0.16, x + b - 0.16, y + 0.16, y + 1.14, z + 0.03); }
          p.ink(WHITE).box(-w - (i % 2 ? 0 : 1.2), w + (i % 2 ? 0 : 1.2), y + 3.44, y + 3.66, z, z + 1.2, fine ? "b" : "bd");
          if (fine && !hid) for (let k = 0; k <= n; k += i ? 2 : 1) p.box(-w + k * b - 0.08, -w + k * b + 0.08, y + 1.14, y + 3.44, z, z + 1.05, "bud");
        }
      });
      p.ink(C.roofing, M.roof).slab(-W, W, -D, D, H + 0.02);
      // The stair, with the sign that can be seen from the far end of the avenue.
      p.at(27, 0, -3, 0, () => {
        const T = 33;
        for (const [w, z, yaw, k] of [[3.1, 4.6, 0, 0], [4.6, 3.1, PI / 2, 1], [3.1, 4.6, PI, 2], [4.6, 3.1, -PI / 2, 3]] as const) p.at(0, 0, 0, yaw, () => {
          p.ink(BRICK, M.brick).face(-w, w, 0, T, z); p.ink(WHITE).box(-w - 0.15, w + 0.15, T - 0.3, T + 0.2, z - 0.4, z + 0.2, "b"); if (k === 0 || k === 1) roundel(0, T - 3.4, z, 2.1); if (!near) return;
          if (k !== 3) { p.ink(WHITE, M.block).box(-1.15, 1.15, 2, T - 6.8, z, z + 0.12, "bd"); p.ink(seen("#e8a24c"), M.jali, { phase: 120 }).face(-0.9, 0.9, 2.3, T - 7.1, z + 0.14); }
        });
        p.ink(C.roofing, M.roof).slab(-3.1, 3.1, -4.6, 4.6, T); if (near) p.ink(C.steel).lathe([[1.7, 0.6], [1.7, 3], [0.4, 3.7]], 0, T, 0, fine ? 12 : 7, true);
      });
      p.at(-10.5, H, 0, 0, () => pad());
      p.ink(CREAM, M.plaster, { phase: 122 }); box(p, 11, H, -2, 9, 3.2, 7); if (!near) return; p.ink(WHITE); box(p, 11, H + 3.2, -2, 9.6, 0.3, 7.6, ""); for (const x of [18.6, 21.6]) p.ink(C.indigo).lathe([[1.2, 0.5], [1.2, 2.2], [0.3, 2.7]], x, H, 4, fine ? 10 : 6, true);
    });
    // A glazed bridge ties the new house to the old one.
    p.at(0, F1, -19.5, 0, () => { p.ink(WHITE).box(-2.4, 2.4, -0.5, 0, -4.5, 4.5, "fb").box(-2.7, 2.7, 3.6, 4, -4.5, 4.5, "fb"); for (const e of [-1, 1]) p.at(e * 2.4, 0, 0, e * (PI / 2), () => p.ink(C.teal, M.glass, { phase: 31 }).quad(-4.5, 0, 0, 4.5, 0, 0, 4.5, 3.6, 0, -4.5, 3.6, 0, [0, 0, 6, 0, 6, 2, 0, 2])); if (near) { p.ink(WHITE); for (const x of [-1.9, 1.9]) p.box(x - 0.25, x + 0.25, -F1, -0.5, -0.25, 0.25, "ud"); } });
  }
  /** Blue deck, white ring, white H, a net round the edge and a sock for the wind. */
  function pad() {
    const r = 7, y = 3, n = fine ? 24 : near ? 12 : 8;
    p.ink(CREAM).lathe([[r - 0.2, y - 0.6], [r + 0.1, y - 0.5], [r + 0.1, y], [0.1, y]], 0, 0, 0, n, false); flatH(0, 0, 3.4, y + 0.04, true); if (!near) return;
    p.ink(CREAM, M.paint, { hollow: 0.2 }).lathe([[0.1, y - 0.7], [r - 0.2, y - 0.6]], 0, 0, 0, n, false);
    p.ink(C.steel, M.iron); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; p.rod(cos(a) * 5.4, 0, sin(a) * 5.4, cos(a) * 5.4, y - 0.5, sin(a) * 5.4, 0.18); }
    p.ink(CLEAN); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 0.72) / n) * 2 * PI; p.quad(cos(a) * 6.2, y + 0.06, sin(a) * 6.2, cos(a) * 5.8, y + 0.06, sin(a) * 5.8, cos(b) * 5.8, y + 0.06, sin(b) * 5.8, cos(b) * 6.2, y + 0.06, sin(b) * 6.2); }
    if (fine) { p.ink(C.steel, M.iron, { line: 1 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = ((i + 1) / 12) * 2 * PI, q = r + 0.05, s = r + 0.9; p.rod(cos(a) * q, y - 0.1, sin(a) * q, cos(a) * s, y + 0.3, sin(a) * s, 0.04).rod(cos(a) * s, y + 0.3, sin(a) * s, cos(b) * s, y + 0.3, sin(b) * s, 0.045); } }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; p.ink(i % 2 ? C.glow : RED, M.lamp, { phase: 8 }); p.box(cos(a) * 6.7 - 0.13, cos(a) * 6.7 + 0.13, y, y + 0.26, sin(a) * 6.7 - 0.13, sin(a) * 6.7 + 0.13, "d"); }
    p.ink(WHITE, M.iron).rod(9.4, 0, 5.4, 9.4, 6.4, 5.4, 0.08); for (let i = 0; i < 4; i++) p.ink(i % 2 ? CLEAN : C.orange, M.cloth).at(9.4 + i * 0.66, 6.1 - i * 0.1, 5.4, PI / 2, () => tubeOf(0.42 - i * 0.07, 0.36 - i * 0.07, 0.68));
  }
  /** A short sleeve of cloth along z. */
  function tubeOf(r0: number, r1: number, l: number) { for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, b = ((i + 1) / 6) * 2 * PI; p.quad(cos(b) * r0, sin(b) * r0, 0, cos(a) * r0, sin(a) * r0, 0, cos(a) * r1, sin(a) * r1, l, cos(b) * r1, sin(b) * r1, l); } }

  /* ---- the street side ---- */
  /** Brick, a white coping and iron bars, with a white pier every few steps. */
  function fence(ax: number, az: number, bx: number, bz: number) {
    const l = hypot(bx - ax, bz - az), n = max(1, round(l / (fine ? 4.7 : 7))), m = round(l / 0.54);
    p.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => {
      p.ink(BRICK, M.brick).box(-l / 2, l / 2, 0, 0.82, -0.2, 0.2, "udlr"); p.ink(WHITE, M.block).box(-l / 2, l / 2, 0.82, 0.96, -0.3, 0.3, near ? "dlr" : "dblr"); if (!near) return;
      for (let i = 0; i <= n; i++) { const x = -l / 2 + (l * i) / n; p.ink(WHITE, M.plaster, { phase: 122 }).box(x - 0.34, x + 0.34, 0, 2.25, -0.34, 0.34, "ud"); p.ink(WHITE).lathe([[0.64, 2.25], [0.64, 2.38], [0.03, 2.8]], x, 0, 0, 4, false, PI / 4); }
      p.ink(C.deep, M.iron, { line: 1 }); for (const y of [1.14, 1.9]) p.box(-l / 2, l / 2, y, y + 0.08, -0.05, 0.05, "lrd");
      if (fine) for (let i = 1; i < m; i++) { const x = -l / 2 + (l * i) / m; p.quad(x - 0.035, 0.96, 0, x + 0.035, 0.96, 0, x + 0.035, 2.12, 0, x - 0.035, 2.12, 0).quad(x + 0.035, 0.96, 0, x - 0.035, 0.96, 0, x - 0.035, 2.12, 0, x + 0.035, 2.12, 0); }
    });
  }
  function fences() {
    const z = 49.4;
    for (const e of [-1, 1]) { fence(e > 0 ? 1.9 : -11.2, z, e > 0 ? 11.2 : -1.9, z); if (e < 0) fence(-38, z, -20.1, z); else fence(20.1, z, 23, z); fence(e * 38, e > 0 ? z : 31, e * 38, e > 0 ? 31 : z);
      p.ink(BRICK, M.brick).at(e * 38, 0, -12.6, e * (PI / 2), () => { p.box(-43.6, 43.6, 0, 1.9, -0.18, 0.18, near ? "udlr" : "udlrb"); if (near) p.ink(WHITE, M.block).box(-43.6, 43.6, 1.9, 2.08, -0.28, 0.28, "dlr"); }); }
    // Gates: tall piers with a lamp on each.
    for (const x of [-20.1, -11.2, 11.2, 20.1, 23, 36.9]) pier(x, z, x > 30 || x === 23 ? RED : TIN);
    // The gate for people on foot carries the sign.
    if (near) for (const e of [-1, 1]) { p.ink(WHITE, M.plaster, { phase: 122 }); box(p, e * 1.9, 0, z, 0.8, 3.2, 0.8); p.ink(WHITE); box(p, e * 1.9, 3.2, z, 1.05, 0.22, 1.05, ""); }
    p.ink(C.deep, M.iron); const n = fine ? 8 : 4; for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI; for (const r of near ? [1.9, 1.62] : [1.9]) p.rod(cos(a) * r, 3.4 + sin(a) * r, z, cos(b) * r, 3.4 + sin(b) * r, z, 0.08); }
    p.at(0, 0, z, 0, () => roundel(0, 5.9, 0, 0.95)); if (near) p.at(0, 0, z, PI, () => roundel(0, 5.9, 0, 0.95));
    p.shine(0, 0, z + 2, 8, 0.8, 5);
  }
  function pier(x: number, z: number, paint: string) {
    p.ink(BRICK, M.brick); box(p, x, 0, z, 1.05, 2.7, 1.05); p.shine(x, 0, z + 1.4, 7, 0.7, 1); if (!near) return;
    p.ink(WHITE, M.block); box(p, x, 2.7, z, 1.35, 0.26, 1.35, ""); if (!fine) { p.ink(paint, M.iron).lathe([[0.18, 2.9], [0.18, 3.5]], x, 0, z, 4, false); return void p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.14, 3.42], [0.42, 3.7], [0.4, 4.06], [0.1, 4.32]], x, 0, z, 7, true); }
    box(p, x, 0, z, 1.2, 0.5, 1.2); box(p, x, 2.1, z, 1.16, 0.2, 1.16, "");
    p.ink(paint, M.iron); box(p, x, 2.96, z, 0.34, 0.5, 0.34, "ud"); p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, x, 3.86, z, 0.42, 0.46, 8);
  }

  /** A red roof on two posts, white light under it, and doors that open by themselves. */
  function emergency() {
    p.at(30.1, 0, DEEP + 7 * B, 0, () => {
      // A thin roof, and a deep beam at the front end that carries the word. An ambulance is 4.7 high.
      const W = 5.9, Z = 11, y = 5.4;
      p.ink(RED).box(-W, W, y, y + 0.5, 0.1, Z - 0.5, "udbf").box(-W, W, y - 0.2, y + 1.56, Z - 0.5, Z, near ? "" : "db"); p.ink(CLEAN).box(-W - 0.14, W + 0.14, y + 1.56, y + 1.8, Z - 0.64, Z + 0.14, near ? "" : "db"); p.ink(RED, M.tin).slab(-W, W, 0.1, Z - 0.5, y + 0.5); if (near) p.slab(-W, W, 0.1, Z - 0.5, y + 0.47, true);
      board(p, out, "emergency", 0, y + 0.68, Z, 9.8, CLEAN, 0.12);
      for (const [z, r, k, h] of [[-1.4, 8, 1.1, 5], [4.6, 10, 1.25, 5], [10.6, 8, 1, 2]] as const) p.shine(0, 0, z, r, k, h);
      if (!near) return void p.ink(CLEAN, M.lamp, { phase: 8 }).face(-4.1, 4.1, 0, 4, -0.6);
      p.ink(CLEAN); for (const e of [-1, 1]) p.box(e * W - 0.12, e * W + 0.12, y + 0.4, y + 0.64, 0.1, Z - 0.5, "bfd"); p.ink(CEIL, M.paint, { glow: 0.85 }).slab(-W, W, 0.1, Z - 0.5, y, true);
      p.ink(seen("#fff8e8"), M.lamp, { phase: 8, line: 1 }); for (const x of [-3.4, 0, 3.4]) p.box(x - 0.22, x + 0.22, y - 0.14, y, 1, Z - 1.6, "u");
      p.ink(RED, M.lamp, { phase: 8, line: 1 }).box(-W - 0.1, W + 0.1, y - 0.36, y - 0.18, Z - 0.3, Z - 0.1, "");
      for (const e of [-1, 1]) for (const z of [Z - 0.9, 4.6]) { p.ink(CLEAN).lathe([[0.42, 0], [0.42, 0.3], [0.26, 0.4], [0.26, y]], e * (W - 0.5), 0, z, fine ? 9 : 5, true); if (fine) p.ink(RED).lathe([[0.29, 1.1], [0.29, 1.6]], e * (W - 0.5), 0, z, 9, true); }
      // The hall you are wheeled into.
      p.at(0, 0, -4.2, 0, () => {
        p.ink(CLEAN, M.paint, { glow: 0.95 }).face(-4.6, 4.6, 1.5, 4.7, 0); p.ink(C.copper, M.paint, { glow: 0.6 }).face(-4.6, 4.6, 0, 1.5, 0.01); p.ink(CLEAN, M.paint, { glow: 0.8 }).quad(-4.4, 0, 3.4, -4.4, 0, 0, -4.4, 4.7, 0, -4.4, 4.7, 3.4).quad(4.4, 0, 0, 4.4, 0, 3.4, 4.4, 4.7, 3.4, 4.4, 4.7, 0).slab(-4.6, 4.6, 0, 3.4, 4.6, true); p.ink(CREAM, M.paving).slab(-4.6, 4.6, 0, 4.2, 0.07);
        if (!fine) return;
        p.ink(RED, M.paint, { glow: 0.4 }).face(-4.6, 4.6, 1.5, 1.68, 0.03); p.ink(seen("#fff8e8"), M.lamp, { phase: 8, line: 1 }); for (const x of [-2.6, 0, 2.6]) p.box(x - 0.9, x + 0.9, 4.46, 4.58, 1.2, 1.6, "u");
        // Two swing doors with round panes, a desk and a screen on wheels.
        p.ink(BLUE, M.paint, { glow: 0.2 }).box(-1.5, 1.5, 0, 3.1, 0, 0.1, "bd"); for (const e of [-1, 1]) { p.ink(C.ink).box(-0.03, 0.03, 0, 3.1, 0.1, 0.12, "bud"); p.ink(C.glow, M.lamp, { phase: 8 }).plate(circle(e * 0.75, 2.2, 0.3, 10), 0.08, 0.13); p.ink(C.brass).box(e * 0.75 - 0.4, e * 0.75 + 0.4, 1, 1.12, 0.1, 0.16, "b"); }
        p.ink(C.teal, M.plank).box(2.3, 4.2, 0, 1.15, 1, 1.8, "d"); p.ink(CLEAN).box(2.2, 4.3, 1.15, 1.26, 0.9, 1.9, ""); person(p, out, 3.3, 0.07, 0.6, 0, NURSE[1]!, 7, "braid");
        p.ink(C.steel, M.iron); for (const x of [-4, -2.4]) p.rod(x, 0, 1.4, x, 2, 1.4, 0.05); p.ink(C.copper, M.cloth).box(-4, -2.4, 0.3, 1.95, 1.38, 1.42, "");
      });
      // Glass leaves pushed to either side.
      for (const e of [-1, 1]) { p.ink(C.steel); for (const x of [2.5, 4]) p.box(e * x - 0.07, e * x + 0.07, 0, 3.6, -0.86, -0.74, "bud"); p.box(e * 3.25 - 0.8, e * 3.25 + 0.8, 3.5, 3.64, -0.86, -0.74, "bud").box(e * 3.25 - 0.8, e * 3.25 + 0.8, 0.9, 1.04, -0.86, -0.74, "bud"); }
      if (fine) { stretcher(2.7, 2.1, -0.08); chair(-2.9, 3, 0.35, 77); }
    });
  }

  /** Under the other gable: shelves of boxes, a counter and a striped awning. */
  function pharmacy() {
    p.at(-30.1, 0, DEEP + 7 * B, 0, () => {
      p.shine(0, 0, 1.6, 9, 1.05, 1); const z = near ? -2.4 : -0.6;
      p.ink(seen("#d9d8a8"), M.room, { phase: 12, hollow: 0.04 }).quad(-4.4, 0.1, z, 4.4, 0.1, z, 4.4, 4.5, z, -4.4, 4.5, z); board(p, out, "pharmacy", 0, 5.02, 0.02, 5, CLEAN, 0.14);
      if (!near) return;
      p.ink(C.copper, M.paint, { hollow: 0.1 }).quad(-4.2, 0.1, 0, -4.2, 0.1, z, -4.2, 4.5, z, -4.2, 4.5, 0).quad(4.2, 0.1, z, 4.2, 0.1, 0, 4.2, 4.5, 0, 4.2, 4.5, z); p.ink(CREAM, M.paving).slab(-4.4, 4.4, z, 0, 0.08); p.ink(CEIL, M.paint, { glow: 0.2 }).slab(-4.4, 4.4, z, 0, 4.4, true);
      p.ink(C.teal, M.plank).box(-3.9, 1.7, 0, 1.15, -1.1, -0.3, "d"); p.ink(CLEAN).box(-4, 1.8, 1.15, 1.27, -1.2, -0.2, "");
      canopy(p, [-4.6, 3.6, 2.3], [4.6, 3.6, 2.3], [4.6, 4.5, 0.15], [-4.6, 4.5, 0.15], BLUE, true); p.ink(C.steel, M.iron); for (const x of [-4.5, 4.5]) p.rod(x, 3.62, 2.2, x, 2.9, 0.1, 0.04);
      if (!fine) return;
      p.ink(BLUE, M.cloth, { line: 1 }); for (let i = 0; i < 18; i++) { const a = -4.6 + i * 0.511; p.ink(i % 2 ? CLEAN : BLUE, M.cloth, { line: 1 }).flat([[a, 3.6], [a + 0.04, 3.34], [a + 0.255, 3.2], [a + 0.47, 3.34], [a + 0.511, 3.6]], 2.31); }
      for (let i = 0; i < 9; i++) p.ink([C.red, C.teal, C.mustard, C.white, C.indigo][i % 5]!, M.paint, { line: 1 }).lathe(i % 3 ? [[0.12, 0], [0.12, 0.34], [0.05, 0.44], [0.07, 0.56]] : [[0.17, 0], [0.19, 0.3], [0.15, 0.4], [0.02, 0.42]], -3.6 + i * 0.58, 1.27, -0.62, 7, true);
      person(p, out, -2.6, 0.08, -1.6, 0.1, DOCTOR[0]!, 7, "kameez"); person(p, out, 0.6, 0.08, -1.6, -0.2, NURSE[2]!, 4, "braid"); person(p, out, -2.2, 0, 0.5, PI, 415, 6, "dupatta"); person(p, out, 0.7, 0, 0.6, PI + 0.2, 32, 3, "kameez");
      // A pair of scales everybody has to try.
      p.ink(RED).box(2.9, 3.7, 0.08, 0.3, -1.1, -0.3, "d").rod(3.3, 0.3, -1, 3.3, 1.9, -1, 0.09); p.at(3.3, 2.2, -1, 0, () => { p.ink(CLEAN).plate(circle(0, 0, 0.36, 12), 0, 0.14); p.ink(C.ink).face(-0.02, 0.02, 0, 0.28, 0.16); });
    });
  }

  /* ---- the garden ---- */
  function garden() {
    // A round seat about the great tree, lime-washed like everything else.
    p.at(TREE[0], 0, TREE[1], 0, () => { p.ink(WHITE, M.plaster, { phase: 122 }).lathe([[3.9, 0], [3.9, 0.62], [3.2, 0.62], [3.2, 0.4]], 0, 0, 0, fine ? 18 : 9, false); p.ink(BLUE).lathe([[3.93, 0.1], [3.93, 0.26]], 0, 0, 0, fine ? 18 : 9, false); p.ink(C.leaf, M.leaf).lathe([[3.2, 0.42], [1.6, 0.6], [0.1, 0.62]], 0, 0, 0, fine ? 14 : 8, true); });
    for (const [x0, x1, z0, z1] of [[2.4, 3.8, 23.6, 28.8], [2.4, 3.8, 36, 41.2], [-3.8, -2.4, 22.6, 27], [-3.8, -2.4, 38.2, 41.6]] as const) flowers(x0, x1, z0, z1, WHITE);
    flag(p, 16.1, 4.8, 0, 17.5, C.green, d, C.white);
    for (const x of [-7.2, 7.2]) postLamp(p, x, 23.9, 0, 5.4, TIN, d, 2);
    for (const e of [-1, 1]) { flowers(e * 22 - 0.8, e * 22 + 0.8, 21.5, 29, C.stone); flowers(e > 0 ? 9.2 : -19, e > 0 ? 19 : -9.2, 4.2, 5.4, C.stone); }
  }
  /** A low bed. The layout plants the flowers in it. */
  function flowers(x0: number, x1: number, z0: number, z1: number, edge: string) { bed(p, x0, x1, z0, z1, 0, 0.2, C.leaf, 1, edge); }
  /** One open flower with five petals. It looks along yaw, and up as far as lean leaves it. */
  function bloom(x: number, y: number, z: number, r: number, yaw: number, lean: number, paint: string) {
    const s = sin(yaw), c = cos(yaw), u = Math.sqrt(1 - lean * lean), at = (a: number, q: number, up = 0): [number, number, number] => [x + r * q * (cos(a) * c - sin(a) * s * u) + s * lean * up, y + r * q * sin(a) * lean + u * up, z + r * q * (-cos(a) * s - sin(a) * c * u) + c * lean * up];
    p.ink(paint, M.paint, { line: 1 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; p.quad(...at(0, 0), ...at(a - 0.63, 0.6), ...at(a, 1), ...at(a + 0.63, 0.6)); }
    p.ink(paint === C.mustard ? C.rust : C.mustard, M.paint, { line: 1 }).quad(...at(0.8, 0.26, 0.02), ...at(2.4, 0.26, 0.02), ...at(3.9, 0.26, 0.02), ...at(5.5, 0.26, 0.02));
  }

  /** Sheets drying on one side, gas and steam on the other. */
  function yards() {
    p.at(-33.6, 0, -6.4, 0, () => {
      p.ink(C.steel, M.iron); for (const z of [-7, -2.4, 2.2, 6.8]) { for (const e of [-1, 1]) p.rod(e * 3.4, 0, z, e * 3.4, 3.1, z, 0.08); p.rod(-3.4, 3, z, 3.4, 3, z, 0.025); }
      for (const [j, z] of [-7, -2.4, 2.2, 6.8].entries()) for (let i = 0; i < 4; i++) { if ((i * 3 + j) % 5 === 4) continue; const x = -2.6 + i * 1.75, w = 0.76, low = 0.9 + ((i + j) % 3) * 0.28, s = 0.22 * sin(i * 2 + j); p.ink((i + j * 2) % 6 === 1 ? C.copper : CLEAN, M.cloth, { line: 1 }).quad(x - w, low, z + s, x + w, low, z + s * 0.4, x + w, 3, z, x - w, 3, z).quad(x + w, low, z + s * 0.4, x - w, low, z + s, x - w, 3, z, x + w, 3, z); }
      if (fine) { person(p, out, 1.4, 0, 0.2, 2.4, 124, 6, "dupatta"); person(p, out, -1.8, 0, -4.8, 0.4, 94, 7, "dupatta"); p.ink(C.pale, M.plank).lathe([[0.45, 0], [0.6, 0.6], [0.5, 0.56], [0.4, 0.4]], 0.4, 0, 0.6, 9, false); heap(p, 0.4, 0.5, 0.6, 0.5, 0.4, CLEAN, 10); }
    });
    p.at(33.4, 0, -8, 0, () => {
      // Oxygen in tall white bottles, behind a rail.
      for (let i = 0; i < 4; i++) p.ink(i % 2 ? CLEAN : C.copper).lathe([[0.72, 0.3], [0.72, 4.2], [0.3, 4.9], [0.12, 5.2]], -2.6 + i * 1.7, 0, 0, fine ? 8 : 5, true); p.ink(C.stone, M.block); box(p, 0, 0, 0, 7.6, 0.32, 2.4); p.ink(C.ink, M.iron).rod(-3, 4.4, 0.8, 3.2, 4.4, 0.8, 0.08); rail(p, -3.9, 2, 3.9, 2, 0, 1.1, RED, d === 2 ? 1 : d, "bars");
    });
    // The boiler house: a tall brick stack that always smokes a little.
    p.at(33.2, 0, -25, 0, () => { p.ink(BRICK, M.brick); box(p, 0, 0, 0, 8, 4.2, 9); p.ink(WHITE, M.block); box(p, 0, 4.2, 0, 8.5, 0.36, 9.5, ""); p.ink(BRICK, M.brick).lathe([[1.7, 0], [1.5, 5], [1.1, 17], [1.35, 17.2], [1.35, 18], [0.8, 18]], 2.2, 0, -2.7, fine ? 10 : 7, false); p.ink(WHITE).lathe([[1.24, 14], [1.2, 15]], 2.2, 0, -2.7, fine ? 10 : 7, false); p.at(-4, 0, 0, -PI / 2, () => { doors(p, 0, 0, 2.4, 3.2, 0, TIN, WHITE, 1); framed(p, 3, 1.4, 1.5, 1.8, 0, { wood: TIN, phase: 171 }); }); });
  }

  /* ---- life ---- */
  /** A trolley with somebody under a blue blanket, two porters and a nurse. */
  function stretcher(x: number, z: number, yaw: number) {
    p.at(x, 0, z, yaw, () => {
      p.ink(C.steel, M.iron, { line: 1 }); for (const e of [-1, 1]) for (const a of [-1, 1]) p.rod(e * 0.34, 0.16, a * 0.9, e * 0.34, 0.98, a * 0.7, 0.04); for (const e of [-1, 1]) p.rod(e * 0.42, 1.06, -1.5, e * 0.42, 1.06, 1.5, 0.045);
      p.ink(C.ink); for (const e of [-1, 1]) for (const a of [-1, 1]) p.at(e * 0.34, 0.15, a * 0.9, PI / 2, () => p.plate(circle(0, 0, 0.15, 7), -0.05, 0.05, true));
      p.ink(CLEAN).box(-0.42, 0.42, 1, 1.18, -1.25, 1.25, "d").box(-0.32, 0.32, 1.18, 1.32, -1.2, -0.76, "d"); p.ink(BLUE, M.cloth).at(0, 0, 0, 0, () => p.quad(-0.45, 1.2, 1.2, 0.45, 1.2, 1.2, 0.26, 1.5, 0.9, -0.26, 1.5, 0.9).quad(-0.26, 1.5, 0.9, 0.26, 1.5, 0.9, 0.24, 1.52, -0.5, -0.24, 1.52, -0.5).quad(0.45, 1.12, 1.2, 0.45, 1.12, -0.5, 0.24, 1.52, -0.5, 0.26, 1.5, 0.9).quad(-0.45, 1.12, -0.5, -0.45, 1.12, 1.2, -0.26, 1.5, 0.9, -0.24, 1.52, -0.5));
      p.ink(seen("#b57a52")); ball(p, 0, 1.44, -0.86, 0.17, 0.2, 8); p.ink(C.ink).lathe([[0.18, 0], [0.13, 0.1], [0.02, 0.14]], 0, 1.5, -0.92, 8, true);
      person(p, out, 0, 0.06, -1.95, 0, 411, 7, "worker"); person(p, out, 0.1, 0.06, 1.98, PI, 432, 7, "worker"); person(p, out, 0.98, 0.06, -0.3, -PI / 2, NURSE[3]!, 7, "dupatta");
    });
  }
  /** A wheelchair, somebody in it and somebody behind it. */
  function chair(x: number, z: number, yaw: number, seed: number, helper: Exclude<Look, "courier" | "courierCap"> = "braid") {
    p.at(x, 0, z, yaw, () => {
      for (const e of [-1, 1]) p.at(e * 0.42, 0.52, -0.1, PI / 2, () => { p.ink(C.ink).plate(circle(0, 0, 0.5, 11), -0.03, 0.03, true); p.ink(C.steel).flat(circle(0, 0, 0.4, 11), 0.04); p.at(0, 0, 0, PI, () => p.flat(circle(0, 0, 0.4, 11), 0.04)); });
      p.ink(C.navy).box(-0.36, 0.36, 0.56, 0.66, -0.36, 0.3, "").box(-0.36, 0.36, 0.66, 1.46, -0.42, -0.34, ""); p.ink(C.steel, M.iron, { line: 1 }); for (const e of [-1, 1]) p.rod(e * 0.34, 1.4, -0.4, e * 0.34, 1.44, -0.72, 0.04).rod(e * 0.24, 0.5, 0.3, e * 0.24, 0.14, 0.62, 0.035);
      person(p, out, 0, 0.02, 0, 0, seed, 1, seed % 2 ? "elder" : "dupatta"); person(p, out, 0, 0.02, -0.98, 0, NURSE[seed % 14]!, 7, helper);
    });
  }
  /** Somebody who comes with flowers. */
  function visitor(x: number, z: number, yaw: number, seed: number, look: Exclude<Look, "courier" | "courierCap">, tint: string) {
    person(p, out, x, 0, z, yaw, seed, 7, look);
    p.at(x, 0, z, yaw, () => { p.ink(CLEAN).lathe([[0.04, 1.22], [0.2, 1.62]], 0.06, 0, 0.5, 6, false); for (let i = 0; i < 4; i++) bloom(0.06 + sin(i * 1.6) * 0.14, 1.68 + (i % 2) * 0.05, 0.5 + cos(i * 1.6) * 0.14, 0.15, i * 1.6, 0.6, i % 2 ? tint : C.white); });
  }
  function life() {
    // Tea, fruit and flowers outside the gate, because nobody visits with empty hands.
    stall(p, out, -30.4, 52.4, 0, "chai", "chaiBar", 21, d);
    if (fine) p.at(5.6, 0, 52.2, 0, () => { for (let i = 0; i < 5; i++) { const x = -1.8 + i * 0.86, z = i % 2 ? 0 : 0.5, tint = [C.rose, C.mustard, C.white, C.red, C.plum][i]!; p.ink(i % 2 ? C.steel : C.teal).lathe([[0.22, 0], [0.3, 0.62], [0.2, 0.56]], x, 0, z, 7, false); p.ink(C.dark, M.leaf, { line: 1 }).lathe([[0.2, 0.56], [0.4, 0.84], [0.08, 1.06]], x, 0, z, 7, false); bloom(x, 1.14, z, 0.2, i, 0.2, tint); for (let k = 0; k < 5; k++) { const a = i + k * 1.257; bloom(x + sin(a) * 0.32, 0.9 + (k % 2) * 0.1, z + cos(a) * 0.32, 0.2, a, 0.8, tint); } } person(p, out, 2.9, 0, 0.1, -0.5, 611, 6, "dupatta"); });
    if (!fine) return;
    const at = (x: number, y: number, z: number, yaw: number, seed: number, pose: number, look: Exclude<Look, "courier" | "courierCap">) => person(p, out, x, y, z, yaw, seed, pose, look);
    // On the steps, under the portico and on the balcony.
    at(-2.4, F0, 3, 0.5, DOCTOR[1]!, 2, "kameez"); at(-1.2, F0, 3.4, -1.9, NURSE[4]!, 2, "dupatta"); at(4.4, F0, 2.6, 0.2, DOCTOR[2]!, 3, "sadri"); at(6.3, 0.3, 4.9, 0, 118, 1, "elder"); at(5.2, 0.3, 4.9, 0.1, 205, 1, "dupatta"); at(-6.2, 0, 7.4, 1.2, GREEN[0]!, 4, "braid");
    at(-3, 9.4, 14.9, 0.2, DOCTOR[3]!, 5, "kameez"); at(3.4, 9.4, 14.8, -0.3, NURSE[5]!, 2, "braid"); at(4.4, 9.4, 14.6, -1.4, GREEN[1]!, 2, "dupatta");
    // Along the verandahs, up and down.
    for (const [x, f, seed, pose, look] of [[12, F1, 401, 5, "elder"], [18.6, F1, NURSE[6]!, 6, "dupatta"], [-12.4, F1, 77, 3, "youth"], [-19, F2, GREEN[2]!, 5, "braid"], [14, F2, DOCTOR[4]!, 2, "kameez"], [15, F2, NURSE[7]!, 2, "braid"], [-13, F0, 219, 1, "kameez"], [20.4, F0, 318, 5, "sadri"]] as const) at(x, f, DEEP - 0.85, x === 15 ? -1.5 : x === 14 ? 1.4 : 0.1, seed, pose, look);
    for (const [e, z, f, seed, pose, look] of [[-1, 9, F0, NURSE[8]!, 6, "dupatta"], [-1, 22, F0, 131, 1, "elder"], [-1, 25.6, F1, 402, 5, "kameez"], [1, 11, F0, DOCTOR[5]!, 3, "kameez"], [1, 24, F0, GREEN[3]!, 4, "dupatta"], [1, 14.4, F1, 518, 5, "dupatta"], [1, 26, F1, NURSE[9]!, 5, "braid"], [-1, 13.4, F1, 88, 8, "child"]] as const) at(e * 24.6, f, z, -e * (PI / 2), seed, pose, look);
    // In the garden, round the tree and along the path.
    for (const [a, seed, look] of [[0.3, 141, "elder"], [1.15, 152, "dupatta"], [1.7, 163, "child"], [2.6, 174, "kameez"], [5.6, 185, "sadri"], [4.5, 196, "youth"]] as const) at(TREE[0] + sin(a) * 3.58, 0, TREE[1] + cos(a) * 3.58, a, seed, 1, look);
    chair(5.6, 31.4, 0.7, 53, "dupatta"); at(6.9, 0, 32.4, -2.3, 233, 2, "youth"); at(8.9, 0, 27.2, 0.6, DOCTOR[7]!, 5, "sadri"); at(6, 0, 40.4, -0.6, NURSE[10]!, 2, "dupatta"); at(5.2, 0, 41.3, 2.2, 244, 2, "kameez");
    visitor(0.6, 46, PI, 255, "kameez", C.rose); visitor(-0.8, 44.6, PI - 0.1, 266, "braid", C.red); visitor(-14.4, 53.4, 2.6, 277, "office", C.mustard); at(-13.4, 0, 53.9, 2.8, 288, 6, "dupatta");
    // By the ambulances and at the gate.
    at(24.9, 0, 34, 1.2, 432, 4, "worker"); at(35.6, 0, 42.6, -1.9, 443, 3, "worker"); at(35.2, 0, 41.2, -1, DOCTOR[6]!, 2, "sadri"); at(10.1, 0, 50.6, 0.2, 454, 5, "worker"); at(-21.2, 0, 50.7, 0.3, 465, 5, "worker");
    at(-33.4, 0, 54.8, 1.07, 476, 2, "kameez"); at(-32.3, 0, 55.4, -2.07, 487, 2, "sadri"); at(-27.4, 0, 55.2, PI, 498, 3, "youth");
    // Those who wait bring a rug and a flask.
    p.at(17.4, 0, 43.4, -0.5, () => { p.ink(CLOTH[0]!, M.cloth, { phase: 1 }).slab(-1.5, 1.5, -1, 1, 0.09); p.ink(C.steel).lathe([[0.14, 0.09], [0.16, 0.5], [0.1, 0.62], [0.02, 0.66]], 0.2, 0, 0.1, 8, true); disc2(p, -0.4, 0.09, 0.3, 0.2, 0.05, 8); });
    at(16.8, -0.5, 43.4, 0.9, 509, 1, "dupatta"); at(18.3, -0.5, 43.3, -1.2, 520, 1, "elder"); at(17.3, -0.36, 42.5, 0.2, 531, 1, "child");
  }
};
