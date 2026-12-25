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
import { box, moveBody, type GroundIndex, type Moving } from "../physics/Footprints";
import { trafficSize } from "../content/vehicleShapes";
import { roadRide, shapeOf, type Ride } from "../content/rides";
import { pool } from "../world/motorpool";
import { stroller } from "../world/plough";

export type TrafficRole =
  | "private"
  | "taxi"
  | "delivery"
  | "truck"
  | "ambulance"
  | "police"
  | "construction"
  | "scooter"
  | "rickshaw";

export type NpcCar = {
  id: number;
  role: TrafficRole;
  /** What it is, for somebody who takes it over. */
  ride: Ride;
  /** Goes up whenever it comes back as another car. */
  life: number;
  vehicle: VehicleState;
  wait: number;
  dwell: number;
  route: RoadNodeId[];
  routeIdx: number;
  targetSpeed: number;
  color: THREE.Color;
  /** Turning speed. Only matters while the car is knocked loose. */
  spin: number;
  /** Knocked by a crash: momentum moves the car until it comes to rest. */
  loose: boolean;
  rest: number;
  /** Seconds spent far from its lane. */
  lost: number;
  /** A car left far behind may be moved again after this moment. */
  again: number;
  /** Pose at the previous step, for smooth drawing. */
  from: { x: number; z: number; yaw: number };
  /** Body lean and front-wheel angle, for drawing. */
  pitch: number;
  roll: number;
  steer: number;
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

// Rickshaws and motorbikes outnumber cars, as they do on the road to any bazaar.
const ROLE_POOL: TrafficRole[] = [
  "rickshaw",
  "private",
  "scooter",
  "truck",
  "rickshaw",
  "private",
  "scooter",
  "taxi",
  "private",
  "rickshaw",
  "delivery",
  "scooter",
  "construction",
  "private",
  "rickshaw",
  "ambulance",
  "scooter",
  "private",
  "police",
];

const SQUARE = 160;
const cell = (x: number, z: number, dx = 0, dz = 0) => (Math.floor(x / SQUARE) + dx + 4096) * 8192 + Math.floor(z / SQUARE) + dz + 4096;

export class NpcTraffic {
  private readonly graph: RoadGraph;
  private readonly maxCars: number;
  private cars: NpcCar[] = [];
  private readonly nodeIds: RoadNodeId[];
  /** Junctions by map square, so the nearest one is found without looking at them all. */
  private readonly map = new Map<number, RoadNodeId[]>();
  private moved = false;
  private readonly nearby: RoadNodeId[];
  private readonly destNodes: Map<TrafficRole, RoadNodeId[]>;

  constructor(graph: RoadGraph, maxCars = 10, spawn?: { x: number; z: number }) {
    this.graph = graph;
    this.maxCars = Math.max(0, Math.min(48, maxCars));
    const open = [...graph.nodes.values()].filter((n) => !graph.quiet.has(n.id));
    this.nodeIds = open.map((n) => n.id);
    for (const n of open) {
      const key = cell(n.x, n.z), list = this.map.get(key);
      if (list) list.push(n.id);
      else this.map.set(key, [n.id]);
    }
    this.nearby = spawn
      ? open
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
      "rickshaw",
    ];
    for (const r of roles) map.set(r, []);
    for (const dest of WORLD_DESTINATIONS) {
      const node = this.closestNodeId(dest.x, dest.z);
      for (const r of dest.trafficRoles) {
        map.get(r)!.push(node);
        if (r === "taxi") map.get("rickshaw")!.push(node);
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
      case "rickshaw":
        return 9 + jitter * 0.7;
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
        ride: roadRide(role, i),
        life: 0,
        vehicle: createDefaultVehicleState(startPos, yaw),
        wait: 0,
        dwell: 0,
        route,
        routeIdx: 0,
        targetSpeed: this.baseSpeedForRole(role, i * 97),
        color: new THREE.Color().setHSL(seededRng(i * 53), 0.72, 0.52),
        spin: 0,
        loose: false,
        rest: 0,
        lost: 0,
        again: 0,
        from: { x: startPos.x, z: startPos.z, yaw },
        pitch: 0,
        roll: 0,
        steer: 0,
      });
    }
    this.cars = nextCars;
  }

  /** Put a car that was left behind on a road near the player. False when there is none. */
  private bring(car: NpcCar, seed: number, player: VehicleState) {
    const { x, z } = player.position, found: RoadNodeId[] = [], reach = Math.ceil(520 / SQUARE);
    for (let i = -reach; i <= reach; i++)
      for (let j = -reach; j <= reach; j++)
        for (const id of this.map.get(cell(x, z, i, j)) ?? []) {
          const n = this.graph.nodes.get(id)!, d = Math.hypot(n.x - x, n.z - z);
          if (d > 190 && d < 520) found.push(id);
        }
    if (!found.length) return false;
    const pos = nodeWorldPosition(this.graph, found[Math.floor(seededRng(seed) * found.length)]!);
    car.vehicle.position.set(pos.x, 1.5 + pavement(pos.x, pos.z), pos.z);
    car.vehicle.speed = 0;
    car.vehicle.velocity.setScalar(0);
    car.loose = false;
    car.spin = 0;
    car.from = { x: pos.x, z: pos.z, yaw: car.vehicle.yaw };
    return true;
  }

  /** Somebody has taken it. The next car like it drives up somewhere else. */
  release(car: NpcCar) {
    const seed = 3000 + car.id * 41 + ++car.life * 7;
    if (!this.bring(car, seed, car.vehicle)) {
      const p = nodeWorldPosition(this.graph, this.randomNode(seed));
      car.vehicle.position.set(p.x, 1.5 + pavement(p.x, p.z), p.z);
      car.vehicle.speed = 0;
      car.vehicle.velocity.setScalar(0);
      car.from = { x: p.x, z: p.z, yaw: car.vehicle.yaw };
    }
    car.wait = car.dwell = car.lost = car.pitch = car.roll = 0;
    this.reroute(car, seed);
  }

  private reroute(car: NpcCar, seed: number) {
    const start = this.closestNodeId(car.vehicle.position.x, car.vehicle.position.z);
    const goal = this.pickRoleGoal(car.role, seed);
    car.route = aStar(this.graph, start, goal);
    car.routeIdx = 0;
    car.targetSpeed = this.baseSpeedForRole(car.role, seed + car.id * 13);
  }

  private closestNodeId(x: number, z: number): RoadNodeId {
    let best: RoadNodeId = this.nodeIds[0] ?? "n0", bestD = Infinity;
    const look = (id: RoadNodeId) => {
      const n = this.graph.nodes.get(id)!, d = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    };
    // Square rings around the spot, until nothing further out can be closer.
    for (let r = 0; r < 12; r++) {
      if (bestD < ((r - 1) * SQUARE) ** 2) return best;
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j += Math.abs(i) === r ? 1 : Math.max(1, 2 * r)) for (const id of this.map.get(cell(x, z, i, j)) ?? []) look(id);
    }
    if (bestD === Infinity) this.nodeIds.forEach(look);
    return best;
  }

  /** How far the current frame sits between the last two steps, 0 to 1. */
  blend = 1;

  /** Pass on a crash. Small nudges only slow the driver, real hits throw the car. */
  knock(car: NpcCar, dx: number, dz: number, spin: number) {
    const v = car.vehicle;
    if (!car.loose && Math.hypot(dx, dz) < 0.4) {
      v.speed = Math.max(0, v.speed - Math.hypot(dx, dz));
      return;
    }
    v.velocity.x += dx;
    v.velocity.z += dz;
    car.spin = clamp(car.spin + spin, -6, 6);
    car.loose = true;
    car.rest = 0;
  }

  /** Every car near a point, as bodies the player or another car can hit. */
  bodiesNear(x: number, z: number, reach: number, skip?: NpcCar): Moving[] {
    const out: Moving[] = [];
    for (const car of this.cars) {
      if (car === skip) continue;
      const p = car.vehicle.position;
      if (Math.abs(p.x - x) > reach || Math.abs(p.z - z) > reach) continue;
      const [w, l, h, mass] = trafficSize(car.role, car.id);
      out.push({
        body: box("npc", car.role + " #" + car.id, p.x, p.z, w, l, h, pavement(p.x, p.z), car.vehicle.yaw),
        vx: car.vehicle.velocity.x,
        vz: car.vehicle.velocity.z,
        spin: car.spin,
        mass,
        push: (dx, dz, spin) => this.knock(car, dx, dz, spin),
      });
    }
    return out;
  }

  /** A car nobody is steering: it slides, spins and scrapes to a stop. */
  private tumble(car: NpcCar, dt: number, walls?: GroundIndex) {
    const v = car.vehicle;
    const sin = Math.sin(v.yaw),
      cos = Math.cos(v.yaw);
    let forward = -v.velocity.x * sin - v.velocity.z * cos,
      left = -v.velocity.x * cos + v.velocity.z * sin;
    const drag = (value: number, amount: number) => Math.sign(value) * Math.max(0, Math.abs(value) - amount * dt);
    forward = drag(forward, 6.5);
    left = drag(left, 15);
    car.spin = drag(car.spin * Math.exp(-dt * 1.1), 1.4);
    v.velocity.set(-sin * forward - cos * left, 0, -cos * forward + sin * left);
    const [w, l, h, mass] = trafficSize(car.role, car.id);
    const x = v.position.x,
      z = v.position.z;
    const body = box("npc", "loose", x, z, w, l, h, pavement(x, z), v.yaw);
    const motion = { x: v.velocity.x, z: v.velocity.z, spin: car.spin };
    const to = { x: x + motion.x * dt, z: z + motion.z * dt, yaw: v.yaw + car.spin * dt };
    if (walls) {
      moveBody(body, to, motion, mass, walls, this.bodiesNear(x, z, 14, car), () => {});
      v.velocity.set(motion.x, 0, motion.z);
      car.spin = clamp(motion.spin, -6, 6);
      v.position.x = body.x;
      v.position.z = body.z;
      v.yaw = body.yaw;
    } else {
      v.position.x = to.x;
      v.position.z = to.z;
      v.yaw = to.yaw;
    }
    v.speed = forward;
    v.position.y = 1.5 + pavement(v.position.x, v.position.z);
    car.roll += (clamp(-left * 0.02, -0.16, 0.16) - car.roll) * Math.min(1, dt * 9);
    car.pitch += (0 - car.pitch) * Math.min(1, dt * 6);
    car.rest = Math.hypot(forward, left) < 0.35 && Math.abs(car.spin) < 0.12 ? car.rest + dt : 0;
    // The driver takes a moment, then pulls away again.
    if (car.rest > 2.2 + (car.id % 3) * 0.7) {
      car.loose = false;
      car.spin = car.rest = 0;
      v.speed = 0;
      v.velocity.setScalar(0);
    }
  }

  /**
   * One fixed step. Drivers look ahead along their lane, turn the wheel towards it
   * and let the car follow, so they round corners and brake like the player does.
   */
  step(
    dt: number,
    player: VehicleState | null,
    time = 0,
    blocked?: (x: number, z: number) => boolean,
    hour = 13,
    rain = 0,
    walls?: GroundIndex,
  ) {
    const cars = this.cars;
    const bus = shuttle(time);
    if (!cars.length) return;
    const sched = citySchedule(hour, rain, 0);
    this.moved = false;

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]!;
      const v = car.vehicle;
      car.from.x = v.position.x;
      car.from.z = v.position.z;
      car.from.yaw = v.yaw;

      if (car.loose) {
        this.tumble(car, dt, walls);
        continue;
      }

      // Recycle far-away traffic cleanly when player travels into countryside or other districts
      if (player && !this.moved && time > car.again && Math.hypot(v.position.x - player.position.x, v.position.z - player.position.z) > 860) {
        car.again = time + 2;
        const seed = 7000 + car.id * 83 + Math.floor(time);
        if (this.bring(car, seed, player)) {
          this.moved = true;
          this.reroute(car, seed);
          continue;
        }
      }

      const ease = (rate: number) => 1 - Math.exp(-dt * rate);
      const drive = (goal: number, curve: number) => {
        const before = v.speed;
        v.speed = Math.max(0, before + clamp(goal - before, -(goal < 0.2 ? 15 : 10) * dt, (car.role === "truck" ? 2.6 : 4.4) * dt));
        const turn = curve * v.speed;
        v.yaw += turn * dt;
        const x = v.position.x - Math.sin(v.yaw) * v.speed * dt,
          z = v.position.z - Math.cos(v.yaw) * v.speed * dt;
        car.steer += (clamp(curve * 5.6, -0.6, 0.6) - car.steer) * ease(9);
        car.pitch += (clamp(((v.speed - before) / dt) * 0.0042, -0.045, 0.03) - car.pitch) * ease(7);
        car.roll += (clamp(turn * v.speed * -0.0062, -0.075, 0.075) - car.roll) * ease(6);
        if (blocked?.(x, z)) return false;
        v.velocity.set(-Math.sin(v.yaw) * v.speed, 0, -Math.cos(v.yaw) * v.speed);
        v.position.set(x, 1.5 + pavement(x, z), z);
        return true;
      };

      // Contextual stop dwell (delivery vans unloading, taxis picking up, ambulances at hospital bay)
      if (car.dwell > 0) {
        car.dwell = Math.max(0, car.dwell - dt);
        drive(0, 0);
        continue;
      }

      if (car.route.length === 0) {
        this.reroute(car, 4000 + car.id * 101 + Math.floor(v.position.x));
      }

      const waypointId = car.route[Math.min(car.route.length - 1, car.routeIdx)]!;
      const wp = this.graph.nodes.get(waypointId);
      if (!wp) {
        this.reroute(car, 5000 + car.id * 97);
        continue;
      }

      // Right-hand lane along the current road, then along the next one.
      const prev = this.graph.nodes.get(car.route[car.routeIdx - 1]!);
      const next = this.graph.nodes.get(car.route[car.routeIdx + 1]!);
      const start = prev ?? { x: v.position.x, z: v.position.z };
      const len = Math.hypot(wp.x - start.x, wp.z - start.z) || 1;
      const ux = (wp.x - start.x) / len,
        uz = (wp.z - start.z) / len;
      const lane = car.role === "scooter" ? 5.8 : car.role === "rickshaw" ? 4.9 : 4.2;
      const shift = prev ? lane : 0;
      let ex = wp.x - uz * lane,
        ez = wp.z + ux * lane,
        nx = ux,
        nz = uz,
        bend = 1;
      if (next) {
        const out = Math.hypot(next.x - wp.x, next.z - wp.z) || 1;
        nx = (next.x - wp.x) / out;
        nz = (next.z - wp.z) / out;
        bend = ux * nx + uz * nz;
        // Corner where the two lanes meet.
        const across = 1 + bend;
        if (across > 0.35) {
          ex = wp.x - ((uz + nz) * lane) / across;
          ez = wp.z + ((ux + nx) * lane) / across;
        }
      }
      const ax = start.x - uz * shift,
        az = start.z + ux * shift;
      const along = (v.position.x - ax) * ux + (v.position.z - az) * uz;
      const span = (ex - ax) * ux + (ez - az) * uz;
      const remaining = span - along;
      const astray = Math.abs((v.position.x - ax) * -uz + (v.position.z - az) * ux);

      if (remaining < 1.2) {
        if (++car.routeIdx >= car.route.length) {
          // Arrived at purposeful destination: brief realistic stop for service/delivery/taxi/ambulance
          if (
            car.role === "delivery" ||
            car.role === "taxi" ||
            car.role === "rickshaw" ||
            car.role === "ambulance" ||
            car.role === "construction"
          ) {
            car.dwell = 2.8 + seededRng(car.id * 11 + time) * 3.5;
          }
          this.reroute(car, 6000 + car.id * 61 + Math.floor(time));
        }
        continue;
      }
      // Pushed well off the road: pick up the nearest one again.
      car.lost = prev && astray > 15 ? car.lost + dt : 0;
      if (car.lost > 3) {
        car.lost = 0;
        this.reroute(car, 8000 + car.id * 71 + Math.floor(time));
        continue;
      }

      const look = 5.5 + v.speed * 0.62;
      const over = look - remaining;
      const aimX = over > 0 ? ex + nx * over : ax + ((ex - ax) * (along + look)) / span,
        aimZ = over > 0 ? ez + nz * over : az + ((ez - az) * (along + look)) / span;
      const reach = Math.hypot(aimX - v.position.x, aimZ - v.position.z) || 1;
      const off = angleDelta(Math.atan2(v.position.x - aimX, v.position.z - aimZ), v.yaw);
      const tight = car.role === "scooter" ? 0.3 : car.role === "rickshaw" ? 0.24 : car.role === "truck" ? 0.13 : 0.165;
      const curve =
        Math.abs(off) > 1.75 ? Math.sign(off) * tight : clamp((2 * Math.sin(off)) / Math.max(5, reach), -tight, tight);

      let goal = car.targetSpeed * sched.trafficSpeedScale;
      goal = Math.min(goal, Math.sqrt(11 / Math.max(0.012, Math.abs(curve))));
      if (Math.abs(off) > 1.2) goal = Math.min(goal, 4.5);
      // Slow for the corner ahead in good time.
      if (bend < 0.9) {
        const corner = bend < 0.35 ? 6.2 : 9.5;
        goal = Math.min(goal, Math.sqrt(corner * corner + 9 * Math.max(0, remaining - 5)));
      }
      const stopIn = (gap: number) => {
        goal = Math.min(goal, gap < 0.4 ? 0 : Math.sqrt(11 * gap));
      };

      const vertical = Math.abs(uz) > Math.abs(ux);
      if (
        car.role !== "ambulance" &&
        wp.x === 0 &&
        wp.z <= -315 &&
        wp.z >= -840 &&
        remaining > 11 &&
        remaining < 48 &&
        vertical !== green(wp.x, wp.z, time)
      )
        stopIn(remaining - 15);

      const sin = Math.sin(v.yaw),
        cos = Math.cos(v.yaw),
        size = trafficSize(car.role, car.id);
      let held = false;
      const heed = (x: number, z: number, length: number, width: number, yieldTo: boolean) => {
        const dx = x - v.position.x,
          dz = z - v.position.z;
        const ahead = -dx * sin - dz * cos;
        if (ahead <= 0 || ahead > 46) return;
        // Watch the path the car is steering along, not just straight ahead.
        const side = -dx * cos + dz * sin - 0.5 * curve * ahead * ahead;
        const gap = ahead - size[1] - length - 2.4;
        if (Math.abs(side) < size[0] + width + 0.5 || (yieldTo && ahead < 16)) {
          stopIn(Math.max(0, gap));
          if (gap < 6) held = true;
        }
      };
      heed(bus.x, bus.z, 5, 1.6, false);
      for (let j = 0; j < cars.length; j++) {
        if (j === i) continue;
        const o = cars[j]!,
          q = o.vehicle.position;
        if (Math.abs(q.x - v.position.x) > 46 || Math.abs(q.z - v.position.z) > 46) continue;
        const crossing = Math.abs(Math.sin(o.vehicle.yaw - v.yaw)) > 0.5;
        const dim = trafficSize(o.role, o.id);
        heed(q.x, q.z, crossing ? dim[0] : dim[1], crossing ? dim[1] : dim[0], crossing && o.id < car.id && o.vehicle.speed > 1);
      }
      // Somebody on foot in the road, and cars that were left standing in it.
      if (stroller.live) heed(stroller.x, stroller.z, 0.5, 0.9, false);
      for (const o of pool.left) {
        if (Math.abs(o.x - v.position.x) > 46 || Math.abs(o.z - v.position.z) > 46) continue;
        const across = Math.abs(Math.sin(o.yaw - v.yaw)) > 0.5, [w, l] = shapeOf(o.ride, "cm1").size;
        heed(o.x, o.z, across ? w : l, across ? l : w, false);
      }
      if (player) {
        const crossing = Math.abs(Math.sin(player.yaw - v.yaw)) > 0.5;
        heed(player.position.x, player.position.z, crossing ? 2.1 : 5, crossing ? 5 : 2.1, false);
        // Brake for a player who is about to cut across.
        if (Math.abs(player.speed) > 4 && remaining < 36) {
          const eta = Math.max(0, remaining) / Math.max(5, v.speed);
          const px = player.position.x + player.velocity.x * eta,
            pz = player.position.z + player.velocity.z * eta;
          if (crossing && eta < 2.4 && Math.hypot(px - wp.x, pz - wp.z) < 14) stopIn(Math.max(0, remaining - 14));
        }
      }

      car.wait = held && v.speed < 0.5 ? car.wait + dt : 0;
      if (car.wait > 8 + (car.id % 4) && car.routeIdx > 0) {
        car.route = [car.route[car.routeIdx - 1]!];
        car.routeIdx = 0;
        car.wait = 0;
        continue;
      }
      if (!drive(goal, curve)) {
        v.speed = 0;
        v.velocity.setScalar(0);
        if (car.routeIdx > 0) {
          car.route = [car.route[car.routeIdx - 1]!];
          car.routeIdx = 0;
        } else this.reroute(car, 9000 + car.id * 59 + Math.floor(time));
      }
    }
  }
}
