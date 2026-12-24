import { C, M, PI, abs, ball, board, box, circle, cos, cut, festoon, floor, footing, max, min, person, postLamp, rnd, ropeBed, seen, sin, slabOf, stall, type Draw, type Press, type Pt, type V3 } from "./kit";
import { RUBBER, drum, star, tyre, tyreStack, upright } from "./workshop";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";

/**
 * The Margalla petrol oasis, built in 1962 when the valley road was new. The architect
 * drew one shape and used it everywhere: a lily pad. Two stand over the pumps, one over
 * the shop, a small one over the tyre man, and the water tower is the bud. Ripples run
 * out from every stem. After dark the pads are the only light for miles.
 *
 * Everything is drawn in a frame turned to face the road: x runs along it, +z points at it.
 */
export const TURN = 0.58;
const LIT = seen("#ffdb92"), FLARE = [seen("#eeb467"), seen("#f8c87a")] as const, SHELL = seen("#f4ead8"), PETAL = seen("#e2a24c"), SLAB = seen("#cfb49a"), STAGE = seen("#e6a94e");
/** The pads over the pumps: x, z, radius, height of the ceiling, half length of the island. */
const PADS = [[10.5, 25, 10.6, 7.1, 5.4], [-5.8, 27, 7.6, 8.9, 4.2]] as const;

/** A flat patch that looks up, or down, whichever way its corners are listed. */
function skin(p: Press, o: V3[], up = true) {
  let area = 0;
  o.forEach(([x, , z], i) => { const [u, , v] = o[(i + 1) % o.length]!; area += x * v - u * z; });
  const l = area > 0 === up ? [...o].reverse() : o;
  for (let i = 1; i + 1 < l.length; i += 2) p.quad(...l[0]!, ...l[i]!, ...l[i + 1]!, ...(l[i + 2] ?? l[i + 1]!));
}
const turnTo = (r: number, a: number, y = 0): V3 => [sin(a) * r, y, cos(a) * r];

