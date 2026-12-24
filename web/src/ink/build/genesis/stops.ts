import { BAYS, COURT, GATES, HALF, type Bay } from "@/lib/city/genesis/drive";
import { beside, facing } from "@/lib/city/genesis/roadside";
import { depthAt, flankOf, FOOT, rimOf } from "@/lib/city/genesis/stops";
import type { Spot } from "@/lib/city/junctions";
import { drawnLand } from "@/lib/city/relief";
import { put } from "../../land/passage";
import { chhatri } from "../house";
import type { Landmark } from "../landmarks";
import { gates } from "./gates";
import { lamp, sign } from "./road";
import { C, M, PI, board, climber, cos, flowerPot, max, min, pergola, person, round, seen, sin, type Extras, type Level, type Press } from "./roadKit";

/**
 * The stopping places of Founder's Drive: the garden with the name at the foot, a balcony over the
 * pond, the look-out over the city, a rest by the falls, and the court before the palace gates.
 */
const { abs, atan2, hypot } = Math;
const STONE = seen("#c79c76"), BASE = seen("#a9805f"), CAP = seen("#f0e1c4"), KERB = seen("#dcc6a2"), PATH = seen("#d8b799"), DARKER = seen("#a98672"), SETTS = seen("#b99d86"), PALE = seen("#d6bd9c"), CREAM = seen("#eadcc0"), BRONZE = seen("#4d4038"), BRASS = seen("#c9973f"), LAWN = seen("#7f8b3c"), SOIL = seen("#7f5a44"), BOX = seen("#4c6a31"), TILE = seen("#2f7d7a"), RED = seen("#b1452f"), WATER = seen("#2a7f86"), COPPER = seen("#4f9a8a");
const up = (q: Spot, y: number): Spot => [q[0], q[1] + y, q[2]];

/**
 * A pierced stone rail from a to b on the edge of a terrace, on a wall that goes down to the
 * ground. (cx, cz) is a point on the terrace, so the wall knows which way is out.
 */
