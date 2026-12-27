import { PAD } from "@/lib/city/genesis";
import { opened, type Open } from "@/lib/city/genesis/inside";
import { ARRIVAL, LEVEL } from "@/lib/city/genesis/inside/suites";
import type { Space } from "../airspace";

type Pose = { x: number; y: number; z: number; yaw: number };
export const visit = {
  requested: false,
  // A crossing can happen after the interiors frame callback. Update visibility before this frame draws.
  refresh: null as (() => void) | null,
  dimmed: new Set<string>(),
  ready: new Set<string>(),
  active: null as Open | null,
  gate: null as Open | null,
  back: null as Pose | null,
  release: [] as (() => void)[],
};
export function atGate(x: number, z: number) {
  return opened().find(({r,c,s,inside}) => {
    if (inside.rooms[0]?.y !== LEVEL) return false;
    const d = PAD[r.tier][1];
    return Math.hypot(x-r.x-c*r.gate-s*d, z-r.z+s*r.gate-c*d) < 9;
  }) ?? null;
}
export function endVisit() {
  for (const off of visit.release) off();
  visit.requested = false;
  visit.release = [];
  visit.active = visit.gate = visit.back = null;
  visit.refresh?.();
}
export function crossGate(w: Pose, space: Space) {
  if (visit.back) {
    Object.assign(w, visit.back);
    endVisit();
    return true;
  }
  const home = atGate(w.x,w.z);
  if (!home || !visit.ready.has(home.r.key)) return false;
  const { r, c, s, made } = home;
  visit.back = {x:w.x, y:w.y, z:w.z, yaw:w.yaw};
  visit.active = home;
  visit.refresh?.();
  visit.gate = null;
  // Only the walker needs these volumes. Aircraft must never hit a hidden room.
  visit.release = [...made.walls,...made.things].map(([x,z,width,depth,h,turn=0,foot=0]) =>
    space.add(r.x+c*x+s*z,r.z-s*x+c*z,width,depth,r.y+foot+h,undefined,undefined,r.y+foot,r.yaw+turn));
  Object.assign(w,{x:r.x+s*ARRIVAL,z:r.z+c*ARRIVAL,y:r.y+LEVEL,yaw:r.yaw});
  return true;
}
