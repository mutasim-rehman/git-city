import { M, PI, cos, cut, sin, tube, type Level, type Press, type Pt, type V3 } from "../places/kit";
import { DARK, GOLD, HONEY, INDIGO, MARBLE, ROSE, lotusLamp } from "./palaceKit";

/** The stone animals of Genesis Palace: elephants that carry the light, and falcons that watch the valley. */

/** A soft body along a line of points, each with its own thickness. */
function chain(p: Press, list: readonly (readonly [number, number, number, number])[], sides: number) { for (let i = 0; i + 1 < list.length; i++) { const [x0, y0, z0, r0] = list[i]!, [x1, y1, z1, r1] = list[i + 1]!; tube(p, [x0, y0, z0], [x1, y1, z1], r0, r1, sides, i === 0 || i === list.length - 2); } }

/** An elephant three and a half high with a saddle cloth of inlay and a lamp on its back. It looks along +z. */
export function elephant(p: Press, d: Level) {
  if (!d) { p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-1, 1, 0.8, 3, -1.4, 1.6, "d"); return void p.ink(HONEY, M.lamp, { phase: 8 }).box(-0.4, 0.4, 3, 4.2, -0.6, 0.2, "d"); }
  const fine = d > 1, n = fine ? 8 : 5, stone = () => p.ink(MARBLE, M.paint, { glow: 0.4 });
  stone();
  for (const e of [-1, 1]) for (const z of [-0.86, 0.94]) if (fine) p.lathe([[0.42, 0], [0.36, 0.3], [0.34, 1], [0.44, 1.7]], e * 0.6, 0, z, 6, true); else p.lathe([[0.4, 0], [0.42, 1.7]], e * 0.6, 0, z, 4, true);
  chain(p, [[0, 1.9, -1.62, 0.3], [0, 2, -1.34, 0.82], [0, 2.12, -0.6, 1.12], [0, 2.14, 0.4, 1.14], [0, 2.3, 1.1, 0.86]], n);
  chain(p, [[0, 2.5, 0.9, 0.78], [0, 2.86, 1.5, 0.84], [0, 2.7, 2.02, 0.6], [0, 2.3, 2.3, 0.4]], n);
  chain(p, fine ? [[0, 2.4, 2.2, 0.4], [0, 1.6, 2.5, 0.29], [0, 1.06, 2.9, 0.22], [0, 1.1, 3.34, 0.18], [0, 1.6, 3.56, 0.14], [0, 2.02, 3.44, 0.11]] : [[0, 2.4, 2.2, 0.4], [0, 1.1, 2.9, 0.22], [0, 1.9, 3.5, 0.12]], fine ? 6 : 4);
  // Ears spread like fans, and tusks.
  const ear: V3[] = [[0, 0.7, 0], [0.62, 0.78, 0], [1.02, 0.36, 0], [0.96, -0.3, 0], [0.56, -0.86, 0], [0.12, -0.5, 0]];
  for (const e of [-1, 1]) p.at(e * 0.66, 2.86, 1.36, e * 0.5, () => { const o = ear.map(([x, y]): Pt => [e * x, y]); stone(); cut(p, o, -0.07, 0.07); if (fine) p.ink(ROSE, M.paint, { line: 1 }).flat(o.map(([x, y]): Pt => [x * 0.7 + e * 0.14, y * 0.7]), 0.09); });
  p.ink(GOLD, M.paint, { glow: 0.3 }); for (const e of [-1, 1]) p.rod(e * 0.36, 2.3, 2.1, e * 0.44, 1.9, 2.66, 0.09).rod(e * 0.44, 1.9, 2.66, e * 0.4, 1.98, 3, 0.06);
  // The cloth: crimson with a gold hem, laid over the back.
  const cloth = (z0: number, z1: number, r: number, paint: string) => { p.ink(paint, M.paint, { glow: 0.2, line: 1 }); const m = fine ? 8 : 4; for (let i = 0; i < m; i++) { const a = -1.9 + (3.8 * i) / m, b = -1.9 + (3.8 * (i + 1)) / m, q = (t: number, z: number): V3 => [sin(t) * r, 2.13 + cos(t) * r, z]; p.quad(...q(a, z1), ...q(b, z1), ...q(b, z0), ...q(a, z0)); } };
  cloth(-0.72, 0.52, 1.19, ROSE); if (fine) { cloth(0.36, 0.52, 1.22, GOLD); cloth(-0.72, -0.56, 1.22, GOLD); p.ink(GOLD, M.paint, { glow: 0.3, line: 1 }).quad(-0.3, 3.36, 2, 0.3, 3.36, 2, 0, 2.72, 2.5, 0, 2.72, 2.5); }
  p.at(0, 3.24, -0.1, 0, () => lotusLamp(p, 0, 0, 0, 0.72, d));
}

