import { WORLD_DESTINATIONS } from "./landUse";

/**
 * The hill railway at Kohsar. The line starts at the engine shed, runs along the
 * platform, crosses the valley on a curved viaduct and goes into the mountain.
 * Places on it are measured from the buffers, in the station's own coordinates.
 */
const STATION = WORLD_DESTINATIONS.find((d) => d.archetype === "railway")!;
export const LINE = { z: -8.5, start: 62, bend: -45, r: 65, /** Where the tunnel swallows the train. */ mouth: 208, end: 262 };
const turn = LINE.start - LINE.bend, quarter = (LINE.r * Math.PI) / 2;
export type Rail = { x: number; z: number; /** Turn of a car that faces the buffers. */ yaw: number };
export function rail(s: number): Rail {
  if (s <= turn) return { x: LINE.start - s, z: LINE.z, yaw: 0 };
  const a = Math.min((s - turn) / LINE.r, Math.PI / 2), past = Math.max(0, s - turn - quarter);
  return { x: LINE.bend - LINE.r * Math.sin(a), z: LINE.z - LINE.r * (1 - Math.cos(a)) - past, yaw: -a };
}
/** The same place in the world. */
export function railAt(s: number) {
  const { x, z, yaw } = rail(s), c = Math.cos(STATION.yaw), q = Math.sin(STATION.yaw);
  return { x: STATION.x + c * x + q * z, y: STATION.y, z: STATION.z - q * x + c * z, yaw: STATION.yaw + yaw };
}
let points: [number, number][] | null = null;
/** How far a point in the world is from the line. */
export function lineDistance(x: number, z: number) {
  if (Math.abs(x - STATION.x) > 190 || Math.abs(z - STATION.z) > 190) return Infinity;
  points ??= Array.from({ length: 60 }, (_, i) => { const p = railAt((i / 59) * LINE.end); return [p.x, p.z]; });
  let best = Infinity;
  for (const [u, v] of points) best = Math.min(best, Math.hypot(u - x, v - z));
  return best;
}

/** The timetable, in seconds. The train backs in, waits, and backs out again. */
const IN = 24, WAIT = 105, OUT = 27, AWAY = 34, STOP = 22, RUN = 210;
/** Where the middle of the engine is at a moment, and how fast it moves. */
export function trainAt(t: number): { s: number; v: number } {
  const k = ((t % (IN + WAIT + OUT + AWAY)) + IN + WAIT + OUT + AWAY) % (IN + WAIT + OUT + AWAY);
  if (k < IN) { const q = 1 - k / IN; return { s: STOP + RUN * q ** 2.1, v: (-RUN * 2.1 * q ** 1.1) / IN }; }
  if (k < IN + WAIT) return { s: STOP, v: 0 };
  if (k < IN + WAIT + OUT) { const q = (k - IN - WAIT) / OUT; return { s: STOP + RUN * q ** 2.1, v: (RUN * 2.1 * q ** 1.1) / OUT }; }
  return { s: LINE.end, v: 0 };
}
