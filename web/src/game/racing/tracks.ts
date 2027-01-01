import { pass } from "../../lib/city/relief";
import { CURVED_CORRIDORS } from "../../lib/city/roadNetwork";
export type Point = { x: number; z: number };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
const line = (id: string) => CURVED_CORRIDORS.find((c) => c.id === id)!.points;
const coast = line("corniche"),
  valley = line("chinar"),
  hill = line("founders"),
  farm = line("farmtrack");
function nearest(path: Point[], p: Point) {
  return path.reduce(
    (a, b, i) => (distance(b, p) < distance(path[a], p) ? i : a),
    0,
  );
}
const shore = coast.slice(0, nearest(coast, valley[0]) + 1);
const fields = valley.slice(0, nearest(valley, farm[0]) + 1);
const climb = valley.slice(0, nearest(valley, hill[0])).concat(hill);
const loop = [...fields, ...farm.slice(1)];
export const levels = ["Easy", "Medium", "Hard", "Expert", "Extreme"];
// Reserve the first 66 units for the grid. On closed courses rotate the
// finish to the front row so every timed lap covers the same distance.
function course(name: string, level: number, path: Point[], closed = false) {
  const samples: Point[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      n = Math.ceil(distance(a, b) / 2);
    for (let j = 1; j <= n; j++)
      samples.push({
        x: a.x + ((b.x - a.x) * j) / n,
        z: a.z + ((b.z - a.z) * j) / n,
      });
  }
  const at = [0];
  for (let i = 1; i < samples.length; i++)
    at.push(at[i - 1] + distance(samples[i - 1], samples[i]));
  const start = at.findIndex((s) => s >= 72);
  const grid = Array.from({ length: 12 }, (_, i) => {
    const k = at.findIndex((s) => s >= at[start] - 5 - Math.floor(i / 2) * 12);
    const p = samples[k],
      q = samples[k + 1],
      yaw = Math.atan2(p.x - q.x, p.z - q.z),
      side = i % 2 ? 2.65 : -2.65;
    return {
      x: p.x + side * Math.cos(yaw),
      z: p.z - side * Math.sin(yaw),
      yaw,
    };
  });
  const pts = closed
    ? [...samples.slice(start), ...samples.slice(1, start + 1)]
    : samples.slice(start);
  const gates = [{ ...pts[0], s: 0 }];
  let length = 0;
  for (let i = 1; i < pts.length; i++) {
    length += distance(pts[i - 1], pts[i]);
    if (length - gates.at(-1)!.s >= 32 || i === pts.length - 1) {
      if (i === pts.length - 1 && length - gates.at(-1)!.s < 14) gates.pop();
      gates.push({ x: pts[i].x, z: pts[i].z, s: length });
    }
  }
  return { name, level, closed, grid, gates, length };
}
// Downtown follows the Crown Park collectors in cityRoads, clear of the park.
const downtown = [
  [-288, -315],
  [288, -315],
  [288, 315],
  [-288, 315],
  [-288, -315],
].map(([x, z]) => ({ x, z }));
export const tracks = [
  course("Sea breeze", 0, shore),
  course("Waterfront dash", 0, line("southspur")),
  course("Downtown Grand Prix", 1, downtown, true),
  course("Margalla express", 1, line("ringway")),
  course("Chinar crossing", 1, [...shore, ...fields.slice(1)]),
  course("Pine descent", 2, line("pinetrail")),
  course("Terrace rally", 2, loop, true),
  course("Genesis switchbacks", 3, hill),
  course("Harvest reverse", 3, [...loop].reverse(), true),
  course("Sea to summit", 4, [...shore, ...climb.slice(1)]),
  course(
    "Founder's endurance",
    4,
    [...climb].reverse().concat([...farm].reverse().slice(1)),
  ),
  course("Calder Pass", 4, pass),
];
export type Course = (typeof tracks)[number];
export function spawn(track: Course, passed: number, slot: number) {
  if (!passed) return track.grid[slot];
  const i = passed % (track.gates.length - 1),
    p = track.gates[i],
    q = track.gates[i + 1];
  return { x: p.x, z: p.z, yaw: Math.atan2(p.x - q.x, p.z - q.z) };
}
