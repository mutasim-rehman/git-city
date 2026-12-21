import {Momentum} from "./physics/Momentum";
import {box,GroundIndex,capsuleHits,type Box,type Moving,type Kind} from "./physics/Footprints";
import { onPier,land, nearestPass, urban, surface } from "../lib/city/relief";
import { nearestNetworkRoad } from "../lib/city/roadNetwork";
import { lotSurface } from "../lib/city/housing";
import type { PositionedBuilding } from "../lib/types";
import type { Vector3 } from "three";
export type Point = { x: number; z: number };
export type Pad = Point & { name: string; y: number; base: number };
const { hypot, abs, sin, cos, min, max, floor } = Math;
export const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z);
export const ridgeSites = [
  [-1070, -2925],
  [680, -2640],
  [-378, 2280],
];
let groundOverride: ((x: number, z: number) => number) | null = null;
export function setGroundOverride(fn: ((x: number, z: number) => number) | null) {
  groundOverride = fn;
}
export function ground(x: number, z: number) {
  if (groundOverride) return groundOverride(x, z);
  const finished = lotSurface(x,z);
  if (finished !== undefined) return finished;
  if (urban(x, z) < 0||onPier(x,z)) return 0;
  const road = nearestPass(x, z);
  if (road.distance < 10) return road.y;
  const net = nearestNetworkRoad(x, z);
  if (net.distance < net.width * 0.55 + 1.5) return net.y;
  if (abs(x) < 800 && min(abs(z), abs(abs(z) - 840)) < 12) return 0;
  // Calder changes sample spacing independently along each tile axis.
  const spacing = (n: number) =>
    n >= -4 && n < 4 ? 12 : n >= -6 && n < 6 ? 36 : 96;
  const dx = spacing(floor(x / 576)),
    dz = spacing(floor(z / 576) + 1);
  const X = floor(x / dx) * dx,
    Z = floor(z / dz) * dz,
    u = (x - X) / dx,
    v = (z - Z) / dz;
  return (
    land(X, Z) * (1 - max(u, v)) +
    land(X + dx, Z + dz) * min(u, v) +
    (u > v ? land(X + dx, Z) : land(X, Z + dz)) * abs(u - v)
  );
}
export function airspace(buildings: PositionedBuilding[]) {
  const pads: Pad[] = [];
  const site = (name: string, x: number, z: number, y: number, base: number) =>
    pads.push({ name, x, z, y, base });
  site("South Quay", 494, 410, 2, -10);
  site("Azure Float", -749, -2190, 60, 54);
  ridgeSites.forEach(([x, z], i) => {
    let y = ground(x, z);
    for (let a = 0; a < 16; a++)
      y = max(y, ground(x + sin(a) * 15, z + cos(a) * 15));
    site(
      ["Snowcap Lodge", "East Summit", "Beacon Island"][i],
      x,
      z,
      y + 1.2,
      y - 52,
    );
  });
  for (const [name, x, z] of [
    ["Meridian Roof", 260, -480],
    ["Harbor Exchange", -1150, 660],
    ["Prospect Tower", 1060, -610],
  ] as const) {
    const b = buildings
      .filter(
        (b) => b.height > 35 && b.height < 132 && min(b.width, b.depth) >= 19,
      )
      .sort((a, b) => distance(a, { x, z }) - distance(b, { x, z }))[0];
    if (b && !pads.some((p) => distance(p, b) < 1))
      site(name, b.x, b.z, b.height + 15, b.height - 2);
  }
  type Solid = { x: number; z: number; w: number; d: number; y: number; c: number; s: number };
  const motion=new Momentum(ground);
  const physical=new GroundIndex();
  const bins = new Map<number, Solid[]>();
  // Keep the ground, flight and chase camera queries on the same oriented footprint.
  // The first seven arguments still describe the original sea-level landmarks.
  const add = (x: number, z: number, w: number, d: number, h: number,kind?:Kind,id=kind+':'+x+','+z,base=0,yaw=0) => {
    const unregister=kind?physical.add(box(kind,id,x,z,w,d,h,base,yaw)):undefined;
    const s = { x, z, w, d, y: base+h, c: cos(yaw), s: sin(yaw) };
    const rx=abs(s.c)*w+abs(s.s)*d, rz=abs(s.s)*w+abs(s.c)*d;
    const lists:Solid[][]=[];
    for (let i = floor((x - rx - 7) / 64); i <= floor((x + rx + 7) / 64); i++)
      for (let j = floor((z - rz - 7) / 64); j <= floor((z + rz + 7) / 64); j++) {
        const k = i * 10000 + j;
        if (!bins.has(k)) bins.set(k, []);
        const list=bins.get(k)!;
        list.push(s);lists.push(list);
      }
    return ()=>{unregister?.();for(const list of lists){const i=list.indexOf(s);if(i>=0)list.splice(i,1)}};
  };
  for (const b of buildings) {
    physical.add(box("building",String(b.id),b.x,b.z,b.width/2,b.depth*.425,5));
    // Projecting stone entry jambs and canopy from the street detail kit.
    for(const side of [-1,1])physical.add(box("building","jamb"+side+"-"+b.id,
      b.x+1.45*side,b.z+b.depth*.42+.18,.21,.24,3.8));
    physical.add(box("building","canopy-"+b.id,b.x,b.z+b.depth*.42+.8,2.15,.925,.22,3.59));
    add(b.x, b.z, b.width / 2 + 0.6, b.depth / 2 + 0.6, b.height + 3);
    add(b.x, b.z, b.width * 0.29, b.depth * 0.29, b.height + 13);
    if (b.height > 135) add(b.x, b.z, 2, 2, b.height + 43);
  }
  add(-76, -56, 12, 11, 19);
  add(69, -44, 13, 11, 15);
  add(56, 62, 5, 4, 4);

  for (const p of pads) add(p.x, p.z, 10, 10, p.y);
  function block(x: number, z: number, r = 0) {
    let h = motion.top(x,z,r);
    const list = bins.get(floor(x / 64) * 10000 + floor(z / 64));
    if (list)
      for (const s of list) {
        const dx=x-s.x,dz=z-s.z;
        if (abs(dx*s.c-dz*s.s) < s.w+r && abs(dx*s.s+dz*s.c) < s.d+r) h = max(h, s.y);
      }
    // Trees and cottages share the ground index. Its 6 m padding covers
    // the aircraft's largest query (4 m per axis), including rotated huts.
    const cell=physical.at(x,z);
    if(cell)for(const b of cell){
      if(!b.overhead || b.y+b.h<=h)continue;
      const dx=x-b.x,dz=z-b.z;
      const c=b.yaw?cos(b.yaw):1,s=b.yaw?sin(b.yaw):0;
      if(abs(dx*c-dz*s)<b.w+r && abs(dx*s+dz*c)<b.d+r)h=b.y+b.h;
    }
    return h;
  }
  function clip(eye: Vector3, focus: Vector3, cars: Point[] = []) {
    const n = Math.ceil(eye.distanceTo(focus) / 0.8);
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        x = focus.x + (eye.x - focus.x) * t,
        z = focus.z + (eye.z - focus.z) * t,
        y = focus.y + (eye.y - focus.y) * t;
      const g = ground(x, z);
      if (
        y < max(g, surface(x, z), block(x, z, 0.6)) + 0.55 ||
        (y < g + 3 && cars.some((c) => hypot(c.x - x, c.z - z) < 3.6))
      ) {
        eye.lerp(focus, 1 - max(0, i - 1) / n);
        break;
      }
    }
  }
  const driver={body:null as Box|null,speed:0,rpm:850,slip:0,surface:"asphalt",vehicles:[] as Moving[]};
  function clearStep(x:number,z:number,y:number,r=.4){
    const cell=physical.at(x,z);
    if(cell)for(const b of cell)if(capsuleHits(b,x,z,y,r))return false;
    if(driver.body&&capsuleHits(driver.body,x,z,y,r))return false;
    for(const v of driver.vehicles)if(capsuleHits(v.body,x,z,y,r))return false;
    for(const p of motion.props)if(!p.broken&&capsuleHits(p.body,x,z,y,r))return false;
    return true;
  }
  const traffic: Point[] = [];
  const poles=new Map<string,{x:number;z:number;fall:()=>void}>();
  return { driver,clearStep,motion, pads, block, clip, traffic, pedestrians: [] as Point[], add, poles, physical };
}
function padsAt(space: Space, p: Point) {
  return space.pads.some((b) => distance(b, p) < 11);
}
export type Space = ReturnType<typeof airspace>;
export function craft(p: Point & { yaw: number }) {
  return {
    x: p.x,
    z: p.z,
    y: ground(p.x, p.z) + 0.08,
    yaw: p.yaw,
    vx: 0,
    vz: 0,
    vy: 0,
    spin: 0,
    pitch: 0,
    roll: 0,
    rpm: 0,
    damage:0, elapsed:0, collective:0,
    speed: 0,
    agl: 0,
    landed: true,
    status: "Ready",
    assist: false,
  };
}
export type Ship = ReturnType<typeof craft>;
export function tick(
  s: Ship,
  k: Set<string>,
  space: Space,
  dt: number,
  goal: Pad | null,
  wind=0,
) {
  const key = (a: string) => Number(k.has(a));
  const damp = (a: number, b: number, r: number) =>
    a + (b - a) * (1 - Math.exp(-dt * r));
  const limit = (v: number, m: number) => max(-m, min(m, v));
  const turn = key("KeyA") - key("KeyD"),
    lift = key("KeyW") - key("KeyS");
  const f = max(key("Numpad8"),key("ArrowUp")) - max(key("Numpad5"),key("ArrowDown")),
    r = max(key("Numpad6"),key("ArrowRight")) - max(key("Numpad4"),key("ArrowLeft"));
  const brake = key("KeyX");
  if (f || r || lift || turn || brake || !goal) s.assist = false;
  s.elapsed+=dt;
  s.rpm = damp(s.rpm, s.landed && lift <= 0 ? 0.42 : 1-s.damage*.0017, 2.8);
  s.status = s.landed ? "Parked" : "Hover";
  if (s.landed && lift <= 0) return;
  if (s.rpm < 0.73) {
    s.status = "Starting";
    return;
  }
  s.landed = false;
  s.spin = damp(s.spin, turn * 1.18, 5);
  s.yaw += s.spin * dt;
  const sn = sin(s.yaw),
    cs = cos(s.yaw);
  let vx = brake ? 0 : -sn * f * 65 + cs * r * 31,
    vz = brake ? 0 : -cs * f * 65 - sn * r * 31,
    vy = lift * (lift > 0 ? 28 : min(20, 3 + s.agl * 0.55));
  let response = brake ? 4 : f || r ? 0.68 : 1.22;
  s.status = brake
    ? "Braking"
    : s.speed > 2
      ? "Cruise"
      : lift > 0
        ? "Climb"
        : lift < 0
          ? "Descent"
          : "Hover";
  if (goal && s.assist) {
    const d = distance(goal, s),
      alt = goal.y + (d > 3 ? max(9, d * 0.4) : 0);
    vx = limit(goal.x - s.x, 14);
    vz = limit(goal.z - s.z, 14);
    vy = limit(alt - s.y - 0.3, 10);
    // Hold off on lateral capture until the rotor clears the deck.
    if (s.y < goal.y + 2 && d > 14) {
      vx = 0;
      vz = 0;
    }
    response = 3;
    s.status = "Approach";
  }
  s.roll = damp(
    s.roll,
    limit(
      -((vx - s.vx) * cs - (vz - s.vz) * sn) * 0.012 + s.spin * s.speed * 0.004,
      0.45,
    ),
    4,
  );
  s.pitch = damp(
    s.pitch,
    limit(((vx - s.vx) * sn + (vz - s.vz) * cs) * 0.007 - 0.12 * f, 0.38),
    4,
  );
  const gust=brake||s.assist?0:wind*(.4+.6*Math.sin(.84*s.elapsed));
  const authority=s.rpm*s.rpm*(1-s.damage*.002);
  s.vx=damp(s.vx,vx+gust*2.9,response*authority);
  s.vz=damp(s.vz,vz+gust*.84,response*authority);
  // The hover governor trims collective against gravity. Limited authority
  // after a strike leaves less thrust available for arresting a descent.
  const cushion=1+.16*Math.max(0,1-s.agl/9);
  const vertical=Math.cos(s.roll)*Math.cos(s.pitch)*authority*cushion;
  const demand=limit((vy-s.vy)*3.8+9.81,80)/Math.max(.32,vertical);
  s.collective=damp(s.collective,Math.max(0,Math.min(86,demand)),16);
  s.vy+=(s.collective*vertical-9.81-Math.min(0,s.vy)*.16)*dt;
  const x = s.x + s.vx * dt,
    z = s.z + s.vz * dt;
  const y = min(1400, s.y + s.vy * dt);
  const h = space.block(x, z, 4);
  if (h > s.y + 0.15 || abs(x) > 4260 || abs(z) > 4260) {
    const strike=h>s.y?hypot(s.vx,s.vz):0;
    if(strike>5)s.damage=min(100,s.damage+(strike-5)*1.85);
    s.vx *= -.12;s.vz *= -.12;
    s.status = h > s.y ? "Climb clear" : "Turn inland";
    s.assist = false;
  } else {
    s.x = x;
    s.z = z;
  }
  const g = ground(s.x, s.z),
    roof = space.block(s.x, s.z, 4),
    water = surface(s.x, s.z);
  const base = max(g, roof),
    sea = base < water,
    steep =
      roof < g &&
      abs(ground(s.x + 2, s.z) - ground(s.x - 2, s.z)) +
        abs(ground(s.x, s.z + 2) - ground(s.x, s.z - 2)) >
        2;
  s.speed = hypot(s.vx, s.vz);
  const deck = padsAt(space, s);
  const obstacle = roof > g && !deck;
  const safe = !obstacle && !sea && !steep && s.speed < 3 && abs(s.spin) < 0.4;
  const floorY = sea ? water + 2 : base + (obstacle || steep ? 1.5 : 0.08);
  if (y <= floorY + 0.01) {
    if(s.vy< -6){
      s.damage=min(100,s.damage+(-s.vy-6)*3);
      space.motion.notify(s.x,s.z,26);
      s.vy=-s.vy*.13;
      s.status="Hard landing";
    } else if (safe && (lift < 0 || s.assist)) {
      s.collective=0;
      s.landed = true;
      s.assist = false;
      s.vx = s.vz = s.vy = s.speed = s.spin = s.pitch = s.roll = 0;
      s.status = "Parked";
    } else if (lift <= 0)
      s.status = obstacle
        ? "Find a marked pad"
        : sea
          ? "Over water"
          : steep
            ? "Steep slope"
            : "Slow to land";
    s.vy = max(0, s.vy);
  }
  s.y = max(floorY, y);
  s.agl = s.y - max(base, water);
}
