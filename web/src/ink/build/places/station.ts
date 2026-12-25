import { LINE, rail as along } from "@/lib/city/railway";
import { C, M, PI, archWindow, around, bed, board, box, chimney, circle, clockFace, cos, cut, cyl, doors, festoon, flag, framed, hole, hood, ironPost, lantern, max, person, pitched, postLamp, rail, reveal, round, seen, sheet, sin, spread, stall, wall, type Draw, type Pt } from "./kit";
import { wagon } from "./train";

/**
 * Kohsar, 1,420 metres: a hill station of stone, timber and green tin with a clock
 * turret. Behind it the line leaves the platform, crosses the valley on a curved
 * viaduct and goes into the mountain.
 */
const TIN = seen("#2f6f52"), WALL = C.cream, TIMBER = C.bark, STONE = C.rock, FLOOR = 0.22, /** Where the piers of the viaduct stand. */ FOOT = -18, HONEY = seen("#c98f58");
export const station: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  forecourt();
  building();
  turret();
  platform();
  track();
  viaduct();
  tunnel();
  shed();
  tower();
  cabin();
  if (near) { bridge(); signals(); travellers(); }

  /** Gravel and paving that slope down to the ring road. */
  function forecourt() {
    p.ink(STONE, M.block).box(-37, 42, -0.9, FLOOR - 0.01, 0.8, 14.6, "du");
    p.ink(seen("#cf9f7c"), M.paving); spread(p, -37, 42, -5.8, 14.6, FLOOR);
    p.ink(seen("#c9a27e"), M.paving);
    for (let i = 0; i < 5; i++) { const a = -37 + i * 15.8, b = a + 15.8; p.quad(a, -0.14, 30, b, -0.14, 30, b, FLOOR, 14.6, a, FLOOR, 14.6); }
    p.ink(C.stone, M.block).box(-37, 42, -1.2, -0.12, 29.7, 30.2, "db").box(-37.3, -36.9, -1.2, FLOOR, 0.8, 30, "dr").box(41.9, 42.3, -1.2, FLOOR, 0.8, 30, "dl");
    // A round bed with the flag, and a rose bed under each wing.
    p.ink(C.stone, M.block).lathe([[4, -0.4], [4, 0.44], [3.6, 0.44]], 0, 0, 22.6, fine ? 18 : 9, false); p.ink(C.leaf, M.leaf).lathe([[3.6, 0.3], [3.3, 0.72], [0.02, 0.95]], 0, 0, 22.6, fine ? 16 : 8, true);
    flag(p, 0, 22.6, 0.6, 13, C.green, d, C.white);
    if (!near) return;
    for (const e of [-1, 1]) bed(p, e > 0 ? 8.4 : -23, e > 0 ? 23 : -8.4, 16.3, 17.5, FLOOR - 0.02, 0.5, C.leaf, d);
    for (const x of [-28, -8, 8, 28]) postLamp(p, x, 20.6, 0, 5.6, TIN, d, 1);
    if (fine) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; p.ink([C.rose, C.crimson, C.mustard, C.white][i % 4]!, M.paint, { line: 1 }).lathe([[0.02, -0.12], [0.24, 0.08], [0.02, 0.2]], cos(a) * 2.7, 1, 22.6 + sin(a) * 2.7, 6, false); }
  }

  /** Timber laid over plaster: posts, rails and a cross here and there. */
  function frame(W: number, D: number, y0: number, y1: number, n: number, crosses: number[]) {
    if (!near) return;
    p.ink(TIMBER, M.plank);
    const B = (2 * W) / n;
    for (let i = 0; i <= n; i++) { const x = -W + i * B; p.box(max(-W, x - 0.13), Math.min(W, x + 0.13), y0, y1, D, D + 0.1, "bud"); }
    for (const y of [y0, y1 - 0.24]) p.box(-W, W, y, y + 0.24, D, D + 0.13, "b");
    if (fine) for (const i of crosses) { const a = -W + i * B, b = a + B; for (const [u, v] of [[y0 + 0.2, y1 - 0.2], [y1 - 0.2, y0 + 0.2]] as const) p.quad(a, u - 0.1, D + 0.07, b, v - 0.1, D + 0.07, b, v + 0.1, D + 0.07, a, u + 0.1, D + 0.07); }
  }
  function building() {
    const W = 24, hd = 5.2, z = 7.2, H = 5.5;
    p.at(0, FLOOR, z, 0, () => {
      around(p, W, hd, (w, D, i) => {
        p.ink(STONE, M.block).face(-w, w, 0, 1.6, D); p.ink(WALL, M.plaster, { phase: 120 }).face(-w, w, 1.6, H, D);
        if (near) p.ink(C.stone, M.block).box(-w - 0.1, w + 0.1, 1.5, 1.72, D, D + 0.16, "b");
        frame(w, D, 1.72, H, i % 2 ? 4 : 20, i % 2 ? [0, 3] : [0, 3, 6, 13, 16, 19]);
        if (!near) return void p.ink(TIN, M.glass, { phase: 66 }).quad(-w + 2, 2, D + 0.03, w - 2, 2, D + 0.03, w - 2, 4.2, D + 0.03, -w + 2, 4.2, D + 0.03, [0, 0, round(w), 0, round(w), 2, 0, 2]);
        if (i % 2) { for (const x of [-2.6, 2.6]) framed(p, x, 2, 1.5, 2.5, D, { wood: TIN, cols: 2, rows: 3, phase: 101 }); return; }
        for (const e of [-1, 1]) for (const [k, x] of [9.6, 14.4, 19.2].entries()) {
          if (i === 2 && k === 1) { doors(p, e * x, 0, 2, 4.2, D, TIN, C.white, d); continue; }
          framed(p, e * x, 1.95, 1.8, 2.6, D, { wood: TIN, cols: 2, rows: 3, phase: [31, 66, 136, 171][(k + (e > 0 ? 1 : 0)) % 4]! });
        }
      });
      pitched(p, W + 0.2, hd, H, 6, 1, TIN, d, { gable: [C.cream, M.slat], lace: true });
      for (const e of [-1, 1]) chimney(p, e * 17.5, 1.2, 1.5, H + 2, H + 8.6, C.brick, M.brick, d);
    });
    // The middle: two floors, a gable to each side and the name of the station.
    p.at(0, FLOOR, 7.4, 0, () => {
      const w = 6.6, D = 7.4, h = 9.8;
      around(p, w, D, (a, b, i) => {
        p.ink(STONE, M.block).face(-a, a, 0, 1.6, b); p.ink(WALL, M.plaster, { phase: 122 }).face(-a, a, 1.6, h, b);
        frame(a, b, 5.3, h, i % 2 ? 6 : 6, i % 2 ? [] : [0, 5]);
        if (!near || i % 2) return;
        doors(p, 0, 0, 3.4, 4.4, b, TIN, C.white, d);
        for (const e of [-1, 1]) framed(p, e * 4.6, 1.95, 1.5, 2.6, b, { wood: TIN, cols: 2, rows: 3, phase: 206 });
        for (const x of [-4.4, 4.4]) framed(p, x, 6.3, 1.5, 2.3, b, { wood: TIN, cols: 2, rows: 3, phase: 31 });
        board(p, out, "station", 0, 7.6, b + 0.02, 5.8, TIMBER, 0.16);
      });
      p.at(0, 0, 0, PI / 2, () => pitched(p, D + 0.1, w, h, 7.4, 1.1, TIN, d, { gable: [C.cream, M.slat], lace: true }));
      for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
        p.ink(TIMBER, M.plank).box(-w, w, h - 0.1, h + 0.16, D, D + 0.24, "b");
        if (near) archWindow(p, "round", 0, h + 1.2, 2, 1.2, 1, D + 0.1, TIN, C.white, M.paint, d, 136);
      });
    });
    // Verandahs either side of the door.
    for (const e of [-1, 1]) {
      const a = e > 0 ? 6.7 : -24.6, b = e > 0 ? 24.6 : -6.7;
      p.ink(TIN, M.tin); sheet(p, [a, 4.15, 16.2], [b, 4.15, 16.2], [b, 5.4, 12.3], [a, 5.4, 12.3]);
      if (!near) continue;
      p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [b, 4, 16.2], [a, 4, 16.2], [a, 5.25, 12.3], [b, 5.25, 12.3]);
      p.ink(C.white).box(a, b, 3.92, 4.18, 16.1, 16.24, "b");
      if (fine) for (let i = 0; i < 28; i++) { const x = a + 0.3 + i * 0.63; p.flat([[x, 3.94], [x + 0.29, 3.6], [x + 0.58, 3.94]], 16.2); }
      for (let i = 0; i < 5; i++) ironPost(p, a + 0.7 + ((b - a - 1.4) * i) / 4, 15.8, FLOOR, 3.85, C.white, d, 0, 0.9);
      p.shine(e * 11, 0, 15, 8, 0.9, 1); p.shine(e * 20, 0, 15, 8, 0.8, 0);
      if (fine) for (const x of [10.5, 16.5, 21.5]) bench(e * x, 13.4, 0);
    }
    p.shine(0, 0, 17, 8, 1, 1);
  }
  function bench(x: number, z: number, yaw: number) {
    p.at(x, FLOOR, z, yaw, () => { p.ink(TIN, M.plank); for (const [y, q] of [[0.62, -0.24], [0.62, 0], [0.62, 0.24]] as const) p.box(-1.4, 1.4, y, y + 0.09, q - 0.1, q + 0.1, ""); for (const y of [0.95, 1.25]) p.box(-1.4, 1.4, y, y + 0.16, -0.42, -0.34, ""); p.ink(C.ink, M.iron); for (const e of [-1.2, 1.2]) p.box(e - 0.05, e + 0.05, 0, 0.62, -0.36, 0.3, "d").box(e - 0.05, e + 0.05, 0.6, 1.42, -0.46, -0.4, "d"); });
  }

  /** The turret keeps four clocks, and they agree. */
  function turret() {
    const x = -9.8, z = 11.4, w = 2.5, h = 16.6;
    p.at(x, FLOOR, z, 0, () => {
      around(p, w, w, (a, b, i) => {
        p.ink(STONE, M.block).face(-a, a, 0, 6.4, b); p.ink(WALL, M.plaster, { phase: 124 }).face(-a, a, 6.4, h, b);
        if (near) { p.ink(C.stone, M.block).box(-a - 0.14, a + 0.14, 6.3, 6.6, b, b + 0.2, "b"); frame(a, b, 6.6, 11.4, 2, [0, 1]); if (i !== 2) archWindow(p, "round", 0, 2.2, 1.3, 1.7, 0.65, b, TIN, C.white, M.paint, d, 66); }
        clockFace(p, 0, 13.9, b, 1.75, 4.4, d, TIMBER);
        if (near) p.ink(C.white).box(-a - 0.3, a + 0.3, h - 0.3, h, b, b + 0.3, "b");
      });
      p.ink(TIN, M.tin).lathe([[(w + 1) * 1.414, h - 0.1], [w * 1.0, h + 2.6], [0.1, h + 8.2]], 0, 0, 0, 4, false, PI / 4);
      p.ink(C.brass, M.iron).lathe([[0.2, 0], [0.1, 0.5], [0.24, 0.8], [0.05, 1.1], [0.04, 2.6]], 0, h + 7.9, 0, 6, true);
      if (fine) p.at(0, h + 9.6, 0, 0.7, () => { p.ink(C.brass, M.iron); cut(p, [[-1, 0], [0.7, 0], [0.7, -0.22], [1.2, 0.08], [0.7, 0.36], [0.7, 0.14], [-0.6, 0.14], [-1, 0.42]], -0.04, 0.04); });
    });
  }

  /** The platform side, where everybody waits. */
  function platform() {
    p.ink(C.stone, M.block).box(-40, 42, -0.6, FLOOR, -6.2, -5.7, "db"); p.ink(C.white).box(-40, 42, FLOOR - 0.05, FLOOR + 0.02, -6.2, -5.8, "db");
    p.ink(TIN, M.tin); sheet(p, [21, 5, -6.3], [-34, 5, -6.3], [-34, 6.1, 1.9], [21, 6.1, 1.9]);
    if (!near) return;
    // Honey boards underneath, white rafters across them and a lamp in every other bay.
    p.ink(HONEY, M.plank, { hollow: 0.1 }); sheet(p, [-34, 4.85, -6.3], [21, 4.85, -6.3], [21, 5.95, 1.9], [-34, 5.95, 1.9]);
    p.ink(C.cream, M.paint, { line: 1 }); for (let i = 0; i <= (fine ? 16 : 8); i++) { const x = -33.4 + (i * 53.6) / (fine ? 16 : 8); p.rod(x, 4.74, -6.1, x, 5.82, 1.8, 0.09); }
    p.ink(TIN, M.iron); for (const [y, z] of [[4.94, -4.4], [5.62, 0.6]] as const) for (let i = 0; i < 4; i++) p.box(-33.8 + i * 13.6, -33.8 + (i + 1) * 13.6, y - 0.16, y + 0.02, z - 0.09, z + 0.09, i ? "l" : "");
    if (fine) for (let i = 0; i < 5; i++) lantern(p, -28 + i * 12, 4.04, -2.4, 1.25, C.glow, 0.56);
    p.ink(C.white).box(-34, 21, 4.76, 5.04, -6.36, -6.22, "f");
    p.at(0, 0, -6.36, PI, () => { if (fine) for (let i = 0; i < 72; i++) { const x = -20.8 + i * 0.76; p.flat([[x, 4.78], [x + 0.1, 4.4], [x + 0.34, 4.2], [x + 0.58, 4.4], [x + 0.68, 4.78]], 0); } });
    for (let i = 0; i < 9; i++) ironPost(p, -33.4 + i * 6.7, -4.4, FLOOR, 4.95, TIN, d, 0, 1.3);
    for (let i = 0; i < 5; i++) p.shine(-28 + i * 12, 0, -2.4, 9, 0.9, i % 2);
    p.at(0, 0, 1.9, PI, () => { board(p, out, "tickets", 14.4, 4.3, 0.04, 3.6, TIN); board(p, out, "waiting", -14.4, 4.3, 0.04, 3.6, TIN); board(p, out, "times", -4.6, 3.3, 0.86, 3.6, TIMBER); });
    for (const [x, yaw] of [[-37.6, PI - 0.5], [38, PI + 0.5]] as const) p.at(x, 0, -4.4, yaw, () => { p.ink(TIMBER, M.plank); for (const e of [-1, 1]) p.box(e * 2.6 - 0.14, e * 2.6 + 0.14, 0, 4.6, -0.14, 0.14, "d"); board(p, out, "station", 0, 3.4, 0.05, 5.4, TIMBER, 0.1); p.at(0, 0, 0, PI, () => board(p, out, "station", 0, 3.4, 0.05, 5.4, TIMBER, 0.1)); });
    stall(p, out, 14.6, -0.6, PI, "chai", "chaiBar", 9, d);
    if (!fine) return;
    // A clock that hangs from the canopy, benches, and trunks waiting for a porter.
    p.ink(C.ink, M.iron).rod(3, 5.6, -2.6, 3, 5, -2.6, 0.05); for (const yaw of [PI / 2, -PI / 2]) p.at(3, 0, -2.6, yaw, () => clockFace(p, 0, 4.3, 0, 0.6, 4.4, d, TIN));
    for (const x of [-30, -23, -9, 7.4]) bench(x, 0.7, PI);
    p.at(-16.6, FLOOR, -2.4, 0.2, () => {
      p.ink(C.crimson, M.plank).box(-1.7, 1.7, 0.6, 0.74, -0.8, 0.8, ""); p.ink(C.ink, M.iron); for (const x of [-1.1, 1.1]) for (const z of [-0.72, 0.72]) p.at(x, 0.32, z, 0, () => p.plate(circle(0, 0, 0.32, 10), -0.06, 0.06, true)); p.rod(1.7, 0.7, -0.6, 2.4, 1.7, -0.6, 0.05).rod(1.7, 0.7, 0.6, 2.4, 1.7, 0.6, 0.05).rod(2.4, 1.7, -0.6, 2.4, 1.7, 0.6, 0.05);
      ([[-0.9, 0, 1.2, 0.6, C.wood], [0.4, 0.1, 1, 0.9, C.indigo], [-0.7, 0.6, 1, 0.5, C.wine], [1.2, 0, 0.6, 0.5, C.mustard]] as const).forEach(([x, y, w, h, paint]) => { p.ink(paint, M.plank).box(x - w / 2, x + w / 2, 0.74 + y, 0.74 + y + h, -0.6, 0.6, ""); p.ink(C.brass).box(x - 0.09, x + 0.09, 0.74 + y + h * 0.4, 0.74 + y + h * 0.7, 0.6, 0.66, "b"); });
    });
    for (const [x, z, paint, h] of [[-3.4, -4.6, C.wood, 0.7], [-2.4, -4.4, C.wine, 0.5], [9.6, -4.4, C.teal, 0.6], [-26, -4.2, C.wood, 0.8]] as const) { p.ink(paint, M.plank); box(p, x, FLOOR, z, 1.1, h, 0.66); p.ink(C.brass, M.iron).rod(x - 0.2, FLOOR + h, z, x + 0.2, FLOOR + h, z, 0.04); }
    ladder();
  }
  /** Red buckets on a rack: sand, in case of sparks. */
  function ladder() { p.ink(C.white, M.plank).box(-20.4, -17.6, 2.7, 2.84, 1.6, 1.9, "f"); p.ink(C.red); for (let i = 0; i < 5; i++) p.lathe([[0.16, 0], [0.23, 0.44], [0.2, 0.44]], -20 + i * 0.52, 2.2, 1.62, 9, true); }

  /** Stone bed, sleepers and two rails. Everything on the line is measured from the buffers. */
  function track() {
    const straight = LINE.start - LINE.bend, bedOf = (l: number, w: number, y: number) => { p.ink(seen("#8f7a69"), M.yard).box(-l / 2, l / 2, -0.7, y, -w, w, "dlr"); };
    const part = (s: number, l: number, ties: boolean) => {
      const { x, z, yaw } = along(s + l / 2);
      p.at(x, 0, z, yaw, () => {
        if (ties) { bedOf(l + 0.1, 2.1, 0.16); if (near) { p.ink(TIMBER, M.plank); const n = round(l / (fine ? 1.2 : 2.4)); for (let i = 0; i < n; i++) { const q = -l / 2 + ((i + 0.5) * l) / n; p.box(q - 0.2, q + 0.2, 0.16, 0.27, -1.35, 1.35, "d"); } } }
        p.ink(C.steel, M.iron); for (const q of [-0.76, 0.76]) p.box(-l / 2 - 0.02, l / 2 + 0.02, 0.27, 0.42, q - 0.06, q + 0.06, "dlr");
      });
    };
    for (let i = 0; i < 9; i++) part((i * straight) / 9, straight / 9, true);
    for (let i = 0; i < 24; i++) part(straight + (i * 102.1) / 24, 102.1 / 24 + 0.1, true);
    // The siding, with two wagons that have not moved since spring.
    for (let i = 0; i < 6; i++) p.at(-22 + i * 12, 0, -14.2, 0, () => { p.ink(seen("#8f7a69"), M.yard).box(-6, 6, -0.7, 0.3, -2, 2, "dlr"); p.ink(C.steel, M.iron); for (const q of [-0.76, 0.76]) p.box(-6, 6, 0.41, 0.55, q - 0.06, q + 0.06, "dlr"); if (near) { p.ink(TIMBER, M.plank); for (let k = 0; k < (fine ? 10 : 5); k++) { const x = -5.4 + (k * 12) / (fine ? 10 : 5); p.box(x - 0.2, x + 0.2, 0.3, 0.41, -1.35, 1.35, "d"); } } });
    if (near) { p.at(-9, 0.55, -14.2, 0, () => wagon(p, 1)); p.at(-1.4, 0.55, -14.2, 0, () => wagon(p, 0)); }
    p.ink(C.red, M.plank).box(61.4, 62, 0.3, 1.5, LINE.z - 1.5, LINE.z + 1.5, "d");
  }

  function viaduct() {
    const from = 101, to = 208, n = 12, step = (to - from) / n, w = 2.7;
    for (let i = 0; i < n; i++) {
      const a = along(from + i * step), b = along(from + (i + 1) * step), l = Math.hypot(b.x - a.x, b.z - a.z), h = hole("round", 0, l - 2.1, FOOT, -3.6, 2.6, fine ? 6 : near ? 4 : 2);
      p.at((a.x + b.x) / 2, 0, (a.z + b.z) / 2, Math.atan2(b.z - a.z, a.x - b.x), () => {
        for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
          p.ink(STONE, M.block); wall(p, -l / 2 - 0.4, l / 2 + 0.4, FOOT, -0.1, [h], w);
          if (near) hood(p.ink(C.stone, M.block), h, 0.5, w, w + 0.14, 0, fine);
          p.ink(C.stone, M.block).box(-l / 2 - 0.4, l / 2 + 0.4, -0.34, -0.06, w, w + 0.34, "blr"); p.ink(STONE, M.block).box(-l / 2 - 0.4, l / 2 + 0.4, -0.06, 0.86, w - 0.1, w + 0.2, "dlr"); if (near) p.ink(C.stone, M.block).box(-l / 2 - 0.4, l / 2 + 0.4, 0.86, 1.04, w - 0.2, w + 0.32, "lr");
        });
        p.ink(STONE, M.block, { hollow: 0.25 }); reveal(p, h, -w, w, false);
        // A pier at every joint, stepping in as it rises.
        p.at(l / 2, 0, 0, 0, () => { p.ink(STONE, M.block).box(-1.05, 1.05, -9, -3.4, -w - 0.7, w + 0.7, "du").box(-1.3, 1.3, FOOT, -9, -w - 1.1, w + 1.1, "du"); if (near) p.ink(C.stone, M.block).box(-1.4, 1.4, -9.2, -8.8, -w - 1.2, w + 1.2, "d"); p.ink(C.stone, M.block).box(-1.2, 1.2, -3.5, -3.1, -w - 0.85, w + 0.85, "d"); p.ink(STONE, M.block).box(-0.7, 0.7, -3.1, 1.2, -w - 0.4, w + 0.4, "d"); });
      });
    }
  }
  function tunnel() {
    const { x, z } = along(LINE.mouth), h = hole("round", 0, 5.8, -2, 3.2, 2.9, fine ? 7 : 3);
    p.at(x, 0, z, 0, () => {
      p.ink(STONE, M.block); wall(p, -7.6, 7.6, -4, 9.4, [h], 0); reveal(p, h, -1.4, 0, false); p.box(-7.6, 7.6, -4, 9.4, -1.5, 0, "fud");
      if (near) hood(p.ink(C.stone, M.block), h, 0.8, 0, 0.3, 4, fine);
      p.ink(C.stone, M.block).box(-8, 8, 9.4, 9.9, -1.8, 0.4, ""); for (const e of [-1, 1]) p.box(e * 6.7 - 1.1, e * 6.7 + 1.1, -4, 10.8, -1.7, 0.6, "d").lathe([[1.7, 10.8], [0.05, 12]], e * 6.7, 0, -0.5, 4, false, PI / 4);
      p.ink("#0d0f14", M.paint, { hollow: 1, line: 0 }).face(-3.4, 3.4, -2, 6.6, -1.35);
      board(p, out, "toll", 0, 7.8, 0.02, 7, C.green, 0.12);
      // The gallery behind it runs back until the hill covers it.
      p.ink(STONE, M.block).box(-6.4, 6.4, -6, 8.4, -26, -1.4, "udf"); p.ink(seen("#8b8f42"), M.lawn).quad(-7, 8.3, -1.4, 7, 8.3, -1.4, 7, 9.6, -26.4, -7, 9.6, -26.4);
      p.ink("#0d0f14", M.paint, { line: 0 }).box(-6.3, 6.3, 6.5, 8.3, -25.8, -1.5, "ud");
    });
  }

  function shed() {
    p.at(58, 0, LINE.z, 0, () => {
      const hw = 7.4, hd = 4.4, h = 5.6;
      p.ink(C.brick, M.brick); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { p.face(-hw, hw, -1, h, hd); if (near) for (const x of [-4.6, 0, 4.6]) archWindow(p, "segment", x, 1.6, 2, 1.8, 0.5, hd, TIN, C.stone, M.block, d, 66); });
      p.at(0, 0, 0, PI / 2, () => p.face(-hd, hd, -1, h, hw));
      const g = hole("segment", 0, 5, -0.4, 4.6, 0.7, 4);
      p.at(0, 0, 0, -PI / 2, () => { p.ink(C.brick, M.brick); wall(p, -hd, hd, -1, h, [g], hw); reveal(p, g, hw - 0.5, hw, false); p.ink("#14161b", M.paint, { hollow: 0.9 }).face(-2.6, 2.6, -0.4, 5.4, hw - 0.5); if (near) { hood(p.ink(C.stone, M.block), g, 0.4, hw, hw + 0.16, 0, fine); p.ink(TIN, M.plank); for (const e of [-1, 1]) p.at(e * 2.6, 0, hw + 0.1, e * 1.2, () => p.box(e > 0 ? 0 : -2.4, e > 0 ? 2.4 : 0, 0.2, 4.7, -0.08, 0.08, "")); } });
      pitched(p, hw, hd, h, 4, 0.8, TIN, d, { gable: [C.brick, M.brick] });
      p.ink(C.slate, M.tin); box(p, -2, h + 3.4, 0, 4, 1.5, 1.6); p.ink(TIN, M.tin); box(p, -2, h + 4.9, 0, 4.6, 0.24, 2.2);
    });
  }

  function tower() {
    p.at(-42, 0, -16, 0, () => {
      p.ink(STONE, M.block).lathe([[2.7, -3], [2.4, 5.6]], 0, 0, 0, near ? 10 : 6, false); p.ink(C.stone, M.block).lathe([[2.4, 5.5], [3.1, 5.7], [3.1, 6]], 0, 0, 0, near ? 10 : 6, false);
      p.ink(C.crimson, M.slat).lathe([[3, 6], [3, 9.4]], 0, 0, 0, near ? 14 : 8, true); p.ink(C.ink, M.iron); if (near) for (const y of [6.4, 7.7, 9]) p.lathe([[3.04, 0], [3.1, 0.03], [3.1, 0.16], [3.04, 0.19]], 0, y, 0, 14, true);
      p.ink(TIN, M.tin).lathe([[3.6, 9.3], [0.1, 11.9]], 0, 0, 0, near ? 10 : 6, false); p.ink(C.brass).lathe([[0.16, 0], [0.24, 0.3], [0.02, 0.8]], 0, 11.8, 0, 6, true);
      if (!near) return;
      p.ink(C.ink, M.iron).rod(1.6, 6.2, 2.4, 2.6, 6.8, 5.6, 0.16).rod(2.6, 6.8, 5.6, 2.6, 4.2, 5.7, 0.13);
      p.ink(C.pale); for (const x of [-0.35, 0.35]) p.rod(x - 1.4, 0, 2.5, x - 1.4, 9.2, 3.05, 0.05); if (fine) for (let i = 0; i < 15; i++) p.rod(-1.75, 0.6 + i * 0.58, 2.54 + i * 0.033, -1.05, 0.6 + i * 0.58, 2.54 + i * 0.033, 0.03);
    });
  }
  /** The signal cabin: levers below, glass above. */
  function cabin() {
    p.at(16, 0.2, -21.6, 0, () => {
      around(p, 2.8, 2.2, (w, D, i) => {
        p.ink(STONE, M.block).face(-w, w, -1.4, 3.2, D); p.ink(TIN, M.plank).face(-w - 0.3, w + 0.3, 3.2, 4.2, D + 0.3); p.ink(C.white, M.glass, { phase: 101 + i * 35 }).quad(-w - 0.3, 4.2, D + 0.3, w + 0.3, 4.2, D + 0.3, w + 0.3, 6.4, D + 0.3, -w - 0.3, 6.4, D + 0.3, [0, 0, i % 2 ? 3 : 4, 0, i % 2 ? 3 : 4, 2, 0, 2]);
        if (near) p.ink(C.white).box(-w - 0.4, w + 0.4, 4.1, 4.3, D + 0.3, D + 0.42, "b").box(-w - 0.4, w + 0.4, 3.1, 3.3, D, D + 0.4, "b");
      });
      pitched(p, 3.1, 2.5, 6.4, 1.9, 0.8, TIN, d, { hip: 2.6 }); chimney(p, 1.8, 0.8, 0.6, 6.8, 9.2, C.brick, M.brick, near ? 1 : 0);
      if (near) { p.ink(TIMBER, M.plank); for (let i = 0; i < 9; i++) p.box(2.8 + i * 0.42, 3.24 + i * 0.42, 3.0 - i * 0.36, 3.1 - i * 0.36, -0.6, 0.6, ""); rail(p, 3, 0.6, 6.4, 0.6, 1.8, 1.4, C.white, 1, "log"); }
    });
  }
  /** An iron footbridge to the hill path. */
  function bridge() {
    const x = 33.6, y = 7.4, paint = TIN;
    p.at(x, 0, 0, 0, () => {
      p.ink(C.wood, M.plank).box(-1.2, 1.2, y - 0.16, y, -19, -2.2, ""); p.ink(paint, M.iron);
      for (const e of [-1.2, 1.2]) { p.box(e - 0.09, e + 0.09, y - 0.46, y - 0.1, -19, -2.2, ""); rail(p, e, -2.2, e, -19, y, 1.5, paint, d, "cross"); }
      for (const z of [-2.6, -5.2, -16, -18.6]) for (const e of [-1.1, 1.1]) p.box(e - 0.12, e + 0.12, 0, y - 0.1, z - 0.12, z + 0.12, "ud");
      for (const [a, b] of [[-2.6, -5.2], [-16, -18.6]] as const) for (const e of [-1.1, 1.1]) p.rod(e, 0.6, a, e, y - 0.6, b, 0.05).rod(e, 0.6, b, e, y - 0.6, a, 0.05);
      for (const z of [-2.4, -7.9, -13.4, -18.8]) for (const e of [-1.2, 1.2]) p.rod(e, y, z, e, y + 3, z, 0.06);
      p.at(0, 0, -10.6, PI / 2, () => pitched(p, 8.5, 1.25, y + 2.95, 1.1, 0.4, paint, 1, {}));
      // Stairs: down to the platform on one side, up to the hill on the other.
      const flight = (z: number, e: number, foot: number) => { const n = fine ? 18 : 9, run = 10.4; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; p.ink(C.wood, M.plank).box(...(e > 0 ? [1.2 + run * t0, 1.2 + run * t1] : [-1.2 - run * t1, -1.2 - run * t0]) as [number, number], y - (y - foot) * t1, y - (y - foot) * t1 + 0.12, z - 0.95, z + 0.95, ""); } p.ink(paint, M.iron); for (const q of [z - 1, z + 1]) { p.rod(e * 1.2, y - 0.1, q, e * (1.2 + run), foot, q, 0.13).rod(e * 1.2, y + 1.4, q, e * (1.2 + run), foot + 1.4, q, 0.07); for (let i = 0; i <= 6; i++) { const X = e * (1.2 + (run * i) / 6), Y = y - ((y - foot) * i) / 6; p.rod(X, Y, q, X, Y + 1.4, q, 0.05); } } };
      flight(-3.3, -1, FLOOR); flight(-18, 1, 0.8);
      if (fine) { person(p, out, 0.3, y, -9.4, PI / 2, 611, 5, "office"); person(p, out, 0.2, y, -11, PI / 2 + 0.3, 612, 8, "child"); }
    });
  }
  function signals() {
    for (const [x, z, e] of [[-45, -5.4, 1], [47.6, -11.6, -1]] as const) p.at(x, 0, z, PI / 2, () => {
      p.ink(C.white, M.iron).lathe([[0.3, -1.6], [0.2, 0.6], [0.12, 9]], 0, 0, 0, 6, true); p.ink(TIN).lathe([[0.2, 9], [0.26, 9.3], [0.02, 10]], 0, 0, 0, 6, true);
      p.at(0, 8.2, 0.16, 0, () => { const t = e > 0 ? 0.5 : 0, c = cos(t), q = sin(t), at = (a: number, b: number): Pt => [a * c - b * q, a * q + b * c]; p.ink(C.red); cut(p, [at(-0.4, -0.24), at(2.5, -0.24), at(2.5, 0.24), at(-0.4, 0.24)], 0, 0.08); p.ink(C.white); p.flat([at(1.7, -0.23), at(2.05, -0.23), at(2.05, 0.23), at(1.7, 0.23)], 0.1); });
      p.ink(e > 0 ? C.leaf : C.red, M.lamp, { phase: 8 }); cyl(p, -0.3, 7.7, 0.24, 0.18, 0.36, 7); p.shine(0, 0, 0, 5, 0.5, e > 0 ? 3 : 2);
    });
  }
  /** People with places to be. */
  function travellers() {
    if (!fine) return;
    for (const [x, z, yaw, pose, k, look] of [[-31, -4, PI, 5, 1, "office"], [-29.6, -3.7, PI + 0.3, 2, 2, "sadri"], [-24.4, -4.5, PI, 0, 3, "dupatta"], [-23.4, -4.4, PI, 8, 4, "child"], [-19.4, -2.2, 1.4, 7, 5, "worker"], [-12.6, -4.4, PI - 0.2, 6, 6, "kameez"], [-6.8, -4.6, PI, 3, 7, "youth"], [-0.8, -4.4, PI + 0.2, 0, 8, "braid"], [2, -1.6, 0.2, 4, 9, "elder"], [6.2, -4.5, PI, 5, 10, "kameez"], [8.2, -4.2, PI - 0.4, 2, 11, "dupatta"], [18.4, -4.6, PI, 0, 12, "office"], [23.4, -4, PI + 0.6, 8, 13, "child"], [24.4, -4.2, PI, 0, 14, "dupatta"], [-15.6, 19, 0.3, 2, 15, "office"], [-14.4, 19.6, -2.6, 2, 16, "kameez"], [3, 17.6, 0.4, 3, 17, "youth"], [12, 20.6, -0.6, 6, 18, "kameez"], [-3.4, 18, 0, 4, 19, "sadri"], [30, 17, -1.2, 0, 20, "braid"]] as const) person(p, out, x, z > 14.6 ? FLOOR - ((z - 14.6) / 15.4) * 0.36 : FLOOR, z, yaw, k * 23 + 7, pose, look);
    for (const [x, z, yaw, k] of [[-30.6, 0.6, PI, 1], [-29.5, 0.6, PI, 2], [-23, 0.6, PI, 3], [-8.6, 0.6, PI, 4], [7, 0.6, PI, 5], [8, 0.6, PI, 6], [10.9, 13.5, 0, 7], [-16.2, 13.5, 0, 8], [-17.2, 13.5, 0, 9], [21.4, 13.5, 0, 10]] as const) person(p, out, x, FLOOR, z, yaw, k * 31 + 3, 1);
    festoon(p, [-6.6, 5.2, 16.2], [6.6, 5.2, 16.2], 0.6, 14, d);
  }
};