/** Feathers of one wing as [where it grows from: along and up, its angle from upright, length, half width], from the tip of the wing to the shoulder. */
const FLIGHT: readonly (readonly [number, number, number, number, number])[] = [
  [0.95, 1.95, 0.02, 1.7, 0.17], [0.96, 1.92, 0.27, 1.88, 0.18], [0.95, 1.88, 0.52, 1.86, 0.18], [0.92, 1.82, 0.78, 1.72, 0.18], [0.86, 1.74, 1.04, 1.54, 0.18],
  [0.76, 1.64, 1.3, 1.38, 0.18], [0.62, 1.5, 1.54, 1.24, 0.18], [0.46, 1.34, 1.77, 1.12, 0.17], [0.3, 1.18, 2, 0.98, 0.16], [0.16, 1.02, 2.24, 0.84, 0.15],
];
/** A gilded falcon with enamelled wings held high, four and a half tall, looking along +z. It stands on a plinth `base` high. */
export function falcon(p: Press, d: Level, base = 2.2) {
  const fine = d > 1, n = fine ? 10 : 6, gold = () => p.ink(GOLD, M.paint, { glow: 0.5 }), blue = () => p.ink(INDIGO, M.paint, { glow: 0.3 });
  p.ink(MARBLE, M.block, { glow: 0.4 }).box(-0.8, 0.8, 0, base - 0.3, -0.8, 0.8, "ud").box(-1, 1, base - 0.3, base, -1, 1, d ? "" : "d");
  if (d) { p.box(-0.98, 0.98, 0, 0.36, -0.98, 0.98, "d"); blue(); for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => p.face(-0.5, 0.5, 0.62, base - 0.56, 0.82)); }
  if (d) p.ink(ROSE, M.paint, { glow: 0.3 }).lathe([[0.72, 0], [0.7, 0.12], [0.5, 0.24], [0.02, 0.26]], 0, base, 0, n, true);
  p.at(0, base + (d ? 0.24 : 0), 0, 0, () => {
    gold();
    if (!d) p.lathe([[0.2, 0.1], [0.5, 1.1], [0.3, 1.8], [0.3, 2.1], [0.04, 2.5]], 0, 0, 0, 4, false);
    else {
      p.lathe([[0.08, 0.36], [0.31, 0.56], [0.46, 0.88], [0.52, 1.22], [0.46, 1.56], [0.31, 1.82], [0.24, 1.98]], 0, 0, 0, n, true);
      p.lathe([[0.22, 1.8], [0.3, 1.96], [0.33, 2.14], [0.28, 2.34], [0.15, 2.47], [0.01, 2.5]], 0, 0, 0.07, n, true);
      // Thighs, feet and tail.
      for (const e of [-1, 1]) {
        p.lathe([[0.09, 0.24], [0.2, 0.46], [0.23, 0.72], [0.1, 0.98]], e * 0.22, 0, 0.08, fine ? 7 : 5, true); if (!fine) continue;
        p.rod(e * 0.22, 0.3, 0.08, e * 0.24, 0.06, 0.14, 0.07); for (const k of [-0.15, 0, 0.15]) p.rod(e * 0.24, 0.08, 0.12, e * 0.24 + k, 0.02, 0.46 - Math.abs(k) * 0.4, 0.05);
      }
      p.at(0, 0, -0.4, 0, () => { for (const k of fine ? [-1, 1, 0] : [0]) cut(p, plume(1, 0, 0.8, PI + k * 0.24, 0.96, fine ? 0.17 : 0.36), k ? -0.08 : -0.03, k ? -0.03 : 0.03); });
    }
    for (const e of [-1, 1]) p.at(e * 0.22, 0, -0.12, e * 0.5, () => {
      gold(); FLIGHT.forEach(([u, v, a, l, w], i) => { if (!d ? i % 4 !== 1 : !fine && i % 2) return; cut(p, plume(e, u, v, a, l, d ? (fine ? w : w * 1.8) : w * 3), -0.09 - i * 0.02, -0.04 - i * 0.02); });
      if (!d) return;
      // Enamel over the roots of the feathers, and the arm that carries them.
      if (fine) { blue(); FLIGHT.forEach(([u, v, a, l, w], i) => { p.flat(plume(e, u, v, a + 0.12, l * 0.56, w * 0.92), 0.02 + i * 0.02); }); p.ink(ROSE, M.paint, { glow: 0.3 }); FLIGHT.forEach(([u, v, a, l, w], i) => { p.flat(plume(e, u, v, a + 0.12, l * 0.36, w * 0.7), 0.23 + i * 0.004); }); }
      if (fine) gold(); else blue();
      cut(p, ([[-0.16, 0.8], [-0.02, 1.32], [0.36, 1.74], [0.74, 2.12], [0.98, 2.2], [1.13, 2.04], [1.02, 1.8], [0.74, 1.52], [0.4, 1.14], [0.2, 0.78]] as Pt[]).map(([x, y]): Pt => [e * x, y]), -0.12, 0.29);
    });
    if (!fine) { if (d) p.ink(DARK, M.paint).rod(0, 2.12, 0.36, 0, 1.96, 0.62, 0.08); return; }
    // The hood of a falcon with the dark stripe under the eye, a jewelled collar, the eyes and the hooked beak.
    blue(); p.lathe([[0.27, 1.78], [0.32, 1.96], [0.345, 2.14], [0.295, 2.35], [0.16, 2.485], [0.01, 2.515]], 0, 0, 0.07, 8, true, 1.5, 2 * PI - 3);
    for (const e of [-1, 1]) p.lathe([[0.3, 1.9], [0.34, 2.02], [0.345, 2.14]], 0, 0, 0.07, 2, true, e > 0 ? 0.72 : -1.08, 0.36);
    p.ink(ROSE, M.paint, { glow: 0.4 }).lathe([[0.505, 1.4], [0.47, 1.58], [0.375, 1.74]], 0, 0, 0.012, 8, true, -1.3, 2.6); p.ink(HONEY, M.paint, { glow: 0.6 }).lathe([[0.535, 1.32], [0.515, 1.41]], 0, 0, 0.012, 8, true, -1.3, 2.6).lathe([[0.385, 1.73], [0.335, 1.8]], 0, 0, 0.012, 8, true, -1.3, 2.6);
    for (const e of [-1, 1]) p.at(0, 0, 0.07, e * 0.8, () => { p.ink(DARK, M.paint).box(-0.05, 0.04, 2.15, 2.23, 0.3, 0.345, "db"); gold(); p.box(-0.13, 0.12, 2.24, 2.3, 0.24, 0.39, "b"); });
    p.ink(DARK, M.paint); tube(p, [0, 2.14, 0.32], [0, 2.1, 0.52], 0.13, 0.09, 6); tube(p, [0, 2.1, 0.52], [0, 1.94, 0.6], 0.09, 0.02, 6);
  });
}
/** The outline of one feather on the wing at side e. */
function plume(e: number, u: number, v: number, a: number, l: number, w: number): Pt[] {
  const s = sin(a), c = cos(a); return ([[0, -0.45], [0.6, -1], [0.88, -0.7], [1, 0.1], [0.86, 0.9], [0.55, 1], [0, 0.45]] as const).map(([k, q]): Pt => [e * (u + s * l * k + c * w * q), v + c * l * k - s * w * q]);
}
/** A brass telescope on a stone post, for looking at the city. It points along -z. */
export function telescope(p: Press, x: number, y: number, z: number, d: Level) {
  if (!d) return;
  p.ink(MARBLE, M.block, { glow: 0.4 }).lathe([[0.42, 0], [0.3, 0.2], [0.24, 1.3], [0.36, 1.45], [0.02, 1.46]], x, y, z, d > 1 ? 7 : 4, true);
  p.ink(GOLD, M.iron, { glow: 0.2 }); tube(p, [x, y + 1.62, z + 0.62], [x, y + 1.86, z - 0.1], 0.1, 0.12, d > 1 ? 7 : 4, true); tube(p, [x, y + 1.86, z - 0.1], [x, y + 2.12, z - 0.9], 0.16, 0.18, d > 1 ? 7 : 4, true); if (d > 1) p.rod(x, y + 1.45, z, x, y + 1.8, z, 0.06);
}
