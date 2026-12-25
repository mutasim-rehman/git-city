import { C, M, PI, ball, box, ceil, circle, disc2, floor, follow, max, min, person, rnd, round, seen, sin, type Extras, type Level, type Press, type Pt, type V3 } from "../places/kit";

/** Tall panes with a furnished room behind them, plants in pots, and everything that is clipped: hedges, box balls, topiary. */
/* ---- rooms behind glass (villas) ---- */
export type RoomKind = "lounge" | "dining" | "bed" | "study" | "kitchen" | "bare";
export type RoomLook = {
  /** How far back the room goes. */ deep?: number;
  /** Paint of its walls. */ walls?: string;
  /** Paint of its floor. */ floor?: string;
  room?: RoomKind;
  /** Picks the furniture, its colours and who is at home. */ seed?: number;
  /** How many people are in, 0 to 2. */ people?: number;
  /** Lamp colour at night: 0 amber, 1 gold, 2 ember, 3 teal, 4 rose, 5 pale. */ hue?: number;
};
const CLOTHS = [C.crimson, C.teal, C.mustard, C.indigo, C.olive, C.rust, C.plum, C.deep], WALLS = [seen("#e6c79b"), seen("#d9b48a"), seen("#c9cdb0"), seen("#e2b592"), seen("#d8c6a6")];
/** Panes with these phases are lit every night. */
export const LIT_PANES = [31, 66, 101, 136, 171, 206, 241];
/** A framed picture on the wall behind it: a sun over hills, a sail or plain bands, picked by its number. */
export function picture(p: Press, x: number, y: number, z: number, w: number, h: number, n: number, frame = C.bark) {
  const a = CLOTHS[n % 8]!, b = CLOTHS[(n * 3 + 2) % 8]!, l = x - w / 2, t = y - h / 2;
  p.ink(frame).box(l - 0.1, l + w + 0.1, t - 0.1, t + h + 0.1, z, z + 0.08, "b");
  p.ink(C.cream).face(l, l + w, t, t + h, z + 0.1);
  p.ink(a, M.paint, { line: 1 });
  if (n % 3 === 0) { p.flat([[l, t], [l + w, t], [l + w, t + h * 0.4], [l + w * 0.62, t + h * 0.62], [l + w * 0.3, t + h * 0.34], [l, t + h * 0.52]], z + 0.12); p.ink(b, M.paint, { line: 1 }).flat(circle(l + w * 0.32, t + h * 0.72, min(w, h) * 0.13, 9), z + 0.12); }
  else if (n % 3 === 1) { p.flat([[l + w * 0.2, t + h * 0.24], [l + w * 0.8, t + h * 0.24], [l + w * 0.55, t + h * 0.9]], z + 0.12); p.ink(b, M.paint, { line: 1 }).face(l, l + w, t, t + h * 0.18, z + 0.12); }
  else { p.face(l, l + w * 0.4, t, t + h, z + 0.12); p.ink(b, M.paint, { line: 1 }).face(l + w * 0.55, l + w, t + h * 0.3, t + h * 0.75, z + 0.12); }
}
/** A pot with broad leaves, for rooms and terraces. It is drawn from every side. */
export function pottedPlant(p: Press, x: number, y: number, z: number, h: number, d: Level, pot = C.clay, leaf = C.dark, seed = 1) {
  const r = h * 0.17;
  p.ink(pot, M.plaster, { phase: 120 }).lathe([[r * 0.7, 0], [r, h * 0.24], [r * 1.08, h * 0.26], [r * 1.08, h * 0.3], [r * 0.8, h * 0.3], [0.02, h * 0.28]], x, y, z, d > 1 ? 9 : 5, d > 1);
  if (d < 2) return void p.ink(leaf, M.leaf).lathe([[r * 0.3, h * 0.3], [r * 1.9, h * 0.6], [r * 1.5, h * 0.88], [0.02, h]], x, y, z, 5, true);
  for (let i = 0; i < 9; i++) p.at(x, y, z, seed + i * 2.4, () => {
    const k = 0.7 + 0.3 * ((i * 0.618) % 1), out = h * 0.36 * k, top = h * (0.62 + 0.38 * k), w = h * 0.085, a: Pt = [h * 0.03, h * 0.28], b: Pt = [out * 0.55, top], c: Pt = [out * 1.25, top - h * 0.16 * k];
    p.ink(i % 3 ? leaf : C.leaf, M.paint, { line: 1 });
    // Each leaf rises, bends and hangs, with a face above and one below.
    p.quad(-w * 0.3, a[1], a[0], w * 0.3, a[1], a[0], w, b[1], b[0], -w, b[1], b[0]).quad(-w, b[1], b[0], w, b[1], b[0], 0, c[1], c[0], 0, c[1], c[0]);
    p.quad(w * 0.3, a[1], a[0], -w * 0.3, a[1], a[0], -w, b[1], b[0], w, b[1], b[0]).quad(w, b[1], b[0], -w, b[1], b[0], 0, c[1], c[0], 0, c[1], c[0]);
  });
}
/** A sofa that faces +z. Its back stands at z. */
export function sofa(p: Press, x: number, y: number, z: number, w: number, d: Level, paint: string, cushion: string) {
  p.ink(paint, M.cloth);
  if (d < 2) return void p.box(x - w / 2, x + w / 2, y, y + 0.62, z, z + 1.3, "db").box(x - w / 2, x + w / 2, y + 0.62, y + 1.35, z, z + 0.42, "db");
  p.box(x - w / 2, x + w / 2, y + 0.14, y + 0.46, z, z + 1.36, "b").box(x - w / 2, x + w / 2, y + 0.46, y + 1.36, z, z + 0.4, "db");
  for (const e of [-1, 1]) box(p, x + e * (w / 2 - 0.16), y + 0.46, z + 0.72, 0.32, 0.46, 1.28, "d");
  const n = max(1, round((w - 0.7) / 1.5)), q = (w - 0.7) / n;
  for (let i = 0; i < n; i++) p.box(x - w / 2 + 0.35 + i * q + 0.03, x - w / 2 + 0.35 + (i + 1) * q - 0.03, y + 0.46, y + 0.66, z + 0.4, z + 1.42, "db");
  p.ink(cushion, M.cloth); for (const e of n > 1 ? [-1, 1] : [1]) p.at(x + e * (w / 2 - 0.72), y + 0.66, z + 0.62, -e * 0.35, () => p.box(-0.34, 0.34, 0, 0.62, -0.12, 0.12, "d"));
}
/** A room to look into. The open side is at z and the room runs back from there. It has walls, a floor, a lit ceiling and furniture. */
export function inside(p: Press, out: Extras, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, o: RoomLook = {}) {
  const { deep = 4.4, seed = 1, people = 1, hue = seed % 3 === 1 ? 1 : 0, room = "lounge" } = o;
  // The world hangs the lamps of a square only once, so every level of detail must bring the same ones.
  for (let i = 0, n = max(1, round((x1 - x0) / 9)), w = (x1 - x0) / n; i < n; i++) p.shine(x0 + w * (i + 0.5), y0, z - deep * 0.55, max(5.4, min(8, w * 0.75)), 1.2, hue);
  if (!d) return;
  const fine = d > 1, w = x1 - x0, xm = (x0 + x1) / 2, h = y1 - y0, B = z - deep, W = w / 2, r = rnd(seed * 17 + 3);
  const walls = o.walls ?? WALLS[seed % 5]!, a = CLOTHS[(seed * 3) % 8]!, b = CLOTHS[(seed * 3 + 2) % 8]!, c = CLOTHS[(seed * 3 + 5) % 8]!;
  p.ink(walls, M.plaster, { phase: 121 }).face(x0, x1, y0, y1, B, undefined, [0.04, 0.14]);
  p.quad(x0, y0, z, x0, y0, B, x0, y1, B, x0, y1, z, undefined, [0.1, 0.22]).quad(x1, y0, B, x1, y0, z, x1, y1, z, x1, y1, B, undefined, [0.1, 0.22]);
  p.ink(o.floor ?? seen("#b9804e"), M.plank).slab(x0, x1, B, z, y0 + 0.02);
  // The ceiling keeps its own warm tone. A plain one would turn to ink.
  p.ink(seen("#b58d66"), M.lamp, { phase: 8, line: 1 }).slab(x0, x1, B, z, y1 - 0.02, true);
  if (room === "bare") return;
  p.at(xm, y0, B, 0, () => {
    const lampAt = (x: number, Z: number, H: number) => { p.ink(C.ink, M.iron, { line: 1 }).rod(x, 0, Z, x, H, Z, 0.035); if (fine) disc2(p, x, 0.03, Z, 0.26, 0.05, 8); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.4, H - 0.1], [0.24, H + 0.42], [0.02, H + 0.42]], x, 0, Z, fine ? 9 : 5, true); };
    const drop = (x: number, Z: number, H: number, paint: string) => { p.ink(C.ink, M.iron, { line: 1 }).rod(x, H, Z, x, h - 0.04, Z, 0.025); p.ink(paint).lathe([[0.36, H - 0.34], [0.2, H - 0.06], [0.05, H]], x, 0, Z, fine ? 9 : 5, true); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, H - 0.44], [0.24, H - 0.38], [0.3, H - 0.32]], x, 0, Z, fine ? 7 : 4, true); };
    const shelf = (x: number, s: number, H: number) => { p.ink(C.wood, M.room, { phase: (seed * 7) % 60, hollow: 0.06 }).face(x - s / 2, x + s / 2, 0.1, H, 0.34); p.ink(C.bark, M.plank).box(x - s / 2 - 0.1, x - s / 2, 0, H, 0, 0.42, "bdu").box(x + s / 2, x + s / 2 + 0.1, 0, H, 0, 0.42, "bdu").box(x - s / 2 - 0.1, x + s / 2 + 0.1, H, H + 0.12, 0, 0.46, "b"); };
    const e = seed % 2 ? 1 : -1, wide = w > 6.5;
    if (room === "lounge") {
      const S = min(4.6, w * 0.56), X = wide ? -e * w * 0.12 : 0;
      p.ink(a, M.cloth, { line: 1 }).slab(X - S * 0.62, X + S * 0.62, 0.9, min(deep - 0.4, 3.9), 0.05);
      if (fine) p.ink(C.cream, M.cloth, { line: 1 }).slab(X - S * 0.54, X + S * 0.54, 1.1, min(deep - 0.6, 3.7), 0.07).ink(a, M.cloth, { line: 1 }).slab(X - S * 0.48, X + S * 0.48, 1.26, min(deep - 0.76, 3.54), 0.09);
      sofa(p, X, 0, 0.14, S, d, b, c);
      lampAt(X + e * (S / 2 + 0.5), 0.7, 2.5);
      if (wide) shelf(e * (W - 1.5), 2.2, min(3.6, h - 0.6));
      picture(p, X, 2.6, 0, S * 0.5, 1.3, seed);
      if (!fine) return;
      p.ink(C.wood, M.plank).box(X - 0.85, X + 0.85, 0.36, 0.48, 2.2, 3.1, ""); for (const q of [-0.7, 0.7]) box(p, X + q, 0, 2.65, 0.1, 0.36, 0.6); p.ink(C.orange, M.goods, { phase: seed, line: 1 }).lathe([[0.12, 0.48], [0.3, 0.6], [0.02, 0.7]], X + 0.3, 0, 2.6, 8, true);
      pottedPlant(p, -e * (W - 0.6), 0, 0.8, 2.6, d, C.clay, C.dark, seed);
      if (people) person(p, out, wide ? e * (W - 2.4) : e * W * 0.5, 0.02, deep - 1.1, (r() - 0.5) * 0.8, seed * 31 + 7, [0, 3, 4, 2][seed % 4]!);
      if (people > 1) person(p, out, X - e * 0.7, 0.02, 0.85, 0.1, seed * 37 + 2, 1);
    } else if (room === "dining") {
      const S = min(6, w * 0.6);
      p.ink(C.wood, M.plank).box(-S / 2, S / 2, 1.04, 1.2, deep * 0.5 - 0.62, deep * 0.5 + 0.62, "");
      p.ink(C.bark).box(-S / 2 + 0.3, -S / 2 + 0.5, 0, 1.04, deep * 0.5 - 0.4, deep * 0.5 + 0.4, "ud").box(S / 2 - 0.5, S / 2 - 0.3, 0, 1.04, deep * 0.5 - 0.4, deep * 0.5 + 0.4, "ud");
      const n = max(2, floor(S / 1.3));
      for (let i = 0; i < n; i++) for (const q of fine ? [-1, 1] : [1]) { const X = -S / 2 + ((i + 0.5) * S) / n; p.ink(i % 2 ? a : b, M.cloth); box(p, X, 0.52, deep * 0.5 + q * 1.05, 0.62, 0.12, 0.6, ""); box(p, X, 0.6, deep * 0.5 + q * 1.32, 0.62, 0.86, 0.1); if (fine) { p.ink(C.bark, M.paint, { line: 1 }); box(p, X, 0, deep * 0.5 + q * 1.05, 0.1, 0.52, 0.1); } if (people && fine && q < 0 && (i === 0 || (people > 1 && i === n - 1))) person(p, out, X, 0.02, deep * 0.5 - 1.05, 0, seed * 41 + i * 3, 1); }
      for (let i = 0; i < 3; i++) if (fine || i === 1) drop((i - 1) * S * 0.32, deep * 0.5, h - min(1.7, h * 0.36), c);
      p.ink(C.wood, M.plank).box(-W * 0.55, W * 0.55, 0.1, 1.2, 0, 0.6, "b"); picture(p, 0, 2.5, 0, min(3.4, w * 0.4), 1.4, seed + 1);
      if (fine) { pottedPlant(p, W - 0.6, 0, 0.8, 2.5, d, C.cream, C.dark, seed); for (let i = 0; i < 3; i++) p.ink([C.brass, C.teal, C.clay][i]!).lathe([[0.12, 1.2], [0.2, 1.36], [0.08, 1.6], [0.1, 1.7]], -W * 0.4 + i * W * 0.4, 0, 0.3, 7, true); p.ink(C.leaf, M.leaf); ball(p, 0, 1.44, deep * 0.5, 0.26, 0.24, 7); }
    } else if (room === "bed") {
      const S = min(3.6, w * 0.5);
      p.ink(C.wood, M.plank).box(-S / 2 - 0.3, S / 2 + 0.3, 0, 1.9, 0, 0.16, "db");
      p.ink(C.white, M.cloth).box(-S / 2, S / 2, 0.24, 0.72, 0.16, 3.2, "db"); p.ink(a, M.cloth).box(-S / 2 - 0.06, S / 2 + 0.06, 0.3, 0.8, 1.5, 3.26, "db");
      for (const q of [-1, 1]) { if (fine) { p.ink(C.cream, M.cloth); box(p, q * S * 0.24, 0.72, 0.6, S * 0.4, 0.26, 0.6); } p.ink(C.wood, M.plank); box(p, q * (S / 2 + 0.7), 0, 0.4, 0.7, 0.66, 0.6); p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.26, 0.9], [0.18, 1.3], [0.02, 1.3]], q * (S / 2 + 0.7), 0, 0.4, fine ? 8 : 5, true); }
      picture(p, 0, 2.8, 0, S * 0.5, 1.1, seed + 2);
      if (fine) { pottedPlant(p, e * (W - 0.6), 0, 0.9, 2.3, d, C.teal, C.dark, seed); if (people) person(p, out, -e * (W - 1), 0.02, deep - 1.2, e * 0.4, seed * 43, 0); }
    } else if (room === "study") {
      const S = min(4.2, w * 0.55);
      shelf(0, w * 0.86, min(3.7, h - 0.4));
      p.ink(C.wood, M.plank).box(-S / 2, S / 2, 1.1, 1.24, 1.9, 3.1, ""); p.ink(C.bark); for (const q of [-1, 1]) box(p, q * (S / 2 - 0.2), 0, 2.5, 0.14, 1.1, 1);
      for (const q of w > 5 ? [-1, 1] : [0]) { p.ink(C.ink).box(q * 0.95 - 0.8, q * 0.95 + 0.8, 1.46, 2.4, 2.78, 2.86, ""); p.ink([C.teal, C.amber, C.leaf][(seed + q + 1) % 3]!, M.lamp, { phase: 8, line: 1 }); p.at(q * 0.95, 0, 2.77, PI, () => p.face(-0.72, 0.72, 1.54, 2.32, 0)); }
      lampAt(e * (W - 0.8), 1.4, 2.7);
      if (fine) { pottedPlant(p, -e * (W - 0.7), 0, 1.4, 2.4, d, C.rust, C.dark, seed); if (people) person(p, out, 0, 0.02, 1.3, 0, seed * 47, 1); if (people > 1) person(p, out, e * W * 0.5, 0.02, deep - 1, -e * 0.7, seed * 53, 4); }
    } else {
      // A kitchen: cupboards at the back, an island with stools and lamps over it.
      p.ink(a, M.plank).box(-W + 0.1, W - 0.1, 0.1, 1.2, 0, 0.9, "bd"); p.ink(C.cream).box(-W + 0.1, W - 0.1, 1.2, 1.32, 0, 0.96, "bd"); p.ink(C.white, M.block).face(-W + 0.1, W - 0.1, 1.32, 2.3, 0.02);
      p.ink(a, M.plank).box(-W + 0.1, -W * 0.25, 2.3, 3.5, 0, 0.6, "b").box(W * 0.25, W - 0.1, 2.3, 3.5, 0, 0.6, "b"); p.ink(C.steel).box(-W * 0.18, W * 0.18, 2.3, h - 0.05, 0, 0.6, "bu");
      const S = min(4.4, w * 0.55);
      p.ink(b, M.plank).box(-S / 2, S / 2, 0, 1.12, deep * 0.56 - 0.5, deep * 0.56 + 0.5, "d"); p.ink(C.white).box(-S / 2 - 0.14, S / 2 + 0.14, 1.12, 1.24, deep * 0.56 - 0.62, deep * 0.56 + 0.7, "");
      for (let i = 0; i < 3; i++) if (fine || i === 1) drop((i - 1) * S * 0.33, deep * 0.56, h - min(1.6, h * 0.34), c);
      if (!fine) return;
      for (let i = 0; i < 3; i++) { p.ink(C.bark, M.paint, { line: 1 }).rod((i - 1) * S * 0.3, 0, deep * 0.56 + 1.1, (i - 1) * S * 0.3, 0.8, deep * 0.56 + 1.1, 0.05); p.ink(c); disc2(p, (i - 1) * S * 0.3, 0.8, deep * 0.56 + 1.1, 0.28, 0.1, 8); }
      p.ink(C.orange, M.goods, { phase: seed, line: 1 }).lathe([[0.16, 1.24], [0.36, 1.38], [0.02, 1.54]], S * 0.28, 0, deep * 0.56, 8, true);
      for (let i = 0; i < 4; i++) p.ink([C.brass, C.clay, C.red, C.teal][i]!, M.paint, { line: 1 }).lathe([[0.12, 1.32], [0.14, 1.6], [0.06, 1.7]], -W * 0.7 + i * W * 0.42, 0, 0.45, 7, true);
      if (people) person(p, out, -S * 0.2, 0.02, deep * 0.56 - 1.1, 0, seed * 59, 7);
      if (people > 1) person(p, out, S * 0.42 + 0.6, 0.02, deep * 0.56 + 1, -2.4, seed * 61, 2);
    }
  });
}
export type GlassLook = RoomLook & {
  /** Paint of the frames. */ frame?: string;
  /** Panes side by side. Left out, they come about 2.7 wide. */ cols?: number;
  /** Height of a cross bar above the floor. Above it the panes show the sky by day and glow at night. 0 leaves it out. */ bar?: number;
  /** Curtains drawn back at both ends. */ curtain?: string;
  /** Slanted strokes of light on some panes. */ shine?: boolean;
  /** Leave out the pool of light on the ground in front. */ dark?: boolean;
};
/**
 * A wall of tall panes from x0 to x1 and y0 to y1 that faces +z, with a furnished room behind it.
 * Close by you look into the room; far away it is one sheet of lit glass. Leave the space behind it
 * free as far as `deep`, and draw your own wall round it.
 */
