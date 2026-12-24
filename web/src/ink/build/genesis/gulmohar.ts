import { C, M, PI, around, box, cafeTable, cos, fire, max, min, person, rail, rnd, round, seen, sheet, sin, spread, woodpile, type Draw } from "../places/kit";
import { LIT_PANES, WATER, dining, drape, fall, garage, gateway, glassWall, lounger, pool, pottedPlant, rubble, sofas, tileSlope } from "./kit";

/**
 * Gulmohar House, a garden house of open halls under steep tiled roofs, joined by covered walks. Lily
 * ponds lie between them, and a great flame tree, a gulmohar, shades the court where the cars turn.
 * The halls stand on tall timber posts, so you see through the house to the city. Below the lawn the
 * hill is planted with tea, and a small tea house looks out over it on stilts.
 */
const CLAYS = [seen("#b7562f"), seen("#a0482b"), seen("#c76d40"), seen("#8e4029"), seen("#ad5a31")], TIMBER = seen("#77492d"), DARK = seen("#553421"), LIME = seen("#f3e2c0"), KABOOK = seen("#bf6a43"), OXIDE = seen("#b45237"), STONE = seen("#bfa181"), ROCK = seen("#8a7361"), CEIL = seen("#c58d53"), LILY = seen("#35664f"), PAD = seen("#5d8a3f"), LOTUS = seen("#d9647c"), TEA = [seen("#4c7a35"), seen("#3d6a31"), seen("#5f8a3a")];

