import { MURAL_PAINTS as P, flip, oval, soft } from "../murals";
import { C, M, board, type Extras, type Press, type Pt } from "./kit";

/**
 * The film of the week, painted by hand on a board as wide as the cinema. Every shape is
 * cut like paper, so the faces stay sharp from across the street.
 * The board is 22 wide and 12.6 high, with x = 0 in the middle and y = 0 at its foot.
 */
export const HOARDING = { w: 22, h: 12.6 };

type Cut = (color: string, o: Pt[], z: number) => void;
const place = (x: number, y: number, k: number, turn = 0) => (o: Pt[]): Pt[] => o.map(([u, v]) => [x + k * (u * Math.cos(turn) - v * Math.sin(turn)), y + k * (u * Math.sin(turn) + v * Math.cos(turn))]);
const stroke = (cut: Cut, c: string, o: Pt[], wide: number, z: number) => {
  for (let i = 1; i < o.length; i++) { const [a, b] = o[i - 1]!, [u, v] = o[i]!, l = Math.hypot(u - a, v - b) || 1, x = (-(v - b) / l) * wide / 2, y = ((u - a) / l) * wide / 2; cut(c, [[a - x, b - y], [u - x, v - y], [u + x, v + y], [a + x, b + y]], z); }
};

/** The hero: half his face in the last light, half in shadow. */
function hero(cut: Cut, at: (o: Pt[]) => Pt[], z: number) {
  const c = (paint: string, o: Pt[], k: number) => cut(paint, at(o), z + k);
  c(P.deep, soft([[-5.2, -0.6], [-4.6, 1.9], [-1.8, 3.2], [1.8, 3.2], [4.4, 1.9], [5.0, -0.6]], 1), 0);
  c(P.crimson, [[-1.6, 3.3], [-0.3, -0.6], [0.4, -0.6], [1.6, 3.3], [0, 2.1]], 1);
  c(P.tan, soft([[-1.05, 4.6], [-1.2, 3.0], [0, 2.2], [1.2, 3.0], [1.05, 4.6]], 1), 2);
  c(P.cream, [[-1.3, 3.5], [-2.4, 2.9], [-1.5, 1.3], [-0.2, 2.4]], 3); c(P.bone, [[1.3, 3.5], [2.4, 2.9], [1.5, 1.3], [0.2, 2.4]], 3);
  for (const e of [-1, 1]) c(e < 0 ? P.amber : P.clay, soft([[e * 2.0, 7.0], [e * 2.7, 7.1], [e * 2.6, 6.1], [e * 1.9, 5.7]], 1), 2);
  c(P.amber, soft([[-2.1, 8.8], [-2.25, 6.9], [-2.0, 5.3], [-1.15, 3.9], [0, 3.35], [1.15, 3.9], [2.0, 5.3], [2.25, 6.9], [2.1, 8.8]], 1), 4);
  c(P.clay, [[0.1, 3.4], [1.05, 3.9], [1.9, 5.3], [2.15, 6.9], [2.0, 8.6], [0.4, 8.6], [0.75, 7.3], [0.25, 6.9], [0.65, 5.85], [0.2, 5.5]], 5);
  c(P.gold, [[-1.95, 7.4], [-1.9, 5.7], [-1.45, 4.6], [-1.35, 5.8], [-1.55, 7.4]], 5);
  c(P.tan, [[-0.42, 5.72], [0, 5.5], [0.62, 5.8], [0.3, 6.1]], 6);
  const brow: Pt[] = [[0.38, 7.25], [0.5, 7.62], [1.25, 7.95], [2.0, 7.6], [1.3, 7.55]], eye: Pt[] = [[0.42, 6.85], [1.0, 7.18], [1.7, 6.9], [1.05, 6.62]];
  for (const o of [(q: Pt[]) => q, flip]) { c(P.ink, o(brow), 7); c(P.cream, o(eye), 7); c(P.ink, o(oval(1.02, 6.92, 0.24, 0.27, 8)), 8); c(P.ink, o(soft([[0, 5.3], [0.5, 5.42], [1.3, 5.15], [1.75, 4.75], [1.2, 4.72], [0, 5.0]], 1)), 7); }
  c(P.wine, [[-0.55, 4.55], [0, 4.62], [0.55, 4.55], [0, 4.25]], 7);
  // A quiff that took longer than the script.
  c(P.ink, soft([[-2.35, 6.7], [-2.75, 8.7], [-2.0, 10.4], [0.4, 11.3], [2.7, 10.7], [3.1, 9.3], [2.45, 7.0], [2.2, 8.4], [1.2, 9.1], [-0.6, 8.6], [-1.7, 9.0], [-2.1, 7.6]], 1), 8);
  c(P.indigo, soft([[-1.4, 9.6], [0.4, 10.7], [2.3, 10.1], [0.6, 10.1]], 1), 9);
}
/** The heroine, with her dupatta caught by the wind. */
function heroine(cut: Cut, at: (o: Pt[]) => Pt[], z: number) {
  const c = (paint: string, o: Pt[], k: number) => cut(paint, at(o), z + k);
  c(P.rose, soft([[-3.4, -0.6], [-2.8, 3.0], [-2.75, 7.8], [-1.5, 10.3], [0.7, 10.8], [2.7, 9.6], [3.3, 7.6], [5.0, 6.4], [7.6, 7.4], [9.9, 6.4], [7.7, 5.2], [5.2, 3.6], [4.2, 1.2], [4.0, -0.6]], 1), 0);
  c(P.crimson, soft([[2.4, 9.0], [3.1, 7.2], [5.0, 5.9], [7.4, 6.6], [9.3, 6.2], [7.2, 5.6], [4.9, 4.2], [3.6, 1.6], [3.2, -0.4], [2.4, 1.8], [2.7, 5.4]], 1), 1);
  c(P.ink, soft([[-2.1, 4.2], [-2.35, 7.6], [-1.4, 9.3], [0, 9.8], [1.4, 9.3], [2.35, 7.6], [2.2, 4.0], [0, 3.2]], 1), 2);
  c(P.tan, soft([[-0.8, 4.4], [-0.9, 2.6], [0, 1.9], [0.9, 2.6], [0.8, 4.4]], 1), 3);
  c(P.amber, soft([[-1.62, 7.4], [-1.75, 6.2], [-1.45, 4.9], [-0.75, 3.8], [0, 3.4], [0.75, 3.8], [1.45, 4.9], [1.75, 6.2], [1.62, 7.4], [0.9, 8.3], [0, 8.75], [-0.9, 8.3]], 1), 4);
  c(P.clay, [[-0.2, 3.5], [-0.8, 3.95], [-1.42, 4.95], [-1.68, 6.2], [-1.55, 7.3], [-0.95, 8.0], [-0.9, 6.9], [-0.45, 6.6], [-0.75, 5.4], [-0.3, 5.1]], 5);
  c(P.tan, [[-0.3, 5.3], [0.02, 5.12], [0.34, 5.32], [0.05, 5.5]], 6);
  for (const o of [(q: Pt[]) => q, flip]) {
    c(P.cream, o([[0.34, 6.2], [0.85, 6.58], [1.5, 6.36], [0.9, 5.98]]), 6); c(P.ink, o(oval(0.92, 6.28, 0.25, 0.29, 8)), 7);
    c(P.ink, o([[0.28, 6.2], [0.82, 6.72], [1.75, 6.62], [1.45, 6.38], [0.86, 6.56]]), 7); c(P.ink, o([[0.32, 7.0], [0.9, 7.36], [1.6, 7.1], [0.9, 7.18]]), 7);
    c(P.gold, o(oval(1.86, 4.7, 0.3, 0.42, 8)), 6);
  }
  c(P.crimson, [[-0.6, 4.56], [-0.2, 4.74], [0, 4.66], [0.2, 4.74], [0.6, 4.56], [0.2, 4.24], [-0.2, 4.24]], 7);
  c(P.gold, [[-0.07, 9.7], [0.07, 9.7], [0.07, 8.3], [0.24, 8.05], [0, 7.7], [-0.24, 8.05], [-0.07, 8.3]], 7);
}
/** The yellow coupe of the film, coming round the last bend. */
function racer(cut: Cut, at: (o: Pt[]) => Pt[], z: number) {
  const c = (paint: string, o: Pt[], k: number) => cut(paint, at(o), z + k);
  for (let i = 0; i < 4; i++) c(P.cream, [[2.9, 0.7 + i * 0.5], [6.0 - i * 0.5, 0.86 + i * 0.5], [2.9, 0.84 + i * 0.5]], 0);
  c(P.ink, soft([[-3.2, 0.1], [3.3, 0.1], [2.8, 0.5], [-2.8, 0.5]], 1), 0);
  c(P.ochre, soft([[-3.1, 0.5], [-3.25, 1.35], [-2.3, 1.75], [-1.3, 2.85], [1.1, 2.95], [2.1, 1.95], [3.05, 1.75], [3.15, 0.6]], 1), 1);
  c(P.gold, [[-3.1, 1.25], [-2.2, 1.7], [2.2, 1.85], [3.0, 1.7], [3.0, 1.5], [-3.1, 1.05]], 2);
  c(P.deep, [[-1.95, 1.8], [-1.15, 2.6], [-0.1, 2.65], [-0.1, 1.85]], 2); c(P.deep, [[0.1, 1.85], [0.1, 2.65], [0.95, 2.62], [1.65, 1.92]], 2);
  c(P.sky, [[-1.6, 1.9], [-1.1, 2.45], [-0.8, 2.45], [-1.2, 1.9]], 3);
  for (const x of [-1.95, 1.95]) { c(P.ink, oval(x, 0.6, 0.66, 0.66, 12), 3); c(P.bone, oval(x, 0.6, 0.36, 0.36, 8), 4); }
  c(P.cream, oval(-3.0, 1.12, 0.24, 0.26, 8), 3); c(P.crimson, [[-3.1, 0.78], [3.1, 0.78], [3.1, 0.6], [-3.1, 0.6]], 2);
}