export function glassWall(p: Press, out: Extras, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, o: GlassLook = {}) {
  inside(p, out, x0, x1, y0, y1, z - 0.12, d, o);
  const w = x1 - x0, h = y1 - y0, { frame = seen("#3a2f2c"), cols = max(1, round(w / 2.7)), seed = 1, hue = seed % 3 === 1 ? 1 : 0, bar = h > 4.3 ? 3.4 : 0, shine = true } = o, phase = LIT_PANES[seed % 7]!, X = (i: number) => x0 + (w * i) / cols;
  if (!o.dark) p.shine((x0 + x1) / 2, y0, z + 1.8, max(5, min(9, w * 0.6)), 0.8, hue);
  if (!d) return void p.ink(frame, M.glass, { phase }).quad(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z, [0, 0, cols, 0, cols, max(1, round(h / 2.4)), 0, max(1, round(h / 2.4))]);
  const top = bar ? y0 + bar : y1;
  if (bar) p.ink(frame, M.glass, { phase }).quad(x0, top, z, x1, top, z, x1, y1, z, x0, y1, z, [0, 0, cols, 0, cols, 1, 0, 1]);
  p.ink(frame).box(x0, x1, y0, y0 + 0.12, z - 0.12, z + 0.08, "blr").box(x0, x1, y1 - 0.14, y1, z - 0.12, z + 0.1, "blr");
  if (bar) p.box(x0, x1, top - 0.07, top + 0.07, z - 0.1, z + 0.08, "blr");
  for (let i = 0; i <= cols; i++) { const t = i && i < cols ? 0.05 : 0.08, x = min(max(X(i), x0 + t), x1 - t); p.box(x - t, x + t, y0 + 0.12, y1 - 0.14, z - 0.12, z + 0.07, "bud"); }
  if (o.curtain) for (const e of [0, 1]) { const s = min(0.9, w * 0.1), l = e ? x1 - s - 0.06 : x0 + 0.06; p.ink(o.curtain, M.cloth); for (let i = 0; i < (d > 1 ? 4 : 1); i++) { const n = d > 1 ? 4 : 1, u = l + (s * i) / n, v = l + (s * (i + 1)) / n; p.quad(u, y0 + 0.05, z - 0.42 + (i % 2) * 0.12, v, y0 + 0.05, z - 0.42 + ((i + 1) % 2) * 0.12, v, y1 - 0.16, z - 0.42 + ((i + 1) % 2) * 0.12, u, y1 - 0.16, z - 0.42 + (i % 2) * 0.12); } }
  if (d < 2 || !shine) return;
  p.ink(seen("#cfe0dc"), M.paint, { line: 0 });
  for (let i = 0; i < cols; i++) if ((i * 5 + seed) % 3 === 0) { const l = X(i) + 0.12, q = w / cols - 0.24, H = top - y0 - 0.4, a = min(q * 0.55, H * 0.5), Y = y0 + 0.3 + H * 0.3; for (const [s, t] of [[0, 0.16], [0.3, 0.06]] as const) p.quad(l + s, Y, z - 0.03, l + s + t, Y, z - 0.03, l + s + t + a, Y + H * 0.62, z - 0.03, l + s + a, Y + H * 0.62, z - 0.03); }
}

