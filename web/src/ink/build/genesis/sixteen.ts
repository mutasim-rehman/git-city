import { C, M, PI, box, circle, cos, disc2, doors, festoon, fire, hypot, lantern, max, min, paved, person, rail, rnd, seen, sin, spread, steps, tube, wall, woodpile, type Draw, type Pt, type V3 } from "../places/kit";
import { LIT_PANES, WATER, boulder, fall, garage, gateway, picture, pottedPlant, sofa, timber } from "./kit";

/**
 * Sixteen Beams: a mountain house hung between eight pairs of cedar beams. A short integer has
 * sixteen bits, and so does this roof. Every beam carries a lamp at its tip. Fifteen of them burn
 * and the first stays dark: 32767, the largest number that fits.
 */
const CEDAR = seen("#b06c3c"), DARK = seen("#6b4430"), HONEY = seen("#dba666"), DECK = seen("#c98d58"), SLATE = seen("#35605a"), STONE = seen("#b0937a"), PALE = seen("#c9b094"), COPPER = seen("#c2703c"), MOSS = seen("#76853c"), DOOR = seen("#1f5a56"), GRASS = seen("#73873c");
/** Middle of the house, height of its floor, and the height at which the beams leave their stones. */
const CX = -7, FLOOR = 1, FOOT = 1.4;
/** The pair of beams at t, from the front (0) to the back (1): where it stands, how wide, how high it crosses and how far it leans out. */
function pair(t: number) { return { z: 8.4 - 22 * t, w: 8.7 + 1.5 * sin(PI * t), h: 20.4 - 9 * max(0, t) ** 0.85, lean: 3.6 * max(0, 1 - t) ** 1.4, ax: CX + 1.3 * cos(PI * t) }; }
/** A point on the roof: v runs from the foot (0) to the crossing (1), s is the side, o lifts the point off the slates. */
function on(t: number, v: number, s: number, o = 0): V3 {
  const f = pair(t), H = f.h - FOOT, l = hypot(f.w, H), x = CX + s * f.w;
  return [x + (f.ax - x) * v + (s * o * H) / l, FOOT + H * v + (o * f.w) / l, f.z + f.lean * v];
}

