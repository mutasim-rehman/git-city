import {ROUNDABOUTS} from "./roadNetwork";
import {shores} from "./sound";
/** Lamp posts and signals along the main street of every quarter. */
export function design(fallen: Set<string>) {
  const poles: { id: string; x: number; z: number }[] = [], down: { x: number; z: number; sign: number }[] = [], signals: [number, number, number][] = [];
  const inRoundabout = (x: number, z: number) =>
    ROUNDABOUTS.some((rb) => Math.hypot(x - rb.x, z - rb.z) < rb.radius + rb.roadWidth * 0.5 + 4);
  for (const s of shores) {
    for (let j = -s.m; j < s.m; j++) {
      const z = s.z + j * s.d;
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = s.x + sign * 10.18,
            Z = z + 24 + i * 29;
          if (inRoundabout(x, Z)) continue;
          const id=x+","+Z;
          if(fallen.has(id)){
            down.push({x,z:Z,sign});
            continue;
          }
          poles.push({x,z:Z,id});
        }
        if (s.x === 0 && Math.abs(z) < 300 && z !== 0) continue;
        if (inRoundabout(s.x + sign * 14, z + sign * 15)) continue;
        signals.push([s.x + sign * 14, z + sign * 15, sign]);
      }
    }
  }
  return { poles, down, signals };
}