/* ---- beams and boulders (villas) ---- */
/**
 * A square timber from a to b. `u` and `v` point from its middle line to two of its sides, so it may lean and turn any way
 * you like. It takes the paint and the material you chose before. Long ones are cut in two for the bent city.
 */
export function timber(p: Press, a: V3, b: V3, u: V3, v: V3, ends = true) {
  const D: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], turn = (D[1] * u[2] - D[2] * u[1]) * v[0] + (D[2] * u[0] - D[0] * u[2]) * v[1] + (D[0] * u[1] - D[1] * u[0]) * v[2], V: V3 = turn < 0 ? [-v[0], -v[1], -v[2]] : v;
  const n = max(1, ceil(Math.hypot(...D) / 17)), at = (k: number, i: number, j: number): V3 => [a[0] + (D[0] * k) / n + u[0] * i + V[0] * j, a[1] + (D[1] * k) / n + u[1] * i + V[1] * j, a[2] + (D[2] * k) / n + u[2] * i + V[2] * j];
  for (let k = 0; k < n; k++) p.quad(...at(k, 1, 1), ...at(k + 1, 1, 1), ...at(k + 1, 1, -1), ...at(k, 1, -1)).quad(...at(k, -1, -1), ...at(k + 1, -1, -1), ...at(k + 1, -1, 1), ...at(k, -1, 1)).quad(...at(k, -1, 1), ...at(k + 1, -1, 1), ...at(k + 1, 1, 1), ...at(k, 1, 1)).quad(...at(k + 1, -1, -1), ...at(k, -1, -1), ...at(k, 1, -1), ...at(k + 1, 1, -1));
  if (ends) p.quad(...at(n, -1, 1), ...at(n, -1, -1), ...at(n, 1, -1), ...at(n, 1, 1)).quad(...at(0, -1, -1), ...at(0, -1, 1), ...at(0, 1, 1), ...at(0, 1, -1));
  return p;
}
/** A boulder half sunk in the ground, no two alike. `moss` is how much of its top is green, from 0 to 1. */
export function boulder(p: Press, x: number, y: number, z: number, r: number, h: number, d: Level, seed = 1, moss = 0.4, green = C.leaf, stone = C.stone) {
  const q = rnd(seed * 13 + 7), n = d > 1 ? 7 : 5, wide = Array.from({ length: n }, () => 0.78 + 0.4 * q()), turn = q() * 6, lean = (q() - 0.5) * r * 0.4;
  const ring = (k: number, Y: number, s: number): V3[] => wide.map((w, i) => { const a = turn + (i / n) * 2 * PI; return [x + sin(a) * r * k * w + s, y + Y * (0.86 + 0.28 * (w - 0.78)), z + Math.cos(a) * r * k * (1.7 - w * 0.75)]; });
  const a = ring(1, 0, 0).map(([u, , w]): V3 => [u, y - 0.2, w]), b = ring(1.02, h * 0.5, lean * 0.3), c = ring(0.62, h, lean), top: V3 = [x + lean, y + h * 1.06, z];
  const bare = () => p.ink(stone, M.crag, { phase: (seed * 37) % 256 });
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; bare().quad(...a[i]!, ...a[j]!, ...b[j]!, ...b[i]!).quad(...b[i]!, ...b[j]!, ...c[j]!, ...c[i]!); (q() < moss ? p.ink(green, M.lawn, { line: 1 }) : p).quad(...c[i]!, ...c[j]!, ...top, ...top); }
}

