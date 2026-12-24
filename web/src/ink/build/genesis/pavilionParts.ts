import { C, M, PI, abs, box, cos, max, min, rnd, round, seen, sin, tube, type Level, type Press, type Pt, type V3 } from "../places/kit";
import { timber, tuft } from "./kit";

/** Parts of The Long Pavilion that stand on their own: swept roofs, lattice, the wooden ceiling, the boat and the old tree. */
export const CEDAR = seen("#7b452e"), DARK = seen("#57342a"), POST = seen("#96532f"), LATTICE = seen("#b8713f"), HONEY = seen("#dda05a"), DECK = seen("#ad7850"), SHINGLES = [seen("#55454a"), seen("#604c4c"), seen("#4c3f47")], VERDIGRIS = seen("#5f9c86"), ORANGE = seen("#c9602c"), CREAM = seen("#f0dfb8"), STONE = seen("#a3958a"), MOSS = seen("#7c8a3a");

/* ---- swept roofs ---- */
export type Sweep = {
  /** Middle of the ridge, half length of the eaves, and how far the ridge runs out beyond them. */ x: number; z: number; long: number; prow: number;
  /** Half depth, height of the eaves, height of the ridge above them, and how far the ends curl up. */ deep: number; eave: number; rise: number; lift: number;
};
/** A point on the roof: u runs along it from -1 to 1, v from the ridge (0) down to the eave (1), s is the side, o lifts it off the shingles. */
export function onRoof(r: Sweep, u: number, v: number, s: number, o = 0): V3 {
  const w = max(0, 1 - v);
  return [r.x + u * (r.long + r.prow * w ** 1.2), r.eave + r.rise * w ** 1.35 + r.lift * max(0, (abs(u) - 0.25) / 0.75) ** 2.2 + o, r.z + s * r.deep * v];
}
/** The height of the roof above a point on the ground. */
export function roofAt(r: Sweep, x: number, z: number) { const v = min(1, abs(z - r.z) / r.deep); return onRoof(r, max(-1, min(1, (x - r.x) / (r.long + r.prow * (1 - v) ** 1.2))), v, 1)[1]; }
export type SweepLook = {
  /** Where it is cut along its length, from -1 to 1, and down its slope, from 0 to 1. */ cuts: number[]; rows: number[];
  /** From which v on the boards show from below, and from which u on they show all the way up. */ soffit?: number; ends?: number;
  /** Distance between the beam ends under the eaves. 0 leaves them out. */ beams?: number; /** Width of the carved drops along the eave. 0 leaves them out. */ drops?: number; /** Half thickness of the ridge. */ ridge?: number; paint?: string[];
};
/** A long roof of shingles laid in courses, with boards below, a copper ridge and ends that curl up like a boat. */
export function sweep(p: Press, r: Sweep, d: Level, o: SweepLook) {
  const { cuts: U, rows: V, soffit = 0.5, ends = 0.8, beams = 0, drops = 0, ridge = 0.24, paint = SHINGLES } = o, lap = d > 1 ? 0.17 : 0;
  /** Four corners, turned so that they face up on both sides of the ridge. */
  const lay = (q: V3[], s: number) => { const [a, b, c, e] = q as [V3, V3, V3, V3]; return s > 0 ? p.quad(...a, ...b, ...c, ...e) : p.quad(...b, ...a, ...e, ...c); };
  const patch = (a: number, b: number, v0: number, v1: number, s: number, up: number, low: number, down = false) => lay([onRoof(r, a, v1, s, low), onRoof(r, b, v1, s, low), onRoof(r, b, v0, s, up), onRoof(r, a, v0, s, up)], down ? -s : s);
  const edge = (a: number, b: number, v: number, s: number, y0: number, y1: number) => lay([onRoof(r, a, v, s, y0), onRoof(r, b, v, s, y0), onRoof(r, b, v, s, y1), onRoof(r, a, v, s, y1)], s);
  for (const s of [-1, 1]) for (let i = 0; i < U.length - 1; i++) {
    const a = U[i]!, b = U[i + 1]!;
    for (let k = 0; k < V.length - 1; k++) {
      p.ink(paint[(k * 2 + i) % paint.length]!, M.roof); patch(a, b, V[k]!, V[k + 1]!, s, 0, lap);
      if (lap && k < V.length - 2) { p.ink(C.ink, M.paint, { line: 0 }); edge(a, b, V[k + 1]!, s, 0, lap); }
    }
    if (!d) continue;
    // Boards below and the edge of the eave.
    const from = abs(a + b) / 2 > ends ? 0 : soffit, mid = (from + 1) / 2;
    p.ink(HONEY, M.plank, { hollow: 0.12 }); patch(a, b, from, mid, s, -0.3, -0.3, true); patch(a, b, mid, 1, s, -0.3, -0.3, true);
    p.ink(CEDAR); edge(a, b, 1, s, -0.36, lap);
  }
  // The ridge in green copper, with a brass finial at either end, as on the shrines of Srinagar.
  p.ink(VERDIGRIS, M.iron);
  for (let i = 0; i < U.length - 1; i++) for (const s of [-1, 1]) { const a = onRoof(r, U[i]!, 0, 1), b = onRoof(r, U[i + 1]!, 0, 1), g = ridge, up = (q: V3, y: number, z: number): V3 => [q[0], q[1] + y, q[2] + s * z]; lay([up(a, -g, g * 1.5), up(b, -g, g * 1.5), up(b, g, g * 0.7), up(a, g, g * 0.7)], s); if (d) lay([up(a, g, g * 0.7), up(b, g, g * 0.7), up(b, g, 0), up(a, g, 0)], s); }
  for (const e of [-1, 1]) {
    const [x, y, z] = onRoof(r, e, 0, 1), g = ridge * 2.2;
    if (!d) continue;
    p.ink(VERDIGRIS, M.iron); timber(p, [x - e * 0.1, y, z], [x + e * g, y + g * 0.7, z], [-e * ridge * 0.4, ridge, 0], [0, 0, ridge * 0.8]);
    p.ink(C.brass, M.iron).lathe(d > 1 ? [[g * 0.24, 0], [g * 0.5, g * 0.5], [g * 0.2, g * 1.1], [0.01, g * 2.7]] : [[g * 0.4, 0], [0.01, g * 2.7]], x + e * g * 0.5, y + g * 0.6, z, d > 1 ? 6 : 3, true);
  }
  if (!d) return;
  // Boards that follow the curve of both ends.
  p.ink(CEDAR, M.plank);
  for (const e of [-1, 1]) for (const s of [-1, 1]) for (let k = 0; k < V.length - 1; k++) { const a = onRoof(r, e, V[k]!, s, 0.2), b = onRoof(r, e, V[k + 1]!, s, 0.2), x = e * 0.06, q = [[b[0] + x, b[1] - 0.62, b[2]], [b[0] + x, b[1], b[2]], [a[0] + x, a[1], a[2]], [a[0] + x, a[1] - 0.62, a[2]]] as V3[]; if (e * s > 0) p.quad(...q[0]!, ...q[1]!, ...q[2]!, ...q[3]!); else p.quad(...q[3]!, ...q[2]!, ...q[1]!, ...q[0]!); }
  if (d < 2) return;
  // Carved drops hang along the eave like a fringe, and beams show behind them.
  if (drops) { p.ink(HONEY, M.paint, { line: 1 }); const n = round((2 * r.long) / drops); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = (k: number) => -1 + (2 * (i + k)) / n, a = onRoof(r, u(0.08), 1, s, -0.24), b = onRoof(r, u(0.92), 1, s, -0.24), c = onRoof(r, u(0.5), 1, s, -0.24), q = (v: V3, y: number): V3 => [v[0], v[1] - y, v[2] + s * 0.03]; lay([q(a, -0.14), q(c, 0.5), q(b, -0.14), q(b, -0.14)], s); } }
  if (!beams) return;
  p.ink(DARK); const n = round((2 * r.long) / beams);
  for (let i = 0, s = 1; i <= n; i++) { const u = -0.98 + (1.96 * i) / n, a = onRoof(r, u, 0.8, s, -0.5), b = onRoof(r, u, 0.965, s, -0.52), w = 0.1; lay([[b[0] - w, b[1], b[2]], [b[0] + w, b[1], b[2]], [a[0] + w, a[1], a[2]], [a[0] - w, a[1], a[2]]], -s); for (const e of [-w, w]) { const q: V3[] = [[b[0] + e, b[1], b[2]], [a[0] + e, a[1], a[2]], [a[0] + e, a[1] + 0.2, a[2]], [b[0] + e, b[1] + 0.2, b[2]]]; lay(e * s > 0 ? q : [q[1]!, q[0]!, q[3]!, q[2]!], 1); } }
}

