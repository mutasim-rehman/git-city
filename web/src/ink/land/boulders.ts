import { seen } from "../palette";
import { rnd } from "../build/facade";
import { M, type Press } from "../build/press";
import { model } from "../build/stamp";
import { caps, log, snag, stump } from "./deadwood";

const { cos, PI, sin } = Math;
const MOSS = seen("#8a8436");

/** A loose rock one unit wide: two or three beds of stone, each a rough outline, stepping back as they rise. */
export function boulder(p: Press, seed: number) {
  const r = rnd(seed * 31 + 5), beds = 2 + (seed % 2), n = 7, spin = r() * 6;
  let y = -0.3, R = 0.54, sx = 0, sz = 0;
  for (let b = 0; b < beds; b++) {
    const h = b ? (0.72 / (beds - 0.5)) * (0.7 + 0.5 * r()) : 0.3 + 0.62 / beds;
    const foot = Array.from({ length: n }, (_, i) => { const a = spin - ((i + 0.3 * r()) / n) * 2 * PI, k = R * (0.74 + 0.34 * r()); return [sx + cos(a) * k, sz + sin(a) * k * 0.88] as const; });
    const head = foot.map(([x, z]) => [sx + (x - sx) * (0.86 + 0.08 * r()), sz + (z - sz) * (0.86 + 0.08 * r())] as const), rise = head.map(() => y + h * (0.9 + 0.14 * r()));
    p.ink(MOSS, M.rock, { phase: 70 });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [ax, az] = foot[i]!, [bx, bz] = foot[j]!, [cx, cz] = head[j]!, [dx, dz] = head[i]!;
      p.quad(ax, y, az, bx, y, bz, cx, rise[j]!, cz, dx, rise[i]!, dz);
      p.quad(dx, rise[i]!, dz, cx, rise[j]!, cz, sx, y + h, sz, sx, y + h, sz);
    }
    y += h * 0.96;
    R *= 0.62 + 0.16 * r();
    sx += (r() - 0.5) * 0.16;
    sz += (r() - 0.5) * 0.12;
  }
}
/** The same rock from across a valley: one rough block that fits inside the real one. */
function lump(p: Press) {
  const n = 6, foot = Array.from({ length: n }, (_, i) => { const a = -(i / n) * 2 * PI, k = 0.4 + 0.05 * (i % 2); return [cos(a) * k, sin(a) * k * 0.88] as const; });
  p.ink(MOSS, M.rock, { phase: 70 });
  for (let i = 0; i < n; i++) {
    const [ax, az] = foot[i]!, [bx, bz] = foot[(i + 1) % n]!, k = 0.62, y = 0.56 + 0.06 * (i % 2);
    p.quad(ax, -0.3, az, bx, -0.3, bz, bx * k, 1.12 - y, bz * k, ax * k, y, az * k);
    p.quad(ax * k, y, az * k, bx * k, 1.12 - y, bz * k, 0, 0.78, 0, 0, 0.78, 0);
  }
}
/** Dead wood from afar: a stem with six sides, lying under moss or still standing. */
function pole(p: Press) {
  const at = (i: number, end: number): [number, number, number] => { const a = (i / 6) * 2 * PI, r = end > 0 ? 0.55 : 0.95; return [end * 5, sin(a) * r, cos(a) * r]; };
  p.ink(seen("#86594a"));
  for (let i = 0; i < 6; i++) p.quad(...at(i, -1), ...at(i, 1), ...at(i + 1, 1), ...at(i + 1, -1));
  p.ink(MOSS).quad(-5, 0.86, 0.5, 5, 0.52, 0.3, 5, 0.52, -0.3, -5, 0.86, -0.5);
}
function post(p: Press) {
  const at = (i: number, end: number): [number, number, number] => { const a = (i / 6) * 2 * PI, r = end > 0 ? 0.46 : 0.8; return [sin(a) * r, end > 0 ? 11.2 : -0.4, cos(a) * r]; };
  p.ink(seen("#a08672"));
  for (let i = 0; i < 6; i++) p.quad(...at(i, -1), ...at(i + 1, -1), ...at(i + 1, 1), ...at(i, 1));
}
/** Everything loose in the hills: three rocks, then a fallen stem, a stump, mushrooms and a dead tree (see forest.ts). */
export const boulders = () => [...[0, 1, 2].map((i) => (p: Press) => boulder(p, i + 1)), log, stump, caps, snag].map(model);
/** What each of them becomes from further off, and how near you must be to see the real one. Mushrooms simply go. */
export const distant = () => [lump, pole, post].map(model);
export const NEAR = [170, 170, 170, 210, 190, 110, 260], AFAR = [0, 0, 0, 1, 0, -1, 2];
