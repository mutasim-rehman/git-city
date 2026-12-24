import { C, M, PI, arc, box, circle, cos, person, rail, seen, sin, slabOf, spread, tube, type Draw, type Pt, type V3 } from "../places/kit";
import { boulder, garage, gateway, glassWall, lounger, pool, skirt, sofas } from "./kit";

/**
 * The Observatory: the home of someone who builds small clever machines. A drum of raw
 * concrete carries a steel dome with an open slit, and a telescope looks out of it. A stair
 * climbs round the drum to a gallery. A long flat roof with rounded ends covers a workshop
 * full of screens and the garage. Behind it a round terrace on one stem is a sundial.
 */
const RAW = seen("#cdb591"), DARK = seen("#a08a6c"), PALE = seen("#e6d2a8"), DOME = seen("#efe0ba"), STEEL = seen("#5b6a72"), INK = seen("#2c3a4e"), NIGHT = seen("#2a2f5a"), ORANGE = seen("#e0692f"), RUST = seen("#a9502f"), BRASS = seen("#dba343"), WALNUT = seen("#80502f"), GRAVEL = seen("#dcc29a"), GRASS = seen("#87903e"), PAVE = seen("#cdb794"), SUN = seen("#24476e"), CYAN = seen("#7fe0cf"), LIME = seen("#c3dd6a");
/** The drum: middle, radius, height of its gallery. The dome turns its slit this way. */
const X = -9, Z = -5.4, R = 7.5, TOP = 13.2, SLIT = 0.36;
/** The sundial terrace. */
const DIAL = { x: 8.6, z: -22.4, r: 7.4, y: 0.36 };