export const sixteen: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  lights(); grounds(); base(); roof(); front(); if (near) hall(); back(); wing(); terrace(); if (near) brook();
  gateway(p, out, d, { x: 14, z: 19, name: "home_sixteen", style: "timber", wall: STONE, trim: PALE, metal: DARK, cap: "tiles", roof: SLATE, h: 3.9, low: 1.1, left: -23.4, right: 23.4, hue: 0 });

  /** Every lamp of the house, the same at each level of detail. */
  function lights() {
    for (const [x, z] of [[-3.6, 3], [3.6, 3], [0, -0.4], [0, 5.6]] as const) p.shine(CX + x, FLOOR, z, 7.5, 1.3, 0);
    for (const [x, z, r] of [[CX - 5.5, 11, 8], [CX + 5.5, 11, 8], [CX, 14.6, 7]] as const) p.shine(x, 0, z, r, 0.8, 0);
    // Under the beams along both sides.
    for (const s of [-1, 1]) for (const t of [0.22, 0.5, 0.78]) { const [x, , z] = on(t, 0, s, 1.8); p.shine(x, 0, z, 6, 0.8, s > 0 ? 1 : 0); }
    p.shine(5.6, 0, 9.6, 8, 1.15, 2); p.shine(4.9, 0, 0.6, 6.5, 1, 1); p.shine(-18, 0, 15.4, 6, 0.6, 1); p.shine(-20.6, 0, -4, 5.5, 0.5, 5);
    if (!near) { p.shine(11.3, 0, 0.4, 7.5, 0.85, 1); p.shine(11.3, 0, -6.7, 7.5, 1, 1); p.shine(17.3, 0, 0.4, 7.5, 0.85, 1); }
  }

  /* ---- the house ---- */
  /** Sixteen stones for sixteen beams, and a low wall between them. */
  function base() {
    p.ink(PALE, M.block);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const f = pair(i / 7); p.lathe(near ? [[1.62, 0], [1.22, 1.5], [1.22, 1.9], [0.02, 1.9]] : [[1.5, 0], [1.2, 1.9], [0.02, 1.9]], CX + s * (f.w + 0.25), 0, f.z, 4, false, PI / 4); }
    p.ink(STONE, M.block);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      const a = pair(i / 7), b = pair((i + 1) / 7), A: Pt = [CX + s * a.w, a.z], B: Pt = [CX + s * b.w, b.z];
      if (s > 0) p.quad(A[0], 0, A[1], B[0], 0, B[1], B[0], 1.7, B[1], A[0], 1.7, A[1]); else p.quad(B[0], 0, B[1], A[0], 0, A[1], A[0], 1.7, A[1], B[0], 1.7, B[1]);
    }
  }
  /** Slates between the beams, with slits of glass, and the beams themselves on the outside. */
  function roof() {
    const T = near ? [-0.03, 1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7, 1.02] : [-0.03, 2 / 7, 4 / 7, 1.02], rows = near ? [0, 0.2, 0.44, 0.72, 1] : [0, 1];
    const patch = (t0: number, t1: number, v0: number, v1: number, s: number, o: number, inner = false, uv?: number[]) => { const a = on(t0, v0, s, o), b = on(t1, v0, s, o), c = on(t1, v1, s, o), e = on(t0, v1, s, o); if (s > 0 !== inner) p.quad(...a, ...b, ...c, ...e, uv); else p.quad(...b, ...a, ...e, ...c, uv); };
    const slit = (i: number, s: number) => near && (s > 0 ? i === 1 || i === 3 || i === 5 : i === 2 || i === 4);
    for (const s of [-1, 1]) for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < rows.length - 1; k++) {
      const [a, b, u, v] = [T[i]!, T[i + 1]!, rows[k]!, rows[k + 1]!];
      if (k === 1 && slit(i, s)) {
        // A slit of glass the length of the bay. It shines on the pines at night.
        p.ink(DARK, M.glass, { phase: LIT_PANES[(i + (s > 0 ? 0 : 3)) % 7]! }); patch(a, b, u, v, s, 0.02, false, [0, 0, 2, 0, 2, 3, 0, 3]);
        p.ink(CEDAR); for (const q of [u, (u + v) / 2, v]) timber(p, on(a, q, s, 0.08), on(b, q, s, 0.08), [0, 0.09, 0], [0.09, 0, 0], false);
      } else { p.ink(SLATE, M.roof); patch(a, b, u, v, s, 0); }
    }
    // Where the roof stands out in front of the glass you see the boards under it.
    p.ink(HONEY, M.plank); for (const s of [-1, 1]) { patch(-0.03, 0.06, 0.02, 0.5, s, -0.12, true); patch(-0.03, 0.06, 0.5, 0.99, s, -0.12, true); }
    if (near) for (const s of [-1, 1]) { p.ink(COPPER); const a = on(-0.03, 0.01, s, 0.06), b = on(-0.03, 1, s, 0.06), c = on(-0.03, 1, s, -0.24), e = on(-0.03, 0.01, s, -0.24); if (s < 0) p.quad(...e, ...c, ...b, ...a); else p.quad(...a, ...b, ...c, ...e); }
    // The ridge under a strip of copper.
    p.ink(COPPER, M.tin); for (const s of [-1, 1]) for (let i = 0; i < T.length - 1; i++) patch(T[i]!, T[i + 1]!, 0.965, 1.012, s, 0.07);
    // The beams. One of each pair passes in front of the other where they cross.
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      const t = i / 7, f = pair(t), H = f.h - FOOT, l = hypot(f.w, H), n: V3 = [(s * H * 0.44) / l, (f.w * 0.44) / l, 0], over = (3.5 - 1.3 * t) / l, slip = (i % 2 ? -s : s) * 0.34, a = on(t, -0.02, s, 0.42), b = on(t, 1 + over, s, 0.42);
      p.ink(CEDAR, M.plank);
      timber(p, [a[0], a[1], a[2] + slip * 0.2], [b[0], b[1], b[2] + slip], [0, 0, 0.32], n, near);
      if (!near) continue;
      p.ink(COPPER, M.iron); timber(p, on(t, -0.02, s, 0.42), on(t, 0.045, s, 0.42), [0, 0, 0.37], [n[0] * 1.14, n[1] * 1.14, 0], false);
      // The lamp at the tip. The first of the sixteen is out.
      const [x, y, z] = [b[0], b[1], b[2] + slip], lit = i > 0 || s > 0;
      p.ink(C.ink, M.iron, { line: 1 }).rod(x, y - 0.1, z, x, y + 0.3, z, 0.05); p.ink(lit ? C.glow : C.slate, lit ? M.lamp : M.paint, { phase: 9 }).lathe([[0.02, 0.24], [0.24, 0.42], [0.24, 0.7], [0.02, 0.9]], x, y, z, fine ? 6 : 4, true);
    }
    // The chimney comes up through the middle of the ridge.
    p.ink(STONE, M.block); box(p, CX - 0.1, 9, -2.55, 2.7, 10.4, 2.3); p.ink(PALE, M.block); box(p, CX - 0.1, 18.7, -2.55, 3.2, 0.36, 2.8, ""); box(p, CX - 0.1, 19.4, -2.55, 3, 0.3, 2.6, "");
    if (near) { p.ink(C.clay); for (const e of [-0.6, 0.6]) p.lathe([[0.34, 0], [0.26, 0.9], [0.34, 1], [0.2, 1.02]], CX - 0.1 + e, 19.7, -2.55, fine ? 7 : 5, true); }
  }

  /** Where the glass front meets the roof: a height gives you its left and right end and its place in depth. */
  function edge(y: number, t = 0.045): [number, number, number] { const v = (y - FOOT) / (pair(t).h - FOOT), a = on(t, v, -1, -0.14), b = on(t, v, 1, -0.14); return [a[0], b[0], a[2]]; }
  /** The great triangle of glass. The middle stands open to the eye, so you look into the hall. */
  function front() {
    const top = 19.6, L = FLOOR + 0.02, bars = [L, 4.8, 8.6, 12.4, top], X = [-6.9, -4.14, -1.38, 1.38, 4.14, 6.9].map((x) => CX + x);
    const cut = (x: number, y: number): V3 => { const [a, b, z] = edge(y); return [min(max(x, a), b), y, z]; };
    const pane = (l: number, r: number, y0: number, y1: number, phase: number) => { const q = [cut(l, y0), cut(r, y0), cut(r, y1), cut(l, y1)] as const; p.ink(DARK, M.glass, { phase }).quad(...q[0], ...q[1], ...q[2], ...q[3], q.flatMap(([x, y]) => [(x - CX) / 1.38 + 8, (y - y0) / 1.9])); };
    pane(-99, 99, bars[3]!, top, 241);
    if (!near) return void pane(-99, 99, L, bars[3]!, 66);
    pane(-99, X[2]!, bars[2]!, bars[3]!, 66); pane(X[3]!, 99, bars[2]!, bars[3]!, 101); pane(-99, X[1]!, bars[1]!, bars[2]!, 101); pane(X[4]!, 99, bars[1]!, bars[2]!, 241); pane(-99, X[0]!, L, bars[1]!, 241); pane(X[5]!, 99, L, bars[1]!, 66);
    // Transoms, then uprights that run up until they meet the roof.
    p.ink(CEDAR, M.plank);
    for (const y of bars.slice(1, 4)) { const [a, b, z] = edge(y); timber(p, [a, y, z], [b, y, z], [0, 0.15, 0], [0, 0, 0.18], false); }
    for (const x of X) {
      let hi = L; for (let y = L; y < top; y += 0.2) { const [a, b] = edge(y); if (x > a + 0.1 && x < b - 0.1) hi = y; }
      timber(p, [x, L, edge(L)[2]], [x, hi, edge(hi)[2]], [0.13, 0, 0], [0, 0, 0.16], false);
    }
  }
  /** The hall behind it: boards that rise to the ridge, a hearth as wide as a door, a gallery and a ring of lamps. */
  function hall() {
    const t0 = 0.045, t1 = 0.4, zb = pair(t1).z, inner = (y: number, t: number): [Pt, Pt] => { const v = max(0, (y - FOOT) / (pair(t).h - FOOT)), a = on(t, v, -1, -0.16), b = on(t, v, 1, -0.16); return [[a[0], a[2]], [b[0], b[2]]]; };
    // The slopes of the roof from inside.
    const H = [FLOOR, 5, 9, 13, 16.2], T = [t0, 0.2, t1];
    for (let i = 0; i < T.length - 1; i++) for (let k = 0; k < H.length - 1; k++) {
      const [a0, b0] = inner(H[k]!, T[i]!), [a1, b1] = inner(H[k]!, T[i + 1]!), [a2, b2] = inner(H[k + 1]!, T[i + 1]!), [a3, b3] = inner(H[k + 1]!, T[i]!);
      p.ink(HONEY, M.plank, { hollow: 0.03 + k * 0.05 }).quad(a0[0], H[k]!, a0[1], a1[0], H[k]!, a1[1], a2[0], H[k + 1]!, a2[1], a3[0], H[k + 1]!, a3[1]);
      p.quad(b1[0], H[k]!, b1[1], b0[0], H[k]!, b0[1], b3[0], H[k + 1]!, b3[1], b2[0], H[k + 1]!, b2[1]);
    }
    p.ink(CEDAR, M.plank); for (const t of [1 / 7, 2 / 7]) for (const s of [-1, 1]) timber(p, on(t, 0, s, -0.36), on(t, 0.84, s, -0.36), [0, 0, 0.24], [0.2 * s, 0.09, 0], false);
    // The wall at the back, boards again, with the stone of the hearth in the middle of it.
    for (let k = 0; k < H.length - 1; k++) { const [a, b] = inner(H[k]!, t1), [u, v] = inner(H[k + 1]!, t1); p.ink(seen("#c98f58"), M.plank, { hollow: 0.03 + 0.05 * k }).quad(a[0], H[k]!, zb, b[0], H[k]!, zb, v[0], H[k + 1]!, zb, u[0], H[k + 1]!, zb); }
    p.ink(seen("#c08a58"), M.plank).slab(CX - 9, CX + 9, zb, 8, FLOOR + 0.03);
    p.ink(STONE, M.block).box(CX - 1.9, CX + 1.9, FLOOR, 15, zb, zb + 0.9, "bd");
    p.ink(C.ink, M.paint, { hollow: 0.6 }).face(CX - 1.05, CX + 1.05, FLOOR + 0.4, FLOOR + 2.1, zb + 0.93); p.ink(PALE, M.block).box(CX - 1.5, CX + 1.5, FLOOR + 2.1, FLOOR + 2.5, zb + 0.9, zb + 1.2, "b").box(CX - 1.7, CX + 1.7, FLOOR, FLOOR + 0.4, zb + 0.9, zb + 1.6, "bd");
    fire(p, CX, FLOOR + 0.42, zb + 1.1, 1.5, 1.25, fine ? 5 : 3);
    // The gallery, with a rail and somebody on it.
    const G = 6.6, [ga, gb] = inner(G, t1), g0 = ga[0] + 0.4, g1 = gb[0] - 0.4, zg = zb + 3.4;
    for (const [a, b] of [[g0, CX - 1.95], [CX + 1.95, g1]] as const) { p.ink(DECK, M.plank).box(a, b, G - 0.4, G, zb, zg, "bd"); p.ink(HONEY, M.lamp, { phase: 8, line: 1 }).slab(a, b, zb, zg, G - 0.4, true); rail(p, a, zg - 0.1, b, zg - 0.1, G, 1.2, CEDAR, d, "log"); }
    if (!fine) { sofa(p, CX + 3.9, FLOOR, zb + 2.3, 3.4, d, C.crimson, C.cream); return; }
    p.ink(C.wood, M.room, { phase: 21, hollow: 0.04 }).face(g0 + 0.5, CX - 2.3, G, G + 2.6, zb + 0.06).face(CX + 2.3, g1 - 0.5, G, G + 2.6, zb + 0.06);
    // A ring of lamps on three chains.
    p.ink(C.ink, M.iron).lathe([[2.3, 0], [2.3, 0.16], [2.16, 0.16], [2.16, 0]], CX + 0.3, 9.6, 5.2, 14, false); p.ink(C.ink, M.iron, { line: 1 }); for (let i = 0; i < 3; i++) p.rod(CX + 0.3 + sin(i * 2.1) * 2.2, 9.7, 5.2 + cos(i * 2.1) * 2.2, CX + 0.3, 14.6, 5.2, 0.03);
    p.ink(C.glow, M.lamp, { phase: 9 }); for (let i = 0; i < 8; i++) p.lathe([[0.02, -0.4], [0.17, -0.28], [0.14, 0]], CX + 0.3 + sin((i * PI) / 4) * 2.23, 9.6, 5.2 + cos((i * PI) / 4) * 2.23, 5, true);
    // Somewhere to sit: two sofas and a rug before the fire, and a long table by the glass.
    p.ink(C.crimson, M.cloth, { line: 1 }).slab(CX - 3.2, CX + 3.2, zb + 1.8, zb + 5.6, FLOOR + 0.06).ink(C.cream, M.cloth, { line: 1 }).slab(CX - 2.8, CX + 2.8, zb + 2.1, zb + 5.3, FLOOR + 0.08).ink(C.crimson, M.cloth, { line: 1 }).slab(CX - 2.4, CX + 2.4, zb + 2.4, zb + 5, FLOOR + 0.1);
    for (const s of [-1, 1]) p.at(CX + s * 4.4, FLOOR, zb + 3.7, -s * PI / 2, () => sofa(p, 0, 0, -0.7, 3.4, d, s > 0 ? C.deep : C.rust, C.cream));
    p.ink(C.wood, M.plank); box(p, CX, FLOOR + 0.34, zb + 3.8, 1.5, 0.14, 1.1, ""); p.ink(C.brass).lathe([[0.1, 0], [0.22, 0.14], [0.06, 0.34], [0.09, 0.4]], CX + 0.2, FLOOR + 0.48, zb + 3.8, 7, true);
    picture(p, CX - 5.2, FLOOR + 2.6, zb, 1.9, 1.3, 3); picture(p, CX + 5.2, FLOOR + 2.6, zb, 1.9, 1.3, 7);
    pottedPlant(p, CX - 6.9, FLOOR, zb + 1.2, 2.8, d, C.clay, C.dark, 2); pottedPlant(p, CX + 6.9, FLOOR, 5.6, 2.6, d, C.deep, C.dark, 6);
    person(p, out, CX + 3.9, FLOOR + 0.03, zb + 3.2, -PI / 2, 511, 1, "kameez"); person(p, out, CX - 1.9, FLOOR + 0.03, 5.2, -0.4, 523, 4, "sadri"); person(p, out, CX + 3.6, G, zg - 0.8, -0.3, 541, 0, "youth");
  }
  /** The end towards the hill: boards on a stone foot, with a round window. */
  function back() {
    const f = pair(1.02), z = f.z + 0.35;
    p.at(CX, 0, z, PI, () => {
      const w = f.w - 0.1, a = -(f.ax - CX);
      p.ink(DARK, M.plank).quad(-w, FOOT, 0, w, FOOT, 0, a, f.h - 0.2, 0, a, f.h - 0.2, 0); p.ink(STONE, M.block).box(-w, w, 0, 3, -0.2, 0.3, "bd");
      if (!near) return;
      p.ink(CEDAR).plate(circle(0, 6.1, 1.5, 12), 0, 0.2); p.ink(DARK, M.glass, { phase: 101 }).quad(-1, 5.1, 0.23, 1, 5.1, 0.23, 1, 7.1, 0.23, -1, 7.1, 0.23, [0, 0, 2, 0, 2, 2, 0, 2]);
      if (fine) doors(p, -4.6, 0, 1.8, 3.4, 0.32, DOOR, CEDAR, d, true);
    });
  }

  /** The garage is dug into the slope under a roof of grass. The front door sits where it meets the house. */
  function wing() {
    const x0 = 2.6, x1 = 21.8, z = -2.2, zb = -17, y0 = 5.2, y1 = 7.8, over = 1.7, slope = (y1 - y0) / (z - zb), top = (Z: number) => y0 + (z - Z) * slope;
    const holes = near ? garage(p, d, 14.3, 0, z, [{ w: 5, open: true, style: "carriage" }, { w: 5, style: "carriage" }], { h: 4.2, gap: 1, paint: DOOR, trim: CEDAR, deep: 12, inside: PALE, seed: 5 }) : [];
    p.ink(STONE, M.block); wall(p, 6.6, x1, 0, y0 + 0.2, holes, z);
    if (!near) p.ink(DOOR).face(8.8, 13.8, 0, 4.2, z + 0.04).face(14.8, 19.8, 0, 4.2, z + 0.04);
    p.ink(STONE, M.block).quad(x1, 0, z, x1, 0, zb, x1, top(zb) - 0.2, zb, x1, top(z) - 0.2, z);
    for (const [r, l] of [[x1, 12], [12, x0 - 1.4]] as const) p.quad(r, 0, zb, l, 0, zb, l, top(zb) + 0.1, zb, r, top(zb) + 0.1, zb);
    p.quad(x0 - 1.4, 0, zb, x0 - 1.4, 0, zb + 4.4, x0 - 1.4, top(zb + 4.4), zb + 4.4, x0 - 1.4, top(zb), zb);
    // Turf with flowers in it, held by a cedar board.
    const zf = z + over, a = top(zf) + 0.5, b = top(zb) + 0.5;
    for (const [l, r] of [[x0 - 1.4, 12], [12, x1 + 0.7]] as const) p.ink(MOSS, M.lawn).quad(l, a, zf - 0.1, r, a, zf - 0.1, r, b, zb, l, b, zb);
    p.ink(CEDAR, M.plank).box(x0 - 0.4, x1 + 0.7, a - 0.75, a + 0.1, zf - 0.16, zf + 0.06, "b"); p.quad(x1 + 0.7, a - 0.75, zf, x1 + 0.7, b - 0.75, zb, x1 + 0.7, b + 0.1, zb, x1 + 0.7, a + 0.1, zf);
    p.ink(CEDAR, M.plank); for (const [r, l] of [[x1 + 0.7, 12], [12, x0 - 1.6]] as const) p.quad(r, b - 0.75, zb - 0.02, l, b - 0.75, zb - 0.02, l, b + 0.12, zb - 0.02, r, b + 0.12, zb - 0.02);
    // Three roof lights in the turf.
    for (const [i, x] of [7.4, 12.4, 17.4].entries()) {
      const u = -8.6, v = -11.2, y = (Z: number) => top(Z) + 0.5, h = 0.42;
      p.ink(COPPER, M.tin).quad(x - 1, y(u), u, x + 1, y(u), u, x + 1, y(u) + h, u, x - 1, y(u) + h, u).quad(x + 1, y(u), u, x + 1, y(v), v, x + 1, y(v) + h, v, x + 1, y(u) + h, u).quad(x - 1, y(v), v, x - 1, y(u), u, x - 1, y(u) + h, u, x - 1, y(v) + h, v).quad(x + 1, y(v), v, x - 1, y(v), v, x - 1, y(v) + h, v, x + 1, y(v) + h, v);
      p.ink(DARK, M.glass, { phase: LIT_PANES[(i * 2 + 1) % 7]! }).quad(x - 1, y(u) + h, u, x + 1, y(u) + h, u, x + 1, y(v) + h, v, x - 1, y(v) + h, v, [0, 0, 2, 0, 2, 2, 0, 2]);
    }
    p.ink(HONEY, M.lamp, { phase: 8, line: 1 }).quad(x0 - 0.4, a - 0.7 + over * slope, z, x1 + 0.7, a - 0.7 + over * slope, z, x1 + 0.7, a - 0.72, zf, x0 - 0.4, a - 0.72, zf);
    if (!near) return void p.ink(DARK, M.plank).face(x0, 6.6, 0, y0 + 0.2, z - 0.6);
    if (fine) { goat(10.1, top(-1.7) + 0.5, -1.7, 0.35, seen("#8a4a30"), false); goat(14.9, top(-6) + 0.5, -6, -2, seen("#e6d8c2"), true); const r = rnd(77); for (let i = 0; i < 40; i++) { const x = x0 + 1 + r() * (x1 - x0 - 1.4), Z = zf - 0.6 - r() * 14, y = top(Z) + 0.5; p.ink([C.mustard, C.white, C.rose, C.orange][i % 4]!, M.paint, { line: 1 }).lathe([[0.02, 0.02], [0.2, 0.2], [0.02, 0.3]], x, y, Z, 5, false); } }
    // Posts under the edge, and the stones they stand on.
    for (const x of [8.1, 20.6]) { p.ink(CEDAR, M.plank).box(x - 0.18, x + 0.18, 0.4, a - 0.7, zf - 0.5, zf - 0.14, "ud"); p.ink(PALE, M.block); box(p, x, 0, zf - 0.32, 0.7, 0.4, 0.7); }
    // The front door: a wide leaf of cedar between a strip of glass and a stack of firewood.
    const q = z - 0.6;
    p.ink(DARK, M.plank).face(x0, 6.6, 0, y0 + 0.2, q); p.ink(STONE, M.block).quad(6.6, 0, z, 6.6, 0, q, 6.6, y0, q, 6.6, y0, z);
    p.ink(CEDAR, M.plank).box(3.7, 5.7, 0.12, 4, q, q + 0.12, "bd"); p.ink(DARK, M.glass, { phase: 66 }).quad(5.8, 0.12, q + 0.03, 6.4, 0.12, q + 0.03, 6.4, 4, q + 0.03, 5.8, 4, q + 0.03, [0, 0, 1, 0, 1, 5, 0, 5]);
    p.ink(PALE, M.block).box(3.3, 6.6, 0, 0.14, q, z + 1.5, "bd"); p.ink(C.brass, M.iron).box(5.28, 5.38, 1, 3.1, q + 0.2, q + 0.28, "");
    if (fine) { p.ink(DARK, M.paint, { line: 1 }); for (const y of [1.1, 2.1, 3.1]) p.box(3.8, 5.6, y, y + 0.05, q + 0.12, q + 0.14, "blr"); lantern(p, 4.9, 3.6, -0.9, 1.1, C.glow, 0.6); p.ink(C.crimson, M.cloth).box(3.9, 5.5, 0.14, 0.18, -2, -1, "d"); pottedPlant(p, 7.4, 0, -1.2, 2.2, d, C.deep, C.dark, 4); }
    woodpile(p, 14.0, 14.6, 0, z + 0.7, 3.4, d, 6);
  }

  /** The goats keep the roof short. */
  function goat(x: number, y: number, z: number, yaw: number, coat: string, grazing: boolean) {
    p.at(x, y, z, yaw, () => {
      const N: V3 = grazing ? [0, 0.62, 1.12] : [0, 1.82, 0.92], H: V3 = grazing ? [0, 0.12, 1.3] : [0, 1.52, 1.42];
      p.ink(coat, M.paint, { line: 1 }); tube(p, [0, 1.02, -0.72], [0, 1.08, 0.56], 0.34, 0.4, 7, true); tube(p, [0, 1.16, 0.42], N, 0.27, 0.15, 6, false); tube(p, [N[0], N[1] + 0.06, N[2] - 0.1], H, 0.19, 0.1, 6, true);
      for (const s of [-1, 1]) { p.quad(s * 0.14, N[1] + 0.1, N[2] - 0.04, s * 0.2, N[1] + 0.02, N[2] + 0.1, s * 0.3, N[1] - 0.42, N[2] + 0.1, s * 0.26, N[1] - 0.42, N[2] - 0.04).quad(s * 0.26, N[1] - 0.42, N[2] - 0.04, s * 0.3, N[1] - 0.42, N[2] + 0.1, s * 0.2, N[1] + 0.02, N[2] + 0.1, s * 0.14, N[1] + 0.1, N[2] - 0.04); for (const e of [-0.56, 0.42]) tube(p, [s * 0.2, 0, e + 0.03], [s * 0.2, 0.9, e], 0.055, 0.1, 5, false); }
      p.rod(0, 1.2, -0.7, 0, 1.42, -0.92, 0.05).ink(C.ink, M.paint, { line: 1 }); for (const s of [-1, 1]) p.rod(s * 0.08, N[1] + 0.14, N[2] - 0.06, s * 0.13, N[1] + 0.44, N[2] - 0.3, 0.035);
    });
  }

  /** The deck in front of the glass, a tub of hot water on it, and a ring of stones round the fire. */
  function terrace() {
    const x0 = CX - 10.4, x1 = CX + 9.6, z1 = 13.4;
    p.ink(DECK, M.plank).box(x0, x1, FLOOR - 0.24, FLOOR, 6, z1, "bd"); p.ink(DARK, M.slat).box(x0 + 0.3, x1 - 0.3, 0, FLOOR - 0.24, 6, z1 - 0.3, "bdu");
    const F: Pt = [5.6, 9.6];
    p.ink(PALE, M.paving); paved(p, circle(F[0], F[1], 3.3, near ? 16 : 8).map(([x, z]): Pt => [x, z]), 0.1);
    if (!near) return;
    steps(p, CX - 2.6, CX + 2.6, z1, 0, FLOOR, PALE, M.block, 0.6);
    p.at(x1, 0, F[1], PI / 2, () => steps(p, -1.7, 1.7, 0, 0, FLOOR, PALE, M.block, 0.55));
    for (const [a, b] of [[x0 + 0.1, CX - 2.7], [CX + 2.7, x1 - 0.1]] as const) rail(p, a, z1 - 0.12, b, z1 - 0.12, FLOOR, 1.15, CEDAR, d, "log");
    rail(p, x1 - 0.12, z1 - 0.1, x1 - 0.12, F[1] + 1.8, FLOOR, 1.15, CEDAR, d, "log"); rail(p, x0 + 0.12, 6.4, x0 + 0.12, z1 - 0.1, FLOOR, 1.15, CEDAR, d, "log");
    // The tub: staves, two copper hoops and steam.
    p.at(x0 + 2.6, FLOOR, 10.7, 0, () => {
      p.ink(CEDAR, M.plank).lathe([[1.75, 0], [1.75, 1.25], [1.5, 1.25], [1.5, 0.95]], 0, 0, 0, fine ? 14 : 8, false); p.ink(COPPER, M.iron); for (const y of [0.24, 0.92]) p.lathe([[1.79, y], [1.79, y + 0.12]], 0, 0, 0, fine ? 14 : 8, false);
      p.ink(WATER, M.water, { line: 1 }).lathe([[1.5, 0], [0.02, 0]], 0, 1.02, 0, fine ? 14 : 8, false); if (fine) { p.ink(DECK, M.plank); box(p, 1.5, 0, 1.5, 1.2, 0.36, 0.9); p.ink(C.cream, M.cloth); box(p, 1.4, 0.36, 1.5, 0.7, 0.16, 0.5); }
    });
    if (fine) lines(); canoe(); drifts();
    // The fire bowl, with logs to sit on.
    p.at(F[0], 0.1, F[1], 0, () => {
      p.ink(C.ink, M.iron).lathe([[0.5, 0], [0.42, 0.2], [0.95, 0.52], [1.12, 0.74], [1.0, 0.74], [0.02, 0.5]], 0, 0, 0, fine ? 12 : 7, true); fire(p, 0, 0.5, 0, 1.35, 1.35, fine ? 6 : 3);
      if (!fine) return;
      for (const [a, l] of [[0.9, 1.9], [2.5, 1.7], [4.0, 1.9], [5.6, 1.6]] as const) p.at(sin(a) * 2.45, 0, cos(a) * 2.45, a + PI / 2, () => { p.ink(DARK, M.plank).lathe([[0.36, 0], [0.36, l]], 0, 0, -l / 2, 1, false); p.ink(CEDAR, M.plank); timber(p, [0, 0.33, -l / 2], [0, 0.33, l / 2], [0.23, 0.23, 0], [-0.23, 0.23, 0]); });
      person(p, out, sin(4.0) * 2.35, 0, cos(4.0) * 2.35, 4.0 + PI, 547, 1, "sadri"); person(p, out, sin(2.5) * 2.35, 0, cos(2.5) * 2.35, 2.5 + PI, 557, 1, "dupatta"); person(p, out, -1.9, 0, 1.7, 2.3, 563, 7, "elder");
    });
    if (fine) { person(p, out, x1 - 3, FLOOR, 12.2, 0.4, 569, 3, "youth"); for (const [x, a] of [[CX - 4.6, 0.25], [CX + 4.4, -0.2]] as const) chair(x, 11.4, a); }
  }
  /** Lamps on a line from the first beam to two posts, over the fire. */
  function lines() {
    const A = on(0, 0.4, 1, 0.9), P1: V3 = [8, 4.6, 12.8], P2: V3 = [2.5, 4.6, 14.2];
    for (const [x, y, z] of [P1, P2]) { p.ink(CEDAR, M.plank).box(x - 0.14, x + 0.14, 0, y + 0.2, z - 0.14, z + 0.14, "ud"); p.ink(PALE, M.block); box(p, x, 0, z, 0.6, 0.34, 0.6); }
    festoon(p, A, P1, 0.9, 7, d, [C.glow], 0.17); festoon(p, P1, P2, 0.5, 5, d, [C.glow], 0.17); festoon(p, on(0, 0.33, 1, 0.9), P2, 0.8, 7, d, [C.glow], 0.17);
  }
  /** A red canoe, upside down on two trestles beside the pond. */
  function canoe() {
    p.at(-13.6, 0, 15.5, 1.02, () => {
      const n = fine ? 10 : 4, R = 3.5, row = (k: number): V3[] => { const t = (k / n) * 2 - 1, w = 0.84 * (1 - t * t) ** 0.55 + 0.02, h = 0.66 + 0.22 * t ** 4, y = 1.3 - 0.62 * t ** 4; return [[w, y, t * R], [w * 1.02, y + 0.14, t * R], [w * 0.8, y + h * 0.62, t * R], [0.01, y + h, t * R], [-w * 0.8, y + h * 0.62, t * R], [-w * 1.02, y + 0.14, t * R], [-w, y, t * R]]; };
      for (let k = 0; k < n; k++) { const a = row(k), b = row(k + 1); for (let i = 0; i < 6; i++) { p.ink(i % 5 ? C.crimson : HONEY, M.paint, { line: i % 5 ? 1 : 0 }); p.quad(...a[i]!, ...a[i + 1]!, ...b[i + 1]!, ...b[i]!); } }
      if (!fine) return;
      p.ink(DARK, M.plank); for (const z of [-1.7, 1.7]) { box(p, 0, 1.12, z, 2.1, 0.14, 0.16, ""); for (const [x, e] of [[-0.8, -0.3], [-0.8, 0.3], [0.8, -0.3], [0.8, 0.3]] as const) timber(p, [x, 1.14, z], [x * 1.12, 0, z + e * 1.6], [0.07, 0, 0], [0, 0, 0.07], false); }
      // The paddle leans against it.
      p.ink(CEDAR, M.plank); timber(p, [1.4, 0.02, 0.9], [0.8, 2.2, 0.5], [0.05, 0, 0], [0, 0, 0.05], false); timber(p, [1.55, 0.02, 1], [1.3, 0.95, 0.84], [0.06, 0, 0.02], [0, 0, 0.24]);
    });
  }
  /** Low mounds of flowers. */
  function drifts() {
    for (const [i, [x, z, r, hue]] of ([[-8.6, 17.1, 1.1, "#a06a9c"], [-6.9, 17.6, 0.8, "#d9a441"], [-5.2, 16.9, 1, "#a06a9c"], [-3.4, 17.5, 0.8, "#efe2c8"], [-1.8, 17, 1, "#c95f4c"], [2.2, 17.2, 0.8, "#a06a9c"], [-18.9, 10.8, 0.8, "#d9a441"], [-19.2, 7.2, 0.9, "#a06a9c"], [21.9, 15.4, 1, "#a06a9c"], [22.7, 12.8, 1.1, "#d9a441"]] as const).entries())
      p.ink(seen(hue), M.bloom, { line: 1 }).lathe([[r, 0], [r * 0.86, 0.3], [r * 0.5, 0.5], [0.02, 0.56]], x, 0, z, fine ? 8 : 5, false, i);
  }
  /** A slatted deck chair with wide arms. */
  function chair(x: number, z: number, yaw: number) {
    p.at(x, FLOOR, z, yaw, () => {
      p.ink(DOOR, M.plank); timber(p, [0, 0.5, 0.55], [0, 0.36, -0.45], [0.5, 0, 0], [0, 0.05, 0]); timber(p, [0, 0.34, -0.42], [0, 1.6, -0.95], [0.5, 0, 0], [0, 0.03, 0.05]);
      for (const e of [-0.62, 0.62]) { box(p, e, 0.8, 0, 0.26, 0.08, 1.4, ""); box(p, e, 0, 0.55, 0.1, 0.8, 0.1); box(p, e, 0, -0.55, 0.1, 0.8, 0.1); }
    });
  }

  /** A brook comes down from the hill behind the house and ends in a pond by the road. */
  function brook() {
    const line: [number, number, number][] = [[-21, -17.4, 1.3], [-22, -13, 1], [-20.6, -8, 1.1], [-21.8, -3, 0.9], [-20.9, 2, 1.2], [-22, 7, 1], [-20.6, 11.6, 1.6], [-19.4, 14.4, 2.6], [-17.2, 16.2, 2.3], [-15.2, 16.6, 0.8]];
    p.ink(WATER, M.water, { line: 1 });
    for (let i = 0; i < line.length - 1; i++) { const [x, z, w] = line[i]!, [u, v, q] = line[i + 1]!, s = (k: number) => { const a = line[max(0, k - 1)]!, b = line[min(line.length - 1, k + 1)]!, l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const; }, [a, b] = s(i), [c, e] = s(i + 1); p.quad(x + a * w, 0.12, z + b * w, u + c * q, 0.12, v + e * q, u - c * q, 0.12, v - e * q, x - a * w, 0.12, z - b * w); }
    // Where it falls off the hill.
    for (const [x, z, r, h, k] of [[-22.6, -18.4, 2, 3.4, 1], [-19.2, -18.6, 1.9, 3, 2], [-21, -19.6, 2, 2.6, 3]] as const) boulder(p, x, 0, z, r, h, d, k, 0.5, MOSS);
    fall(p, -21.7, -20.2, 0.14, 2.7, -17.7, d, 0.3);
    const banks = [[-23, -10.6, 0.9, 0.8], [-19.4, -11, 0.7, 0.6], [-23.2, -4.4, 1.1, 1], [-19.6, -0.6, 0.8, 0.7], [-19.6, 5.2, 0.7, 0.6], [-23.1, 9.6, 1.2, 1.1], [-22.6, 14, 1.3, 1.4], [-21, 17.2, 1.2, 0.9], [-18, 12.6, 0.8, 0.7], [-16.6, 18, 1, 0.9], [-10.4, 17.6, 1, 0.9], [0.4, 16.8, 1.2, 1.1], [3.6, 17.5, 0.8, 0.6], [22.8, 4, 1.1, 1.2], [22.8, 9.4, 0.8, 0.7]] as const;
    for (const [i, [x, z, r, h]] of banks.entries()) if (fine || i % 2 === 0) boulder(p, x, 0, z, r, h, d, i + 5, 0.35, MOSS);
    if (!fine) return;
    // Three flat stones to cross on.
    p.ink(PALE, M.paving); for (const [i, [x, z]] of ([[-19.3, 4], [-20.6, 4.6], [-22, 4.3]] as const).entries()) disc2(p, x, 0.05, z, 0.62 + 0.06 * i, 0.16, 7);
  }

  /** Grass, the drive and a path along the house. */
  function grounds() {
    p.ink(GRASS, M.lawn); spread(p, -24, 24, -20, 20, 0.04);
    paved(p.ink(seen("#c8a487"), M.paving), [[8.6, 20], [19.8, 20], [21.6, 12], [21.8, -2.2], [6.6, -2.2], [7.6, 6], [8.9, 12]], 0.08);
    paved(p.ink(PALE, M.paving), [[3.4, -2.2], [6.8, -2.2], [7.8, 5], [7.4, 7.4], [3.6, 7.2], [3.4, 3]], 0.09);
    if (!near) return;
    p.ink(seen("#a58f7d"), M.paving).slab(7.4, 21.4, -15.4, -2.2, 0.08); p.ink(STONE, M.block).box(-19, 23.6, 0, 1.6, -20.2, -19.3, "db");
  }
};
