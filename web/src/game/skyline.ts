import type { PositionedBuilding } from "@/lib/types";
import type { LayoutRect } from "@/lib/city/layout";

export type Sample = [number, number, number, number];
export type RecordRun = { time: number; samples: Sample[] };
export type Course = ReturnType<typeof makeCourse>;
export const gateRadius = 14;
export const step = 1 / 60;
export function makeCourse(
  park: LayoutRect,
  buildings: PositionedBuilding[],
  day: number,
  destination?: PositionedBuilding,
) {
  let x = park.maxX + 12,
    z = (park.minZ + park.maxZ) / 2;
  // Select an actual rooftop. Keep long sightlines and a comparable flight time in all three cities.
  const angle = 0.24 + ((day * 2.399963) % 2.65);
  const goalX = x + Math.sin(angle) * 2250,
    goalZ = z - Math.cos(angle) * 2250;
  let altitude=236;
  let target = buildings[0],
    closest = Infinity;
  for (const b of buildings) {
    if(b.height)altitude=Math.max(altitude,b.height+52);
    const d = (goalX - b.x) ** 2 + (goalZ - b.z) ** 2;
    if (d < closest) {
      closest = d;
      target = b;
    }
  }
  if (destination) {
    target = destination;
    const dx = target.x - x,
      dz = target.z - z;
    const length = Math.hypot(dx, dz);
    x = target.x - (length ? dx / length : 0) * 2200;
    z = target.z - (length ? dz / length : 1) * 2200;
  }
  const distance = Math.hypot(target.x - x, target.z - z);
  const yaw = Math.atan2(x - target.x, z - target.z);
  // Teach one axis at a time, then chain banks, a dive and a climbing S.
  const pattern = [
    [0, 0],
    [23, 0],
    [36, 0],
    [36, 19],
    [9, 19],
    [-23, 4],
    [-34, -17],
    [-6, -21],
    [24, -12],
    [33, 14],
    [10, 23],
    [-18, 10],
    [-35, -13],
    [-7, -9],
    [19, 13],
    [0, 0],
  ];
  const gates = pattern.map(([a, b], i) => ({
    x:
      a * (day % 2 ? 1 : -1) +
      (i > 3 && i < 15 ? Math.sin(day + i * 1.5) * 6 : 0),
    y: b * (day % 3 ? 1 : -1),
    d: (distance * (i + 1)) / (pattern.length + 0.55),
  }));
  return {
    x,
    z,
    altitude,target,
    custom: !!destination,
    yaw,
    distance,
    gates,
    key:
      "basant.2." +
      target.city +
      "." +
      day +
      "." +
      target.id +
      "." +
      distance.toFixed(1),
  };
}
export function newRun() {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    d: 0,
    ticks: 0,
    next: 0,
    hits: 0,
    perfect: 0,
    combo: 0,
    boost: 0,
    flash: 0,
    call: "",
    samples: [] as Sample[],
    done: false,
  };
}
export type Run = ReturnType<typeof newRun>;
export function advance(run: Run, course: Course, h: number, v: number) {
  if (run.done) return;
  const r = run;
  r.ticks++;
  r.vx += (h * 39 - r.vx) * 0.135;
  r.vy += (v * 32 - r.vy) * 0.135;
  r.x = Math.max(-51, Math.min(51, r.x + r.vx * step));
  r.y = Math.max(-32, Math.min(32, r.y + r.vy * step));
  r.d += (54 + r.boost) * step;
  r.boost *= 0.991;
  r.flash = Math.max(0, r.flash - step);
  if (r.ticks % 4 === 1) r.samples.push([r.d, r.x, r.y, r.vx]);
  const g = course.gates[r.next];
  if (g && r.d >= g.d) {
    const error = Math.hypot(g.x - r.x, g.y - r.y);
    const perfect = error < 5,
      hit = error <= gateRadius;
    r.next++;
    r.flash = 0.85;
    r.call = perfect ? "Bullseye" : hit ? "Tailwind" : "Miss";
    if (hit) {
      r.hits++;
      r.combo++;
      if (perfect) r.perfect++;
      r.boost = Math.min(
        43,
        r.boost + (perfect ? 26 : 14) + Math.min(9, r.combo * 2),
      );
    } else {
      r.combo = 0;
      r.boost = 0;
    }
  }
  r.done = r.d >= course.distance;
}
