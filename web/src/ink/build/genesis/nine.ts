import { C, M, PI, arc, circle, cos, disc2, fire, follow, hole, hypot, max, min, paved, person, rnd, round, seen, sin, spread, wall, type Draw, type Level, type Pt, type V3 } from "../places/kit";
import { LIT, LIT_PANES, WATER, boxBall, bush, drape, gateway, hedge, inside, lounger, tuft, type RoomKind } from "./kit";

/**
 * Level Nine: nine round floors stacked off centre like records on a player, all hung on one
 * tall core with portholes. A ramp swings up from the drive to the front door on the second
 * floor, the sixth floor is an open garden, and the ninth is a round pool with a glass edge.
 */
const CREAM = seen("#eedab4"), BONE = seen("#d3b88f"), AUB = seen("#5a2b4f"), NIGHT = seen("#321d30"), GROOVE = seen("#563049"), YEL = seen("#f0b732"), CORAL = seen("#e0593f"), MAGENTA = seen("#c2306f");
const CEIL = seen("#d9ad7c"), OCHRE = seen("#d99a45"), BRICK = seen("#bd5a43"), SHADE = seen("#a9754f"), TERRA = seen("#dbb48e"), GRASS = seen("#7f9145"), TEAK = seen("#b97b48"), RING = seen("#ffdf92"), HALO = seen("#ffc04a"), LEAF = seen("#4f7a3c"), SAGE = seen("#7d9a5c");
const rad = (a: number) => (a * PI) / 180;
/** A floor: its height, radius and middle; then the round wall that stands on it: radius and middle. */
type Floor = { y: number; r: number; x: number; z: number; w: number; u: number; v: number; stripe: string; lip?: number };
const A = { x: 6, z: -4 };
const F: Floor[] = [
  { y: 0.9, r: 11.2, x: 6.2, z: -4, w: 9, u: 6, v: -4.4, stripe: AUB },
  { y: 5.2, r: 11.5, x: 5.4, z: -3.2, w: 7.7, u: 5, v: -4.2, stripe: CORAL },
  { y: 9.4, r: 9.2, x: 8.2, z: -5, w: 7, u: 7, v: -4.6, stripe: YEL, lip: 0.36 },
  { y: 13.5, r: 11.2, x: 3.5, z: -3.6, w: 6.9, u: 5.6, v: -5, stripe: AUB },
  { y: 17.6, r: 8.4, x: 7.7, z: -1.9, w: 6.4, u: 7, v: -3.8, stripe: CORAL, lip: 0.36 },
  { y: 21.6, r: 10.3, x: 4.4, z: -5, w: 2.6, u: 6.6, v: -6.4, stripe: YEL },
  { y: 26, r: 7.5, x: 8, z: -3.4, w: 5.6, u: 7.6, v: -4.2, stripe: AUB, lip: 0.36 },
  { y: 30, r: 9.5, x: 3.7, z: -2.8, w: 6.1, u: 5.4, v: -4, stripe: CORAL },
  { y: 34, r: 7.7, x: 6.9, z: -4.2, w: 0, u: 0, v: 0, stripe: YEL },
];
/** What the walls of each floor are, by degrees from the front to the right. */
type Part = [number, number, "glass" | "fins" | "wall" | "screen" | "jali" | "room" | "ports" | "door", string?, RoomKind?];
const PLAN: Part[][] = [
  [[-66, 4, "glass"], [4, 64, "ports", AUB], [64, 294, "wall", TERRA]],
  [[-68, -8, "room", CORAL, "lounge"], [-8, 22, "glass"], [22, 50, "door"], [50, 128, "wall", BONE], [128, 172, "screen", CORAL], [172, 210, "wall", BONE], [210, 292, "fins", YEL]],
  [[-52, 10, "room", AUB, "dining"], [10, 62, "ports", CORAL], [62, 226, "wall", OCHRE], [226, 308, "glass"]],
  [[-26, 62, "fins", CREAM], [62, 150, "wall", BONE], [150, 205, "screen", YEL], [205, 220, "wall", BONE], [220, 278, "ports", AUB], [278, 334, "room", YEL, "study"]],
  [[-84, -14, "jali", YEL], [-14, 46, "room", CORAL, "kitchen"], [46, 276, "wall", BRICK]],
  [[0, 360, "wall", AUB]],
  [[-56, 12, "room", AUB, "bed"], [12, 64, "glass"], [64, 172, "wall", BONE], [172, 226, "screen", CORAL], [226, 250, "wall", BONE], [250, 304, "glass"]],
  [[-104, 60, "ports", CORAL], [60, 256, "wall", OCHRE]],
];
/** Plants in the rim, and rails where there are none: degrees again. */
const GREEN: Record<number, [number, number, string]> = { 1: [-78, -8, CORAL], 3: [-20, 52, MAGENTA], 5: [-95, 20, CORAL], 7: [-62, 8, YEL] };
const RAILS: Pt[][] = [[], [[-132, -78], [-8, 35], [50, 70]], [[-132, 60]], [[-132, -20], [52, 74]], [[-132, 62]], [[-132, -95], [20, 70]], [[-132, 52]], [[-132, -62], [8, 66]], []];
/** The core that carries the floors, the garage, and the pool on the roof. */
const CORE = { x: 14.6, z: -0.4, r: 2.7, top: 39.6 }, G = { x: -14.2, z: -9.6, r: 7.6, y: 5.2 }, POOL = { x: 3.4, z: -0.6, r: 4.1 };
/** The ramp: t runs from the drive (0) to the front door (1). */
function way(t: number): V3 { const a = rad(-46 + 84 * t), r = 13 + 8.6 * max(0, 1 - t) ** 1.6; return [A.x + sin(a) * r, 0.06 + 5.17 * min(1, max(0, (t - 0.05) / 0.8)), A.z + cos(a) * r]; }