function rim(p: Press, a: Spot, b: Spot, cx: number, cz: number, d: Level, pier: "ball" | "lamp" | "plain") {
  const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, l = hypot(b[0] - a[0], b[2] - a[2]);
  let nx = (b[2] - a[2]) / l, nz = -(b[0] - a[0]) / l;
  if (nx * (mx - cx) + nz * (mz - cz) < 0) { nx = -nx; nz = -nz; }
  const yaw = atan2(nx, nz), flip = cos(yaw) * (b[0] - a[0]) - sin(yaw) * (b[2] - a[2]) < 0, A = flip ? b : a, B = flip ? a : b, y = (a[1] + b[1]) / 2, k = (B[1] - A[1]) / l, L = l / 2;
  const land = (q: Spot) => min(...[0.6, 2.4, 4.5].map((o) => drawnLand(q[0] + nx * o, q[2] + nz * o))) - 1.4, low = min(-1.2, land(A) - A[1], land(B) - B[1]);
  p.at(mx, y, mz, yaw, () => {
    const bar = (y0: number, y1: number, z: number, way = 1, z1 = z) => { const s = -L * k, e = L * k; if (way > 0) p.quad(-L, y0 + s, z, L, y0 + e, z, L, y1 + e, z1, -L, y1 + s, z1); else p.quad(L, y0 + e, z, -L, y0 + s, z, -L, y1 + s, z1, L, y1 + e, z1); }, flat = (y1: number, z0: number, z1: number) => p.quad(-L, y1 - L * k, z1, L, y1 + L * k, z1, L, y1 + L * k, z0, -L, y1 - L * k, z0);
    const lean = 0.34 - low * 0.06;
    p.ink(STONE, M.block);
    if (!d) { bar(low, 1.5, lean, 1, 0.34); bar(0, 1.5, -0.3, -1); p.ink(CAP); flat(1.5, -0.3, 0.34); return; }
    bar(low, 0.5, lean, 1, 0.34); bar(0, 0.5, -0.3, -1);
    // Tall walls show how they were built: a row of long stones every few courses.
    p.ink(BASE, M.block); for (let q = -4.5; q > low + 2; q -= 5.5) { const z = 0.34 - q * 0.06; p.quad(-L, q - L * k, z + 0.16, L, q + L * k, z + 0.16, L, q + 0.6 + L * k, z + 0.12, -L, q + 0.6 - L * k, z + 0.12); }
    // The highest walls carry blind arches, like the bastions of an old fort.
    if (low < -9 && L > 1.2) {
      const h = min(10, -low - 5), top = -1.9, spring = top - L * 0.8, z = (y: number) => 0.4 - y * 0.06;
      for (const [c, w, lift, m] of [[CAP, L * 0.74, 0.02, M.plaster], [BASE, L * 0.6, 0.07, M.block]] as const) {
        const k = w / (L * 0.74), rows = [[top - h, 1], [spring, 1], [spring + L * 0.42 * k, 0.8], [spring + L * 0.66 * k, 0.45], [spring + L * 0.8 * k, 0.02]] as const;
        p.ink(c, m, { hollow: c === BASE ? 0.3 : 0, line: 1 });
        for (let i = 1; i < rows.length; i++) { const [y0, a] = rows[i - 1]!, [y1, b] = rows[i]!; p.quad(-w * a, y0, z(y0) + lift, w * a, y0, z(y0) + lift, w * b, y1, z(y1) + lift, -w * b, y1, z(y1) + lift); }
      }
    }
    p.ink(CAP, M.plaster, { phase: 200 }); bar(0.32, 0.5, 0.44); flat(0.5, -0.4, 0.44);
    p.ink(CAP, M.jali, { phase: 40, line: 1 }); bar(0.5, 1.34, 0.06); bar(0.5, 1.34, -0.06, -1);
    p.ink(CAP, M.plaster, { phase: 200 }); bar(1.34, 1.54, 0.26); bar(1.34, 1.54, -0.26, -1); flat(1.54, -0.26, 0.26);
  });
  if (!d) return;
  p.at(a[0], a[1], a[2], yaw, () => {
    const w = pier === "lamp" ? 0.55 : 0.36, h = pier === "lamp" ? 1.8 : 1.64;
    p.ink(STONE, M.block).box(-w, w, -0.2, h, -w, w, "ud"); p.ink(CAP, M.plaster, { phase: 200 }).box(-w - 0.12, w + 0.12, h, h + 0.18, -w - 0.12, w + 0.12, "d");
    if (pier === "ball" && d > 1) p.lathe([[0.18, 0], [0.13, 0.1], [0.32, 0.28], [0.36, 0.48], [0.28, 0.68], [0.08, 0.82]], 0, h + 0.18, 0, 9, true);
    if (pier === "lamp") p.at(0, h + 0.18, 0, PI, () => lamp(p, d, 3.3, 3));
  });
}
/** A stone bench. */
function bench(p: Press, x: number, y: number, z: number, yaw: number, d: Level) {
  if (!d) return;
  p.at(x, y, z, yaw, () => { p.ink(STONE, M.block); for (const e of [-1, 1]) p.box(e * 1.1 - 0.2, e * 1.1 + 0.2, 0, 0.6, -0.34, 0.34, "ud"); p.ink(CAP, M.plaster, { phase: 200 }).box(-1.6, 1.6, 0.6, 0.78, -0.42, 0.42, ""); });
}
/** A look-out telescope on a bronze foot. It points along +z. */
function telescope(p: Press, x: number, y: number, z: number, yaw: number, d: Level) {
  if (!d) return;
  p.at(x, y, z, yaw, () => {
    p.ink(KERB, M.block).lathe([[0.62, 0], [0.62, 0.22], [0.02, 0.23]], 0, 0, 0, 8, false);
    p.ink(BRONZE, M.iron).lathe([[0.3, 0.22], [0.12, 0.42], [0.1, 1.5], [0.22, 1.62], [0.1, 1.72]], 0, 0, 0, 8, true);
    p.ink(TILE, M.tin).rod(0, 1.94, -0.5, 0, 2.02, 0.6, 0.27); p.ink(BRASS, M.tin).rod(0, 2.01, 0.52, 0, 2.03, 0.8, 0.31).rod(0, 1.93, -0.72, 0, 1.95, -0.44, 0.13);
  });
}

