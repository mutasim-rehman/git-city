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
/** Everything loose in the hills: three rocks, then a fallen stem, a stump, mushrooms and a dead tree (see forest.ts). */
export const boulders = () => [...[0, 1, 2].map((i) => (p: Press) => boulder(p, i + 1)), log, stump, caps, snag].map(model);
