import { pass, harbors } from "@/lib/city/relief";
import type { Point } from "./airspace";
import { distance } from "./airspace";
export type Cue = Point & { name: string; turn: number };
function line(name: string, points: Point[]): Cue[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)];
    return { ...p, name, turn: Math.atan2(b.x - a.x, b.z - a.z) };
  });
}
const north = (...z: number[]) => z.map((z) => ({ x: 0, z }));
function ridge(...pins: number[][]) {
  return pins.map(([x, z]) =>
    pass.reduce((a, b) =>
      distance(a, { x, z }) < distance(b, { x, z }) ? a : b,
    ),
  );
}
export const tapes = [
  {
    title: "Dead air",
    voice: "Mina here. I found a tape inside the clock. Hear those bells?",
    path: line("Crown Avenue", north(-234, -294, -371)),
  },
  {
    title: "Clock choir",
    voice:
      "My father recorded our last broadcast. The rest went north with the snowplough.",
    path: line("Clock Arcade", north(-506, -660, -835, -1075)),
  },
  {
    title: "Thin air",
    voice:
      "That low note is water. He used to hang a microphone over the falls.",
    path: line(
      "Juniper Rise",
      ridge([0, -1320], [0, -1540], [72, -1790], [30, -1948], [-242, -2016]),
    ),
  },
  {
    title: "Glacial echo",
    voice:
      "The lake froze that night. He drove on with the reels wrapped in his coat.",
    path: line(
      "Azure crossing",
      ridge(
        [-401, -2080],
        [-535, -2210],
        [-484, -2350],
        [-327, -2490],
        [-266, -2695],
      ),
    ),
  },
  {
    title: "Snow line",
    voice:
      "A fishing boat answered him from the west. Follow the road down to the harbour.",
    path: line(
      "Snowcap Lodge",
      ridge(
        [-575, -2740],
        [-765, -2920],
        [-1020, -2970],
        [-1280, -2810],
        [-1480, -2780],
        [-1750, -2560],
      ),
    ),
  },
  {
    title: "Last light",
    voice:
      "There. Three short notes from the boat. That was my mother calling him home.",
    path: line(
      "Freight Basin",
      harbors[1].path.filter((_, i) => [2, 8, 16, 24, 30].includes(i)),
    ),
  },
  {
    title: "Homecoming",
    voice:
      "Both their voices, together again. The whole recording is yours on 88.4 FM.",
    path: line(
      "Saffron Marina",
      harbors[0].path
        .filter((_, i) => [2, 8, 16, 24, 30].includes(i))
        .reverse(),
    ),
  },
];
export const count = tapes.reduce((n, t) => n + t.path.length, 0);
export function cueAt(index: number) {
  let start = 0;
  for (const [i, tape] of tapes.entries()) {
    const step = index - start;
    if (step >= 0 && step < tape.path.length)
      return { i, tape, step, point: tape.path[step] };
    start += tape.path.length;
  }
  return null;
}
// Put the driver on the previous stretch of road facing the missed arc.
export function approachCue(index: number) {
  const cue = cueAt(index);
  if (!cue) return null;
  const { i, point } = cue;
  if (i < 2) return { x: 0, z: index === 0 ? -200 : point.z + 37, yaw: 0 };
  const path =
    i === 5 ? harbors[1].path : i === 6 ? [...harbors[0].path].reverse() : pass;
  const k = path.findIndex((p) => p.x === point.x && p.z === point.z);
  if (k < 1) return null;
  const start = Math.max(0, k - 2),
    from = path[start],
    to = path[start + 1];
  return {
    x: from.x,
    z: from.z,
    yaw: Math.atan2(from.x - to.x, from.z - to.z),
  };
}
export function catchSignal(
  cue: Cue,
  previous: Point,
  p: Point,
  speed: number,
) {
  if (Math.abs(speed) < 2 || distance(p, previous) > 18) return false;
  const dx = p.x - previous.x,
    dz = p.z - previous.z;
  const f = Math.max(
    0,
    Math.min(
      1,
      ((cue.x - previous.x) * dx + (cue.z - previous.z) * dz) /
        (dx * dx + dz * dz || 1),
    ),
  );
  return (
    Math.hypot(previous.x + dx * f - cue.x, previous.z + dz * f - cue.z) < 10.5
  );
}