/* ---- the three look-outs ---- */
function lookout(p: Press, b: Bay, d: Level, out: Extras) {
  const f = flankOf(b), s0 = b.s - b.half, n = round((b.half * 2) / (d ? 3.6 : 7)), at = (s: number, o: number, y = 0): Spot => beside(f, s, o, y), [cx, cy, cz] = at(b.s, b.deep / 2), near = d > 0;
  const strip = (a: number, z: number, o0: number, o1: number, p1: number, y: number) => put(p, at(a, o0, y), at(z, o0, y), at(z, p1, y), at(a, o1, y), 0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = s0 + (b.half * 2 * i) / n, z = s0 + (b.half * 2 * (i + 1)) / n, A = depthAt(b, a) - 0.2, Z = depthAt(b, z) - 0.2;
    p.ink(SETTS, M.yard, { line: 0 }); strip(a, z, 0, 6.2, 6.2, 0.1);
    p.ink(KERB, M.block, { line: 1 }); strip(a, z, 6.2, 6.75, 6.75, 0.12);
    p.ink(PATH, M.paving, { line: 0 }); strip(a, z, 6.75, A, Z, 0.1);
  }
  if (near) {
    // Marked bays for a few cars.
    p.ink(CREAM, M.mark, { line: 0 });
    for (let s = s0 + 4; s < b.s + b.half - 3; s += 10.5) put(p, at(s - 0.12, 0.8, 0.14), at(s + 0.12, 0.8, 0.14), at(s + 0.12, 5.7, 0.14), at(s - 0.12, 5.7, 0.14), 0, 1, 0);
  }
  const line = rimOf(b), lamps = b.name === "city" ? [2, 6, line.length - 3] : [2, line.length - 3];
  for (let i = 0; i < line.length - 1; i++) rim(p, line[i]!, line[i + 1]!, cx, cz, d, lamps.includes(i) ? "lamp" : i % 2 ? "plain" : "ball");
  const e = line[line.length - 1]!;
  if (near) p.at(e[0], e[1], e[2], 0, () => { p.ink(STONE, M.block).box(-0.36, 0.36, -0.2, 1.64, -0.36, 0.36, "ud"); p.ink(CAP, M.plaster, { phase: 200 }).box(-0.48, 0.48, 1.64, 1.82, -0.48, 0.48, "d"); });
  /** Works at a place on the terrace with z looking out over the parapet. */
  const face = (s: number, o: number, make: () => void) => { const [x, y, z] = at(s, o, 0.1); p.at(x, y, z, facing(f, s) + PI, make); };
  if (d) sign(p, out, f, b.side < 0 ? s0 - 6 : b.s + b.half + 6, "lookout", d, 2, 3.6, b.side > 0);

  if (b.name === "city") {
    // A domed kiosk on the tip of the look-out, with the whole city at its feet.
    const [x, y, z] = at(b.s + 1, b.deep - 4.4, 0.1);
    p.at(x, y, z, facing(f, b.s + 1), () => {
      if (near) p.ink(CAP, M.plaster, { phase: 200 }).lathe([[3.9, 0], [3.9, 0.22], [3.5, 0.22], [3.5, 0.44], [0.02, 0.45]], 0, 0, 0, d > 1 ? 16 : 8, false);
      chhatri(p, 0, 0.44, 0, 2.6, { wall: CAP, trim: CAP }, COPPER, d, 6);
      p.shine(0, 0, 0, 8, 0.9, 1);
    });
    for (const [s, o] of [[b.s - 9.5, b.deep - 1.7], [b.s + 11, b.deep - 1.7]] as const) face(s, o, () => telescope(p, 0, 0, 0, 0, d));
    for (const s of [b.s - 6, b.s + 7]) face(s, b.deep - 2.6, () => bench(p, 0, 0, 0, 0, d));
    if (near) {
      face(b.s - 9.5, b.deep - 2.8, () => person(p, out, 0, 0, 0, 0, 901, 7, "office"));
      face(b.s - 6, b.deep - 2.7, () => { person(p, out, -0.6, 0, 0, 0, 905, 1, "kameez"); person(p, out, 0.7, 0, 0, 0.1, 906, 1, "dupatta"); });
      face(b.s + 3.2, b.deep - 1.7, () => person(p, out, 0, 0, 0, 0.3, 911, 4, "youth"));
      face(b.s + 13, b.deep - 2.6, () => { person(p, out, 0, 0, 0, 0.6, 915, 3, "youth"); person(p, out, 1.5, 0, 0.3, -0.5, 916, 8, "braid"); });
    }
  } else if (b.name === "pond") {
    // A pergola with flowers over a long seat, high above the water.
    const [x, y, z] = at(b.s, b.deep - 3.2, 0.1);
    p.at(x, y, z, facing(f, b.s) + PI, () => {
      pergola(p, -6.4, 6.4, -1.9, 1.9, 0, 3.9, d, { post: "stone", pillar: CAP, vine: ["magenta", "white"], full: 0.7, seed: 7, bay: 4.3 });
      for (const e of [-1, 1]) bench(p, e * 3, 0, 0.2, 0, d);
      if (near) { person(p, out, -3.4, 0, 0.1, 0.1, 921, 1, "elder"); person(p, out, -2.2, 0, 0.1, -0.2, 922, 1, "sadri"); person(p, out, 5.2, 0, 1.1, 0.1, 925, 3, "braid"); }
    });
  } else {
    // By the falls the rail stays open to the water. A stone table shows the names of the peaks.
    const [x, y, z] = at(b.s, b.deep - 4, 0.1);
    if (near) p.at(x, y, z, facing(f, b.s) + PI, () => {
      p.ink(STONE, M.block).lathe([[0.7, 0], [0.55, 0.9], [1.1, 1.02]], 0, 0, 0, 10, false); p.ink(BRASS, M.tin).lathe([[1.1, 1.02], [1.1, 1.14], [0.02, 1.16]], 0, 0, 0, 14, false);
      person(p, out, -1.7, 0, -0.7, 0.4, 931, 0, "worker"); person(p, out, 1.5, 0, -1, -0.5, 932, 3, "youth");
    });
    for (const s of [b.s - 7.5, b.s + 7.5]) face(s, b.deep - 2.6, () => bench(p, 0, 0, 0, 0, d));
    // After dark the falls are lit from below.
    p.shine(2037, 114, -444, 11.5, 1.1, 3); p.shine(2037, 143, -463, 9, 0.9, 3);
  }
  void cy;
}