/* ---- joinery ---- */
/** A sliding screen of Kashmiri lattice in a frame, facing +z. Its holes glow after dark. */
export function screen(p: Press, x0: number, x1: number, y0: number, y1: number, z: number, d: Level, paint = LATTICE) {
  p.ink(paint, M.jali, { phase: 40, line: 1 }).face(x0, x1, y0, y1, z + 0.05);
  if (!d) return;
  const w = x1 - x0, foot = y1 - y0 > 3 ? 0.75 : 0, n = max(1, round(w / 1.6));
  p.ink(CEDAR).box(x0, x0 + 0.13, y0, y1, z, z + 0.13, "bud").box(x1 - 0.13, x1, y0, y1, z, z + 0.13, "bud").box(x0, x1, y0, y0 + 0.13, z, z + 0.13, "blrd").box(x0, x1, y1 - 0.13, y1, z, z + 0.13, "blru");
  if (foot) p.ink(CEDAR, M.plank).face(x0, x1, y0 + 0.1, y0 + foot, z + 0.08);
  if (d < 2) return;
  p.ink(CEDAR, M.paint, { line: 1 }); if (foot) p.box(x0, x1, y0 + foot, y0 + foot + 0.1, z, z + 0.12, "blr").box(x0, x1, y1 - 0.85, y1 - 0.77, z, z + 0.11, "blr");
  for (let i = 1; i < n; i++) { const x = x0 + (w * i) / n; p.box(x - 0.045, x + 0.045, y0 + foot, y1, z, z + 0.11, "bud"); }
}
/** A round cedar post on a stone foot, with a bracket under the beam it holds. y0 is where the stone starts. */
export function pillar(p: Press, x: number, z: number, y0: number, foot: number, top: number, d: Level, r = 0.24) {
  if (d < 2) { p.ink(POST).box(x - r, x + r, d ? foot : y0, top, z - r, z + r, d ? "ud" : "udb"); if (d && foot - y0 > 0.4) p.ink(STONE, M.block).lathe([[r * 2.4, y0], [r * 1.5, foot]], x, 0, z, 4, false, PI / 4); return; }
  if (foot - y0 > 0.4) p.ink(STONE, M.block).lathe([[r * 2.4, y0], [r * 2.1, foot - 0.14], [r * 1.1, foot]], x, 0, z, 7, false);
  p.ink(POST).lathe([[r * 1.1, foot - 0.02], [r * 0.9, top - 0.24]], x, 0, z, 8, true);
  p.ink(DARK); box(p, x, top - 0.28, z, 1.5, 0.28, 0.46, "u");
}
/** Carved boards between two posts, cut in the leaf-tipped arch of Kashmir. They hang from y1 in the plane z. `both` draws the far side too. */
export function spandrel(p: Press, x0: number, x1: number, y1: number, z: number, drop: number, d: Level, both = false, paint = LATTICE) {
  if (!d) return;
  const w = x1 - x0, half = w > 5 && d > 1 ? [0.06, 0.16, 0.36, 0.62, 0.82, 0.94, 1] : [0.12, 0.45, 0.82, 1];
  /** From the post up along a low curve, and in the middle a small point. */
  const tip = 0.35 / w, head = [...half.map((t) => -t).reverse(), 0, ...half].map((t): Pt => [(x0 + x1) / 2 + (t * w) / 2, y1 - drop + drop * (0.7 * max(0, 1 - abs(t) ** 2.8) + 0.2 * max(0, 1 - abs(t) / (0.12 + tip)) ** 1.4)]);
  const one = (h: Pt[], Z: number) => { p.ink(paint, M.jali, { phase: 40, line: 1 }).ribbon(h, h.map(([x]): Pt => [x, y1]), Z); if (d > 1 && w > 3) p.ink(HONEY, M.paint, { line: 1 }).ribbon(h.map(([x, y]): Pt => [x, y - 0.06]), h.map(([x, y]): Pt => [x, y + 0.09]), Z + 0.03); };
  one(head, z + 0.05); if (both) p.at(0, 0, 0, PI, () => one([...head].reverse().map(([x, y]): Pt => [-x, y]), 0.05 - z));
}
const STAR = [seen("#7a3f24"), seen("#a85a2e")], INLAY = [seen("#f7dc9a"), seen("#d9682f"), seen("#4f9088")];
/** Khatamband: small pieces of walnut and fir fitted into stars without a nail. It faces down and shines after dark. */
export function khatamband(p: Press, x0: number, x1: number, z0: number, z1: number, y: number, d: Level, cell = 1.6) {
  p.ink(seen("#d3954f"), M.lamp, { phase: 8, line: 1 }).slab(x0, x1, z0, z1, y, true);
  if (!d) return;
  const n = max(1, round((x1 - x0) / cell)), m = max(1, round((z1 - z0) / cell)), a = (x1 - x0) / n, b = (z1 - z0) / m;
  p.ink(STAR[0]!, M.lamp, { phase: 8, line: 1 });
  for (let i = 0; i <= n; i++) { const x = min(x1 - 0.06, max(x0 + 0.06, x0 + i * a)); p.slab(x - 0.06, x + 0.06, z0, z1, y - 0.03, true); }
  for (let j = 0; j <= m; j++) { const z = min(z1 - 0.06, max(z0 + 0.06, z0 + j * b)); p.slab(x0, x1, z - 0.06, z + 0.06, y - 0.05, true); }
  if (d < 2) return;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const X = x0 + (i + 0.5) * a, Z = z0 + (j + 0.5) * b, at = (k: number, R: number, h: number): V3 => { const t = (k * PI) / 8, q = k % 2 ? R * 0.62 : R; return [X + cos(t) * q * a, h, Z + sin(t) * q * b]; };
    p.ink(STAR[(i + j) % 2]!, M.lamp, { phase: 8, line: 1 }); for (let k = 0; k < 16; k += 2) p.quad(X, y - 0.07, Z, ...at(k - 1, 0.49, y - 0.07), ...at(k, 0.49, y - 0.07), ...at(k + 1, 0.49, y - 0.07));
    p.ink(INLAY[(i * 2 + j) % 3]!, M.lamp, { phase: 8, line: 1 }); p.quad(...at(0, 0.2, y - 0.09), ...at(4, 0.2, y - 0.09), ...at(8, 0.2, y - 0.09), ...at(12, 0.2, y - 0.09));
  }
}

