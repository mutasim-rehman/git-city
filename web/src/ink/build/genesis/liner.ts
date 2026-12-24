import { C, M, PI, arc, box, bunting, canopy, circle, cos, disc2, festoon, follow, hole, hypot, max, min, paved, person, reveal, round, seen, sin, slabOf, spread, tube, wall, type Draw, type Pt, type V3 } from "../places/kit";
import { FOAM, LIT_PANES, WATER, boxBall, bush, dining, garage, gateway, glassWall, hedge, lounger, pottedPlant } from "./kit";

/**
 * The Liner: an ocean steamer that ran aground on the hill and stayed. The hull holds the
 * garage and the hall, the decks step back under a red funnel, and the bow points at the
 * city with a pool on its foredeck. It lies at an angle to the road, so you meet the side
 * of it first and the bow last.
 */
const SHELL = seen("#f4e3c4"), WHITE = seen("#f6ebd6"), NAVY = seen("#22365f"), RED = seen("#c5372f"), TEAK = seen("#c18a50"), CEIL = seen("#c79c6c"), GRASS = seen("#7f9145"), QUAY = seen("#dcb791"), AGAVE = seen("#4f7d6c"), SAGE = seen("#7d9a72");
/** Where the ship lies on its ground. Its own x runs from the bow (-) to the stern (+). */
const AT = { x: 1.5, z: -3, yaw: 0.3 };
/** Half its width, and the heights of the main deck, of the rail above it, of the upper deck and of the roof of the bridge. */
const B = 6.5, DECK = 4.8, RAIL = 5.9, UPPER = 9.75, BRIDGE = 14.1, SKEW = 7.3;

/** The skin of the hull at height y. t runs from the stem (-1) along the side (0 to 1) to the middle of the stern (2); o moves the point outwards. */
function skin(t: number, y: number, o = 0): Pt {
  const k = (max(y, 0) / SKEW) ** 1.35;
  const at = (q: number): Pt => {
    if (q <= 0) { const u = -q, a: Pt = [-6 - 12 * u, B * (1 - u ** 1.45)], b: Pt = [-6 - 16.5 * u, B * (1 - u ** 1.9)]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    if (q <= 1) return [-6 + 21.5 * q, B];
    const a = ((q - 1) * PI) / 2;
    return [15.5 + (5.2 + 1.3 * k) * sin(a), B * cos(a)];
  };
  const [x, z] = at(t);
  if (!o) return [x, z];
  const a = at(max(-1, t - 0.01)), b = at(min(2, t + 0.01)), u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v) || 1;
  return [x - (v / l) * o, max(0, z + (u / l) * o)];
}
/** The line of the rail: level along the side, rising to the stem. */
const sheer = (t: number) => (t < 0 ? RAIL + 1.5 * t * t : RAIL);
type Along = number | ((t: number) => number);
const value = (f: Along, t: number) => (typeof f === "number" ? f : f(t));

