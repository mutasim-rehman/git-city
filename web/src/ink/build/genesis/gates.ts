import { M, PI, around, board, cos, footing, hole, hood, max, min, person, sin, type Draw, type Level, type Pt } from "../places/kit";
import { GATES } from "@/lib/city/genesis/drive";
import { BLUSH, DARK, GOLD, HONEY, INDIGO, MARBLE, PLAIN, RED, ROSE, SHELL, WARM, bow, colonnade, column, lotusLamp, parapet, petal, scallop, windows } from "./palaceKit";
import { CLIPPED } from "./palaceGarden";
import { falcon } from "./palaceStatues";

/**
 * The gatehouse of Genesis Palace. The private drive runs through it along z, under an arch twelve wide and twelve high.
 * It is built of the red stone of the great wall, inlaid with white, and carries the bow roof and the lotus of the palace,
 * so whoever comes up the road knows what waits at the top. Its front, +z, looks at the visitor. The hill climbs on the
 * left, where a stepped wall goes up with it, and falls away on the right, where the guard room stands on a bastion.
 */
const ground = footing(GATES);
const ARCH = { w: 12.4, spring: 8.6, rise: 3.6 }, HALF = 9.6, DEEP = 3.4, TOP = 14.6;

export const gates: Draw = (p, high, d, out) => {
  const near = d > 0, fine = d > 1;
  arch();
  for (const e of [-1, 1]) { tower(e); if (near) leaf(e); }
  climb();
  bastion();
  guard();
  if (fine) for (const [x, z, yaw, pose, k, look] of [[-7.4, 6, 0.2, 5, 1, "sadri"], [7.6, 5.4, -0.3, 5, 2, "sadri"], [17.4, 5.4, 0.4, 3, 3, "office"], [10.8, -7, 2.6, 2, 4, "kameez"], [11.6, -8.2, -0.6, 2, 5, "elder"]] as const) person(p, out, x, 0, z, yaw, k * 53 + 11, pose, look);

  /** The great arch: a scalloped opening between red piers, a sunrise over it and the lotus on the ridge. */
  function arch() {
    const { w, spring, rise } = ARCH, g = fine ? scallop(0, w, spring, rise, 0, 4, 3) : hole("point", 0, w, 0, spring, rise, near ? 3 : 2);
    for (const yaw of [0, PI]) p.at(0, 0, 0, yaw, () => {
      const front = yaw === 0;
      p.ink(RED, M.block, { glow: 0.24 }); for (const e of [-1, 1]) p.face(e > 0 ? w / 2 : -HALF, e > 0 ? HALF : -w / 2, -1.4, TOP, DEEP); p.ribbon(g.head, g.head.map(([x]): Pt => [x, TOP]), DEEP);
      // A white frame round the opening, inlaid panels on the piers, and the rising sun in the spandrel.
      p.ink(MARBLE, M.paint, { glow: 0.5 }); for (const e of [-1, 1]) p.face(e * 6.5 - 0.3, e * 6.5 + 0.3, 0, spring, DEEP + 0.05);
      p.ribbon(g.head.map(([x, y]): Pt => [x, y]), g.head.map(([x, y]): Pt => [x * 1.05, y + 0.62]), DEEP + 0.05);
      p.face(-HALF, HALF, 12.95, 13.2, DEEP + 0.05);
      if (near) for (const e of [-1, 1]) { p.ink(INDIGO, M.paint, { glow: 0.2 }).face(e * 8.2 - 0.62, e * 8.2 + 0.62, 1.8, 7.6, DEEP + 0.05); p.ink(MARBLE, M.paint, { glow: 0.5 }); for (const [y0, y1] of [[1.5, 1.8], [7.6, 7.9]] as const) p.face(e * 8.2 - 0.92, e * 8.2 + 0.92, y0, y1, DEEP + 0.06); if (fine) { p.ink(GOLD, M.paint, { glow: 0.5, line: 0 }); for (let i = 0; i < 5; i++) { const y = 2.5 + i * 1.1; p.quad(e * 8.2, y - 0.46, DEEP + 0.08, e * 8.2 + 0.44, y, DEEP + 0.08, e * 8.2, y + 0.46, DEEP + 0.08, e * 8.2 - 0.44, y, DEEP + 0.08); } } }
      p.ink(INDIGO, M.paint, { glow: 0.2 }).face(-HALF, HALF, 13.2, TOP, DEEP + 0.04);
      if (front) board(p, out, "home_palace", 0, 13.9, DEEP + 0.06, 9.4, GOLD, 0.12);
      else if (near) { p.ink(GOLD, M.paint, { glow: 0.4, line: 0 }); for (let i = 0; i < 11; i++) { const x = -HALF + 0.9 + i * 1.74; p.quad(x, 13.4, DEEP + 0.07, x + 0.5, 13.9, DEEP + 0.07, x, 14.4, DEEP + 0.07, x - 0.5, 13.9, DEEP + 0.07); } }
    });
    for (const e of [-1, 1]) p.at(e * HALF, 0, 0, e * (PI / 2), () => p.ink(RED, M.block, { glow: 0.2 }).face(-DEEP, DEEP, 0, TOP, 0));
    if (near) {
      // The passage: a dado of white stone, red walls and a ceiling of gold stars.
      p.ink(RED, M.block, { hollow: 0.05, glow: 0.7 }).sleeve([[-w / 2, 2], ...g.head, [w / 2, 2]], -DEEP, DEEP); p.ink(MARBLE, M.block, { glow: 0.6 }); for (const e of [-1, 1]) p.at(e * (w / 2 - 0.12), 0, 0, -e * (PI / 2), () => p.box(-DEEP - 0.1, DEEP + 0.1, 0, 2, -0.12, 0, "bd"));
      for (const z of [-1.7, 1.7]) lotusLampDown(z);
    } else p.ink(HONEY, M.glass, { phase: 31, line: 1 }).quad(-w / 2, 8.6, 0, w / 2, 8.6, 0, w / 2, 12.6, 0, -w / 2, 12.6, 0, PLAIN);
    p.shine(0, 0, 0, 13, 1.3, 1); p.shine(0, 0, 9, 12, 1, 1);
    p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-HALF - 0.3, HALF + 0.3, TOP - 0.1, TOP + 0.4, -DEEP - 0.3, DEEP + 0.3, near ? "" : "u");
    const top = bow(p, HALF, DEEP, TOP + 0.4, 4, d, { over: 1.8, droop: 1.5, finials: 2, glow: 0.06 });
    p.at(0, top - 0.3, 0, 0, () => {
      if (!near) return void p.ink(ROSE, M.paint, { glow: 0.6 }).lathe([[0.7, 0], [2.6, 1.4], [0.02, 4.4]], 0, 0, 0, 5, false);
      const ring = (turn: number, path: [Pt, Pt, Pt, Pt], wide: number) => { for (let i = 0; i < 6; i++) p.at(0, 0, 0, ((i + turn) / 6) * 2 * PI, () => petal(p, path, wide, fine ? 1 : 0, { heart: [SHELL, BLUSH, ROSE], rim: MARBLE, into: SHELL, cup: 0.3, glow: [0.9, 0.5] })); };
      p.ink(GOLD, M.paint, { glow: 0.3 }).lathe([[1.6, -0.6], [0.7, 0.2], [1.1, 0.7]], 0, 0, 0, fine ? 8 : 5, true);
      ring(0, [[0.8, 0.5], [2, 0.2], [2.9, 0.9], [3.2, 2]], 1.25); ring(0.5, [[0.7, 0.6], [1.9, 0.9], [2.1, 2.4], [1.6, 3.6]], 1.1);
      p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.5, 0.6], [0.8, 1.8], [0.5, 3], [0.02, 4.6]], 0, 0, 0, fine ? 7 : 4, true);
    });
  }
  function lotusLampDown(z: number) { p.ink(DARK, M.iron).rod(0, 11.8, z, 0, 9.9, z, 0.04); p.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.06, 8.1], [0.5, 8.7], [0.62, 9.3], [0.1, 9.9]], 0, 0, z, fine ? 8 : 4, true); }

  /** A lantern tower on each side: a red base, an open room full of light, a curved roof. */
  function tower(e: number) {
    p.at(e * (HALF + 2.7), 0, 0, 0, () => {
      const t = 2.7, h = 11.6;
      around(p, t, t, (w, z) => {
        p.ink(RED, M.block, { glow: 0.24 }).face(-w, w, e > 0 ? -7 : -1.4, h, z); p.ink(MARBLE, M.paint, { glow: 0.5 }).face(-w, w, h - 0.6, h, z + 0.05);
        if (!near) return;
        const g = hole("round", 0, 2.6, 2.4, 6.4, 1.3, fine ? 4 : 1); p.ink(SHELL, M.jali, { phase: 85, glow: 0.8 }).flat([[-1.3, 2.4], [1.3, 2.4], ...[...g.head].reverse()], z + 0.05);
        if (fine) p.ink(MARBLE, M.paint, { glow: 0.5 }).box(-1.7, 1.7, 2, 2.3, z, z + 0.3, "bd").box(-w, w, 0, 0.7, z, z + 0.2, "bdlr");
      });
      high.at(e * (HALF + 2.7), h, 0, 0, () => {
        high.ink(MARBLE, M.block, { glow: 0.4 }).box(-t - 0.4, t + 0.4, 0, 0.4, -t - 0.4, t + 0.4, "");
        around(high, t, t, (w, z, i) => {
          if (!near) { high.ink(HONEY, M.glass, { phase: 66, line: 1 }).quad(-w, 0.4, z - 0.2, w, 0.4, z - 0.2, w, 4.4, z - 0.2, -w, 4.4, z - 0.2, PLAIN); high.ink(MARBLE, M.paint, { glow: 0.7 }).face(-w, w, 4.2, 5.2, z); return; }
          const g = hole(fine ? "ogee" : "point", 0, 2 * w - 0.9, 3.2, 3.2, 1.4, 2); high.ink(MARBLE, M.paint, { glow: 0.6 }); for (const s of [-1, 1]) high.face(s < 0 ? -w : w - 0.45, s < 0 ? -w + 0.45 : w, 3.2, 5.2, z); high.ribbon(g.head, g.head.map(([x]): Pt => [x, 5.2]), z);
          column(high, -w + 0.3, 0.4, z - 0.3, 2.85, 0.26, 1, MARBLE, 0.7); parapet(high, -w, w, 0.4, z + 0.15, 1, MARBLE, 0.5); void i;
        });
        if (near) high.ink(HONEY, M.lamp, { phase: 8 }).lathe([[0.3, 1], [0.95, 2], [1, 3], [0.1, 4.2]], 0, 0, 0, fine ? 8 : 5, true);
        bow(high, t, t, 5.2, 3.4, d, { over: 1.5, droop: 1.1, finials: 1, glow: 0.1 });
      });
      p.shine(0, 0, t + 1.6, 9, 1, 1);
    });
  }
  /** On the hill side the wall climbs in steps and ends in a falcon that looks down on the road. */
  function climb() {
    const n = near ? 5 : 2, x0 = -HALF - 5.2, x1 = -30, at = (i: number) => x0 + ((x1 - x0) * i) / n; let top = 2.6;
    for (let i = 0; i < n; i++) {
      const a = at(i + 1), b = at(i), low = min(ground(a, 1), ground(b, 1), ground(a, -1), ground(b, -1)) - 1.4; top = max(top, max(ground(a, 0), ground(b, 0)) + 2.2);
      p.ink(RED, M.block, { glow: 0.2 }).box(a, b, low, top, -0.7, 0.7, i < n - 1 ? "du" : "du"); p.ink(MARBLE, M.block, { glow: 0.4 }).box(a - 0.2, b + 0.2, top, top + 0.4, -0.95, 0.95, near ? "d" : "dlr");
      if (near) { p.ink(MARBLE, M.paint, { glow: 0.5 }).lathe([[0.36, 0], [0.5, 0.4], [0.05, 1.2]], b - 0.5, top + 0.4, 0, fine ? 6 : 4, true); }
    }
    p.at(-32, 0, 0, 0, () => { const y = ground(-32, 0); p.ink(RED, M.block, { glow: 0.2 }).box(-1.9, 1.9, y - 3, top + 0.8, -1.9, 1.9, "d"); p.at(0, top + 0.8, 0, 0.2, () => falcon(p, d, 1.6)); });
  }
  /** On the valley side a round bastion grows out of the slope and carries the guard room and a look-out. */
  function bastion() {
    const x0 = HALF + 5.2, x1 = HALF + 14.6, D = 4.2, foot = -19;
    for (const [yaw, w, z, x] of [[0, (x1 - x0) / 2, D, (x0 + x1) / 2], [PI, (x1 - x0) / 2, D, (x0 + x1) / 2]] as const) p.at(x, 0, 0, yaw, () => {
      const g = hole("round", 0, 4.6, -12, -6, 2.2, fine ? 4 : 1); p.ink(RED, M.block, { glow: 0.22 }).face(-w, w, foot, -0.1, z); p.ink(MARBLE, M.block, { glow: 0.4 }).box(-w, w, -0.7, -0.1, z, z + 0.4, "bdlr"); if (!near) return;
      p.ink(DARK, M.paint, { hollow: 0.2, glow: 0.4 }).flat([[-2.3, -12], [2.3, -12], ...[...g.head].reverse()], z + 0.04); hood(p.ink(MARBLE, M.block, { glow: 0.4 }), g, 0.4, z, z + 0.2, 0, false);
    });
    p.ink(WARM, M.paving).slab(x0, x1 + 3, -D, D, -0.08);
    p.at(x1 + 2.2, 0, 0, 0, () => {
      const n = fine ? 12 : near ? 8 : 6; p.ink(RED, M.block, { glow: 0.24 }).lathe([[6.2, foot - 3], [5.2, -8], [4.9, -0.8]], 0, 0, 0, n, false); p.ink(MARBLE, M.block, { glow: 0.4 }).lathe([[4.9, -0.8], [5.4, -0.5], [5.4, 0], [0.02, 0.01]], 0, 0, 0, n, false);
      if (near) for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; if (sin(a) < -0.5) continue; p.at(0, 0, 0, a, () => parapet(p, -2, 2, 0, 4.9, d, MARBLE, 0.4)); }
      p.at(1, 0, 0, 0, () => falcon(p, d, 2.6)); p.shine(0, 0, 0, 7, 1, 1);
    });
  }
  /** The gate leaves: dark metal with gilded points, folded back into the grounds. */
  function leaf(e: number) {
    p.at(e * (ARCH.w / 2 - 0.35), 0, -DEEP + 0.4, e < 0 ? PI / 2 - 0.16 : PI / 2 + 0.16, () => {
      const L = 5.8, n = fine ? 9 : 4, tall = (u: number) => 6.2 + 1.5 * sin((u * PI) / 2);
      p.ink(DARK, M.iron).box(0, 0.24, 0.1, 7, -0.12, 0.12, "d").box(L - 0.2, L, 0.1, tall(1) + 0.5, -0.1, 0.1, "d").box(0, L, 0.2, 0.44, -0.09, 0.09, "lr").box(0, L, 1.9, 2.1, -0.08, 0.08, "lr");
      for (let i = 0; i < n; i++) p.rod((L * i) / n, tall(i / n), 0, (L * (i + 1)) / n, tall((i + 1) / n), 0, 0.1);
      for (let i = 1; i < n; i++) { const u = i / n, X = L * u; p.ink(DARK, M.iron, { line: 1 }).box(X - 0.05, X + 0.05, 0.4, tall(u) + 0.4, -0.05, 0.05, "ud"); if (fine) p.ink(GOLD, M.iron, { line: 1 }).lathe([[0.03, 0.3], [0.13, 0.52], [0.01, 1]], X, tall(u), 0, 4, false); }
      // A gilded lotus in the middle of each leaf.
      for (const yaw of [0, PI]) p.at(L / 2, 4.2, 0, yaw, () => { p.ink(GOLD, M.paint, { glow: 0.4, line: 1 }); for (const [a, r] of [[0, 1.5], [0.62, 1.3], [-0.62, 1.3], [1.2, 1], [-1.2, 1]] as const) { const c = cos(a), s = sin(a), q = 0.3; p.quad(0, -0.7, 0.13, s * r * 0.5 + c * q, -0.7 + c * r * 0.5 - s * q, 0.14, s * r, -0.7 + c * r, 0.13, s * r * 0.5 - c * q, -0.7 + c * r * 0.5 + s * q, 0.14); } });
    });
  }
  /** The guard room, with a lit window and a bench under its eaves. */
  function guard() {
    p.at(HALF + 9.9, 0, 0, 0, () => {
      const W = 4.2, D = 3, h = 5.4;
      p.ink(MARBLE, M.block, { glow: 0.2 }).box(-W - 0.2, W + 0.2, 0, 0.3, -D - 0.2, D + 0.9, "db");
      p.at(0, 0.3, 0, 0, () => {
        around(p, W, D, (w, z, i) => (i === 0 ? colonnade(p, w, h, z, 3, d, { eave: 0, rail: false, deep: 1.6, head: 1.6, glow: 0.4, back: WARM }) : windows(p, w, h, z, i % 2 ? 1 : 2, Math.min(d, 1) as Level, { eave: 0, rail: false, head: 1.5, seed: i })));
        bow(p, W, D, h, 2.6, d, { over: 1.3, droop: 0.9, finials: 1, glow: 0.05 });
      });
      p.shine(0, 0.3, 1.6, 7, 1, 0);
    });
    if (!near) return;
    // Clipped yew and lotus lamps either side of the way in.
    for (const e of [-1, 1]) { lotusLamp(p, e * (HALF + 2.7), 0.7, DEEP + 2.4, 0.8, d); p.ink(MARBLE, M.block, { glow: 0.3 }).box(e * (HALF + 2.7) - 0.6, e * (HALF + 2.7) + 0.6, 0, 0.7, DEEP + 1.8, DEEP + 3, "d"); p.ink(CLIPPED, M.leaf).lathe([[0.5, 0], [1.1, 0.8], [0.8, 2.6], [0.04, 5.2]], e * (HALF + 6), 0, DEEP + 1, fine ? 8 : 5, true); }
  }
};