/* ---- on the water ---- */
/** A shikara, the taxi of Dal Lake: a slim hull that rises to a point at both ends, cushions under a canopy, a paddle shaped like a heart. It lies along z, afloat at y. */
export function shikara(p: Press, x: number, y: number, z: number, yaw: number, d: Level) {
  p.at(x, y, z, yaw, () => {
    const n = d > 1 ? 12 : d ? 6 : 4, H = 5, T = (i: number) => -1 + (2 * i) / n, wide = (t: number) => 1.02 * max(0, 1 - t ** 4) ** 0.8 + 0.03, sheer = (t: number) => 0.52 + 1.25 * abs(t) ** 3.4;
    type Line = (t: number, k: number) => V3;
    const row: Line = (t, k) => [k * wide(t), sheer(t), t * H], low: Line = (t, k) => [k * wide(t) * 0.62, -0.1 + 0.7 * abs(t) ** 5, t * H * 0.96], inn: Line = (t, k) => [k * wide(t) * 0.7, 0.26 + 0.9 * abs(t) ** 4, t * H * 0.96];
    const band: Line = (t, k) => { const u = row(t, k), v = low(t, k); return [u[0] + (v[0] - u[0]) * 0.36, u[1] + (v[1] - u[1]) * 0.36, u[2] + (v[2] - u[2]) * 0.36]; };
    for (let i = 0; i < n; i++) {
      const a = T(i), b = T(i + 1);
      for (const k of [-1, 1]) {
        /** A strip of the hull between two lines, seen from outside, or from inside with `flip`. */
        const strip = (q: Line, r: Line, flip = false) => (k > 0 !== flip ? p.quad(...q(b, k), ...q(a, k), ...r(a, k), ...r(b, k)) : p.quad(...q(a, k), ...q(b, k), ...r(b, k), ...r(a, k)));
        p.ink(seen("#8a4e2f"), M.plank); strip(low, band); p.ink(i % 2 ? ORANGE : seen("#e2a640")); strip(band, row);
        if (d) { p.ink(HONEY, M.paint, { hollow: 0.2 }); strip(inn, row, true); }
      }
      p.ink(DECK, M.plank).quad(...inn(b, -1), ...inn(b, 1), ...inn(a, 1), ...inn(a, -1));
    }
    // The canopy, with a hem cut in points.
    const top = 2.9, Z = 1.75, W = 1.2, arch: Pt[] = d ? [[-W, top], [-W * 0.55, top + 0.36], [0, top + 0.5], [W * 0.55, top + 0.36], [W, top]] : [[-W, top], [0, top + 0.5], [W, top]];
    for (let i = 0; i < arch.length - 1; i++) { const [a, b] = arch[i]!, [c, e] = arch[i + 1]!; p.ink(i % 2 ? seen("#d8733a") : ORANGE, M.cloth); p.quad(a, b, Z, c, e, Z, c, e, -Z, a, b, -Z); if (d) p.ink(CREAM, M.cloth, { hollow: 0.2 }).quad(c, e - 0.03, Z, a, b - 0.03, Z, a, b - 0.03, -Z, c, e - 0.03, -Z); }
    if (!d) return;
    p.ink(CEDAR); for (const a of [-1, 1]) for (const b of [-1, 1]) p.rod(a * 0.86, 0.4, b * (Z - 0.15), a * (W - 0.1), top, b * (Z - 0.15), 0.06);
    const hem = (l: number, m: number) => { for (let i = 0; i < m; i++) { const a = -l + (2 * l * i) / m, b = -l + (2 * l * (i + 1)) / m; p.ink(i % 2 ? CREAM : ORANGE, M.cloth).flat([[a, top + 0.03], [a, top - 0.2], [(a + b) / 2, top - 0.42], [b, top - 0.2], [b, top + 0.03]], W + 0.02); } };
    for (const e of [-1, 1]) p.at(0, 0, 0, (e * PI) / 2, () => hem(Z, d > 1 ? 7 : 3));
    for (const e of [0, PI]) p.at(0, 0, 0, e, () => p.ink(ORANGE, M.cloth).flat([[-W, top - 0.2], [-W * 0.5, top + 0.1], [0, top + 0.22], [W * 0.5, top + 0.1], [W, top - 0.2], ...[...arch].reverse()], Z + 0.01));
    p.ink(C.crimson, M.cloth); box(p, 0, 0.3, -1.1, 1.5, 0.34, 1); box(p, 0, 0.3, 0.9, 1.5, 0.34, 1); p.ink(seen("#d99a35"), M.cloth); box(p, 0, 0.6, -1.55, 1.5, 0.8, 0.24);
    if (d < 2) return;
    p.ink(C.teal, M.cloth); for (const e of [-0.4, 0.4]) p.at(e, 0.66, -1.32, e * 0.5, () => p.box(-0.28, 0.28, 0, 0.5, -0.1, 0.12, "d"));
    p.ink(LATTICE); tube(p, [0.5, 0.62, 2.2], [-0.35, 0.95, 4.1], 0.05, 0.05, 5, false); p.quad(-0.62, 0.98, 4, -0.62, 1.08, 4.6, -0.3, 1.1, 4.75, -0.16, 0.98, 4.05);
    p.ink(C.glow, M.lamp, { phase: 9 }).lathe([[0.02, -0.5], [0.17, -0.34], [0.15, -0.12], [0.02, 0]], 0, top + 0.1, 1.5, 6, true);
  });
}
/** A lotus: a flat leaf with a notch, and with `bloom` a flower that stands on the water. */
export function lotus(p: Press, x: number, y: number, z: number, r: number, bloom: string | null, d: Level, seed = 1) {
  const n = d > 1 ? 7 : 5;
  p.ink(seed % 3 ? seen("#5d8a45") : seen("#7f9c45"), M.paint, { line: 1 });
  const o = Array.from({ length: n }, (_, i): V3 => { const a = seed * 2.1 + (i / (n - 0.4)) * 2 * PI; return [x + cos(a) * r, y + 0.05, z - sin(a) * r]; });
  for (let i = 0; i < n - 1; i += 2) p.quad(x, y + 0.03, z, ...o[i]!, ...o[i + 1]!, ...(o[i + 2] ?? o[i + 1]!));
  if (!bloom || !d) return;
  const X = x + 0.2, Z = z + 0.1;
  for (const [k, h, q, paint] of d > 1 ? ([[7, 0.34, 0.56, bloom], [5, 0.56, 0.34, seen("#f6cfc4")]] as const) : ([[5, 0.42, 0.48, bloom]] as const)) {
    p.ink(paint, M.paint, { line: 1 });
    for (let i = 0; i < k; i++) { const a = (i / k) * 2 * PI + seed + k, c = cos(a), s = sin(a); for (const w of [q * 0.36, -q * 0.36]) p.quad(X, y + 0.06, Z, X + c * q * 0.6 - s * w, y + h * 0.6, Z + s * q * 0.6 + c * w, X + c * q, y + h, Z + s * q, X + c * q * 0.6 + s * w, y + h * 0.6, Z + s * q * 0.6 - c * w); }
  }
  p.ink(C.mustard, M.paint, { line: 1 }).lathe([[0.03, 0.06], [0.11, 0.26], [0.02, 0.3]], X, y, Z, 5, false);
}
/** A fish just under the surface, seen from above. */
export function koi(p: Press, x: number, y: number, z: number, yaw: number, s: number, paint: string, spot: string | null) {
  p.at(x, y, z, yaw, () => {
    /** Corners as [x, z], anticlockwise from above. */
    const f = (a: Pt, b: Pt, c: Pt, e: Pt, h: number) => p.quad(a[0] * s, h, a[1] * s, b[0] * s, h, b[1] * s, c[0] * s, h, c[1] * s, e[0] * s, h, e[1] * s);
    p.ink(paint, M.paint, { line: 1 }); f([0, 0.62], [0.17, 0.3], [0, -0.45], [-0.17, 0.3], 0.03); f([0.02, -0.36], [0.2, -0.76], [0.02, -0.6], [-0.14, -0.78], 0.03); f([0.12, 0.3], [0.33, 0.04], [0.1, 0.1], [0.1, 0.2], 0.026); f([-0.12, 0.3], [-0.1, 0.2], [-0.1, 0.1], [-0.33, 0.04], 0.026);
    if (spot) { p.ink(spot, M.paint, { line: 0 }); f([0, 0.34], [0.09, 0.16], [0, -0.06], [-0.1, 0.14], 0.045); }
  });
}

