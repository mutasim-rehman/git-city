import { green, route as shuttle } from "../post";
import * as THREE from "three";
import type { RoadGraph, RoadNodeId } from "../world/RoadGraph";
import { nodeWorldPosition } from "../world/RoadGraph";
import { aStar } from "../routing/aStar";
import type { VehicleState } from "../state";
import { createDefaultVehicleState } from "../state";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { citySchedule } from "@/lib/city/schedule";
import { pavement } from "@/lib/city/relief";

export type TrafficRole =
  | "private"
  | "taxi"
  | "delivery"
  | "truck"
  | "ambulance"
  | "police"
  | "construction"
  | "scooter";

export type NpcCar = {
  id: number;
  role: TrafficRole;
  vehicle: VehicleState;
  wait: number;
  dwell: number;
  route: RoadNodeId[];
  routeIdx: number;
  targetSpeed: number;
  color: THREE.Color;
};

function clamp(x: number, a: number, b: number) {
  return Math.max(a, Math.min(b, x));
}

function angleDelta(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function seededRng(seed: number): number {
  return Math.abs((Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1);
}

const ROLE_POOL: TrafficRole[] = [
  "private",
  "taxi",
  "private",
  "delivery",
  "scooter",
  "private",
  "truck",
  "taxi",
  "ambulance",
  "police",
  "delivery",
  "construction",
  "scooter",
  "private",
  "taxi",
  "private",
];

export class NpcTraffic {
  private readonly graph: RoadGraph;
  private readonly maxCars: number;
  private cars: NpcCar[] = [];
  private readonly nodeIds: RoadNodeId[];
  private readonly nearby: RoadNodeId[];
  private readonly destNodes: Map<TrafficRole, RoadNodeId[]>;

  constructor(graph: RoadGraph, maxCars = 10, spawn?: { x: number; z: number }) {
    this.graph = graph;
    this.maxCars = Math.max(0, Math.min(48, maxCars));
    this.nodeIds = Array.from(graph.nodes.keys());
    this.nearby = spawn
      ? [...graph.nodes.values()]
          .filter((n) => {
            const d = Math.hypot(n.x - spawn.x, n.z - spawn.z);
            return d > 33 && d < 360;
          })
          .map((n) => n.id)
      : [];
    this.destNodes = this.buildRoleDestinations();
    this.seedInitialCars();
  }

  private buildRoleDestinations(): Map<TrafficRole, RoadNodeId[]> {
    const map = new Map<TrafficRole, RoadNodeId[]>();
    const roles: TrafficRole[] = [
      "private",
      "taxi",
      "delivery",
      "truck",
      "ambulance",
      "police",
      "construction",
      "scooter",
    ];
    for (const r of roles) map.set(r, []);
    for (const dest of WORLD_DESTINATIONS) {
      const node = this.closestNodeId(dest.x, dest.z);
      for (const r of dest.trafficRoles) {
        map.get(r)!.push(node);
      }
    }
    return map;
  }

  getCars() {
    return this.cars;
  }

  private randomNode(seed: number) {
    const idx = Math.floor(seededRng(seed) * this.nodeIds.length);
    return this.nodeIds[Math.max(0, Math.min(this.nodeIds.length - 1, idx))]!;
  }

  private pickRoleGoal(role: TrafficRole, seed: number): RoadNodeId {
    const pool = this.destNodes.get(role);
    if (pool && pool.length > 0 && seededRng(seed + 7) < 0.78) {
      return pool[Math.floor(seededRng(seed + 19) * pool.length)]!;
    }
    return this.randomNode(seed);
  }

  private baseSpeedForRole(role: TrafficRole, seed: number): number {
    const jitter = seededRng(seed) * 4.5;
    switch (role) {
      case "ambulance":
      case "police":
        return 14.5 + jitter;
      case "truck":
      case "construction":
        return 8.5 + jitter * 0.65;
      case "delivery":
        return 10 + jitter * 0.8;
      case "scooter":
        return 11.5 + jitter * 0.9;
      default:
        return 11 + jitter;
    }
  }

  private seedInitialCars() {
    const count = this.maxCars;
    const nextCars: NpcCar[] = [];
    for (let i = 0; i < count; i++) {
      const role = ROLE_POOL[i % ROLE_POOL.length]!;
      const start = this.nearby.length
        ? this.nearby[Math.floor((i * this.nearby.length) / count)]!
        : this.randomNode(1000 + i * 17);
      const goal = this.pickRoleGoal(role, 2000 + i * 31);
      const route = aStar(this.graph, start, goal);
      const startPos = nodeWorldPosition(this.graph, start);
      startPos.y = 1.5 + pavement(startPos.x, startPos.z);
      const next = nodeWorldPosition(this.graph, route[1] ?? start);
      const yaw = Math.atan2(startPos.x - next.x, startPos.z - next.z);

      if (route.length < 2 || nextCars.some((other) => other.vehicle.position.distanceTo(startPos) < 14))
        continue;
      nextCars.push({
        id: i,
        role,
        vehicle: createDefaultVehicleState(startPos, yaw),
        wait: 0,
        dwell: 0,
        route,
        routeIdx: 0,
        targetSpeed: this.baseSpeedForRole(role, i * 97),
        color: new THREE.Color().setHSL(seededRng(i * 53), 0.72, 0.52),
      });
    }
    this.cars = nextCars;
  }

  private reroute(car: NpcCar, seed: number, player?: VehicleState | null) {
    // Hierarchical spatial streaming: recycle vehicles that wandered far from player (> 820m)
    // onto valid drivable road nodes 200-460m around the player so suburbs & countryside stay alive!
    let start = this.closestNodeId(car.vehicle.position.x, car.vehicle.position.z);
    if (player) {
      const distPlayer = Math.hypot(
        car.vehicle.position.x - player.position.x,
        car.vehicle.position.z - player.position.z,
      );
      if (distPlayer > 820) {
        let candidate: RoadNodeId | null = null;
        for (let tries = 0; tries < 24; tries++) {
          const nid = this.randomNode(seed + tries * 43);
          const n = this.graph.nodes.get(nid);
          if (!n) continue;
          const d = Math.hypot(n.x - player.position.x, n.z - player.position.z);
          if (d > 190 && d < 520) {
            candidate = nid;
            break;
          }
        }
        if (candidate) {
          start = candidate;
          const pos = nodeWorldPosition(this.graph, start);
          car.vehicle.position.set(pos.x, 1.5 + pavement(pos.x, pos.z), pos.z);
          car.vehicle.speed = 0;
        }
      }
    }
    const goal = this.pickRoleGoal(car.role, seed);
    car.route = aStar(this.graph, start, goal);
    car.routeIdx = 0;
    car.targetSpeed = this.baseSpeedForRole(car.role, seed + car.id * 13);
  }

  private closestNodeId(x: number, z: number): RoadNodeId {
    let best: RoadNodeId = this.nodeIds[0] ?? "n0";
    let bestD = Infinity;
    for (const [id, n] of this.graph.nodes) {
      const dx = n.x - x;
      const dz = n.z - z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }

  /**
   * Fixed-step update with purposeful destination dwell, curved-lane tracking,
   * traffic-light compliance, rain speed scaling, and player-bubble recycling.
   */
  step(
    dt: number,
    player: VehicleState | null,
    time = 0,
    blocked?: (x: number, z: number) => boolean,
    hour = 13,
    rain = 0,
  ) {
    const cars = this.cars;
    const bus = shuttle(time);
    if (!cars.length) return;
    const sched = citySchedule(hour, rain, 0);

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]!;

      // Recycle far-away traffic cleanly when player travels into countryside or other districts
      if (
        player &&
        i % 4 === Math.floor(time) % 4 &&
        Math.hypot(car.vehicle.position.x - player.position.x, car.vehicle.position.z - player.position.z) > 860
      ) {
        this.reroute(car, 7000 + car.id * 83 + Math.floor(time), player);
        continue;
      }

      // Contextual stop dwell (delivery vans unloading, taxis picking up, ambulances at hospital bay)
      if (car.dwell > 0) {
        car.dwell = Math.max(0, car.dwell - dt);
        car.vehicle.speed = 0;
        car.vehicle.velocity.setScalar(0);
        continue;
      }

      if (car.route.length === 0) {
        this.reroute(car, 4000 + car.id * 101 + Math.floor(car.vehicle.position.x), player);
      }

      const waypointId = car.route[Math.min(car.route.length - 1, car.routeIdx)]!;
      const wp = this.graph.nodes.get(waypointId);
      if (!wp) {
        this.reroute(car, 5000 + car.id * 97, player);
        continue;
      }

      // Right-hand lane offset smoothly handling orthogonal, curved, and roundabout segments
      const prev = this.graph.nodes.get(car.route[car.routeIdx - 1]!) ?? wp;
      const next = this.graph.nodes.get(car.route[car.routeIdx + 1]!) ?? wp;
      const len = Math.hypot(wp.x - prev.x, wp.z - prev.z) || 1;
      const out = Math.hypot(next.x - wp.x, next.z - wp.z) || 1;
      const lane = car.role === "scooter" ? 5.6 : 4.2;
      const normalX = (prev.z - wp.z) / len;
      const normalZ = (wp.x - prev.x) / len;
      const dot = ((wp.x - prev.x) * (next.x - wp.x) + (wp.z - prev.z) * (next.z - wp.z)) / (len * out);
      const sharpCorner = Math.abs(dot) < 0.25;
      const tx = wp.x + lane * (normalX + (sharpCorner ? (wp.z - next.z) / out : 0));
      const tz = wp.z + lane * (normalZ + (sharpCorner ? (next.x - wp.x) / out : 0));
      const dx = tx - car.vehicle.position.x;
      const dz = tz - car.vehicle.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      const vertical = Math.abs(dz) > Math.abs(dx);
      const signal =
        wp.x === 0 &&
        wp.z <= -315 &&
        wp.z >= -840 &&
        dist > 10 &&
        dist < 29 &&
        vertical !== green(wp.x, wp.z, time);
      if (signal && car.role !== "ambulance") {
        car.vehicle.speed = 0;
        car.vehicle.velocity.setScalar(0);
        continue;
      }

      if (dist < 0.45) {
        if (++car.routeIdx >= car.route.length) {
          // Arrived at purposeful destination: brief realistic stop for service/delivery/taxi/ambulance
          if (
            car.role === "delivery" ||
            car.role === "taxi" ||
            car.role === "ambulance" ||
            car.role === "construction"
          ) {
            car.dwell = 2.8 + seededRng(car.id * 11 + time) * 3.5;
          }
          this.reroute(car, 6000 + car.id * 61 + Math.floor(time), player);
        }
        continue;
      }

      const desiredYaw = Math.atan2(-dx, -dz);
      const ahead = (x: number, z: number) => -x * Math.sin(car.vehicle.yaw) - z * Math.cos(car.vehicle.yaw) > 0;
      let nearBlock = Math.hypot(bus.x - car.vehicle.position.x, bus.z - car.vehicle.position.z) < 14;
      for (let j = 0; j < cars.length; j++) {
        if (j === i) continue;
        const o = cars[j]!.vehicle.position;
        const ddx = o.x - car.vehicle.position.x;
        const ddz = o.z - car.vehicle.position.z;
        const across = Math.abs(ddx * Math.cos(car.vehicle.yaw) - ddz * Math.sin(car.vehicle.yaw));
        const crossing = Math.abs(Math.sin(cars[j]!.vehicle.yaw - car.vehicle.yaw)) > 0.5;
        if (
          ddx * ddx + ddz * ddz < 14 * 14 &&
          ahead(ddx, ddz) &&
          (across < 4 || (crossing && cars[j]!.id < car.id))
        ) {
          nearBlock = true;
          break;
        }
      }
      if (!nearBlock && player) {
        const ddx = player.position.x - car.vehicle.position.x;
        const ddz = player.position.z - car.vehicle.position.z;
        if (
          ddx * ddx + ddz * ddz < 17 * 17 &&
          ahead(ddx, ddz) &&
          Math.abs(ddx * Math.cos(car.vehicle.yaw) - ddz * Math.sin(car.vehicle.yaw)) < 5
        )
          nearBlock = true;
      }

      const v = car.vehicle;
      car.wait = nearBlock ? car.wait + dt : 0;
      if (car.wait > 8 + (car.id % 4) && car.routeIdx > 0) {
        car.route = [car.route[car.routeIdx - 1]!];
        car.routeIdx = 0;
        car.wait = 0;
        continue;
      }
      if (player && !nearBlock && dist > 11 && dist < 36 && Math.abs(player.speed) > 4) {
        const tHit = dist / Math.max(5, v.speed);
        const px = player.position.x + player.velocity.x * tHit;
        const pz = player.position.z + player.velocity.z * tHit;
        if (tHit < 2.8 && Math.hypot(px - wp.x, pz - wp.z) < 18) nearBlock = true;
      }

      const maxCruise = car.targetSpeed * sched.trafficSpeedScale;
      const speed = clamp(v.speed + (nearBlock ? -16 : 4.2) * dt, 0, maxCruise);
      const move = Math.min(dist, speed * dt);
      const x = v.position.x + (dx / dist) * move;
      const z = v.position.z + (dz / dist) * move;
      if (blocked?.(x, z)) {
        v.speed = 0;
        v.velocity.setScalar(0);
        if (car.routeIdx > 0) {
          car.route = [car.route[car.routeIdx - 1]!];
          car.routeIdx = 0;
        }
        continue;
      }
      v.speed = speed;
      v.yaw += clamp(angleDelta(desiredYaw, v.yaw), -dt * 4.5, dt * 4.5);
      v.velocity.set((dx / dist) * speed, 0, (dz / dist) * speed);
      v.position.x = x;
      v.position.z = z;
      v.position.y = 1.5 + pavement(x, z);
    }
  }
}
