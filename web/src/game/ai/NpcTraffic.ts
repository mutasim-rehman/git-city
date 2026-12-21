import { Vector3 } from "three";
import { green, route as shuttle } from "../post";
import { civicSignals, stopBar } from "../../lib/city/civic";
import type { RoadGraph, RoadNodeId, RoadNode } from "../world/RoadGraph";
import { nearestRoadNode } from "../world/RoadGraph";
import { aStar } from "../routing/aStar";
import type { VehicleState } from "../state";
import { createDefaultVehicleState } from "../state";
import { WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { citySchedule, isBusinessOpenFactor, type CityActivityState } from "@/lib/city/schedule";
import { pavement } from "@/lib/city/relief";
import type { RoadSegment } from "@/lib/city/layout";
import type { Point } from "../airspace";
import { vehicleProfile } from "./vehicleProfile";

export type TrafficRole = WorldDestination["trafficRoles"][number];

interface LanePoint extends Point {
  limit: number;
  turn: number;
  signal: boolean;
  vertical: boolean;
}

export type NpcCar = {
  id: number;
  role: TrafficRole;
  vehicle: VehicleState;
  profile: ReturnType<typeof vehicleProfile>;
  active: boolean;
  wait: number;
  dwell: number;
  route: RoadNodeId[];
  path: LanePoint[];
  routeIdx: number;
  targetSpeed: number;
  pitch: number;
  trips: number;
  stun:number;
  damage:number;
  yawVelocity:number;
};

type Blocked = (x: number, z: number) => boolean;
const ROLE_POOL: TrafficRole[] = [
  "private", "taxi", "private", "delivery", "scooter", "private", "truck", "taxi",
  "ambulance", "police", "delivery", "construction", "scooter", "private", "taxi", "private",
];

function seeded(seed: number) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function distanceSq(a: Point, b: Point) {
  return (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
}

function laneOffset(segment: RoadSegment | undefined, car: NpcCar) {
  const half = (segment?.width ?? 15) * .5;
  // Keep clear of parking bays and bike strips. Narrow tracks and circles
  // cannot accommodate a wide vehicle at the avenue's normal lateral offset.
  const target = half * (segment?.roadClass === "commercial" ? .4 : .48);
  return Math.max(0, Math.min(target + (car.role === "scooter" ? 1 : 0), half - car.profile.w - .55));
}

/** Precompute lane joins and speed constraints once per trip. */
export function lanePath(graph: RoadGraph, route: RoadNodeId[], car: NpcCar): LanePoint[] {
  const points = route.map(id => graph.nodes.get(id)!);
  const legs = points.slice(1).map((p, i) => {
    const edge = graph.edges.get(route[i])?.find(e => e.to === p.id)?.segment;
    const dx = p.x - points[i].x, dz = p.z - points[i].z;
    const len = Math.hypot(dx, dz) || 1;
    return {
      x: dx / len, z: dz / len,
      lane: laneOffset(edge, car),
      limit: edge?.id.startsWith("rb-") ? 8 : edge?.speedLimit ?? 17,
    };
  });
  if (!legs.length) return [];
  return points.map((p, i) => {
    const a = legs[i - 1] ?? legs[0], b = legs[i] ?? a;
    const cos = Math.min(1, a.x * b.x + a.z * b.z);
    // A bounded miter keeps the offset lane continuous through curves.
    const m = Math.min(a.lane, b.lane) / Math.max(.9, 1 + cos);
    return {
      x: p.x - (a.z + b.z) * m,
      z: p.z + (a.x + b.x) * m,
      limit: a.limit,
      turn: Math.min(b.limit, cos < .65 ? 5.5 : cos < .93 ? 10 : b.limit),
      signal: p.x === 0 && civicSignals.includes(p.z),
      vertical: Math.abs(a.z) > Math.abs(a.x),
    };
  });
}

function stop(v: VehicleState) {
  v.speed = 0;
  v.velocity.setScalar(0);
}

export class NpcTraffic {
  private readonly graph: RoadGraph;
  private readonly cars: NpcCar[];
  private readonly destinations: { dest: WorldDestination; node: RoadNodeId }[];
  private readonly spawn: Point;
  private center?: Point;
  private nearby: RoadNode[] = [];
  private tick = 0;
  private arrival = 0;

  constructor(graph: RoadGraph, maxCars = 10, spawn?: Point) {
    this.graph = graph;
    this.spawn = spawn ?? { x: 0, z: 0 };
    this.destinations = WORLD_DESTINATIONS.map(dest => ({
      dest, node: nearestRoadNode(graph, dest.x, dest.z),
    }));
    this.cars = Array.from({ length: Math.max(0, Math.min(48, maxCars)) }, (_, id) => {
      const role = ROLE_POOL[id % ROLE_POOL.length];
      const heavy = role === "truck" || role === "construction";
      return {
        id, role, vehicle: createDefaultVehicleState(new Vector3(), 0),
        profile: vehicleProfile(role, id), wait: 0, dwell: 0, pitch: 0, active: false,
        route: [], path: [], routeIdx: 0, trips: 0, stun:0, damage:0, yawVelocity:0,
        targetSpeed: (heavy ? .67 : role === "delivery" ? .78 : .86) + seeded(id * 53) * .13,
      };
    });
  }

  getCars() {
    return this.cars;
  }

  // Only refresh the spawn candidates on entering another neighborhood.
  private updateNeighborhood(focus: Point) {
    if (this.center && distanceSq(focus, this.center) < 65 ** 2) return;
    // Fast travel starts a new view just like opening the game. Populate its
    // streets while terrain streams, then restrict replacements to the outskirts.
    if (!this.center || distanceSq(focus, this.center) > 300 ** 2) this.arrival = this.tick;
    this.center = { x: focus.x, z: focus.z };
    this.nearby.length = 0;
    for (const node of this.graph.nodes.values()) {
      if (distanceSq(node, focus) < 475 ** 2 && this.graph.edges.get(node.id)?.length) {
        this.nearby.push(node);
      }
    }
  }

  private dispatch(car: NpcCar, focus: Point, sched: CityActivityState, blocked?: Blocked) {
    const seed = 11 + car.id * 139 + car.trips++ * 43;
    const nearby = this.nearby;
    if (!nearby.length) return;
    const start = car.active ? this.graph.nodes.get(car.route.at(-1)!)! :
      nearby[Math.floor(seeded(seed) * nearby.length)];
    if (!start) return;
    if (!car.active) {
      const d = distanceSq(start, focus);
      const entering = this.tick - this.arrival < 45;
      if (d < (entering ? 48 : 185) ** 2 || d > (entering && car.id % 3 === 0 ? 205 : 414) ** 2 ||
        this.cars.some(c => c.active && distanceSq(c.vehicle.position, start) < 21 ** 2)) return;
    }

    // Weight nearby, open destinations by trip purpose. At closing time,
    // through traffic remains, while the last service vehicles finish their trips.
    let best = 0, goal = nearby[Math.floor(seeded(seed + 41) * nearby.length)].id;
    if (seeded(seed + 7) < .74) {
      for (const [i, { node, dest }] of this.destinations.entries()) {
        if (node === start.id || !dest.trafficRoles.includes(car.role)) continue;
        const open = isBusinessOpenFactor(sched.hour, dest.openHour, dest.closeHour);
        const score = open * seeded(seed + i * 17) / (1 + distanceSq(dest, start) / 460 ** 2);
        if (score > best) { goal = node; best = score; }
      }
    }
    if (goal === start.id) goal = this.graph.edges.get(start.id)?.[0]?.to ?? goal;
    const route = aStar(this.graph, start.id, goal);
    if (route.length < 2) {
      car.dwell = .55;
      return;
    }
    const path = lanePath(this.graph, route, car);
    const v = car.vehicle;
    if (!car.active) {
      const p = path[0];
      if (blocked?.(p.x, p.z)) return;
      v.position.set(p.x, 1.5 + pavement(p.x, p.z), p.z);
      v.yaw = Math.atan2(p.x - path[1].x, p.z - path[1].z);
      stop(v);
      car.pitch = 0;
      car.stun=car.damage=car.yawVelocity=0;
      car.active = true;
    }
    car.path = path;
    car.route = route;
    car.routeIdx = 1;
    car.wait = 0;
  }

  step(
    dt: number,
    player: VehicleState | null,
    time = 0,
    blocked?: Blocked,
    hour = 13,
    rain = 0,
    snow = 0,
    pedestrians: Point[] = [],
  ) {
    const cars = this.cars;
    if (!cars.length) return;
    const sched = citySchedule(hour, rain, snow);
    const focus = player?.position ?? this.center ?? this.spawn;
    this.updateNeighborhood(focus);
    const bus = shuttle(time);
    const density = Math.min(1, .26 + sched.trafficDensity * .85);
    // One routing job per fixed step, even after a warp. Keep the mesh pool
    // stable, and never despawn a vehicle in the player's immediate vicinity.
    let routed = false;
    this.tick++;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[(i + this.tick) % cars.length];
      const v = car.vehicle;
      const distance = distanceSq(v.position, focus);
      const wanted = car.role === "ambulance" || car.role === "police" ||
        (car.role === "construction" ? sched.construction > .24 :
         seeded(car.id * 311 + 19) < density);
      if (car.active && player && (distance > 735 ** 2 || (!wanted && distance > 260 ** 2))) {
        car.active = false;
        car.dwell = 0;
      }
      if (!car.active && !wanted) continue;
      if(car.active && car.stun>0){
        car.stun=Math.max(0,car.stun-dt);
        if(!car.stun){
          stop(v);car.yawVelocity=0;
          car.dwell=car.damage>55?5:1.1;
        }
        continue;
      }
      if (car.dwell > 0) {
        car.dwell = Math.max(0, car.dwell - dt);
        stop(v);
        continue;
      }
      if (!car.active || car.routeIdx >= car.path.length) {
        if (!routed) {
          this.dispatch(car, focus, sched, blocked);
          routed = true;
        }
        continue;
      }

      const p = car.path[car.routeIdx];
      const dx = p.x - v.position.x, dz = p.z - v.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < .32) {
        if (++car.routeIdx === car.path.length) {
          stop(v);
          car.dwell = car.role === "private" || car.role === "scooter" ? .25 : 2 + seeded(car.id + time) * 3;
        }
        continue;
      }

      const fx = dx / dist, fz = dz / dist;
      const desiredYaw = Math.atan2(-dx, -dz);
      const delta = desiredYaw - v.yaw;
      const steering = Math.atan2(Math.sin(delta), Math.cos(delta));
      v.yaw += Math.max(-dt * 3.1, Math.min(dt * 3.1, steering));

      // Stop distance v²/2a, using a lower cruise and longer headway when wet.
      const grip = sched.trafficSpeedScale;
      const cruise = Math.min(24, p.limit * car.targetSpeed) * grip * (1-car.damage*.006);
      const brake = 9 * grip;
      let limit = Math.min(cruise, Math.sqrt(p.turn ** 2 + 2 * brake * dist));
      // Survey samples can be a few metres from a junction. Look beyond them
      // so an extra waypoint cannot hide a red light or a sharp turn.
      let ahead = dist;
      for (let j = car.routeIdx; j < car.path.length && ahead < 52; j++) {
        const at = car.path[j];
        if (j > car.routeIdx)
          limit = Math.min(limit, Math.sqrt(at.turn ** 2 + 2 * brake * ahead));
        if (at.signal && car.role !== "ambulance") {
          const node = this.graph.nodes.get(car.route[j])!;
          if (at.vertical !== green(node.x, node.z, time)) {
            const approach = (node.x - v.position.x) * fx + (node.z - v.position.z) * fz;
            // Hold the bumper behind the stripe, including longer vans.
            const stopAt = (at.vertical ? stopBar : 16) + car.profile.d + .65;
            if (approach > 10) limit = Math.min(limit, Math.sqrt(2 * brake * Math.max(0, approach - stopAt)));
          }
          break;
        }
        const next = car.path[j+1];
        if (next) ahead += Math.hypot(next.x-at.x, next.z-at.z);
      }
      const yieldTo = (other: Point, gap: number, side: number) => {
        const x = other.x - v.position.x, z = other.z - v.position.z;
        const along = x * fx + z * fz;
        if (along <= 0 || along > 46 || Math.abs(x * fz - z * fx) > side) return;
        limit = Math.min(limit, Math.sqrt(2 * brake * Math.max(0, along - gap - (1 - grip) * 9)));
      };
      yieldTo(bus, car.profile.d + 6.5, car.profile.w + 1.6);
      for (const other of cars) {
        if (other === car || !other.active || distanceSq(other.vehicle.position, v.position) > 46 ** 2) continue;
        const crossing = Math.abs(Math.sin(other.vehicle.yaw - v.yaw)) > .5;
        if (crossing && other.id > car.id && distanceSq(other.vehicle.position, v.position) > 13 ** 2) continue;
        yieldTo(other.vehicle.position, car.profile.d + other.profile.d + 2,
          car.profile.w + (crossing ? other.profile.d : other.profile.w) + .2);
      }
      if (player && distance < 60 ** 2) {
        yieldTo(player.position, car.profile.d + 7, car.profile.w + 2.5);
        if (dist < 32 && Math.abs(player.speed) > 4 && dist > 11) {
          const wp = this.graph.nodes.get(car.route[car.routeIdx])!;
          const t = dist / Math.max(5, v.speed);
          if (t < 2.8 && Math.hypot(player.position.x + player.velocity.x * t - wp.x,
            player.position.z + player.velocity.z * t - wp.z) < 15) limit = 0;
        }
      }
      if (distance < 260 ** 2) {
        for (const person of pedestrians) yieldTo(person, car.profile.d + 1.5, car.profile.w + .45);
      }

      const speed = Math.max(0, v.speed + Math.max(-14 * dt, Math.min(4.2 * dt, limit - v.speed)));
      const move = Math.min(dist, speed * dt);
      const x = v.position.x + fx * move, z = v.position.z + fz * move;
      if (blocked?.(x, z)) {
        stop(v);
        // Retreat along the last traversed lane. Never cut diagonally from
        // a blocked point to an unrelated nearest graph node.
        car.wait += dt;
        if (car.wait > 1 && car.routeIdx > 0) {
          car.path = [car.path[car.routeIdx - 1]];
          car.route = [car.route[car.routeIdx - 1]];
          car.routeIdx = 0;
          car.wait = 0;
        }
        continue;
      }
      car.wait = 0;
      v.speed = speed;
      v.velocity.set(fx * speed, 0, fz * speed);
      v.position.set(x, 1.5 + pavement(x, z), z);
      if (distance < 180 ** 2) {
        const front = pavement(x + 2 * fx, z + 2 * fz);
        car.pitch += (Math.atan2(front - v.position.y + 1.5, 2) - car.pitch) * Math.min(1, dt * 12);
      } else car.pitch = 0;
    }
  }
}