/* ---- the garden ---- */
const AUTUMN: [string, string, string] = [seen("#8e3424"), seen("#c4552a"), seen("#e58d3a")], BARK = seen("#8c6f5c");
/** An old chinar in its autumn colours, bent by the wind until it leans out over the water. Its foot is at x, z and it leans along its own x. */
export function oldTree(p: Press, x: number, y: number, z: number, yaw: number, d: Level) {
  const way: V3[] = [[-0.3, -0.2, 0], [0.5, 1.1, 0.1], [0.1, 2.5, -0.3], [-0.7, 3.8, 0.1], [0.2, 5.2, 0.5], [2, 6.1, 0.3], [4.2, 6.5, -0.3], [6.3, 7.1, 0.1]], girth = [0.95, 0.66, 0.6, 0.52, 0.46, 0.36, 0.26, 0.13];
  const arms: [number, V3[], number][] = [[3, [[-2.1, 4.7, -0.5], [-3.3, 5.5, -0.2]], 0.28], [4, [[0.3, 6.7, 1.3], [-0.5, 7.9, 1.2]], 0.26], [5, [[2.7, 7.3, -0.9], [2.4, 8.4, -1.3]], 0.22], [2, [[1.3, 3.3, 1.2], [2.4, 3.7, 2.1]], 0.17]];
  const pads: [number, number, number, number][] = [[-3.6, 5.7, -0.2, 2.1], [-0.7, 8.1, 1.2, 2.3], [2.5, 8.7, -1.4, 2.4], [6.2, 7.2, 0.1, 2.2], [4.4, 6.9, -1.2, 1.7], [2.6, 3.9, 2.2, 1.35], [0.4, 6.9, -1.4, 1.7]];
  p.at(x, y, z, yaw, () => {
    if (d) {
      p.ink(BARK, M.plank);
      for (let i = 0; i < way.length - 1; i++) tube(p, way[i]!, way[i + 1]!, girth[i]!, girth[i + 1]!, d > 1 ? 7 : 4, false);
      for (const [from, pts, g] of arms) { let a = way[from]!, q = g * 1.2; for (const b of pts) { tube(p, a, b, q, q * 0.68, d > 1 ? 5 : 3, false); a = b; q *= 0.68; } }
      if (d > 1) for (const a of [0.4, 1.9, 3.4, 4.9]) tube(p, [-0.2 + cos(a) * 0.3, 0.6, sin(a) * 0.3], [-0.2 + cos(a) * 1.6, -0.12, sin(a) * 1.6], 0.34, 0.12, 5, false);
    } else p.ink(BARK).rod(0, 0, 0, 0.2, 5.4, 0, 0.5);
    pads.forEach(([X, Y, Z, r], i) => {
      if (!d && i > 3) return;
      const q = rnd(i * 31 + 5), k = [5, 7, 12][d]!, wide = Array.from({ length: k }, (_, g) => (d > 1 ? (g % 2 ? 1.1 : 0.84) : 1) * (0.88 + 0.26 * q())), sag = wide.map(() => (q() - 0.5) * 0.2 * r);
      if (!d) return void p.ink(AUTUMN[1], M.leaf).lathe([[r * 1.1, 0], [0.02, r * 0.6]], X, Y, Z, k, false, i);
      // A cloud of leaves with a ragged rim: hollow below, sunlit on top.
      const ring = (R: number, H: number, e: number): V3[] => wide.map((w, g) => { const a = i + (g / k) * 2 * PI; return [X + sin(a) * r * R * (1 + (w - 1) * e), Y + r * H + sag[g]! * e, Z + cos(a) * r * R * (1 + (w - 1) * e)]; });
      const rows = [ring(0.02, 0.12, 0), ring(0.66, -0.06, 1), ring(1, 0.06, 1), ring(0.74, 0.38, 0.8), ring(0.02, 0.56, 0)];
      for (let m = 0; m < 4; m++) for (let g = 0; g < k; g++) { const h = (g + 1) % k, [a, b, c, e] = [rows[m]![g]!, rows[m]![h]!, rows[m + 1]![h]!, rows[m + 1]![g]!]; p.ink(m < 2 ? seen("#a5432a") : m === 2 ? AUTUMN[1] : AUTUMN[2], M.leaf, { line: 1, hollow: m ? 0 : 0.08 }).quad(...a, ...b, ...c, ...e); }
      // Leaves with five points, as a chinar has them, stand out all round.
      for (let g = 0, m = d > 1 ? 9 : 0; g < m; g++) { const a = g * 2.39996 + i, high = g % 3 === 0, e = high ? 0.5 : 1; p.ink(AUTUMN[high ? 2 : g % 3 === 1 ? 1 : 0]!, M.leaf, { line: 1 }); tuft(p, X + sin(a) * r * e, Y + r * (high ? 0.46 : 0.08), Z + cos(a) * r * e, [sin(a) * e, high ? 0.9 : 0.35, cos(a) * e], r * (0.24 + 0.1 * q()), i * 17 + g, 10, 0.5); }
    });
  });
}
/** A box of lit lattice under a small copper hat. `stand` puts it on a post, otherwise it hangs from a chain of that length. Its light is listed with the other lamps. */
export function lattice(p: Press, x: number, y: number, z: number, s: number, d: Level, stand = 0, chain = 0.5) {
  if (!d) return;
  if (stand) { p.ink(STONE, M.block); box(p, x, y, z, 0.8 * s, 0.3, 0.8 * s); p.ink(CEDAR); box(p, x, y + 0.3, z, 0.24 * s, stand - 0.3, 0.24 * s); }
  const Y = y + stand, w = 0.3 * s, h = 0.8 * s;
  p.ink(C.glow, M.lamp, { phase: 9 }).box(x - w, x + w, Y, Y + h, z - w, z + w, "u");
  p.ink(VERDIGRIS, M.iron).lathe([[0.62 * s, h - 0.04], [0.2 * s, h + 0.24 * s], [0.02, h + 0.62 * s]], x, Y, z, 4, false, PI / 4);
  if (d < 2) return;
  p.ink(DARK); for (const a of [-w, w]) for (const b of [-w, w]) box(p, x + a, Y - 0.05, z + b, 0.09 * s, h + 0.08, 0.09 * s, a < 0 ? "udr" : "udl"); box(p, x, Y - 0.1, z, 2.3 * w, 0.1, 2.3 * w, stand ? "d" : "u");
  p.ink(DARK, M.paint, { line: 1 }); for (const yaw of [0, PI]) p.at(x, Y, z, yaw, () => p.quad(-w, 0.05, w + 0.02, 0.08 - w, 0, w + 0.02, w, h - 0.05, w + 0.02, w - 0.08, h, w + 0.02).quad(w - 0.08, 0, w + 0.03, w, 0.05, w + 0.03, 0.08 - w, h, w + 0.03, -w, h - 0.05, w + 0.03));
  if (!stand) p.ink(C.ink, M.iron, { line: 0 }).box(x - 0.03, x + 0.03, Y + h + 0.5 * s, Y + h + 0.5 * s + chain, z - 0.03, z + 0.03, "ud");
}