export const observatory: Draw = (p, _high, d, out) => {
  const near = d > 0, fine = d > 1;
  grounds();
  p.at(X, 0, Z, 0, () => { drum(); stair(); p.at(0, TOP + 0.2, 0, SLIT, dome); });
  workshop();
  dial();
  mast(21.4, -17.2, 20, 0); mast(17.4, -17.6, 12.5, 1);
  gateway(p, out, d, { x: 14, z: 18.7, name: "home_observatory", style: "plate", left: -24, right: 24, wall: RAW, trim: PALE, metal: RUST, cap: "slab", h: 4.6, low: 1, hue: 1 });
  skirt(p, d, { w: 24, dep: 20, sides: ["back"], stone: DARK, trim: PALE, green: C.dark, arches: false, every: 8, seed: 9 });
  const level = pool(p, -21.4, -4.6, -19.4, -15.6, 0.05, d, { rim: PALE, tile: seen("#2f7f86"), over: "b", steps: "l", hue: 3 }); void level;
  panels();
  if (!near) return;
  garden();
  if (fine) people();

  function grounds() {
    p.ink(GRASS, M.lawn); spread(p, -24, 24, -20, 20, 0.02);
    p.ink(PAVE, M.paving).slab(10, 18, 8.4, 20, 0.05); spread(p, 2.6, 23.4, -3, 8.4, 0.05); p.slab(-24, 23.6, -19.9, -14, 0.045);
    if (!near) return;
    p.ink(GRAVEL, M.earth).slab(-7.2, 2.6, 2.6, 7.4, 0.045).slab(-24, -9.6, 1.8, 17.8, 0.04);
    p.ink(PALE, M.block).box(-9.6, -9.3, 0, 0.16, 4, 17.8, "db").box(9.7, 10, 0, 0.16, 8.4, 17.6, "db").box(18, 18.3, 0, 0.16, 8.4, 17.6, "db");
    // Slabs that lead to the front door like steps through sand.
    p.ink(PAVE, M.block); for (let i = 0; i < 4; i++) p.box(-6.2 + i * 2.2, -4.4 + i * 2.2, 0, 0.12, 3.4 + i * 0.12, 5.8 + i * 0.12, "db");
  }

  /* ---- the drum ---- */
  function drum() {
    const n = fine ? 20 : near ? 14 : 9;
    p.ink(RAW, M.paint, { line: 1 }).lathe(near ? [[R + 0.75, 0], [R + 0.7, 0.5], [R, 1.5], [R, TOP - 1.1], [R + 0.3, TOP - 0.7], [R + 1.5, TOP - 0.35]] : [[R, 0], [R, TOP - 0.8], [R + 1.5, TOP - 0.3]], 0, 0, 0, n, false);
    p.ink(PALE, M.block).lathe([[R + 1.6, TOP - 0.35], [R + 1.6, TOP], [R - 0.6, TOP + 0.02]], 0, 0, 0, n, false);
    if (!near) { p.ink(INK, M.glass, { phase: 31 }); for (const [a, y] of [[0.35, 8.4], [-0.6, 7], [-2.2, 10.2], [2.9, 6.4], [-1.4, 4]] as const) p.at(0, 0, 0, a, () => p.flat(circle(0, y, 1.3, 6), R + 0.1)); p.shine(3, 0, R + 3, 9, 1.1, 1); p.shine(-R - 2, 0, 0, 9, 1, 0); return; }
    // Joints of the formwork, and the marks of its ties.
    p.ink(DARK, M.paint, { line: 0 }); for (const y of [4.4, 7.3, 10.2]) p.lathe([[R + 0.03, y], [R + 0.03, y + 0.09]], 0, 0, 0, n, false);
    if (fine) for (let k = 0; k < n; k++) p.at(0, 0, 0, ((k + 0.5) * 2 * PI) / n, () => { for (const y of [2.9, 5.8, 8.8]) if ((k + y * 10) % 3 > 0.5) p.face(-0.62, -0.46, y, y + 0.16, R * cos(PI / n) + 0.02).face(0.46, 0.62, y, y + 0.16, R * cos(PI / n) + 0.02); });
    // Round windows, clear of the stair.
    ([[0.34, 8.7, 1.5, 31], [-0.5, 7.4, 1, 66], [1.16, 9, 1.15, 101], [-1.2, 8.6, 1.25, 136], [-2, 2.7, 1.15, 171], [-2.05, 10.9, 0.95, 12], [-2.75, 4.9, 1.35, 206], [3, 6.8, 1.1, 31], [2.5, 9.6, 1.2, 241]] as const).forEach(([a, y, r, phase], i) => { if (fine || i !== 5) port(a, y, r, phase); });
    // The way in: a ring of concrete and a round door of walnut that turns on a pin.
    p.at(0, 0, 0, 0.34, () => {
      const n2 = fine ? 18 : 10, cy = 2.25;
      p.ink(PALE, M.block).plate(circle(0, cy, 2.75, n2), R - 0.8, R + 1.1); p.ink(INK, M.paint, { hollow: 0.25 }).flat(circle(0, cy, 2.35, n2), R + 1.13); p.ink(ORANGE).flat(circle(0, cy, 2.12, n2), R + 1.16);
      p.ink(WALNUT, M.plank).flat(circle(0, cy, 1.98, n2), R + 1.19); p.ink(C.glow, M.lamp, { phase: 8, line: 1 }).flat([[0.5, 0.75], [0.86, 0.95], [0.86, 3.6], [0.5, 3.8]], R + 1.22); p.ink(BRASS, M.iron).box(-0.72, -0.6, 1.4, 3.2, R + 1.2, R + 1.36, "b");
      p.ink(PALE, M.block).box(-2.2, 2.2, 0, 0.24, R + 0.6, R + 2.8, "db").box(-2.6, 2.6, 0, 0.12, R + 2.8, R + 3.6, "db");
      for (const e of [-1, 1]) { p.ink(C.glow, M.lamp, { phase: 9 }).box(e * 3.2 - 0.12, e * 3.2 + 0.12, 1.4, 2.7, R + 0.1, R + 0.3, "b"); p.shine(e * 3.2, 0, R + 1.2, 7, 1, 1); }
      p.shine(0, 0, R + 4, 9, 1.1, 1);
    });
    for (const a of [-0.9, -1.9, -2.9, 2.6]) p.shine(sin(a) * (R + 1.2), a === 2.6 ? 5.4 : 0, cos(a) * (R + 1.2), 9, 1.2, a === -1.9 ? 1 : 0);
  }
  function port(a: number, y: number, r: number, phase: number) {
    p.at(0, y, 0, a, () => {
      const n = fine ? 14 : 8, z = R + 0.16;
      p.ink(PALE, M.block).plate(circle(0, 0, r + 0.3, n), R - 0.5, z); p.ink(ORANGE).flat(circle(0, 0, r + 0.08, n), z + 0.03); const o = circle(0, 0, r, n);
      p.ink(INK, M.glass, { phase }); for (let i = 0; i < n; i++) { const [q, s] = o[i]!, [u, v] = o[(i + 1) % n]!, U = (t: number) => t / r + 1; p.quad(q, s, z + 0.05, u, v, z + 0.05, 0, 0, z + 0.05, 0, 0, z + 0.05, [U(q), U(s), U(u), U(v), 1, 1, 1, 1]); }
      if (fine) p.ink(INK, M.iron).box(-0.05, 0.05, -r, r, z + 0.05, z + 0.12, "bud").box(-r, r, -0.05, 0.05, z + 0.05, z + 0.12, "blr");
    });
  }
  /** Steps that stand out from the drum, half a turn up to the gallery. */
  function stair() {
    const n = fine ? 42 : near ? 21 : 9, a0 = -0.42, sweep = -3.3, at = (i: number, r: number, y: number): V3 => { const a = a0 + (sweep * i) / n; return [sin(a) * r, y, cos(a) * r]; }, rise = TOP / n, out2 = R + 1.55;
    for (let i = 0; i < n; i++) {
      const y = (i + 1) * rise, t = near ? 0.2 : rise;
      p.ink(PALE, M.block).quad(...at(i + 1, R - 0.1, y), ...at(i + 1, out2, y), ...at(i, out2, y), ...at(i, R - 0.1, y)).quad(...at(i + 1, out2, y - t), ...at(i, out2, y - t), ...at(i, out2, y), ...at(i + 1, out2, y)).quad(...at(i, out2, y - t), ...at(i, R - 0.1, y - t), ...at(i, R - 0.1, y), ...at(i, out2, y));
      if (!near) continue;
      p.ink(DARK).quad(...at(i, R - 0.1, y - t), ...at(i, out2, y - t), ...at(i + 1, out2, y - t), ...at(i + 1, R - 0.1, y - t));
      const A = at(i, out2 - 0.08, y - rise + 1.05), B = at(i + 1, out2 - 0.08, y + 1.05), up = (v: V3): V3 => [v[0], v[1] + 0.12, v[2]];
      p.ink(ORANGE).quad(...B, ...A, ...up(A), ...up(B)).quad(...A, ...B, ...up(B), ...up(A)); if (fine) p.ink(STEEL, M.iron, { line: 1 }).rod(...at(i + 0.5, out2 - 0.08, y), ...at(i + 0.5, out2 - 0.08, y + 0.6), 0.03);
      if (i % (fine ? 6 : 5) === 3) p.ink(C.glow, M.lamp, { phase: 8, line: 0 }).quad(...at(i + 1, out2 + 0.02, y - t + 0.05), ...at(i, out2 + 0.02, y - t + 0.05), ...at(i, out2 + 0.02, y - 0.05), ...at(i + 1, out2 + 0.02, y - 0.05));
    }
    if (!near) return void p.ink(STEEL, M.slat).lathe([[R + 1.5, TOP], [R + 1.5, TOP + 1]], 0, 0, 0, 9, false);
    // The rail of the gallery is open where the stair arrives.
    const ring = arc(0, 0, R + 1.45, a0 + sweep + 2 * PI + 0.02, a0 + sweep + 0.26, fine ? 18 : 10);
    for (let i = 1; i < ring.length; i++) rail(p, ...ring[i]!, ...ring[i - 1]!, TOP, 1.1, STEEL, d, fine ? "log" : "jali");
  }
  /** Two half shells of steel with a gap between them. The shutter is rolled back over the top. */
  function dome() {
    const H = 7.1, gap = 1.55, xs = fine ? [gap, 3.3, 5, 6.2, H] : near ? [gap, 4.1, 6.2, H] : [gap, 5.2, H], n = fine ? 12 : near ? 8 : 5, base = 0.9, open = 0.6 * PI;
    const at = (x: number, t: number, k = 1): V3 => { const r = Math.sqrt(Math.max(0, H * H - x * x)) * k; return [x, base + sin(t) * r, cos(t) * r]; };
    p.ink(STEEL).lathe([[H + 0.24, 0], [H + 0.24, 0.5], [H + 0.05, 0.62], [H + 0.05, base + 0.05]], 0, 0, 0, fine ? 20 : 12, false);
    for (const e of [-1, 1]) for (let i = 1; i < xs.length; i++) for (let j = 0; j < n; j++) {
      const a = (j * PI) / n, b = ((j + 1) * PI) / n, q = [at(e * xs[i - 1]!, a), at(e * xs[i]!, a), at(e * xs[i]!, b), at(e * xs[i - 1]!, b)] as const, s = e > 0 ? q : ([q[1], q[0], q[3], q[2]] as const);
      p.ink(DOME, M.paint, { line: 1 }).quad(...s[0], ...s[1], ...s[2], ...s[3]);
    }
    if (near) for (const e of [-1, 1]) for (let j = 0; j < 6; j++) {
      // The inside, dark blue, seen through the slit.
      const a = (j * PI) / 6, b = ((j + 1) * PI) / 6, q = [at(e * gap, a, 0.97), at(e * 6.6, a, 0.94), at(e * 6.6, b, 0.94), at(e * gap, b, 0.97)] as const, s = e > 0 ? q : ([q[1], q[0], q[3], q[2]] as const);
      p.ink(NIGHT, M.paint, { line: 1, glow: 0.22 }).quad(...s[1], ...s[0], ...s[3], ...s[2]);
    }
    const strip = (from: number, to: number, w: number, k: number, m: number) => { for (let j = 0; j < m; j++) { const a = from + ((to - from) * j) / m, b = from + ((to - from) * (j + 1)) / m, A = at(gap, a, k), B = at(gap, b, k); p.quad(-w, A[1], A[2], w, A[1], A[2], w, B[1], B[2], -w, B[1], B[2]); } };
    p.ink(DOME); strip(open - 0.1, PI, gap + 0.02, 1.01, near ? 5 : 3); p.ink(ORANGE); strip(open, open + 0.72, gap + 0.24, 1.06, 3);
    if (!near) return void p.ink(NIGHT, M.paint, { glow: 0.5 }).quad(-gap, base, H * 0.96, gap, base, H * 0.96, gap, base + 5.4, 3.6, -gap, base + 5.4, 3.6);
    // Rails of the shutter along both edges of the slit.
    p.ink(STEEL); const m = fine ? 12 : 7; for (const e of [-1, 1]) for (let j = 0; j < m; j++) { const a = at(e * (gap + 0.1), (j * PI) / m, 1.03), b = at(e * (gap + 0.1), ((j + 1) * PI) / m, 1.03); p.rod(...a, ...b, 0.17); }
    p.ink(NIGHT, M.paint, { hollow: 0.35 }).lathe([[H - 0.3, base - 0.1], [0.02, base - 0.08]], 0, 0, 0, 10, false);
    // The telescope: a brass-ringed tube on a fork.
    const pitch = 0.86, along = (s: number, u = 0, x = 0): V3 => [x, base + 1.4 + sin(pitch) * s + cos(pitch) * u, cos(pitch) * s - sin(pitch) * u], k = fine ? 10 : 6;
    p.ink(ORANGE); tube(p, along(-2), along(8.4), 0.82, 0.82, k, true); p.ink(DOME); tube(p, along(8), along(9.4), 0.98, 0.98, k, true); p.ink(BRASS, M.iron); for (const s of [1.6, 4.6, 7.4]) tube(p, along(s), along(s + 0.24), 0.92, 0.92, k, true);
    p.at(...along(9.44), 0, () => { const c = circle(0, 0, 0.8, 8), T = (q: Pt): V3 => [q[0], q[1] * cos(pitch), -q[1] * sin(pitch)]; p.ink(CYAN, M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < 8; i++) p.quad(...T(c[i]!), ...T(c[(i + 1) % 8]!), 0, 0, 0, 0, 0, 0); });
    if (fine) { p.ink(INK); tube(p, along(2, 1.2), along(6.4, 1.2), 0.2, 0.2, 6, true); for (const e of [-1, 1]) p.box(e * 1.1 - 0.12, e * 1.1 + 0.12, base, base + 2, -0.7, 0.7, "d"); }
    p.shine(0, 1, 2, 9, 1.3, 2); for (const a of [-1.1, 1.1, 3]) p.shine(sin(a) * 8.4, 0, cos(a) * 8.4, 8, 1, 1);
  }

  /* ---- the long roof ---- */
  function workshop() {
    const lo = 4.7, hi = 5.5, end: Pt = [15.6, -8.1], r = 7.6, back = arc(...end, r, PI / 2, PI, near ? 6 : 3), front = arc(...end, r, 0, PI / 2, near ? 6 : 3), left: Pt[] = near ? [[4, end[1] - r], [-6, end[1] - r], [-6, end[1] + r], [4, end[1] + r]] : [[-6, end[1] - r], [-6, end[1] + r]];
    p.ink(PALE, M.paint); slabOf(p, [...front, ...back.slice(1), ...left], lo, hi, () => p.ink(GRASS, M.lawn), false);
    // Boards under the roof, lit from the walls.
    p.ink(WALNUT, M.plank, { glow: 0.45 }).slab(-3.4, 8, -3.4, -0.7, lo + 0.02, true).slab(8, 16.4, -3.4, -0.7, lo + 0.02, true).slab(-3, 16, -15.6, -13.4, lo + 0.02, true).ink(C.pale, M.plank, { glow: 0.3 }).slab(16, 22.8, -13.8, -2.6, lo + 0.02, true);
    if (near) p.ink(C.glow, M.lamp, { phase: 8, line: 0 }).slab(-1.4, 21, -0.98, -0.84, lo - 0.01, true);
    // The workshop: glass to both sides, a bench with screens and things half built.
    glassWall(p, out, -1.6, 7.7, 0.12, lo, -3.2, d, { room: "study", deep: 4.6, walls: seen("#cfb68c"), floor: DARK, seed: 3, people: 0, frame: INK, cols: 4, bar: 0, hue: 3 });
    p.at(3.05, 0, -13.4, PI, () => glassWall(p, out, -4.6, 4.6, 0.12, lo, 0, d, { room: "bare", deep: 4.4, walls: seen("#cfb68c"), floor: DARK, seed: 5, people: 0, frame: INK, cols: 4, bar: 0, hue: 1 }));
    p.ink(RAW, M.block).box(7.7, 8.3, 0, lo, -13.4, -2.7, "du").ink(RAW, M.block).box(-2.4, -1.6, 0, lo, -13.4, -3, "du");
    garage(p, d, 14.7, 0, -2.8, [{ style: "slat", open: true }, { style: "glass" }], { h: 4.1, gap: 0.9, paint: ORANGE, trim: PALE, inside: C.sand, deep: 10.6, wall: [8.3, 21.1, lo, RAW, M.block], seed: 5 });
    for (const [x, z, yaw, w, slot] of [[21.1, -8.1, PI / 2, 5.3, 3.6], [14.7, -13.4, PI, 6.4, 5]] as const) p.at(x, 0, z, yaw, () => { p.ink(RAW, M.block).face(-w, w, 0, lo, 0); p.ink(INK, M.glass, { phase: 66 }).quad(-slot, 2.5, 0.04, slot, 2.5, 0.04, slot, 3.6, 0.04, -slot, 3.6, 0.04, [0, 0, 7, 0, 7, 1, 0, 1]); if (near) p.ink(ORANGE).box(-slot - 0.2, slot + 0.2, 3.6, 3.8, 0, 0.5, "b").box(-slot - 0.2, slot + 0.2, 2.3, 2.5, 0, 0.3, "b"); p.shine(0, 0, 1.6, 7, 0.8, 0); });
    for (let i = 0; i < 3; i++) if (near) { p.ink(PALE); box(p, 22.4, 0, -4.6 - i * 3.5, 0.34, lo, 0.34, "du"); }
    if (fine) bench();
    // Three teeth of glass on the roof bring north light to the bench.
    for (let i = 0; i < 3; i++) {
      const z = -3.6 - i * 3.3, y = hi + 1.7;
      p.ink(INK, M.glass, { phase: [31, 101, 171][i]! }).quad(-1, hi, z, 8, hi, z, 8, y, z, -1, y, z, [0, 0, 6, 0, 6, 1, 0, 1]); p.ink(STEEL, M.tin).quad(8, hi, z - 3, -1, hi, z - 3, -1, y, z, 8, y, z);
      p.ink(STEEL); p.at(8, 0, z, PI / 2, () => p.flat([[0, hi], [3, hi], [0, y]], 0)); p.at(-1, 0, z, -PI / 2, () => p.flat([[0, hi], [-3, hi], [0, y]], 0)); if (near) p.ink(ORANGE).box(-1.1, 8.1, y - 0.05, y + 0.13, z - 0.12, z + 0.12, "");
    }
    dish(15.2, hi, -8.6);
  }
  /** A dish on a turning foot that listens to weather satellites. */
  function dish(x: number, y: number, z: number) {
    p.at(x, y, z, 0.5, () => {
      const n = fine ? 14 : near ? 9 : 6, tilt = 0.72, at = (r: number, h: number, a: number): V3 => { const u = sin(a) * r, v = cos(a) * r; return [u, 2.6 + h * cos(tilt) + v * sin(tilt), h * sin(tilt) - v * cos(tilt)]; };
      p.ink(STEEL).lathe([[0.9, 0], [0.7, 0.4], [0.32, 0.6], [0.32, 2.5]], 0, 0, 0, near ? 8 : 4, false);
      const rows: Pt[] = near ? [[0.02, 0], [1.4, 0.24], [2.7, 0.95]] : [[0.02, 0], [2.7, 0.95]];
      for (let i = 0; i < n; i++) for (let j = 1; j < rows.length; j++) { const a = (i * 2 * PI) / n, b = ((i + 1) * 2 * PI) / n, [r, h] = rows[j - 1]!, [u, v] = rows[j]!; p.ink(DOME, M.paint, { line: 1, glow: 0.12 }).quad(...at(u, v, a), ...at(u, v, b), ...at(r, h, b), ...at(r, h, a)); p.ink(DARK).quad(...at(r, h - 0.06, a), ...at(r, h - 0.06, b), ...at(u, v - 0.06, b), ...at(u, v - 0.06, a)); }
      if (!near) return;
      p.ink(INK, M.iron); for (const a of [0, 2.1, 4.2]) p.rod(...at(2.5, 0.86, a), ...at(0, 2.5, 0), 0.05); p.ink(ORANGE); box(p, ...at(0, 2.4, 0), 0.4, 0.4, 0.4, "");
    });
  }
  /** What stands behind the glass: screens, a lamp on an arm, a rack with lights, a drone on its stand. */
  function bench() {
    p.at(3, 0.12, -7.4, 0, () => {
      p.ink(WALNUT, M.plank).box(-4.2, 4.2, 0.9, 1.04, -0.3, 1, ""); p.ink(INK); for (const x of [-4, -1.4, 1.4, 4]) p.box(x - 0.08, x + 0.08, 0, 0.9, -0.2, 0.9, "du");
      for (const [x, w, c] of [[-3.3, 1.3, CYAN], [-1.7, 1.5, LIME], [0.1, 1.7, CYAN], [2, 1.4, C.amber], [3.5, 1.1, CYAN]] as const) { p.ink(INK).box(x - w / 2, x + w / 2, 1.3, 2.36, -0.16, -0.04, ""); p.ink(c, M.lamp, { phase: 8 }).face(x - w / 2 + 0.07, x + w / 2 - 0.07, 1.38, 2.28, -0.02); p.ink(INK, M.paint, { line: 0 }); for (let k = 0; k < 4; k++) p.face(x - w / 2 + 0.2, x - w / 2 + 0.3 + ((k * 7 + round2(x)) % 5) * w * 0.13, 1.5 + k * 0.19, 1.57 + k * 0.19, 0); }
      p.ink(ORANGE).box(-2.5, -1.9, 1.04, 1.3, 0.3, 0.7, "d"); p.ink(C.crimson).box(0.7, 1.4, 1.04, 1.24, 0.35, 0.75, "d"); p.ink(BRASS, M.iron, { line: 1 }).rod(2.8, 1.04, 0.4, 3, 2, 0.5, 0.04).rod(3, 2, 0.5, 2.3, 2.3, 0.6, 0.04).lathe([[0.26, 2.1], [0.05, 2.36]], 2.3, 0, 0.6, 6, false);
      p.shine(0, 0, 0.6, 7, 1, 3);
    });
  }
  function round2(x: number) { return Math.round(x * 3 + 20); }

  /** A lattice mast with a wind vane, cups that turn in the wind and a red lamp. Its lamp blinks from the layout. */
  function mast(x: number, z: number, h: number, kind: number) {
    p.at(x, 0, z, 0.4 + kind, () => {
      const w = 0.85, leg = (k: number, y: number): V3 => { const s = w * (1 - (0.72 * y) / h), a = (k * 2 * PI) / 3; return [sin(a) * s, y, cos(a) * s]; }, m = fine ? Math.round(h / 1.9) : near ? Math.round(h / 4) : 1;
      p.ink(DARK, M.block); box(p, 0, 0, 0, 2, 0.4, 2);
      for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) { const a = (i * h) / m, b = ((i + 1) * h) / m; p.ink(i % 2 ? PALE : ORANGE).rod(...leg(k, a), ...leg(k, b), 0.08); if (near) p.ink(i % 2 ? PALE : ORANGE, M.paint, { line: 1 }).rod(...leg(k, a), ...leg((k + 1) % 3, b), 0.04); }
      p.ink(C.crimson, M.lamp, { phase: 8 }).lathe([[0.16, h], [0.2, h + 0.3], [0.02, h + 0.5]], 0, 0, 0, 5, false); if (!near) return;
      p.ink(INK, M.iron).rod(-1.3, h - 1.2, 0, 1.3, h - 1.2, 0, 0.05); for (const e of [-1, 1]) p.rod(e * 1.25, h - 1.2, 0, e * 1.25, h - 0.6, 0, 0.04);
      p.ink(ORANGE); for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3; p.lathe([[0.02, -0.12], [0.17, 0], [0.02, 0.12]], -1.25 + sin(a) * 0.42, h - 0.56, cos(a) * 0.42, 5, false); } p.quad(1.1, h - 0.6, -0.2, 1.1, h - 0.6, -1, 1.1, h - 0.2, -1, 1.1, h - 0.4, -0.2).quad(1.1, h - 0.6, -1, 1.1, h - 0.6, -0.2, 1.1, h - 0.4, -0.2, 1.1, h - 0.2, -1);
      if (fine) { p.ink(PALE); box(p, 0, 2.2, 0.75, 0.9, 1.2, 0.5, ""); p.ink(CYAN, M.lamp, { phase: 8, line: 0 }).face(-0.2, 0, 2.9, 3.05, 1.02); if (!kind) for (const y of [h * 0.5, h * 0.62]) for (let k = 0; k < 4; k++) p.ink(STEEL, M.iron, { line: 1 }).rod(-0.7 + k * 0.12, y, 0.5 + k * 0.4, 0.7 - k * 0.12, y, 0.5 + k * 0.4, 0.03); }
    });
  }

  /* ---- outside ---- */
  /** A round terrace on one stem. Its blade throws the hour on brass marks, and at night the marks shine. */
  function dial() {
    const { x, z, r, y } = DIAL, n = fine ? 24 : near ? 14 : 9;
    p.at(x, 0, z, 0, () => {
      p.ink(RAW, M.paint, { line: 1 }).lathe(near ? [[1.5, -13], [1.4, -5], [2.4, -2.6], [r - 0.5, -0.7], [r, -0.5]] : [[1.5, -13], [1.6, -4], [r, -0.5]], 0, 0, 0, n, false); p.ink(PALE, M.block).lathe([[r, -0.5], [r, y], [r - 0.6, y]], 0, 0, 0, n, false); p.ink(PAVE, M.paving).lathe([[r - 0.6, y], [0.02, y + 0.01]], 0, 0, 0, n, false);
      if (!near) { p.ink(ORANGE); for (const e of [0, 1]) p.at(0, 0, 0, PI / 2 - 0.95 + e * PI, () => p.flat(e ? [[-2.4, y], [2.6, y], [2.6, y + 5]] : [[2.4, y], [-2.6, y], [-2.6, y + 5]], 0.1)); return; }
      p.ink(DARK).lathe([[4.5, y + 0.02], [4.36, y + 0.03]], 0, 0, 0, n, false).lathe([[6.5, y + 0.02], [6.4, y + 0.03]], 0, 0, 0, n, false);
      for (let i = 0; i < 13; i++) p.at(0, 0, 0, PI / 2 - 0.95 + (i * PI) / 12, () => { const big = i % 3 === 0; p.ink(BRASS, M.iron, { line: 1 }).box(big ? -0.16 : -0.08, big ? 0.16 : 0.08, y, y + 0.05, 4.6, big ? 6.3 : 5.8, "db"); if (fine || big) p.ink(C.glow, M.lamp, { phase: 9 }).box(-0.09, 0.09, y, y + 0.1, 6.02, 6.2, "db"); });
      // The blade.
      p.at(0, 0, 0, PI / 2 - 0.95, () => { const o: Pt[] = [[-3, y], [2.6, y], [2.6, y + 0.7], [2.3, y + 5.2], [2.05, y + 5.3]]; p.ink(ORANGE).plate(o, -0.16, 0.16, true, 1.2, y + 1.4); p.ink(BRASS, M.iron).rod(-3, y + 0.08, 0, 2.1, y + 5.36, 0, 0.09); });
      const edge = arc(0, 0, r - 0.2, PI * 0.3, PI * 1.7, fine ? 14 : 8); for (let i = 1; i < edge.length; i++) rail(p, ...edge[i - 1]!, ...edge[i]!, y, 1.1, STEEL, d, fine ? "log" : "jali");
      p.ink(PALE, M.block); for (let i = 0; i < 2; i++) p.at(0, 0, 0, 0, () => p.box(-3.2 - i * 0.3, 3.2 + i * 0.3, 0, y - 0.12 * (i + 1), 6.6 + i * 0.5, 7.3 + i * 0.55, "db"));
      p.shine(0, y, -1.4, 9, 1.2, 1); p.shine(0, y, 4.6, 7, 0.8, 3); p.shine(0, -8, 3, 9, 1, 0);
    });
  }
  /** Nine panels on poles that follow the sun. */
  function panels() {
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) p.at(-21.4 + k * 4.6, 0, 4.6 + i * 4.5, -0.55, () => {
      const y = 1.9, w = 1.85, c = 0.78, s = 0.85; p.ink(STEEL, M.iron); if (near) tube(p, [0, 0, 0], [0, y, 0], 0.1, 0.1, 5, false);
      p.ink(PALE).quad(-w, y - s, c, w, y - s, c, w, y + s, -c, -w, y + s, -c); if (near) p.quad(w, y - s - 0.1, c - 0.08, -w, y - s - 0.1, c - 0.08, -w, y + s - 0.1, -c - 0.08, w, y + s - 0.1, -c - 0.08);
      p.ink(SUN, M.glass, { phase: 7 }).quad(-w + 0.1, y - s + 0.12, c - 0.02, w - 0.1, y - s + 0.12, c - 0.02, w - 0.1, y + s - 0.04, -c + 0.12, -w + 0.1, y + s - 0.04, -c + 0.12, [0, 0, 4, 0, 4, 2, 0, 2]);
    });
  }
  function garden() {
    for (const [x, z, r, h, k] of [[-6.6, 11.4, 1.7, 1.5, 1], [-4.2, 13.2, 1, 0.9, 2], [3.4, 11.8, 1.5, 1.7, 3], [6.2, 14.4, 1.1, 0.8, 4], [21.4, 13.2, 1.6, 1.4, 5], [-22.4, -9.2, 1.8, 1.7, 6], [-1.6, 15.6, 0.8, 0.6, 7]] as const) boulder(p, x, 0, z, r, h, d, k, 0.3, C.leaf, DARK);
    for (const [x, c] of [[-18.6, C.cream], [-15.8, ORANGE], [-13, C.cream]] as const) lounger(p, d, x, 0.05, -14, PI, c, WALNUT, NIGHT);
    sofas(p, d, out, 20, 0.05, -18, PI - 0.3, { w: 3.6, sides: "none", cloth: PALE, base: WALNUT, pillows: [ORANGE, NIGHT], table: "none", seed: 9 });
    for (const [x, z] of [[-10.4, 9], [-10.4, 14.6], [9.2, 12], [18.9, 12]] as const) { p.ink(RUST).box(x - 0.13, x + 0.13, 0, 1, z - 0.13, z + 0.13, "d"); p.ink(C.glow, M.lamp, { phase: 9 }).box(x - 0.15, x + 0.15, 1, 1.24, z - 0.15, z + 0.15, "d"); p.shine(x, 0, z, 6, 0.8, 1); }
    rail(p, 23.6, -19.6, 16, -19.6, 0.05, 1.1, STEEL, d, fine ? "log" : "jali"); rail(p, 1.2, -19.6, -4, -19.6, 0.05, 1.1, STEEL, d, fine ? "log" : "jali");
    rover(6.8, 5.4, -0.9);
  }
  /** A small six-wheeled machine out for a test drive. */
  function rover(x: number, z: number, yaw: number) {
    p.at(x, 0.05, z, yaw, () => {
      p.ink(PALE); box(p, 0, 0.5, 0, 1.1, 0.42, 1.7, ""); p.ink(SUN, M.glass, { phase: 7 }).quad(-0.8, 0.96, 0.95, 0.8, 0.96, 0.95, 0.8, 0.96, -0.95, -0.8, 0.96, -0.95, [0, 0, 3, 0, 3, 4, 0, 4]); if (!fine) return;
      p.ink(INK); for (const e of [-1, 1]) for (const w of [-0.75, 0, 0.75]) p.at(e * 0.78, 0.3, w, PI / 2, () => p.plate(circle(0, 0, 0.3, 8), -0.14, 0.14, true));
      p.ink(ORANGE).rod(0.2, 0.96, 0.7, 0.2, 1.8, 0.7, 0.05); box(p, 0.2, 1.8, 0.74, 0.5, 0.26, 0.3, ""); p.ink(CYAN, M.lamp, { phase: 8, line: 1 }).face(0.04, 0.16, 1.86, 1.98, 0.9).face(0.24, 0.36, 1.86, 1.98, 0.9);
    });
  }
  function people() {
    person(p, out, 8.4, 0.06, 6.9, -2.3, 611, 3, "youth"); person(p, out, 5.2, 0.14, -5.8, PI, 623, 7, "office"); person(p, out, 0.4, 0.14, -5.9, PI + 0.2, 631, 7, "braid");
    person(p, out, X + sin(0.1) * 8.2, TOP + 0.03, Z + cos(0.1) * 8.2, 0.2, 640, 5, "elder"); person(p, out, 5.4, 0.38, -26.6, PI - 0.3, 652, 2, "dupatta"); person(p, out, 6.6, 0.38, -27, PI + 0.5, 661, 8, "sadri");
  }
};
