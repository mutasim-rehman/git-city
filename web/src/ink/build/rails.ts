import { seen } from "../palette";
import { lime } from "./facade";
import type { Floor } from "./floor";
import { M, type Press } from "./press";

/** Railings and lamps, shared by the quays, the bridges and the park. */
const { atan2, hypot, max, round } = Math;
const green = seen("#2f6b5c"), rock = seen("#c7a583"), glow = seen("#ffcf7a");

/** x, z, half width, half depth, height, what it is, how it is turned, and the height of its foot. */
export type Block = [number, number, number, number, number, "building" | "rail" | "planter" | "bench", number?, number?];

/** A lamp on a stone pier. */
export function lampPier(p: Press, x: number, z: number, lit: boolean, tone = rock) {
  p.at(x, 0, z, 0, () => {
    p.ink(tone, M.block).box(-0.52, 0.52, 0, 2.02, -0.52, 0.52, "d");
    p.ink(lime).box(-0.66, 0.66, 2.02, 2.24, -0.66, 0.66, "");
    if (!lit) { p.ink(tone, M.block).lathe([[0.3, 2.24], [0.44, 2.6], [0.3, 2.95], [0.05, 3.1]], 0, 0, 0, 7, true); return; }
    p.shine(0, 0, 0, 10.5, 1, 1);
    p.ink(green, M.iron).lathe([[0.2, 2.24], [0.09, 2.6], [0.07, 5.2], [0.16, 5.35], [0.3, 5.5]], 0, 0, 0, 6, true);
    p.ink(glow, M.lamp, { glow: 1 }).lathe([[0.28, 5.5], [0.46, 5.8], [0.42, 6.25], [0.16, 6.5]], 0, 0, 0, 7, true);
    p.ink(green, M.iron).lathe([[0.46, 6.42], [0.1, 6.8], [0.02, 7.1]], 0, 0, 0, 6, true);
  });
}
/** Cast-iron railing on a stone kerb, from one point to another. */
export function railing(g: Floor, rails: Floor, ax: number, az: number, bx: number, bz: number, y = 0.1, lamps = true) {
  const l = hypot(bx - ax, bz - az), n = max(1, round(l / 15)), yaw = atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, w = l / n, p = g.at(x + (bx - ax) / n / 2, z + (bz - az) / n / 2), q = rails.at(x, z);
    p.at(x, y, z, yaw, () => {
      p.ink(rock, M.block).box(0, w, 0, 0.42, -0.24, 0.24, "lrd");
      p.ink(green, M.iron).box(0, w, 1.6, 1.75, -0.08, 0.08, "lr");
      p.box(0, w, 0.5, 0.58, -0.05, 0.05, "lrd");
      for (let k = 1; k < 4; k++) p.box((w * k) / 4 - 0.07, (w * k) / 4 + 0.07, 0.42, 1.86, -0.07, 0.07, "d");
      lampPier(p, 0, 0, lamps && i % 2 === 0);
      if (i === n - 1) lampPier(p, w, 0, lamps && n % 2 === 0);
    });
    q.at(x, y, z, yaw, () => q.ink(green, M.rail).quad(0.5, 0.56, 0, w - 0.5, 0.56, 0, w - 0.5, 1.62, 0, 0.5, 1.62, 0, [0, 0, w - 1, 0, w - 1, 1, 0, 1]));
  }
}