export const petrol: Draw = (p, _high, d, out) => void p.at(0, 0, 0, TURN, () => {
  const near = d > 0, fine = d > 1, g = footing(WORLD_DESTINATIONS.find((v) => v.archetype === "petrol")!), c = cos(TURN), s = sin(TURN);
  const land = (x: number, z: number) => g(x * c + z * s, z * c - x * s);
  // The slabs of the forecourt: a grid whose far edge follows the foot of the hill, and the exact height of its surface.
  const GX = fine ? 12 : near ? 6 : 3, GZ = fine ? 6 : near ? 3 : 2, col = (i: number) => -27 + (60 * i) / GX, foot = (i: number) => 5 + 6.4 * max(0, (col(i) - 4) / 29) ** 1.3;
  const corner = (i: number, j: number): V3 => { const x = col(i), a = foot(i), z = a + ((39.4 - a) * j) / GZ; return [x, land(x, z) + 0.1, z]; };
  const top = (x: number, z: number) => {
    const u = min(GX - 1e-6, max(0, ((x + 27) / 60) * GX)), i = floor(u), a = u - i, k = foot(i) * (1 - a) + foot(i + 1) * a, v = min(GZ - 1e-6, max(0, ((z - k) / (39.4 - k)) * GZ)), j = floor(v), b = v - j;
    const P = corner(i, j)[1], Q = corner(i + 1, j)[1], R = corner(i, j + 1)[1], S = corner(i + 1, j + 1)[1];
    return a + b < 1 ? P + a * (Q - P) + b * (R - P) : S + (1 - a) * (R - S) + (1 - b) * (Q - S);
  };
  /** Draws on the ground at this point. */
  const on = (x: number, z: number, yaw: number, make: () => void, y = 0) => p.at(x, land(x, z) + y, z, yaw, make);

  forecourt();
  PADS.forEach(([x, z, r, y, l], i) => on(x, z, 0, () => { pad(r, y); island(l, i); }));
  sign();
  on(-10.6, 42, 0.1, totem);
  on(-18, 13, 0.3, kiosk);
  bank();
  p.at(-15.4, 0, -9.6, 0, tower);
  on(-35, 33, 1, coach);
  on(32.5, 14, -0.5, tyreMan);
  tea();
  if (!near) return;
  on(-28, 0.4, 0.64, prayer);
  extras();
  if (fine) crew();

  /** Old concrete in big slabs, laid over the slope down to the road. */
  function forecourt() {
    const under = (x: number, z: number) => PADS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + 2) ** 2);
    for (let i = 0; i < GX; i++) for (let j = 0; j < GZ; j++) p.ink(SLAB, M.paving, { glow: under((col(i) + col(i + 1)) / 2, corner(i, j)[2] + 17 / GZ) ? 0.42 : 0 }).quad(...corner(i, j + 1), ...corner(i + 1, j + 1), ...corner(i + 1, j), ...corner(i, j));
    // Two ways in, each opening like a funnel towards the road.
    for (const [a, b, e, f] of [[-24, -12.5, -28, -9], [13.5, 26, 10, 31]] as const) { p.ink(SLAB, M.paving); const k = near ? 3 : 1, r = near ? 2 : 1, q = (i: number, j: number): V3 => { const t = j / r, x0 = a + (e - a) * t, x1 = b + (f - b) * t, x = x0 + ((x1 - x0) * i) / k, z = 39.4 + 9.6 * t; return [x, land(x, z) + 0.1, z]; }; for (let i = 0; i < k; i++) for (let j = 0; j < r; j++) p.quad(...q(i, j + 1), ...q(i + 1, j + 1), ...q(i + 1, j), ...q(i, j)); }
    if (!near) return;
    // Ripples, painted round every stem. Each ring lies a hair above the one before.
    let lift = 0.03;
    for (const [x, z, r] of PADS) for (const [k, w, paint] of [[1.24, 0.34, C.teal], [0.98, 0.5, C.cream], [0.7, 0.6, C.teal]] as const) {
      const N = fine ? 32 : 14; p.ink(paint, M.mark, { glow: 0.5 }); lift += 0.01;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * PI, b = ((i + 1) / N) * 2 * PI, at = (t: number, q: number): V3 => { const u = x + sin(t) * q, v = z + cos(t) * q; return [u, top(u, v) + lift, v]; }, [, , mz] = at((a + b) / 2, r * k);
        if (mz < 38.6) skin(p, [at(a, r * k + w), at(b, r * k + w), at(b, r * k - w), at(a, r * k - w)]);
      }
    }
    // A strip of garden between the two ways in, behind a kerb painted red and cream.
    const n = fine ? 20 : 10, G = (k: number, y: number) => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * 2 * PI, u = sin(a), v = cos(a), x = 1.4 + Math.sign(u) * abs(u) ** 0.6 * (8.4 - k), z = 41.9 + Math.sign(v) * abs(v) ** 0.7 * (2.1 - k); return [x, land(x, z) + y, z]; });
    const o = G(0, 0.3), q = G(0.45, 0.32), m: V3 = [1.4, land(1.4, 41.9) + 0.42, 41.9];
    o.forEach((a, i) => { const j = (i + 1) % n, b = o[j]!; p.ink(i % 2 ? C.cream : C.crimson).quad(a[0], a[1] - 0.6, a[2], b[0], b[1] - 0.6, b[2], ...b, ...a).quad(...a, ...b, ...q[j]!, ...q[i]!); });
    p.ink(C.leaf, M.lawn); q.forEach((a, i) => skin(p, [m, a, q[(i + 1) % n]!]));
    // The coach has worn a track from the road to the tea.
    p.ink(seen("#b88a60"), M.earth); const w = Array.from({ length: 12 }, (_, i): V3 => { const a = (i / 12) * 2 * PI, u = cos(a) * (11.5 + (i % 3)), v = sin(a) * (4.4 + (i % 2) * 0.7), x = -36.5 + u * 0.84 - v * 0.54, z = 32.4 + u * 0.54 + v * 0.84; return [x, land(x, z) + 0.07, z]; }), e: V3 = [-36.5, land(-36.5, 32.4) + 0.08, 32.4]; w.forEach((a, i) => skin(p, [e, a, w[(i + 1) % 12]!]));
    for (const [x, z] of [[7, 27], [15, 27], [10.5, 20], [-6, 30.5], [-6, 23]] as const) p.shine(x, land(x, z), z, 12, 1.25, 1);
  }

  /** The edge and the top of a pad. Cream, crimson, a tube of amber light, white shell. */
  function brim(r: number, y: number, n: number) {
    p.ink(C.cream, M.paint, { glow: 0.4 }).lathe([[r - 0.3, y], [r + 0.03, y + 0.07], [r + 0.08, y + 0.3]], 0, 0, 0, n, true);
    p.ink(C.crimson, M.paint, { glow: 0.5 }).lathe([[r + 0.08, y + 0.3], [r + 0.1, y + 0.66]], 0, 0, 0, n, true);
    p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[r + 0.1, y + 0.66], [r + 0.24, y + 0.73], [r + 0.1, y + 0.81]], 0, 0, 0, n, true);
    p.ink(SHELL).lathe([[r + 0.1, y + 0.81], [r * 0.7, y + 1.04], [0.02, y + 1.24]], 0, 0, 0, n, true);
    // From the air: a red ring and the star of the house, painted on the roof.
    const over = (q: number) => (q > r * 0.7 ? y + 0.81 + ((r + 0.1 - q) / (r * 0.3 + 0.1)) * 0.23 : y + 1.04 + (1 - q / (r * 0.7)) * 0.2) + 0.05;
    p.ink(C.crimson, M.paint, { line: 1 }).lathe([[r * 0.93, over(r * 0.93)], [r * 0.8, over(r * 0.8)]], 0, 0, 0, n, true);
    if (!near) return;
    p.ink(C.teal, M.paint, { line: 1 });
    const tip = (i: number): V3 => { const q = r * (i % 2 ? 0.27 : 0.62), a = (i / 16) * 2 * PI; return [sin(a) * q, over(q), cos(a) * q]; };
    for (let i = 0; i < 16; i++) skin(p, [[0, over(0) + 0.01, 0], tip(i), tip(i + 1)]);
  }
  /** A pad on its stem. The ceiling holds the light. */
  function pad(r: number, y: number) {
    const n = fine ? 32 : near ? 24 : 10, up = (q: number) => y - 0.3 * max(0, 1 - (q - 3.4) / (r - 3.7));
    const m = fine ? 14 : near ? 8 : 5; p.ink(SHELL, M.paint, { glow: 0.55 }).lathe([[1.15, -0.4], [0.7, 0.9], [0.54, y * 0.44], [0.7, y * 0.64], [1.1, y * 0.79]], 0, 0, 0, m, true);
    p.ink(FLARE[0], M.lamp, { phase: 8 }).lathe([[1.08, y * 0.79 - 0.03], [1.62, y * 0.79 + 0.52]], 0, 0, 0, n, true).ink(FLARE[1], M.lamp, { phase: 8 }).lathe([[1.62, y * 0.79 + 0.52], [2.4, y - 0.56]], 0, 0, 0, n, true);
    p.ink(LIT, M.lamp, { phase: 8 }).lathe([[2.4, y - 0.56], [3.4, y - 0.3], [r - 0.3, y]], 0, 0, 0, n, true);
    brim(r, y, n);
    if (!near) return;
    p.ink(C.copper).lathe([[0.62, y * 0.5], [0.72, y * 0.52], [0.7, y * 0.56]], 0, 0, 0, fine ? 14 : 8, true);
    // A lotus in gold, and a lamp at the tip of every petal.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI, q = (u: number, t: number, lift = 0.03) => turnTo(u, a + t, up(u) - lift), R = r - 0.5;
      p.ink(PETAL, M.lamp, { phase: 8 }); skin(p, [q(3.5, -0.06), q(3.4 + (R - 3.4) * 0.42, -0.19), q(R * 0.86, 0), q(3.4 + (R - 3.4) * 0.42, 0.19), q(3.5, 0.06)], false);
      p.ink(LIT, M.lamp, { phase: 8, line: 1 }); skin(p, [q(3.7, -0.02, 0.05), q(3.4 + (R - 3.4) * 0.4, -0.09, 0.05), q(R * 0.7, 0, 0.05), q(3.4 + (R - 3.4) * 0.4, 0.09, 0.05), q(3.7, 0.02, 0.05)], false);
      if (fine) p.ink(C.glow, M.lamp, { phase: 9, line: 1 }).lathe([[0.02, -0.12], [0.34, 0]], ...q(R * 0.93, 0, 0.02), 6, true);
    }
  }
  /** The kerb round the stem, with a pump on each side of it. */
  function island(l: number, k: number) {
    const o: Pt[] = []; for (const e of [1, -1]) for (let i = 0; i <= (fine ? 5 : 2); i++) { const a = (i / (fine ? 5 : 2)) * PI; o.push([e * (l + sin(a) * 1.2), e * cos(a) * 1.2]); }
    p.ink(C.mustard, M.kerb, { phase: 1 }); slabOf(p, o, -0.4, 0.34, () => p.ink(C.cream, M.block, { glow: 0.55 }));
    for (const e of [-1, 1]) p.at(e * l * 0.72, 0.34, 0, 0, () => pump(k ? C.teal : C.crimson, e));
    if (fine) { p.ink(C.crimson); box(p, 1.5, 0.34, 0, 0.5, 0.75, 0.5); p.ink(C.steel).lathe([[0.16, 0], [0.2, 0.36], [0.02, 0.38]], -1.5, 0.34, 0.2, 7, true); }
  }
  /** One old pump with a glass globe. It has a dial on both faces, and its hose hangs on the side `e`. */
  function pump(paint: string, e: number) {
    if (!near) return void p.ink(paint).box(-0.6, 0.6, 0, 2.8, -0.4, 0.4, "d");
    p.ink(paint, M.paint, { glow: 0.4 }); cut(p, [[-0.66, 0], [0.66, 0], [0.7, 1.4], [0.64, 2.5], [0.4, 2.86], [-0.4, 2.86], [-0.64, 2.5], [-0.7, 1.4]], -0.44, 0.44);
    for (const f of [0, PI]) p.at(0, 0, 0, f, () => {
      p.ink(C.cream, M.paint, { glow: 0.7 }).flat([[-0.5, 1.36], [0.5, 1.36], [0.48, 2.42], [0.28, 2.66], [-0.28, 2.66], [-0.48, 2.42]], 0.46);
      p.ink(C.ink).face(-0.36, 0.36, 1.98, 2.38, 0.48); if (!fine) return void p.ink(C.cream, M.paint, { line: 1 }).flat(circle(0, 0.76, 0.34, 6), 0.46); p.ink(C.amber, M.lamp, { phase: 8, line: 1 }).face(-0.3, 0.3, 2.14, 2.24, 0.5);
      p.ink(C.ink, M.paint, { line: 1 }).face(-0.36, 0.36, 1.52, 1.76, 0.48); p.ink(C.cream, M.paint, { line: 1 }).flat(circle(0, 0.76, 0.34, 9), 0.46); p.ink(paint, M.paint, { line: 1 }).flat([[0, 0.5], [0.22, 0.96], [0.1, 0.92], [0, 0.72], [-0.1, 0.92], [-0.22, 0.96]], 0.48);
    });
    p.ink(C.ink, M.iron).box(-0.76, 0.76, 0, 0.14, -0.5, 0.5, "d"); p.ink(C.steel).lathe([[0.24, 2.84], [0.15, 2.96], [0.2, 3.06]], 0, 0, 0, fine ? 8 : 5, true);
    p.ink(C.glow, M.lamp, { phase: 9 }); ball(p, 0, 3.46, 0, 0.44, 0.44, fine ? 10 : 6);
    if (fine) for (const f of [0, PI]) p.at(0, 3.46, 0, f, () => { p.ink(paint, M.lamp, { phase: 8, line: 1 }).flat([[-0.05, -0.24], [0.05, -0.24], [0.3, 0.22], [0.14, 0.2], [0, -0.04], [-0.14, 0.2], [-0.3, 0.22]], 0.45); });
    // The hose hangs in a loop and ends in a brass gun.
    const h: V3[] = fine ? [[0.66, 2.1, 0], [1.02, 1.7, 0.1], [1.12, 0.9, 0.2], [1.02, 0.36, 0.28], [0.86, 0.44, 0.34], [0.82, 1, 0.34], [0.78, 1.3, 0.3]] : [[0.66, 2.1, 0], [1.1, 0.7, 0.2], [0.76, 1.3, 0.3]];
    p.ink(C.ink, M.iron, { line: 1 }); for (let i = 1; i < h.length; i++) p.rod(e * h[i - 1]![0], h[i - 1]![1], h[i - 1]![2], e * h[i]![0], h[i]![1], h[i]![2], 0.055);
    if (fine) p.ink(C.brass, M.iron, { line: 1 }).rod(e * 0.78, 1.2, 0.3, e * 0.76, 1.66, 0.24, 0.09).rod(e * 0.76, 1.66, 0.24, e * 0.7, 1.72, 0.02, 0.05);
  }

  /** The name stands on the edge of the big pad. */
  function sign() {
    const x = 11.4, z = 31.6, y = 10.5, w = 15.4, h = w / 8;
    if (!near) return void p.ink(C.mustard, M.lamp, { phase: 8 }).box(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - 0.2, z + 0.2, "");
    p.ink(C.deep, M.iron); for (const k of fine ? [-0.44, -0.15, 0.15, 0.44] : [-0.4, 0.4]) { p.box(x + k * w - 0.1, x + k * w + 0.1, 7.7, y, z - 0.34, z - 0.14, "d"); p.rod(x + k * w, y, z - 0.24, x + k * w, 7.9, z - 2.6, 0.07); }
    p.box(x - w / 2 - 0.2, x + w / 2 + 0.2, y - h / 2 - 0.36, y - h / 2 - 0.18, z - 0.3, z + 0.1, "");
    board(p, out, "petrol", x, y, z, w, C.crimson, 0.26); p.ink(C.bark, M.plank).at(0, 0, z, PI, () => p.face(-x - w / 2, -x + w / 2, y - h / 2, y + h / 2, 0.02));
    p.ink(C.glow, M.lamp, { phase: 8, line: 1 }); const n = fine ? 20 : 7; for (let i = 0; i < n; i++) p.flat(circle(x - w / 2 + ((i + 0.5) * w) / n, y + h / 2 + 0.34, 0.15, fine ? 6 : 4), z + 0.14);
  }

  /** The price of petrol on a crimson blade, with the sign of the house above it. */
  function totem() {
    const y = 13.6;
    p.ink(C.stone, M.block).box(-2.6, 2.6, -0.6, 0.5, -0.9, 0.9, "d");
    p.ink(C.crimson, M.paint, { glow: 0.6 }); cut(p, [[-1.9, 0.4], [1.9, 0.4], [2.2, 9.4], [1.2, 11.6], [-1.2, 11.6], [-2.2, 9.4]], -0.3, 0.3);
    if (!near) return void p.ink(C.teal).plate(circle(0, y, 2.4, 8), -0.2, 0.2, true);
    for (const f of [0, PI]) p.at(0, 0, 0, f, () => board(p, out, "price", 0, 5.1, 0.3, 3.2, C.cream, 0.1));
    p.ink(C.amber, M.lamp, { phase: 8 }); for (const e of [-1, 1]) p.rod(e * 2.02, 0.6, 0, e * 2.32, 9.4, 0, 0.09).rod(e * 2.32, 9.4, 0, e * 1.3, 11.6, 0, 0.09);
    // A markhor in lights: teal ground, amber ring, and two corkscrew horns that will not stay inside it.
    p.ink(C.teal, M.paint, { glow: 0.8 }).plate(circle(0, y, 2.4, fine ? 24 : 12), -0.2, 0.2, true); p.ink(C.amber, M.lamp, { phase: 8 });
    for (const f of [0, PI]) p.at(0, y, 0, f, () => {
      const n = fine ? 24 : 12, a = circle(0, 0, 2.4, n), b = circle(0, 0, 2.1, n); p.ink(C.amber, M.lamp, { phase: 8 }).ribbon([...a, a[0]!], [...b, b[0]!], 0.22);
      markhor();
    });
    p.shine(0, 0, 2.6, 9, 1, 0);
  }
  function markhor() {
    const lit = (paint: string, o: Pt[], z: number) => p.ink(paint, M.lamp, { phase: 8, line: 1 }).flat(o, z), n = fine ? 6 : 3;
    for (const e of [-1, 1]) {
      for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, x = e * (0.24 + 1.5 * t), v = e * (0.24 + 1.5 * u), w = 0.38 * (1 - t * 0.72), q = 0.3 * (1 - u * 0.8), a = 0.5 + 3.1 * t, b = 0.5 + 3.1 * u; lit(i % 2 ? C.mustard : C.cream, [[x - w, a - e * 0.14], [x + w, a + e * 0.14], [v + q, b + e * 0.1], [v - q, b - e * 0.1]], 0.26 + i * 0.01); }
      lit(PETAL, [[e * 0.4, 0.3], [e * 1.3, 0.12], [e * 0.5, -0.12]], 0.25);
    }
    lit(C.bark, [[-0.34, -1], [0.34, -1], [0.46, -1.6], [0, -2.3], [-0.46, -1.6]], 0.25);
    lit(C.cream, [[-0.46, 0.56], [0.46, 0.56], [0.56, 0.1], [0.36, -0.7], [0.26, -1.24], [-0.26, -1.24], [-0.36, -0.7], [-0.56, 0.1]], 0.29);
    if (!fine) return;
    lit(PETAL, [[-0.12, 0.56], [0.12, 0.56], [0.1, -0.6], [-0.1, -0.6]], 0.31); lit(C.bark, [[-0.2, -1.02], [0.2, -1.02], [0.12, -1.2], [-0.12, -1.2]], 0.31);
    for (const e of [-1, 1]) lit(C.ink, [[e * 0.2, 0.06], [e * 0.44, 0.2], [e * 0.46, 0.02]], 0.31);
  }

  /** The shop: a drum of glass under the third pad. */
  function kiosk() {
    const R = 4.6, H = 4.3, n = fine ? 24 : near ? 14 : 8, open = -1.5, back = 1.62, arc = 2 * PI - (back - open) - 0.02;
    p.ink(C.stone, M.block).lathe([[R + 1, -0.6], [R + 1, 0.3]], 0, 0, 0, n, true); p.ink(C.cream, M.paving); skin(p, circle(0, 0, R + 1, n).map(([x, z]): V3 => [x, 0.3, z]));
    p.ink(C.teal, M.block).lathe([[R, 0.3], [R, H]], 0, 0, 0, near ? 12 : 6, true, back, arc);
    p.at(0, H, 0, 0, () => { p.ink(LIT, M.lamp, { phase: 8 }).lathe([[near ? 0.02 : R, 0], [R + 1.8, 0.16]], 0, 0, 0, n, true); brim(R + 2.1, 0.16, n); });
    if (!near) return void p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[R, 0.3], [R, H]], 0, 0, 0, 5, true, open, back - open);
    // Inside: lamplit wall, three shelves, a counter.
    p.ink(STAGE, M.lamp, { phase: 8 }).lathe([[R - 0.1, H], [R - 0.1, 0.3]], 0, 0, 0, 12, true, back, arc);
    if (fine) {
      const k = rnd(62); p.ink(C.wood, M.plank);
      for (const y of [1.2, 2.1, 3]) p.lathe([[R - 0.12, y], [R - 0.86, y + 0.01], [R - 0.86, y - 0.1]], 0, 0, 0, 10, false, back + 0.1, arc - 0.2);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) {
        const a = back + 0.3 + (i * (arc - 0.6)) / 9, [x, , z] = turnTo(R - 0.5, a), y = 1.21 + j * 0.9, kind = (i + j * 3) % 4, h = 0.34 + k() * 0.2;
        p.ink([C.crimson, C.teal, C.mustard, C.cream, C.orange, C.indigo, C.leaf][(i * 3 + j * 2) % 7]!, M.paint, { line: 1 });
        if (kind === 0) p.at(x, y, z, a, () => box(p, 0, 0, 0, 0.62, h, 0.4)); else p.lathe(kind === 1 ? [[0.12, 0], [0.12, h], [0.05, h + 0.14], [0.05, h + 0.24]] : [[0.2, 0], [0.2, h], [0.02, h + 0.02]], x, y, z, 6, true);
      }
      p.ink(C.crimson, M.plank).lathe([[2.9, 0.3], [2.9, 1.24]], 0, 0, 0, 10, true, -0.95, 1.9); p.ink(C.cream).lathe([[2.98, 1.24], [2.98, 1.34], [2.1, 1.35]], 0, 0, 0, 10, false, -1, 2);
      p.ink(C.brass); box(p, 0.9, 1.35, 2.4, 0.6, 0.5, 0.5); for (const [x, paint] of [[-0.5, C.rose], [-0.95, C.leaf], [-1.4, C.mustard]] as const) p.ink(paint, M.paint, { line: 1 }).lathe([[0.17, 0], [0.19, 0.34], [0.1, 0.42], [0.02, 0.44]], x, 1.35, 2.3 - abs(x) * 0.2, 7, true);
    }
    if (!fine) for (let j = 0; j < 3; j++) {
      p.ink(C.wood).lathe([[R - 0.3, 1.2 + j * 0.9], [R - 0.3, 1.06 + j * 0.9]], 0, 0, 0, 8, true, back + 0.1, arc - 0.2);
      for (let i = 0; i < 9; i++) { const a = back + 0.35 + (i * (arc - 0.7)) / 8; p.at(...turnTo(R - 0.4, a, 1.2 + j * 0.9), a + PI, () => p.ink([C.crimson, C.teal, C.mustard, C.cream, C.orange, C.indigo, C.leaf][(i * 3 + j * 2) % 7]!, M.paint, { line: 1 }).face(-0.26, 0.26, 0, 0.36 + ((i + j) % 3) * 0.1, 0)); }
    }
    // Low tiled wall and leaning mullions. The door stands open on the right.
    const door = 0.98, N = fine ? 8 : 4, step = (door - open) / N, at = (a: number, h: number): V3 => turnTo(R + (0.46 * (h - 1.1)) / (H - 1.1), a, h);
    p.ink(C.crimson, M.block).lathe([[R, 0.3], [R, 1.02]], 0, 0, 0, N, true, open, door - open); p.ink(C.cream).lathe([[R + 0.08, 1], [R + 0.08, 1.12], [R - 0.2, 1.13]], 0, 0, 0, N, false, open, door - open);
    p.ink(SHELL, M.iron); for (let i = 0; i <= N; i++) p.rod(...at(open + i * step, 1.1), ...at(open + i * step, H), 0.06); p.rod(...at(back, 0.3), ...at(back, H), 0.09);
    p.ink(C.copper).lathe([[R + 0.4, 3.3], [R + 0.42, 3.42]], 0, 0, 0, N * 2, true, open, back - open);
    if (fine) {
      for (let i = 0; i < N * 2; i++) if (i % 4 !== 3) p.at(...turnTo(R - 0.12, open + (i + 0.5) * step * 0.5), open + (i + 0.5) * step * 0.5, () => { const l = 3 + (i % 3); for (let k = 0; k < l; k++) p.ink([C.crimson, C.mustard, C.leaf, C.orange, C.indigo][(i * 2 + k) % 5]!, M.lamp, { phase: 8, line: 1 }).face(-0.17 + (k % 2) * 0.05, 0.15 + (k % 2) * 0.05, H - 0.34 - k * 0.3, H - 0.08 - k * 0.3, 0); });
      for (let i = 0; i < 12; i++) p.ink(C.glow, M.lamp, { phase: 9, line: 1 }).lathe([[0.02, -0.12], [0.24, 0]], ...turnTo(R + 1.3, (i / 12) * 2 * PI, H + 0.1), 6, true);
    }
    // The name on the roof.
    p.at(0, H + 1.2, R + 0.4, 0, () => { p.ink(C.deep, M.iron); for (const x of [-2.2, 2.2]) p.box(x - 0.07, x + 0.07, -0.4, 1.3, -0.2, -0.06, "d"); board(p, out, "tuck", 0, 0.94, 0, 6, C.mustard, 0.16); });
    p.shine(0, 0.3, 1, 7, 1.2, 1); p.shine(2, 0, 7, 9, 1, 1);
  }

  /** The wall that holds the hill back. Three pictures tell the story of one day on this road. */
  function bank() {
    const Z = -3, H = 7.1, L = -21.4, R = 23.4, W = 13, gap = (R - L - 3 * W) / 4;
    p.ink(C.stone, M.block, { glow: 0.3 }).face(L, R, -0.8, H, Z);
    p.at(L, 0, 0, -PI / 2, () => p.quad(-15, 2, 0, Z, -0.8, 0, Z, H, 0, -15, H, 0)); p.at(R, 0, 0, PI / 2, () => p.quad(-Z, -0.8, 0, 15, 5, 0, 15, H, 0, -Z, H, 0));
    p.ink(seen("#8f8a48"), M.lawn).slab(L, R, -19, Z - 0.5, H - 0.16);
    p.ink(C.cream, M.block).box(L - 0.2, R + 0.2, H - 0.2, H + 0.32, Z - 0.6, Z + 0.34, "b");
    for (let i = 0; i < 3; i++) p.at(L + gap + W / 2 + i * (W + gap), 1.05, Z, 0, () => picture(i, W, 5.2));
    if (!near) return;
    for (let i = 0; i < 4; i++) { const x = L + gap / 2 + i * (W + gap); p.ink(C.stone, M.block, { glow: 0.3 }).box(x - gap / 2 + 0.1, x + gap / 2 - 0.1, -0.8, H - 0.2, Z, Z + 0.7, "bd"); p.ink(C.crimson).plate(star(x, H - 1.4, 0.5, 8, 0.6), Z + 0.7, Z + 0.78); }
    for (let i = 0; i < 3; i++) p.shine(L + gap + W / 2 + i * (W + gap), land(0, 1), 1.4, 9, 0.95, 0);
  }
  /** Morning, evening and night, each in its own frame like a page of a comic. */
  function picture(i: number, W: number, H: number) {
    const w = W / 2 - 0.26, h = H - 0.26, lay = (paint: string, o: Pt[], z: number, line = 1) => p.ink(paint, M.paint, { line, glow: 0.62 }).flat(o, 0.1 + z * 0.012), band = (paint: string, y0: number, y1: number, z = 1) => p.ink(paint, M.paint, { line: 1, glow: 0.62 }).face(-w, w, y0, y1, 0.1 + z * 0.012);
    const hills = (paint: string, y: number[], z: number, base = 0.26) => lay(paint, [[-w, base], [w, base], ...y.map((v, k): Pt => [w - (2 * w * k) / (y.length - 1), v])], z);
    p.ink(C.cream, M.paint, { glow: 0.62 }).box(-W / 2, W / 2, 0, H, 0, 0.1, "b");
    if (!near) return void band([seen("#e8b54c"), C.crimson, C.navy][i]!, 0.26, h);
    if (i === 0) {
      // The sun comes up over the Margalla hills and throws its rays across the whole frame.
      band(seen("#f1dba6"), 0.26, h); const sx = -1.7, sy = 2, n = fine ? 22 : 10;
      const hit = (a: number): Pt => { const u = cos(a), v = sin(a), t = min(abs(((u > 0 ? w : -w) - sx) / (u || 1e-6)), v > 0 ? (h - sy) / v : 1e6); return [sx + u * t, sy + v * t]; };
      for (let k = 0; k < n; k += 2) { const a = (k / n) * PI, b = ((k + 1) / n) * PI, A = hit(a), B = hit(b), o: Pt[] = [[sx, sy], A]; if (A[0] === w && B[1] === h) o.push([w, h]); if (A[1] === h && B[0] === -w) o.push([-w, h]); o.push(B); lay(seen("#eab245"), o, 2, 0); }
      lay(C.crimson, circle(sx, sy, 1.15, fine ? 18 : 10), 3); lay(C.orange, circle(sx, sy, 0.82, fine ? 14 : 8), 4);
      hills(seen("#4f8f8a"), [2.1, 2.9, 2.3, 1.9, 1.5, 1.75, 2.4, 1.8], 5); hills(C.green, [1.3, 1.9, 1.5, 1.2, 1.45, 1.05, 1.5, 1.7], 6); hills(C.olive, [0.9, 0.8, 1.2, 1.3, 1, 0.8, 0.9, 0.7], 7);
      lay(seen("#5d5560"), [[-3.4, 0.26], [0.6, 0.26], [1.8, 0.62], [3.6, 0.86], [3.9, 1.06], [2.6, 1.22], [2.5, 1.18], [3.3, 1.04], [2.9, 0.92], [0.8, 0.76], [-1.2, 0.5]], 8);
      if (fine) little(-0.6, 0.62, 1.1, C.crimson, 9);
    } else if (i === 1) {
      // Evening, and the old king of the ridge watches the lorries climb.
      band(C.crimson, 0.26, h); band(seen("#d9562f"), 0.26, 3.7, 2); band(seen("#ea8a35"), 0.26, 2.7, 3); lay(seen("#f6cf74"), circle(2.2, 1.7, 1.7, fine ? 20 : 10), 4);
      hills(C.plum, [1.9, 1.5, 2, 1.4, 1.1, 1.6, 1.3, 1.8], 5); hills(C.indigo, [0.7, 1, 0.8, 1.3, 0.9, 1.1, 0.8, 1.1], 6);
      lay(C.ink, [[-w, 0.26], [-0.6, 0.26], [-1, 0.9], [-1.5, 1.2], [-1.9, 1.5], [-3.8, 1.56], [-4.6, 1.2], [-w, 1.5]], 7);
      const x = -2.9, y = 1.5; lay(C.ink, [[x - 1, y], [x - 0.82, y], [x - 0.78, y + 0.62], [x + 0.42, y + 0.62], [x + 0.5, y], [x + 0.68, y], [x + 0.74, y + 0.7], [x + 0.98, y + 1.1], [x + 1.06, y + 0.72], [x + 1.2, y + 1.18], [x + 1.52, y + 1.3], [x + 1.46, y + 1.46], [x + 1.12, y + 1.66], [x + 0.9, y + 1.64], [x + 0.5, y + 1.22], [x - 0.8, y + 1.14], [x - 1.12, y + 1.02], [x - 1.24, y + 0.7]], 8);
      for (let k = 0; k < (fine ? 5 : 2); k++) for (const e of [0, 0.24]) { const u = x + 0.92 + e - k * 0.12 * (fine ? 1 : 2), v = y + 1.6 + k * 0.34 * (fine ? 1 : 2), q = 0.13 - k * 0.018; lay(k % 2 ? C.bark : C.ink, [[u - q, v], [u + q, v + 0.1], [u + q * 0.4 - 0.12, v + 0.42], [u - q * 0.7 - 0.12, v + 0.34]], 9); }
      if (fine) little(4.2, 1, 0.8, C.ink, 9);
    } else {
      // Night: only the lily pads are awake.
      band(C.navy, 0.26, h); band(seen("#2f4a78"), 0.26, 2.6, 2); lay(C.cream, circle(4.3, 3.7, 0.72, fine ? 16 : 9), 3); lay(C.navy, circle(4.62, 3.86, 0.62, fine ? 14 : 8), 4);
      if (fine) for (const [x, y, r] of [[-5.2, 4.3, 0.2], [-3.6, 3.7, 0.13], [-1.4, 4.4, 0.18], [0.8, 3.9, 0.13], [2.3, 4.5, 0.16], [-4.4, 3, 0.11], [2.9, 3.2, 0.12]] as const) lay(C.glow, star(x, y, r, 4, 0.34), 3, 0);
      hills(seen("#24405a"), [2.4, 2.9, 2.2, 2.6, 1.9, 1.6, 2.2, 2.9], 5); hills(seen("#1c3344"), [1.1, 0.9, 1, 0.8, 0.9, 1, 0.9, 1.1], 6); lay(seen("#e9a54a"), circle(-0.6, 0.72, 1, fine ? 16 : 8).map(([x, y]): Pt => [-0.6 + (x + 0.6) * 3.9, 0.7 + (y - 0.72) * 0.36]), 7);
      for (const [x, y, r] of [[0.6, 2.05, 2], [-2.3, 2.5, 1.4]] as const) { lay(C.cream, [[x - 0.12, 0.7], [x + 0.12, 0.7], [x + 0.1, y - 0.4], [x + 0.5, y], [x - 0.5, y], [x - 0.1, y - 0.4]], 8); lay(C.amber, [[x - r, y + 0.06], [x - r * 0.5, y - 0.12], [x + r * 0.5, y - 0.12], [x + r, y + 0.06]], 9); lay(C.cream, [[x - r, y + 0.06], [x + r, y + 0.06], [x + r * 0.7, y + 0.24], [x - r * 0.7, y + 0.24]], 9); }
      if (fine) { lay(C.glow, [[-3.9, 0.74], [-6, 0.42], [-6, 1.02]], 9, 0); little(-3.2, 0.66, 0.8, C.crimson, 10); }
    }
    function little(x: number, y: number, k: number, paint: string, z: number) {
      lay(paint, [[-0.9, 0.12], [0.9, 0.12], [0.92, 0.4], [0.5, 0.46], [0.28, 0.76], [-0.42, 0.76], [-0.62, 0.46], [-0.92, 0.42]].map(([a, b]): Pt => [x + a! * k, y + b! * k]), z); lay(C.ink, circle(x - 0.5 * k, y + 0.12 * k, 0.18 * k, 7), z + 1); lay(C.ink, circle(x + 0.5 * k, y + 0.12 * k, 0.18 * k, 7), z + 1); lay(C.cream, [[-0.34, 0.48], [0.18, 0.48], [0.08, 0.68], [-0.28, 0.68]].map(([a, b]): Pt => [x + a! * k, y + b! * k]), z + 1);
    }
  }

  /** The water tower, a lotus still in bud. */
  function tower() {
    const n = fine ? 16 : near ? 10 : 7;
    p.ink(SHELL, M.paint, { glow: 0.4 }).lathe([[1.2, 6.6], [0.66, 8], [0.52, 11.6], [0.95, 12.8]], 0, 0, 0, near ? 10 : 6, true);
    p.ink(C.copper, M.paint, { glow: 0.5 }).lathe([[0.95, 12.8], [2.6, 13.6], [3.5, 15]], 0, 0, 0, n, true); p.ink(C.amber, M.lamp, { phase: 8 }).lathe([[3.5, 15], [3.64, 15.1], [3.5, 15.22]], 0, 0, 0, n, true);
    for (let i = 0; i < 8; i++) p.ink(i % 2 ? C.crimson : C.rose, M.paint, { glow: 0.45 }).lathe([[3.5, 15.22], [3.34, 16.3], [2.4, 17.5], [1.1, 18.5], [0.02, 19.6]], 0, 0, 0, fine ? 2 : 1, true, (i / 8) * 2 * PI, PI / 4);
    if (!near) return;
    if (fine) { p.ink(C.deep, M.iron, { line: 1 }); for (const e of [-0.26, 0.26]) p.rod(e, 7, 0.9, e, 13.2, 1.7, 0.045); for (let i = 0; i < 9; i++) p.rod(-0.26, 7.4 + i * 0.64, 0.95 + i * 0.08, 0.26, 7.4 + i * 0.64, 0.95 + i * 0.08, 0.03); }
  }

  /** The night coach to the mountains, painted by someone with a year to spare. It faces +z. */
  function coach() {
    const A = -6.7, B = 6.5, o: Pt[] = [[-2.02, 0.95], [2.02, 0.95], [2.18, 1.5], [2.14, 3.5], [1.96, 4.3], [1.4, 4.66], [-1.4, 4.66], [-1.96, 4.3], [-2.14, 3.5], [-2.18, 1.5]], paints = [C.mustard, C.teal, C.cream, C.indigo, C.orange];
    p.ink(C.crimson); cut(p, o, A, B);
    if (!near) return void p.ink(C.deep).box(-2.2, 2.2, 2.7, 3.7, A + 0.4, B + 0.04, "udb");
    for (const e of [-1, 1]) {
      for (const z of [4.1, -4.1]) { p.at(e * 2.19, 0, 0, e * (PI / 2), () => p.ink(C.ink).flat(circle(-e * z, 0.95, 1.08, 10), 0.02)); upright(p, e * 1.94, 0, z, e * (PI / 2), 0.86, C.mustard, fine ? 11 : 7, false); }
      // Along the side x runs towards the nose on the left and towards the tail on the right.
      p.at(e * 2.16, 0, 0, e * (PI / 2), () => {
        const f = -e, x0 = f > 0 ? A + 0.3 : -B + 0.3, x1 = f > 0 ? B - 0.3 : -A - 0.3;
        p.ink(C.cream, M.glass, { phase: e > 0 ? 31 : 66 }).quad(x0, 2.72, 0.04, x1, 2.72, 0.04, x1, 3.62, 0, x0, 3.62, 0, [0, 0, 9, 0, 9, 1, 0, 1]);
        p.ink(C.mustard).face(x0, x1, 2.52, 2.68, 0.06); p.ink(C.teal).face(x0, x1, 3.66, 3.92, 0.01); if (!fine) return void p.ink(C.teal).face(x0, x1, 1.5, 2.46, 0.05);
        const n = 9, w = (x1 - x0) / n;
        for (let i = 0; i < n; i++) { const a = x0 + i * w, m = a + w / 2; p.ink(paints[(i * 2 + (e > 0 ? 1 : 0)) % 5]!, M.paint, { line: 1 }).face(a + 0.06, a + w - 0.06, 1.5, 2.46, 0.05); p.ink(paints[(i * 2 + 3) % 5]!, M.paint, { line: 1 }).flat(star(m, 1.98, 0.4, i % 2 ? 6 : 4, 0.5), 0.065); p.ink(C.crimson, M.paint, { line: 1 }).flat(circle(m, 1.98, 0.13, 6), 0.08); p.ink(i % 2 ? C.crimson : C.mustard, M.paint, { line: 1 }).flat([[a, 3.92], [m, 3.7], [a + w, 3.92], [m, 4.12]], 0.02 - 0.0); }
        if (e > 0) { const z = -4.9; p.ink(STAGE, M.lamp, { phase: 8 }).face(z - 0.62, z + 0.62, 1.1, 3.6, 0.09); p.ink(C.bark).box(z - 0.62, z + 0.62, 0.62, 0.74, -0.4, 0.5, "b").box(z - 0.62, z + 0.62, 1.1, 1.22, -0.1, 0.24, "b"); p.ink(C.steel, M.iron, { line: 1 }).rod(z - 0.5, 1.2, 0.2, z - 0.5, 3.3, 0.2, 0.05); }
      });
    }
    p.at(0, 0, B, 0, () => {
      for (const e of [-1, 1]) p.ink(C.deep, M.glass, { phase: 5 }).quad(e > 0 ? 0.06 : -1.86, 2.66, 0.05, e > 0 ? 1.86 : -0.06, 2.66, 0.05, e > 0 ? 1.74 : -0.06, 3.7, 0.04, e > 0 ? 0.06 : -1.74, 3.7, 0.04, [0, 0, 1, 0, 1, 1, 0, 1]);
      p.ink(C.steel).box(-2.3, 2.3, 0.74, 1.06, 0, 0.34, "b").box(-0.86, 0.86, 1.3, 2.2, 0, 0.12, "b");
      // The crown over the cab, with two eyes that keep bad luck off the road.
      const crown = (k: number, y = 0): Pt[] => [...Array.from({ length: 11 }, (_, i): Pt => { const a = (i / 10) * PI; return [cos(a) * 2.2 * k, 4 + y + sin(a) * 1.62 * k + (i % 2 ? 0.12 * k : -0.04)]; })];
      p.ink(C.mustard); cut(p, crown(1), -0.1, 0.12); p.ink(C.teal).flat(crown(0.86, 0.06), 0.14); if (!fine) return; p.ink(C.crimson).flat(crown(0.66, 0.12), 0.16);
      p.ink(C.cream, M.paint, { line: 1 }).flat(star(0, 4.94, 0.42, 8, 0.55), 0.18); p.ink(C.mustard, M.paint, { line: 1 }).flat(circle(0, 4.94, 0.17, 7), 0.2);
      for (const e of [-1, 1]) { p.ink(C.cream, M.paint, { line: 1 }).flat([[e * 0.42, 4.4], [e * 0.8, 4.2], [e * 1.26, 4.36], [e * 0.86, 4.66]], 0.18); p.ink(C.ink, M.paint, { line: 1 }).flat(circle(e * 0.84, 4.42, 0.15, 8), 0.2); }
      p.ink(C.ink); for (let i = 0; i < 4; i++) p.face(-0.76, 0.76, 1.4 + i * 0.2, 1.48 + i * 0.2, 0.14); p.ink(C.mustard, M.paint, { line: 1 }).face(-0.6, 0.6, 0.8, 1, 0.36);
      for (const e of [-1, 1]) { p.ink(C.steel).plate(circle(e * 1.42, 1.72, 0.4, 10), 0, 0.12); p.ink(C.glow, M.lamp, { phase: 9 }).flat(circle(e * 1.42, 1.72, 0.29, 9), 0.13); p.ink(C.ink, M.iron, { line: 1 }).rod(e * 2, 3.5, 0, e * 2.7, 3.3, 0.4, 0.045); p.ink(C.crimson); box(p, e * 2.74, 2.8, 0.4, 0.36, 0.7, 0.1, ""); }
      // A wreath of marigolds for a safe journey.
      for (let i = 0; i < 13; i++) { const t = i / 6 - 1; p.ink(i % 3 ? C.orange : C.crimson, M.paint, { line: 1 }).flat(circle(t * 1.7, 2.02 + t * t * 0.56, 0.17, 6), 0.2 + (i % 2) * 0.012); }
    });
    if (!fine) return;
    // Everybody's luggage.
    p.ink(C.steel, M.iron, { line: 1 }); for (const e of [-1.5, 1.5]) p.rod(e, 5, A + 0.3, e, 5, 3.6, 0.05); for (let i = 0; i < 5; i++) p.rod(-1.5, 5, A + 0.4 + i * 2.4, 1.5, 5, A + 0.4 + i * 2.4, 0.04);
    for (const [x, z, w, h, l, paint] of [[-0.6, -5.6, 1.5, 0.8, 1.4, C.indigo], [0.8, -5.2, 1, 1.1, 1.6, C.wood], [-0.4, -3.6, 2, 0.6, 1.5, C.crimson], [0.5, -3.4, 1.1, 0.5, 1, C.teal], [-0.7, -1.4, 1.2, 0.9, 1.8, C.pale], [0.8, -1.2, 1.1, 0.7, 1.5, C.mustard], [0, 0.8, 1.9, 0.5, 1.2, C.green]] as const) { p.ink(paint, paint === C.wood ? M.plank : M.cloth); p.at(x, paint === C.teal ? 5.3 : 4.7, z, (z % 1) * 0.3, () => box(p, 0, 0, 0, w, h, l)); }
    p.ink(C.rose, M.cloth, { phase: 1 }).rod(-1.1, 5.1, 2.3, 1.1, 5.1, 2.3, 0.36); p.ink(C.hay, M.cloth).rod(-1, 5.9, -5.5, 0.6, 5.8, -5.3, 0.3);
    p.at(0, 0, A, PI, () => { board(p, out, "again", 0, 2.1, 0, 3.7, C.mustard, 0.06); p.ink(C.steel, M.iron, { line: 1 }); for (const x of [1.3, 1.8]) p.rod(x, 1, 0.2, x, 4.9, 0.2, 0.045); for (let i = 0; i < 7; i++) p.rod(1.3, 1.4 + i * 0.52, 0.2, 1.8, 1.4 + i * 0.52, 0.2, 0.035); p.ink(C.crimson, M.lamp, { phase: 8 }); for (const x of [-1.8, 1.8]) p.flat(circle(x, 1.3, 0.2, 6), 0.05); });
    p.shine(3.6, 0, 4.6, 6, 0.7, 0);
  }

  /** The tyre man has the smallest pad and threads his stock on the stem. */
  function tyreMan() {
    const r = 4.6, y = 4.9, n = fine ? 20 : near ? 12 : 7;
    p.ink(SHELL, M.paint, { glow: 0.4 }).lathe([[0.4, -0.6], [0.36, 3.2], [0.62, 3.9]], 0, 0, 0, near ? 9 : 5, true); p.ink(FLARE[0], M.lamp, { phase: 8 }).lathe([[0.6, 3.88], [1, 4.32]], 0, 0, 0, n, true).ink(FLARE[1], M.lamp, { phase: 8 }).lathe([[1, 4.32], [1.7, y - 0.26]], 0, 0, 0, n, true).ink(LIT, M.lamp, { phase: 8 }).lathe([[1.7, y - 0.26], [r - 0.3, y]], 0, 0, 0, n, true); brim(r, y, n);
    const c4 = [RUBBER, C.crimson, RUBBER, C.cream]; for (let i = 0; i < (near ? 5 : 2); i++) p.ink(c4[i % 4]!).lathe([[1, i * 0.62], [1.18, i * 0.62 + 0.14], [1.18, i * 0.62 + 0.44], [1, i * 0.62 + 0.58], [0.42, i * 0.62 + 0.58]], 0, 0, 0, fine ? 11 : 7, true);
    if (!near) return;
    p.at(0, y + 1.1, r - 0.9, 0, () => { p.ink(C.deep, M.iron); for (const x of [-1.9, 1.9]) p.box(x - 0.06, x + 0.06, -0.4, 1.2, -0.18, -0.06, "d"); board(p, out, "tyres", 0, 0.8, 0, 5.4, C.crimson, 0.14); });
    p.shine(0, 0, 2.6, 8.5, 1.1, 1);
    tyreStack(p, -3.6, 0, -1.2, 0.98, fine ? 4 : 2, 21, fine ? 9 : 6); upright(p, 2.4, 0, 2.7, -0.3, 0.94, C.crimson, fine ? 12 : 7, fine);
    if (!fine) return;
    tyreStack(p, 3.7, 0, -1, 1.02, 3, 22, 9); tyre(p, -2.2, 0, 3.2, 0.96); upright(p, 3.5, 0, 2.1, -0.7, 0.9, C.mustard, 11);
    // Compressor, tools on a cloth, and a bath to find the hole.
    p.ink(C.crimson); p.at(-2.7, 0.9, 0.9, PI / 2, () => { for (const e of [0, PI]) p.at(0, 0, 0, e, () => p.plate(circle(0, 0, 0.5, 9), 0, 1)); }); p.ink(C.ink); for (const z of [0.2, 1.6]) box(p, -2.7, 0, z, 0.9, 0.42, 0.14); p.ink(C.steel); box(p, -2.7, 1.38, 0.7, 0.5, 0.42, 0.6);
    p.ink(C.ink, M.iron, { line: 1 }).rod(-2.5, 1.2, 1.7, -1.4, 0.06, 2.4, 0.045).rod(-1.4, 0.06, 2.4, 1.6, 0.06, 3.1, 0.045); p.ink(C.stone, M.block).box(-0.2, 1.4, 0, 0.6, 3.4, 4.4, "d"); p.ink(seen("#2a7078"), M.water).slab(-0.06, 1.26, 3.54, 4.26, 0.62);
    p.ink(C.crimson, M.cloth); p.slab(-1.9, -0.7, 1.2, 2, 0.05); p.ink(C.steel, M.iron, { line: 1 }); for (let i = 0; i < 4; i++) p.rod(-1.8 + i * 0.3, 0.1, 1.3, -1.7 + i * 0.3, 0.1, 1.9, 0.045);
  }

  /** Rope beds and hot bread under the big tree. */
  function tea() {
    on(-43.4, 13.4, 1, () => stall(p, out, 0, 0, 0, "tandoor", "tandoor", 31, d));
    if (!near) return;
    p.ink(seen("#c08d62"), M.earth); const o: V3[] = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI, r = 9.4 + sin(i * 2.3) * 1.2, x = -37 + sin(a) * r, z = 13.4 + cos(a) * r * 0.9; return [x, land(x, z) + 0.09, z]; }); const m: V3 = [-37, land(-37, 13.4) + 0.1, 13.4]; for (let i = 0; i < 14; i++) skin(p, [m, o[i]!, o[(i + 1) % 14]!]);
    // A round seat keeps the roots of the tree dry.
    on(-37.6, 9, 0, () => { p.ink(C.crimson, M.block).lathe([[2.2, -0.5], [2.2, 0.5]], 0, 0, 0, fine ? 14 : 8, true); p.ink(C.cream, M.block).lathe([[2.34, 0.5], [2.34, 0.66], [1, 0.68]], 0, 0, 0, fine ? 14 : 8, false); });
    for (const [x, z, yaw, seed, sat] of [[-34, 16.6, 0.5, 3, 2], [-38.6, 18.2, -0.2, 8, 1], [-32.6, 10.8, 1.5, 13, 1]] as const) on(x, z, yaw, () => ropeBed(p, out, 0, 0, 0, d, seed, sat));
    on(-36, 14.4, 0.2, () => { p.ink(C.wood, M.plank); box(p, 0, 0.42, 0, 1.7, 0.1, 0.8, ""); for (const x of [-0.7, 0.7]) box(p, x, 0, 0, 0.1, 0.42, 0.6, "ud"); if (fine) { p.ink(C.brass).lathe([[0.14, 0], [0.24, 0.14], [0.2, 0.34], [0.02, 0.42]], -0.3, 0.52, 0, 8, true); p.ink(C.cream, M.paint, { line: 1 }); for (const x of [0.16, 0.42, 0.62]) p.lathe([[0.06, 0], [0.09, 0.14]], x, 0.52, 0.1, 6, true); } });
  }

  /** A quiet floor for prayer. It turns to the qibla, not to the road. */
  function prayer() {
    p.ink(C.cream, M.block).box(-3, 3, -0.8, 0.34, -2.3, 2.3, "d"); p.ink(C.teal).box(-3.06, 3.06, 0.16, 0.28, -2.36, 2.36, "bud");
    for (const [x, paint] of [[-1.7, C.crimson], [0, C.green], [1.7, C.indigo]] as const) { p.ink(paint, M.cloth).slab(x - 0.62, x + 0.62, -1.5, 1.2, 0.37); if (fine) { p.ink(C.cream, M.cloth, { line: 1 }); skin(p, [[x - 0.4, 0.39, 0.9], [x + 0.4, 0.39, 0.9], [x + 0.4, 0.39, -0.6], [x, 0.39, -1.2], [x - 0.4, 0.39, -0.6]]); p.ink(paint, M.cloth, { line: 1 }); skin(p, [[x - 0.28, 0.4, 0.78], [x + 0.28, 0.4, 0.78], [x + 0.28, 0.4, -0.52], [x, 0.4, -0.96], [x - 0.28, 0.4, -0.52]]); } }
    // A low white screen with a niche in the middle.
    p.at(0, 0.34, -2.1, 0, () => {
      const top: Pt[] = [[3, 0], [3, 1.5], [1.1, 1.5], [1.1, 2.1], [0.6, 2.7], [0, 3.1], [-0.6, 2.7], [-1.1, 2.1], [-1.1, 1.5], [-3, 1.5], [-3, 0]];
      p.ink(SHELL, M.block, { glow: 0.4 }); cut(p, top, -0.12, 0.12); p.ink(C.teal, M.paint, { glow: 0.4 }).flat([[-0.72, 0.1], [0.72, 0.1], [0.72, 1.8], [0.4, 2.2], [0, 2.5], [-0.4, 2.2], [-0.72, 1.8]], 0.14); p.ink(C.deep, M.paint, { glow: 0.3 }).flat([[-0.5, 0.1], [0.5, 0.1], [0.5, 1.6], [0.26, 1.92], [0, 2.1], [-0.26, 1.92], [-0.5, 1.6]], 0.155);
      for (const e of [-1, 1]) p.ink(C.cream, M.jali, { phase: 10 }).face(e > 0 ? 1.3 : -2.8, e > 0 ? 2.8 : -1.3, 0.2, 1.3, 0.14); p.ink(C.brass, M.iron).rod(0, 3.1, 0, 0, 3.7, 0, 0.05);
    });
    if (fine) { p.ink(C.bark); for (const [x, z] of [[-2.2, 2.9], [-1.9, 2.95], [0.5, 3], [0.8, 2.96]] as const) box(p, x, 0.02, z, 0.2, 0.14, 0.5); p.ink(C.brass).lathe([[0.18, 0], [0.28, 0.16], [0.2, 0.4], [0.24, 0.46]], 2.5, 0.34, 1.7, 8, true); }
    p.shine(0, 0.34, 0.4, 6, 0.8, 5);
  }

  /** Lamps, strings of light, and a post for air and water. */
  function extras() {
    for (const [x, z] of [[-27.6, 38.4], [29.4, 38.6], [-24.6, 20.6]] as const) on(x, z, 0, () => postLamp(p, 0, 0, 0, 7.6, C.teal, d, 1, 1));
    const up = (x: number, z: number, y: number): V3 => [x, land(x, z) + y, z];
    festoon(p, up(-24.6, 20.6, 7.4), up(-36.4, 10, 9), 1.5, 9, d, [C.glow, C.amber]); festoon(p, up(-27.6, 38.4, 7.4), up(-24.6, 20.6, 7.4), 1.4, 9, d); if (fine) festoon(p, up(-36.4, 10, 9), up(-42.6, 14, 4.4), 0.7, 6, d, [C.glow, C.crimson]);
    on(24.4, 34, -0.2, () => { const n = fine ? 10 : 6; for (let i = 0; i < 4; i++) p.ink(i % 2 ? C.cream : C.crimson).lathe([[0.34, i * 0.62], [0.34, (i + 1) * 0.62]], 0, 0, 0, n, true); p.ink(C.crimson).plate(circle(0, 3, 0.68, n + 4), -0.16, 0.16, true); { p.ink(C.cream, M.lamp, { phase: 8 }).flat(circle(0, 3, 0.54, 12), 0.18); p.ink(C.crimson, M.paint, { line: 1 }).flat([[-0.05, 2.86], [0.05, 2.86], [0.32, 3.34]], 0.2); p.ink(C.ink, M.iron, { line: 1 }).rod(0.34, 1.9, 0, 0.7, 1, 0.1, 0.05).rod(0.7, 1, 0.1, 0.4, 0.2, 0.2, 0.05); } });
    if (fine) { on(-13, 8.2, 0, () => { drum(p, 0, 0, 0, C.teal); drum(p, 1.3, 0, 0.3, C.crimson); drum(p, 0.5, 0, 1.2, C.mustard); }); }
  }

  /** Pump boys, travellers, a cook, and a driver who is not in a hurry. */
  function crew() {
    const cast: [number, number, number, number, number, number, NonNullable<Parameters<typeof person>[8]>][] = [
      // Pumps.
      [15.6, 27.4, 0.3, 4, 1, 0.1, "youth"], [4.4, 27.2, -0.5, 0, 2, 0.1, "sadri"], [9.6, 21.6, PI, 7, 3, 0.1, "youth"], [-2, 29.6, 0.7, 5, 4, 0.1, "elder"], [14.6, 17.2, 0.2, 2, 5, 0.1, "office"], [15.9, 17, -1.2, 2, 6, 0.1, "dupatta"],
      // Shop.
      [-17.4, 14.7, 0.4, 7, 7, 0.32, "kameez"], [-14.4, 20.6, PI + 0.5, 6, 8, 0.1, "dupatta"], [-13.4, 21.4, PI + 0.3, 0, 9, 0.1, "child"], [-20.6, 20.4, 0.4, 3, 10, 0.1, "youth"],
      // Off the coach.
      [-29.4, 28.6, 2.4, 2, 11, 0.1, "kameez"], [-28.4, 27.4, -0.8, 2, 12, 0.1, "elder"], [-31, 25.4, PI, 6, 13, 0.1, "dupatta"], [-31.9, 24.6, PI + 0.4, 0, 14, 0.1, "child"], [-27.4, 33.4, 1.2, 8, 15, 0.1, "sadri"],
      // Tyres.
      [31.6, 18.2, 2.8, 7, 16, 0.1, "youth"], [28.6, 19, 2.2, 5, 17, 0.1, "kameez"],
      // Tea.
      [-39.6, 15.4, 0.5, 6, 18, 0.1, "child"],
    ];
    for (const [x, z, yaw, pose, k, y, look] of cast) person(p, out, x, land(x, z) + y, z, yaw, k * 47 + 5, pose, look);
    person(p, out, -36.2, land(-37.6, 9) + 0.08, 10.8, 0.5, 717, 1, "elder"); person(p, out, 24, land(24, 8) + 0.05, 8, 0.4, 731, 3, "braid");
  }
});
