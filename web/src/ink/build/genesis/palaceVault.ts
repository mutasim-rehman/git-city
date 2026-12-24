import { M, type Level, type Press } from "../places/kit";
import { AZURE, HONEY, SHELL, mix, star } from "./palaceKit";

/** A ceiling painted as an evening sky, with ribs of pale stone and a gold star in every field. `lift` gives its height over x. */
export function vault(p: Press, W: number, z0: number, z1: number, lift: (x: number) => number, nx: number, nz: number, d: Level, r = 1.5) {
  const X = (i: number) => mix(-W, W, i / nx), Z = (j: number) => mix(z0, z1, j / nz), Y = Array.from({ length: nx + 1 }, (_, i) => lift(X(i)));
  p.ink(AZURE, M.paint, { glow: 0.75, line: 1 }); for (let i = 0; i < nx; i++) p.quad(X(i), Y[i]!, z0, X(i + 1), Y[i + 1]!, z0, X(i + 1), Y[i + 1]!, z1, X(i), Y[i]!, z1);
  if (!d) return;
  p.ink(SHELL, M.paint, { glow: 0.9 });
  for (let i = 0; i <= nx; i++) p.quad(X(i) - 0.2, Y[i]! - 0.16, z0, X(i) + 0.2, Y[i]! - 0.16, z0, X(i) + 0.2, Y[i]! - 0.16, z1, X(i) - 0.2, Y[i]! - 0.16, z1);
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) { const a = X(i), b = X(i + 1), z = Math.min(z1 - 0.2, Math.max(z0 + 0.2, Z(j))); p.quad(a, Y[i]! - 0.18, z - 0.2, b, Y[i + 1]! - 0.18, z - 0.2, b, Y[i + 1]! - 0.18, z + 0.2, a, Y[i]! - 0.18, z + 0.2); }
  // The stars shine by day as well, as mirror mosaic does.
  if (d > 1) { p.ink(HONEY, M.lamp, { phase: 8, line: 1 }); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (X(i) + X(i + 1)) / 2, k = (Y[i + 1]! - Y[i]!) / (X(i + 1) - X(i)), y = (Y[i]! + Y[i + 1]!) / 2 - 0.04; star(p, x, (Z(j) + Z(j + 1)) / 2, r, (u) => y + (u - x) * k, true); } }
}