export const gulmohar: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1, roof = near ? CLAYS : [seen("#96452a")];
  ground();
  p.at(-12, 0, 0, 0, hall);
  p.at(15, 0, -13.4, PI / 2, rooms);
  p.at(-25, 0, -20.4, 0, table);
  p.at(30.4, 0, 11, -PI / 2, barn);
  p.at(4.2, 0, 1, 0, portal);
  walk(-0.8, 1.4, 1, 3.9, [-0.4]); walk(7.2, 25, 1, 3.9, [8.2, 12.2, 16.2, 20.2, 24.2]);
  p.at(-21.6, 0, -11.9, PI / 2, () => walk(-3.8, 3.8, 0, 3.4, [-2.6, 2.3]));
  edge();
  p.at(24, 0, -36.2, 0, teaHouse);
  if (near) kitchen();
  if (fine) people();

  /* ---- the way everything is built ---- */
  /** A timber post on a stone foot. The arms under the beam reach along x, or along z when turned. */
  function post(x: number, z: number, h: number, y = 0, r = 0.24, turned = false) {
    if (!fine) return void p.ink(TIMBER, near ? M.plank : M.paint).box(x - r, x + r, y, y + h, z - r, z + r, "ud");
    p.ink(STONE, M.block).box(x - r * 1.5, x + r * 1.5, y, y + 0.42, z - r * 1.5, z + r * 1.5, "d"); p.ink(TIMBER, M.plank).box(x - r, x + r, y + 0.42, y + h, z - r, z + r, "ud");
    p.ink(DARK); box(p, x, y + h - 0.62, z, r * (turned ? 1.3 : 5.8), 0.3, r * (turned ? 5.8 : 1.3), "");
  }
  /** The great roof: a broad skirt over the verandah, and above it a steep hip with a spike at each end. y is the height of the posts. */
  function crown(hw: number, hd: number, y: number, skirt: number, rise: number, seed: number, over = 1.7) {
    const k = 0.5, A = hw + over, B = hd + over, a = hw - skirt, b = hd - skirt, y0 = y - over * k, y1 = y + skirt * k, a2 = a + 0.5, b2 = b + 0.5, y2 = y1 + 0.4, top = y2 + rise, r = max(0.05, a2 - b2 * 0.8), s = 0.2;
    for (const [i, yaw] of [0, PI, PI / 2, -PI / 2].entries()) p.at(0, 0, 0, yaw, () => {
      const [P, Q, u, v, U, V, l, f] = i < 2 ? [A, B, a, b, a2, b2, r, 0] : [B, A, b, a, b2, a2, 0, r];
      tileSlope(p, [-P, y0, Q], [P, y0, Q], [u, y1, v], [-u, y1, v], d, seed + i * 3, roof); tileSlope(p, [-U, y2, V], [U, y2, V], [l, top, f], [-l, top, f], d, seed + i * 3 + 1, roof);
      if (!near) return;
      p.ink(DARK, M.slat).face(-u, u, y1 - 0.2, y2 + 0.2, v); p.ink(DARK).box(-P, P, y0 - 0.34, y0 + 0.02, Q - 0.12, Q + 0.04, "bulr"); if (fine) p.box(-U, U, y2 - 0.26, y2 + 0.02, V - 0.1, V + 0.03, "bulr");
      p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheet(p, [P, y0 - s, Q], [-P, y0 - s, Q], [-u, y1 - s, v], [u, y1 - s, v]); sheet(p, [u, y1, v], [-u, y1, v], [-l, top - 0.5, f], [l, top - 0.5, f]);
      if (fine) { p.ink(TIMBER); const n = round((2 * P) / 3.2); for (let j = 1; j < n; j++) { const x = -P + (2 * P * j) / n, t = min(1, (P - Math.abs(x)) / (P - u)), z = Q + (v - Q) * t, h = y0 + (y1 - y0) * t; p.rod(x, y0 - s - 0.1, Q - 0.1, x, h - s - 0.1, z, 0.09); } }
    });
    if (!near) return;
    p.ink(CLAYS[2]!); for (const e of [-1, 1]) for (const f of [-1, 1]) { p.rod(e * A, y0 + 0.12, f * B, e * a, y1 + 0.14, f * b, 0.19).rod(e * a2, y2 + 0.12, f * b2, e * r, top + 0.1, 0, 0.19); }
    if (r > 0.1) p.rod(-r, top + 0.12, 0, r, top + 0.12, 0, 0.24);
    for (const e of r > 0.1 ? [-1, 1] : [0]) spike(e * r, top + 0.1, 0);
  }
  /** The brass point on the end of a ridge. */
  function spike(x: number, y: number, z: number, k = 1) { p.ink(C.brass, M.iron).lathe(fine ? [[0.3 * k, 0], [0.16 * k, 0.24 * k], [0.36 * k, 0.56 * k], [0.14 * k, 0.86 * k], [0.02, 1.9 * k]] : [[0.3 * k, 0], [0.02, 1.9 * k]], x, y, z, fine ? 6 : 4, true); }
  /** A timber rail: rods up close, a slatted band from afar. */
  function bar(ax: number, az: number, bx: number, bz: number, y: number, h: number, kind: "bars" | "cross" | "log") {
    if (fine) return void rail(p, ax, az, bx, bz, y, h, TIMBER, 1, kind);
    const l = Math.hypot(bx - ax, bz - az); p.at(ax, y, az, Math.atan2(az - bz, bx - ax), () => p.ink(TIMBER, M.slat).box(0, l, 0.1, h, -0.06, 0.06, "dlr"));
  }
  /** Beams that tie the heads of the posts together. */
  function beams(hw: number, hd: number, y: number) { p.ink(TIMBER); around(p, hw, hd, (w, z) => p.box(-w - 0.5, w + 0.5, y - 0.32, y, z - 0.17, z + 0.17, fine ? "" : "dub")); }
  /** A lamp of woven cane that hangs from the roof. */
  function cane(x: number, y: number, z: number, h: number, r = 0.7) {
    if (fine) p.ink(C.ink, M.iron, { line: 1 }).box(x - 0.025, x + 0.025, y + r, y + h, z - 0.025, z + 0.025, "udb");
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe(fine ? [[r * 0.3, -r * 0.9], [r * 0.9, -r * 0.42], [r * 0.96, r * 0.2], [r * 0.24, r]] : [[r * 0.4, -r * 0.8], [r, 0], [r * 0.3, r * 0.9]], x, y, z, fine ? 9 : 4, true);
    if (fine) p.ink(TIMBER, M.paint, { line: 0 }).lathe([[r * 0.95, -r * 0.44], [r * 0.97, -r * 0.3]], x, y, z, 9, false).lathe([[r * 0.98, r * 0.16], [r * 0.9, r * 0.3]], x, y, z, 9, false);
  }
  /** A small square lantern, hung from a beam or standing on a wall. */
  function lamp(x: number, y: number, z: number, s = 0.5) { p.ink(C.glow, M.lamp, { phase: 9 }); box(p, x, y, z, s, s * 1.5, s, "ud"); if (fine) { p.ink(DARK); box(p, x, y + s * 1.5, z, s * 1.4, 0.12, s * 1.4, "d"); box(p, x, y - 0.1, z, s * 1.3, 0.1, s * 1.3, "u"); } }
  /** A tall brass lamp with tiers of small flames, lit at the door of every feast. */
  function brass(x: number, z: number, h = 3.2) { p.ink(C.brass, M.iron).lathe(fine ? [[0.52, 0], [0.24, 0.3], [0.1, 0.5], [0.09, h * 0.46], [0.5, h * 0.52], [0.1, h * 0.56], [0.07, h * 0.76], [0.36, h * 0.81], [0.07, h * 0.85], [0.02, h]] : [[0.4, 0], [0.1, 0.4], [0.3, h * 0.6], [0.02, h]], x, 0, z, fine ? 7 : 4, true); if (fine) { p.ink(C.glow, M.lamp, { phase: 9, line: 1 }); for (let i = 0; i < 5; i++) { const a = i * 1.257; p.lathe([[0.07, 0], [0.01, 0.26]], x + sin(a) * 0.44, h * 0.52, z + cos(a) * 0.44, 4, true); } } }
  /** A pond with a low stone edge, round leaves and a few lotus flowers. */
  function pond(x0: number, x1: number, z0: number, z1: number, n: number, seed: number) {
    p.ink(LILY, M.water, { line: 1 }).slab(x0, x1, z0, z1, 0.16);
    p.ink(STONE, M.block).box(x0 - 0.7, x1 + 0.7, 0, 0.32, z1, z1 + 0.7, "d").box(x0 - 0.7, x1 + 0.7, 0, 0.32, z0 - 0.7, z0, "d").box(x0 - 0.7, x0, 0, 0.32, z0, z1, "dfb").box(x1, x1 + 0.7, 0, 0.32, z0, z1, "dfb");
    p.shine((x0 + x1) / 2, 0, (z0 + z1) / 2, 8, 0.6, 3);
    if (!near) return;
    const r = rnd(seed * 7 + 3);
    for (let i = 0; i < (fine ? n : round(n / 3)); i++) {
      const c = i % 5, x = x0 + 0.9 + (x1 - x0 - 1.8) * ((c * 0.23 + 0.1 * r() + 0.04 * (i / 5)) % 1), z = z0 + 0.9 + (z1 - z0 - 1.8) * r(), q = 0.42 + 0.34 * r(), turn = r() * 6;
      p.ink(i % 3 ? PAD : C.leaf, M.paint, { line: 1 }).lathe([[q, 0], [0.02, 0.02]], x, 0.18, z, 7, false, turn, 5.5);
      if (fine && i % 4 === 0) p.ink(i % 8 ? C.white : LOTUS, M.paint, { line: 1 }).lathe([[0.06, 0], [0.3, 0.24], [0.1, 0.16]], x + 0.2, 0.2, z, 6, false).ink(C.mustard, M.paint, { line: 0 }).lathe([[0.1, 0.2], [0.02, 0.28]], x + 0.2, 0.2, z, 4, false);
    }
  }
  /** A covered walk along x: pairs of slim posts under a low roof of tiles. */
  function walk(x0: number, x1: number, z: number, h: number, posts: number[]) {
    const W = 1.9, top = h + 1.7, o = 0.7, low = h - o * 0.88;
    for (const yaw of [0, PI]) p.at((x0 + x1) / 2, 0, z, yaw, () => {
      const L = (x1 - x0) / 2; tileSlope(p, [-L, low, W + o], [L, low, W + o], [L, top, 0], [-L, top, 0], d, x0 + 40, roof); if (!near) return;
      p.ink(DARK).box(-L, L, low - 0.26, low, W + o - 0.1, W + o + 0.03, "bulr"); p.ink(TIMBER).box(-L, L, h - 0.3, h, W - 0.13, W + 0.13, "ulr"); p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheet(p, [L, low - 0.14, W + o], [-L, low - 0.14, W + o], [-L, top - 0.16, 0], [L, top - 0.16, 0]);
    });
    if (!near) return;
    p.ink(CLAYS[2]!).rod(x0, top + 0.08, z, x1, top + 0.08, z, 0.2); p.ink(OXIDE, M.paving); spread(p, x0, x1, z - W - 0.4, z + W + 0.4, 0.055);
    for (const x of posts) for (const e of [-1, 1]) { if (fine) { p.ink(STONE, M.block); box(p, x, 0, z + e * W, 0.6, 0.32, 0.6); } p.ink(TIMBER, M.plank); box(p, x, 0.3, z + e * W, 0.32, h - 0.58, 0.32, "ud"); }
    for (let i = 0; i + 1 < posts.length; i++) { const x = (posts[i]! + posts[i + 1]!) / 2; if (i % 2 === 0) p.shine(x, 0, z, 7, 0.8, 0); lamp(x, 2.75, z, 0.5); if (fine) p.ink(C.ink, M.iron, { line: 1 }).box(x - 0.025, x + 0.025, 3.5, top - 0.3, z - 0.025, z + 0.025, "udb"); }
  }

  /* ---- ground, gate and court ---- */
  function ground() {
    gateway(p, out, d, { x: 20, z: 28.6, name: "home_gulmohar", style: "timber", cap: "tiles", roof: CLAYS[0]!, wall: KABOOK, trim: STONE, metal: DARK, left: -35.7, right: 35.7, low: 1.2, side: -1, hue: 0 });
    p.ink(seen("#c9a987"), M.paving); spread(p, 0.4, 36, -4, 30, 0.03); p.ink(C.leaf, M.lawn); spread(p, -36, 0.4, -4, 28, 0.03); spread(p, -36, 36, -30, -4, 0.03);
    if (!near) return;
    // The flame tree stands in a round seat, and its petals lie about on the stones.
    p.ink(STONE, M.block).lathe([[3.7, 0], [3.7, 0.5], [3.9, 0.52], [3.9, 0.7], [2.9, 0.7], [2.9, 0.46]], 9, 0, 14.6, fine ? 18 : 9, false); p.ink(C.dark, M.earth).lathe([[2.95, 0.5], [0.02, 0.62]], 9, 0, 14.6, fine ? 18 : 9, false);
    p.shine(9, 0, 18.6, 9, 1.1, 0).shine(4.6, 0, 12.6, 9, 1, 0);
    if (fine) { const r = rnd(5); for (let i = 0; i < 54; i++) { const a = r() * 6.28, q = 2.6 + 8 * r(), x = 9 + sin(a) * q, z = 14.6 + cos(a) * q, s = 0.12 + 0.1 * r(), y = q < 4 ? 0.74 : 0.05; if (q > 3.6 && q < 4) continue; p.ink(i % 3 ? C.red : C.orange, M.paint, { line: 0 }).at(x, y, z, a * 3, () => p.quad(-s, 0, s, s, 0, s * 0.7, s * 0.8, 0, -s, -s * 0.7, 0, -s * 0.8)); } }
    // The front garden: a long pond before the hall, with a bridge and stepping stones across the grass.
    pond(-27, -3, 11.6, 18.2, 22, 3);
    p.ink(STONE, M.block).box(-13.6, -10.4, 0, 0.46, 10.4, 19.4, "d"); if (fine) for (const e of [-1, 1]) bar(-12 + e * 1.5, 10.6, -12 + e * 1.5, 19.2, 0.46, 0.9, "log");
    p.ink(STONE, M.paving); for (let i = 0; i < 7; i++) p.at(-12 + i * 1.7, 0, 20.4 + sin(i) * 0.7 + i * 0.3, 0.2 + i * 0.3, () => p.slab(-0.75, 0.75, -0.6, 0.6, 0.075));
  }
  /** The way in: a gate of thick lime piers under a steep gable of its own. Through it you see the garden, the pool and the city. */
  function portal() {
    const W = 2.35, t = 1.2, h = 5, Z = 2.1, low = 4.5, top = 9.4, X = W + t + 0.9, L = Z + 0.9;
    for (const e of [-1, 1]) {
      const m = e * (W + t / 2), l = m - t / 2, r = m + t / 2;
      if (!near) { p.ink(LIME, M.plaster, { phase: 121 }).box(l, r, 0, h, -Z, Z, "ud"); continue; }
      for (const f of [-1, 1]) { const a = f < 0 ? -Z : 1.15, b = f < 0 ? -1.15 : Z; p.ink(LIME, M.plaster, { phase: 121 }).box(l, r, 0, h, a, b, "ud"); p.ink(STONE, M.block).box(l - 0.14, r + 0.14, 0, 0.7, a - 0.14, b + 0.14, "d"); }
      p.ink(TIMBER).box(l - 0.1, r + 0.1, 3.5, 3.9, -1.2, 1.2, "fb"); p.ink(LIME, M.plaster, { phase: 121 }).box(l + 0.02, r - 0.02, 3.9, h, -1.2, 1.2, "udfb"); p.ink(OXIDE).box(l - 0.1, r + 0.1, h - 0.5, h - 0.2, -Z - 0.1, Z + 0.1, "");
      // A niche with a small lamp in each pier, on both sides.
      if (fine) for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { p.ink(DARK, M.paint, { hollow: 0.4 }).face(m - 0.3, m + 0.3, 2.1, 3.3, Z + 0.02); lamp(m, 2.2, Z + 0.1, 0.32); });
      // The doors stand open. They are old temple doors, with brass on every panel.
      p.at(e * (W - 0.1), 0, -Z + 0.2, e * 1.75 - PI / 2 * (e - 1), () => { p.ink(DARK, M.plank).box(0, 2.2, 0.06, 4.5, -0.09, 0.09, "d"); if (fine) { p.ink(TIMBER); for (const y of [0.2, 1.6, 3, 4.2]) p.box(0, 2.2, y, y + 0.22, -0.14, 0.14, "lrd"); p.ink(C.brass, M.iron); for (const y of [1, 2.4, 3.7]) for (const x of [0.6, 1.6]) for (const f of [-1, 1]) p.at(x, y, f * 0.1, f > 0 ? 0 : PI, () => p.quad(-0.2, 0, 0, 0, -0.2, 0, 0.2, 0, 0, 0, 0.2, 0)); } });
      if (fine) brass(e * (W + t + 0.1), Z + 1.5);
    }
    // Roof: two steep slopes whose ridge runs out over the court like the bow of a boat.
    for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => { tileSlope(p, [-L, low, X], [L, low, X], [L + 0.9, top, 0], [-L - 0.9, top, 0], d, 63 + yaw, roof); if (!near) return; p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheet(p, [L, low - 0.16, X], [-L, low - 0.16, X], [-L - 0.9, top - 0.24, 0], [L + 0.9, top - 0.24, 0]); });
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      const at = (y: number) => (X * (top - y)) / (top - low);
      p.ink(DARK, M.plank).quad(-at(h), h, Z, at(h), h, Z, 0.05, top - 0.3, Z, -0.05, top - 0.3, Z, [-6, h * 2, 6, h * 2, 0, top * 2, 0, top * 2]); if (!near) return;
      // A carved fan of light over the door.
      p.ink(TIMBER).box(-W - t - 0.5, W + t + 0.5, h - 0.2, h + 0.3, Z - 0.3, Z + 0.3, ""); p.ink(C.orange, M.jali, { phase: 24, glow: 0.4 }); const n = fine ? 8 : 4; for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, y = h + 0.42; p.quad(0, y, Z + 0.06, cos(a) * 1.9, y + sin(a) * 1.7, Z + 0.06, cos(b) * 1.9, y + sin(b) * 1.7, Z + 0.06, 0, y, Z + 0.06, [0, 0, cos(a) * 2, sin(a) * 2, cos(b) * 2, sin(b) * 2, 0, 0]); }
      p.ink(TIMBER); for (const e of [-1, 1]) p.rod(e * X, low - 0.05, L, 0, top + 0.02, L + 0.9, 0.17);
    });
    p.shine(0, 0, Z + 2.4, 8, 1.3, 1).shine(0, 0, -Z - 2, 7, 1, 1); if (!near) return;
    p.ink(CLAYS[2]!).rod(0, top + 0.1, -L - 0.9, 0, top + 0.1, L + 0.9, 0.24); for (const e of [-1, 1]) spike(0, top, e * (L + 0.6), 0.8);
    p.ink(OXIDE, M.paving); spread(p, -W - t, W + t, -Z - 0.6, Z + 1.4, 0.07); cane(0, 4.9, 0, 3, 0.62);
  }

  /* ---- the halls ---- */
  /** The great hall, open on all sides. One white wall stands in it, with seats before it and a swing behind it. */
  function hall() {
    const W = 11, D = 7.4, h = 5.7;
    p.ink(OXIDE, M.paving).box(-W - 1, W + 1, 0, 0.09, -D - 1, D + 1, "d");
    if (!near) { p.ink(LIME, M.plaster, { phase: 121 }).box(-7, 7, 0, 6.4, -1, 1, "ud"); p.ink(C.bark, M.glass, { phase: 31 }); for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => p.quad(-9.6, 0.2, 1.4, 9.6, 0.2, 1.4, 9.6, 5, 1.4, -9.6, 5, 1.4, [0, 0, 8, 0, 8, 2, 0, 2])); }
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) if (near || i % 5 === 0) post(-W + i * 4.4, e * D, h);
    if (near) { for (const e of [-1, 1]) for (const z of [-2.4, 2.4]) post(e * W, z, h, 0, 0.24, true); for (const x of [-7.4, 7.4]) for (const e of [-1, 1]) post(x, e * 3.9, h + 1.6, 0, 0.3); beams(W, D, h); beams(7.6, 4, h + 1.7); }
    crown(W, D, h, 3.4, 7.8, 11);
    p.shine(-5, 0, 4, 8, 1, 1).shine(5, 0, 4, 8, 1, 1).shine(-5, 0, -4.4, 8, 1, 0).shine(5, 0, -4.4, 8, 1, 0);
    if (!near) return;
    // The white wall: a painting of the tree on the street side, books and lamps on the garden side.
    p.ink(LIME, M.plaster, { phase: 121 }).box(-6, 6, 0, 5.6, -0.4, 0.4, "d"); p.ink(DARK).box(-6.2, 6.2, 5.6, 5.9, -0.6, 0.6, "");
    p.ink(DARK).box(-2.7, 2.7, 1.9, 5, 0.4, 0.54, "b"); p.ink(C.mustard).face(-2.5, 2.5, 2.1, 4.8, 0.56);
    if (fine) {
      p.ink(C.leaf).quad(-2.5, 2.1, 0.57, 2.5, 2.1, 0.57, 2.5, 2.5, 0.57, -2.5, 2.36, 0.57); p.ink(DARK, M.paint, { line: 1 }).flat([[-0.34, 2.2], [0.24, 2.2], [0.12, 2.9], [0.95, 3.6], [0.7, 3.7], [0, 3.2], [-0.8, 3.75], [-1, 3.6], [-0.2, 2.9]], 0.59);
      for (const [x, y, w, q, paint] of [[0, 4.02, 1.95, 0.5, C.red], [-0.75, 3.86, 0.95, 0.3, C.orange], [0.95, 4.2, 0.7, 0.24, C.orange]] as const) p.ink(paint, M.paint, { line: 1 }).flat(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * PI, k = i % 2 ? 0.82 : 1.04; return [x + cos(a) * w * k, y + sin(a) * q * k] as [number, number]; }), paint === C.red ? 0.61 : 0.63);
    }
    p.at(0, 0, 0, PI, () => { p.ink(C.wood, M.room, { phase: 12, hollow: 0.06 }).face(-5.4, 5.4, 0.4, 4.9, 0.44); if (fine) { p.ink(DARK, M.plank); for (const x of [-5.4, -1.8, 1.8, 5.4]) p.box(x - 0.08, x + 0.08, 0.3, 5, 0.42, 0.62, "bd"); } });
    for (const x of [-4.4, 4.4]) { cane(x, 4.2, 2.4, 3, 0.8); cane(x, 4, -5, 2.4, 0.64); }
    sofas(p, d, out, -4.6, 0.09, 3.6, 0, { w: 5, sides: "left", cloth: C.cream, base: DARK, pillows: [C.crimson, C.mustard, C.leaf], people: 1, seed: 3 }); sofas(p, d, out, 5, 0.09, 3.6, 0, { w: 4.6, sides: "right", cloth: C.cream, base: DARK, pillows: [C.orange, C.teal, C.crimson], people: 0, seed: 6 });
    if (fine) pottedPlant(p, -9.2, 0.09, 5.4, 3.2, d, C.clay, C.dark, 2);
    p.at(3.6, 0.09, -5.6, PI, swing);
  }
  /** A broad plank on four brass chains. */
  function swing() {
    if (!fine) return void p.ink(DARK).box(-1.7, 1.7, 0.7, 0.86, -0.6, 0.6, "");
    p.ink(DARK, M.plank).box(-1.8, 1.8, 0.62, 0.78, -0.66, 0.66, "").box(-1.8, 1.8, 1.02, 1.6, -0.72, -0.6, ""); p.ink(C.crimson, M.cloth, { phase: 1 }).box(-1.7, 1.7, 0.78, 0.92, -0.56, 0.62, "d");
    p.ink(C.brass, M.iron, { line: 1 }); for (const e of [-1, 1]) for (const z of [-0.6, 0.6]) p.box(e * 1.72 - 0.035, e * 1.72 + 0.035, 0.7, 5.5, z - 0.035, z + 0.035, "ud");
    p.ink(C.mustard, M.cloth).box(-1.5, -0.8, 0.92, 1.5, -0.5, -0.3, "d");
    person(p, out, 0.7, 0.24, 0.1, 0.1, 71, 1, "dupatta");
  }
  /** Two storeys of rooms: red stone below, a timber verandah all round above. Local +x is the city end. */
  function rooms() {
    const W = 10.6, D = 7, w = 8, q = 4.7, f = 5.1, h = 9.9;
    around(p, w, q, (l, z, i) => {
      p.ink(KABOOK, M.block); if (!(i === 1 && near)) p.face(-l, l, 0, f, z); p.ink(LIME, M.plaster, { phase: 121 }).face(-l, l, f, h + 0.6, z);
      const xs = i % 2 ? [-2.4, 2.4] : [-5.6, -1.9, 1.9, 5.6];
      for (const [k, x] of xs.entries()) {
        const phase = LIT_PANES[(k * 2 + i) % 7]!, below = !(i === 1 && near);
        p.ink(TIMBER, M.glass, { phase }).quad(x - 0.95, f + 0.5, z + 0.03, x + 0.95, f + 0.5, z + 0.03, x + 0.95, f + 3.6, z + 0.03, x - 0.95, f + 3.6, z + 0.03, [0, 0, 2, 0, 2, 3, 0, 3]); if (below) p.quad(x - 0.95, 0.9, z + 0.03, x + 0.95, 0.9, z + 0.03, x + 0.95, 3.8, z + 0.03, x - 0.95, 3.8, z + 0.03, [0, 0, 2, 0, 2, 3, 0, 3]);
        if (!near) continue;
        for (const y of below ? [f + 0.5, 0.9] : [f + 0.5]) { const top = y > f ? f + 3.6 : 3.8; if (fine) p.ink(DARK).box(x - 1.12, x + 1.12, top, top + 0.24, z, z + 0.16, "b"); p.ink(TIMBER, M.slat); for (const e of [-1, 1]) if (fine) p.box(x + e * 1.42 - 0.42, x + e * 1.42 + 0.42, y, top, z, z + 0.12, "bud"); else p.face(x + e * 1.42 - 0.42, x + e * 1.42 + 0.42, y, top, z + 0.08); }
        if (fine && below) p.ink(DARK).box(x - 1.12, x + 1.12, 0.7, 0.9, z, z + 0.24, "bd");
      }
      // The end that looks at the court has a door in a painted frame, with a lamp on each side.
      if (i === 3 && near) { p.ink(C.mustard).box(-1.3, 1.3, 0, 4.4, z, z + 0.14, "bd"); p.ink(DARK, M.plank, { hollow: 0.2 }).face(-0.95, 0.95, 0, 4, z + 0.17); lamp(-1.75, 2.8, z + 0.3, 0.42); lamp(1.75, 2.8, z + 0.3, 0.42); }
    });
    // The city end below is one wall of glass.
    if (near) p.at(w, 0, 0, PI / 2, () => glassWall(p, out, -q, q, 0, f - 0.3, 0, d, { seed: 4, room: "lounge", frame: DARK, cols: 4, deep: 6, people: 1, walls: LIME }));
    // Floor of the verandah, its posts from ground to eaves, and a crossed rail.
    p.ink(TIMBER, M.plank).box(-W, W, f - 0.3, f, -D, D, near ? "d" : "du"); if (near) { p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-W, W, -D, D, f - 0.31, true); p.ink(OXIDE, M.paving).slab(-W, W, -D, D, 0.06); }
    around(p, W, D, (l, z, i) => {
      const n = i % 2 ? 3 : 5; if (near) for (let k = i % 2 ? 1 : 0; k <= n - (i % 2 ? 1 : 0); k++) { const x = -l + (2 * l * k) / n; post(x, z, f - 0.3); p.ink(TIMBER, M.plank); box(p, x, f, z, 0.36, h - f, 0.36, "ud"); }
      bar(-l, z, l, z, f, 1.15, "cross");
    });
    if (near) beams(W, D, h); crown(W, D, h, 2.5, 6.4, 23, 1.5);
    p.shine(W + 1, 0, 0, 9, 1, 1).shine(0, 0, -D - 1, 9, 0.9, 0).shine(0, 0, D + 1, 9, 0.8, 0);
    if (near) for (const x of [-6, 0, 6]) for (const e of [-1, 1]) { lamp(x, f - 1.6, e * 5.9, 0.46); if (x) lamp(x * 0.55, h - 1.3, e * 5.9, 0.46); }
    if (fine) { person(p, out, W - 1, f + 0.02, -1.6, PI / 2, 33, 2, "office"); person(p, out, W - 0.9, f + 0.02, -0.2, PI / 2 + 0.5, 87, 4, "braid"); }
  }
  /** The dining pavilion stands in a pond of its own. */
  function table() {
    const W = 5, h = 4.7;
    pond(-7.8, 7.8, -8.4, 7, 15, 8); p.ink(OXIDE, M.paving).box(-W - 0.7, W + 0.7, 0, 0.5, -W - 0.7, W + 0.7, "d"); if (near) p.ink(STONE, M.block).box(1.5, 5.3, 0, 0.3, W + 0.6, 8, "d");
    if (!near) p.ink(C.bark, M.glass, { phase: 66 }).box(-3, 3, 0, 4, -3, 3, "ud");
    around(p, W, W, (l, z, i) => { for (const x of i % 2 ? [0] : [-l, 0, l]) if (near || x) post(x, z, h - 0.5, 0.5); if (near && i) bar(-l, z, l, z, 0.5, 0.95, "bars"); });
    beams(W, W, h); crown(W, W, h, 2.3, 5.6, 31, 1.5); p.shine(0, 0, 0, 9, 1.2, 1);
    if (near) { cane(0, 3.9, 0, 3, 0.95); dining(p, d, out, 0, 0.5, 0, 0, { n: 4, round: true, top: DARK, chairs: TIMBER, cushion: C.crimson, full: 0.45, seed: 5 }); }
  }
  /** A long barn for the cars: a store with a carriage door, then three open bays. Local +z looks at the court, local +x at the road. */
  function barn() {
    const L = 12, D = 5.2, h = 5, top = h + 4.6, over = 1.3, k = 4.6 / D, low = h - over * k;
    for (const [i, yaw] of [0, PI].entries()) p.at(0, 0, 0, yaw, () => { tileSlope(p, [-L - 1, low, D + over], [L + 1, low, D + over], [L - 3, top, 0], [-L + 3, top, 0], d, 41 + i, roof); if (near) { p.ink(DARK).box(-L - 1, L + 1, low - 0.3, low, D + over - 0.1, D + over + 0.03, "bulr"); p.ink(CEIL, M.lamp, { phase: 8, line: 1 }); sheet(p, [L + 1, low - 0.16, D + over], [-L - 1, low - 0.16, D + over], [-L + 3, top - 0.2, 0], [L - 3, top - 0.2, 0]); } });
    for (const yaw of [PI / 2, -PI / 2]) p.at(0, 0, 0, yaw, () => { tileSlope(p, [-D - over, low, L + 1], [D + over, low, L + 1], [0, top, L - 3], [0, top, L - 3], d, 45, roof); if (near) p.ink(DARK).box(-D - over, D + over, low - 0.3, low, L + 0.9, L + 1.03, "bulr"); p.ink(KABOOK, M.block).face(-D, D, 0, h + 0.2, L); if (near) p.at(0, 0, -0.5, PI, () => p.face(-D, D, 0, h, -L + 0.5)); });
    if (near) { p.ink(CLAYS[2]!).rod(-L + 3, top + 0.1, 0, L - 3, top + 0.1, 0, 0.24); for (const e of [-1, 1]) for (const f of [-1, 1]) p.rod(e * (L + 1), low + 0.12, f * (D + over), e * (L - 3), top + 0.1, 0, 0.19); for (const e of [-1, 1]) spike(e * (L - 3), top, 0, 0.8); }
    p.at(0, 0, -D, PI, () => p.ink(KABOOK, M.block).face(-L, L, 0, h + 0.2, 0)); p.ink(OXIDE, M.paving).slab(-L, L, -D, D + 0.6, 0.06);
    p.ink(C.sand, M.room, { phase: 22, hollow: 0.05 }).face(-L + 6, L, 0, h, -D + 0.05); if (!near) p.ink(DARK, M.plank).face(-L, -L + 6, 0, h, D - 0.2);
    for (let i = 0; i <= 4; i++) post(-L + 0.3 + i * 5.85, D, h, 0, 0.27); p.ink(TIMBER).box(-L - 0.4, L + 0.4, h - 0.34, h + 0.02, D - 0.2, D + 0.2, near ? "" : "dub");
    for (const x of [-3, 3, 9]) { p.shine(x, 0, 1, 7.5, 0.9, 1); if (near) p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.6, x + 0.6, h - 0.5, h - 0.36, 1.4, 1.7, "u"); }
    if (near) garage(p, d, -L + 3.2, 0, D - 0.1, [{ w: 4.8, style: "carriage" }], { h: 4.4, paint: DARK, trim: TIMBER, wall: [-L + 0.4, -L + 6, h, KABOOK, M.block] });
  }
  /** A clay oven under a small roof, with the herb garden beside it. */
  function kitchen() {
    walk(26.6, 33.4, -10.6, 3.6, [27.2, 32.8]); p.shine(30, 0, -9.6, 7, 1.2, 0);
    p.ink(KABOOK, M.block).box(27.4, 32.6, 0, 1.15, -12.4, -11.2, "bd"); p.ink(STONE).box(27.2, 32.8, 1.15, 1.3, -12.5, -11.1, "d");
    p.ink(LIME, M.plaster, { phase: 121 }).lathe([[1.1, 0], [1.02, 0.5], [0.7, 0.95], [0.02, 1.15]], 31.2, 1.3, -11.8, fine ? 10 : 6, true).box(30.95, 31.45, 2.2, 5.6, -12.2, -11.8, "d");
    p.at(31.2, 1.3, -11.8, 0, () => { p.ink(C.ink, M.paint, { hollow: 0.8 }).face(-0.42, 0.42, 0.04, 0.6, 1.08); if (fine) fire(p, 0, 0.08, 1.12, 0.6, 0.4, 3); });
    if (fine) { woodpile(p, 27.6, 29.4, 0.06, -10.7, 0.9, 1, 4); for (const [x, c] of [[28, C.clay], [28.9, C.brass], [29.7, C.teal]] as const) p.ink(c).lathe([[0.26, 0], [0.36, 0.26], [0.2, 0.5], [0.26, 0.56]], x, 1.3, -11.8, 7, true); }
    for (const z of [-17, -21, -25]) { p.ink(TIMBER, M.plank).box(26.6, 34, 0, 0.42, z - 1.3, z + 1.3, "d"); p.ink(C.dark, M.earth).slab(26.75, 33.85, z - 1.15, z + 1.15, 0.44); }
  }

  /* ---- the edge of the hill ---- */
  /** Three steps of tea that go down towards the city, and a dark pool on a rough stone wall between them. */
  function edge() {
    pool(p, -14, 4, -37.4, -27.4, 0, d, { rim: STONE, tile: C.deep, over: "b", steps: "f", hue: 3 });
    for (const e of [-1, 1]) p.at(-5 + e * 9.7, 0, -34, (e * PI) / 2, () => rubble(p, -4.4, 4.4, -9, 0.1, [], 0, 2.4), p.ink(ROCK, M.crag));
    p.at(-5, 0, -37.5, PI, () => {
      p.ink(ROCK, M.crag); rubble(p, -9.7, 9.7, -9, 0.18, [], 0, 2.4); p.ink(STONE, M.block).box(-9.8, 9.8, -0.02, 0.17, 0, 0.24, "b");
      for (const x of [-5.8, 0, 5.8]) { if (near) p.ink(STONE, M.block).box(x - 1.3, x + 1.3, -0.4, 0.1, 0, 0.7, "bu"); fall(p, x - 0.9, x + 0.9, -3.7, 0.14, 0.66, d, 0.1); } p.shine(-5, -4, -39.6, 9, 0.55, 3);
      p.ink(ROCK, M.block).box(-8.6, 8.6, -4.6, -3.4, 1.9, 2.5, "bd").box(-8.6, -8, -4.6, -3.4, 0, 1.9, "bdf").box(8, 8.6, -4.6, -3.4, 0, 1.9, "bdf"); p.ink(WATER, M.water, { line: 1 }).slab(-8, 8, 0, 1.9, -3.7);
      if (fine) for (const [x, l] of [[-9, 2.6], [-3, 1.7], [2.8, 2.2], [8.8, 3]] as const) drape(p, x, 0.2, 0.05, 1.7, l, C.dark, round(x) + 20);
    });
    for (const [x0, x1] of [[-36, -14.8], [4.8, 36]] as const) for (let k = 0; k < 3; k++) {
      const y = -1.5 - k * 1.8, z = -30 - k * 3.3, m = (x0 + x1) / 2, L = (x1 - x0) / 2;
      p.at(m, 0, z, PI, () => { p.ink(ROCK, M.crag); rubble(p, -L, L, y, y + (k ? 1.86 : 1.56), [], 0, 2.4); }); p.ink(C.earth, M.earth).slab(x0, x1, z - 3.3, z, y);
      tea(x0 + 0.4, x1 - 0.4, y, z - 1.15, k * 2 + 1, TEA[(k + 1) % 3]!); if (near) tea(x0 + 0.4, x1 - 0.4, y, z - 2.85, k * 2 + 2, TEA[k]!);
    }
    for (const [x0, x1] of [[-36, -14.8], [4.8, 36]] as const) p.at((x0 + x1) / 2, 0, -39.9, PI, () => { p.ink(ROCK, M.crag); rubble(p, (x0 - x1) / 2, (x1 - x0) / 2, -11, -5, [], 0, 2.4); });
    if (!near) return;
    bar(-35.6, -29.6, -15, -29.6, 0, 1.1, "log"); bar(5, -29.6, 22.8, -29.6, 0, 1.1, "log"); bar(22.8, -29.5, 25.2, -29.5, 0.1, 0.9, "cross"); bar(25.2, -29.6, 35.6, -29.6, 0, 1.1, "log");
    p.ink(STONE, M.paving); spread(p, -16.6, 7, -27, -8.4, 0.05); spread(p, 2, 6.4, -8.4, -1.6, 0.05); for (const x of [-20, 9, 24]) p.shine(x, 0, -27.6, 8, 0.9, 1);
    for (const [i, x] of [-12.4, -9, 1.6].entries()) lounger(p, d, x, 0.05, -24, PI + (i - 1) * 0.08, C.cream, DARK, [C.crimson, C.mustard, C.leaf][i]!);
    sofas(p, d, out, -3.4, 0.05, -14.6, PI, { w: 5, sides: "both", cloth: C.cream, base: DARK, pillows: [C.teal, C.orange, C.crimson], table: "fire", people: 2, seed: 12 });
  }
  /** One row of tea bushes, clipped flat on top. The front looks at the city. */
  function tea(x0: number, x1: number, y: number, z: number, seed: number, green: string) {
    const n = max(1, round((x1 - x0) / (fine ? 2.5 : near ? 10 : 40))), at = (i: number) => { const b = near ? 0.2 * sin(i * 2.4 + seed) : 0; return [x0 + ((x1 - x0) * i) / n, y + 1.12 + b * 0.5, z - 0.62 - b] as const; };
    p.ink(green, M.leaf);
    for (let i = 0; i < n; i++) { const [a, A, u] = at(i), [b, B, v] = at(i + 1); p.quad(b, y, v, a, y, u, a, A - 0.4, u - 0.1, b, B - 0.4, v - 0.1).quad(b, B - 0.4, v - 0.1, a, A - 0.4, u - 0.1, a, A, u + 0.4, b, B, v + 0.4).quad(b, B, v + 0.4, a, A, u + 0.4, a, A - 0.2, z + 0.72, b, B - 0.2, z + 0.72); }
  }
  /** The tea house: a small steep roof on tall stilts, out over the tea. */
  function teaHouse() {
    const W = 3.1, h = 4.3;
    p.ink(TIMBER, M.plank).box(-W - 0.5, W + 0.5, -0.34, 0.06, -W - 0.5, W + 0.5, "d").box(-1.2, 1.2, -0.3, 0.05, W + 0.5, 6.9, "d"); if (near) p.ink(CEIL, M.lamp, { phase: 8, line: 1 }).slab(-W - 0.4, W + 0.4, -W - 0.4, W + 0.4, -0.36, true);
    for (const x of [-W, W]) for (const z of [-W, W]) { p.ink(DARK, M.plank).box(x - 0.24, x + 0.24, -11, -0.3, z - 0.24, z + 0.24, "ud"); post(x, z, h, 0.06, 0.2); }
    if (near) around(p, W, W, (l, z, i) => { p.ink(DARK).rod(-l, -7, z, l, -0.6, z, 0.12).rod(l, -7, z, -l, -0.6, z, 0.12); if (i) bar(-l, z, l, z, 0.06, 1.05, "cross"); }); if (near) for (const e of [-1, 1]) bar(e * 1.1, W + 0.5, e * 1.1, 6.6, 0.05, 1.05, "log");
    if (near) beams(W, W, h + 0.06); crown(W, W, h + 0.06, 1.4, 4.2, 51, 1.3); if (near) { cane(0, 3.4, 0, 2.6, 0.62); cafeTable(p, out, 0, 0, 0.06, d, 21, DARK, 3, 0.7); } else p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.8, 0.8, 2, 3.6, -0.8, 0.8, "ud");
  }
  function people() {
    for (const [x, y, z, yaw, k, pose, look] of [[-12, 0.46, 15, 0.4, 1, 0, "dupatta"], [-4.4, 0.05, 20.6, -2.4, 2, 7, "worker"], [16.6, 0.03, 9.6, -0.7, 3, 2, "kameez"], [15.4, 0.03, 8.6, 2.2, 4, 2, "office"], [7.6, 0.75, 17.4, 0.1, 5, 1, "elder"], [4.6, 0.07, 3.6, 0.5, 9, 8, "sadri"], [30.2, 0.06, -10.4, PI, 6, 7, "worker"], [14, -3.3, -33.95, 2.7, 7, 7, "dupatta"], [-26, -3.3, -33.95, 3.5, 8, 7, "braid"]] as const) person(p, out, x, y, z, yaw, k * 53 + 17, pose, look);
  }
};
