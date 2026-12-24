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

/** A falcon with half-raised wings, two and a half high, looking along +z. It stands on a plinth `base` high. */
export function falcon(p: Press, d: Level, base = 2.2, stone: string = MARBLE) {
  const fine = d > 1;
  p.ink(MARBLE, M.block, { glow: 0.4 }).box(-0.8, 0.8, 0, base - 0.3, -0.8, 0.8, "ud"); p.box(-1, 1, base - 0.3, base, -1, 1, d ? "" : "d");
  if (d) { p.box(-0.98, 0.98, 0, 0.36, -0.98, 0.98, "d"); p.ink(INDIGO, M.paint, { glow: 0.2 }); for (const yaw of [0, PI / 2, PI, -PI / 2]) p.at(0, 0, 0, yaw, () => p.face(-0.5, 0.5, 0.62, base - 0.56, 0.82)); }
  p.at(0, base, 0, 0, () => {
    const pale = () => p.ink(stone, M.paint, { glow: 0.5 }), wing: Pt[] = [[0, 0.5], [0.24, 1.3], [0.72, 2.2], [1.3, 2.95], [1.42, 2.3], [1.22, 2.1], [1.26, 1.62], [1.02, 1.44], [1.02, 0.98], [0.76, 0.82], [0.7, 0.4], [0.36, 0.1]];
    pale();
    if (!d) { p.lathe([[0.3, 0], [0.5, 0.9], [0.3, 1.7], [0.04, 2.1]], 0, 0, 0, 4, false); for (const e of [-1, 1]) p.at(e * 0.3, 0.2, -0.15, e * 0.5, () => { for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => { const s = yaw ? -e : e; if (s > 0) p.quad(0, 0.4, 0, 0.9, 0.7, 0, 1.3, 2.9, 0, 0.2, 1.2, 0); else p.quad(-0.9, 0.7, 0, 0, 0.4, 0, -0.2, 1.2, 0, -1.3, 2.9, 0); }); }); return; }
    chain(p, [[0, 0.3, -0.34, 0.16], [0, 0.72, -0.06, 0.44], [0, 1.24, 0.12, 0.47], [0, 1.66, 0.14, 0.3], [0, 1.96, 0.2, 0.27], [0, 2.18, 0.2, 0.14]], fine ? 7 : 5);
    // The hooked beak, the eyes, legs with gold rings, and the tail.
    p.ink(GOLD, M.paint, { glow: 0.5 }).lathe([[0.12, 0], [0.02, 0.26]], 0, 1.78, 0.5, 4, true); p.rod(0, 2, 0.4, 0, 1.92, 0.62, 0.075);
    for (const e of [-1, 1]) { if (fine) p.ink(DARK).box(e * 0.2 - 0.05, e * 0.2 + 0.05, 2, 2.08, 0.34, 0.42, ""); pale(); p.rod(e * 0.2, 0.62, 0.1, e * 0.22, 0, 0.2, 0.12); p.ink(GOLD, M.paint, { glow: 0.4 }).box(e * 0.22 - 0.16, e * 0.22 + 0.16, 0, 0.1, 0.04, 0.56, "d"); }
    pale(); p.at(0, 0, -0.3, 0, () => cut(p, [[-0.2, 0.7], [-0.34, -0.5], [0.34, -0.5], [0.2, 0.7]], -0.1, 0));
    for (const e of [-1, 1]) p.at(e * 0.32, 0.25, -0.06, e * 0.62, () => {
      const o = wing.map(([x, y]): Pt => [e * x, y]); pale(); cut(p, o, -0.07, 0.07);
      if (!fine) return;
      // Long feathers, drawn as gold lines on both sides.
      p.ink(GOLD, M.paint, { glow: 0.5, line: 0 }); for (const [a, b, c, f] of [[0.34, 0.5, 1.22, 2.36], [0.44, 0.44, 1.12, 1.7], [0.42, 0.32, 0.9, 1.06]] as const) for (const z of [0.09, -0.09]) p.rod(e * a, b, z, e * c, f, z, 0.022);
    });
  });
}
/** A brass telescope on a stone post, for looking at the city. It points along -z. */
export function telescope(p: Press, x: number, y: number, z: number, d: Level) {
  if (!d) return;
  p.ink(MARBLE, M.block, { glow: 0.4 }).lathe([[0.42, 0], [0.3, 0.2], [0.24, 1.3], [0.36, 1.45], [0.02, 1.46]], x, y, z, d > 1 ? 7 : 4, true);
  p.ink(GOLD, M.iron, { glow: 0.2 }); tube(p, [x, y + 1.62, z + 0.62], [x, y + 1.86, z - 0.1], 0.1, 0.12, d > 1 ? 7 : 4, true); tube(p, [x, y + 1.86, z - 0.1], [x, y + 2.12, z - 0.9], 0.16, 0.18, d > 1 ? 7 : 4, true); if (d > 1) p.rod(x, y + 1.45, z, x, y + 1.8, z, 0.06);
}
