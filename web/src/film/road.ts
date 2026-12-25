import { ground } from "@/game/airspace";

/**
 * How a car lies on the ground: its height, nose up or down, and sideways.
 * A road is made of short straight pieces. A camera in the car would feel every joint, so `soft`
 * takes the ground over that many units ahead and behind, the way a good suspension does.
 */
export function lie(x: number, z: number, yaw: number, soft = 0) {
  const s = Math.sin(yaw), c = Math.cos(yaw), bank = Math.atan2(ground(x + 1.6 * c, z - 1.6 * s) - ground(x - 1.6 * c, z + 1.6 * s), 3.2);
  if (!soft) return { y: ground(x, z), slope: Math.atan2(ground(x - 3 * s, z - 3 * c) - ground(x + 3 * s, z + 3 * c), 6), bank };
  let all = 0, mean = 0, rise = 0, run = 0, tip = 0;
  for (let i = -12; i <= 12; i++) {
    const u = (i / 12) * soft, w = Math.exp(-4.5 * (i / 12) ** 2), h = ground(x - u * s, z - u * c);
    all += w; mean += w * h; rise += w * u * h; run += w * u * u;
    tip += w * Math.atan2(ground(x - u * s + 1.6 * c, z - u * c - 1.6 * s) - ground(x - u * s - 1.6 * c, z - u * c + 1.6 * s), 3.2);
  }
  return { y: mean / all, slope: Math.atan(rise / run), bank: tip / all };
}