export const nine: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, N = [7, 11, 20][d]!;
  /** Pieces in a full round. The wide floors overhead get more, because you see their edge against the sky. */
  let turns = N;
  lights();
  grounds();
  garage();
  F.forEach((f, i) => { plate(f, i); if (i < 8) walls(f, i); });
  core(); ramp(); roof();
  if (near) terraces();
  gateway(p, out, d, { x: -14, z: 19, name: "home_nine", style: "plate", wall: CREAM, stuff: M.paint, trim: CREAM, metal: CORAL, cap: "slab", h: 3.6, low: 0.9, left: -23.4, right: 23.4, hue: 1 });

  /* ---- plain helpers ---- */
  /** A smooth band round a middle, from one radius and height to the next. Rising bands face out, inward ones face up. */
  function band(x: number, z: number, r0: number, y0: number, r1: number, y1: number, from = 0, to = 2 * PI) { const n = max(1, round((turns * (to - from)) / (2 * PI))); p.lathe([[r0, y0], [r1, y1]], x, 0, z, n, true, from, to - from); }
  /** A flat round sheet made of as few pieces as it needs. */
  function sheetOf(x: number, z: number, r: number, y: number, n: number, under = false) {
    const o = Array.from({ length: n }, (_, i): Pt => [x + sin((i / n) * 2 * PI) * r, z + cos((i / n) * 2 * PI) * r]);
    for (let i = 1; i < n - 1; i += 2) { const a = o[0]!, b = o[i]!, c = o[i + 1]!, e = o[min(n - 1, i + 2)]!; if (under) p.quad(e[0], y, e[1], c[0], y, c[1], b[0], y, b[1], a[0], y, a[1]); else p.quad(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], e[0], y, e[1]); }
  }
  /** Turns to a point on a circle, facing out. */
  function on(x: number, z: number, r: number, a: number, y: number, make: () => void) { p.at(x + sin(a) * r, y, z + cos(a) * r, a, make); }
  /** A round window: a ring that stands out and lit glass. */
  function port(y: number, z: number, r: number, k: number, ring: string) {
    if (fine) p.ink(ring).plate(circle(0, y, r * 1.28, r > 0.8 ? 10 : 8), z - 0.3, z + 0.14);
    const q = r * 0.42, o = z + (fine ? 0.16 : 0.12), at = (a: number, b: number): Pt => [a / r + 1, b / r + 1];
    p.ink(NIGHT, M.glass, { phase: LIT_PANES[k % 7]!, line: 1 });
    for (const [a, b, u, c, e, v] of [[-q, q, -r, -r, r, -q], [-r, r, -q, -r, r, q], [-r, r, q, -q, q, r]] as const) p.quad(a, y + u, o, b, y + u, o, e, y + v, o, c, y + v, o, [...at(a, u), ...at(b, u), ...at(e, v), ...at(c, v)]);
  }
  /** A thin steel rail on posts. */
  function rails(x: number, z: number, r: number, y: number, h: number, from: number, to: number) {
    if (!near) return;
    p.ink(AUB, M.iron, { line: 1 });
    const n = max(1, round((N * (to - from)) / (2 * PI)));
    p.lathe(fine ? [[r + 0.06, y + h - 0.06], [r + 0.06, y + h + 0.06], [r - 0.06, y + h + 0.06]] : [[r + 0.06, y + h - 0.07], [r + 0.06, y + h + 0.07]], x, 0, z, n, false, from, to - from);
    if (!fine) return;
    if (h > 0.9) p.lathe([[r + 0.03, y + h * 0.5 - 0.03], [r + 0.03, y + h * 0.5 + 0.03]], x, 0, z, n, true, from, to - from);
    const m = max(2, round((r * (to - from)) / 4));
    for (let i = 0; i <= m; i++) on(x, z, r, from + ((to - from) * i) / m, y, () => p.box(-0.05, 0.05, 0, h, -0.05, 0.05, "udb"));
  }
  /** Green that grows in the rim and hangs over it. */
  function greens(x: number, z: number, r: number, y: number, from: number, to: number, seed: number, bloom: string) {
    const q = rnd(seed * 13 + 5), step = fine ? (seed > 9 ? 1.75 : 1.5) : 5.4, n = max(2, round((r * (to - from)) / step));
    for (let i = 0; i < n; i++) on(x, z, r, from + ((to - from) * (i + 0.5)) / n, y, () => {
      const k = q(), big = fine ? 0.62 + 0.34 * k : 1.7, end = i === 0 || i === n - 1;
      p.ink(k < 0.3 ? bloom : k < 0.65 ? SAGE : LEAF, M.leaf, { line: 1 }); tuft(p, 0, 0.12, -0.24, [(q() - 0.5) * 0.6, 1, 0.75], big, seed * 31 + i, fine ? 10 : 6, 0.66);
      if (!fine || i % 2 === 0 || k > 0.6) drape(p, (q() - 0.5) * 0.5, 0.1, 0.07 + 0.03 * (i % 3), step * 1.35, end ? 0.7 : 0.8 + 1.7 * q(), k < 0.5 ? LEAF : SAGE, seed + i * 3);
    });
  }

  /* ---- a floor ---- */
  function plate(f: Floor, i: number) {
    const { x, z, r, y, stripe } = f, h = y + (f.lip ?? 0.7), ground = i === 0, a = i === 1 ? rad(50) - 2 * PI : 0, b = i === 1 ? rad(35) : 2 * PI;
    turns = r > 9.3 && !ground ? (fine ? 26 : 14) : N;
    if (!near) {
      p.ink(CREAM).lathe([[r, y - 0.12], [r, h]], x, 0, z, N, true);
      if (ground) return;
      p.ink(HALO, M.lamp, { phase: 8, line: 0 }).lathe([[r - 0.4, y - 0.62], [r + 0.04, y - 0.12]], x, 0, z, N, true);
      p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheetOf(x, z, r - 0.4, y - 0.62, N, true); p.ink(TERRA); return sheetOf(x, z, r, h, N);
    }
    // The underside keeps a warm tone of its own. The slope at its edge lights up after dark, so every floor wears a ring.
    if (!ground) {
      p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheetOf(x, z, r - 1.2, y - 0.7, turns, true);
      // Grooves run round under it, as on a record.
      if (fine) for (const [k, [o, c]] of ([[2.3, SHADE], [2.65, CEIL]] as const).entries()) { p.ink(c, M.lamp, { phase: 8, line: 1 }); sheetOf(x, z, r - o, y - 0.72 - k * 0.02, 18, true); }
      p.ink(BONE, M.lamp, { phase: 5 }); band(x, z, r - 1.2, y - 0.7, r - 0.32, y - 0.46);
    }
    p.ink(stripe); band(x, z, r - 0.32, ground ? 0 : y - 0.46, r - 0.1, y - 0.04);
    p.ink(RING, M.lamp, { phase: 8, line: 0 }); band(x, z, r, y - 0.04, r, y + 0.12);
    // The rim. On the second floor it opens where the ramp arrives.
    p.ink(CREAM, M.plaster, { phase: 122 }); band(x, z, r, y + 0.12, r, h, a, b);
    p.ink(CREAM);
    if (f.lip || ground || i === 9) band(x, z, r, h, r - 0.5, y + 0.05); else { band(x, z, r, h, r - 0.46, h, a, b); if (fine) { p.ink(BONE); band(x, z, r - 0.46, h, r - 0.46, y + 0.03, a, b); } }
    p.ink(i === 8 ? TEAK : TERRA, i === 8 ? M.plank : M.paving); sheetOf(x, z, i === 1 ? r : r - 0.4, y + 0.04, turns); turns = N;
    const g = GREEN[i]; if (g) greens(x, z, r - 0.1, h, rad(g[0]), rad(g[1]), i, g[2]);
    for (const [u, v] of RAILS[i] ?? []) rails(x, z, r - 0.23, h, f.lip ? 1.3 - f.lip : 0.62, rad(u), rad(v));
  }

  /* ---- the walls that stand on it ---- */
  function walls(f: Floor, i: number) {
    const lo = f.y + 0.05, hi = F[i + 1]!.y - 0.68, H = hi - lo, { u: x, v: z, w: r } = f;
    if (!near) p.ink(NIGHT, i === 5 ? M.paint : M.glass, { phase: LIT_PANES[i % 7]! }).lathe([[r, lo], [r, hi]], x, 0, z, 6, false);
    for (const [from, to, kind, paint = AUB, room = "lounge"] of PLAN[i]!) {
      const a = rad(from), b = rad(to), len = r * (b - a), n = max(2, round(len / (fine ? 1.5 : 3))), half = (b - a) / 2;
      if (kind === "room") p.at(x, 0, z, (a + b) / 2, () => {
        // From far away this only hangs up the lamps, so that they are the same at every distance.
        const c = r * cos(half); inside(p, out, -r * sin(half), r * sin(half), lo, hi, c - 0.1, i < 2 ? d : near ? (d - 1) as Level : d, { room, seed: i * 3 + 2, people: fine ? 2 : 0, deep: min(4.6, c - 0.6), walls: [TERRA, seen("#e3bd8a"), seen("#cf9a7a"), seen("#d9c08e")][i % 4]!, floor: seen("#a8683f") });
      });
      if (!near) continue;
      if (kind === "wall" || kind === "screen") { p.ink(paint, kind === "wall" ? M.plaster : M.jali, { phase: kind === "wall" ? 122 : 40 }); band(x, z, r, lo, r, hi, a, b); continue; }
      if (kind === "ports") {
        p.ink(paint, M.plaster, { phase: 122 }); band(x, z, r, lo, r, hi, a, b);
        const big = i === 7 ? 1.05 : 0.72, m = max(1, round(len / (big * 3.1)));
        for (let k = 0; k < m; k++) on(x, z, r, a + ((b - a) * (k + 0.5)) / m, lo, () => port(1.85, fine ? 0.06 : 0, big, k + i, i === 7 ? CREAM : YEL));
        continue;
      }
      if (kind === "door") { on(x, z, r * cos(half), (a + b) / 2, lo, () => door(r * sin(half), H)); continue; }
      const path = arc(x, z, r, a, b, n);
      if (kind === "room" && (fine || i < 2)) {
        follow(p, path, (l, k) => {
          p.ink(NIGHT).box(-l / 2 - 0.05, -l / 2 + 0.05, lo, hi, -0.08, 0.1, "bud"); if (k === n - 1) p.box(l / 2 - 0.05, l / 2 + 0.05, lo, hi, -0.08, 0.1, "bud");
          p.box(-l / 2, l / 2, lo, lo + 0.14, -0.08, 0.08, "blrd").box(-l / 2, l / 2, hi - 0.16, hi, -0.08, 0.08, "blru");
          if (fine && k % 3 === 1) p.ink(seen("#cfe0dc"), M.paint, { line: 0 }).quad(-0.5, lo + 0.9, 0.02, -0.36, lo + 0.9, 0.02, 0.3, lo + 2.6, 0.02, 0.16, lo + 2.6, 0.02);
        });
        if (fine) follow(p, [path[0]!, path[1]!], (l) => { p.ink(paint, M.cloth); for (let k = 0; k < 4; k++) p.quad(-l / 2 + k * 0.26, lo + 0.1, -0.3 + (k % 2) * 0.12, -l / 2 + (k + 1) * 0.26, lo + 0.1, -0.3 + ((k + 1) % 2) * 0.12, -l / 2 + (k + 1) * 0.26, hi, -0.3 + ((k + 1) % 2) * 0.12, -l / 2 + k * 0.26, hi, -0.3 + (k % 2) * 0.12); });
        continue;
      }
      follow(p, path, (l, k) => {
        // Panes that show the sky by day, with a drawn curtain here and there.
        p.ink(NIGHT, M.glass, { phase: [66, 241, 101, 136][(i + (k >> 1)) % 4]! }).quad(-l / 2, lo, 0, l / 2, lo, 0, l / 2, hi, 0, -l / 2, hi, 0, [0, 0, 1, 0, 1, 2, 0, 2]);
        if (kind === "fins") p.ink(paint).box(-l / 2 - 0.09, -l / 2 + 0.09, lo, hi, 0, 0.85, "bud");
        if (kind === "jali") {
          // A pierced screen that stands a step in front of the glass.
          p.ink(paint, M.jali, { phase: 40 }).face(-l / 2 - 0.06, l / 2 + 0.06, lo + 0.1, hi - 0.1, 0.7);
          if (fine) p.ink(CREAM).box(-l / 2 - 0.1, -l / 2 + 0.04, lo, hi, 0.55, 0.82, "bud");
        }
      });
      if (kind === "glass" && fine) { p.ink(NIGHT); band(x, z, r + 0.06, lo, r + 0.06, lo + 0.2, a, b); band(x, z, r + 0.06, hi - 0.2, r + 0.06, hi, a, b); }
    }
  }
  /** The front door: a round arch in yellow with a coral leaf and a porthole in it. */
  function door(w: number, H: number) {
    const g = hole("round", 0, 3, 0, 1.7, 1.4, fine ? 7 : 3), k = 1.24, far: Pt[] = [[-1.86, 0], ...g.head.map(([x, y]): Pt => [x * k, 1.7 + (y - 1.7) * k]), [1.86, 0]], line: Pt[] = [[-1.5, 0], ...g.head, [1.5, 0]];
    p.ink(CREAM, M.plaster, { phase: 122 }); wall(p, -w, w, 0, H, [g], 0);
    p.ink(YEL).sleeve(line, -0.7, 0.34).ribbon(line, far, 0.34); if (fine) p.sleeve([...far].reverse(), 0, 0.34);
    p.ink(CORAL).flat([[-1.5, 0], [1.5, 0], ...[...g.head].reverse()], -0.6);
    port(1.9, -0.55, 0.6, 1, YEL); p.ink(C.brass, M.iron).box(0.9, 1, 0.7, 1.9, -0.6, -0.42, "b");
  }

  /* ---- what holds it up ---- */
  function core() {
    const { x, z, r, top } = CORE;
    p.ink(AUB, M.plaster, { phase: 122 }).lathe([[r, 0], [r, top]], x, 0, z, [6, 10, 18][d]!, true);
    if (!near) { p.ink(CREAM).lathe([[r + 0.9, top - 0.3], [r + 0.9, top + 0.4], [0.02, top + 0.4]], x, 0, z, 6, false); p.ink(YEL, M.lamp, { phase: 9 }).lathe([[1.4, top + 0.4], [1.2, top + 2]], x, 0, z, 5, false); return; }
    // Bands of colour near the foot, as painted on the walls of the time.
    for (const [k, c] of [CORAL, YEL, CREAM].entries()) p.ink(c).lathe([[r + 0.05, 6.4 + k * 0.62], [r + 0.05, 6.86 + k * 0.62]], x, 0, z, fine ? 18 : 10, true);
    // Portholes climb the shaft between the floors.
    for (let i = 0; i < 9; i++) for (const a of i === 8 ? [130] : i === 1 ? [] : i % 2 ? [24] : i ? [52, -4] : [40]) on(x, z, r, rad(a), i === 0 ? 1.9 : F[i]!.y + 1.5, () => port(0.4, 0.1, 0.62, i + (a > 40 ? 2 : 0), YEL));
    // The crown: a small disc like the others, a lantern and a mast with three rings.
    const y = top;
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); const q = fine ? 14 : 8; sheetOf(x, z, r + 0.7, y - 0.3, q, true); p.ink(CORAL).lathe([[r + 0.7, y - 0.3], [r + 0.9, y]], x, 0, z, q, true); p.ink(RING, M.lamp, { phase: 8, line: 0 }).lathe([[r + 1.03, y], [r + 1.03, y + 0.16]], x, 0, z, q, true);
    p.ink(CREAM).lathe([[r + 1.05, y + 0.12], [r + 1.05, y + 0.66], [1.5, y + 0.9]], x, 0, z, q, false);
    p.ink(YEL, M.lamp, { phase: 9 }).lathe([[1.35, y + 0.85], [1.35, y + 2.1]], x, 0, z, 8, true); p.ink(NIGHT); if (fine) for (let i = 0; i < 8; i++) on(x, z, 1.38, (i / 8) * 2 * PI, y + 0.85, () => p.box(-0.08, 0.08, 0, 1.25, -0.02, 0.1, "bud"));
    p.ink(CREAM).lathe([[1.8, y + 2.1], [1.8, y + 2.36], [0.1, y + 2.9]], x, 0, z, 8, false); p.ink(NIGHT, M.iron).lathe([[0.09, y + 2.8], [0.05, y + 6.6]], x, 0, z, 5, true);
    for (const [k, c] of [CORAL, YEL, CORAL].entries()) p.ink(c).lathe([[0.02, -0.16], [0.42 - k * 0.09, 0], [0.02, 0.16]], x, y + 3.7 + k * 1.1, z, 6, false);
    // The number of the house, on the city side.
    on(x, z, r + 0.2, 0, 36.7, () => {
      const ring = (R: number): Pt[] => Array.from({ length: 15 }, (_, i) => [sin((i / 14) * 2 * PI) * R, 0.55 + cos((i / 14) * 2 * PI) * R]), tail = (R: number): Pt[] => Array.from({ length: 5 }, (_, i) => { const a = (i / 4) * 1.15; return [cos(a) * R - (i / 4) * 0.35, 0.55 - sin(a) * (R + 1.05)]; });
      p.ink(YEL, M.lamp, { phase: 9 }).ribbon(ring(0.52), ring(1.12), 0.1).ribbon(tail(0.52), tail(1.12), 0.1);
    });
    // Open steps wind round the shaft from the eighth floor to the pool.
    const m = fine ? 15 : 8, step = (k: number): [number, number] => [rad(-64 + (298 * k) / m), F[7]!.y + 0.05 + ((F[8]!.y - F[7]!.y) * (k + 1)) / m];
    for (let k = 0; k < m; k++) { const [a, h] = step(k); on(x, z, r, a, h, () => p.ink(CREAM).box(-0.44, 0.44, -0.16, 0, -0.1, 1.5, fine ? "b" : "bdl")); }
    p.ink(CORAL, M.iron, { line: 1 }); for (let k = 0; k < m - 1; k++) { const [a, h] = step(k), [b, j] = step(k + 1), R = r + 1.42; p.rod(x + sin(a) * R, h + 1.15, z + cos(a) * R, x + sin(b) * R, j + 1.15, z + cos(b) * R, 0.06); if (fine && k % 2) p.rod(x + sin(a) * R, h, z + cos(a) * R, x + sin(a) * R, h + 1.15, z + cos(a) * R, 0.035); }
  }

  /** The ramp from the drive to the front door. */
  function ramp() {
    const n = [4, 9, 18][d]!, W = 1.5, at = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, [x, y, z] = way(t), a = way(max(0, t - 0.01)), b = way(min(1, t + 0.01)), u = b[0] - a[0], v = b[2] - a[2], l = hypot(u, v); return { y, p: (o: number, h: number): V3 => [x - (v / l) * o, h, z + (u / l) * o] }; });
    // One long strip between two lines. `turn` makes it face the house, or down.
    const run = (o0: number, h0: number, o1: number, h1: number, turn = false) => { for (let i = 0; i < n; i++) { const a = at[turn ? i + 1 : i]!, b = at[turn ? i : i + 1]!, y = (q: typeof a, h: number) => max(0.02, q.y + h); p.quad(...a.p(o0, y(a, h0)), ...b.p(o0, y(b, h0)), ...b.p(o1, y(b, h1)), ...a.p(o1, y(a, h1))); } };
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); run(W - 0.2, -0.5, 0.2 - W, -0.5, true);
    p.ink(CREAM); run(W, near ? 0.1 : -0.5, W, 0.5);
    p.ink(TERRA, M.paving); run(W - (near ? 0.26 : 0), 0, (near ? 0.26 : 0) - W, 0);
    if (!near) { p.ink(CREAM); return run(-W, -0.5, -W, 0.5, true); }
    p.ink(CORAL); run(W - 0.2, -0.5, W - 0.06, -0.04); p.ink(RING, M.lamp, { phase: 8, line: 0 }); run(W - 0.02, -0.04, W - 0.02, 0.1); if (fine) { p.ink(CORAL); run(0.2 - W, -0.5, -W, 0.02, true); }
    p.ink(CREAM); run(W, 0.5, W - 0.26, 0.5); if (fine) run(W - 0.26, 0, W - 0.26, 0.5, true); run(-W, 0.02, -W, 0.5, true); run(0.26 - W, 0.5, -W, 0.5); run(0.26 - W, 0, 0.26 - W, 0.5);
    p.ink(AUB, M.iron, { line: 1 });
    for (const s of fine ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const a = at[i]!, P = a.p(s * (W - 0.13), a.y + 1.15); if (fine && i % 2) p.rod(P[0], a.y + 0.5, P[2], ...P, 0.04); }
    for (const s of fine ? [1, -1] : [1]) { run(s * (W - 0.07), 1.09, s * (W - 0.07), 1.21, s < 0); run(s * (W - 0.13) + 0.06, 1.21, s * (W - 0.13) - 0.06, 1.21); }
    for (const t of [0.52, 0.7, 0.88]) { const [x, y, z] = way(t), h = y - 0.5; p.ink(CREAM, M.plaster, { phase: 122 }).lathe([[0.42, 0], [0.3, h * 0.4], [0.36, h - 0.7], [1.15, h]], x, 0, z, fine ? 7 : 4, true); }
  }

  /** The garage: a drum sunk into a bank of grass, with a round lift for the car. */
  function garage() {
    const { x, z, r, y } = G, a = rad(45), b = 2 * PI - a, H = y - 0.7;
    if (!near) {
      p.ink(BONE).lathe([[r, 0], [r, H]], x, 0, z, 7, true, a, b - a); p.ink(CREAM).lathe([[8.5, H], [8.5, y + 0.7]], x, 0, z, 6, true); p.ink(GRASS, M.lawn); sheetOf(x, z, 8.5, y + 0.6, 6);
      return void p.ink(C.amber, M.room, { phase: 9 }).face(x - 5.3, x + 5.3, 0, H, z + 5);
    }
    const m = fine ? 15 : 8, Z = z + 0.6;
    p.ink(CREAM, M.plaster, { phase: 122 }); band(x, z, r, 0, r, H, a, b);
    p.ink(AUB); band(x, z, r + 0.02, 3.2, r + 0.02, 3.7, a, b);
    // Inside: a lit wall with shelves, a swept floor and lamps in a ring.
    p.ink(CREAM, M.plaster, { phase: 124, hollow: 0.08, glow: 0.35 }); band(x, z, r - 0.5, H, r - 0.5, 0, a, b); p.ink(C.stone, M.paving); band(x, z, r - 0.4, 0.09, 0.02, 0.09);
    p.ink(CORAL, M.paint, { glow: 0.3 }); band(x, z, r - 0.53, 3.4, r - 0.53, 2.9, a, b);
    for (const s of [-1, 1]) on(x, z, r - 0.25, s * a, 0, () => { p.ink(YEL).box(-0.16, 0.16, 0, H, -0.36, 0.36, "ud"); });
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheetOf(x, z, r, H - 0.02, N, true); p.ink(C.glow, M.lamp, { phase: 9 }); band(x, z, 3.6, H - 0.06, 4, H - 0.06);
    if (fine) for (const [k, q] of [150, 180, 210].entries()) on(x, z, r - 1, rad(q), 0.1, () => p.at(0, 0, 0, PI, () => { p.ink(C.wood, M.room, { phase: 9 + k * 7, hollow: 0.05 }).face(-1.6, 1.6, 0.1, 2.7, 0.3); p.ink(NIGHT).box(-1.75, 1.75, 2.7, 2.82, 0, 0.4, "b").box(-1.75, -1.6, 0, 2.7, 0, 0.4, "bud").box(1.6, 1.75, 0, 2.7, 0, 0.4, "bud"); }));
    // The lift.
    p.ink(NIGHT).lathe([[4.75, 0.1], [4.75, 0.14], [1.1, 0.14], [1.1, 0.5]], x, 0, Z, m, false); p.ink(YEL).lathe([[4.7, 0.5], [4.7, 0.78]], x, 0, Z, m, true); p.ink(RING, M.lamp, { phase: 8, line: 0 }).lathe([[4.5, 0.36], [4.5, 0.5]], x, 0, Z, m, true);
    p.ink(C.steel, M.iron).lathe([[4.7, 0.78], [4.7, 0.84], [0.02, 0.84]], x, 0, Z, m, false);
    plate({ y, r: 8.5, x, z, w: 0, u: 0, v: 0, stripe: YEL }, 9);
    // A small bridge from its lawn to the second floor.
    p.ink(CREAM).box(-7, -4.6, 4.5, 5.96, -9.4, -9.1, "").box(-7, -4.6, 4.5, 5.96, -6.7, -6.4, ""); p.ink(TERRA, M.paving).slab(-7.4, -4.2, -9.1, -6.7, 5.3); p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-7, -4.6, -9.1, -6.7, 4.6, true);
    // The bank of grass that hides its back.
    const n = fine ? 12 : 6, from = rad(62), to = rad(298), k = (i: number) => max(0, sin((PI * i) / n)) ** 0.5;
    p.ink(GRASS, M.lawn, { phase: 1 });
    for (let i = 0; i < n; i++) { const t = from + ((to - from) * i) / n, u = from + ((to - from) * (i + 1)) / n, e = k(i), f = k(i + 1), P = (q: number, R: number, h: number): V3 => [x + sin(q) * R, h, z + cos(q) * R]; p.quad(...P(t, r + 1.9 * e, 0.03), ...P(u, r + 1.9 * f, 0.03), ...P(u, r + 0.9 * f, 2.1 * f), ...P(t, r + 0.9 * e, 2.1 * e)).quad(...P(t, r + 0.9 * e, 2.1 * e), ...P(u, r + 0.9 * f, 2.1 * f), ...P(u, r - 0.05, 2.7 * f), ...P(t, r - 0.05, 2.7 * e)); }
    // A lawn on the roof, with balls of box and something to lie on.
    p.ink(GRASS, M.lawn, { phase: 1 }); band(x, z, 5.6, y + 0.1, 0.02, y + 0.12); p.ink(CREAM); band(x, z, 5.8, y + 0.04, 5.6, y + 0.18);
    greens(x, z, 8.4, y + 0.7, rad(-70), rad(48), 21, C.rose);
    for (const [u, v, s] of [[-3.4, 2.4, 1.1], [-1.6, 3.6, 0.7]] as const) boxBall(p, x + u, y + 0.1, z + v, s, fine ? 1 : 0, LEAF);
    if (fine) lounger(p, 1, x + 0.6, y + 0.12, z + 0.4, 0.4, YEL, TEAK, CORAL); if (fine) lounger(p, 1, x + 2.6, y + 0.12, z + 1.2, 0.1, CREAM, TEAK, AUB);
  }

  /** The ninth floor: a round pool with a glass edge that hangs over the rim, and a deck in the sun. */
  function roof() {
    const { x, z, r } = POOL, y = F[8]!.y, n = [5, 10, 19][d]!, ring = (o: Pt[], smooth = true) => p.lathe(o, x, 0, z, n, smooth);
    p.ink(seen("#58b7ae"), M.lamp, { phase: 8, line: 1 }); ring([[r, y - 0.5], [r, y + 0.62]]);
    p.ink(WATER, M.water, { line: 1 }); ring([[r - 0.3, y + 0.78], [0.02, y + 0.78]], false);
    p.ink(CREAM); ring([[r + 0.14, y + 0.62], [r + 0.14, y + 0.92]]); ring([[r + 0.14, y + 0.92], [r - 0.32, y + 0.92]]);
    if (!near) return;
    ring([[r - 0.32, y + 0.92], [r - 0.32, y + 0.72]]); p.ink(LIT, M.lamp, { phase: 8, line: 0 }); ring([[r - 0.36, y + 0.86], [r - 0.36, y + 0.8]]);
    p.ink(CORAL); ring([[r - 0.3, y - 0.86], [r + 0.1, y - 0.72]]); ring([[r + 0.1, y - 0.72], [r + 0.1, y - 0.5]]); p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheetOf(x, z, r - 0.28, y - 0.86, n, true);
    if (fine) { p.ink(CREAM); for (let i = 0; i < 8; i++) on(x, z, r, (i / 8) * 2 * PI, y, () => p.box(-0.07, 0.07, -0.5, 0.62, -0.05, 0.1, "bud")); }
    // Steps up to the water, loungers and a parasol.
    for (const k of [0, 1]) on(x, z, r + 0.14, rad(128), y + 0.04, () => p.ink(CREAM).box(-1.2, 1.2, 0, 0.62 - k * 0.32, k * 0.5 - 0.2, 0.5 + k * 0.5, "b"));
    const f = F[8]!; rails(f.x, f.z, f.r - 0.23, y + 0.7, 0.62, rad(-150), rad(-86)); rails(f.x, f.z, f.r - 0.23, y + 0.7, 0.62, rad(8), rad(66));
    greens(f.x, f.z, f.r - 0.1, y + 0.7, rad(76), rad(150), 33, CORAL);
    if (fine) lounger(p, d, 9.4, y + 0.05, -5.6, -0.5, YEL, CREAM, CORAL); if (fine) lounger(p, d, 7.2, y + 0.05, -7.2, -0.25, CORAL, CREAM, YEL);
    sunshade(8.9, y + 0.05, -8.1);
  }
  /** A round parasol in rings of colour, like a record. */
  function sunshade(x: number, y: number, z: number) {
    p.ink(CREAM, M.iron).rod(x, y, z, x, y + 4, z, 0.07); const n = fine ? 10 : 7, o: [number, string][] = [[2.3, CORAL], [1.7, CREAM], [1.1, YEL], [0.5, AUB]], top = (r: number) => y + 3.6 - (r - 0.5) * 0.26;
    o.forEach(([r, c], i) => { const q = o[i + 1]?.[0] ?? 0.02; p.ink(c, M.cloth).lathe([[r, top(r)], [q, top(q)]], x, 0, z, n, true); });
    p.ink(CORAL, M.cloth, { hollow: 0.2 }).lathe([[0.02, y + 3.66], [2.3, y + 3.1]], x, 0, z, n, true);
  }

  /** What stands on the open floors. */
  function terraces() {
    // The sixth floor is a garden in the air: columns, a round sofa and a fire.
    const y = F[5]!.y + 0.05, top = F[6]!.y - 0.7;
    for (const [i, a] of [-105, -62, -20, 22, 64, 160].entries()) on(7, -4, 5.4, rad(a), y, () => p.ink(i % 2 ? CREAM : CORAL).lathe([[0.62, 0], [0.24, (top - y) * 0.45], [0.7, top - y]], 0, 0, 0, fine ? 7 : 4, true));
    p.at(1.6, y, -1.6, rad(-35), () => {
      const n = fine ? 9 : 5; p.ink(CORAL, M.cloth); for (const [r, h] of [[1.8, 0.62], [2.5, 1.3]] as const) p.lathe([[2.9, 0], [2.9, h], [r, h], [r, 0.1]], 0, 0, 0, n, false, rad(95), rad(170));
      p.ink(YEL).lathe([[0.9, 0.2], [0.7, 0.5], [0.02, 0.5]], 0, 0, 0, n, false).ink(NIGHT).lathe([[0.4, 0], [0.12, 0.2]], 0, 0, 0, 6, true);
      if (fine) { person(p, out, -1.1, 0, -1.95, 0.5, 611, 1); person(p, out, 0.9, 0, -2.05, -0.4, 617, 1); }
    });
    for (const [x, z, h, k] of [[-3, -5.4, 3, 1], [7.8, 3.2, 2.6, 2], [10.6, 1.4, 3.2, 3]] as const) tub(x, y, z, h, [YEL, CREAM, AUB][k - 1]!, k);
    // The big balcony of the fourth floor: breakfast, and one who looks at the city.
    const b = F[3]!.y + 0.05;
    if (fine) {
      p.ink(CREAM); disc2(p, -2.4, b + 1.05, -1, 1.1, 0.1, 12); p.lathe([[0.6, 0], [0.12, 0.2], [0.12, 0.9], [0.5, 1.05]], -2.4, b, -1, 6, true);
      for (const [x, z, a] of [[-3.9, -1.7, 1.2], [-1.6, 0.6, -2.7]] as const) p.at(x, b, z, a, () => { p.ink(YEL).lathe([[0.3, 0], [0.1, 0.3], [0.52, 0.56], [0.02, 0.6]], 0, 0, 0, 7, true); p.lathe([[0.54, 0.56], [0.6, 1.4]], 0, 0, 0, 6, true, PI / 2, PI).lathe([[0.56, 1.4], [0.5, 0.56]], 0, 0, 0, 6, true, PI / 2, PI); });
      person(p, out, -3.8, b, -1.65, 1.2, 631, 1, "dupatta"); person(p, out, 2.2, b, 5.4, -0.2, 641, 0, "youth");
      person(p, out, 5.4, F[2]!.y + 0.05, 1.6, -0.2, 673, 2, "dupatta"); person(p, out, 1.8, F[1]!.y + 0.05, 6, -0.3, 643, 3); person(p, out, 7, F[7]!.y + 0.05, 4.4, 0.1, 647, 4, "kameez"); person(p, out, 11, F[8]!.y + 0.05, -1.4, 0.5, 653, 8, "youth");
      const [x, h, z] = way(0.62); person(p, out, x, h, z, 1.9, 659, 0, "sadri");
      tub(5.6, F[1]!.y + 0.05, 5.6, 2.3, YEL, 5); tub(-5.2, b, -5.6, 2.6, CORAL, 6); tub(10.6, F[2]!.y + 0.05, 2.6, 2.3, CREAM, 7);
    }
    lounger(p, fine ? 1 : 0, 2.4, F[7]!.y + 0.05, 3.2, 0, AUB, CREAM, YEL);
  }

  /** A round tub with leaves and flowers. */
  function tub(x: number, y: number, z: number, h: number, paint: string, k: number) {
    p.ink(paint).lathe([[h * 0.16, 0], [h * 0.27, h * 0.34], [h * 0.2, h * 0.34]], x, y, z, fine ? 8 : 5, true);
    p.ink(k % 2 ? LEAF : SAGE, M.leaf).lathe([[h * 0.14, h * 0.32], [h * 0.36, h * 0.58], [h * 0.27, h * 0.86], [0.02, h * 1.02]], x, y, z, fine ? 8 : 4, true, k);
    if (fine) for (const a of [k, k + 2.6]) { p.ink(MAGENTA, M.leaf, { line: 1 }); tuft(p, x + sin(a) * h * 0.3, y + h * 0.72, z + cos(a) * h * 0.3, [sin(a), 0.6, cos(a)], h * 0.16, k * 9, 8, 0.6); }
  }

  /** Every lamp of the house but those in the rooms and at the gate, the same at each level of detail. */
  function lights() {
    for (const i of [1, 2, 3, 4, 6, 7]) { const f = F[i]!; p.shine(f.x - 5, f.y, f.z + f.r * 0.74, 6, 0.7, 0); p.shine(f.x + 2, f.y, f.z + f.r * 0.86, 6, 0.7, 0); }
    p.shine(1.6, F[5]!.y, -1.6, 7.5, 1.1, 2); p.shine(8, F[5]!.y, 0, 6, 0.9, 0);
    p.shine(POOL.x, F[8]!.y, POOL.z, 6, 0.9, 3); p.shine(9, F[8]!.y, -5, 6, 0.7, 0);
    for (const t of [0.2, 0.5, 0.8]) { const [x, y, z] = way(t); p.shine(x, y, z, 5.5, 0.9, 0); }
    for (const [x, z, h] of [[6, 7.4, 0], [-3.4, 4.6, 0], [15, 3.4, 4], [18.4, -2, 4], [8.8, 13.4, 1], [18.8, 10, 2]] as const) p.shine(x, 0, z, 7, 0.85, h);
    p.shine(G.x, 0, G.z + 1, 8, 1.1, 1); p.shine(G.x, 0, G.z + 9, 7, 0.9, 1); p.shine(G.x, G.y, G.z + 1, 7, 0.6, 0);
  }

  function grounds() {
    p.ink(GRASS, M.lawn, { phase: 1 }); spread(p, -24, 24, -20, 20, 0.04);
    paved(p.ink(TERRA, M.paving), [[-23.6, 20], [-8, 20], [-7.2, 15], [-9, 8], [-7.4, 2], [-6, -4], [-23.6, -4]], 0.08);
    p.ink(CREAM, M.block).box(-23.6, 23.6, 0, 1.7, -20, -19.4, "db"); p.ink(AUB).box(-23.7, 23.7, 1.7, 1.94, -20.1, -19.2, near ? "b" : "db");
    if (!near) return;
    // A record laid into the drive, grooves and all.
    const n = fine ? 22 : 11, disc: [number, string][] = [[4.7, NIGHT], [3.5, GROOVE], [3.25, NIGHT], [1.9, CORAL], [1.2, YEL], [0.4, CREAM]];
    disc.forEach(([r, q], k) => { p.ink(q, M.paint, { line: k > 2 || k === 0 ? 2 : 0 }); sheetOf(-14.2, 5.6, r, 0.1 + k * 0.02, r < 1 ? 8 : n); });
    // Round beds at the wall, each with a stripe of its own.
    for (const [x, z, r, h, s, k] of [[-2.6, 16.5, 1.35, 0.7, YEL, 0], [3.2, 16.4, 1.8, 0.9, CORAL, 1], [8.8, 15.7, 2.3, 1.15, AUB, 2]] as const) {
      const m = fine ? 12 : 6; p.ink(CREAM, M.plaster, { phase: 122 }).lathe([[r * 0.86, 0], [r, h - 0.4]], x, 0, z, m, true); p.ink(s).lathe([[r - 0.04, h - 0.4], [r - 0.04, h - 0.2]], x, 0, z, m, true); p.ink(CREAM).lathe([[r + 0.04, h - 0.2], [r + 0.04, h], [r - 0.2, h]], x, 0, z, m, false);
      p.ink(C.earth, M.earth); sheetOf(x, z, r - 0.18, h - 0.02, m);
      if (k === 1) tub(x, h - 0.9, z, 3.4, CORAL, 3); else boxBall(p, x, h - 0.1, z, r * 0.62, k ? d : fine ? 1 : 0, LEAF);
      if (fine) for (let i = 0; i < 5; i++) { const a = i * 1.26 + k; p.ink([CORAL, YEL, MAGENTA][(i + k) % 3]!, M.leaf, { line: 1 }); tuft(p, x + sin(a) * r * 0.66, h + 0.08, z + cos(a) * r * 0.66, [sin(a) * 0.5, 1, cos(a) * 0.5], 0.42, i * 7 + k, 8, 0.6); }
    }
    // A round place to sit by the fire, to the right of the ramp.
    p.at(18.6, 0, 9.8, rad(20), () => {
      p.ink(CREAM, M.block).lathe([[3.7, 0], [3.7, 0.16], [0.02, 0.16]], 0, 0, 0, fine ? 16 : 8, false);
      p.ink(AUB, M.cloth).lathe([[3.4, 0.16], [3.4, 1.4], [3, 1.4], [3, 0.7], [2.2, 0.7], [2.2, 0.2]], 0, 0, 0, fine ? 10 : 5, false, rad(80), rad(200));
      p.ink(YEL).lathe([[1, 0.4], [0.8, 0.7], [0.3, 0.6]], 0, 0, 0, fine ? 10 : 6, false).ink(NIGHT).lathe([[0.5, 0.16], [0.2, 0.4]], 0, 0, 0, 6, true);
      if (fine) fire(p, 0, 0.6, 0, 1.1, 1.2, 5);
    });
    hedge(p, [[-5, -18.2], [22.6, -18.2]], 1.2, 1.7, fine ? 1 : 0, { paint: C.dark }); hedge(p, [[23, 17.4], [23, -17]], 1.1, 1.2, fine ? 1 : 0, { paint: LEAF });
    if (fine) for (const [x, z, s] of [[-23, 12, 1.1], [-8, 11, 1], [13, 16.6, 1.2], [16, 17, 0.9], [-6.2, 13.6, 0.9]] as const) bush(p, x, 0.04, z, s, SAGE, d);
    if (fine) person(p, out, -10, 0.1, 13, 0.4, 661, 5, "sadri");
  }
};