/** Paint it on the wall in front of you, centred on x, with its foot at y. */
export function hoarding(p: Press, out: Extras, x: number, y: number, k: number, fine: boolean) {
  const { w, h } = HOARDING, W = w / 2, lift = (z: number) => 0.06 + z * 0.021;
  p.at(x, y, 0, 0, () => {
    const cut: Cut = (paint, o, z) => void p.ink(paint, M.plaster, { phase: 116, line: 2 }).flat(o.map(([u, v]): Pt => [Math.max(-W + 0.3, Math.min(W - 0.3, u)) * k, Math.max(0.3, Math.min(h - 0.3, v)) * k]), lift(z));
    p.ink(P.cream, M.plaster, { phase: 116 }).face(-W * k, W * k, 0, h * k, lift(0));
    // A burning sky over blue hills.
    cut(P.red, [[-W, 0], [W, 0], [W, h], [-W, h]], 1);
    cut(P.ochre, [[-W, 0], [W, 0], [W, 8.6], [4, 9.4], [-3, 8.4], [-W, 9.3]], 2);
    cut(P.gold, [[-W, 0], [W, 0], [W, 6.9], [5, 7.6], [-1, 6.6], [-W, 7.4]], 3);
    cut(P.cream, oval(6.6, 8.1, 2.7, 2.7, fine ? 24 : 12), 4);
    cut(P.crimson, soft([[-W, 0], [W, 0], [W, 6.2], [9.4, 7.6], [7.9, 6.4], [6.2, 7.9], [4.3, 6.0], [2.2, 6.8], [0, 5.2], [-W, 6.0]], 1), 5);
    cut(P.wine, soft([[-W, 0], [W, 0], [W, 4.4], [9.2, 5.6], [7.0, 4.4], [4.8, 5.4], [2.6, 3.8], [-W, 4.2]], 1), 6);
    if (fine) {
      // The night train crosses the valley on its arches.
      cut(P.deep, [[4.4, 4.9], [W, 5.4], [W, 5.9], [4.4, 5.4]], 7);
      for (let i = 0; i < 6; i++) cut(P.gold, oval(5.2 + i * 1.0, 4.95 + i * 0.075, 0.3, 0.42, 8, 0, Math.PI), 8);
      for (let i = 0; i < 4; i++) { const a = 6.6 + i * 1.12, b = 5.62 + i * 0.085; cut(P.leaf, [[a, b], [a + 1.0, b + 0.075], [a + 1.0, b + 0.62], [a, b + 0.55]], 8); for (let j = 0; j < 3; j++) cut(P.gold, [[a + 0.14 + j * 0.29, b + 0.26], [a + 0.32 + j * 0.29, b + 0.27], [a + 0.32 + j * 0.29, b + 0.47], [a + 0.14 + j * 0.29, b + 0.46]], 9); }
      cut(P.ink, [[5.4, 5.52], [6.5, 5.6], [6.5, 6.2], [6.1, 6.2], [6.05, 5.95], [5.8, 5.93], [5.8, 6.3], [5.62, 6.3], [5.6, 5.9], [5.36, 5.86]], 8);
      cut(P.cream, soft([[5.7, 6.35], [6.3, 6.9], [7.4, 6.8], [8.6, 7.3], [7.6, 7.35], [6.4, 7.3], [5.6, 6.8]], 1), 8);
    }
    // The road swings down to the front.
    cut(P.ink, soft([[2.2, 0], [W, 0], [W, 1.2], [7.4, 2.6], [5.8, 3.7], [6.9, 4.4], [6.4, 4.5], [4.4, 3.7], [4.6, 2.4]], 1), 9);
    if (fine) stroke(cut, P.cream, [[8.4, 1.0], [6.4, 2.4], [5.2, 3.5]], 0.14, 10);
    heroine(cut, place(-0.5, -0.4, 1.0, -0.06), 10);
    hero(cut, place(-6.4, -0.6, 1.08, 0.04), 18);
    racer(cut, place(6.2, 0.5, 1.28, 0.05), 12);
    // Monsoon rain, in slanting strokes across the dark side.
    if (fine) for (let i = 0; i < 17; i++) { const a = -10.6 + ((i * 3.7) % 21), b = 3 + ((i * 2.9) % 8.5); cut(P.cream, [[a, b], [a + 0.06, b], [a + 0.62, b + 1.7], [a + 0.5, b + 1.7]], i % 3 ? 11 : 28); }
    for (const [a, b, u, v] of [[-W, -W + 0.3, 0, h], [W - 0.3, W, 0, h], [-W, W, 0, 0.3], [-W, W, h - 0.3, h]] as const) p.ink(C.wood).box(a * k, b * k, u * k, v * k, 0, lift(30), "b");
    p.at(0, 0, lift(28), 0, () => board(p, out, "tonight", -1.6 * k, 1.35 * k, 0, 12.4 * k, C.wine, 0.08));
  });
}