export const liner: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, nb = [3, 5, 9][d]!, ns = [2, 4, 6][d]!;
  const T = [...Array.from({ length: nb }, (_, i) => -1 + i / nb), 0, 0.5, 1, ...Array.from({ length: ns }, (_, i) => 1 + (i + 1) / ns)];
  grounds();
  p.at(AT.x, 0, AT.z, AT.yaw, () => { lights(); basin(); hull(); foredeck(); saloon(); upper(); bridge(); funnel(); afterdeck(); if (near) rigging(); });
  gateway(p, out, d, { x: 14, z: 19, name: "home_liner", style: "plate", wall: SHELL, stuff: M.paint, trim: WHITE, metal: NAVY, cap: "slab", h: 3.9, low: 1, left: -23.4, right: 23.4, hue: 1 });

  /* ---- plain helpers ---- */
  /** A band of the hull between two heights, on one or both sides. `inner` turns it to face the deck. */
  function strake(lo: Along, hi: Along, from: number, to: number, o = 0, sides: readonly number[] = [1, -1], inner = false) {
    for (let i = 0; i < T.length - 1; i++) {
      const t = T[i]!, q = T[i + 1]!;
      if (t < from - 1e-6 || q > to + 1e-6) continue;
      const l0 = value(lo, t), l1 = value(lo, q), h0 = value(hi, t), h1 = value(hi, q), [ax, az] = skin(t, l0, o), [bx, bz] = skin(q, l1, o), [cx, cz] = skin(q, h1, o), [ex, ez] = skin(t, h0, o);
      for (const s of sides) if (s > 0 !== inner) p.quad(ax, l0, s * az, bx, l1, s * bz, cx, h1, s * cz, ex, h0, s * ez); else p.quad(bx, l1, s * bz, ax, l0, s * az, ex, h0, s * ez, cx, h1, s * cz);
    }
  }
  /** A flat board along the hull, from o0 to o1 out, facing up. */
  function plank(y: Along, from: number, to: number, o0: number, o1: number, sides: readonly number[] = [1, -1]) {
    for (let i = 0; i < T.length - 1; i++) {
      const t = T[i]!, q = T[i + 1]!;
      if (t < from - 1e-6 || q > to + 1e-6) continue;
      const y0 = value(y, t), y1 = value(y, q), [ax, az] = skin(t, y0, o1), [bx, bz] = skin(q, y1, o1), [cx, cz] = skin(q, y1, o0), [ex, ez] = skin(t, y0, o0);
      for (const s of sides) if (s > 0) p.quad(ax, y0, az, bx, y1, bz, cx, y1, cz, ex, y0, ez); else p.quad(bx, y1, -bz, ax, y0, -az, ex, y0, -ez, cx, y1, -cz);
    }
  }
  /** The outline of a deck or a cabin: a half circle towards the bow and round corners aft. It runs left to right as seen from outside. */
  function bullet(x0: number, x1: number, w: number, r: number): Pt[] {
    const n = fine ? 5 : near ? 3 : 1, m = fine ? 12 : near ? 7 : 4;
    return [...arc(x1 - r, w - r, r, 0, PI / 2, n), ...arc(x1 - r, r - w, r, PI / 2, PI, n), ...arc(x0 + w, 0, w, PI, 2 * PI, m)];
  }
  /** The underside of a deck. It keeps a warm tone of its own, as if the lamps under it were on. */
  function ceiling(o: Pt[], y: number) {
    const n = o.length, cx = o.reduce((s, q) => s + q[0], 0) / n, cz = o.reduce((s, q) => s + q[1], 0) / n;
    p.ink(CEIL, M.lamp, { phase: 8, line: 1 });
    o.forEach(([x, z], i) => { const [u, v] = o[(i + 1) % n]!; p.quad(u, y, v, x, y, z, cx, y, cz, cx, y, cz); });
  }
  /** Ship's railing: a teak rail on thin bars. */
  function rails(path: Pt[], y: number, h = 1.2) {
    if (near) p.at(0, y, 0, 0, () => follow(p, path, (l, i) => {
      const n = max(1, round(l / (fine ? 2.6 : 4.6))), last = i === path.length - 2;
      p.ink(TEAK, M.plank).box(-l / 2 - 0.03, l / 2 + 0.03, h - 0.06, h + 0.06, -0.1, 0.1, fine ? "lr" : "lrd");
      p.ink(WHITE, M.iron, { line: 1 });
      for (const q of fine ? [0.32, 0.64] : [0.5]) { p.face(-l / 2, l / 2, q * h - 0.03, q * h + 0.03, 0.02); p.at(0, 0, 0, PI, () => p.face(-l / 2, l / 2, q * h - 0.03, q * h + 0.03, 0.02)); }
      for (let k = 0; k < n + (last ? 1 : 0); k++) { const x = -l / 2 + (l * k) / n; p.box(x - 0.05, x + 0.05, 0, h, -0.05, 0.05, fine ? "ud" : "udlr"); }
    }));
  }
  /** A porthole in a wall at z: a brass ring and lit glass. */
  function port(x: number, y: number, z: number, r: number, k: number) {
    if (fine) p.ink(C.brass, M.iron).plate(circle(x, y, r * 1.3, 12), z, z + 0.12);
    const q = r * 0.42, o = z + (fine ? 0.14 : 0.03);
    p.ink(NAVY, M.glass, { phase: LIT_PANES[k % 7]!, line: 1 });
    const at = (a: number, b: number): Pt => [(a / r + 1) / 2, (b / r + 1) / 2], pane = (x0: number, x1: number, y0: number, x2: number, x3: number, y1: number) => p.quad(x + x0, y + y0, o, x + x1, y + y0, o, x + x3, y + y1, o, x + x2, y + y1, o, [...at(x0, y0), ...at(x1, y0), ...at(x3, y1), ...at(x2, y1)]);
    pane(-q, q, -r, -r, r, -q); pane(-r, r, -q, -r, r, q); pane(-r, r, q, -q, q, r);
  }
  /** Something fixed to the curved side at t and height y, on the side s. */
  function onSide(t: number, y: number, s: number, make: () => void) {
    const [x, z] = skin(t, y), [u, v] = skin(t, y, 1);
    p.at(x, y, s * z, Math.atan2(u - x, s * (v - z)), make);
  }

  /** Every lamp of the house, the same at each level of detail. */
  function lights() {
    // Light grazes the hull from the ground, warm along the side and cool under the bow.
    for (const [x, z, h] of [[-3.4, 8.6, 1], [-9.6, 11.4, 1], [-17, 9.4, 1], [7, 9, 1], [13, 9, 1], [19.5, 6.4, 0], [21.6, 0, 0], [10, -8.4, 0], [0, -8.4, 0]] as const) p.shine(x, 0, z, 7.5, 0.95, h);
    for (const [x, z] of [[-13, 6.4], [-20.6, 2.6], [-17, -5.4]] as const) p.shine(x, 0, z, 6, 0.42, 3);
    p.shine(1.9, 0, B + 1.4, 7, 1.2, 0);
    p.shine(-4, 0, B + 11, 7, 1, 1);
    p.shine(-11.6, DECK, 0, 6, 0.5, 3); p.shine(17.4, DECK, 0, 6, 1, 0);
    for (const [x, q] of [[-5.6, 0], [1, 5.4], [8, 5.4], [2, -5.4], [10, -5.4]] as const) p.shine(x, DECK, q, 6, 0.75, 0);
    for (const s of [1, -1]) p.shine(10, UPPER, s * 4.2, 6, 1, 0);
    // The garage hangs its own lamps, but not when it is seen from far away.
    if (!near) { p.shine(6.9, 0, B + 2.6, 7.5, 0.85, 1); p.shine(6.9, 0, B - 4.5, 7.5, 1, 1); p.shine(12.7, 0, B + 2.6, 7.5, 0.85, 1); }
  }

  /* ---- the ship ---- */
  function hull() {
    const holes = near ? garage(p, d, 9.9, 0, B, [{ w: 5, open: true }, { w: 5 }], { h: 4.15, gap: 0.8, paint: NAVY, trim: WHITE, deep: 12, inside: C.sand, seed: 3 }) : [];
    const door = hole("round", 1.9, 2.8, 0, 2.3, 1.4, fine ? 7 : 3), front = near ? [door, ...holes] : [];
    // The side you see from the road has the doors in it. Everything else is one smooth skin.
    p.ink(SHELL, M.plaster, { phase: 122 }); strake(1.42, DECK, -1, 0); strake(1.42, DECK, 0, 1, 0, [-1]); strake(1.42, DECK, 1, 2);
    wall(p, -6, 15.5, 0, DECK, front, B);
    p.ink(NAVY); strake(0, 1.2, -1, 0); strake(0, 1.2, 0, 1, 0, [-1]); strake(0, 1.2, 1, 2);
    p.ink(RED); strake(1.2, 1.42, -1, 0); strake(1.2, 1.42, 0, 1, 0, [-1]); strake(1.2, 1.42, 1, 2);
    for (const [a, b] of near ? [[-6, 0.2], [3.6, 4.2], [15.6 - 0.2, 15.5]] : [[-6, 15.5]]) if (b! - a! > 0.2) p.ink(NAVY).face(a!, b!, 0, 1.2, B + 0.02).ink(RED).face(a!, b!, 1.2, 1.42, B + 0.02);
    if (!near) { p.ink(SHELL, M.plaster, { phase: 122 }); strake(DECK, sheer, -1, 0); strake(DECK, sheer, -1, 0, -0.2, [1, -1], true); }
    if (!near) return void p.ink(NAVY).face(4.5, 9.5, 0, 4.1, B + 0.05).face(10.3, 15.3, 0, 4.1, B + 0.05);
    // A teak fender runs round the ship under the deck.
    p.ink(TEAK, M.plank); strake(DECK - 0.42, DECK - 0.12, -1, 2, 0.16); plank(DECK - 0.12, -1, 2, 0, 0.16);
    // The bulwark at the bow and at the stern.
    p.ink(SHELL, M.plaster, { phase: 122 });
    for (const [a, b] of [[-1, 0], [1, 2]] as const) { strake(DECK, sheer, a, b); strake(DECK, sheer, a, b, -0.24, [1, -1], true); }
    p.ink(TEAK, M.plank); for (const [a, b] of [[-1, 0], [1, 2]] as const) { plank((t) => sheer(t) + 0.08, a, b, -0.34, 0.12); strake((t) => sheer(t) - 0.04, (t) => sheer(t) + 0.08, a, b, 0.12); }
    // The way into the house.
    reveal(p.ink(SHELL, M.paint, { hollow: 0.12 }), door, B - 0.9, B, false);
    p.ink(NAVY, M.plank).face(0.5, 3.3, 0, 2.3, B - 0.86); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).flat([[0.5, 2.36], [3.3, 2.36], ...[...door.head].reverse().slice(1, -1)], B - 0.86);
    p.ink(C.brass, M.iron).box(1.86, 1.94, 0, 2.3, B - 0.86, B - 0.8, "bud").box(0.5, 3.3, 2.28, 2.4, B - 0.86, B - 0.74, "blr");
    if (fine) { port(1.18, 1.5, B - 0.86, 0.32, 2); port(2.62, 1.5, B - 0.86, 0.32, 4); for (const e of [-1, 1]) box(p, 1.9 + e * 0.24, 0.8, B - 0.78, 0.07, 0.6, 0.08); }
    const rim: Pt[] = Array.from({ length: fine ? 9 : 5 }, (_, i, a = PI * (i / (fine ? 8 : 4))) => [1.9 - cos(a) * 2.4, B + sin(a) * 1.9]);
    slabOf(p.ink(NAVY), rim, 4.0, 4.14); slabOf(p.ink(WHITE), rim, 4.14, 4.36); p.at(0, 0, 0, 0, () => ceiling(rim, 3.99));
    for (const e of [-1, 1]) { p.ink(C.brass, M.iron).box(1.9 + e * 2.05 - 0.12, 1.9 + e * 2.05 + 0.12, 2.2, 2.3, B, B + 0.4, "b"); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0], [0.24, 0.14], [0.26, 0.34], [0.02, 0.52]], 1.9 + e * 2.05, 2.3, B + 0.26, fine ? 8 : 5, true); }
    // Portholes.
    for (const x of [-4.7, -2.9]) port(x, 3.1, B, 0.46, round(x + 9));
    for (const s of [1, -1]) for (const [i, t] of [-0.2, -0.38, -0.56].entries()) onSide(t, 3.1, s, () => port(0, 0, 0.02, 0.46, i + (s > 0 ? 0 : 3)));
    for (const s of [1, -1]) for (const [i, t] of [1.3, 1.62].entries()) onSide(t, 3.1, s, () => port(0, 0, 0.02, 0.46, i + 2));
    p.at(0, 0, 0, PI, () => { for (let i = 0; i < 7; i++) port(-14 + i * 2.9, 3.1, B, 0.46, i); });
    // An anchor hangs from the bow.
    for (const s of fine ? [1, -1] : [1]) onSide(-0.74, 3.6, s, () => {
      p.ink(NAVY, M.iron).plate(circle(0, 1.05, 0.36, 8), 0, 0.14); p.box(-0.1, 0.1, -1.1, 1, 0.06, 0.24, "b").box(-0.62, 0.62, 0.42, 0.6, 0.08, 0.22, "b");
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const a = PI * 1.5 + e * (i / 3) * 1.25, b = PI * 1.5 + e * ((i + 1) / 3) * 1.25; p.rod(cos(a) * 1, -0.1 + sin(a) * 1, 0.16, cos(b) * 1, -0.1 + sin(b) * 1, 0.16, 0.1); }
      for (const e of [-1, 1]) p.flat(e > 0 ? [[0.7, -0.62], [1.24, -0.1], [0.86, 0.26]] : [[-0.86, 0.26], [-1.24, -0.1], [-0.7, -0.62]], 0.26);
    });
  }

  /** The sea the ship lies in: a pool round the bow with a wave on each side. */
  function basin() {
    const n = fine ? 16 : near ? 10 : 6, edge: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const a = (PI * i) / n, c = cos(a); return [-6.2 - 18 * sin(a) ** 0.85, c * (c > 0 ? 10 : 8.6)]; });
    paved(p.ink(WATER, M.water, { line: 1 }), edge, 0.34);
    // From the road side round the bow and back: right to left as seen from outside, so the line is turned about.
    follow(p, [...edge].reverse(), (l) => { p.ink(WHITE, M.block).box(-l / 2 - 0.12, l / 2 + 0.12, 0, 0.62, -0.42, 0.5, "d"); if (fine) { p.ink(NAVY).face(-l / 2, l / 2, 0.06, 0.26, 0.52); p.at(0, 0, 0, PI, () => p.ink(C.teal).face(-l / 2, l / 2, 0.36, 0.54, 0.44)); } });
    for (const s of [1, -1]) p.ink(WHITE, M.block).box(-6.62, -5.78, 0, 0.62, s > 0 ? B - 0.2 : -9, s > 0 ? 10.4 : 0.2 - B, "d");
    if (!near) return;
    // The bow wave: foam that spreads out from the stem, with round lumps of spray where it breaks.
    const m = fine ? 18 : 6;
    p.ink(FOAM, M.paint, { glow: 0.3, line: 1 });
    for (const s of [1, -1]) for (let i = 0; i < m; i++) {
      const at = (k: number): [Pt, Pt] => { const v = k / m, t = -0.995 + 0.8 * v; return [skin(t, 0, 0.02), skin(t, 0, (0.55 + 1.5 * v) * (k % 2 ? 1.25 : 0.62) * (v > 0.86 ? 0.4 : 1))]; }, [a0, a1] = at(i), [b0, b1] = at(i + 1);
      if (s > 0) p.quad(a1[0], 0.37, a1[1], b1[0], 0.37, b1[1], b0[0], 0.37, b0[1], a0[0], 0.37, a0[1]); else p.quad(b1[0], 0.37, -b1[1], a1[0], 0.37, -a1[1], a0[0], 0.37, -a0[1], b0[0], 0.37, -b0[1]);
    }
    for (const s of [1, -1]) for (const [i, [t, o, r]] of ([[-0.97, 0.2, 0.62], [-0.88, 0.5, 0.86], [-0.78, 0.8, 0.68], [-0.66, 1.1, 0.44]] as const).entries()) { if (!fine && i % 2) continue; const [x, z] = skin(t, 0, o); p.lathe([[r, 0], [r * 0.92, r * 0.5], [r * 0.5, r * 0.92], [0.02, r]], x, 0.34, s * z, fine ? 7 : 5, true); }
    // Rings of foam on the water, and a jet from each hawse.
    p.ink(FOAM, M.paint, { line: 0 });
    for (const s of [1, -1]) for (let i = 0; i < (fine ? 7 : 3); i++) { const t = -0.86 + i * 0.12, [x, z] = skin(t, 0, 2.9 + 0.5 * sin(i * 2.1)), [u, v] = skin(t + 0.07, 0, 3.0 + 0.5 * sin(i * 2.1)); p.rod(x, 0.36, s * z, u, 0.36, s * v, 0.05); }
    if (fine) for (const s of [1, -1]) { const [x, z] = skin(-0.62, 4.1), [u, v] = skin(-0.62, 4.1, 2.6); p.ink(C.brass, M.iron).rod(x, 4.1, s * z, x + (u - x) * 0.14, 4.1, s * (z + (v - z) * 0.14), 0.16); p.ink(FOAM, M.paint, { glow: 0.5, line: 1 }); for (let i = 0; i < 6; i++) { const q = (k: number): V3 => [x + (u - x) * k, 4.1 + 0.9 * k - 4.6 * k * k, s * (z + (v - z) * k)]; p.rod(...q(0.12 + 0.88 * (i / 6)), ...q(0.12 + 0.88 * ((i + 1) / 6)), 0.05); } }
  }

  /** The foredeck with the pool in the point of the bow. */
  function foredeck() {
    const bow = (o: number, from: number, to: number): Pt[] => { const t = T.filter((q) => q >= from - 1e-6 && q <= to + 1e-6), a = t.map((q) => skin(q, DECK, o)); return [...a, ...[...a].reverse().map(([x, z]): Pt => [x, -z])]; };
    p.ink(TEAK, M.plank); paved(p, bow(-0.1, -1, 0), DECK); paved(p, bow(-0.1, 1, 2), DECK); spread(p, -6, 15.5, 0.1 - B, B - 0.1, DECK);
    if (!near) return void paved(p.ink(WATER, M.water), bow(-1.4, -0.9, -0.2), DECK + 0.2);
    const edge = bow(-1.35, -0.9, -0.2);
    paved(p.ink(WATER, M.water, { line: 1 }), edge, DECK + 0.26);
    follow(p, [...edge, edge[0]!], (l) => { p.ink(WHITE, M.block).box(-l / 2 - 0.1, l / 2 + 0.1, DECK, DECK + 0.42, -0.3, 0.38, "d"); if (fine) p.at(0, 0, 0, PI, () => p.ink(C.teal).face(-l / 2, l / 2, DECK + 0.27, DECK + 0.36, 0.32)); });
    for (const e of [-1, 1]) lounger(p, d, -5.7, DECK, e * 2.7, -PI / 2, e > 0 ? NAVY : RED, C.wood, WHITE);
    // The windlass, two bollards and the staff at the stem.
    p.ink(NAVY, M.iron).lathe([[0.5, 0], [0.5, 0.2], [0.26, 0.4], [0.26, 0.8], [0.46, 1], [0.4, 1.14], [0.02, 1.16]], -19, DECK, 0, fine ? 9 : 5, true);
    p.ink(WHITE, M.iron).lathe([[0.12, 0], [0.07, 5.4], [0.12, 5.5], [0.02, 5.7]], -21.2, sheer(-1), 0, 5, true);
    if (!fine) return;
    for (const e of [-1, 1]) for (const x of [-8.2, -7.4]) { const z = e * (skin(-0.12, DECK, -0.7)[1]); p.ink(NAVY, M.iron).lathe([[0.2, 0], [0.16, 0.5], [0.24, 0.6], [0.02, 0.7]], x, DECK, z, 7, true); }
    person(p, out, -7.9, DECK - 0.12, 0.4, -PI / 2, 431, 1, "braid"); person(p, out, -9.4, DECK, -5.0, -2.2, 437, 4, "youth");
    person(p, out, -4.2, DECK, 5.6, -0.4, 443, 0, "dupatta");
  }

  /** The saloon on the main deck: a round glass front to the bow and a promenade all round it. */
  function saloon() {
    const w = 4.4, x0 = -4.6, x1 = 14, H = UPPER - 0.55 - DECK, o = bullet(x0, x1, w, 1.6), n = fine ? 5 : near ? 3 : 1;
    p.at(0, DECK, 0, 0, () => {
      follow(p, [...o, o[0]!], (l, i) => {
        const a = -l / 2, b = l / 2, road = i === o.length - 1, hill = i === 2 * n + 1, bow = i > 2 * n + 1 && !road, aft = i === n;
        const pane = (y0: number, y1: number, cols: number, rows: number, k: number) => p.ink(NAVY, M.glass, { phase: LIT_PANES[k % 7]! }).quad(a, y0, 0.02, b, y0, 0.02, b, y1, 0.02, a, y1, 0.02, [0, 0, cols, 0, cols, rows, 0, rows]);
        const salon = () => glassWall(p, out, a + 1.4, a + 11.2, 0.04, H - 0.4, near ? 0 : 0.04, d, { deep: 4.6, room: "lounge", seed: 9, people: 2, frame: NAVY, walls: seen("#e0b98a"), curtain: C.cream, bar: 0, dark: true });
        if (!near) { p.ink(SHELL, M.plaster, { phase: 122 }).face(a, b, 0, H, 0); if (road) salon(); if (bow || hill) pane(bow ? 0.4 : 1.2, 3.6, max(1, round(l / 1.6)), bow ? 2 : 1, 2); return; }
        if (road) {
          // From the road you look up into the saloon.
          p.ink(SHELL, M.plaster, { phase: 122 }).face(a, a + 1.4, 0, H, 0).face(a + 11.2, b, 0, H, 0);
          salon();
          p.ink(SHELL, M.plaster, { phase: 122 }).face(a + 1.4, a + 11.2, H - 0.4, H, 0.02);
          port(b - 0.95, 2.1, 0, 0.5, 3); port(a + 0.7, 2.1, 0, 0.5, 5);
          return;
        }
        p.ink(SHELL, M.plaster, { phase: 122 });
        if (bow) {
          p.face(a, b, 0, 0.36, 0.01).face(a, b, 3.75, H, 0.01); pane(0.36, 3.75, 1, 3, i);
          p.ink(NAVY).box(a - 0.06, a + 0.06, 0.36, 3.75, 0, 0.12, "bud").box(a, b, 0.3, 0.42, 0, 0.14, "blr").box(a, b, 3.7, 3.86, 0, 0.14, "blr"); if (fine) p.box(a, b, 2.62, 2.72, 0, 0.1, "blr");
        } else if (hill) {
          p.face(a, b, 0, 1.2, 0).face(a, b, 3.2, H, 0); pane(1.2, 3.2, 9, 2, 4); p.ink(NAVY).box(a, b, 1.08, 1.22, 0, 0.16, "blr").box(a, b, 3.18, 3.32, 0, 0.16, "blr");
          for (let k = 0; k <= 4; k++) p.box(a + (l * k) / 4 - 0.07, a + (l * k) / 4 + 0.07, 1.2, 3.2, 0, 0.12, "bud");
        } else if (aft) {
          p.face(a, b, 0, H, 0); p.ink(NAVY, M.glass, { phase: 101 }).quad(-2, 0.05, 0.03, 2, 0.05, 0.03, 2, 3.3, 0.03, -2, 3.3, 0.03, [0, 0, 4, 0, 4, 2, 0, 2]); p.ink(NAVY).box(-2.1, 2.1, 3.3, 3.46, 0, 0.14, "b"); for (const x of [-2.05, 0, 2.05]) p.box(x - 0.06, x + 0.06, 0, 3.3, 0, 0.12, "bud");
        } else p.face(a, b, 0, H, 0);
      });
      if (near) { p.ink(NAVY); follow(p, [...o, o[0]!], (l) => p.box(-l / 2, l / 2, 0, 0.18, 0, 0.1, "blr")); }
    });
    if (!near) return;
    // Thin columns carry the deck above. The gangway comes in between two of them.
    p.ink(WHITE, M.iron); for (const s of [1, -1]) for (const x of [-1.4, 2.6, 6.6, 10.6, 14.4]) p.lathe(fine ? [[0.2, 0], [0.09, 0.3], [0.09, H - 0.3], [0.2, H]] : [[0.1, 0], [0.1, H]], x, DECK, s * (B - 0.45), fine ? 7 : 4, true);
    const z = B - 0.22; rails([[-6, z], [-5.05, z]], DECK); rails([[-2.95, z], [15.5, z]], DECK); rails([[15.5, -z], [-6, -z]], DECK);
    if (fine) { pottedPlant(p, 12.6, DECK, 5.6, 2.1, d, NAVY, C.dark, 3); pottedPlant(p, -1.9, DECK, 5.7, 1.9, d, NAVY, C.dark, 5); }
  }

  /** The upper deck: a white eyebrow round the whole house, with the boat, the vents and somewhere to stand and look. */
  function upper() {
    const o = bullet(-6.9, 15.3, 6.4, 3);
    slabOf(p.ink(WHITE, M.plaster, { phase: 122 }), o, UPPER - 0.55, UPPER, () => p.ink(TEAK, M.plank));
    ceiling(o, UPPER - 0.56);
    follow(p, [...o, o[0]!], (l) => { p.ink(NAVY, M.paint, { line: 1 }).face(-l / 2, l / 2, UPPER - 0.36, UPPER - 0.2, 0.02); });
    if (!near) return;
    const r = bullet(-6.6, 15, 6.1, 2.8); rails([...r, r[0]!], UPPER);
    for (const [x, z, yaw] of [[13.4, 3.6, 0], [13.4, -3.6, 0], [-4.6, -3.4, 1.2]] as const) cowl(x, UPPER, z, 2.3, -PI / 2 + yaw);
    boat(4.4, UPPER + 0.1, 7.3, 5.6);
    if (!fine) return;
    person(p, out, -5.6, UPPER, 1.6, -PI / 2 + 0.3, 449, 5, "elder"); person(p, out, -5.3, UPPER, 3.0, -PI / 2 + 0.7, 457, 2, "kameez");
  }
  /** A ventilator: a white pipe that bends over and opens like a horn. */
  function cowl(x: number, y: number, z: number, h: number, yaw: number) {
    p.at(x, y, z, yaw, () => {
      p.ink(WHITE, M.iron).lathe([[0.42, 0], [0.32, 0.2], [0.3, h * 0.6]], 0, 0, 0, fine ? 9 : 5, true);
      if (!fine) return void tube(p, [0, h * 0.55, -0.05], [0, h * 0.86, 0.5], 0.34, 0.66, 6, true);
      tube(p, [0, h * 0.56, 0], [0, h * 0.78, 0.12], 0.31, 0.38, 9, false); tube(p, [0, h * 0.75, 0.08], [0, h * 0.86, 0.62], 0.38, 0.72, 10, true);
      p.at(0, h * 0.862, 0.64, 0, () => p.ink(RED).plate(circle(0, 0, 0.62, 10), 0, 0.02));
    });
  }
  /** A lifeboat on its two arms, with a teak inside. */
  function boat(x: number, y: number, z: number, l: number) {
    const n = fine ? 8 : 4, W = l * 0.17, H = l * 0.17, at = (i: number) => { const t = -1 + (2 * i) / n, q = max(0.02, (1 - t * t) ** 0.55); return { x: x + (t * l) / 2, w: W * q, k: y + H * 0.42 * t * t * t * t, m: y + H * 0.45 + H * 0.2 * t * t, t: y + H + H * 0.24 * t * t }; };
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1);
      for (const s of [1, -1]) {
        const go = (ya: number, wa: number, yb: number, wb: number, Yb: number, Wb: number, Ya: number, Wa: number, flip = 1) => { if (s * flip > 0) p.quad(a.x, ya, z + s * wa, b.x, yb, z + s * wb, b.x, Yb, z + s * Wb, a.x, Ya, z + s * Wa); else p.quad(b.x, yb, z + s * wb, a.x, ya, z + s * wa, a.x, Ya, z + s * Wa, b.x, Yb, z + s * Wb); };
        p.ink(WHITE, M.plank); go(a.k, 0, b.k, 0, b.m, b.w * 0.82, a.m, a.w * 0.82); go(a.m, a.w * 0.82, b.m, b.w * 0.82, b.t - 0.16, b.w, a.t - 0.16, a.w);
        p.ink(NAVY); go(a.t - 0.16, a.w, b.t - 0.16, b.w, b.t, b.w, a.t, a.w);
        p.ink(TEAK, M.plank); go(a.t, a.w * 0.98, b.t, b.w * 0.98, b.m, b.w * 0.5, a.m, a.w * 0.5);
      }
    }
    p.ink(TEAK, M.plank); for (const t of [-0.35, 0, 0.35]) box(p, x + t * l, y + H * 0.7, z, 0.4, 0.09, W * 1.6, "");
    p.ink(WHITE, M.iron);
    for (const e of [-1, 1]) { const X = x + e * l * 0.36, q: V3[] = [[X, UPPER, z - 1.5], [X, UPPER + 1.9, z - 1.5], [X, UPPER + 2.5, z - 1], [X, UPPER + 2.6, z]]; for (let i = 0; i < 3; i++) p.rod(...q[i]!, ...q[i + 1]!, 0.11); p.ink(C.ink, M.iron, { line: 1 }).rod(X, UPPER + 2.6, z, X, y + H + 0.1, z, 0.03).ink(WHITE, M.iron); }
  }

  /** The bridge: slanted windows on a half round, a brow over them and a place to steer the house from. */
  function bridge() {
    const w = 3.5, o = bullet(-3, 6.2, w, 1), n = fine ? 5 : near ? 3 : 1, H = BRIDGE - 0.5 - UPPER;
    p.at(0, UPPER, 0, 0, () => follow(p, [...o, o[0]!], (l, i) => {
      const a = -l / 2, b = l / 2, bow = i > 2 * n + 1 && i < o.length - 1, long = i === 2 * n + 1 || i === o.length - 1, k = bow ? 1 + 0.4 / w : 1, s = bow || long ? 0.4 : 0;
      p.ink(SHELL, M.plaster, { phase: 122 });
      if (!bow && !long) { p.face(a, b, 0, H, 0); if (near && i === n) { p.ink(NAVY, M.plank).face(-0.8, 0.8, 0, 2.9, 0.03); p.ink(WHITE).box(-0.95, -0.8, 0, 3, 0, 0.1, "bud").box(0.8, 0.95, 0, 3, 0, 0.1, "bud").box(-0.95, 0.95, 2.9, 3.05, 0, 0.1, "b"); port(0, 2.05, 0.02, 0.34, 6); } return; }
      const cols = max(1, round(l / (fine ? 1 : 1.5)));
      p.face(a, b, 0, 1.25, 0).quad(a * k, 3.3, s, b * k, 3.3, s, b * k, H, s, a * k, H, s);
      p.ink(NAVY, M.glass, { phase: LIT_PANES[i % 7]! }).quad(a, 1.25, 0.01, b, 1.25, 0.01, b * k, 3.3, s, a * k, 3.3, s, [0, 0, cols, 0, cols, 2, 0, 2]);
      if (!near) return;
      p.ink(NAVY).box(a, b, 1.12, 1.27, 0, 0.14, "blr").box(a * k, b * k, 3.26, 3.4, s - 0.02, s + 0.1, "blr");
      p.ink(WHITE); for (let j = 0; j < (bow ? 1 : cols); j += fine ? 1 : 2) { const x = a + (l * j) / cols; p.quad(x - 0.06, 1.25, 0.06, x + 0.06, 1.25, 0.06, x * k + 0.06, 3.3, s + 0.06, x * k - 0.06, 3.3, s + 0.06); }
      p.ink(RED, M.paint, { line: 1 }).face(a, b, 0.5, 0.66, 0.015);
    }));
    const brow = bullet(-4.3, 7, 4.6, 1.5);
    ceiling(brow, BRIDGE - 0.51); slabOf(p.ink(NAVY), brow, BRIDGE - 0.5, BRIDGE - 0.32); slabOf(p.ink(WHITE, M.plaster, { phase: 122 }), bullet(-4.5, 7.2, 4.8, 1.6), BRIDGE - 0.32, BRIDGE);
    if (!near) return void p.ink(WHITE).box(1.4, 1.6, BRIDGE, 25, -0.1, 0.1, "ud");
    const r = bullet(-3.9, 6.6, 4.2, 1.4); rails([...r, r[0]!], BRIDGE, 1);
    // Red to port and green to starboard, as at sea.
    for (const s of [1, -1]) { const z = s * 4.3; p.ink(NAVY).box(-0.5, 0.9, UPPER + 1.4, UPPER + 2.3, min(z, z + s * 0.1), max(z, z + s * 0.1), ""); p.ink(s > 0 ? RED : C.green, M.lamp, { phase: 8 }).lathe([[0.02, 0], [0.22, 0.12], [0.22, 0.4], [0.02, 0.52]], 0.2, UPPER + 1.55, z + s * 0.3, fine ? 8 : 5, true); p.ink(WHITE, M.iron).rod(0.2, UPPER, z, 0.2, UPPER + 1.4, z, 0.08); }
    // The mast, with a yard, a lantern and a searchlight at its foot.
    p.ink(WHITE, M.iron).lathe([[0.3, 0], [0.24, 0.6], [0.16, 6], [0.1, 10.6], [0.2, 10.7], [0.02, 11]], 1.5, BRIDGE, 0, fine ? 8 : 4, true).rod(1.5, BRIDGE + 7.4, -2.8, 1.5, BRIDGE + 7.4, 2.8, 0.09).rod(1.5, BRIDGE + 4.6, -1.5, 1.5, BRIDGE + 4.6, 1.5, 0.08);
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0], [0.26, 0.16], [0.26, 0.5], [0.02, 0.66]], 1.5, BRIDGE + 11, 0, 7, true);
    p.at(-2.4, BRIDGE, 1.4, -PI / 2 + 0.5, () => { p.ink(NAVY, M.iron).lathe([[0.3, 0], [0.12, 0.2], [0.12, 0.7]], 0, 0, 0, 6, true); tube(p, [0, 1.05, -0.4], [0, 1.15, 0.4], 0.44, 0.5, fine ? 10 : 6, true); p.at(0, 1.15, 0.42, 0, () => p.ink(C.glow, M.lamp, { phase: 9 }).plate(circle(0, 0, 0.42, 9), 0, 0.03)); });
    if (fine) person(p, out, -2.9, BRIDGE, -1.2, -PI / 2, 461, 0, "sadri");
  }

  /** The funnel holds the stair and the chimney. It leans back, as if the ship were still under way. */
  function funnel() {
    const n = [7, 12, 20][d]!, lean = 0.15, X = 10, RX = 2.7, RZ = 2.05, at = (a: number, y: number, o = 0): V3 => [X + lean * (y - UPPER) + sin(a) * (RX + o), y, cos(a) * (RZ + o)];
    const band = (y0: number, y1: number, paint: string, o = 0, stuff: 0 | 3 = 0) => { p.ink(paint, stuff, { phase: 122 }); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.quad(...at(a, y0, o), ...at(b, y0, o), ...at(b, y1, o), ...at(a, y1, o)); } };
    const top = 20, ring = (y: number, o0: number, o1: number, paint: string) => { p.ink(paint); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; p.quad(...at(a, y, o1), ...at(b, y, o1), ...at(b, y, o0), ...at(a, y, o0)); } };
    band(UPPER, 15.4, RED); band(15.4, 16.3, WHITE); band(16.3, 16.7, RED); band(16.7, 17.6, WHITE); band(17.6, top, NAVY);
    if (near) { band(UPPER, UPPER + 0.4, WHITE, 0.16); ring(UPPER + 0.4, 0, 0.16, WHITE); band(top - 0.5, top - 0.2, NAVY, 0.16); ring(top - 0.2, 0, 0.16, NAVY); }
    p.ink(C.ink, M.paint, { hollow: 0.7 }); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, m: V3 = [X + lean * (top - UPPER), top - 0.02, 0]; p.quad(...at(a, top - 0.02), ...at(b, top - 0.02), ...m, ...m); }
    // Glass bricks light the stair inside, on both sides.
    for (const s of [1, -1]) {
      const g = (x: number, y: number): V3 => [X + lean * (y - UPPER) + s * x, y, s * (RZ + 0.05)];
      p.ink(WHITE, M.glass, { phase: 66 }).quad(...g(-0.62, UPPER + 0.7), ...g(0.62, UPPER + 0.7), ...g(0.62, 15.1), ...g(-0.62, 15.1), [0, 0, 3, 0, 3, 9, 0, 9]);
      if (near) { p.ink(WHITE); for (const e of [-0.7, 0.7]) p.rod(...g(e, UPPER + 0.5), ...g(e, 15.3), 0.1); p.rod(...g(-0.7, 15.3), ...g(0.7, 15.3), 0.1); }
    }
    if (!fine) return;
    // Steam pipes up the back of it.
    p.ink(C.brass, M.iron); for (const e of [-0.4, 0.4]) { const a = PI / 2 + e; p.rod(...at(a, UPPER, 0.22), ...at(a, top + 1.1 + e, 0.22), 0.12); }
  }

  /** The after deck: a table under a striped sail, and the flag at the stern. */
  function afterdeck() {
    if (!near) return;
    const a: V3 = [20.2, DECK + 3.2, 3.4], b: V3 = [20.2, DECK + 3.2, -3.4];
    canopy(p, a, b, [15.2, UPPER - 0.4, -4.4], [15.2, UPPER - 0.4, 4.4], NAVY, true, 0.16);
    p.ink(WHITE, M.iron); for (const q of [a, b]) p.rod(q[0], DECK, q[2], q[0], q[1], q[2], 0.09);
    dining(p, d, out, 17.2, DECK, 0, PI / 2, { n: 3, top: TEAK, chairs: C.bark, cushion: NAVY, full: 0.5, seed: 12 });
    p.ink(WHITE, M.iron).rod(21.6, RAIL, 0, 23.6, RAIL + 5, 0, 0.09);
    const n = fine ? 5 : 2, f = (t: number, h: number): V3 => [23.3 + 2.5 * t - 0.4 * (1 - h), RAIL + 4.6 - (1 - h) * 1.5 - 0.5 * t * t, 0.36 * sin(t * 5) * t];
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; p.ink(i === 0 ? WHITE : RED, M.cloth); if (s > 0) p.quad(...f(u, 0), ...f(v, 0), ...f(v, 1), ...f(u, 1)); else p.quad(...f(v, 0), ...f(u, 0), ...f(u, 1), ...f(v, 1)); }
  }

  /** Lamps from stem to stern over the masthead, and the way up from the garden. */
  function rigging() {
    const top: V3 = [1.5, BRIDGE + 10.6, 0], bow: V3 = [-21.2, sheer(-1) + 5.4, 0], end: V3 = [23.4, RAIL + 4.9, 0], stack: V3 = [11.6, 20.6, 0];
    festoon(p, bow, top, 0.9, 13, d, [C.glow], 0.15); if (fine) festoon(p, [11.6, 20.4, 0], end, 0.7, 8, d, [C.glow], 0.15);
    bunting(p, top, stack, 0.5, 10, d, [NAVY, WHITE, RED, C.mustard, C.teal]);
    // The gangway: a stair with canvas sides, from the garden up to the main deck.
    p.at(-4, 0, B, 0, () => {
      const L = 10.4, n = fine ? 16 : 6, y = (z: number) => DECK * (1 - z / L);
      p.ink(TEAK, M.plank); for (let i = 0; i < n; i++) { const z0 = (L * i) / n, z1 = (L * (i + 1)) / n; p.box(-0.86, 0.86, y(z1) - 0.02, y(z1) + (fine ? 0.1 : 0.06), z0, z1 + 0.05, fine ? "lr" : "dlrb"); }
      for (const e of [-1, 1]) for (const face of [1, -1]) {
        const x = e * 0.94 + face * 0.03, q = (z: number, h: number): V3 => [x, y(z) + h, z], go = (h0: number, h1: number) => { for (const [a, b] of [[0, L / 2], [L / 2, L]] as const) if (face > 0) p.quad(...q(b, h0), ...q(a, h0), ...q(a, h1), ...q(b, h1)); else p.quad(...q(a, h0), ...q(b, h0), ...q(b, h1), ...q(a, h1)); };
        p.ink(NAVY); go(-0.28, 0.2); p.ink(WHITE, M.cloth); go(0.2, 1.04); p.ink(RED, M.paint, { line: 1 }); go(1.04, 1.14);
      }
      p.ink(TEAK, M.plank); for (const e of [-1, 1]) p.rod(e * 0.94, y(0) + 1.24, 0, e * 0.94, y(L) + 1.24, L, 0.09);
      p.ink(WHITE, M.iron); for (const e of [-1, 1]) { for (const z of [0.05, L / 3, (2 * L) / 3, L]) p.rod(e * 0.94, max(0, y(z) - 0.3), z, e * 0.94, y(z) + 1.3, z, 0.06); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0], [0.2, 0.12], [0.2, 0.34], [0.02, 0.46]], e * 0.94, y(L) + 1.36, L, fine ? 8 : 5, true).ink(WHITE, M.iron); }
      p.ink(WHITE, M.block).box(-1.5, 1.5, 0, 0.16, L - 0.2, L + 1.3, "d"); p.ink(C.crimson, M.cloth).box(-0.9, 0.9, 0.16, 0.2, L, L + 1.2, "d");
    });
  }

  /** Quay, lawn and a garden planted like the sea. */
  function grounds() {
    p.ink(GRASS, M.lawn, { phase: 1 }); spread(p, -24, 24, -20, 20, 0.04);
    paved(p.ink(QUAY, M.paving), [[3.2, 20], [23.6, 20], [23.6, 0], [20, -4], [8, -2], [2, 4], [0.4, 9], [0.8, 16], [2, 18.4]], 0.08);
    p.ink(WHITE, M.block).box(-23.6, 23.6, 0, 1.9, -20.2, -19.4, "db"); p.box(-23.8, 23.8, 1.9, 2.12, -20.4, -19.2, near ? "b" : "db");
    for (const [x, z] of [[-13, 14.4], [-19.6, 14.4], [5, 16.4]] as const) p.shine(x, 0, z, 7, 0.75, 1);
    if (!near) { for (const [z, h] of [[17, 0.9], [14.6, 1.3]] as const) p.ink(AGAVE, M.leaf).box(-22, 0, 0, h, z - 0.7, z + 0.7, "d"); return; }
    // A compass rose in the paving.
    const star = (r0: number, r1: number, turn: number): Pt[] => Array.from({ length: 8 }, (_, i) => { const a = turn + (i * PI) / 4, r = i % 2 ? r0 : r1; return [8.4 + sin(a) * r, 11.6 + cos(a) * r]; });
    const round2 = (r: number): Pt[] => Array.from({ length: fine ? 24 : 12 }, (_, i, a = (i / (fine ? 24 : 12)) * 2 * PI) => [8.4 + sin(a) * r, 11.6 + cos(a) * r]);
    paved(p.ink(NAVY), round2(3.5), 0.1); paved(p.ink(WHITE), round2(3.2), 0.12); paved(p.ink(NAVY), round2(2.5), 0.14); paved(p.ink(C.teal, M.paint, { line: 1 }), star(0.8, 2.1, PI / 4), 0.16); paved(p.ink(C.mustard, M.paint, { line: 1 }), star(0.7, 3.1, 0), 0.18);
    // Waves of clipped green with white flowers on their crests, higher towards the ship.
    for (const [z0, h, paint, k] of [[17.3, 0.75, SAGE, 0], [15.3, 1.15, AGAVE, 1.7], [13.2, 1.6, C.dark, 3.2]] as const) {
      const x1 = k > 3 ? -5.4 : -1.2, n = fine ? 11 : 5, line: Pt[] = Array.from({ length: n + 1 }, (_, i) => { const x = -22.6 + ((x1 + 22.6) * i) / n; return [x, z0 + 0.62 * sin(x * 0.55 + k)]; });
      hedge(p, line, 1.05, h, d, { paint, crest: seen("#f1ecd9") });
      boxBall(p, line[0]![0] - 0.1, 0.04, line[0]![1], h * 0.52 + 0.24, d, paint);
    }
    if (fine) for (const [x, z, s] of [[-22.4, 10.6, 1.5], [-20.4, 11.6, 1.1], [0.2, 14.8, 1.1], [1.2, 6.8, 1.0], [22.6, 5.4, 1.3], [22.4, 8, 1.0]] as const) bush(p, x, 0.04, z, s, x > 0 ? SAGE : AGAVE, d);
    // At the foot of the hill: a long bed on the wall, and a bench of teak. The house hides them, so they stay simple.
    const far = d > 1 ? 1 : d;
    hedge(p, [[-23, -20.1], [-8, -20.5], [8, -20.1], [23, -20.5]], 1.4, 1.1, far, { y: 2.1, paint: SAGE, crest: C.rose });
    hedge(p, [[-22, -17.6], [22, -17.6]], 1.1, 1.3, far, { paint: C.dark });
    p.ink(C.ink, M.iron, { line: 1 }); if (fine) for (const [x, z] of [[-13, 12], [-19.6, 13.6], [-3, 14.4]] as const) { p.lathe([[0.16, 0], [0.05, 0.1], [0.05, 0.8]], x, 0, z, 5, true); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, 0.8], [0.17, 0.9], [0.17, 1.14], [0.02, 1.26]], x, 0, z, 7, true).ink(C.ink, M.iron, { line: 1 }); }
    if (fine) { person(p, out, 4.6, 0.02, 14.6, 0.5, 467, 2, "kameez"); person(p, out, 5.6, 0.02, 15.5, -2.4, 479, 4, "sadri"); }
  }
};