/* ---- clipped green (villas) ---- */
/** A ball of clipped box that sits on the ground. */
export function boxBall(p: Press, x: number, y: number, z: number, r: number, d: Level, paint = C.dark) {
  p.ink(paint, M.leaf).lathe(d > 1 ? [[r * 0.62, 0], [r * 0.93, r * 0.36], [r, r * 0.82], [r * 0.86, r * 1.34], [r * 0.5, r * 1.7], [0.02, r * 1.82]] : [[r * 0.7, 0], [r, r * 0.8], [r * 0.6, r * 1.6], [0.02, r * 1.8]], x, y, z, d > 1 ? 11 : d ? 6 : 4, true);
}
/** A clipped tree in the shape of a cone, a spiral, three balls or a drum on a stem. */
export function topiary(p: Press, x: number, y: number, z: number, h: number, d: Level, kind: "cone" | "tiers" | "stem" | "drum" = "cone", paint = C.dark) {
  const n = d > 1 ? 11 : d ? 6 : 4;
  if (kind !== "cone" && d) p.ink(C.bark, M.plank).lathe([[h * 0.03, 0], [h * 0.025, h * 0.7]], x, y, z, 5, true);
  p.ink(paint, M.leaf);
  if (kind === "cone") p.lathe([[h * 0.16, 0], [h * 0.2, h * 0.1], [h * 0.15, h * 0.4], [h * 0.08, h * 0.74], [0.02, h]], x, y, z, n, true);
  else if (kind === "stem") p.lathe([[0.02, h * 0.5], [h * 0.17, h * 0.58], [h * 0.23, h * 0.76], [h * 0.16, h * 0.93], [0.02, h]], x, y, z, n, true);
  else if (kind === "drum") p.lathe([[h * 0.24, h * 0.5], [h * 0.25, h * 0.92], [h * 0.22, h], [0.02, h]], x, y, z, n, true).lathe([[0.02, h * 0.49], [h * 0.24, h * 0.5]], x, y, z, n, false);
  else for (const [a, r] of [[0.16, 0.17], [0.5, 0.13], [0.82, 0.09]] as const) p.lathe([[0.02, (a - r) * h], [r * h * 0.86, (a - r * 0.55) * h], [r * h, a * h], [r * h * 0.7, (a + r * 0.7) * h], [0.02, (a + r) * h]], x, y, z, n, true);
}
export type HedgeLook = {
  paint?: string;
  /** Box balls at both ends and at each bend: their radius. */ balls?: number;
  /** Small flowers on top, in these colours. */ bloom?: string[];
  /** Covers the whole crest with flowers in one colour. This costs nothing. */ crest?: string;
  /** Height of the ground under it. */ y?: number;
};
/** A clipped hedge along a line of points [x, z] on the ground. Its top and sides waver a little, as cut by hand. */
export function hedge(p: Press, path: Pt[], w: number, h: number, d: Level, o: HedgeLook = {}) {
  const { paint = C.dark, y = 0 } = o;
  p.at(0, y, 0, 0, () => {
    follow(p, path, (l, i, from) => {
      p.ink(paint, M.leaf);
      const first = i === 0, last = i === path.length - 2, L = l / 2 + (last ? 0 : w * 0.18), S = -l / 2 - (first ? 0 : w * 0.18), n = d > 1 ? max(1, ceil((L - S) / 1.7)) : max(1, ceil((L - S) / 9)), W = w / 2, c = min(0.22, h * 0.2);
      if (!d) return void p.box(S, L, 0, h, -W, W, "d");
      const at = (k: number) => { const t = from + S + ((L - S) * k) / n, e = d > 1 ? 1 : 0; return [S + ((L - S) * k) / n, h + e * 0.07 * sin(t * 1.9) + e * 0.04 * sin(t * 4.3 + 1), W + e * 0.05 * sin(t * 2.7 + 2)] as const; };
      for (let k = 0; k < n; k++) {
        const [a, A, u] = at(k), [b, B, v] = at(k + 1);
        p.ink(paint, M.leaf).quad(a, 0, u, b, 0, v, b, B - c, v, a, A - c, u).quad(b, 0, -v, a, 0, -u, a, A - c, -u, b, B - c, -v);
        if (o.crest) p.ink(o.crest, M.bloom, { line: 1 });
        p.quad(a, A - c, u, b, B - c, v, b, B, v - c, a, A, u - c).quad(b, B - c, -v, a, A - c, -u, a, A, c - u, b, B, c - v);
        p.quad(a, A, u - c, b, B, v - c, b, B, c - v, a, A, c - u);
      }
      const [a, A, u] = at(0), [b, B, v] = at(n);
      p.ink(paint, M.leaf);
      if (first) p.quad(a, 0, -u, a, 0, u, a, A - c, u, a, A - c, -u).quad(a, A - c, -u, a, A - c, u, a, A, u - c, a, A, c - u);
      if (last) p.quad(b, 0, v, b, 0, -v, b, B - c, -v, b, B - c, v).quad(b, B - c, v, b, B - c, -v, b, B, c - v, b, B, v - c);
      if (d > 1 && o.bloom) for (let k = 0, m = min(26, round(l * 1.6)); k < m; k++) p.ink(o.bloom[k % o.bloom.length]!, M.paint, { line: 1 }).lathe([[0.02, -0.08], [0.16, 0.05], [0.02, 0.13]], S + (L - S) * ((k * 0.618) % 1), h + 0.03, W * 0.8 * (((k * 0.381) % 1) * 2 - 1), 5, false);
    });
    if (o.balls) for (const [x, z] of path) boxBall(p, x, 0, z, o.balls, d, paint);
  });
}