/* ---- the foot of the hill ---- */
/** The garden with the name of the place, seen by everyone who comes along Chinar road. */
function arrival(p: Press, d: Level, out: Extras) {
  const { sign: s, lodge } = FOOT, near = d > 0;
  p.at(s.x, s.y, s.z, s.yaw, () => {
    p.ink(LAWN, M.lawn, { line: 1 }).slab(-s.w, s.w, -s.d, s.d, 0.06);
    // The wall of names between a tall pier and a low one.
    p.ink(STONE, M.block).box(-8.6, 9.2, -1.5, 4.9, -0.9, 0.4, "d");
    p.ink(BASE, M.block).box(-8.7, 9.3, -1.5, 0.8, -1, 0.62, "d");
    p.ink(CAP, M.plaster, { phase: 200 }).box(-8.8, 9.5, 4.9, 5.25, -1.15, 0.7, d > 1 ? "" : "d");
    board(p, out, "genesis", 0.4, 2.9, 0.42, 13, BRASS, 0.2);
    p.ink(STONE, M.block).box(-11, -8.4, -1.5, 8.2, -1.7, 0.9, "d"); p.ink(BASE, M.block).box(-11.2, -8.2, -1.5, 1.2, -1.9, 1.1, "d"); p.ink(CAP, M.plaster, { phase: 200 }).box(-11.3, -8.1, 8.2, 8.6, -2, 1.2, "");
    p.ink(STONE, M.block).box(9.2, 11.2, -1.5, 3.4, -1.3, 0.8, "d"); p.ink(CAP, M.plaster, { phase: 200 }).box(9, 11.4, 3.4, 3.75, -1.5, 1, "");
    if (near) {
      // A lotus in red and gold, the sign of the palace, on the tall pier.
      p.at(-9.7, 5.7, 0.92, 0, () => { for (const [a, r, c] of [[1.25, 1.3, RED], [-1.25, 1.3, RED], [0.68, 1.6, RED], [-0.68, 1.6, RED], [0, 1.8, BRASS]] as const) { const u = sin(a), v = cos(a), q = 0.36; p.ink(c, M.paint, { line: 1 }).quad(0, -0.4, 0.05, u * r * 0.5 + v * q, -0.4 + v * r * 0.5 - u * q, 0.09, u * r, -0.4 + v * r, 0.05, u * r * 0.5 - v * q, -0.4 + v * r * 0.5 + u * q, 0.09); } });
      p.at(-9.7, 8.6, -0.4, 0, () => lamp(p, d, 0.6, 3)); p.at(10.2, 3.75, -0.25, 0, () => lamp(p, d, 0.5, 3));
      // Lamps under the board and a long basin in front of the wall, with small jets.
      for (const x of [-5, 0.4, 5.8]) { p.shine(x, 0.4, 2.2, 6, 0.9, 1); p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.5, x + 0.5, 0.86, 1.02, 0.66, 0.82, "d"); }
      p.ink(CAP, M.plaster, { phase: 200 }).box(-7.4, 7.6, 0, 0.62, 1.7, 2.1, "d").box(-7.4, 7.6, 0, 0.62, 4.2, 4.6, "d").box(-7.4, -7, 0, 0.62, 2.1, 4.2, "d").box(7.2, 7.6, 0, 0.62, 2.1, 4.2, "d");
      p.ink(WATER, M.water, { line: 1 }).slab(-7, 7.2, 2.1, 4.2, 0.46);
      if (d > 1) { p.ink(seen("#e9f1ec"), M.water, { line: 1 }); for (let i = 0; i < 5; i++) p.lathe([[0.09, 0], [0.05, 0.9], [0.16, 1.15], [0.02, 1.3]], -5.6 + i * 2.8, 0.46, 3.15, 6, true); }
      climber(p, 4.6, 9, 2.6, 5.3, 0.42, d, { hue: ["magenta", "crimson"], seed: 5, over: 0.8, deep: 0.6 });
      for (const [x, w] of [[-4.2, 6], [3.8, 7]] as const) { p.ink(SOIL, M.earth).slab(x - w / 2, x + w / 2, 5.1, 6.6, 0.12); p.ink(BOX, M.leaf).box(x - w / 2, x + w / 2, 0.1, 0.62, 6.6, 7.1, "d"); }
    } else { p.ink(C.glow, M.lamp, { phase: 9 }).box(-9.9, -9.5, 8.6, 9.6, -0.6, -0.2, "d"); }
  });
  // The gate lodge: a small domed room with a guard who greets everyone.
  p.at(lodge.x, lodge.y, lodge.z, lodge.yaw, () => {
    p.ink(PALE, M.yard, { line: 1 }).slab(-lodge.w, lodge.w, -lodge.d, lodge.d, 0.07);
    p.ink(STONE, M.block).lathe([[2.7, -1.2], [2.7, 0.9]], 0, 0, 0, 8, false, PI / 8); p.ink(CAP, M.plaster, { phase: 200 }).lathe([[2.85, 0.9], [2.85, 1.12], [2.4, 1.14]], 0, 0, 0, 8, false, PI / 8);
    p.ink(CAP, M.glass, { phase: 31, line: 1 }).lathe([[2.3, 1.12], [2.3, 3.5]], 0, 0, 0, 8, false, PI / 8);
    if (near) { p.ink(CAP, M.plaster, { phase: 200 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; p.box(sin(a) * 2.42 - 0.16, sin(a) * 2.42 + 0.16, 1.1, 3.6, cos(a) * 2.42 - 0.16, cos(a) * 2.42 + 0.16, "ud"); } }
    p.ink(CAP, M.plaster, { phase: 200 }).lathe([[2.4, 3.5], [3.6, 3.62], [3.6, 3.82], [2.4, 4.2]], 0, 0, 0, 8, false, PI / 8);
    p.ink(COPPER, M.tin).lathe([[2.3, 4.2], [2.45, 4.7], [2, 5.7], [1, 6.4], [0.2, 6.8], [0.06, 7.7]], 0, 0, 0, d > 1 ? 12 : 8, true);
    p.shine(0, 0, 0, 10, 1.1, 1);
    if (!near) return;
    // A raised barrier, because visitors are welcome, and the board with the name of the drive.
    p.ink(BRONZE, M.iron).box(4.6, 5.1, 0, 1.5, 2.2, 2.7, "d"); p.ink(CAP).rod(4.85, 1.3, 2.45, 6.2, 8.2, 2.45, 0.11); for (let i = 0; i < 4; i++) p.ink(RED).rod(4.97 + i * 0.36, 1.95 + i * 1.8, 2.45, 5.14 + i * 0.36, 2.85 + i * 1.8, 2.45, 0.125);
    person(p, out, 3.4, 0, 3.5, 0.3, 941, 8, "sadri"); person(p, out, -3.9, 0, 3.4, 0.2, 944, 3, "kameez");
  });
}

/* ---- the court before the gates ---- */
function court(p: Press, d: Level, out: Extras) {
  const { x, y, z, r } = COURT, n = d > 1 ? 48 : d ? 32 : 20, H = 0.1;
  p.at(x, y, z, 0, () => {
    const ring = (r0: number, r1: number, h = H) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; put(p, [cos(a) * r0, h, sin(a) * r0], [cos(b) * r0, h, sin(b) * r0], [cos(b) * r1, h, sin(b) * r1], [cos(a) * r1, h, sin(a) * r1], 0, 1, 0); } };
    // Rings of pale and dark setts round a compass of eight points.
    for (const [a, b, c, m] of [[0.01, 7.4, PALE, M.yard], [7.4, 8.2, DARKER, M.yard], [8.2, 14.6, SETTS, M.yard], [14.6, 15.4, KERB, M.block], [15.4, r - 0.2, PALE, M.yard]] as const) { p.ink(c, m, { line: 1 }); ring(b, a); }
    if (d) for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI, R = i % 2 ? 4.6 : 7, w = 0.36, L = [cos(a) * R, sin(a) * R] as const, A = [cos(a - w) * 1.9, sin(a - w) * 1.9] as const, B = [cos(a + w) * 1.9, sin(a + w) * 1.9] as const, up3 = (q: readonly [number, number]): Spot => [q[0], H + 0.03, q[1]];
      p.ink(i % 2 ? BRASS : RED, M.block, { line: 1 }); put(p, [0, H + 0.03, 0], up3(A), up3(L), up3(L), 0, 1, 0); p.ink(i % 2 ? RED : CREAM, M.block, { line: 1 }); put(p, [0, H + 0.03, 0], up3(B), up3(L), up3(L), 0, 1, 0);
    }
  });
  // On the side of the valley a rail with the view, on the side of the hill a garden wall.
  const on = (a: number, k: number): Spot => [x + cos(a) * k, y, z + sin(a) * k], m = 12;
  for (let i = 0; i < m; i++) { const a = 0.32 + (i / m) * 2.5, b = 0.32 + ((i + 1) / m) * 2.5; rim(p, on(a, r - 0.6), on(b, r - 0.6), x, z, d, i % 4 === 2 ? "lamp" : i % 2 ? "plain" : "ball"); }
  const from = PI + 0.42, to = 2 * PI - 0.46, k = 13;
  for (let i = 0; i < k; i++) {
    const a = from + ((to - from) * i) / k, b = from + ((to - from) * (i + 1)) / k, A = on(a, r - 0.4), B = on(b, r - 0.4), m0 = (a + b) / 2, l = hypot(B[0] - A[0], B[2] - A[2]) / 2, h = 2.1 + 1.5 * sin(((i + 0.5) / k) * PI);
    p.at((A[0] + B[0]) / 2, y, (A[2] + B[2]) / 2, atan2(-cos(m0), -sin(m0)), () => {
      p.ink(STONE, M.block).box(-l - 0.06, l + 0.06, -0.3, h, -0.8, 0, "db"); p.ink(CAP, M.plaster, { phase: 200 }).box(-l - 0.14, l + 0.14, h, h + 0.28, -0.95, 0.14, "d");
      p.ink(LAWN, M.lawn, { line: 1 }).quad(-l - 0.3, h - 0.2, -0.8, l + 0.3, h - 0.2, -0.8, l + 1.2, h + 0.4, -7, -l - 1.2, h + 0.4, -7);
      if (!d) return;
      p.ink(BASE, M.block).box(-l - 0.06, l + 0.06, 0, 0.7, 0, 0.14, "db");
      if (i % 4 === 1) climber(p, -l * 0.8, l * 0.8, 0.8, h + 0.2, 0.04, d, { hue: i % 8 === 1 ? ["white", "rose"] : ["magenta"], seed: i + 3, over: 0.8, deep: 0.5 });
      if (i % 4 === 3) flowerPot(p, 0, 0, 1.2, 1.9, d, RED, i % 8 === 3 ? "white" : "magenta", i);
      if (i % 6 === 0) p.at(0, 0, 1.3, 0, () => lamp(p, d, 5, 2.4));
    });
  }
  if (d) { person(p, out, x + 4, y, z + 19.6, 0.1, 951, 4, "office"); person(p, out, x - 2.2, y, z + 20.2, -0.2, 952, 0, "dupatta"); person(p, out, x - 13.4, y, z - 8.6, 0.9, 955, 6, "worker"); }
  void abs; void max; void HALF;
}

/** Everything of this file as landmarks. The gatehouse is drawn by the palace. */
export function stopPieces(): Landmark[] {
  return [
    { name: "Arrival garden", x: 1735, z: -32, blocks: [], draw: (p, _h, d, out) => arrival(p, d, out) },
    ...BAYS.map((b): Landmark => { const [x, , z] = beside(flankOf(b), b.s, b.deep / 2); return { name: "Look-out, " + b.name, x, z, blocks: [], draw: (p, _h, d, out) => lookout(p, b, d, out) }; }),
    { name: "Court of the gates", x: COURT.x, z: COURT.z, blocks: [], draw: (p, _h, d, out) => court(p, d, out) },
    { name: "Palace gates", x: GATES.x, z: GATES.z, blocks: [], draw: (p, high, d, out) => { p.at(GATES.x, GATES.y, GATES.z, GATES.yaw, () => high.at(GATES.x, GATES.y, GATES.z, GATES.yaw, () => gates(p, high, d, out))); } },
  ];
}
void up;
